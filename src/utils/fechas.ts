/**
 * Utilidades de fechas para la app y los PDFs.
 *
 * `new Date("2027-02-03")` se interpreta como **medianoche UTC**. En zonas con
 * offset negativo (Venezuela = UTC-4) eso corría el calendario un día hacia
 * atrás: la app mostraba «miércoles, 3 de febrero de 2027» y el PDF imprimía
 * «02/02/27». Para las cadenas de solo fecha (YYYY-MM-DD) se fuerza la
 * medianoche **local** para que ambas vistas coincidan.
 *
 * Las cadenas con hora (p. ej. `2026-12-11T03:54:20.000Z`) son instantes
 * absolutos y se interpretan tal cual.
 */

/** Convierte una fecha en string (o Date/número) a Date en horario local. */
export function aFechaLocal(iso?: string | Date | number | null): Date {
  if (iso instanceof Date) return iso;
  if (typeof iso === "number") return new Date(iso);
  if (iso === undefined || iso === null || iso === "") return new Date(NaN);
  const texto = String(iso).trim();
  // Solo fecha (YYYY-MM-DD): medianoche local, no UTC.
  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return new Date(`${texto}T00:00:00`);
  }
  return new Date(texto);
}

/** ¿La fecha es válida? (evita imprimir "Invalid Date"). */
export function fechaValida(fecha: Date): boolean {
  return !Number.isNaN(fecha.getTime());
}
