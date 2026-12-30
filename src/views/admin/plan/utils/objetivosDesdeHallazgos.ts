/**
 * Sugerencia de objetivos nutricionales (página 5 del plan) a partir de
 * hallazgos de la historia clínica, síntomas y hábitos.
 *
 * Reglas (consistente con el flujo de "puntos a mejorar"):
 *  - solo propone: la nutricionista aprueba desde el selector;
 *  - no propone objetivos automáticos cuando la regla de síntoma exige
 *    personalización profesional (cruce clínico);
 *  - nunca sustituye objetivos ya escritos: el selector descarta los que
 *    ya existen por título;
 *  - cada objetivo lleva `origen` para trazabilidad (PDF ignora el campo).
 */
import { sugerirPuntosMejorar } from "./sugerenciasPagina4";
import { sugerirPuntosSintomatologia } from "./sintomatologiaReglas";
import type { ObjetivoPagina } from "../types";

export interface ContextoObjetivos {
  paciente: any;
  anamnesis?: any;
  clinica?: {
    antecedentesClinicos?: { condiciones?: string[]; otras?: string };
    objetivoHbA1c?: string;
  };
  metaProximaSesion?: string;
}

/** Metas estándar por condición clínica activa (hallazgos de la HC). */
const METAS_POR_CONDICION: {
  claves: string[];
  titulo: string;
  descripcion: string;
}[] = [
  {
    claves: ["diabetes", "prediabetes", "dm2"],
    titulo: "Control glucémico",
    descripcion:
      "Mantener la glucemia y la HbA1c en el objetivo individualizado; priorizar fibra y carbohidratos de bajo índice glucémico.",
  },
  {
    claves: ["dislipidemia", "hipercolesterolemia", "colesterol"],
    titulo: "Mejorar el perfil lipídico",
    descripcion:
      "Reducir grasas saturadas y aumentar la fibra soluble; reevaluar colesterol total y LDL en el próximo control.",
  },
  {
    claves: ["hipertension", "presion arterial", "hta"],
    titulo: "Control de la presión arterial",
    descripcion:
      "Reducir el sodio y aumentar el potasio (frutas y verduras) según tolerancia; mantener la PA en el rango objetivo.",
  },
  {
    claves: ["renal", "erc"],
    titulo: "Protección de la función renal",
    descripcion:
      "Ajustar proteína y sodio según el estadio renal; controlar creatinina y urea en el próximo control.",
  },
  {
    claves: ["hepatica", "higado"],
    titulo: "Cuidado de la función hepática",
    descripcion:
      "Evitar alcohol y medicamentos innecesarios; priorizar proteína de alta calidad según tolerancia.",
  },
  {
    claves: ["anemia"],
    titulo: "Corregir la anemia",
    descripcion:
      "Aumentar las fuentes de hierro con vitamina C; controlar hemoglobina y ferritina en el próximo control.",
  },
  {
    claves: ["gastrointestina", "colon", "reflujo", "gastritis"],
    titulo: "Tolerancia gastrointestinal",
    descripcion:
      "Fraccionar las comidas, evitar los desencadenantes identificados y registrar la evolución de los síntomas.",
  },
  {
    claves: ["cardiovascular"],
    titulo: "Reducir el riesgo cardiovascular",
    descripcion:
      "Priorizar grasas insaturadas y fibra soluble, limitar sodio y grasas saturadas; controlar peso y PA.",
  },
];

function normalizar(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/** Condiciones activas del paciente: etiquetas de la HC + claves booleanas. */
function condicionesActivas(ctx: ContextoObjetivos): string[] {
  const etiquetas = ctx.clinica?.antecedentesClinicos?.condiciones || [];
  const otras = ctx.clinica?.antecedentesClinicos?.otras || "";
  const app = ctx.paciente?.app || {};
  const clavesApp = Object.entries(app)
    .filter(([, v]) => v === true)
    .map(([k]) => k);
  return [...etiquetas, ...(otras ? [otras] : []), ...clavesApp];
}

/**
 * Genera objetivos candidatos para la página 5 del plan.
 */
export function sugerirObjetivosPagina5(
  ctx: ContextoObjetivos
): ObjetivoPagina[] {
  const resultado: ObjetivoPagina[] = [];
  const vistos = new Set<string>();
  const agregar = (titulo: string, descripcion: string, origen: string) => {
    const t = (titulo || "").trim();
    if (!t) return;
    const clave = normalizar(t);
    if (vistos.has(clave)) return;
    vistos.add(clave);
    resultado.push({ titulo: t, descripcion: descripcion || "", origen });
  };

  // 1) Condiciones clínicas activas → metas de control.
  const condiciones = condicionesActivas(ctx);
  for (const cond of condiciones) {
    const t = normalizar(cond);
    if (!t) continue;
    for (const meta of METAS_POR_CONDICION) {
      if (meta.claves.some((c) => t.includes(normalizar(c)))) {
        agregar(
          meta.titulo,
          meta.descripcion,
          `Hallazgo clínico: ${cond.trim()}`
        );
      }
    }
  }

  // 2) Objetivo de HbA1c personalizado.
  const hbA1c = (ctx.clinica?.objetivoHbA1c || "").trim();
  if (hbA1c) {
    agregar(
      "Control de HbA1c",
      `Objetivo individualizado definido en la historia clínica: ${hbA1c}.`,
      "Hallazgo clínico: laboratorio"
    );
  }

  // 3) Síntomas (solo reglas sin conflicto clínico).
  const puntosSintoma = sugerirPuntosSintomatologia(
    ctx.paciente?.sintomatologia,
    ctx.paciente?.app,
    ctx.paciente?.escalaBristol
  );
  puntosSintoma
    .filter((p) => !p.requierePersonalizacion)
    .forEach((p) =>
      agregar(
        p.titulo,
        p.descripcion,
        p.sintomasOrigen.length
          ? `Síntoma: ${p.sintomasOrigen.join(", ")}`
          : "Sintomatología del paciente"
      )
    );

  // 4) Bristol, hábitos, hidratación, sueño y ansiedad (sugerencias de estilo
  //    de vida ya aprobadas para "puntos a mejorar").
  try {
    const base = sugerirPuntosMejorar(ctx.paciente, ctx.anamnesis);
    (base.puntos || []).forEach((p) =>
      agregar(
        p.titulo,
        p.descripcion,
        "Historia clínica: hábitos y estilo de vida"
      )
    );
  } catch {
    /* sin anamnesis válida: se omiten estas sugerencias */
  }

  // 5) Meta antropométrica de la próxima sesión.
  const meta = (ctx.metaProximaSesion || "").trim();
  if (meta) {
    agregar("Meta antropométrica", meta, "Antropometría / próxima sesión");
  }

  return resultado;
}
