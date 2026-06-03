import React, { useState } from "react";
import { MdRestaurantMenu, MdSearch } from "react-icons/md";

interface GrupoAlimentosProps {
  titulo: string;
  icono?: React.ReactNode;
  alimentos: { id: string; nombre: string }[];
  frecuencias: Record<string, number>;
  onChange: (alimentoId: string, dias: number) => void;
  color?: string;
}

const GrupoAlimentos: React.FC<GrupoAlimentosProps> = ({
  titulo,
  icono,
  alimentos,
  frecuencias,
  onChange,
  color = "bg-brand-50 dark:bg-brand-900/10",
}) => {
  const [busqueda, setBusqueda] = useState("");

  if (alimentos.length === 0) return null;

  const termino = busqueda.trim().toLowerCase();
  const alimentosFiltrados = termino
    ? alimentos.filter((a) => a.nombre.toLowerCase().includes(termino))
    : alimentos;

  const totalConConsumo = Object.entries(frecuencias).filter(([id, v]) => {
    if (v <= 0) return false;
    return alimentos.some((a) => a.id === id);
  }).length;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
      <div className={`mb-3 flex items-center gap-2 rounded-lg ${color} px-3 py-2`}>
        {icono ?? <MdRestaurantMenu className="h-5 w-5 text-brand-500" />}
        <h5 className="text-sm font-bold text-navy-700 dark:text-white">{titulo}</h5>
        {totalConConsumo > 0 && (
          <span className="ml-auto rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
            {totalConConsumo} con consumo
          </span>
        )}
      </div>

      <div className="relative mb-3">
        <MdSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 transform text-gray-400" />
        <input
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar alimento en este grupo..."
          className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
        />
      </div>

      {alimentosFiltrados.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-4 text-center text-xs italic text-gray-500 dark:border-white/10 dark:bg-navy-700">
          No se encontraron alimentos con ese nombre en este grupo.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {alimentosFiltrados.map((al) => {
            const valor = frecuencias[al.id] ?? 0;
            return (
              <div
                key={al.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 dark:border-white/5 dark:bg-navy-700"
              >
                <span className="flex-1 text-sm text-navy-700 dark:text-white">
                  {al.nombre}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onChange(al.id, Math.max(0, valor - 1))}
                    className="h-7 w-7 rounded-md border border-gray-200 bg-white text-sm font-bold text-navy-700 transition hover:bg-gray-100 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={0}
                    max={7}
                    value={valor}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (isNaN(v)) onChange(al.id, 0);
                      else onChange(al.id, Math.max(0, Math.min(7, v)));
                    }}
                    className="h-7 w-12 rounded-md border border-gray-200 bg-white text-center text-sm font-bold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                  <span className="text-xs text-gray-500">/7</span>
                  <button
                    type="button"
                    onClick={() => onChange(al.id, Math.min(7, valor + 1))}
                    className="h-7 w-7 rounded-md border border-gray-200 bg-white text-sm font-bold text-navy-700 transition hover:bg-gray-100 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GrupoAlimentos;
