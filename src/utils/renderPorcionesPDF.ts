/* eslint-disable @typescript-eslint/no-explicit-any */
import { PlanNutricionalData, PorcionGrupo, Comida } from "views/admin/plan/types";
import { comidasOrden, nombresComida, formatearFraccion } from "views/admin/plan/utils/planDefaults";
import type { FilaComparacion } from "utils/comparacionPauta";

export function parsearAversiones(aversionesRaw?: string): string[] {
  if (!aversionesRaw || aversionesRaw.trim() === "") return [];
  if (/ninguna en particular/i.test(aversionesRaw)) return [];
  return aversionesRaw
    .split(/[,;]/g)
    .map((a) => a.trim().toLowerCase())
    .filter((a) => a.length > 0 && a !== "ninguna en particular");
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function coincideAversion(texto: string, aversiones: string[]): boolean {
  const t = normalizar(texto);
  return aversiones.some((av) => {
    const avNorm = normalizar(av);
    return t.includes(avNorm);
  });
}

function extraerPosicion(span: HTMLElement): { left: number; bottom: number } {
  const style = span.getAttribute("style") || "";
  const leftMatch = style.match(/left:\s*([\d.]+)px/);
  const bottomMatch = style.match(/bottom:\s*([\d.]+)px/);
  return {
    left: leftMatch ? parseFloat(leftMatch[1]) : 0,
    bottom: bottomMatch ? parseFloat(bottomMatch[1]) : 0,
  };
}

function formatCantidad(cantidad: number | string): string {
  const n = Number(cantidad);
  if (isNaN(n)) return String(cantidad);
  if (n === 0) return "0";
  if (Math.floor(n) === n) return String(n);
  return n.toFixed(1);
}

function encontrarCantidadPorIds(
  porciones: PorcionGrupo[],
  ids: string[]
): number {
  return porciones
    .filter((p) => ids.includes(p.id))
    .reduce((sum, p) => sum + (Number(p.cantidad) || 0), 0);
}

function encontrarCantidadPorId(
  porciones: PorcionGrupo[],
  id: string
): number {
  const item = porciones.find((p) => p.id === id);
  return Number(item?.cantidad) || 0;
}

function spansDePagina(page: HTMLElement): HTMLElement[] {
  const container = page.querySelector(".text-container");
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(".t"));
}

function filtrarSpansPorAversiones(page: HTMLElement, aversiones: string[]) {
  if (aversiones.length === 0) return;
  spansDePagina(page).forEach((span) => {
    const texto = span.textContent || "";
    if (coincideAversion(texto, aversiones)) {
      span.style.visibility = "hidden";
      span.style.color = "transparent";
    }
  });
}

