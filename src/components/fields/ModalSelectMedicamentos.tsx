import React, { useState, useEffect } from "react";
import { MdSearch, MdClose, MdAdd, MdRemove, MdEdit } from "react-icons/md";
import { opcionesCatalogoMedicamentos, CATALOGO_MEDICAMENTOS } from "data/catalogoMedicamentos";
import {
  VIA_ADMINISTRACION_LABELS,
  type MedicamentoRegistro,
  type ViaAdministracion,
} from "views/admin/pacientes/types";

interface ModalSelectMedicamentosProps {
  id: string;
  label?: string;
  extra?: string;
  value?: string;
  onChange?: (value: string) => void;
  multiple?: boolean;
  /** Limita el catálogo a un tipo (medicamento o suplemento). */
  filtroTipo?: "medicamento" | "suplemento";
  /** Registro estructurado por paciente (presentación, dosis referida, etc.). */
  registros?: MedicamentoRegistro[];
  onRegistrosChange?: (registros: MedicamentoRegistro[]) => void;
}

const VIAS: ViaAdministracion[] = ["oral", "topica", "inhalada", "inyectable", "otra"];
const FRECUENCIAS = [
  "1 vez/día", "2 veces/día", "3 veces/día", "Cada 2 días", "Semanal",
  "Solo cuando se indique",
];
const HORARIOS = [
  "En ayunas", "Con el desayuno", "Con el almuerzo", "Con la cena",
  "Antes de dormir", "Entrenamiento",
];

const inputCls =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white";
const labelCls = "mb-1 block text-xs font-medium text-gray-600";

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

