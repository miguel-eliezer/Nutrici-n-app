import { GrupoAlimento } from "./alimentos";

export interface MedidaPorcion {
  medida: string;
  etiqueta: string;
  cantidadPorPorcion: number;
}

export type MEDIDAS_KEY =
  | "cdas"
  | "tazas"
  | "g"
  | "unidades"
  | "vasos"
  | "rebanadas";

export const MEDIDAS_ETIQUETA: Record<MEDIDAS_KEY, string> = {
  cdas: "Cucharadas",
  tazas: "Tazas",
  g: "Gramos (g)",
  unidades: "Unidades",
  vasos: "Vasos",
  rebanadas: "Rebanadas",
};

// Equivalencias por grupo: cuánto equivale UNA porción en cada medida
// (cantidadPorPorcion = gramos/ml de 1 porción, según referencia nutricional)
export const MEDIDAS_POR_GRUPO: Record<GrupoAlimento, MedidaPorcion[]> = {
  lacteos: [
    { medida: "vasos", etiqueta: "Vasos", cantidadPorPorcion: 1 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 30 },
  ],
  proteinas_animales: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 60 },
  ],
  proteinas_vegetales: [
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 0.5 },
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 6 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 90 },
  ],
  frutas: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 110 },
  ],
  verduras: [
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 0.5 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 80 },
  ],
  cereales: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 4 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 0.5 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 80 },
    { medida: "rebanadas", etiqueta: "Rebanadas", cantidadPorPorcion: 1 },
  ],
  azucares: [
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 25 },
  ],
  grasas: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 13 },
  ],
  lipidos: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 2 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 15 },
  ],
  bebidas: [
    { medida: "vasos", etiqueta: "Vasos", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 240 },
  ],
};

// Porción de referencia en gramos (o ml) POR ALIMENTO para los casos que
// se apartan de la referencia general de su grupo (según metodología nutricional).
export const REFERENCIA_ALIMENTO: Record<string, number> = {
  // Lácteos (sólidos): quesos 30-40g, mantequilla 15g
  queso_blanco: 30,
  queso_paisa: 30,
  queso_amarillo: 30,
  queso_guayanes: 30,
  requeson: 30,
  queso_crema: 40,
  suero_costenio: 40,
  natilla: 40,
  mantequilla: 15,
  // Legumbres cocidas ~90g; frutos secos/semillas 15g; tofu 100g
  caraotas_negras: 90,
  caraotas_blancas: 90,
  caraotas_rojas: 90,
  lentejas: 90,
  garbanzos: 90,
  frijoles: 90,
  arvejas: 90,
  quinoa: 90,
  soya: 90,
  tofu: 100,
  mani: 15,
  nueces: 15,
  almendras: 15,
  semillas_girasol: 15,
  semillas_ajonjoli: 15,
  chia: 15,
  linaza: 15,
  // Frutas densas/secas 25g
  dátil: 25,
  higo: 25,
  coco: 25,
  // Cereales: arroz/pasta/avena 80g, papa/batata 100g, pan/arepa 50g, harinas 40g
  arroz_blanco: 80,
  arroz_integral: 80,
  pasta: 80,
  avena: 80,
  cebada: 80,
  funchi: 80,
  papa: 100,
  batata: 100,
  pan_blanco: 50,
  pan_integral: 50,
  pan_cortado: 50,
  arepa: 50,
  cachapa: 50,
  empanada: 50,
  hallaca: 50,
  casabe: 50,
  harina_maiz: 40,
  harina_trigo: 40,
  galletas_saladas: 25,
  galletas_dulces: 25,
  // Azúcares densos 35g
  chocolate: 35,
  quesillo: 35,
  dulce_lechosa: 35,
  dulce_higos: 35,
  torta: 35,
  helado: 35,
  // Grasas: mayonesa/crema 25g, aceitunas 50g
  mayonesa: 25,
  crema_leche: 25,
  aceitunas: 50,
};

// Equivalencias especiales por alimento (sobreescriben el grupo)
// cantidadPorUnidadMedida: cuántas porciones equivale UNA unidad/cantidad de ese alimento
export const EQUIVALENCIAS_POR_ALIMENTO: Record<
  string,
  { medida: MEDIDAS_KEY; porcionesPorUnidad: number; nota?: string }