function actualizarSpanPorPosicion(
  spans: HTMLElement[],
  left: number,
  bottom: number,
  cantidad: number | string,
  tolerancia = 20
) {
  const span = spans.find((s) => {
    const pos = extraerPosicion(s);
    return Math.abs(pos.left - left) <= tolerancia && Math.abs(pos.bottom - bottom) <= tolerancia;
  });
  if (span) {
    const texto = formatCantidad(cantidad);
    span.textContent = texto + " ";
    if (texto.trim().length > 1) {
      const computed = parseFloat(getComputedStyle(span).fontSize) || 48;
      span.style.fontSize = `${Math.round(computed * 0.78)}px`;
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Páginas 11-13: mantener diseño original, solo cambiar números y filtrar ejemplos
// ─────────────────────────────────────────────────────────────────────────────

export function renderizarPagina11(
  page: HTMLElement,
  porciones: PorcionGrupo[],
  aversiones: string[]
) {
  const spans = spansDePagina(page);
  actualizarSpanPorPosicion(spans, 215, 761, encontrarCantidadPorId(porciones, "cereales"));
  actualizarSpanPorPosicion(spans, 215, 429, encontrarCantidadPorId(porciones, "verduras_color"));
  actualizarSpanPorPosicion(spans, 227, 334, encontrarCantidadPorId(porciones, "verduras_hoja"));
  actualizarSpanPorPosicion(spans, 218, 178, encontrarCantidadPorId(porciones, "frutas"));
  filtrarSpansPorAversiones(page, aversiones);
}

export function renderizarPagina12(
  page: HTMLElement,
  porciones: PorcionGrupo[],
  aversiones: string[]
) {
  const spans = spansDePagina(page);
  actualizarSpanPorPosicion(spans, 214, 870, encontrarCantidadPorIds(porciones, ["carnes_ag", "carnes_bg"]));
  actualizarSpanPorPosicion(spans, 219, 654, encontrarCantidadPorIds(porciones, ["lacteos_ag", "lacteos_mg", "lacteos_bg"]));
  actualizarSpanPorPosicion(spans, 226, 457, encontrarCantidadPorId(porciones, "lacteos_bg"));
  actualizarSpanPorPosicion(spans, 227, 375, encontrarCantidadPorIds(porciones, ["lacteos_ag", "lacteos_mg"]));
  actualizarSpanPorPosicion(spans, 200, 244, encontrarCantidadPorId(porciones, "aceites"));
  actualizarSpanPorPosicion(spans, 227, 145, encontrarCantidadPorId(porciones, "lipidos"));
  filtrarSpansPorAversiones(page, aversiones);
}

export function renderizarPagina13(
  page: HTMLElement,
  porciones: PorcionGrupo[],
  aversiones: string[]
) {
  const spans = spansDePagina(page);
  actualizarSpanPorPosicion(spans, 220, 857, encontrarCantidadPorId(porciones, "azucar"));
  actualizarSpanPorPosicion(spans, 223, 676, encontrarCantidadPorId(porciones, "legumbres"));
  filtrarSpansPorAversiones(page, aversiones);
}

// ─────────────────────────────────────────────────────────────────────────────
// Página 14: tabla de distribución — mantener diseño original
// ─────────────────────────────────────────────────────────────────────────────

const MAPA_GRUPOS_P14: Record<string, string> = {
  CEREALES: "cereales",
  "VERDURAS DE COLOR": "verdurasColor",
  "VERDURAS DE HOJA": "verdurasHoja",
  FRUTAS: "frutas",
  CARNES: "carnes",
  "LECHE Y DERIVADOS": "lacteos",
  ACEITES: "aceites",
  "ALIMENTOS RICOS EN": "lipidos",
  LÍPIDOS: "lipidos",
};

function idsPorGrupo(grupo: string): string[] {
  switch (grupo) {
    case "cereales": return ["cereales"];
    case "verdurasColor": return ["verduras_color"];
    case "verdurasHoja": return ["verduras_hoja"];
    case "frutas": return ["frutas"];
    case "carnes": return ["carnes_ag", "carnes_bg"];
    case "lacteos": return ["lacteos_ag", "lacteos_mg", "lacteos_bg"];
    case "aceites": return ["aceites"];
    case "lipidos": return ["lipidos"];
    default: return [grupo];
  }
}

export function renderizarPagina14(
  page: HTMLElement,
  plan: PlanNutricionalData,
  aversiones: string[]
) {
  const spans = spansDePagina(page);
  const container = page.querySelector<HTMLElement>(".text-container");

  const COLUMNAS = [
    { key: "total" as const, min: 650, max: 830, center: 740 },
    { key: "desayuno" as const, min: 930, max: 1070, center: 1000 },
    { key: "meriendaAM" as const, min: 1190, max: 1330, center: 1260 },
    { key: "almuerzo" as const, min: 1460, max: 1600, center: 1530 },
    { key: "meriendaPM" as const, min: 1690, max: 1830, center: 1760 },
    { key: "cena" as const, min: 1920, max: 2060, center: 1990 },
  ];

  const TOLERANCIA = 40;

  const rows: { grupoId: string; ids: string[]; bottom: number; refClass: string }[] = [];
  const seen = new Set<string>();

  spans.forEach((span) => {
    const texto = (span.textContent || "").trim().toUpperCase();
    const pos = extraerPosicion(span);

    const grupoPdf = Object.keys(MAPA_GRUPOS_P14).find((g) => texto.includes(g));
    if (!grupoPdf || pos.left > 500) return;

    const grupoId = MAPA_GRUPOS_P14[grupoPdf];
    if (seen.has(grupoId)) return;
    seen.add(grupoId);

    const ids = idsPorGrupo(grupoId);
    const filaBottom = pos.bottom;
    const spansFila = spans.filter(
      (s) => Math.abs(extraerPosicion(s).bottom - filaBottom) < TOLERANCIA
    );
    const refSpan = spansFila.find((s) => extraerPosicion(s).left > 600);

    rows.push({
      grupoId,
      ids,
      bottom: filaBottom,
      refClass: refSpan?.className || "t s3a",
    });
  });

  rows.forEach((row) => {
    COLUMNAS.forEach((col) => {
      const existente = spans.find((s) => {
        const p = extraerPosicion(s);
        return (
          Math.abs(p.bottom - row.bottom) < TOLERANCIA &&
          p.left >= col.min &&
          p.left <= col.max
        );
      });

      if (existente) {
        existente.textContent = " ";
      }
    });
  });

  rows.forEach((row) => {
    COLUMNAS.forEach((col) => {
      if (col.key === "total") {
        const existente = spans.find((s) => {
          const p = extraerPosicion(s);
          return (
            Math.abs(p.bottom - row.bottom) < TOLERANCIA &&
            p.left >= col.min &&
            p.left <= col.max
          );
        });
        const celda = existente || (() => {
          if (!container) return null;
          const n = document.createElement("span");
          n.className = row.refClass;
          n.setAttribute("style", `left:${col.center}px;bottom:${row.bottom}px;letter-spacing:0.08px;`);
          container.appendChild(n);
          return n;
        })();
        if (!celda) return;
        const total = encontrarCantidadPorIds(plan.porciones, row.ids);
        celda.textContent = formatCantidad(total) + " ";
        return;
      }

      const valor = plan.distribucion[col.key]?.[row.grupoId as keyof typeof plan.distribucion.desayuno];
      const tieneValor = valor !== undefined && String(valor).trim() !== "";

      if (!tieneValor) return;

      const existente = spans.find((s) => {
        const p = extraerPosicion(s);
        return (
          Math.abs(p.bottom - row.bottom) < TOLERANCIA &&
          p.left >= col.min &&
          p.left <= col.max
        );
      });

      let textoValor: string;
      if (typeof valor === "number") {
        textoValor = Number.isInteger(valor) ? String(valor) : valor.toFixed(1);
      } else {
        textoValor = String(valor).trim();
      }

      if (existente) {
        existente.textContent = textoValor + " ";
      } else if (container) {
        const nuevo = document.createElement("span");
        nuevo.className = row.refClass;
        nuevo.setAttribute(
          "style",
          `left:${col.center}px;bottom:${row.bottom}px;letter-spacing:0.08px;`
        );
        nuevo.textContent = textoValor + " ";
        container.appendChild(nuevo);
      }
    });
  });

  filtrarSpansPorAversiones(page, aversiones);
}

// ─────────────────────────────────────────────────────────────────────────────
// Página 15: ejemplos de menú — blank-slate approach
// ─────────────────────────────────────────────────────────────────────────────

const BLOQUES_COMIDA: {
  comida: Comida;
  label: string;
}[] = [
  { comida: "desayuno", label: "DESAYUNO" },
  { comida: "meriendaAM", label: "MERIENDA" },
  { comida: "almuerzo", label: "ALMUERZO" },
  { comida: "meriendaPM", label: "MERIENDA" },
  { comida: "cena", label: "CENA" },
];

const FONT_SIZE = 23;
const LEFT_COL_LEFT = 27;
const LINE_HEIGHT = 27;
const MAX_CHARS_LINEA_P15 = 170;

function dividirEnLineas(texto: string, maxChars: number): string[] {
  if (texto.length <= maxChars) return [texto];

  const lineas: string[] = [];
  let actual = "";

  const partes = texto.split(" + ");
  partes.forEach((parte) => {
    const candidata = actual ? `${actual} + ${parte}` : parte;
    if (candidata.length > maxChars && actual) {
      lineas.push(actual);
      actual = parte;
    } else {
      actual = candidata;
    }
  });

  if (actual) lineas.push(actual);
  return lineas;
}

function crearSpan(
  container: HTMLElement,
  texto: string,
  left: number,
  bottom: number,
  clase: string,
  bold = false
): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = clase;
  const boldStyle = bold ? "font-weight:bold;" : "";
  span.setAttribute(
    "style",
    `position:absolute;left:${left}px;bottom:${bottom}px;letter-spacing:-0.24px;font-size:${FONT_SIZE}px;${boldStyle}max-width:2100px;white-space:pre-wrap;word-wrap:break-word;`
  );
  span.textContent = texto;
  container.appendChild(span);
  return span;
}

// Alto real que ocupó el span renderizado (si el texto dio 2 líneas visuales,
// devuelve el doble). Así el cursor nunca queda por encima de lo dibujado.
function altoRenderizado(span: HTMLElement): number {
  const alto = span.offsetHeight;
  return alto > 0 ? alto + 2 : LINE_HEIGHT;
}

function colorGrupo(texto: string): string {
  const t = texto.toUpperCase();
  if (t.includes("CEREAL") || t.includes("ARROZ") || t.includes("PASTA") || t.includes("PAN") || t.includes("HARINA") || t.includes("MAIZ") || t.includes("AVENA") || t.includes("GALLETA")) return "#2E7D32";
  if (t.includes("HOJA VERDE")) return "#388E3C";
  if (t.includes("VERDURA")) return "#E65100";
  if (t.includes("PROTEINA") || t.includes("PROTEÍNA")) return "#C62828";
  if (t.includes("CARNE")) return "#C62828";
  if (t.includes("ACEITE") || t.includes("LIPIDO") || t.includes("LÍPIDO") || t.includes("GRASA")) return "#F57F17";
  if (t.includes("LACTEO") || t.includes("LÁCTEO") || t.includes("YOGURT") || t.includes("QUESO") || t.includes("LECHE")) return "#6A1B9A";
  if (t.includes("FRUTA")) return "#D84315";
  return "#3A6265";
}

function crearComposicionColoreada(
  container: HTMLElement,
  texto: string,
  left: number,
  bottom: number
): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = "t s3g";
  span.setAttribute("style", `position:absolute;left:${left}px;bottom:${bottom}px;font-size:${FONT_SIZE}px;max-width:2100px;white-space:pre-wrap;word-wrap:break-word;letter-spacing:-0.24px;color:#111;font-weight:bold;`);
  span.textContent = texto;
  container.appendChild(span);
  return span;
}

function crearLineas(
  container: HTMLElement,
  lineas: string[],
  left: number,
  bottomInicio: number,
  clase: string
): number {
  let bottom = bottomInicio;
  lineas.forEach((linea) => {
    crearSpan(container, linea + " ", left, bottom, clase);
    bottom -= LINE_HEIGHT;
  });
  return bottom;
}

export function renderizarPagina15(
  page: HTMLElement,
  plan: PlanNutricionalData,
  aversiones: string[]
) {
  const container = page.querySelector<HTMLElement>(".text-container");
  if (!container) return;

  container.textContent = "";

  const headerSpan = document.createElement("span");
  headerSpan.className = "t s3f";
  headerSpan.setAttribute(
    "style",
    "position:absolute;left:903px;bottom:1037px;letter-spacing:0.18px;font-size:40px;"
  );
  headerSpan.textContent = "EJEMPLO DE MENÚ ";
  container.appendChild(headerSpan);

  const pacienteSpan = document.createElement("span");
  pacienteSpan.className = "t s3d";
  const nombreVisible = String(plan.datosPaciente?.nombre || "").trim();
  pacienteSpan.setAttribute(
    "style",
    "position:absolute;left:1848px;bottom:1049px;width:307px;display:block;text-align:center;font-size:27px;letter-spacing:0.5px;"
  );
  pacienteSpan.textContent = nombreVisible.toUpperCase();
  container.appendChild(pacienteSpan);

  if (plan.hidratacion) {
    const hidSpan = document.createElement("span");
    hidSpan.className = "t s3v";
    hidSpan.setAttribute(
      "style",
      "position:absolute;left:16px;bottom:1042px;letter-spacing:-0.13px;font-size:39px;"
    );
    hidSpan.textContent = `Hidratación: ${plan.hidratacion} `;
    container.appendChild(hidSpan);
  }

  let cursor = 950;

  BLOQUES_COMIDA.forEach((bloque) => {
    const datos = plan.ejemplosMenu[bloque.comida];

    const hora = datos?.hora || "—";
    const spanHora = crearSpan(container, `HORA: ${hora}`, LEFT_COL_LEFT, cursor, "t s3g", true);
    cursor -= altoRenderizado(spanHora) + 14;

    if (datos?.composicion) {
      const textoComp = `${bloque.label}: ${datos.composicion}`;
      const lineas = dividirEnLineas(textoComp, MAX_CHARS_LINEA_P15);
      let b = cursor;
      lineas.forEach((linea) => {
        const span = crearComposicionColoreada(container, linea, LEFT_COL_LEFT, b);
        b -= altoRenderizado(span);
      });
      cursor = b - 8;
    }

    if (datos?.ejemplo) {
      const lineas = dividirEnLineas(`EJEMPLO: ${datos.ejemplo}`, MAX_CHARS_LINEA_P15);
      let b = cursor;
      lineas.forEach((linea, li) => {
        const span = crearSpan(container, linea, LEFT_COL_LEFT, b, "t s3k", li === 0);
        b -= altoRenderizado(span);
      });
      cursor = b;
    }

    cursor -= 16;
  });

  filtrarSpansPorAversiones(page, aversiones);
}

// -----------------------------------------------------------------------------
// Página comparación: consumido vs pauta
// -----------------------------------------------------------------------------

export function renderizarPaginaComparacion(
  page: HTMLElement,
  filas: FilaComparacion[]
) {
  const container = page.querySelector<HTMLElement>(".text-container");
  if (!container) return;

  container.textContent = "";

  const headerSpan = document.createElement("span");
  headerSpan.className = "t s3f";
  headerSpan.setAttribute(
    "style",
    "position:absolute;left:27px;bottom:1170px;letter-spacing:0.18px;font-size:38px;"
  );
  headerSpan.textContent = "COMPARACION DE PORCIONES: CONSUMIDO VS PAUTA ";
  container.appendChild(headerSpan);

  const subSpan = document.createElement("span");
  subSpan.className = "t s3g";
  subSpan.setAttribute(
    "style",
    "position:absolute;left:27px;bottom:1125px;letter-spacing:-0.2px;font-size:22px;"
  );
  subSpan.textContent =
    "Porciones consumidas (recordatorio 24h) frente a las porciones de la pauta ";
  container.appendChild(subSpan);

  const crearLinea = (
    texto: string,
    left: number,
    bottom: number,
    bold: boolean,
    color?: string
  ) => {
    const span = document.createElement("span");
    span.className = "t s3k";
    const estiloColor = color ? `color:${color};` : "";
    span.setAttribute(
      "style",
      `position:absolute;left:${left}px;bottom:${bottom}px;letter-spacing:-0.24px;font-size:${FONT_SIZE}px;${bold ? "font-weight:bold;" : ""}${estiloColor}white-space:pre;`
    );
    span.textContent = texto;
    container.appendChild(span);
  };

  crearLinea("GRUPO DE ALIMENTO", 27, 1075, true, "#3A6265");
  crearLinea("CONSUMIDO", 430, 1075, true, "#3A6265");
  crearLinea("PAUTA", 600, 1075, true, "#3A6265");
  crearLinea("DIFERENCIA", 760, 1075, true, "#3A6265");

  let bottom = 1030;
  filas.forEach((f) => {
    if (f.consumido === 0 && f.pauta === 0) {
      bottom -= 34;
      return;
    }
    crearLinea(f.nombre, 27, bottom, true);
    crearLinea(`${f.consumido} porc.`, 430, bottom, false);
    // Sin pauta en el plan (bebidas): el consumo es libre, no un faltante.
    crearLinea(f.sinPauta ? "Libre" : `${f.pauta} porc.`, 600, bottom, false);
    if (f.sinPauta) {
      crearLinea("—", 760, bottom, false, "#777777");
    } else {
      const diff = f.diferencia > 0 ? `+${f.diferencia}` : f.diferencia;
      const color =
        f.diferencia === 0 ? "#2E7D32" : f.diferencia > 0 ? "#F57F17" : "#2C7BB6";
      crearLinea(`${diff} porc.`, 760, bottom, true, color);
    }
    bottom -= 34;
  });

  if (bottom > 60) {
    crearLinea(
      "Diferencia positiva: consume MAS de lo recomendado en ese grupo. " +
        "Diferencia negativa: consume MENOS. " +
        "Se recomienda ajustar progresivamente hacia la pauta.",
      27,
      Math.max(bottom, 60),
      false,
      "#777777"
    );
  }
}
