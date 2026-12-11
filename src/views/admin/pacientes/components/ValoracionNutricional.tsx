import React, { useState, useEffect } from "react";
import { MdEdit, MdSearch, MdClose, MdAdd, MdRemove } from "react-icons/md";
import {
  ValoracionNutricional as ValoracionNutricionalType,
  EstadoValoracionNutricional,
  FactorRiesgoKey,
  FactorRiesgoDetalle,
  FACTORES_RIESGO_LABELS,
} from "views/admin/pacientes/types";

interface Props {
  value?: ValoracionNutricionalType;
  onChange?: (value: ValoracionNutricionalType) => void;
  /** Guarda los cambios en la historia clínica; devuelve true si fue exitoso. */
  onGuardar?: () => boolean;
}

const OPCIONES: { value: EstadoValoracionNutricional; label: string }[] = [
  { value: "hallazgo_presente", label: "Hayado" },
  { value: "sin_hallazgos", label: "No hayado" },
];

const FACTORES: FactorRiesgoKey[] = [
  "perdidaPeso",
  "disminucionIngesta",
  "perdidaMuscular",
  "reduccionGrasa",
  "edemasAscitis",
  "aumentoRequerimientos",
  "perdidasAumentadas",
  "alteracionDeglucionMasticacion",
  "alteracionGastrointestinal",
  "riesgoCribado",
  "sospechaDesnutricion",
  "otro",
];

function normalizarEvaluado(valor?: string): EstadoValoracionNutricional {
  const mapa: Record<string, EstadoValoracionNutricional> = {
    no_evaluado: "no_evaluado",
    sin_hallazgos: "sin_hallazgos",
    hallazgo_presente: "hallazgo_presente",
    dato_desconocido: "dato_desconocido",
    no: "no_evaluado",
    si: "hallazgo_presente",
    pendientes: "dato_desconocido",
    no_dispone: "dato_desconocido",
  };
  return mapa[valor || ""] || "no_evaluado";
}

