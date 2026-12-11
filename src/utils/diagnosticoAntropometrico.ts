// Diagnóstico antropométrico automático — construye las líneas del panel:
// Estado nutricional, Reserva proteica (CB), Masa muscular (AMB),
// Área grasa (AGB), Distribución de grasa y Riesgo cardiovascular.
// Fuente de percentiles: Frisancho 1981 (CB, AMB, AGB) · Riesgo CV: cintura (ATP III / IDF).

import { clasificarAreasBrazo } from "utils/areasBrazo";
import { tramoFrisanchoCB } from "data/frisancho";

export type EstadoLinea = "ok" | "alerta" | "alertaAlta" | "info" | "neutro";

export interface LineaDiagnostico {
  etiqueta: string;
  valor: string;
  estado: EstadoLinea;
}

export interface EntradaDiagnosticoAntropometrico {
  sexo: string;
  edad: number | string;
  edadMeses?: number;
  esPediatrico?: boolean;
  esAdultoMayor?: boolean;
  imc?: number | string;
  clasificacionIMC?: string;
  clasificacionZScore?: string;
  grasaCorporal?: number | string;
  grasaIdealPorcentaje?: number;
  circunferenciaBraquial?: number | string;
  reservaProteica?: string;
  areasBrazo?: { amb: number; agb: number } | null;
  cintura?: number | string;
  subescapular?: number | string;
  suprailiaco?: number | string;
  tricipital?: number | string;
  bicipital?: number | string;
  relacionCC?: number | string;
}

const numero = (v: unknown): number => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Clasificación de % de grasa corporal por sexo.
 * Es la MISMA tabla que usa la vista de Antropometría (se centralizó aquí
 * para que plan y antropometría nunca muestren discordancia).
 */
export function clasificarGrasaCorporal(grasa: number, sexo: string): string {
  if (sexo === "masculino") {
    if (grasa < 10) return "Atlético";
    if (grasa <= 14) return "Bueno";
    if (grasa <= 20) return "Normal";
    if (grasa <= 25) return "Alto";
    return "Muy alto";
  }
  if (grasa < 18) return "Atlético";
  if (grasa <= 22) return "Bueno";
  if (grasa <= 30) return "Normal";
  if (grasa <= 35) return "Alto";
  return "Muy alto";
}

