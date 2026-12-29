import type { VinculosConsulta } from "utils/vinculosConsulta";
import type {
  ExamenBioquimico,
  FichaExamenGeneral,
  GrupoExamenesHistorial,
} from "../pacientes/types";

export interface ObjetivoConsulta {
  id: string;
  texto: string;
}

export interface RevisionObjetivo {
  id: string;
  texto: string;
  cumplido: boolean;
  comentario: string;
}

export interface RevisionPuntoMejorar {
  id: string;
  titulo: string;
  descripcion: string;
  cumplido: boolean;
  comentario: string;
}

/** Tipo de consulta (sección 1 de la ficha de seguimiento). */
export type TipoConsulta =
  | "primera_valoracion"
  | "control_nutricional"
  | "reevaluacion"
  | "consulta_extraordinaria";

export const TIPOS_CONSULTA: { value: TipoConsulta; label: string }[] = [
  { value: "primera_valoracion", label: "Primera valoración" },
  { value: "control_nutricional", label: "Control nutricional" },
  { value: "reevaluacion", label: "Reevaluación" },
  { value: "consulta_extraordinaria", label: "Consulta extraordinaria" },
];

/** Prioridades que se abordan durante el control (sección 2). */
export const PRIORIDADES_CONSULTA: string[] = [
  "Pérdida de peso",
  "Aumento de masa muscular",
  "Adherencia al plan",
  "Síntomas gastrointestinales",
  "Glucemia / diabetes",
  "Colesterol / lípidos",
  "Presión arterial",
  "Hidratación",
  "Actividad física",
  "Educación alimentaria",
  "Otra",
];

/** Indicaciones previas para el próximo control (sección 13). */
export const INDICACIONES_PROXIMO_CONTROL: string[] = [
  "Realizar exámenes de control",
  "Registrar días de alimentación",
  "Llevar registro de síntomas",
  "Otra",
];

// ── Sección 4: síntomas gastrointestinales ──────────────────────────────────

/** Identificador único para registros nuevos. */
export const nuevoId = (): string =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

/** Síntoma GI seleccionado, con sus campos dinámicos. */
export interface SintomaGi {
  id: string;
  nombre: string;
  /** true si la profesional escribió el nombre a mano ("Otro"). */
  custom?: boolean;
  frecuencia?: string;
  duracion?: string;
  intensidad?: string;
  desencadenantes?: string;
}

/** Síntomas predefinidos (sección 4 del PDF). */
export const SINTOMAS_GI: string[] = [
  "Estreñimiento",
  "Diarrea",
  "Distensión abdominal",
  "Flatulencias",
  "Dolor abdominal",
  "Reflujo",
  "Náuseas",
  "Saciedad temprana",
  "Cambios del apetito",
];

/** Estado general del apartado GI ("No presenta", etc.). */
export const OPCIONES_GI_ESTADO: { value: string; label: string }[] = [
  { value: "sin_sintomas", label: "No presenta" },
  { value: "no_evaluado", label: "No evaluado" },
  { value: "sin_cambios", label: "Sin cambios" },
];

export const FRECUENCIAS_GI: string[] = [
  "Nunca",
  "Menos de 1 vez por semana",
  "1-2 veces por semana",
  "3-6 veces por semana",
  "1-3 veces al día",
  "4-6 veces al día",
  "Más de 6 veces al día",
];

export const DURACIONES_GI: string[] = [
  "Menos de 1 semana",
  "1-4 semanas",
  "1-6 meses",
  "Más de 6 meses",
  "Desde la última consulta",
];

export const INTENSIDADES_GI: string[] = ["Leve", "Moderada", "Intensa"];

/** Escala de Bristol (1-7). */
export const BRISTOL_GI: string[] = ["1", "2", "3", "4", "5", "6", "7"];

/** Descripciones de cada tipo de Bristol (igual que en el Historial del paciente). */
export const BRISTOL_DESCRIPCIONES: Record<string, string> = {
  "1": "Bolitas duras/separadas",
  "2": "Forma de salchicha con grumos",
  "3": "Con grietas en la superficie",
  "4": "Suave y lisa",
  "5": "Bolitas suaves con bordes definidos",
  "6": "Trozos blandos/pastosos",
  "7": "Líquido sin trozos sólidos",
};

