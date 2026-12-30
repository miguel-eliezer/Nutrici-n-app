import {
  PlanNutricionalData,
  PorcionGrupo,
  Comida,
  GrupoDistribucion,
  EjemploComida,
  SeleccionMenu,
  Pagina2Plan,
  Pagina4Plan,
  Pagina5Plan,
  ObjetivoPlan,
  ConfigEnergiaPlan,
} from "../types";
import { regimenPorDefecto, sugerirPrescripcion } from "./prescripcion";
import {
  calcularEnergiaObjetivo,
  defaultConfigEnergia,
  registrarResultadoEnergia,
} from "./requerimientos";
import {
  buildContexto,
  generarResumenPagina3,
  lineasResumenPagina3PorDefecto,
} from "utils/resumenAntropometria";
import { clasificarIMCPediatrico, fraseNutricionalAmable } from "utils/clasificacionIMC";
import { buscarLMS, calcularEdadMeses, calcularZScore } from "utils/zScoreCalculator";
import { edadAnios, edadTexto } from "utils/edadPaciente";
import { clasificarGrasaCorporal } from "utils/diagnosticoAntropometrico";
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
import {
  ejemplosPorComida,
  PLANTILLAS_COMIDA,
  LEGUMBRES_EJEMPLOS,
  alimentosParaSugerencia,
} from "data/comidasPorTiempo";
import {
  perteneceAGrupo,
  parsearPorcion,
  type GrupoAlimento,
  type MomentoAlimento,
} from "data/alimentos";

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
  // { id: "lacteos_mg", nombre: "Leche y derivados MEDIO en grasa", cantidad: 0 },
  { id: "lacteos_bg", nombre: "Leche y derivados BAJO en grasa", cantidad: 2 },
  { id: "lipidos", nombre: "Alimentos ricos en lípidos", cantidad: 1 },
  { id: "aceites", nombre: "Aceites", cantidad: 1 },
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

