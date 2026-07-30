import React from "react";
import ModalAlimentosGrupo from "./components/ModalAlimentosGrupo";
import { GrupoAlimento, GRUPOS, alimentosPorGrupo } from "data/alimentos";
import {
  MdSetMeal,
  MdLocalDrink,
  MdEco,
  MdSpa,
  MdFavorite,
  MdCake,
  MdWaterDrop,
  MdRestaurant,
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
  bebidas: { icon: <MdWaterDrop />, bg: "bg-cyan-100", color: "text-cyan-600" },
};

export interface FrecuenciaConsumoData {
  diasPorSemana: Record<string, number>;
  frutas: { tipos: string[]; presupuesto: string; comentario: string };
  cualesPorGrupo?: Record<string, string>;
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
  "grasas",
  "bebidas",
];

const FrecuenciaConsumo: React.FC<FrecuenciaConsumoProps> = ({ data, onChange }) => {
  const handleGrupoChange = (grupo: GrupoAlimento, dias: number, cuales: string) => {
    onChange({
      ...data,
      diasPorSemana: { ...data.diasPorSemana, [grupo]: dias },
      cualesPorGrupo: { ...(data.cualesPorGrupo || {}), [grupo]: cuales },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/10">
        <p className="text-sm text-navy-700 dark:text-white">
          Para cada grupo de alimentos, indique cuántos días de la semana los consume y seleccione cuáles.
          Si algún alimento no está en la lista, use el botón + para agregarlo manualmente.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
        {/* Encabezados */}
        <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 text-xs font-bold uppercase text-gray-500 dark:border-white/10 dark:bg-navy-700">
          <div className="w-8" />
          <div>Alimento</div>
          <div className="text-center min-w-[100px]">Días/semana</div>
          <div className="text-center min-w-[120px]">¿Cuáles?</div>
        </div>

        {/* Filas */}
        {GRUPOS_ORDEN.map((grupo) => {
          const alimentos = alimentosPorGrupo(grupo);
          const dias = data.diasPorSemana?.[grupo] ?? 0;
          const cuales = data.cualesPorGrupo?.[grupo] ?? "";
          const estilo = ICONOS[grupo] || ICONOS.lacteos;
          return (
            <div
              key={grupo}
              className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-gray-100 px-4 py-2.5 last:border-b-0 items-center dark:border-white/5"
            >
              <div className={`flex h-8 w-8 items-center justify-center rounded-full ${estilo.bg} ${estilo.color}`}>
                {estilo.icon}
              </div>
              <div>
                <p className="text-sm font-semibold text-navy-700 dark:text-white">{GRUPOS[grupo]}</p>
              </div>
              <div className="min-w-[100px]">
                <select
                  value={dias}
                  onChange={(e) => handleGrupoChange(grupo, parseInt(e.target.value), cuales)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>{n} día{n !== 1 ? "s" : ""}</option>
                  ))}
                </select>
              </div>
              <div className="min-w-[120px]">
                <ModalAlimentosGrupo
                  grupo={GRUPOS[grupo]}
                  alimentos={alimentos.map((a) => ({ id: a.id, nombre: a.nombre }))}
                  seleccionados={cuales}
                  onChange={(value) => handleGrupoChange(grupo, dias, value)}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FrecuenciaConsumo;
