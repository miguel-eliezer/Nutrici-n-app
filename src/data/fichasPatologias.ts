/**
 * Fichas educativas de patologías disponibles para adjuntar al plan nutricional.
 * - Las fichas integradas están en `public/fichas-patologias/`.
 * - Las fichas subidas por la profesional se guardan en IndexedDB y se asocian
 *   a un Antecedente Patológico Personal (`app`).
 */

export interface FichaPatologiaDef {
  /** Clave de la condición clínica (antecedentesClinicos.condiciones). */
  clave: string;
  etiqueta: string;
  /** Nombre del archivo dentro de /fichas-patologias/. */
  archivo: string;
  /** Bandera de antecedente personal (app) que también activa la ficha. */
  appFlag?: string;
}

export const FICHAS_PATOLOGIAS: FichaPatologiaDef[] = [
  {
    clave: "diabetesMellitus",
    etiqueta: "Diabetes mellitus",
    archivo: "diabetes.pdf.bin",
    appFlag: "diabetes",
  },
  {
    clave: "dislipidemia",
    etiqueta: "Dislipidemia",
    archivo: "dislipidemia.pdf.bin",
    appFlag: "dislipidemia",
  },
  {
    clave: "hipertension",
    etiqueta: "Hipertensión arterial",
    archivo: "hipertension.pdf.bin",
    appFlag: "hipertension",
  },
  {
    clave: "enfermedadRenalCronica",
    etiqueta: "Enfermedad renal crónica",
    archivo: "enfermedad-renal-cronica.pdf.bin",
    appFlag: "enfermedadRenal",
  },
  {
    clave: "litiasisRenal",
    etiqueta: "Litiasis renal",
    archivo: "litiasis-renal.pdf.bin",
    appFlag: "litiasisRenal",
  },
];

/**
 * Material educativo por POBLACIÓN (S9.5). Los PDFs viven en
 * `public/fichas-patologias/` (extensión `.pdf.bin`) y se siembran en
 * IndexedDB con `tipo: "poblacion"` para que:
 *  - aparezcan en la vista **Fichas** como material precargado, y
 *  - se sugieran en el **Plan** cuando coincidan con la población del
 *    paciente (selección automática, con opción de agregarlos a mano).
 *
 * ⚠️ BORRADORES: fueron redactados desde la app y están **pendientes de
 * validación de la nutricionista** antes de entregarlos a pacientes.
 * Regenerar con: `node scripts/generarFichasPoblaciones.js`
 */
export interface FichaPoblacionDef {
  /** Clave única de la ficha (también es el id de la semilla `seed_<clave>`). */
  clave: string;
  etiqueta: string;
  /** Nombre del archivo dentro de /fichas-patologias/. */
  archivo: string;
  /** Poblaciones objetivo (valores de `PoblacionObjetivo`) que la sugieren. */
  poblaciones: string[];
}

export const FICHAS_POBLACIONES: FichaPoblacionDef[] = [
  {
    clave: "deportista",
    etiqueta: "Alimentación del deportista",
    archivo: "deportista.pdf.bin",
    poblaciones: ["deportista"],
  },
  {
    clave: "pediatria",
    etiqueta: "Alimentación en la infancia",
    archivo: "pediatria.pdf.bin",
    poblaciones: ["pediatrico", "bebe", "adolescente"],
  },
  {
    clave: "adultoMayor",
    etiqueta: "Alimentación del adulto mayor",
    archivo: "adulto-mayor.pdf.bin",
    poblaciones: ["adulto_mayor"],
  },
  {
    clave: "embarazo",
    etiqueta: "Alimentación en el embarazo",
    archivo: "embarazo.pdf.bin",
    poblaciones: ["embarazo"],
  },
  {
    clave: "lactancia",
    etiqueta: "Alimentación en la lactancia",
    archivo: "lactancia.pdf.bin",
    poblaciones: ["lactancia"],
  },
  {
    clave: "vegetarianoVegano",
    etiqueta: "Dietas vegetarianas y veganas",
    archivo: "vegetariano-vegano.pdf.bin",
    poblaciones: ["vegetariano_vegano"],
  },
];

export interface FichaDisponible {
  /** Identificador único usado en la selección y en el PDF. */
  id: string;
  etiqueta: string;
  origen: "integrada" | "personalizada";
  /** Archivo público (solo integradas). */
  archivo?: string;
  /** Id en IndexedDB (solo personalizadas). */
  customId?: string;
}

/** Fichas integradas que aplican según los Antecedentes Patológicos Personales. */
export function fichasIntegradasPara(
  app?: Record<string, any> | null,
): FichaDisponible[] {
  return FICHAS_PATOLOGIAS.filter(
    (f) => !!f.appFlag && app?.[f.appFlag] === true,
  ).map((f) => ({
    id: f.clave,
    etiqueta: f.etiqueta,
    origen: "integrada" as const,
    archivo: f.archivo,
  }));
}

/**
 * Devuelve las fichas disponibles según los Antecedentes Patológicos Personales
 * (campo `app` de la historia clínica).
 */
export function fichasDisponiblesPara(
  app?: Record<string, any> | null,
): FichaDisponible[] {
  return fichasIntegradasPara(app);
}

export function obtenerFichaPorClave(
  clave: string,
): FichaPatologiaDef | undefined {
  return FICHAS_PATOLOGIAS.find((f) => f.clave === clave);
}