export function construirDiagnosticoAntropometrico(
  e: EntradaDiagnosticoAntropometrico,
): LineaDiagnostico[] {
  const lineas: LineaDiagnostico[] = [];
  const edadNum = parseInt(String(e.edad ?? ""), 10) || 0;
  const esFem = (e.sexo || "").toLowerCase().startsWith("femen");
  const edadAnos = e.edadMeses && e.edadMeses > 0 ? e.edadMeses / 12 : edadNum;

  // 1) Estado nutricional
  let estadoNutri = "—";
  let estadoNutriEst: EstadoLinea = "neutro";
  if (e.esPediatrico) {
    const z = (e.clasificacionZScore || "").trim();
    if (z) {
      estadoNutri = z;
      estadoNutriEst = /eutr|normal/i.test(z)
        ? "ok"
        : /obesidad/i.test(z)
          ? "alertaAlta"
          : /sobrepeso/i.test(z)
            ? "alerta"
            : /desnutr/i.test(z)
              ? "info"
              : "neutro";
    }
  } else {
    const imc = Number(e.imc) || 0;
    const clasif = (e.clasificacionIMC || "").trim();
    if (imc > 0) {
      if (/normal|eutrof/i.test(clasif)) {
        estadoNutri = "Óptimo";
        estadoNutriEst = "ok";
      } else if (/sobrepeso/i.test(clasif)) {
        estadoNutri = clasif;
        estadoNutriEst = "alerta";
      } else if (/obesidad/i.test(clasif)) {
        estadoNutri = clasif;
        estadoNutriEst = "alertaAlta";
      } else {
        estadoNutri = clasif || "—";
        estadoNutriEst = "info";
      }
    }
  }
  lineas.push({ etiqueta: "Estado nutricional", valor: estadoNutri, estado: estadoNutriEst });

  // 2) Reserva proteica (CB) — Frisancho p10/p25 (o ESPEN en adulto mayor)
  const cb = numero(e.circunferenciaBraquial);
  let valorCB = "—";
  let estadoCB: EstadoLinea = "neutro";
  if (cb > 0 && (e.reservaProteica || tramoFrisanchoCB(e.sexo, edadAnos))) {
    const clasif = e.reservaProteica || "";
    estadoCB =
      clasif === "Adecuada"
        ? "ok"
        : clasif === "Límite"
          ? "alerta"
          : clasif
            ? "alertaAlta"
            : "neutro";
    if (e.esAdultoMayor) {
      valorCB = `${clasif || "—"} (ESPEN)`;
    } else {
      const tramo = tramoFrisanchoCB(e.sexo, edadAnos);
      if (tramo && clasif) {
        const pct =
          clasif === "Disminuida" ? "< P10" : clasif === "Límite" ? "P10–P25" : "> P25";
        valorCB = `${clasif} (${pct})`;
      } else {
        valorCB = clasif || "—";
      }
    }
  }
  lineas.push({ etiqueta: "Reserva proteica (CB)", valor: valorCB, estado: estadoCB });

  // 3) Masa muscular (AMB) y 4) Área grasa (AGB) — percentiles Frisancho
  // Bajas: ≤ p5 / p5-p10 / p10-p25 · Medias: p25-p50 / p50-p75 · Altas: p75-p90 / p90-p95 / ≥ p95
  if (e.areasBrazo && edadAnos > 0) {
    const clasif = clasificarAreasBrazo(
      e.areasBrazo as any,
      e.sexo,
      edadAnos,
    );
    const enRangoBajo = (banda?: string): boolean =>
      banda === "≤ p5" || banda === "Entre p5 y p10" || banda === "Entre p10 y p25";
    const enRangoAlto = (banda?: string): boolean =>
      banda === "Entre p75 y p90" || banda === "Entre p90 y p95" || banda === "≥ p95";
    const detallePct = (banda: string | undefined, pct: number | null): string =>
      pct !== null ? `P${pct}` : banda ? banda : "sin referencia";

    const clasifAmb = clasif?.amb ?? null;
    const masaMuscularEstado = clasifAmb
      ? enRangoBajo(clasifAmb.banda)
        ? "Disminuida"
        : "Adecuada"
      : null;
    lineas.push({
      etiqueta: "Masa muscular (AMB)",
      valor: masaMuscularEstado
        ? `${masaMuscularEstado} (${detallePct(clasifAmb!.banda, clasifAmb!.percentilEstimado)})`
        : "—",
      estado: masaMuscularEstado === "Adecuada" ? "ok" : masaMuscularEstado === "Disminuida" ? "alertaAlta" : "neutro",
    });

    const clasifAgb = clasif?.agb ?? null;
    const areaGrasaEstado = clasifAgb
      ? enRangoBajo(clasifAgb.banda)
        ? "Baja"
        : enRangoAlto(clasifAgb.banda)
          ? "Adiposa"
          : "Adecuada"
      : null;
    lineas.push({
      etiqueta: "Área grasa (AGB)",
      valor: areaGrasaEstado
        ? `${areaGrasaEstado} (${detallePct(clasifAgb!.banda, clasifAgb!.percentilEstimado)})`
        : "—",
      estado: areaGrasaEstado === "Adecuada" ? "ok" : areaGrasaEstado === "Adiposa" ? "alertaAlta" : areaGrasaEstado === "Baja" ? "info" : "neutro",
    });
  } else {
    lineas.push({ etiqueta: "Masa muscular (AMB)", valor: "—", estado: "neutro" });
    lineas.push({ etiqueta: "Área grasa (AGB)", valor: "—", estado: "neutro" });
  }

  // 5) Distribución de grasa — pliegues centrales vs periféricos
  // (Androide: predominio central/troncal · Ginoide: predominio periférico)
  const sub = numero(e.subescapular);
  const sup = numero(e.suprailiaco);
  const tri = numero(e.tricipital);
  const bic = numero(e.bicipital);
  let dist = "—";
  let distEst: EstadoLinea = "neutro";
  if (sub > 0 && sup > 0 && tri > 0 && bic > 0) {
    if ((sub + sup) / 2 > (tri + bic) / 2) {
      dist = "Androide (central)";
      distEst = "alerta";
    } else {
      dist = "Ginoide (periférico)";
      distEst = "ok";
    }
  } else {
    const rcc = numero(e.relacionCC);
    const umbral = esFem ? 0.8 : 0.9;
    if (rcc > 0) {
      if (rcc >= umbral) {
        dist = "Androide (central)";
        distEst = "alerta";
      } else {
        dist = "Ginoide (periférico)";
        distEst = "ok";
      }
    }
  }
  lineas.push({ etiqueta: "Distribución de grasa", valor: dist, estado: distEst });

  // 6) Riesgo cardiovascular — cintura (ATP III / IDF)
  const cintura = numero(e.cintura);
  let cv = "—";
  let cvEst: EstadoLinea = "neutro";
  if (cintura > 0) {
    const muyAlto = (esFem && cintura >= 88) || (!esFem && cintura >= 102);
    const alto = (esFem && cintura >= 80) || (!esFem && cintura >= 94);
    cv = muyAlto ? "Muy alto" : alto ? "Alto" : "Bajo";
    cvEst = muyAlto ? "alertaAlta" : alto ? "alerta" : "ok";
  }
  lineas.push({ etiqueta: "Riesgo cardiovascular", valor: cv, estado: cvEst });

  return lineas;
}
