import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import { Entrenamiento } from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: Entrenamiento[];
  onChange?: (value: Entrenamiento[]) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIPOS_ENTRENAMIENTO = [
  // Categorías generales (según el documento de referencia)
  "Fuerza", "Cardiovascular", "Deporte", "Caminata", "Actividad laboral",
  // Modalidades específicas
  "Trote", "Correr", "Ciclismo", "Natación", "Pesas/Musculación",
  "Crossfit", "Funcional", "Yoga", "Pilates", "Baile/Zumba",
  "Fútbol", "Básquetbol", "Voleibol", "Tenis", "Boxeo",
  "Spinning", "Aeróbicos", "Elíptica", "Remo", "Senderismo",
  "Artes marciales", "Gimnasia", "Powerlifting", "Otra",
];

/** Escala de esfuerzo percibido (RPE) del1 al10. */
const RPE_OPCIONES: { value: string; label: string }[] = [
  { value: "1", label: "1 - Muy ligero" },
  { value: "2", label: "2 - Muy ligero" },
  { value: "3", label: "3 - Ligero" },
  { value: "4", label: "4 - Ligero" },
  { value: "5", label: "5 - Moderado" },
  { value: "6", label: "6 - Moderado" },
  { value: "7", label: "7 - Duro" },
  { value: "8", label: "8 - Muy duro" },
  { value: "9", label: "9 - Muy duro" },
  { value: "10", label: "10 - Máximo" },
];

const defaultEntrenamiento: Entrenamiento = {
  id: "",
  tipo: "",
  duracionMin: "",
  diasSemana: "",
  intensidad: "",
  horario: "",
  observaciones: "",
  esEstructurado: false,
};

const EntrenamientosPanel: React.FC<Props> = ({ value = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<Entrenamiento | null>(null);

  const abrirNuevo = () => {
    setEditando({ ...defaultEntrenamiento, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (e: Entrenamiento) => {
    setEditando({ ...e });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando || !editando.tipo.trim()) return;
    const existe = value.some((e) => e.id === editando.id);
    if (existe) {
      onChange?.(value.map((e) => (e.id === editando.id ? editando : e)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrar();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((e) => e.id !== id));
  };

  const actualizar = (campo: keyof Entrenamiento, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  return (
    <div className="space-y-3">
      <h3 className="text-lg font-bold text-brand-700">Actividad Física / Entrenamientos</h3>
      <button
        type="button"
        onClick={abrirNuevo}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
      >
        <MdAdd className="h-4 w-4" /> Agregar
      </button>

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">No se registraron entrenamientos.</p>
      ) : (
        <div className="space-y-2">
          {value.map((e) => (
            <div
              key={e.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                  {e.tipo || "Sin especificar"}
                  {e.esEstructurado && (
                    <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-[10px] text-brand-700">
                      Estructurado
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {[e.duracionMin && `${e.duracionMin} min`, e.diasSemana && `${e.diasSemana} días/semana`, e.intensidad, e.rpe && `RPE ${e.rpe}/10`, e.horario].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => abrirEditar(e)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-navy-800"
                  title="Editar"
                >
                  <MdEdit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => eliminar(e.id)}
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
        title={editando?.id && value.some((e) => e.id === editando.id) ? "Editar entrenamiento" : "Agregar entrenamiento"}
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
              <label className="mb-1 block text-xs font-medium text-gray-600">Tipo</label>
              <select
                value={editando.tipo}
                onChange={(e) => actualizar("tipo", e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                <option value="">Seleccionar</option>
                {TIPOS_ENTRENAMIENTO.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Duración (min)</label>
                <input
                  type="number"
                  value={editando.duracionMin}
                  onChange={(e) => actualizar("duracionMin", e.target.value)}
                  placeholder="60"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Días/semana</label>
                <select
                  value={editando.diasSemana}
                  onChange={(e) => actualizar("diasSemana", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  {["1", "2", "3", "4", "5", "6", "7"].map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Intensidad</label>
                <select
                  value={editando.intensidad || ""}
                  onChange={(e) => actualizar("intensidad", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  <option value="baja">Baja</option>
                  <option value="moderada">Moderada</option>
                  <option value="alta">Alta</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Esfuerzo percibido (RPE)
                </label>
                <select
                  value={editando.rpe || ""}
                  onChange={(e) => actualizar("rpe", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar (1-10)</option>
                  {RPE_OPCIONES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Horario</label>
                <input
                  type="text"
                  value={editando.horario || ""}
                  onChange={(e) => actualizar("horario", e.target.value)}
                  placeholder="Ej: 6:00 am"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Observaciones</label>
              <input
                type="text"
                value={editando.observaciones || ""}
                onChange={(e) => actualizar("observaciones", e.target.value)}
                placeholder="Ej: Entrena en ayunas"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-white">
              <input
                type="checkbox"
                checked={!!editando.esEstructurado}
                onChange={(e) => actualizar("esEstructurado", e.target.checked)}
                className="h-4 w-4 accent-brand-500"
              />
              Entrenamiento estructurado
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default EntrenamientosPanel;
