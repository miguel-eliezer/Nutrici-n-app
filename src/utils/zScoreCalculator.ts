// WHO Z-Score Calculator using LMS method
// Formula: Z = ((X/M)^L - 1) / (L * S)

import {
  LMSRow,
  CinturaPercentil,
  CurvaPercentil,
  pcCefalicoNinas_0_36,
  pcCefalicoNinos_0_36,
  pesoEdadNinas_0_60,
  pesoEdadNinos_0_60,
  pesoEdadNinas_61_120,
  pesoEdadNinos_61_120,
  tallaEdadNinas_0_60,
  tallaEdadNinos_0_60,
  pesoLongitudNinas,
  pesoLongitudNinos,
  pesoEstaturaNinas,
  pesoEstaturaNinos,
  tallaEdadNinas_61_228,
  tallaEdadNinos_61_228,
  imcEdadNinas_61_228,
  imcEdadNinos_61_228,
  cinturaNinas,
  cinturaNinos,
} from "data/whoGrowthStandards";

export type Indicador =
  | "pesoEdad"
  | "tallaEdad"
  | "imcEdad"
  | "pesoLongitud"
  | "pesoEstatura";

export type Sexo = "masculino" | "femenino";

export interface ZScoreResult {
  zScore: number;
  clasificacion: string;
  indicadorUsado: string;
}

/** Tabla LMS oficial cargada para el indicador y sexo seleccionados. */
export function obtenerTablaLMS(
  indicador: Indicador,
  sexo: Sexo,
  valor?: number,
): LMSRow[] | null {
    switch (indicador) {
    case "pesoEdad":
      if (valor !== undefined && valor > 60) {
        return sexo === "femenino" ? pesoEdadNinas_61_120 : pesoEdadNinos_61_120;
      }
      return sexo === "femenino" ? pesoEdadNinas_0_60 : pesoEdadNinos_0_60;
    case "tallaEdad":
      return sexo === "femenino"
        ? tallaEdadNinas_0_60.concat(tallaEdadNinas_61_228)
        : tallaEdadNinos_0_60.concat(tallaEdadNinos_61_228);
    case "imcEdad":
      return sexo === "femenino" ? imcEdadNinas_61_228 : imcEdadNinos_61_228;
    case "pesoLongitud":
      return sexo === "femenino" ? pesoLongitudNinas : pesoLongitudNinos;
    case "pesoEstatura":
      return sexo === "femenino" ? pesoEstaturaNinas : pesoEstaturaNinos;
    default:
      return null;
  }
}

// Calculate Z-score using LMS formula
export function calcularZScore(
  X: number,
  L: number,
  M: number,
  S: number,
): number {
  if (M === 0 || S === 0) return 0;

  // Special case when L = 0 (use log transformation)
  if (L === 0) {
    return Math.log(X / M) / S;
  }

  // Standard LMS formula
  const z = (Math.pow(X / M, L) - 1) / (L * S);

  // Re-scaling for extreme values (WHO algorithm)
  if (z > 3) {
    const M3 = M * Math.pow(1 + L * S * 3, 1 / L);
    const S3 = S * Math.pow(M3 / M, L - 1);
    return 3 + (X - M3) / (M3 * S3);
  }

  if (z < -3) {
    const Mneg3 = M * Math.pow(1 + L * S * -3, 1 / L);
    const Sneg3 = S * Math.pow(Mneg3 / M, L - 1);
    return -3 + (X - Mneg3) / (Mneg3 * Sneg3);
  }

  return z;
}

// Find LMS parameters by indicator, sex, and age/height
export function buscarLMS(
  indicador: Indicador,
  sexo: Sexo,
  valor: number, // meses de edad O cm de talla
): LMSRow | null {
  if (indicador === "imcEdad" && valor < 61) return null;
  if (indicador === "pesoEdad" && valor > 120) return null;
  const tabla = obtenerTablaLMS(indicador, sexo, valor);
  if (!tabla || tabla.length === 0) return null;

  // Find closest match (truncate to nearest value in table)
  const rounded = Math.floor(valor * 10) / 10;
  const exact = tabla.find((row) => row.key === rounded);
  if (exact) return exact;

  // Find closest by interpolation
  let closest = tabla[0];
  let minDiff = Math.abs(tabla[0].key - valor);

  for (const row of tabla) {
    const diff = Math.abs(row.key - valor);
    if (diff < minDiff) {
      minDiff = diff;
      closest = row;
    }
  }

  return closest;
}

