import React, { useState, useMemo } from "react";
import { MdAdd, MdDelete, MdSearch, MdEdit, MdInfo } from "react-icons/md";
import { SuplementoRegistro } from "views/admin/pacientes/types";
import {
  SuplementoCatalogo,
  buscarSuplementoCatalogo,
  obtenerSuplementoCatalogoPorId,
} from "data/suplementos";
import Modal from "components/Modal";

interface Props {
  value?: SuplementoRegistro[];
  onChange?: (value: SuplementoRegistro[]) => void;
  label?: string;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const FRECUENCIAS = ["1 vez/día", "2 veces/día", "3 veces/día", "Cada 2 días", "Semanal", "Solo cuando se indique"];
const HORARIOS = ["En ayunas", "Con el desayuno", "Con el almuerzo", "Con la cena", "Antes de dormir", "Entrenamiento"];
const DURACIONES = ["1 mes", "3 meses", "6 meses", "1 año", "Indefinido", "Hasta nuevo aviso"];

const RegistroSuplementos: React.FC<Props> = ({
  value = [],
  onChange,
  label = "Suplementos",
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [mostrarBuscador, setMostrarBuscador] = useState(false);
  const [editando, setEditando] = useState<SuplementoRegistro | null>(null);
  const [avanzado, setAvanzado] = useState(false);

  const resultados = useMemo(() => buscarSuplementoCatalogo(busqueda), [busqueda]);

  const agregarDesdeCatalogo = (cat: SuplementoCatalogo) => {
    const nuevoSup: SuplementoRegistro = {
      id: generarId(),
      nombre: cat.nombre,
      marca: cat.marcas?.[0] || "",
      composicion: cat.composicion || "",
      objetivo: cat.objetivo || "",
      indicacion: cat.indicacion || "",
      dosis: "",
      frecuencia: "",
      horario: "",
      duracion: "",
      observaciones: "",
      esCatalogado: true,
      catalogoId: cat.id,
    };
    onChange?.([...value, nuevoSup]);
    setBusqueda("");
    setMostrarBuscador(false);
  };

  const agregarPendiente = () => {
    if (!busqueda.trim()) return;
    onChange?.([
      ...value,
      {
        id: generarId(),
        nombre: busqueda.trim(),
        dosis: "",
        frecuencia: "",
        horario: "",
        duracion: "",
        objetivo: "",
        indicacion: "",
        composicion: "",
        observaciones: "",
        esCatalogado: false,
        pendienteCatalogacion: true,
      },
    ]);
    setBusqueda("");
    setMostrarBuscador(false);
  };

  const abrirNuevo = () => {
    setEditando({
      id: generarId(),
      nombre: "",
      dosis: "",
      frecuencia: "",
      horario: "",
      duracion: "",
      objetivo: "",
      indicacion: "",
      composicion: "",
      observaciones: "",
    });
    setAvanzado(false);
  };

  const abrirEdicion = (s: SuplementoRegistro) => {
    setEditando({ ...s });
    setAvanzado(false);
  };

  const cerrarEdicion = () => {
    setEditando(null);
    setAvanzado(false);
  };

  const guardarEdicion = () => {
    if (!editando || !editando.nombre.trim()) return;
    const existe = value.some((s) => s.id === editando.id);
    if (existe) {
      onChange?.(value.map((s) => (s.id === editando.id ? editando : s)));
    } else {
      onChange?.([...value, editando]);
    }
    cerrarEdicion();
  };

  const eliminar = (id: string) => {
    onChange?.(value.filter((s) => s.id !== id));
  };

  const actualizar = (campo: keyof SuplementoRegistro, valor: any) => {
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold text-navy-700 dark:text-white">{label}</h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={abrirNuevo}
            className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            <MdAdd className="h-4 w-4" /> Agregar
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
        <p className="text-sm italic text-gray-400">No se registraron suplementos.</p>
      ) : (
        <div className="space-y-2">
          {value.map((s) => {
            const catalogo = s.catalogoId ? obtenerSuplementoCatalogoPorId(s.catalogoId) : undefined;
            return (
              <div
                key={s.id}
                className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-navy-700 dark:text-white truncate">
                      {s.nombre}
                      {s.pendienteCatalogacion && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">
                          Pendiente
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {[s.dosis, s.frecuencia, s.horario].filter(Boolean).join(" · ") || "Sin detalles de dosis"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => abrirEdicion(s)}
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
                {catalogo && (
                  <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-2 text-xs text-blue-800 dark:border-blue-500/20 dark:bg-blue-900/10 dark:text-blue-200">
                    <p className="mb-1 flex items-center gap-1 font-semibold">
                      <MdInfo className="h-4 w-4" /> Información del catálogo
                    </p>
                    {catalogo.poblacion && <p className="text-blue-700 dark:text-blue-300">Población: {catalogo.poblacion}</p>}
                    {catalogo.contraindicaciones && catalogo.contraindicaciones.length > 0 && (
                      <p className="text-blue-700 dark:text-blue-300">Contraindicaciones: {catalogo.contraindicaciones.join("; ")}</p>
                    )}
                    {catalogo.precauciones && catalogo.precauciones.length > 0 && (
                      <p className="text-blue-700 dark:text-blue-300">Precauciones: {catalogo.precauciones.join("; ")}</p>
                    )}
                    {catalogo.interacciones && catalogo.interacciones.length > 0 && (
                      <p className="text-blue-700 dark:text-blue-300">Interacciones: {catalogo.interacciones.join("; ")}</p>
                    )}
                    {catalogo.recomendacionesUso && <p className="text-blue-700 dark:text-blue-300">Uso: {catalogo.recomendacionesUso}</p>}
                    {catalogo.fuente && (
                      <p className="mt-1 text-[10px] text-blue-600 dark:text-blue-400">Fuente: {catalogo.fuente} {catalogo.fechaRevision && `· revisado ${catalogo.fechaRevision}`}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de edición */}
      <Modal
        isOpen={!!editando}
        onClose={cerrarEdicion}
        title={editando?.id && value.some((s) => s.id === editando.id) ? "Editar suplemento" : "Agregar suplemento"}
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
              <label className="mb-1 block text-xs font-medium text-gray-600">Nombre del suplemento</label>
              <input
                type="text"
                value={editando.nombre}
                onChange={(e) => actualizar("nombre", e.target.value)}
                placeholder="Ej: Vitamina D3, Omega-3..."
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
                  value={editando.frecuencia || ""}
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
                  value={editando.horario || ""}
                  onChange={(e) => actualizar("horario", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  {HORARIOS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">Duración</label>
                <select
                  value={editando.duracion || ""}
                  onChange={(e) => actualizar("duracion", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Seleccionar</option>
                  {DURACIONES.map((d) => <option key={d} value={d}>{d}</option>)}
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
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Marca / presentación</label>
                  <input
                    type="text"
                    value={editando.marca || ""}
                    onChange={(e) => actualizar("marca", e.target.value)}
                    placeholder="Ej: Nature Made, NOW Foods..."
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Objetivo / indicación</label>
                  <input
                    type="text"
                    value={editando.objetivo || editando.indicacion || ""}
                    onChange={(e) => actualizar("objetivo", e.target.value)}
                    placeholder="Ej: Mejorar densidad ósea"
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Composición</label>
                  <input
                    type="text"
                    value={editando.composicion || ""}
                    onChange={(e) => actualizar("composicion", e.target.value)}
                    placeholder="Ej: Vitamina D3 5000 UI + K2"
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
        title="Buscar suplemento"
        size="md"
      >
        <div className="space-y-3">
          <div className="relative">
            <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-500" />
            <input
              type="text"
              autoFocus
              placeholder="Escriba nombre o composición..."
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
                <p className="text-sm font-bold text-navy-700">{cat.nombre}</p>
                {cat.composicion && <p className="text-xs text-gray-500">{cat.composicion}</p>}
                {cat.objetivo && <p className="text-xs text-gray-400">{cat.objetivo}</p>}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default RegistroSuplementos;