/** Frecuencia de evacuaciones — mismas opciones que el Historial del paciente. */
export const FRECUENCIA_EVACUATORIA: string[] = [
  "1 vez al día",
  "2-3 veces al día",
  "Más de 3 veces al día",
  "Cada 2 días",
  "Cada 3 días o más",
  "Variable/irregular",
];

/** Unidades de hidratación (igual que el Historial del paciente). */
export const HIDRATACION_UNIDADES: string[] = ["vasos", "ml", "litros", "botellas"];

/** Bebidas principales (igual que el Historial del paciente). */
export const HIDRATACION_BEBIDAS: string[] = [
  "Agua simple",
  "Agua con gas",
  "Jugos naturales",
  "Jugos embotellados",
  "Refrescos/gaseosas",
  "Té o café",
  "Bebidas deportivas",
  "Otra",
];

/** Hidratación estructurada (igual que el Historial del paciente). */
export interface HidratacionDetalle {
  /** Consumo por día (cantidad numérica). */
  cantidad?: string;
  /** Unidad: vasos / ml / litros / botellas. */
  unidad?: string;
  /** Bebida principal. */
  tipoBebida?: string;
  /** Estimación total en litros por día. */
  estimacionTotal?: string;
  /** Valor legacy (rangos como "1.5 a 2 L") de consultas antiguas. */
  nota?: string;
}

/** Une los campos de hidratación en un texto para PDF/vista. */
export const resumirHidratacion = (h?: HidratacionDetalle | string | null): string => {
  if (!h) return "";
  if (typeof h === "string") return h;
  const partes = [
    h.cantidad ? `${h.cantidad} ${h.unidad || ""}`.trim() : "",
    h.tipoBebida || "",
    h.estimacionTotal ? `est. ${h.estimacionTotal} L/día` : "",
    h.nota || "",
  ].filter(Boolean);
  return partes.join(" · ");
};

export const SANGRE_MOCO: string[] = ["No", "Sí", "No evaluado"];

// ── Sección 5: alimentación y hábitos de vida ──────────────────────────────

/** Adherencia al plan (escala del PDF). */
export const ADHERENCIA_OPCIONES: string[] = [
  "Excelente",
  "Buena",
  "Parcial",
  "Baja",
  "Nula",
];

export const COMIDAS_OPCIONES: string[] = [
  "3 comidas",
  "4 comidas",
  "5 comidas",
  "6 o más comidas",
  "Irregular",
];

export const REGULARIDAD_OPCIONES: string[] = [
  "Regular",
  "Mayormente regular",
  "Irregular",
  "No aplica",
];

export const PORCIONES_OPCIONES: string[] = [
  "Cumple",
  "Cumple parcialmente",
  "No cumple",
  "No aplica",
];

/** Porciones diarias de frutas / vegetales / proteínas. */
export const PORCIONES_DIARIAS: string[] = [
  "0 porciones",
  "1 porción",
  "2 porciones",
  "3 o más porciones",
  "No aplica",
];

export const HIDRATACION_OPCIONES: string[] = [
  "Menos de 1 L",
  "1 a 1.5 L",
  "1.5 a 2 L",
  "2 a 2.5 L",
  "Más de 2.5 L",
  "No aplica",
];

export const AF_FRECUENCIA: string[] = [
  "1 día por semana",
  "2 días por semana",
  "3 días por semana",
  "4 días por semana",
  "5 o más días por semana",
  "No realiza",
];

export const AF_INTENSIDAD: string[] = ["Leve", "Moderada", "Intensa"];

/** Desencadenantes comunes de síntomas GI (sección 4). */
export const DESENCADENANTES_COMUNES: string[] = [
  "Alimentos picantes",
  "Comidas copiosas",
  "Lácteos",
  "Café / alcohol",
  "Estrés",
  "Ansiedad",
  "Falta de sueño",
  "Medicamentos",
  "Ejercicio intenso",
  "Ayuno prolongado",
];

/** Tipos de actividad física (sección 5). */
export const ACTIVIDADES_COMUNES: string[] = [
  "Caminata",
  "Correr",
  "Natación",
  "Bicicleta",
  "Gimnasio / pesas",
  "Yoga / pilates",
  "Fútbol / deporte de equipo",
  "Baile",
  "Senderismo",
  "Estiramientos",
];

