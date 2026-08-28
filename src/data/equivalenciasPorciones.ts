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
export const MEDIDAS_POR_GRUPO: Record<GrupoAlimento, MedidaPorcion[]> = {
  lacteos: [
    { medida: "vasos", etiqueta: "Vasos", cantidadPorPorcion: 1 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 240 },
  ],
  proteinas_animales: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 60 },
  ],
  proteinas_vegetales: [
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 4 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 60 },
  ],
  frutas: [
    { medida: "unidades", etiqueta: "Unidades", cantidadPorPorcion: 1 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 120 },
  ],
  verduras: [
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 100 },
  ],
  cereales: [
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 4 },
    { medida: "tazas", etiqueta: "Tazas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 30 },
  ],
  azucares: [
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 3 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 25 },
  ],
  grasas: [
    { medida: "cdas", etiqueta: "Cucharadas", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 10 },
  ],
  bebidas: [
    { medida: "vasos", etiqueta: "Vasos", cantidadPorPorcion: 1 },
    { medida: "g", etiqueta: "Gramos", cantidadPorPorcion: 240 },
  ],
};

// Equivalencias especiales por alimento (sobreescriben el grupo)
// cantidadPorUnidadMedida: cuántas porciones equivale UNA unidad/cantidad de ese alimento
export const EQUIVALENCIAS_POR_ALIMENTO: Record<
  string,
  { medida: MEDIDAS_KEY; porcionesPorUnidad: number; nota?: string }
> = {
  arepa: { medida: "unidades", porcionesPorUnidad: 2, nota: "1 arepa mediana = 2 porciones de cereales" },
  arepa_integral: { medida: "unidades", porcionesPorUnidad: 2, nota: "1 arepa integral mediana = 2 porciones" },
  pan_sandwich: { medida: "rebanadas", porcionesPorUnidad: 1, nota: "1 rebanada = 1 porción de cereales" },
  pan_canilla: { medida: "unidades", porcionesPorUnidad: 1.5, nota: "1 pan canilla = 1,5 porciones" },
  galletas_soda: { medida: "unidades", porcionesPorUnidad: 0.5, nota: "2 galletas soda = 1 porción" },
  huevo: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 huevo = 1 porción" },
  aguacate: { medida: "unidades", porcionesPorUnidad: 4, nota: "1 aguacate mediano = 4 porciones de grasas" },
  cambur: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 cambur mediano = 1 porción de fruta" },
  mango: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 mango mediano = 1 porción de fruta" },
  papaya: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de papaya = 1 porción de fruta" },
  lechosa: { medida: "tazas", porcionesPorUnidad: 1, nota: "1 taza de lechosa = 1 porción de fruta" },
  naranja: { medida: "unidades", porcionesPorUnidad: 1, nota: "1 naranja mediana = 1 porción de fruta" },
};

export function medidasParaGrupo(grupo?: string): MedidaPorcion[] {
  if (!grupo) return [];
  const g = grupo as GrupoAlimento;
  return MEDIDAS_POR_GRUPO[g] || [];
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

  const grupoMedidas = medidasParaGrupo(grupo);
  const medidaDef = grupoMedidas.find((m) => m.medida === medida);
  if (!medidaDef || !medidaDef.cantidadPorPorcion) return 0;
  return Math.round((cant / medidaDef.cantidadPorPorcion) * 2) / 2;
}
