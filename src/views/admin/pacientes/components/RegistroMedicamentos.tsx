import React, { useState, useMemo } from "react";
import { MdDelete, MdSearch, MdEdit, MdWarning } from "react-icons/md";
import {
  MedicamentoRegistro,
  ViaAdministracion,
  EstadoMedicamento,
  VIA_ADMINISTRACION_LABELS,
  ESTADO_MEDICAMENTO_LABELS,
} from "views/admin/pacientes/types";
import {
  MedicamentoCatalogo,
  buscarMedicamentoCatalogo,
  obtenerMedicamentoCatalogoPorId,
} from "data/medicamentos";
import Modal from "components/Modal";

interface Props {
  value?: MedicamentoRegistro[];
  onChange?: (value: MedicamentoRegistro[]) => void;
  label?: string;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const ESTADOS: EstadoMedicamento[] = [
  "activo", "suspendido", "finalizado", "temporal", "cronico", "por_confirmar",
];

const VIAS: ViaAdministracion[] = ["oral", "topica", "inhalada", "inyectable", "otra"];
const FRECUENCIAS = ["1 vez/día", "2 veces/día", "3 veces/día", "Cada 2 días", "Semanal", "Solo cuando se indique"];
const HORARIOS = ["En ayunas", "Con el desayuno", "Con el almuerzo", "Con la cena", "Antes de dormir", "Entrenamiento"];

const MedicamentoInfo: React.FC<{ catalogoId?: string; principioActivo: string }> = ({
  catalogoId,
  principioActivo,
}) => {
  const catalogo = catalogoId
    ? obtenerMedicamentoCatalogoPorId(catalogoId)
    : buscarMedicamentoCatalogo(principioActivo)[0];
  if (!catalogo) return null;

  const tieneInfo =
    catalogo.consideracionNutricional ||
    (catalogo.interacciones && catalogo.interacciones.length > 0) ||
    (catalogo.precauciones && catalogo.precauciones.length > 0);
  if (!tieneInfo) return null;

  return (
    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-900/10 dark:text-amber-200">
      <p className="mb-1 flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-300">
        <MdWarning className="h-4 w-4" /> Consideraciones nutricionales documentadas
      </p>
      {catalogo.consideracionNutricional && (
        <p className="text-amber-700 dark:text-amber-300">{catalogo.consideracionNutricional}</p>
      )}
      {catalogo.interacciones && catalogo.interacciones.length > 0 && (
        <ul className="mt-1 list-inside list-disc">
          {catalogo.interacciones.map((i, idx) => (
            <li key={idx}>
              <span className="font-medium">{i.nutrienteAlimento}</span>: {i.mecanismo} ({i.relevancia})
              {i.conductaDocumentada && ` — ${i.conductaDocumentada}`}
            </li>
          ))}
        </ul>
      )}
      {catalogo.precauciones && catalogo.precauciones.length > 0 && (
        <p className="mt-1 text-amber-700 dark:text-amber-300">
          Precauciones: {catalogo.precauciones.join("; ")}
        </p>
      )}
      {catalogo.fuente && (
        <p className="mt-1 text-[10px] text-amber-600 dark:text-amber-400">
          Fuente: {catalogo.fuente} {catalogo.fechaRevision && `· revisado ${catalogo.fechaRevision}`}
        </p>
      )}
    </div>
  );
};

const RegistroMedicamentos: React.FC<Props> = ({
  value = [],
  onChange,
  label = "Medicamentos",
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [mostrarBuscador, setMostrarBuscador] = useState(false);
  const [editando, setEditando] = useState<MedicamentoRegistro | null>(null);
  const [avanzado, setAvanzado] = useState(false);

  const resultados = useMemo(() => buscarMedicamentoCatalogo(busqueda), [busqueda]);

  const agregarDesdeCatalogo = (cat: MedicamentoCatalogo) => {
    const nuevo: MedicamentoRegistro = {
      id: generarId(),
      principioActivo: cat.principioActivo,
      marca: cat.nombresComerciales[0] || "",
      via: "oral",
      frecuencia: "",
      horario: "",
      tratamientoContinuo: false,
      motivo: "",
      estado: "activo",
      observaciones: "",
      esCatalogado: true,
      catalogoId: cat.id,
    };
    onChange?.([...value, nuevo]);
    setBusqueda("");
    setMostrarBuscador(false);
  };

  const agregarPendiente = () => {
    if (!busqueda.trim()) return;
    const nuevo: MedicamentoRegistro = {
      id: generarId(),
      principioActivo: busqueda.trim(),
      via: "oral",
      frecuencia: "",
      horario: "",
      tratamientoContinuo: false,
      motivo: "",
      estado: "por_confirmar",
      observaciones: "",
      esCatalogado: false,
      pendienteCatalogacion: true,
    };
    onChange?.([...value, nuevo]);
    setBusqueda("");
    setMostrarBuscador(false);
  };

  const abrirEdicion = (m: MedicamentoRegistro) => {
    setEditando({ ...m });
    setAvanzado(false);
  };

  const cerrarEdicion = () => {
    setEditando(null);
    setAvanzado(false);
  };

  const guardarEdicion = () => {
    if (!editando) return;
    const existe = value.some((m) => m.id === editando.id);
    if (existe) {
      onChange?.(value.map((m) => (m.id === editando.id ? editando : m)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrarEdicion();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((m) => m.id !== id));
  };

  const actualizar = (campo: keyof MedicamentoRegistro, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-navy-700 dark:text-white">{label}</h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditando({
                id: generarId(),
                principioActivo: "",
                via: "oral",
                frecuencia: "",
                horario: "",
                tratamientoContinuo: false,
                motivo: "",
                estado: "activo",
                observaciones: "",
                esCatalogado: false,
              });
              setAvanzado(false);
            }}
            className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            + Agregar
          </button>
          <button
            type="button"
            onClick={() => setMostrarBuscador(true)}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 underline decoration-gray-300 underline-offset-4 transition hover:text-brand-600 hover:decoration-brand-400 dark:text-gray-400"
          >
            <MdSearch className="h-3.5 w-3.5" /> Buscar en catálogo
          </button>
        </div>
      </div>

      {value.length === 0 ? (
        <p className="text-sm italic text-gray-400">No se registraron medicamentos.</p>
      ) : (
        <div className="space-y-2">
          {value.map((m) => (
            <div
              key={m.id}
              className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                    {m.principioActivo}
                    {m.pendienteCatalogacion && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">
                        Pendiente
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    {[m.dosis, m.unidad, m.frecuencia, m.horario, ESTADO_MEDICAMENTO_LABELS[m.estado]].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => abrirEdicion(m)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:hover:bg-navy-800"
                    title="Editar"
                  >
                    <MdEdit className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => eliminar(m.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                    title="Eliminar"
                  >
                    <MdDelete className="h-4 w-4" />
                  </button>
                </div>
              </div>
              {m.esCatalogado && (
                <MedicamentoInfo catalogoId={m.catalogoId} principioActivo={m.principioActivo} />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal de edición */}
      <Modal
        isOpen={!!editando}
        onClose={cerrarEdicion}
        title={editando?.id && value.some((m) => m.id === editando.id) ? "Editar medicamento" : "Agregar medicamento"}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={cerrarEdicion}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarEdicion}
              className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Guardar
            </button>
          </>
        }
      >
        {editando && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Principio activo</label>
              <input
                type="text"
                value={editando.principioActivo}
                onChange={(e) => actualizar("principioActivo", e.target.value)}
                placeholder="Ej: Metformina, Ibuprofeno..."
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Dosis</label>
                <input
                  type="text"
                  value={editando.dosis || ""}
                  onChange={(e) => actualizar("dosis", e.target.value)}
                  placeholder="Ej: 500 mg"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Frecuencia</label>
                <select
                  value={editando.frecuencia}
                  onChange={(e) => actualizar("frecuencia", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  {FRECUENCIAS.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Horario</label>
                <select
                  value={editando.horario}
                  onChange={(e) => actualizar("horario", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  {HORARIOS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Estado</label>
                <select
                  value={editando.estado}
                  onChange={(e) => actualizar("estado", e.target.value as EstadoMedicamento)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  {ESTADOS.map((s) => <option key={s} value={s}>{ESTADO_MEDICAMENTO_LABELS[s]}</option>)}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAvanzado((v) => !v)}
              className="inline-flex items-center gap-1 text-xs text-gray-500 underline decoration-gray-300 underline-offset-4 transition hover:text-brand-600 hover:decoration-brand-400 dark:text-gray-400"
            >
              {avanzado ? "− Menos opciones" : "+ Más opciones"}
            </button>
            {avanzado && (
              <div className="space-y-3 border-t border-gray-100 pt-3 dark:border-gray-700">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Unidad (mg, mcg, etc.)</label>
                    <input
                      type="text"
                      value={editando.unidad || ""}
                      onChange={(e) => actualizar("unidad", e.target.value)}
                      placeholder="Ej: mg"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Vía de administración</label>
                    <select
                      value={editando.via}
                      onChange={(e) => actualizar("via", e.target.value as ViaAdministracion)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    >
                      {VIAS.map((v) => <option key={v} value={v}>{VIA_ADMINISTRACION_LABELS[v]}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fecha inicio</label>
                    <input
                      type="date"
                      value={editando.fechaInicio || ""}
                      onChange={(e) => actualizar("fechaInicio", e.target.value)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-600">Fecha fin</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="date"
                        value={editando.fechaFin || ""}
                        disabled={editando.tratamientoContinuo}
                        onChange={(e) => actualizar("fechaFin", e.target.value)}
                        className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none disabled:bg-gray-100 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      />
                      <label className="flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={editando.tratamientoContinuo}
                          onChange={(e) => actualizar("tratamientoContinuo", e.target.checked)}
                        />
                        Continuo
                      </label>
                    </div>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Motivo / indicación</label>
                  <input
                    type="text"
                    value={editando.motivo}
                    onChange={(e) => actualizar("motivo", e.target.value)}
                    placeholder="Ej: Control de glucemia"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Profesional prescriptor</label>
                  <input
                    type="text"
                    value={editando.prescriptor || ""}
                    onChange={(e) => actualizar("prescriptor", e.target.value)}
                    placeholder="Ej: Dr. García"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Observaciones</label>
                  <input
                    type="text"
                    value={editando.observaciones || ""}
                    onChange={(e) => actualizar("observaciones", e.target.value)}
                    placeholder="Observaciones adicionales"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal de búsqueda en catálogo */}
      <Modal
        isOpen={mostrarBuscador}
        onClose={() => setMostrarBuscador(false)}
        title="Buscar medicamento"
        size="md"
      >
        <div className="space-y-3">
          <div className="relative">
            <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-500" />
            <input
              type="text"
              autoFocus
              placeholder="Escriba principio activo o marca..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full rounded-xl border border-brand-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
            />
          </div>
          <div className="max-h-60 space-y-2 overflow-y-auto">
            {resultados.length === 0 && busqueda.trim().length > 1 && (
              <div className="rounded-lg border border-dashed border-gray-300 p-4 text-center">
                <p className="mb-2 text-sm text-gray-500">No se encontró en el catálogo.</p>
                <button
                  type="button"
                  onClick={agregarPendiente}
                  className="rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-600"
                >
                  Registrar &quot;{busqueda.trim()}&quot; como pendiente
                </button>
              </div>
            )}
            {resultados.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => agregarDesdeCatalogo(cat)}
                className="w-full rounded-xl border border-gray-200 p-3 text-left transition hover:border-brand-300 hover:bg-brand-50 dark:border-white/10 dark:bg-navy-700"
              >
                <p className="text-sm font-bold text-navy-700">{cat.principioActivo}</p>
                <p className="text-xs text-gray-500">{cat.grupoFarmacologico}</p>
                {cat.nombresComerciales.length > 0 && (
                  <p className="text-xs text-gray-400">{cat.nombresComerciales.join(", ")}</p>
                )}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RegistroMedicamentos;
