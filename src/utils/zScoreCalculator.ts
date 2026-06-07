// WHO Z-Score Calculator using LMS method
// Formula: Z = ((X/M)^L - 1) / (L * S)

import {
  LMSRow,
  CinturaPercentil,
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
  let tabla: LMSRow[];

  switch (indicador) {
    case "pesoEdad":
      if (valor <= 60) {
        tabla = sexo === "femenino" ? pesoEdadNinas_0_60 : pesoEdadNinos_0_60;
      } else if (valor <= 120) {
        tabla = sexo === "femenino" ? pesoEdadNinas_61_120 : pesoEdadNinos_61_120;
      } else {
        return null;
      }
      break;
    case "tallaEdad":
      if (valor <= 60) {
        tabla =
          sexo === "femenino" ? tallaEdadNinas_0_60 : tallaEdadNinos_0_60;
      } else {
        tabla =
          sexo === "femenino"
            ? tallaEdadNinas_61_228
            : tallaEdadNinos_61_228;
      }
      break;
    case "imcEdad":
      if (valor < 61) return null; // IMC/Edad starts at 61 months
      tabla =
        sexo === "femenino" ? imcEdadNinas_61_228 : imcEdadNinos_61_228;
      break;
    case "pesoLongitud":
      tabla =
        sexo === "femenino" ? pesoLongitudNinas : pesoLongitudNinos;
      break;
    case "pesoEstatura":
      tabla =
        sexo === "femenino" ? pesoEstaturaNinas : pesoEstaturaNinos;
      break;
    default:
      return null;
  }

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
    if (z < -3) return "Retraso estatural severo";
    if (z < -2) return "Retraso estatural";
    if (z < -1) return "Riesgo de talla baja";
    if (z <= 1) return "Normal";
    if (z <= 2) return "Talla alta";
    return "Talla muy alta";
  }

  if (tipo === "imc") {
    if (z < -3) return "Delgadez severa";
    if (z < -2) return "Delgadez";
    if (z < -1) return "Riesgo de delgadez";
    if (z <= 1) return "Normal";
    if (z <= 2) return "Sobrepeso";
    if (z <= 3) return "Obesidad";
    return "Obesidad severa";
  }

  // Nutricional (Peso/Edad or Peso/Talla)
  if (z < -3) return "Desnutrición severa";
  if (z < -2) return "Desnutrición";
  if (z < -1) return "Riesgo de desnutrición";
  if (z <= 1) return "Eutrófico";
  if (z <= 2) return "Sobrepeso";
  if (z <= 3) return "Obesidad";
  return "Obesidad severa";
}

// Calculate age in months from birth date
export function calcularEdadMeses(
  fechaNacimiento: string,
  fechaEvaluacion?: string,
): number {
  const nacimiento = new Date(fechaNacimiento);
  const evaluacion = fechaEvaluacion ? new Date(fechaEvaluacion) : new Date();

  const diffTime = evaluacion.getTime() - nacimiento.getTime();
  const diffDays = diffTime / (1000 * 60 * 60 * 24);
  const diffMonths = Math.floor(diffDays / 30.4375); // Average days per month

  return Math.max(0, diffMonths);
}

// Calculate corrected age for premature infants
export function calcularEdadCorregida(
  fechaNacimiento: string,
  semanasGestacion: number,
  fechaEvaluacion?: string,
): number {
  const edadCronologica = calcularEdadMeses(fechaNacimiento, fechaEvaluacion);

  // Only apply correction until 24 months
  if (edadCronologica > 24) return edadCronologica;

  // Correction: subtract (40 - gestational age) weeks
  const semanasPrematurez = 40 - semanasGestacion;
  const mesesCorreccion = semanasPrematurez / 4.345; // Weeks to months

  return Math.max(0, Math.floor(edadCronologica - mesesCorreccion));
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

  // Apply corrected age if premature
  let edadEfectiva = edadMeses;
  if (prematuro && semanasGestacion < 37) {
    edadEfectiva = calcularEdadCorregida(
      new Date(Date.now() - edadMeses * 30.4375 * 24 * 60 * 60 * 1000)
        .toISOString(),
      semanasGestacion,
    );
  }

  // Correct height measurement
  const tallaCorregida = corregirTalla(talla, tipoMedicion, edadMeses);

  let zScore: number;
  let indicadorUsado: string;

  if (edadEfectiva < 60) {
    // < 5 years: use Peso/Talla (P/L if < 2 years, P/E if >= 2 years)
    if (edadEfectiva < 24) {
      const lms = buscarLMS("pesoLongitud", sexo, tallaCorregida);
      if (!lms) return null;
      zScore = calcularZScore(peso, lms.L, lms.M, lms.S);
      indicadorUsado = "Peso/Longitud";
    } else {
      const lms = buscarLMS("pesoEstatura", sexo, tallaCorregida);
      if (!lms) return null;
      zScore = calcularZScore(peso, lms.L, lms.M, lms.S);
      indicadorUsado = "Peso/Estatura";
    }
  } else {
    // >= 5 years: use IMC/Edad
    const imc = peso / Math.pow(tallaCorregida / 100, 2);
    const lms = buscarLMS("imcEdad", sexo, edadEfectiva);
    if (!lms) return null;
    zScore = calcularZScore(imc, lms.L, lms.M, lms.S);
    indicadorUsado = "IMC/Edad";
  }

  const clasificacion = clasificarZScore(zScore, "nutricional");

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
