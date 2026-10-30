import React, { useMemo } from "react";
import ReactApexChart from "react-apexcharts";
import {
  calcularEdadMeses,
  corregirTalla,
  invertirZScore,
  obtenerTablaLMS,
} from "utils/zScoreCalculator";
import type { Indicador, Sexo } from "utils/zScoreCalculator";
import type { LMSRow } from "data/whoGrowthStandards";

interface RegistroCurva {
  fecha: string;
  peso: number | string;
  talla: number | string;
  fechaNacimiento?: string;
  edad?: number | string;
  tipoMedicion?: "longitud" | "estatura";
  circunferenciaCefalica?: number | string;
}

interface Props {
  registros: RegistroCurva[];
  sexo: Sexo;
  fechaNacimiento?: string;
}

const ZS = [-2, -1, 0, 1, 2];

// Paleta oficial MINSAL: ±2DE cian, ±1DE magenta, mediana negra,
// +3DE verde (sólo IMC/E) y paciente morado.
const COLOR_DE2 = "#29abe2";
const COLOR_DE1 = "#ec1e96";
const COLOR_MEDIANA = "#111111";
const COLOR_DE3 = "#10a36f";
const COLOR_PACIENTE = "#7c3aed";

const ZS_COLOR: Record<number, string> = {
  "-2": COLOR_DE2,
  "-1": COLOR_DE1,
  0: COLOR_MEDIANA,
  1: COLOR_DE1,
  2: COLOR_DE2,
  3: COLOR_DE3,
};

const PASTILLA_INDICADOR: Record<Indicador, string> = {
  pesoEdad: "Peso por edad (P/E)",
  tallaEdad: "Talla por edad (T/E)",
  imcEdad: "IMC por edad (IMC/E)",
  pesoLongitud: "Peso por talla (P/T)",
  pesoEstatura: "Peso por talla (P/T)",
};

const ACENTO_SEXO = {
  femenino: { color: "#f58220", fondo: "#fff4ea" },
  masculino: { color: "#009a6b", fondo: "#e9f7f2" },
};

function edadDeRegistro(registro: RegistroCurva, fechaNacimiento?: string): number {
  if (registro.fechaNacimiento || fechaNacimiento) {
    return calcularEdadMeses(registro.fechaNacimiento || fechaNacimiento || "", registro.fecha);
  }
  return Math.max(0, Math.round(Number(registro.edad || 0) * 12));
}

/** Rango etario de la pastilla gris, igual que el documento MINSAL.
 *  Depende del indicador: P/E termina a los 10 años, P/T cambia con la medición. */
function rangoEtarioTexto(indicador: Indicador, edadMeses: number): string {
  if (indicador === "pesoLongitud") return "0 a 2 años";
  if (indicador === "pesoEstatura") return "2 años a 5 años";
  if (indicador === "imcEdad") return "5 años 1 mes a 19 años";
  if (edadMeses < 24) return "0 a 2 años";
  if (edadMeses < 61) return "2 años a 5 años";
  // A partir de 5 años 1 mes: T/E llega a 19 años y P/E sólo a 10 años.
  return indicador === "pesoEdad" ? "5 años 1 mes a 10 años" : "5 años 1 mes a 19 años";
}

/** Tramo oficial de la gráfica para el indicador/edad del paciente. */
function segmentoTabla(indicador: Indicador, edadMeses: number, tabla: LMSRow[]): LMSRow[] {
  // T/E y P/E tienen gráficas separadas: 0–2 años, 2–5 años y (5 años 1 mes a 19/10).
  if (indicador === "tallaEdad" || indicador === "pesoEdad") {
    if (edadMeses < 24) return tabla.filter((r) => r.key <= 24);
    if (edadMeses < 61) {
      const tramo = tabla.filter((r) => r.key >= 24 && r.key <= 60);
      if (indicador !== "tallaEdad") return tramo;
      // A los 24 meses la tabla trae longitud (86,4 cm en niñas); la gráfica
      // oficial de 2–5 años arranca en estatura (longitud − 0,7 cm).
      return tramo.map((r) =>
        r.key === 24
          ? {
              ...r,
              de2neg: r.de2neg - 0.7,
              de1neg: r.de1neg - 0.7,
              mediana: r.mediana - 0.7,
              de1pos: r.de1pos - 0.7,
              de2pos: r.de2pos - 0.7,
            }
          : r,
      );
    }
    return tabla.filter((r) => r.key >= 61);
  }
  // P/T: longitud 45–110 cm (0–2 años) y estatura 65–120 cm (2–5 años).
  // IMC/E: 61–228 meses. Se usa la tabla completa de cada indicador.
  return tabla;
}

