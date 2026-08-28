/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { toPng } from "html-to-image";
import { Pagina2Plan, Pagina4Plan, PlanNutricionalData } from "views/admin/plan/types";
import { pagina2PorDefecto, crearPlanVacio, comidasOrden } from "views/admin/plan/utils/planDefaults";
import {
  parsearAversiones,
  renderizarPagina11,
  renderizarPagina12,
  renderizarPagina13,
  renderizarPagina14,
  renderizarPagina15,
  renderizarPaginaComparacion,
} from "./renderPorcionesPDF";
import {
  buildContexto,
  aplicarReemplazosPagina3,
} from "./resumenAntropometria";
import { calcularComparacion } from "utils/comparacionPauta";

function getPageDims(page: HTMLElement): { pxW: number; pxH: number } | null {
  const style = page.getAttribute("style") || "";
  const widthMatch = style.match(/width:\s*([\d.]+)px/);
  const heightMatch = style.match(/height:\s*([\d.]+)px/);
  if (!widthMatch || !heightMatch) return null;
  return {
    pxW: parseFloat(widthMatch[1]),
    pxH: parseFloat(heightMatch[1]),
  };
}

function esperarImagenes(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  if (imgs.length === 0) return Promise.resolve();
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if ((img as HTMLImageElement).complete) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
    )
  ).then(() => undefined);
}

function cropImage(
  fullDataUrl: string,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("No canvas context"));
        return;
      }
      ctx.drawImage(img, -x, -y);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = fullDataUrl;
  });
}

// ── LocalStorage-driven text overrides ──────────────────────────────────────

interface PlanTextos {
  [key: string]: string | string[] | undefined;
}

const LS_PLANES = (id: string) => `planesNutricionales_${id}`;

function safeParse<T>(raw: string | null): T | undefined {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return undefined;
  }
}

function obtenerUltimoPlan(pacienteId: string): any | undefined {
  const raw = localStorage.getItem(LS_PLANES(pacienteId));
  if (!raw) return undefined;
  const planes = safeParse<any[]>(raw);
  if (!Array.isArray(planes) || planes.length === 0) return undefined;
  return planes.sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  )[0];
}

function construirTextosDesdePlan(plan: any): PlanTextos {
  if (!plan) return {};
  const textos: PlanTextos = {};

  if (plan.pagina2 && Array.isArray(plan.pagina2.objetivos)) {
    plan.pagina2.objetivos.forEach((obj: any, i: number) => {
      textos[`objetivo${i + 1}`] = obj?.titulo ?? "";
      textos[`ejemplo${i + 1}`] = obj?.ejemplo ?? "";
    });
  }

  return textos;
}


const CLAVES_UNICAS = new Set(["nombrePaciente", "fechaConsulta", "proximaConsulta"]);

function extraerBottom(span: HTMLElement): number {
  const style = span.getAttribute("style") || "";
  const match = style.match(/bottom:\s*([\d.]+)px/);
  return match ? parseFloat(match[1]) : 0;
}

function calcularEdad(fechaNacimiento?: string): number | null {
  if (!fechaNacimiento) return null;
  const nac = new Date(fechaNacimiento + "T00:00:00");
  if (isNaN(nac.getTime())) return null;
  const hoy = new Date();
  let edad = hoy.getFullYear() - nac.getFullYear();
  const m = hoy.getMonth() - nac.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < nac.getDate())) edad--;
  return edad >= 0 ? edad : null;
}

function generarLineasResumenDesdeTemplate(
  pages: NodeListOf<HTMLElement>,
  ctx: import("./resumenAntropometria").ContextoReemplazo
): string[] {
  const grupos: { bottom: number; spans: HTMLElement[] }[] = [];
  pages.forEach((page) => {
    const spans = Array.from(
      page.querySelectorAll<HTMLElement>('[data-plan-key="resumenPagina3"]')
    );
    spans.forEach((span) => {
      const b = extraerBottom(span);
      const existente = grupos.find((g) => g.bottom === b);
      if (existente) {
        existente.spans.push(span);
      } else {
        grupos.push({ bottom: b, spans: [span] });
      }
    });
  });
  return grupos.map((g) => {
    const lineaBase = g.spans.map((s) => s.textContent || "").join("");
    return aplicarReemplazosPagina3(lineaBase, ctx);
  });
}

interface KeyedSpanInfo {
  span: HTMLSpanElement;
  key: string;
  bottom: number;
  capacity: number;
}

function agruparSpansPorBottom(
  spans: KeyedSpanInfo[]
): { bottom: number; spans: KeyedSpanInfo[] }[] {
  const grupos: { bottom: number; spans: KeyedSpanInfo[] }[] = [];
  spans.forEach((item) => {
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && ultimo.bottom === item.bottom) {
      ultimo.spans.push(item);
    } else {
      grupos.push({ bottom: item.bottom, spans: [item] });
    }
  });
  return grupos;
}

function distribuirTextoEnSpans(
  texto: string,
  spans: { span: HTMLSpanElement; capacity: number }[]
): string[] {
  const partes: string[] = [];
  let restante = texto;
  spans.forEach(() => {
    if (!restante) {
      partes.push("");
      return;
    }
    const cap = spans[partes.length].capacity;
    let corte = Math.min(cap, restante.length);
    if (corte < restante.length) {
      const ultimoEspacio = restante.lastIndexOf(" ", corte);
      if (ultimoEspacio > 0) corte = ultimoEspacio;
    }
    partes.push(restante.substring(0, corte));
    restante = restante.substring(corte).trimStart();
  });
  if (restante && partes.length) {
    partes[partes.length - 1] += " " + restante;
  }
  return partes;
}

function aplicarLineaAGrupo(
  linea: string,
  grupo: { span: HTMLSpanElement; capacity: number }[]
) {
  if (grupo.length === 1) {
    grupo[0].span.textContent = linea;
    return;
  }
  const partes = distribuirTextoEnSpans(linea, grupo);
  grupo.forEach((item, idx) => {
    item.span.textContent = partes[idx] || "";
  });
}

