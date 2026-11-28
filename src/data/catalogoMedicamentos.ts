/**
 * Catálogo editable de medicamentos y suplementos de la historia clínica.
 *
 * Es la fuente de verdad que usa el selector "Medicamentos y suplementos"
 * en lugar de una lista fija en el código. Se guarda en localStorage con la
 * clave `medicamentos` y, cuando corre en Tauri, en el archivo
 * `medicamentos.json` (mismo mecanismo que `alimentos.json`).
 *
 * La lista base se arma con la lista histórica de medicamentos/comunes MÁS la
 * base de datos de medicamentos de diabetes v1.2 (`baseMedicamentosDiabetes`),
 * fusionando por nombre para no duplicar (p. ej. Metformina).
 */
import { MEDICAMENTOS_COMUNES } from "./medicamentosComunes";
import {
  BASE_MEDICAMENTOS_DIABETES,
  type MedicamentoDiabetes,
} from "./baseMedicamentosDiabetes";

export type TipoCatalogoMedicamento = "medicamento" | "suplemento";

export interface ItemCatalogoMedicamentos {
  id: string;
  tipo: TipoCatalogoMedicamento;
  /** Principio activo o nombre del suplemento (lo que se guarda en el paciente). */
  nombre: string;
  /** Marcas / nombres comerciales bajo los que se vende (puede haber varias). */
  marcas?: string[];
  /** Vía habitual de administración (medicamentos). */
  via?: string;
  /** Composición (suplementos). */
  composicion?: string;
  /** Uso habitual / objetivo terapéutico (suplementos). */
  objetivo?: string;
  // ── Datos de la base de medicamentos de diabetes (documento v1.2) ────────
  /** ID del documento: MED-DM-001 … MED-DM-029. */
  idExterno?: string;
  /** Clase farmacológica o perfil de acción. */
  clase?: string;
  /** Todos los principios activos (las combinaciones fijas tienen varios). */
  componentes?: string[];
  presentaciones?: string[];
  /** Nota de verificación ("por verificar") o aclaratoria. */
  nota?: string;
  consideracionNutricional?: string;
  /** False = "por verificar": confirmar composición/concentración antes de usar. */
  verificado?: boolean;
}

/** Opción enriquecida para el selector de la historia clínica. */
export interface OpcionCatalogoMedicamentos {
  /** Lo que se guarda en el paciente. */
  value: string;
  label: string;
  tipo: TipoCatalogoMedicamento;
  /** Línea secundaria: marcas, presentaciones o clase. */
  detalle?: string;
  /** Texto ampliado para buscar (marcas, componentes, presentaciones). */
  busqueda: string;
  verificado?: boolean;
}

const STORAGE_KEY_CATALOGO_MEDICAMENTOS = "medicamentos";

/** Nombres de la lista base que son suplementos (el resto son medicamentos). */
const SUPLEMENTOS_BASE = new Set<string>([
  "Vitamina D",
  "Vitamina B12",
  "Hierro",
  "Calcio",
  "Ácido fólico",
  "Omega-3",
  "Probióticos",
  "Glucosamina",
  "Coenzima Q10",
  "Magnesio",
  "Zinc",
  "Vitamina C",
  "Multivitamínicos",
  "Creatina",
  "Proteína en polvo",
  "BCAA",
  "Pre-workout",
  "Cafeína",
  "Melatonina",
  "Valeriana",
  "Manzanilla",
  "Ginkgo biloba",
  "Ginseng",
  "Té verde",
  "Curcumina",
  "Jengibre",
  "Probióticos digestivos",
  "Enzimas digestivas",
  "Fibra",
  "Colágeno",
  "Biotina",
  "Vitamina E",
]);

function slugId(texto: string): string {
  return (
    (texto || "item")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "item"
  );
}

