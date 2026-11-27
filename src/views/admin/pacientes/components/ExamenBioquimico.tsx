import React, { useState } from "react";
import { MdAdd, MdDelete, MdEdit } from "react-icons/md";
import {
  ExamenBioquimico,
  ExamenesBioquimicosState,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";

interface Props {
  disponibilidad?: "si" | "no" | "pendientes" | "no_dispone";
  examenes?: ExamenBioquimico[];
  historial?: ExamenesBioquimicosState["historial"];
  onChange?: (payload: Partial<ExamenesBioquimicosState>) => void;
  onArchivar?: () => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const PARAMETROS_EJEMPLO = [
  "Hemoglobina", "Hematocrito", "VCM", "Leucocitos", "Plaquetas",
  "Glucosa", "Creatinina", "Urea", "Colesterol total", "HDL", "LDL",
  "Triglicéridos", "ALT (TGP)", "AST (TGO)", "Bilirrubina",
  "Proteínas totales", "Albúmina", "Vitamina D", "Vitamina B12",
  "Folato", "Ferritina", "Hierro sérico",
];

const defaultExamen: ExamenBioquimico = {
  id: "",
  parametro: "",
  resultado: "",
  unidad: "",
  interpretacion: "",
  fecha: new Date().toISOString().split("T")[0],
};

const ExamenBioquimicoPanel: React.FC<Props> = ({
  disponibilidad = "no",
  examenes = [],
  historial = [],
  onChange,
  onArchivar,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [editando, setEditando] = useState<ExamenBioquimico | null>(null);

  const actualizar = (payload: Partial<ExamenesBioquimicosState>) => {
    onChange?.(payload);
  };

  const abrirNuevo = () => {
    setEditando({ ...defaultExamen, id: generarId() });
    setIsOpen(true);
  };

  const abrirEditar = (e: ExamenBioquimico) => {
    setEditando({ ...e });
    setIsOpen(true);
  };

  const cerrar = () => {
    setIsOpen(false);
    setEditando(null);
  };

  const guardar = () => {
    if (!editando || !editando.parametro.trim()) return;
    const existe = examenes.some((e) => e.id === editando.id);
    if (existe) {
      actualizar({
        examenes: examenes.map((e) => (e.id === editando.id ? editando : e)),
      });
    } else {
      actualizar({ examenes: [...examenes, editando] });
    }
    cerrar();
  };

  const eliminar = (id: string) => {
    actualizar({ examenes: examenes.filter((e) => e.id !== id) });
  };

  const actualizarCampo = (campo: keyof ExamenBioquimico, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  const handleArchivo = (file: File | undefined) => {
    if (!file || !editando) return;
    const reader = new FileReader();
    reader.onload = () => {
      setEditando((prev) =>
        prev
          ? { ...prev, archivo: reader.result as string, archivoNombre: file.name }
          : prev,
      );
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
          ¿Cuenta con exámenes bioquímicos disponibles?
        </p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["si", "Sí"],
              ["no", "No"],
            ] as ["si" | "no", string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => actualizar({ disponibilidad: val })}
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                disponibilidad === val
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {disponibilidad === "si" && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={abrirNuevo}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-transparent px-4 py-3 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white dark:hover:border-brand-400"
            >
              <MdAdd className="h-4 w-4" /> Agregar parámetro
            </button>
            {examenes.length > 0 && (
              <button
                type="button"
                onClick={onArchivar}
                className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600"
              >
                Archivar resultados actuales
              </button>
            )}
          </div>

          {examenes.length === 0 ? (
            <p className="text-sm italic text-gray-400">
              Agregue los parámetros disponibles.
            </p>
          ) : (
            <div className="space-y-2">
              {examenes.map((e) => (
                <div
                  key={e.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                      {e.parametro || "Sin parámetro"}
                      {e.interpretacion && (
                        <span className={`ml-2 rounded-full px-2 py-0.5 text-[10px] ${
                          e.interpretacion === "normal"
                            ? "bg-green-100 text-green-700"
                            : e.interpretacion === "alto" || e.interpretacion === "bajo"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                        }`}>
                          {e.interpretacion === "revision" ? "Revisión" : e.interpretacion}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {[e.resultado && `${e.resultado} ${e.unidad}`, e.fecha, e.laboratorio].filter(Boolean).join(" · ")}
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
        </>
      )}

      {historial.length > 0 && (
        <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700">
          <p className="mb-2 text-xs font-bold uppercase text-gray-500">Historial de exámenes</p>
          <div className="space-y-2">
            {historial.map((h) => (
              <div key={h.id} className="rounded-lg border border-gray-200 bg-white p-2 text-xs dark:border-white/10 dark:bg-navy-800">
                <p className="font-semibold text-navy-700">{h.fecha} · {h.examenes.length} parámetro(s)</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {h.examenes.map((ex) => (
                    <span key={ex.id} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] text-gray-700">
                      {ex.parametro} {ex.resultado && `= ${ex.resultado} ${ex.unidad}`}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={isOpen && !!editando}
        onClose={cerrar}
        title={editando?.id && examenes.some((e) => e.id === editando.id) ? "Editar examen" : "Agregar examen"}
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
              <label className="mb-1 block text-xs font-medium text-gray-600">Parámetro</label>
              <input
                list="parametros-ejemplo"
                type="text"
                placeholder="Parámetro"
                value={editando.parametro}
                onChange={(e) => actualizarCampo("parametro", e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
              <datalist id="parametros-ejemplo">
                {PARAMETROS_EJEMPLO.map((p) => <option key={p} value={p} />)}
              </datalist>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Resultado</label>
                <input
                  type="text"
                  value={editando.resultado}
                  onChange={(e) => actualizarCampo("resultado", e.target.value)}
                  placeholder="Resultado"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Unidad</label>
                <input
                  type="text"
                  value={editando.unidad}
                  onChange={(e) => actualizarCampo("unidad", e.target.value)}
                  placeholder="Unidad"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Interpretación</label>
                <select
                  value={editando.interpretacion}
                  onChange={(e) => actualizarCampo("interpretacion", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Interpretación</option>
                  <option value="normal">Normal</option>
                  <option value="alto">Alto</option>
                  <option value="bajo">Bajo</option>
                  <option value="revision">Revisión profesional</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Fecha</label>
                <input
                  type="date"
                  value={editando.fecha || ""}
                  onChange={(e) => actualizarCampo("fecha", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Laboratorio</label>
              <input
                type="text"
                value={editando.laboratorio || ""}
                onChange={(e) => actualizarCampo("laboratorio", e.target.value)}
                placeholder="Laboratorio"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Observaciones</label>
              <input
                type="text"
                value={editando.observaciones || ""}
                onChange={(e) => actualizarCampo("observaciones", e.target.value)}
                placeholder="Observaciones"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="flex items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-white px-3 py-2 text-xs text-gray-600 transition hover:border-brand-400 hover:text-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-gray-300">
                <span>📎 Adjuntar informe/foto</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => handleArchivo(e.target.files?.[0])}
                />
              </label>
              {editando.archivo && (
                <a
                  href={editando.archivo}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-brand-600 underline"
                >
                  {editando.archivoNombre || "Ver archivo"}
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ExamenBioquimicoPanel;