function aplicarTextoAClave(
  keyedSpans: KeyedSpanInfo[],
  key: string,
  valor: string | string[] | undefined
) {
  if (valor === undefined) return;
  const targetSpans = keyedSpans.filter((item) => item.key === key);
  if (targetSpans.length === 0) return;

  if (CLAVES_UNICAS.has(key)) {
    const text = Array.isArray(valor) ? valor.join("\n") : String(valor);
    targetSpans.forEach(({ span }) => {
      span.textContent = text;
    });
    return;
  }

  const grupos = agruparSpansPorBottom(targetSpans);

  let lineas: string[];
  if (Array.isArray(valor)) {
    lineas = [...valor];
  } else {
    lineas = String(valor).split("\n");
  }

  const asignarPorLineas =
    Array.isArray(valor) ||
    (lineas.length > 1 && lineas.length <= grupos.length);

  if (asignarPorLineas) {
    grupos.forEach((g, idx) => {
      const linea = lineas[idx] !== undefined ? lineas[idx] : "";
      aplicarLineaAGrupo(linea, g.spans);
    });
  } else {
    const partes = distribuirTextoEnSpans(String(valor), targetSpans);
    targetSpans.forEach((item, idx) => {
      item.span.textContent = partes[idx] || "";
    });
  }
}


function ajustarPosicionYOcultarVacios(
  allPages: NodeListOf<HTMLElement> | HTMLElement[],
  keyedSpans: KeyedSpanInfo[],
  textos: PlanTextos
) {
  // Ya no se baja toda la página 2; el título vuelve a su posición original
  const pagina2 = allPages[1];

  // Eliminar objetivos y ejemplos vacíos para que no aparezcan bullets ni espacios
  if (pagina2) {
    for (let i = 1; i <= 6; i++) {
      ["objetivo", "ejemplo"].forEach((prefijo) => {
        const key = `${prefijo}${i}`;
        const spans = Array.from(
          pagina2.querySelectorAll<HTMLElement>(`[data-plan-key="${key}"]`)
        );
        const textoCombinado = spans.map((s) => s.textContent || "").join("");
        const textoLimpio = textoCombinado
          .replace(/^[•\s\d.*-]+/, "")
          .trim();
        if (spans.length > 0 && textoLimpio === "") {
          spans.forEach((s) => {
            if (s.parentNode) s.parentNode.removeChild(s);
            else {
              s.style.visibility = "hidden";
              s.style.color = "transparent";
            }
          });
        }
      });
    }
  }
}