// Classify Z-score according to WHO criteria
export function clasificarZScore(
  z: number,
  tipo: "nutricional" | "talla" | "imc" = "nutricional",
): string {
  if (tipo === "talla") {
    if (z <= -2) return "Talla baja";
    if (z <= -1) return "Talla normal baja";
    if (z < 1) return "Talla normal";
    if (z < 2) return "Talla normal alta";
    return "Talla alta";
  }

  if (z <= -2) return "Desnutrición";
  if (z <= -1) return "Riesgo de desnutrición";
  if (z < 1) return tipo === "imc" ? "Normal" : "Eutrófico";
  if (z < 2) return "Sobrepeso";
  if (tipo === "imc" && z >= 3) return "Obesidad severa";
  return "Obesidad";
}

// Calculate age in months from birth date
export function calcularEdadMeses(
  fechaNacimiento: string,
  fechaEvaluacion?: string,
): number {
  const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
  const evaluacion = fechaEvaluacion
    ? new Date(`${fechaEvaluacion.slice(0, 10)}T00:00:00`)
    : new Date();
  if (isNaN(nacimiento.getTime()) || isNaN(evaluacion.getTime()) || evaluacion < nacimiento) return 0;

  let meses =
    (evaluacion.getFullYear() - nacimiento.getFullYear()) * 12 +
    (evaluacion.getMonth() - nacimiento.getMonth());
  if (evaluacion.getDate() < nacimiento.getDate()) meses -= 1;
  return Math.max(0, meses);
}

// Aproximación de la edad según MINSAL Chile (menores de 5 años):
// - 1 a 15 días después del mes cumplido → se mantiene el mes cumplido.
// - 16 a 29 días después del mes cumplido → se pasa al mes siguiente.
// Mayores de 5 años: edad exacta en meses (las tablas OMS son mensuales).
export function calcularEdadMesesMinsal(
  fechaNacimiento: string,
  fechaEvaluacion?: string,
): number {
  const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
  const evaluacion = fechaEvaluacion
    ? new Date(`${fechaEvaluacion.slice(0, 10)}T00:00:00`)
    : new Date();
  if (isNaN(nacimiento.getTime()) || isNaN(evaluacion.getTime()) || evaluacion < nacimiento) return 0;

  const edadCronologica = calcularEdadMeses(fechaNacimiento, fechaEvaluacion);
  if (edadCronologica >= 60) return edadCronologica;

  // Días transcurridos desde el aniversario del mes cumplido.
  const aniversario = new Date(
    nacimiento.getFullYear(),
    nacimiento.getMonth() + edadCronologica,
    nacimiento.getDate(),
  );
  const diasDesdeMesCumplido = Math.floor(
    (evaluacion.getTime() - aniversario.getTime()) / (1000 * 60 * 60 * 24),
  );

  return diasDesdeMesCumplido >= 16 ? edadCronologica + 1 : edadCronologica;
}

// Edad corregida para prematuros (MINSAL):
// - Prematuros extremos (< 32 semanas): se corrige hasta los 24 meses.
// - Moderados y tardíos (32 a 36 semanas): se corrige hasta los 12 meses.
export function calcularEdadCorregida(
  fechaNacimiento: string,
  semanasGestacion: number,
  fechaEvaluacion?: string,
): number {
  const edadCronologica = calcularEdadMeses(fechaNacimiento, fechaEvaluacion);
  const esExtremo = semanasGestacion < 32;
  const limiteCorreccion = esExtremo ? 24 : 12;

  // Pasa el límite de corrección → se usa la edad cronológica completa.
  if (edadCronologica > limiteCorreccion) return edadCronologica;

  // Prematuro a término: no hay nada que corregir.
  if (semanasGestacion >= 37) return edadCronologica;

  const semanasPrematurez = 40 - semanasGestacion;
  const mesesCorreccion = semanasPrematurez / 4.345;

  return Math.max(0, Math.floor(edadCronologica - mesesCorreccion));
}

