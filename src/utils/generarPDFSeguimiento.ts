/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { edadAnios, edadTexto } from "utils/edadPaciente";

export async function generarPDFSeguimiento(
  pacienteId: string | number,
  evolucionElemento?: HTMLElement | null,
) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  if (!paciente) {
    alert("Paciente no encontrado.");
    return;
  }

  const nombre = paciente.nombre || "Paciente";
  const edad = edadTexto(paciente.fechaNacimiento, paciente.edad, "");
  const sexo = paciente.sexo === "masculino" ? "Masculino" : "Femenino";
  const edadNum = edadAnios(paciente.fechaNacimiento, paciente.edad);
  const esPedi = edadNum !== null && edadNum < 20;

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentW = pageW - 2 * margin;
  let y = 15;

  // Título
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(107, 0, 179);
  doc.text("EVOLUCIÓN DEL PACIENTE", pageW / 2, y, { align: "center" });
  y += 10;

  // Info del paciente
  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  doc.text(`Paciente: ${nombre}`, margin, y);
  doc.text(
    `${edad ? `${edad} · ` : ""}${sexo}${esPedi ? " · Pediátrico" : " · Adulto"}`,
    pageW - margin,
    y,
    { align: "right" },
  );
  y += 6;

  // Subtítulo
  doc.setFontSize(10);
  doc.setTextColor(100, 100, 100);
  doc.text("Resumen de su progreso y evolución clínica", pageW / 2, y, { align: "center" });
  y += 6;

  // Línea separadora
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  // Capturar el contenido de evolución
  if (evolucionElemento) {
    try {
      // Ocultar botones y textarea antes de capturar
      const canvas = await html2canvas(evolucionElemento, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        onclone: (clonedDoc) => {
          const container = clonedDoc.querySelector("[data-pdf-evolucion]");
          if (container) {
            container.querySelectorAll("button").forEach((btn: any) => {
              btn.style.display = "none";
            });
            // Ocultar textarea pero mostrar su contenido como texto plano
            container.querySelectorAll("textarea").forEach((ta: any) => {
              const texto = ta.value;
              if (texto && texto.trim()) {
                const p = clonedDoc.createElement("p");
                p.textContent = texto;
                p.style.cssText = "font-size:13px; color:#1e293b; line-height:1.5; white-space:pre-wrap; margin:0;";
                ta.parentNode.replaceChild(p, ta);
              } else {
                ta.style.display = "none";
              }
            });
            (container as HTMLElement).style.padding = "0";
          }
        },
      });

      const imgData = canvas.toDataURL("image/jpeg", 0.85);
      const imgW = contentW;
      const imgH = (canvas.height * imgW) / canvas.width;

      // Si la imagen es muy alta, dividir en páginas
      const maxHPerPage = pageH - y - margin - 10;
      if (imgH <= maxHPerPage) {
        doc.addImage(imgData, "JPEG", margin, y, imgW, imgH);
      } else {
        // Imagen muy alta: agregar como imagen completa en página nueva
        doc.addImage(imgData, "JPEG", margin, y, imgW, imgH);
        // Si se desborda, jsPDF no corta automáticamente; agregar páginas si es necesario
        const pagesNeeded = Math.ceil(imgH / maxHPerPage);
        for (let p = 1; p < pagesNeeded; p++) {
          doc.addPage();
          // Re-agregar la imagen desplazada
          doc.addImage(imgData, "JPEG", margin, y - p * maxHPerPage, imgW, imgH);
        }
      }
    } catch (err) {
      console.error("Error al capturar evolución:", err);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(10);
      doc.setTextColor(200, 0, 0);
      doc.text("Error al generar la captura visual.", margin, y);
    }
  }

  // Footer en la última página
  const lastPage = doc.getNumberOfPages();
  doc.setPage(lastPage);
  const footerY = pageH - 10;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Documento generado el ${new Date().toLocaleString("es-ES")} · Nutrición y Dietética - Camila Espinoza`,
    pageW / 2,
    footerY,
    { align: "center" },
  );

  const nombreArchivo = `Evolucion_${nombre.replace(/\s+/g, "_")}.pdf`;
  doc.save(nombreArchivo);
}
