/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { toPng } from "html-to-image";
import { Pagina2Plan, Pagina4Plan } from "views/admin/plan/types";
import { pagina2PorDefecto } from "views/admin/plan/utils/planDefaults";
import {
  buildContexto,
  aplicarReemplazosPagina3,
} from "./resumenAntropometria";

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
  allPages: NodeListOf<HTMLElement>,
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

function crearLogoFP(): HTMLElement {
  const wrap = document.createElement("div");
  wrap.style.fontFamily = "Lora-Bold_1hm, serif";
  wrap.style.color = "#8E6BBF";
  wrap.style.lineHeight = "1";

  const iniciales = document.createElement("div");
  iniciales.style.fontSize = "46px";
  iniciales.textContent = "FP";
  wrap.appendChild(iniciales);

  const nombre = document.createElement("div");
  nombre.style.fontSize = "11px";
  nombre.style.letterSpacing = "1.5px";
  nombre.style.marginTop = "2px";
  nombre.textContent = "FANNY PAREDES";
  wrap.appendChild(nombre);

  const sub = document.createElement("div");
  sub.style.fontSize = "9px";
  sub.style.letterSpacing = "1px";
  sub.style.marginTop = "1px";
  sub.style.fontFamily = "Lora-Regular_1hg, serif";
  sub.textContent = "NUTRICIÓN · DIETÉTICA";
  wrap.appendChild(sub);

  return wrap;
}

