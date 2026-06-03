import React from "react";
import { MdDelete, MdRestaurant } from "react-icons/md";

export interface ItemComida {
  id: string;
  alimento: string;
  cantidad: string;
  preparacion: string;
}

export interface TiempoComidaData {
  id: string;
  nombre: string;
  hora: string;
  items: ItemComida[];
}

interface TiempoComidaProps {
  tiempo: TiempoComidaData;
  onChange: (tiempo: TiempoComidaData) => void;
  onEliminar: () => void;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TiempoComida: React.FC<TiempoComidaProps> = ({ tiempo, onChange, onEliminar }) => {
  const actualizarCampo = (campo: keyof TiempoComidaData, valor: string) => {
    onChange({ ...tiempo, [campo]: valor });
  };

  const agregarItem = () => {
    onChange({
      ...tiempo,
      items: [
        ...tiempo.items,
        { id: generarId(), alimento: "", cantidad: "", preparacion: "" },
      ],
    });
  };

  const actualizarItem = (itemId: string, campo: keyof ItemComida, valor: string) => {
    onChange({
      ...tiempo,
      items: tiempo.items.map((it) =>
        it.id === itemId ? { ...it, [campo]: valor } : it,
      ),
    });
  };

  const eliminarItem = (itemId: string) => {
    onChange({
      ...tiempo,
      items: tiempo.items.filter((it) => it.id !== itemId),
    });
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <MdRestaurant className="h-5 w-5 text-brand-500" />
          <input
            type="text"
            value={tiempo.nombre}
            onChange={(e) => actualizarCampo("nombre", e.target.value)}
            placeholder="Nombre del tiempo (ej: Desayuno, Merienda, Snack)"
            className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={tiempo.hora}
            onChange={(e) => actualizarCampo("hora", e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          />
          <button
            type="button"
            onClick={onEliminar}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10"
            title="Eliminar tiempo de comida"
          >
            <MdDelete className="h-5 w-5" />
          </button>
        </div>
      </div>

      {tiempo.items.length === 0 ? (
        <p className="mb-3 text-xs italic text-gray-400">
          Aún no hay alimentos registrados para este tiempo.
        </p>
      ) : (
        <div className="mb-3 space-y-2">
          {tiempo.items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-2 rounded-lg border border-gray-100 bg-gray-50 p-2 sm:grid-cols-12 dark:border-white/5 dark:bg-navy-700"
            >
              <input
                type="text"
                value={item.alimento}
                onChange={(e) => actualizarItem(item.id, "alimento", e.target.value)}
                placeholder="Alimento / Bebida"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-4"
              />
              <input
                type="text"
                value={item.cantidad}
                onChange={(e) => actualizarItem(item.id, "cantidad", e.target.value)}
                placeholder="Cantidad (ej: 1 taza, 200g)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-3"
              />
              <input
                type="text"
                value={item.preparacion}
                onChange={(e) => actualizarItem(item.id, "preparacion", e.target.value)}
                placeholder="Preparación (ej: frito, hervido)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-4"
              />
              <button
                type="button"
                onClick={() => eliminarItem(item.id)}
                className="flex items-center justify-center rounded-lg bg-red-50 px-2 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10 sm:col-span-1"
                title="Quitar alimento"
              >
                <MdDelete className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={agregarItem}
        className="rounded-lg bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-white/5 dark:text-brand-300"
      >
        + Agregar alimento
      </button>
    </div>
  );
};

export default TiempoComida;
