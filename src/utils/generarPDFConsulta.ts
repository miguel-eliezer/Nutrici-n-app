/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import {
  CONDICIONES_CLINICAS,
  SITUACIONES_CLINICAS,
  VALORACIONES_NUTRICIONALES,
} from "data/condicionesClinicas";
import { edadAnios, edadTexto } from "utils/edadPaciente";

applyPlugin(jsPDF);

interface Paciente {
  id: string | number;
  nombre: string;
  cedula?: string;
  edad?: string;
  fechaNacimiento?: string;
  sexo?: string;
  telefono?: string;
  email?: string;
  ocupacion?: string;
  motivoConsulta?: string;
  comentariosExtra?: string;
  antecedentesQuirurgicos?: string;
  app?: Record<string, boolean>;
  apf?: Record<string, boolean>;
  medicamentos?: string;
  alergias?: string;
  intolerancias?: string;
  preferencias?: string;
  aversiones?: string;
  habitos?: any;
  objetivos?: any[];
  fechaCreacion?: string;
  horaCreacion?: string;
  [key: string]: any;
}

const PAGE_BOTTOM = 260;
const MARGIN_BOTTOM = 25;

function textoSi(campo: string | undefined | null): string {
  if (!campo) return "No registrado";
  const v = campo.trim();
  return v === "" || v === "No" || v === "no" ? "No registrado" : v;
}