function ModalSelectMedicamentos({
  id,
  label,
  extra,
  value = "",
  onChange,
  multiple = true,
  filtroTipo,
  registros = [],
  onRegistrosChange,
}: ModalSelectMedicamentosProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [especifico, setEspecifico] = useState("");
  const [medicamentosSeleccionados, setMedicamentosSeleccionados] = useState<string[]>([]);
  /** Nombre del medicamiento cuyo detalle clínico se está completando. */
  const [editandoNombre, setEditandoNombre] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Partial<MedicamentoRegistro>>({});

  const esSuplemento = filtroTipo === "suplemento";
  const opcionesTodas = opcionesCatalogoMedicamentos();

  useEffect(() => {
    if (value) {
      setMedicamentosSeleccionados(value.split(", ").filter((m) => m.trim()));
    } else {
      setMedicamentosSeleccionados([]);
    }
  }, [value]);

  const q = busqueda.trim().toLowerCase();
  const medicamentosFiltrados = opcionesTodas.filter((o) => {
    // Se limita al tipo del campo; lo ya seleccionado se muestra siempre
    // (así no desaparecen elementos guardados antes de separar los campos).
    const enTipo = !filtroTipo || o.tipo === filtroTipo;
    const seleccionado = medicamentosSeleccionados.some(
      (s) => s.trim().toLowerCase() === o.value.trim().toLowerCase(),
    );
    if (!enTipo && !seleccionado) return false;
    return !q || o.busqueda.includes(q) || o.label.toLowerCase().includes(q);
  });

  const handleSeleccionarMedicamento = (valor: string) => {
    const yaEsta = medicamentosSeleccionados.includes(valor);
    const nuevosMedicamentos = yaEsta
      ? medicamentosSeleccionados.filter((m) => m !== valor)
      : [...medicamentosSeleccionados, valor];
    setMedicamentosSeleccionados(nuevosMedicamentos);
    onChange?.(nuevosMedicamentos.join(", "));
    if (yaEsta && onRegistrosChange) {
      // Al deseleccionar se retira también su registro detallado (sin duplicar).
      onRegistrosChange(
        registros.filter(
          (r) =>
            (r.principioActivo || "").trim().toLowerCase() !== valor.trim().toLowerCase(),
        ),
      );
    }
  };

  const handleEliminarMedicamento = (medicamento: string) => {
    const nuevosMedicamentos = medicamentosSeleccionados.filter((m) => m !== medicamento);
    setMedicamentosSeleccionados(nuevosMedicamentos);
    onChange?.(nuevosMedicamentos.join(", "));
    if (onRegistrosChange) {
      onRegistrosChange(
        registros.filter(
          (r) =>
            (r.principioActivo || "").trim().toLowerCase() !==
            medicamento.trim().toLowerCase(),
        ),
      );
    }
  };

  const handleAgregarEspecifico = () => {
    const texto = especifico.trim();
    if (texto && !medicamentosSeleccionados.includes(texto)) {
      const nuevosMedicamentos = [...medicamentosSeleccionados, texto];
      setMedicamentosSeleccionados(nuevosMedicamentos);
      onChange?.(nuevosMedicamentos.join(", "));
      setEspecifico("");
    }
  };

  const handleOpenModal = () => {
    setIsOpen(true);
    setBusqueda("");
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    setBusqueda("");
    setEspecifico("");
    setEditandoNombre(null);
  };

  // ── Detalle clínico por paciente (R3 del documento) ──────────────────────
  const abrirDetalle = (nombre: string) => {
    const existente = registros.find(
      (r) => (r.principioActivo || "").trim().toLowerCase() === nombre.trim().toLowerCase(),
    );
    setEditandoNombre(nombre);
    setBorrador(
      existente
        ? { ...existente }
        : {
            id: generarId(),
            principioActivo: nombre,
            marca: "",
            presentacion: "",
            dosis: "",
            unidad: "",
            via: "oral",
            frecuencia: "",
            horario: "",
            tratamientoContinuo: false,
            motivo: "",
            estado: "activo",
            esCatalogado: true,
          },
    );
  };

  const guardarDetalle = () => {
    if (!editandoNombre || !onRegistrosChange) return;
    const registro: MedicamentoRegistro = {
      ...(borrador as MedicamentoRegistro),
      id: borrador.id || generarId(),
      principioActivo: editandoNombre,
      via: (borrador.via as ViaAdministracion) || "oral",
      frecuencia: borrador.frecuencia || "",
      horario: borrador.horario || "",
      tratamientoContinuo: !!borrador.tratamientoContinuo,
      motivo: borrador.motivo || "",
      estado: (borrador.estado as MedicamentoRegistro["estado"]) || "activo",
      esCatalogado: true,
    };
    const existe = registros.some(
      (r) => (r.principioActivo || "").trim().toLowerCase() === editandoNombre.trim().toLowerCase(),
    );
    onRegistrosChange(
      existe
        ? registros.map((r) =>
            (r.principioActivo || "").trim().toLowerCase() ===
            editandoNombre.trim().toLowerCase()
              ? registro
              : r,
          )
        : [...registros, registro],
    );
    setEditandoNombre(null);
  };

  const registroDe = (nombre: string) =>
    registros.find(
      (r) => (r.principioActivo || "").trim().toLowerCase() === nombre.trim().toLowerCase(),
    );

  const itemEditando = editandoNombre
    ? CATALOGO_MEDICAMENTOS.find(
        (i) =>
          i.nombre.trim().toLowerCase() === editandoNombre.trim().toLowerCase(),
      )
    : undefined;
  const presentacionesSugeridas = itemEditando?.presentaciones || [];

  return (
    <div className={`${extra || ""}`}>
      {label && (
        <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
          {label}
        </label>
      )}

      {/* Input que abre el modal */}
      <div
        onClick={handleOpenModal}
        className="mt-2 flex h-12 w-full items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white bg-white dark:bg-navy-900 cursor-pointer hover:border-brand-500 transition-colors"
      >
        <span className={medicamentosSeleccionados.length > 0 ? "text-navy-700 dark:text-white" : "text-gray-400"}>
          {medicamentosSeleccionados.length > 0
            ? `${medicamentosSeleccionados.length} ${esSuplemento ? "suplemento(s) seleccionado(s)" : "medicamento(s) seleccionado(s)"}`
            : esSuplemento
              ? "Seleccionar suplementos..."
              : "Seleccionar medicamentos..."}
        </span>
      </div>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-hidden rounded-3xl bg-white shadow-2xl border border-gray-100 flex flex-col">
            {/* Header del modal */}
            <div className="flex items-center justify-between p-5 bg-gradient-to-r from-brand-50 to-brand-100 border-b border-brand-200 flex-shrink-0">
              <h3 className="text-lg font-bold text-brand-700">
                {esSuplemento ? "Seleccionar Suplementos" : "Seleccionar Medicamentos"}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-brand-600 hover:bg-white/50 rounded-full p-2 transition-all"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Contenido del modal */}
            <div className="flex-1 overflow-y-auto max-h-[60vh]">
              {/* Campo específico */}
              <div className="p-5 bg-lightPrimary border-b border-gray-200">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder={
                        esSuplemento
                          ? "Especificar suplemento no listado..."
                          : "Especificar medicamento no listado..."
                      }
                      value={especifico}
                      onChange={(e) => setEspecifico(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAgregarEspecifico()}
                      className="w-full pl-4 pr-4 py-3 rounded-xl border border-brand-200 bg-white text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 transition-all"
                    />
                  </div>
                  <button
                    onClick={handleAgregarEspecifico}
                    className="px-4 py-3 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors"
                  >
                    <MdAdd className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Buscador */}
              <div className="p-5 bg-white border-b border-gray-200">
                <div className="relative">
                  <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                  <input
                    type="text"
                    placeholder={
                      esSuplemento
                        ? "Buscar por nombre o marca..."
                        : "Buscar por nombre, principio activo o marca..."
                    }
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-brand-200 bg-white text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 transition-all"
                    autoFocus
                  />
                </div>
              </div>

              {/* Lista de medicamentos seleccionados */}
              {medicamentosSeleccionados.length > 0 && (
                <div className="p-5 bg-gray-50 border-b border-gray-200">
                  <h4 className="text-sm font-bold text-navy-700 mb-3">
                    {esSuplemento ? "Suplementos seleccionados:" : "Medicamentos seleccionados:"}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {medicamentosSeleccionados.map((medicamento) => (
                      <div key={medicamento} className="flex items-center gap-1 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm">
                        <span>{medicamento}</span>
                        {onRegistrosChange && (
                          <button
                            onClick={() => abrirDetalle(medicamento)}
                            title={
                              registroDe(medicamento)
                                ? "Editar presentación, dosis referida, frecuencia y horario"
                                : "Completar presentación, dosis referida, frecuencia y horario"
                            }
                            className="text-brand-500 hover:text-brand-700"
                          >
                            <MdEdit className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleEliminarMedicamento(medicamento)}
                          className="text-brand-500 hover:text-brand-700"
                        >
                          <MdRemove className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                  {registros.length > 0 && (
                    <p className="mt-2 text-xs text-gray-500">
                      {registros.length} registro(s) con detalle clínico guardado.
                    </p>
                  )}
                </div>
              )}

              {/* Panel de detalle por paciente */}
              {editandoNombre && onRegistrosChange && (
                <div className="p-5 border-b border-gray-200 bg-white">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-navy-700">{editandoNombre}</h4>
                    <button
                      onClick={() => setEditandoNombre(null)}
                      className="text-xs text-gray-500 underline"
                    >
                      Cerrar
                    </button>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className={labelCls}>Presentación / concentración</label>
                      <input
                        type="text"
                        value={borrador.presentacion || ""}
                        onChange={(e) => setBorrador((p) => ({ ...p, presentacion: e.target.value }))}
                        placeholder="Ej: 500 mg, U-100, 50/500 mg"
                        className={inputCls}
                      />
                      {presentacionesSugeridas.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {presentacionesSugeridas.map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setBorrador((prev) => ({ ...prev, presentacion: p }))}
                              className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-xs text-gray-600 transition hover:border-brand-400 hover:text-brand-600"
                            >
                              {p}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Dosis referida</label>
                        <input
                          type="text"
                          value={borrador.dosis || ""}
                          onChange={(e) => setBorrador((p) => ({ ...p, dosis: e.target.value }))}
                          placeholder="La que refiere el paciente"
                          className={inputCls}
                        />
                        <p className="mt-1 text-[11px] text-gray-400">
                          Dato referido, no se infiere de la presentación.
                        </p>
                      </div>
                      <div>
                        <label className={labelCls}>Unidad</label>
                        <input
                          type="text"
                          value={borrador.unidad || ""}
                          onChange={(e) => setBorrador((p) => ({ ...p, unidad: e.target.value }))}
                          placeholder="Ej: mg"
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={labelCls}>Frecuencia</label>
                        <select
                          value={borrador.frecuencia || ""}
                          onChange={(e) => setBorrador((p) => ({ ...p, frecuencia: e.target.value }))}
                          className={inputCls}
                        >
                          <option value="">Seleccionar</option>
                          {FRECUENCIAS.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Horario</label>
                        <select
                          value={borrador.horario || ""}
                          onChange={(e) => setBorrador((p) => ({ ...p, horario: e.target.value }))}
                          className={inputCls}
                        >
                          <option value="">Seleccionar</option>
                          {HORARIOS.map((h) => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Vía</label>
                      <select
                        value={borrador.via || "oral"}
                        onChange={(e) =>
                          setBorrador((p) => ({ ...p, via: e.target.value as ViaAdministracion }))
                        }
                        className={inputCls}
                      >
                        {VIAS.map((v) => (
                          <option key={v} value={v}>
                            {VIA_ADMINISTRACION_LABELS[v]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={guardarDetalle}
                        className="flex-1 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
                      >
                        Guardar detalle
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditandoNombre(null)}
                        className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Lista de opciones */}
              <div className="max-h-96 overflow-y-auto p-3 bg-white">
                {medicamentosFiltrados.length === 0 ? (
                  <div className="text-center py-8">
                    <MdSearch className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p className="text-gray-500 text-sm">
                      {esSuplemento
                        ? "No se encontraron suplementos"
                        : "No se encontraron medicamentos"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {medicamentosFiltrados.map((medicamento) => (
                      <button
                        key={medicamento.value}
                        onClick={() => handleSeleccionarMedicamento(medicamento.value)}
                        className={`w-full text-left p-4 rounded-xl border transition-all group ${
                          medicamentosSeleccionados.includes(medicamento.value)
                            ? 'bg-brand-50 border-brand-300'
                            : 'hover:bg-brand-50 hover:border-brand-300 border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            medicamentosSeleccionados.includes(medicamento.value)
                              ? 'bg-brand-500 border-brand-500'
                              : 'border-gray-300'
                          }`}>
                            {medicamentosSeleccionados.includes(medicamento.value) && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-brand-700">
                              {medicamento.label}
                            </p>
                            {medicamento.detalle && (
                              <p className="text-xs text-gray-500 truncate">
                                {medicamento.detalle}
                              </p>
                            )}
                          </div>
                          {/* Verificación desactivada a pedido:
                          {medicamento.verificado === false && (
                            <span className="flex-shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                              Por verificar
                            </span>
                          )}
                          */}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer para selección múltiple */}
            {multiple && (
              <div className="p-5 bg-lightPrimary border-t border-gray-200 flex-shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-navy-700 whitespace-nowrap min-w-0">
                    {medicamentosSeleccionados.length}{" "}
                    {esSuplemento ? "suplemento(s) seleccionado(s)" : "medicamento(s) seleccionado(s)"}
                  </span>
                  <button
                    onClick={handleCloseModal}
                    className="px-6 py-2 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors text-sm font-medium whitespace-nowrap flex-shrink-0"
                  >
                    OK
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ModalSelectMedicamentos;
