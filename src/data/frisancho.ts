// Tablas de Frisancho — circunferencia braquial (CB), percentiles p10 y p25,
// por tramo de edad y sexo. Valores en cm (la tabla original está en mm).
// Fuente: "Tablas de Frisancho" — Frisancho, R. Am. J. Clin. Nutr. 1981;
// 34: 2540-2545 (CIRCUNFERENCIA BRAQUIAL, percentiles, 1 - 74.9 años).
// Digerido de las páginas 1 (hombres) y 7 (mujeres) del documento PDF.

export interface TramoFrisanchoCB {
  /** Edad mínima en años (inclusiva) */
  desde: number;
  /** Edad máxima en años (exclusiva; p. ej. 25 = tramo "25 - 24.9"... "19-24.9" termina en 25) */
  hasta: number;
  /** Percentil 10 de CB (cm) */
  p10: number;
  /** Percentil 25 de CB (cm) */
  p25: number;
}

export const frisanchoCBHombres: TramoFrisanchoCB[] = [
  { desde: 1, hasta: 2, p10: 14.6, p25: 15.0 },
  { desde: 2, hasta: 3, p10: 14.5, p25: 15.3 },
  { desde: 3, hasta: 4, p10: 15.3, p25: 16.0 },
  { desde: 4, hasta: 5, p10: 15.4, p25: 16.2 },
  { desde: 5, hasta: 6, p10: 16.0, p25: 16.7 },
  { desde: 6, hasta: 7, p10: 15.9, p25: 16.7 },
  { desde: 7, hasta: 8, p10: 16.7, p25: 17.7 },
  { desde: 8, hasta: 9, p10: 17.0, p25: 17.7 },
  { desde: 9, hasta: 10, p10: 17.8, p25: 18.7 },
  { desde: 10, hasta: 11, p10: 18.4, p25: 19.6 },
  { desde: 11, hasta: 12, p10: 19.0, p25: 20.2 },
  { desde: 12, hasta: 13, p10: 20.0, p25: 21.4 },
  { desde: 13, hasta: 14, p10: 21.1, p25: 22.8 },
  { desde: 14, hasta: 15, p10: 22.6, p25: 23.7 },
  { desde: 15, hasta: 16, p10: 22.9, p25: 24.4 },
  { desde: 16, hasta: 17, p10: 24.8, p25: 26.2 },
  { desde: 17, hasta: 18, p10: 25.3, p25: 26.7 },
  { desde: 18, hasta: 19, p10: 26.0, p25: 27.6 },
  { desde: 19, hasta: 25, p10: 27.2, p25: 28.8 },
  { desde: 25, hasta: 35, p10: 28.2, p25: 30.0 },
  { desde: 35, hasta: 45, p10: 28.7, p25: 30.5 },
  { desde: 45, hasta: 55, p10: 28.1, p25: 30.1 },
  { desde: 55, hasta: 65, p10: 27.3, p25: 29.6 },
  { desde: 65, hasta: 75, p10: 26.3, p25: 28.5 },
];

export const frisanchoCBMujeres: TramoFrisanchoCB[] = [
  { desde: 1, hasta: 2, p10: 14.2, p25: 14.8 },
  { desde: 2, hasta: 3, p10: 14.5, p25: 15.2 },
  { desde: 3, hasta: 4, p10: 15.0, p25: 15.8 },
  { desde: 4, hasta: 5, p10: 15.4, p25: 16.0 },
  { desde: 5, hasta: 6, p10: 15.7, p25: 16.5 },
  { desde: 6, hasta: 7, p10: 16.2, p25: 17.0 },
  { desde: 7, hasta: 8, p10: 16.7, p25: 17.4 },
  { desde: 8, hasta: 9, p10: 17.2, p25: 18.3 },
  { desde: 9, hasta: 10, p10: 18.2, p25: 19.4 },
  { desde: 10, hasta: 11, p10: 18.2, p25: 19.3 },
  { desde: 11, hasta: 12, p10: 19.4, p25: 20.8 },
  { desde: 12, hasta: 13, p10: 20.3, p25: 21.6 },
  { desde: 13, hasta: 14, p10: 21.1, p25: 22.3 },
  { desde: 14, hasta: 15, p10: 22.3, p25: 23.7 },
  { desde: 15, hasta: 16, p10: 22.1, p25: 23.9 },
  { desde: 16, hasta: 17, p10: 22.4, p25: 24.1 },
  { desde: 17, hasta: 18, p10: 22.7, p25: 24.1 },
  { desde: 18, hasta: 19, p10: 22.7, p25: 24.1 },
  { desde: 19, hasta: 25, p10: 23.0, p25: 24.7 },
  { desde: 25, hasta: 35, p10: 24.0, p25: 25.6 },
  { desde: 35, hasta: 45, p10: 25.1, p25: 26.7 },
  { desde: 45, hasta: 55, p10: 25.6, p25: 27.4 },
  { desde: 55, hasta: 65, p10: 25.7, p25: 28.0 },
  { desde: 65, hasta: 75, p10: 25.2, p25: 27.4 },
];

/** Busca el tramo de edad (en años) del paciente según sexo. */
export function tramoFrisanchoCB(
  sexo: string,
  edadAnos: number,
): TramoFrisanchoCB | null {
  if (!Number.isFinite(edadAnos) || edadAnos < 1 || edadAnos >= 75) return null;
  const tabla = (sexo || "").toLowerCase().startsWith("femen")
    ? frisanchoCBMujeres
    : frisanchoCBHombres;
  return tabla.find((t) => edadAnos >= t.desde && edadAnos < t.hasta) || null;
}
