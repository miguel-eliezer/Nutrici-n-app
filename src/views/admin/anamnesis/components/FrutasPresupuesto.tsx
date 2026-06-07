import React from "react";
import { MdAttachMoney } from "react-icons/md";
import { frutasPorSubgrupo, SUBGRUPOS_FRUTA, SubgrupoFruta } from "data/alimentos";

export interface FrutasPresupuestoData {
  tipos: string[];
  presupuesto: "" | "bajo" | "medio" | "alto";
  comentario: string;
}

interface FrutasPresupuestoProps {
  data: FrutasPresupuestoData;
  onChange: (data: FrutasPresupuestoData) => void;
}

const FrutasPresupuesto: React.FC<FrutasPresupuestoProps> = ({ data, onChange }) => {
  const toggleFruta = (id: string) => {
    const set = new Set(data.tipos);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    onChange({ ...data, tipos: Array.from(set) });
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
      <div className="mb-3 flex items-center gap-2 rounded-lg bg-pink-50 px-3 py-2 dark:bg-pink-900/10">
        <MdAttachMoney className="h-5 w-5 text-pink-500" />
        <h5 className="text-sm font-bold text-navy-700 dark:text-white">
          Frutas
        </h5>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {(Object.keys(SUBGRUPOS_FRUTA) as SubgrupoFruta[]).map((sub) => {
          const frutas = frutasPorSubgrupo(sub);
          if (frutas.length === 0) return null;
          return (
            <div
              key={sub}
              className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700"
            >
              <p className="mb-2 text-xs font-bold uppercase text-gray-500">
                {SUBGRUPOS_FRUTA[sub]}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {frutas.map((f) => {
                  const activo = data.tipos.includes(f.id);
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => toggleFruta(f.id)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        activo
                          ? "bg-pink-500 text-white"
                          : "bg-white text-gray-600 hover:bg-gray-100 dark:bg-navy-800 dark:text-gray-300"
                      }`}
                    >
                      {f.nombre}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default FrutasPresupuesto;
