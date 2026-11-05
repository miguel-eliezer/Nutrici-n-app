/**
 * Cálculo de edad derivado de la fecha de nacimiento.
 *
 * La edad "guardada" (`paciente.edad`, en años) se mantiene solo como
 * respaldo para pacientes sin fecha de nacimiento. Cuando existe
 * `fechaNacimiento`, la edad siempre se calcula con la fecha actual, de modo
 * que al pasar meses o años se refleja automáticamente en toda la app.
 */

export interface EdadDetallada {
  anios: number;
  meses: number;
}

/** Edad exacta (años y meses completos) desde la fecha de nacimiento. */
export function calcularEdadDetallada(
  fechaNacimiento?: string | null,
  fechaRef?: Date,
): EdadDetallada | null {
  if (!fechaNacimiento) return null;
  const nac = new Date(`${fechaNacimiento}T00:00:00`);
  if (isNaN(nac.getTime())) return null;
  const hoy = fechaRef ?? new Date();
  if (nac > hoy) return null;

  let anios = hoy.getFullYear() - nac.getFullYear();
  let meses = hoy.getMonth() - nac.getMonth();
  if (hoy.getDate() < nac.getDate()) meses -= 1;
  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }
  if (anios < 0) return null;
  return { anios, meses };
}

/** Edad en años completos; usa la guardada como respaldo si no hay fecha. */
export function edadAnios(
  fechaNacimiento?: string | null,
  edadGuardada?: string | number | null,
): number | null {
  const detallada = calcularEdadDetallada(fechaNacimiento);
  if (detallada) return detallada.anios;
  if (edadGuardada === undefined || edadGuardada === null) return null;
  const txt = String(edadGuardada).trim();
  if (!txt) return null;
  const n = parseInt(txt, 10);
  return isNaN(n) || n < 0 ? null : n;
}

/**
 * Texto de edad para mostrar:
 *  - Con fecha de nacimiento: "5 años y 3 meses" (menores de 20 años, como ya
 *    hacía el formulario) o "32 años" (adultos).
 *  - Sin fecha: "{edad guardada} años".
 *  - Sin ningún dato: `respaldo`.
 */
export function edadTexto(
  fechaNacimiento?: string | null,
  edadGuardada?: string | number | null,
  respaldo = "—",
): string {
  const detallada = calcularEdadDetallada(fechaNacimiento);
  if (detallada) {
    const a = `${detallada.anios} ${detallada.anios === 1 ? "año" : "años"}`;
    if (detallada.anios < 20 && detallada.meses > 0) {
      const m = `${detallada.meses} ${detallada.meses === 1 ? "mes" : "meses"}`;
      return `${a} y ${m}`;
    }
    return a;
  }
  const guardada =
    edadGuardada === undefined || edadGuardada === null
      ? ""
      : String(edadGuardada).trim();
  if (!guardada) return respaldo;
  return `${guardada} años`;
}

/**
 * Recalcula y guarda la edad (en años) de todos los pacientes que tengan
 * fecha de nacimiento. Se ejecuta al iniciar la app para que filtros,
 * clasificaciones, planes y PDFs usen la edad vigente.
 */
export function actualizarEdadesHistoriasClinicas(): void {
  try {
    const raw = localStorage.getItem("historiasClinicas");
    if (!raw) return;
    const lista = JSON.parse(raw);
    if (!Array.isArray(lista)) return;

    let cambio = false;
    for (const p of lista) {
      if (!p || typeof p !== "object") continue;
      const detallada = calcularEdadDetallada(p.fechaNacimiento);
      if (!detallada) continue;
      const nueva = String(detallada.anios);
      if (String(p.edad ?? "") !== nueva) {
        p.edad = nueva;
        cambio = true;
      }
    }
    if (cambio) localStorage.setItem("historiasClinicas", JSON.stringify(lista));
  } catch {
    // ignore
  }
}
