/** Equivalentes de anamnesis especificados por nutrición (por porción). */
import { ALIMENTOS } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";

const GRUPO_POR_ALIMENTO_ID: Record<string, GrupoAlimento> = Object.fromEntries(
  ALIMENTOS.map((a) => [a.id, a.grupo])
);

export interface EquivalenteAnamnesis {
  clave: string;
  grupo: string;
  nombre: string;
  kcal: number;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
}

export const EQUIVALENTES_ANAMNESIS: EquivalenteAnamnesis[] = [
  { clave: "cereales", grupo: "1", nombre: "Cereales", kcal: 140, proteinas: 3, carbohidratos: 30, lipidos: 1 },
  { clave: "verduras_color", grupo: "2", nombre: "Verduras de hoja de color", kcal: 30, proteinas: 2, carbohidratos: 5, lipidos: 0 },
  { clave: "verduras_verdes", grupo: "3", nombre: "Verduras de hoja verde", kcal: 10, proteinas: 0, carbohidratos: 2.5, lipidos: 0 },
  { clave: "frutas", grupo: "4", nombre: "Frutas", kcal: 65, proteinas: 1, carbohidratos: 15, lipidos: 0 },
  { clave: "carnes_ag", grupo: "5A", nombre: "Carnes/pescados/mariscos — alto en grasa", kcal: 120, proteinas: 11, carbohidratos: 1, lipidos: 8 },
  { clave: "carnes_bg", grupo: "5B", nombre: "Carnes/pescados/mariscos — bajo en grasa", kcal: 65, proteinas: 11, carbohidratos: 1, lipidos: 2 },
  { clave: "leguminosas", grupo: "6", nombre: "Leguminosas", kcal: 120, proteinas: 8, carbohidratos: 20, lipidos: 1 },
  { clave: "lacteos_ag", grupo: "7A", nombre: "Leche y derivados — alto en grasa", kcal: 110, proteinas: 5, carbohidratos: 9, lipidos: 6 },
  { clave: "lacteos_mg", grupo: "7B", nombre: "Leche y derivados — medio en grasa", kcal: 85, proteinas: 5, carbohidratos: 9, lipidos: 3 },
  { clave: "lacteos_bg", grupo: "7C", nombre: "Leche y derivados — bajo en grasa", kcal: 70, proteinas: 7, carbohidratos: 10, lipidos: 0 },
  { clave: "grasas", grupo: "8", nombre: "Alimentos ricos en lípidos", kcal: 175, proteinas: 5, carbohidratos: 5, lipidos: 15 },
  { clave: "aceites", grupo: "9", nombre: "Aceites", kcal: 180, proteinas: 0, carbohidratos: 0, lipidos: 20 },
  { clave: "azucar", grupo: "10", nombre: "Azúcar", kcal: 20, proteinas: 0, carbohidratos: 5, lipidos: 0 },
];

export type ClaveEquivalente = (typeof EQUIVALENTES_ANAMNESIS)[number]["clave"];

const VERDURAS_VERDES = new Set(["lechuga", "espinaca", "acelga", "rucula", "cilantro", "perejil"]);
const CARNES_AG = new Set([
  "muslo_pollo", "carne_cerdo", "costilla_cerdo", "chuleta_cerdo", "chuleta_ahumada",
  "pescado_azul", "mortadela", "morcilla", "salchicha", "riñonada", "huevo",
]);
const LACTEOS_AG = new Set(["leche_entera", "queso_amarillo", "queso_crema", "queso_parmesano"]);
const LACTEOS_BG = new Set(["leche_descremada", "leche_soya", "suero_costenio"]);
const ACEITES = new Set(["aceite_girasol", "aceite_oliva", "aceite_maiz", "aceite_coco"]);

const POR_GRUPO = Object.fromEntries(EQUIVALENTES_ANAMNESIS.map((e) => [e.clave, e])) as Record<ClaveEquivalente, EquivalenteAnamnesis>;

/** Asignación propuesta desde el catálogo; `grupoEquivalente` permite corregirla por alimento. */
export function claveEquivalenteAlimento(item: {
  alimentoId?: string;
  grupoAlimento?: string;
  grupoEquivalente?: string;
}): ClaveEquivalente | null {
  const manual = item.grupoEquivalente;
  if (manual && Object.prototype.hasOwnProperty.call(POR_GRUPO, manual)) return manual as ClaveEquivalente;
  const id = String(item.alimentoId || "");
  const grupo = (id && GRUPO_POR_ALIMENTO_ID[id]) || item.grupoAlimento;
  switch (grupo) {
    case "cereales": return "cereales";
    case "verduras": return VERDURAS_VERDES.has(id) ? "verduras_verdes" : "verduras_color";
    case "frutas": return "frutas";
    case "proteinas_animales": return CARNES_AG.has(id) ? "carnes_ag" : "carnes_bg";
    case "proteinas_vegetales": return "leguminosas";
    case "lacteos": return LACTEOS_AG.has(id) ? "lacteos_ag" : LACTEOS_BG.has(id) ? "lacteos_bg" : "lacteos_mg";
    case "grasas": return "aceites";
    case "lipidos": return "grasas";
    case "azucares": return "azucar";
    case "bebidas": return id === "agua" ? null : "azucar";
    default: return null;
  }
}

export function equivalenteDeItem(item: {
  alimentoId?: string;
  grupoAlimento?: string;
  grupoEquivalente?: string;
}): EquivalenteAnamnesis | null {
  const clave = claveEquivalenteAlimento(item);
  return clave ? POR_GRUPO[clave] : null;
}

export interface IngestaHabitualCalculada {
  porciones: Record<ClaveEquivalente, number>;
  porcionesPorComida: Record<string, Partial<Record<ClaveEquivalente, number>>>;
  kcal: number;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
}

export function calcularIngestaHabitual(recordatorio: any[]): IngestaHabitualCalculada {
  const porciones = Object.fromEntries(EQUIVALENTES_ANAMNESIS.map((e) => [e.clave, 0])) as Record<ClaveEquivalente, number>;
  const porcionesPorComida: IngestaHabitualCalculada["porcionesPorComida"] = {};
  if (Array.isArray(recordatorio)) {
    recordatorio.forEach((tiempo: any) => {
      const comida = String(tiempo?.nombre || "Sin nombre");
      const porComida: Partial<Record<ClaveEquivalente, number>> = {};
      const items = Array.isArray(tiempo?.items) ? tiempo.items : [];
      items.forEach((item: any) => {
        const cantidad = parseFloat(String(item?.porciones ?? "").replace(",", "."));
        const clave = claveEquivalenteAlimento(item);
        if (!clave || !Number.isFinite(cantidad) || cantidad <= 0) return;
        porciones[clave] += cantidad;
        porComida[clave] = (porComida[clave] || 0) + cantidad;
      });
      porcionesPorComida[comida] = porComida;
    });
  }
  const total = EQUIVALENTES_ANAMNESIS.reduce((acc, e) => {
    const n = porciones[e.clave as ClaveEquivalente] || 0;
    acc.kcal += n * e.kcal;
    acc.proteinas += n * e.proteinas;
    acc.carbohidratos += n * e.carbohidratos;
    acc.lipidos += n * e.lipidos;
    return acc;
  }, { kcal: 0, proteinas: 0, carbohidratos: 0, lipidos: 0 });
  return {
    porciones,
    porcionesPorComida,
    kcal: Math.round(total.kcal),
    proteinas: Math.round(total.proteinas * 10) / 10,
    carbohidratos: Math.round(total.carbohidratos * 10) / 10,
    lipidos: Math.round(total.lipidos * 10) / 10,
  };
}
