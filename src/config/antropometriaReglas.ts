import {
  calcularZScore,
  buscarLMS,
  clasificarZScore,
  calcularEdadMeses,
  calcularEdadCorregida,
  corregirTalla,
  calcularDiagnosticoPediatrico as calcDiag,
  calcularZScoreTallaEdad,
} from "utils/zScoreCalculator";
import { tramoFrisanchoCB } from "data/frisancho";

export interface ReglasPediatricas {
  umbralEdad: number;
  plieguesObligatorios: boolean;
  calcularDurnin: boolean;
  calcularFFMI: boolean;
  evaluarRiesgoCardiovascular: boolean;
  evaluacionMensaje: string;
}

export interface DiagnosticoPediatrico {
  zScorePrincipal: number;
  clasificacionPrincipal: string;
  indicadorUsado: string;
  zScoreTallaEdad?: number;
  clasificacionTalla?: string;
  esPrematuro?: boolean;
  edadCorregidaMeses?: number;
}

export interface ReglasFFMI {
  ffmiMinBueno: number;
  grasaIdealPorcentaje: number;
}

export interface ReglasReservaProteica {
  limiteDisminuidaMaxCm: number;
  limiteLimiteMaxCm: number;
  limiteAdecuadaMinCm: number;
}

export interface ReglasReservaProteicaMayor {
  riesgoMaxCm: number;
}

export interface ReglasPantorrilla {
  reducidaMaxCm: number;
}

export const reglasPediatricas: ReglasPediatricas = {
  umbralEdad: 20,
  plieguesObligatorios: false,
  calcularDurnin: false,
  calcularFFMI: false,
  evaluarRiesgoCardiovascular: false,
  evaluacionMensaje:
    "Paciente pediátrico/adolescente (< 20 años): evaluación con Z-scores OMS. Los cálculos de FFMI y riesgo cardiovascular adulto están deshabilitados.",
};

// FFMI: "bueno" mínimo (mínimo del rango bueno) y % grasa ideal
// Mujeres: bueno = 17-19 → mínimo 18, % grasa ideal 26.5 (promedio rango normal)
// Hombres: bueno = 19-22 → mínimo 20, % grasa ideal 17
export const reglasFFMI: { femenino: ReglasFFMI; masculino: ReglasFFMI } = {
  femenino: {
    ffmiMinBueno: 18,
    grasaIdealPorcentaje: 26.5,
  },
  masculino: {
    ffmiMinBueno: 20,
    grasaIdealPorcentaje: 17,
  },
};

// Reserva proteica (Frisancho) - Circunferencia Braquial
// Umbral fijo histórico, usado SOLO como respaldo cuando no hay edad
// disponible. La clasificación oficial usa los percentiles p10/p25 por edad y
// sexo de las tablas de Frisancho 1981 (ver data/frisancho.ts):
// Hombres: Disminuida <p10, Límite p10-p25, Adecuada >p25
export const reglasReservaProteica: {
  masculino: ReglasReservaProteica;
  femenino: ReglasReservaProteica;
} = {
  masculino: {
    limiteDisminuidaMaxCm: 26,
    limiteLimiteMaxCm: 27,
    limiteAdecuadaMinCm: 27,
  },
  femenino: {
    limiteDisminuidaMaxCm: 24,
    limiteLimiteMaxCm: 25,
    limiteAdecuadaMinCm: 25,
  },
};

// Reserva proteica (ESPEN / Geriatría Clínica - adultos mayores >= 65 años)
// Hombres: riesgo <27 cm | Mujeres: riesgo <26 cm
export const reglasReservaProteicaMayor: {
  masculino: ReglasReservaProteicaMayor;
  femenino: ReglasReservaProteicaMayor;
} = {
  masculino: { riesgoMaxCm: 27 },
  femenino: { riesgoMaxCm: 26 },
};

// Circunferencia de pantorrilla (masa muscular)
// General: reducida <31 cm (criterio clínico estándar)
// Adultos mayores (≥65): mismo criterio MNA <31 cm
export const reglasPantorrilla: {
  masculino: ReglasPantorrilla;
  femenino: ReglasPantorrilla;
} = {
  masculino: { reducidaMaxCm: 31 },
  femenino: { reducidaMaxCm: 31 },
};

export const UMBRAL_ADULTO_MAYOR = 65;

export const esPediatrico = (edad: number): boolean => {
  // isNaN cubre "edad no informada" (parseInt de vacío). edad === 0 es un bebé
  // de menos de 1 año (la edad en años redondea a 0): SÍ es pediátrico (MINSAL
  // <1 año se evalúa por Peso/Edad). Sólo los negativos se descartan.
  if (edad === undefined || edad === null || isNaN(edad) || edad < 0) return false;
  return edad < reglasPediatricas.umbralEdad;
};

export const esAdultoMayor = (edad: number): boolean => {
  if (!edad || isNaN(edad) || edad <= 0) return false;
  return edad >= UMBRAL_ADULTO_MAYOR;
};

