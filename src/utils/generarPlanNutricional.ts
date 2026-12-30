/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { toPng } from "html-to-image";
import { Pagina2Plan, Pagina4Plan, PlanNutricionalData, Comida } from "views/admin/plan/types";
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
import { obtenerEtiquetasClinicas } from "data/condicionesClinicas";
import { FICHAS_PATOLOGIAS } from "data/fichasPatologias";
import { PDFDocument } from "pdf-lib";
import { listarFichasGuardadas, FICHA_CUCHARA_ID } from "utils/fichasStore";
import { clasificarIMCPediatrico } from "utils/clasificacionIMC";
import { crearFiguraCorporal } from "utils/figuraCorporalSVG";
import { calcularEdadMeses } from "utils/zScoreCalculator";
import { edadAnios, edadTexto } from "utils/edadPaciente";
import {
  calcularEnergiaObjetivo,
  resolverDatosClinicosCalculo,
} from "views/admin/plan/utils/requerimientos";

/** Carga un archivo como bytes (XHR evita que el webview abra/descargue el PDF). */
function cargarArrayBuffer(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.responseType = "arraybuffer";
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
      else reject(new Error(`No se pudo cargar ${url} (HTTP ${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error(`Error de red al cargar ${url}`));
    xhr.send();
  });
}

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

/** Imagen de modelo pediátrico según el rango de edad del paciente. Los
 *  rangos están en el nombre de los archivos de "imagenes de modelos
 *  pediatricos" (0–28 días, 1 mes–2 años, 2–5, 5–9, 10–14, 15–19).
 *  Devuelve null para adultos (o si faltan datos). */
function imagenModeloPaciente(
  paciente: {
    edad?: string | number;
    fechaNacimiento?: string;
    sexo?: string;
  },
  /** Fecha de referencia (fecha del plan); si falta se usa la actual. */
  fechaRef?: string
): string | null {
  const femenino = (paciente.sexo || "").toLowerCase().startsWith("f");

  const ref = fechaRef ? new Date(fechaRef + "T00:00:00") : new Date();
  const fechaBase = isNaN(ref.getTime()) ? new Date() : ref;
  let dias: number | null = null;
  if (paciente.fechaNacimiento) {
    const nac = new Date(paciente.fechaNacimiento + "T00:00:00");
    if (!isNaN(nac.getTime())) {
      dias = Math.max(0, Math.floor((fechaBase.getTime() - nac.getTime()) / 86400000));
    }
  }
  const anios =
    dias !== null ? Math.floor(dias / 365) : parseInt(String(paciente.edad ?? ""), 10);
  if (isNaN(anios) || anios < 0 || anios >= 20) return null;

  if (dias !== null && dias <= 28) {
    return `/modelos-pediatricos/${
      femenino ? "01_nina_recien_nacida_0_a_28_dias.png" : "07_nino_recien_nacido_0_a_28_dias.png"
    }`;
  }
  if (anios < 2) {
    return `/modelos-pediatricos/${
      femenino ? "02_nina_lactante_1_mes_a_2_anos.png" : "08_nino_lactante_1_mes_a_2_anos.png"
    }`;
  }
  if (anios < 5) {
    return `/modelos-pediatricos/${
      femenino ? "03_nina_preescolar_2_a_5_anos.png" : "09_nino_preescolar_2_a_5_anos.png"
    }`;
  }
  if (anios < 10) {
    return `/modelos-pediatricos/${
      femenino ? "04_nina_escolar_5_a_9_anos.png" : "10_nino_escolar_5_a_9_anos.png"
    }`;
  }
  if (anios < 15) {
    return `/modelos-pediatricos/${
      femenino ? "05_nina_adolescente_10_a_14_anos.png" : "11_nino_adolescente_10_a_14_anos.png"
    }`;
  }
  return `/modelos-pediatricos/${
    femenino ? "06_nina_adolescente_15_a_19_anos.png" : "12_nino_adolescente_15_a_19_anos.png"
  }`;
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

function reemplazarPaginaDatosPaciente(
  page: HTMLElement,
  paciente: any,
  anamnesis: any,
  plan: PlanNutricionalData | null
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  while (container.firstChild) container.removeChild(container.firstChild);

  // Remove ALL child elements from the page except the text-container itself
  const childrenToRemove: HTMLElement[] = [];
  page.childNodes.forEach((child) => {
    if (child !== container && child instanceof HTMLElement) {
      childrenToRemove.push(child);
    }
  });
  childrenToRemove.forEach((el) => el.remove());

  // Hide any leftover template spans
  container.querySelectorAll<HTMLElement>(".t, span").forEach((el) => {
    el.style.visibility = "hidden";
    el.style.color = "transparent";
  });

  const PAGE_W = 909;
  const PAGE_H = 1286;
  const TEAL = "#2C5F50";
  const TURQUOISE = "#2AA198";
  const TEXT = "#222";

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "1";
  container.appendChild(cover);

  // Sabella-lavender gradient
  const headerBg = document.createElement("div");
  headerBg.style.position = "absolute";
  headerBg.style.left = "0";
  headerBg.style.top = "0";
  headerBg.style.width = `${PAGE_W}px`;
  headerBg.style.height = "145px";
  headerBg.style.background = "linear-gradient(to right, #b090c8 0%, #c8b0dc 20%, #ddd0ea 40%, #eee8f2 60%, #f8f4fa 80%, #ffffff 100%)";
  headerBg.style.zIndex = "2";

  container.appendChild(headerBg);

  // Main content wrapper
  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "0";
  wrapper.style.top = "0";
  wrapper.style.width = `${PAGE_W}px`;
  wrapper.style.height = `${PAGE_H}px`;
  wrapper.style.zIndex = "4";
  wrapper.style.padding = "0";
  wrapper.style.boxSizing = "border-box";
  wrapper.style.whiteSpace = "normal";
  wrapper.style.fontFamily = 'Georgia, "Times New Roman", serif';
  wrapper.style.color = TEXT;
  container.appendChild(wrapper);

  // Cover any leftover template green bar at the top
  const topCover = document.createElement("div");
  topCover.style.position = "absolute";
  topCover.style.left = "0";
  topCover.style.top = "128px";
  topCover.style.width = `${PAGE_W}px`;
  topCover.style.height = "20px";
  topCover.style.backgroundColor = "#fff";
  topCover.style.zIndex = "5";
  wrapper.appendChild(topCover);

  // Header
  const headerRow = document.createElement("div");
  headerRow.style.textAlign = "center";
  headerRow.style.padding = "22px 55px 0 55px";

  const titleEl = document.createElement("div");
  titleEl.style.fontSize = "46px";
  titleEl.style.fontFamily = 'Lora-Regular_1hl, serif';
  titleEl.style.color = "#3a3a3a";
  titleEl.style.letterSpacing = "-0.5px";
  titleEl.style.fontStyle = "italic";
  titleEl.textContent = "Plan de alimentación";
  headerRow.appendChild(titleEl);
  wrapper.appendChild(headerRow);

  // Thin separator below header (removed - was showing as green bar)

  // Content
  const content = document.createElement("div");
  content.style.padding = "10px 60px 30px 60px";

  // Intro text
  const intro = document.createElement("p");
  intro.style.fontSize = "16px";
  intro.style.lineHeight = "1.6";
  intro.style.color = "#666";
  intro.style.margin = "40px 10px 0";
  intro.style.fontStyle = "italic";
  intro.textContent =
    "Este plan fue diseñado para acompañar tu proceso, tratamiento y mejora de hábitos de forma preventiva, entregándote herramientas claras para apoyar tu rendimiento y recuperación de forma sostenible, sin enfoques restrictivos.";
  content.appendChild(intro);

  // Datos del paciente
  const secDatos = document.createElement("h2");
  secDatos.style.fontSize = "38px";
  secDatos.style.fontFamily = 'Lora-Regular_1hl, serif';
  secDatos.style.color = TEAL;
  secDatos.style.margin = "0 0 10px 0";
  secDatos.style.fontWeight = "normal";
  secDatos.textContent = "Datos del paciente:";
  content.appendChild(secDatos);

  const edadStr = edadTexto(paciente.fechaNacimiento, paciente.edad, "");
  const fnacStr = paciente.fechaNacimiento
    ? new Date(paciente.fechaNacimiento + "T00:00:00").toLocaleDateString("es-VE", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "";

  const addField = (label: string, value: string) => {
    if (!value) return;
    const row = document.createElement("div");
    row.style.marginBottom = "5px";
    row.style.fontSize = "24px";
    row.style.lineHeight = "1.65";
    const b = document.createElement("strong");
    b.style.fontWeight = "700";
    b.textContent = label + ":";
    row.appendChild(b);
    row.appendChild(document.createTextNode(value));
    content.appendChild(row);
  };

  addField("Nombre y apellido", paciente.nombre);
  if (edadStr) addField("Edad", edadStr);
  if (fnacStr) addField("Fecha de nacimiento", fnacStr);
  addField("Motivo de consulta", paciente.motivoConsulta);

  // Antecedentes relevantes (tags)
  const antecedentesClaves: string[] = [
    ...(Array.isArray(paciente.antecedentesClinicos?.condiciones) ? paciente.antecedentesClinicos.condiciones : []),
    ...(Array.isArray(paciente.situacionClinica?.situaciones) ? paciente.situacionClinica.situaciones : []),
    ...(Array.isArray(paciente.situacionClinica?.valoraciones) ? paciente.situacionClinica.valoraciones : [])
  ];

  if (antecedentesClaves.length > 0) {
    const etiquetas = obtenerEtiquetasClinicas(antecedentesClaves);
    if (etiquetas.length > 0) {
      const antLabel = document.createElement("div");
      antLabel.style.fontSize = "24px";
      antLabel.style.fontWeight = "700";
      antLabel.style.marginTop = "10px";
      antLabel.style.marginBottom = "6px";
      antLabel.textContent = "Antecedentes relevantes:";
      content.appendChild(antLabel);

      const tagsRow = document.createElement("div");
      tagsRow.style.display = "flex";
      tagsRow.style.flexWrap = "wrap";
      tagsRow.style.gap = "8px";
      tagsRow.style.marginBottom = "14px";
      etiquetas.forEach((etq: string) => {
        const tag = document.createElement("span");
        tag.style.fontSize = "18px";
        tag.style.padding = "6px 18px";
        tag.style.borderRadius = "14px";
        tag.style.backgroundColor = "#d6e8e4";
        tag.style.color = TEAL;
        tag.style.fontWeight = "600";
        tag.style.whiteSpace = "nowrap";
        tag.textContent = etq;
        tagsRow.appendChild(tag);
      });
      content.appendChild(tagsRow);
    }
  }

  // Tratamiento actual (tags)
  const meds = (paciente.medicamentos || "").trim();
  if (meds) {
    const medsLabel = document.createElement("div");
    medsLabel.style.fontSize = "24px";
    medsLabel.style.fontWeight = "700";
    medsLabel.style.marginTop = "4px";
    medsLabel.style.marginBottom = "6px";
    medsLabel.textContent = "Tratamiento actual:";
    content.appendChild(medsLabel);

    const medsList = meds.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
    const medsRow = document.createElement("div");
    medsRow.style.display = "flex";
    medsRow.style.flexWrap = "wrap";
    medsRow.style.gap = "8px";
    medsRow.style.marginBottom = "20px";
    medsList.forEach((m: string) => {
      const tag = document.createElement("span");
      tag.style.fontSize = "18px";
      tag.style.padding = "6px 18px";
      tag.style.borderRadius = "14px";
      tag.style.backgroundColor = "#e0deeb";
      tag.style.color = "#643070";
      tag.style.fontWeight = "500";
      tag.style.whiteSpace = "nowrap";
      tag.textContent = m;
      medsRow.appendChild(tag);
    });
    content.appendChild(medsRow);
  }

  // Comparación de alimentación
  const secComp = document.createElement("h2");
  secComp.style.fontSize = "26px";
  secComp.style.fontFamily = 'Lora-Regular_1hl, serif';
  secComp.style.color = TEAL;
  secComp.style.margin = "14px 0 12px 0";
  secComp.style.fontWeight = "normal";
  secComp.textContent = "Comparación de la alimentación actual vs. pauta propuesta";
  content.appendChild(secComp);

  // Get comparison data
  const recordatorio = anamnesis?.recordatorio24h || [];
  const filas = calcularComparacion(recordatorio, plan, anamnesis?.resumenDiaRecomendado);

  // Build table commentary side by side
  const tableWrap = document.createElement("div");
  tableWrap.style.display = "flex";
  tableWrap.style.gap = "14px";
  tableWrap.style.alignItems = "flex-start";

  // Table (left side 63%)
  const tableContainer = document.createElement("div");
  tableContainer.style.flex = "0 0 100%";

  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";
  table.style.fontSize = "15px";

  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  hr.style.backgroundColor = TURQUOISE;
  hr.style.color = "#fff";
  ["Grupo de alimentos", "Consumo actual", "Pauta propuesta", "Diferencia"].forEach((txt) => {
    const th = document.createElement("th");
    th.style.padding = "6px 8px";
    th.style.textAlign = "left";
    th.style.fontWeight = "700";
    th.style.fontSize = "15px";
    th.textContent = txt;
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  filas.forEach((f, i) => {
    const tr = document.createElement("tr");
    tr.style.backgroundColor = i % 2 === 0 ? "#f4f7f6" : "#fff";

    const tdGrupo = document.createElement("td");
    tdGrupo.style.padding = "6px 8px";
    tdGrupo.style.fontWeight = "500";
    tdGrupo.style.borderBottom = "1px solid #ebede0";
    tdGrupo.style.fontSize = "15px";
    tdGrupo.textContent = f.nombre;
    tr.appendChild(tdGrupo);

    const tdConsumo = document.createElement("td");
    tdConsumo.style.padding = "6px 8px";
    tdConsumo.style.borderBottom = "1px solid #ebede0";
    tdConsumo.style.fontSize = "15px";
    tdConsumo.textContent = f.consumido > 0 ? `${f.consumido} porciones` : "No reportado";
    tr.appendChild(tdConsumo);

    const tdPauta = document.createElement("td");
    tdPauta.style.padding = "6px 8px";
    tdPauta.style.borderBottom = "1px solid #ebede0";
    tdPauta.style.fontSize = "15px";
    tdPauta.textContent = f.pauta > 0 ? `${f.pauta} porciones/día` : "-";
    tr.appendChild(tdPauta);

    const tdDif = document.createElement("td");
    tdDif.style.padding = "6px 8px";
    tdDif.style.borderBottom = "1px solid #ebede0";
    tdDif.style.fontSize = "15px";
    tdDif.style.fontWeight = "700";
    tdDif.style.textAlign = "center";
    if (f.diferencia === 0) {
      tdDif.textContent = "✕";
    } else if (f.diferencia > 0) {
      tdDif.textContent = `↑ ${f.diferencia}`;
    } else {
      tdDif.textContent = `↓ ${Math.abs(f.diferencia)}`;
    }
    tdDif.style.color = "#000";
    tr.appendChild(tdDif);

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  tableContainer.appendChild(table);
  tableWrap.appendChild(tableContainer);

  /*
  // Commentary (right side -33%) — desactivado: no debe salir en el PDF.
  const commentary = document.createElement("div");
  commentary.style.flex = "0 0 46%";
  commentary.style.color = "#333";
  commentary.style.paddingTop = "4px";
  commentary.style.paddingLeft = "18px";
  commentary.style.boxSizing = "border-box";

  const observacionTexto = anamnesis?.observacion || plan?.pagina2?.diagnosticoIntegrado || "";
  let textoComentario = observacionTexto;
  if (!textoComentario) {
    const criticas = filas.filter((f) => Math.abs(f.diferencia) >= 1);
    if (criticas.length > 0) {
      const textoObservacion = criticas.map((f) => {
        const dir = f.diferencia > 0 ? "por encima" : "por debajo";
        return `${f.nombre}: consumo actual ${dir} de lo recomendado (${f.consumido} vs ${f.pauta} porciones).`;
      }).join(" ");
      textoComentario =
        "Se observa una alimentación con distribución poco equilibrada, destacando un consumo elevado de alimentos ricos en grasas, especialmente frutos secos, junto con una baja y poco distribuida ingesta de proteínas y cereales. " +
        textoObservacion;
    }
  }

  // Ajustar el tamaño de fuente según el largo del texto para que no se corte.
  const largoComentario = textoComentario.length;
  const fontSizeComentario = largoComentario > 1700
    ? 12
    : largoComentario > 1300
    ? 13
    : largoComentario > 1000
    ? 14
    : largoComentario > 750
    ? 15
    : largoComentario > 500
    ? 16
    : largoComentario > 320
    ? 17
    : 18;
  commentary.style.fontSize = `${fontSizeComentario}px`;
  commentary.style.lineHeight = "1.4";

  if (textoComentario) {
    const obsP = document.createElement("p");
    obsP.style.margin = "0";
    obsP.style.textAlign = "justify";
    obsP.textContent = textoComentario;
    commentary.appendChild(obsP);
  }

  tableWrap.appendChild(commentary);
  */
  content.appendChild(tableWrap);
  wrapper.appendChild(content);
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
  tricipital?: number | string;
  bicipital?: number | string;
  braquial?: number | string;
  pantorrilla?: number | string;
  plieguesCalculados?: boolean;
  riesgoMetabolico?: string;
  reservaProteica?: string;
}

function fmtNum(valor: any, decimales = 1, sufijo = ""): string {
  if (valor === undefined || valor === null || valor === "") return "—";
  const n = Number(valor);
  if (isNaN(n)) return "—";
  return `${n.toFixed(decimales)}${sufijo}`;
}

function fmtKcalDistribucion(v: any): string {
  const n = Number(v);
  return isNaN(n) ? "0" : String(Math.round(n));
}

function fmtGrDistribucion(v: any, decimales = 1): string {
  const n = Number(v);
  return isNaN(n) ? "0" : n.toFixed(decimales).replace(".", ",");
}

function fmtPctDistribucion(v: any): string {
  const n = Number(v);
  return isNaN(n) ? "0%" : `${n.toFixed(1).replace(".", ",")}%`;
}

interface SeccionGrupo {
  encabezado?: "dia" | "semana";
  dosColumnas?: boolean;
  extra?: string;
  nombre: string;
  color: string;
  /** Color del borde y del número del cuadro de porciones (por defecto, `color`). */
  colorNumero?: string;
  alimentos: string[];
  subtitulo?: string;
  nota?: string;
  libreConsumo?: boolean;
  extraJuntoALinea?: number;
  porcionesIds?: string[];
  porcionesSubgrupos?: { label: string; ids: string[] }[];
}

const PAGINA_PORCIONES_11: SeccionGrupo[] = [
  {
    nombre: "CEREALES\nY\nTUBÉRCULOS",
    color: "#70AD47",
    porcionesIds: ["cereales"],
    alimentos: [
      "1 arepa mediana 100gr peso completo (4 cdas de harina de maíz)",
      "½ taza de arroz cocido 80gr",
      "1 taza quinoa cocida 150gr",
      "½ taza de pasta cocida 80gr",
      "1 unidad mediana de papa cocida 150gr",
      "1 taza de yuca sancochada 120gr",
      "½ taza de avena 40gr",
      "½ unidad de plátano maduro 100gr",
      "4 cdas de harina de trigo 40gr",
      "1 rueda mediana de casabe 30gr",
      "½ unidad de pan canilla 50gr",
      "3 tazas de cotufas al aire 20gr",
      "1 taza de cornflakes 30gr",
      "1 paquete de club social 6 galletas (alto en grasa)",
      "4 unidades de galleta María 28gr",
      "1 taza de arvejas cocidas 160gr",
      "1 lámina de masa fácil para pastelitos 45gr",
      "1 taza de cereal de avena aros 30gr",
      "½ taza de cereal siluet original 30gr"
    ]
  },
  {
    nombre: "VERDURAS\nDE COLOR",
    color: "#5B9BD5",
    porcionesIds: ["verduras_color"],
    dosColumnas: true,
    alimentos: [
      "1 unidad regular de tomate 120gr",
      "½ taza de zanahoria cruda 50gr",
      "1 taza de berenjena cocida 100gr",
      "½ taza de cebolla 60gr",
      "1 taza de brócoli cocido 100gr",
      "1 taza de coliflor cocido 110gr",
      "5 u de espárragos 100gr",
      "1 taza de champiñones 100gr"
    ],
    nota: "Las verduras de color aportan antioxidantes y micronutrientes clave para el metabolismo energético"
  },
  {
    nombre: "VERDURAS DE HOJA\nVERDE",
    color: "#FFC000",
    porcionesIds: ["verduras_hoja"],
    alimentos: [
      "Acelga, lechuga, espinaca, repollo, apio, rúcula, pepino, calabacín, pimentón"
    ],
    libreConsumo: true
  },
  {
    nombre: "FRUTAS",
    color: "#A5A5A5",
    colorNumero: "#737373",
    porcionesIds: ["frutas"],
    dosColumnas: true,
    alimentos: [
      "1 manzana mediana 100 gr",
      "1 mango pequeño 120gr",
      "2 mandarinas 110gr",
      "1 taza de fresas 140gr",
      "1 unidad pera 100 gr",
      "1 guayaba pequeña 90gr",
      "1 naranja 120 gr",
      "½ cambur 60 gr",
      "1 durazno 130 gr",
      "1 taza de piña 120 gr",
      "½ taza de moras 120 gr",
      "½ taza de jugo de frutas/ naranja/ limón 50 ml"
    ]
  }
];

const PAGINA_PORCIONES_12: SeccionGrupo[] = [
  {
    nombre: "CARNES, \nPESCADOS\nY MARISCOS",
    color: "#ED7D31",
    porcionesIds: ["carnes_bg", "carnes_ag"],
    porcionesSubgrupos: [
      { label: "Bajo en grasa", ids: ["carnes_bg"] },
      { label: "Alto en grasa", ids: ["carnes_ag"] }
    ],
    subtitulo: "¡PESO EN COCIDO!",
    extra: "1 scoop de whey protein",
    extraJuntoALinea: 4,
    alimentos: [
      "GRUPO BAJO EN GRASAS:",
      "1 filete pequeño de pechuga de pollo sin piel 45g",
      "4 lonchas de jamón de pavo 70g",
      "1 trozo pequeño de róbalo o merluza 60g",
      "4 cdas de atún al agua 55g",
      "½ taza de camarones 60g",
      "4 unidades de clara de huevo",
      "4 cdas de carne molida magra 50g",
      "2 trozos de pulpa negra 50g (ideal para guisos)",
      "4 cdas de muchacho cuadrado y redondo 50g (desmechado)",
      "1 filete pequeño de chocozuela 55g",
      "1 trozo pequeño de solomo 55g",
      "GRUPO ALTO EN GRASAS:",
      "1 unidad pequeña de muslo de pollo con piel 60 g",
      "1 unidad pequeña de costilla de cerdo 55 g",
      "1 trozo pequeño de carne de res semi-magra 55 g",
      "4 cdas de atún en aceite 55 g",
      "2 huevos pequeños",
      "1 lámina pequeña de chuleta de cerdo 55 g",
      "3 cdas de carne molida común 50 g",
      "1 unidad pequeña de paleta 60 g",
      "1 trozo delgado pequeño de falda 60 g",
      "EMBUTIDOS:",
      "1 unidad de morcilla 60 g",
      "2 unidades de salchicha tipo viena 55 g"
    ]
  },
  {
    nombre: "LECHE Y DERIVADOS",
    color: "#44546A",
    porcionesIds: ["lacteos_bg", /* "lacteos_mg", */ "lacteos_ag"],
    porcionesSubgrupos: [
      { label: "Bajo en grasa", ids: ["lacteos_bg"] },
      { label: "Alto en grasa", ids: ["lacteos_ag"] }
    ],
    alimentos: [
      "GRUPO BAJO EN GRASAS:",
      "1 taza de leche descremada 200ml",
      "½ taza de yogurt descremado 100g",
      "½ taza de queso ricotta descremado 30g",
      "1 rebanada delgada de queso tipo paisa bajo en grasa 30g",
      "¼ taza de requesón bajo en grasa 50g",
      "GRUPO ALTO EN GRASAS:",
      "1 taza de leche entera 200ml",
      "½ taza de yogurt entero 100g",
      "1 trozo pequeño de queso tipo llanero 30g",
      "1 rebanada de queso amarillo (gouda o cheddar) 30g",
      "2 cdas de crema 30g",
      "1 cda de queso parmesano 30g"
    ],
    nota: "Preferir opciones altas en proteína y bajas en azúcar añadida."
  },
  {
    nombre: "ACEITES",
    color: "#9CC2E5",
    porcionesIds: ["aceites"],
    alimentos: [
      "1 cda de aceite de oliva virgen, canola 15ml (RECOMENDADOS)",
      "1 cda de soya/maíz/girasol 15ml",
      "1½ cucharadas de mayonesa regular 20g",
      "1½ cdas de mantequilla, margarina 24g",
      "¼ taza de crema de leche 60ml"
    ]
  },
  {
    nombre: "ALIMENTOS RICOS EN\nLÍPIDOS",
    color: "#FFD966",
    colorNumero: "#FFC000",
    porcionesIds: ["lipidos"],
    alimentos: [
      "2 cucharadas de mantequilla de maní 32 g",
      "2 cucharadas de semillas de chía o linaza 25 g",
      "2½ cucharadas de semillas de ajonjolí 25 g",
      "1/2 unidad pequeña de aguacate 90 g",
      "¼ taza de maní o merey 25 g",
      "20 unidades de almendras 25 g",
      "7 mitades de nueces 25 g"
    ]
  },
  {
    nombre: "AZÚCAR",
    color: "#9CC2E5",
    encabezado: "semana",
    porcionesIds: ["azucar"],
    alimentos: [
      "1 cucharadita de azúcar 5g",
      "1 cucharadita de miel de abeja 7 g",
      "1 cucharadita de miel de palma 7 g",
      "¼ taza de refresco regular 50ml",
      "1 cdta de azúcar 5gr",
      "¼ de la botella de 500ml de té lipton durazno - 12",
      "1 porción de chocolates con almendra, maní o cereal, chocolate, bombones, chocolate en barra"
    ],
    nota: "Masas dulces: Alfajor, bizcocho simple o relleno, pie de limón, strudel de manzana, sustancia simple o con grasa (1/4 unidad)"
  },
  {
    nombre: "LEGUMBRES",
    color: "#4472C4",
    porcionesIds: ["legumbres"],
    subtitulo: "¡PESO EN COCIDO!",
    alimentos: [
      "½ taza de caraotas negras 120gr",
      "½ taza de lentejas 120gr",
      "½ taza frijoles 120gr",
      "½ taza de garbanzos 120gr"
    ]
  }
];

const PAGINA_PORCIONES_13: SeccionGrupo[] = [];

interface PorcionGrupoLocal {
  id: string;
  nombre: string;
  cantidad: number;
}

const normalizarTitulo = (s: string): string =>
  s.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * Flecha punteada desde la esquina superior del cuadro de porciones hasta el
 * título de su subgrupo ("GRUPO BAJO/ALTO EN GRASAS"), como el documento original.
 * Debe llamarse con la sección ya insertada en el DOM (para poder medir).
 */
function dibujarFlechasSubgrupos(seccionDiv: HTMLElement): void {
  const cajas = seccionDiv.querySelectorAll<HTMLElement>("[data-caja-subgrupo]");
  if (!cajas.length) return;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const rectSeccion = seccionDiv.getBoundingClientRect();
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute(
    "style",
    "position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;"
  );

  cajas.forEach((caja) => {
    const idx = caja.getAttribute("data-caja-subgrupo");
    const titulo = seccionDiv.querySelector<HTMLElement>(
      `[data-titulo-subgrupo="${idx}"]`
    );
    if (!titulo) return;

    const rCaja = caja.getBoundingClientRect();
    const rTit = titulo.getBoundingClientRect();

    const x1 = rCaja.right - rectSeccion.left;
    const y1 = rCaja.top - rectSeccion.top + 10;
    const x2 = rTit.left - rectSeccion.left - 5;
    const y2 = rTit.top - rectSeccion.top + rTit.height / 2;
    if (x2 <= x1 + 4) return;

    const linea = document.createElementNS(SVG_NS, "line");
    linea.setAttribute("x1", String(x1));
    linea.setAttribute("y1", String(y1));
    linea.setAttribute("x2", String(x2));
    linea.setAttribute("y2", String(y2));
    linea.setAttribute("stroke", "#222");
    linea.setAttribute("stroke-width", "2");
    linea.setAttribute("stroke-dasharray", "5 4");
    linea.setAttribute("stroke-linecap", "round");
    svg.appendChild(linea);

    // Punta de flecha rellena en (x2, y2) apuntando en la dirección de la línea
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const largo = 9;
    const ancho = 0.45;
    const pA = `${x2},${y2}`;
    const pB = `${x2 - largo * Math.cos(ang - ancho)},${y2 - largo * Math.sin(ang - ancho)}`;
    const pC = `${x2 - largo * Math.cos(ang + ancho)},${y2 - largo * Math.sin(ang + ancho)}`;
    const punta = document.createElementNS(SVG_NS, "polygon");
    punta.setAttribute("points", `${pA} ${pB} ${pC}`);
    punta.setAttribute("fill", "#222");
    svg.appendChild(punta);
  });

  seccionDiv.appendChild(svg);
}

function crearPaginaPorciones(
  secciones: SeccionGrupo[],
  porciones?: PorcionGrupoLocal[],
  encabezadoPorciones: "dia" | "semana" = "dia",
  fontSize: number = 18,
  lineHeight: number = 1.15
): HTMLElement[] {
  const PAGE_W = 909;
  const PAGE_H = 1286;
  const MARGIN_LEFT = 70;
  const MARGIN_RIGHT = 50;
  const MARGIN_BOTTOM = 30;
    const BOX_WIDTH = 185;
  const NUM_COL_WIDTH = 92;
  const CONTENT_PAD = 12;
  const FONT_SIZE = fontSize;

  const TITLE_BLOCK_H = 190;
  const TOPBAR_H = 6;
  const HEADER_ROW_H = 42;
  const CONTENT_TOP = TITLE_BLOCK_H + TOPBAR_H + HEADER_ROW_H + 8;
  const CONTENT_WIDTH = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;

  /** Suma de porciones del plan para los ids indicados. */
  function cant(ids: string[]): number {
    if (!porciones || ids.length === 0) return 0;
    return ids.reduce((sum, id) => {
      const p = porciones.find((x) => x.id === id);
      return sum + (p && Number.isFinite(p.cantidad) ? p.cantidad : 0);
    }, 0);
  }

  if (!secciones || secciones.length === 0) return [];

  const pages: HTMLElement[] = [];
  let container: HTMLElement;
  let yCursor = 0;

  function dibujarEncabezado(cont: HTMLElement) {
    const tituloWrap = document.createElement("div");
    tituloWrap.style.position = "absolute";
    tituloWrap.style.left = "0";
    tituloWrap.style.top = "48px";
    tituloWrap.style.width = "100%";
    tituloWrap.style.textAlign = "center";
    cont.appendChild(tituloWrap);

    const tituloPaginas = document.createElement("div");
    tituloPaginas.style.fontSize = "44px";
    tituloPaginas.style.fontFamily = 'Georgia, "Times New Roman", serif';
    tituloPaginas.style.color = "#2C5F5D";
    tituloPaginas.style.letterSpacing = "0.5px";
    tituloPaginas.style.lineHeight = "1.25";
    tituloPaginas.style.whiteSpace = "pre-line";
    tituloPaginas.textContent = "PORCIONES SEGÚN\nREQUERIMIENTO";
    tituloWrap.appendChild(tituloPaginas);

    const tituloLinea = document.createElement("div");
    tituloLinea.style.width = "95px";
    tituloLinea.style.height = "2px";
    tituloLinea.style.backgroundColor = "#2C5F5D";
    tituloLinea.style.margin = "10px auto 0 auto";
    tituloWrap.appendChild(tituloLinea);

    const topBar = document.createElement("div");
    topBar.style.position = "absolute";
    topBar.style.top = `${TITLE_BLOCK_H}px`;
    topBar.style.left = "0";
    topBar.style.width = "100%";
    topBar.style.height = `${TOPBAR_H}px`;
    topBar.style.backgroundColor = "#2C5F5D";
    cont.appendChild(topBar);

    const headerRow = document.createElement("div");
    headerRow.style.position = "absolute";
    headerRow.style.top = `${TITLE_BLOCK_H + TOPBAR_H}px`;
    headerRow.style.left = `${MARGIN_LEFT}px`;
    headerRow.style.width = `${CONTENT_WIDTH}px`;
    headerRow.style.height = `${HEADER_ROW_H}px`;
    headerRow.style.display = "flex";
    headerRow.style.alignItems = "center";
    headerRow.style.borderBottom = "2px solid #2C5F5D";
    cont.appendChild(headerRow);

    const lblGrupo = document.createElement("div");
    lblGrupo.style.width = `${BOX_WIDTH}px`;
    lblGrupo.style.flexShrink = "0";
    lblGrupo.style.textAlign = "center";
    lblGrupo.style.fontSize = "14px";
    lblGrupo.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblGrupo.style.fontWeight = "bold";
    lblGrupo.style.color = "#2C5F5D";
    lblGrupo.style.letterSpacing = "0.5px";
    lblGrupo.style.textTransform = "uppercase";
    lblGrupo.style.padding = "4px 2px";
    lblGrupo.textContent = "GRUPO DE ALIMENTO";
    headerRow.appendChild(lblGrupo);

    // Columna central: "PORCIONES / DÍA" o "PORCIONES / semana"
    const lblPorciones = document.createElement("div");
    lblPorciones.style.width = `${NUM_COL_WIDTH}px`;
    lblPorciones.style.flexShrink = "0";
    lblPorciones.style.textAlign = "center";
    lblPorciones.style.fontSize = "14px";
    lblPorciones.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblPorciones.style.fontWeight = "bold";
    lblPorciones.style.color = "#2C5F5D";
    lblPorciones.style.letterSpacing = "0.5px";
    lblPorciones.style.lineHeight = "1.2";
    lblPorciones.style.padding = "4px 2px";
    const lblPorcionesTexto = document.createElement("div");
    lblPorcionesTexto.textContent = "PORCIONES";
    lblPorciones.appendChild(lblPorcionesTexto);
    const lblPorcionesUnidad = document.createElement("div");
    lblPorcionesUnidad.textContent = `/ ${encabezadoPorciones === "semana" ? "semana" : "DÍA"}`;
    if (encabezadoPorciones === "semana") {
      // Resaltado amarillo sobre "semana", como en el documento original
      const spanSemana = document.createElement("span");
      spanSemana.textContent = "semana";
      spanSemana.style.backgroundColor = "#FFF3B0";
      spanSemana.style.padding = "0 4px";
      lblPorcionesUnidad.textContent = "/ ";
      lblPorcionesUnidad.appendChild(spanSemana);
    }
    lblPorciones.appendChild(lblPorcionesUnidad);
    headerRow.appendChild(lblPorciones);

    const lblPorcion = document.createElement("div");
    lblPorcion.style.flex = "1";
    lblPorcion.style.textAlign = "center";
    lblPorcion.style.fontSize = "14px";
    lblPorcion.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblPorcion.style.fontWeight = "bold";
    lblPorcion.style.color = "#2C5F5D";
    lblPorcion.style.letterSpacing = "0.5px";
    lblPorcion.style.padding = "4px 2px";
    lblPorcion.textContent = "1 PORCIÓN EQUIVALE A:";
    headerRow.appendChild(lblPorcion);
  }

  function nuevaPagina(): HTMLElement {
    const page = document.createElement("div");
    page.className = "page";
    page.style.position = "relative";
    page.style.width = `${PAGE_W}px`;
    page.style.height = `${PAGE_H}px`;
    page.style.overflow = "hidden";
    page.style.backgroundColor = "#fff";
    page.style.flexShrink = "0";

    const cont = document.createElement("div");
    cont.className = "text-container";
    cont.style.position = "relative";
    cont.style.width = "100%";
    cont.style.height = "100%";
    cont.style.overflow = "hidden";
    page.appendChild(cont);

    dibujarEncabezado(cont);
    pages.push(page);
    container = cont;
    yCursor = CONTENT_TOP;
    return cont;
  }

  function lineaAlimento(texto: string, _colWidth: number): HTMLElement {
    const esTituloGrupo = texto.endsWith(":");
    const linea = document.createElement("div");
    linea.style.fontSize = `${FONT_SIZE}px`;
    linea.style.fontFamily = 'Georgia, "Times New Roman", serif';
    linea.style.color = "#111";
    linea.style.lineHeight = String(lineHeight);
    linea.style.whiteSpace = "normal";
    linea.style.marginTop = esTituloGrupo ? "5px" : "0";
    linea.textContent = esTituloGrupo ? texto : `• ${texto}`;
    return linea;
  }

  function construirSeccion(sec: SeccionGrupo): HTMLElement {
    const seccionDiv = document.createElement("div");
    seccionDiv.style.display = "flex";
    seccionDiv.style.alignItems = "stretch";
    seccionDiv.style.width = `${CONTENT_WIDTH}px`;
    seccionDiv.style.pageBreakInside = "avoid";
    seccionDiv.style.breakInside = "avoid";
    // Ancla de las flechas punteadas (SVG absoluto) a esta sección
    seccionDiv.style.position = "relative";

    const box = document.createElement("div");
    box.style.width = `${BOX_WIDTH}px`;
    box.style.flexShrink = "0";
    box.style.backgroundColor = sec.color;
    box.style.display = "flex";
    box.style.alignItems = "center";
    box.style.justifyContent = "center";
    box.style.padding = "4px 4px";
    box.style.boxSizing = "border-box";
    seccionDiv.appendChild(box);

    const boxLabel = document.createElement("div");
    boxLabel.style.color = "#fff";
    boxLabel.style.fontSize = "20px";
    boxLabel.style.fontFamily = 'Georgia, "Times New Roman", serif';
    boxLabel.style.textAlign = "center";
    boxLabel.style.letterSpacing = "0.5px";
    boxLabel.style.whiteSpace = "normal";
    boxLabel.style.lineHeight = "1.0";
    boxLabel.style.maxWidth = `${BOX_WIDTH - 12}px`;

    const nombreGrupo = sec.nombre.replace(/\n/g, " ");
    const gruposRotados = new Set([
      "AZÚCAR",
      "LECHE Y DERIVADOS",
      "CARNES, PESCADOS Y MARISCOS",
       "CEREALES Y TUBÉRCULOS",
     ]);
    const rotarTitulo = gruposRotados.has(nombreGrupo);

    if (rotarTitulo) {
      boxLabel.style.whiteSpace = "nowrap";
      boxLabel.style.writingMode = "vertical-rl";
      boxLabel.style.transform = "rotate(180deg)";
    }
    boxLabel.textContent = nombreGrupo;
    box.appendChild(boxLabel);

    // ── Columna central: cuadro(s) con el número de porciones ──
    // Los cuadros se estiran a toda la altura de la fila, como en el documento
    // original: un cuadro solo, o dos apilados cuando hay subgrupos.
    const colorNumero = sec.colorNumero || sec.color;
    const numCol = document.createElement("div");
    numCol.style.width = `${NUM_COL_WIDTH}px`;
    numCol.style.flexShrink = "0";
    numCol.style.display = "flex";
    numCol.style.flexDirection = "column";
    numCol.style.alignItems = "stretch";
    numCol.style.gap = "6px";
    numCol.style.boxSizing = "border-box";
    numCol.style.padding = "2px 6px";
    seccionDiv.appendChild(numCol);

    const crearCuadroPorcion = (valor: number): HTMLElement => {
      // Formato del documento original: 0.5 → "1/2", 1.5 → "1½"
      let texto: string;
      if (Number.isFinite(valor)) {
        const entero = Math.floor(valor);
        const frac = valor - entero;
        if (Math.abs(frac - 0.5) < 0.01) {
          texto = entero === 0 ? "1/2" : `${entero}½`;
        } else if (Number.isInteger(valor)) {
          texto = String(valor);
        } else {
          texto = valor.toFixed(1).replace(".", ",");
        }
      } else {
        texto = "0";
      }
      const cuadro = document.createElement("div");
      cuadro.style.flex = "1";
      cuadro.style.width = "100%";
      cuadro.style.minHeight = "58px";
      cuadro.style.boxSizing = "border-box";
      cuadro.style.backgroundColor = "#fff";
      cuadro.style.border = `2px solid ${colorNumero}`;
      cuadro.style.display = "flex";
      cuadro.style.alignItems = "center";
      cuadro.style.justifyContent = "center";
      cuadro.style.padding = "4px 2px";
      const num = document.createElement("span");
      // Números grandes: se reduce el tamaño solo para textos largos ("1,5")
       num.style.fontSize = texto.length >= 3 ? "30px" : texto.length === 2 ? "44px" : "58px";
      num.style.fontFamily = 'Georgia, "Times New Roman", serif';
      num.style.fontWeight = "bold";
      num.style.color = colorNumero;
      num.style.lineHeight = "1";
      num.textContent = texto;
      cuadro.appendChild(num);
      return cuadro;
    };

    if (sec.porcionesSubgrupos && sec.porcionesSubgrupos.length > 0) {
      sec.porcionesSubgrupos.forEach((sg, idx) => {
        const cuadro = crearCuadroPorcion(cant(sg.ids));
        cuadro.setAttribute("data-caja-subgrupo", String(idx));
        numCol.appendChild(cuadro);
      });
    } else if (sec.porcionesIds && sec.porcionesIds.length > 0) {
      numCol.appendChild(crearCuadroPorcion(cant(sec.porcionesIds)));
    } else {
      // Sin porciones configuradas: columna vacía para mantener la alineación
      const vacio = document.createElement("div");
      vacio.style.flex = "1";
      numCol.appendChild(vacio);
    }

    const secContent = document.createElement("div");
    secContent.style.flex = "1";
    // Las secciones con subgrupos dejan más espacio a la izquierda para que la
    // flecha punteada tenga recorrido hasta el título del grupo de grasa.
    const gapFlecha = sec.porcionesSubgrupos && sec.porcionesSubgrupos.length > 0 ? 28 : 0;
    secContent.style.paddingLeft = `${CONTENT_PAD + gapFlecha}px`;
    secContent.style.paddingTop = "4px";
    secContent.style.paddingBottom = "4px";
    secContent.style.minWidth = "0";
    secContent.style.overflow = "hidden";
    secContent.style.overflowWrap = "anywhere";
    secContent.style.wordBreak = "break-word";
    seccionDiv.appendChild(secContent);

    if (sec.subtitulo) {
      const sub = document.createElement("div");
       sub.style.fontSize = "16px";
      sub.style.fontFamily = 'Georgia, "Times New Roman", serif';
      sub.style.fontWeight = "bold";
      sub.style.color = "#222";
      sub.style.letterSpacing = "0.5px";
       sub.style.marginBottom = "4px";
      sub.textContent = sec.subtitulo;
      secContent.appendChild(sub);
    }

    if (sec.extra) {
      const extraEl = document.createElement("div");
      extraEl.style.fontSize = `${FONT_SIZE}px`;
      extraEl.style.fontFamily = '"Lora-Regular_1h3", serif';
      extraEl.style.color = "#333";
       extraEl.style.textAlign = "right";
       extraEl.style.lineHeight = "1.45";
       extraEl.style.marginBottom = "4px";
      extraEl.textContent = `${sec.extra}`;
      secContent.appendChild(extraEl);
    }

    if (sec.dosColumnas) {
      const mitad = Math.ceil(sec.alimentos.length / 2);
      const colIzq = sec.alimentos.slice(0, mitad);
      const colDer = sec.alimentos.slice(mitad);

      const fila = document.createElement("div");
      fila.style.display = "flex";
      fila.style.gap = "12px";
      secContent.appendChild(fila);

      const colIzqDiv = document.createElement("div");
      colIzqDiv.style.flex = "1";
      colIzqDiv.style.minWidth = "0";
      colIzq.forEach((a) => colIzqDiv.appendChild(lineaAlimento(a, 0)));
      fila.appendChild(colIzqDiv);

      const colDerDiv = document.createElement("div");
      colDerDiv.style.flex = "1";
      colDerDiv.style.minWidth = "0";
      colDer.forEach((a) => colDerDiv.appendChild(lineaAlimento(a, 0)));
      fila.appendChild(colDerDiv);
    } else {
      sec.alimentos.forEach((a) => secContent.appendChild(lineaAlimento(a, 0)));
    }

    if (sec.nota) {
      const notaEl = document.createElement("div");
       notaEl.style.fontSize = "13px";
      notaEl.style.fontFamily = '"Lora-Italic_1hh", serif';
       notaEl.style.color = "#E65100";
       notaEl.style.lineHeight = "1.45";
        notaEl.style.whiteSpace = "normal";
        notaEl.style.maxWidth = "100%";
        notaEl.style.marginTop = "5px";
      notaEl.textContent = sec.nota;
      secContent.appendChild(notaEl);
    }

    if (sec.libreConsumo) {
      const lc = document.createElement("div");
       lc.style.fontSize = "16px";
      lc.style.fontFamily = '"OpenSans-Bold_1j6", sans-serif';
      lc.style.color = "#388E3C";
      lc.style.letterSpacing = "0.5px";
      lc.style.marginTop = "4px";
      lc.textContent = "LIBRE CONSUMO";
      secContent.appendChild(lc);
    }

    // Marca los títulos de subgrupo ("GRUPO BAJO/ALTO EN GRASAS:") para poder
    // apuntarles con la flecha desde su cuadro de porciones.
    if (sec.porcionesSubgrupos && sec.porcionesSubgrupos.length > 0) {
      secContent.querySelectorAll("div").forEach((el) => {
        const texto = (el.textContent || "").trim();
        if (!texto.endsWith(":")) return;
        const norm = normalizarTitulo(texto);
        const idx = sec.porcionesSubgrupos!.findIndex((sg) =>
          norm.includes(normalizarTitulo(sg.label))
        );
        if (idx >= 0) el.setAttribute("data-titulo-subgrupo", String(idx));
      });
    }

    return seccionDiv;
  }

  function crearFilaEncabezado(encabezadoPorciones: "dia" | "semana"): HTMLElement {
    const headerRow = document.createElement("div");
    headerRow.style.width = `${CONTENT_WIDTH}px`;
    headerRow.style.height = `${HEADER_ROW_H}px`;
    headerRow.style.display = "flex";
    headerRow.style.alignItems = "center";
    headerRow.style.borderBottom = "2px solid #2C5F5D";
    headerRow.style.marginBottom = "6px";

    const lblGrupo = document.createElement("div");
    lblGrupo.style.width = `${BOX_WIDTH}px`;
    lblGrupo.style.flexShrink = "0";
    lblGrupo.style.textAlign = "center";
    lblGrupo.style.fontSize = "14px";
    lblGrupo.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblGrupo.style.fontWeight = "bold";
    lblGrupo.style.color = "#2C5F5D";
    lblGrupo.style.letterSpacing = "0.5px";
    lblGrupo.style.textTransform = "uppercase";
    lblGrupo.style.padding = "4px 2px";
    lblGrupo.textContent = "GRUPO DE ALIMENTO";
    headerRow.appendChild(lblGrupo);

    const lblPorciones = document.createElement("div");
    lblPorciones.style.width = `${NUM_COL_WIDTH}px`;
    lblPorciones.style.flexShrink = "0";
    lblPorciones.style.textAlign = "center";
    lblPorciones.style.fontSize = "14px";
    lblPorciones.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblPorciones.style.fontWeight = "bold";
    lblPorciones.style.color = "#2C5F5D";
    lblPorciones.style.letterSpacing = "0.5px";
    lblPorciones.style.lineHeight = "1.2";
    lblPorciones.style.padding = "4px 2px";
    const t1 = document.createElement("div");
    t1.textContent = "PORCIONES";
    lblPorciones.appendChild(t1);
    const t2 = document.createElement("div");
    if (encabezadoPorciones === "semana") {
      const spanSemana = document.createElement("span");
      spanSemana.textContent = "semana";
      spanSemana.style.backgroundColor = "#FFF3B0";
      spanSemana.style.padding = "0 4px";
      t2.textContent = "/ ";
      t2.appendChild(spanSemana);
    } else {
      t2.textContent = "/ DÍA";
    }
    lblPorciones.appendChild(t2);
    headerRow.appendChild(lblPorciones);

    const lblPorcion = document.createElement("div");
    lblPorcion.style.flex = "1";
    lblPorcion.style.textAlign = "center";
    lblPorcion.style.fontSize = "14px";
    lblPorcion.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblPorcion.style.fontWeight = "bold";
    lblPorcion.style.color = "#2C5F5D";
    lblPorcion.style.letterSpacing = "0.5px";
    lblPorcion.style.padding = "4px 2px";
    lblPorcion.textContent = "1 PORCIÓN EQUIVALE A:";
    headerRow.appendChild(lblPorcion);

    return headerRow;
  }

  const medidor = document.createElement("div");
  medidor.style.position = "fixed";
  medidor.style.left = "-99999px";
  medidor.style.top = "0";
  medidor.style.visibility = "hidden";
  document.body.appendChild(medidor);

  nuevaPagina();

  secciones.forEach((sec) => {
    if (sec.encabezado) {
      const hdr = crearFilaEncabezado(sec.encabezado);
      medidor.appendChild(hdr);
      const altoHdr = hdr.getBoundingClientRect().height;
      medidor.removeChild(hdr);
      if (yCursor + altoHdr > PAGE_H - MARGIN_BOTTOM && yCursor > CONTENT_TOP) {
        nuevaPagina();
      }
      hdr.style.position = "absolute";
      hdr.style.left = `${MARGIN_LEFT}px`;
      hdr.style.top = `${yCursor}px`;
      container.appendChild(hdr);
      yCursor += altoHdr + 6;
    }

    const seccionDiv = construirSeccion(sec);
    medidor.appendChild(seccionDiv);
    dibujarFlechasSubgrupos(seccionDiv);
    const altoSeccion = seccionDiv.getBoundingClientRect().height;
    medidor.removeChild(seccionDiv);

    if (yCursor + altoSeccion > PAGE_H - MARGIN_BOTTOM && yCursor > CONTENT_TOP) {
      nuevaPagina();
    }

    seccionDiv.style.position = "absolute";
    seccionDiv.style.left = `${MARGIN_LEFT}px`;
    seccionDiv.style.top = `${yCursor}px`;
    container.appendChild(seccionDiv);

    yCursor += altoSeccion + 8;
  });

  document.body.removeChild(medidor);
  return pages;
}

function tintHex(hex: string, t = 0.62): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgb(${Math.round(r + (255 - r) * t)}, ${Math.round(g + (255 - g) * t)}, ${Math.round(b + (255 - b) * t)})`;
}

function fmtPorcionNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1).replace(".", ",");
}

