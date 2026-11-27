import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import {
  AntecedenteFamiliar,
  CondicionMedicaKey,
  CONDICIONES_MEDICAS_LABELS,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: AntecedenteFamiliar[];
  onChange?: (value: AntecedenteFamiliar[]) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const CONDICIONES: (CondicionMedicaKey | "otra")[] = [
  "diabetes",
  "resistenciaInsulina",
  "hipertension",
  "dislipidemia",
  "artrosis",
  "hipoHipertiroidismo",
  "gastritis",
  "sindromeMetabolico",
  "reflujo",
  "colitisUlceroas",
  "enfermedadRenal",
  "tca",
  "somp",
  "otra",
  "pendientePrecisar",
];

const defaultNuevo: AntecedenteFamiliar = {
  id: "",
  condicion: "diabetes",
  parentesco: "",
  edadDiagnostico: "",
  observaciones: "",
};

const AntecedentesFamiliares: React.FC<Props> = ({ value = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<AntecedenteFamiliar | null>(null);

  const abrirNuevo = () => {
    setEditando({ ...defaultNuevo, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (a: AntecedenteFamiliar) => {
    setEditando({ ...a });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando || !editando.parentesco.trim()) return;
    const existe = value.some((a) => a.id === editando.id);
    if (existe) {
      onChange?.(value.map((a) => (a.id === editando.id ? editando : a)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrar();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((a) => a.id !== id));
  };

  const actualizar = (campo: keyof AntecedenteFamiliar, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  const labelCondicion = (a: AntecedenteFamiliar) =>
    a.condicion === "otra" ? a.otraCondicion || "Otra" : CONDICIONES_MEDICAS_LABELS[a.condicion as CondicionMedicaKey];

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-bold text-navy-700 dark:text-white">Antecedentes familiares estructurados</h4>
      <button
        type="button"
        onClick={abrirNuevo}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
      >
        <MdAdd className="h-4 w-4" /> Agregar
      </button>

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">No se registraron antecedentes familiares estructurados.</p>
      ) : (
        <div className="space-y-2">
          {value.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                  {labelCondicion(a)} · {a.parentesco}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {[a.edadDiagnostico && `edad diag: ${a.edadDiagnostico}`, a.observaciones].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => abrirEditar(a)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-navy-800"
                  title="Editar"
                >
                  <MdEdit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => eliminar(a.id)}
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
        title={editando?.id && value.some((a) => a.id === editando.id) ? "Editar antecedente familiar" : "Agregar antecedente familiar"}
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
              <label className="mb-1 block text-xs font-medium text-gray-600">Condición</label>
              <select
                value={editando.condicion}
                onChange={(e) => actualizar("condicion", e.target.value as CondicionMedicaKey | "otra")}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                {CONDICIONES.map((c) => (
                  <option key={c} value={c}>
                    {c === "otra" ? "Otra" : CONDICIONES_MEDICAS_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            {editando.condicion === "otra" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">¿Cuál?</label>
                <input
                  type="text"
                  value={editando.otraCondicion || ""}
                  onChange={(e) => actualizar("otraCondicion", e.target.value)}
                  placeholder="Especifique la condición"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Parentesco</label>
              <input
                type="text"
                value={editando.parentesco}
                onChange={(e) => actualizar("parentesco", e.target.value)}
                placeholder="Ej: Madre, abuelo paterno"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Edad al diagnóstico</label>
              <input
                type="text"
                value={editando.edadDiagnostico || ""}
                onChange={(e) => actualizar("edadDiagnostico", e.target.value)}
                placeholder="Ej: 45 años"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Observaciones</label>
              <input
                type="text"
                value={editando.observaciones || ""}
                onChange={(e) => actualizar("observaciones", e.target.value)}
                placeholder="Observaciones"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AntecedentesFamiliares;