export const calcularRangoPesoIdeal = (tallaCm: number, edad?: number) => {
  const tallaM = tallaCm / 100;
  const esMayor = edad !== undefined && edad >= 60;
  const imcMin = esMayor ? 22 : 18.5;
  const imcMax = esMayor ? 27 : 24.9;
  const imcPromedio = esMayor ? 24.5 : 21.7;
  return {
    min: imcMin * tallaM * tallaM,
    max: imcMax * tallaM * tallaM,
    promedio: imcPromedio * tallaM * tallaM,
  };
};

// Composición corporal IDEAL según FFMI (no requiere pliegues ni peso actual)
// - Masa magra ideal (kg) = FFMI mínimo bueno × talla² (m²)
// - % grasa ideal = promedio de "normal" (mujer 26.5%, hombre 17%)
// - Peso total ideal = masa magra / (1 - %grasa/100)
// - Grasa ideal (kg) = peso total - masa magra
export const calcularComposicionIdealFFMI = (
  tallaCm: number,
  sexo: "masculino" | "femenino",
) => {
  const config = reglasFFMI[sexo];
  const tallaM = tallaCm / 100;
  const masaMagraIdealKg = config.ffmiMinBueno * tallaM * tallaM;
  const pesoTotalIdeal = masaMagraIdealKg / (1 - config.grasaIdealPorcentaje / 100);
  const grasaIdealKg = pesoTotalIdeal - masaMagraIdealKg;
  return {
    ffmiMinBueno: config.ffmiMinBueno,
    grasaIdealPorcentaje: config.grasaIdealPorcentaje,
    masaMagraIdealKg: Math.round(masaMagraIdealKg * 100) / 100,
    grasaIdealKg: Math.round(grasaIdealKg * 100) / 100,
    pesoTotalIdeal: Math.round(pesoTotalIdeal * 100) / 100,
  };
};

// Compatibilidad hacia atrás
export const calcularMasaIdealFFMI = (
  tallaCm: number,
  sexo: "masculino" | "femenino",
) => {
  return calcularComposicionIdealFFMI(tallaCm, sexo);
};

// Clasificación de reserva proteica (CB) - Frisancho (o ESPEN si adulto mayor)
export const clasificarReservaProteica = (
  cb: number,
  sexo: "masculino" | "femenino",
  edad?: number,
): string => {
  if (!cb || cb <= 0) return "";
  // Para adultos mayores, usar criterio ESPEN (más conservador)
  if (edad !== undefined && esAdultoMayor(edad)) {
    const r = reglasReservaProteicaMayor[sexo];
    return cb < r.riesgoMaxCm ? "Disminuida" : "Adecuada";
  }
  // Frisancho 1981: percentiles p10/p25 específicos por tramo de edad y sexo
  // (tabla de referencia de 1 a 74.9 años — data/frisancho.ts).
  if (edad !== undefined) {
    const tramo = tramoFrisanchoCB(sexo, edad);
    if (tramo) {
      if (cb < tramo.p10) return "Disminuida";
      if (cb <= tramo.p25) return "Límite";
      return "Adecuada";
    }
  }
  // Sin edad válida: umbral fijo histórico (aprox. p10/p25 adultos jóvenes).
  const r = reglasReservaProteica[sexo];
  if (cb < r.limiteDisminuidaMaxCm) return "Disminuida";
  if (cb <= r.limiteLimiteMaxCm) return "Límite";
  return "Adecuada";
};

// Clasificación de riesgo nutricional (ESPEN) - adultos mayores
export const clasificarRiesgoNutricionalMayor = (
  cb: number,
  sexo: "masculino" | "femenino",
  edad: number,
): string => {
  if (!cb || cb <= 0 || !esAdultoMayor(edad)) return "";
  const r = reglasReservaProteicaMayor[sexo];
  return cb < r.riesgoMaxCm ? "Con riesgo nutricional" : "Sin riesgo nutricional";
};

// Clasificación de masa muscular (pantorrilla) — <31 cm para ambos sexos
export const clasificarMasaMuscularPantorrilla = (
  pantorrilla: number,
  sexo: "masculino" | "femenino",
  edad?: number,
): string => {
  if (!pantorrilla || pantorrilla <= 0) return "";
  const r = reglasPantorrilla[sexo];
  return pantorrilla < r.reducidaMaxCm ? "Reducida" : "Adecuada";
};

// Diagnóstico pediátrico usando Z-scores OMS
export const calcularDiagnosticoPediatricoWrapper = async (
  edadMeses: number,
  sexo: "masculino" | "femenino",
  peso: number,
  talla: number,
  tipoMedicion: "longitud" | "estatura" = "estatura",
  prematuro: boolean = false,
  semanasGestacion: number = 40,
): Promise<DiagnosticoPediatrico | null> => {
  const resultado = calcDiag(
    edadMeses,
    sexo,
    peso,
    talla,
    tipoMedicion,
    prematuro,
    semanasGestacion,
  );

  if (!resultado) return null;

  const tallaEdadResultado = calcularZScoreTallaEdad(
    edadMeses,
    sexo,
    talla,
    tipoMedicion,
  );

  return {
    zScorePrincipal: resultado.zScore,
    clasificacionPrincipal: resultado.clasificacion,
    indicadorUsado: resultado.indicadorUsado,
    zScoreTallaEdad: tallaEdadResultado?.zScore,
    clasificacionTalla: tallaEdadResultado?.clasificacion,
    esPrematuro: prematuro,
  };
};