function reemplazarPagina2ConBloqueLimpio(
  page: HTMLElement,
  pagina2: Pagina2Plan
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = "909px";
  cover.style.height = "1286px";
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "1";
  container.appendChild(cover);

  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "0";
  wrapper.style.top = "0";
  wrapper.style.width = "909px";
  wrapper.style.height = "1286px";
  wrapper.style.zIndex = "2";
  wrapper.style.fontFamily = "Lora-Regular_1hg, serif";
  wrapper.style.color = "#111";

  // ── Encabezado ───────────────────────────────────────────────
  const logoHeader = crearLogoFP();
  logoHeader.style.position = "absolute";
  logoHeader.style.top = "30px";
  logoHeader.style.left = "55px";
  wrapper.appendChild(logoHeader);

  const tituloPrincipal = document.createElement("h1");
  tituloPrincipal.style.position = "absolute";
  tituloPrincipal.style.top = "28px";
  tituloPrincipal.style.left = "240px";
  tituloPrincipal.style.width = "614px";
  tituloPrincipal.style.textAlign = "right";
  tituloPrincipal.style.fontSize = "36px";
  tituloPrincipal.style.fontFamily = "Lora-Regular_1hg, serif";
  tituloPrincipal.style.color = "#275D61";
  tituloPrincipal.style.margin = "0";
  tituloPrincipal.style.lineHeight = "1.1";
  tituloPrincipal.innerHTML = "DIAGNÓSTICO Y<br/>REQUERIMIENTO<br/>NUTRICIONAL";
  wrapper.appendChild(tituloPrincipal);

  // ── Caja de diagnóstico ──────────────────────────────────────
  const caja = document.createElement("div");
  caja.style.position = "absolute";
  caja.style.top = "170px";
  caja.style.left = "55px";
  caja.style.width = "799px";
  caja.style.minHeight = "150px";
  caja.style.maxHeight = "340px";
  caja.style.border = "2px solid #275D61";
  caja.style.borderRadius = "14px";
  caja.style.padding = "24px";
  caja.style.boxSizing = "border-box";
  caja.style.fontSize = "15px";
  caja.style.lineHeight = "1.55";
  caja.style.whiteSpace = "normal";
  caja.style.overflow = "hidden";

  const bloque = (titulo: string, texto: string) => {
    const wrap = document.createElement("div");
    wrap.style.marginBottom = "12px";
    const t = document.createElement("p");
    t.style.margin = "0 0 4px 0";
    t.style.fontWeight = "bold";
    t.textContent = titulo;
    wrap.appendChild(t);
    const p = document.createElement("p");
    p.style.margin = "0";
    p.style.whiteSpace = "pre-line";
    p.textContent = texto || "—";
    wrap.appendChild(p);
    return wrap;
  };

  caja.appendChild(bloque("Diagnóstico nutricional integrado:", pagina2.diagnosticoIntegrado));
  caja.appendChild(bloque("ODIN:", pagina2.odin));
  caja.appendChild(bloque("Meta prox sesión:", pagina2.metaProximaSesion));

  wrapper.appendChild(caja);

  // ── Objetivos ────────────────────────────────────────────────
  const objTitulo = document.createElement("h2");
  objTitulo.style.position = "absolute";
  objTitulo.style.top = "535px";
  objTitulo.style.left = "55px";
  objTitulo.style.fontSize = "28px";
  objTitulo.style.fontFamily = "Lora-Bold_1hm, serif";
  objTitulo.style.color = "#275D61";
  objTitulo.style.margin = "0";
  objTitulo.textContent = "OBJETIVOS:";
  wrapper.appendChild(objTitulo);

  const objetivosWrapper = document.createElement("div");
  objetivosWrapper.style.position = "absolute";
  objetivosWrapper.style.top = "585px";
  objetivosWrapper.style.left = "55px";
  objetivosWrapper.style.width = "799px";
  objetivosWrapper.style.fontSize = "15px";
  objetivosWrapper.style.lineHeight = "1.5";
  objetivosWrapper.style.whiteSpace = "normal";

  pagina2.objetivos.forEach((obj, idx) => {
    const tituloLimpio = (obj.titulo || "").trim();
    if (!tituloLimpio) return;

    const bloqueObj = document.createElement("div");
    bloqueObj.style.marginBottom = "12px";

    const tit = document.createElement("p");
    tit.style.margin = "0 0 4px 0";
    tit.style.fontWeight = "bold";
    tit.textContent = `• ${idx + 1}. ${tituloLimpio}`;
    bloqueObj.appendChild(tit);

    if (obj.ejemplo && obj.ejemplo.trim()) {
      const lineas = obj.ejemplo.split("\n");
      lineas.forEach((linea) => {
        const ln = linea.trim();
        if (!ln) return;
        const esBullet = /^[•\-*]/.test(ln);
        const p = document.createElement("p");
        p.style.margin = "0 0 3px 0";
        p.style.paddingLeft = esBullet ? "22px" : "14px";
        p.style.textIndent = esBullet ? "-12px" : "0";
        p.style.fontWeight = esBullet ? "bold" : "normal";
        p.textContent = ln;
        bloqueObj.appendChild(p);
      });
    }

    objetivosWrapper.appendChild(bloqueObj);
  });

  wrapper.appendChild(objetivosWrapper);

  // ── Círculos de macronutrientes ──────────────────────────────
  const macros = pagina2.macronutrientes || {
    energia: 0,
    proteinas: 0,
    carbohidratos: 0,
    lipidos: 0,
  };

  const itemsMacro = [
    { valor: macros.energia, unidad: "Kcal", label: "Energía" },
    { valor: macros.proteinas, unidad: "gr", label: "Proteínas" },
    { valor: macros.carbohidratos, unidad: "gr", label: "Carbohidratos" },
    { valor: macros.lipidos, unidad: "gr", label: "Lípidos" },
  ];

  const macroWrapper = document.createElement("div");
  macroWrapper.style.position = "absolute";
  macroWrapper.style.bottom = "200px";
  macroWrapper.style.left = "55px";
  macroWrapper.style.display = "flex";
  macroWrapper.style.gap = "22px";

  itemsMacro.forEach((m) => {
    const col = document.createElement("div");
    col.style.display = "flex";
    col.style.flexDirection = "column";
    col.style.alignItems = "center";

    const circulo = document.createElement("div");
    circulo.style.width = "105px";
    circulo.style.height = "105px";
    circulo.style.borderRadius = "50%";
    circulo.style.backgroundColor = "#8E6BBF";
    circulo.style.display = "flex";
    circulo.style.flexDirection = "column";
    circulo.style.alignItems = "center";
    circulo.style.justifyContent = "center";
    circulo.style.color = "#fff";
    circulo.style.textAlign = "center";
    circulo.style.fontFamily = "Lora-Regular_1hg, serif";

    const val = document.createElement("span");
    val.style.fontSize = "22px";
    val.style.fontWeight = "bold";
    val.textContent = Number(m.valor).toLocaleString("es-ES", {
      minimumFractionDigits: m.unidad === "Kcal" ? 0 : 1,
      maximumFractionDigits: m.unidad === "Kcal" ? 0 : 1,
    });
    circulo.appendChild(val);

    const unidad = document.createElement("span");
    unidad.style.fontSize = "13px";
    unidad.textContent = m.unidad;
    circulo.appendChild(unidad);

    col.appendChild(circulo);

    const label = document.createElement("span");
    label.style.marginTop = "6px";
    label.style.fontSize = "13px";
    label.style.color = "#111";
    label.style.fontFamily = "Lora-Regular_1hg, serif";
    label.textContent = m.label;
    col.appendChild(label);

    macroWrapper.appendChild(col);
  });

  wrapper.appendChild(macroWrapper);

  // ── Pie de página: onda y logo ───────────────────────────────
  const footerWave = document.createElement("div");
  footerWave.style.position = "absolute";
  footerWave.style.bottom = "0";
  footerWave.style.left = "0";
  footerWave.style.width = "420px";
  footerWave.style.height = "120px";
  footerWave.style.backgroundColor = "#275D61";
  footerWave.style.borderTopRightRadius = "100% 100%";
  footerWave.style.zIndex = "1";
  wrapper.appendChild(footerWave);

  const logoFooter = crearLogoFP();
  logoFooter.style.position = "absolute";
  logoFooter.style.bottom = "30px";
  logoFooter.style.right = "55px";
  logoFooter.style.transform = "scale(0.85)";
  logoFooter.style.transformOrigin = "right bottom";
  wrapper.appendChild(logoFooter);

  container.appendChild(wrapper);
}