/** Duraciones por sesión de actividad física (sección 5). */
export const DURACIONES_SESION: string[] = [
  "10 min",
  "15 min",
  "20 min",
  "30 min",
  "45 min",
  "60 min",
  "90 min",
];

/** Interpretaciones de resultados de exámenes (sección 8). */
export const INTERPRETACIONES_EXAMEN: string[] = [
  "Normal",
  "Alto",
  "Bajo",
  "Crítico alto",
  "Crítico bajo",
  "Dentro de rango",
  "Fuera de rango",
  "Requiere seguimiento",
];

/** Unidades bioquímicas frecuentes, en nombres completos (sección 8). */
export const UNIDADES_EXAMEN: string[] = [
  "Miligramos por decilitro",
  "Gramos por decilitro",
  "Porcentaje",
  "Milimoles por litro",
  "Micro Unidades Internacionales por mililitro",
  "Nanogramos por mililitro",
  "Miliequivalentes por litro",
  "Unidades por litro",
  "Miles por microlitro",
  "Millones por microlitro",
  "Mililitros por minuto por 1,73 m²",
  "Milímetros por hora",
  "Picogramos por mililitro",
  "Microgramos por decilitro",
  "Cualitativo",
];

/** Tiempos estimados para el próximo control (sección 13). */
export const TIEMPOS_ESTIMADO: string[] = [
  "2 semanas",
  "4 semanas",
  "6 semanas",
  "8 semanas",
  "3 meses",
  "6 meses",
  "Próxima consulta regular",
];

export const SUEÑO_CALIDAD: string[] = ["Buena", "Regular", "Mala"];

export const ESTRES_OPCIONES: string[] = ["Leve", "Moderado", "Alto"];

// ── Sección 6: medicación y suplementación ──────────────────────────────────

/** Opciones de "Cambios" desde la consulta anterior (imagen de referencia). */
export const OPCIONES_CAMBIOS_MED: string[] = [
  "Sin cambios",
  "Agregado",
  "Retirado",
  "Modificado",
  "Ajuste de dosis",
  "No aplica",
];

/** Sugencias para el campo de medicamentos (se puede escribir libre). */
export const MEDICAMENTOS_SUGERIDOS: string[] = [
  "Metformina",
  "Losartán",
  "Enalapril",
  "Atorvastatina",
  "Sinvastatina",
  "Omeprazol",
  "Pantoprazol",
  "Levotiroxina",
  "Insulina",
  "AAS",
  "Ibuprofeno",
  "Paracetamol",
  "Prednisona",
];

export const SUPLEMENTOS_SUGERIDOS: string[] = [
  "Multivitamínico",
  "Vitamina D",
  "Vitamina B12",
  "Hierro",
  "Omega 3",
  "Magnesio",
  "Probiótico",
  "Proteína en polvo",
  "Colágeno",
  "Zinc",
];

// ── Sección 8: resultados bioquímicos y clínicos ────────────────────────────

/** Perfiles de exámenes (checkboxes de la imagen de referencia). */
export const PERFILES_EXAMENES: string[] = [
  "Hemograma",
  "Perfil lipídico",
  "Glucemia / HbA1c",
  "Función renal",
  "Función hepática",
  "Perfil tiroideo",
  "Vitaminas / minerales",
];

/** Fila de la tabla de resultados (fecha/prueba/resultado/unidad/interpretación). */
export interface ExamenResultado {
  id: string;
  prueba: string;
  resultado: string;
  unidad: string;
  interpretacion: string;
}

export const nuevoExamen = (): ExamenResultado => ({
  id: nuevoId(),
  prueba: "",
  resultado: "",
  unidad: "",
  interpretacion: "",
});

export interface Consulta {
  id: string;
  pacienteId: string;
  numero: number;
  fecha: string;
  modalidad: "Presencial" | "Virtual" | "";
  duracionMin: string;

  motivo: string; // 1. Motivo de la consulta
  evaluacionUltima: string; // 2. Evaluación desde la última consulta