// Registro oficial de la calificación por desviación estándar (MINSAL):
// ≤-2DE → "-2DE"; >-2 y ≤-1 → "-1DE"; >-1 y <+1 → "Normal";
// ≥+1 y <+2 → "+1DE"; ≥+2 → "+2DE"; ≥+3 → "+3DE" (sólo IMC/E >5 años).
export function registroDE(z: number, tipo: "nutricional" | "imc" = "nutricional"): string {
  if (!Number.isFinite(z)) return "—";
  if (z <= -2) return "-2DE";
  if (z <= -1) return "-1DE";
  if (z < 1) return "Normal";
  if (z < 2) return "+1DE";
  if (tipo === "imc" && z >= 3) return "+3DE";
  return "+2DE";
}

// Correct height measurement (longitud vs estatura)
export function corregirTalla(
  tallaCm: number,
  tipoMedicion: "longitud" | "estatura",
  edadMeses: number,
): number {
  // < 24 months measured standing: add 0.7 cm
  if (edadMeses < 24 && tipoMedicion === "estatura") {
    return tallaCm + 0.7;
  }

  // >= 24 months measured lying down: subtract 0.7 cm
  if (edadMeses >= 24 && tipoMedicion === "longitud") {
    return tallaCm - 0.7;
  }

  return tallaCm;
}

// Main function: Calculate pediatric diagnostic
export function calcularDiagnosticoPediatrico(
  edadMeses: number,
  sexo: Sexo,
  peso: number,
  talla: number,
  tipoMedicion: "longitud" | "estatura" = "estatura",
  prematuro: boolean = false,
  semanasGestacion: number = 40,
): ZScoreResult | null {
  if (edadMeses < 0 || edadMeses > 228) return null;

  // Apply corrected age if premature (MINSAL: extremos hasta 24 meses,
  // moderados y tardíos hasta 12 meses)
  let edadEfectiva = edadMeses;
  if (prematuro && semanasGestacion < 37) {
    const limiteCorreccion = semanasGestacion < 32 ? 24 : 12;
    if (edadMeses <= limiteCorreccion) {
      const mesesCorreccion = Math.floor((40 - semanasGestacion) / 4.345);
      edadEfectiva = Math.max(0, edadMeses - mesesCorreccion);
    }
  }

  // Correct height measurement
  const tallaCorregida = corregirTalla(talla, tipoMedicion, edadMeses);

  let zScore: number;
  let indicadorUsado: string;

  // P/T hasta 60 meses inclusive (5 años 0 meses); IMC/Edad desde 61 meses
  // (5 años 1 mes, WHO 2007 — la tabla imcEdad de la app empieza en 61).
  if (edadEfectiva < 61) {
    // MINSAL: menores de 1 año usan Peso/Edad, salvo que Peso/Talla sea >= +1 DE.
    // El override P/T sólo aplica si la talla está dentro de la tabla OMS
    // (45–110 cm en peso/longitud, 65–120 cm en peso/estatura); fuera de rango
    // no hay referencia y se mantiene Peso/Edad en <1 año.
    const indicadorTalla: Indicador = edadEfectiva < 24 ? "pesoLongitud" : "pesoEstatura";
    const lmsTalla = buscarLMS(indicadorTalla, sexo, tallaCorregida);
    const tablaTalla = obtenerTablaLMS(indicadorTalla, sexo, tallaCorregida);
    const tallaEnRango = !!tablaTalla &&
      tablaTalla.length > 0 &&
      tallaCorregida >= tablaTalla[0].key &&
      tallaCorregida <= tablaTalla[tablaTalla.length - 1].key;
    const zTalla = lmsTalla && tallaEnRango
      ? calcularZScore(peso, lmsTalla.L, lmsTalla.M, lmsTalla.S)
      : null;

    if (edadEfectiva < 12) {
      const lmsEdad = buscarLMS("pesoEdad", sexo, edadEfectiva);
      if (!lmsEdad) return null;
      const zEdad = calcularZScore(peso, lmsEdad.L, lmsEdad.M, lmsEdad.S);
      if (zTalla !== null && zTalla >= 1) {
        zScore = zTalla;
        indicadorUsado = indicadorTalla === "pesoLongitud" ? "Peso/Longitud" : "Peso/Estatura";
      } else {
        zScore = zEdad;
        indicadorUsado = "Peso/Edad";
      }
    } else {
      if (zTalla === null) return null;
      zScore = zTalla;
      indicadorUsado = indicadorTalla === "pesoLongitud" ? "Peso/Longitud" : "Peso/Estatura";
    }
  } else {
    // >= 61 meses (5 años 1 mes): IMC/Edad OMS 2007
    const imc = peso / Math.pow(tallaCorregida / 100, 2);
    const lms = buscarLMS("imcEdad", sexo, edadEfectiva);
    if (!lms) return null;
    zScore = calcularZScore(imc, lms.L, lms.M, lms.S);
    indicadorUsado = "IMC/Edad";
  }

  const clasificacion = clasificarZScore(zScore, edadEfectiva >= 61 ? "imc" : "nutricional");

  return {
    zScore: Math.round(zScore * 100) / 100,
    clasificacion,
    indicadorUsado,
  };
}