function parseDistValor(v: number | string | undefined): { n: number; tag: string } {
  if (v === undefined || v === null || v === "") return { n: 0, tag: "" };
  if (typeof v === "number") return { n: v, tag: "" };
  const s = String(v).trim();
  const m = s.match(/^([\d]+(?:[.,]\d+)?)\s*(AG|BG)?$/i);
  if (!m) return { n: 0, tag: "" };
  return { n: parseFloat(m[1].replace(",", ".")), tag: (m[2] || "").toUpperCase() };
}

function etiquetarGrasa(
  porComida: Record<string, number>,
  agTotal: number,
  bgTotal: number
): Record<string, string> {
  const out: Record<string, string> = {
    desayuno: "",
    meriendaAM: "",
    almuerzo: "",
    meriendaPM: "",
    cena: "",
  };
  let ag = agTotal;
  let bg = bgTotal;
  const ordenBG: string[] = ["almuerzo", "meriendaPM", "meriendaAM", "cena", "desayuno"];

  ordenBG.forEach((c) => {
    const n = porComida[c];
    if (n <= 0) return;
    if (bg >= n) {
      out[c] = `${fmtPorcionNum(n)}BG`;
      bg -= n;
    } else if (ag >= n) {
      out[c] = `${fmtPorcionNum(n)}AG`;
      ag -= n;
    } else if (bg > 0) {
      out[c] = `${fmtPorcionNum(n)}BG`;
      bg = 0;
    } else if (ag > 0) {
      out[c] = `${fmtPorcionNum(n)}AG`;
      ag = 0;
    } else {
      out[c] = fmtPorcionNum(n);
    }
  });
  return out;
}

