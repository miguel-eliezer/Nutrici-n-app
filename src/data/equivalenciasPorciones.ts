import { GrupoAlimento, normalizarMedida } from "./alimentos";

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

/**
 * Etiqueta de la medida para mostrar. Acepta la forma plural del catálogo
 * ("tazas") y la canónica singular ("tza"/"taza") para que el mismo valor se
 * muestre igual venga de donde venga (S3.1: vocabulario único de medidas).
 */
export const MEDIDAS_ETIQUETA: Record<string, string> = {
  cdas: "Cucharadas",
  cda: "Cucharadas",
  cdtas: "Cucharaditas",
  cdta: "Cucharaditas",
  tazas: "Tazas",
  taza: "Tazas",
  g: "Gramos (g)",
  gramos: "Gramos (g)",
  unidades: "Unidades",
  unidad: "Unidades",
  vasos: "Vasos",
  vaso: "Vasos",
  rebanadas: "Rebanadas",
  rebanada: "Rebanadas",
  ml: "Mililitros (ml)",
  onzas: "Onzas (oz)",
  oz: "Onzas (oz)",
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
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "lata", etiqueta: "Latas", cantidadPorPorcion: 1 },
    { medida: "copa", etiqueta: "Copas", cantidadPorPorcion: 1 },
    { medida: "botella", etiqueta: "Botellas", cantidadPorPorcion: 1 },
    { medida: "dosificador", etiqueta: "Dosificadores", cantidadPorPorcion: 1 },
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
  quinoa_cereales: 90,
  soya: 90,
  tofu: 100,
  maní: 15,
  nueces: 15,
  almendras: 15,
  semillas_girasol: 15,
  semillas_ajonjoli: 15,
  chía: 15,
  linaza: 15,
  // Frutas densas/secas 25g
  dátil: 25,
  higo: 25,
  coco: 25,
  dulce_lechoza: 35,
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
  pan_sandwich: { medida: "rebanadas", porcionesPorUnidad: 1, nota: "1 rebanada = 1 porción de cereales" },
  pan_frances: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 pan francés (≈80 g) = 1 porción de cereales" },
  galletas_saladas: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "2 galletas saladas (soda) = 1 porción" },
  galletas_maria: { medida: "unidades", porcionesPorUnidad: 0.25, nota: "4 galletas María = 1 porción" },
  cotufas: { medida: "tazas", porcionesPorUnidad: 0.33, nota: "3 tazas de cotufas = 1 porción" },
  masa_pastelitos: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 lámina de masa = 1 porción" },
  huevo: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "1 huevo = ½ porción de carnes AG (2 huevos = 1 porción; 70 kcal c/u) — decisión pendiente de validación" },
  aguacate: { medida: "unidades", porcionesPorUnidad: 2, nota: "1 aguacate mediano = 2 porciones de lípidos (≈320 kcal); ½ = 1 porción — decisión pendiente de validación" },
  mantequilla_mani: { medida: "cdas", porcionesPorUnidad: 0.67, nota: "2 cdas de mantequilla de maní = 1 porción" },
  cambur: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 cambur mediano = 1 porción de fruta" },
  mango: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 mango mediano = 1 porción de fruta" },
  papaya: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de papaya = 1 porción de fruta" },
  lechosa: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de lechosa = 1 porción de fruta" },
  naranja: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 naranja mediana = 1 porción de fruta" },
  almejas: { medida: "unidades", porcionesPorUnidad: 0.25, nota: "4 almejas = 1 porción (50 g)" },
  morcilla: { medida: "unidades", porcionesPorUnidad: 2, nota: "½ unidad de morcilla = 1 porción (60 g)" },
  whey_protein: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "½ scoop de whey = 1 porción" },
};

// Etiquetas personalizadas para "Unidades" según el alimento
export const ETIQUETA_UNIDAD_POR_ALIMENTO: Record<string, string> = {
  carne_res: "Trozos",
  carne_cerdo: "Trozos",
  carne_pollo: "Trozos",
  muslo_pollo: "Trozos",
  costilla_cerdo: "Trozos",
  chuleta_cerdo: "Trozos",
  paleta_res: "Trozos",
  falda_res: "Trozos",
  muchacho: "Trozos",
  chocozuca: "Trozos",
  costeño: "Trozos",
  huevo: "Unidades",
  arepa: "Unidades",
  pan_frances: "Unidades",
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
  const medidaCanon = normalizarMedida(medida);
  if (medidaCanon === "g" && alimentoId && REFERENCIA_ALIMENTO[alimentoId]) {
    return REFERENCIA_ALIMENTO[alimentoId];
  }
  const def = medidasParaGrupo(grupo).find(
    (m) => normalizarMedida(m.medida) === medidaCanon
  );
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

  // Todas las comparaciones de medida pasan por `normalizarMedida`, para que
  // "unidad"/"unidades", "taza"/"tazas" o "cda"/"cucharadas" sean lo mismo
  // (S3.1: vocabulario de medidas único en todo el programa).
  const medidaCanon = normalizarMedida(medida);

  const especial = equivalenciaPorAlimento(alimentoId);
  if (especial && normalizarMedida(especial.medida) === medidaCanon) {
    return Math.round(cant * especial.porcionesPorUnidad * 2) / 2;
  }

  // Referencia específica por alimento (en gramos) cuando la medida es "g"
  if (medidaCanon === "g" && alimentoId && REFERENCIA_ALIMENTO[alimentoId]) {
    const ref = REFERENCIA_ALIMENTO[alimentoId];
    return Math.round((cant / ref) * 2) / 2;
  }

  const grupoMedidas = medidasParaGrupo(grupo);
  const medidaDef = grupoMedidas.find(
    (m) => normalizarMedida(m.medida) === medidaCanon
  );
  if (!medidaDef || !medidaDef.cantidadPorPorcion) return 0;
  return Math.round((cant / medidaDef.cantidadPorPorcion) * 2) / 2;
}