const ValoracionNutricionalPanel: React.FC<Props> = ({
  value = { evaluado: "no_evaluado", factores: {} },
  onChange,
  onGuardar,
}) => {
  const evaluado = normalizarEvaluado(value.evaluado);
  const [isOpen, setIsOpen] = useState(false);
  const [temp, setTemp] = useState<ValoracionNutricionalType>(value);
  const [busqueda, setBusqueda] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [customItems, setCustomItems] = useState<string[]>([]);
  const [guardadoOk, setGuardadoOk] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTemp({ ...value });
      setBusqueda("");
      setCustomValue("");
      setCustomItems([]);
    }
  }, [isOpen, value]);

  const actualizar = (payload: Partial<ValoracionNutricionalType>) => {
    onChange?.({ ...value, ...payload });
  };

  const toggleFactor = (key: FactorRiesgoKey) => {
    const actual = temp.factores?.[key];
    const nuevos = { ...(temp.factores || {}) };
    if (actual?.activo) {
      nuevos[key] = { ...actual, activo: false };
    } else {
      nuevos[key] = { ...(actual || {}), activo: true };
    }
    setTemp({ ...temp, factores: nuevos });
  };

  const actualizarDetalle = (key: FactorRiesgoKey, campo: keyof FactorRiesgoDetalle, valor: any) => {
    const nuevos = { ...(temp.factores || {}) };
    nuevos[key] = { ...(nuevos[key] || { activo: true }), [campo]: valor };
    setTemp({ ...temp, factores: nuevos });
  };

  const agregarCustom = () => {
    const val = customValue.trim();
    if (!val) return;
    if (!customItems.includes(val)) {
      setCustomItems((prev) => [...prev, val]);
      setTemp((prev) => ({
        ...prev,
        factores: {
          ...prev.factores,
          otro: { ...(prev.factores?.otro || { activo: true }), activo: true, detalles: [...(prev.factores?.otro?.detalles || ""), val].join(", ") },
        },
      }));
    }
    setCustomValue("");
  };

  const removerCustom = (val: string) => {
    setCustomItems((prev) => prev.filter((x) => x !== val));
  };

  const guardar = () => {
    const tieneRiesgo = Object.values(temp.factores || {}).some((f) => f?.activo);
    actualizar({
      ...temp,
      evaluado: tieneRiesgo ? "hallazgo_presente" : temp.evaluado,
      tieneRiesgo,
    });
    setIsOpen(false);
  };

  /** Guardado dedicado de esta tarjeta (pedido por la nutricionista). */
  const manejarGuardado = () => {
    if (!onGuardar) return;
    const ok = onGuardar();
    if (ok) {
      setGuardadoOk(true);
      window.setTimeout(() => setGuardadoOk(false), 2500);
    }
  };

  const factoresActivos = FACTORES.filter((key) => value.factores?.[key]?.activo);
  const factoresFiltrados = FACTORES.filter((key) =>
    busqueda.trim() === "" || FACTORES_RIESGO_LABELS[key].toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
          Factores de riesgo nutricional
        </p>
        <div className="flex flex-wrap gap-2">
          {OPCIONES.map((op) => (
            <button
              key={op.value}
              type="button"
              onClick={() =>
                actualizar({
                  evaluado: op.value,
                  tieneRiesgo:
                    op.value === "hallazgo_presente"
                      ? Object.values(value.factores || {}).some((f) => f?.activo)
                      : false,
                })
              }
              className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
                evaluado === op.value
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>

      {evaluado === "hallazgo_presente" && (
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold text-navy-700 dark:text-white">Factores identificados</p>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 underline decoration-brand-300 underline-offset-4 transition hover:text-brand-700"
            >
              <MdEdit className="h-3.5 w-3.5" /> Editar
            </button>
          </div>
          {factoresActivos.length === 0 ? (
            <p className="text-xs italic text-gray-400">Ningún factor seleccionado.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {factoresActivos.map((key) => (
                <span
                  key={key}
                  className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-700"
                >
                  {FACTORES_RIESGO_LABELS[key]}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {evaluado === "sin_hallazgos" && (
        <p className="text-sm text-navy-700 dark:text-white">
          No se identificaron factores de riesgo nutricional.
        </p>
      )}

      {(evaluado === "no_evaluado" || evaluado === "dato_desconocido") && (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {evaluado === "dato_desconocido"
            ? "No se dispone del dato de valoración nutricional."
            : "La valoración nutricional aún no se ha realizado."}
        </p>
      )}

      {/* Guardado dedicado (pedido por la nutricionista) */}
      {onGuardar && (
        <div className="flex items-center justify-end gap-3 pt-1">
          {guardadoOk && (
            <span className="text-xs font-bold text-green-600">✓ Guardado</span>
          )}
          <button
            type="button"
            onClick={manejarGuardado}
            className="rounded-xl bg-brand-500 px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
          >
            Guardar valoración
          </button>
        </div>
      )}

      {/* Modal estilo Medicamento con buscador */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-2xl dark:bg-navy-800">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-brand-200 bg-gradient-to-r from-brand-50 to-brand-100 p-5">
              <h3 className="text-lg font-bold text-brand-700">Seleccionar opciones</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-gray-500 transition hover:bg-white/50 hover:text-brand-600"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Campo para agregar opción no listada */}
            <div className="border-b border-gray-200 bg-lightPrimary p-5">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Especificar opción no listada..."
                  value={customValue}
                  onChange={(e) => setCustomValue(e.target.value)}
                  onKeyPress={(e) => e.key === "Enter" && agregarCustom()}
                  className="flex-1 rounded-xl border border-brand-200 bg-white py-3 pl-4 pr-4 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
                <button
                  onClick={agregarCustom}
                  className="flex-shrink-0 rounded-xl bg-brand-500 px-4 py-3 text-white transition-colors hover:bg-brand-600"
                >
                  <MdAdd className="h-5 w-5" />
                </button>
              </div>
              {customItems.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {customItems.map((val) => (
                    <div
                      key={val}
                      className="flex items-center gap-1 rounded-full bg-brand-100 px-3 py-1 text-sm text-brand-700"
                    >
                      <span>{val}</span>
                      <button
                        onClick={() => removerCustom(val)}
                        className="text-brand-500 hover:text-brand-700"
                      >
                        <MdRemove className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Buscador */}
            <div className="border-b border-gray-200 bg-white p-5">
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  autoFocus
                  className="w-full rounded-xl border border-brand-200 bg-white py-3 pl-10 pr-4 text-sm transition-all focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
                />
              </div>
            </div>

            {/* Lista de factores */}
            <div className="max-h-96 overflow-y-auto bg-white p-3">
              {factoresFiltrados.length === 0 ? (
                <div className="py-8 text-center">
                  <MdSearch className="mx-auto mb-3 h-12 w-12 text-gray-300" />
                  <p className="text-sm text-gray-500">No se encontraron resultados</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {factoresFiltrados.map((key) => {
                    const activo = temp.factores?.[key]?.activo ?? false;
                    const factor = temp.factores?.[key];
                    return (
                      <div key={key}>
                        <button
                          type="button"
                          onClick={() => toggleFactor(key)}
                          className={`w-full rounded-xl border p-4 text-left transition-all ${
                            activo
                              ? "border-brand-300 bg-brand-50"
                              : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2 ${
                                activo ? "border-brand-500 bg-brand-500" : "border-gray-300"
                              }`}
                            >
                              {activo && <div className="h-2 w-2 rounded-full bg-white" />}
                            </div>
                            <p
                              className={`text-sm font-medium ${
                                activo ? "text-brand-700" : "text-navy-700"
                              }`}
                            >
                              {FACTORES_RIESGO_LABELS[key]}
                            </p>
                          </div>
                        </button>
                        {activo && (
                          <div className="ml-7 mt-2 space-y-2 border-l-2 border-brand-200 pl-3">
                            {key === "perdidaPeso" && (
                              <div className="grid grid-cols-2 gap-2">
                                <input type="text" placeholder="Peso habitual" value={factor?.pesoHabitual || ""} onChange={(e) => actualizarDetalle(key, "pesoHabitual", e.target.value)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                                <input type="text" placeholder="Peso actual" value={factor?.pesoActual || ""} onChange={(e) => actualizarDetalle(key, "pesoActual", e.target.value)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                                <input type="text" placeholder="Período" value={factor?.periodo || ""} onChange={(e) => actualizarDetalle(key, "periodo", e.target.value)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                                <input type="text" placeholder="% calculado" value={factor?.porcentaje || ""} onChange={(e) => actualizarDetalle(key, "porcentaje", e.target.value)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                              </div>
                            )}
                            {key === "disminucionIngesta" && (
                              <div className="space-y-2">
                                <input type="text" placeholder="Duración" value={factor?.duracion || ""} onChange={(e) => actualizarDetalle(key, "duracion", e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                                <input type="text" placeholder="Causa" value={factor?.causa || ""} onChange={(e) => actualizarDetalle(key, "causa", e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                              </div>
                            )}
                            {key === "perdidaMuscular" && (
                              <div className="space-y-2">
                                <input type="text" placeholder="Método de evaluación" value={factor?.metodo || ""} onChange={(e) => actualizarDetalle(key, "metodo", e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                                <input type="text" placeholder="Localización" value={factor?.localizacion || ""} onChange={(e) => actualizarDetalle(key, "localizacion", e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                              </div>
                            )}
                            <input type="text" placeholder="Detalles adicionales" value={factor?.detalles || ""} onChange={(e) => actualizarDetalle(key, "detalles", e.target.value)} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 bg-lightPrimary p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 whitespace-nowrap text-sm text-navy-700">
                  {Object.values(temp.factores || {}).filter((f) => f?.activo).length} factor(es) seleccionado(s)
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setIsOpen(false)}
                    className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={guardar}
                    className="rounded-xl bg-brand-500 px-6 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ValoracionNutricionalPanel;