/** Formato compacto: hasta 2 decimales sin ceros sobrantes (36 → "36"). */
function fmtCorto(valor: number): string {
  return Number(valor.toFixed(2)).toLocaleString("es-ES");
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
  paciente: { nombre: string; edad: string; sexo: string; fechaNacimiento?: string },
  antropometria: {
    peso?: number | string;
    talla?: number | string;
    imc?: number | string;
    cintura?: number | string;
    /** Nuevos: para enriquecer el diagnóstico con composición corporal. */
    grasaCorporal?: number | string;
    ffmi?: number | string;
  },
  contextoClinico?: ContextoClinicoPlan
): string {
  const imc = Number(antropometria?.imc) || 0;
  const cintura = Number(antropometria?.cintura) || 0;
  const peso = Number(antropometria?.peso) || 0;
  const talla = Number(antropometria?.talla) || 0;
  let texto = "";
  if (imc && cintura) {
    const riesgo = riesgoCintura(cintura, paciente.sexo);
    const sexoTexto = textoSexo(paciente.sexo, paciente.edad);
    const edadNumP = edadAnios(paciente.fechaNacimiento, paciente.edad) ?? NaN;
    const esPedi = !isNaN(edadNumP) && edadNumP >= 0 && edadNumP < 20;
    const edadMesesP = paciente.fechaNacimiento
      ? calcularEdadMeses(paciente.fechaNacimiento)
      : !isNaN(edadNumP)
        ? edadNumP * 12 + 6
        : 0;
    const zTxt = (z: number) => `${z > 0 ? "+" : ""}${z.toFixed(2).replace(".", ",")}`;
    const edadTxt = edadTexto(
      paciente.fechaNacimiento,
      paciente.edad,
      paciente.edad || "—",
    );

    if (esPedi) {
      // Menores: IMC/Edad con z-score (≥5 años); antes de5 años el indicador
      // oficial es Peso/Talla. Texto en lenguaje simple: lo lee el paciente.
      const infoIMC = clasificarIMCPediatrico(imc, edadMesesP, paciente.sexo);
      if (infoIMC) {
        texto = `Paciente ${sexoTexto} de ${edadTxt} de edad presenta un IMC por edad de Z ${zTxt(infoIMC.z)}, ${fraseNutricionalAmable(infoIMC.z)} (IMC ${formatearNumero(imc, 1)} kg/mt2) y ${riesgo} según c.cintura (${Math.round(cintura)} cm).`;
      } else if (edadMesesP < 61 && peso > 0 && talla > 0) {
        const sx = (paciente.sexo || "").toLowerCase().startsWith("femen") ? "femenino" : "masculino";
        const lms = buscarLMS(edadMesesP < 24 ? "pesoLongitud" : "pesoEstatura", sx, talla);
        if (lms) {
          const z = Math.round(calcularZScore(peso, lms.L, lms.M, lms.S) * 100) / 100;
          texto = `Paciente ${sexoTexto} de ${edadTxt} de edad presenta un peso para su talla de Z ${zTxt(z)}, ${fraseNutricionalAmable(z)} y ${riesgo} según c.cintura (${Math.round(cintura)} cm).`;
        }
      }
    } else {
      const clasificacion = clasificarIMC(imc, paciente.edad);
      // Composición corporal (pedido por la nutricionista): % de masa grasa
      // con su clasificación e índice de masa muscular, si el registro los tiene.
      const grasaPct = Number(antropometria?.grasaCorporal) || 0;
      const ffmiVal = Number(antropometria?.ffmi) || 0;
      const extras: string[] = [];
      if (grasaPct > 0) {
        extras.push(
          `${clasificarGrasaCorporal(grasaPct, paciente.sexo).toLowerCase()} % de masa grasa (${fmtCorto(grasaPct)}%) en última valoración`
        );
      }
      if (ffmiVal > 0) {
        extras.push(`índice de masa muscular promedio (${fmtCorto(ffmiVal)})`);
      }
      texto =
        extras.length > 0
          ? `Paciente ${sexoTexto} de ${edadTxt} de edad presenta estado nutricional de ${clasificacion} según IMC (${formatearNumero(imc, 1)} kg/mt2), ${riesgo}, ${extras.join(" e ")}.`
          : `Paciente ${sexoTexto} de ${edadTxt} de edad presenta estado nutricional de ${clasificacion} según IMC (${formatearNumero(imc, 1)} kg/mt2) y ${riesgo} según c.cintura (${Math.round(cintura)} cm).`;
    }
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
  litiasisRenal: "Litiasis renal",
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
  antropometria: { peso?: number | string; talla?: number | string; imc?: number | string },
  config?: ConfigEnergiaPlan
): { energia: number; proteinas: number; carbohidratos: number; lipidos: number; pctProteinas?: number; pctCarbohidratos?: number; pctLipidos?: number; proteinaModo?: "porcentaje" | "gkg"; proteinaObjetivoGKg?: number } {
  const cfg = config ?? defaultConfigEnergia(paciente, antropometria);
  // §3–§5: energía por el método y peso de cálculo configurados (no Mifflin fijo).
  const energia = Math.max(0, calcularEnergiaObjetivo(cfg, paciente, antropometria).energiaCalculada);

  const pctP = 25;
  const pctC = 50;
  const pctL = 25;
  const proteinas = Math.round(((energia * (pctP / 100)) / 4) * 10) / 10;
  const carbohidratos = Math.round(((energia * (pctC / 100)) / 4) * 10) / 10;
  const lipidos = Math.round(((energia * (pctL / 100)) / 9) * 10) / 10;

  return {
    energia,
    proteinas: Math.max(0, proteinas),
    carbohidratos: Math.max(0, carbohidratos),
    lipidos: Math.max(0, lipidos),
    pctProteinas: pctP,
    pctCarbohidratos: pctC,
    pctLipidos: pctL,
    proteinaModo: "porcentaje",
    proteinaObjetivoGKg: 0,
  };
}

export function pagina2PorDefecto(
  paciente?: { nombre: string; edad: string; sexo: string; fechaNacimiento?: string },
  antropometria?: {
    peso?: number;
    talla?: number;
    imc?: number;
    cintura?: number;
    /** Nuevos: para la meta antropométrica con datos reales. */
    grasaCorporal?: number;
    ffmi?: number;
  },
  objetivos?: ObjetivoPlan[],
  contextoClinico?: ContextoClinicoPlan
): Pagina2Plan {
  const configEnergia = defaultConfigEnergia(paciente, antropometria);
  const calcRes =
    paciente && antropometria
      ? calcularEnergiaObjetivo(configEnergia, paciente, antropometria)
      : null;
  if (calcRes) {
    Object.assign(configEnergia, registrarResultadoEnergia(configEnergia, calcRes));
  }
  configEnergia.energiaCalculada = calcRes?.energiaCalculada ?? 0;
  configEnergia.pesoCalculoKg = calcRes?.pesoCalculoKg ?? 0;
  configEnergia.descripcionCalculo = calcRes?.descripcion ?? "";
  configEnergia.energiaEditadaManual = false;

  const macros =
    paciente && antropometria
      ? calcularMacronutrientes(paciente, antropometria, configEnergia)
      : { energia: 0, proteinas: 0, carbohidratos: 0, lipidos: 0 };

  const prescripcionDefault = sugerirPrescripcion(macros, {
    paciente,
    antropometria,
    comidasDia: 5,
    get: calcRes?.get,
    rangoNormoPct: configEnergia.rangoNormoPct,
    regimen: regimenPorDefecto(),
  });

  const imc = Number(antropometria?.imc) || 0;
  const grasaActual = Number(antropometria?.grasaCorporal) || 0;
  const ffmiActual = Number(antropometria?.ffmi) || 0;
  // Meta con datos reales (estilo pedido por la nutricionista): objetivo de
  // % de masa grasa (−6 puntos, mínimo 15) y de FFMI (+1), a un mes y medio.
  const metaConDatos =
    grasaActual > 0 && ffmiActual > 0
      ? `Reducir progresivamente el % de masa grasa (${fmtCorto(
          Math.max(15, Math.round(grasaActual - 6))
        )}%) en un plazo de un mes y medio y aumentar el índice de masa muscular (${fmtCorto(
          Math.round(ffmiActual + 1)
        )}).`
      : "";
  const metaAntropometrica = imc > 0 && imc < 18.5
    ? "Aumentar progresivamente el peso hasta alcanzar el rango antropométrico de referencia, preservando la masa muscular."
    : imc >= 25
    ? metaConDatos || "Reducir progresivamente el peso y el perímetro de cintura, preservando la masa magra."
    : "Mantener el peso, la composición corporal y el perímetro de cintura dentro del rango antropométrico de referencia.";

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
    metaProximaSesion: metaAntropometrica,
    prescripcionDietetica: prescripcionDefault,
    objetivos: objetivos && objetivos.length > 0 ? objetivos : [{ titulo: "", ejemplo: "" }],
    configEnergia,
    regimen: regimenPorDefecto(),
    // Método factorial: 40 ml/kg/día × peso actual (OMS/hidratación estándar).
    requerimientoAguaMl:
      Number(antropometria?.peso) > 0 ? Math.round(40 * Number(antropometria!.peso)) : 0,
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
  // Planes guardados antes de §3–§5: completa la configuración energética y
  // deja la auditoría calculada vs prescrita (§10).
  const configOriginal = plan.pagina2.configEnergia;
  let configEnergia: ConfigEnergiaPlan = {
    ...defaultConfigEnergia(paciente, antropometria),
    ...(configOriginal || {}),
  };
  const calcAuditoria = calcularEnergiaObjetivo(configEnergia, paciente, antropometria);
  const energiaCalculadaAnterior = Number(configOriginal?.energiaCalculada) || 0;
  const energiaCalculadaNueva = energiaCalculadaAnterior > 0
    ? energiaCalculadaAnterior
    : calcAuditoria.energiaCalculada;
  configEnergia = {
    ...registrarResultadoEnergia(configEnergia, calcAuditoria, configOriginal?.fechaCalculo || new Date().toISOString()),
    tmbCalculada: Number(configOriginal?.tmbCalculada) > 0 ? configOriginal!.tmbCalculada : calcAuditoria.tmb,
    getEstimado: Number(configOriginal?.getEstimado) > 0 ? configOriginal!.getEstimado : calcAuditoria.get,
    energiaBase: Number(configOriginal?.energiaBase) > 0 ? configOriginal!.energiaBase : calcAuditoria.energiaBase,
    pesoCalculoKg: Number(configOriginal?.pesoCalculoKg) > 0 ? configOriginal!.pesoCalculoKg : calcAuditoria.pesoCalculoKg,
    energiaCalculada: energiaCalculadaNueva,
    descripcionCalculo:
      energiaCalculadaAnterior > 0 && configOriginal?.descripcionCalculo
        ? configOriginal.descripcionCalculo
        : calcAuditoria.descripcion,
    energiaEditadaManual:
      energiaCalculadaAnterior > 0
        ? !!configOriginal?.energiaEditadaManual
        : plan.pagina2.macronutrientes.energia > 0 &&
          calcAuditoria.energiaCalculada > 0 &&
          plan.pagina2.macronutrientes.energia !== calcAuditoria.energiaCalculada,
  };
  return {
    ...plan,
    pagina2: {
      ...plan.pagina2,
      configEnergia,
      regimen: { ...regimenPorDefecto(), ...(plan.pagina2.regimen || {}) },
      diagnosticoIntegrado:
        plan.pagina2.diagnosticoIntegrado || defaults.diagnosticoIntegrado,
      odin: plan.pagina2.odin || defaults.odin,
      metaProximaSesion:
        plan.pagina2.metaProximaSesion || defaults.metaProximaSesion,
      prescripcionDietetica:
        plan.pagina2.prescripcionDietetica || defaults.prescripcionDietetica,
      macronutrientes: plan.pagina2.macronutrientes.energia
        ? {
            ...plan.pagina2.macronutrientes,
            proteinaModo: plan.pagina2.macronutrientes.proteinaModo || "porcentaje",
            proteinaObjetivoGKg: Number(plan.pagina2.macronutrientes.proteinaObjetivoGKg) || 0,
          }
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
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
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
    // Desempate por el valor crudo (no el redondeado): la corrección cae en la
    // comida con mayor porcentaje real del grupo, no en la primera de la lista.
    const ordenadas = [...comidasOrden].sort((a, b) => valores[b] - valores[a]);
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
  verdurasColor: { desayuno: 0, meriendaAM: 0, almuerzo: 0.5, meriendaPM: 0, cena: 0.5 },
  verdurasHoja: { desayuno: 0.34, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0, cena: 0.33 },
  frutas: { desayuno: 0.33, meriendaAM: 0, almuerzo: 0, meriendaPM: 0.33, cena: 0.34 },
  // §4/§9: las carnes ALTAS en grasa no van a la merienda (solo proteína
  // ligera opcional: jamón, claras, whey — que llega por carnesBG).
  carnesAG: { desayuno: 0.17, meriendaAM: 0, almuerzo: 0.415, meriendaPM: 0, cena: 0.415 },
  carnesBG: { desayuno: 0.17, meriendaAM: 0, almuerzo: 0.33, meriendaPM: 0.17, cena: 0.33 },
  lacteos: { desayuno: 0.25, meriendaAM: 0.25, almuerzo: 0, meriendaPM: 0.25, cena: 0.25 },
  // §2/§7: el aceite acompaña al almuerzo y a la cena; con 1 porción/día (0.5)
  // el redondeo lo lleva a una de las dos comidas, nunca al desayuno.
  aceites: { desayuno: 0, meriendaAM: 0, almuerzo: 0.5, meriendaPM: 0, cena: 0.5 },
  // §9: grasas en desayuno/meriendas (aguacate, mantequilla de maní, semillas)
  // y cena; ya no va solo a la cena. Con 1 porción/día el redondeo (0.5) deja
  // desayuno + merienda PM; con 2 o más se reparte entre las 4 comidas.
  lipidos: { desayuno: 0.35, meriendaAM: 0.15, almuerzo: 0, meriendaPM: 0.35, cena: 0.15 },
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

/** Nombres cortos de grupo, igual que los que imprime el PDF. */
export const nombresGrupoPDF: Record<GrupoDistribucion, string> = {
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

// Palabras que identifican un grupo de alimentos al interpretar
// preferencias/aversiones escritas por la profesional (texto libre).
const ETIQUETAS_GRUPO: Record<GrupoDistribucion, string[]> = {
  cereales: ["cereal", "cereales", "tubérculo", "tuberculo", "arroz", "pasta", "pan"],
  verdurasColor: ["verdura", "verduras", "hortaliza", "vegetal", "vegetales"],
  verdurasHoja: ["verdura", "verduras", "hoja verde", "vegetal", "vegetales"],
  frutas: ["fruta", "frutas"],
  carnesAG: ["carne", "carnes", "pollo", "pescado", "proteína", "proteina"],
  carnesBG: ["carne", "carnes", "pollo", "pescado", "proteína", "proteina"],
  lacteos: ["lácteo", "lacteo", "lácteos", "lacteos", "leche", "queso", "yogur"],
  aceites: ["aceite", "aceites", "grasa", "grasas"],
  lipidos: ["lípido", "lipido", "lípidos", "lipidos", "fruto seco", "frutos secos", "aguacate", "nueces"],
};

function grupoCoincideConLista(
  grupo: GrupoDistribucion,
  lista: string[]
): boolean {
  if (lista.length === 0) return false;
  const etiquetas = ETIQUETAS_GRUPO[grupo] || [];
  return lista.some((item) => {
    const norm = normalizarAversion(item);
    return etiquetas.some((et) => norm.includes(normalizarAversion(et)));
  });
}

/**
 * Grupos que componen el menú sugerido de un tiempo de comida, según la
 * plantilla oficial (máx. 5–6 grupos). Se usa tanto para la composición como
 * para el ejemplo práctico, así ambos siempre coinciden.
 */
function gruposParaMenu(
  comida: Comida,
  dist: Partial<Record<GrupoDistribucion, number | string>>
): GrupoDistribucion[] {
  const presentes = gruposConPorcion(dist);
  const plantillas = PLANTILLAS_COMIDA[comida] || [];
  const plantilla =
    plantillas.length > 0
      ? plantillas[Math.floor(Math.random() * plantillas.length)]
      : [];

  const equivalentes: Partial<Record<GrupoDistribucion, GrupoDistribucion[]>> = {
    carnesAG: ["carnesBG"],
    carnesBG: ["carnesAG"],
    verdurasHoja: ["verdurasColor"],
    verdurasColor: ["verdurasHoja"],
  };

  const resultado: GrupoDistribucion[] = [];
  plantilla.forEach((grupo) => {
    if (resultado.includes(grupo)) return;
    if (presentes.includes(grupo)) {
      resultado.push(grupo);
      return;
    }
    const alterno = (equivalentes[grupo] || []).find(
      (g) => presentes.includes(g) && !resultado.includes(g)
    );
    if (alterno) resultado.push(alterno);
  });

  // Sin plantilla aplicable: usar los grupos presentes (máximo 5).
  if (resultado.length === 0) return presentes.slice(0, 5);
  return resultado;
}

function construirComposicion(
  dist: Partial<Record<GrupoDistribucion, number | string>>,
  aversionesRaw?: string,
  grupos?: GrupoDistribucion[]
): string {
  const partes: string[] = [];
  const orden = grupos && grupos.length > 0 ? grupos : ordenEjemploPorGrupo;

  orden.forEach((grupo) => {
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

function gruposConPorcion(
  dist: Partial<Record<GrupoDistribucion, number | string>>
): GrupoDistribucion[] {
  const grupos: GrupoDistribucion[] = [];
  ordenEjemploPorGrupo.forEach((grupo) => {
    const valor = dist[grupo];
    if (valor === undefined || valor === null) return;
    const num = typeof valor === "number" ? valor : parseFloat(String(valor));
    if (!isNaN(num) && num > 0) grupos.push(grupo);
  });
  return grupos;
}

// Ordena los grupos según una plantilla de combinación del tiempo de comida (§7).
// Los grupos con porción que no estén en la plantilla se agregan al final:
// nunca se omite un grupo con porción asignada.
function ordenPorPlantilla(
  comida: Comida,
  grupos: GrupoDistribucion[]
): GrupoDistribucion[] {
  const plantillas = PLANTILLAS_COMIDA[comida] || [];
  const plantilla =
    plantillas.length > 0 ? plantillas[Math.floor(Math.random() * plantillas.length)] : [];
  const enPlantilla = plantilla.filter((g) => grupos.includes(g));
  const resto = ordenEjemploPorGrupo.filter(
    (g) => grupos.includes(g) && !enPlantilla.includes(g)
  );
  return [...enPlantilla, ...resto];
}

function elegir(opciones: string[]): string {
  if (opciones.length === 0) return "";
  return opciones[Math.floor(Math.random() * opciones.length)];
}

// Convierte una ración a su mitad legible: "1 taza de avena" → "½ taza de avena",
// "60gr de pollo" → "30gr de pollo", "2 huevos" → "1 huevo", "4 galletas" → "2 galletas".
export function textoMedia(racion: string): string {
  const r = racion.trim();
  if (r.startsWith("½")) return `¼${r.slice(1)}`;
  const gr = r.match(/^(\d+)\s*gr\b/i);
  if (gr) {
    const n = parseInt(gr[1], 10);
    if (n > 0 && n % 2 === 0) return r.replace(/^(\d+)(\s*gr)/i, `${n / 2}$2`);
    return `½ de ${r}`;
  }
  const m = r.match(/^(\d+)\s+(.*)$/);
  if (m) {
    const n = parseInt(m[1], 10);
    const resto = m[2];
    if (n === 1) return `½ ${resto}`;
    if (n % 2 === 0) {
      const mitad = n / 2;
      if (mitad === 1) {
        const primera = resto.split(" ")[0];
        const singular = /[áéíóúa-z]s$/i.test(primera) && !/ces$/i.test(primera)
          ? primera.replace(/s$/i, "")
          : primera;
        return `1 ${resto.replace(primera, singular)}`;
      }
      return `${mitad} ${resto}`;
    }
    return `½ de ${r}`;
  }
  return `½ de ${r}`;
}

// Grupo de distribución del plan → grupo del catálogo de alimentos.
const GRUPO_DIST_A_ALIMENTO: Partial<Record<GrupoDistribucion, GrupoAlimento>> = {
  cereales: "cereales",
  verdurasColor: "verduras",
  verdurasHoja: "verduras",
  frutas: "frutas",
  carnesAG: "proteinas_animales",
  carnesBG: "proteinas_animales",
  lacteos: "lacteos",
  aceites: "grasas",
  lipidos: "lipidos",
};

const NOMBRE_TIEMPO_MENU: Record<Comida, string> = {
  desayuno: "Desayuno",
  meriendaAM: "Merienda",
  almuerzo: "Almuerzo",
  meriendaPM: "Merienda",
  cena: "Cena",
};

/** Texto de ración de un alimento del catálogo: "1 taza de Arroz blanco". */
function textoRacionCatalogo(nombre: string, porcion?: string): string {
  const { cantidad, medida } = parsearPorcion(porcion);
  const primeraMedida = (medida || "").split(" ")[0];
  if (cantidad > 0 && primeraMedida) {
    return `${formatearFraccion(cantidad)} ${primeraMedida} de ${nombre}`;
  }
  if (medida) return `${medida} de ${nombre}`;
  return nombre;
}

/**
 * Opciones del catálogo de alimentos que corresponden al momento del día del
 * menú (desayuno, merienda, almuerzo o cena) y al grupo de la porción.
 *
 * `MOMENTOS_PARA_PLAN` amplía los momentos aceptados (corrige la
 * sobre-exclusión: lácteos/frutas en la comida principal) y la matriz §9 de
 * `comidasPorTiempo` sigue excluyendo lo que no corresponde a la comida.
 */
const MOMENTOS_PARA_PLAN: Record<Comida, MomentoAlimento[] | null> = {
  desayuno: ["desayuno", "merienda"],
  meriendaAM: ["merienda", "desayuno"],
  meriendaPM: ["merienda", "desayuno"],
  // Comidas principales: manda la matriz §9 (permite), no el momento.
  almuerzo: null,
  cena: null,
};

function opcionesCatalogoPara(
  comida: Comida,
  grupo: GrupoDistribucion
): string[] {
  const grupoAlimento = GRUPO_DIST_A_ALIMENTO[grupo];
  if (!grupoAlimento) return [];
  return alimentosParaSugerencia(
    NOMBRE_TIEMPO_MENU[comida],
    MOMENTOS_PARA_PLAN[comida] ?? null
  )
    .filter((a) => perteneceAGrupo(a, grupoAlimento))
    .map((a) => textoRacionCatalogo(a.nombre, a.porcion));
}

function construirEjemplo(
  comida: Comida,
  dist: Partial<Record<GrupoDistribucion, number | string>>,
  usados: Set<string>,
  aversionesRaw?: string,
  preferenciasRaw?: string,
  legumbresSemanal?: number,
  gruposMenu?: GrupoDistribucion[]
): string {
  const partes: string[] = [];
  const aversiones = parsearAversiones(aversionesRaw);
  const preferencias = parsearAversiones(preferenciasRaw);

  const grupos =
    gruposMenu && gruposMenu.length > 0
      ? gruposMenu
      : ordenPorPlantilla(comida, gruposConPorcion(dist));

  grupos.forEach((grupo) => {
    const valor = dist[grupo];
    if (valor === undefined || valor === null) return;

    const num = typeof valor === "number" ? valor : parseFloat(String(valor));
    if (isNaN(num) || num <= 0) return;

    // Se combinan los ejemplos curados con los alimentos del catálogo cuyo
    // momento del día coincide con esta comida (y el mismo grupo).
    const base = Array.from(
      new Set([
        ...(ejemplosPorComida[comida][grupo] || []),
        ...opcionesCatalogoPara(comida, grupo),
      ])
    );
    // Si la preferencia coincide con el grupo completo, se repite para que
    // tenga más probabilidad de salir en la sugerencia.
    const combinadas = grupoCoincideConLista(grupo, preferencias)
      ? [...base, ...base, ...base]
      : base;
    let opcionesFiltradas = filtrarPorAversiones(combinadas, aversiones);
    if (!opcionesFiltradas || opcionesFiltradas.length === 0) return;

    // No repetir la misma preparación durante el día si queda alternativa (§10)
    const sinUsar = opcionesFiltradas.filter((op) => !usados.has(op));
    let primario = sinUsar.length > 0 ? sinUsar : opcionesFiltradas;
    let secundario = opcionesFiltradas;

    // Priorizar alimentos preferidos por el paciente (azar entre los preferidos)
    if (preferencias.length > 0) {
      const prefPrimario = primario.filter((op) => coincideConPreferencias(op, preferencias));
      if (prefPrimario.length > 0) primario = prefPrimario;
      const prefSecundario = secundario.filter((op) => coincideConPreferencias(op, preferencias));
      if (prefSecundario.length > 0) secundario = prefSecundario;
    }

    // Aritmética exacta de porciones (§6): enteras + una media si sobra ≥0.5.
    // Se limita por grupo para que el menú no repita demasiados alimentos.
    const enteras = Math.floor(num);
    const conMedia = num - enteras >= 0.5 || enteras === 0;
    const topeGrupo = grupo === "aceites" || grupo === "lipidos" ? 1 : 2;
    const necesarios = Math.min(enteras + (conMedia ? 1 : 0), topeGrupo);

    const elegidos: string[] = [];
    const tomarDe = (pool: string[]) => {
      const copia = pool.filter((op) => !elegidos.includes(op));
      while (elegidos.length < necesarios && copia.length > 0) {
        const idx = Math.floor(Math.random() * copia.length);
        elegidos.push(copia[idx]);
        copia.splice(idx, 1);
      }
    };
    tomarDe(primario);
    tomarDe(secundario);
    tomarDe(opcionesFiltradas);
    if (elegidos.length === 0) return;

    elegidos.forEach((op) => usados.add(op));
    elegidos.forEach((op, i) => {
      partes.push(conMedia && i === enteras ? textoMedia(op) : op);
    });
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
  preferenciasRaw?: string,
  porciones?: PorcionGrupo[],
  horas?: Partial<Record<Comida, string>>
): Record<Comida, EjemploComida> {
  const horaDe = (comida: Comida) => {
    const h = (horas?.[comida] || "").trim();
    return h || horasPorDefecto[comida];
  };
  const resultado: Record<Comida, EjemploComida> = {
    desayuno: { composicion: "", ejemplo: "", hora: horaDe("desayuno") },
    meriendaAM: { composicion: "", ejemplo: "", hora: horaDe("meriendaAM") },
    almuerzo: { composicion: "", ejemplo: "", hora: horaDe("almuerzo") },
    meriendaPM: { composicion: "", ejemplo: "", hora: horaDe("meriendaPM") },
    cena: { composicion: "", ejemplo: "", hora: horaDe("cena") },
  };

  const legumbresSemanal =
    porciones?.find((p) => p.id === "legumbres")?.cantidad || 0;
  // Alimentos ya elegidos en el día: evita repetir la misma preparación.
  const usados = new Set<string>();

  comidasOrden.forEach((comida) => {
    const distComida = distribucion[comida] || {};
    const tieneDatos = Object.values(distComida).some(
      (v) => v !== undefined && v !== null && v !== ""
    );

    if (!tieneDatos) return;

    // La composición y el ejemplo usan exactamente los mismos grupos.
    const grupos = gruposParaMenu(comida, distComida);
    resultado[comida].composicion = construirComposicion(
      distComida,
      aversionesRaw,
      grupos
    );
    resultado[comida].ejemplo = construirEjemplo(
      comida,
      distComida,
      usados,
      aversionesRaw,
      preferenciasRaw,
      legumbresSemanal,
      grupos
    );
  });

  return resultado;
}

// ── Ejemplo de un día de alimentación: porciones seleccionables ──────────────
//
// Pedido de la nutricionista: en cada tiempo de comida se quiere una flechita
// para elegir el alimento de cada porción (p. ej. el tipo de cereal) y la
// cantidad de esa porción ("4 cucharadas de harina de maíz", "2 huevos").

export interface OpcionSlotMenu {
  /** Nombre del alimento (va en el desplegable y en el texto del ejemplo). */
  nombre: string;
  /** Porción típica del alimento ("4 cda 50g"). */
  tipica: string;
  /** Etiqueta completa mostrada en la flechita ("Harina de maíz (4 cda 50g)"). */
  texto: string;
  /** Nombre para mostrar SIN cantidad ni medida ("Huevos"): el campo de la
   *  derecha ya indica la cantidad, así que no hace falta repetirla. */
  etiqueta: string;
}

/** "1 unidad de Huevos" / "½ taza de arroz cocido" → solo el alimento. */
const RE_MEDIDA_DE =
  /^(unidad|unidades|taza|tazas|cda|cdas|cucharada|cucharadas|cdta|cdtas|trozo|trozos|filete|filetes|rebanada|rebanadas|l[aá]mina|l[aá]minas|vaso|vasos|porci[oó]n|porciones|scoop|lata|latas|copa|copas|paquete|paquetes|botella|botellas|dosificador|cuchar[oó]n|cucharones|gr|gramos|ml|kg|oz|mitad|mitades|media|medias|pieza|piezas)\.?\s+de\s+(.+)$/i;

/** "70gr de jamón de pavo" → "jamón de pavo". */
const RE_CANTIDAD_UNIDAD =
  /^(\d+(?:[.,]\d+)?)\s*(gr|g|ml|kg|oz|unidades?|uds?|piezas?|tazas?|cdas?|cucharadas?|rebanadas?|trozos?)\.?\s*(?:de\s+)?(.+)$/i;

/** Texto que se muestra en el desplegable: sin cantidad ni medida. */
function etiquetaAlimento(nombre: string): string {
  let base = (nombre || "").trim();
  if (!base) return "";
  const m1 = base.match(RE_MEDIDA_DE);
  if (m1 && m1[2]) base = m1[2].trim();
  const m2 = base.match(RE_CANTIDAD_UNIDAD);
  if (m2 && m2[3]) base = m2[3].trim();
  if (!base) return (nombre || "").trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export interface SlotMenu {
  grupo: GrupoDistribucion;
  /** Etiqueta de la ranura, ej. "Cereales (2 porciones)". */
  etiqueta: string;
  /** Porciones de este grupo en la distribución (para el contexto). */
  cantidad: number;
  opciones: OpcionSlotMenu[];
}

/** "Harina de maíz (4 cda 50g)" o "1 arepa mediana" → alimento + porción. */
function partirOpcion(texto: string): OpcionSlotMenu {
  const limpio = (texto || "").trim();
  if (!limpio) return { nombre: "", tipica: "", texto: "", etiqueta: "" };

  /** ¿El texto empieza con una cantidad? ("4 cda 50g", "½ taza"). */
  const esCantidad = (s: string) =>
    /^(?:\d+(?:[.,]\d+)?|¾|½|¼)/.test((s || "").trim());

  let nombre = limpio;
  let tipica = "";

  // 1) "Harina de maíz (4 cda 50g)" → el paréntesis trae la cantidad.
  //    Si el paréntesis no es una cantidad ("Avena (cruda)"), se conserva
  //    el texto entero como nombre para no partirlo mal.
  const conParentesis = limpio.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
  if (conParentesis && conParentesis[1].trim() && esCantidad(conParentesis[2])) {
    nombre = conParentesis[1].trim();
    tipica = conParentesis[2].trim();
  }

  // 2) "1 arepa mediana" / "0.5 taza de Avena" → cantidad + alimento,
  //    para que la porción quede editable ("1" → "2 huevos").
  const conCantidad = nombre.match(/^(\d+(?:[.,]\d+)?|¾|½|¼)\s+(.+)$/);
  if (!tipica && conCantidad && conCantidad[2].trim().length > 2) {
    tipica = conCantidad[1].trim();
    nombre = conCantidad[2].trim();
  }

  // 3) Sin cantidad: el texto entero es el alimento.
  return {
    nombre,
    tipica,
    texto: limpio,
    etiqueta: etiquetaAlimento(nombre),
  };
}

function normalizarTexto(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Alimentos disponibles para cada porción (catálogo + ejemplos curados). */
export function opcionesDeSlotMenu(
  comida: Comida,
  grupo: GrupoDistribucion,
  aversionesRaw?: string,
  preferenciasRaw?: string
): OpcionSlotMenu[] {
  const aversiones = parsearAversiones(aversionesRaw);
  const preferencias = parsearAversiones(preferenciasRaw);
  const base = Array.from(
    new Set([
      ...(ejemplosPorComida[comida][grupo] || []),
      ...opcionesCatalogoPara(comida, grupo),
    ])
  );
  const disponibles = filtrarPorAversiones(base, aversiones);
  const preferidas = disponibles.filter((o) =>
    coincideConPreferencias(o, preferencias)
  );
  const resto = disponibles.filter((o) => !preferidas.includes(o));

  // Sin repetir: "2 huevos" y "1 unidad de Huevos" se muestran igual.
  const vistas = new Set<string>();
  return [...preferidas, ...resto]
    .map(partirOpcion)
    .filter((o) => {
      const clave = (o.etiqueta || o.nombre).toLowerCase().trim();
      if (!clave || vistas.has(clave)) return false;
      vistas.add(clave);
      return true;
    });
}

/**
 * Ranuras de un tiempo de comida: **una fila por grupo de alimento** (no una
 * por porción), porque el menú es un *ejemplo* de lo que se come en el día y
 * tiene que ser fácil de completar: una flechita para elegir el alimento y un
 * campo con la cantidad.
 *
 * `gruposForzados` permite indicar un layout distinto (se conserva por
 * compatibilidad; el texto libre se reparte por grupos en `seleccionesDesdeEjemplo`).
 */
export function slotsDeMenu(
  comida: Comida,
  dist: Partial<Record<GrupoDistribucion, number | string>>,
  aversionesRaw?: string,
  preferenciasRaw?: string,
  gruposForzados?: GrupoDistribucion[]
): SlotMenu[] {
  const slots: SlotMenu[] = [];

  const agregar = (grupo: GrupoDistribucion, cantidad: number) => {
    slots.push({
      grupo,
      cantidad,
      // Nombre corto (igual que el PDF) para que la fila no quede cortada.
      etiqueta: `${nombresGrupoPDF[grupo]} (${cantidad} ${
        cantidad === 1 ? "porción" : "porciones"
      })`,
      opciones: opcionesDeSlotMenu(comida, grupo, aversionesRaw, preferenciasRaw),
    });
  };

  // Layout indicado a mano: un grupo por ranura, sin duplicados.
  if (gruposForzados && gruposForzados.length > 0) {
    const conteo: Record<string, number> = {};
    gruposForzados.forEach((g) => {
      conteo[g] = (conteo[g] || 0) + 1;
    });
    const vistos = new Set<GrupoDistribucion>();
    gruposForzados.forEach((g) => {
      if (vistos.has(g)) return;
      vistos.add(g);
      agregar(g, conteo[g] || 1);
    });
    return slots;
  }

  gruposConPorcion(dist).forEach((grupo) => {
    const valor = dist[grupo];
    const num =
      typeof valor === "number" ? valor : parseFloat(String(valor));
    if (isNaN(num) || num <= 0) return;

    const enteras = Math.floor(num);
    const conMedia = num - enteras >= 0.5 || enteras === 0;
    const tope = grupo === "aceites" || grupo === "lipidos" ? 1 : 4;
    const cantidad = Math.min(
      Math.max(1, enteras + (conMedia ? 1 : 0)),
      tope
    );
    agregar(grupo, cantidad);
  });

  return slots;
}

/** Redacta el texto de una ranura: "4 cucharadas" + "Harina de maíz". */
export function textoDeSeleccion(s: SeleccionMenu): string {
  const alim = (s.alimento || "").trim();
  const por = (s.porcion || "").trim();
  if (!por) return alim;
  if (!alim) return por;
  const n = normalizarTexto(por);
  // "2 huevos" ya contiene el alimento: no se duplica.
  if (n.includes(normalizarTexto(alim))) return por;
  // Cantidad pura ("1", "2", "¾", "1 unidad"): "1" + "arepa mediana".
  if (
    /^(\d+(?:[.,]\d+)?|¾|½|¼)(\s+(unidad|unidades|pieza|piezas))?$/.test(n)
  ) {
    return `${por} ${alim}`;
  }
  // "4 cucharadas" + "Harina de maíz" → "4 cucharadas de harina de maíz".
  return `${por} de ${alim.charAt(0).toLowerCase()}${alim.slice(1)}`;
}

/**
 * Reconstruye `composicion` y `ejemplo` a partir de las porciones elegidas.
 * Se usa al cambiar cualquier flechita o campo de porción.
 */
export function regenerarMenuDesdeSlots(
  comida: Comida,
  dist: Partial<Record<GrupoDistribucion, number | string>>,
  selecciones: SeleccionMenu[],
  aversionesRaw?: string
): { composicion: string; ejemplo: string } {
  const grupos: GrupoDistribucion[] = [];
  selecciones.forEach((s) => {
    if (s.grupo && !grupos.includes(s.grupo)) grupos.push(s.grupo);
  });
  const composicion =
    grupos.length > 0 ? construirComposicion(dist, aversionesRaw, grupos) : "";
  const ejemplo = selecciones.map(textoDeSeleccion).filter(Boolean).join(" + ");
  return { composicion, ejemplo };
}

/** ¿Una parte del texto corresponde a esta opción de alimento? */
function coincideConOpcion(op: OpcionSlotMenu, parte: string): boolean {
  const n = normalizarTexto(parte);
  const t = normalizarTexto(op.texto);
  const a = normalizarTexto(op.nombre);
  if (!n || !a) return false;
  if (n === t || n === a) return true;
  if (a.length > 3 && (n.startsWith(a) || n.includes(a))) return true;
  return false;
}

/**
 * Quita el nombre del alimento de la porción para que no se repita en la
 * interfaz: "2 rebanadas de pan de sándwich" → "2" (el alimento ya está en la
 * flechita). Si no se puede separar, se devuelve tal cual.
 */
function porcionSinNombre(parte: string, nombre: string): string {
  if (!nombre) return parte;
  const n = normalizarTexto(parte);
  const a = normalizarTexto(nombre);
  const i = n.lastIndexOf(a);
  if (i < 0) return parte;
  return parte
    .slice(0, i)
    .replace(/\s*de\s*$/i, "")
    .trim();
}

/**
 * Recupera las selecciones a partir del texto ya guardado (planes antiguos o
 * sugerencias). Cada parte del ejemplo se asigna al grupo cuyas opciones la
 * reconocen, de modo que regenerar el texto no cambia lo escrito.
 */
export function seleccionesDesdeEjemplo(
  ejemplo: string,
  slots: SlotMenu[]
): SeleccionMenu[] {
  const partes = (ejemplo || "")
    .split(/\s*\+\s*/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (slots.length === 0) return [];

  const porSlot: string[][] = slots.map(() => []);
  const sinAsignar: string[] = [];

  partes.forEach((parte) => {
    const idx = slots.findIndex((sl) =>
      sl.opciones.some((o) => coincideConOpcion(o, parte))
    );
    if (idx >= 0) porSlot[idx].push(parte);
    else sinAsignar.push(parte);
  });

  // Ninguna parte se pierde: las no reconocidas van al grupo con más ítems.
  if (sinAsignar.length > 0) {
    let mejor = 0;
    porSlot.forEach((arr, i) => {
      if (arr.length > porSlot[mejor].length) mejor = i;
    });
    porSlot[mejor].push(...sinAsignar);
  }

  return slots.map((sl, i) => {
    const partesSlot = porSlot[i];
    if (partesSlot.length === 0) {
      return { grupo: sl.grupo, alimento: "", porcion: "" };
    }
    const opcion = sl.opciones.find((o) =>
      coincideConOpcion(o, partesSlot[0])
    );

    // Un solo ítem: el alimento va en la flechita y la cantidad en el campo.
    if (partesSlot.length === 1) {
      return opcion
        ? {
            grupo: sl.grupo,
            alimento: opcion.nombre,
            porcion: porcionSinNombre(partesSlot[0], opcion.nombre),
            tipica: opcion.tipica,
          }
        : { grupo: sl.grupo, alimento: "", porcion: partesSlot[0] };
    }

    // Varios ítems en el mismo grupo: se conservan juntos en el campo.
    return {
      grupo: sl.grupo,
      alimento: opcion ? opcion.nombre : "",
      porcion: partesSlot.join(" + "),
      tipica: opcion?.tipica || "",
    };
  });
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
     // { id: "lacteos_mg", nombre: "Leche y derivados MEDIO en grasa", cantidad: 0 },
    { id: "lacteos_bg", nombre: "Leche y derivados BAJO en grasa", cantidad: lacteosBg },
    { id: "lipidos", nombre: "Alimentos ricos en lípidos", cantidad: lipidosRestantes },
    { id: "aceites", nombre: "Aceites", cantidad: aceites },
    { id: "azucar", nombre: "Azúcar", cantidad: 0 },
  ];
}