function reemplazarPagina2ConBloqueLimpio(
  page: HTMLElement,
  pagina2: Pagina2Plan
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  // Limpiar contenido original
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  const PAGE_W = 909;
  const PAGE_H = 1286;
  const TEAL = "#275D61";
  const PURPLE = "#8E6BBF";
  const TEXT = "#111";
  const BORDER = "#333";

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "0";
  wrapper.style.top = "0";
  wrapper.style.width = `${PAGE_W}px`;
  wrapper.style.height = `${PAGE_H}px`;
  wrapper.style.zIndex = "3";
  wrapper.style.padding = "0 70px 0 70px";
  wrapper.style.boxSizing = "border-box";
  wrapper.style.whiteSpace = "normal";
  wrapper.style.fontFamily = "Lora-Regular_1hl, serif";
  wrapper.style.color = TEXT;
  container.appendChild(wrapper);

  const topLine = document.createElement("div");
  topLine.style.width = "100%";
  topLine.style.height = "4px";
  topLine.style.backgroundColor = TEAL;
  wrapper.appendChild(topLine);

  const titulo = document.createElement("h1");
  titulo.style.margin = "50px 0 28px 0";
  titulo.style.textAlign = "center";
  titulo.style.fontSize = "38px";
  titulo.style.fontFamily = "Lora-Regular_1hg, serif";
  titulo.style.color = TEAL;
  titulo.style.fontWeight = "normal";
  titulo.style.lineHeight = "1.15";
  titulo.style.whiteSpace = "pre-line";
  titulo.style.letterSpacing = "1px";
  titulo.textContent = "DIAGNÓSTICO Y\nREQUERIMIENTO\nNUTRICIONAL";
  wrapper.appendChild(titulo);

  const titleLine = document.createElement("div");
  titleLine.style.width = "80px";
  titleLine.style.height = "2px";
  titleLine.style.backgroundColor = TEAL;
  titleLine.style.margin = "0 auto 28px auto";
  wrapper.appendChild(titleLine);

  const box = document.createElement("div");
  box.style.borderLeft = `4px solid ${TEAL}`;
  box.style.padding = "16px 20px";
  box.style.marginBottom = "28px";
  box.style.backgroundColor = "#f8fafb";
  box.style.fontFamily = "Lora-Regular_1hl, serif";
  box.style.color = TEXT;

  function boxLabel(texto: string) {
    const p = document.createElement("p");
    p.style.margin = "0 0 4px 0";
    p.style.fontSize = "15px";
    p.style.fontFamily = "Lora-Bold_1hm, serif";
    p.style.color = TEAL;
    p.textContent = texto;
    return p;
  }

  function boxTexto(texto: string, marginBottom = 10) {
    const p = document.createElement("p");
    p.style.margin = `0 0 ${marginBottom}px 0`;
    p.style.fontSize = "15px";
    p.style.lineHeight = "1.5";
    p.style.fontFamily = "Lora-Regular_1hl, serif";
    p.style.color = TEXT;
    p.style.textAlign = "justify";
    p.textContent = texto;
    return p;
  }

  box.appendChild(boxLabel("Diagnóstico nutricional integrado"));
  box.appendChild(boxTexto(pagina2.diagnosticoIntegrado || ""));

  if (pagina2.odin && pagina2.odin.trim() && pagina2.odin !== "—") {
    box.appendChild(boxLabel("Datos de interés nutricional"));
    box.appendChild(boxTexto(pagina2.odin));
  }

  box.appendChild(boxLabel("Meta próxima sesión"));
  const metaLineas = (pagina2.metaProximaSesion || "")
    .split("\n")
    .filter((l) => l.trim());
  metaLineas.forEach((linea, i) => {
    box.appendChild(
      boxTexto(linea.trim(), i === metaLineas.length - 1 ? 0 : 6)
    );
  });

  wrapper.appendChild(box);

  const sep1 = document.createElement("div");
  sep1.style.width = "100%";
  sep1.style.height = "1px";
  sep1.style.backgroundColor = "#e0e0e0";
  sep1.style.marginBottom = "24px";
  wrapper.appendChild(sep1);

  const objetivos = (pagina2.objetivos || []).filter(
    (o) => (o.titulo || "").trim() !== ""
  );

  if (objetivos.length > 0) {
    const objTitulo = document.createElement("h2");
    objTitulo.style.margin = "0 0 14px 0";
    objTitulo.style.fontSize = "22px";
    objTitulo.style.fontFamily = "Lora-Bold_1hm, serif";
    objTitulo.style.color = TEAL;
    objTitulo.style.fontWeight = "normal";
    objTitulo.textContent = "Prescripción dietética";
    wrapper.appendChild(objTitulo);

    objetivos.forEach((obj, idx) => {
      const titRow = document.createElement("div");
      titRow.style.display = "flex";
      titRow.style.margin = "0 0 3px 0";
      titRow.style.lineHeight = "1.4";

      const num = document.createElement("span");
      num.style.display = "inline-flex";
      num.style.alignItems = "center";
      num.style.justifyContent = "center";
      num.style.width = "18px";
      num.style.height = "18px";
      num.style.borderRadius = "50%";
      num.style.backgroundColor = TEAL;
      num.style.color = "#fff";
      num.style.fontSize = "11px";
      num.style.fontFamily = "Lora-Bold_1hm, serif";
      num.style.marginRight = "8px";
      num.style.flexShrink = "0";
      num.textContent = String(idx + 1);

      const tit = document.createElement("span");
      tit.style.fontSize = "15px";
      tit.style.fontFamily = "Lora-Bold_1hm, serif";
      tit.style.color = TEXT;
      tit.style.paddingTop = "1px";
      tit.textContent = obj.titulo;
      titRow.appendChild(num);
      titRow.appendChild(tit);
      wrapper.appendChild(titRow);

      const ej = (obj.ejemplo || "").trim();
      if (ej) {
        ej.split("\n").forEach((linea) => {
          const limpia = linea.trim();
          if (!limpia) return;
          const esBullet = /^[\u2022\u2023\u25E6\u2043\-•]/.test(limpia);
          if (esBullet) {
            const textoBullet = limpia.replace(/^[\u2022\u2023\u25E6\u2043\-•]\s*/, "");
            const row = document.createElement("div");
            row.style.display = "flex";
            row.style.margin = "0 0 2px 26px";
            row.style.lineHeight = "1.4";
            const dot = document.createElement("span");
            dot.style.marginRight = "6px";
            dot.style.fontSize = "12px";
            dot.style.color = TEAL;
            dot.textContent = "▸";
            const txt = document.createElement("span");
            txt.style.fontSize = "14px";
            txt.style.fontFamily = "Lora-Regular_1hl, serif";
            txt.style.color = "#444";
            txt.textContent = textoBullet;
            row.appendChild(dot);
            row.appendChild(txt);
            wrapper.appendChild(row);
          } else {
            const p = document.createElement("p");
            p.style.margin = "0 0 4px 26px";
            p.style.fontSize = "14px";
            p.style.fontFamily = "Lora-Regular_1hl, serif";
            p.style.color = "#444";
            p.style.lineHeight = "1.4";
            p.style.textAlign = "justify";
            p.textContent = limpia;
            wrapper.appendChild(p);
          }
        });
      }

      const spacer = document.createElement("div");
      spacer.style.height = "8px";
      wrapper.appendChild(spacer);
    });

    const sep2 = document.createElement("div");
    sep2.style.width = "100%";
    sep2.style.height = "1px";
    sep2.style.backgroundColor = "#e0e0e0";
    sep2.style.marginBottom = "24px";
    wrapper.appendChild(sep2);
  }

  const macroTitulo = document.createElement("h2");
  macroTitulo.style.margin = "0 0 16px 0";
  macroTitulo.style.fontSize = "22px";
  macroTitulo.style.fontFamily = "Lora-Bold_1hm, serif";
  macroTitulo.style.color = TEAL;
  macroTitulo.style.fontWeight = "normal";
  macroTitulo.textContent = "Macronutrientes";
  wrapper.appendChild(macroTitulo);

  const macros = pagina2.macronutrientes || {
    energia: 0,
    proteinas: 0,
    carbohidratos: 0,
    lipidos: 0,
  };
  const macroItems = [
    { valor: macros.energia, unidad: "Kcal", label: "Energía" },
    { valor: macros.proteinas, unidad: "g", label: "Proteínas" },
    { valor: macros.carbohidratos, unidad: "g", label: "Carbohidratos" },
    { valor: macros.lipidos, unidad: "g", label: "Lípidos" },
  ];

  const macroTable = document.createElement("table");
  macroTable.style.width = "100%";
  macroTable.style.borderCollapse = "collapse";
  macroTable.style.marginBottom = "18px";
  const macroHead = document.createElement("thead");
  const headRow = document.createElement("tr");
  macroItems.forEach((m) => {
    const th = document.createElement("th");
    th.style.padding = "8px 12px";
    th.style.textAlign = "center";
    th.style.fontSize = "12px";
    th.style.fontFamily = "Lora-Bold_1hm, serif";
    th.style.color = "#fff";
    th.style.backgroundColor = TEAL;
    th.style.border = `1px solid ${TEAL}`;
    th.textContent = m.label;
    headRow.appendChild(th);
  });
  macroHead.appendChild(headRow);
  macroTable.appendChild(macroHead);

  const macroBody = document.createElement("tbody");
  const bodyRow = document.createElement("tr");
  macroItems.forEach((m) => {
    const td = document.createElement("td");
    td.style.padding = "10px 12px";
    td.style.textAlign = "center";
    td.style.fontSize = "20px";
    td.style.fontFamily = "Lora-Bold_1hm, serif";
    td.style.color = TEXT;
    td.style.border = `1px solid #e0e0e0`;
    td.textContent = Number(m.valor).toLocaleString("es-ES", {
      minimumFractionDigits: m.unidad === "Kcal" ? 0 : 2,
      maximumFractionDigits: m.unidad === "Kcal" ? 0 : 2,
    });
    bodyRow.appendChild(td);
  });
  macroBody.appendChild(bodyRow);

  const unitRow = document.createElement("tr");
  macroItems.forEach((m) => {
    const td = document.createElement("td");
    td.style.padding = "4px 12px 8px 12px";
    td.style.textAlign = "center";
    td.style.fontSize = "11px";
    td.style.fontFamily = "Lora-Regular_1hl, serif";
    td.style.color = "#666";
    td.style.border = `1px solid #e0e0e0`;
    td.textContent = m.unidad;
    unitRow.appendChild(td);
  });
  macroBody.appendChild(unitRow);

  macroTable.appendChild(macroBody);
  wrapper.appendChild(macroTable);

  const pctP = pagina2.macronutrientes.pctProteinas ?? 25;
  const pctC = pagina2.macronutrientes.pctCarbohidratos ?? 50;
  const pctL = pagina2.macronutrientes.pctLipidos ?? 25;
  const notaFormula = document.createElement("p");
  notaFormula.style.margin = "0";
  notaFormula.style.padding = "10px 14px";
  notaFormula.style.fontSize = "11px";
  notaFormula.style.fontFamily = "Lora-Italic_1hh, serif";
  notaFormula.style.color = "#777";
  notaFormula.style.textAlign = "center";
  notaFormula.style.lineHeight = "1.4";
  notaFormula.style.borderTop = "1px solid #e8e8e8";
  notaFormula.textContent =
    `Energía calculada según peso, talla, edad y sexo del paciente (fórmula de Mifflin-St Jeor ` +
    `con factor de actividad 1.375). Si hay sobrepeso, se resta un déficit de 500 Kcal. ` +
    `La distribución es ${pctP}% proteínas, ${pctC}% carbohidratos y ${pctL}% lípidos.`;
  wrapper.appendChild(notaFormula);
}