function crearPaginaDistribucionPorcionesDia(planData: any): HTMLElement {
  const PAGE_W = 2200;
  const PAGE_H = 1237;
  const VERDE = "#275061";

  const page = document.createElement("section");
  page.className = "page";
  page.setAttribute("style", `width: ${PAGE_W}px; height: ${PAGE_H}px;`);

  const container = document.createElement("div");
  container.className = "text-container";
  container.style.position = "relative";
  container.style.width = `${PAGE_W}px`;
  container.style.height = `${PAGE_H}px`;
  container.style.backgroundColor = "#fff";
  container.style.overflow = "hidden";
  page.appendChild(container);

  const titulo = document.createElement("div");
  titulo.style.position = "absolute";
  titulo.style.left = "0";
  titulo.style.top = "32px";
  titulo.style.width = "100%";
  titulo.style.textAlign = "center";
  titulo.style.fontFamily = '"Lora-Regular_1h3", serif';
  titulo.style.fontSize = "58px";
  titulo.style.color = VERDE;
  titulo.style.letterSpacing = "0.5px";
  titulo.style.lineHeight = "1.12";
  titulo.style.whiteSpace = "pre-line";
  titulo.textContent = "DISTRIBUCIÓN DE PORCIONES POR DÍA";
  container.appendChild(titulo);

  const linea = document.createElement("div");
  linea.style.position = "absolute";
  linea.style.left = "50%";
  linea.style.top = "172px";
  linea.style.transform = "translateX(-50%)";
  linea.style.width = "780px";
  linea.style.height = "5px";
  linea.style.backgroundColor = VERDE;
  container.appendChild(linea);

  const sub = document.createElement("div");
  sub.style.position = "absolute";
  sub.style.left = "0";
  sub.style.top = "188px";
  sub.style.width = "100%";
  sub.style.textAlign = "center";
  sub.style.fontFamily = '"Lora-Italic_1hh", serif';
  sub.style.fontSize = "38px";
  sub.style.color = VERDE;
  sub.textContent = "Plan de alimentación";
  container.appendChild(sub);

  const horasDefault: Record<string, string> = {
    desayuno: "8:00AM",
    meriendaAM: "10:00AM",
    almuerzo: "1:00PM",
    meriendaPM: "4:00PM",
    cena: "7:00PM",
  };

  const horaCol = (c: string) => {
    const h = (planData.ejemplosMenu?.[c]?.hora || "").replace(/\s+/g, "");
    return h || horasDefault[c];
  };

  const columnas = [
    { key: "total", titulo: "TOTAL", subtitulo: "Porciones/Día" },
    { key: "desayuno", titulo: "Desayuno", subtitulo: horaCol("desayuno") },
    { key: "meriendaAM", titulo: "Merienda", subtitulo: horaCol("meriendaAM") },
    { key: "almuerzo", titulo: "Almuerzo", subtitulo: horaCol("almuerzo") },
    { key: "meriendaPM", titulo: "Merienda", subtitulo: horaCol("meriendaPM") },
    { key: "cena", titulo: "Cena", subtitulo: horaCol("cena") },
  ];

  const cant = (ids: string[]) =>
    ids.reduce((s, id) => s + (planData.porciones?.find((p: any) => p.id === id)?.cantidad || 0), 0);

  const filas: any[] = [
    { label: "Cereales", color: "#C4783A", grupo: "cereales", totalIds: ["cereales"] },
    { label: "Verduras de hoja verde", color: "#F5C518", grupo: "verdurasHoja", totalIds: ["verduras_hoja"] },
    { label: "Verduras de color", color: "#FF8A3D", grupo: "verdurasColor", totalIds: ["verduras_color"] },
    { label: "Frutas", color: "#E53935", grupo: "frutas", totalIds: ["frutas"] },
    { label: "Carnes, pescados o mariscos AG", color: "#1A4A9C", grupo: "carnesAG", totalIds: ["carnes_ag"] },
    { label: "Carnes, pescados o mariscos BG", color: "#1A4A9C", grupo: "carnesBG", totalIds: ["carnes_bg"] },
    { label: "Leche y derivados", color: "#7EC8C8", grupo: "lacteos", totalIds: ["lacteos_ag", /* "lacteos_mg", */ "lacteos_bg"], grasa: true },
    { label: "Alimentos ricos en lípidos", color: "#2E7D32", grupo: "lipidos", totalIds: ["lipidos"] },
    { label: "Aceites", color: "#4A7A7A", grupo: "aceites", totalIds: ["aceites"] },
    { label: "Azúcar", color: "#CE93D8", totalIds: ["azucar"], semanal: true },
    { label: "Legumbres", color: "#587FD8", totalIds: ["legumbres"], semanal: true },
  ];

  const comidasOrdenLocal: Comida[] = ["desayuno", "meriendaAM", "almuerzo", "meriendaPM", "cena"];
  const etiquetasGrasa: any = {};

  filas.filter((f) => f.grasa && f.grupo).forEach((f) => {
    const porComida: any = {};
    const tagsExistentes: any = {};
    let yaTieneTags = false;

    comidasOrdenLocal.forEach((c) => {
      const parsed = parseDistValor(planData.distribucion?.[c]?.[f.grupo]);
      porComida[c] = parsed.n;
      if (parsed.tag) {
        tagsExistentes[c] = `${fmtPorcionNum(parsed.n)}${parsed.tag}`;
        yaTieneTags = true;
      }
    });

    if (yaTieneTags) {
      const map: any = {};
      comidasOrdenLocal.forEach((c) => {
        map[c] = tagsExistentes[c] || (porComida[c] > 0 ? fmtPorcionNum(porComida[c]) : "");
      });
      etiquetasGrasa[f.grupo!] = map;
    } else if (f.grupo === "lacteos") {
      etiquetasGrasa[f.grupo] = etiquetarGrasa(porComida, cant(["lacteos_ag"]), cant(["lacteos_bg"]));
    }
  });

  const GRID_W = 1680;
  const grid = document.createElement("div");
  grid.style.position = "absolute";
  grid.style.left = `${(PAGE_W - GRID_W) / 2}px`;
  grid.style.top = "240px";
  grid.style.width = `${GRID_W}px`;
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "420px 120px 40px repeat(5, 1fr)";
  grid.style.gridTemplateRows = "70px repeat(10, 62px)";
  grid.style.columnGap = "10px";
  grid.style.rowGap = "8px";
  grid.style.alignItems = "stretch";
  container.appendChild(grid);

  const celdaVacia = () => {
    const d = document.createElement("div");
    grid.appendChild(d);
    return d;
  };

  celdaVacia();
  columnas.forEach((col, i) => {
    const h = document.createElement("div");
    h.style.gridRow = "1";
    h.style.gridColumn = i === 0 ? "2" : String(i + 3);
    h.style.display = "flex";
    h.style.flexDirection = "column";
    h.style.alignItems = "center";
    h.style.justifyContent = "flex-end";
    h.style.paddingBottom = "6px";
    h.style.fontFamily = 'Georgia, "Times New Roman", serif';
    h.style.color = "#333";
    h.style.textAlign = "center";
    h.style.lineHeight = "1.15";

    const t1 = document.createElement("div");
    t1.style.fontSize = "20px";
    t1.style.fontWeight = "bold";
    t1.textContent = col.titulo;
    h.appendChild(t1);

    const t2 = document.createElement("div");
    t2.style.fontSize = "16px";
    t2.textContent = col.subtitulo;
    h.appendChild(t2);

    grid.appendChild(h);
  });

  filas.forEach((fila, ri) => {
    const row = ri + 2;
    const label = document.createElement("div");
    label.style.gridColumn = "1";
    label.style.gridRow = String(row);
    label.style.backgroundColor = fila.color;
    label.style.color = "#fff";
    label.style.display = "flex";
    label.style.alignItems = "center";
    label.style.padding = "0 16px";
    label.style.fontFamily = 'Georgia, "Times New Roman", serif';
    label.style.fontSize = "26px";
    label.style.fontWeight = "bold";
    label.style.whiteSpace = "normal";
    label.style.lineHeight = "1.15";
    label.textContent = fila.label;
    grid.appendChild(label);

    const total = document.createElement("div");
    total.style.gridColumn = "2";
    total.style.gridRow = String(row);
    total.style.backgroundColor = "#E6E6E6";
    total.style.display = "flex";
    total.style.alignItems = "center";
    total.style.justifyContent = "center";
    total.style.fontFamily = 'Georgia, "Times New Roman", serif';
    total.style.fontSize = "38px";
    total.style.fontWeight = "bold";
    total.style.color = "#111";
    total.textContent = fmtPorcionNum(cant(fila.totalIds));
    grid.appendChild(total);

    if (!fila.semanal) {
      comidasOrdenLocal.forEach((c, ci) => {
        const cell = document.createElement("div");
        cell.style.gridColumn = String(ci + 4);
        cell.style.gridRow = String(row);
        cell.style.backgroundColor = tintHex(fila.color, 0.55);
        cell.style.display = "flex";
        cell.style.alignItems = "center";
        cell.style.justifyContent = "center";
        cell.style.fontFamily = 'Georgia, "Times New Roman", serif';
        cell.style.fontSize = "34px";
        cell.style.fontWeight = "bold";
        cell.style.color = "#111";

        if (fila.grupo) {
          const parsed = parseDistValor(planData.distribucion?.[c]?.[fila.grupo]);
          if (parsed.tag && parsed.n > 0) {
            cell.textContent = `${fmtPorcionNum(parsed.n)}${parsed.tag}`;
          } else if (fila.grasa && etiquetasGrasa[fila.grupo]?.[c]) {
            cell.textContent = etiquetasGrasa[fila.grupo]![c];
          } else {
            cell.textContent = parsed.n > 0 ? fmtPorcionNum(parsed.n) : "";
          }
        }
        grid.appendChild(cell);
      });
    }
  });

  const brace = document.createElement("div");
  brace.style.gridColumn = "3";
  brace.style.gridRow = "11/13";
  brace.style.display = "flex";
  brace.style.alignItems = "center";
  brace.style.justifyContent = "center";
  brace.style.fontFamily = "Georgia, serif";
  brace.style.fontSize = "92px";
  brace.style.lineHeight = "0.8";
  brace.style.color = "#333";
  brace.style.fontWeight = "normal";
  brace.textContent = "{";
  grid.appendChild(brace);

  const xSemana = document.createElement("div");
  xSemana.style.gridColumn = "4/6";
  xSemana.style.gridRow = "11/13";
  xSemana.style.display = "flex";
  xSemana.style.alignItems = "center";
  xSemana.style.fontFamily = 'Georgia, "Times New Roman", serif';
  xSemana.style.fontSize = "26px";
  xSemana.style.color = "#111";
  xSemana.style.paddingLeft = "4px";
  xSemana.style.whiteSpace = "normal";
  xSemana.textContent = "x semana";
  grid.appendChild(xSemana);

  const leyenda = document.createElement("div");
  leyenda.style.gridColumn = "6/8";
  leyenda.style.gridRow = "11/13";
  leyenda.style.display = "flex";
  leyenda.style.flexDirection = "column";
  leyenda.style.justifyContent = "center";
  leyenda.style.fontFamily = 'Georgia, "Times New Roman", serif';
  leyenda.style.fontSize = "22px";
  leyenda.style.color = "#111";
  leyenda.style.lineHeight = "1.45";
  leyenda.innerHTML = "<div>BG: Bajo en grasa</div><div>AG: Alto en grasa</div>";
  grid.appendChild(leyenda);

  return page;
}

