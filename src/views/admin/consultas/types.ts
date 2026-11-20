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

  // 4. Síntomas y afección clínica actual
  sintomasGastro: string;
  otrosSintomas: string;
  cambiosClinicos: string;

  // 5. Medicación y suplementación
  medicamentos: string;
  suplementos: string;

  // 6. Resultados de exámenes recientes
  examenesFecha: string;
  examenesComentarios: string;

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
  sintomasGastro: "",
  otrosSintomas: "",
  cambiosClinicos: "",
  medicamentos: "",
  suplementos: "",
  examenesFecha: "",
  examenesComentarios: "",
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

  return {
    ...consultaVacia(c?.pacienteId || "", c?.numero || 1),
    ...c,
    objetivos,
    revisionObjetivos,
    revisionPuntosMejorar,
  };
}
