/**
 * Sintomatología y funciones fisiológicas.
 *
 * Especificación: "Propuesta_sintomatologia_y_puntos_a_mejorar.pdf"
 * - Campos de la ficha (función intestinal + síntomas frecuentes).
 * - Matriz de sugerencias automáticas (puntos a mejorar propuestos).
 * - Alertas que NO deben resolverse con recomendaciones automáticas.
 *
 * Las sugerencias son borradores: la nutricionista debe aprobarlas antes de
 * incorporarlas al plan nutricional.
 */

// ── Tipos ────────────────────────────────────────────────────────────────────

export interface SintomaRegistro {
  /** ¿Se marcó este síntoma? */
  marcado: boolean;
  /** Frecuencia individual (no global). */
  frecuencia?: string;
  /** Intensidad individual. */
  intensidad?: string;
  /** Tiempo de evolución. */
  tiempo?: string;
  observaciones?: string;
}

export interface Sintomatologia {
  /** Esfuerzo al evacuar: nunca / ocasional / frecuente. */
  esfuerzoEvacuar?: string;
  /** Urgencia evacuatoria. */
  urgenciaEvacuatoria?: boolean;
  /** Evacuación incompleta. */
  evacuacionIncompleta?: boolean;
  /** Detalle por síntoma marcado (clave = id del síntoma). */
  sintomas: Record<string, SintomaRegistro>;
}

// ── Catálogo de síntomas (PDF §1) ────────────────────────────────────────────

export interface SintomaDef {
  id: string;
  label: string;
}

export interface GrupoSintomas {
  grupo: string;
  sintomas: SintomaDef[];
}

export const GRUPOS_SINTOMAS: GrupoSintomas[] = [
  {
    grupo: "Gastrointestinales",
    sintomas: [
      { id: "distension", label: "Distensión" },
      { id: "gases", label: "Gases/flatulencias" },
      { id: "dolorAbdominal", label: "Dolor abdominal" },
      { id: "nauseas", label: "Náuseas" },
      { id: "vomitos", label: "Vómitos" },
      { id: "reflujo", label: "Reflujo/acidez" },
      { id: "diarrea", label: "Diarrea" },
      { id: "estrenimiento", label: "Estreñimiento" },
    ],
  },
  {
    grupo: "Generales/metabólicos",
    sintomas: [
      { id: "fatiga", label: "Fatiga" },
      { id: "debilidadMuscular", label: "Debilidad muscular" },
      { id: "mareos", label: "Mareos" },
      { id: "sedExcesiva", label: "Sed excesiva" },
      { id: "apetito", label: "Aumento/disminución del apetito" },
      { id: "perdidaPeso", label: "Pérdida involuntaria de peso" },
      { id: "calambres", label: "Calambres" },
    ],
  },
  {
    grupo: "Cardiorrenales",
    sintomas: [
      { id: "edema", label: "Edema" },
      { id: "palpitaciones", label: "Palpitaciones" },
      { id: "faltaAire", label: "Falta de aire" },
      { id: "cambiosOrina", label: "Cambios en cantidad de orina" },
      { id: "nicturia", label: "Nicturia" },
      { id: "ardorOrinar", label: "Ardor al orinar" },
    ],
  },
  {
    grupo: "Otros",
    sintomas: [
      { id: "disfagia", label: "Dolor o dificultad al tragar" },
      { id: "caidaCabello", label: "Caída del cabello" },
      { id: "pielSeca", label: "Piel seca" },
    ],
  },
];

/** Frecuencia individual por síntoma (PDF §1: no usar una sola frecuencia global). */
export const FRECUENCIAS_SINTOMA = [
  "ocasional",
  "1-2 días/semana",
  "3-4 días/semana",
  "5-7 días/semana",
  "diario",
];

export const INTENSIDADES_SINTOMA = ["leve", "moderada", "intensa"];

/** Tiempo de evolución (selección, no texto libre). */
export const TIEMPOS_EVOLUCION = [
  "Menos de 1 semana",
  "1 a 2 semanas",
  "3 a 4 semanas",
  "1 a 3 meses",
  "3 a 6 meses",
  "Más de 6 meses",
];

export const OPCIONES_ESFUERZO = ["Nunca", "Ocasional", "Frecuente"];

export function etiquetaSintoma(id: string): string {
  for (const g of GRUPOS_SINTOMAS) {
    const s = g.sintomas.find((x) => x.id === id);
    if (s) return s.label;
  }
  return id;
}

// ── Matriz de sugerencias automáticas (PDF §2) ───────────────────────────────

export interface ReglaSintoma {
  /** Ids de síntoma que disparan la regla. */
  ids: string[];
  /** Bristol que también la dispara (opcional). */
  bristol?: string[];
  titulo: string;
  descripcion: string;
  /** Regla de seguridad que acompaña SIEMPRE la sugerencia. */
  reglaSeguridad: string;
  /**
   * Patologías que, si el paciente las tiene, obligan a marcar
   * "requiere personalización profesional" en lugar de la sugerencia estándar
   * (PDF §3: cruce clínico).
   */
  contraindicaciones?: string[];
}

