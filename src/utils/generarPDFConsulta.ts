/* eslint-disable @typescript-eslint/no-explicit-any */
import jsPDF from "jspdf";
import { applyPlugin } from "jspdf-autotable";
import { aFechaLocal } from "utils/fechas";
import {
  CONDICIONES_MEDICAS_LABELS,
  TIPOS_SITUACION_CLINICA_LABELS,
  FACTORES_RIESGO_LABELS,
  TIPO_ANTECEDENTE_LABELS,
  AMBITO_ATENCION_LABELS,
  POBLACION_OBJETIVO_LABELS,
} from "views/admin/pacientes/types";
import { ALIMENTOS } from "data/alimentos";
import { etiquetaSintoma, SINTOMAS_ALERTA } from "data/sintomatologia";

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

/** ¿El adjunto es una imagen que jsPDF sabe insertar (PNG/JPEG)? */
function formatoImagen(src: string): "PNG" | "JPEG" | null {
  const m = /^data:image\/(png|jpe?g|jpg);base64,/i.exec(src || "");
  if (m) return m[1].toLowerCase() === "png" ? "PNG" : "JPEG";
  const ext = (src || "").split("?")[0];
  if (/\.png$/i.test(ext)) return "PNG";
  if (/\.(jpe?g)$/i.test(ext)) return "JPEG";
  return null;
}

async function cargarHtmlImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagen no cargable"));
    img.src = src;
  });
}

function dimensionesImagen(src: string): Promise<{ ancho: number; alto: number }> {
  return cargarHtmlImagen(src).then((img) => ({
    ancho: img.naturalWidth || 0,
    alto: img.naturalHeight || 0,
  }));
}

/** Reencripta formatos que jsPDF no entiende (webp/gif/heic...) a JPEG. */
async function reconvertirImagen(src: string): Promise<string | null> {
  try {
    const img = await cargarHtmlImagen(src);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (!w || !h) return null;
    const max = 1600;
    if (w > max || h > max) {
      const escala = Math.min(max / w, max / h);
      w = Math.round(w * escala);
      h = Math.round(h * escala);
    }
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL("image/jpeg", 0.85);
  } catch {
    return null;
  }
}

/**
 * Dibuja un adjunto (foto/informe) en el PDF y devuelve la nueva posición Y.
 * Si no es una imagen soportada, sólo deja el nombre del archivo.
 */