function crearPaginaDistribucionCalorica(planData: any, paciente: any, antropometriaVigente?: any): HTMLElement | null {
  const PAGE_W = 2200;
  const PAGE_H = 1237;
  const VERDE = "#2C5F5D";
  const PIE_LIPIDOS = "#06B6D4";
  const PIE_PROTEINAS = "#0E7490";
  const PIE_CARBOHIDRATOS = "#A855F7";
  const TEXT = "#111";

  const page = document.createElement("section");
  page.className = "page";
  page.setAttribute("style", `width: ${PAGE_W}px; height: ${PAGE_H}px;`);

  const container = document.createElement("div");
  container.className = "text-container";
  page.appendChild(container);

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  const content = document.createElement("div");
  content.style.position = "absolute";
  content.style.left = "0";
  content.style.top = "0";
  content.style.width = `${PAGE_W}px`;
  content.style.height = `${PAGE_H}px`;
  content.style.zIndex = "3";
  content.style.display = "flex";
  content.style.flexDirection = "column";
  content.style.whiteSpace = "normal";
  content.style.fontFamily = '"Lora-Regular_1hl", serif';
  content.style.color = TEXT;
  container.appendChild(content);

  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.alignItems = "center";
  header.style.justifyContent = "center";
  header.style.width = "100%";
  header.style.height = "120px";
  header.style.flexShrink = "0";
  header.style.backgroundColor = "#8FB8B9";
  header.style.padding = "0 10px";
  header.style.boxSizing = "border-box";
  header.style.borderBottom = "4px solid #2C5F5D";
  content.appendChild(header);

  const tituloHeader = document.createElement("div");
  tituloHeader.style.textAlign = "center";
  tituloHeader.style.fontSize = "36px";
  tituloHeader.style.fontFamily = '"Lora-Regular_1h3", serif';
  tituloHeader.style.color = "#000";
  tituloHeader.style.letterSpacing = "-1.5px";
  tituloHeader.style.textTransform = "uppercase";
  tituloHeader.textContent = "DISTRIBUCIÓN DE LA MOLÉCULA CALÓRICA";
  header.appendChild(tituloHeader);

  const body = document.createElement("div");
  body.style.flex = "1";
  body.style.display = "flex";
  body.style.flexDirection = "column";
  body.style.justifyContent = "center";
  body.style.padding = "40px 90px 60px 90px";
  body.style.boxSizing = "border-box";
  content.appendChild(body);

  const titulo = document.createElement("h1");
  titulo.style.margin = "0 0 20px 0";
  titulo.style.fontSize = "42px";
  titulo.style.fontFamily = '"Lora-Bold_1hm", serif';
  titulo.style.color = VERDE;
  titulo.style.fontWeight = "normal";
  titulo.textContent = "Requerimientos nutricionales";
  body.appendChild(titulo);

  const desc = document.createElement("p");
  desc.style.margin = "0 44px 0";
  desc.style.fontSize = "17px";
  desc.style.lineHeight = "1.7";
  desc.style.color = "#444";
  desc.style.textAlign = "justify";
  desc.textContent = "Los requerimientos nutricionales fueron estimados considerando su edad, estado nutricional actual, composición corporal, nivel de actividad física y antecedentes clínicos y metabólicos, incluyendo obesidad grado I, hipertensión arterial, hipercolesterolemia, hipotiroidismo y osteoporosis. Estos valores servirán como guía para estructurar una alimentación que permita cubrir sus necesidades nutricionales, favorecer una reducción progresiva de la masa grasa, preservar su masa muscular y contribuir al cuidado de su salud ósea y cardiometabólica, pudiendo ajustarse progresivamente de acuerdo con su evolución clínica, antropométrica, bioquímica y nutricional.";
  body.appendChild(desc);

  const macros = planData?.pagina2?.macronutrientes || {};
  const energia = fmtKcalDistribucion(macros.energia);
  const proteinas = fmtGrDistribucion(macros.proteinas, 1);
  const lipidos = fmtGrDistribucion(macros.lipidos, 2);
  const carbohidratos = fmtGrDistribucion(macros.carbohidratos, 0);

  const energiaMacros = Number(macros.energia) || 0;
  const pctP = energiaMacros > 0
    ? ((Number(macros.proteinas) || 0) * 4 / energiaMacros) * 100
    : Number(macros.pctProteinas) || 25;
  const pctC = energiaMacros > 0
    ? ((Number(macros.carbohidratos) || 0) * 4 / energiaMacros) * 100
    : Number(macros.pctCarbohidratos) || 50;
  const pctL = energiaMacros > 0
    ? ((Number(macros.lipidos) || 0) * 9 / energiaMacros) * 100
    : Number(macros.pctLipidos) || 25;
  const totalPct = pctP + pctC + pctL || 100;

  const aL = (pctL / totalPct) * 100;
  const aP = (pctP / totalPct) * 100;
  const aC = (pctC / totalPct) * 100;

  const row = document.createElement("div");
  row.style.display = "flex";
  row.style.alignItems = "center";
  row.style.justifyContent = "space-between";
  row.style.gap = "40px";
  row.style.marginTop = "20px";
  body.appendChild(row);

  const colValores = document.createElement("div");
  colValores.style.width = "380px";
  colValores.style.flexShrink = "0";
  row.appendChild(colValores);

  function lineaValor(label: string, valor: string) {
    const p = document.createElement("p");
    p.style.margin = "14px 0";
    p.style.fontSize = "28px";
    p.style.fontFamily = '"Lora-Regular_1hl", serif';
    p.style.color = TEXT;

    const lbl = document.createElement("span");
    lbl.style.fontFamily = '"Lora-Bold_1hm", serif';
    lbl.style.color = VERDE;
    lbl.textContent = label + ": ";

    const val = document.createElement("span");
    val.style.fontFamily = '"Lora-Bold_1hm", serif';
    val.textContent = valor;

    p.appendChild(lbl);
    p.appendChild(val);
    return p;
  }

  colValores.appendChild(lineaValor("Energía", `${energia} Kcal`));
  // TEMPORAL: filas adicionales del PDF v2 desactivadas; se conservan para reactivarlas después.
  if (false) {
  const cfgEnergiaPdf = planData?.pagina2?.configEnergia;
  if (cfgEnergiaPdf && planData?.datosPaciente && planData?.datosAntropometricos) {
    const datosPdf = resolverDatosClinicosCalculo(
      planData.datosPaciente,
      planData.datosAntropometricos,
      { edad: String(edadAnios(paciente?.fechaNacimiento, paciente?.edad) ?? ""), sexo: paciente?.sexo || "" },
      antropometriaVigente
    );
    const calcEPdf = calcularEnergiaObjetivo(
      cfgEnergiaPdf,
      datosPdf.paciente,
      datosPdf.antropometria
    );
    const kcalHabituales = Number(planData?.pagina2?.ingestaHabitual?.kcal) || 0;
    if (kcalHabituales > 0) {
      colValores.appendChild(
        lineaValor("Ingesta habitual", `${fmtKcalDistribucion(kcalHabituales)} Kcal`)
      );
    }
    if (calcEPdf.get > 0) {
      colValores.appendChild(
        lineaValor("Requerimiento (GET)", `${fmtKcalDistribucion(calcEPdf.get)} Kcal`)
      );
    }
    // §10: diferenciar claramente el valor calculado del finalmente prescrito
    if (calcEPdf.energiaCalculada > 0 && calcEPdf.energiaCalculada !== Number(macros.energia)) {
      colValores.appendChild(
        lineaValor("Energía calculada", `${fmtKcalDistribucion(calcEPdf.energiaCalculada)} Kcal`)
      );
    }
    const metodosPdf: Record<string, string> = {
      mifflin: "Mifflin-St Jeor",
      factorial: "Factorial",
      kcalkg: "kcal/kg",
      ingesta: "Ingesta ajustada",
      personalizado: "Personalizado",
    };
    const origenPdf: Record<string, string> = {
      actual: "actual",
      minimo: "mínimo saludable",
      maximo: "máximo saludable",
      objetivo: "objetivo",
      ajustado: "ajustado",
      personalizado: "personalizado",
    };
    const partesPdf: string[] = [metodosPdf[cfgEnergiaPdf.metodo] || cfgEnergiaPdf.metodo];
    if (cfgEnergiaPdf.pesoCalculoKg > 0) {
      partesPdf.push(
        `peso de cálculo ${fmtGrDistribucion(cfgEnergiaPdf.pesoCalculoKg, 1)} kg (${
          origenPdf[cfgEnergiaPdf.pesoCalculo] || cfgEnergiaPdf.pesoCalculo
        })`
      );
    }
    colValores.appendChild(lineaValor("Método", partesPdf.join(" · ")));
  }
  }
  colValores.appendChild(lineaValor("Proteínas", `${proteinas} gr`));
  colValores.appendChild(lineaValor("Lípidos", `${lipidos} gr`));
  colValores.appendChild(lineaValor("Carbohidratos", `${carbohidratos} gr`));

  const colGrafico = document.createElement("div");
  colGrafico.style.position = "relative";
  colGrafico.style.width = "950px";
  colGrafico.style.height = "800px";
  colGrafico.style.flexShrink = "0";
  row.appendChild(colGrafico);

  const pie = document.createElement("div");
  pie.style.position = "absolute";
  pie.style.left = "120px";
  pie.style.top = "120px";
  pie.style.width = "550px";
  pie.style.height = "550px";
  pie.style.borderRadius = "50%";
  pie.style.background = `conic-gradient(${PIE_CARBOHIDRATOS} 0% ${aC}%, ${PIE_PROTEINAS} ${aC}% ${aC + aP}%, ${PIE_LIPIDOS} ${aC + aP}% 100%)`;
  colGrafico.appendChild(pie);

  function etiquetaGrafico(texto: string, left: string, top: string, color: string) {
    const s = document.createElement("span");
    s.style.position = "absolute";
    s.style.left = left;
    s.style.top = top;
    s.style.fontSize = "24px";
    s.style.fontFamily = '"Lora-Bold_1hm", serif';
    s.style.color = color;
    s.style.whiteSpace = "nowrap";
    s.textContent = texto;
    return s;
  }

  colGrafico.appendChild(etiquetaGrafico(`Lípidos ${fmtPctDistribucion(pctL)}`, "30px", "100px", PIE_LIPIDOS));
  colGrafico.appendChild(etiquetaGrafico(`Proteínas ${fmtPctDistribucion(pctP)}`, "30px", "680px", PIE_PROTEINAS));
  colGrafico.appendChild(etiquetaGrafico(`Carbohidratos ${fmtPctDistribucion(pctC)}`, "685px", "385px", PIE_CARBOHIDRATOS));

  const colPresc = document.createElement("div");
  colPresc.style.width = "420px";
  colPresc.style.flexShrink = "0";
  row.appendChild(colPresc);

  const prescLabel = document.createElement("p");
  prescLabel.style.margin = "0 0 14px 0";
  prescLabel.style.fontSize = "20px";
  prescLabel.style.fontFamily = '"Lora-Bold_1hm", serif';
  prescLabel.style.color = VERDE;
  prescLabel.textContent = "Prescripción dietética:";
  colPresc.appendChild(prescLabel);

  const narrativa = planData?.pagina2?.prescripcionDietetica?.trim() || "";

  if (narrativa) {
    const prescBody = document.createElement("div");
    prescBody.style.fontSize = "21px";
    prescBody.style.lineHeight = "1.65";
    prescBody.style.color = "#333";
    prescBody.style.whiteSpace = "pre-line";
    prescBody.style.textAlign = "justify";
    prescBody.style.fontFamily = '"Lora-Regular_1hl", serif';
    prescBody.textContent = narrativa;
    colPresc.appendChild(prescBody);
  } else {
    prescLabel.style.display = "none";
  }

  const footer = document.createElement("div");
  footer.style.position = "absolute";
  footer.style.left = "90px";
  footer.style.bottom = "30px";
  footer.style.width = "2020px";
  footer.style.textAlign = "center";
  footer.style.fontSize = "13px";
  footer.style.fontFamily = '"Lora-Italic_1hh", serif';
  footer.style.color = "#777";
  footer.textContent = "Energía estimada según fórmula de Mifflin-St Jeor con factor de actividad 1.375, ajustada al estado nutricional del paciente. La distribución porcentual corresponde a la pauta asignada en el plan nutricional.";
  content.appendChild(footer);

  return page;
}

