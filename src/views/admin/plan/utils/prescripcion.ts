/**
 * Prescripción dietética (spec v2).
 * §5/§6: clasificación calculada a partir de los valores reales.
 * §7: texto según plantilla con campos seleccionables.
 * §9: validaciones de coherencia (suma 100%, gramos↔kcal, etiquetas contradictorias).
 */

import type { RegimenPlan } from "../types";

export interface MacrosPrescripcion {
  energia: number;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
  pctProteinas?: number;
  pctCarbohidratos?: number;
  pctLipidos?: number;
  proteinaModo?: "porcentaje" | "gkg";
  proteinaObjetivoGKg?: number;
}

export interface ContextoPrescripcion {
  paciente?: { edad?: string; sexo?: string };
  antropometria?: { peso?: number; talla?: number; imc?: number };
  comidasDia?: number;
  /** Mantenimiento estimado (GET) según la config §3–§5 del plan. */
  get?: number;
  /** Rango de "normocalórico" respecto al mantenimiento (%) — configurable §5. */
  rangoNormoPct?: number;
  regimen?: RegimenPlan;
}

export interface GramosMacrosCalculados {
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
}

/** Conversión kcal/% o proteína por g/kg; C y L siempre se derivan de su %VCT. */
export function calcularGramosMacronutrientes(
  energia: number,
  porcentajes: { proteinas: number; carbohidratos: number; lipidos: number },
  pesoActual: number,
  proteinaModo: "porcentaje" | "gkg" = "porcentaje",
  proteinaObjetivoGKg = 0
): GramosMacrosCalculados {
  const kcal = Math.max(0, Number(energia) || 0);
  const proteinas = proteinaModo === "gkg" && proteinaObjetivoGKg > 0 && pesoActual > 0
    ? proteinaObjetivoGKg * pesoActual
    : kcal * (Number(porcentajes.proteinas) || 0) / 100 / 4;
  return {
    proteinas: Math.round(proteinas * 10) / 10,
    carbohidratos: Math.round((kcal * (Number(porcentajes.carbohidratos) || 0) / 100 / 4) * 10) / 10,
    lipidos: Math.round((kcal * (Number(porcentajes.lipidos) || 0) / 100 / 9) * 10) / 10,
  };
}

export interface ClasificacionPrescripcion {
  energetico: "hipocalórico" | "normocalórico" | "hipercalórico";
  proteico: "hipoproteico" | "normoproteico" | "hiperproteico";
  glucidico: "hipoglucídico" | "normoglucídico" | "hiperglucídico";
  lipidico: "hipolipídico" | "normolipídico" | "hiperlipídico";
}

const FACTOR_ACTIVIDAD = 1.375;
/** Tolerancia para bordes de clasificación (0.8 g/kg, 20% VCT, etc.). */
const EPS = 1e-6;

export function calcularTMBGET(
  paciente?: { edad?: string; sexo?: string },
  antropometria?: { peso?: number; talla?: number },
  factorActividad: number = FACTOR_ACTIVIDAD
): { tmb: number; get: number } | null {
  const peso = Number(antropometria?.peso) || 0;
  const talla = Number(antropometria?.talla) || 0;
  const edad = parseInt(String(paciente?.edad ?? ""), 10) || 0;
  if (peso <= 0 || talla <= 0 || edad <= 0) return null;
  const ajuste =
    String(paciente?.sexo ?? "")
      .trim()
      .toLowerCase() === "masculino"
      ? 5
      : -161;
  const tmb = 10 * peso + 6.25 * talla - 5 * edad + ajuste;
  if (tmb <= 0) return null;
  return { tmb: Math.round(tmb), get: Math.round(tmb * factorActividad) };
}

/** %VCT a partir de gramos (si hay energía) o del % guardado; -1 si no hay datos. */
function porcentajeVct(
  energia: number,
  gramos: number,
  kcalPorGramo: number,
  pctGuardado?: number
): number {
  if (energia > 0) return (gramos * kcalPorGramo / energia) * 100;
  if (pctGuardado && pctGuardado > 0) return pctGuardado;
  return -1;
}