function reemplazarPagina4ConBloqueLimpio(
  page: HTMLElement,
  pagina4: Pagina4Plan
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  // Limpiar el contenido original de la página 4
  while (container.firstChild) {
    container.removeChild(container.firstChild);
  }

  // Tapar el área de contenido para ocultar el texto de fondo del SVG
  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "150px";
  cover.style.width = "909px";
  cover.style.height = "880px";
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  const puntos = (pagina4?.puntos || []).filter(
    (p) => (p.titulo || "").trim() !== ""
  );
  const variabilidad = (pagina4?.variabilidad || "").trim();

  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "25px";
  wrapper.style.top = "190px";
  wrapper.style.width = "860px";
  wrapper.style.lineHeight = "1.45";
  wrapper.style.zIndex = "3";
  wrapper.style.whiteSpace = "normal";

  const titulo = document.createElement("h2");
  titulo.style.fontSize = "49px";
  titulo.style.fontFamily = "Lora-Regular_1hp, serif";
  titulo.style.color = "#661393";
  titulo.style.margin = "0 0 4px 0";
  titulo.style.fontWeight = "normal";
  titulo.textContent = "Puntos a mejorar";
  wrapper.appendChild(titulo);

  const subtitulo = document.createElement("p");
  subtitulo.style.fontSize = "20px";
  subtitulo.style.fontFamily = "Lora-Italic_1hr, serif";
  subtitulo.style.color = "#7B7B7B";
  subtitulo.style.margin = "0 0 24px 0";
  subtitulo.textContent = "Basado en hábitos actuales";
  wrapper.appendChild(subtitulo);

  if (puntos.length === 0 && !variabilidad) {
    const vacio = document.createElement("p");
    vacio.style.fontSize = "17px";
    vacio.style.fontFamily = "Lora-Regular_1hp, serif";
    vacio.style.color = "#111";
    vacio.textContent = "No se definieron puntos a mejorar.";
    wrapper.appendChild(vacio);
  } else {
    puntos.forEach((p) => {
      const row = document.createElement("div");
      row.style.marginBottom = "12px";
      row.style.whiteSpace = "normal";

      const bullet = document.createElement("span");
      bullet.textContent = "• ";
      bullet.style.fontSize = "16px";
      bullet.style.fontFamily = "Lora-Bold_1hq, serif";
      bullet.style.color = "#111";

      const titPunto = document.createElement("span");
      titPunto.style.fontSize = "16px";
      titPunto.style.fontFamily = "Lora-Bold_1hq, serif";
      titPunto.style.color = "#111";
      titPunto.textContent = p.titulo;

      row.appendChild(bullet);
      row.appendChild(titPunto);

      if (p.descripcion && p.descripcion.trim()) {
        const desc = document.createElement("span");
        desc.style.fontSize = "16px";
        desc.style.fontFamily = "Lora-Regular_1hp, serif";
        desc.style.color = "#111";
        desc.textContent = " " + p.descripcion;
        row.appendChild(desc);
      }

      wrapper.appendChild(row);
    });
  }

  container.appendChild(wrapper);

  if (variabilidad) {
    const bottomWrapper = document.createElement("div");
    bottomWrapper.style.position = "absolute";
    bottomWrapper.style.left = "40px";
    bottomWrapper.style.top = "1070px";
    bottomWrapper.style.width = "830px";
    bottomWrapper.style.zIndex = "3";
    bottomWrapper.style.whiteSpace = "normal";

    const titBottom = document.createElement("h4");
    titBottom.style.fontSize = "20px";
    titBottom.style.fontFamily = "Lora-Bold_1hq, serif";
    titBottom.style.color = "#EDEEEE";
    titBottom.style.margin = "0 0 8px 0";
    titBottom.textContent = "Variabilidad y calidad de la alimentación";
    bottomWrapper.appendChild(titBottom);

    const txtBottom = document.createElement("p");
    txtBottom.style.fontSize = "17px";
    txtBottom.style.fontFamily = "Lora-Regular_1hp, serif";
    txtBottom.style.color = "#EDEEEE";
    txtBottom.style.lineHeight = "1.45";
    txtBottom.style.margin = "0";
    txtBottom.textContent = variabilidad;
    bottomWrapper.appendChild(txtBottom);

    container.appendChild(bottomWrapper);
  }
}

