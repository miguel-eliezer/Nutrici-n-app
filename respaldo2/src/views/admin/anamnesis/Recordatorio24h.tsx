import React from "react";
import { MdAdd, MdRestaurant } from "react-icons/md";
import TiempoComida, { TiempoComidaData } from "./components/TiempoComida";

interface Recordatorio24hProps {
  tiempos: TiempoComidaData[];
  onChange: (tiempos: TiempoComidaData[]) => void;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIEMPOS_SUGERIDOS = [
  "Desayuno",
  "Media mañana",
  "Almuerzo",
  "Merienda",
  " Cena",
  "Snack nocturno",
];

const Recordatorio24h: React.FC<Recordatorio24hProps> = ({ tiempos, onChange }) => {
  const agregarTiempo = (nombreSugerido?: string) => {
    onChange([
      ...tiempos,
      {
        id: generarId(),
        nombre: nombreSugerido ?? "Nuevo tiempo",
        hora: "",
        items: [],
      },
    ]);
  };

  const actualizarTiempo = (idx: number, tiempo: TiempoComidaData) => {
    onChange(tiempos.map((t, i) => (i === idx ? tiempo : t)));
  };

  const eliminarTiempo = (idx: number) => {
    onChange(tiempos.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/10">
        <p className="text-sm text-navy-700 dark:text-white">
          Registre de manera detallada todo lo que el paciente consumió el día anterior a la
          consulta. Puede crear los tiempos de comida que necesite (desayuno, merienda, snacks,
          etc.) y agregar la cantidad de alimentos por cada uno.
        </p>
      </div>

      {tiempos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-white/10 dark:bg-navy-800">
          <MdRestaurant className="mx-auto mb-2 h-10 w-10 text-gray-300" />
          <p className="mb-3 text-sm text-gray-500">
            Aún no se han registrado tiempos de comida.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {TIEMPOS_SUGERIDOS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => agregarTiempo(s.trim())}
                className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
              >
                + {s.trim()}
              </button>
            ))}
            <button
              type="button"
              onClick={() => agregarTiempo()}
              className="rounded-lg bg-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
            >
              + Tiempo personalizado
            </button>
          </div>
        </div>
      ) : (
        <>
          {tiempos.map((t, idx) => (
            <TiempoComida
              key={t.id}
              tiempo={t}
              onChange={(tActualizado) => actualizarTiempo(idx, tActualizado)}
              onEliminar={() => eliminarTiempo(idx)}
            />
          ))}
          <button
            type="button"
            onClick={() => agregarTiempo()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-white py-3 text-sm font-semibold text-gray-600 transition hover:border-brand-500 hover:text-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
          >
            <MdAdd className="h-5 w-5" />
            Agregar tiempo de comida
          </button>
        </>
      )}
    </div>
  );
};

export default Recordatorio24h;
