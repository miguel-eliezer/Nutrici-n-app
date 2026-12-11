/**
 * §3–§5 de la spec: cálculo energético configurable.
 * - §3: métodos Mifflin, factorial, kcal/kg, ingesta ajustada y personalizado.
 * - §4: campo "peso de cálculo" independiente del peso actual + pesos de referencia.
 * - §5: energía objetivo = método + estado nutricional + objetivo; el superávit/
 *   déficit es configurable (no fijo en código) y el GET se muestra por separado
 *   de la prescripción.
 * - §9/§10: advertencias y auditoría (método, fórmula, factores, peso usado,
 *   kcal calculadas vs prescritas).
 */
import type { ConfigEnergiaPlan } from "../types";

export interface AntropometriaBase {
  peso?: number | string;
  talla?: number | string;
  imc?: number | string;
  grasaCorporal?: number | string;
  ffmi?: number | string;
}

export interface PacienteBase {
  edad?: string;
  sexo?: string;
}

export interface DatosClinicosCalculo {
  paciente: { edad: string; sexo: string };
  antropometria: {
    peso: number;
    talla: number;
    imc: number;
    grasaCorporal: number;
    ffmi: number;
  };
}

/**
 * Combina el snapshot del plan con los datos clínicos vigentes. Conserva edad y
 * antropometría históricas válidas; el sexo de la ficha vigente prevalece para
 * evitar calcular con un dato demográfico corregido posteriormente.
 */
