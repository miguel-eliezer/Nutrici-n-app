// Áreas del brazo — AB, CMB, AMB, AGB y AMBc.
// Fórmulas convencionales de antropometría del brazo (Frisancho / Heymsfield),
// según el informe de requerimientos "Evaluación y evolución antropométrica".
// El pliegue tricipital (PT) se registra en mm y se convierte a cm (PT/10).

import {
  clasificarPercentilBrazo,
  FUENTE_FRISANCHO,
} from "data/frisanchoBrazo";
import type { ClasificacionPercentilBrazo, IndicadorBrazo } from "data/frisanchoBrazo";

export interface EntradaAreasBrazo {
  /** Circunferencia braquial en cm */
  cbCm: number;
  /** Pliegue tricipital en mm (unidad de la ficha) */
  ptMm: number;
  sexo: "masculino" | "femenino";
  /** Aplicar corrección AMBc = AMB − 10 (hombres) / AMB − 6,5 (mujeres) */
  aplicarCorreccionAMB?: boolean;
}

export interface ResultadoAreasBrazo {
  /** Circunferencia braquial original en cm (trazabilidad) */
  cbCm: number;
  /** Área total del brazo (cm²): CB² / (4π) */
  ab: number;
  /** Circunferencia muscular del brazo (cm): CB − (π × PT) */
  cmb: number;
  /** Área muscular del brazo (cm²): (CB − π·PT)² / (4π) */
  amb: number;
  /** Área grasa del brazo (cm²): AB − AMB */
  agb: number;
  /** Área muscular corregida (cm²); solo si se aplica la corrección */
  ambc?: number;
  /** PT convertido a cm (trazabilidad de la conversión) */
  ptCm: number;
  /** AGB o CMB negativos: revisar mediciones/ unidades */
  revisarMediciones: boolean;
  /** Texto de trazabilidad de la corrección aplicada */
  correccionAplicada?: string;
}

export type ResultadoAreasValidado =
  | { ok: true; resultado: ResultadoAreasBrazo }
  | { ok: false; motivo: string };

/** Límites plausibles configurables (evitan errores de digitación). */
export const LIMITES_PLAUSIBLES_BRAZO = {
  cbCmMin: 10,
  cbCmMax: 55,
  ptMmMin: 0,
  ptMmMax: 60,
};

const redondear = (n: number): number => Math.round(n * 100) / 100;

/** Calcula AB, CMB, AMB, AGB y (opcionalmente) AMBc con validación. */
export function calcularAreasBrazo(entrada: EntradaAreasBrazo): ResultadoAreasValidado {
  const { cbCm, ptMm, sexo, aplicarCorreccionAMB } = entrada;

  if (!(cbCm > 0) || !(ptMm >= 0) || ptMm === undefined || isNaN(cbCm) || isNaN(ptMm)) {
    return { ok: false, motivo: "Datos insuficientes para calcular (requiere CB y pliegue tricipital)" };
  }
  if (cbCm < LIMITES_PLAUSIBLES_BRAZO.cbCmMin || cbCm > LIMITES_PLAUSIBLES_BRAZO.cbCmMax) {
    return {
      ok: false,
      motivo: `Circunferencia braquial fuera del rango plausible (${LIMITES_PLAUSIBLES_BRAZO.cbCmMin}–${LIMITES_PLAUSIBLES_BRAZO.cbCmMax} cm); verifique la medición`,
    };
  }
  if (ptMm < LIMITES_PLAUSIBLES_BRAZO.ptMmMin || ptMm > LIMITES_PLAUSIBLES_BRAZO.ptMmMax) {
    return {
      ok: false,
      motivo: `Pliegue tricipital fuera del rango plausible (${LIMITES_PLAUSIBLES_BRAZO.ptMmMin}–${LIMITES_PLAUSIBLES_BRAZO.ptMmMax} mm); verifique la medición`,
    };
  }

  const ptCm = ptMm / 10;
  const pi = Math.PI;
  const ab = (cbCm * cbCm) / (4 * pi);
  const cmb = cbCm - pi * ptCm;
  const amb = Math.pow(cbCm - pi * ptCm, 2) / (4 * pi);
  const agb = ab - amb;

  let ambc: number | undefined;
  let correccionAplicada: string | undefined;
  if (aplicarCorreccionAMB) {
    const correccion = sexo === "masculino" ? 10 : 6.5;
    ambc = amb - correccion;
    correccionAplicada = `AMB − ${correccion.toString().replace(".", ",")} cm² (${
      sexo === "masculino" ? "hombres" : "mujeres"
    })`;
  }

  return {
    ok: true,
    resultado: {
      cbCm: redondear(cbCm),
      ab: redondear(ab),
      cmb: redondear(cmb),
      amb: redondear(amb),
      agb: redondear(agb),
      ...(ambc !== undefined ? { ambc: redondear(ambc) } : {}),
      ptCm: redondear(ptCm),
      revisarMediciones: agb < 0 || cmb < 0,
      ...(correccionAplicada ? { correccionAplicada } : {}),
    },
  };
}

export interface ClasificacionesAreasBrazo {
  cmb: ClasificacionPercentilBrazo | null;
  amb: ClasificacionPercentilBrazo | null;
  agb: ClasificacionPercentilBrazo | null;
}

/** Percentiles Frisancho por edad/sexo para CMB, AMB y AGB calculadas.
 *  null = "Referencia no disponible" (la tabla no cubre la edad). */
export function clasificarAreasBrazo(
  areas: ResultadoAreasBrazo,
  sexo: string,
  edadAnos: number,
): ClasificacionesAreasBrazo {
  const clas = (ind: IndicadorBrazo, valor: number | undefined) =>
    valor !== undefined && Number.isFinite(valor)
      ? clasificarPercentilBrazo(ind, valor, sexo, edadAnos)
      : null;
  return {
    cmb: clas("cmb", areas.cmb),
    amb: clas("amb", areas.amb),
    agb: clas("agb", areas.agb),
  };
}

/** Texto de referencia para trazabilidad (o indicación de no disponible). */
export function textoReferenciaAreas(
  clas: ClasificacionPercentilBrazo | null,
): string {
  return clas ? clas.fuente : `Referencia no disponible`;
}

export { FUENTE_FRISANCHO };