interface RegistroAntropometriaBasico {
  peso?: number | string;
  talla?: number | string;
  imc?: number | string;
  clasificacionIMC?: string;
  cintura?: number | string;
  grasaCorporal?: number | string;
  masaMagra?: number | string;
  ffmi?: number | string;
  subescapular?: number | string;
  suprailiaco?: number | string;
  bicipital?: number | string;
  braquial?: number | string;
  pantorrilla?: number | string;
  riesgoMetabolico?: string;
  reservaProteica?: string;
}

function fmtNum(valor: any, decimales = 1, sufijo = ""): string {
  if (valor === undefined || valor === null || valor === "") return "—";
  const n = Number(valor);
  if (isNaN(n)) return "—";
  return `${n.toFixed(decimales)}${sufijo}`;
}

function reemplazarPagina3ConBloqueLimpio(
  page: HTMLElement,
  planData: { pagina2?: { diagnosticoIntegrado?: string } },
  registro: RegistroAntropometriaBasico | undefined,
  esMujer: boolean = false
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  // Remover del DOM los spans del resumen largo para que no se vuelva
  // a rellenar en `aplicarTextoAClave` ni en los reemplazos numéricos.
  const resumenSpans = container.querySelectorAll<HTMLElement>('[data-plan-key="resumenPagina3"]');
  resumenSpans.forEach((s) => { s.remove(); });

  // Si es mujer, cubrir la imagen del abdomen con cinta métrica
  // y eliminar el span "Aceites" (color de fondo del cuadro de cintura)
  if (esMujer) {
    // Eliminar el span "Aceites" (es un span editable con bottom:427)
    const aceitesSpans = container.querySelectorAll("span");
    aceitesSpans.forEach((s) => {
      if (s.textContent && s.textContent.trim() === "Aceites") {
        s.remove();
      }
    });

    // Cubrir la imagen del abdomen con el color del cuadro
    const coverCintura = document.createElement("div");
    coverCintura.style.position = "absolute";
    coverCintura.style.left = "647px";
    coverCintura.style.top = "750px";
    coverCintura.style.width = "180px";
    coverCintura.style.height = "190px";
    coverCintura.style.backgroundColor = "#D1DDE3";
    coverCintura.style.zIndex = "1";
    container.appendChild(coverCintura);
  }

  // Calcular datos derivados
  const peso = Number(registro?.peso) || 0;
  const talla = Number(registro?.talla) || 0;
  const grasaPct = Number(registro?.grasaCorporal) || 0;
  const masaMagra = Number(registro?.masaMagra) || 0;
  const grasaKg = (peso * grasaPct) / 100;
  const fmi = talla > 0 ? grasaKg / Math.pow(talla / 100, 2) : 0;

  // Helper: crear card estilo PDF antropometría (label + valor)
  function crearCard(label: string, valor: string, x: number, y: number, w: number, h: number) {
    const card = document.createElement("div");
    card.style.position = "absolute";
    card.style.left = `${x}px`;
    card.style.top = `${y}px`;
    card.style.width = `${w}px`;
    card.style.height = `${h}px`;
    card.style.border = "1px solid #E5E7EB";
    card.style.borderRadius = "0.5rem";
    card.style.backgroundColor = "#fff";
    card.style.padding = "0 12px";
    card.style.display = "flex";
    card.style.alignItems = "center";
    card.style.justifyContent = "space-between";
    card.style.gap = "6px";
    card.style.zIndex = "3";

    const lbl = document.createElement("span");
    lbl.style.fontSize = "14px";
    lbl.style.color = "#6B7280";
    lbl.style.fontFamily = "Lora-Regular_1hl, serif";
    lbl.textContent = label;

    const val = document.createElement("span");
    val.style.fontSize = "19px";
    val.style.fontWeight = "bold";
    val.style.color = "#1B254B";
    val.style.fontFamily = "Lora-Bold_1hm, serif";
    val.style.whiteSpace = "nowrap";
    val.textContent = valor;

    card.appendChild(lbl);
    card.appendChild(val);
    return card;
  }

  // Layout: cards a la derecha del muñequito (x=355-625)
  // Muñequito: x=0-340, y=225-730. Cintura: x=634+, y=677+.
  const col1X = 355;
  const col2X = 535;
  const cardW = 180;
  const cardH = 44;
  const gapY = 6;
  let y = 260;

  // Fila 1: Peso, Talla
  if (peso > 0) {
    container.appendChild(crearCard("Peso", `${peso.toFixed(1)} kg`, col1X, y, cardW, cardH));
  }
  if (talla > 0) {
    container.appendChild(crearCard("Talla", `${talla.toFixed(0)} cm`, col2X, y, cardW, cardH));
  }
  y += cardH + gapY;

  // Fila 2: IMC, Clasificación
  if (Number(registro?.imc) > 0) {
    container.appendChild(crearCard("IMC", `${Number(registro?.imc).toFixed(1)}`, col1X, y, cardW, cardH));
  }
  if (registro?.clasificacionIMC) {
    container.appendChild(crearCard("Clasif.", registro.clasificacionIMC, col2X, y, cardW, cardH));
  }
  y += cardH + gapY;

  // Fila 3: Cintura, % Grasa
  if (Number(registro?.cintura) > 0) {
    container.appendChild(crearCard("Cintura", `${Number(registro?.cintura).toFixed(1)} cm`, col1X, y, cardW, cardH));
  }
  if (grasaPct > 0) {
    container.appendChild(crearCard("% Grasa", `${grasaPct.toFixed(1)}%`, col2X, y, cardW, cardH));
  }
  y += cardH + gapY;

  // Fila 4: Masa magra, FFMI
  if (masaMagra > 0) {
    container.appendChild(crearCard("Masa magra", `${masaMagra.toFixed(1)} kg`, col1X, y, cardW, cardH));
  }
  if (Number(registro?.ffmi) > 0) {
    container.appendChild(crearCard("FFMI", `${Number(registro?.ffmi).toFixed(2)}`, col2X, y, cardW, cardH));
  }
  y += cardH + gapY;

  // Fila 5: Kg masa grasa, FMI
  if (grasaKg > 0) {
    container.appendChild(crearCard("Kg masa grasa", `${grasaKg.toFixed(2)} kg`, col1X, y, cardW, cardH));
  }
  if (fmi > 0) {
    container.appendChild(crearCard("FMI", `${fmi.toFixed(2)}`, col2X, y, cardW, cardH));
  }
  y += cardH + gapY + 8;

  // Bloque de meta (dentro del ancho disponible: 360px)
  const metaMasaMagra = masaMagra > 0 ? masaMagra * 1.15 : 0;
  const metaBiceps = Number(registro?.braquial) > 0 ? Number(registro?.braquial) + 1.5 : 0;
  const metaSubescapular = Number(registro?.subescapular) > 0 ? Math.max(5, Number(registro?.subescapular) - 3) : 0;
  const metaTricipital = Number(registro?.bicipital) > 0 ? Math.max(5, Number(registro?.bicipital) - 3) : 0;

  let metaText = "";
  if (masaMagra > 0) metaText += `aumento de masa magra (${masaMagra.toFixed(1)}Kg a ${metaMasaMagra.toFixed(1)}Kg)`;
  if (metaBiceps > 0) metaText += `, aumento de la máxima protuberancia del bícep (${Number(registro?.braquial).toFixed(1)}cm a ${metaBiceps.toFixed(1)}cm)`;
  if (metaSubescapular > 0) metaText += `, disminución de pliegue subescapular (${Number(registro?.subescapular).toFixed(0)}mm a ${metaSubescapular.toFixed(0)}mm)`;
  if (metaTricipital > 0) metaText += ` y disminución de pliegue tricipital (${Number(registro?.bicipital).toFixed(0)}mm a ${metaTricipital.toFixed(0)}mm)`;
  metaText += ".";

  if (metaText) {
    const metaContainer = document.createElement("div");
    metaContainer.style.position = "absolute";
    metaContainer.style.left = `${col1X}px`;
    metaContainer.style.top = `${y}px`;
    metaContainer.style.width = `270px`;
    metaContainer.style.zIndex = "3";
    metaContainer.style.fontSize = "16px";
    metaContainer.style.fontFamily = "Lora-Regular_1hl, serif";
    metaContainer.style.color = "#111";
    metaContainer.style.lineHeight = "1.4";
    metaContainer.style.textAlign = "justify";
    metaContainer.style.whiteSpace = "normal";
    metaContainer.style.wordWrap = "break-word";
    metaContainer.style.overflowWrap = "break-word";

    const metaLabel = document.createElement("span");
    metaLabel.style.fontWeight = "bold";
    metaLabel.textContent = "Meta: ";
    metaContainer.appendChild(metaLabel);

    const metaContent = document.createElement("span");
    metaContent.textContent = metaText;
    metaContainer.appendChild(metaContent);

    container.appendChild(metaContainer);
  }
}


