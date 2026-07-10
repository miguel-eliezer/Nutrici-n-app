import React from "react";
import FrutasPresupuesto, { FrutasPresupuestoData } from "./components/FrutasPresupuesto";
import ModalAlimentosGrupo from "./components/ModalAlimentosGrupo";
import { GrupoAlimento, GRUPOS, alimentosPorGrupo } from "data/alimentos";

export interface FrecuenciaConsumoData {
  diasPorSemana: Record<string, number>;
  frutas: FrutasPresupuestoData;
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

      {GRUPOS_ORDEN.map((grupo) => {
        const alimentos = alimentosPorGrupo(grupo);
        const dias = data.diasPorSemana?.[grupo] ?? 0;
        const cuales = data.cualesPorGrupo?.[grupo] ?? "";
        return (
          <div key={grupo} className="grid grid-cols-1 gap-3 rounded-lg border border-gray-200 bg-white p-4 md:grid-cols-2 dark:border-white/10 dark:bg-navy-800">
            <div>
              <label className="mb-1 block text-sm font-semibold text-navy-700 dark:text-white">
                {GRUPOS[grupo]}
              </label>
              <select
                value={dias}
                onChange={(e) => handleGrupoChange(grupo, parseInt(e.target.value), cuales)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>{n} día{n !== 1 ? "s" : ""} por semana</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                ¿Cuáles?
              </label>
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

      <FrutasPresupuesto
        data={data.frutas}
        onChange={(frutas) => onChange({ ...data, frutas })}
      />
    </div>
  );
};

export default FrecuenciaConsumo;
