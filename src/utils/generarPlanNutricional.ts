/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { toPng } from "html-to-image";

function formatearFecha(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  } catch {
    return iso;
  }
}

function fmtEs(valor: string | number | undefined, decimales = 1): string {
  if (valor === undefined || valor === null || valor === "") return "—";
  const num =
    typeof valor === "string"
      ? parseFloat(valor.replace(/,/g, "."))
      : Number(valor);
  if (Number.isNaN(num)) return String(valor);
  return num.toLocaleString("es-ES", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

function num(valor: string | number | undefined): number | null {
  if (valor === undefined || valor === null || valor === "") return null;
  const n =
    typeof valor === "string"
      ? parseFloat(valor.replace(/,/g, "."))
      : Number(valor);
  return Number.isNaN(n) ? null : n;
}

function esperarImagenes(container: HTMLElement): Promise<void> {
  const imgs = Array.from(container.querySelectorAll("img"));
  if (imgs.length === 0) return Promise.resolve();
  return Promise.all(
    imgs.map(
      (img) =>
        new Promise<void>((resolve) => {
          if ((img as HTMLImageElement).complete) {
            resolve();
            return;
          }
          img.addEventListener("load", () => resolve(), { once: true });
          img.addEventListener("error", () => resolve(), { once: true });
        })
    )
  ).then(() => undefined);
}

function getPageDims(page: HTMLElement): { pxW: number; pxH: number } | null {
  const style = page.getAttribute("style") || "";
  const widthMatch = style.match(/width:\s*([\d.]+)px/);
  const heightMatch = style.match(/height:\s*([\d.]+)px/);
  if (!widthMatch || !heightMatch) return null;
  return {
    pxW: parseFloat(widthMatch[1]),
    pxH: parseFloat(heightMatch[1]),
  };
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Índices (0-based) de las páginas que necesitan datos dinámicos.
// 0 = portada (nombre + fechas)
// 2 = estado antropométrico
// 7, 13, 15 = encabezados con nombre del paciente
const DYNAMIC_PAGES = [0, 2, 7, 13, 15];
const TOTAL_PAGES = 16;

export async function generarPlanNutricional(pacienteId: string) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;
  if (!paciente) {
    alert("Paciente no encontrado.");
    return;
  }

  const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
  const r = Array.isArray(registros)
    ? registros.find((x: any) => String(x.pacienteId) === String(pacienteId))
    : undefined;

  // Datos dinámicos
  const nombre = (paciente.nombre || "PACIENTE").toUpperCase();
  const fechaConsulta = r?.fecha ? formatearFecha(r.fecha) : "—/—/—";
  const fechaProxima = paciente.proximaConsulta
    ? formatearFecha(paciente.proximaConsulta)
    : "—/—/—";

  const sexo = paciente.sexo === "femenino" ? "femenino" : "masculino";
  const edad = paciente.edad ?? "—";
  const imc = r?.imc;
  const clasifIMC = (r?.clasificacionIMC || "sobrepeso").toLowerCase();
  const cintura = r?.cintura;
  const grasa = r?.grasaCorporal;
  const subescapular = r?.subescapular;
  const suprailiaco = r?.suprailiaco;
  const bicipital = r?.bicipital;
  const braquial = r?.circunferenciaBraquial ?? r?.brazo;
  const magra = r?.masaMagra;
  const ffmi = r?.ffmi;

  // Metas calculadas
  const grasaN = num(grasa);
  const grasaObj =
    grasaN !== null ? Math.max(15, +(grasaN - 4).toFixed(1)) : 28;
  const cinturaN = num(cintura);
  const cinturaObj =
    cinturaN !== null ? Math.max(60, Math.round(cinturaN - 5)) : 94;
  const braquialN = num(braquial);
  const bicepsObj =
    braquialN !== null ? +(braquialN + 0.7).toFixed(1) : 39;
  const subescN = num(subescapular);
  const subescObj =
    subescN !== null ? Math.max(5, Math.round(subescN - 3)) : 17;
  const supraN = num(suprailiaco);
  const supraObj =
    supraN !== null ? Math.max(5, Math.round(supraN - 4)) : 18;

  // 1. Cargar HTML base
  const res = await fetch("/Plan nutricional.html");
  if (!res.ok) {
    alert("No se pudo cargar la plantilla del plan nutricional.");
    return;
  }
  let htmlText = await res.text();

  // Eliminar scripts (watermark, metadatos, etc.)
  htmlText = htmlText.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    ""
  );

  // 2. Parsear y preparar contenedor oculto
  const parser = new DOMParser();
  const parsed = parser.parseFromString(htmlText, "text/html");
  const allPages = parsed.querySelectorAll<HTMLElement>(".page");

  const containerId = "plan-nutricional-render-stage";
  let container = document.getElementById(containerId);
  if (container) container.remove();

  container = document.createElement("div");
  container.id = containerId;
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.style.top = "-9999px";
  container.style.width = "2500px";
  container.style.height = "20000px";
  container.style.overflow = "visible";
  container.style.zIndex = "-1";
  document.body.appendChild(container);

  // Clonar estilos
  parsed.querySelectorAll("style").forEach((style) => {
    container!.appendChild(style.cloneNode(true));
  });

  // 3. Aplicar datos dinámicos y clonar solo páginas dinámicas
  allPages.forEach((page, pageIndex) => {
    const spans = page.querySelectorAll<HTMLSpanElement>(".text-container .t");
    const esPagina3 = pageIndex === 2;

    spans.forEach((span) => {
      let t = span.textContent || "";
      const original = t;

      if (t === "ARMANDO SUÁREZ" || t === "ABEL BARRIOS") {
        t = nombre;
      } else if (t.startsWith("Fecha de consulta:")) {
        t = `Fecha de consulta: ${fechaConsulta}`;
      } else if (t.startsWith("Próxima consulta:")) {
        t = `Próxima consulta: ${fechaProxima}`;
      } else if (esPagina3) {
        t = t.replace(
          "Paciente adulto masculino de 60 años que presenta estado nutricional de",
          `Paciente adulto ${sexo} de ${edad} años que presenta estado nutricional de`
        );
        t = t.replace("sobrepeso", clasifIMC);
        t = t.replace("28,5", fmtEs(imc, 1));
        t = t.replace(/99,1/g, fmtEs(cintura, 1));
        t = t.replace("32,83", fmtEs(grasa, 2));
        t = t.replace("32,8", fmtEs(grasa, 1));
        t = t.replace(/20 mm/g, `${fmtEs(subescapular, 1)} mm`);
        t = t.replace(/22 mm/g, `${fmtEs(suprailiaco, 1)} mm`);
        t = t.replace("9,5 mm", `${fmtEs(bicipital, 1)} mm`);
        t = t.replace("37,3 cm", `${fmtEs(braquial, 1)} cm`);
        t = t.replace("57,3 kg", `${fmtEs(magra, 1)} kg`);
        t = t.replace("19,14", fmtEs(ffmi, 2));
        t = t.replace("38,3 cm", `${fmtEs(braquial, 1)} cm`);
        t = t.replace("94 cm", `${fmtEs(cinturaObj, 0)} cm`);
        t = t.replace("17 mm", `${fmtEs(subescObj, 0)} mm`);
        t = t.replace("18 mm", `${fmtEs(supraObj, 0)} mm`);
        t = t.replace("28%", `${fmtEs(grasaObj, 0)}%`);
      }

      if (t !== original) {
        span.textContent = t;
      }
    });

    // Solo clonamos las páginas que van a renderizarse con datos dinámicos
    if (DYNAMIC_PAGES.includes(pageIndex)) {
      container!.appendChild(page.cloneNode(true));
    }
  });

  // Esperar a que las fuentes e imágenes de fondo de las páginas dinámicas carguen
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }
  await esperarImagenes(container);
  await new Promise((resolve) => setTimeout(resolve, 100));

  // 4. Cargar PNGs estáticos y renderizar dinámicas en paralelo
  const pageDims: Record<number, { pxW: number; pxH: number }> = {};
  allPages.forEach((page, idx) => {
    const dims = getPageDims(page);
    if (dims) pageDims[idx] = dims;
  });

  type PageItem = { dataUrl: string; ptW: number; ptH: number };
  const dynamicItems: Record<number, PageItem> = {};
  const staticItems: Record<number, PageItem> = {};

  // Renderizar páginas dinámicas (solo 5) en paralelo
  const renderedDynamicPages = container.querySelectorAll<HTMLElement>(".page");
  const dynamicPromises = Array.from(renderedDynamicPages).map(
    async (page, localIdx) => {
      const originalIdx = DYNAMIC_PAGES[localIdx];
      const dims = pageDims[originalIdx];
      if (!dims) return;
      const { pxW, pxH } = dims;
      const dataUrl = await toPng(page, {
        pixelRatio: 0.75,
        width: pxW,
        height: pxH,
        skipAutoScale: true,
        cacheBust: true,
      });
      dynamicItems[originalIdx] = {
        dataUrl,
        ptW: pxW * 0.75,
        ptH: pxH * 0.75,
      };
    }
  );

  // Cargar imágenes PNG de las páginas estáticas en paralelo
  const staticPromises: Promise<void>[] = [];
  for (let i = 0; i < TOTAL_PAGES; i++) {
    if (DYNAMIC_PAGES.includes(i)) continue;
    const dims = pageDims[i];
    if (!dims) continue;
    staticPromises.push(
      (async () => {
        try {
          const resPng = await fetch(`/plan-assets/page_${i + 1}.png`);
          if (!resPng.ok) return;
          const blob = await resPng.blob();
          const dataUrl = await blobToDataUrl(blob);
          staticItems[i] = {
            dataUrl,
            ptW: dims.pxW * 0.75,
            ptH: dims.pxH * 0.75,
          };
        } catch {
          // Si falla la carga de un PNG estático, simplemente se omite
        }
      })()
    );
  }

  await Promise.all([...dynamicPromises, ...staticPromises]);

  // Limpiar contenedor oculto
  container.remove();

  // 5. Armar PDF en orden
  let doc: jsPDF | null = null;
  for (let i = 0; i < TOTAL_PAGES; i++) {
    const item = DYNAMIC_PAGES.includes(i) ? dynamicItems[i] : staticItems[i];
    if (!item) continue;

    if (!doc) {
      doc = new jsPDF({
        unit: "pt",
        format: [item.ptW, item.ptH],
        orientation: item.ptW > item.ptH ? "landscape" : "portrait",
        compress: true,
      });
    } else {
      doc.addPage(
        [item.ptW, item.ptH],
        item.ptW > item.ptH ? "landscape" : "portrait"
      );
    }
    doc.addImage(item.dataUrl, "PNG", 0, 0, item.ptW, item.ptH);
  }

  if (!doc) {
    alert("No se pudo generar el PDF.");
    return;
  }

  const nombreArchivo = (paciente.nombre || "paciente").replace(/\s+/g, "_");
  doc.save(`Plan_Nutricional_${nombreArchivo}.pdf`);
}
