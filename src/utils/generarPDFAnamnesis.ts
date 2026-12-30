/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { aFechaLocal, fechaValida } from "utils/fechas";
import type { AnamnesisData } from "views/admin/anamnesis";
import { etiquetaFrecuencia } from "views/admin/anamnesis/FrecuenciaConsumo";
import { EQUIVALENTES_ANAMNESIS, calcularIngestaHabitual, equivalenteDeItem } from "./ingestaHabitual";
import {
  resumenDia,
  requerimientoEnergia,
  consumoPorGrupos,
  GRUPOS_COMPARACION,
} from "./comparacionPauta";
import { GRUPOS, ALIMENTOS } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import { desgloseProteinas } from "./desgloseProteinas";
import { MEDIDAS_ETIQUETA, MEDIDAS_KEY } from "data/equivalenciasPorciones";
import { edadTexto } from "utils/edadPaciente";

const MORADO: [number, number, number] = [107, 0, 179];
const GRIS: [number, number, number] = [60, 60, 60];
const NEGRO: [number, number, number] = [0, 0, 0];
const GRIS_CLARO: [number, number, number] = [120, 120, 120];

const TITULO_PDF = "ANAMNESIS ALIMENTARIA";

const GRUPOS_ORDEN: GrupoAlimento[] = [
  "lacteos",
  "proteinas_animales",
  "proteinas_vegetales",
  "verduras",
  "frutas",
  "cereales",
  "azucares",
  "lipidos",
  "grasas",
  "bebidas",
];

