import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import {
  SituacionClinica as SituacionClinicaType,
  TipoSituacionClinica,
  TIPOS_SITUACION_CLINICA_LABELS,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  value?: SituacionClinicaType[];
  onChange?: (value: SituacionClinicaType[]) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIPOS: TipoSituacionClinica[] = [
  "hospitalizacion",
  "cirugia_reciente",
  "cirugia_programada",
  "infeccion_activa",
  "sepsis",
  "traumatismo",
  "quemaduras",
  "estres_metabolico",
  "enfermedad_aguda_descompensada",
  "otra",
];

const PLACEHOLDERS: Record<TipoSituacionClinica, { motivo?: string; servicio?: string; diagnostico?: string }> = {
  hospitalizacion: { motivo: "Motivo de ingreso", servicio: "Clínica / ubicación", diagnostico: "Diagnóstico principal" },
  cirugia_reciente: { motivo: "Tipo de cirugía", diagnostico: "Diagnóstico" },
  cirugia_programada: { motivo: "Tipo de cirugía", diagnostico: "Diagnóstico" },
  infeccion_activa: { motivo: "Tipo de infección", diagnostico: "Diagnóstico" },
  sepsis: { motivo: "Origen sospechado", diagnostico: "Diagnóstico" },
  traumatismo: { motivo: "Tipo de trauma", diagnostico: "Lesiones" },
  quemaduras: { motivo: "Extensión / grado estimado", diagnostico: "Causa" },
  estres_metabolico: { motivo: "Contexto clínico", diagnostico: "Diagnóstico" },
  enfermedad_aguda_descompensada: { motivo: "Enfermedad de base", diagnostico: "Descompensación" },
  otra: { motivo: "Descripción", diagnostico: "Diagnóstico" },
};

const defaultNuevo: SituacionClinicaType = {
  id: "",
  tipo: "hospitalizacion",
};

const SituacionClinicaPanel: React.FC<Props> = ({ value = [], onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<SituacionClinicaType | null>(null);

  const abrirNuevo = () => {
    setEditando({ ...defaultNuevo, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (s: SituacionClinicaType) => {
    setEditando({ ...s });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando) return;
    const existe = value.some((s) => s.id === editando.id);
    if (existe) {
      onChange?.(value.map((s) => (s.id === editando.id ? editando : s)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrar();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((s) => s.id !== id));
  };

  const actualizar = (campo: keyof SituacionClinicaType, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={abrirNuevo}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
      >
        <MdAdd className="h-4 w-4" /> Agregar
      </button>

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">No se registró situación clínica actual.</p>
      ) : (
        <div className="space-y-2">
          {value.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                  {TIPOS_SITUACION_CLINICA_LABELS[s.tipo]}
                  {s.fecha && <span className="ml-2 font-normal text-gray-500">({s.fecha})</span>}
                </p>
                <p className="text-xs text-gray-500 truncate">
                  {[s.motivo, s.diagnostico, s.servicio, s.observaciones].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => abrirEditar(s)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-navy-800"
                  title="Editar"
                >
                  <MdEdit className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => eliminar(s.id)}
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
        title={editando?.id && value.some((s) => s.id === editando.id) ? "Editar situación clínica" : "Agregar situación clínica"}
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
                onChange={(e) => actualizar("tipo", e.target.value as TipoSituacionClinica)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                {TIPOS.map((t) => <option key={t} value={t}>{TIPOS_SITUACION_CLINICA_LABELS[t]}</option>)}
              </select>
            </div>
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
              <label className="mb-1 block text-xs font-medium text-gray-600">{PLACEHOLDERS[editando.tipo].motivo || "Motivo"}</label>
              <input
                type="text"
                value={editando.motivo || ""}
                onChange={(e) => actualizar("motivo", e.target.value)}
                placeholder={PLACEHOLDERS[editando.tipo].motivo || "Motivo"}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            {editando.tipo === "hospitalizacion" && (
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">{PLACEHOLDERS[editando.tipo].servicio || "Clínica / ubicación"}</label>
                <input
                  type="text"
                  value={editando.servicio || ""}
                  onChange={(e) => actualizar("servicio", e.target.value)}
                  placeholder={PLACEHOLDERS[editando.tipo].servicio || "Clínica / ubicación"}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            )}
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">{PLACEHOLDERS[editando.tipo].diagnostico || "Diagnóstico"}</label>
              <input
                type="text"
                value={editando.diagnostico || ""}
                onChange={(e) => actualizar("diagnostico", e.target.value)}
                placeholder={PLACEHOLDERS[editando.tipo].diagnostico || "Diagnóstico"}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Observaciones</label>
              <input
                type="text"
                value={editando.observaciones || ""}
                onChange={(e) => actualizar("observaciones", e.target.value)}
                placeholder="Restricciones del equipo tratante, evolución, etc."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SituacionClinicaPanel;