/**
 * §6: energético (kcal prescritas vs mantenimiento ±5%), proteico (g/kg de peso),
 * glucídico y lipídico (%VCT).
 */
export function clasificarPrescripcion(
  macros: MacrosPrescripcion,
  contexto: ContextoPrescripcion = {}
): ClasificacionPrescripcion {
  const energia = Number(macros?.energia) || 0;
  const proteinas = Number(macros?.proteinas) || 0;
  const peso = Number(contexto.antropometria?.peso) || 0;

  let proteico: ClasificacionPrescripcion["proteico"] = "normoproteico";
  if (peso > 0 && proteinas > 0) {
    const gkg = proteinas / peso;
    proteico =
      gkg < 0.8 - EPS
        ? "hipoproteico"
        : gkg <= 1.0 + EPS
        ? "normoproteico"
        : "hiperproteico";
  }

  const pctC = porcentajeVct(energia, Number(macros?.carbohidratos) || 0, 4, macros?.pctCarbohidratos);
  const glucidico: ClasificacionPrescripcion["glucidico"] =
    pctC < 0
      ? "normoglucídico"
      : pctC < 50 - EPS
      ? "hipoglucídico"
      : pctC <= 60 + EPS
      ? "normoglucídico"
      : "hiperglucídico";

  const pctL = porcentajeVct(energia, Number(macros?.lipidos) || 0, 9, macros?.pctLipidos);
  const lipidico: ClasificacionPrescripcion["lipidico"] =
    pctL < 0
      ? "normolipídico"
      : pctL < 20 - EPS
      ? "hipolipídico"
      : pctL <= 30 + EPS
      ? "normolipídico"
      : "hiperlipídico";

  let energetico: ClasificacionPrescripcion["energetico"] = "normocalórico";
  const getRef =
    contexto.get && contexto.get > 0
      ? Math.round(contexto.get)
      : calcularTMBGET(contexto.paciente, contexto.antropometria)?.get ?? 0;
  const rangoNormo = (Number(contexto.rangoNormoPct) > 0 ? Number(contexto.rangoNormoPct) : 5) / 100;
  if (getRef > 0 && energia > 0) {
    if (energia > getRef * (1 + rangoNormo)) energetico = "hipercalórico";
    else if (energia < getRef * (1 - rangoNormo)) energetico = "hipocalórico";
  } else {
    const imc = Number(contexto.antropometria?.imc) || 0;
    if (imc >= 30) energetico = "hipocalórico";
    else if (imc > 0 && imc < 18.5) energetico = "hipercalórico";
  }

  return { energetico, proteico, glucidico, lipidico };
}

export const regimenPorDefecto = (): RegimenPlan => ({
  tipoCarbohidratos: "complejos_fibra",
  fuentesProteicas: ["huevo", "lácteos", "aves", "pescados", "carnes magras"],
  incluirMufa: true,
  incluirPufa: true,
  horario: "automatico",
  volumen: "normal",
  sabor: "agradable",
});

/** §7: horario según el número de comidas del plan. */
export function textoHorario(
  comidasDia?: number,
  seleccion: RegimenPlan["horario"] = "automatico"
): string {
  const n =
    comidasDia && Number.isFinite(comidasDia) && comidasDia > 0
      ? Math.floor(comidasDia)
      : 5;
  if (seleccion === "fraccionado") return `horario fraccionado en ${Math.max(4, n)} tomas`;
  if (seleccion === "tres_comidas") return "horario de 3 comidas al día";
  if (seleccion === "concentrado") return `horario concentrado en ${Math.min(2, Math.max(1, n))} comidas`;
  if (n >= 4) return `horario fraccionado en ${n} tomas`;
  if (n === 3) return "horario de 3 comidas al día";
  return `horario concentrado en ${n} ${n === 1 ? "comida" : "comidas"}`;
}