  // 3. Alimentación y hábitos de vida
  adherencia: string;
  cambiosAlimentacion: string;
  actividadFisica: string;
  /** Número de comidas al día. */
  alimComidas?: string;
  /** Regularidad de horarios. */
  alimHorarios?: string;
  /** Cumplimiento de porciones. */
  alimPorciones?: string;
  alimFrutas?: string;
  alimVegetales?: string;
  alimProteinas?: string;
  /** Hidratación estructurada (cantidad/unidad/bebida/estimación). */
  hidratacion?: HidratacionDetalle;
  afTipo?: string;
  afFrecuencia?: string;
  afDuracion?: string;
  afIntensidad?: string;
  suenoHoras?: string;
  suenoCalidad?: string;
  estres?: string;

  // 4. Síntomas y afección clínica actual
  sintomasGastro: string;
  otrosSintomas: string;
  cambiosClinicos: string;
  /** Estado general GI: "No presenta" / "No evaluado" / "Sin cambios" (vacío = con síntomas). */
  giEstado?: "" | "sin_sintomas" | "no_evaluado" | "sin_cambios";
  /** Síntomas seleccionados con sus campos dinámicos. */
  sintomasGi?: SintomaGi[];
  giBristol?: string;
  giFrecuenciaEvacuatoria?: string;
  giSangreMoco?: string;

  // 5. Medicación y suplementación
  medicamentos: string;
  suplementos: string;
  /** Cambios desde la consulta anterior ("Sin cambios", "Agregado"...). */
  medCambios?: string;
  supCambios?: string;

  // 6. Resultados de exámenes recientes (mismo modelo que la Historia Clínica)
  examenesFecha: string;
  examenesComentarios: string;
  /** ¿Cuenta con exámenes disponibles? (Sí / No, igual que en la Historia). */
  examenesDisponibilidad?: "si" | "no" | "pendientes" | "no_dispone";
  /** Datos generales de la ficha en curso: perfil, fecha, laboratorio… */
  examenesFicha?: FichaExamenGeneral;
  /** Filas del borrador de resultados (tabla con referencia y clasificación). */
  examenesFilas?: ExamenBioquimico[];
  /** Fichas de examen guardadas dentro de esta consulta. */
  examenesHistorial?: GrupoExamenesHistorial[];
  /** @deprecated legacy: perfiles en checkboxes (se migró a examenesFicha). */
  examenesPerfiles?: string[];
  /** @deprecated legacy: filas simples (se migró a examenesFilas). */
  examenesResultados?: ExamenResultado[];

  evaluacionNutricional: string; // 7
  intervencionNutricional: string; // 8
  modificacionesPlan: string; // 9

  // 10. Objetivos y acuerdos
  objetivos: ObjetivoConsulta[]; // objetivos definidos en esta consulta (para el siguiente período)
  revisionObjetivos: RevisionObjetivo[]; // evaluación de los objetivos de la consulta anterior
  revisionPuntosMejorar: RevisionPuntoMejorar[]; // evaluación de los puntos a mejorar del plan anterior
  tareas: string;
  huboEntrenamiento: boolean;

  observaciones: string; // 11

  /** Cierre de consulta escrito en el Plan Nutricional de la consulta anterior
   *  (registrosAntropometria.resumenConsulta). Se prellena al crear la siguiente consulta. */
  cierreConsultaAnterior?: string;

  estado: "guardada" | "borrador";
  fechaCreacion: string;

  // ── Ficha de seguimiento (secciones 1, 2 y 13) ──
  /** Tipo de consulta: si no está, se deduce del número. */
  tipoConsulta?: TipoConsulta;
  /** Profesional responsable. */
  profesional?: string;
  /** Prioridades que se abordan durante el control (sección 2). */
  prioridades?: string[];
  prioridadOtra?: string;
  /** Próximo control (sección 13). */
  proximoControl?: {
    fechaTentativa?: string;
    tiempoEstimado?: string;
    indicaciones?: string[];
    indicacionOtra?: string;
  };
  /** Registros asociados a esta consulta (vinculación electiva). */
  vinculos?: VinculosConsulta;
}

export const nuevoObjetivo = (texto = ""): ObjetivoConsulta => ({
  id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
  texto,
});