function tituloEje(indicador: Indicador, esEdad: boolean, escalaAnios: boolean): string {
  if (esEdad) return escalaAnios ? "Edad (años cumplidos)" : "Edad (meses y años cumplidos)";
  if (indicador === "pesoLongitud") return "Longitud (cm)";
  if (indicador === "pesoEstatura") return "Estatura (cm)";
  return "Talla (cm)";
}

/** A partir de 5 años 1 mes el documento grafica la edad en años con marcas trimestrales. */
function usaEscalaAnios(indicador: Indicador, edadMeses: number): boolean {
  if (indicador === "imcEdad") return true;
  if (indicador === "pesoEdad" || indicador === "tallaEdad") return edadMeses >= 61;
  return false;
}

function construirSeries(
  indicador: Indicador,
  sexo: Sexo,
  edadMeses: number,
  escalaAnios: boolean,
) {
  const tabla = obtenerTablaLMS(indicador, sexo, edadMeses) || [];
  // Tramo oficial de la gráfica (se muestra completo, como en el documento).
  const filas = segmentoTabla(indicador, edadMeses, tabla);
  const zValores = indicador === "imcEdad" ? [...ZS, 3] : ZS;
  const aEje = (clave: number) => (escalaAnios ? Math.round((clave / 12) * 1000) / 1000 : clave);

  return zValores.map((z) => ({
    name: z === 0 ? "Mediana" : `${z > 0 ? "+" : ""}${z} DE`,
    // Se usan las columnas oficiales (−2/−1/mediana/+1/+2 DE) de las tablas;
    // +3 DE se invierte con LMS porque sólo IMC/E lo trae impreso.
    data: filas.map((row) => ({
      x: aEje(row.key),
      y:
        z === 3
          ? // +3DE viene impreso en las tablas oficiales de IMC/E.
            Math.round((row.de3pos ?? invertirZScore(3, row.L, row.M, row.S)) * 100) / 100
          : z === -2
            ? row.de2neg
            : z === -1
              ? row.de1neg
              : z === 1
                ? row.de1pos
                : z === 2
                  ? row.de2pos
                  : row.mediana,
    })),
    color: ZS_COLOR[z],
  }));
}

function puntoPaciente(
  indicador: Indicador,
  registro: RegistroCurva,
  edadMeses: number,
  escalaAnios: boolean,
): { x: number; y: number } | null {
  const talla = Number(registro.talla);
  const peso = Number(registro.peso);
  if (!(talla > 0) || !(peso > 0)) return null;
  const tallaCorregida = corregirTalla(talla, registro.tipoMedicion || "estatura", edadMeses);
  const xEdad = escalaAnios
    ? Math.round((edadMeses / 12) * 100) / 100
    : edadMeses;
  if (indicador === "pesoEdad") return { x: xEdad, y: peso };
  if (indicador === "tallaEdad") return { x: xEdad, y: tallaCorregida };
  if (indicador === "imcEdad") return { x: xEdad, y: peso / Math.pow(tallaCorregida / 100, 2) };
  return { x: tallaCorregida, y: peso };
}