function agregarEncabezadoPlan(container: Element | ParentNode) {
  const PAGE_W = 909;

  // Cover original header area
  const coverHeader = document.createElement("div");
  coverHeader.style.position = "absolute";
  coverHeader.style.left = "0";
  coverHeader.style.top = "0";
  coverHeader.style.width = `${PAGE_W}px`;
  coverHeader.style.height = "150px";
  coverHeader.style.backgroundColor = "#fff";
  coverHeader.style.zIndex = "10";
  container.appendChild(coverHeader);

  // Purple gradient bar
  const headerBar = document.createElement("div");
  headerBar.style.position = "absolute";
  headerBar.style.left = "0";
  headerBar.style.top = "0";
  headerBar.style.width = `${PAGE_W}px`;
  headerBar.style.height = "145px";
  headerBar.style.background = "linear-gradient(to right, #b090c8 0%, #c8b0dc 15%, #ddd0ea 30%, #eee8f2 50%, #f8f4fa 70%, #ffffff 100%)";
  headerBar.style.zIndex = "11";
  container.appendChild(headerBar);

  // Title "Plan de alimentación"
  const tituloPlan = document.createElement("div");
  tituloPlan.style.position = "absolute";
  tituloPlan.style.left = "0";
  tituloPlan.style.top = "55px";
  tituloPlan.style.width = `${PAGE_W}px`;
  tituloPlan.style.textAlign = "center";
  tituloPlan.style.fontSize = "52px";
  tituloPlan.style.fontFamily = 'Lora-Regular_1hl, serif';
  tituloPlan.style.fontStyle = "italic";
  tituloPlan.style.color = "#1A1A1A";
  tituloPlan.style.letterSpacing = "1px";
  tituloPlan.style.zIndex = "12";
  tituloPlan.textContent = "Plan de alimentación";
  container.appendChild(tituloPlan);
}