export const nuevoRevisionObjetivo = (
  o: ObjetivoConsulta | { id?: string; texto?: string }
): RevisionObjetivo => ({
  id: o.id || nuevoObjetivo().id,
  texto: (o as any).texto || "",
  cumplido: false,
  comentario: "",
});

export const nuevoRevisionPunto = (punto: {
  id?: string;
  titulo?: string;
  descripcion?: string;
}): RevisionPuntoMejorar => ({
  id: punto.id || Date.now().toString() + Math.random().toString(36).slice(2, 8),
  titulo: punto.titulo || "",
  descripcion: punto.descripcion || "",
  cumplido: false,
  comentario: "",
});

export const consultaVacia = (
  pacienteId: string,
  numero: number,
  objetivosPrevios: ObjetivoConsulta[] = [],
  puntosMejorarPrevios: { titulo: string; descripcion: string }[] = []
): Consulta => ({
  id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
  pacienteId,
  numero,
  fecha: new Date().toISOString().slice(0, 10),
  modalidad: "Presencial",
  duracionMin: "",
  motivo: "",
  evaluacionUltima: "",
  adherencia: "",
  cambiosAlimentacion: "",
  actividadFisica: "",
  alimComidas: "",
  alimHorarios: "",
  alimPorciones: "",
  alimFrutas: "",
  alimVegetales: "",
  alimProteinas: "",
  hidratacion: {},
  afTipo: "",
  afFrecuencia: "",
  afDuracion: "",
  afIntensidad: "",
  suenoHoras: "",
  suenoCalidad: "",
  estres: "",
  sintomasGastro: "",
  otrosSintomas: "",
  cambiosClinicos: "",
  giEstado: "",
  sintomasGi: [],
  giBristol: "",
  giFrecuenciaEvacuatoria: "",
  giSangreMoco: "",
  medicamentos: "",
  suplementos: "",
  medCambios: "",
  supCambios: "",
  examenesFecha: "",
  examenesComentarios: "",
  examenesDisponibilidad: "no",
  examenesFilas: [],
  examenesHistorial: [],
  examenesPerfiles: [],
  examenesResultados: [],
  evaluacionNutricional: "",
  intervencionNutricional: "",
  modificacionesPlan: "",
  objetivos: [],
  revisionObjetivos: objetivosPrevios.map(nuevoRevisionObjetivo),
  revisionPuntosMejorar: puntosMejorarPrevios.map(nuevoRevisionPunto),
  tareas: "",
  huboEntrenamiento: false,
  observaciones: "",
  cierreConsultaAnterior: "",
  estado: "guardada",
  fechaCreacion: new Date().toISOString(),
  // Ficha de seguimiento (secciones 1, 2 y 13)
  tipoConsulta: numero === 1 ? "primera_valoracion" : "control_nutricional",
  profesional: "",
  prioridades: [],
  proximoControl: { fechaTentativa: "", tiempoEstimado: "", indicaciones: [] },
});