export const REGLAS_SINTOMAS: ReglaSintoma[] = [
  {
    ids: ["estrenimiento"],
    bristol: ["1", "2"],
    titulo: "Estreñimiento / Bristol 1–2",
    descripcion:
      "Evaluar fibra dietética y aumentarla gradualmente mediante alimentos; asegurar líquidos adecuados.",
    reglaSeguridad:
      "No aumentar líquidos si existe restricción hídrica o patología renal/cardiaca con indicación específica.",
    contraindicaciones: ["enfermedadRenal", "insuficienciaCardiaca"],
  },
  {
    ids: ["diarrea"],
    bristol: ["6", "7"],
    titulo: "Diarrea / Bristol 6–7",
    descripcion:
      "Priorizar hidratación y alimentos tolerados; registrar duración y posibles desencadenantes.",
    reglaSeguridad:
      "No imponer dietas restrictivas. Persistencia, sangre, fiebre o deshidratación: alerta clínica.",
  },
  {
    ids: ["distension", "gases"],
    titulo: "Distensión / gases",
    descripcion:
      "Identificar alimentos/hábitos asociados; revisar tamaño y velocidad de las comidas; ajustar fibra según tolerancia.",
    reglaSeguridad:
      "No eliminar grupos de alimentos automáticamente; individualizar.",
  },
  {
    ids: ["reflujo"],
    titulo: "Reflujo / acidez",
    descripcion:
      "Identificar desencadenantes individuales y evitar comidas abundantes o muy cercanas al sueño si agravan síntomas.",
    reglaSeguridad:
      "No imponer listas universales de prohibiciones.",
  },
  {
    ids: ["nauseas", "vomitos"],
    titulo: "Náuseas / vómitos",
    descripcion:
      "Registrar relación con comidas y tolerancia; valorar porciones pequeñas y alimentos tolerados.",
    reglaSeguridad:
      "Vómitos persistentes o incapacidad para hidratarse: alerta clínica.",
  },
  {
    ids: ["fatiga", "debilidadMuscular", "mareos"],
    titulo: "Fatiga / debilidad / mareos",
    descripcion:
      "Revisar suficiencia energética, regularidad de comidas, hidratación y bioquímicos disponibles.",
    reglaSeguridad:
      "No sugerir suplementos de hierro/B12/magnesio solo por el síntoma.",
  },
  {
    ids: ["sedExcesiva", "cambiosOrina"],
    titulo: "Sed excesiva / poliuria",
    descripcion:
      "Registrar bebidas, frecuencia urinaria y antecedentes de diabetes/medicación.",
    reglaSeguridad:
      "No indicar aumentar líquidos automáticamente; sugerir evaluación clínica/control glucémico según contexto.",
    contraindicaciones: ["diabetes"],
  },
  {
    ids: ["edema", "nicturia"],
    titulo: "Edema / cambios de diuresis",
    descripcion:
      "Registrar cambios, sodio dietético y antecedentes renales/cardiacos; seguimiento individualizado.",
    reglaSeguridad:
      "No recomendar más agua, potasio ni sustitutos de sal automáticamente.",
    contraindicaciones: ["enfermedadRenal", "insuficienciaCardiaca"],
  },
  {
    ids: ["calambres"],
    titulo: "Calambres",
    descripcion:
      "Revisar hidratación, alimentación habitual, actividad física y pérdidas gastrointestinales.",
    reglaSeguridad:
      "No indicar potasio o magnesio sin evaluación, especialmente en enfermedad renal.",
    contraindicaciones: ["enfermedadRenal"],
  },
];

// ── Alertas clínicas (PDF §5) ────────────────────────────────────────────────

/**
 * Síntomas que NUNCA se resuelven con recomendación automática:
 * se señalan para valoración clínica según protocolo del centro.
 */
export const SINTOMAS_ALERTA: Record<string, string> = {
  vomitos: "Vómitos persistentes",
  disfagia: "Dificultad para tragar",
  perdidaPeso: "Pérdida involuntaria de peso",
  faltaAire: "Falta de aire",
  edema: "Edema nuevo/progresivo",
  cambiosOrina: "Reducción marcada de orina",
  dolorAbdominal: "Dolor abdominal intenso",
  diarrea: "Diarrea intensa/persistente",
};

/** Texto de la alerta clínica (PDF §5). */
export const TEXTO_ALERTA_CLINICA =
  "Señales que requieren valoración clínica según protocolo del centro: " +
  "sangre en heces u orina; vómitos persistentes; diarrea intensa/persistente; " +
  "dificultad para tragar; pérdida involuntaria de peso; falta de aire; " +
  "edema nuevo/progresivo; reducción marcada de orina; dolor abdominal intenso.";