function crearLogoCamila(): HTMLElement {
  const COLOR_MORADO = "#8E6BBF";
  const wrap = document.createElement("div");
  wrap.style.display = "flex";
  wrap.style.flexDirection = "column";
  wrap.style.alignItems = "center";
  wrap.style.fontFamily = "Lora-Bold_1hm, serif";
  wrap.style.color = COLOR_MORADO;
  wrap.style.lineHeight = "1";

  const circulo = document.createElement("div");
  circulo.style.width = "56px";
  circulo.style.height = "56px";
  circulo.style.borderRadius = "50%";
  circulo.style.border = `2px solid ${COLOR_MORADO}`;
  circulo.style.display = "flex";
  circulo.style.alignItems = "center";
  circulo.style.justifyContent = "center";
  circulo.style.marginBottom = "4px";

  const iniciales = document.createElement("span");
  iniciales.style.fontSize = "26px";
  iniciales.style.letterSpacing = "-1px";
  iniciales.textContent = "FP";
  circulo.appendChild(iniciales);
  wrap.appendChild(circulo);

  const nombre = document.createElement("div");
  nombre.style.fontSize = "9.5px";
  nombre.style.letterSpacing = "0.8px";
  nombre.style.marginTop = "2px";
  nombre.style.textTransform = "uppercase";
  nombre.textContent = "CAMILA ESPINOZA";
  wrap.appendChild(nombre);

  const sub = document.createElement("div");
  sub.style.fontSize = "7.5px";
  sub.style.letterSpacing = "0.4px";
  sub.style.marginTop = "1px";
  sub.style.fontFamily = "Lora-Regular_1hg, serif";
  sub.textContent = "NUTRICIÓN · DIETÉTICA";
  wrap.appendChild(sub);

  return wrap;
}

const PUNTOS_POR_PAGINA = 7;