const MAX_CANVAS_DIM = 14000; // margen seguro bajo el límite típico de 16384

export async function generarPlanNutricional(pacienteId: string) {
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

  const ultimoPlan = obtenerUltimoPlan(pacienteId);
  const ctx = buildContexto(paciente, r, paciente.proximaConsulta);

  // 1. Cargar HTML base
  const res = await fetch("/Plan nutricional.html");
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
  const defaultPagina2 = pagina2PorDefecto(pacBase, antBase);
  const existingPagina2 = ultimoPlan?.pagina2;
  const pagina2Data: Pagina2Plan = {
    diagnosticoIntegrado: defaultPagina2.diagnosticoIntegrado,
    odin: defaultPagina2.odin,
    metaProximaSesion: defaultPagina2.metaProximaSesion,
    objetivos:
      existingPagina2?.objetivos?.length
        ? existingPagina2.objetivos
        : defaultPagina2.objetivos,
    macronutrientes: defaultPagina2.macronutrientes,
  };
  if (allPages[1]) reemplazarPagina2ConBloqueLimpio(allPages[1], pagina2Data);

  const pagina4Data: Pagina4Plan = ultimoPlan?.pagina4 || {
    puntos: [],
    variabilidad: "",
  };
  if (allPages[3]) reemplazarPagina4ConBloqueLimpio(allPages[3], pagina4Data);

    // Recolectar spans con data-plan-key (con posición y capacidad original)
  const keyedSpans: KeyedSpanInfo[] = [];

  allPages.forEach((page, pageIndex) => {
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
  ajustarPosicionYOcultarVacios(allPages, keyedSpans, textos);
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

  allPages.forEach((page, pageIndex) => {
    const dims = getPageDims(page);
    if (!dims) return;

    const clone = page.cloneNode(true) as HTMLElement;
    clone.style.margin = "0";
    clone.style.display = "block";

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