/**
 * §7: plantilla de la prescripción con kcal y % de macros (§9) y las
 * clasificaciones calculadas por §6. Vacío si no hay energía prescrita.
 */
export function sugerirPrescripcion(
  macros: MacrosPrescripcion,
  contexto: ContextoPrescripcion = {}
): string {
  const energia = Math.round(Number(macros?.energia) || 0);
  if (energia <= 0) return "";

  const clasif = clasificarPrescripcion(macros, contexto);
  const pct = (gramos: number, kcalPorGramo: number, guardado?: number): number => {
    const valor =
      energia > 0 ? (gramos * kcalPorGramo / energia) * 100 : guardado || 0;
    return Math.round(valor * 10) / 10;
  };
  const pctP = pct(Number(macros?.proteinas) || 0, 4, macros?.pctProteinas);
  const pctC = pct(Number(macros?.carbohidratos) || 0, 4, macros?.pctCarbohidratos);
  const pctL = pct(Number(macros?.lipidos) || 0, 9, macros?.pctLipidos);

  const regimen = { ...regimenPorDefecto(), ...(contexto.regimen || {}) };
  const tipoCho = regimen.tipoCarbohidratos === "simples_complejos"
    ? "carbohidratos simples y complejos"
    : "carbohidratos complejos ricos en fibra";
  const fuentesElegidas = Array.isArray(regimen.fuentesProteicas) ? regimen.fuentesProteicas : [];
  const fuentesProteicas = fuentesElegidas.length > 0
    ? fuentesElegidas.join(", ")
    : "fuentes de proteína de alto valor biológico seleccionadas";
  const grasas = regimen.incluirMufa && regimen.incluirPufa
    ? "ácidos grasos mono y poliinsaturados (MUFA y PUFA)"
    : regimen.incluirMufa
    ? "ácidos grasos monoinsaturados (MUFA)"
    : regimen.incluirPufa
    ? "ácidos grasos poliinsaturados (PUFA)"
    : "selección de ácidos grasos según indicación clínica";
  const horario = textoHorario(contexto.comidasDia, regimen.horario);

  return (
    `Régimen ${clasif.energetico} de ${energia} Kcal ` +
    `(${pctP}% proteínas, ${pctC}% carbohidratos, ${pctL}% lípidos), ` +
    `${clasif.glucidico} con selección de ${tipoCho}, ` +
    `${clasif.proteico} con selección de proteínas de alto valor biológico (${fuentesProteicas}), ` +
    `${clasif.lipidico} con selección de ${grasas}, ` +
    `${horario}, volumen ${regimen.volumen}, valor sápido ${regimen.sabor.trim() || "agradable"}.`
  );
}

