/**
 * Prescripción dietética (spec v2).
 * §5/§6: clasificación calculada a partir de los valores reales.
 * §7: texto según plantilla con campos seleccionables.
 * §9: validaciones de coherencia (suma 100%, gramos↔kcal, etiquetas contradictorias).
 */

export interface MacrosPrescripcion {
  energia: number;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
  pctProteinas?: number;
  pctCarbohidratos?: number;
  pctLipidos?: number;
}

export interface ContextoPrescripcion {
  paciente?: { edad?: string; sexo?: string };
  antropometria?: { peso?: number; talla?: number; imc?: number };
  comidasDia?: number;
}

export interface ClasificacionPrescripcion {
  energetico: "hipocalórico" | "normocalórico" | "hipercalórico";
  proteico: "hipoproteico" | "normoproteico" | "hiperproteico";
  glucidico: "hipoglucídico" | "normoglucídico" | "hiperglucídico";
  lipidico: "hipolipídico" | "normolipídico" | "hiperlipídico";
}

/** Rango de "normocalórico" alrededor del mantenimiento estimado (§5). */
const RANGO_NORMO_ENERGETICO = 0.05;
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
  const get = calcularTMBGET(contexto.paciente, contexto.antropometria)?.get ?? 0;
  if (get > 0 && energia > 0) {
    if (energia > get * (1 + RANGO_NORMO_ENERGETICO)) energetico = "hipercalórico";
    else if (energia < get * (1 - RANGO_NORMO_ENERGETICO)) energetico = "hipocalórico";
  } else {
    const imc = Number(contexto.antropometria?.imc) || 0;
    if (imc >= 30) energetico = "hipocalórico";
    else if (imc > 0 && imc < 18.5) energetico = "hipercalórico";
  }

  return { energetico, proteico, glucidico, lipidico };
}

const VARIANTES_CHO = [
  "simples y complejos con predominio de integrales",
  "complejos ricos en fibra (avena, legumbres y cereales integrales)",
  "complejos de bajo índice glucémico ricos en fibra dietaria",
];

/** §7: horario según el número de comidas del plan. */
export function textoHorario(comidasDia?: number): string {
  const n =
    comidasDia && Number.isFinite(comidasDia) && comidasDia > 0
      ? Math.floor(comidasDia)
      : 5;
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

  const tipoCho = VARIANTES_CHO[Math.floor(Math.random() * VARIANTES_CHO.length)];
  const horario = textoHorario(contexto.comidasDia);

  return (
    `Régimen ${clasif.energetico} de ${energia} Kcal ` +
    `(${pctP}% proteínas, ${pctC}% carbohidratos, ${pctL}% lípidos), ` +
    `${clasif.glucidico} con selección de ${tipoCho}, ` +
    `${clasif.proteico} con selección de proteínas de alto valor biológico, ` +
    `${clasif.lipidico} con selección de ácidos grasos mono y poliinsaturados (MUFA y PUFA), ` +
    `${horario}, volumen normal, valor sápido agradable.`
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
 * coherencia gramos↔kcal con tolerancia configurable.
 */
export function validarMacros(macros: MacrosPrescripcion): string[] {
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
  const tolerancia = Math.max(50, energia * 0.05);
  if (Math.abs(kcalDeGramos - energia) > tolerancia) {
    mensajes.push(
      `Los macronutrientes en gramos aportan ${Math.round(kcalDeGramos)} Kcal ` +
        `frente a las ${Math.round(energia)} Kcal prescritas.`
    );
  }

  return mensajes;
}