// Calculate Talla/Edad Z-score (always evaluated independently)
export function calcularZScoreTallaEdad(
  edadMeses: number,
  sexo: Sexo,
  talla: number,
  tipoMedicion: "longitud" | "estatura" = "estatura",
): { zScore: number; clasificacion: string } | null {
  if (edadMeses < 0 || edadMeses > 228) return null;

  const tallaCorregida = corregirTalla(talla, tipoMedicion, edadMeses);
  const lms = buscarLMS("tallaEdad", sexo, edadMeses);
  if (!lms) return null;

  const zScore = calcularZScore(tallaCorregida, lms.L, lms.M, lms.S);
  const clasificacion = clasificarZScore(zScore, "talla");

  return {
    zScore: Math.round(zScore * 100) / 100,
    clasificacion,
  };
}

// ── Perímetro cefálico (PCe/E), 0 a 3 años ──────────────────────────────────
// Curvas digitizadas de los vectores oficiales del MINSAL 2018 (sin LMS): se
// interpola el valor esperado en la edad y se estima el Z por tramos lineales
// entre las cinco curvas impresas.
export function curvaPerimetroCefalico(sexo: Sexo): CurvaPercentil[] {
  return sexo === "femenino" ? pcCefalicoNinas_0_36 : pcCefalicoNinos_0_36;
}

function interpolarCurva(curva: CurvaPercentil[], mes: number): Omit<CurvaPercentil, "key"> | null {
  if (curva.length === 0 || mes < curva[0].key || mes > curva[curva.length - 1].key) return null;
  const i0 = Math.floor(mes);
  const i1 = Math.min(i0 + 1, curva.length - 1);
  const a = curva[Math.min(i0, curva.length - 1)];
  const b = curva[i1];
  const t = a === b ? 0 : mes - a.key;
  const mezcla = (x: number, y: number) => Math.round((x + (y - x) * t) * 100) / 100;
  return {
    de2neg: mezcla(a.de2neg, b.de2neg),
    de1neg: mezcla(a.de1neg, b.de1neg),
    mediana: mezcla(a.mediana, b.mediana),
    de1pos: mezcla(a.de1pos, b.de1pos),
    de2pos: mezcla(a.de2pos, b.de2pos),
  };
}

