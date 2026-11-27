export interface EdadCalculada {
  anios: number;
  meses: number;
  dias: number;
  texto: string;
  textoPediatrico: string;
  fechaEvaluacionUsada: string;
}

/**
 * Calcula la edad entre una fecha de nacimiento y una fecha de evaluación.
 * Si no se indica fecha de evaluación, utiliza la fecha actual.
 * Devuelve null si la fecha de nacimiento es inválida o no está definida.
 */
export function calcularEdad(
  fechaNacimiento?: string,
  fechaEvaluacion?: string | Date,
): EdadCalculada | null {
  if (!fechaNacimiento) return null;

  const nacimiento = new Date(`${fechaNacimiento}T00:00:00`);
  if (isNaN(nacimiento.getTime())) return null;

  const evaluacion = fechaEvaluacion
    ? new Date(
        typeof fechaEvaluacion === "string"
          ? `${fechaEvaluacion}T00:00:00`
          : fechaEvaluacion,
      )
    : new Date();
  if (isNaN(evaluacion.getTime())) return null;

  let anios = evaluacion.getFullYear() - nacimiento.getFullYear();
  let meses = evaluacion.getMonth() - nacimiento.getMonth();
  let dias = evaluacion.getDate() - nacimiento.getDate();

  if (dias < 0) {
    meses -= 1;
    const mesPrevio = new Date(
      evaluacion.getFullYear(),
      evaluacion.getMonth(),
      0,
    );
    dias += mesPrevio.getDate();
  }

  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }

  const partes: string[] = [];
  if (anios > 0) partes.push(`${anios} año${anios !== 1 ? "s" : ""}`);
  if (meses > 0) partes.push(`${meses} mes${meses !== 1 ? "es" : ""}`);
  if (anios === 0 && meses === 0 && dias >= 0) {
    partes.push(`${dias} día${dias !== 1 ? "s" : ""}`);
  }

  const texto = partes.join(" y ") || "0 días";
  const textoPediatrico =
    anios < 5 ? `${anios} años ${meses} meses` : texto;

  return {
    anios,
    meses,
    dias,
    texto,
    textoPediatrico,
    fechaEvaluacionUsada: evaluacion.toISOString().split("T")[0],
  };
}

/**
 * Retorna una representación legible de la edad.
 * Para pediatría muestra años y meses.
 * Si no se puede calcular, devuelve la edad manual registrada o un guión.
 */
export function edadParaPaciente(
  paciente: { fechaNacimiento?: string; edad?: string | number },
  fechaEvaluacion?: string | Date,
): string {
  const calculada = calcularEdad(paciente.fechaNacimiento, fechaEvaluacion);
  if (calculada) return calculada.textoPediatrico;
  if (paciente.edad !== undefined && paciente.edad !== "")
    return `${paciente.edad} años`;
  return "—";
}

/**
 * Retorna solo la edad en años, útil para filtros y cálculos antropométricos.
 * Si no se puede calcular, intenta parsear el campo edad manual.
 */
export function edadAnios(
  paciente: { fechaNacimiento?: string; edad?: string | number },
  fechaEvaluacion?: string | Date,
): number {
  const calculada = calcularEdad(paciente.fechaNacimiento, fechaEvaluacion);
  if (calculada) return calculada.anios;
  if (typeof paciente.edad === "number") return paciente.edad;
  if (typeof paciente.edad === "string") {
    const parsed = parseInt(paciente.edad, 10);
    if (!isNaN(parsed)) return parsed;
  }
  return 0;
}
