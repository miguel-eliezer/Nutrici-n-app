/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

interface RegistroResumen {
  id: string;
  fecha: string;
  peso: number | string;
  tricipital: number | string;
  bicipital: number | string;
  subescapular: number | string;
  suprailiaco: number | string;
  grasaCorporal: number;
  masaMagra: number;
}

function formatearFecha(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

function sumatoria(r: RegistroResumen): number {
  const t = parseFloat(String(r.tricipital)) || 0;
  const b = parseFloat(String(r.bicipital)) || 0;
  const s = parseFloat(String(r.subescapular)) || 0;
  const sp = parseFloat(String(r.suprailiaco)) || 0;
  return t + b + s + sp;
}

export async function generarPDFProgresoAntropometrico(
  pacienteId: string | number,
  graficoElemento?: HTMLElement | null,
  evaluacionesElemento?: HTMLElement | null,
) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
  const registrosPaciente: RegistroResumen[] = Array.isArray(registros)
    ? registros
        .filter((r: any) => String(r.pacienteId) === String(pacienteId))
        .sort((a: any, b: any) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime())
    : [];

  if (registrosPaciente.length === 0) {
    alert("No hay registros antropométricos para generar el PDF.");
    return;
  }

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - 2 * margin;
  let y = 15;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(107, 0, 179);
  doc.text("PROGRESO ANTROPOMÉTRICO", pageW / 2, y, { align: "center" });
  y += 8;

  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text(`Paciente: ${paciente?.nombre || "Desconocido"}`, margin, y);
  doc.text(
    `Fecha: ${new Date().toLocaleDateString("es-ES")}`,
    pageW - margin,
    y,
    { align: "right" },
  );
  y += 10;

  // Tabla 1: Evolución de composición corporal
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("Evolución de composición corporal", margin, y);
  y += 6;

  const tableBody = registrosPaciente.map((r) => [
    formatearFecha(r.fecha),
    `${r.peso}`,
    `${r.tricipital || "--"}`,
    `${r.subescapular || "--"}`,
    `${r.bicipital || "--"}`,
    `${r.suprailiaco || "--"}`,
    sumatoria(r).toFixed(1),
    `${(r.grasaCorporal || 0).toFixed(2)}`,
    `${((parseFloat(String(r.peso)) || 0) * ((r.grasaCorporal || 0) / 100)).toFixed(2)}`,
    `${(r.masaMagra || 0).toFixed(2)}`,
  ]);

  autoTable(doc, {
    startY: y,
    head: [[
      "Fecha", "Peso", "Tricipital", "Subescapular",
      "Bicipital", "Suprailiaco", "Sum. pliegues",
      "% Grasa", "Masa grasa", "Masa magra",
    ]],
    body: tableBody,
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2, halign: "center" },
    headStyles: { fillColor: [107, 0, 179], fontSize: 7 },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 6;

  // Capturar SOLO la última evaluación como imagen
  if (evaluacionesElemento) {
    const cards = evaluacionesElemento.querySelectorAll('[data-eval-card="true"]');
    if (cards.length > 0) {
      // Solo la última evaluación (más reciente)
      const card = cards[cards.length - 1] as HTMLElement;

      try {
        const canvas = await html2canvas(card, {
          scale: 3,
          useCORS: true,
          backgroundColor: "#ffffff",
          logging: false,
          onclone: (clonedDoc) => {
            // Procesar TODOS los cards en el clon
            const allCloneCards = clonedDoc.querySelectorAll('[data-eval-card="true"]');
            allCloneCards.forEach((cloneCard: any) => {
              // Ocultar TODOS los botones
              cloneCard.querySelectorAll("button").forEach((btn: any) => {
                btn.style.display = "none";
              });
              // Ocultar el badge pediátrico si existe
              cloneCard.querySelectorAll('[class*="rounded-full"]').forEach((el: any) => {
                const t = (el.textContent || "").toLowerCase();
                if (t.includes("pediátrico")) el.style.display = "none";
              });
              // Ocultar sección de Cierre de Consulta: buscar el div con border-t que contiene "Cierre de Consulta"
              cloneCard.querySelectorAll("h5").forEach((h5: any) => {
                if ((h5.textContent || "").toLowerCase().includes("cierre de consulta")) {
                  let el: any = h5;
                  for (let j = 0; j < 8; j++) {
                    el = el.parentElement;
                    if (!el) break;
                    if ((el.className || "").includes("border-t")) {
                      el.style.display = "none";
                      break;
                    }
                  }
                }
              });
              // También buscar en p, h4, div con el texto
              cloneCard.querySelectorAll("p, h4, h5, div").forEach((el: any) => {
                if (el.children.length > 0) return; // solo hojas, no contenedores
                const t = (el.textContent || "").toLowerCase();
                if (t.includes("resumen y material") || t.includes("resumen de la consulta")) {
                  let container: any = el.parentElement;
                  for (let j = 0; j < 6; j++) {
                    if (!container) break;
                    if ((container.className || "").includes("border-t")) {
                      container.style.display = "none";
                      break;
                    }
                    container = container.parentElement;
                  }
                }
              });
            });
          },
        });

        const imgData = canvas.toDataURL("image/png");
        const imgW = pageW - 10;
        const imgH = (canvas.height * imgW) / canvas.width;

        if (y + imgH > 260) {
          doc.addPage();
          y = 10;
        }

        doc.addImage(imgData, "PNG", 5, y, imgW, imgH);
        y += imgH + 6;
      } catch (err) {
        console.error("Error al capturar evaluación:", err);
      }
    }
  }

  // Capturar gráficas del DOM
  const chartsEl = graficoElemento ? graficoElemento.querySelector('[data-pdf-charts="true"]') as HTMLElement : null;
  if (chartsEl) {
    try {
      const canvas = await html2canvas(chartsEl, {
        scale: 4,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const imgData = canvas.toDataURL("image/png");
      const imgW = pageW - 10;
      const imgH = (canvas.height * imgW) / canvas.width;

      if (y + imgH > 260) {
        doc.addPage();
        y = 15;
      }

      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(107, 0, 179);
      doc.text("Gráficas de evolución", margin, y);
      y += 4;

      doc.addImage(imgData, "PNG", 5, y, imgW, imgH);
      y += imgH + 6;
    } catch (err) {
      console.error("Error al capturar gráficas:", err);
    }
  }

  y += 4;
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Documento generado el ${new Date().toLocaleString("es-ES")} por Nutrición y Dietética - Camila Espinoza`,
    pageW / 2,
    y,
    { align: "center" },
  );

  const nombre = (paciente?.nombre || "paciente").replace(/\s+/g, "_");
  const fecha = new Date().toISOString().slice(0, 10);
  doc.save(`Progreso_Antropometrico_${nombre}_${fecha}.pdf`);
}
