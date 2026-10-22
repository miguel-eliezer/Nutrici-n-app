import React from "react";
import ReactApexChart from "react-apexcharts";

interface RegistroResumen {
  id: string;
  fecha: string;
  peso: number | string;
  talla?: number | string;
  edad?: number | string;
  edadMeses?: number;
  imc?: number;
  cintura?: number | string;
  tricipital: number | string;
  bicipital: number | string;
  subescapular: number | string;
  suprailiaco: number | string;
  grasaCorporal: number;
  masaMagra: number;
  plieguesCalculados?: boolean;
}

interface ProgresoAntropometriaProps {
  registros: RegistroResumen[];
  esPediatrico?: boolean;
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

  const opcionesBase: any = {
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: "inherit",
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

  const datosIMC = [
    {
      name: "IMC (kg/m²)",
      data: registrosOrdenados.map((r) => {
        if (Number(r.imc) > 0) return Number(r.imc);
        const peso = Number(r.peso);
        const talla = Number(r.talla) / 100;
        return peso > 0 && talla > 0 ? Math.round((peso / (talla * talla)) * 100) / 100 : 0;
      }),
    },
  ];

  const opcionesIMC = {
    ...opcionesBase,
    colors: ["#7c3aed"],
    yaxis: {
      ...opcionesBase.yaxis,
      title: {
        text: "IMC (kg/m²)",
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

    return (
      <div className="rounded-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-700 dark:bg-navy-800">
        <div className="rounded-t-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-6 text-white">
          <h3 className="text-lg font-bold uppercase tracking-wide">
            Progreso de Antropometría
          </h3>
        </div>

         <div className="overflow-x-auto p-4">
           <table className="w-full min-w-[500px] border-collapse text-center text-xs">
            <thead>
              <tr className="border-b-2 border-gray-200 dark:border-gray-700">
                <th className="px-2 py-3 text-left font-bold text-navy-700 dark:text-white">Fecha</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Edad</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Peso (kg)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Talla (cm)</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">IMC</th>
                <th className="px-2 py-3 font-bold text-navy-700 dark:text-white">Cintura (cm)</th>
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
                  {tieneComposicion && (
                    <>
                      <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                        {r.grasaCorporal ? r.grasaCorporal.toFixed(2) : "--"}
                      </td>
                      <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                        {r.masaMagra ? r.masaMagra.toFixed(2) : "--"}
                      </td>
                    </>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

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
          <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-navy-800">
            <h4 className="mb-2 text-center text-sm font-bold text-navy-700 dark:text-white">
              Evolución de IMC (kg/m²)
            </h4>
            <div className="h-[350px]">
              <ReactApexChart type="line" height={350} options={opcionesIMC} series={datosIMC} />
            </div>
          </div>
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
          Progreso de Antropometría
        </h3>
      </div>

      <div className="overflow-x-auto p-4">
        <table className="w-full min-w-[800px] border-collapse text-center text-xs">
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
                <td className="px-2 py-2 font-semibold text-navy-700 dark:text-white">{sumatoria(r).toFixed(1)}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{(r.grasaCorporal || 0).toFixed(2)}</td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">
                  {((parseFloat(String(r.peso)) || 0) * ((r.grasaCorporal || 0) / 100)).toFixed(2)}
                </td>
                <td className="px-2 py-2 text-gray-700 dark:text-gray-300">{(r.masaMagra || 0).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
    </div>
  );
};

export default ProgresoAntropometria;