function Curva({
  indicador,
  sexo,
  registro,
  edadMeses,
}: {
  indicador: Indicador;
  sexo: Sexo;
  registro: RegistroCurva;
  edadMeses: number;
}) {
  const tabla = obtenerTablaLMS(indicador, sexo, edadMeses);
  const escalaAnios = usaEscalaAnios(indicador, edadMeses);
  const punto = puntoPaciente(indicador, registro, edadMeses, escalaAnios);
  if (!tabla || !punto) return null;

  const filas = segmentoTabla(indicador, edadMeses, tabla);
  if (filas.length < 2) return null;

  const acento = sexo === "femenino" ? ACENTO_SEXO.femenino : ACENTO_SEXO.masculino;
  const esEdad = indicador === "pesoEdad" || indicador === "tallaEdad" || indicador === "imcEdad";
  const unidad = indicador === "tallaEdad" ? "cm" : indicador === "imcEdad" ? "kg/m²" : "kg";
  const serieCurvas = construirSeries(indicador, sexo, edadMeses, escalaAnios);
  const series = [...serieCurvas, { name: "Paciente", data: [punto], color: COLOR_PACIENTE }];

  // Límites del eje = tramo oficial de la gráfica (se muestra completo).
  const claves = filas.map((r) => r.key);
  const claveMin = Math.floor(Math.min(...claves));
  const claveMax = Math.ceil(Math.max(...claves));
  const ejeX = escalaAnios
    ? {
        min: Math.floor(claveMin / 12),
        max: Math.ceil(claveMax / 12),
        // Marcas trimestrales como el documento; sólo los años llevan rótulo.
        tickAmount: Math.max(2, (Math.ceil(claveMax / 12) - Math.floor(claveMin / 12)) * 4),
      }
    : esEdad
      ? (() => {
          const span = claveMax - claveMin;
          // Una marca por mes: quedan rotuladas todas las edades del tramo.
          return { min: claveMin, max: claveMax, tickAmount: Math.max(6, span) };
        })()
      : (() => {
          // P/T: marcas cada 5 cm, como en el documento.
          const span = claveMax - claveMin;
          return { min: claveMin, max: claveMax, tickAmount: Math.max(6, Math.min(14, Math.round(span / 5))) };
        })();

  // Mediana más marcada; el paciente sólo se dibuja como punto.
  const ultima = series.length - 1;
  const grosores = series.map((_, i) => {
    if (i === ultima) return 0;
    return serieCurvas[i]?.name === "Mediana" ? 3.5 : 2.5;
  });
  const marcadores = series.map((_, i) => (i === ultima ? 8 : 0));

  // Si la medición queda fuera del tramo oficial, el punto no se puede dibujar
  // (el eje es fijo): se avisa en la tarjeta para revisar el dato.
  const puntoFuera = punto.x < ejeX.min || punto.x > ejeX.max;
  const unidadEjeX = esEdad ? (escalaAnios ? " años" : " meses") : " cm";

  const options: any = {
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: "inherit",
      background: "#fff",
      animations: { enabled: false },
    },
    colors: series.map((s) => s.color),
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: grosores, lineCap: "round" },
    markers: {
      size: marcadores,
      strokeWidth: 2,
      strokeColors: COLOR_PACIENTE,
      hover: { size: 9 },
    },
    // Etiquetas al final de cada curva (como en el documento oficial).
    legend: {
      show: true,
      position: "right",
      horizontalAlign: "left",
      fontSize: "11px",
      fontWeight: 600,
      labels: { colors: "#374151" },
      markers: { width: 10, height: 10, radius: 5 },
      itemMargin: { vertical: 2 },
    },
    // Cuadrícula fina, tipo hoja de crecimiento.
    grid: {
      borderColor: "#e8eaed",
      strokeDashArray: 1,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: true } },
      padding: { left: 4, right: 4 },
    },
    xaxis: {
      type: "numeric",
      min: ejeX.min,
      max: ejeX.max,
      tickAmount: ejeX.tickAmount,
      title: {
        text: tituloEje(indicador, esEdad, escalaAnios),
        style: { fontSize: "10px", fontWeight: 600, color: "#6b7280" },
      },
      labels: {
        style: { fontSize: "8px", colors: "#9ca3af" },
        hideOverlappingLabels: false,
        // Como el documento oficial: meses 1-11 repetidos y "N años" en cada
        // año cumplido; en la escala anual sólo los años llevan rótulo.
        formatter: (v: string) => {
          const n = Number(v);
          if (escalaAnios) {
            if (!Number.isInteger(n)) return "";
            return n === 1 ? "1 año" : `${n} años`;
          }
          // P/T: eje en centímetros, rótulo simple.
          if (!esEdad) return String(Math.round(n));
          const m = Math.round(n);
          if (m === 0) return "0";
          if (m % 12 === 0) return m === 12 ? "1 año" : `${m / 12} años`;
          return String(m % 12);
        },
      },
      axisBorder: { color: "#d1d5db" },
      axisTicks: { color: "#d1d5db" },
    },
    yaxis: {
      title: {
        text: unidad,
        style: { fontSize: "10px", fontWeight: 600, color: "#6b7280" },
      },
      labels: {
        style: { fontSize: "9px", colors: ["#9ca3af"] },
        formatter: (v: number) => v.toFixed(indicador === "imcEdad" ? 1 : 0),
      },
    },
    tooltip: {
      theme: "light",
      x: {
        formatter: (val: number) => {
          if (!esEdad) return `${Number(val).toFixed(0)} cm`;
          if (escalaAnios) {
            const anios = Math.floor(val);
            const meses = Math.round((val - anios) * 12);
            return `${anios} años ${meses} meses`;
          }
          return `${Math.round(val)} meses`;
        },
      },
      y: { formatter: (v: number) => `${Number(v).toFixed(2)} ${unidad}` },
    },
    annotations: {
      point: [
        {
          x: punto.x,
          y: punto.y,
              marker: {
                size: 9,
                fillColor: COLOR_PACIENTE,
                strokeColor: "#fff",
                strokeWidth: 2,
                radius: 6,
              },
          label: {
            text: "Paciente",
            borderColor: COLOR_PACIENTE,
            style: { color: "#fff", background: COLOR_PACIENTE, fontSize: "9px", fontWeight: 700 },
          },
        },
      ],
    },
  };

  return (
    <div
      className="rounded-xl border bg-white p-3 shadow-sm dark:bg-navy-800"
      style={{ borderColor: `${acento.color}33` }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold leading-normal text-white"
          style={{ backgroundColor: acento.color }}
        >
          {PASTILLA_INDICADOR[indicador]}
        </span>
        <span className="inline-flex items-center rounded-full bg-gray-200 px-3 py-1 text-[11px] font-bold leading-normal text-gray-700 dark:bg-navy-600 dark:text-gray-200">
          {rangoEtarioTexto(indicador, edadMeses)}
        </span>
      </div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
        {indicador === "pesoEdad"
          ? "Peso por edad"
          : indicador === "tallaEdad"
            ? "Talla por edad"
            : indicador === "imcEdad"
              ? "IMC por edad"
              : indicador === "pesoLongitud"
                ? "Peso por longitud"
                : "Peso por estatura"}{" "}
        · {sexo === "femenino" ? "Niñas" : "Niños"} · Mediana y desviación estándar
      </p>
      {puntoFuera && (
        <p className="mb-1 rounded-lg bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-600 dark:bg-red-900/20 dark:text-red-300">
          El punto del paciente queda fuera del rango del gráfico ({ejeX.min} a {ejeX.max}
          {unidadEjeX}). Revise la medición registrada.
        </p>
      )}
      <ReactApexChart options={options} series={series} type="line" height={280} />
    </div>
  );
}

