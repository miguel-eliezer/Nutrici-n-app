import {
  CONDICIONES_CLINICAS,
  SITUACIONES_CLINICAS,
} from "data/condicionesClinicas";
import { normalizarMedicamento } from "data/medicamentosComunes";
import {
  MARCADORES_PROTEICOS_VISCERALES,
  PCR_DEF,
  ParametroBioquimico,
  GRUPOS_BIOQUIMICOS,
  GrupoBioquimicoDef,
  RangoReferencia,
  getParametroDef,
} from "data/parametrosBioquimicos";

export function debeEvaluarEstadoProteico(
  condiciones: string[],
  situaciones: string[]
): boolean {
  const cond = CONDICIONES_CLINICAS.some(
    (c) => c.activaEvaluacionProteica && condiciones.includes(c.clave)
  );
  const sit = SITUACIONES_CLINICAS.some(
    (s) => s.activaEvaluacionProteica && situaciones.includes(s.clave)
  );
  return cond || sit;
}

export function precargarCondicionesDesdeAppApf(
  app: any,
  apf: any
): string[] {
  const resultado: string[] = [];
  CONDICIONES_CLINICAS.forEach((c) => {
    if (!c.precargarDesde) return;
    if (app?.[c.precargarDesde] || apf?.[c.precargarDesde]) {
      if (!resultado.includes(c.clave)) resultado.push(c.clave);
    }
  });
  return resultado;
}

export function esMarcadorProteico(id: string): boolean {
  return (
    MARCADORES_PROTEICOS_VISCERALES.some((m) => m.clave === id) ||
    id === PCR_DEF.clave
  );
}

function parsearNumero(valor: string): number | null {
  if (!valor) return null;
  const v = parseFloat(String(valor).replace(",", "."));
  if (isNaN(v)) return null;
  return v;
}

export type CategoriaMarcador = "normal" | "leve" | "moderada" | "severa";

export function clasificarMarcador(
  clave: string,
  valor: number
): { categoria: CategoriaMarcador; texto: string } | null {
  const marcador = MARCADORES_PROTEICOS_VISCERALES.find(
    (m) => m.clave === clave
  );
  if (!marcador) return null;
  const { normal, leve, moderada } = marcador.umbrales;
  let categoria: CategoriaMarcador;
  if (marcador.normalInclusivo ? valor >= normal : valor > normal) {
    categoria = "normal";
  } else if (valor >= leve) {
    categoria = "leve";
  } else if (valor >= moderada) {
    categoria = "moderada";
  } else {
    categoria = "severa";
  }
  const texto =
    categoria === "normal"
      ? "Normal / adecuado"
      : categoria === "leve"
        ? "Disminuida / depleción leve según clasificación bioquímica"
        : categoria === "moderada"
          ? "Disminuida / depleción moderada según clasificación bioquímica"
          : "Disminuida / depleción severa según clasificación bioquímica";
  return { categoria, texto };
}

// ── Clasificación genérica por rangos declarativos ────────────────

export function clasificarPorRangos(
  rangos: RangoReferencia[],
  valor: number
): { categoria: string; texto: string } | null {
  for (const r of rangos) {
    const desde = r.desde ?? -Infinity;
    const hasta = r.hasta ?? Infinity;
    if (valor >= desde && valor <= hasta) {
      return { categoria: r.categoria, texto: r.texto };
    }
  }
  return null;
}

export function clasificarParametro(
  id: string,
  valor: number
): { categoria: string; texto: string } | null {
  const def = getParametroDef(id);
  if (!def?.rangos || def.rangos.length === 0) return null;
  return clasificarPorRangos(def.rangos, valor);
}

// ── Grupos activados por condiciones clínicas ─────────────────────

export function gruposActivados(condiciones: string[]): GrupoBioquimicoDef[] {
  return GRUPOS_BIOQUIMICOS.filter(
    (g) => g.condiciones.length > 0 &&
      g.condiciones.some((c) => condiciones.includes(c))
  );
}

export interface InterpretacionParametro {
  id: string;
  etiqueta: string;
  valor: string;
  unidad: string;
  resultado: string | null;
  nota?: string;
}

