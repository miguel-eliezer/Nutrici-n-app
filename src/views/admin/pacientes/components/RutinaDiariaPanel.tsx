import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import { RutinaDiaria, OtraComida } from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: RutinaDiaria;
  onChange?: (value: RutinaDiaria) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const defaultRutina: RutinaDiaria = {
  horaDespertar: "",
  horaDesayuno: "",
  horaAlmuerzo: "",
  horaMerienda: "",
  horaCena: "",
  horaDormir: "",
  actividades: "",
  otrasComidas: [],
  intervaloEntreComidas: "",
  ingestaNocturna: "",
  relacionEntrenamiento: "",
};

const RutinaDiariaPanel: React.FC<Props> = ({ value = defaultRutina, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [temp, setTemp] = useState<RutinaDiaria>({ ...defaultRutina, ...value });

  const abrir = () => {
    setTemp({ ...defaultRutina, ...value });
    setIsOpen(true);
  };

  const cerrar = () => setIsOpen(false);

  const guardar = () => {
    onChange?.({ ...temp });
    cerrar();
  };

  const actualizar = (campo: keyof RutinaDiaria, valor: any) => {
    setTemp((prev) => ({ ...prev, [campo]: valor }));
  };

  const agregarOtraComida = () => {
    setTemp((prev) => ({
      ...prev,
      otrasComidas: [...(prev.otrasComidas || []), { id: generarId(), nombre: "", hora: "", regularidad: "fijo" }],
    }));
  };

  const actualizarOtraComida = (id: string, campo: keyof OtraComida, valor: any) => {
    setTemp((prev) => ({
      ...prev,
      otrasComidas: (prev.otrasComidas || []).map((c) => (c.id === id ? { ...c, [campo]: valor } : c)),
    }));
  };

  const eliminarOtraComida = (id: string) => {
    setTemp((prev) => ({
      ...prev,
      otrasComidas: (prev.otrasComidas || []).filter((c) => c.id !== id),
    }));
  };

  const horarios = [
    { id: "horaDespertar", label: "Se despierta" },
    { id: "horaDesayuno", label: "Desayuna" },
    { id: "horaAlmuerzo", label: "Almuerza" },
    { id: "horaMerienda", label: "Merienda" },
    { id: "horaCena", label: "Cena" },
    { id: "horaDormir", label: "Se acuesta" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-brand-700">Rutina Diaria</h3>
        <button
          type="button"
          onClick={abrir}
          className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-700"
        >
          <MdEdit className="h-3.5 w-3.5" /> Editar rutina
        </button>
      </div>
      <p className="text-sm text-gray-500">
        Registre los horarios habituales del paciente. Se usa para calcular el Gasto Energético Total (GET).
      </p>

      <div className="flex flex-wrap gap-2">
        {horarios.map((h) => (
          <span
            key={h.id}
            className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-navy-700 dark:text-gray-300"
          >
            {h.label}: {(value as any)?.[h.id] || "—"}
          </span>
        ))}
      </div>

      {value?.actividades && (
        <p className="text-xs text-gray-500 truncate">
          Actividades: {value.actividades}
        </p>
      )}

      <Modal
        isOpen={isOpen}
        onClose={cerrar}
        title="Rutina diaria"
        size="xl"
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
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-navy-700">Horarios habituales</p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {horarios.map((h) => (
                <div key={h.id} className="min-w-0">
                  <label className="mb-1 block truncate text-xs font-medium text-gray-600">{h.label}</label>
                  <input
                    type="time"
                    value={(temp as any)?.[h.id] || ""}
                    onChange={(e) => actualizar(h.id as keyof RutinaDiaria, e.target.value)}
                    className="w-full min-w-[8.5rem] rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Actividades del día</label>
            <textarea
              value={temp.actividades || ""}
              onChange={(e) => actualizar("actividades", e.target.value)}
              rows={3}
              placeholder="Ej: Trabaja en oficina de 8am a 5pm, camina 20 min al trabajo..."
              className="w-full rounded-xl border border-gray-200 bg-white/0 px-4 py-3 text-sm text-navy-700 outline-none dark:border-white/10 dark:text-white resize-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">Intervalo aproximado entre comidas</label>
              <input
                type="text"
                value={temp.intervaloEntreComidas || ""}
                onChange={(e) => actualizar("intervaloEntreComidas", e.target.value)}
                placeholder="Ej: 3-4 horas"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">Ingesta nocturna</label>
              <input
                type="text"
                value={temp.ingestaNocturna || ""}
                onChange={(e) => actualizar("ingestaNocturna", e.target.value)}
                placeholder="Ej: Cena ligera"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1 block text-xs font-medium text-gray-600">Relación con entrenamiento</label>
              <input
                type="text"
                value={temp.relacionEntrenamiento || ""}
                onChange={(e) => actualizar("relacionEntrenamiento", e.target.value)}
                placeholder="Ej: Entrena en ayunas"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 space-y-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-white">Otras comidas / meriendas</label>
              <button
                type="button"
                onClick={agregarOtraComida}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
              >
                <MdAdd className="h-4 w-4" /> Agregar
              </button>
            </div>
            {(temp.otrasComidas || []).length === 0 ? (
              <p className="text-xs italic text-gray-400">No se registraron otras comidas.</p>
            ) : (
              <div className="space-y-2">
                {(temp.otrasComidas || []).map((c) => (
                  <div key={c.id} className="flex flex-wrap items-end gap-2">
                    <input
                      type="text"
                      placeholder="Nombre (colación)"
                      value={c.nombre}
                      onChange={(e) => actualizarOtraComida(c.id, "nombre", e.target.value)}
                      className="min-w-[8rem] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                    <input
                      type="time"
                      value={c.hora}
                      onChange={(e) => actualizarOtraComida(c.id, "hora", e.target.value)}
                      className="min-w-[8.5rem] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                    <select
                      value={c.regularidad}
                      onChange={(e) => actualizarOtraComida(c.id, "regularidad", e.target.value)}
                      className="min-w-[7.5rem] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    >
                      <option value="fijo">Horario fijo</option>
                      <option value="variable">Variable</option>
                      <option value="irregular">Irregular</option>
                    </select>
                    <button type="button" onClick={() => eliminarOtraComida(c.id)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10">
                      <MdDelete className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RutinaDiariaPanel;
