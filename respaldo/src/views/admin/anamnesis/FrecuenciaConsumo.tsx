import React from "react";
import GrupoAlimentos from "./components/GrupoAlimentos";
import FrutasPresupuesto, { FrutasPresupuestoData } from "./components/FrutasPresupuesto";
import { GrupoAlimento, GRUPOS, alimentosPorGrupo } from "data/alimentos";

export interface FrecuenciaConsumoData {
  diasPorSemana: Record<string, number>;
  frutas: FrutasPresupuestoData;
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
  "cereales",
  "azucares",
  "grasas",
  "bebidas",
];

const FrecuenciaConsumo: React.FC<FrecuenciaConsumoProps> = ({ data, onChange }) => {
  const handleFrecuencia = (alimentoId: string, dias: number) => {
    onChange({
      ...data,
      diasPorSemana: { ...data.diasPorSemana, [alimentoId]: dias },
    });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/10">
        <p className="text-sm text-navy-700 dark:text-white">
          Para cada alimento indique cuántos días de la semana (0 a 7) lo consume el paciente.
          El nutricionista puede leer en voz alta el alimento y registrar la respuesta.
        </p>
      </div>

      {GRUPOS_ORDEN.map((grupo) => {
        const alimentos = alimentosPorGrupo(grupo);
        return (
          <GrupoAlimentos
            key={grupo}
            titulo={GRUPOS[grupo]}
            alimentos={alimentos.map((a) => ({ id: a.id, nombre: a.nombre }))}
            frecuencias={data.diasPorSemana}
            onChange={handleFrecuencia}
          />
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
