/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import html2canvas from "html2canvas";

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

  const edadNum = parseInt(String(paciente?.edad || ""), 10);
  const esPedi = registrosPaciente.some((r: any) => r.esPediatrico === true) ||
    (!isNaN(edadNum) && edadNum < 20);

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
  // Alto útil por página (letter: 279 mm) dejando márgenes.
  const maxImgH = pageH - 28;
  let y = 15;

  // Captura robusta: html2canvas recorta el elemento si la página está
  // desplazada al momento de capturar; se hace scroll a 0,0 y se restaura.
  const capturar = async (el: HTMLElement, opts: any = {}) => {
    const prevX = window.scrollX;
    const prevY = window.scrollY;
    window.scrollTo(0, 0);
    try {
      return await html2canvas(el, {
        scale: 3,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
        ...opts,
      });
    } finally {
      window.scrollTo(prevX, prevY);
    }
  };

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

  if (esPedi && registrosPaciente.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(107, 0, 179);
    doc.text("Referencia e interpretación pediátrica", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    const actual: any = registrosPaciente[0];
    const referencia = actual.fuenteReferencia || "MINSAL Chile 2018 · OMS 2006/2007 · estándares LMS 0–19 años";
    const texto = [
      `Fuente: ${referencia}.`,
      `Indicador principal: ${actual.indicadorUsado || "No disponible"}.`,
      `Puntaje Z principal: ${actual.zScorePrincipal !== undefined ? actual.zScorePrincipal : "No disponible"} · Clasificación: ${actual.clasificacionZScore || "No disponible"}.${actual.registroDETexto ? ` Registro: ${actual.registroDETexto}.` : ""}`,
      `Talla/Edad: Z ${actual.zScoreTallaEdad !== undefined ? actual.zScoreTallaEdad : "No disponible"} · ${actual.clasificacionTalla || "No disponible"}.`,
      "El IMC mostrado en la tabla es el valor calculado en kg/m²; no representa por sí solo el puntaje Z.",
    ];
    for (const linea of texto) {
      const lineas = doc.splitTextToSize(linea, contentW);
      for (const parte of lineas) {
        if (y >= 260) { doc.addPage(); y = 18; }
        doc.text(parte, margin, y);
        y += 4;
      }
    }
    y += 4;
  }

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

  for (const chartsEl of chartsEls) {
      try {
        const canvas = await capturar(chartsEl);

        let imgW = contentW;
        let imgH = (canvas.height * imgW) / canvas.width;
        // Escalar imágenes demasiado altas para que no se salgan de la página.
        if (imgH > maxImgH) {
          imgW = (imgW * maxImgH) / imgH;
          imgH = maxImgH;
        }

        const imgData = canvas.toDataURL("image/jpeg", 0.92);
        if (y + imgH > pageH - margin && y > 20) {
          doc.addPage();
          y = 15;
        }

        doc.addImage(imgData, "JPEG", margin, y, imgW, imgH);
        y += imgH + 6;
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
    const ocultarInteractivos = (cloneCard: any) => {
      cloneCard.querySelectorAll("button").forEach((btn: any) => {
        btn.style.display = "none";
      });
      cloneCard.querySelectorAll('[class*="rounded-full"]').forEach((el: any) => {
        const t = (el.textContent || "").toLowerCase();
        if (t.includes("pediátrico")) el.style.display = "none";
      });
    };

    for (let i = 0; i < cards.length; i++) {
      doc.addPage();
      y = 15;
      const card = cards[i] as HTMLElement;
      const curvaEl = card.querySelector('[data-pdf-charts="true"]') as HTMLElement | null;

      // Parte 1: tarjeta sin sus curvas.
      try {
        const canvas = await capturar(card, {
          onclone: (clonedDoc: Document) => {
            const allCloneCards = clonedDoc.querySelectorAll('[data-eval-card="true"]');
            allCloneCards.forEach((cloneCard: any) => {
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
        let imgW = contentW;
        let imgH = (canvas.height * imgW) / canvas.width;
        if (imgH > maxImgH) {
          imgW = (imgW * maxImgH) / imgH;
          imgH = maxImgH;
        }

        doc.addImage(imgData, "JPEG", margin, y, imgW, imgH);
        y += imgH + 4;
      } catch (err) {
        console.error("Error al capturar evaluación:", err);
      }

      // Parte 2: curvas pediátricas en una página propia. Se escalan
      // uniformemente para que las 3–4 fichas quepan en una sola página
      // quedando legibles (piso de escala 0.5); si aun así no caben,
      // continúan en la página siguiente en vez de quedar diminutas.
      if (curvaEl) {
        try {
          const gridEl = curvaEl.querySelector(".grid") as HTMLElement | null;
          const fichas = gridEl ? (Array.from(gridEl.children) as HTMLElement[]) : [];
          const canvases: HTMLCanvasElement[] = [];
          for (const ficha of fichas) canvases.push(await capturar(ficha));

          if (canvases.length > 0) {
            doc.addPage();
            y = margin;

            doc.setFont("helvetica", "bold");
            doc.setFontSize(10);
            doc.setTextColor(107, 0, 179);
            doc.text("Curvas de crecimiento pediátricas", margin, y);
            y += 6;

            const altoNatural = (c: HTMLCanvasElement) => (c.height * contentW) / c.width;
            const alturas = canvases.map(altoNatural);
            const separacion = (canvases.length - 1) * 3;
            const sumaAlturas = alturas.reduce((a, b) => a + b, 0);
            const disponible = Math.max(60, pageH - margin - y - 4);
            const escala = Math.max(
              0.5,
              Math.min(1, (disponible - separacion) / sumaAlturas),
            );

            for (let i = 0; i < canvases.length; i++) {
              const h = alturas[i] * escala;
              if (y + h > pageH - margin && y > margin + 8) {
                doc.addPage();
                y = margin;
              }
              const imgData = canvases[i].toDataURL("image/jpeg", 0.92);
              const w = contentW * escala;
              const x = margin + (contentW - w) / 2;
              doc.addImage(imgData, "JPEG", x, y, w, h);
              y += h + 3 * escala;
            }
          }
        } catch (err) {
          console.error("Error al capturar curvas:", err);
        }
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
