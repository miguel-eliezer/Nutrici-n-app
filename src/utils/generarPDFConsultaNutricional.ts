/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import type { Consulta } from "views/admin/consultas/types";

const PAGE_BOTTOM = 260;
const MARGIN_BOTTOM = 25;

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

function verificarSalto(doc: jsPDF, y: number): number {
  if (y >= PAGE_BOTTOM) {
    doc.addPage();
    return 18;
  }
  return y;
}

function titulo(doc: jsPDF, y: number, texto: string): number {
  y = verificarSalto(doc, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(44, 95, 93);
  doc.text(texto, 14, y);
  y += 6;
  doc.setDrawColor(200, 210, 210);
  doc.line(14, y - 3, 196, y - 3);
  return y;
}

function campo(doc: jsPDF, y: number, etiqueta: string, texto: string): number {
  y = verificarSalto(doc, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.text(etiqueta, 14, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setTextColor(20, 20, 20);
  const lineas = doc.splitTextToSize(valor(texto), 182);
  for (const linea of lineas) {
    y = verificarSalto(doc, y);
    doc.text(linea, 14, y);
    y += 5;
  }
  return y + 3;
}

function subtitulo(doc: jsPDF, y: number, texto: string): number {
  y = verificarSalto(doc, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(80, 80, 80);
  doc.text(texto, 14, y);
  return y + 5;
}

function vinetas(doc: jsPDF, y: number, items: string[]): number {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(20, 20, 20);
  for (const item of items) {
    const lineas = doc.splitTextToSize("• " + valor(item), 178);
    for (const linea of lineas) {
      y = verificarSalto(doc, y);
      doc.text(linea, 16, y);
      y += 5;
    }
  }
  return y + 3;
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

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 18;

  // Encabezado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(44, 95, 93);
  doc.text("CONSULTA NUTRICIONAL", 14, y);
  y += 7;

  doc.setFontSize(11);
  doc.setTextColor(20, 20, 20);
  doc.text(limpiar(nombre), 14, y);
  if (cedula) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(cedula, 196, y, { align: "right" });
  }
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  const fechaTxt = consulta.fecha
    ? new Date(consulta.fecha + "T00:00:00").toLocaleDateString("es-ES")
    : "—";
  const etiqueta = consulta.numero === 1 ? "Evaluación inicial" : "Seguimiento";
  doc.text(
    `Consulta N.º ${consulta.numero} · ${etiqueta}  ·  Fecha: ${fechaTxt}  ·  Modalidad: ${valor(
      consulta.modalidad
    )}  ·  Duración: ${valor(consulta.duracionMin)} min`,
    14,
    y
  );
  y += 8;

  // 1
  y = titulo(doc, y, "1. Motivo de la consulta");
  y = campo(doc, y, "", consulta.motivo);
  // 2
  y = titulo(doc, y, "2. Evaluación desde la última consulta");
  y = campo(doc, y, "", consulta.evaluacionUltima);
  // 3
  y = titulo(doc, y, "3. Alimentación y hábitos de vida");
  y = campo(doc, y, "Adherencia al plan nutricional:", consulta.adherencia);
  y = campo(doc, y, "Cambios en la alimentación:", consulta.cambiosAlimentacion);
  y = campo(doc, y, "Actividad física:", consulta.actividadFisica);
  // 4
  y = titulo(doc, y, "4. Síntomas y afección clínica actual");
  y = campo(doc, y, "Síntomas gastrointestinales:", consulta.sintomasGastro);
  y = campo(doc, y, "Otros síntomas relevantes:", consulta.otrosSintomas);
  y = campo(doc, y, "Cambios clínicos / Diagnóstico:", consulta.cambiosClinicos);
  // 5
  y = titulo(doc, y, "5. Medicación y suplementación");
  y = campo(doc, y, "Medicamentos actuales:", consulta.medicamentos);
  y = campo(doc, y, "Suplementos:", consulta.suplementos);
  // 6
  y = titulo(doc, y, "6. Resultados de exámenes recientes");
  y = campo(doc, y, "Fecha de exámenes:", consulta.examenesFecha);
  y = campo(doc, y, "Comentarios:", consulta.examenesComentarios);
  // 7
  y = titulo(doc, y, "7. Evaluación nutricional");
  y = campo(doc, y, "", consulta.evaluacionNutricional);
  // 8
  y = titulo(doc, y, "8. Intervención nutricional");
  y = campo(doc, y, "", consulta.intervencionNutricional);
  // 9
  y = titulo(doc, y, "9. Modificaciones del plan nutricional");
  y = campo(doc, y, "", consulta.modificacionesPlan);
  // 10
  y = titulo(doc, y, "10. Objetivos y acuerdos");
  if (consulta.revisionObjetivos && consulta.revisionObjetivos.length > 0) {
    y = subtitulo(doc, y, "Revisión de objetivos de la consulta anterior:");
    y = vinetas(
      doc,
      y,
      consulta.revisionObjetivos.map((r) => {
        const estado = r.cumplido ? "Cumplido" : "No cumplido";
        return `${estado}: ${r.texto || "—"}${
          r.comentario ? ` — ${r.comentario}` : ""
        }`;
      })
    );
  }
  y = subtitulo(doc, y, "Objetivos para el siguiente período:");
  if (consulta.objetivos && consulta.objetivos.length > 0) {
    y = vinetas(doc, y, consulta.objetivos.map((o) => o.texto || "—"));
  } else {
    y = campo(doc, y, "", "");
  }
  y = campo(doc, y, "Tareas / acuerdos con el paciente:", consulta.tareas);
  y = campo(
    doc,
    y,
    "¿Hubo entrenamiento?",
    consulta.huboEntrenamiento ? "Sí" : "No"
  );
  // 11
  y = titulo(doc, y, "11. Observaciones");
  y = campo(doc, y, "", consulta.observaciones);

  const nombreArchivo = `Consulta_${consulta.numero}_${nombre.replace(
    /\s+/g,
    "_"
  )}_${consulta.fecha || new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
}