/** Normaliza una consulta cargada (compatibilidad con versiones previas). */
export function normalizarConsulta(c: any): Consulta {
  const objetivos: ObjetivoConsulta[] = Array.isArray(c?.objetivos)
    ? c.objetivos.map((o: any) =>
        typeof o === "string" ? nuevoObjetivo(o) : { id: o.id || nuevoObjetivo().id, texto: o.texto || "" }
      )
    : typeof c?.objetivos === "string" && c.objetivos.trim()
    ? [{ id: nuevoObjetivo().id, texto: c.objetivos }]
    : [];

  const revisionObjetivos: RevisionObjetivo[] = Array.isArray(c?.revisionObjetivos)
    ? c.revisionObjetivos.map((r: any) => ({
        id: r.id || nuevoObjetivo().id,
        texto: r.texto || "",
        cumplido: !!r.cumplido,
        comentario: r.comentario || "",
      }))
    : [];

  const revisionPuntosMejorar: RevisionPuntoMejorar[] = Array.isArray(
    c?.revisionPuntosMejorar
  )
    ? c.revisionPuntosMejorar.map((r: any) => ({
        id: r.id || nuevoRevisionPunto({}).id,
        titulo: r.titulo || "",
        descripcion: r.descripcion || "",
        cumplido: !!r.cumplido,
        comentario: r.comentario || "",
      }))
    : [];

  const sintomasGi: SintomaGi[] = Array.isArray(c?.sintomasGi)
    ? c.sintomasGi.map((s: any) => ({
        id: s.id || nuevoId(),
        nombre: s.nombre || "",
        custom: !!s.custom,
        frecuencia: s.frecuencia || "",
        duracion: s.duracion || "",
        intensidad: s.intensidad || "",
        desencadenantes: s.desencadenantes || "",
      }))
    : [];

  // ── Exámenes: migración al modelo de la Historia Clínica ──────────────────
  // Si ya existe el modelo nuevo se respeta; si no, se convierten los campos
  // antiguos (perfiles en checkboxes + filas simples) para no perder datos.
  const hoyISO = new Date().toISOString().split("T")[0];
  const mapearInterpretacion = (v?: string): ExamenBioquimico["interpretacion"] => {
    const t = (v || "").trim().toLowerCase();
    if (!t) return "";
    if (t === "normal" || t === "dentro de rango") return "normal";
    if (t === "alto" || t === "crítico alto" || t === "critico alto") return "alto";
    if (t === "bajo" || t === "crítico bajo" || t === "critico bajo") return "bajo";
    return "revision";
  };
  const examenesFilas: ExamenBioquimico[] = Array.isArray(c?.examenesFilas)
    ? c.examenesFilas.map((e: any) => ({ ...e, id: e.id || nuevoId() }))
    : Array.isArray(c?.examenesResultados)
    ? c.examenesResultados.map((e: any) => ({
        id: e.id || nuevoId(),
        parametro: e.prueba || "",
        resultado: e.resultado || "",
        unidad: e.unidad || "",
        interpretacion: mapearInterpretacion(e.interpretacion),
        fecha: c?.examenesFecha || hoyISO,
      }))
    : [];
  const examenesHistorial: GrupoExamenesHistorial[] = Array.isArray(
    c?.examenesHistorial
  )
    ? c.examenesHistorial
    : [];
  const examenesFicha: FichaExamenGeneral = c?.examenesFicha
    ? {
        ...c.examenesFicha,
        fecha: c.examenesFicha.fecha || c?.examenesFecha || hoyISO,
      }
    : {
        perfilId: "",
        perfilNombre: (c?.examenesPerfiles || []).join(", "),
        fecha: c?.examenesFecha || hoyISO,
        laboratorio: "",
        muestra: "",
        observaciones: "",
      };
  const examenesDisponibilidad: Consulta["examenesDisponibilidad"] =
    c?.examenesDisponibilidad ||
    (examenesFilas.length > 0 || examenesHistorial.length > 0 ? "si" : "no");

  return {
    ...consultaVacia(c?.pacienteId || "", c?.numero || 1),
    ...c,
    objetivos,
    revisionObjetivos,
    revisionPuntosMejorar,
    sintomasGi,
    examenesFilas,
    examenesHistorial,
    examenesFicha,
    examenesDisponibilidad,
    // Legacy: ya migrados arriba; se limpian para evitar duplicados.
    examenesResultados: [],
    examenesPerfiles: [],
    giEstado: (c?.giEstado as any) || "",
    giBristol: c?.giBristol || "",
    giFrecuenciaEvacuatoria: c?.giFrecuenciaEvacuatoria || "",
    giSangreMoco: c?.giSangreMoco || "",
    medCambios: c?.medCambios || "",
    supCambios: c?.supCambios || "",
    // Hidratación: consultas antiguas guardaban un string (ej: "1.5 a 2 L").
    hidratacion:
      typeof c?.hidratacion === "string"
        ? c.hidratacion
          ? { nota: c.hidratacion }
          : {}
        : c?.hidratacion || {},
    // Los campos "otrosSintomas" y "cambiosClinicos" se fusionaron en
    // "sintomasGastro" (un solo campo en el formulario); se concatenan aquí
    // para no perder datos guardados.
    sintomasGastro: [
      c?.sintomasGastro || "",
      c?.otrosSintomas || "",
      c?.cambiosClinicos || "",
    ]
      .filter((t) => t.trim() !== "")
      .join("\n"),
    otrosSintomas: "",
    cambiosClinicos: "",
  };
}
