import { PlanNutricionalData } from "views/admin/plan/types";
import { GRUPOS, ALIMENTOS } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";

export interface FilaComparacion {
  clave: string;
  nombre: string;
  consumido: number;
  pauta: number;
  diferencia: number;
}

// Mapeo grupos del recordatorio -> ids de porciones del plan
const MAPEO_A_PLAN: Record<GrupoAlimento, { clave: string; ids: string[] }> = {
  lacteos: { clave: "lacteos", ids: ["lacteos_ag", "lacteos_mg", "lacteos_bg"] },
  proteinas_animales: { clave: "proteinas_animales", ids: ["carnes_ag", "carnes_bg"] },
  proteinas_vegetales: { clave: "proteinas_vegetales", ids: ["legumbres"] },
  frutas: { clave: "frutas", ids: ["frutas"] },
  verduras: { clave: "verduras", ids: ["verduras_color", "verduras_hoja"] },
  cereales: { clave: "cereales", ids: ["cereales"] },
  azucares: { clave: "azucares", ids: ["azucar"] },
  grasas: { clave: "grasas", ids: ["lipidos", "aceites"] },
  bebidas: { clave: "bebidas", ids: [] },
};

export const GRUPOS_COMPARACION = [
  "cereales",
  "verduras",
  "frutas",
  "lacteos",
  "proteinas_animales",
  "proteinas_vegetales",
  "grasas",
  "azucares",
] as const;

export const ETIQUETA_CORTA: Record<string, string> = {
  cereales: "Cereales y tubérculos",
  verduras: "Verduras y hortalizas",
  frutas: "Frutas",
  lacteos: "Lácteos",
  proteinas_animales: "Carnes, pescados y huevos",
  proteinas_vegetales: "Leguminosas y semillas",
  grasas: "Aceites y grasas",
  azucares: "Azúcares y dulces",
};

export const ENERGIA_POR_PORCION: Record<string, number> = {
  cereales: 150,
  verduras: 25,
  frutas: 50,
  lacteos: 120,
  proteinas_animales: 120,
  proteinas_vegetales: 100,
  grasas: 120,
  azucares: 100,
  bebidas: 0,
};

export const ICONO_GRUPO: Record<string, string> = {
  cereales: "🌾",
  verduras: "🥬",
  frutas: "🍊",
  lacteos: "🥛",
  proteinas_animales: "🥩",
  proteinas_vegetales: "🫘",
  grasas: "🫒",
  azucares: "🍬",
  bebidas: "🥤",
};

export function consumoPorGrupos(recordatorio: any[]): Record<string, number> {
  const acumulado: Record<string, number> = {};
  if (!Array.isArray(recordatorio)) return acumulado;
  recordatorio.forEach((tiempo: any) => {
    const items = Array.isArray(tiempo?.items) ? tiempo.items : [];
    items.forEach((item: any) => {
      if (!item?.grupoAlimento || !item?.porciones) return;
      const porciones = parseFloat(String(item.porciones).replace(",", "."));
      if (isNaN(porciones) || porciones <= 0) return;
      const g = item.grupoAlimento as GrupoAlimento;
      acumulado[g] = (acumulado[g] || 0) + porciones;
    });
  });
  return acumulado;
}

export function calcularComparacion(
  recordatorio: any[],
  plan: PlanNutricionalData | null,
  recomendados?: Record<string, number | string>
): FilaComparacion[] {
  const consumo = consumoPorGrupos(recordatorio);
  const porciones = plan?.porciones || [];

  return GRUPOS_COMPARACION.map((clave) => {
    const mapeo = MAPEO_A_PLAN[clave];
    const consumido = Math.round((consumo[clave] || 0) * 2) / 2;

    const override = recomendados?.[clave];
    const tieneOverride =
      override !== undefined && override !== null && String(override) !== "";
    const overrideNum = tieneOverride ? Number(override) : NaN;

    const pauta =
      tieneOverride && !isNaN(overrideNum)
        ? Math.round(overrideNum * 2) / 2
        : Math.round(
            porciones
              .filter((p: any) => mapeo.ids.includes(p.id))
              .reduce((sum: number, p: any) => sum + (Number(p.cantidad) || 0), 0) * 2
          ) / 2;

    const diferencia = Math.round((consumido - pauta) * 2) / 2;
    return {
      clave,
      nombre: ETIQUETA_CORTA[clave] || GRUPOS[clave] || clave,
      consumido,
      pauta,
      diferencia,
    };
  });
}

export function energiaEstimada(consumo: Record<string, number>, recordatorio?: any[]): number {
  if (recordatorio && Array.isArray(recordatorio)) {
    let total = 0;
    recordatorio.forEach((tiempo: any) => {
      const items = Array.isArray(tiempo?.items) ? tiempo.items : [];
      items.forEach((item: any) => {
        if (!item?.alimentoId || !item?.porciones) return;
        const porciones = parseFloat(String(item.porciones).replace(",", "."));
        if (isNaN(porciones) || porciones <= 0) return;
        const alim = ALIMENTOS.find(a => a.id === item.alimentoId);
        if (alim?.calorias) {
          total += alim.calorias * porciones;
        }
      });
    });
    return Math.round(total);
  }
  return GRUPOS_COMPARACION.reduce(
    (sum, c) => sum + (consumo[c] || 0) * (ENERGIA_POR_PORCION[c] || 0),
    0
  );
}

export function requerimientoEnergia(pacienteId: string): number | null {
  try {
    const raw = localStorage.getItem(`planesNutricionales_${pacienteId}`);
    if (!raw) return null;
    const planes = JSON.parse(raw);
    if (!Array.isArray(planes) || planes.length === 0) return null;
    const ultimo = planes.sort(
      (a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
    )[0];
    const energia = Number(ultimo?.pagina2?.macronutrientes?.energia);
    return energia > 0 ? energia : null;
  } catch {
    return null;
  }
}

export function resumenDia(
  recordatorio: any[],
  plan: PlanNutricionalData | null,
  recomendados?: Record<string, number | string>
): FilaComparacion[] {
  return calcularComparacion(recordatorio, plan, recomendados);
}

export function totalConsumidoPorGrupos(recordatorio: any[]): string {
  const consumo = consumoPorGrupos(recordatorio);
  const partes = GRUPOS_COMPARACION.filter((c) => (consumo[c] || 0) > 0).map(
    (c) => `${GRUPOS[c] || c}: ${consumo[c]} porc.`
  );
  return partes.length > 0 ? partes.join(" | ") : "";
}
