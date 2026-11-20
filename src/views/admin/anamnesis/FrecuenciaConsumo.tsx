import React from "react";
import ModalAlimentosGrupo from "./components/ModalAlimentosGrupo";
import {
  GrupoAlimento,
  GRUPOS,
  alimentosPorGrupo,
  ALIMENTOS,
  perteneceAGrupo,
} from "data/alimentos";
import {
  MdSetMeal,
  MdLocalDrink,
  MdEco,
  MdSpa,
  MdFavorite,
  MdCake,
  MdWaterDrop,
  MdRestaurant,
  MdEgg,
} from "react-icons/md";

const ICONOS: Record<string, { icon: React.ReactNode; bg: string; color: string }> = {
  lacteos: { icon: <MdLocalDrink />, bg: "bg-emerald-100", color: "text-emerald-600" },
  proteinas_animales: { icon: <MdSetMeal />, bg: "bg-blue-100", color: "text-blue-600" },
  proteinas_vegetales: { icon: <MdEco />, bg: "bg-purple-100", color: "text-purple-600" },
  verduras: { icon: <MdSpa />, bg: "bg-lime-100", color: "text-lime-600" },
  frutas: { icon: <MdFavorite />, bg: "bg-red-100", color: "text-red-500" },
  cereales: { icon: <MdRestaurant />, bg: "bg-teal-100", color: "text-teal-600" },
  azucares: { icon: <MdCake />, bg: "bg-violet-100", color: "text-violet-600" },
  grasas: { icon: <MdSpa />, bg: "bg-green-100", color: "text-green-700" },
  lipidos: { icon: <MdEgg />, bg: "bg-amber-100", color: "text-amber-700" },
  bebidas: { icon: <MdWaterDrop />, bg: "bg-cyan-100", color: "text-cyan-600" },
};

export interface FrecuenciaAlimento {
  frecuencia: string;
  veces: string;
}

export interface FrecuenciaConsumoData {
  diasPorSemana: Record<string, number>;
  frutas: { tipos: string[]; presupuesto: string; comentario: string };
  cualesPorGrupo?: Record<string, string>;
  porAlimento?: Record<string, FrecuenciaAlimento>;
}

interface FrecuenciaConsumoProps {
  data: FrecuenciaConsumoData;
  onChange: (data: FrecuenciaConsumoData) => void;
}

const GRUPOS_ORDEN: GrupoAlimento[] = [
  "lacteos",
  "proteinas_animales",
  "proteinas_vegetales",
  "verduras",
  "frutas",
  "cereales",
  "azucares",
  "lipidos",
  "grasas",
  "bebidas",
];

const OPCIONES_FRECUENCIA = [
  { valor: "", etiqueta: "Seleccionar..." },
  { valor: "todos_dias", etiqueta: "Todos los días" },
  { valor: "dias_semana", etiqueta: "Veces por semana..." },
  { valor: "cada_15", etiqueta: "Cada 15 días" },
  { valor: "mes", etiqueta: "1 vez al mes" },
  { valor: "ocasional", etiqueta: "Ocasionalmente" },
];

function etiquetaFrecuencia(fr: FrecuenciaAlimento): string {
  if (!fr?.frecuencia) return "Frecuencia no definida";
  if (fr.frecuencia === "todos_dias") return "Todos los días";
  if (fr.frecuencia === "dias_semana")
    return fr.veces ? `${fr.veces} ${fr.veces === "1" ? "día" : "días"}/semana` : "Veces por semana";
  if (fr.frecuencia === "cada_15") return "Cada 15 días";
  if (fr.frecuencia === "mes") return "1 vez al mes";
  if (fr.frecuencia === "ocasional") return "Ocasionalmente";
  return fr.frecuencia;
}