/*
 * PCe/E desactivado temporalmente: la anotación del punto del paciente no se
 * dibuja de forma fiable con la versión actual de ApexCharts (3.54.1).
function CurvaPC({
  sexo,
  registro,
  edadMeses,
}: {
  sexo: Sexo;
  registro: RegistroCurva;
  edadMeses: number;
}) {
  const curva = curvaPerimetroCefalico(sexo);
  if (curva.length === 0) return null;
  const acento = sexo === "femenino" ? ACENTO_SEXO.femenino : ACENTO_SEXO.masculino;
  const cefalica = Number(registro.circunferenciaCefalica);

  const nombreCurva = ["−2 DE", "−1 DE", "Mediana", "+1 DE", "+2 DE"];
  const coloresCurva = [COLOR_DE2, COLOR_DE1, COLOR_MEDIANA, COLOR_DE1, COLOR_DE2];
  const serieCurvas = nombreCurva.map((nombre, i) => ({
    name: nombre,
    data: curva.map((f) => ({ x: f.key, y: f[i === 0 ? "de2neg" : i === 1 ? "de1neg" : i === 2 ? "mediana" : i === 3 ? "de1pos" : "de2pos"] })),
    color: coloresCurva[i],
  }));
  const seriePaciente =
    Number.isFinite(cefalica) && cefalica > 0 && edadMeses <= 36
      ? [{ name: "Paciente", data: [{ x: edadMeses, y: cefalica }], color: COLOR_PACIENTE }]
      : [];
  const series = [...serieCurvas, ...seriePaciente];
  const ultima = series.length - 1;
  const conPaciente = seriePaciente.length > 0;
  const grosores = series.map((_, i) => {
    if (conPaciente && i === ultima) return 0;
    return serieCurvas[i]?.name === "Mediana" ? 3.5 : 2.5;
  });
  const marcadores = series.map((_, i) => (conPaciente && i === ultima ? 8 : 0));

  const options: any = {
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: "inherit",
      background: "#fff",
      animations: { enabled: false },
    },
    colors: series.map((s) => s.color),
    dataLabels: { enabled: false },
    stroke: { curve: "smooth", width: grosores, lineCap: "round" },
    markers: { size: marcadores, strokeWidth: 2, strokeColors: COLOR_PACIENTE, hover: { size: 9 } },
    legend: {
      show: true,
      position: "right",
      horizontalAlign: "left",
      fontSize: "11px",
      fontWeight: 600,
      labels: { colors: "#374151" },
      markers: { width: 10, height: 10, radius: 5 },
      itemMargin: { vertical: 2 },
    },
    grid: {
      borderColor: "#e8eaed",
      strokeDashArray: 1,
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: true } },
      padding: { left: 4, right: 4 },
    },
    xaxis: {
      type: "numeric",
      min: 0,
      max: 36,
      // Una marca por mes: quedan rotuladas todas las edades (0 a 3 años).
      tickAmount: 36,
      title: {
        text: "Edad (meses y años cumplidos)",
        style: { fontSize: "10px", fontWeight: 600, color: "#6b7280" },
      },
      labels: {
        style: { fontSize: "8px", colors: "#9ca3af" },
        hideOverlappingLabels: false,
        formatter: (v: string) => {
          const m = Math.round(Number(v));
          if (m === 0) return "0";
          if (m % 12 === 0) return m === 12 ? "1 año" : `${m / 12} años`;
          return String(m % 12);
        },
      },
      axisBorder: { color: "#d1d5db" },
      axisTicks: { color: "#d1d5db" },
    },
    yaxis: {
      title: { text: "cm", style: { fontSize: "10px", fontWeight: 600, color: "#6b7280" } },
      labels: { style: { fontSize: "9px", colors: ["#9ca3af"] }, formatter: (v: number) => v.toFixed(0) },
    },
    tooltip: {
      theme: "light",
      x: { formatter: (val: number) => `${Math.round(val)} meses` },
      y: { formatter: (v: number) => `${Number(v).toFixed(1)} cm` },
    },
    ...(conPaciente
      ? {
          annotations: {
            point: [
              {
                x: edadMeses,
                y: cefalica,
                marker: {
                  size: 9,
                  fillColor: COLOR_PACIENTE,
                  strokeColor: "#fff",
                  strokeWidth: 2,
                  radius: 6,
                },
                label: {
                  text: "Paciente",
                  borderColor: COLOR_PACIENTE,
                  style: { color: "#fff", background: COLOR_PACIENTE, fontSize: "9px", fontWeight: 700 },
                },
              },
            ],
          },
        }
      : {}),
  };

  return (
    <div
      className="rounded-xl border bg-white p-3 shadow-sm dark:bg-navy-800"
      style={{ borderColor: `${acento.color}33` }}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold leading-normal text-white"
          style={{ backgroundColor: acento.color }}
        >
          Perímetro cefálico por edad (PCe/E)
        </span>
        <span className="inline-flex items-center rounded-full bg-gray-200 px-3 py-1 text-[11px] font-bold leading-normal text-gray-700 dark:bg-navy-600 dark:text-gray-200">
          0 a 3 años
        </span>
      </div>
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
        Perímetro cefálico por edad · {sexo === "femenino" ? "Niñas" : "Niños"} · Mediana y desviación estándar
      </p>
      <ReactApexChart options={options} series={series} type="line" height={280} />
    </div>
  );
}
*/

