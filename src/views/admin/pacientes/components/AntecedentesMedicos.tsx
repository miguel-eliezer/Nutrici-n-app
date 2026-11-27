import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import {
  AntecedenteMedico,
  TipoAntecedenteMedico,
  TIPO_ANTECEDENTE_LABELS,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: AntecedenteMedico[];
  onChange?: (value: AntecedenteMedico[]) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIPOS: TipoAntecedenteMedico[] = [
  "cirugia",
  "accidente",
  "fractura",
  "hospitalizacion",
  "enfermedad_cronica",
  "otro",
];

const defaultNuevo: AntecedenteMedico = {
  id: "",
  tipo: "cirugia",
  descripcion: "",
  fecha: "",
  anio: "",
  complicaciones: "",
  secuelas: "",
};

const AntecedentesMedicos: React.FC<Props> = ({ value = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<AntecedenteMedico | null>(null);

  const abrirNuevo = () => {
    setEditando({ ...defaultNuevo, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (a: AntecedenteMedico) => {
    setEditando({ ...a });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando || !editando.descripcion.trim()) return;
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

  const actualizar = (campo: keyof AntecedenteMedico, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  return (
    <div className="space-y-4">
      <h4 className="text-sm font-bold text-navy-700 dark:text-white">Antecedentes médicos y quirúrgicos</h4>
      <button
        type="button"
        onClick={abrirNuevo}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
      >
        <MdAdd className="h-4 w-4" /> Agregar
      </button>

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">No se registraron antecedentes estructurados.</p>
      ) : (
        <div className="space-y-2">
          {value.map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                  {TIPO_ANTECEDENTE_LABELS[a.tipo]}: {a.descripcion}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {[a.fecha, a.anio && `año ${a.anio}`, a.complicaciones && `comp: ${a.complicaciones}`, a.secuelas && `secuelas: ${a.secuelas}`].filter(Boolean).join(" · ")}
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
        title={editando?.id && value.some((a) => a.id === editando.id) ? "Editar antecedente" : "Agregar antecedente"}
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
                onChange={(e) => actualizar("tipo", e.target.value as TipoAntecedenteMedico)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                {TIPOS.map((t) => <option key={t} value={t}>{TIPO_ANTECEDENTE_LABELS[t]}</option>)}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Descripción</label>
              <input
                type="text"
                value={editando.descripcion}
                onChange={(e) => actualizar("descripcion", e.target.value)}
                placeholder="Ej: Apendicectomía, fractura de cadera..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Fecha</label>
                <input
                  type="date"
                  value={editando.fecha || ""}
                  onChange={(e) => actualizar("fecha", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Año (si solo se conoce)</label>
                <input
                  type="text"
                  value={editando.anio || ""}
                  onChange={(e) => actualizar("anio", e.target.value)}
                  placeholder="Ej: 2020"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Complicaciones</label>
              <input
                type="text"
                value={editando.complicaciones || ""}
                onChange={(e) => actualizar("complicaciones", e.target.value)}
                placeholder="Complicaciones si las hubo"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Secuelas</label>
              <input
                type="text"
                value={editando.secuelas || ""}
                onChange={(e) => actualizar("secuelas", e.target.value)}
                placeholder="Secuelas actuales"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AntecedentesMedicos;
