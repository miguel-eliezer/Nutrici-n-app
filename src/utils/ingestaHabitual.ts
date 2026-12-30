/** Equivalentes de anamnesis especificados por nutrición (por porción). */
import {
  ALIMENTOS,
  gruposAlimento,
  grupoPrincipal,
  normalizarMedida,
  unidadesPropiasAlimento,
} from "data/alimentos";
import type { Alimento } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import { calcularPorciones } from "data/equivalenciasPorciones";

const GRUPO_POR_ALIMENTO_ID: Record<string, GrupoAlimento> = Object.fromEntries(
  ALIMENTOS.map((a) => [a.id, grupoPrincipal(a) || ""]).filter(([, g]) => g)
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
  // Bebidas sin intercambio (café, té, mate y bebidas alcohólicas): aportan
  // kcal pero no macros ni porciones de azúcar; existe su propia clave para que
  // la tabla de equivalentes del PDF sume exactamente el total del día.
  { clave: "bebidas", grupo: "11", nombre: "Bebidas (café, té y alcohol)", kcal: 0, proteinas: 0, carbohidratos: 0, lipidos: 0 },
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

/**
 * Juicio clínico (pendiente de validación): solo las bebidas AZUCARADAS
 * aportan porciones de azúcar. Agua, café/té/mate sin azúcar y bebidas
 * alcohólicas NO cuentan como azúcar (el alcohol no es azúcar); sus kcal sí
 * se contabilizan por separado en el total del día.
 */
const BEBIDAS_AZUCARADAS = new Set([
  "refresco_cola",
  "jugo_natural",
  "jugo_pack",
  "chicha",
  "malta",
  "papelon_con_limon",
  "bebida_energetica",
]);

const POR_GRUPO = Object.fromEntries(EQUIVALENTES_ANAMNESIS.map((e) => [e.clave, e])) as Record<ClaveEquivalente, EquivalenteAnamnesis>;

export function claveEquivalentePorGrupo(
  grupo?: GrupoAlimento | string,
  id?: string
): ClaveEquivalente | null {
  switch (grupo) {
    case "cereales":
      return "cereales";
    case "verduras":
      return VERDURAS_VERDES.has(id || "") ? "verduras_verdes" : "verduras_color";
    case "frutas":
      return "frutas";
    case "proteinas_animales":
      return CARNES_AG.has(id || "") ? "carnes_ag" : "carnes_bg";
    case "proteinas_vegetales":
      return "leguminosas";
    case "lacteos":
      return LACTEOS_AG.has(id || "")
        ? "lacteos_ag"
        : LACTEOS_BG.has(id || "")
          ? "lacteos_bg"
          : "lacteos_mg";
    case "grasas":
      return "aceites";
    case "lipidos":
      return "grasas";
    case "azucares":
      return "azucar";
    case "bebidas":
      // Juicio clínico (pendiente de validación): solo las bebidas AZUCARADAS
      // cuentan como porción de azúcar; el resto (agua, café/té sin azúcar y
      // alcohol) va a la clave "bebidas", que aporta kcal sin intercambios.
      if (id === "agua") return null;
      return BEBIDAS_AZUCARADAS.has(id || "") ? "azucar" : "bebidas";
    default:
      return null;
  }
}

/** Calcula porciones típicas del alimento según la medida/cantidad indicada. */
export function porcionesTipicasAlimento(
  alimento?: Partial<Alimento> | null,
  medida?: string,
  cantidadValor?: string | number
): number {
  if (!alimento) return 0;
  const cant = parseFloat(String(cantidadValor || "").replace(",", "."));
  if (!Number.isFinite(cant) || cant <= 0) return 0;
  // Si coincide con la medida base del alimento, usamos cantidad/medida del mismo.
  if (
    medida &&
    normalizarMedida(medida) === normalizarMedida(alimento.medida) &&
    alimento.cantidad
  ) {
    return cant / alimento.cantidad;
  }
  // De lo contrario usamos la conversión del grupo principal.
  const gp = grupoPrincipal(alimento);
  if (!gp) return 0;
  return calcularPorciones(gp, medida, String(cantidadValor), alimento.id);
}

/**
 * kcal de un ítem del recordatorio. Prioriza la MEDIDA PROPIA del alimento
 * ("2 unidades" de un alimento cuya porción es "1 unidad grande" → 2 × kcal),
 * y si la medida no corresponde cae a las porciones típicas del grupo.
 * Sin este orden, 2 huevos daban 0,5 × 70 = 35 kcal y 1 aguacate 640 kcal.
 */
export function kcalDelItem(
  item: { medida?: string; cantidadValor?: string | number },
  alim?: Partial<Alimento> | null
): number {
  if (!alim?.calorias) return 0;
  const propias = unidadesPropiasAlimento(alim, item?.medida, item?.cantidadValor);
  if (propias > 0) return Math.round(propias * alim.calorias);
  const tipicas = porcionesTipicasAlimento(alim, item?.medida, item?.cantidadValor);
  if (tipicas > 0) return Math.round(tipicas * alim.calorias);
  return 0;
}

/** Equivalentes (clave + porciones) de un ítem, soportando alimentos multi-grupo. */
export function porcionesEquivalentesItem(item: any): Partial<Record<ClaveEquivalente, number>> {
  const manualRaw = parseFloat(String(item?.porciones ?? "").replace(",", "."));
  const manual = Number.isFinite(manualRaw) && manualRaw > 0 ? manualRaw : 0;

  const id = String(item?.alimentoId || "");
  const alim = id ? ALIMENTOS.find((a) => a.id === id) : undefined;
  if (!alim) {
    const claves = clavesEquivalentesAlimento(item);
    if (claves.length === 0 || !manual) return {};
    const resultado: Partial<Record<ClaveEquivalente, number>> = {};
    claves.forEach((clave) => {
      resultado[clave] = manual / claves.length;
    });
    return resultado;
  }

  const grupos = gruposAlimento(alim);
  if (grupos.length === 0 || !grupos[0].porciones || grupos[0].porciones <= 0)
    return {};

  const gp = grupos[0];
  const tipicas = porcionesTipicasAlimento(alim, item?.medida, item?.cantidadValor);

  // Si no podemos calcular porciones típicas ni hay manual, no hay nada que sumar.
  if (tipicas <= 0 && !manual) return {};

  // Si hay porciones manual global, actúa como factor de corrección sobre lo calculado
  // (solo cuando no hay ajuste por grupo individual).
  const porcionesPorEquivalente: Record<string, number> | undefined = item?.porcionesPorEquivalente;
  const tieneAjustePorGrupo = porcionesPorEquivalente && Object.keys(porcionesPorEquivalente).length > 0;

  let factor = 1;
  if (manual && tipicas > 0 && !tieneAjustePorGrupo) {
    const esperadoPrincipal = tipicas * gp.porciones;
    if (esperadoPrincipal > 0) factor = manual / esperadoPrincipal;
  }

  // Si el usuario eligió grupos equivalentes manualmente, solo se suman esos.
  const equivalentesForzados = new Set(
    (item?.gruposEquivalentes || (item?.grupoEquivalente ? [item.grupoEquivalente] : [])) as string[]
  );

  const resultado: Partial<Record<ClaveEquivalente, number>> = {};
  grupos.forEach((g) => {
    const clave = claveEquivalentePorGrupo(g.grupo, alim.id);
    if (!clave) return;
    if (equivalentesForzados.size > 0 && !equivalentesForzados.has(clave)) return;

    let ref: number;
    if (porcionesPorEquivalente && Object.prototype.hasOwnProperty.call(porcionesPorEquivalente, clave)) {
      // Usar el ajuste manual de este grupo.
      ref = porcionesPorEquivalente[clave];
    } else if (tipicas > 0) {
      ref = tipicas * g.porciones;
    } else {
      // Sin cálculo posible, distribuimos la cantidad manual proporcionalmente.
      ref =
        g.grupo === gp.grupo
          ? manual
          : manual * (g.porciones / gp.porciones);
    }
    if (!ref || ref <= 0) return;
    resultado[clave] = (resultado[clave] || 0) + ref * factor;
  });

  // Incluir grupos forzados que no existen en el catálogo del alimento
  // (por ejemplo, contar una arepa también como grasa, o cambiar un cereal
  // por fruta). Para estos solo se usa la porción manual indicada por el
  // usuario, ya que no hay equivalencia automática disponible.
  if (equivalentesForzados.size > 0) {
    equivalentesForzados.forEach((clave) => {
      if (!Object.prototype.hasOwnProperty.call(POR_GRUPO, clave)) return;
      const claveEq = clave as ClaveEquivalente;
      if (resultado[claveEq]) return;
      const manualForzado =
        porcionesPorEquivalente &&
        Object.prototype.hasOwnProperty.call(porcionesPorEquivalente, clave)
          ? porcionesPorEquivalente[clave]
          : undefined;
      if (
        manualForzado === undefined ||
        !Number.isFinite(manualForzado) ||
        manualForzado <= 0
      )
        return;
      resultado[claveEq] = manualForzado;
    });
  }

  return resultado;
}

/** Asignación propuesta desde el catálogo; `gruposEquivalentes` permite corregirla por alimento. */
export function clavesEquivalentesAlimento(item: {
  alimentoId?: string;
  grupoAlimento?: string;
  /** @deprecated usar gruposEquivalentes */
  grupoEquivalente?: string;
  gruposEquivalentes?: string[];
}): ClaveEquivalente[] {
  const forzados = item.gruposEquivalentes?.length
    ? item.gruposEquivalentes
    : item.grupoEquivalente
    ? [item.grupoEquivalente]
    : [];
  const validos = forzados.filter((c) =>
    Object.prototype.hasOwnProperty.call(POR_GRUPO, c)
  ) as ClaveEquivalente[];
  if (validos.length > 0) return validos;

  const id = String(item.alimentoId || "");
  const alim = id ? ALIMENTOS.find((a) => a.id === id) : undefined;
  if (alim) {
    return gruposAlimento(alim)
      .map((g) => claveEquivalentePorGrupo(g.grupo, alim.id))
      .filter((c): c is ClaveEquivalente => !!c);
  }
  const clave = claveEquivalentePorGrupo(item.grupoAlimento, id);
  return clave ? [clave] : [];
}

/** @deprecated usar clavesEquivalentesAlimento */
export function claveEquivalenteAlimento(item: {
  alimentoId?: string;
  grupoAlimento?: string;
  grupoEquivalente?: string;
  gruposEquivalentes?: string[];
}): ClaveEquivalente | null {
  return clavesEquivalentesAlimento(item)[0] || null;
}

export function equivalenteDeItem(item: {
  alimentoId?: string;
  grupoAlimento?: string;
  grupoEquivalente?: string;
  gruposEquivalentes?: string[];
}): EquivalenteAnamnesis | null {
  const clave = claveEquivalenteAlimento(item);
  return clave ? POR_GRUPO[clave] : null;
}

export interface IngestaHabitualCalculada {
  porciones: Record<ClaveEquivalente, number>;
  porcionesPorComida: Record<string, Partial<Record<ClaveEquivalente, number>>>;
  kcal: number;
  /** kcal repartidos por clave equivalente (suma exacta de `kcal`). */
  kcalPorClave: Partial<Record<ClaveEquivalente, number>>;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
}

export function calcularIngestaHabitual(recordatorio: any[]): IngestaHabitualCalculada {
  const porciones = Object.fromEntries(EQUIVALENTES_ANAMNESIS.map((e) => [e.clave, 0])) as Record<ClaveEquivalente, number>;
  const porcionesPorComida: IngestaHabitualCalculada["porcionesPorComida"] = {};
  const kcalPorClave: IngestaHabitualCalculada["kcalPorClave"] = {};
  let kcalTotal = 0;
  if (Array.isArray(recordatorio)) {
    recordatorio.forEach((tiempo: any) => {
      const comida = String(tiempo?.nombre || "Sin nombre");
      const porComida: Partial<Record<ClaveEquivalente, number>> = {};
      const items = Array.isArray(tiempo?.items) ? tiempo.items : [];
      items.forEach((item: any) => {
        const mapa = porcionesEquivalentesItem(item);
        Object.entries(mapa).forEach(([clave, cantidad]) => {
          if (!cantidad || cantidad <= 0) return;
          porciones[clave as ClaveEquivalente] += cantidad;
          porComida[clave as ClaveEquivalente] =
            (porComida[clave as ClaveEquivalente] || 0) + cantidad;
        });

        // Calorías del ítem (una sola vez), con la misma regla que la UI:
        // primero la medida propia del alimento y luego las porciones típicas.
        // (Antes se dividía por `alim.cantidad`, campo casi nunca definido:
        // 80 g de arroz daban 15 600 kcal.)
        const alim = item?.alimentoId ? ALIMENTOS.find((a) => a.id === item.alimentoId) : undefined;
        let kcalItem = kcalDelItem(item, alim);
        if (kcalItem <= 0) {
          // Fallback: calorías de los equivalentes.
          Object.entries(mapa).forEach(([clave, cantidad]) => {
            if (!cantidad || cantidad <= 0) return;
            const eq = POR_GRUPO[clave as ClaveEquivalente];
            if (eq) kcalItem += cantidad * eq.kcal;
          });
        }
        if (kcalItem > 0) {
          kcalTotal += kcalItem;
          // Reparto proporcional entre las claves equivalentes del ítem para
          // que la tabla por grupo del PDF sume exactamente el total.
          const entradas = Object.entries(mapa).filter(([, c]) => c > 0);
          const sumaPorciones = entradas.reduce((s, [, c]) => s + c, 0);
          if (sumaPorciones > 0) {
            entradas.forEach(([clave, c]) => {
              const k = clave as ClaveEquivalente;
              kcalPorClave[k] = (kcalPorClave[k] || 0) + (kcalItem * c) / sumaPorciones;
            });
          }
        }
      });
      porcionesPorComida[comida] = porComida;
    });
  }
  const totalMacros = EQUIVALENTES_ANAMNESIS.reduce((acc, e) => {
    const n = porciones[e.clave as ClaveEquivalente] || 0;
    acc.proteinas += n * e.proteinas;
    acc.carbohidratos += n * e.carbohidratos;
    acc.lipidos += n * e.lipidos;
    return acc;
  }, { proteinas: 0, carbohidratos: 0, lipidos: 0 });
  return {
    porciones,
    porcionesPorComida,
    kcal: Math.round(kcalTotal),
    kcalPorClave,
    proteinas: Math.round(totalMacros.proteinas * 10) / 10,
    carbohidratos: Math.round(totalMacros.carbohidratos * 10) / 10,
    lipidos: Math.round(totalMacros.lipidos * 10) / 10,
  };
}