export function interpretarParametros(
  parametros: ParametroBioquimico[]
): InterpretacionParametro[] {
  const resultados: InterpretacionParametro[] = [];
  parametros.forEach((reg) => {
    if (!reg.valor) return;
    const def = getParametroDef(reg.id);
    const numero = parsearNumero(reg.valor);
    const resultado = numero !== null ? clasificarParametro(reg.id, numero) : null;
    resultados.push({
      id: reg.id,
      etiqueta: def?.etiqueta || PCR_DEF.etiqueta || reg.id,
      valor: reg.valor,
      unidad: reg.unidad || def?.unidad || "",
      resultado: resultado ? resultado.texto : null,
      nota: def?.nota,
    });
  });
  return resultados;
}

// ── Interpretación del perfil diabético especial (HbA1c vs objetivo) ──

export interface InterpretacionHbA1c {
  resultado: string | null;
  nota: string | null;
}

export function interpretarHbA1cParaDiabetico(
  hba1cValor: string,
  objetivoHbA1c: string
): InterpretacionHbA1c {
  const numero = parsearNumero(hba1cValor);
  if (numero === null) return { resultado: null, nota: null };
  const objetivo = parsearNumero(objetivoHbA1c);
  if (objetivo !== null) {
    if (numero > objetivo + 0.01) {
      return {
        resultado: null,
        nota: `Control glucémico por encima del objetivo registrado (${objetivoHbA1c}%).`,
      };
    }
    if (numero < objetivo - 0.01) {
      return {
        resultado: null,
        nota: `Control glucémico por debajo del objetivo registrado (${objetivoHbA1c}%).`,
      };
    }
    return {
      resultado: null,
      nota: `Control glucémico en el objetivo registrado (${objetivoHbA1c}%).`,
    };
  }
  return { resultado: null, nota: null };
}

// ── Interpretación integrada de los marcadores proteicos (existente) ──

export interface InterpretacionProteicaResultado {
  resultadosBioquimicos: string[];
  marcadoresAlterados: { etiqueta: string; valor: string; unidad: string }[];
  pcr: { valor: string; elevada: boolean } | null;
  factoresPresentes: string[];
  advertencia: string | null;
  interpretacionClinica: string | null;
  lineasIntegracion: string[];
}

export function interpretarBioquimicosProteicos(
  parametros: ParametroBioquimico[],
  datos: {
    condiciones: string[];
    situaciones: string[];
    valoraciones: string[];
  }
): InterpretacionProteicaResultado {
  const resultadosBioquimicos: string[] = [];
  const marcadoresAlterados: {
    etiqueta: string;
    valor: string;
    unidad: string;
  }[] = [];
  let pcr: { valor: string; elevada: boolean } | null = null;

  MARCADORES_PROTEICOS_VISCERALES.forEach((m) => {
    const reg = parametros.find((p) => p.id === m.clave);
    if (!reg || !reg.valor) return;
    const num = parsearNumero(reg.valor);
    if (num === null) return;
    const res = clasificarMarcador(m.clave, num);
    const unidad = reg.unidad || m.unidad;
    resultadosBioquimicos.push(
      `${m.etiqueta}: ${reg.valor} ${unidad} → ${res ? res.texto : "sin clasificación"}`
    );
    if (res && res.categoria !== "normal") {
      marcadoresAlterados.push({
        etiqueta: m.etiqueta,
        valor: reg.valor,
        unidad,
      });
    }
  });

  const pcrReg = parametros.find((p) => p.id === PCR_DEF.clave);
  if (pcrReg && pcrReg.valor) {
    const num = parsearNumero(pcrReg.valor);
    if (num !== null) {
      pcr = { valor: pcrReg.valor, elevada: num > PCR_DEF.umbralElevada };
      const unidad = pcrReg.unidad || PCR_DEF.unidad;
      resultadosBioquimicos.push(
        `${PCR_DEF.etiqueta}: ${pcrReg.valor} ${unidad}${
          pcr.elevada
            ? " (elevado; marcador de inflamación, no de reserva proteica)"
            : " (marcador de inflamación; no se clasifica como reserva proteica)"
        }`
      );
    }
  }

  const factores: string[] = [];
  if (pcr?.elevada) factores.push("PCR elevada");
  if (datos.situaciones.includes("infeccion")) factores.push("Infección");
  if (datos.situaciones.includes("hospitalizacion")) factores.push("Hospitalización");
  if (datos.condiciones.includes("enfermedadHepatica")) factores.push("Enfermedad hepática");
  if (datos.condiciones.includes("enfermedadRenalCronica")) factores.push("Enfermedad renal");
  if (datos.valoraciones.includes("edemasAscitis")) factores.push("Edema/retención de líquidos");
  if (datos.valoraciones.includes("perdidasProteicas")) factores.push("Pérdidas proteicas");
  if (datos.situaciones.includes("estresMetabolico")) factores.push("Estrés metabólico");

  const advertencia =
    marcadoresAlterados.length > 0 && factores.length > 0
      ? "Resultado alterado. Interpretar con precaución debido a la presencia de factores clínicos que pueden modificar este marcador. No utilizar de forma aislada para diagnosticar desnutrición."
      : null;

  const interpretacionClinica =
    factores.length > 0
      ? `Resultado potencialmente influenciado por ${factores.join(", ").toLowerCase()}.`
      : null;

  const lineasIntegracion: string[] = [];
  const contextoInflamatorio =
    !!pcr?.elevada &&
    (datos.situaciones.includes("hospitalizacion") ||
      datos.situaciones.includes("infeccion") ||
      datos.situaciones.includes("sepsis"));
  if (marcadoresAlterados.length > 0 && contextoInflamatorio) {
    lineasIntegracion.push(
      "Alteración del marcador proteico visceral en contexto inflamatorio."
    );
  } else if (
    marcadoresAlterados.length > 0 &&
    !pcr?.elevada &&
    datos.valoraciones.includes("perdidaPesoSignificativa") &&
    (datos.valoraciones.includes("ingestaInsuficienteProlongada") ||
      datos.valoraciones.includes("perdidaMasaMuscular"))
  ) {
    lineasIntegracion.push(
      "El resultado aporta evidencia complementaria de deterioro nutricional, pero debe integrarse con el resto de criterios antes de establecer el diagnóstico."
    );
  } else if (marcadoresAlterados.length > 0) {
    lineasIntegracion.push(
      "Alteración del marcador proteico visceral; interpretar en el contexto clínico global y no de forma aislada."
    );
  }

  return {
    resultadosBioquimicos,
    marcadoresAlterados,
    pcr,
    factoresPresentes: factores,
    advertencia,
    interpretacionClinica,
    lineasIntegracion,
  };
}

