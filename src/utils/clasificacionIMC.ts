export interface ClasificacionIMCResultado {
  clasificacion: string;
  color: string;
}

export function esAdultoMayor(edad?: string | number): boolean {
  const edadNum = parseInt(String(edad ?? "0"), 10);
  return !isNaN(edadNum) && edadNum >= 60;
}

// Clasificación del IMC según la edad:
// - Adulto mayor (>= 60 años): <22 Bajo peso | 22–27 Peso adecuado / eutrofia | >27 Sobrepeso
// - Adulto estándar: <18.5 Bajo peso | <25 Peso normal | <30 Sobrepeso | <35 Obesidad I | <40 Obesidad II | >=40 Obesidad III
export function clasificarIMC(
  imc: number,
  edad?: string | number
): ClasificacionIMCResultado {
  if (esAdultoMayor(edad)) {
    if (imc < 22) return { clasificacion: "Bajo peso", color: "text-blue-500" };
    if (imc <= 27) return { clasificacion: "Peso adecuado / eutrofia", color: "text-green-500" };
    return { clasificacion: "Sobrepeso", color: "text-yellow-500" };
  }
  if (imc < 18.5) return { clasificacion: "Bajo peso", color: "text-blue-500" };
  if (imc < 25) return { clasificacion: "Peso normal", color: "text-green-500" };
  if (imc < 30) return { clasificacion: "Sobrepeso", color: "text-yellow-500" };
  if (imc < 35) return { clasificacion: "Obesidad Grado I", color: "text-orange-500" };
  if (imc < 40) return { clasificacion: "Obesidad Grado II", color: "text-red-500" };
  return { clasificacion: "Obesidad Grado III", color: "text-red-700" };
}

// Versión que devuelve solo el texto (usada por el diagnóstico del plan
// y otros contextos que no muestran color).
export function clasificacionIMCTexto(
  imc: number,
  edad?: string | number
): string {
  return clasificarIMC(imc, edad).clasificacion;
}
