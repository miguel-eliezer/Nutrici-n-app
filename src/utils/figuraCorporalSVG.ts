/**
 * Figura corporal paramétrica con puntos de medición (S2.12).
 *
 * Sustituye la ilustración genérica de la página 3 del plan por una silueta
 * dibujada a medida (sexo y edad) sobre la que se marcan los puntos de
 * medición antropométrica reales del paciente: cintura, cadera,
 * circunferencia braquial (CB), pliegue tricipital y pantorrilla. Si un valor
 * no está registrado se muestra "—", para que se vea qué falta medir.
 */

export interface RegistroFigura {
  cintura?: number | string;
  cadera?: number | string;
  /** Circunferencia braquial (cm). */
  braquial?: number | string;
  circunferenciaBraquial?: number | string;
  /** Pliegue tricipital (mm). */
  tricipital?: number | string;
  pantorrilla?: number | string;
}

export interface FiguraCorporalOpciones {
  sexo?: string;
  /** Edad en años; con menos de 20 se usan proporciones pediátricas. */
  edadAnios?: number | null;
  registro?: RegistroFigura | null;
  /** Ancho/alto del recuadro en px (por defecto 250×458, el área reservada). */
  ancho?: number;
  alto?: number;
  /** Y superior del recuadro en la página (por defecto 272: debajo del título). */
  top?: number;
}

const VB = { w: 250, h: 506 };

const COLOR_Relleno = "#F6F3FC";
const COLOR_Trazo = "#9B86C9";
const COLOR_Marca = "#7E57C2";
const COLOR_ETIQUETA = "#1F3B4D";
const COLOR_VALOR = "#3A6265";
const FUENTE = "Helvetica, Arial, sans-serif";