function reemplazarPagina3ConBloqueLimpio(
  page: HTMLElement,
  planData: { pagina2?: { diagnosticoIntegrado?: string; metaProximaSesion?: string } },
  registro: RegistroAntropometriaBasico | undefined,
  esMujer: boolean = false,
  paciente?: any
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  agregarEncabezadoPlan(container);

  // Remover del DOM los spans del resumen largo para que no se vuelva
  // a rellenar en `aplicarTextoAClave` ni en los reemplazos numéricos.
  const resumenSpans = container.querySelectorAll<HTMLElement>('[data-plan-key="resumenPagina3"]');
  resumenSpans.forEach((s) => { s.remove(); });

  // Quitar etiquetas de plantilla que no corresponden al texto de interpretación
  container.querySelectorAll<HTMLElement>("span").forEach((sp) => {
    const t = (sp.textContent || "").trim();
    if (/^Reserva proteica/i.test(t)) sp.remove();
  });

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
  // FFMI (índice de masa libre de grasa) = masa magra / talla². Antes se
  // calculaba con la masa grasa —eso es el FMI, no el FFMI— y el PDF
  // mostraba 8.20 en vez del 20.34 del registro de Antropometría.
  const ffmiDirecto = Number(registro?.ffmi) || 0;
  const ffmiCalculado =
    masaMagra > 0 && talla > 0 ? masaMagra / Math.pow(talla / 100, 2) : 0;
  const ffmi = ffmiDirecto > 0 ? ffmiDirecto : ffmiCalculado;

  // Layout
  const col1X = 355;

  // ── Párrafo narrativo: Estado nutricional actual ──
  const grasaFmt = grasaPct > 0 ? grasaPct.toFixed(2) : "0.00";
  const grasaKgFmt = grasaKg > 0 ? grasaKg.toFixed(2) : "0.00";
  const ffmFmt = ffmi > 0 ? ffmi.toFixed(2) : "0.00";
  // 1 decimal para que coincida exactamente con Antropometría y el plan
  // (97.7 kg y 90.3 cm, no 98 kg / 90 cm redondeados).
  const cinturaFmt = Number(registro?.cintura) > 0 ? Number(registro?.cintura).toFixed(1) : "0";
  const pesoFmt = peso > 0 ? peso.toFixed(1) : "0";
  const tallaFmt = talla > 0 ? talla.toFixed(0) : "0";
  const imcFmt = Number(registro?.imc) > 0 ? Number(registro?.imc).toFixed(2) : "0.00";
  const grasaObj = grasaPct > 0 ? Math.max(15, grasaPct - 3.6).toFixed(1) : "15.0";

  const sexoKey = (paciente?.sexo || "").toLowerCase();
  const esFem = sexoKey.startsWith("f") || sexoKey === "mujer";
  const adjSexo = esFem ? "a" : "";
  const labelSexo = esFem ? "femenina" : "masculino";
  const edadVal = edadTexto(paciente?.fechaNacimiento, paciente?.edad, "");
  const edadNum = edadAnios(paciente?.fechaNacimiento, paciente?.edad) ?? NaN;
  const esPacientePedi = !isNaN(edadNum) && edadNum >= 0 && edadNum < 20;
  // Pediátricos: no se usa la palabra "adulto"; adultos: concordancia de género.
  const cabeceraEdad = esPacientePedi
    ? `Paciente ${labelSexo} de ${edadVal}`
    : `Paciente adult${adjSexo} ${labelSexo} de ${edadVal}`;
  // Pediátricos ≥5 años: el IMC se reporta con z-score (IMC/Edad, MINSAL).
  // En menores de 5 años el estado nutricional se evalúa con peso y talla,
  // así que el plan no muestra el IMC (regla MINSAL 2018).
  const edadMesesNarr = paciente?.fechaNacimiento
    ? calcularEdadMeses(paciente.fechaNacimiento)
    : !isNaN(edadNum)
      ? edadNum * 12
      : 0;
  const infoIMCPedi = esPacientePedi
    ? clasificarIMCPediatrico(
        Number(registro?.imc) || 0,
        edadMesesNarr,
        paciente?.sexo || "",
      )
    : null;
  const conIMC = !esPacientePedi || infoIMCPedi !== null;
  const fraseIMC = conIMC
    ? `, presentando un IMC de ${imcFmt} kg/m²${
        infoIMCPedi ? ` (${infoIMCPedi.texto})` : ""
      }`
    : "";

  const tieneGrasa = grasaPct > 0;
  const tieneMagra = masaMagra > 0;
  const tieneCintura = Number(registro?.cintura) > 0;

  const numPliegue = (v: any) => Number(v) > 0;
  const tienePliegues =
    numPliegue(registro?.tricipital) ||
    numPliegue(registro?.bicipital) ||
    numPliegue(registro?.subescapular) ||
    numPliegue(registro?.suprailiaco) ||
    (registro as any)?.plieguesCalculados === true;

  const usarGrasa = tieneGrasa && tienePliegues;
  const usarMagra = tieneMagra && tienePliegues;

  const parrafo1 =
    `${cabeceraEdad}, con peso actual de ${pesoFmt} kg y talla de ${tallaFmt} cm${fraseIMC}.` +
    (usarGrasa
      ? ` Presenta un porcentaje de masa grasa de ${grasaFmt}%, equivalente a ${grasaKgFmt} kg de masa grasa.`
      : "");
  const partes2: string[] = [];
  if (usarMagra) {
    partes2.push(
      `La evaluación de la composición corporal estima una masa magra de ${masaMagra.toFixed(2)} kg con un FFMI de ${ffmFmt}.`
    );
  }
  if (tieneCintura) {
    partes2.push(`La circunferencia de cintura es de ${cinturaFmt} cm.`);
  }
  // La página "Estado nutricional actual" muestra sólo los datos
  // antropométricos (sin diagnósticos ni interpretaciones automáticas).
  const parrafos = [parrafo1, partes2.join(" ")].filter((p) => p.trim() !== "");
  const textoMeta = String(planData?.pagina2?.metaProximaSesion || "").trim() ||
    `Preservar la masa magra y las reservas musculares actuales, favoreciendo el mantenimiento de su funcionalidad, mientras se busca una reducción progresiva y controlada del exceso de masa grasa (${grasaFmt}% a ${grasaObj}%) y de la adiposidad central, evitando restricciones energéticas agresivas que puedan comprometer la masa muscular o ser desfavorables para su salud ósea.`;

  // Cover div to hide template elements that overlap with the narrative
  const coverNarr = document.createElement("div");
  coverNarr.style.position = "absolute";
  coverNarr.style.left = "300px";
  coverNarr.style.top = "262px";
  coverNarr.style.width = "607px";
  coverNarr.style.height = "470px";
  coverNarr.style.backgroundColor = "#fff";
  coverNarr.style.zIndex = "2";
  container.appendChild(coverNarr);

  const narrDiv = document.createElement("div");
  narrDiv.style.position = "absolute";
  narrDiv.style.left = "306px";
  narrDiv.style.top = "268px";
  narrDiv.style.width = "595px";
  narrDiv.style.zIndex = "3";
  narrDiv.style.fontSize = "18px";
  narrDiv.style.fontFamily = 'Lora-Regular_1hl, serif';
  narrDiv.style.color = "#333";
  narrDiv.style.lineHeight = "1.55";
  narrDiv.style.textAlign = "justify";
  narrDiv.style.whiteSpace = "normal";
  narrDiv.style.wordWrap = "break-word";

  parrafos.forEach((txt) => {
    const p = document.createElement("div");
    p.style.marginBottom = "14px";
    p.textContent = txt;
    narrDiv.appendChild(p);
  });

  const metaDiv = document.createElement("div");
  const metaLabel = document.createElement("span");
  metaLabel.style.fontWeight = "bold";
  metaLabel.style.color = "#111";
  metaLabel.textContent = "Meta antropométrica: ";
  metaDiv.appendChild(metaLabel);
  const metaContent = document.createElement("span");
  metaContent.textContent = textoMeta;
  metaDiv.appendChild(metaContent);
  narrDiv.appendChild(metaDiv);

  container.appendChild(narrDiv);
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
    titBottom.style.color = "#FFFFFF";
    titBottom.style.margin = "0 0 6px 0";
    titBottom.style.textAlign = "center";
    titBottom.textContent = "Variabilidad y calidad de la alimentación";
    bottomWrapper.appendChild(titBottom);

    const txtBottom = document.createElement("p");
    txtBottom.style.fontSize = "15px";
    txtBottom.style.fontFamily = "Lora-Regular_1hp, serif";
    txtBottom.style.color = "#FFFFFF";
    txtBottom.style.lineHeight = "1.4";
    txtBottom.style.margin = "0 auto";
    txtBottom.style.maxWidth = "760px";
    txtBottom.style.textAlign = "left";
    txtBottom.style.overflowWrap = "break-word";
    txtBottom.style.wordWrap = "break-word";
    txtBottom.textContent = variabilidad;
    bottomWrapper.appendChild(txtBottom);

    container.appendChild(bottomWrapper);
  } else {
    const coverBottom = document.createElement("div");
    coverBottom.style.position = "absolute";
    coverBottom.style.left = "0";
    coverBottom.style.top = "950px";
    coverBottom.style.width = "909px";
    coverBottom.style.height = "340px";
    coverBottom.style.backgroundColor = "#fff";
    coverBottom.style.zIndex = "2";
    container.appendChild(coverBottom);
  }

  agregarEncabezadoPlan(container);
}