function reemplazarPagina4ConBloqueLimpio(
  page: HTMLElement,
  pagina4: Pagina4Plan,
  sliceInicio?: number,
  sliceFin?: number,
  mostrarVariabilidad?: boolean
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "150px";
  cover.style.width = "909px";
  cover.style.height = "880px";
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  let puntos = (pagina4?.puntos || []).filter(
    (p) => (p.titulo || "").trim() !== ""
  );
  if (sliceInicio !== undefined && sliceFin !== undefined) {
    puntos = puntos.slice(sliceInicio, sliceFin);
  }
  const rawVar: any = pagina4?.variabilidad || "";
  const variabilidad = mostrarVariabilidad === false ? "" : (typeof rawVar === "string" ? rawVar.trim() : Array.isArray(rawVar) ? (rawVar as any[]).map((b: any) => typeof b.contenido === "string" ? b.contenido : "").filter(Boolean).join("\n") : "");

  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "25px";
  wrapper.style.top = "190px";
  wrapper.style.width = "860px";
  wrapper.style.maxHeight = "820px";
  wrapper.style.overflow = "hidden";
  wrapper.style.lineHeight = "1.45";
  wrapper.style.zIndex = "3";
  wrapper.style.whiteSpace = "normal";

  // Título principal
  const titulo = document.createElement("h2");
  titulo.style.fontSize = "46px";
  titulo.style.fontFamily = "Lora-Bold_1hq, serif";
  titulo.style.color = "#275D61";
  titulo.style.margin = "0 0 2px 0";
  titulo.textContent = "Puntos a mejorar";
  wrapper.appendChild(titulo);

  // Línea decorativa bajo el título
  const linea = document.createElement("div");
  linea.style.width = "80px";
  linea.style.height = "4px";
  linea.style.backgroundColor = "#275D61";
  linea.style.borderRadius = "2px";
  linea.style.margin = "0 0 6px 0";
  wrapper.appendChild(linea);

  const subtitulo = document.createElement("p");
  subtitulo.style.fontSize = "19px";
  subtitulo.style.fontFamily = "Lora-Italic_1hr, serif";
  subtitulo.style.color = "#7B7B7B";
  subtitulo.style.margin = "0 0 22px 0";
  subtitulo.textContent = "Basado en hábitos actuales";
  wrapper.appendChild(subtitulo);

  if (puntos.length === 0 && !variabilidad) {
    const vacio = document.createElement("p");
    vacio.style.fontSize = "17px";
    vacio.style.fontFamily = "Lora-Regular_1hp, serif";
    vacio.style.color = "#555";
    vacio.textContent = "No se definieron puntos a mejorar.";
    wrapper.appendChild(vacio);
  } else {
    puntos.forEach((p, i) => {
      const row = document.createElement("div");
      row.style.display = "flex";
      row.style.alignItems = "flex-start";
      row.style.gap = "14px";
      row.style.marginBottom = "18px";
      row.style.whiteSpace = "normal";

      const num = document.createElement("div");
      num.style.minWidth = "28px";
      num.style.height = "28px";
      num.style.borderRadius = "50%";
      num.style.backgroundColor = "#275D61";
      num.style.display = "flex";
      num.style.alignItems = "center";
      num.style.justifyContent = "center";
      num.style.color = "#fff";
      num.style.fontSize = "14px";
      num.style.fontFamily = "Lora-Bold_1hq, serif";
      num.style.marginTop = "2px";
      num.textContent = String(i + 1);

      const textoCol = document.createElement("div");
      textoCol.style.flex = "1";

      const titPunto = document.createElement("span");
      titPunto.style.fontSize = "18px";
      titPunto.style.fontFamily = "Lora-Bold_1hq, serif";
      titPunto.style.color = "#1A3C3F";
      titPunto.textContent = p.titulo;
      textoCol.appendChild(titPunto);

      if (p.descripcion && p.descripcion.trim()) {
        const desc = document.createElement("div");
        desc.style.fontSize = "16px";
        desc.style.fontFamily = "Lora-Regular_1hp, serif";
        desc.style.color = "#444";
        desc.style.marginTop = "3px";
        desc.style.lineHeight = "1.45";
        desc.textContent = p.descripcion;
        textoCol.appendChild(desc);
      }

      row.appendChild(num);
      row.appendChild(textoCol);
      wrapper.appendChild(row);
    });
  }

  container.appendChild(wrapper);

  if (variabilidad) {
    const bottomWrapper = document.createElement("div");
    bottomWrapper.style.position = "absolute";
    bottomWrapper.style.left = "45px";
    bottomWrapper.style.top = "1040px";
    bottomWrapper.style.width = "820px";
    bottomWrapper.style.zIndex = "3";
    bottomWrapper.style.whiteSpace = "normal";
    bottomWrapper.style.textAlign = "left";

    const titBottom = document.createElement("h4");
    titBottom.style.fontSize = "20px";
    titBottom.style.fontFamily = "Lora-Bold_1hq, serif";
    titBottom.style.color = "#EDEEEE";
    titBottom.style.margin = "0 0 6px 0";
    titBottom.style.textAlign = "center";
    titBottom.textContent = "Variabilidad y calidad de la alimentación";
    bottomWrapper.appendChild(titBottom);

    const txtBottom = document.createElement("p");
    txtBottom.style.fontSize = "15px";
    txtBottom.style.fontFamily = "Lora-Regular_1hp, serif";
    txtBottom.style.color = "#EDEEEE";
    txtBottom.style.lineHeight = "1.4";
    txtBottom.style.margin = "0 auto";
    txtBottom.style.maxWidth = "760px";
    txtBottom.style.textAlign = "left";
    txtBottom.style.overflowWrap = "break-word";
    txtBottom.style.wordWrap = "break-word";
    txtBottom.textContent = variabilidad;
    bottomWrapper.appendChild(txtBottom);

    container.appendChild(bottomWrapper);
  }
}

const MAX_CANVAS_DIM = 14000; // margen seguro bajo el límite típico de 16384

