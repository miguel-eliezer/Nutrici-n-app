// Guía de combinaciones por tiempo de comida (fuente única de verdad).
// Reglas según "GUÍA DE COMBINACIONES PARA EL GENERADOR DE PLANES":
// clasificación por tiempo de comida, matriz de compatibilidad y reglas "EVITAR".
import {
  ALIMENTOS,
  gruposAlimento,
  momentoPorDefecto,
  type Alimento,
  type GrupoAlimento,
  type MomentoAlimento,
} from "./alimentos";
import type { Comida, GrupoDistribucion } from "../views/admin/plan/types";

export type TipoComida =
  | "desayuno"
  | "mediaMañana"
  | "merienda"
  | "almuerzo"
  | "cena"
  | "otro";

export const normalizarTexto = (texto: string): string =>
  (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

// Los nombres de tiempo de comida en el recordatorio son texto libre
// (se pueden renombrar o importar desde PDF), por eso se normalizan por patrón.
export function normalizarTipoComida(nombre?: string): TipoComida {
  const t = normalizarTexto(nombre || "");
  if (!t) return "otro";
  if (t.includes("desayuno")) return "desayuno";
  if (t.includes("media") && t.includes("manana")) return "mediaMañana";
  if (t.includes("dormir") || t.includes("recostar")) return "merienda";
  if (t.includes("merienda") || t.includes("colacion") || t.includes("antojo")) return "merienda";
  if (t.includes("almuerzo") || t.includes("mediodia") || t === "comida" || t.includes("almorzo"))
    return "almuerzo";
  if (t.includes("cena") || t.includes("noche")) return "cena";
  return "otro";
}

// ── Reglas de compatibilidad (matriz de compatibilidad §9 + clasificación §2) ─

interface ReglaComida {
  grupos: GrupoAlimento[];
  excluirIds?: string[];
  excluirSiContiene?: string[];
}

// Cereales/tubérculos típicos de comida principal: no van en desayuno ni merienda.
const CEREALES_COMIDA = [
  "arroz",
  "pasta",
  "quinua",
  "papa",
  "yuca",
  "batata",
  "ñame",
  "ocumo",
  "arracacha",
  "funchi",
  "cebada",
  "cotufas",
  "hallaca",
];

// Cereales de desayuno: no sustituyen el carbohidrato de almuerzo/cena (§8).
const CEREALES_DESAYUNO = ["cornflakes", "cereal", "avena", "galleta", "panqueca"];

const LEGUMBRES_IDS = [
  "caraotas_negras",
  "caraotas_blancas",
  "caraotas_rojas",
  "lentejas",
  "garbanzos",
  "frijoles",
  "arvejas",
  "soya",
  "tofu",
];

// En desayuno la guía solo admite huevos, jamón de pavo y carne/pollo mechado.
const PESCADOS_MARISCOS_IDS = [
  "pescado_blanco",
  "robalo",
  "merluza",
  "pescado_azul",
  "camarones",
  "almejas",
  "mejillones",
  "calamares",
  "pulpo",
  "vísceras_hígado",
  "riñonada",
];

const REGLAS_COMIDA: Record<TipoComida, ReglaComida> = {
  // §2: arepa, pan, avena, casabe, huevos, jamón de pavo, quesos, yogurt/leche,
  // frutas, aguacate, mantequilla de maní, semillas; también carne o pollo mechado.
  desayuno: {
    grupos: [
      "cereales",
      "lacteos",
      "frutas",
      "proteinas_animales",
      "proteinas_vegetales",
      "verduras",
      "grasas",
      "azucares",
      "bebidas",
    ],
    excluirIds: [...PESCADOS_MARISCOS_IDS, ...LEGUMBRES_IDS],
    excluirSiContiene: CEREALES_COMIDA,
  },
  // §2 media mañana / §4 merienda: más sencilla que una comida principal.
  mediaMañana: {
    grupos: [
      "frutas",
      "lacteos",
      "cereales",
      "proteinas_animales",
      "verduras",
      "grasas",
      "azucares",
      "bebidas",
    ],
    excluirIds: [...LEGUMBRES_IDS, ...PESCADOS_MARISCOS_IDS],
    excluirSiContiene: CEREALES_COMIDA,
  },
  merienda: {
    grupos: [
      "frutas",
      "lacteos",
      "cereales",
      "proteinas_animales",
      "verduras",
      "grasas",
      "azucares",
      "bebidas",
    ],
    excluirIds: [...LEGUMBRES_IDS, ...PESCADOS_MARISCOS_IDS],
    excluirSiContiene: CEREALES_COMIDA,
  },
  // §5: cereal/tubérculo + proteína + legumbres y verduras + grasa/aceite.
  almuerzo: {
    grupos: [
      "cereales",
      "proteinas_animales",
      "proteinas_vegetales",
      "verduras",
      "frutas",
      "lacteos",
      "grasas",
      "azucares",
      "bebidas",
    ],
    excluirSiContiene: CEREALES_DESAYUNO,
  },
  // §6: misma estructura que el almuerzo, sin cereales de desayuno.
  cena: {
    grupos: [
      "cereales",
      "proteinas_animales",
      "proteinas_vegetales",
      "verduras",
      "frutas",
      "lacteos",
      "grasas",
      "azucares",
      "bebidas",
    ],
    excluirSiContiene: CEREALES_DESAYUNO,
  },
  // Tiempo de comida no reconocido: sin filtro (el usuario escribió uno propio).
  otro: { grupos: ["cereales", "lacteos", "frutas", "proteinas_animales", "proteinas_vegetales", "verduras", "grasas", "azucares", "bebidas"] },
};

function permite(regla: ReglaComida, a: Alimento): boolean {
  const grupos = gruposAlimento(a).map((g) => g.grupo);
  if (!grupos.some((g) => regla.grupos.includes(g))) return false;
  if (regla.excluirIds && regla.excluirIds.includes(a.id)) return false;
  if (regla.excluirSiContiene && regla.excluirSiContiene.length > 0) {
    const nombre = normalizarTexto(a.nombre);
    if (regla.excluirSiContiene.some((kw) => nombre.includes(normalizarTexto(kw)))) return false;
  }
  return true;
}

/**
 * Momento del día equivalente a un tiempo de comida del recordatorio.
 * Reglas:
 *  - Media mañana → desayuno
 *  - Merienda / antes de dormir / merienda nocturna → merienda
 *  - Desayuno, almuerzo y cena → su propio momento
 */
export function momentoParaTiempo(
  nombreTiempo?: string,
): MomentoAlimento | null {
  const t = normalizarTexto(nombreTiempo || "");
  if (!t) return null;
  if (t.includes("dormir") || t.includes("recostar")) return "merienda";
  if (t.includes("media") && t.includes("manana")) return "desayuno";
  if (
    t.includes("merienda") ||
    t.includes("colacion") ||
    t.includes("antojo") ||
    t.includes("tarde") ||
    t.includes("noche")
  ) {
    return t.includes("cena") ? "cena" : "merienda";
  }
  if (t.includes("desayuno")) return "desayuno";
  if (
    t.includes("almuerzo") ||
    t.includes("mediodia") ||
    t === "comida" ||
    t.includes("almorzo")
  ) {
    return "almuerzo";
  }
  if (t.includes("cena")) return "cena";
  return null;
}

/**
 * Alimentos sugeridos para un tiempo de comida del recordatorio 24h, filtrando
 * por el momento del día asignado en el catálogo de alimentos (incluye los de
 * "todo momento", como el agua). Solo filtra SUGERENCIAS: nunca bloquea lo que
 * el usuario escriba ni invalida ítems ya guardados o importados desde PDF.
 */
export function alimentosSugeridosPara(nombreTiempo?: string): Alimento[] {
  const momento = momentoParaTiempo(nombreTiempo);
  if (!momento) return ALIMENTOS;
  return ALIMENTOS.filter((a) => {
    const m = momentoPorDefecto(a);
    return m === momento || m === "todo";
  });
}

/**
 * Alimentos sugeridos para una comida del PLAN (menú).
 *
 * - `momentos`: momentos del día aceptados (null = cualquiera). Amplía la
 *   sugerencia para corregir la sobre-exclusión anterior (los lácteos y las
 *   frutas sí deben poder aparecer en la comida principal, no solo en el
 *   desayuno).
 * - Siempre aplica la matriz §9 (`permite`): pescados y legumbres no van al
 *   desayuno/merienda, los cereales de comida no van al desayuno, etc.
 *   Solo filtra sugerencias: nunca bloquea lo que la profesional escriba.
 */
export function alimentosParaSugerencia(
  nombreTiempo: string | undefined,
  momentos: MomentoAlimento[] | null,
): Alimento[] {
  const tipo = normalizarTipoComida(nombreTiempo || "");
  const regla = REGLAS_COMIDA[tipo];
  return ALIMENTOS.filter((a) => {
    const m = momentoPorDefecto(a);
    if (momentos && m !== "todo" && !momentos.includes(m)) return false;
    if (regla && !permite(regla, a)) return false;
    return true;
  });
}

// ── Catálogo de ejemplos del plan por tiempo de comida ───────────────────────
// (reemplaza al catálogo único que se usaba para todas las comidas)

const CEREALES_DESAYUNO_EJ = [
  "1 arepa mediana",
  "2 rebanadas de pan de sándwich",
  "1 taza de avena",
  "1 rueda de casabe",
  "4 galletas María",
  "1 taza de cornflakes",
  "1 taza de cereal de avena aros",
  "½ taza de cereal siluet original",
];

const CEREALES_COMIDA_EJ = [
  "¾ taza de arroz cocido",
  "1 taza de quinoa cocida",
  "¾ taza de pasta cocida",
  "1 papa cocida",
  "1 taza de yuca sancochada",
  "½ plátano maduro",
  "1 arepa mediana",
  "1 rueda de casabe",
];

const VERDURAS_COLOR_EJ = [
  "1 tomate",
  "½ taza de zanahoria cruda",
  "½ taza de berenjena cocida",
  "¾ taza de cebolla",
  "1 taza de brócoli cocido",
  "1 taza de coliflor cocido",
  "1 taza de champiñones",
  "5 espárragos",
];

const VERDURAS_HOJA_EJ = [
  "1 taza de espinaca",
  "1 taza de lechuga",
  "1 taza de repollo",
  "1 taza de acelga",
  "½ taza de calabacín",
  "½ taza de pimentón",
];

const FRUTAS_EJ = [
  "1 manzana",
  "1 mango pequeño",
  "2 mandarinas",
  "1 taza de fresas",
  "1 pera",
  "1 guayaba",
  "1 naranja",
  "½ cambur",
  "1 durazno",
  "1 taza de piña",
  "½ taza de moras",
];

const LACTEOS_EJ = [
  "1 taza de leche descremada",
  "¾ taza de yogurt descremado",
  "¼ taza de queso ricotta descremado",
  "1 rebanada de queso tipo paisa",
  "¼ taza de requesón bajo en grasa",
  "1 taza de leche entera",
  "¾ taza de yogurt entero",
  "1 trozo pequeño de queso llanero",
  "1 rebanada de queso amarillo",
  "2 cucharadas de queso crema",
  "1 cucharada de queso parmesano",
];

const ACEITES_EJ = [
  "1 cucharada de aceite de oliva",
  "1 cucharada de aceite de soya",
  "1 cucharada de linaza molida",
  "1 cucharada de semillas de chía",
  "2 cucharadas de mantequilla",
];

const CARNES_AG_EJ = [
  "60gr de muslo de pollo con piel",
  "55gr de costilla de cerdo",
  "55gr de carne de res semi-magra",
  "55gr de chuleta de cerdo",
  "2 huevos",
];

const CARNES_BG_EJ = [
  "45gr de pechuga de pollo sin piel",
  "70gr de jamón de pavo",
  "60gr de robalo o merluza",
  "55gr de atún al agua",
  "60gr de camarones",
  "4 claras de huevo",
  "50gr de carne molida magra",
  "55gr de solomo",
  "55gr de chocozuela",
];

export const ejemplosPorComida: Record<
  Comida,
  Record<GrupoDistribucion, string[]>
> = {
  desayuno: {
    cereales: CEREALES_DESAYUNO_EJ,
    verdurasColor: VERDURAS_COLOR_EJ,
    verdurasHoja: ["1 taza de espinaca", "1 taza de lechuga", "1 taza de acelga", "½ taza de pimentón"],
    frutas: FRUTAS_EJ,
    // §2/§3 desayuno: huevos, jamón de pavo, claras y carne/pollo MECHADO
    // (dentro de la arepa o acompañado); nunca trozos grandes de carne.
    carnesAG: ["2 huevos", "carne mechada dentro de la arepa", "pollo mechado dentro de la arepa"],
    carnesBG: ["70gr de jamón de pavo", "4 claras de huevo"],
    lacteos: LACTEOS_EJ,
    aceites: ACEITES_EJ,
    // §3: aguacate, mantequilla de maní y semillas en el desayuno.
    lipidos: ["1 cucharada de mantequilla de maní", "10 frutos secos (almendras/nueces)", "½ aguacate"],
  },
  meriendaAM: {
    cereales: CEREALES_DESAYUNO_EJ,
    verdurasColor: ["1 tomate", "½ taza de zanahoria cruda"],
    verdurasHoja: ["1 taza de lechuga", "1 taza de espinaca"],
    frutas: FRUTAS_EJ,
    // §4 merienda: proteína ligera opcional (huevos, jamón, claras, whey);
    // sin cortes grandes de carne.
    carnesAG: ["2 huevos", "1 huevo duro"],
    carnesBG: ["70gr de jamón de pavo", "4 claras de huevo", "½ scoop de proteína de suero (whey)"],
    lacteos: LACTEOS_EJ,
    aceites: ACEITES_EJ,
    lipidos: ["1 cucharada de mantequilla de maní", "10 frutos secos (almendras/nueces)", "½ aguacate"],
  },
  meriendaPM: {
    cereales: CEREALES_DESAYUNO_EJ,
    verdurasColor: ["1 tomate", "½ taza de zanahoria cruda"],
    verdurasHoja: ["1 taza de lechuga", "1 taza de espinaca"],
    frutas: FRUTAS_EJ,
    carnesAG: ["2 huevos", "1 huevo duro"],
    carnesBG: ["70gr de jamón de pavo", "4 claras de huevo", "½ scoop de proteína de suero (whey)"],
    lacteos: LACTEOS_EJ,
    aceites: ACEITES_EJ,
    lipidos: ["1 cucharada de mantequilla de maní", "10 frutos secos (almendras/nueces)", "½ aguacate"],
  },
  almuerzo: {
    cereales: CEREALES_COMIDA_EJ,
    verdurasColor: VERDURAS_COLOR_EJ,
    verdurasHoja: VERDURAS_HOJA_EJ,
    frutas: FRUTAS_EJ,
    carnesAG: CARNES_AG_EJ,
    carnesBG: CARNES_BG_EJ,
    lacteos: LACTEOS_EJ,
    aceites: ACEITES_EJ,
    lipidos: ["10 frutos secos (almendras/nueces)", "1 cucharada de mantequilla de maní", "1 lámina de tocineta"],
  },
  cena: {
    cereales: CEREALES_COMIDA_EJ.filter((c) => !c.includes("plátano")),
    verdurasColor: VERDURAS_COLOR_EJ,
    verdurasHoja: VERDURAS_HOJA_EJ,
    frutas: FRUTAS_EJ,
    carnesAG: CARNES_AG_EJ,
    carnesBG: CARNES_BG_EJ,
    lacteos: LACTEOS_EJ,
    aceites: ACEITES_EJ,
    lipidos: ["½ aguacate", "1 lámina de tocineta", "10 frutos secos (almendras/nueces)"],
  },
};

// Legumbres: porción semanal, se sugiere en un almuerzo (§5/§6).
export const LEGUMBRES_EJEMPLOS = [
  "1 taza de lentejas cocidas",
  "1 taza de garbanzos cocidos",
  "1 taza de frijoles cocidos",
  "1 taza de arvejas cocidas",
  "1 taza de caraotas cocidas",
];

// ── Plantillas de combinación (estructura §7) ────────────────────────────────
// Definen el ORDEN en que se presentan los grupos; el contenido lo dictan las
// porciones asignadas a esa comida (nunca se omite un grupo con porción).
export const PLANTILLAS_COMIDA: Record<Comida, GrupoDistribucion[][]> = {
  // cereal/tubérculo + proteína/lácteo + fruta y/o grasa
  desayuno: [
    ["cereales", "carnesBG", "lacteos", "frutas", "lipidos"],
    ["cereales", "carnesAG", "verdurasHoja", "frutas", "lacteos", "lipidos"],
    ["cereales", "carnesBG", "verdurasHoja", "lacteos", "frutas", "aceites"],
    ["lacteos", "frutas", "cereales", "carnesBG", "lipidos"],
    ["cereales", "carnesAG", "lacteos", "verdurasColor", "frutas"],
  ],
  // 1–2 grupos principales: fruta + lácteo, cereal + lácteo, fruta + grasa
  meriendaAM: [
    ["frutas", "lacteos"],
    ["cereales", "lacteos", "frutas"],
    ["frutas", "lipidos"],
    ["cereales", "frutas", "lacteos"],
    ["lacteos", "frutas", "lipidos"],
  ],
  meriendaPM: [
    ["frutas", "lacteos"],
    ["cereales", "lacteos", "frutas"],
    ["frutas", "lipidos"],
    ["cereales", "frutas", "lacteos"],
    ["lacteos", "frutas", "lipidos"],
  ],
  // cereal/tubérculo + proteína + verduras (+ grasa/aceite)
  almuerzo: [
    ["cereales", "carnesBG", "verdurasHoja", "verdurasColor", "aceites"],
    ["cereales", "carnesAG", "verdurasColor", "verdurasHoja", "aceites", "frutas"],
    ["cereales", "carnesBG", "verdurasColor", "lacteos", "verdurasHoja", "aceites"],
    ["cereales", "carnesAG", "verdurasHoja", "verdurasColor", "frutas", "aceites"],
  ],
  // puede ser similar al almuerzo sin repetir la misma preparación
  cena: [
    ["cereales", "carnesBG", "verdurasHoja", "verdurasColor", "lipidos"],
    ["cereales", "carnesAG", "verdurasColor", "verdurasHoja", "aceites"],
    ["cereales", "carnesBG", "verdurasColor", "verdurasHoja", "lipidos"],
    ["cereales", "carnesAG", "verdurasHoja", "verdurasColor", "frutas", "aceites"],
  ],
};