function limpiarTexto(str: string): string {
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

function checkboxesActivos(obj: Record<string, boolean> | undefined): string {
  if (!obj) return "Ninguno";
  const activos = Object.entries(obj)
    .filter(([_, v]) => v === true)
    .map(([k]) => k.replace(/([A-Z])/g, " $1").trim());
  return activos.length > 0 ? activos.join(", ") : "Ninguno";
}

function verificarSalto(doc: jsPDF, y: number, pageW: number): number {
  if (y >= PAGE_BOTTOM) {
    doc.addPage();
    return 15;
  }
  return y;
}

function linea(doc: jsPDF, x: number, y: number, texto: string, maxWidth: number): number {
  const lineas = doc.splitTextToSize(texto, maxWidth);
  doc.text(lineas, x, y);
  return y + lineas.length * 5;
}

function lineaConSalto(doc: jsPDF, x: number, y: number, texto: string, maxWidth: number, pageW: number): number {
  const lineas = doc.splitTextToSize(texto, maxWidth);
  const pageBottom = PAGE_BOTTOM - MARGIN_BOTTOM;
  for (const linea of lineas) {
    y = verificarSalto(doc, y, pageW);
    doc.text(linea, x, y);
    y += 5;
  }
  return y;
}

export async function generarPDFConsulta(pacienteId: string | number) {
  const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  let paciente: Paciente | undefined = Array.isArray(historias)
    ? historias.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;

  // Si no se encuentra en historiasClinicas, buscar por nombre desde la anamnesis
  if (!paciente) {
    const rawAnamnesisList = localStorage.getItem(
      "anamnesisAlimentariaHistorial_" + pacienteId,
    );
    if (rawAnamnesisList) {
      try {
        const lista = JSON.parse(rawAnamnesisList);
        if (Array.isArray(lista) && lista.length > 0 && lista[0].pacienteNombre) {
          paciente = {
            id: pacienteId,
            nombre: lista[0].pacienteNombre,
          } as Paciente;
        }
      } catch {
        /* ignore */
      }
    }
  }

  // Último intento: buscar por nombre en la lista de anamnesis por índice
  if (!paciente) {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("anamnesisAlimentaria_")) {
        try {
          const raw = localStorage.getItem(key);
          if (raw) {
            const data = JSON.parse(raw);
            if (data?.pacienteId === pacienteId && data?.pacienteNombre) {
              paciente = {
                id: pacienteId,
                nombre: data.pacienteNombre,
              } as Paciente;
              break;
            }
          }
        } catch {
          /* ignore */
        }
      }
    }
  }

  if (!paciente) {
    alert("No se encontró el paciente. Asegúrate de tener al menos una historia clínica o anamnesis registrada para este paciente.");
    return;
  }

  const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
  const registro = Array.isArray(registros)
    ? registros.find((r: any) => String(r.pacienteId) === String(pacienteId))
    : undefined;

  let anamnesisData: any = null;
  const rawHist = localStorage.getItem("anamnesisAlimentariaHistorial_" + pacienteId);
  if (rawHist) {
    try {
      const lista = JSON.parse(rawHist);
      if (Array.isArray(lista) && lista.length > 0) {
        anamnesisData = lista[0];
      }
    } catch { /* ignore */ }
  }

  // Si no se encontró en historial, buscar en la clave individual
  if (!anamnesisData) {
    const rawIndividual = localStorage.getItem("anamnesisAlimentaria_" + pacienteId);
    if (rawIndividual) {
      try {
        anamnesisData = JSON.parse(rawIndividual);
      } catch { /* ignore */ }
    }
  }

  // Frecuencia de consumo desde historiasClinicas
  let frecuenciaClinicas: any = null;
  const historiasClinicas = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
  const pacienteClinico = Array.isArray(historiasClinicas)
    ? historiasClinicas.find((p: any) => String(p.id) === String(pacienteId))
    : undefined;
  if (pacienteClinico?.frecuenciaAlimentos) {
    frecuenciaClinicas = pacienteClinico;
  }

  const doc = new jsPDF("p", "mm", "letter");
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 20;
  const contentW = pageW - 2 * margin;
  let y = 15;

  // Encabezado
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(107, 0, 179);
  doc.text("PLANTILLA DE CONSULTA NUTRICIONAL", pageW / 2, y, { align: "center" });
  y += 8;

  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text("Nutricionista: Camila Espinoza", margin, y);
  doc.text(
    `Fecha: ${new Date().toLocaleDateString("es-ES")}`,
    pageW - margin,
    y,
    { align: "right" },
  );
  y += 10;

  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  // Sección 1: Datos generales
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("1. Datos generales del paciente", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  const datosGen = [
    `Nombre completo: ${paciente.nombre || "No registrado"}`,
    ...(paciente.representante
      ? [`Representante: ${paciente.representante}`]
      : []),
    `Edad: ${edadTexto(paciente.fechaNacimiento, paciente.edad, "No registrada")}`,
    `Fecha de nacimiento: ${paciente.fechaNacimiento || "No registrada"}`,
    `Cédula: ${paciente.cedula || "No registrada"}`,
    `Sexo: ${(paciente as any).sexo === "masculino" ? "Masculino" : (paciente as any).sexo === "femenino" ? "Femenino" : textoSi((paciente as any).sexo)}`,
    `Teléfono: ${paciente.telefono || "No registrado"}`,
    `Email: ${paciente.email || "No registrado"}`,
    `Ocupación: ${textoSi(paciente.ocupacion)}`,
    `Motivo de consulta: ${textoSi(paciente.motivoConsulta)}`,
  ];

  for (const d of datosGen) {
    y = lineaConSalto(doc, margin, y, d, contentW, pageW);
  }
  y += 4;

  // Sección 2: Antecedentes
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("2. Antecedentes personales y familiares", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  const antecedentes = [
    `Patologías personales: ${checkboxesActivos(paciente.app)}`,
    `Antecedentes familiares: ${checkboxesActivos(paciente.apf)}`,
    `Antecedentes quirúrgicos: ${textoSi(paciente.antecedentesQuirurgicos)}`,
  ];
  for (const a of antecedentes) {
    y = lineaConSalto(doc, margin, y, a, contentW, pageW);
  }
  y += 4;

  // Sección 2b: Situación clínica actual
  const situacionClinica = (paciente as any).situacionClinica;
  const tieneSituacion = situacionClinica?.situaciones?.length > 0 ||
    situacionClinica?.valoraciones?.length > 0 ||
    situacionClinica?.otras;
  if (tieneSituacion) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(107, 0, 179);
    doc.text("2b. Situación clínica actual", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    if (situacionClinica.situaciones?.length > 0) {
      const etiquetas = situacionClinica.situaciones.map((s: string) =>
        SITUACIONES_CLINICAS.find((x) => x.clave === s)?.etiqueta || s
      );
      y = lineaConSalto(doc, margin, y, `Situaciones clínicas: ${etiquetas.join(", ")}`, contentW, pageW);
    }
    if (situacionClinica.valoraciones?.length > 0) {
      const etiquetas = situacionClinica.valoraciones.map((v: string) =>
        VALORACIONES_NUTRICIONALES.find((x) => x.clave === v)?.etiqueta || v
      );
      y = lineaConSalto(doc, margin, y, `Valoración nutricional: ${etiquetas.join(", ")}`, contentW, pageW);
    }
    if (situacionClinica.otras) {
      y = lineaConSalto(doc, margin, y, `Otras: ${situacionClinica.otras}`, contentW, pageW);
    }
    y += 4;
  }

  // Sección 3: Medicamentos
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("3. Medicamentos y suplementos", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  const meds = [
    `Medicamentos: ${textoSi(paciente.medicamentos)}`,
    `Suplementos: ${textoSi(paciente.alergias)}`,
  ];
  for (const m of meds) {
    y = lineaConSalto(doc, margin, y, m, contentW, pageW);
  }
  y += 4;

  // Sección 4: Estilo de vida y hábitos
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("4. Estilo de vida y hábitos", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  // Mostrar hábitos (tabaco, alcohol, ejercicio, agua)
  if (paciente.habitos) {
    const h = paciente.habitos as any;
    const labels: Record<string, string> = { tabaco: "Tabaco", alcohol: "Alcohol", ejercicio: "Actividad Física", agua: "Agua" };
    let hayHabitos = false;
    for (const [k, v] of Object.entries(h) as any) {
      if (v.activo || (k === "agua" && v.activo !== false)) {
        hayHabitos = true;
        y = lineaConSalto(doc, margin, y, `• ${labels[k] || k}: ${v.frecuencia || (k === "agua" ? "Sí" : "Activo")}`, contentW, pageW);
      } else if (v.activo === false) {
        hayHabitos = true;
        y = lineaConSalto(doc, margin, y, `• ${labels[k] || k}: No realiza / No consume`, contentW, pageW);
      }
    }
    if (!hayHabitos) {
      y = lineaConSalto(doc, margin, y, "No se registraron hábitos.", contentW, pageW);
    }
  } else {
    y = lineaConSalto(doc, margin, y, "No se registraron hábitos.", contentW, pageW);
  }
  y += 4;

  // Sección 4b: Rutina Diaria
  if (paciente.rutinaDiaria) {
    const r = paciente.rutinaDiaria;
    const horarios = [
      r.horaDespertar && `Despierta: ${r.horaDespertar}`,
      r.horaDesayuno && `Desayuno: ${r.horaDesayuno}`,
      r.horaAlmuerzo && `Almuerzo: ${r.horaAlmuerzo}`,
      r.horaMerienda && `Merienda: ${r.horaMerienda}`,
      r.horaCena && `Cena: ${r.horaCena}`,
      r.horaDormir && `Se acuesta: ${r.horaDormir}`,
    ].filter(Boolean);
    if (horarios.length > 0 || r.actividades) {
      y = verificarSalto(doc, y, pageW);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(107, 0, 179);
      doc.text("4b. Rutina Diaria", margin, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      for (const h of horarios) {
        y = lineaConSalto(doc, margin, y, h!, contentW, pageW);
      }
      if (r.actividades) {
        y = lineaConSalto(doc, margin, y, `Actividades: ${r.actividades}`, contentW, pageW);
      }
      y += 4;
    }
  }

  // Sección 4c: Actividad Física / Entrenamientos
  if (paciente.entrenamientos && paciente.entrenamientos.length > 0) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("4c. Actividad Física / Entrenamientos", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    for (const e of paciente.entrenamientos) {
      const partes = [e.tipo, e.duracionMin && `${e.duracionMin} min`, e.diasSemana && `${e.diasSemana} d/sem`].filter(Boolean);
      y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
    }
    y += 4;
  }

  // Sección 4e: Síntomas y Estilo de Vida
  const tieneSintomas = (paciente as any).sintomas?.reflujo || (paciente as any).sintomas?.cefalea ||
    (paciente as any).colorOrina || (paciente as any).ansiedadAlimentaria || (paciente as any).calidadSueno;
  if (tieneSintomas) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("4e. Síntomas y Estilo de Vida", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    const sint = (paciente as any).sintomas || {};
    if (sint.reflujo || sint.cefalea) {
      const activos = [];
      if (sint.reflujo) activos.push("Reflujo");
      if (sint.cefalea) activos.push("Cefalea");
      y = lineaConSalto(doc, margin, y, `Síntomas: ${activos.join(", ")}`, contentW, pageW);
    }

    const labels: Record<string, string> = {
      transparente: "Transparente", amarillo_claro: "Amarillo claro", amarillo_oscuro: "Amarillo oscuro", marron: "Marrón", rojo: "Rojo",
      nunca: "Nunca", a_veces: "A veces", frecuente: "Frecuente", siempre: "Siempre",
      buena: "Buena", regular: "Regular", mala: "Mala",
    };

    if ((paciente as any).colorOrina) {
      y = lineaConSalto(doc, margin, y, `Color de orina: ${labels[(paciente as any).colorOrina] || (paciente as any).colorOrina}`, contentW, pageW);
    }
    const aa = (paciente as any).ansiedadAlimentaria;
    if (aa) {
      const aaTexto = typeof aa === "string"
        ? labels[aa] || aa
        : aa.activo ? `${aa.vecesSemana} veces/semana` : "No presenta";
      y = lineaConSalto(doc, margin, y, `Ansiedad alimentaria: ${aaTexto}`, contentW, pageW);
    }
    const cs = (paciente as any).calidadSueno;
    if (cs) {
      const csTexto = typeof cs === "string"
        ? labels[cs] || cs
        : cs.calidad ? `${labels[cs.calidad] || cs.calidad} (${cs.horas || "—"} hrs)` : "No registrada";
      y = lineaConSalto(doc, margin, y, `Calidad de sue\u00f1o: ${csTexto}`, contentW, pageW);
    }
    y += 4;
  }

  // Sección 5: Anamnesis alimentaria
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("5. Anamnesis alimentaria", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  const anamnesis = [
    `Preferencias alimentarias: ${textoSi(paciente.preferencias)}`,
    `Intolerancias: ${textoSi(paciente.intolerancias)}`,
    `Aversiones: ${textoSi(paciente.aversiones)}`,
  ];
  for (const a of anamnesis) {
    y = lineaConSalto(doc, margin, y, a, contentW, pageW);
  }
  y += 4;

  // Sección 6: Recordatorio 24 horas (tabla)
  if (anamnesisData?.recordatorio24h?.length > 0) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("6. Recordatorio 24 horas", margin, y);
    y += 6;

    const tableBody = anamnesisData.recordatorio24h.map((t: any) => [
      t.nombre || "",
      t.hora || "",
      (t.items || [])
        .map((it: any) => {
          const alim = it.alimento || it.nombre || "";
          const cant = it.cantidad || "";
          if (alim && cant) return `${alim} (${cant})`;
          return alim || cant;
        })
        .filter(Boolean)
        .join(" | ") || "—",
      (t.items || []).map((it: any) => it.preparacion || "").filter(Boolean).join(", ") || "—",
    ]);

    (doc as any).autoTable({
      startY: y,
      head: [["Comida", "Hora", "Alimentos (con porción)", "Preparación"]],
      body: tableBody,
      theme: "grid",
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [107, 0, 179] },
      margin: { left: margin, right: margin },
    });

    y = (doc as any).lastAutoTable.finalY + 6;
  }

  // Sección 7: Frecuencia de consumo
  const freqConsumo = pacienteClinico?.frecuenciaConsumo;
  const freqAlimentos = pacienteClinico?.frecuenciaAlimentos;
  const freqSource = freqConsumo?.diasPorSemana ? freqConsumo : freqAlimentos?.diasPorSemana ? freqAlimentos : null;

  if (freqSource) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("7. Frecuencia de consumo", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    // Grupos generales (días/semana)
    const freq = freqSource.diasPorSemana || {};
    const cuales = freqSource.cualesPorGrupo || {};
    const gruposConDatos = Object.entries(freq)
      .filter(([_, v]) => (v as number) > 0)
      .map(([grupo, dias]) => {
        const label = grupo.replace(/_/g, " ");
        return `${label}: ${dias}/7`;
      });

    if (gruposConDatos.length > 0) {
      y = lineaConSalto(doc, margin, y, gruposConDatos.join(" | "), contentW, pageW);
    }
    for (const [grupo, dias] of Object.entries(freq)) {
      if ((dias as number) > 0 && (cuales[grupo])) {
        const label = grupo.replace(/_/g, " ");
        y = lineaConSalto(doc, margin + 5, y, `${label}: ${cuales[grupo]}`, contentW - 5, pageW);
      }
    }

    y += 2;
  }

  // Sección 7b: Resumen del día
  const rd = pacienteClinico?.resumenDia;
  if (rd && Object.keys(rd).length > 0) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("7b. Resumen del d\u00eda", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    const labels: Record<string, string> = {
      cereales: "Cereales",
      verduras_hoja: "Verduras de hoja",
      verduras_color: "Verduras de color",
      frutas: "Frutas",
      carnes_bg: "Carnes BG",
      carnes_ag: "Carnes AG",
      legumbres: "Legumbres",
      lacteos: "L\u00e1cteos",
      grasas: "Aceites y grasas",
      lipidos: "Alim. ricos en l\u00edpidos",
      azucares: "Az\u00facares",
    };
    const n = (v: any) => { const x = typeof v === "string" ? parseFloat(v) : v; return isNaN(x) ? 0 : x; };
    const partes = Object.entries(labels)
      .map(([key, label]) => {
        const val = n(rd[key]);
        return val > 0 ? `${label}: ${val}` : null;
      })
      .filter(Boolean);
    if (partes.length > 0) {
      y = lineaConSalto(doc, margin, y, partes.join(" | "), contentW, pageW);
    }
    y += 2;
  }

  // Sección 7c: Entorno del paciente
  if (anamnesisData?.entorno?.quienCocina || anamnesisData?.entorno?.mayorApetito || anamnesisData?.entorno?.mayorEnergia) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("7c. Entorno del Paciente", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (anamnesisData.entorno.quienCocina) {
      y = lineaConSalto(doc, margin, y, `Quién cocina: ${anamnesisData.entorno.quienCocina}`, contentW, pageW);
    }
    if (anamnesisData.entorno.mayorApetito) {
      y = lineaConSalto(doc, margin, y, `Mayor apetito: ${anamnesisData.entorno.mayorApetito}`, contentW, pageW);
    }
    if (anamnesisData.entorno.mayorEnergia) {
      y = lineaConSalto(doc, margin, y, `Mayor energía: ${anamnesisData.entorno.mayorEnergia}`, contentW, pageW);
    }
    y += 4;
  }

  // Sección 8: Datos antropométricos
  if (registro) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("8. Datos antropométricos", margin, y);
    y += 6;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    const edadRegistro = parseInt(registro.edad || "0", 10) || 0;
    const edadPaciente = edadAnios(paciente.fechaNacimiento, paciente.edad) ?? 0;
    const esPedi = registro.esPediatrico === true || (edadRegistro > 0 && edadRegistro < 20) || (edadPaciente > 0 && edadPaciente < 20);

    const antro: string[] = [
      `Peso: ${registro.peso} kg`,
      `Talla: ${registro.talla} cm`,
      esPedi
        ? `IMC/Edad (Z-score): ${registro.imc} — ${
            registro.clasificacionZScore || "—"
          }`
        : `IMC: ${registro.imc} — ${registro.clasificacionIMC}`,
      `Cintura: ${registro.cintura || "—"} cm`,
    ];
    if (registro.circunferenciaCefalica) {
      antro.push(`Circunferencia Cefálica: ${registro.circunferenciaCefalica} cm`);
    }
    if (!esPedi || registro.plieguesCalculados) {
      antro.push(`Circunferencia Braquial (CB): ${registro.circunferenciaBraquial || registro.brazo || "—"} cm`);
      antro.push(`Pantorrilla: ${registro.pantorrilla || "—"} cm`);
      antro.push(`Muslo: ${registro.muslo || "—"} cm`);
      antro.push(`Cadera: ${registro.cadera || "—"} cm`);
      antro.push(`% Grasa corporal: ${registro.grasaCorporal || "—"}%`);
      antro.push(`Masa magra: ${registro.masaMagra || "—"} kg`);
      antro.push(`FFMI: ${registro.ffmi || "—"}`);
      antro.push(`Reserva proteica (CB): ${registro.reservaProteica || "—"}`);
      antro.push(`Masa muscular (pantorrilla): ${registro.masaMuscularPantorrilla || "—"}`);
    }
    antro.push(`Diagnóstico antropométrico: ${registro.diagnosticoAntropometrico || "—"}`);
    for (const a of antro) {
      y = lineaConSalto(doc, margin, y, a, contentW, pageW);
    }
    y += 4;
  }

  // Sección 9: Evaluación y objetivos
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("9. Evaluación nutricional y observaciones", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);
  y = lineaConSalto(doc, margin, y, "Espacio para notas del profesional.", contentW, pageW);
  y += 4;

  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(107, 0, 179);
  doc.text("10. Objetivos nutricionales acordados", margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(0, 0, 0);

  if (paciente.objetivos && paciente.objetivos.length > 0) {
    for (const obj of paciente.objetivos) {
      if (obj.texto) {
        const txt = limpiarTexto(obj.texto);
        y = lineaConSalto(doc, margin, y, `• ${txt}${obj.prioridad ? ` (${obj.prioridad})` : ""}`, contentW, pageW);
      }
    }
  } else {
    y = lineaConSalto(doc, margin, y, "No se registraron objetivos.", contentW, pageW);
  }

  // Sección 10b: Metas de la consulta (del registro antropométrico)
  if (registro && (registro as any).metas) {
    y += 4;
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("10b. Metas de la consulta", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    y = lineaConSalto(doc, margin, y, limpiarTexto((registro as any).metas), contentW, pageW);
  }

  y += 4;

  // Sección 11: Próxima Consulta
  if (paciente.proximaConsulta) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("11. Próxima Consulta", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    y = lineaConSalto(doc, margin, y, paciente.proximaConsulta, contentW, pageW);
    y += 4;
  }

  // Sección 12: Cierre de Consulta
  if (registro?.resumenConsulta) {
    y += 4;
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("12. Cierre de Consulta", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    y = lineaConSalto(doc, margin, y, registro.resumenConsulta, contentW, pageW);
    y += 4;
  }

  y += 2;
  y = verificarSalto(doc, y, pageW);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Documento generado el ${new Date().toLocaleString("es-ES")} por Nutrición y Dietética - Camila Espinoza`,
    pageW / 2,
    y,
    { align: "center" },
  );

  const nombreArchivo = `Consulta_Nutricional_${(paciente.nombre || "paciente").replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`;
  doc.save(nombreArchivo);
}
