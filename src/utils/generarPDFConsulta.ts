/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import {
  CONDICIONES_MEDICAS_LABELS,
  TIPOS_SITUACION_CLINICA_LABELS,
  FACTORES_RIESGO_LABELS,
} from "views/admin/pacientes/types";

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
    `Edad: ${paciente.edad || "No registrada"} años`,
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

  // Sección 2b: Antecedentes médicos estructurados y familiares
  const antecedentesMedicos = (paciente as any).antecedentesMedicos || [];
  const antecedentesFamiliares = (paciente as any).antecedentesFamiliares || [];
  if (antecedentesMedicos.length > 0 || antecedentesFamiliares.length > 0) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("2b. Antecedentes estructurados", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (antecedentesMedicos.length > 0) {
      y = lineaConSalto(doc, margin, y, "Antecedentes médicos/quirúrgicos:", contentW, pageW);
      for (const a of antecedentesMedicos) {
        const partes = [a.tipo, a.descripcion, a.fecha, a.anio, a.complicaciones, a.secuelas].filter(Boolean);
        y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
      }
    }
    if (antecedentesFamiliares.length > 0) {
      y = lineaConSalto(doc, margin, y, "Antecedentes familiares:", contentW, pageW);
      for (const a of antecedentesFamiliares) {
        const condicion = a.condicion === "otra" ? (a.otraCondicion || "Otra") : (CONDICIONES_MEDICAS_LABELS as any)[a.condicion] || a.condicion;
        const partes = [condicion, a.parentesco, a.edadDiagnostico && `edad: ${a.edadDiagnostico}`, a.observaciones].filter(Boolean);
        y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
      }
    }
    y += 4;
  }

  // Sección 2c: Situación clínica actual y condiciones activas
  const situacionClinica = (paciente as any).situacionClinicaActual || [];
  const condicionesActivas = (paciente as any).condicionesActivas || {};
  const detallesCondiciones = (paciente as any).detallesCondiciones || {};
  const tieneCondicionesActivas = Object.entries(condicionesActivas).some(([_, v]) => v);
  if (situacionClinica.length > 0 || tieneCondicionesActivas) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("2c. Situación clínica actual y condiciones activas", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (situacionClinica.length > 0) {
      for (const s of situacionClinica) {
        const tipo = (TIPOS_SITUACION_CLINICA_LABELS as any)[s.tipo] || s.tipo;
        const partes = [tipo, s.fecha, s.motivo, s.servicio, s.diagnostico, s.observaciones].filter(Boolean);
        y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
      }
    }
    if (tieneCondicionesActivas) {
      const activas = Object.entries(condicionesActivas)
        .filter(([_, v]) => v)
        .map(([k]) => (CONDICIONES_MEDICAS_LABELS as any)[k] || k);
      y = lineaConSalto(doc, margin, y, `Condiciones activas: ${activas.join(", ") || "Ninguna"}`, contentW, pageW);
      for (const [k, d] of Object.entries(detallesCondiciones) as [string, any][]) {
        if (!condicionesActivas[k]) continue;
        const partes = [d?.estadio && `Estadio: ${d.estadio}`, d?.datos && `Datos: ${d.datos}`, d?.observaciones].filter(Boolean);
        if (partes.length > 0) {
          y = lineaConSalto(doc, margin, y, `  - ${(CONDICIONES_MEDICAS_LABELS as any)[k] || k}: ${partes.join("; ")}`, contentW, pageW);
        }
      }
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

  const medsRegistro = (paciente as any).medicamentosRegistro || [];
  const supsRegistro = (paciente as any).suplementos || [];
  if (medsRegistro.length > 0) {
    y = lineaConSalto(doc, margin, y, "Medicamentos registrados:", contentW, pageW);
    for (const m of medsRegistro) {
      const partes = [
        m.principioActivo,
        m.dosis && `${m.dosis} ${m.unidad || ""}`,
        m.via,
        m.frecuencia,
        m.horario,
        m.estado,
        m.motivo && `Indicación: ${m.motivo}`,
      ].filter(Boolean);
      y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
    }
  } else {
    y = lineaConSalto(doc, margin, y, `Medicamentos: ${textoSi(paciente.medicamentos)}`, contentW, pageW);
  }
  if (supsRegistro.length > 0) {
    y = lineaConSalto(doc, margin, y, "Suplementos registrados:", contentW, pageW);
    for (const s of supsRegistro) {
      const partes = [s.nombre, s.marca, s.dosis, s.frecuencia, s.horario, s.objetivo && `Objetivo: ${s.objetivo}`].filter(Boolean);
      y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
    }
  } else {
    y = lineaConSalto(doc, margin, y, `Suplementos: ${textoSi(paciente.suplementosTexto)}`, contentW, pageW);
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
        const detalle = [
          v.frecuencia || (k === "agua" ? "Sí" : "Activo"),
          v.cantidad ? `${v.cantidad}${v.unidad ? ` ${v.unidad}` : ""}` : "",
        ].filter(Boolean).join(" · ");
        y = lineaConSalto(doc, margin, y, `• ${labels[k] || k}: ${detalle}`, contentW, pageW);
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
      const partes = [
        e.tipo,
        e.duracionMin && `${e.duracionMin} min`,
        e.diasSemana && `${e.diasSemana} d/sem`,
        e.intensidad && `Intensidad ${e.intensidad.charAt(0).toUpperCase()}${e.intensidad.slice(1)}`,
        e.rpe && `RPE ${e.rpe}/10`,
        e.horario,
        e.esEstructurado && "Estructurado",
      ].filter(Boolean);
      y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
    }
    y += 4;
  }

  // Sección 4d: Hidratación
  const hid = (paciente as any).hidratacion;
  if (hid && (hid.cantidad || hid.tipoBebida || hid.estimacionTotal)) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("4d. Hidratación", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    const totalEstimado = String(hid.estimacionTotal || "").trim();
    const totalTexto =
      totalEstimado && /^\d+([.,]\d+)?$/.test(totalEstimado)
        ? `${totalEstimado} litros`
        : totalEstimado;
    const partes = [
      hid.cantidad && `${hid.cantidad} ${hid.unidad || ""}`,
      hid.tipoBebida && `Tipo: ${hid.tipoBebida}`,
      totalTexto && `Total estimado: ${totalTexto}`,
    ].filter(Boolean);
    y = lineaConSalto(doc, margin, y, partes.join(" — "), contentW, pageW);
    y += 4;
  }

  // Sección 4e: Síntomas y Estilo de Vida
  const sint = (paciente as any).sintomas || {};
  const tieneSintomas = Object.values(sint).some((v: any) => v === true || (typeof v === "string" && v)) ||
    (paciente as any).colorOrina || (paciente as any).ansiedadAlimentaria?.activo ||
    (paciente as any).calidadSueno?.calidad || (paciente as any).frecuenciaEvacuaciones || (paciente as any).escalaBristol;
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

    const nombresSintomas: Record<string, string> = {
      reflujo: "Reflujo", cefalea: "Cefalea", nauseas: "Náuseas", vomitos: "Vómitos",
      distension: "Distensión", dolorAbdominal: "Dolor abdominal", diarrea: "Diarrea", estrenimiento: "Estreñimiento",
    };
    const activos = Object.entries(sint)
      .filter(([k, v]) => k !== "otros" && v === true)
      .map(([k]) => nombresSintomas[k] || k);
    if (sint.otros) activos.push(sint.otros);
    if (activos.length > 0) {
      y = lineaConSalto(doc, margin, y, `Síntomas: ${activos.join(", ")}`, contentW, pageW);
    }

    const labels: Record<string, string> = {
      transparente: "Transparente", amarillo_claro: "Amarillo claro", amarillo_oscuro: "Amarillo oscuro", marron: "Marrón", rojo: "Rojo",
      buena: "Buena", regular: "Regular", mala: "Mala",
    };

    if ((paciente as any).frecuenciaEvacuaciones) {
      y = lineaConSalto(doc, margin, y, `Frecuencia evacuaciones: ${(paciente as any).frecuenciaEvacuaciones}`, contentW, pageW);
    }
    if ((paciente as any).escalaBristol) {
      y = lineaConSalto(doc, margin, y, `Escala de Bristol: tipo ${(paciente as any).escalaBristol}`, contentW, pageW);
    }
    if ((paciente as any).colorOrina) {
      y = lineaConSalto(doc, margin, y, `Color de orina: ${labels[(paciente as any).colorOrina] || (paciente as any).colorOrina}`, contentW, pageW);
    }
    if ((paciente as any).ansiedadAlimentaria?.activo) {
      const ans = (paciente as any).ansiedadAlimentaria;
      y = lineaConSalto(doc, margin, y, `Ansiedad alimentaria: ${ans.vecesSemana || 0} vez/veces por semana`, contentW, pageW);
    }
    if ((paciente as any).calidadSueno?.calidad) {
      const sue = (paciente as any).calidadSueno;
      y = lineaConSalto(doc, margin, y, `Sueño: ${sue.horas || ""} h — ${labels[sue.calidad] || sue.calidad}`, contentW, pageW);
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
  if (anamnesisData?.frecuenciaConsumo?.diasPorSemana) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("7. Frecuencia de consumo", margin, y);
    y += 6;

    const freq = anamnesisData.frecuenciaConsumo.diasPorSemana;
    const activos = Object.entries(freq)
      .filter(([_, v]) => (v as number) > 0)
      .map(([k, v]) => `${k}: ${v}/7`);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (activos.length > 0) {
      y = lineaConSalto(doc, margin, y, activos.join(" | "), contentW, pageW);
    } else {
      y = lineaConSalto(doc, margin, y, "No se registraron consumos frecuentes.", contentW, pageW);
    }

    if (anamnesisData.frecuenciaConsumo.frutas?.tipos?.length > 0) {
      y = lineaConSalto(
        doc, margin, y,
        `Frutas frecuentes: ${anamnesisData.frecuenciaConsumo.frutas.tipos.join(", ")}`,
        contentW, pageW,
      );
    }
    if (anamnesisData.frecuenciaConsumo.frutas?.presupuesto) {
      y = lineaConSalto(
        doc, margin, y,
        `Presupuesto frutas: ${anamnesisData.frecuenciaConsumo.frutas.presupuesto}`,
        contentW, pageW,
      );
    }
    y += 4;
  }

  // Sección 7b: Detalle de frutas y verduras
  if (anamnesisData?.frutasDetalle?.vecesSemana > 0 || anamnesisData?.frutasDetalle?.cuales ||
      anamnesisData?.verdurasDetalle?.vecesSemana > 0 || anamnesisData?.verdurasDetalle?.cuales) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("7b. Detalle de Frutas y Verduras", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (anamnesisData.frutasDetalle?.vecesSemana > 0) {
      y = lineaConSalto(doc, margin, y, `Frutas: ${anamnesisData.frutasDetalle.vecesSemana} veces por semana`, contentW, pageW);
    }
    if (anamnesisData.frutasDetalle?.cuales) {
      const cuales = anamnesisData.frutasDetalle.cuales.length > 200
        ? anamnesisData.frutasDetalle.cuales.substring(0, 200) + "..."
        : anamnesisData.frutasDetalle.cuales;
      y = lineaConSalto(doc, margin, y, `Frutas consumidas: ${cuales}`, contentW, pageW);
    }
    if (anamnesisData.verdurasDetalle?.vecesSemana > 0) {
      y = lineaConSalto(doc, margin, y, `Verduras: ${anamnesisData.verdurasDetalle.vecesSemana} veces por semana`, contentW, pageW);
    }
    if (anamnesisData.verdurasDetalle?.cuales) {
      y = lineaConSalto(doc, margin, y, `Verduras consumidas: ${anamnesisData.verdurasDetalle.cuales}`, contentW, pageW);
    }
    y += 4;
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

    const antro = [
      `Peso: ${registro.peso} kg`,
      `Talla: ${registro.talla} cm`,
      `IMC: ${registro.imc} — ${registro.clasificacionIMC}`,
      `Circunferencia Braquial (CB): ${registro.circunferenciaBraquial || registro.brazo || "—"} cm`,
      `Pantorrilla: ${registro.pantorrilla || "—"} cm`,
      `Muslo: ${registro.muslo || "—"} cm`,
      `Cintura: ${registro.cintura || "—"} cm`,
      `Cadera: ${registro.cadera || "—"} cm`,
      `% Grasa corporal: ${registro.grasaCorporal || "—"}%`,
      `Masa magra: ${registro.masaMagra || "—"} kg`,
      `FFMI: ${registro.ffmi || "—"}`,
      `Reserva proteica (CB): ${registro.reservaProteica || "—"}`,
      `Masa muscular (pantorrilla): ${registro.masaMuscularPantorrilla || "—"}`,
      `Diagnóstico antropométrico: ${registro.diagnosticoAntropometrico || "—"}`,
    ];
    if (registro.resumenConsulta) {
      antro.push(`Cierre de consulta: ${registro.resumenConsulta}`);
    }
    for (const a of antro) {
      y = lineaConSalto(doc, margin, y, a, contentW, pageW);
    }
    y += 4;
  }

  // Sección 8b: Exámenes bioquímicos
  const examenesBioq = (paciente as any).examenesBioquimicos;
  if (examenesBioq && examenesBioq.disponibilidad === "si" && (examenesBioq.examenes?.length > 0 || examenesBioq.historial?.length > 0)) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("8b. Exámenes bioquímicos", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    if (examenesBioq.examenes?.length > 0) {
      for (const ex of examenesBioq.examenes) {
        const partes = [ex.parametro, ex.resultado && `${ex.resultado} ${ex.unidad || ""}`, ex.interpretacion, ex.fecha].filter(Boolean);
        y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
      }
    }
    if (examenesBioq.historial?.length > 0) {
      y = lineaConSalto(doc, margin, y, "Historial:", contentW, pageW);
      for (const h of examenesBioq.historial) {
        const resumen = h.examenes.map((ex: any) => `${ex.parametro}${ex.resultado ? `=${ex.resultado}` : ""}`).join(", ");
        y = lineaConSalto(doc, margin, y, `• ${h.fecha}: ${resumen}`, contentW, pageW);
      }
    }
    y += 4;
  }

  // Sección 8c: Valoración nutricional
  const valNut = (paciente as any).valoracionNutricional;
  if (valNut) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("8c. Valoración nutricional", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    const mapaEstado: Record<string, string> = {
      no_evaluado: "No evaluado",
      sin_hallazgos: "Sin hallazgos",
      hallazgo_presente: "Hallazgo presente",
      dato_desconocido: "Dato desconocido",
      si: "Hallazgo presente",
      no: "No evaluado",
      pendientes: "Dato desconocido",
      no_dispone: "Dato desconocido",
    };
    y = lineaConSalto(doc, margin, y, `Estado: ${mapaEstado[valNut.evaluado] || valNut.evaluado}`, contentW, pageW);
    const factoresActivos = Object.entries(valNut.factores || {}).filter(([_, f]: [string, any]) => f?.activo);
    if (factoresActivos.length > 0) {
      for (const [key, f] of factoresActivos) {
        const label = (FACTORES_RIESGO_LABELS as any)[key] || key;
        const detalles = (f as any).detalles ? ` (${(f as any).detalles})` : "";
        y = lineaConSalto(doc, margin, y, `• ${label}${detalles}`, contentW, pageW);
      }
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