const CurvasCrecimientoPediatricas: React.FC<Props> = ({ registros, sexo, fechaNacimiento }) => {
  // Una sesión por bloque: se dibuja el registro más reciente que se reciba.
  const actual = useMemo(
    () => [...registros].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())[0],
    [registros],
  );
  if (!actual) return null;

  const edadMeses = edadDeRegistro(actual, fechaNacimiento);
  const indicadorPeso: Indicador =
    edadMeses < 24 ? "pesoLongitud" : edadMeses < 61 ? "pesoEstatura" : "imcEdad";
  const indicadores: Indicador[] = [];
  // P/E se publica de 0 a 10 años cumplidos (págs. 16, 20, 23 y 54, 58, 61).
  if (edadMeses <= 120) indicadores.push("pesoEdad");
  indicadores.push(indicadorPeso, "tallaEdad");

  return (
    <div className="mt-2" data-pdf-charts="true">
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {indicadores.map((indicador) => (
          <Curva
            key={indicador}
            indicador={indicador}
            sexo={sexo}
            registro={actual}
            edadMeses={edadMeses}
          />
        ))}
        {/* PCe/E desactivado temporalmente: la anotación del paciente no se
            dibuja de forma fiable con la versión actual de ApexCharts. */}
        {/* {edadMeses <= 36 && (
          <CurvaPC sexo={sexo} registro={actual} edadMeses={edadMeses} />
        )} */}
      </div>
      <div className="mt-3 border-t border-gray-100 pt-2 dark:border-gray-600">
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          Curvas de crecimiento oficiales · MINSAL Chile 2018 · OMS 2006/2007 ·{" "}
          {Math.floor(edadMeses / 12)} años y {edadMeses % 12} meses · punto morado: paciente
        </p>
        <p className="mt-0.5 text-xs text-gray-400">
          Mediana y desviación estándar: −2 DE, −1 DE, mediana, +1 DE, +2 DE (y +3 DE en IMC/E). Cada
          gráfica muestra el tramo oficial de su indicador y rango etario.
        </p>
      </div>
    </div>
  );
};

export default CurvasCrecimientoPediatricas;