/** Normaliza para comparar sin acentos ni mayúsculas. */
export function normalizarNombreMedicamento(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function itemDesdeComun(
  m: { value: string; label: string },
  indice: number,
): ItemCatalogoMedicamentos {
  const esSuplemento = SUPLEMENTOS_BASE.has(m.value);
  return {
    id: `${slugId(m.value)}_${indice}`,
    tipo: esSuplemento ? "suplemento" : "medicamento",
    nombre: m.value,
    via: esSuplemento ? "" : "oral",
  };
}

/** Campos que aporta la base de medicamentos de diabetes. */
function camposDesdeDiabetes(m: MedicamentoDiabetes) {
  return {
    idExterno: m.id,
    clase: m.clase,
    componentes: m.componentes,
    marcas: m.nombresComerciales,
    presentaciones: m.presentaciones,
    nota: m.nota || "",
    consideracionNutricional: m.consideracionNutricional,
    verificado: m.verificado,
  };
}

/** Lista base: medicamentos comunes + base de diabetes (fusionada por nombre). */
function construirBase(): ItemCatalogoMedicamentos[] {
  const items = MEDICAMENTOS_COMUNES.map(itemDesdeComun);
  for (const m of BASE_MEDICAMENTOS_DIABETES) {
    const clave = normalizarNombreMedicamento(m.principioActivo);
    const idx = items.findIndex(
      (i) => normalizarNombreMedicamento(i.nombre) === clave,
    );
    if (idx >= 0) {
      // Ya existe (p. ej. Metformina): se enriquece, no se duplica.
      items[idx] = { ...items[idx], ...camposDesdeDiabetes(m) };
    } else {
      items.push({
        id: `dm_${slugId(m.id)}`,
        tipo: "medicamento",
        nombre: m.principioActivo,
        via: m.grupo === "insulina" ? "inyectable" : "oral",
        ...camposDesdeDiabetes(m),
      });
    }
  }
  return items;
}

function normalizarItem(item: any): ItemCatalogoMedicamentos | null {
  if (!item || typeof item !== "object") return null;
  const nombre = typeof item.nombre === "string" ? item.nombre.trim() : "";
  if (!nombre) return null;
  // Solo los campos propios del producto; se copian los que existan para no
  // pisar con vacíos los valores que traiga la lista base.
  const out: ItemCatalogoMedicamentos = {
    id: item.id || generarIdCatalogo(nombre),
    tipo: item.tipo === "suplemento" ? "suplemento" : "medicamento",
    nombre,
  };
  const texto: (keyof ItemCatalogoMedicamentos)[] = [
    "via", "composicion", "objetivo", "idExterno", "clase",
    "nota", "consideracionNutricional",
  ];
  for (const k of texto) {
    if (typeof item[k] === "string") (out as any)[k] = item[k];
  }
  const listas: (keyof ItemCatalogoMedicamentos)[] = [
    "componentes", "presentaciones",
  ];
  for (const k of listas) {
    if (Array.isArray(item[k])) (out as any)[k] = item[k];
  }
  // Migración: `marca` (texto) y `nombresComerciales` → `marcas` (lista).
  const marcasLegadas: string[] = [];
  if (Array.isArray(item.marcas)) marcasLegadas.push(...item.marcas);
  if (typeof item.marca === "string" && item.marca.trim()) marcasLegadas.push(item.marca);
  if (Array.isArray(item.nombresComerciales)) marcasLegadas.push(...item.nombresComerciales);
  const vistas = new Set<string>();
  out.marcas = marcasLegadas
    .filter((m) => typeof m === "string" && m.trim())
    .map((m) => m.trim())
    .filter((m) => {
      const k = normalizarNombreMedicamento(m);
      if (vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
  if (typeof item.verificado === "boolean") out.verificado = item.verificado;
  return out;
}

function fusionar(guardado: ItemCatalogoMedicamentos, base: ItemCatalogoMedicamentos): ItemCatalogoMedicamentos {
  const out: ItemCatalogoMedicamentos = { ...base, ...guardado };
  // Un campo vacío del guardado no debe borrar un valor de la base.
  if (!out.via && base.via) out.via = base.via;
  if ((!out.marcas || out.marcas.length === 0) && base.marcas?.length) {
    out.marcas = base.marcas;
  }
  if ((!out.presentaciones || out.presentaciones.length === 0) && base.presentaciones?.length) {
    out.presentaciones = base.presentaciones;
  }
  if ((!out.componentes || out.componentes.length === 0) && base.componentes?.length) {
    out.componentes = base.componentes;
  }
  if (!out.consideracionNutricional && base.consideracionNutricional) {
    out.consideracionNutricional = base.consideracionNutricional;
  }
  if (out.verificado === undefined && base.verificado !== undefined) out.verificado = base.verificado;
  return out;
}

/** Lista vigente del catálogo. Se reasigna al cargar/guardar. */
export let CATALOGO_MEDICAMENTOS: ItemCatalogoMedicamentos[] = construirBase();

/**
 * Carga lo guardado en localStorage fusionándolo con la lista base:
 * - lo que el usuario haya agregado se conserva;
 * - los cambios de la app sobre la base (p. ej. la base diabetes) se aplican
 *   aunque el archivo sea anterior.
 */
export function cargarCatalogoMedicamentos(): void {
  const base = construirBase();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CATALOGO_MEDICAMENTOS);
    if (!raw) {
      CATALOGO_MEDICAMENTOS = base;
      return;
    }
    const lista = JSON.parse(raw);
    if (!Array.isArray(lista)) {
      CATALOGO_MEDICAMENTOS = base;
      return;
    }
    const guardados = lista
      .map(normalizarItem)
      .filter(Boolean) as ItemCatalogoMedicamentos[];

    const resultado = base.map((b) => {
      const g =
        guardados.find((x) => x.id === b.id) ||
        guardados.find(
          (x) => normalizarNombreMedicamento(x.nombre) === normalizarNombreMedicamento(b.nombre),
        );
      return g ? fusionar(g, b) : b;
    });

    for (const g of guardados) {
      const existe = resultado.some(
        (r) =>
          r.id === g.id ||
          normalizarNombreMedicamento(r.nombre) === normalizarNombreMedicamento(g.nombre),
      );
      if (!existe) resultado.push(g);
    }

    CATALOGO_MEDICAMENTOS = resultado;
  } catch {
    CATALOGO_MEDICAMENTOS = base;
  }
}

function guardarCatalogo(lista: ItemCatalogoMedicamentos[]): void {
  CATALOGO_MEDICAMENTOS = lista;
  try {
    localStorage.setItem(STORAGE_KEY_CATALOGO_MEDICAMENTOS, JSON.stringify(lista));
  } catch {
    /* localStorage lleno: la lista queda en memoria */
  }
}

export function generarIdCatalogo(nombre: string): string {
  return `${slugId(nombre)}_${Date.now().toString(36)}`;
}

/** Reemplaza toda la lista (lo que se usa desde la pantalla de edición). */
export function reemplazarCatalogoMedicamentos(
  lista: ItemCatalogoMedicamentos[],
): void {
  const limpia = lista
    .map(normalizarItem)
    .filter(Boolean) as ItemCatalogoMedicamentos[];
  guardarCatalogo(limpia);
}

/**
 * Opciones para el selector de la historia clínica.
 * `value` es lo que se guarda en el paciente; `busqueda` incluye nombres
 * comerciales, principios activos y presentaciones (R2 del documento).
 */
export function opcionesCatalogoMedicamentos(): OpcionCatalogoMedicamentos[] {
  return CATALOGO_MEDICAMENTOS.filter((i) => i.nombre.trim())
    .map((i) => {
      const marcas = (i.marcas || []).join(", ");
      const comps = (i.componentes || []).filter(
        (c) => normalizarNombreMedicamento(c) !== normalizarNombreMedicamento(i.nombre),
      );
      const partes = [i.clase, marcas, comps.join(" + "), (i.presentaciones || []).join(", ")]
        .filter(Boolean);
      return {
        value: i.nombre.trim(),
        label: i.nombre.trim(),
        tipo: i.tipo,
        detalle: partes.join(" · ") || undefined,
        busqueda: [
          i.nombre,
          marcas,
          comps.join(" "),
          (i.presentaciones || []).join(" "),
          i.consideracionNutricional || "",
        ]
          .filter(Boolean)
          .join(" · ")
          .toLowerCase(),
        verificado: i.verificado,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label, "es"));
}