function crearPaginaObjetivos(objetivos: { titulo: string; descripcion: string }[]): HTMLElement | null {
  const objs = objetivos.filter((o) => (o.titulo || "").trim() === "" ? false : true);
  if (objs.length === 0) return null;

  const PAGE_W = 909;
  const PAGE_H = 1286;
  const VERDE = "#275D61";

  const page = document.createElement("section");
  page.className = "page";
  page.setAttribute("style", `width: ${PAGE_W}px; height: ${PAGE_H}px;`);

  const container = document.createElement("div");
  container.className = "text-container";
  page.appendChild(container);

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  const content = document.createElement("div");
  content.style.position = "absolute";
  content.style.left = "0";
  content.style.top = "0";
  content.style.width = `${PAGE_W}px`;
  content.style.height = `${PAGE_H}px`;
  content.style.zIndex = "3";
  container.appendChild(content);

  // Header gradient bar
  const headerBar = document.createElement("div");
  headerBar.style.position = "absolute";
  headerBar.style.left = "0";
  headerBar.style.top = "0";
  headerBar.style.width = `${PAGE_W}px`;
  headerBar.style.height = "145px";
  headerBar.style.background = "linear-gradient(to right, #b090c8 0%, #c8b0dc 15%, #ddd0ea 30%, #eee8f2 50%, #f8f4fa 70%, #ffffff 100%)";
  headerBar.style.zIndex = "4";
  content.appendChild(headerBar);

  // Title "Plan de alimentación"
  const tituloPlan = document.createElement("div");
  tituloPlan.style.position = "absolute";
  tituloPlan.style.left = "0";
  tituloPlan.style.top = "55px";
  tituloPlan.style.width = `${PAGE_W}px`;
  tituloPlan.style.textAlign = "center";
  tituloPlan.style.fontSize = "52px";
  tituloPlan.style.fontFamily = 'Lora-Regular_1hl, serif';
  tituloPlan.style.fontStyle = "italic";
  tituloPlan.style.color = "#1A1A1A";
  tituloPlan.style.letterSpacing = "1px";
  tituloPlan.style.zIndex = "5";
  tituloPlan.textContent = "Plan de alimentación";
  content.appendChild(tituloPlan);

  // "Objetivos" section title
  const titObj = document.createElement("div");
  titObj.style.position = "absolute";
  titObj.style.left = "55px";
  titObj.style.top = "160px";
  titObj.style.zIndex = "5";
  const titObjText = document.createElement("h2");
  titObjText.style.fontSize = "44px";
  titObjText.style.fontFamily = "Lora-Bold_1hq, serif";
  titObjText.style.color = VERDE;
  titObjText.style.margin = "0 0 4px 0";
  titObjText.textContent = "Objetivos";
  titObj.appendChild(titObjText);
  const titLine = document.createElement("div");
  titLine.style.width = "80px";
  titLine.style.height = "3px";
  titLine.style.backgroundColor = VERDE;
  titLine.style.borderRadius = "2px";
  titObj.appendChild(titLine);
  content.appendChild(titObj);

  // Objetivos list
  const listWrapper = document.createElement("div");
  listWrapper.style.position = "absolute";
  listWrapper.style.left = "55px";
  listWrapper.style.top = "240px";
  listWrapper.style.width = "800px";
  listWrapper.style.maxHeight = "1000px";
  listWrapper.style.overflow = "hidden";
  listWrapper.style.zIndex = "5";
  content.appendChild(listWrapper);

  objs.forEach((obj, i) => {
    const row = document.createElement("div");
    row.style.marginBottom = "18px";
    row.style.overflowWrap = "break-word";
    row.style.wordWrap = "break-word";
    row.style.whiteSpace = "normal";

    const titLine = document.createElement("div");
    titLine.style.marginBottom = obj.descripcion ? "3px" : "0";

    const num = document.createElement("span");
    num.style.fontSize = "21px";
    num.style.fontFamily = 'Georgia, "Times New Roman", serif';
    num.style.fontWeight = "bold";
    num.style.color = "#111";
    num.textContent = `${i + 1}. `;

    const tit = document.createElement("span");
    tit.style.fontSize = "21px";
    tit.style.fontFamily = 'Georgia, "Times New Roman", serif';
    tit.style.fontWeight = "bold";
    tit.style.color = "#111";
    tit.textContent = obj.titulo;

    titLine.appendChild(num);
    titLine.appendChild(tit);
    row.appendChild(titLine);

    if (obj.descripcion && obj.descripcion.trim()) {
      const desc = document.createElement("div");
        desc.style.fontSize = "19px";
      desc.style.fontFamily = "Lora-Regular_1hp, serif";
        desc.style.fontStyle = "normal";
        desc.style.color = "#111";
      desc.style.lineHeight = "1.45";
      desc.textContent = obj.descripcion;
      row.appendChild(desc);
    }

    listWrapper.appendChild(row);
  });

  return page;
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
  // La "fecha de consulta" del PDF corresponde a la fecha elegida para el plan.
  const registroParaContexto = ultimoPlan?.fecha
    ? { ...(r || {}), fecha: ultimoPlan.fecha }
    : r;
  const ctx = buildContexto(paciente, registroParaContexto, paciente.proximaConsulta);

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
    proximaConsulta: `Próxima consulta: ${ctx.fechaProxima}${(paciente as any)?.cucharaAmarilla ? " · Cuchara amarilla de porciones entregada" : ""} `,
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
    String(edadAnios(paciente.fechaNacimiento, paciente.edad) ?? "");
  const pacBase = {
    nombre: paciente.nombre || "",
    edad: edadPaciente,
    sexo: paciente.sexo || "masculino",
    fechaNacimiento: paciente.fechaNacimiento || "",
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
    diagnosticoIntegrado: existingPagina2?.diagnosticoIntegrado ?? defaultPagina2.diagnosticoIntegrado,
    odin: existingPagina2?.odin !== undefined && existingPagina2.odin !== "—" ? existingPagina2.odin : defaultPagina2.odin,
    metaProximaSesion: existingPagina2?.metaProximaSesion ?? defaultPagina2.metaProximaSesion,
    prescripcionDietetica: existingPagina2?.prescripcionDietetica ?? defaultPagina2.prescripcionDietetica,
    objetivos:
      Array.isArray(existingPagina2?.objetivos)
        ? existingPagina2.objetivos
        : defaultPagina2.objetivos,
    macronutrientes:
      existingPagina2?.macronutrientes
        ? { ...defaultPagina2.macronutrientes, ...existingPagina2.macronutrientes }
        : defaultPagina2.macronutrientes,
    configEnergia: existingPagina2?.configEnergia || defaultPagina2.configEnergia,
    regimen: existingPagina2?.regimen
      ? { ...defaultPagina2.regimen, ...existingPagina2.regimen }
      : defaultPagina2.regimen,
    ingestaHabitual: existingPagina2?.ingestaHabitual,
  };
  const pagina4Data: Pagina4Plan = ultimoPlan?.pagina4 || {
    puntos: [],
    variabilidad: "",
  };

  // ── Build planData early so page functions can use it
  const planData: PlanNutricionalData = ultimoPlan || crearPlanVacio(
    pacienteId,
    paciente.nombre || "",
    edadPaciente,
    paciente.sexo || "masculino"
  );
  planData.pagina2 = pagina2Data;
  planData.pagina4 = pagina4Data;
  // El nombre visible debe coincidir con el de la portada (historia clínica del paciente).
  planData.datosPaciente = {
    nombre: paciente.nombre || planData.datosPaciente?.nombre || "",
    edad: String(planData.datosPaciente?.edad ?? edadPaciente ?? ""),
    sexo: planData.datosPaciente?.sexo || paciente.sexo || "masculino",
  };

  if (allPages[1]) reemplazarPaginaDatosPaciente(allPages[1], paciente, anamnesisReciente, planData);

  // ── Insertar página de objetivos antes de estado nutricional
  const pagina5Data = planData.pagina5;
  const objetivosFiltrados = (pagina5Data?.objetivos || []).filter(
    (o) => (o.titulo || "").trim() !== ""
  );
  if (objetivosFiltrados.length > 0) {
    const paginaObjetivos = crearPaginaObjetivos(objetivosFiltrados);
    if (paginaObjetivos) {
      const idx2 = pagesList.indexOf(allPages[2]);
      pagesList.splice(idx2, 0, paginaObjetivos);
    }
  }

  // ── Página 4 del plan: "Estado nutricional actual" ────────────────────────
  // FUERA del PDF por pedido de la nutricionista. NO se elimina el código:
  // el llenado queda comentado abajo. Para reactivar la página: descomentar
  // la línea de llenado y borrar las 2 líneas del splice que la quitan.
  // if (allPages[2]) reemplazarPagina3ConBloqueLimpio(allPages[2], { pagina2: pagina2Data }, r, (paciente.sexo || "").toLowerCase().startsWith("f"), paciente);
  const idxEstadoNutricional = pagesList.indexOf(allPages[2]);
  if (idxEstadoNutricional >= 0) pagesList.splice(idxEstadoNutricional, 1);
  let paginasExtraCount = 0;
  if (allPages[3]) {
    const puntosFiltrados = (pagina4Data?.puntos || []).filter(
      (p) => (p.titulo || "").trim() !== ""
    );
    reemplazarPagina4ConBloqueLimpio(allPages[3], pagina4Data, 0, Math.min(PUNTOS_POR_PAGINA, puntosFiltrados.length), true);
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
        reemplazarPagina4ConBloqueLimpio(ep, pagina4Data, inicio, fin, false);
        paginasExtra.push(ep);
      });
    }
    paginasExtraCount = paginasExtra.length;
    const idx3 = pagesList.indexOf(allPages[3]);
    pagesList.splice(idx3 + 1, 0, ...paginasExtra);

  }

  // ── Insertar página de distribución de la molécula calórica después de puntos a mejorar
  const idxUltimaPuntos = pagesList.indexOf(allPages[3]) + paginasExtraCount;
  const paginaDistribucion = crearPaginaDistribucionCalorica(planData, paciente, r);
  if (paginaDistribucion) {
    pagesList.splice(idxUltimaPuntos + 1, 0, paginaDistribucion);
  }

  // ── Reemplazar páginas 11-13 del template por páginas generadas dinámicamente
  {
    const nuevaP11 = crearPaginaPorciones(PAGINA_PORCIONES_11, planData.porciones, "dia");
    // Página densa (4 grupos): fuente más compacta para que carnes, leche,
    // aceites y lípidos quepan todas en una sola hoja.
    const nuevaP12 = crearPaginaPorciones(PAGINA_PORCIONES_12, planData.porciones, "dia");
    const nuevaP13 = crearPaginaPorciones(PAGINA_PORCIONES_13, planData.porciones, "semana");

    const idx11 = pagesList.indexOf(allPages[6]);
    const idx12 = pagesList.indexOf(allPages[7]);
    const idx13 = pagesList.indexOf(allPages[8]);

    // Se reemplaza de atrás hacia adelante para no invalidar los índices ya calculados
    if (idx13 > 0) pagesList.splice(idx13, 1, ...nuevaP13);
    if (idx12 > 0) pagesList.splice(idx12, 1, ...nuevaP12);
    if (idx11 > 0) pagesList.splice(idx11, 1, ...nuevaP11);

    const paginaPlan = crearPaginaDistribucionPorcionesDia(planData);
    const idx14 = pagesList.indexOf(allPages[9]);

    if (idx14 > 0) pagesList.splice(idx14, 1, paginaPlan);
  }

  // ── Renderizar páginas de porciones (11-15) con datos del plan y aversiones
  const comparacion = calcularComparacion(
    anamnesisReciente?.recordatorio24h ?? [],
    planData,
    anamnesisReciente?.resumenDiaRecomendado
  );
  let paginaComparacion: HTMLElement | null = null;
  // Página de comparación deshabilitada
  // if (comparacion.some((f) => f.consumido > 0)) {
  //   const tpl = allPages[10]?.outerHTML || "";
  //   if (tpl) {
  //     const wrapper2 = document.createElement("div");
  //     wrapper2.innerHTML = tpl;
  //     paginaComparacion = wrapper2.firstElementChild as HTMLElement;
  //     pagesList.splice(pagesList.indexOf(allPages[10]) + 1, 0, paginaComparacion);
  //   }
  // }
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

    // Página 3 (modelo corporal): los pediátricos conservan la imagen de su
    // rango de edad; en adultos la ilustración genérica de la plantilla se
    // reemplaza por una FIGURA CORPORAL PARAMÉTRICA con los puntos de medición
    // reales del paciente (S2.12: cintura, cadera, CB, pliegue y pantorrilla).
    // Ajustes previos (29/12/26) que se conservan: (a) object-fit "contain"
    // para no deformar el cuerpo; (b) caja alineada al área reservada de la
    // plantilla (0,224 → 250×506 px); (c) edad calculada con la fecha del plan.
    const imgModeloPediatrica =
      pageIndex === 2 ? imagenModeloPaciente(paciente, planData?.fecha) : null;
    if (pageIndex === 2 && imgModeloPediatrica) {
      const imgModelo = document.createElement("img");
      imgModelo.src = imgModeloPediatrica;
      imgModelo.style.position = "absolute";
      imgModelo.style.left = "0px";
      imgModelo.style.top = "224px";
      imgModelo.style.width = "250px";
      imgModelo.style.height = "506px";
      imgModelo.style.objectFit = "contain";
      imgModelo.style.zIndex = "1";
      imgModelo.style.pointerEvents = "none";
      clone.appendChild(imgModelo);
    } else if (pageIndex === 2) {
      clone.appendChild(
        crearFiguraCorporal({
          sexo: paciente?.sexo,
          edadAnios: Number(
            edadAnios(paciente?.fechaNacimiento, paciente?.edad) ?? NaN
          ),
          registro: r,
        })
      );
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

  // 7. Añadir las fichas educativas de patologías seleccionadas al final,
  // fusionadas en un único PDF (una ficha debajo de la otra).
  // La selección de fichas es del paciente (aplica a cualquier plan).
  // Se prioriza la selección del plan mostrado/guardado; si el plan es antiguo
  // y no tiene el campo, se usa la selección del paciente.
  const fichasSeleccionadas = Array.isArray(planData.fichasPatologias)
    ? planData.fichasPatologias
    : Array.isArray((paciente as any).fichasPatologias)
      ? ((paciente as any).fichasPatologias as string[])
      : [];
  const nombreArchivo = (paciente.nombre || "paciente").replace(/\s+/g, "_");
  const nombreSalida = `Plan_Nutricional_${nombreArchivo}.pdf`;

  const fichasValidas = fichasSeleccionadas.flatMap(
    (id): { id: string; archivo?: string }[] => {
      if (id.startsWith("custom:")) return [{ id }];
      const f = FICHAS_PATOLOGIAS.find((fp) => fp.clave === id);
      return f ? [{ id, archivo: f.archivo }] : [];
    },
  );

  // Guía de porciones amarilla: si se entregó la cuchara, se anexa al final
  // del plan con el mismo mecanismo que las fichas nutricionales. Se usa el
  // PDF que la profesional haya subido en Fichas; si no hay, el de la app.
  const anexos = [...fichasValidas];
  if ((paciente as any)?.cucharaAmarilla) {
    let personalizada = false;
    try {
      const guardadasGuia = await listarFichasGuardadas();
      const propia = guardadasGuia.find(
        (g) => g.tipo === "cuchara" || g.id === FICHA_CUCHARA_ID,
      );
      personalizada = !!propia;
      if (propia) {
        anexos.push({ id: `custom:${propia.id}` });
      }
    } catch {
      personalizada = false;
    }
    if (!personalizada) {
      anexos.push({
        id: "guia-porciones-amarilla",
        archivo: "guia-porciones-amarilla.pdf.bin",
      });
    }
  }

  if (anexos.length > 0) {
    try {
      const pdfFinal = await PDFDocument.load(doc.output("arraybuffer"));
      const guardadas = anexos.some((f) => !f.archivo)
        ? await listarFichasGuardadas()
        : [];
      for (const ficha of anexos) {
        let bytes: ArrayBuffer;
        if (!ficha.archivo) {
          const customId = ficha.id.replace(/^custom:/, "");
          const guardada = guardadas.find(
            (g) => g.id === customId || g.id === ficha.id,
          );
          if (!guardada) continue;
          bytes = guardada.bytes;
        } else {
          bytes = await cargarArrayBuffer(
            `/fichas-patologias/${ficha.archivo}`,
          );
        }
        const fichaDoc = await PDFDocument.load(bytes, {
          ignoreEncryption: true,
        });
        const paginas = await pdfFinal.copyPages(
          fichaDoc,
          fichaDoc.getPageIndices(),
        );
        paginas.forEach((pagina) => pdfFinal.addPage(pagina));
      }
      const fusionado = await pdfFinal.save();
      const blob = new Blob([fusionado], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombreSalida;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    } catch (error) {
      console.error(
        "No se pudieron anexar las fichas; se descarga el plan sin fichas.",
        error,
      );
    }
  }

  doc.save(nombreSalida);
}