export function esParametroDefinido(id: string): boolean {
  return !!getParametroDef(id);
}

export interface ClinicaLegacy {
  antecedentesClinicos: { condiciones: string[]; otras: string };
  situacionClinica: { situaciones: string[]; otras: string; valoraciones: string[] };
  parametrosBioquimicos: ParametroBioquimico[];
  evaluarProtVisceral: boolean;
  objetivoHbA1c: string;
}

function claveEnCondicionesClinicas(clave: string): boolean {
  return CONDICIONES_CLINICAS.some((c) => c.clave === clave);
}

const MAPA_SITUACION_NUEVA_A_LEGACY: Record<string, string> = {
  hospitalizacion: "hospitalizacion",
  cirugia_reciente: "cirugia",
  cirugia_programada: "cirugia",
  infeccion_activa: "infeccion",
  sepsis: "sepsis",
  traumatismo: "trauma",
  quemaduras: "quemaduras",
  estres_metabolico: "estresMetabolico",
  enfermedad_aguda_descompensada: "estresMetabolico",
  otra: "",
};

const MAPA_FACTOR_A_VALORACION_LEGACY: Record<string, string> = {
  perdidaPeso: "perdidaPesoSignificativa",
  disminucionIngesta: "ingestaInsuficienteProlongada",
  perdidaMuscular: "perdidaMasaMuscular",
  edemasAscitis: "edemasAscitis",
  riesgoCribado: "riesgoNutricionalElevado",
  sospechaDesnutricion: "sospechaDesnutricion",
};

function derivarCondicionesDesdeNuevos(pc: any): string[] {
  const resultado: string[] = [];
  if (pc?.app || pc?.apf) {
    precargarCondicionesDesdeAppApf(pc.app, pc.apf).forEach((c) => {
      if (!resultado.includes(c)) resultado.push(c);
    });
  }
  (pc?.antecedentesMedicos || []).forEach((a: any) => {
    if (a?.tipo === "enfermedad_cronica" && a?.descripcion) {
      const clave = CONDICIONES_CLINICAS.find((c) =>
        normalizarMedicamento(c.etiqueta) === normalizarMedicamento(a.descripcion)
      )?.clave;
      if (clave && !resultado.includes(clave)) resultado.push(clave);
    }
  });
  (pc?.antecedentesFamiliares || []).forEach((a: any) => {
    const clave = a?.condicion;
    if (clave && claveEnCondicionesClinicas(clave) && !resultado.includes(clave)) {
      resultado.push(clave);
    }
  });
  return resultado;
}