async function dibujarAdjunto(
  doc: jsPDF,
  archivo: string,
  nombre: string | undefined,
  x: number,
  y: number,
  maxW: number,
  maxH: number,
  pageW: number,
): Promise<number> {
  let fuente = archivo;
  let formato = formatoImagen(archivo);
  if (!formato && /^data:image\//i.test(archivo || "")) {
    const convertido = await reconvertirImagen(archivo);
    if (convertido) {
      fuente = convertido;
      formato = "JPEG";
    }
  }
  if (formato) {
    try {
      const { ancho, alto } = await dimensionesImagen(fuente);
      if (ancho > 0 && alto > 0) {
        let w = maxW;
        let h = (alto / ancho) * w;
        if (h > maxH) {
          h = maxH;
          w = (ancho / alto) * h;
        }
        if (y + h > PAGE_BOTTOM - MARGIN_BOTTOM) {
          doc.addPage();
          y = 15;
        }
        doc.addImage(fuente, formato, x, y, w, h);
        y += h + 3;
      }
    } catch {
      /* si no se pudo decodificar, seguimos sólo con el nombre */
    }
  }
  if (nombre) {
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    y = lineaConSalto(doc, x, y, `📎 ${nombre}`, maxW, pageW);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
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
    ...(paciente.representante ? [`Representante: ${paciente.representante}`] : []),
    `Motivo de consulta: ${textoSi(paciente.motivoConsulta)}`,
    ...((paciente as any).motivoConsultaDetalle
      ? [`Motivo de consulta (detalle): ${(paciente as any).motivoConsultaDetalle}`]
      : []),
    ...((paciente as any).ambitoAtencion?.length
      ? [`Ámbito de atención: ${(paciente as any).ambitoAtencion.map((a: string) => (AMBITO_ATENCION_LABELS as any)[a] || a).join(", ")}`]
      : []),
    ...((paciente as any).poblacionObjetivo?.length
      ? [`Tipo de paciente: ${(paciente as any).poblacionObjetivo.map((p: string) => (POBLACION_OBJETIVO_LABELS as any)[p] || p).join(", ")}`]
      : []),
    ...(paciente.tipoPaciente
      ? [`Convenio: ${paciente.tipoPaciente === "sitssa" ? "SITSSA" : `Privado${paciente.convenio ? ` — ${paciente.convenio}` : ""}`}`]
      : []),
    ...(paciente.comentariosExtra ? [`Comentarios extra: ${paciente.comentariosExtra}`] : []),
  ];

  for (const d of datosGen) {
    y = lineaConSalto(doc, margin, y, d, contentW, pageW);
  }

  // Sección 1b: Datos por población (campos específicos)
  const camposPob = (paciente as any).camposPoblacion;
  if (camposPob) {
    const bloques: { etiqueta: string; campos: any[][] }[] = [
      {
        etiqueta: "Pediátrico",
        campos: camposPob.pediatrico
          ? [
              ["Peso al nacimiento", camposPob.pediatrico.pesoNacimiento],
              ["Talla al nacimiento", camposPob.pediatrico.tallaNacimiento],
              ["Semanas de gestación", camposPob.pediatrico.semanasGestacion],
              ["Prematuro", camposPob.pediatrico.prematuro ? "Sí" : ""],
              ["Medición", camposPob.pediatrico.tipoMedicion === "longitud" ? "Longitud" : camposPob.pediatrico.tipoMedicion === "estatura" ? "Estatura" : ""],
              ["Responsable", camposPob.pediatrico.responsableCuidado],
            ]
          : [],
      },
      {
        etiqueta: "Adolescente",
        campos: camposPob.adolescente
          ? [
              ["Etapa de desarrollo", camposPob.adolescente.etapaDesarrollo],
              ["Observaciones", camposPob.adolescente.observaciones],
            ]
          : [],
      },
      {
        etiqueta: "Adulto mayor",
        campos: camposPob.adultoMayor
          ? [
              ["Polifarmacia", camposPob.adultoMayor.polifarmacia ? "Sí" : ""],
              ["Riesgo de caídas", camposPob.adultoMayor.riesgoCaidas ? "Sí" : ""],
              ["Dependencia funcional", camposPob.adultoMayor.dependenciaFuncional],
              ["Observaciones", camposPob.adultoMayor.observaciones],
            ]
          : [],
      },
      {
        etiqueta: "Embarazo",
        campos: camposPob.embarazo
          ? [
              ["Semanas de gestación", camposPob.embarazo.semanasGestacion],
              ["FUM", camposPob.embarazo.fechaUltimaMenstruacion],
              ["Gestas", camposPob.embarazo.numeroGestas],
              ["Partos", camposPob.embarazo.numeroPartos],
              ["Observaciones", camposPob.embarazo.observaciones],
            ]
          : [],
      },
      {
        etiqueta: "Lactancia",
        campos: camposPob.lactancia
          ? [
              ["Meses de lactancia", camposPob.lactancia.mesesLactancia],
              ["Tipo", camposPob.lactancia.tipoLactancia === "exclusiva" ? "Exclusiva" : camposPob.lactancia.tipoLactancia === "mixta" ? "Mixta" : camposPob.lactancia.tipoLactancia === "complementaria" ? "Complementaria" : ""],
              ["Observaciones", camposPob.lactancia.observaciones],
            ]
          : [],
      },
    ].filter((b) => b.campos.some(([_, v]) => v));

    if (bloques.length > 0) {
      y += 2;
      y = verificarSalto(doc, y, pageW);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(107, 0, 179);
      doc.text("1b. Datos por población", margin, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      for (const b of bloques) {
        y = lineaConSalto(doc, margin, y, `${b.etiqueta}:`, contentW, pageW);
        for (const [etiqueta, valor] of b.campos) {
          if (valor) {
            y = lineaConSalto(doc, margin, y, `  - ${etiqueta}: ${valor}`, contentW, pageW);
          }
        }
      }
      y += 2;
    }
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
        const tipoLabel = (TIPO_ANTECEDENTE_LABELS as any)[a.tipo] || a.tipo;
        const partes = [tipoLabel, a.descripcion, a.fecha, a.anio, a.complicaciones && `Complicaciones: ${a.complicaciones}`, a.secuelas && `Secuelas: ${a.secuelas}`].filter(Boolean);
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
    if (horarios.length > 0 || r.actividades || r.intervaloEntreComidas || r.ingestaNocturna || r.relacionEntrenamiento || (r.otrasComidas || []).length > 0) {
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
      if (r.intervaloEntreComidas) {
        y = lineaConSalto(doc, margin, y, `Intervalo aproximado entre comidas: ${r.intervaloEntreComidas}`, contentW, pageW);
      }
      if (r.ingestaNocturna) {
        y = lineaConSalto(doc, margin, y, `Ingesta nocturna: ${r.ingestaNocturna}`, contentW, pageW);
      }
      if (r.relacionEntrenamiento) {
        y = lineaConSalto(doc, margin, y, `Relación con entrenamiento: ${r.relacionEntrenamiento}`, contentW, pageW);
      }
      if ((r.otrasComidas || []).length > 0) {
        y = lineaConSalto(doc, margin, y, "Otras comidas / meriendas:", contentW, pageW);
        for (const c of r.otrasComidas) {
          const reg = c.regularidad === "fijo" ? "Horario fijo" : c.regularidad === "variable" ? "Variable" : c.regularidad === "irregular" ? "Irregular" : "";
          const partes = [c.nombre || "Sin nombre", c.hora, reg].filter(Boolean);
          y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
        }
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
    (paciente as any).calidadSueno?.calidad || (paciente as any).calidadSueno?.horas ||
    (paciente as any).frecuenciaEvacuaciones || (paciente as any).escalaBristol ||
    (paciente as any).detallesSintomas || (paciente as any).ansiedadAlimentaria?.momentos?.length;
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
      if ((ans.momentos || []).length > 0) {
        y = lineaConSalto(doc, margin, y, `Momentos de ansiedad (horas): ${ans.momentos.join(", ")}`, contentW, pageW);
      }
    }
    if ((paciente as any).calidadSueno?.calidad || (paciente as any).calidadSueno?.horas) {
      const sue = (paciente as any).calidadSueno;
      y = lineaConSalto(doc, margin, y, `Sueño: ${sue.horas ? `${sue.horas} h` : ""}${sue.calidad ? ` — ${labels[sue.calidad] || sue.calidad}` : ""}`, contentW, pageW);
    }
    if ((paciente as any).detallesSintomas) {
      y = lineaConSalto(doc, margin, y, `Detalles adicionales (ansiedad / sueño): ${(paciente as any).detallesSintomas}`, contentW, pageW);
    }
    const materialEntregado = (paciente as any).materialEntregado;
    if (Array.isArray(materialEntregado) && materialEntregado.length > 0) {
      y = lineaConSalto(
        doc,
        margin,
        y,
        `Material educativo entregado: ${materialEntregado
          .map((m: any) => `${m.etiqueta}${m.fecha ? ` (${m.fecha})` : ""}`)
          .join(", ")}`,
        contentW,
        pageW
      );
    }
    y += 4;
  }

  // Sección 4f: Sintomatología y funciones fisiológicas (ficha de propuesta)
  {
    const sin = (paciente as any).sintomatologia;
    const marcadosSin: [string, any][] = sin?.sintomas
      ? Object.entries(sin.sintomas as Record<string, any>).filter(([, r]) => r?.marcado)
      : [];
    const tieneSintomatologia =
      !!sin &&
      (!!sin.esfuerzoEvacuar ||
        typeof sin.urgenciaEvacuatoria === "boolean" ||
        typeof sin.evacuacionIncompleta === "boolean" ||
        marcadosSin.length > 0);

    if (tieneSintomatologia) {
      y = verificarSalto(doc, y, pageW);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(107, 0, 179);
      doc.text("4f. Sintomatología y funciones fisiológicas", margin, y);
      y += 6;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);

      if (sin.esfuerzoEvacuar) {
        y = lineaConSalto(doc, margin, y, `Esfuerzo al evacuar: ${sin.esfuerzoEvacuar}`, contentW, pageW);
      }
      if (typeof sin.urgenciaEvacuatoria === "boolean") {
        y = lineaConSalto(doc, margin, y, `Urgencia evacuatoria: ${sin.urgenciaEvacuatoria ? "Sí" : "No"}`, contentW, pageW);
      }
      if (typeof sin.evacuacionIncompleta === "boolean") {
        y = lineaConSalto(doc, margin, y, `Evacuación incompleta: ${sin.evacuacionIncompleta ? "Sí" : "No"}`, contentW, pageW);
      }

      for (const [id, reg] of marcadosSin) {
        const partes = [
          reg.frecuencia && `Frec.: ${reg.frecuencia}`,
          reg.intensidad && `Intensidad: ${reg.intensidad}`,
          reg.tiempo && `Tiempo: ${reg.tiempo}`,
        ].filter(Boolean);
        y = lineaConSalto(
          doc, margin, y,
          `• ${etiquetaSintoma(id)}${partes.length ? ` — ${partes.join(" · ")}` : ""}`,
          contentW, pageW
        );
        if (reg.observaciones) {
          y = lineaConSalto(doc, margin, y, `   Observaciones: ${reg.observaciones}`, contentW, pageW);
        }
      }

      // Alertas clínicas (PDF §5): nunca se resuelven con recomendación automática.
      const alertas = marcadosSin.map(([id]) => SINTOMAS_ALERTA[id]).filter(Boolean);
      if (alertas.length > 0) {
        y = lineaConSalto(
          doc, margin, y,
          `⚠ Alerta clínica (requiere valoración profesional): ${alertas.join(", ")}`,
          contentW, pageW
        );
      }
      y += 4;
    }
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

  const nombreAlimento = (id: string) => ALIMENTOS.find((a) => a.id === id)?.nombre || id;
  const anamnesis = [
    `Alergias: ${textoSi(paciente.alergias)}`,
    `Preferencias alimentarias: ${textoSi(paciente.preferencias)}`,
    `Intolerancias: ${textoSi(paciente.intolerancias)}`,
    `Aversiones: ${textoSi(paciente.aversiones)}`,
    ...((paciente as any).preferenciasAlimentos?.length
      ? [`Alimentos preferidos: ${(paciente as any).preferenciasAlimentos.map(nombreAlimento).join(", ")}`]
      : []),
    ...((paciente as any).aversionesAlimentos?.length
      ? [`Alimentos evitados: ${(paciente as any).aversionesAlimentos.map(nombreAlimento).join(", ")}`]
      : []),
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
  if (examenesBioq && (examenesBioq.examenes?.length > 0 || examenesBioq.historial?.length > 0)) {
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("8b. Exámenes bioquímicos", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);

    // Etiqueta legible de la interpretación guardada.
    const etiquetaInterp = (v?: string): string => {
      const t = (v || "").trim().toLowerCase();
      if (t === "normal") return "Normal";
      if (t === "alto") return "Alto";
      if (t === "bajo") return "Bajo";
      if (t === "revision") return "Revisión profesional";
      return v || "";
    };

    // Datos generales de la ficha (selector de perfil + cabecera)
    const fichaEx = examenesBioq.ficha;
    if (fichaEx && (fichaEx.perfilId || fichaEx.laboratorio || fichaEx.muestra)) {
      const nombrePerfil =
        fichaEx.perfilNombre ||
        (fichaEx.perfilId ? `Perfil ${fichaEx.perfilId}` : "");
      const cabecera = [
        nombrePerfil,
        fichaEx.fecha && `Fecha: ${fichaEx.fecha}`,
        fichaEx.laboratorio && `Laboratorio: ${fichaEx.laboratorio}`,
        fichaEx.muestra && `Muestra: ${fichaEx.muestra}`,
      ]
        .filter(Boolean)
        .join(" · ");
      if (cabecera) {
        doc.setFont("helvetica", "bold");
        y = lineaConSalto(doc, margin, y, cabecera, contentW, pageW);
        doc.setFont("helvetica", "normal");
      }
      if (fichaEx.observaciones) {
        y = lineaConSalto(
          doc,
          margin,
          y,
          `Observaciones: ${fichaEx.observaciones}`,
          contentW,
          pageW,
        );
      }
    }

    if (examenesBioq.examenes?.length > 0) {
      for (const ex of examenesBioq.examenes) {
        const partes = [
          ex.parametro,
          ex.resultado && `${ex.resultado} ${ex.unidad || ""}`,
          ex.interpretacion && etiquetaInterp(ex.interpretacion),
          ex.referencia && `Ref.: ${ex.referencia}`,
          !fichaEx && ex.fecha,
          !fichaEx && ex.laboratorio && `Laboratorio: ${ex.laboratorio}`,
        ].filter(Boolean);
        y = lineaConSalto(doc, margin, y, `• ${partes.join(" — ")}`, contentW, pageW);
        if (ex.observaciones) {
          y = lineaConSalto(doc, margin, y, `   Observaciones: ${ex.observaciones}`, contentW, pageW);
        }
        if (ex.archivo) {
          y = await dibujarAdjunto(doc, ex.archivo, ex.archivoNombre || "Adjunto del examen", margin, y + 1, contentW / 2, 70, pageW);
          y += 2;
        }
      }
    }
    if (examenesBioq.historial?.length > 0) {
      y = lineaConSalto(doc, margin, y, "Historial:", contentW, pageW);
      for (const h of examenesBioq.historial) {
        const conResultado = (h.examenes || []).filter((x: any) =>
          String(x.resultado || "").trim() !== "",
        );
        const total = (h.examenes || []).length;
        const cab = [
          h.fecha,
          h.perfilNombre || (h.perfilId ? `Perfil ${h.perfilId}` : ""),
          h.laboratorio && `Laboratorio: ${h.laboratorio}`,
          h.muestra && `Muestra: ${h.muestra}`,
        ]
          .filter(Boolean)
          .join(" · ");
        y = lineaConSalto(
          doc,
          margin,
          y,
          `• ${cab} — ${conResultado.length}/${total} parámetro(s) con resultado`,
          contentW,
          pageW,
        );
        if (conResultado.length === 0) {
          y = lineaConSalto(
            doc,
            margin,
            y,
            "   Sin resultados cargados.",
            contentW,
            pageW,
          );
        }
        for (const ex of conResultado) {
          const partes = [
            `${ex.parametro}: ${ex.resultado}${ex.unidad ? ` ${ex.unidad}` : ""}`,
            ex.interpretacion && etiquetaInterp(ex.interpretacion),
            ex.referencia && `Ref.: ${ex.referencia}`,
          ].filter(Boolean);
          y = lineaConSalto(
            doc,
            margin,
            y,
            `   ${partes.join(" · ")}`,
            contentW,
            pageW,
          );
        }
        if (h.observaciones) {
          y = lineaConSalto(doc, margin, y, `   Observaciones: ${h.observaciones}`, contentW, pageW);
        }
        for (const ex of h.examenes || []) {
          if (ex.archivo) {
            y = await dibujarAdjunto(doc, ex.archivo, ex.archivoNombre || `${ex.parametro} — adjunto`, margin, y + 1, contentW / 2, 70, pageW);
            y += 2;
          }
        }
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

  if (typeof (paciente as any).objetivos === "string" && (paciente as any).objetivos) {
    y = lineaConSalto(doc, margin, y, limpiarTexto((paciente as any).objetivos), contentW, pageW);
  } else if (paciente.objetivos && paciente.objetivos.length > 0) {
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

  // Sección 11b: Historial de cierres de consulta
  let registrosCierres: any[] = [];
  try {
    const rawRegistros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
    if (Array.isArray(rawRegistros)) {
      registrosCierres = rawRegistros
        .filter(
          (r: any) =>
            String(r.pacienteId) === String(pacienteId) &&
            (r.resumenConsulta || r.observacionesEnfoque),
        )
        .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
    }
  } catch {
    /* ignore */
  }

  if (registrosCierres.length > 0) {
    y += 4;
    y = verificarSalto(doc, y, pageW);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(107, 0, 179);
    doc.text("11b. Historial de cierres de consulta", margin, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 0);
    for (const c of registrosCierres) {
      const fecha = c.fecha ? aFechaLocal(c.fecha).toLocaleString("es-ES") : "";
      y = lineaConSalto(doc, margin, y, `${fecha || "Sin fecha"}`, contentW, pageW);
      if (c.resumenConsulta) {
        y = lineaConSalto(doc, margin, y, `  Resumen y material: ${limpiarTexto(c.resumenConsulta)}`, contentW, pageW);
      }
      if (c.observacionesEnfoque) {
        y = lineaConSalto(doc, margin, y, `  Observaciones / enfoque: ${limpiarTexto(c.observacionesEnfoque)}`, contentW, pageW);
      }
      y += 2;
    }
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
