/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { aFechaLocal, fechaValida } from "utils/fechas";
import html2canvas from "html2canvas";
import { edadAnios } from "utils/edadPaciente";

interface RegistroResumen {
  id: string;
  fecha: string;
  peso: number | string;
  talla?: number | string;
  edad?: number | string;
  edadMeses?: number;
  imc?: number;
  indicadorUsado?: string;
  zScorePrincipal?: number;
  clasificacionZScore?: string;
  registroDETexto?: string;
  zScoreTallaEdad?: number;
  clasificacionTalla?: string;
  fuenteReferencia?: string;
  esPediatrico?: boolean;
  cintura?: number | string;
  tricipital: number | string;
  bicipital: number | string;
  subescapular: number | string;
  suprailiaco: number | string;
  grasaCorporal: number;
  masaMagra: number;
}

function formatearFecha(iso: string): string {
  try {
    const fecha = aFechaLocal(iso);
    if (!fechaValida(fecha)) return iso;
    return fecha.toLocaleDateString("es-ES", {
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

// Captura robusta compartida: html2canvas recorta el elemento si la página
// está desplazada al momento de capturar; se hace scroll a 0,0 y se restaura.
async function capturarElemento(el: HTMLElement, opts: any = {}) {
  const prevX = window.scrollX;
  const prevY = window.scrollY;
  window.scrollTo(0, 0);
  try {
    return await html2canvas(el, {
      // Escala 2 (no 3): con muchas evaluaciones pediátricas la generación
      // tardaba demasiado y congelaba la app; 2 sigue saliendo nítido.
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      ...opts,
    });
  } finally {
    window.scrollTo(prevX, prevY);
  }
}

// Oculta botones y pastillas interactivas para la captura.
function ocultarInteractivos(cloneCard: any) {
  cloneCard.querySelectorAll("button").forEach((btn: any) => {
    btn.style.display = "none";
  });
  cloneCard.querySelectorAll('[class*="rounded-full"]').forEach((el: any) => {
    const t = (el.textContent || "").toLowerCase();
    if (t.includes("pediátrico")) el.style.display = "none";
  });
}

// Captura la tarjeta de una evaluación (sin curvas) y la imprime centrada con
// márgenes de 8 mm, ocupando ligeramente más ancho que el resto del contenido.
async function agregarTarjetaEvaluacion(
  doc: jsPDF,
  card: HTMLElement,
  pageW: number,
  pageH: number,
  y: number,
): Promise<number> {
  try {
    const canvas = await capturarElemento(card, {
      onclone: (clonedDoc: Document) => {
        clonedDoc.querySelectorAll('[data-eval-card="true"]').forEach((cloneCard: any) => {
          ocultarInteractivos(cloneCard);
          cloneCard
            .querySelectorAll('[data-pdf-charts="true"]')
            .forEach((el: any) => {
              el.style.display = "none";
            });
        });
      },
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.92);
    const anchoImg = pageW - 16;
    const maxImgH = pageH - 28;
    let imgW = anchoImg;
    let imgH = (canvas.height * imgW) / canvas.width;
    if (imgH > maxImgH) {
      imgW = (imgW * maxImgH) / imgH;
      imgH = maxImgH;
    }

    doc.addImage(imgData, "JPEG", (pageW - imgW) / 2, y, imgW, imgH);
    return y + imgH + 4;
  } catch (err) {
    console.error("Error al capturar evaluación:", err);
    return y;
  }
}

// Curvas pediátricas en una página propia. Se capturan en UNA sola imagen
// (forzando una columna en el clon) para reducir el costo de html2canvas, y
// se escalan para que queden legibles y quepan en la página.
async function agregarPaginaCurvas(
  doc: jsPDF,
  curvaEl: HTMLElement,
  pageH: number,
  contentW: number,
  margin: number,
): Promise<number> {
  try {
    const canvas = await capturarElemento(curvaEl, {
      onclone: (clonedDoc: Document) => {
        clonedDoc.querySelectorAll('[data-eval-card="true"]').forEach((cloneCard: any) => {
          ocultarInteractivos(cloneCard);
        });
        clonedDoc
          .querySelectorAll('[data-pdf-charts="true"] .grid')
          .forEach((g: any) => {
            g.style.display = "block";
            g.style.gridTemplateColumns = "1fr";
            g.style.gap = "0";
          });
      },
    });

    if (canvas.height > 0) {
      doc.addPage();
      let y = margin;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(107, 0, 179);
      doc.text("Curvas de crecimiento pediátricas", margin, y);
      y += 6;

      const disponible = Math.max(60, pageH - margin - y - 4);
      const altoNatural = (canvas.height * contentW) / canvas.width;
      const escala = Math.max(0.5, Math.min(1, disponible / altoNatural));
      const h = altoNatural * escala;

      if (y + h > pageH - margin && y > margin + 8) {
        doc.addPage();
        y = margin;
      }

      const imgData = canvas.toDataURL("image/jpeg", 0.92);
      const w = contentW * escala;
      const x = margin + (contentW - w) / 2;
      doc.addImage(imgData, "JPEG", x, y, w, h);
      return y + h + 4;
    }
  } catch (err) {
    console.error("Error al capturar curvas:", err);
  }
  return 0;
}

export async function generarPDFProgresoAntropometrico(
  pacienteId: string | number,
  graficoElemento?: HTMLElement | null,
  evaluacionesElemento?: HTMLElement | null,
) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");  const paciente = Array.isArray(historias)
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

  const edadNum = edadAnios(paciente?.fechaNacimiento, paciente?.edad);
  const esPedi = registrosPaciente.some((r: any) => r.esPediatrico === true) ||
    (edadNum !== null && edadNum < 20);

  // Un pediátrico con composición corporal se trata como adulto
  const tieneComposicion = registrosPaciente.some(
    (r: any) => r.plieguesCalculados || (r.grasaCorporal || 0) > 0
  );
  const usarVistaComposicion = !esPedi || tieneComposicion;

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - 2 * margin;
  let y = 15;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(107, 0, 179);
  doc.text("EVOLUCIÓN ANTROPOMÉTRICA", pageW / 2, y, { align: "center" });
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
  doc.text(usarVistaComposicion ? "Evolución de composición corporal" : "Evolución antropométrica", margin, y);
  y += 6;

  let tableHead: string[][];
  let tableBody: string[][];

  if (esPedi) {
    tableHead = [[
      "Fecha", "Edad", "Peso (kg)", "Talla (cm)", "IMC (kg/m²)",
      "Indicador / Z", "Talla/Edad Z", "Clasificación",
    ]];
    tableBody = registrosPaciente.map((r: any) => [
      formatearFecha(r.fecha),
      r.edadMeses !== undefined
        ? `${Math.floor(Number(r.edadMeses) / 12)} a ${Number(r.edadMeses) % 12} m`
        : `${r.edad || "--"}`,
      `${r.peso ?? "--"}`,
      `${r.talla || "--"}`,
      r.imc ? `${Number(r.imc).toFixed(2)}` : "--",
      r.zScorePrincipal !== undefined
        ? `${r.indicadorUsado || "Z"}: ${Number(r.zScorePrincipal).toFixed(2)}`
        : "--",
      r.zScoreTallaEdad !== undefined ? `${Number(r.zScoreTallaEdad).toFixed(2)}` : "--",
      r.clasificacionZScore || "--",
    ]);
  } else if (!usarVistaComposicion) {
    tableHead = [["Fecha", "Peso (kg)", "Talla (cm)", "Cintura (cm)"]];
    tableBody = registrosPaciente.map((r: any) => [
      formatearFecha(r.fecha),
      `${r.peso}`,
      `${r.talla || "--"}`,
      `${r.cintura || "--"}`,
    ]);
  } else {
    tableHead = [[
      "Fecha", "Peso (kg)", "Talla (cm)", "Tricipital", "Subescapular",
      "Bicipital", "Suprailiaco", "Sum. pliegues",
      "% Grasa", "Masa grasa", "Masa magra",
    ]];
    tableBody = registrosPaciente.map((r) => [
      formatearFecha(r.fecha),
      `${r.peso}`,
      `${r.talla || "--"}`,
      `${r.tricipital || "--"}`,
      `${r.subescapular || "--"}`,
      `${r.bicipital || "--"}`,
      `${r.suprailiaco || "--"}`,
      sumatoria(r).toFixed(1),
      `${(r.grasaCorporal || 0).toFixed(2)}`,
      `${((parseFloat(String(r.peso)) || 0) * ((r.grasaCorporal || 0) / 100)).toFixed(2)}`,
      `${(r.masaMagra || 0).toFixed(2)}`,
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: tableHead,
    body: tableBody,
    theme: "grid",
    styles: { fontSize: 7, cellPadding: 2, halign: "center" },
    headStyles: { fillColor: [107, 0, 179], fontSize: 7 },
    margin: { left: margin, right: margin },
  });

  y = (doc as any).lastAutoTable.finalY + 6;

  // Capturar TODAS las gráficas del DOM (puede haber 1 o 2 bloques)
  const chartsEls = graficoElemento
    ? (Array.from(
        graficoElemento.querySelectorAll('[data-pdf-charts="true"]')
      ) as HTMLElement[])
    : [];

  if (chartsEls.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("Gráficas de evolución", margin, y);
    y += 4;

  // Las gráficas se ajustan al espacio que queda en la misma hoja (no se
  // mandan a una página aparte). Si hay varios bloques, se reparten el alto.
  const espacioGraficas = Math.max(
    30,
    pageH - margin - y - (evaluacionesElemento ? 0 : 4)
  );
  const altoPorBloque =
    chartsEls.length > 0
      ? Math.max(24, espacioGraficas / chartsEls.length)
      : espacioGraficas;

  for (const chartsEl of chartsEls) {
      try {
        const canvas = await capturarElemento(chartsEl);

        let imgW = contentW;
        let imgH = (canvas.height * imgW) / canvas.width;
        // Ajustar al alto disponible para que quepa en la misma hoja.
        const altoMax = Math.max(20, altoPorBloque - 4);
        if (imgH > altoMax) {
          imgW = (imgW * altoMax) / imgH;
          imgH = altoMax;
        }

        const imgData = canvas.toDataURL("image/jpeg", 0.92);
        doc.addImage(imgData, "JPEG", (pageW - imgW) / 2, y, imgW, imgH);
        y += imgH + 4;
      } catch (err) {
        console.error("Error al capturar gráficas:", err);
      }
    }
  }

  // Evaluaciones antropométricas: cada una en su propia página, capturada en
  // dos partes (tarjetas y curvas) para que el contenido salga al doble de
  // tamaño que si se escalara la tarjeta completa.
  if (evaluacionesElemento) {
    const cards = evaluacionesElemento.querySelectorAll('[data-eval-card="true"]');

    for (let i = 0; i < cards.length; i++) {
      doc.addPage();
      y = 15;
      const card = cards[i] as HTMLElement;
      const curvaEl = card.querySelector('[data-pdf-charts="true"]') as HTMLElement | null;

      // Parte 1: tarjeta sin sus curvas.
      y = await agregarTarjetaEvaluacion(doc, card, pageW, pageH, y);

      // Parte 2: curvas pediátricas en una página propia.
      if (curvaEl) {
        y = await agregarPaginaCurvas(doc, curvaEl, pageH, contentW, margin);
      }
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
  doc.save(`Evolucion_antropometrica_${nombre}_${fecha}.pdf`);
}

/** Imprime individualmente UNA evaluación antropométrica (por fecha), con sus
 *  curvas pediátricas si corresponde. `tarjetaEl` es la tarjeta de la
 *  evaluación en el DOM ([data-eval-card="true"]). */
export async function generarPDFEvaluacionIndividual(
  pacienteId: string | number,
  registroId: string,
  tarjetaEl?: HTMLElement | null,
) {
  if (!tarjetaEl) {
    alert("No se encontró la evaluación a imprimir.");
    return;
  }

  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
  const registro: any = Array.isArray(registros)
    ? registros.find((r: any) => String(r.id) === String(registroId))
    : undefined;

  if (!registro) {
    alert("No se encontró el registro antropométrico a imprimir.");
    return;
  }

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentW = pageW - 2 * margin;
  let y = 15;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(107, 0, 179);
  doc.text("EVALUACIÓN ANTROPOMÉTRICA", pageW / 2, y, { align: "center" });
  y += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text(`Paciente: ${paciente?.nombre || "Desconocido"}`, margin, y);
  doc.text(`Fecha: ${formatearFecha(registro.fecha)}`, pageW - margin, y, {
    align: "right",
  });
  y += 10;

  // Tarjeta de la evaluación (botones ocultos, curvas en página aparte).
  await agregarTarjetaEvaluacion(doc, tarjetaEl, pageW, pageH, y);

  const curvaEl = tarjetaEl.querySelector('[data-pdf-charts="true"]') as HTMLElement | null;
  if (curvaEl) {
    await agregarPaginaCurvas(doc, curvaEl, pageH, contentW, margin);
  }

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Documento generado el ${new Date().toLocaleString("es-ES")} por Nutrición y Dietética - Camila Espinoza`,
    pageW / 2,
    pageH - 10,
    { align: "center" },
  );

  const nombre = (paciente?.nombre || "paciente").replace(/\s+/g, "_");
  const fechaIso = registro.fecha ? new Date(registro.fecha) : new Date();
  const fechaTxt = fechaIso.toISOString().slice(0, 10);
  const horaTxt = fechaIso.toTimeString().slice(0, 5).replace(":", "");
  doc.save(`Evaluacion_antropometrica_${nombre}_${fechaTxt}_${horaTxt}.pdf`);
}