const FrecuenciaConsumo: React.FC<FrecuenciaConsumoProps> = ({ data, onChange }) => {
  const porAlimento: Record<string, FrecuenciaAlimento> = data.porAlimento || {};

  const actualizarCuales = (grupo: GrupoAlimento, value: string) => {
    const nombres = value.split(", ").filter(Boolean);
    const alimentosGrupo = alimentosPorGrupo(grupo);
    const nuevos: Record<string, FrecuenciaAlimento> = { ...porAlimento };

    nombres.forEach((nombre) => {
      const alim = alimentosGrupo.find((a) => a.nombre === nombre);
      const clave = alim?.id || nombre;
      if (!nuevos[clave]) nuevos[clave] = { frecuencia: "", veces: "" };
    });

    Object.keys(nuevos).forEach((clave) => {
      const alim = ALIMENTOS.find((a) => a.id === clave);
      if (alim && !perteneceAGrupo(alim, grupo) && !nombres.includes(alim.nombre)) {
        delete nuevos[clave];
      }
      if (!alim && !nombres.includes(clave)) {
        delete nuevos[clave];
      }
    });

    onChange({
      ...data,
      cualesPorGrupo: { ...(data.cualesPorGrupo || {}), [grupo]: value },
      porAlimento: nuevos,
    });
  };

  const setFrecuencia = (clave: string, frecuencia: string, veces?: string) => {
    const actual = porAlimento[clave] || { frecuencia: "", veces: "" };
    onChange({
      ...data,
      porAlimento: {
        ...porAlimento,
        [clave]: { frecuencia, veces: veces !== undefined ? veces : actual.veces },
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/10">
        <p className="text-sm text-navy-700 dark:text-white">
          Para cada alimento consumido seleccione su frecuencia. No es lo mismo comer huevo todos los
          días que comer pescado todos los días: cada alimento tiene su propio desplegable
          (todos los días, X veces por semana, cada 15 días, 1 vez al mes...). Pulse + para dar de
          alta un alimento que no esté en la lista.
        </p>
      </div>

      {GRUPOS_ORDEN.map((grupo) => {
        const alimentos = alimentosPorGrupo(grupo);
        const cuales = data.cualesPorGrupo?.[grupo] ?? "";
        const estilo = ICONOS[grupo] || ICONOS.lacteos;
        const nombres = cuales.split(", ").filter(Boolean);

        return (
          <div
            key={grupo}
            className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10"
          >
            <div className="flex items-center justify-between gap-4 border-b border-gray-100 bg-gray-50 px-4 py-3 dark:border-white/5 dark:bg-navy-700">
              <div className="flex items-center gap-3">
                <div className={`flex h-8 w-8 items-center justify-center rounded-full ${estilo.bg} ${estilo.color}`}>
                  {estilo.icon}
                </div>
                <div>
                  <p className="text-sm font-semibold text-navy-700 dark:text-white">{GRUPOS[grupo]}</p>
                  <p className="text-xs text-gray-400">
                    {nombres.length > 0 ? `${nombres.length} alimento${nombres.length !== 1 ? "s" : ""}` : "Sin alimentos seleccionados"}
                  </p>
                </div>
              </div>
              <div className="w-full max-w-xs">
                <ModalAlimentosGrupo
                  grupo={GRUPOS[grupo]}
                  alimentos={alimentos.map((a) => ({ id: a.id, nombre: a.nombre }))}
                  seleccionados={cuales}
                  onChange={(value) => actualizarCuales(grupo, value)}
                />
              </div>
            </div>

            {nombres.length > 0 && (
              <div className="divide-y divide-gray-100 dark:divide-white/5">
                {nombres.map((nombre) => {
                  const alim = alimentos.find((a) => a.nombre === nombre);
                  const clave = alim?.id || nombre;
                  const fr = porAlimento[clave] || { frecuencia: "", veces: "" };
                  return (
                    <div key={clave} className="flex flex-col gap-2 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-navy-700 dark:text-white">
                        <span className={`mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full ${estilo.bg} ${estilo.color}`}>
                          <span className="text-[10px] font-bold">{nombre.charAt(0).toUpperCase()}</span>
                        </span>
                        {nombre}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-gray-500">Frecuencia</span>
                        <select
                          value={fr.frecuencia}
                          onChange={(e) => setFrecuencia(clave, e.target.value)}
                          className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                        >
                          {OPCIONES_FRECUENCIA.map((o) => (
                            <option key={o.valor} value={o.valor}>{o.etiqueta}</option>
                          ))}
                        </select>
                        {fr.frecuencia === "dias_semana" && (
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={1}
                              max={7}
                              value={fr.veces}
                              onChange={(e) => setFrecuencia(clave, "dias_semana", e.target.value)}
                              className="w-16 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                            />
                            <span className="text-xs text-gray-500">días/semana</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default FrecuenciaConsumo;
export { etiquetaFrecuencia };
