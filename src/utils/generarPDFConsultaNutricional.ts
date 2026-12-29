/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { resumirHidratacion, type Consulta } from "views/admin/consultas/types";

const MORADO: [number, number, number] = [107, 0, 179];
const GRIS: [number, number, number] = [60, 60, 60];
const NEGRO: [number, number, number] = [0, 0, 0];

const TITULO_PDF = "REGISTRO DE CONSULTA NUTRICIONAL";

function limpiar(str: string | undefined | null): string {
  if (!str) return "";
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&[a-zA-Z]+;/g, "")
    .replace(/[^\x20-\x7EáéíóúÁÉÍÓÚñÑüÜ]/g, "")
    .trim();
}

function valor(str: string | undefined | null): string {
  const v = limpiar(str);
  return v === "" ? "—" : v;
}

export async function generarPDFConsultaNutricional(
  pacienteId: string | number,
  consulta: Consulta
) {
  const historias = JSON.parse(
    localStorage.getItem("historiasClinicas") || "[]"
  );
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  const nombre = paciente?.nombre || "Paciente";
  const cedula = paciente?.cedula ? `C.I. ${paciente.cedula}` : "";
  const TIPOS: Record<string, string> = {
    primera_valoracion: "Primera valoración",
    control_nutricional: "Control nutricional",
    reevaluacion: "Reevaluación",
    consulta_extraordinaria: "Consulta extraordinaria",
  };
  const etiqueta = consulta.tipoConsulta
    ? TIPOS[consulta.tipoConsulta] || "Consulta"
    : consulta.numero === 1
    ? "Evaluación inicial"
    : "Seguimiento";
  const fechaTxt = consulta.fecha
    ? new Date(consulta.fecha + "T00:00:00").toLocaleDateString("es-ES")
    : "—";

  // Última antropometría del paciente (para el resumen de la sección 7)
  let antropo: any = null;
  try {
    const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
    if (Array.isArray(registros)) {
      const delPaciente = registros
        .filter((r: any) => String(r.pacienteId) === String(pacienteId))
        .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      antropo = delPaciente[0] || null;
    }
  } catch {
    /* ignore */
  }

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - 2 * margin;
  let y = 15;

  const verificarSalto = (): void => {
    if (y >= 260) {
      doc.addPage();
      y = 18;
    }
  };

  // Encabezado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...MORADO);
  doc.text(TITULO_PDF, pageW / 2, y, { align: "center" });
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...GRIS);
  doc.text("Nutricionista: Camila Espinoza", margin, y);
  doc.text(`Fecha: ${fechaTxt}`, pageW - margin, y, { align: "right" });
  y += 6;

  doc.setFontSize(9);
  doc.setTextColor(...NEGRO);
  const lineaPaciente = `${nombre}${cedula ? ` · ${cedula}` : ""} · Consulta N.º ${
    consulta.numero
  } · ${etiqueta}${
    consulta.modalidad ? ` · ${consulta.modalidad}` : ""
  }${consulta.duracionMin ? ` · ${consulta.duracionMin} min` : ""}${
    consulta.profesional ? ` · Prof. ${consulta.profesional}` : ""
  }`;
  doc.text(lineaPaciente, margin, y);
  y += 10;

  // Sección con título morado
  const titulo = (texto: string): void => {
    verificarSalto();
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...MORADO);
    doc.text(texto, margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...NEGRO);
  };

  // Párrafo con saltos de página
  const parrafo = (texto: string): void => {
    const lineas = doc.splitTextToSize(valor(texto), contentW);
    for (const linea of lineas) {
      verificarSalto();
      doc.text(linea, margin, y);
      y += 5;
    }
    y += 1;
  };

  // Línea etiqueta: valor
  const campo = (etiquetaTxt: string, texto: string): void => {
    const lineas = doc.splitTextToSize(
      `${etiquetaTxt} ${valor(texto)}`,
      contentW
    );
    for (const linea of lineas) {
      verificarSalto();
      doc.text(linea, margin, y);
      y += 5;
    }
  };

  const vinetas = (items: string[]): void => {
    for (const item of items) {
      const lineas = doc.splitTextToSize("• " + valor(item), contentW - 3);
      for (const linea of lineas) {
        verificarSalto();
        doc.text(linea, margin + 3, y);
        y += 5;
      }
    }
    y += 1;
  };

  // 1
  titulo("1. Datos de la consulta");
  campo("Modalidad:", consulta.modalidad);
  campo("Duración:", consulta.duracionMin ? `${consulta.duracionMin} min` : "");
  campo("Tipo de consulta:", etiqueta);
  campo("Profesional responsable:", consulta.profesional);
  y += 2;
  // 2
  titulo("2. Motivo y objetivos de la consulta");
  parrafo(consulta.motivo);
  const prioridades = (consulta.prioridades || []).map((p) =>
    p === "Otra" && consulta.prioridadOtra ? consulta.prioridadOtra : p
  );
  if (prioridades.length > 0) {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    doc.text("Prioridades de esta consulta:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    vinetas(prioridades);
  }
  // 3
  titulo("3. Evolución desde la última consulta");
  parrafo(consulta.evaluacionUltima);
  // 4
  titulo("4. Síntomas y tolerancia gastrointestinal");
  if (consulta.giEstado) {
    const labelEstado =
      consulta.giEstado === "sin_sintomas"
        ? "No presenta"
        : consulta.giEstado === "no_evaluado"
        ? "No evaluado"
        : "Sin cambios";
    campo("Estado general:", labelEstado);
  }
  if ((consulta.sintomasGi || []).length > 0) {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    doc.text("Síntomas seleccionados:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    vinetas(
      (consulta.sintomasGi || []).map((s) => {
        const partes = [s.nombre || "Otro"];
        if (s.frecuencia) partes.push(`Frecuencia: ${s.frecuencia}`);
        if (s.duracion) partes.push(`Duración: ${s.duracion}`);
        if (s.intensidad) partes.push(`Intensidad: ${s.intensidad}`);
        if (s.desencadenantes) partes.push(`Desencadenantes: ${s.desencadenantes}`);
        return partes.join(" | ");
      })
    );
  }
  if (consulta.giBristol) campo("Escala de Bristol:", `Tipo ${consulta.giBristol}`);
  if (consulta.giFrecuenciaEvacuatoria) campo("Frecuencia evacuatoria:", consulta.giFrecuenciaEvacuatoria);
  if (consulta.giSangreMoco) campo("Sangre o moco en heces:", consulta.giSangreMoco);
  campo("Descripción adicional / otros hallazgos:", consulta.sintomasGastro);
  if (consulta.otrosSintomas) campo("Otros síntomas relevantes:", consulta.otrosSintomas);
  // Compatibilidad: los datos viejos de "cambiosClinicos" se migraron a
  // sintomasGastro; solo se imprime si queda algo sin migrar.
  if (consulta.cambiosClinicos) campo("Cambios clínicos / Diagnóstico:", consulta.cambiosClinicos);
  y += 2;
  // 5
  titulo("5. Alimentación y nutrición");
  campo("Adherencia al plan nutricional:", consulta.adherencia);
  campo("Número de comidas:", consulta.alimComidas);
  campo("Regularidad de horarios:", consulta.alimHorarios);
  campo("Cumplimiento de porciones:", consulta.alimPorciones);
  campo("Frutas (al día):", consulta.alimFrutas);
  campo("Vegetales (al día):", consulta.alimVegetales);
  campo("Proteínas (al día):", consulta.alimProteinas);
  campo("Hidratación diaria:", resumirHidratacion(consulta.hidratacion));
  campo("Cambios en la alimentación:", consulta.cambiosAlimentacion);
  y += 2;
  // 6
  titulo("6. Actividad física, descanso y estrés");
  const afPartes = [
    consulta.afTipo ? `Tipo: ${consulta.afTipo}` : "",
    consulta.afFrecuencia ? `Frecuencia: ${consulta.afFrecuencia}` : "",
    consulta.afDuracion ? `Duración: ${consulta.afDuracion}` : "",
    consulta.afIntensidad ? `Intensidad: ${consulta.afIntensidad}` : "",
  ].filter(Boolean);
  campo("Actividad física:", afPartes.join(" | "));
  campo("Horas de sueño:", consulta.suenoHoras ? `${consulta.suenoHoras} h` : "");
  campo("Calidad de sueño:", consulta.suenoCalidad);
  campo("Estrés:", consulta.estres);
  campo("Otros hábitos relevantes:", consulta.actividadFisica);
  y += 2;
  // 6
  titulo("7. Medicación y suplementación");
  campo("Medicamentos actuales:", consulta.medicamentos);
  campo("Cambios:", consulta.medCambios);
  campo("Suplementos actuales:", consulta.suplementos);
  campo("Cambios:", consulta.supCambios);
  y += 2;
  // 7
  titulo("8. Evaluación antropométrica");
  if (antropo) {
    campo(
      "Fecha:",
      antropo.fecha
        ? new Date(antropo.fecha).toLocaleDateString("es-ES")
        : ""
    );
    campo("Peso:", antropo.peso ? `${antropo.peso} kg` : "");
    campo("Talla:", antropo.talla ? `${antropo.talla} cm` : "");
    campo("IMC:", antropo.imc ? Number(antropo.imc).toFixed(1) : "");
    campo("Cintura:", antropo.cintura ? `${antropo.cintura} cm` : "");
    campo(
      "Grasa corporal:",
      antropo.grasaCorporal ? `${Number(antropo.grasaCorporal).toFixed(1)} %` : ""
    );
    campo(
      "Peso ideal:",
      antropo.pesoIdealPromedio ? `${Number(antropo.pesoIdealPromedio).toFixed(1)} kg` : ""
    );
  } else {
    parrafo("Sin evaluación antropométrica registrada.");
  }
  y += 2;
  // 9
  titulo("9. Resultados bioquímicos y clínicos");
  const fichaEx = consulta.examenesFicha;
  const fechaEx = fichaEx?.fecha || consulta.examenesFecha || "";
  campo(
    "Fecha de exámenes:",
    fechaEx ? new Date(fechaEx + "T00:00:00").toLocaleDateString("es-ES") : ""
  );
  const perfilEx =
    fichaEx?.perfilNombre || (consulta.examenesPerfiles || []).join(", ");
  if (perfilEx) campo("Perfil:", perfilEx);
  if (fichaEx?.laboratorio) campo("Laboratorio:", fichaEx.laboratorio);
  if (fichaEx?.muestra) campo("Muestra:", fichaEx.muestra);

  const etiquetaInterpEx = (v?: string): string =>
    v === "normal"
      ? "Normal"
      : v === "alto"
      ? "Alto"
      : v === "bajo"
      ? "Bajo"
      : v === "revision"
      ? "Revisión profesional"
      : v || "";

  const imprimirFilasEx = (filas: any[]): void => {
    if (filas.length === 0) return;
    vinetas(
      filas.map((e) => {
        const partes = [e.parametro || e.prueba || "Parámetro"];
        if (e.resultado) partes.push(e.resultado);
        if (e.unidad) partes.push(e.unidad);
        if (e.referencia) partes.push(`Ref: ${e.referencia}`);
        const interp = etiquetaInterpEx(e.interpretacion);
        if (interp) partes.push(`Interpretación: ${interp}`);
        return partes.join(" | ");
      })
    );
  };

  const gruposEx = consulta.examenesHistorial || [];
  gruposEx.forEach((g) => {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    doc.text(
      `${g.perfilNombre || "Examen de laboratorio"}${
        g.fecha ? ` — ${new Date(g.fecha + "T00:00:00").toLocaleDateString("es-ES")}` : ""
      }`,
      margin,
      y
    );
    y += 5;
    doc.setFont("helvetica", "normal");
    imprimirFilasEx(g.examenes || []);
  });
  const borradorEx = consulta.examenesFilas || [];
  if (borradorEx.length > 0) {
    if (gruposEx.length > 0) {
      doc.setFont("helvetica", "bold");
      verificarSalto();
      doc.text("Últimos resultados:", margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
    }
    imprimirFilasEx(borradorEx);
  }
  // Compatibilidad con consultas antiguas sin migrar.
  if (gruposEx.length === 0 && borradorEx.length === 0) {
    imprimirFilasEx(consulta.examenesResultados || []);
  }
  campo("Comentarios:", consulta.examenesComentarios);
  y += 2;
  // 9
  titulo("10. Evaluación nutricional");
  parrafo(consulta.evaluacionNutricional);
  // 10
  titulo("11. Intervención nutricional");
  parrafo(consulta.intervencionNutricional);
  // 11
  titulo("12. Modificaciones del plan nutricional");
  parrafo(consulta.modificacionesPlan);
  // 12
  titulo("13. Objetivos para la próxima consulta");
  if (consulta.revisionObjetivos && consulta.revisionObjetivos.length > 0) {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    doc.text("Revisión de objetivos de la consulta anterior:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    vinetas(
      consulta.revisionObjetivos.map((r) => {
        const estado = r.cumplido ? "[Cumplido]" : "[No cumplido]";
        return `${estado} ${r.texto || "—"}${
          r.comentario ? ` — ${r.comentario}` : ""
        }`;
      })
    );
  }
  if (consulta.revisionPuntosMejorar && consulta.revisionPuntosMejorar.length > 0) {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    const total = consulta.revisionPuntosMejorar.length;
    const cumplidos = consulta.revisionPuntosMejorar.filter((p) => p.cumplido).length;
    const pct = total > 0 ? Math.round((cumplidos / total) * 100) : 0;
    doc.text(`Revisión de puntos a mejorar del plan anterior (${cumplidos}/${total} = ${pct}%):`, margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    vinetas(
      consulta.revisionPuntosMejorar.map((r) => {
        const estado = r.cumplido ? "[Cumplido]" : "[No cumplido]";
        const texto = r.titulo ? `${r.titulo}${r.descripcion ? ` — ${r.descripcion}` : ""}` : "—";
        return `${estado} ${texto}${
          r.comentario ? ` — ${r.comentario}` : ""
        }`;
      })
    );
  }
  doc.setFont("helvetica", "bold");
  verificarSalto();
  doc.text("Objetivos para el siguiente período:", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  if (consulta.objetivos && consulta.objetivos.length > 0) {
    vinetas(consulta.objetivos.map((o) => o.texto || "—"));
  } else {
    y += 1;
  }
  campo("Tareas / acuerdos con el paciente:", consulta.tareas);
  campo("¿Hubo entrenamiento?", consulta.huboEntrenamiento ? "Sí" : "No");
  y += 2;
  // 13
  titulo("14. Próximo control");
  campo(
    "Fecha tentativa:",
    consulta.proximoControl?.fechaTentativa
      ? new Date(consulta.proximoControl.fechaTentativa + "T00:00:00").toLocaleDateString("es-ES")
      : ""
  );
  campo("Tiempo estimado:", consulta.proximoControl?.tiempoEstimado);
  const indicaciones = (consulta.proximoControl?.indicaciones || []).map((i) =>
    i === "Otra" && consulta.proximoControl?.indicacionOtra
      ? consulta.proximoControl.indicacionOtra
      : i
  );
  if (indicaciones.length > 0) {
    doc.setFont("helvetica", "bold");
    verificarSalto();
    doc.text("Indicaciones previas:", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    vinetas(indicaciones);
  }
  y += 2;
  // 14
  titulo("15. Observaciones");
  parrafo(consulta.observaciones);

  // Registros asociados (vinculación electiva)
  const vinc = consulta.vinculos || {};
  const buscarFecha = (clave: string, regId?: string): string => {
    if (!regId) return "";
    try {
      const raw = localStorage.getItem(clave);
      const arr = raw ? JSON.parse(raw) : [];
      const r = Array.isArray(arr)
        ? arr.find((x: any) => String(x.id) === String(regId))
        : null;
      return r?.fecha || "";
    } catch {
      return "";
    }
  };
  const registrosAsociados: string[] = [];
  if (vinc.antropometriaId) {
    const f = buscarFecha("registrosAntropometria", vinc.antropometriaId);
    registrosAsociados.push(
      `Antropometría${f ? ` — ${new Date(f).toLocaleDateString("es-ES")}` : ""}`
    );
  }
  if (vinc.anamnesisId || vinc.anamnesisFecha) {
    const f = vinc.anamnesisFecha || buscarFecha("anamnesisAlimentariaHistorial_" + pacienteId, vinc.anamnesisId);
    registrosAsociados.push(
      `Anamnesis alimentaria${f ? ` — ${new Date(f).toLocaleDateString("es-ES")}` : ""}`
    );
  }
  if (vinc.planId || vinc.planFecha) {
    const f = vinc.planFecha || buscarFecha("planesNutricionales_" + pacienteId, vinc.planId);
    registrosAsociados.push(
      `Plan nutricional${f ? ` — ${new Date(f).toLocaleDateString("es-ES")}` : ""}`
    );
  }
  if (registrosAsociados.length > 0) {
    titulo("Registros asociados a la consulta");
    vinetas(registrosAsociados);
  }

  const nombreArchivo = `Consulta_${consulta.numero}_${nombre.replace(
    /\s+/g,
    "_"
  )}_${consulta.fecha || new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
}