function numero(valor?: number | string): number {
  const n = Number(String(valor ?? "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function fmt(valor: number, decimales = 1, sufijo = ""): string {
  if (!valor) return "—";
  const txt = Number.isInteger(valor)
    ? String(valor)
    : valor.toFixed(decimales).replace(".", ",");
  return `${txt}${sufijo}`;
}

interface PuntoMedicion {
  clave: string;
  /** Líneas de la etiqueta (una o dos). */
  etiqueta: string[];
  valor: string;
  /** Anclaje sobre la figura. */
  ax: number;
  ay: number;
  /** Línea horizontal que cruza la región medida (opcional). */
  cruce?: [number, number];
  /** Y de la etiqueta en la columna derecha. */
  ly: number;
}

/**
 * SVG de la figura con los puntos de medición. Se devuelve como string para
 * poder inyectarlo en el clon de la plantilla antes de rasterizar el PDF.
 */
export function svgFiguraCorporal(op: FiguraCorporalOpciones = {}): string {
  const sexo = (op.sexo || "").toLowerCase();
  const femenino = sexo.startsWith("f") || sexo.startsWith("mujer");
  const edad = typeof op.edadAnios === "number" && op.edadAnios >= 0 ? op.edadAnios : null;
  const infantil = edad !== null && edad < 20;

  const cx = 92;
  let sw = femenino ? 34 : 44; // semiancho de hombros
  let ww = femenino ? 24 : 30; // semiancho de cintura
  let hw = femenino ? 42 : 38; // semiancho de cadera
  let headRx = femenino ? 23 : 25;
  let headRy = femenino ? 28 : 30;
  let headCy = 44;
  let shoulderY = 92;
  let hipY = 250;
  let footY = 496;

  if (infantil) {
    // Niños: cabeza proporcionalmente mayor y piernas más cortas.
    const escalaCabeza = edad! < 6 ? 1.32 : edad! < 12 ? 1.16 : 1.07;
    const escalaCuerpo = edad! < 6 ? 0.74 : edad! < 12 ? 0.86 : 0.95;
    headRx *= escalaCabeza;
    headRy *= escalaCabeza;
    headCy = 16 + headRy;
    shoulderY = Math.round(headCy + headRy + 16);
    sw = Math.round(sw * escalaCuerpo);
    ww = Math.round(ww * escalaCuerpo);
    hw = Math.round(hw * escalaCuerpo);
    hipY = shoulderY + Math.round((footY - shoulderY) * 0.47);
  }

  const brazoDer = (lado: 1 | -1): string => {
    const s = lado; // 1 derecha, -1 izquierda
    const X = (d: number) => cx + s * d;
    return [
      `M ${X(sw - 4)} ${shoulderY + 6}`,
      `C ${X(sw + 8)} ${shoulderY + 14} ${X(sw + 18)} ${shoulderY + 46} ${X(sw + 22)} ${shoulderY + 96}`,
      `C ${X(sw + 25)} ${shoulderY + 130} ${X(sw + 25)} ${shoulderY + 152} ${X(sw + 23)} ${shoulderY + 186}`,
      `C ${X(sw + 23)} ${shoulderY + 200} ${X(sw + 19)} ${shoulderY + 208} ${X(sw + 13)} ${shoulderY + 208}`,
      `C ${X(sw + 7)} ${shoulderY + 208} ${X(sw + 5)} ${shoulderY + 200} ${X(sw + 7)} ${shoulderY + 186}`,
      `C ${X(sw + 9)} ${shoulderY + 152} ${X(sw + 9)} ${shoulderY + 130} ${X(sw + 7)} ${shoulderY + 96}`,
      `C ${X(sw + 3)} ${shoulderY + 46} ${X(sw - 9)} ${shoulderY + 20} ${X(sw - 17)} ${shoulderY + 14}`,
      "Z",
    ].join(" ");
  };

  const pierna = (lado: 1 | -1): string => {
    const s = lado;
    const X = (d: number) => cx + s * d;
    return [
      `M ${X(hw - 4)} ${hipY}`,
      `L ${X(7)} ${hipY}`,
      `C ${X(9)} ${hipY + 60} ${X(12)} ${hipY + 104} ${X(14)} ${hipY + 146}`,
      `C ${X(16)} ${hipY + 186} ${X(17)} ${hipY + 206} ${X(17)} ${footY - 26}`,
      `L ${X(34)} ${footY - 26}`,
      `C ${X(35)} ${footY - 60} ${X(36)} ${hipY + 176} ${X(36)} ${hipY + 150}`,
      `C ${X(38)} ${hipY + 118} ${X(40)} ${hipY + 96} ${X(38)} ${hipY + 74}`,
      `C ${X(36)} ${hipY + 46} ${X(hw + 4)} ${hipY + 26} ${X(hw - 4)} ${hipY}`,
      "Z",
    ].join(" ");
  };

  const torso = [
    `M ${cx - sw} ${shoulderY + 8}`,
    `C ${cx - sw} ${shoulderY - 4} ${cx - sw + 16} ${shoulderY - 8} ${cx - 13} ${shoulderY - 8}`,
    `L ${cx + 13} ${shoulderY - 8}`,
    `C ${cx + sw - 16} ${shoulderY - 8} ${cx + sw} ${shoulderY - 4} ${cx + sw} ${shoulderY + 8}`,
    // Hombro → cintura (estrechamiento marcado)
    `C ${cx + sw - 4} ${shoulderY + 40} ${cx + ww + 10} ${shoulderY + 52} ${cx + ww} ${shoulderY + 78}`,
    // Cintura → cadera
    `C ${cx + ww + 6} ${shoulderY + 108} ${cx + hw - 2} ${shoulderY + 116} ${cx + hw} ${hipY}`,
    `L ${cx - hw} ${hipY}`,
    `C ${cx - hw + 2} ${shoulderY + 116} ${cx - ww - 6} ${shoulderY + 108} ${cx - ww} ${shoulderY + 78}`,
    `C ${cx - ww - 10} ${shoulderY + 52} ${cx - sw + 4} ${shoulderY + 40} ${cx - sw} ${shoulderY + 8}`,
    "Z",
  ].join(" ");

  // ── Puntos de medición ────────────────────────────────────────────────────
  const reg = op.registro || {};
  const cb = numero(reg.circunferenciaBraquial || reg.braquial);
  const puntos: PuntoMedicion[] = [
    {
      clave: "cb",
      etiqueta: ["CB"],
      valor: `${fmt(cb, 1, " cm")}`,
      ax: cx + sw + 15,
      ay: shoulderY + 58,
      cruce: [cx + sw + 6, cx + sw + 24],
      ly: shoulderY + 18,
    },
    {
      clave: "cintura",
      etiqueta: ["Cintura"],
      valor: `${fmt(numero(reg.cintura), 1, " cm")}`,
      ax: cx + ww,
      ay: shoulderY + 78,
      cruce: [cx - ww, cx + ww],
      ly: shoulderY + 74,
    },
    {
      clave: "tricipital",
      etiqueta: ["Pliegue", "tricipital"],
      valor: `${fmt(numero(reg.tricipital), 1, " mm")}`,
      ax: cx + sw + 15,
      ay: shoulderY + 104,
      ly: shoulderY + 113,
    },
    {
      clave: "cadera",
      etiqueta: ["Cadera"],
      valor: `${fmt(numero(reg.cadera), 1, " cm")}`,
      ax: cx + hw,
      ay: hipY - 6,
      cruce: [cx - hw + 2, cx + hw],
      ly: hipY,
    },
    {
      clave: "pantorrilla",
      etiqueta: ["Pantorrilla"],
      valor: `${fmt(numero(reg.pantorrilla), 1, " cm")}`,
      ax: cx + 25,
      ay: hipY + 150,
      cruce: [cx + 8, cx + 33],
      ly: hipY + 148,
    },
  ];

  const labelX = 166;
  const marcas = puntos
    .map((p) => {
      const cruce = p.cruce
        ? `<line x1="${p.cruce[0]}" y1="${p.ay}" x2="${p.cruce[1]}" y2="${p.ay}" stroke="${COLOR_Marca}" stroke-width="1.6" stroke-linecap="round"/>`
        : "";
      const lider = `<line x1="${p.ax}" y1="${p.ay}" x2="${labelX - 6}" y2="${p.ly}" stroke="${COLOR_Marca}" stroke-width="1" stroke-dasharray="3 3"/>`;
      const punto = `<circle cx="${p.ax}" cy="${p.ay}" r="4" fill="${COLOR_Marca}" stroke="#fff" stroke-width="1.5"/>`;
      const lineas = p.etiqueta
        .map(
          (t, i) =>
            `<tspan x="${labelX}" dy="${i === 0 ? 0 : 12}">${t}</tspan>`
        )
        .join("");
      const altoTxt = p.etiqueta.length * 12;
      const etiquetaTxt = `<text y="${p.ly - 4}" font-family="${FUENTE}" font-size="10.5" font-weight="bold" fill="${COLOR_ETIQUETA}">${lineas}</text>`;
      const valorTxt = `<text x="${labelX}" y="${p.ly - 4 + altoTxt}" font-family="${FUENTE}" font-size="10" fill="${COLOR_VALOR}">${p.valor}</text>`;
      return `${cruce}${lider}${punto}${etiquetaTxt}${valorTxt}`;
    })
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VB.w} ${VB.h}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet">
  <rect x="0" y="0" width="${VB.w}" height="${VB.h}" fill="#ffffff"/>
  <g fill="${COLOR_Relleno}" stroke="${COLOR_Trazo}" stroke-width="1.6" stroke-linejoin="round">
    <ellipse cx="${cx}" cy="${headCy}" rx="${headRx}" ry="${headRy}"/>
    <path d="M ${cx - 10} ${headCy + headRy - 4} L ${cx + 10} ${headCy + headRy - 4} L ${cx + 11} ${shoulderY - 6} L ${cx - 11} ${shoulderY - 6} Z"/>
    <path d="${torso}"/>
    <path d="${brazoDer(-1)}"/>
    <path d="${brazoDer(1)}"/>
    <path d="${pierna(-1)}"/>
    <path d="${pierna(1)}"/>
    <ellipse cx="${cx - 23}" cy="${footY - 20}" rx="15" ry="8"/>
    <ellipse cx="${cx + 23}" cy="${footY - 20}" rx="15" ry="8"/>
  </g>
  <text x="${labelX}" y="44" font-family="${FUENTE}" font-size="11" font-weight="bold" fill="${COLOR_Marca}">Puntos de</text>
  <text x="${labelX}" y="57" font-family="${FUENTE}" font-size="11" font-weight="bold" fill="${COLOR_Marca}">medición</text>
  <g>${marcas}</g>
</svg>`;
}

/**
 * Recuadro listo para insertar en la página 3: fondo opaco que tapa la
 * ilustración genérica de la plantilla + la figura paramétrica.
 *
 * El área reservada de la plantilla va de y=225 a y=730, pero el título
 * "Estado nutricional actual" está en y=242: por eso el recuadro empieza en
 * y=272, por debajo del título, y mide 458 px hasta el pie del área.
 */
export function crearFiguraCorporal(op: FiguraCorporalOpciones = {}): HTMLDivElement {
  const top = op.top ?? 272;
  const caja = document.createElement("div");
  caja.style.position = "absolute";
  caja.style.left = "0px";
  caja.style.top = `${top}px`;
  caja.style.width = `${op.ancho ?? 250}px`;
  caja.style.height = `${op.alto ?? 730 - top}px`;
  caja.style.background = "#ffffff";
  caja.style.zIndex = "1";
  caja.style.pointerEvents = "none";
  caja.setAttribute("data-figura-corporal", "1");
  caja.innerHTML = svgFiguraCorporal(op);
  return caja;
}