export function normalizarTexto(texto: string): string {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const BASES_EJE: Record<string, string> = {
  caloric: "calórico",
  proteic: "proteico",
  glucid: "glucídico",
  lipid: "lipídico",
};

/**
 * §9: clasificaciones escritas en el texto que contradicen el cálculo.
 * Las etiquetas ausentes no se reportan (solo se alerta contradicciones).
 */
export function detectarInconsistencias(
  texto: string,
  clasif: ClasificacionPrescripcion
): string[] {
  const t = normalizarTexto(texto);
  if (!t.trim()) return [];

  const ejes: Array<{ nombre: string; sufijo: string; esperada: string }> = [
    { nombre: "energético", sufijo: "caloric", esperada: clasif.energetico },
    { nombre: "proteico", sufijo: "proteic", esperada: clasif.proteico },
    { nombre: "glucídico", sufijo: "glucid", esperada: clasif.glucidico },
    { nombre: "lipídico", sufijo: "lipid", esperada: clasif.lipidico },
  ];

  const conflictos: string[] = [];
  for (const eje of ejes) {
    const regex = new RegExp(`(hipo|normo|hiper)${eje.sufijo}`, "g");
    const encontrados = Array.from(new Set(t.match(regex) || []));
    if (encontrados.length === 0) continue;
    const esperada = normalizarTexto(eje.esperada);
    for (const prefijo of encontrados) {
      if (!esperada.startsWith(prefijo)) {
        conflictos.push(
          `El texto clasifica ${eje.nombre} como "${prefijo}${BASES_EJE[eje.sufijo]}" ` +
            `pero el cálculo con los valores actuales indica "${eje.esperada}".`
        );
      }
    }
  }
  return conflictos;
}

/**
 * §9: suma de % = 100 (±1) cuando se trabaja con porcentajes guardados y
 * coherencia gramos↔kcal con tolerancia configurable (`toleranciaKcalPct`).
 */
export function validarMacros(
  macros: MacrosPrescripcion,
  toleranciaKcalPct: number = 5,
  contexto: { pesoActual?: number } = {}
): string[] {
  const mensajes: string[] = [];
  const energia = Number(macros?.energia) || 0;
  const proteinas = Number(macros?.proteinas) || 0;
  const carbohidratos = Number(macros?.carbohidratos) || 0;
  const lipidos = Number(macros?.lipidos) || 0;

  if (energia <= 0) {
    mensajes.push("La energía prescrita (Kcal) es 0.");
    return mensajes;
  }

  const hayPctGuardados =
    (macros?.pctProteinas || 0) > 0 ||
    (macros?.pctCarbohidratos || 0) > 0 ||
    (macros?.pctLipidos || 0) > 0;

  if (hayPctGuardados) {
    const suma =
      (macros?.pctProteinas || 0) +
      (macros?.pctCarbohidratos || 0) +
      (macros?.pctLipidos || 0);
    if (Math.abs(suma - 100) > 1) {
      mensajes.push(
        `Los porcentajes de macronutrientes suman ${Math.round(suma * 10) / 10}% (deben sumar 100%).`
      );
    }
  }

  const kcalDeGramos = proteinas * 4 + carbohidratos * 4 + lipidos * 9;
  const pctTolerancia = Number(toleranciaKcalPct) > 0 ? Number(toleranciaKcalPct) : 5;
  const tolerancia = Math.max(5, energia * (pctTolerancia / 100));
  if (Math.abs(kcalDeGramos - energia) > tolerancia) {
    mensajes.push(
      `Los macronutrientes en gramos aportan ${Math.round(kcalDeGramos)} Kcal ` +
        `frente a las ${Math.round(energia)} Kcal prescritas.`
    );
  }

  if (macros?.proteinaModo === "gkg") {
    const peso = Number(contexto.pesoActual) || 0;
    const objetivoGKg = Number(macros.proteinaObjetivoGKg) || 0;
    if (!(peso > 0)) mensajes.push("El cálculo de proteína en g/kg necesita un peso actual válido.");
    if (!(objetivoGKg > 0)) mensajes.push("Define un objetivo positivo de proteína en g/kg.");
    if (peso > 0 && objetivoGKg > 0) {
      const porGKg = objetivoGKg * peso;
      const porPct = energia * ((Number(macros.pctProteinas) || 0) / 100) / 4;
      if (Math.abs(porGKg - porPct) > 0.5) {
        mensajes.push(
          `Discrepancia proteica: ${objetivoGKg} g/kg × ${peso} kg = ${Math.round(porGKg * 10) / 10} g, mientras que el porcentaje seleccionado equivale a ${Math.round(porPct * 10) / 10} g.`
        );
      }
      if (Math.abs(proteinas - porGKg) > 0.5) {
        mensajes.push(
          `La proteína prescrita (${Math.round(proteinas * 10) / 10} g) difiere del objetivo por g/kg (${Math.round(porGKg * 10) / 10} g).`
        );
      }
    }
  }

  return mensajes;
}
