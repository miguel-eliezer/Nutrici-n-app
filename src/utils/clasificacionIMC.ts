import { buscarLMS, calcularZScore, clasificarZScore, registroDE } from "utils/zScoreCalculator";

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

// ── IMC pediátrico con z-score (OMS/MINSAL) ─────────────────────────────────

export interface InfoIMCPediatrico {
  z: number;
  registroDE: string;
  clasificacion: string;
  /** Texto listo para el plan: "IMC/Edad: Z +1,56 · +1DE · Sobrepeso" */
  texto: string;
}

/** Frase sencilla y no alarmante (para leer por el paciente) que describe
 *  la posición del z-score respecto a lo esperado para su edad. */
export function fraseNutricionalAmable(z: number): string {
  if (z <= -3) return "muy por debajo de lo esperado para su edad";
  if (z <= -2) return "por debajo de lo esperado para su edad";
  if (z <= -1) return "un poco por debajo de lo esperado para su edad";
  if (z < 1) return "dentro de lo esperado para su edad";
  if (z < 2) return "un poco por encima de lo esperado para su edad";
  if (z < 3) return "por encima de lo esperado para su edad";
  return "muy por encima de lo esperado para su edad";
}

/** Traduce la clasificación clínica a una palabra simple para textos que
 *  lee el paciente (plan PDF): sin términos técnicos ni alarmantes. */
export function palabraNutricionalPlana(clasificacion: string): string {
  const c = (clasificacion || "").toLowerCase();
  if (c.includes("obesidad severa")) return "exceso de peso marcado";
  if (c.includes("desnutrición severa")) return "desnutrición";
  if (c.includes("riesgo de desnutrición")) return "peso bajo";
  if (c.includes("desnutrición")) return "bajo peso";
  if (c.includes("sobrepeso")) return "sobrepeso";
  if (c.includes("obesidad")) return "exceso de peso";
  if (c.includes("eutrófico") || c.includes("normal")) return "peso normal";
  return clasificacion;
}

/** Clasificación de IMC correcta para menores: IMC/Edad con z-score según las
 *  tablas OMS. Sólo aplica de 5 años 1 mes a 19 años; fuera de ese rango
 *  devuelve null (el IMC/Edad no se evalúa). */
export function clasificarIMCPediatrico(
  imc: number,
  edadMeses: number,
  sexo: string,
): InfoIMCPediatrico | null {
  if (!(imc > 0) || edadMeses < 61 || edadMeses > 228) return null;
  const sx = (sexo || "").toLowerCase().startsWith("femen") ? "femenino" : "masculino";
  const lms = buscarLMS("imcEdad", sx, edadMeses);
  if (!lms) return null;
  const z = Math.round(calcularZScore(imc, lms.L, lms.M, lms.S) * 100) / 100;
  const reg = registroDE(z, "imc");
  const clasificacion = clasificarZScore(z, "imc");
  const zTxt = `${z > 0 ? "+" : ""}${z.toFixed(2).replace(".", ",")}`;
  return {
    z,
    registroDE: reg,
    clasificacion,
    // Texto para el paciente: conserva el z-score pero con palabras simples.
    texto: `IMC por edad: Z ${zTxt} — ${fraseNutricionalAmable(z)}`,
  };
}
