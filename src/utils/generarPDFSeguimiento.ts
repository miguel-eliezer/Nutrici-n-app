/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export async function generarPDFSeguimiento(
  pacienteId: string | number,
  contenedorRef: HTMLElement | null,
) {
  if (!contenedorRef) return;

  try {
    const canvas = await html2canvas(contenedorRef, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
    });

    const imgWidth = 210; // A4 width in mm
    const pageHeight = 297;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    let heightLeft = imgHeight;

    const doc = new jsPDF("p", "mm", "a4");
    let position = 0;

    doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      doc.addPage();
      doc.addImage(canvas.toDataURL("image/png"), "PNG", 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
    const paciente = Array.isArray(historias)
      ? historias.find((p: any) => String(p.id) === String(pacienteId))
      : null;
    const nombre = paciente?.nombre || "paciente";

    const nombreArchivo = `Evolucion_${nombre.replace(/\s+/g, "_")}.pdf`;
    doc.save(nombreArchivo);
  } catch (e) {
    console.error("Error generando PDF de seguimiento:", e);
  }
}