> = {
  arepa: { medida: "unidades", porcionesPorUnidad: 2, nota: "1 arepa mediana = 2 porciones de cereales (300 kcal)" },
  arepa_integral: { medida: "unidades", porcionesPorUnidad: 2, nota: "1 arepa integral mediana = 2 porciones" },
  pan_sandwich: { medida: "rebanadas", porcionesPorUnidad: 1, nota: "1 rebanada = 1 porción de cereales" },
  pan_frances: { medida: "unidades", porcionesPorUnidad: 1.5, nota: "1 pan francés = 1,5 porciones" },
  pan_canilla: { medida: "unidades", porcionesPorUnidad: 1.5, nota: "1 pan canilla = 1,5 porciones" },
  galletas_soda: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "2 galletas soda = 1 porción" },
  galletas_maria: { medida: "unidades", porcionesPorUnidad: 0.25, nota: "4 galletas María = 1 porción" },
  cotufas: { medida: "tazas", porcionesPorUnidad: 0.33, nota: "3 tazas de cotufas = 1 porción" },
  masa_pastelitos: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 lámina de masa = 1 porción" },
  huevo: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "2 huevos = 1 porción de carnes AG" },
  aguacate: { medida: "unidades", porcionesPorUnidad: 4, nota: "1 aguacate mediano = 4 porciones de grasas (480 kcal); 1/4 = 120 kcal" },
  mantequilla_mani: { medida: "cdas", porcionesPorUnidad: 0.67, nota: "2 cdas de mantequilla de maní = 1 porción" },
  cambur: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 cambur mediano = 1 porción de fruta" },
  mango: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 mango mediano = 1 porción de fruta" },
  papaya: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de papaya = 1 porción de fruta" },
  lechosa: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de lechosa = 1 porción de fruta" },
  naranja: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 naranja mediana = 1 porción de fruta" },
  almejas: { medida: "unidades", porcionesPorUnidad: 6, nota: "6 almejas = 1 porción de proteína" },
  morcilla: { medida: "unidades", porcionesPorUnidad: 1, nota: "½ unidad de morcilla = 1 porción" },
  whey_protein: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "½ scoop de whey = 1 porción" },
};

// Etiquetas personalizadas para "Unidades" según el alimento
export const ETIQUETA_UNIDAD_POR_ALIMENTO: Record<string, string> = {
  carne_de_res: "Trozos",
  carne_puerco: "Trozos",
  carne_res: "Trozos",
  pollo: "Trozos",
  muslo_pollo: "Trozos",
  pechuga_pollo: "Trozos",
  costilla_cerdo: "Trozos",
  chuleta_cerdo: "Trozos",
  paleta_res: "Trozos",
  falda_res: "Trozos",
  muchacho: "Trozos",
  chocozuca: "Trozos",
  costeño: "Trozos",
  huevo: "Unidades",
  arepa: "Unidades",
  arepa_integral: "Unidades",
  pan_frances: "Unidades",
  pan_canilla: "Unidades",
  cambur: "Unidades",
  mango: "Unidades",
  naranja: "Unidades",
  aguacate: "Unidades",
  morcilla: "Unidades",
};

// Unidad por defecto más natural para cada grupo (al seleccionar un alimento)
export const MEDIDA_DEFAULT_POR_GRUPO: Record<GrupoAlimento, MEDIDAS_KEY> = {
  lacteos: "vasos",
  proteinas_animales: "g",
  proteinas_vegetales: "g",
  frutas: "unidades",
  verduras: "g",
  cereales: "g",
  azucares: "g",
  grasas: "g",
  lipidos: "g",
  bebidas: "vasos",
};

export function medidasParaGrupo(grupo?: string): MedidaPorcion[] {
  if (!grupo) return [];
  const g = grupo as GrupoAlimento;
  return MEDIDAS_POR_GRUPO[g] || [];
}

// Cantidad por defecto (en la medida indicada) que equivale a 1 porción,
// para que al seleccionar un alimento ya se muestre una equivalencia válida.
export function cantidadDefaultPorMedida(
  grupo?: string,
  medida?: string,
  alimentoId?: string
): number {
  if (!medida) return 1;
  if (medida === "g" && alimentoId && REFERENCIA_ALIMENTO[alimentoId]) {
    return REFERENCIA_ALIMENTO[alimentoId];
  }
  const def = medidasParaGrupo(grupo).find((m) => m.medida === medida);
  return def ? def.cantidadPorPorcion : 1;
}

export function equivalenciaPorAlimento(
  alimentoId?: string
): { medida: MEDIDAS_KEY; porcionesPorUnidad: number; nota?: string } | null {
  if (!alimentoId) return null;
  return EQUIVALENCIAS_POR_ALIMENTO[alimentoId] || null;
}

export function calcularPorciones(
  grupo?: string,
  medida?: string,
  cantidad?: string,
  alimentoId?: string
): number {
  const cant = parseFloat(String(cantidad || "").replace(",", "."));
  if (isNaN(cant) || cant <= 0) return 0;

  const especial = equivalenciaPorAlimento(alimentoId);
  if (especial && especial.medida === medida) {
    return Math.round(cant * especial.porcionesPorUnidad * 2) / 2;
  }

  // Referencia específica por alimento (en gramos) cuando la medida es "g"
  if (medida === "g" && alimentoId && REFERENCIA_ALIMENTO[alimentoId]) {
    const ref = REFERENCIA_ALIMENTO[alimentoId];
    return Math.round((cant / ref) * 2) / 2;
  }

  const grupoMedidas = medidasParaGrupo(grupo);
  const medidaDef = grupoMedidas.find((m) => m.medida === medida);
  if (!medidaDef || !medidaDef.cantidadPorPorcion) return 0;
  return Math.round((cant / medidaDef.cantidadPorPorcion) * 2) / 2;
}
