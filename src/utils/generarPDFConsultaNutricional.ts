/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import type { Consulta } from "views/admin/consultas/types";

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
  const etiqueta = consulta.numero === 1 ? "Evaluación inicial" : "Seguimiento";
  const fechaTxt = consulta.fecha
    ? new Date(consulta.fecha + "T00:00:00").toLocaleDateString("es-ES")
    : "—";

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
  }${consulta.duracionMin ? ` · ${consulta.duracionMin} min` : ""}`;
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
  titulo("1. Motivo de la consulta");
  parrafo(consulta.motivo);
  // 2
  titulo("2. Evaluación desde la última consulta");
  parrafo(consulta.evaluacionUltima);
  // 3
  titulo("3. Alimentación y hábitos de vida");
  campo("Adherencia al plan nutricional:", consulta.adherencia);
  campo("Cambios en la alimentación:", consulta.cambiosAlimentacion);
  campo("Actividad física:", consulta.actividadFisica);
  y += 2;
  // 4
  titulo("4. Síntomas y afección clínica actual");
  campo("Síntomas gastrointestinales:", consulta.sintomasGastro);
  campo("Otros síntomas relevantes:", consulta.otrosSintomas);
  campo("Cambios clínicos / Diagnóstico:", consulta.cambiosClinicos);
  y += 2;
  // 5
  titulo("5. Medicación y suplementación");
  campo("Medicamentos actuales:", consulta.medicamentos);
  campo("Suplementos:", consulta.suplementos);
  y += 2;
  // 6
  titulo("6. Resultados de exámenes recientes");
  campo(
    "Fecha de exámenes:",
    consulta.examenesFecha
      ? new Date(consulta.examenesFecha + "T00:00:00").toLocaleDateString("es-ES")
      : ""
  );
  campo("Comentarios:", consulta.examenesComentarios);
  y += 2;
  // 7
  titulo("7. Evaluación nutricional");
  parrafo(consulta.evaluacionNutricional);
  // 8
  titulo("8. Intervención nutricional");
  parrafo(consulta.intervencionNutricional);
  // 9
  titulo("9. Modificaciones del plan nutricional");
  parrafo(consulta.modificacionesPlan);
  // 10
  titulo("10. Objetivos y acuerdos");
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
  // 11
  titulo("11. Observaciones");
  parrafo(consulta.observaciones);

  const nombreArchivo = `Consulta_${consulta.numero}_${nombre.replace(
    /\s+/g,
    "_"
  )}_${consulta.fecha || new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
}