export async function generarPlanNutricional(pacienteId: string, planActual?: PlanNutricionalData) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;
  if (!paciente) {
    alert("Paciente no encontrado.");
    return;
  }

  const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
  const r = Array.isArray(registros)
    ? registros
        .filter((x: any) => String(x.pacienteId) === String(pacienteId))
        .sort(
          (a: any, b: any) =>
            new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        )[0]
    : undefined;


  let anamnesisReciente: any = null;
  try {
    const rawAnam = localStorage.getItem("anamnesisAlimentariaHistorial_" + pacienteId);
    if (rawAnam) {
      const listaAnam = JSON.parse(rawAnam);
      if (Array.isArray(listaAnam) && listaAnam.length > 0) {
        listaAnam.sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        anamnesisReciente = listaAnam[0];
      }
    }
  } catch { anamnesisReciente = null; }

  const ultimoPlan = planActual || obtenerUltimoPlan(pacienteId);
  const ctx = buildContexto(paciente, r, paciente.proximaConsulta);

  // 1. Cargar HTML base
  const res = await fetch("/Plan nutricional.html?v=" + Date.now());
  if (!res.ok) {
    alert("No se pudo cargar la plantilla del plan nutricional.");
    return;
  }
  let htmlText = await res.text();

  // Eliminar scripts (watermark, metadatos, etc.)
  htmlText = htmlText.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );

  // 2. Parsear y preparar contenedor oculto
  const parser = new DOMParser();
  const parsed = parser.parseFromString(htmlText, "text/html");
  const allPages = parsed.querySelectorAll<HTMLElement>(".page");
  const pageTemplateHtml = allPages[3]?.outerHTML || "";
  const pagesList: HTMLElement[] = Array.from(allPages);

  const containerId = "plan-nutricional-render-stage";
  let container = document.getElementById(containerId);
  if (container) container.remove();

  container = document.createElement("div");
  container.id = containerId;
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.style.top = "-9999px";
  container.style.width = "2500px";
  container.style.height = "50000px";
  container.style.overflow = "visible";
  container.style.zIndex = "-1";
  document.body.appendChild(container);

  // Clonar estilos
  parsed.querySelectorAll("style").forEach((style) => {
    container!.appendChild(style.cloneNode(true));
  });

  // 3. Calcular textos por defecto y aplicar reemplazos dinámicos
  const textos: PlanTextos = {
    nombrePaciente: `${ctx.nombre} `,
    fechaConsulta: `Fecha de consulta: ${ctx.fechaConsulta} `,
    proximaConsulta: `Próxima consulta: ${ctx.fechaProxima} `,
    resumenPagina3: generarLineasResumenDesdeTemplate(allPages, ctx),
    ...construirTextosDesdePlan(ultimoPlan),
  };

  // Limpiar objetivos/ejemplos no usados para que no aparezca el texto por defecto
  for (let i = 1; i <= 6; i++) {
    if (textos[`objetivo${i}`] === undefined) textos[`objetivo${i}`] = "";
    if (textos[`ejemplo${i}`] === undefined) textos[`ejemplo${i}`] = "";
  }

  // Reemplazar la página 2 por el nuevo diseño de diagnóstico y requerimiento
  const antBase = r
    ? { peso: r.peso, talla: r.talla, imc: r.imc, cintura: r.cintura }
    : { peso: 0, talla: 0, imc: 0, cintura: 0 };
  const edadPaciente =
    String(paciente.edad || calcularEdad(paciente.fechaNacimiento) || "");
  const pacBase = {
    nombre: paciente.nombre || "",
    edad: edadPaciente,
    sexo: paciente.sexo || "masculino",
  };
  const contextoClinico = {
    condiciones: Array.isArray(paciente?.antecedentesClinicos?.condiciones)
      ? paciente.antecedentesClinicos.condiciones
      : [],
    situaciones: Array.isArray(paciente?.situacionClinica?.situaciones)
      ? paciente.situacionClinica.situaciones
      : [],
    valoraciones: Array.isArray(paciente?.situacionClinica?.valoraciones)
      ? paciente.situacionClinica.valoraciones
      : [],
    bioquimicos: Array.isArray(paciente?.parametrosBioquimicos)
      ? paciente.parametrosBioquimicos
      : [],
    evaluarProtVisceral: !!paciente?.evaluarProtVisceral,
  };
  const defaultPagina2 = pagina2PorDefecto(pacBase, antBase, undefined, contextoClinico);
  const existingPagina2 = ultimoPlan?.pagina2;
  const pagina2Data: Pagina2Plan = {
    diagnosticoIntegrado: existingPagina2?.diagnosticoIntegrado || defaultPagina2.diagnosticoIntegrado,
    odin: existingPagina2?.odin && existingPagina2.odin !== "—" ? existingPagina2.odin : defaultPagina2.odin,
    metaProximaSesion: existingPagina2?.metaProximaSesion || defaultPagina2.metaProximaSesion,
    objetivos:
      existingPagina2?.objetivos?.length
        ? existingPagina2.objetivos
        : defaultPagina2.objetivos,
    macronutrientes: defaultPagina2.macronutrientes,
  };
  if (allPages[1]) reemplazarPagina2ConBloqueLimpio(allPages[1], pagina2Data);
  if (allPages[2]) reemplazarPagina3ConBloqueLimpio(allPages[2], { pagina2: pagina2Data }, r, (paciente.sexo || "").toLowerCase() === "femenino");

  const pagina4Data: Pagina4Plan = ultimoPlan?.pagina4 || {
    puntos: [],
    variabilidad: "",
  };
  if (allPages[3]) {
    const puntosFiltrados = (pagina4Data?.puntos || []).filter(
      (p) => (p.titulo || "").trim() !== ""
    );
    reemplazarPagina4ConBloqueLimpio(allPages[3], pagina4Data, 0, Math.min(PUNTOS_POR_PAGINA, puntosFiltrados.length));
    const paginasExtra: HTMLElement[] = [];
    const totalPaginas = Math.ceil(puntosFiltrados.length / PUNTOS_POR_PAGINA);
    if (totalPaginas > 1) {
      const extraPagesContainer = document.createElement("div");
      extraPagesContainer.innerHTML = new Array(totalPaginas - 1).fill(pageTemplateHtml).join("");
      const extraPages = Array.from(extraPagesContainer.children) as HTMLElement[];
      extraPages.forEach((ep, i) => {
        const paginaIdx = i + 1;
        const inicio = paginaIdx * PUNTOS_POR_PAGINA;
        const fin = Math.min(inicio + PUNTOS_POR_PAGINA, puntosFiltrados.length);
        const esUltima = paginaIdx === totalPaginas - 1;
        reemplazarPagina4ConBloqueLimpio(ep, pagina4Data, inicio, fin, esUltima);
        paginasExtra.push(ep);
      });
    }
    const idx3 = pagesList.indexOf(allPages[3]);
    pagesList.splice(idx3 + 1, 0, ...paginasExtra);

  }

  // ── Renderizar páginas de porciones (11-15) con datos del plan y aversiones
  const planData: PlanNutricionalData = ultimoPlan || crearPlanVacio(
    pacienteId,
    paciente.nombre || "",
    edadPaciente,
    paciente.sexo || "masculino"
  );
  planData.pagina2 = pagina2Data;
  planData.pagina4 = pagina4Data;
  const comparacion = calcularComparacion(
    anamnesisReciente?.recordatorio24h ?? [],
    planData
  );
  let paginaComparacion: HTMLElement | null = null;
  if (comparacion.some((f) => f.consumido > 0)) {
    const tpl = allPages[10]?.outerHTML || "";
    if (tpl) {
      const wrapper2 = document.createElement("div");
      wrapper2.innerHTML = tpl;
      paginaComparacion = wrapper2.firstElementChild as HTMLElement;
      pagesList.splice(pagesList.indexOf(allPages[10]) + 1, 0, paginaComparacion);
    }
  }
  const aversiones = parsearAversiones(paciente.aversiones);

  // Recolectar spans con data-plan-key (con posición y capacidad original)
  const keyedSpans: KeyedSpanInfo[] = [];

  pagesList.forEach((page, pageIndex) => {
    const spans = page.querySelectorAll<HTMLSpanElement>(".text-container .t");
    spans.forEach((span) => {
      const key = span.dataset.planKey;
      if (key) {
        keyedSpans.push({
          span,
          key,
          bottom: extraerBottom(span),
          capacity: (span.textContent || "").length,
        });
        return;
      }

      // Reemplazos numéricos en el resto de la página 3
      if (pageIndex === 2) {
        const original = span.textContent || "";
        const replaced = aplicarReemplazosPagina3(original, ctx);
        if (replaced !== original) span.textContent = replaced;
      }
    });
  });

  // Aplicar textos finales (datos del paciente + plan guardado)
  const keysAplicadas = new Set<string>();
  keyedSpans.forEach(({ key }) => {
    if (keysAplicadas.has(key)) return;
    keysAplicadas.add(key);
    aplicarTextoAClave(keyedSpans, key, textos[key]);
  });

  // Ajustes visuales: bajar intro y ocultar objetivos vacíos
  ajustarPosicionYOcultarVacios(pagesList, keyedSpans, textos);

  if (allPages[10]) renderizarPagina15(allPages[10], planData, aversiones);

  // 4. Preparar páginas en lotes verticales para renderizado rápido
  type PageInfo = {
    index: number;
    pxW: number;
    pxH: number;
    batch: number;
    offsetY: number;
  };
  const pageInfos: PageInfo[] = [];
  const batches: { el: HTMLElement; pages: PageInfo[] }[] = [];

  pagesList.forEach((page, pageIndex) => {
    const dims = getPageDims(page);
    if (!dims) return;

    const clone = page.cloneNode(true) as HTMLElement;
    clone.style.margin = "0";
    clone.style.display = "block";

    // Si es paciente femenino y es la página 3 (modelo corporal), superponer la imagen de mujer
    if (pageIndex === 2 && (paciente.sexo || "").toLowerCase() === "femenino") {
      const imgMujer = document.createElement("img");
      imgMujer.src = "/plan-assets/modelo-mujer.png";
      imgMujer.style.position = "absolute";
      imgMujer.style.left = "-20px";
      imgMujer.style.top = "225px";
      imgMujer.style.width = "320px";
      imgMujer.style.height = "505px";
      imgMujer.style.zIndex = "1";
      imgMujer.style.pointerEvents = "none";
      clone.appendChild(imgMujer);
    }

    if (page === allPages[6]) {
      clone.querySelectorAll<HTMLDivElement>("div[style*='background:white'][style*='z-index:2']").forEach((d) => d.remove());
      const tc = clone.querySelector<HTMLElement>(".text-container");
      if (tc) { tc.style.position = "absolute"; tc.style.top = "0"; tc.style.left = "0"; tc.style.width = "100%"; tc.style.height = "100%"; tc.style.zIndex = "3"; }
      renderizarPagina11(clone, planData.porciones, aversiones);
    }
    if (page === allPages[7]) {
      const tc = clone.querySelector<HTMLElement>(".text-container");
      if (tc) { tc.style.position = "absolute"; tc.style.top = "0"; tc.style.left = "0"; tc.style.width = "100%"; tc.style.height = "100%"; tc.style.zIndex = "3"; }
      renderizarPagina12(clone, planData.porciones, aversiones);
    }
    if (page === allPages[8]) {
      const tc = clone.querySelector<HTMLElement>(".text-container");
      if (tc) { tc.style.position = "absolute"; tc.style.top = "0"; tc.style.left = "0"; tc.style.width = "100%"; tc.style.height = "100%"; tc.style.zIndex = "3"; }
      renderizarPagina13(clone, planData.porciones, aversiones);
    }
    if (page === allPages[9]) renderizarPagina14(clone, planData, aversiones);
    if (page === paginaComparacion) renderizarPaginaComparacion(clone, comparacion);

    const currentBatch = batches[batches.length - 1];
    const currentHeight = currentBatch
      ? currentBatch.pages.reduce((sum, p) => sum + p.pxH, 0)
      : 0;

    if (
      !currentBatch ||
      currentHeight + dims.pxH > MAX_CANVAS_DIM ||
      currentBatch.pages.length >= 8
    ) {
      const batchEl = document.createElement("div");
      batchEl.style.backgroundColor = "#fff";
      batchEl.style.display = "block";
      batchEl.style.overflow = "hidden";
      container!.appendChild(batchEl);
      batches.push({ el: batchEl, pages: [] });
    }

    const batch = batches[batches.length - 1];
    const offsetY = batch.pages.reduce((sum, p) => sum + p.pxH, 0);
    batch.el.appendChild(clone);
    batch.el.style.width = `${Math.max(
      parseFloat(batch.el.style.width || "0"),
      dims.pxW
    )}px`;
    batch.el.style.height = `${offsetY + dims.pxH}px`;

    const info: PageInfo = {
      index: pageIndex,
      pxW: dims.pxW,
      pxH: dims.pxH,
      batch: batches.length - 1,
      offsetY,
    };
    batch.pages.push(info);
    pageInfos.push(info);
  });

  // Esperar a que fuentes e imágenes de fondo carguen
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  await esperarImagenes(container);
  await new Promise((resolve) => setTimeout(resolve, 100));

  // 5. Renderizar cada lote como una sola imagen grande
  const batchImages: { dataUrl: string; width: number; height: number }[] = [];
  for (const batch of batches) {
    const dataUrl = await toPng(batch.el, {
      pixelRatio: 1,
      skipAutoScale: true,
      cacheBust: true,
    });
    batchImages.push({
      dataUrl,
      width: batch.el.offsetWidth,
      height: batch.el.offsetHeight,
    });
  }

  // Limpiar contenedor oculto
  container.remove();

  // 6. Recortar cada página del lote y armar el PDF
  let doc: jsPDF | null = null;

  for (const info of pageInfos) {
    const batchImg = batchImages[info.batch];
    const pageDataUrl = await cropImage(
      batchImg.dataUrl,
      0,
      info.offsetY,
      info.pxW,
      info.pxH
    );

    const ptW = info.pxW * 0.75;
    const ptH = info.pxH * 0.75;

    if (!doc) {
      doc = new jsPDF({
        unit: "pt",
        format: [ptW, ptH],
        orientation: ptW > ptH ? "landscape" : "portrait",
        compress: true,
      });
    } else {
      doc.addPage([ptW, ptH], ptW > ptH ? "landscape" : "portrait");
    }

    doc.addImage(pageDataUrl, "PNG", 0, 0, ptW, ptH);
  }

  if (!doc) {
    alert("No se pudo generar el PDF.");
    return;
  }

  const nombreArchivo = (paciente.nombre || "paciente").replace(/\s+/g, "_");
  doc.save(`Plan_Nutricional_${nombreArchivo}.pdf`);
}