function limpiar(str: string | undefined | null): string {
  if (!str) return "";
  return String(str)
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

function formatearFecha(iso: string | undefined): string {
  if (!iso) return "—";
  try {
    const fecha = aFechaLocal(iso);
    if (!fechaValida(fecha)) return iso;
    return fecha.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function formatearNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ",");
}

/** Quita ceros a la izquierda de cantidades digitadas ("04" → "4"). */
function formatearCantidad(txt: string | number | undefined): string {
  const s = String(txt ?? "").trim().replace(",", ".");
  if (s === "") return "";
  const n = parseFloat(s);
  if (!Number.isFinite(n)) return s;
  return formatearNum(n);
}

function formatearDiferencia(n: number): string {
  if (!Number.isFinite(n) || n === 0) return "0";
  return `${n > 0 ? "+" : ""}${formatearNum(n)}`;
}

function etiquetaMedida(medida: string | undefined): string {
  return medida ? MEDIDAS_ETIQUETA[medida as MEDIDAS_KEY] || medida : "";
}

function etiquetaGrupo(grupo: string | undefined): string {
  return grupo ? GRUPOS[grupo as GrupoAlimento] || grupo : "";
}

function cargarUltimoPlan(pacienteId: string): any | null {
  try {
    const raw = localStorage.getItem(`planesNutricionales_${pacienteId}`);
    if (!raw) return null;
    const planes = JSON.parse(raw);
    if (!Array.isArray(planes) || planes.length === 0) return null;
    return planes.sort(
      (a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    )[0];
  } catch {
    return null;
  }
}

export async function generarPDFAnamnesis(pacienteId: string, anamnesis: AnamnesisData) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const paciente = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  const nombre = paciente?.nombre || "Paciente";
  const cedula = paciente?.cedula ? `C.I. ${paciente.cedula}` : "";
  const edadTxt = paciente
    ? edadTexto(paciente.fechaNacimiento, paciente.edad, "")
    : "";
  const sexoTxt = paciente?.sexo ? String(paciente.sexo) : "";
  const tiempos = Array.isArray(anamnesis.recordatorio24h) ? anamnesis.recordatorio24h : [];
  const frecuencia = anamnesis.frecuenciaConsumo;

  const consumo = consumoPorGrupos(tiempos);
  // Las bebidas no son intercambios de alimentos: se muestran en su fila pero
  // no suman al total de porciones del día.
  const totalPorciones = GRUPOS_COMPARACION.filter((c) => c !== "bebidas").reduce(
    (sum, c) => sum + (consumo[c] || 0),
    0,
  );
  const ingesta = calcularIngestaHabitual(tiempos);
  const requerimiento = requerimientoEnergia(pacienteId);
  const plan = cargarUltimoPlan(pacienteId);
  const filasResumen = resumenDia(tiempos, plan, anamnesis.resumenDiaRecomendado);
  const filasTotales = filasResumen.filter((f) => f.clave !== "bebidas");

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - 2 * margin;
  let y = 15;

  const verificarSalto = (espacio = 12): void => {
    if (y + espacio >= 264) {
      doc.addPage();
      y = 18;
    }
  };

  const titulo = (texto: string): void => {
    verificarSalto(12);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...MORADO);
    doc.text(texto, margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...NEGRO);
  };

  const campo = (etiquetaTxt: string, texto: string): void => {
    const lineas = doc.splitTextToSize(`${etiquetaTxt} ${valor(texto)}`, contentW);
    for (const linea of lineas) {
      verificarSalto(5);
      doc.text(linea, margin, y);
      y += 5;
    }
  };

  const parrafo = (texto: string): void => {
    const lineas = doc.splitTextToSize(valor(texto), contentW);
    for (const linea of lineas) {
      verificarSalto(5);
      doc.text(linea, margin, y);
      y += 5;
    }
    y += 1;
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
  doc.text(`Fecha del registro: ${formatearFecha(anamnesis.fecha)}`, pageW - margin, y, {
    align: "right",
  });
  y += 6;

  doc.setFontSize(9);
  doc.setTextColor(...NEGRO);
  const lineaPaciente = [nombre, cedula, edadTxt, sexoTxt]
    .filter(Boolean)
    .join(" · ");
  doc.text(lineaPaciente, margin, y);
  y += 8;

  // 1. Datos del registro del día
  titulo("1. Datos del registro del día");
  campo("Fecha y hora de la anamnesis:", formatearFecha(anamnesis.fecha));
  campo("Tiempos de comida registrados:", String(tiempos.length));
  campo("Total de porciones consumidas:", `${formatearNum(Math.round(totalPorciones * 2) / 2)} porciones`);
  campo("Energía estimada del recordatorio:", `${ingesta.kcal} kcal`);
  campo(
    "Requerimiento energético (último plan):",
    requerimiento ? `${requerimiento} kcal` : "Sin plan nutricional guardado",
  );
  if (requerimiento && requerimiento > 0) {
    const dif = Math.round(ingesta.kcal - requerimiento);
    const pct = Math.round((dif / requerimiento) * 100);
    const difTxt = dif === 0 ? "0" : `${dif > 0 ? "+" : ""}${dif}`;
    const pctTxt = pct === 0 ? "0" : `${pct > 0 ? "+" : ""}${pct}`;
    campo("Diferencia respecto al requerimiento:", `${difTxt} kcal (${pctTxt}%)`);
  }
  y += 2;

  // 2. Recordatorio de 24 horas
  titulo("2. Recordatorio de 24 horas");
  if (tiempos.length === 0) {
    parrafo("Sin tiempos de comida registrados.");
  } else {
    tiempos.forEach((t) => {
      const encabezado = `${limpiar(t.nombre) || "Tiempo de comida"}${t.hora ? ` — ${t.hora}` : ""}`;
      verificarSalto(16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(...MORADO);
      doc.text(encabezado, margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...NEGRO);

      const items = Array.isArray(t.items) ? t.items : [];
      if (items.length === 0) {
        doc.setFont("helvetica", "italic");
        doc.setTextColor(...GRIS_CLARO);
        verificarSalto(5);
        doc.text("Sin alimentos registrados en este tiempo de comida.", margin + 3, y);
        y += 5;
        doc.setFont("helvetica", "normal");
        doc.setTextColor(...NEGRO);
      } else {
        autoTable(doc, {
          startY: y,
          head: [["Alimento", "Cantidad", "Porciones", "Grupo equivalente"]],
          body: items.map((item) => [
            limpiar(item.alimento) || "—",
            [formatearCantidad(item.cantidadValor), etiquetaMedida(item.medida)]
              .filter(Boolean)
              .join(" ") || "—",
            formatearNum(parseFloat(String(item.porciones ?? "").replace(",", ".")) || 0),
            equivalenteDeItem(item)?.nombre || etiquetaGrupo(item.grupoAlimento) || "—",
          ]),
          theme: "grid",
          styles: { fontSize: 8, cellPadding: 2 },
          headStyles: { fillColor: MORADO, fontSize: 8 },
          columnStyles: { 2: { halign: "center" } },
          margin: { left: margin, right: margin },
        });
        y = (doc as any).lastAutoTable.finalY + 5;
      }

      if (t.observaciones) {
        campo("Observaciones del tiempo:", t.observaciones);
      }
      y += 1;
    });
  }
  y += 2;

  // 3. Resumen del día — Total de porciones consumidas
  titulo("3. Resumen del día — Total de porciones consumidas");
  autoTable(doc, {
    startY: y,
    head: [["Grupo", "Consumido", "Recomendado", "Diferencia"]],
    body: [
      ...filasResumen.map((f) => [
        f.nombre,
        formatearNum(f.consumido),
        f.sinPauta ? "Libre" : formatearNum(f.pauta),
        f.sinPauta ? "—" : formatearDiferencia(f.diferencia),
      ]),
      [
        "TOTAL",
        formatearNum(Math.round(filasTotales.reduce((sum, f) => sum + f.consumido, 0) * 2) / 2),
        formatearNum(
          Math.round(filasTotales.reduce((sum, f) => sum + f.pauta, 0) * 2) / 2,
        ),
        "",
      ],
    ],
    theme: "grid",
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: MORADO, fontSize: 8 },
    columnStyles: {
      1: { halign: "center" },
      2: { halign: "center" },
      3: { halign: "center" },
    },
    margin: { left: margin, right: margin },
  });
  y = (doc as any).lastAutoTable.finalY + 5;

  if (!plan) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS_CLARO);
    verificarSalto(5);
    doc.text("Sin plan nutricional guardado: el recomendado se muestra en 0.", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...NEGRO);
  }

  verificarSalto(12);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...MORADO);
  doc.text("Energía estimada:", margin, y);
  doc.text("Requerimiento:", margin + 90, y);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...NEGRO);
  doc.text(`${ingesta.kcal} kcal`, margin + 40, y);
  doc.text(requerimiento ? `${requerimiento} kcal` : "—", margin + 90 + 38, y);
  y += 6;
  doc.setFontSize(8);
  doc.setTextColor(...GRIS);
  doc.text(
    `Según equivalentes: ${ingesta.proteinas} g proteínas · ${ingesta.carbohidratos} g carbohidratos · ${ingesta.lipidos} g lípidos`,
    margin,
    y,
  );
  doc.setTextColor(...NEGRO);
  y += 8;

  // 3b. Fuentes proteicas — desglose por subgrupo (S3.2 / S3.6)
  const filasProteicas = desgloseProteinas(tiempos);
  if (filasProteicas.length > 0) {
    titulo("Fuentes proteicas — desglose por tipo");
    autoTable(doc, {
      startY: y,
      head: [["Tipo de proteína", "Porciones", "kcal"]],
      body: filasProteicas.map((f) => [
        f.nombre,
        formatearNum(f.porciones),
        String(f.kcal),
      ]),
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: MORADO, fontSize: 8 },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "center" } },
      margin: { left: margin, right: margin },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // 4. Ingesta según equivalentes (total del día)
  titulo("4. Ingesta según equivalentes (total del día)");
  const kcalDeFila = (clave: string, porciones: number, kcalEq: number): string => {
    // kcal repartidos por clave (suma exacta del total); respaldo para
    // registros guardados antes de existir este campo.
    const kcalClave = (ingesta as any).kcalPorClave?.[clave];
    return String(Math.round(kcalClave != null ? kcalClave : porciones * kcalEq));
  };
  const filasEquivalentes = EQUIVALENTES_ANAMNESIS.map((e) => {
    const porciones = ingesta.porciones[e.clave as keyof typeof ingesta.porciones] || 0;
    const kcal = Number(kcalDeFila(e.clave, porciones, e.kcal));
    return {
      clave: e.clave,
      visible: porciones > 0 || kcal > 0,
      // Las bebidas no son intercambios de alimentos: se muestran con "—" en
      // porciones para que la columna sume exactamente el TOTAL del día
      // (sus kcal sí entran, por eso la fila existe).
      texto: [
        `${e.grupo}. ${e.nombre}`,
        e.clave === "bebidas" ? "—" : formatearNum(porciones),
        String(kcal),
      ] as string[],
    };
  })
    .filter((f) => f.visible)
    .map((f) => f.texto);

  if (filasEquivalentes.length === 0) {
    parrafo("Sin porciones registradas en el recordatorio.");
  } else {
    autoTable(doc, {
      startY: y,
      head: [["Grupo de equivalente", "Porciones", "kcal"]],
      body: [
        ...filasEquivalentes,
        ["TOTAL DEL DÍA", formatearNum(Math.round(totalPorciones * 2) / 2), `${ingesta.kcal}`],
      ],
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: MORADO, fontSize: 8 },
      columnStyles: { 1: { halign: "center" }, 2: { halign: "center" } },
      margin: { left: margin, right: margin },
    });
    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // 5. Entorno del paciente
  titulo("5. Entorno del paciente");
  campo("¿Quién cocina?", anamnesis.entorno?.quienCocina);
  campo("Mayor apetito (hora):", anamnesis.entorno?.mayorApetito);
  campo("Mayor energía (hora):", anamnesis.entorno?.mayorEnergia);
  y += 2;

  // 6. Frecuencia de consumo
  titulo("6. Frecuencia de consumo");
  if (!frecuencia) {
    parrafo("Sin datos de frecuencia de consumo.");
  } else {
    let tieneFrecuencia = false;
    GRUPOS_ORDEN.forEach((grupo) => {
      const cuales = frecuencia.cualesPorGrupo?.[grupo] || "";
      const nombres = cuales.split(", ").filter(Boolean);
      if (nombres.length === 0) return;
      tieneFrecuencia = true;

      verificarSalto(10);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...MORADO);
      doc.text(GRUPOS[grupo] || grupo, margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...NEGRO);

      const porAlimento = frecuencia.porAlimento || {};
      autoTable(doc, {
        startY: y,
        head: [["Alimento", "Frecuencia"]],
        body: nombres.map((alimento) => {
          const alim = ALIMENTOS.find((a) => a.nombre === alimento);
          const clave = alim?.id || alimento;
          const fr = porAlimento[clave] || { frecuencia: "", veces: "" };
          return [alimento, fr.frecuencia ? etiquetaFrecuencia(fr) : "Frecuencia no definida"];
        }),
        theme: "grid",
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: MORADO, fontSize: 8 },
        margin: { left: margin, right: margin },
      });
      y = (doc as any).lastAutoTable.finalY + 5;
    });

    if (frecuencia.frutas && (frecuencia.frutas.tipos?.length || frecuencia.frutas.presupuesto || frecuencia.frutas.comentario)) {
      verificarSalto(12);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...MORADO);
      doc.text("Frutas", margin, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...NEGRO);
      if (frecuencia.frutas.tipos?.length) campo("Tipos de frutas:", frecuencia.frutas.tipos.join(", "));
      campo("Presupuesto:", frecuencia.frutas.presupuesto);
      campo("Comentario:", frecuencia.frutas.comentario);
    }

    if (!tieneFrecuencia) {
      parrafo("Sin alimentos con frecuencia de consumo definida.");
    }
  }
  y += 2;

  // 7. Observaciones
  titulo("7. Observaciones de la anamnesis");
  if (anamnesis.observacion) parrafo(anamnesis.observacion);
  else {
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...GRIS_CLARO);
    verificarSalto(5);
    doc.text("Sin observaciones registradas.", margin, y);
    y += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...NEGRO);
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

  const fecha = anamnesis.fecha ? new Date(anamnesis.fecha).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10);
  doc.save(`Anamnesis_${nombre.replace(/\s+/g, "_")}_${fecha}.pdf`);
}
