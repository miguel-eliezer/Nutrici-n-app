import React from "react";
import ReactApexChart from "react-apexcharts";
import { buscarLMS, calcularZScore } from "utils/zScoreCalculator";
import type { Sexo } from "utils/zScoreCalculator";
import type { ResultadoAreasBrazo } from "utils/areasBrazo";

interface RegistroResumen {
  id: string;
  fecha: string;
  peso: number | string;
  talla?: number | string;
  edad?: number | string;
  edadMeses?: number;
  imc?: number;
  cintura?: number | string;
  circunferenciaBraquial?: number | string;
  tricipital: number | string;
  bicipital: number | string;
  subescapular: number | string;
  suprailiaco: number | string;
  grasaCorporal: number;
  masaMagra: number;
  plieguesCalculados?: boolean;
  /** Áreas del brazo (AB, CMB, AMB, AGB, AMBc) */
  areasBrazo?: ResultadoAreasBrazo;
}

interface ProgresoAntropometriaProps {
  registros: RegistroResumen[];
  esPediatrico?: boolean;
  sexo?: Sexo;
}

const formatearFechaCorta = (iso: string): string => {
  try {
    return new Date(iso).toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return iso;
  }
};

const ProgresoAntropometria: React.FC<ProgresoAntropometriaProps> = ({
  registros,
  esPediatrico = false,
  sexo,
}) => {
  if (registros.length < 1) return null;

  const registrosOrdenados = [...registros].sort(
    (a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime(),
  );

  const categorias = registrosOrdenados.map((r) =>
    formatearFechaCorta(r.fecha),
  );

  const tieneComposicion = registrosOrdenados.some(
    (r) => r.plieguesCalculados || (r.grasaCorporal || 0) > 0,
  );

  const sumatoria = (r: RegistroResumen): number => {
    const t = parseFloat(String(r.tricipital)) || 0;
    const b = parseFloat(String(r.bicipital)) || 0;
    const s = parseFloat(String(r.subescapular)) || 0;
    const sp = parseFloat(String(r.suprailiaco)) || 0;
    return t + b + s + sp;
  };

  // Con una sola evaluación no se sugiere tendencia alguna.
  const soloUnaEvaluacion = registrosOrdenados.length < 2;
  const mensajeTendencia = (
    <p className="border-t border-gray-100 px-4 py-3 text-xs font-semibold text-amber-700 dark:border-gray-700 dark:text-amber-300">
      Se requieren evaluaciones adicionales para visualizar la tendencia.
    </p>
  );

  // Los datos de composición sin medición NO son cero: se muestra "No registrado".
  const conPliegues = (r: RegistroResumen): boolean =>
    Boolean(r.plieguesCalculados) || Number(r.grasaCorporal) > 0;

  const celdaArea = (
    areas: ResultadoAreasBrazo | undefined,
    key: keyof ResultadoAreasBrazo,
  ): string => {
    if (!areas) return "No registrado";
    const v = areas[key];
    return typeof v === "number" ? String(v) : "No registrado";
  };

  const opcionesBase: any = {
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: "inherit",
      // Sin animaciones: evita renders atascados a mitad de serie y capturas
      // incompletas al generar el PDF.
      animations: { enabled: false },
    },
    dataLabels: { enabled: false },
    stroke: {
      curve: "smooth",
      width: 3,
    },
    markers: {
      size: 5,
      strokeWidth: 2,
      hover: { size: 7 },
    },
    xaxis: {
      categories: categorias,
      labels: {
        style: { fontSize: "11px", colors: "#a3aed0" },
        rotate: -45,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { fontSize: "11px", colors: "#a3aed0" },
      },
    },
    grid: {
      borderColor: "#e2e8f0",
      strokeDashArray: 4,
    },
    tooltip: {
      theme: "light",
      x: { show: true },
    },
  };

  const datosGrasa = [
    {
      name: "% Masa grasa",
      data: registrosOrdenados.map((r) => r.grasaCorporal || 0),
    },
  ];

  const opcionesGrasa = {
    ...opcionesBase,
    colors: ["#1e40af"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "% MASA GRASA",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  const datosMagra = [
    {
      name: "Masa magra (kg)",
      data: registrosOrdenados.map((r) => r.masaMagra || 0),
    },
  ];

  const opcionesMagra = {
    ...opcionesBase,
    colors: ["#0f766e"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "KG DE MASA MAGRA",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  const datosPesoEvo = [
    {
      name: "Peso (kg)",
      data: registrosOrdenados.map((r) => parseFloat(String(r.peso)) || 0),
    },
  ];

  const opcionesPesoEvo = {
    ...opcionesBase,
    colors: ["#702fd8"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "PESO (KG)",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  const datosPlieguesEvo = [
    {
      name: "Suma de pliegues (mm)",
      data: registrosOrdenados.map((r) => Number(sumatoria(r).toFixed(1))),
    },
  ];

  const opcionesPlieguesEvo = {
    ...opcionesBase,
    colors: ["#f58220"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "SUMA DE PLIEGUES (MM)",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  const datosTallaEvo = [
    {
      name: "Talla (cm)",
      data: registrosOrdenados.map((r) => parseFloat(String(r.talla)) || 0),
    },
  ];

  const opcionesTallaEvo = {
    ...opcionesBase,
    colors: ["#0f766e"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "TALLA (CM)",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  // Suma de pliegues es un método de adultos; en pediátricos sólo aparece si
  // se registró la antropometría completa (composición corporal/pliegues).
  const mostrarPlieguesEvo = !esPediatrico || tieneComposicion;
  // IMC/edad se evalúa desde 5 años (MINSAL); en pediátricos se grafica el
  // Puntaje Z (IMC/Edad), no el IMC crudo. Registros antiguos pueden no traer
  // edadMeses: se respalda con la edad en años registrada en el formulario.
  const edadMesesDe = (r: RegistroResumen): number =>
    Number(r.edadMeses) || Math.max(0, Math.round(Number(r.edad || 0) * 12));
  const edadMaxMeses = Math.max(0, ...registrosOrdenados.map(edadMesesDe));
  const esZIMC = esPediatrico && !!sexo && edadMaxMeses >= 61;
  const mostrarIMCEvo = !esPediatrico || esZIMC;

  const datosIMCEvo = [
    {
      name: esZIMC ? "Puntaje Z (IMC/Edad)" : "IMC (kg/m²)",
      data: registrosOrdenados.map((r) => {
        const peso = parseFloat(String(r.peso)) || 0;
        const tallaCm = parseFloat(String(r.talla)) || 0;
        if (peso <= 0 || tallaCm <= 0) return null;
        const imc = peso / Math.pow(tallaCm / 100, 2);
        if (!esZIMC) return Number(imc.toFixed(2));
        const edadMeses = edadMesesDe(r);
        if (edadMeses < 61) return null;
        const lms = buscarLMS("imcEdad", sexo as Sexo, edadMeses);
        if (!lms) return null;
        const z = calcularZScore(imc, lms.L, lms.M, lms.S);
        return Number(z.toFixed(2));
      }),
    },
  ];

  const opcionesIMCEvo = {
    ...opcionesBase,
    colors: ["#ec1e96"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: esZIMC ? "PUNTAJE Z (IMC/EDAD)" : "IMC (KG/M²)",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
      min: esZIMC ? -4 : undefined,
      max: esZIMC ? 4 : undefined,
    },
    xaxis: {
      ...opcionesBase.xaxis,
      title: {
        text: "FECHAS DE CONTROL",
        style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
      },
    },
  };

  // Los pediátricos con composición corporal se muestran como los adultos.
  if (esPediatrico && !tieneComposicion) {
    const opcionesPeso = {
      ...opcionesBase,
      colors: ["#2563eb"],
      yaxis: {
        ...opcionesBase.yaxis,
        title: {
          text: "PESO (KG)",
          style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
        },
      },
      xaxis: {
        ...opcionesBase.xaxis,
        title: {
          text: "FECHAS DE CONTROL",
          style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
        },
      },
    };

    const opcionesTalla = {
      ...opcionesBase,
      colors: ["#0f766e"],
      yaxis: {
        ...opcionesBase.yaxis,
        title: {
          text: "TALLA (CM)",
          style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
        },
      },
      xaxis: {
        ...opcionesBase.xaxis,
        title: {
          text: "FECHAS DE CONTROL",
          style: { fontSize: "10px", fontWeight: 700, color: "#a3aed0" },
        },
      },
    };

    const datosPeso = [
      {
        name: "Peso (kg)",
        data: registrosOrdenados.map((r) => parseFloat(String(r.peso)) || 0),
      },
    ];

  const datosTalla = [
      {
        name: "Talla (cm)",
        data: registrosOrdenados.map((r) => parseFloat(String(r.talla)) || 0),
      },
  ];

    return (
      <div className="rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-700 dark:bg-navy-800">
        <div className="rounded-t-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-6 text-white">
        <h3 className="text-lg font-bold uppercase tracking-wide">
          Evolución antropométrica
        </h3>
        </div>

         <div className="overflow-x-auto p-4">
           <table className="w-full min-w-[1100px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b-2 border-gray-200 dark:border-gray-700">
                <th className="px-2 py-3 text-left font-bold text-navy-700 dark:text-white">Fecha</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Edad</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Peso (kg)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Talla (cm)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">IMC</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Cintura (cm)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">CB (cm)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">CMB (cm)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AB (cm²)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AMB (cm²)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AGB (cm²)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AMBc (cm²)</th>
                {tieneComposicion && (
                  <>
                    <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">% Masa grasa</th>
                    <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Masa magra (kg)</th>
                  </>
                )}
              </tr>
            </thead>
            <tbody>
              {registrosOrdenados.map((r, idx) => (
                <tr key={r.id} className={idx % 2 === 0 ? "bg-white dark:bg-navy-800" : "bg-gray-50 dark:bg-navy-700"}>
                  <td className="px-2 py-2 text-left text-gray-700 dark:text-gray-300">{formatearFechaCorta(r.fecha)}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                    {r.edadMeses !== undefined ? `${Math.floor(r.edadMeses / 12)} a ${r.edadMeses % 12} m` : r.edad || "--"}
                  </td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.peso}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.talla || "--"}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.imc || "--"}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.cintura || "--"}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.areasBrazo?.cbCm ?? (r.circunferenciaBraquial ? String(r.circunferenciaBraquial) : "No registrado")}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "cmb")}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "ab")}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "amb")}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "agb")}</td>
                  <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "ambc")}</td>
                  {tieneComposicion && (
                    <>
                      <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                        {conPliegues(r) ? Number(r.grasaCorporal || 0).toFixed(2) : "No registrado"}
                      </td>
                      <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                        {conPliegues(r) ? Number(r.masaMagra || 0).toFixed(2) : "No registrado"}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {soloUnaEvaluacion && mensajeTendencia}

        <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3" data-pdf-charts="true">
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
            <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
              Evolución de peso (kg)
            </h4>
            <div className="h-[350px]">
              <ReactApexChart type="line" height={350} options={opcionesPeso} series={datosPeso} />
            </div>
          </div>
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
            <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
              Evolución de talla (cm)
            </h4>
            <div className="h-[350px]">
              <ReactApexChart type="line" height={350} options={opcionesTalla} series={datosTalla} />
            </div>
          </div>
          {mostrarIMCEvo && (
            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
              <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
                {esZIMC ? "Evolución del Puntaje Z (IMC/Edad)" : "Evolución de IMC (kg/m²)"}
              </h4>
              <div className="h-[350px]">
                <ReactApexChart type="line" height={350} options={opcionesIMCEvo} series={datosIMCEvo} />
              </div>
            </div>
          )}
        </div>

        {tieneComposicion && (
          <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2" data-pdf-charts="true">
            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
              <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
                Evolución de % de masa grasa
              </h4>
              <div className="h-[350px]">
                <ReactApexChart type="line" height={350} options={opcionesGrasa} series={datosGrasa} />
              </div>
            </div>
            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
              <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
                Evolución de masa magra (kg)
              </h4>
              <div className="h-[350px]">
                <ReactApexChart type="line" height={350} options={opcionesMagra} series={datosMagra} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-700 dark:bg-navy-800">
      <div className="rounded-t-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-6 text-white">
        <h3 className="text-lg font-bold uppercase tracking-wide">
          Evolución antropométrica
        </h3>
      </div>

      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[1400px] border-collapse text-center text-xs">
          <thead>
            <tr className="border-b-2 border-gray-200 dark:border-gray-700">
              <th className="px-2 py-3 text-left font-bold text-navy-700 dark:text-white">Fecha</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Peso (kg)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Pliegue tricipital (mm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Pliegue subescapular (mm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Pliegue bicipital (mm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Pliegue suprailiaco (mm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Sumatoria pliegues (mm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">% Masa grasa</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Masa grasa (kg)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Masa magra (kg)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">CB (cm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">CMB (cm)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AB (cm²)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AMB (cm²)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AGB (cm²)</th>
              <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">AMBc (cm²)</th>
            </tr>
          </thead>
          <tbody>
            {registrosOrdenados.map((r, idx) => (
              <tr key={r.id} className={idx % 2 === 0 ? "bg-white dark:bg-navy-800" : "bg-gray-50 dark:bg-navy-700"}>
                <td className="px-2 py-2 text-left text-gray-700 dark:text-gray-300">{formatearFechaCorta(r.fecha)}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.peso}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.tricipital || "--"}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.subescapular || "--"}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.bicipital || "--"}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.suprailiaco || "--"}</td>
                <td className="px-2 py-2 font-semibold text-navy-700 dark:text-white">
                  {conPliegues(r) ? sumatoria(r).toFixed(1) : "No registrado"}
                </td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                  {conPliegues(r) ? Number(r.grasaCorporal || 0).toFixed(2) : "No registrado"}
                </td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                  {conPliegues(r)
                    ? ((parseFloat(String(r.peso)) || 0) * ((r.grasaCorporal || 0) / 100)).toFixed(2)
                    : "No registrado"}
                </td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                  {conPliegues(r) ? Number(r.masaMagra || 0).toFixed(2) : "No registrado"}
                </td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{r.areasBrazo?.cbCm ?? (r.circunferenciaBraquial ? String(r.circunferenciaBraquial) : "No registrado")}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "cmb")}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "ab")}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "amb")}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "agb")}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{celdaArea(r.areasBrazo, "ambc")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {soloUnaEvaluacion && mensajeTendencia}

      <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2" data-pdf-charts="true">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
          <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
            Evolución de % de masa grasa
          </h4>
          <div className="h-[350px]">
            <ReactApexChart type="line" height={350} options={opcionesGrasa} series={datosGrasa} />
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
          <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
            Evolución de masa magra (kg)
          </h4>
          <div className="h-[350px]">
            <ReactApexChart type="line" height={350} options={opcionesMagra} series={datosMagra} />
          </div>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
          <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
            Evolución del peso (kg)
          </h4>
          <div className="h-[350px]">
            <ReactApexChart type="line" height={350} options={opcionesPesoEvo} series={datosPesoEvo} />
          </div>
        </div>
        {mostrarPlieguesEvo && (
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
            <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
              Evolución de suma de pliegues (mm)
            </h4>
            <div className="h-[350px]">
              <ReactApexChart type="line" height={350} options={opcionesPlieguesEvo} series={datosPlieguesEvo} />
            </div>
          </div>
        )}
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
          <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
            Evolución de talla (cm)
          </h4>
          <div className="h-[350px]">
            <ReactApexChart type="line" height={350} options={opcionesTallaEvo} series={datosTallaEvo} />
          </div>
        </div>
        {mostrarIMCEvo && (
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
            <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
              {esZIMC ? "Evolución del Puntaje Z (IMC/Edad)" : "Evolución de IMC (kg/m²)"}
            </h4>
            <div className="h-[350px]">
              <ReactApexChart type="line" height={350} options={opcionesIMCEvo} series={datosIMCEvo} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgresoAntropometria;