/** Estima el Z del perímetro cefálico comparado con la curva oficial impresa. */
export function zPerimetroCefalico(
  edadMeses: number,
  sexo: Sexo,
  centimetros: number,
): { zEstimado: number; esperado: number } | null {
  if (!centimetros || centimetros <= 0) return null;
  const esperado = interpolarCurva(curvaPerimetroCefalico(sexo), edadMeses);
  if (!esperado) return null;

  const puntos: [number, number][] = [
    [-2, esperado.de2neg],
    [-1, esperado.de1neg],
    [0, esperado.mediana],
    [1, esperado.de1pos],
    [2, esperado.de2pos],
  ];
  if (centimetros <= puntos[0][1]) {
    const dz = puntos[1][1] - puntos[0][1];
    return {
      zEstimado: Math.round((-2 + (centimetros - puntos[0][1]) / (dz || 1)) * 100) / 100,
      esperado: esperado.mediana,
    };
  }
  if (centimetros >= puntos[4][1]) {
    const dz = puntos[4][1] - puntos[3][1];
    return {
      zEstimado: Math.round((2 + (centimetros - puntos[4][1]) / (dz || 1)) * 100) / 100,
      esperado: esperado.mediana,
    };
  }
  for (let i = 0; i < puntos.length - 1; i++) {
    const [zA, vA] = puntos[i];
    const [zB, vB] = puntos[i + 1];
    if (centimetros >= vA && centimetros <= vB) {
      const t = vB === vA ? 0 : (centimetros - vA) / (vB - vA);
      return {
        zEstimado: Math.round((zA + t * (zB - zA)) * 100) / 100,
        esperado: esperado.mediana,
      };
    }
  }
  return null;
}

/** MINSAL 2018 (pág. 13): ≤ -2DE Microcefalia · > -1,9 y <+1,9 Normal · ≥ +2DE Macrocefalia. */
export function clasificarPerimetroCefalico(
  edadMeses: number,
  sexo: Sexo,
  centimetros: number,
): { zEstimado: number; clasificacion: string; registro: string } | null {
  const r = zPerimetroCefalico(edadMeses, sexo, centimetros);
  if (!r) return null;
  const z = r.zEstimado;
  if (z <= -2) return { zEstimado: z, clasificacion: "Microcefalia", registro: "-2DE" };
  if (z >= 2) return { zEstimado: z, clasificacion: "Macrocefalia", registro: "+2DE" };
  return { zEstimado: z, clasificacion: "Normal", registro: "Normal" };
}

// Clasificar perímetro de cintura por percentiles (≥5 años)
// < p75: Normal
// p75 a < p90: Riesgo de obesidad abdominal
// ≥ p90: Obesidad abdominal
export function clasificarCintura(
  edadAnos: number,
  sexo: Sexo,
  cinturaCm: number,
): { percentil: string; clasificacion: string } | null {
  if (edadAnos < 5 || edadAnos > 18) return null;
  if (!cinturaCm || cinturaCm <= 0) return null;

  const tabla: CinturaPercentil[] = sexo === "femenino" ? cinturaNinas : cinturaNinos;
  const entrada = tabla.find((c) => c.edad === edadAnos);
  if (!entrada) return null;

  let percentil = "";
  let clasificacion = "";

  if (cinturaCm >= entrada.p90) {
    percentil = "≥ p90";
    clasificacion = "Obesidad abdominal";
  } else if (cinturaCm >= entrada.p75) {
    percentil = "p75 - p90";
    clasificacion = "Riesgo de obesidad abdominal";
  } else {
    percentil = "< p75";
    clasificacion = "Normal";
  }

  return { percentil, clasificacion };
}

// Invertir la fórmula LMS para obtener el valor X (IMC, peso, talla) dado un Z-score
// Fórmula: X = M * (1 + L * S * Z)^(1/L)
// Caso especial L = 0: X = M * exp(S * Z)
export function invertirZScore(
  z: number,
  L: number,
  M: number,
  S: number,
): number {
  if (M === 0 || S === 0) return 0;
  if (L === 0) {
    return M * Math.exp(S * z);
  }
  return M * Math.pow(1 + L * S * z, 1 / L);
}

