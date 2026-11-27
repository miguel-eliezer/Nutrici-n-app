import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import { Objetivo } from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: Objetivo[];
  onChange?: (value: Objetivo[]) => void;
  sugerencias?: string[];
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const defaultObjetivo: Objetivo = {
  id: "",
  texto: "",
  prioridad: "",
  fecha: "",
};

const prioridadLabel: Record<string, string> = {
  alta: "Alta",
  media: "Media",
  baja: "Baja",
};

const prioridadColor: Record<string, string> = {
  alta: "bg-red-100 text-red-700",
  media: "bg-amber-100 text-amber-700",
  baja: "bg-blue-100 text-blue-700",
};

const ObjetivosPanel: React.FC<Props> = ({ value = [], onChange, sugerencias = [] }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<Objetivo | null>(null);

  const abrirNuevo = () => {
    setEditando({ ...defaultObjetivo, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (o: Objetivo) => {
    setEditando({ ...o });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando || !editando.texto.trim()) return;
    const existe = value.some((o) => o.id === editando.id);
    if (existe) {
      onChange?.(value.map((o) => (o.id === editando.id ? editando : o)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrar();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((o) => o.id !== id));
  };

  const actualizar = (campo: keyof Objetivo, valor: string) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  const agregarSugerencia = (texto: string) => {
    if (value.some((o) => o.texto === texto)) return;
    onChange?.([...value, { id: generarId(), texto, prioridad: "media", fecha: "" }]);
  };

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-brand-700">Objetivos del Tratamiento</h3>
      <button
        type="button"
        onClick={abrirNuevo}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
      >
        <MdAdd className="h-4 w-4" /> Agregar objetivo
      </button>

      {sugerencias.length > 0 && (
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 dark:border-blue-500/20 dark:bg-blue-900/10">
          <p className="mb-2 text-xs font-semibold text-blue-700 dark:text-blue-300">Objetivos sugeridos:</p>
          <div className="flex flex-wrap gap-2">
            {sugerencias.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => agregarSugerencia(s)}
                className="rounded-full bg-white px-3 py-1 text-xs font-medium text-blue-700 shadow-sm transition hover:bg-blue-100 dark:bg-navy-800 dark:text-blue-300 dark:hover:bg-navy-700"
              >
                + {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">Aún no se han definido objetivos.</p>
      ) : (
        <div className="space-y-2">
          {value.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                  {o.texto}
                  {o.prioridad && (
                    <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${prioridadColor[o.prioridad] || "bg-gray-100 text-gray-700"}`}>
                      {prioridadLabel[o.prioridad] || o.prioridad}
                    </span>
                  )}
                </p>
                {o.fecha && <p className="text-xs text-gray-500">Meta: {o.fecha}</p>}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => abrirEditar(o)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-navy-800"
                  title="Editar"
                >
                  <MdEdit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => eliminar(o.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                  title="Eliminar"
                >
                  <MdDelete className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isOpen && !!editando}
        onClose={cerrar}
        title={editando?.id && value.some((o) => o.id === editando.id) ? "Editar objetivo" : "Agregar objetivo"}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={cerrar}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardar}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Guardar
            </button>
          </>
        }
      >
        {editando && (
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Objetivo</label>
              <input
                type="text"
                value={editando.texto}
                onChange={(e) => actualizar("texto", e.target.value)}
                placeholder="Describa el objetivo"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Prioridad</label>
                <select
                  value={editando.prioridad}
                  onChange={(e) => actualizar("prioridad", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Fecha meta</label>
                <input
                  type="date"
                  value={editando.fecha}
                  onChange={(e) => actualizar("fecha", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ObjetivosPanel;
