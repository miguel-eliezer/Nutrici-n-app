import {
  PlanNutricionalData,
  PorcionGrupo,
  Comida,
  GrupoDistribucion,
  EjemploComida,
  Pagina2Plan,
  Pagina4Plan,
  Pagina5Plan,
  ObjetivoPlan,
} from "../types";
import {
  buildContexto,
  generarResumenPagina3,
  lineasResumenPagina3PorDefecto,
} from "utils/resumenAntropometria";
import {
  CONDICIONES_CLINICAS,
  SITUACIONES_CLINICAS,
  VALORACIONES_NUTRICIONALES,
} from "data/condicionesClinicas";
import { ParametroBioquimico } from "data/parametrosBioquimicos";
import {
  interpretarBioquimicosProteicos,
  interpretarParametros,
  esMarcadorProteico,
} from "./condicionesClinicas";

export const pagina4PorDefecto = (): Pagina4Plan => ({
  puntos: [{ titulo: "", descripcion: "" }],
  variabilidad: "",
});

export const pagina5PorDefecto = (): Pagina5Plan => ({
  objetivos: [{ titulo: "", descripcion: "" }],
});

export const comidasOrden: Comida[] = [
  "desayuno",
  "meriendaAM",
  "almuerzo",
  "meriendaPM",
  "cena",
];

export const nombresComida: Record<Comida, string> = {
  desayuno: "Desayuno",
  meriendaAM: "Merienda AM",
  almuerzo: "Almuerzo",
  meriendaPM: "Merienda PM",
  cena: "Cena",
};

export const gruposDistribucion: GrupoDistribucion[] = [
  "cereales",
  "verdurasHoja",
  "verdurasColor",
  "frutas",
  "carnesAG",
  "carnesBG",
  "lacteos",
  "lipidos",
  "aceites",
];

export const nombresGrupoDistribucion: Record<GrupoDistribucion, string> = {
  cereales: "Cereales",
  verdurasHoja: "Verduras de hoja verde",
  verdurasColor: "Verduras de color",
  frutas: "Frutas",
  carnesAG: "Carnes, pescados o mariscos AG",
  carnesBG: "Carnes, pescados o mariscos BG",
  lacteos: "Leche y derivados",
  lipidos: "Alimentos ricos en lípidos",
  aceites: "Aceites",
};

export const gruposConGrasa: GrupoDistribucion[] = ["lacteos"];

export function parseValorDistribucion(
  valor: number | string | undefined
): { cantidad: string; tag: "" | "AG" | "BG" } {
  if (valor === undefined || valor === null || valor === "") {
    return { cantidad: "", tag: "" };
  }
  const s = String(valor).trim();
  const m = s.match(/^([\d]+(?:[.,]\d+)?)\s*(AG|BG)?$/i);
  if (!m) return { cantidad: s, tag: "" };
  return {
    cantidad: m[1].replace(",", "."),
    tag: (m[2] || "").toUpperCase() as "" | "AG" | "BG",
  };
}

export function combinarValorDistribucion(cantidad: string, tag: string): string {
  const n = cantidad.trim();
  if (!n) return "";
  const t = tag.toUpperCase();
  return t === "AG" || t === "BG" ? `${n}${t}` : n;
}

export const porcionesPorDefecto: PorcionGrupo[] = [
  { id: "cereales", nombre: "Cereales", cantidad: 6 },
  { id: "verduras_color", nombre: "Verduras de color", cantidad: 3 },
  { id: "verduras_hoja", nombre: "Verduras de hoja verde", cantidad: 3 },
  { id: "frutas", nombre: "Frutas", cantidad: 4 },
  { id: "carnes_ag", nombre: "Carnes, pescados o mariscos ALTO en grasa", cantidad: 2 },
  { id: "carnes_bg", nombre: "Carnes, pescados o mariscos BAJO en grasa", cantidad: 4 },
  { id: "legumbres", nombre: "Legumbres", cantidad: 2 },
  { id: "lacteos_ag", nombre: "Leche y derivados ALTO en grasa", cantidad: 0 },
  { id: "lacteos_mg", nombre: "Leche y derivados MEDIO en grasa", cantidad: 0 },
  { id: "lacteos_bg", nombre: "Leche y derivados BAJO en grasa", cantidad: 2 },
  { id: "lipidos", nombre: "Alimentos ricos en lípidos", cantidad: 1 },
  { id: "aceites", nombre: "Aceites", cantidad: 0.5 },
  { id: "azucar", nombre: "Azúcar", cantidad: 0 },
];

// ── Clasificación y requerimientos ──────────────────────────────────────────

export function clasificarIMC(imc: number, edad?: string | number): string {
  const edadNum = parseInt(String(edad ?? "0"), 10);
  const adultoMayor = !isNaN(edadNum) && edadNum >= 60;
  if (adultoMayor) {
    if (imc < 22) return "Bajo peso";
    if (imc <= 27) return "Peso adecuado / eutrofia";
    return "Sobrepeso";
  }
  if (imc < 18.5) return "Bajo peso";
  if (imc < 25) return "Normopeso";
  if (imc < 30) return "Sobrepeso";
  if (imc < 35) return "ObT1";
  if (imc < 40) return "ObT2";
  return "ObT3";
}