function derivarSituacionesDesdeNuevos(pc: any): string[] {
  const resultado: string[] = [];
  (pc?.situacionClinicaActual || []).forEach((s: any) => {
    const legacy = MAPA_SITUACION_NUEVA_A_LEGACY[s?.tipo];
    if (legacy && !resultado.includes(legacy)) resultado.push(legacy);
  });
  return resultado;
}

function derivarValoracionesDesdeNuevos(pc: any): string[] {
  const resultado: string[] = [];
  const factores = pc?.valoracionNutricional?.factores || {};
  Object.entries(factores).forEach(([k, v]: [string, any]) => {
    if (v?.activo) {
      const legacy = MAPA_FACTOR_A_VALORACION_LEGACY[k];
      if (legacy && !resultado.includes(legacy)) resultado.push(legacy);
    }
  });
  return resultado;
}

function derivarOtrasCondiciones(pc: any): string {
  const partes: string[] = [];
  if (pc?.antecedentesQuirurgicos) partes.push(pc.antecedentesQuirurgicos);
  (pc?.antecedentesMedicos || []).forEach((a: any) => {
    if (a?.tipo !== "enfermedad_cronica" && a?.descripcion) {
      partes.push(`${a.descripcion} (${a.tipo || "otro"})`);
    }
  });
  return partes.join("; ");
}

export function normalizarClinicaDesdeHistoria(pc: any): ClinicaLegacy {
  const condicionesLegacy: string[] = Array.isArray(pc?.antecedentesClinicos?.condiciones)
    ? pc.antecedentesClinicos.condiciones
    : [];
  const situacionesLegacy: string[] = Array.isArray(pc?.situacionClinica?.situaciones)
    ? pc.situacionClinica.situaciones
    : [];
  const valoracionesLegacy: string[] = Array.isArray(pc?.situacionClinica?.valoraciones)
    ? pc.situacionClinica.valoraciones
    : [];

  const condiciones =
    condicionesLegacy.length > 0
      ? condicionesLegacy
      : derivarCondicionesDesdeNuevos(pc);
  const situaciones =
    situacionesLegacy.length > 0
      ? situacionesLegacy
      : derivarSituacionesDesdeNuevos(pc);
  const valoraciones =
    valoracionesLegacy.length > 0
      ? valoracionesLegacy
      : derivarValoracionesDesdeNuevos(pc);

  let parametros: ParametroBioquimico[] = Array.isArray(pc?.parametrosBioquimicos)
    ? pc.parametrosBioquimicos
    : [];
  if (
    parametros.length === 0 &&
    pc?.examenesBioquimicos &&
    (pc.examenesBioquimicos.disponibilidad === "si" || pc.examenesBioquimicos.disponibilidad === "pendientes")
  ) {
    const agregar = (e: any, fechaDefault: string) => {
      const id = e.parametro || e.id;
      if (!id) return;
      parametros.push({
        id,
        valor: e.resultado || e.valor || "",
        unidad: e.unidad || "",
        fecha: e.fecha || fechaDefault || "",
      });
    };
    (pc.examenesBioquimicos.examenes || []).forEach((e: any) => agregar(e, ""));
    (pc.examenesBioquimicos.historial || []).forEach((h: any) => {
      (h.examenes || []).forEach((e: any) => agregar(e, h.fecha || ""));
    });
  }

  const evaluarProtVisceral =
    typeof pc?.evaluarProtVisceral === "boolean"
      ? pc.evaluarProtVisceral
      : debeEvaluarEstadoProteico(condiciones, situaciones);

  return {
    antecedentesClinicos: {
      condiciones,
      otras: pc?.antecedentesClinicos?.otras || derivarOtrasCondiciones(pc),
    },
    situacionClinica: {
      situaciones,
      otras: pc?.situacionClinica?.otras || "",
      valoraciones,
    },
    parametrosBioquimicos: parametros,
    evaluarProtVisceral,
    objetivoHbA1c: pc?.objetivoHbA1c || "",
  };
}