export function resolverDatosClinicosCalculo(
  pacientePlan?: PacienteBase,
  antropometriaPlan?: AntropometriaBase,
  pacienteVigente?: PacienteBase,
  antropometriaVigente?: AntropometriaBase
): DatosClinicosCalculo {
  const edadValida = (valor?: string) => parseInt(String(valor ?? "").trim(), 10) > 0;
  const numero = (valor?: number | string) => {
    const n = Number(valor);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const edadPlan = String(pacientePlan?.edad ?? "").trim();
  const edadVigente = String(pacienteVigente?.edad ?? "").trim();
  const peso = numero(antropometriaPlan?.peso) || numero(antropometriaVigente?.peso);
  const talla = numero(antropometriaPlan?.talla) || numero(antropometriaVigente?.talla);
  const imc =
    numero(antropometriaPlan?.imc) ||
    numero(antropometriaVigente?.imc) ||
    (peso > 0 && talla > 0 ? peso / Math.pow(talla / 100, 2) : 0);
  const grasaCorporal =
    numero(antropometriaPlan?.grasaCorporal) ||
    numero(antropometriaVigente?.grasaCorporal);
  const ffmi =
    numero(antropometriaPlan?.ffmi) || numero(antropometriaVigente?.ffmi);

  return {
    paciente: {
      edad: edadValida(edadPlan) ? edadPlan : edadValida(edadVigente) ? edadVigente : "",
      // El sexo vigente corrige snapshots guardados con un dato desactualizado.
      sexo: String(pacienteVigente?.sexo ?? "").trim() || String(pacientePlan?.sexo ?? "").trim(),
    },
    antropometria: {
      peso,
      talla,
      imc,
      grasaCorporal,
      ffmi,
    },
  };
}

export interface PesosReferencia {
  minimo: number;
  maximo: number;
}

export interface ResultadoEnergia {
  /** Peso efectivamente usado por el método (§4). */
  pesoCalculoKg: number;
  pesoCalculoOrigen: string;
  pesoMinimo: number;
  pesoMaximo: number;
  pesoAjustado: number;
  /** TMB con el peso de cálculo elegido. */
  tmb: number;
  /** Mantenimiento estimado (Mifflin con peso ACTUAL × factor de actividad). */
  get: number;
  /** Resultado bruto del método antes del ajuste por objetivo. */
  energiaBase: number;
  /** Valor final del método + objetivo (§10 "kcal estimadas"). */
  energiaCalculada: number;
  /** % de la calculada respecto al mantenimiento estimado. */
  deltaVsGetPct: number;
  descripcion: string;
  advertencias: string[];
}

/** Copia al plan los valores de auditoría numéricos de una ejecución energética. */
export function registrarResultadoEnergia<T extends ConfigEnergiaPlan>(
  config: T,
  resultado: ResultadoEnergia,
  fecha = new Date().toISOString()
): T {
  return {
    ...config,
    tmbCalculada: resultado.tmb,
    getEstimado: resultado.get,
    energiaBase: resultado.energiaBase,
    energiaCalculada: resultado.energiaCalculada,
    pesoCalculoKg: resultado.pesoCalculoKg,
    descripcionCalculo: resultado.descripcion,
    fechaCalculo: fecha,
  };
}

const round = (v: number, dec = 0) => {
  const f = Math.pow(10, dec);
  return Math.round(v * f) / f;
};

/** §4: peso mínimo saludable = IMC 18,5 × talla²; máximo = IMC 24,9 × talla². */
export function pesosReferencia(talla?: number | string): PesosReferencia {
  const t = Number(talla) || 0;
  if (t <= 0) return { minimo: 0, maximo: 0 };
  const m = t / 100;
  return {
    minimo: round(18.5 * m * m, 2),
    maximo: round(24.9 * m * m, 2),
  };
}

export function calcularTMB(
  paciente: PacienteBase,
  peso: number,
  talla: number
): number {
  const edad = parseInt(String(paciente?.edad ?? ""), 10) || 0;
  if (peso <= 0 || talla <= 0 || edad <= 0) return 0;
  const ajuste =
    String(paciente?.sexo ?? "")
      .trim()
      .toLowerCase() === "masculino"
      ? 5
      : -161;
  return Math.round((10 * peso + 6.25 * talla - 5 * edad + ajuste) * 100) / 100;
}

/** §4: peso ajustado = peso de referencia + coeficiente × (peso actual − referencia). */
export function calcularPesoAjustado(
  config: ConfigEnergiaPlan,
  pesoActual: number,
  ref: PesosReferencia
): number {
  if (pesoActual <= 0) return 0;
  const automatica =
    config.pesoReferenciaAjuste > 0
      ? config.pesoReferenciaAjuste
      : config.pesoObjetivo > 0
      ? config.pesoObjetivo
      : ref.minimo > 0
      ? ref.minimo
      : pesoActual;
  const coef = Number(config.coeficienteAjustado) || 0;
  return Math.max(0, round(automatica + coef * (pesoActual - automatica), 1));
}

/** §4: resuelve el campo "peso de cálculo" (independiente del peso actual). */
export function resolverPesoCalculo(
  config: ConfigEnergiaPlan,
  antropometria: AntropometriaBase
): { peso: number; origen: string } {
  const actual = Number(antropometria?.peso) || 0;
  const ref = pesosReferencia(antropometria?.talla);
  const con = (kg: number, origen: string) =>
    kg > 0 ? { peso: kg, origen } : { peso: actual, origen: "peso actual (sin dato alternativo)" };

  switch (config.pesoCalculo) {
    case "minimo":
      return con(ref.minimo, `peso mínimo saludable (${round(ref.minimo, 2)} kg)`);
    case "maximo":
      return con(ref.maximo, `peso máximo saludable (${round(ref.maximo, 2)} kg)`);
    case "objetivo":
      return con(
        Number(config.pesoObjetivo) || 0,
        `peso objetivo (${round(Number(config.pesoObjetivo) || 0, 1)} kg)`
      );
    case "ajustado": {
      const kg = calcularPesoAjustado(config, actual, ref);
      return con(
        kg,
        `peso ajustado (${round(kg, 1)} kg, ref ${round(
          config.pesoReferenciaAjuste > 0
            ? config.pesoReferenciaAjuste
            : config.pesoObjetivo > 0
            ? config.pesoObjetivo
            : ref.minimo,
          1
        )} kg + ${round((Number(config.coeficienteAjustado) || 0) * 100, 0)}% × Δ)`
      );
    }
    case "personalizado":
      return con(
        Number(config.pesoPersonalizado) || 0,
        `peso personalizado (${round(Number(config.pesoPersonalizado) || 0, 1)} kg)`
      );
    default:
      return { peso: actual, origen: "peso actual" };
  }
}

/** Valores por defecto de la configuración energética (propuesta editable). */
export function defaultConfigEnergia(
  paciente?: PacienteBase,
  antropometria?: AntropometriaBase
): ConfigEnergiaPlan {
  const peso = Number(antropometria?.peso) || 0;
  const talla = Number(antropometria?.talla) || 0;
  const imc =
    Number(antropometria?.imc) ||
    (peso > 0 && talla > 0 ? peso / Math.pow(talla / 100, 2) : 0);
  const objetivoPeso: ConfigEnergiaPlan["objetivoPeso"] =
    imc >= 25 ? "reducir" : imc > 0 && imc < 18.5 ? "aumentar" : "mantener";
  return {
    metodo: "mifflin",
    pesoCalculo: "actual",
    pesoObjetivo: 0,
    pesoPersonalizado: 0,
    pesoReferenciaAjuste: 0,
    coeficienteAjustado: 0.25,
    factorActividad: 1.375,
    factorClinico: 1,
    kcalPorKg: imc > 0 && imc < 18.5 ? 35 : 30,
    ingestaHabitualKcal: 0,
    ajusteIngestaPct: objetivoPeso === "aumentar" ? 10 : objetivoPeso === "reducir" ? -10 : 0,
    kcalPersonalizadas: 0,
    objetivoPeso,
    superavitPct: 10,
    deficitPct: 10,
    energiaObjetivoPersonalizada: 0,
    rangoNormoPct: 5,
    toleranciaKcalPct: 5,
    pesoCalculoKg: 0,
    energiaCalculada: 0,
    energiaEditadaManual: false,
    descripcionCalculo: "",
    tmbCalculada: 0,
    getEstimado: 0,
    energiaBase: 0,
    fechaCalculo: "",
  };
}

const ETIQUETA_METODO: Record<ConfigEnergiaPlan["metodo"], string> = {
  mifflin: "Mifflin-St Jeor",
  factorial: "Método factorial",
  kcalkg: "Método por kcal/kg",
  ingesta: "Ingesta habitual ajustada",
  personalizado: "Valor personalizado",
};

/**
 * §3 + §5: calcula la energía objetivo con el método y el peso elegidos,
 * aplica el objetivo (superávit/déficit configurable) solo a los métodos
 * predictivos y devuelve también el mantenimiento estimado (GET) por separado.
 */
export function calcularEnergiaObjetivo(
  config: ConfigEnergiaPlan,
  paciente: PacienteBase,
  antropometria: AntropometriaBase,
  condicionesClinicas: string[] = []
): ResultadoEnergia {
  const cfg = config ?? defaultConfigEnergia(paciente, antropometria);
  const pesoActual = Number(antropometria?.peso) || 0;
  const talla = Number(antropometria?.talla) || 0;
  const imc =
    Number(antropometria?.imc) ||
    (pesoActual > 0 && talla > 0 ? pesoActual / Math.pow(talla / 100, 2) : 0);
  const ref = pesosReferencia(talla);
  const factorActividad = Number(cfg.factorActividad) || 1.375;

  const { peso: pesoCalculo, origen } = resolverPesoCalculo(cfg, antropometria);
  const tmb = calcularTMB(paciente, pesoCalculo, talla);
  const tmbActual = calcularTMB(paciente, pesoActual, talla);
  const get = Math.round(tmbActual * factorActividad);

  const pasos: string[] = [];
  let energiaBase = 0;

  switch (cfg.metodo) {
    case "mifflin": {
      energiaBase = tmb * factorActividad;
      pasos.push(
        `TMB ${round(tmb)} Kcal × factor de actividad ${factorActividad} = ${round(energiaBase)} Kcal`
      );
      break;
    }
    case "factorial": {
      const fc = Number(cfg.factorClinico) || 1;
      energiaBase = tmb * factorActividad * fc;
      pasos.push(
        `TMB ${round(tmb)} × factor de actividad ${factorActividad} × factor clínico/estrés ${fc} = ${round(energiaBase)} Kcal`
      );
      break;
    }
    case "kcalkg": {
      const kcalKg = Number(cfg.kcalPorKg) || 0;
      energiaBase = kcalKg * pesoCalculo;
      pasos.push(`${kcalKg} kcal/kg × ${round(pesoCalculo, 1)} kg = ${round(energiaBase)} Kcal`);
      break;
    }
    case "ingesta": {
      const ingesta = Number(cfg.ingestaHabitualKcal) || 0;
      const pct = Number(cfg.ajusteIngestaPct) || 0;
      energiaBase = ingesta > 0 ? ingesta * (1 + pct / 100) : 0;
      pasos.push(
        ingesta > 0
          ? `ingesta habitual ${round(ingesta)} Kcal × (1 ${pct >= 0 ? "+" : ""}${pct}%) = ${round(energiaBase)} Kcal`
          : "ingesta habitual no registrada"
      );
      break;
    }
    case "personalizado": {
      energiaBase = Number(cfg.kcalPersonalizadas) || 0;
      pasos.push(`${round(energiaBase)} Kcal definidas manualmente`);
      break;
    }
  }

  // §5: superávit/déficit configurable solo en métodos predictivos
  // (kcal/kg y % de ingesta ya incorporan el objetivo; personalizado es manual).
  let energiaCalculada = energiaBase;
  const aplicaObjetivo = cfg.metodo === "mifflin" || cfg.metodo === "factorial";
  if (aplicaObjetivo) {
    if (cfg.objetivoPeso === "aumentar") {
      const s = Number(cfg.superavitPct) || 0;
      energiaCalculada = energiaBase * (1 + s / 100);
      if (s) pasos.push(`objetivo aumentar: superávit configurable +${s}% = ${round(energiaCalculada)} Kcal`);
      else pasos.push("objetivo aumentar: sin superávit configurado");
    } else if (cfg.objetivoPeso === "reducir") {
      const d = Number(cfg.deficitPct) || 0;
      energiaCalculada = energiaBase * (1 - d / 100);
      if (d) pasos.push(`objetivo reducir: déficit configurable −${d}% = ${round(energiaCalculada)} Kcal`);
      else pasos.push("objetivo reducir: sin déficit configurado");
    } else if (cfg.objetivoPeso !== "personalizado") {
      pasos.push(`objetivo ${cfg.objetivoPeso}: sin ajuste`);
    }
  }
  if (cfg.objetivoPeso === "personalizado") {
    const kcalPersonalizadas = Number(cfg.energiaObjetivoPersonalizada) || 0;
    energiaCalculada = kcalPersonalizadas;
    pasos.push(
      kcalPersonalizadas > 0
        ? `objetivo energético personalizado: ${round(kcalPersonalizadas)} Kcal`
        : "objetivo energético personalizado: falta definir las Kcal"
    );
  }
  energiaCalculada = Math.max(0, Math.round(energiaCalculada));
  const deltaVsGetPct = get > 0 ? round(((energiaCalculada - get) / get) * 100, 1) : 0;

  const descripcion =
    `${ETIQUETA_METODO[cfg.metodo]} — ${pasos.join(" · ")}. ` +
    `Peso de cálculo: ${round(pesoCalculo, 1)} kg (${origen}). ` +
    `Mantenimiento estimado (GET): ${get} Kcal` +
    (get > 0
      ? ` · Diferencia calculada vs GET: ${deltaVsGetPct >= 0 ? "+" : ""}${deltaVsGetPct}%.`
      : ".");

  const advertencias = advertenciasEnergeticas(cfg, {
    imc,
    energiaCalculada,
    get,
    pesoCalculo,
  }, condicionesClinicas);

  return {
    pesoCalculoKg: round(pesoCalculo, 2),
    pesoCalculoOrigen: origen,
    pesoMinimo: ref.minimo,
    pesoMaximo: ref.maximo,
    pesoAjustado: calcularPesoAjustado(cfg, pesoActual, ref),
    tmb,
    get,
    energiaBase: Math.max(0, Math.round(energiaBase)),
    energiaCalculada,
    deltaVsGetPct,
    descripcion,
    advertencias,
  };
}

/** §9: advertencias clínicas/de datos antes de fijar la energía. */
export function advertenciasEnergeticas(
  config: ConfigEnergiaPlan,
  datos: {
    imc: number;
    energiaCalculada: number;
    get: number;
    pesoCalculo: number;
  },
  condicionesClinicas: string[] = []
): string[] {
  const out: string[] = [];
  if (!(datos.get > 0)) {
    out.push(
      "No se pudo estimar el mantenimiento (GET): faltan datos del paciente (edad, peso o talla). Revisa la ficha clínica y la antropometría antes de fijar la energía."
    );
  }
  if (datos.imc > 0 && datos.imc < 17) {
    out.push(
      `Bajo peso importante (IMC ${round(datos.imc, 1)}): valorar riesgo de síndrome de realimentación; se requiere valoración profesional antes de aumentar la oferta energética.`
    );
  }
  const textoClinico = condicionesClinicas.join(" ").toLowerCase();
  if (textoClinico.includes("realimentaci")) {
    out.push(
      "Riesgo de síndrome de realimentación registrado en la ficha clínica: requiere valoración profesional antes de fijar la energía."
    );
  }
  if (
    textoClinico.includes("perdidapesosignificativa") ||
    textoClinico.includes("pérdida de peso significativa") ||
    textoClinico.includes("perdida de peso significativa") ||
    textoClinico.includes("pérdida ponderal relevante") ||
    textoClinico.includes("perdida ponderal relevante")
  ) {
    out.push(
      "La ficha registra pérdida ponderal significativa: revisar la evolución del peso y ajustar la energía con valoración profesional."
    );
  }
  if (config.metodo === "ingesta" && Number(config.ingestaHabitualKcal) <= 0) {
    out.push("Falta la ingesta habitual (Kcal) de la anamnesis para el método de ingesta ajustada.");
  }
  if (config.metodo === "personalizado" && Number(config.kcalPersonalizadas) <= 0) {
    out.push("El método personalizado necesita que se defina la energía (Kcal).");
  }
  if (config.objetivoPeso === "personalizado" && Number(config.energiaObjetivoPersonalizada) <= 0) {
    out.push("El objetivo de peso personalizado necesita una energía objetivo en Kcal.");
  }
  if (config.metodo === "kcalkg" && (Number(config.kcalPorKg) <= 0 || datos.pesoCalculo <= 0)) {
    out.push("El método kcal/kg necesita kcal/kg y un peso de cálculo válidos.");
  }
  if (
    config.metodo === "kcalkg" &&
    datos.imc > 0 &&
    datos.imc < 18.5 &&
    Number(config.kcalPorKg) > 0 &&
    Number(config.kcalPorKg) < 33
  ) {
    out.push("Bajo peso con objetivo de recuperación ponderal: la propuesta inicial sugerida es ~35 kcal/kg.");
  }
  if (
    datos.energiaCalculada > 0 &&
    datos.get > 0 &&
    Math.abs(datos.energiaCalculada - datos.get) > datos.get * 0.5
  ) {
    out.push(
      `La energía calculada (${datos.energiaCalculada} Kcal) difiere más del 50% del mantenimiento estimado (${datos.get} Kcal): verificar método, peso de cálculo y objetivo.`
    );
  }
  return out;
}