function formatearNumero(valor: number, decimales = 1): string {
  return valor.toLocaleString("es-ES", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

export function riesgoCintura(cintura: number, sexo: string): string {
  const esFemenino = (sexo || "").toLowerCase() === "femenino";
  const umbralAlto = esFemenino ? 88 : 102;
  const umbralModerado = esFemenino ? 80 : 94;
  if (cintura >= umbralAlto) return "alto riesgo cardiovascular";
  if (cintura >= umbralModerado) return "riesgo cardiovascular moderado";
  return "bajo riesgo cardiovascular";
}

function textoSexo(sexo: string, edad: string): string {
  const s = (sexo || "").toLowerCase();
  const edadNum = parseInt(edad || "0", 10);
  const esMayor = !isNaN(edadNum) && edadNum >= 18;
  const etapa = esMayor || isNaN(edadNum) ? "adulto" : "paciente";
  if (s === "femenino") return `${etapa} sexo femenino`;
  if (s === "masculino") return `${etapa} sexo masculino`;
  return `${etapa}`;
}

export interface ContextoClinicoPlan {
  condiciones?: string[];
  situaciones?: string[];
  valoraciones?: string[];
  bioquimicos?: ParametroBioquimico[];
  evaluarProtVisceral?: boolean;
}

export function generarDiagnosticoIntegrado(
  paciente: { nombre: string; edad: string; sexo: string },
  antropometria: {
    peso?: number | string;
    talla?: number | string;
    imc?: number | string;
    cintura?: number | string;
  },
  contextoClinico?: ContextoClinicoPlan
): string {
  const imc = Number(antropometria?.imc) || 0;
  const cintura = Number(antropometria?.cintura) || 0;
  let texto = "";
  if (imc && cintura) {
    const clasificacion = clasificarIMC(imc, paciente.edad);
    const riesgo = riesgoCintura(cintura, paciente.sexo);
    const sexoTexto = textoSexo(paciente.sexo, paciente.edad);
    texto = `Paciente ${sexoTexto} de ${paciente.edad} años de edad presenta estado nutricional de ${clasificacion} según IMC (${formatearNumero(imc, 1)} kg/mt2) y ${riesgo} según c.cintura (${Math.round(cintura)} cm).`;
  }

  const partes: string[] = [];
  const cl = contextoClinico || {};
  const condiciones = Array.isArray(cl.condiciones) ? cl.condiciones : [];
  const situaciones = Array.isArray(cl.situaciones) ? cl.situaciones : [];
  const valoraciones = Array.isArray(cl.valoraciones) ? cl.valoraciones : [];
  const bioquimicos = Array.isArray(cl.bioquimicos) ? cl.bioquimicos : [];

  const etiquetaCond = (c: string) =>
    CONDICIONES_CLINICAS.find((x) => x.clave === c)?.etiqueta || c;
  const etiquetaSit = (s: string) =>
    SITUACIONES_CLINICAS.find((x) => x.clave === s)?.etiqueta || s;
  const etiquetaVal = (v: string) =>
    VALORACIONES_NUTRICIONALES.find((x) => x.clave === v)?.etiqueta || v;

  if (condiciones.length > 0) {
    partes.push(
      `Antecedentes clínicos: ${condiciones.map(etiquetaCond).join(", ")}.`
    );
  }
  if (situaciones.length > 0) {
    partes.push(
      `Situación clínica actual: ${situaciones.map(etiquetaSit).join(", ")}.`
    );
  }
  if (valoraciones.length > 0) {
    partes.push(
      `En la valoración nutricional se identifica: ${valoraciones
        .map(etiquetaVal)
        .join(", ")}.`
    );
  }

  const parametrosRegistrados = bioquimicos.filter((b) => b.valor);
  if (parametrosRegistrados.length > 0) {
    const interpGeneral = interpretarParametros(parametrosRegistrados);
    const lineasGeneral = interpGeneral
      .filter((r) => r.resultado)
      .map((r) => `${r.etiqueta}: ${r.valor} ${r.unidad} → ${r.resultado}`);
    if (lineasGeneral.length > 0) {
      partes.push(`Parámetros bioquímicos: ${lineasGeneral.join(" | ")}.`);
    }
    const proteicos = parametrosRegistrados.filter((b) =>
      esMarcadorProteico(b.id)
    );
    if (proteicos.length > 0) {
      const interp = interpretarBioquimicosProteicos(proteicos, {
        condiciones,
        situaciones,
        valoraciones,
      });
      if (interp.advertencia) {
        partes.push(interp.advertencia);
      }
      if (interp.interpretacionClinica) {
        partes.push(`${interp.interpretacionClinica} Por ello, no se utiliza este marcador de forma aislada para establecer el diagnóstico.`);
      }
      interp.lineasIntegracion.forEach((l) => partes.push(l));
    }
  }
  if (partes.length > 0) {
    partes.push(
      "El diagnóstico nutricional integrado se construye con la combinación de los diferentes dominios de valoración (antropometría, pérdida de peso, ingesta, masa muscular, situación clínica, inflamación y parámetros bioquímicos)."
    );
  }

  return texto ? `${texto} ${partes.join(" ")}` : partes.join(" ");
}
const ABBREV_APP: Record<string, string> = {
  hipertension: "HTA",
  diabetes: "DM",
  resistenciaInsulina: "Resistencia a la insulina",
  dislipidemia: "Dislipidemia",
  artrosis: "Artrosis",
  hipoHipertiroidismo: "Hipo/hipertiroidismo",
  gastritis: "Gastritis",
  sindromeMetabolico: "SÃ­ndrome metabÃ³lico",
  reflujo: "Reflujo",
  colitisUlceroas: "Colitis ulcerosa",
  enfermedadRenal: "ERC",
  tca: "TCA",
  somp: "SOPQ",
};

function textoODIN(key: string): string {
  return ABBREV_APP[key] || key.replace(/([A-Z])/g, " $1").trim();
}

export function generarODIN(paciente: any): string {
  const partes: string[] = [];

  const app = paciente?.app || {};
  Object.entries(app)
    .filter(([_, v]) => v === true)
    .forEach(([k]) => partes.push(textoODIN(k)));

  const apf = paciente?.apf || {};
  Object.entries(apf)
    .filter(([_, v]) => v === true)
    .forEach(([k]) => partes.push(textoODIN(k)));

  if (paciente?.antecedentesQuirurgicos) {
    partes.push(paciente.antecedentesQuirurgicos);
  }
  if (paciente?.medicamentos) {
    partes.push(paciente.medicamentos);
  }

  return partes.length > 0 ? partes.join(", ") : "—";
}

export function generarMetaProximaSesion(
  paciente: { edad: string; sexo: string },
  antropometria: { peso?: number | string; talla?: number | string; imc?: number | string }
): string {
  const imc = Number(antropometria?.imc) || 0;
  const talla = Number(antropometria?.talla) || 0;
  if (!imc || !talla) return "";

  let delta = 0;
  if (imc >= 35) delta = 3;
  else if (imc >= 30) delta = 2.5;
  else if (imc >= 25) delta = 2;

  const targetIMC = Math.max(18.5, imc - delta);
  const tallaM = talla / 100;
  const targetPeso = targetIMC * tallaM * tallaM;
  const targetClasificacion = clasificarIMC(targetIMC, paciente.edad);

  return `${formatearNumero(targetIMC, 1)} kg/mt2 (IMC)\n${formatearNumero(targetPeso, 2)} kg (Peso) -> ${targetClasificacion}`;
}

export function calcularMacronutrientes(
  paciente: { edad: string; sexo: string },
  antropometria: { peso?: number | string; talla?: number | string }
): { energia: number; proteinas: number; carbohidratos: number; lipidos: number; pctProteinas?: number; pctCarbohidratos?: number; pctLipidos?: number } {
  const peso = Number(antropometria?.peso) || 0;
  const talla = Number(antropometria?.talla) || 0;
  const edad = parseInt(paciente?.edad || "0", 10) || 30;
  const sexo = (paciente?.sexo || "").toLowerCase();

  if (!peso || !talla) {
    return { energia: 0, proteinas: 0, carbohidratos: 0, lipidos: 0 };
  }

  // Mifflin-St Jeor
  let bmr = 10 * peso + 6.25 * talla - 5 * edad;
  bmr += sexo === "masculino" ? 5 : -161;

  const tdee = bmr * 1.375;
  const imc = peso / ((talla / 100) * (talla / 100));
  const deficit = imc >= 25 ? 500 : 0;
  const energia = Math.round(tdee - deficit);

  const pctP = 25;
  const pctC = 50;
  const pctL = 25;
  const proteinas = Math.round(((energia * (pctP / 100)) / 4) * 10) / 10;
  const carbohidratos = Math.round(((energia * (pctC / 100)) / 4) * 10) / 10;
  const lipidos = Math.round(((energia * (pctL / 100)) / 9) * 10) / 10;

  return {
    energia: Math.max(0, energia),
    proteinas: Math.max(0, proteinas),
    carbohidratos: Math.max(0, carbohidratos),
    lipidos: Math.max(0, lipidos),
    pctProteinas: pctP,
    pctCarbohidratos: pctC,
    pctLipidos: pctL,
  };
}

export function pagina2PorDefecto(
  paciente?: { nombre: string; edad: string; sexo: string },
  antropometria?: {
    peso?: number;
    talla?: number;
    imc?: number;
    cintura?: number;
  },
  objetivos?: ObjetivoPlan[],
  contextoClinico?: ContextoClinicoPlan
): Pagina2Plan {
  const macros =
    paciente && antropometria
      ? calcularMacronutrientes(paciente, antropometria)
      : { energia: 0, proteinas: 0, carbohidratos: 0, lipidos: 0 };

  const clasifIMC = (antropometria?.imc || 0) >= 30 ? "hipocalórico"
    : (antropometria?.imc || 0) < 18.5 ? "hipercalórico"
    : "normocalórico";

  const pctP = macros.energia > 0 ? Math.round((macros.proteinas * 4 / macros.energia) * 100) : 25;
  const pctC = macros.energia > 0 ? Math.round((macros.carbohidratos * 4 / macros.energia) * 100) : 50;
  const pctL = macros.energia > 0 ? Math.round((macros.lipidos * 9 / macros.energia) * 100) : 25;

  const prescripcionDefault = macros.energia > 0
    ? `Régimen ${clasifIMC} de ${macros.energia} Kcal, con distribución de ${pctP}% proteínas, ${pctC}% carbohidratos y ${pctL}% lípidos.\n\nSe sugiere fraccionar la alimentación en 3 comidas principales y 2 meriendas, priorizar carbohidratos complejos, proteínas de alto valor biológico y grasas insaturadas (PUFA/MUFA), con volumen normal, temperatura templada y valor sápido agradable.\n\nEl ajuste será progresivo según su evolución clínica, antropométrica y bioquímica.`
    : "";

  return {
    diagnosticoIntegrado:
      paciente && antropometria
        ? generarDiagnosticoIntegrado(
            paciente,
            antropometria,
            contextoClinico
          )
        : contextoClinico?.condiciones?.length ||
          contextoClinico?.situaciones?.length ||
          contextoClinico?.valoraciones?.length ||
          contextoClinico?.bioquimicos?.some((b) => b.valor)
        ? generarDiagnosticoIntegrado(
            { nombre: "", edad: "", sexo: "" },
            {},
            contextoClinico
          )
        : "",
    odin: "",
    metaProximaSesion: "",
    prescripcionDietetica: prescripcionDefault,
    objetivos: objetivos && objetivos.length > 0 ? objetivos : [{ titulo: "", ejemplo: "" }],
    macronutrientes: macros,
  };
}
export function migrarPagina2(
  plan: PlanNutricionalData,
  paciente: { nombre: string; edad: string; sexo: string },
  antropometria: { peso?: number; talla?: number; imc?: number; cintura?: number }
): PlanNutricionalData {
  const pag2 = plan.pagina2 as any;
  const esViejaEstructura =
    pag2 && ("introPlan" in pag2 || "objetivoGeneral" in pag2);

  if (esViejaEstructura) {
    const objetivosViejos: ObjetivoPlan[] = Array.isArray(pag2.objetivos)
      ? pag2.objetivos
      : [];
    return {
      ...plan,
      pagina2: pagina2PorDefecto(paciente, antropometria, objetivosViejos),
    };
  }

  return plan;
}

export function completarPagina2SiVacio(
  plan: PlanNutricionalData,
  paciente: { nombre: string; edad: string; sexo: string },
  antropometria: { peso?: number; talla?: number; imc?: number; cintura?: number },
  contextoClinico?: ContextoClinicoPlan
): PlanNutricionalData {
  const defaults = pagina2PorDefecto(
    paciente,
    antropometria,
    plan.pagina2.objetivos,
    contextoClinico
  );
  return {
    ...plan,
    pagina2: {
      ...plan.pagina2,
      diagnosticoIntegrado:
        plan.pagina2.diagnosticoIntegrado || defaults.diagnosticoIntegrado,
      odin: plan.pagina2.odin || defaults.odin,
      metaProximaSesion:
        plan.pagina2.metaProximaSesion || defaults.metaProximaSesion,
      prescripcionDietetica:
        plan.pagina2.prescripcionDietetica || defaults.prescripcionDietetica,
      macronutrientes: plan.pagina2.macronutrientes.energia
        ? plan.pagina2.macronutrientes
        : defaults.macronutrientes,
    },
  };
}
export function crearPlanVacio(
  pacienteId: string,
  nombre: string,
  edad: string,
  sexo: string
): PlanNutricionalData {
  return {
    id: Date.now().toString(),
    pacienteId,
    fecha: new Date().toISOString(),
    datosPaciente: {
      nombre,
      edad,
      sexo,
    },
    datosAntropometricos: {
      peso: 0,
      talla: 0,
      imc: 0,
      clasificacionIMC: "",
      cintura: 0,
      grasaCorporal: 0,
      masaMagra: 0,
      ffmi: 0,
    },
    resumenPagina3: lineasResumenPagina3PorDefecto,
    pagina2: pagina2PorDefecto({ nombre, edad, sexo }, { peso: 0, talla: 0, imc: 0, cintura: 0 }),
    pagina4: pagina4PorDefecto(),
    pagina5: pagina5PorDefecto(),
    porciones: porcionesPorDefecto.map((p) => ({ ...p })),
    distribucion: comidasOrden.reduce((acc, comida) => {
      acc[comida] = {};
      return acc;
    }, {} as Record<Comida, Partial<Record<GrupoDistribucion, number | string>>>),
    ejemplosMenu: comidasOrden.reduce((acc, comida) => {
      acc[comida] = { composicion: "", ejemplo: "", hora: "" };
      return acc;
    }, {} as Record<Comida, { composicion: string; ejemplo: string; hora?: string }>),
    hidratacion: "",
  };
}

export function crearPlanDesdeDatos(
  pacienteId: string,
  nombre: string,
  edad: string,
  sexo: string,
  antropometria: {
    peso: number;
    talla: number;
    imc: number;
    clasificacionIMC: string;
    cintura: number;
    grasaCorporal: number;
    masaMagra: number;
    ffmi: number;
    subescapular?: number;
    suprailiaco?: number;
    bicipital?: number;
    braquial?: number;
  }
): PlanNutricionalData {
  const plan = crearPlanVacio(pacienteId, nombre, edad, sexo);
  const ctx = buildContexto({ nombre, edad, sexo }, antropometria);
  return {
    ...plan,
    datosAntropometricos: { ...antropometria },
    resumenPagina3: generarResumenPagina3(ctx),
    pagina2: pagina2PorDefecto(
      { nombre, edad, sexo },
      {
        peso: antropometria.peso,
        talla: antropometria.talla,
        imc: antropometria.imc,
        cintura: antropometria.cintura,
      }
    ),
  };
}

// ── Sugerencia de distribución por tiempo de comida ─────────────────────────

const idsPorGrupoDistribucion: Record<GrupoDistribucion, string[]> = {
  cereales: ["cereales"],
  verdurasColor: ["verduras_color"],
  verdurasHoja: ["verduras_hoja"],
  frutas: ["frutas"],
  carnesAG: ["carnes_ag"],
  carnesBG: ["carnes_bg"],
  lacteos: ["lacteos_ag", "lacteos_mg", "lacteos_bg"],
  aceites: ["aceites"],
  lipidos: ["lipidos"],
};

function encontrarCantidadPorIds(porciones: PorcionGrupo[], ids: string[]): number {
  return ids.reduce(
    (sum, id) => sum + (porciones.find((p) => p.id === id)?.cantidad || 0),
    0
  );
}

export function formatearFraccion(valor: number): string {
  if (Number.isInteger(valor)) return String(valor);
  return valor.toFixed(1);
}

function formatearDistribucion(valor: number, sufijo?: string): string | number {
  if (valor <= 0) return "";
  if (Number.isInteger(valor) && !sufijo) return valor;
  const base = formatearFraccion(valor);
  return sufijo ? `${base}${sufijo}` : base;
}

export function formatearCantidadDistribucion(valor: number | string | undefined): string {
  if (valor === undefined || valor === null || valor === "") return "";
  const parsed = parseValorDistribucion(valor);
  const num = parseFloat(parsed.cantidad);
  if (Number.isNaN(num) || num <= 0) return "";
  const base = Number.isInteger(num) ? String(num) : num.toFixed(1);
  return parsed.tag ? `${base}${parsed.tag}` : base;
}

function distribuirCantidad(
  total: number,
  porcentajes: Record<Comida, number>
): Record<Comida, number> {
  const valores: Record<Comida, number> = { desayuno: 0, meriendaAM: 0, almuerzo: 0, meriendaPM: 0, cena: 0 };
  if (total <= 0) return valores;

  comidasOrden.forEach((comida) => {
    valores[comida] = total * porcentajes[comida];
  });

  const redondeados: Record<Comida, number> = { desayuno: 0, meriendaAM: 0, almuerzo: 0, meriendaPM: 0, cena: 0 };
  comidasOrden.forEach((comida) => {
    redondeados[comida] = Math.round(valores[comida] * 2) / 2;
  });

  let suma = comidasOrden.reduce((sum, c) => sum + redondeados[c], 0);
  let diferencia = Math.round((total - suma) * 2) / 2;

  if (diferencia !== 0) {
    const ordenadas = [...comidasOrden].sort((a, b) => redondeados[b] - redondeados[a]);
    let idx = 0;
    while (Math.abs(diferencia) >= 0.5 && idx < ordenadas.length) {
      const c = ordenadas[idx];
      const delta = diferencia > 0 ? 0.5 : -0.5;
      if (redondeados[c] + delta >= 0) {
        redondeados[c] += delta;
        diferencia = Math.round((diferencia - delta) * 2) / 2;
      }
      idx++;
      if (idx >= ordenadas.length && Math.abs(diferencia) >= 0.5) idx = 0;
    }
  }

  return redondeados;
}

const porcentajesDistribucion: Record<GrupoDistribucion, Record<Comida, number>> = {
  cereales: { desayuno: 0.20, meriendaAM: 0.10, almuerzo: 0.30, meriendaPM: 0.10, cena: 0.30 },
  verdurasColor: { desayuno: 0, meriendaAM: 0, almuerzo: 0.34, meriendaPM: 0.33, cena: 0.33 },
  verdurasHoja: { desayuno: 0.34, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0, cena: 0.33 },
  frutas: { desayuno: 0.33, meriendaAM: 0, almuerzo: 0, meriendaPM: 0.33, cena: 0.34 },
  carnesAG: { desayuno: 0.17, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0.17, cena: 0.33 },
  carnesBG: { desayuno: 0.17, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0.17, cena: 0.33 },
  lacteos: { desayuno: 0.25, meriendaAM: 0.25, almuerzo: 0, meriendaPM: 0.25, cena: 0.25 },
  aceites: { desayuno: 0.34, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0, cena: 0.33 },
  lipidos: { desayuno: 0, meriendaAM: 0, almuerzo: 0, meriendaPM: 0, cena: 1 },
};

const idsGrasa: Record<GrupoDistribucion, { ag: string; bg: string[] }> = {
  carnesAG: { ag: "carnes_ag", bg: [] },
  carnesBG: { ag: "", bg: ["carnes_bg"] },
  lacteos: { ag: "lacteos_ag", bg: ["lacteos_bg", "lacteos_mg"] },
  cereales: { ag: "", bg: [] },
  verdurasColor: { ag: "", bg: [] },
  verdurasHoja: { ag: "", bg: [] },
  frutas: { ag: "", bg: [] },
  aceites: { ag: "", bg: [] },
  lipidos: { ag: "", bg: [] },
};

export function sugerirDistribucion(
  porciones: PorcionGrupo[]
): Record<Comida, Partial<Record<GrupoDistribucion, number | string>>> {
  const dist: Record<Comida, Partial<Record<GrupoDistribucion, number | string>>> = {
    desayuno: {},
    meriendaAM: {},
    almuerzo: {},
    meriendaPM: {},
    cena: {},
  };

  (Object.keys(porcentajesDistribucion) as GrupoDistribucion[]).forEach((grupo) => {
    const tieneGrasa = idsGrasa[grupo].ag !== "";
    if (!tieneGrasa) {
      const total = encontrarCantidadPorIds(porciones, idsPorGrupoDistribucion[grupo]);
      const distribuido = distribuirCantidad(total, porcentajesDistribucion[grupo]);
      comidasOrden.forEach((comida) => {
        const valor = distribuido[comida];
        if (valor > 0) {
          dist[comida][grupo] = formatearDistribucion(valor);
        }
      });
      return;
    }

    const agTotal = porciones.find((p) => p.id === idsGrasa[grupo].ag)?.cantidad || 0;
    const bgTotal = idsGrasa[grupo].bg.reduce(
      (s, id) => s + (porciones.find((p) => p.id === id)?.cantidad || 0),
      0
    );
    const totalGrupo = agTotal + bgTotal;
    const distribuido = distribuirCantidad(totalGrupo, porcentajesDistribucion[grupo]);
    const propAg = totalGrupo > 0 ? agTotal / totalGrupo : 0;
    comidasOrden.forEach((comida) => {
      const mealTotal = distribuido[comida];
      if (mealTotal <= 0) return;
      const agMeal = Math.round(mealTotal * propAg * 2) / 2;
      const bgMeal = Math.round((mealTotal - agMeal) * 2) / 2;
      const tag = agMeal > bgMeal ? "AG" : "BG";
      dist[comida][grupo] = formatearDistribucion(mealTotal, tag);
    });
  });

  return dist;
}

// ── Sugerencia de ejemplos de menú ─────────────────────────────────────────

const nombresGrupoPDF: Record<GrupoDistribucion, string> = {
  cereales: "CEREALES",
  verdurasColor: "VERDURAS DE COLOR",
  verdurasHoja: "VERDURAS DE HOJA VERDE",
  frutas: "FRUTA",
  carnesAG: "CARNE AG",
  carnesBG: "CARNE BG",
  lacteos: "LÁCTEOS",
  aceites: "ACEITE",
  lipidos: "ALIMENTOS RICOS EN LÍPIDOS",
};

const ejemplosAlimentos: Record<GrupoDistribucion, string[]> = {
  cereales: [
    "1 arepa mediana",
    "¾ taza de arroz cocido",
    "1 taza de quinoa cocida",
    "¾ taza de pasta cocida",
    "1 papa cocida",
    "1 taza de yuca sancochada",
    "½ plátano maduro",
    "2 rebanadas de pan de sándwich",
    "1 taza de cornflakes",
    "1 taza de avena",
    "1 rueda de casabe",
    "4 galletas María",
    "1 taza de arvejas cocidas",
    "1 taza de cereal de avena aros",
    "½ taza de cereal siluet original",
  ],
  verdurasColor: [
    "1 tomate",
    "½ taza de zanahoria cruda",
    "½ taza de berenjena cocida",
    "¾ taza de cebolla",
    "1 taza de brócoli cocido",
    "1 taza de coliflor cocido",
    "1 taza de champiñones",
    "5 espárragos",
  ],
  verdurasHoja: [
    "1 taza de espinaca",
    "1 taza de lechuga",
    "1 taza de repollo",
    "1 taza de acelga",
    "½ taza de calabacín",
    "½ taza de pimentón",
  ],
  frutas: [
    "1 manzana",
    "1 mango pequeño",
    "2 mandarinas",
    "1 taza de fresas",
    "1 pera",
    "1 guayaba",
    "1 naranja",
    "½ cambur",
    "1 durazno",
    "1 taza de piña",
    "½ taza de moras",
  ],
  carnesAG: [
    "60gr de muslo de pollo con piel",
    "55gr de costilla de cerdo",
    "55gr de carne de res semi-magra",
    "55gr de chuleta de cerdo",
    "2 huevos",
  ],
  carnesBG: [
    "45gr de pechuga de pollo sin piel",
    "70gr de jamón de pavo",
    "60gr de robalo o merluza",
    "55gr de atún al agua",
    "60gr de camarones",
    "4 claras de huevo",
    "50gr de carne molida magra",
    "55gr de solomo",
    "55gr de chocozuela",
  ],
  lacteos: [
    "1 taza de leche descremada",
    "¾ taza de yogurt descremado",
    "¼ taza de queso ricotta descremado",
    "1 rebanada de queso tipo paisa",
    "¼ taza de requesón bajo en grasa",
    "1 taza de leche entera",
    "¾ taza de yogurt entero",
    "1 trozo pequeño de queso llanero",
    "1 rebanada de queso amarillo",
    "2 cucharadas de queso crema",
    "1 cucharada de queso parmesano",
  ],
  aceites: [
    "1 cucharada de aceite de oliva",
    "1 cucharada de aceite de soya",
    "1 cucharada de linaza molida",
    "1 cucharada de semillas de chía",
    "2 cucharadas de mantequilla",
  ],
  lipidos: [
    "10 frutos secos (almendras/nueces)",
    "1 cucharada de mantequilla de maní",
    "1 lámina de tocineta",
  ],
};

const ordenEjemploPorGrupo: GrupoDistribucion[] = [
  "cereales",
  "verdurasHoja",
  "verdurasColor",
  "carnesAG",
  "carnesBG",
  "aceites",
  "frutas",
  "lacteos",
  "lipidos",
];

function construirComposicion(
  dist: Partial<Record<GrupoDistribucion, number | string>>
): string {
  const partes: string[] = [];

  ordenEjemploPorGrupo.forEach((grupo) => {
    const valor = dist[grupo];
    if (valor === undefined || valor === null) return;

    const num = typeof valor === "number" ? valor : parseFloat(String(valor));
    if (isNaN(num) || num <= 0) return;

    const nombreGrupo = nombresGrupoPDF[grupo];
    const cantidad = formatearFraccion(num);
    const esPlural = num > 1;
    const palabraPorcion = esPlural ? "PORCIONES" : "PORCIÓN";

    partes.push(`${cantidad} ${palabraPorcion} DE ${nombreGrupo}`);
  });

  return partes.join(" + ");
}

function normalizarAversion(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function parsearAversiones(aversionesRaw?: string): string[] {
  if (!aversionesRaw || aversionesRaw.trim() === "") return [];
  if (/ninguna en particular/i.test(aversionesRaw)) return [];
  return aversionesRaw
    .split(/[,;]/g)
    .map((a) => a.trim())
    .filter((a) => a.length > 0 && !/ninguna en particular/i.test(a));
}

function filtrarPorAversiones(opciones: string[], aversiones: string[]): string[] {
  if (aversiones.length === 0) return opciones;
  return opciones.filter((ejemplo) => {
    const ejNorm = normalizarAversion(ejemplo);
    return !aversiones.some((av) => {
      const avNorm = normalizarAversion(av);
      return ejNorm.includes(avNorm);
    });
  });
}

function coincideConPreferencias(ejemplo: string, preferencias: string[]): boolean {
  if (preferencias.length === 0) return false;
  const ejNorm = normalizarAversion(ejemplo);
  return preferencias.some((p) => {
    const pNorm = normalizarAversion(p);
    return pNorm.length > 0 && ejNorm.includes(pNorm);
  });
}

function construirEjemplo(
  dist: Partial<Record<GrupoDistribucion, number | string>>,
  aversionesRaw?: string,
  preferenciasRaw?: string
): string {
  const partes: string[] = [];
  const aversiones = parsearAversiones(aversionesRaw);
  const preferencias = parsearAversiones(preferenciasRaw);

  ordenEjemploPorGrupo.forEach((grupo) => {
    const valor = dist[grupo];
    if (valor === undefined || valor === null) return;

    const num = typeof valor === "number" ? valor : parseFloat(String(valor));
    if (isNaN(num) || num <= 0) return;

    let opcionesFiltradas = filtrarPorAversiones(ejemplosAlimentos[grupo], aversiones);
    if (!opcionesFiltradas || opcionesFiltradas.length === 0) return;

    // Priorizar alimentos preferidos por el paciente
    const preferidas = opcionesFiltradas.filter((op) => coincideConPreferencias(op, preferencias));
    if (preferidas.length > 0) {
      opcionesFiltradas = [
        ...preferidas,
        ...opcionesFiltradas.filter((op) => !preferidas.includes(op)),
      ];
    }

    const idx = Math.floor(Math.random() * opcionesFiltradas.length);
    const ejemplo = opcionesFiltradas[idx];

    if (num === 0.5) {
      partes.push(`½ de ${ejemplo.replace(/^\d+\s*(taza|rebanada|cda|cdas?|cdtas?)\s*/i, (m) => m)}`);
    } else if (num === 1) {
      partes.push(ejemplo);
    } else {
      const idx2 = (idx + 1) % opcionesFiltradas.length;
      partes.push(ejemplo);
      partes.push(opcionesFiltradas[idx2]);
    }
  });

  return partes.join(" + ");
}

const horasPorDefecto: Record<Comida, string> = {
  desayuno: "7:30 AM",
  meriendaAM: "9:00 AM",
  almuerzo: "1:30 PM",
  meriendaPM: "3:00 PM",
  cena: "9:00 PM",
};

export function sugerirEjemplosMenu(
  distribucion: Record<Comida, Partial<Record<GrupoDistribucion, number | string>>>,
  aversionesRaw?: string,
  preferenciasRaw?: string
): Record<Comida, EjemploComida> {
  const resultado: Record<Comida, EjemploComida> = {
    desayuno: { composicion: "", ejemplo: "", hora: horasPorDefecto.desayuno },
    meriendaAM: { composicion: "", ejemplo: "", hora: horasPorDefecto.meriendaAM },
    almuerzo: { composicion: "", ejemplo: "", hora: horasPorDefecto.almuerzo },
    meriendaPM: { composicion: "", ejemplo: "", hora: horasPorDefecto.meriendaPM },
    cena: { composicion: "", ejemplo: "", hora: horasPorDefecto.cena },
  };

  comidasOrden.forEach((comida) => {
    const distComida = distribucion[comida] || {};
    const tieneDatos = Object.values(distComida).some(
      (v) => v !== undefined && v !== null && v !== ""
    );

    if (!tieneDatos) return;

    resultado[comida].composicion = construirComposicion(distComida);
    resultado[comida].ejemplo = construirEjemplo(distComida, aversionesRaw, preferenciasRaw);
  });

  return resultado;
}

export function sugerirObjetivos(
  paciente: { nombre: string; edad: string; sexo: string },
  antropometria: { peso?: number | string; talla?: number | string; imc?: number | string; cintura?: number | string },
  count: number
): ObjetivoPlan[] {
  const imc = Number(antropometria?.imc) || 0;
  const cintura = Number(antropometria?.cintura) || 0;
  const clasificacion = clasificarIMC(imc, paciente.edad);
  const riesgo = cintura ? riesgoCintura(cintura, paciente.sexo) : "";
  const sexoTexto = textoSexo(paciente.sexo, paciente.edad);
  const esFemenino = paciente.sexo?.toLowerCase() === "femenino";

  const banco: ObjetivoPlan[] = [];

  if (imc >= 25) {
    banco.push({
      titulo: "Reducción de peso corporal",
      ejemplo: "Disminuir el peso corporal de forma gradual y saludable, priorizando la pérdida de grasa visceral y la preservación de masa magra mediante un plan de alimentación hipocalórico personalizado y actividad física regular.",
    });
  } else {
    banco.push({
      titulo: "Mantenimiento del peso saludable",
      ejemplo: "Preservar el estado nutricional dentro del rango de normopeso, fomentando hábitos alimentarios equilibrados y la práctica regular de actividad física.",
    });
  }

  banco.push({
    titulo: "Mejorar composición corporal",
    ejemplo: "Aumentar masa muscular y reducir porcentaje de grasa corporal mediante ajustes en la distribución de macronutrientes y ejercicio de fuerza progresivo.",
  });

  if (cintura > 0) {
    banco.push({
      titulo: "Reducción del perímetro de cintura",
      ejemplo: `Disminuir el perímetro de cintura (actual: ${Math.round(cintura)} cm, ${riesgo}) a través de alimentación antiinflamatoria y control de porciones.`,
    });
  }

  banco.push({
    titulo: "Educación alimentaria",
    ejemplo: `Fortalecer conocimientos sobre distribución de porciones, lectura de etiquetado nutricional y selección de alimentos saludables para fomentar la autonomía del ${sexoTexto}.`,
  });

  banco.push({
    titulo: "Normalizar hábitos de alimentación",
    ejemplo: "Establecer horarios de comida regulares, evitar períodos prolongados de ayuno y reducir el consumo de alimentos ultraprocesados y azúcares añadidos.",
  });

  banco.push({
    titulo: "Mejorar calidad del sueño y manejo del estrés",
    ejemplo: "Implementar estrategias de higiene del sueño y técnicas de manejo del estrés, ya que ambos factores impactan directamente en la regulación del apetito y el peso corporal.",
  });

  banco.push({
    titulo: "Seguimiento de indicadores bioquímicos",
    ejemplo: "Monitorear periódicamente perfil lipídico, glicemia, presión arterial y otros marcadores relevantes para evaluar el impacto de la intervención nutricional.",
  });

  const seleccionados: ObjetivoPlan[] = [];
  for (let i = 0; i < count; i++) {
    seleccionados.push(banco[i % banco.length]);
  }
  return seleccionados;
}

export function sugerirPorciones(
  paciente: { edad: string; sexo: string },
  antropometria: { peso?: number | string; talla?: number | string; imc?: number | string; cintura?: number | string },
  macros?: { energia: number; proteinas: number; carbohidratos: number; lipidos: number }
): PorcionGrupo[] {
  // Calcular macros si no se proporcionan
  let proteinas = macros?.proteinas || 0;
  let carbohidratos = macros?.carbohidratos || 0;
  let lipidos = macros?.lipidos || 0;
  let energia = macros?.energia || 0;

  if (!proteinas || !carbohidratos || !lipidos) {
    const calc = calcularMacronutrientes(paciente, antropometria);
    proteinas = calc.proteinas;
    carbohidratos = calc.carbohidratos;
    lipidos = calc.lipidos;
    energia = calc.energia;
  }

  // Ajustes según antropometría
  const imc = Number(antropometria?.imc) || 0;
  const cintura = Number(antropometria?.cintura) || 0;
  const sexo = (paciente?.sexo || "").toLowerCase();

  // Sobrepeso/obesidad: más verduras, menos cereales
  const tieneSobrepeso = imc >= 25;
  const tieneObesidad = imc >= 30;
  const cinturaElevada = sexo === "femenino" ? cintura >= 88 : cintura >= 102;

  // Rendimiento por porción (g de cada macronutriente)
  const R = {
    cereales: { carb: 15, prot: 2, fat: 0.5 },
    verduras_color: { carb: 5, prot: 1, fat: 0 },
    verduras_hoja: { carb: 3, prot: 2, fat: 0 },
    frutas: { carb: 15, prot: 0, fat: 0 },
    carnes_bg: { carb: 0, prot: 7, fat: 2 },
    carnes_ag: { carb: 0, prot: 7, fat: 10 },
    legumbres: { carb: 20, prot: 9, fat: 1 },
    lacteos_bg: { carb: 5, prot: 4, fat: 1 },
    lacteos_mg: { carb: 5, prot: 4, fat: 4 },
    lacteos_ag: { carb: 5, prot: 3, fat: 8 },
    lipidos: { carb: 0, prot: 0, fat: 5 },
    aceites: { carb: 0, prot: 0, fat: 5 },
    azucar: { carb: 5, prot: 0, fat: 0 },
  };

  // 1. Porciones fijas ajustadas por antropometría
  const fijas: Record<string, number> = {
    azucar: 0,
    verduras_color: tieneSobrepeso ? 4 : 3,
    verduras_hoja: tieneSobrepeso ? 3 : 2,
    frutas: tieneObesidad ? 2 : 3,
  };

  let carbAcum = fijas.verduras_color * R.verduras_color.carb
    + fijas.verduras_hoja * R.verduras_hoja.carb
    + fijas.frutas * R.frutas.carb;
  let protAcum = fijas.verduras_color * R.verduras_color.prot
    + fijas.verduras_hoja * R.verduras_hoja.prot;
  let fatAcum = 0;

  // 2. Asignar carnes según proteína restante
  const protRestante = proteinas - protAcum;
  const porcCarnesBg = Math.max(0, Math.round((protRestante * 0.65) / 7));
  const porcCarnesAgOriginal = Math.max(0, Math.round((protRestante * 0.15) / 7));
  // Si cintura elevada, reducir carnes AG
  const porcCarnesAg = cinturaElevada ? Math.min(porcCarnesAgOriginal, 1) : porcCarnesAgOriginal;
  const porcLegumbres = Math.max(0, Math.min(2, Math.round((protRestante * 0.2) / 9)));

  const carnesBg = Math.min(porcCarnesBg, 8);
  const carnesAg = Math.min(porcCarnesAg, 3);
  const legumbres = Math.min(porcLegumbres, 3);
  const lacteosBg = energia >= 1500 ? 2 : 1;

  carbAcum += legumbres * R.legumbres.carb + lacteosBg * R.lacteos_bg.carb;
  protAcum += carnesBg * R.carnes_bg.prot + carnesAg * R.carnes_ag.prot
    + legumbres * R.legumbres.prot + lacteosBg * R.lacteos_bg.prot;
  fatAcum += carnesBg * R.carnes_bg.fat + carnesAg * R.carnes_ag.fat
    + legumbres * R.legumbres.fat + lacteosBg * R.lacteos_bg.fat;

  // 3. Cereales para cubrir carbohidratos restantes
  const carbRestante = carbohidratos - carbAcum;
  const cereales = Math.max(2, Math.round(carbRestante / R.cereales.carb));

  carbAcum += cereales * R.cereales.carb;
  protAcum += cereales * R.cereales.prot;
  fatAcum += cereales * R.cereales.fat;

  // 4. Aceites y lípidos para cubrir grasas restantes
  const fatRestante = lipidos - fatAcum;
  const aceites = Math.max(0.5, Math.min(4, Math.round(fatRestante / R.aceites.fat * 2) / 2));
  const lipidosRestantes = Math.max(0, Math.round((fatRestante - aceites * R.aceites.fat) / R.lipidos.fat));

  return [
    { id: "cereales", nombre: "Cereales", cantidad: cereales },
    { id: "verduras_color", nombre: "Verduras de color", cantidad: fijas.verduras_color },
    { id: "verduras_hoja", nombre: "Verduras de hoja verde", cantidad: fijas.verduras_hoja },
    { id: "frutas", nombre: "Frutas", cantidad: fijas.frutas },
    { id: "carnes_ag", nombre: "Carnes, pescados o mariscos ALTO en grasa", cantidad: carnesAg },
    { id: "carnes_bg", nombre: "Carnes, pescados o mariscos BAJO en grasa", cantidad: carnesBg },
    { id: "legumbres", nombre: "Legumbres", cantidad: legumbres },
    { id: "lacteos_ag", nombre: "Leche y derivados ALTO en grasa", cantidad: 0 },
    { id: "lacteos_mg", nombre: "Leche y derivados MEDIO en grasa", cantidad: 0 },
    { id: "lacteos_bg", nombre: "Leche y derivados BAJO en grasa", cantidad: lacteosBg },
    { id: "lipidos", nombre: "Alimentos ricos en lípidos", cantidad: lipidosRestantes },
    { id: "aceites", nombre: "Aceites", cantidad: aceites },
    { id: "azucar", nombre: "Azúcar", cantidad: 0 },
  ];
}
