import React, { useState, useEffect } from "react";
import { MdEdit } from "react-icons/md";
import {
  CondicionMedicaKey,
  DetalleCondicion,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Condicion {
  key: CondicionMedicaKey;
  label: string;
}

interface Props {
  condiciones: Condicion[];
  detalles?: Partial<Record<CondicionMedicaKey, DetalleCondicion>>;
  onChange?: (detalles: Partial<Record<CondicionMedicaKey, DetalleCondicion>>) => void;
}

const DetallesCondicionesModal: React.FC<Props> = ({
  condiciones,
  detalles = {},
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [temp, setTemp] = useState<Partial<Record<CondicionMedicaKey, DetalleCondicion>>>({});

  useEffect(() => {
    if (isOpen) setTemp({ ...detalles });
  }, [isOpen, detalles]);

  const actualizar = (key: CondicionMedicaKey, campo: keyof DetalleCondicion, valor: string) => {
    setTemp((prev) => ({
      ...prev,
      [key]: { ...(prev[key] || {}), [campo]: valor },
    }));
  };

  const guardar = () => {
    onChange?.({ ...temp });
    setIsOpen(false);
  };

  if (condiciones.length === 0) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-700"
      >
        <MdEdit className="h-3.5 w-3.5" /> Editar detalles de patologías
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Detalles por patología"
        size="xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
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
          {condiciones.map((cond) => (
            <div key={cond.key} className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700">
              <p className="mb-2 text-sm font-bold text-navy-700 dark:text-white">{cond.label}</p>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="Estadio / tiempo de evolución / subtipo"
                  value={temp[cond.key]?.estadio || ""}
                  onChange={(e) => actualizar(cond.key, "estadio", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
                <input
                  type="text"
                  placeholder="Datos clínicos relevantes"
                  value={temp[cond.key]?.datos || ""}
                  onChange={(e) => actualizar(cond.key, "datos", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <input
                type="text"
                placeholder="Observaciones"
                value={temp[cond.key]?.observaciones || ""}
                onChange={(e) => actualizar(cond.key, "observaciones", e.target.value)}
                className="mt-2 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          ))}
        </div>
      </Modal>
    </>
  );
};

export default DetallesCondicionesModal;