// Calcular rango de peso ideal pediátrico usando Z-scores OMS
// - Mínimo: Z = -1.0 (límite inferior de lo normal)
// - Promedio: Z = 0 (mediana M)
// - Máximo: Z = +1.0 (límite superior de lo normal)
export function calcularRangoPesoIdealPediatrico(
  edadMeses: number,
  sexo: Sexo,
  tallaCm: number,
): { min: number; max: number; promedio: number; imcMin: number; imcMax: number; imcPromedio: number } | null {
  if (edadMeses < 61 || edadMeses > 228) return null;
  if (!tallaCm || tallaCm <= 0) return null;

  const lms = buscarLMS("imcEdad", sexo, edadMeses);
  if (!lms) return null;

  const imcMin = invertirZScore(-1, lms.L, lms.M, lms.S);
  const imcMax = invertirZScore(1, lms.L, lms.M, lms.S);
  const imcPromedio = lms.M; // Mediana = Z 0

  const tallaM = tallaCm / 100;
  return {
    min: Math.round(imcMin * tallaM * tallaM * 100) / 100,
    max: Math.round(imcMax * tallaM * tallaM * 100) / 100,
    promedio: Math.round(imcPromedio * tallaM * tallaM * 100) / 100,
    imcMin: Math.round(imcMin * 100) / 100,
    imcMax: Math.round(imcMax * 100) / 100,
    imcPromedio: Math.round(imcPromedio * 100) / 100,
  };
}

/** Rango pediátrico según el indicador MINSAL aplicable y banda Eutrófico (±1 DE):
 *  <1 año → Peso/Edad · 1–2 años → Peso/Longitud · 2–5 años → Peso/Estatura ·
 *  ≥5 años → IMC/Edad. */
export function calcularRangoPesoReferenciaPediatrico(
  edadMeses: number,
  sexo: Sexo,
  tallaCm: number,
  tipoMedicion: "longitud" | "estatura" = "estatura",
): {
  min: number;
  max: number;
  promedio: number;
  indicador: string;
  zMin: number;
  zMax: number;
} | null {
  if (edadMeses < 0 || edadMeses > 228 || !tallaCm || tallaCm <= 0) return null;

  // <1 año: MINSAL evalúa por Peso/Edad (la talla no interviene en el rango).
  if (edadMeses < 12) {
    const lms = buscarLMS("pesoEdad", sexo, edadMeses);
    if (!lms) return null;
    return {
      min: Math.round(invertirZScore(-1, lms.L, lms.M, lms.S) * 100) / 100,
      max: Math.round(invertirZScore(1, lms.L, lms.M, lms.S) * 100) / 100,
      promedio: Math.round(lms.M * 100) / 100,
      indicador: "Peso/Edad",
      zMin: -1,
      zMax: 1,
    };
  }

  const tallaCorregida = corregirTalla(tallaCm, tipoMedicion, edadMeses);
  const indicador: Indicador = edadMeses < 24 ? "pesoLongitud" : edadMeses < 61 ? "pesoEstatura" : "imcEdad";
  const lms = buscarLMS(indicador, sexo, indicador === "imcEdad" ? edadMeses : tallaCorregida);
  if (!lms) return null;

  if (indicador === "imcEdad") {
    const imcMin = invertirZScore(-1, lms.L, lms.M, lms.S);
    const imcMax = invertirZScore(1, lms.L, lms.M, lms.S);
    const tallaM = tallaCorregida / 100;
    return {
      min: Math.round(imcMin * tallaM * tallaM * 100) / 100,
      max: Math.round(imcMax * tallaM * tallaM * 100) / 100,
      promedio: Math.round(lms.M * tallaM * tallaM * 100) / 100,
      indicador: "IMC/Edad",
      zMin: -1,
      zMax: 1,
    };
  }

  // Peso/talla (1–5 años): peso esperable para su talla = −1 a +1 DE.
  return {
    min: Math.round(invertirZScore(-1, lms.L, lms.M, lms.S) * 100) / 100,
    max: Math.round(invertirZScore(1, lms.L, lms.M, lms.S) * 100) / 100,
    promedio: Math.round(lms.M * 100) / 100,
    indicador: indicador === "pesoLongitud" ? "Peso/Longitud" : "Peso/Estatura",
    zMin: -1,
    zMax: 1,
  };
}
