import React, { useEffect, useMemo, useRef, useState } from "react";
import { MdAdd, MdDelete, MdEdit, MdSave, MdSearch } from "react-icons/md";
import {
  ExamenBioquimico,
  ExamenesBioquimicosState,
  FichaExamenGeneral,
  GrupoExamenesHistorial,
} from "views/admin/pacientes/types";
import Modal from "components/Modal";
import {
  TIPOS_MUESTRA,
  buscarParametrosGlobal,
  buscarPerfiles,
  clasificarResultado,
  obtenerPerfil,
  permiteClasificacionAutomatica,
  type ParametroCatalogo,
} from "data/catalogoExamenes";

interface Props {
  disponibilidad?: "si" | "no" | "pendientes" | "no_dispone";
  examenes?: ExamenBioquimico[];
  historial?: GrupoExamenesHistorial[];
  ficha?: FichaExamenGeneral;
  onChange?: (payload: Partial<ExamenesBioquimicosState>) => void;
}

const generarId = () =>
  Date.now().toString() + Math.random().toString(36).slice(2, 8);

const hoy = () => new Date().toISOString().split("T")[0];

const INTERPRETACION_OPCIONES: { value: string; label: string }[] = [
  { value: "", label: "—" },
  { value: "normal", label: "Normal" },
  { value: "alto", label: "Alto" },
  { value: "bajo", label: "Bajo" },
  { value: "revision", label: "Revisión profesional" },
];

const etiquetaInterpretacion = (valor?: string): string => {
  if (!valor) return "";
  const op = INTERPRETACION_OPCIONES.find((o) => o.value === valor.toLowerCase());
  return op ? op.label : valor;
};

const valorInterpretacion = (texto: string): string => {
  const t = texto.trim();
  const op = INTERPRETACION_OPCIONES.find((o) => o.value === t.toLowerCase());
  return op ? op.value : t;
};

const claseBadge = (interp?: string): string => {
  if (!interp) return "bg-gray-100 text-gray-500";
  if (interp === "normal") return "bg-green-100 text-green-700";
  if (interp === "alto" || interp === "bajo") return "bg-red-100 text-red-700";
  return "bg-amber-100 text-amber-700";
};

const fichaVacia = (perfilId?: string): FichaExamenGeneral => ({
  perfilId: perfilId || "",
  fecha: hoy(),
  laboratorio: "",
  muestra: "",
  observaciones: "",
});

/** Convierte un parámetro del catálogo en una fila de resultado. */
const filaDesdeCatalogo = (pfId: string, x: ParametroCatalogo): ExamenBioquimico => ({
  id: generarId(),
  clave: x.clave,
  perfilId: pfId,
  parametro: x.parametro,
  resultado: "",
  unidad: x.unidad,
  referencia: x.referencia,
  tipoDato: x.tipoDato,
  notas: x.notas,
  interpretacion: "",
  interpManual: false,
  fecha: hoy(),
});

const ExamenBioquimicoPanel: React.FC<Props> = ({
  disponibilidad = "no",
  examenes = [],
  historial = [],
  ficha,
  onChange,
}) => {
  const [busquedaPerfil, setBusquedaPerfil] = useState("");
  const [abiertoPerfil, setAbiertoPerfil] = useState(false);
  const [busquedaLibre, setBusquedaLibre] = useState("");
  const [abiertoLibre, setAbiertoLibre] = useState(false);
  const [abiertoDetalle, setAbiertoDetalle] = useState(false);
  const [editando, setEditando] = useState<ExamenBioquimico | null>(null);
  const [expandido, setExpandido] = useState<string | null>(null);
  /** Ficha que se está editando (id que tenía en el historial). */
  const [editandoFichaId, setEditandoFichaId] = useState<string | null>(null);
  /** Copia de la ficha en edición, para restaurarla si se descarta. */
  const [fichaOriginal, setFichaOriginal] = useState<{
    grupo: GrupoExamenesHistorial;
    indice: number;
  } | null>(null);
  const [aviso, setAviso] = useState("");

  /** Contenedores de los desplegables, para cerrarlos al hacer clic fuera. */
  const refPerfil = useRef<HTMLDivElement>(null);
  const refLibre = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const alClicarFuera = (ev: MouseEvent) => {
      const destino = ev.target as Node;
      if (refPerfil.current && !refPerfil.current.contains(destino)) {
        setAbiertoPerfil(false);
      }
      if (refLibre.current && !refLibre.current.contains(destino)) {
        setAbiertoLibre(false);
      }
    };
    const alEsc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        setAbiertoPerfil(false);
        setAbiertoLibre(false);
      }
    };
    document.addEventListener("mousedown", alClicarFuera);
    document.addEventListener("keydown", alEsc);
    return () => {
      document.removeEventListener("mousedown", alClicarFuera);
      document.removeEventListener("keydown", alEsc);
    };
  }, []);

  const fichaActual: FichaExamenGeneral = ficha || fichaVacia();
  const perfil = obtenerPerfil(fichaActual.perfilId);

  const actualizar = (payload: Partial<ExamenesBioquimicosState>) =>
    onChange?.(payload);

  const setFicha = (patch: Partial<FichaExamenGeneral>) =>
    actualizar({ ficha: { ...fichaActual, ...patch } });

  const resultadosCargados = examenes.filter(
    (e) => (e.resultado || "").trim() !== "",
  ).length;

  const perfilesFiltrados = useMemo(
    () => buscarPerfiles(busquedaPerfil),
    [busquedaPerfil],
  );
  const libresFiltrados = useMemo(
    () => buscarParametrosGlobal(busquedaLibre),
    [busquedaLibre],
  );

  // ── Selección de perfil: carga la plantilla completa ──
  const seleccionarPerfil = (id: string) => {
    const pf = obtenerPerfil(id);
    if (!pf) return;
    const hayResultados = examenes.some(
      (e) => (e.resultado || "").trim() !== "",
    );
    if (
      hayResultados &&
      fichaActual.perfilId !== id &&
      !window.confirm(
        `Ya hay resultados cargados del perfil «${obtenerPerfil(fichaActual.perfilId)?.nombre || "anterior"}». ¿Reemplazarlos por la plantilla de «${pf.nombre}»?`,
      )
    ) {
      setAbiertoPerfil(false);
      return;
    }
    setAbiertoPerfil(false);
    setBusquedaPerfil("");
    actualizar({
      examenes: pf.parametros.map((x) => filaDesdeCatalogo(pf.id, x)),
      ficha: {
        ...fichaActual,
        perfilId: id,
        perfilNombre: pf.nombre,
        fecha: fichaActual.fecha || hoy(),
      },
    });
  };

  // ── Edición de resultados ──
  const cambiarResultado = (id: string, valor: string) => {
    const fila = examenes.find((e) => e.id === id);
    if (!fila) return;
    let interpretacion: ExamenBioquimico["interpretacion"] =
      fila.interpretacion || "";
    if (!fila.interpManual) {
      const auto = clasificarResultado(fila.referencia || "", valor);
      // Solo pisa la clasificación si el catálogo permite automática.
      if (auto) interpretacion = auto;
      else if (interpretacion && interpretacion !== "revision") interpretacion = "";
    }
    actualizar({
      examenes: examenes.map((e) =>
        e.id === id ? { ...e, resultado: valor, interpretacion } : e,
      ),
    });
  };

  const cambiarInterpretacion = (id: string, valor: string) => {
    actualizar({
      examenes: examenes.map((e) =>
        e.id === id
          ? { ...e, interpretacion: valor as ExamenBioquimico["interpretacion"], interpManual: true }
          : e,
      ),
    });
  };

  const eliminarFila = (id: string) =>
    actualizar({ examenes: examenes.filter((e) => e.id !== id) });

  // ── Parámetro fuera de la plantilla (búsqueda global en el catálogo) ──
  const agregarLibre = (pfId: string, x: ParametroCatalogo) => {
    actualizar({ examenes: [...examenes, filaDesdeCatalogo(pfId, x)] });
    setBusquedaLibre("");
    setAbiertoLibre(false);
  };

  const agregarFilaBlanca = () => {
    actualizar({
      examenes: [
        ...examenes,
        {
          id: generarId(),
          parametro: "",
          resultado: "",
          unidad: "",
          referencia: "",
          interpretacion: "",
          fecha: fichaActual.fecha || hoy(),
        },
      ],
    });
  };

  // ── Guardar la ficha completa en el historial ──
  const guardarFicha = () => {
    if (examenes.length === 0) {
      setAviso("Selecciona primero un tipo de examen (perfil).");
      return;
    }
    if (resultadosCargados === 0) {
      setAviso("Ingresa al menos un resultado antes de guardar la ficha.");
      return;
    }
    const filas = examenes
      .filter((e) => (e.parametro || "").trim() !== "")
      .map((e) => ({
        ...e,
        fecha: fichaActual.fecha || hoy(),
        laboratorio: fichaActual.laboratorio || e.laboratorio,
      }));
    const grupo: GrupoExamenesHistorial = {
      // Al editar se conserva el mismo id para reemplazarla en su lugar.
      id: editandoFichaId || generarId(),
      fecha: fichaActual.fecha || hoy(),
      examenes: filas,
      perfilId: perfil?.id || fichaActual.perfilId,
      perfilNombre: perfil?.nombre || fichaActual.perfilNombre,
      laboratorio: fichaActual.laboratorio,
      muestra: fichaActual.muestra,
      observaciones: fichaActual.observaciones,
    };
    // Si se estaba editando, se reinserta en su posición original.
    let lista: GrupoExamenesHistorial[];
    if (editandoFichaId) {
      const idx = historial.findIndex((h) => h.id === editandoFichaId);
      if (idx >= 0) {
        lista = historial.map((h, i) => (i === idx ? grupo : h));
      } else {
        lista = [...historial];
        const pos = Math.min(
          fichaOriginal ? fichaOriginal.indice : lista.length,
          lista.length,
        );
        lista.splice(pos, 0, grupo);
      }
    } else {
      lista = [...historial, grupo];
    }
    actualizar({
      historial: lista,
      examenes: [],
      ficha: fichaVacia(),
    });
    setEditandoFichaId(null);
    setFichaOriginal(null);
    setExpandido(null);
    setAviso("");
  };

  /** Carga una ficha guardada de vuelta al borrador para modificarla. */
  const editarFicha = (h: GrupoExamenesHistorial, indice: number) => {
    if (
      examenes.length > 0 &&
      !window.confirm(
        "Hay resultados sin guardar en el borrador. ¿Reemplazarlos por la ficha seleccionada?",
      )
    ) {
      return;
    }
    actualizar({
      examenes: (h.examenes || []).map((e) => ({ ...e })),
      ficha: {
        perfilId: h.perfilId,
        perfilNombre: h.perfilNombre,
        fecha: h.fecha || hoy(),
        laboratorio: h.laboratorio || "",
        muestra: h.muestra || "",
        observaciones: h.observaciones || "",
      },
      historial: historial.filter((x) => x.id !== h.id),
    });
    setEditandoFichaId(h.id);
    setFichaOriginal({ grupo: h, indice });
    setExpandido(null);
    setAviso("");
  };

  const descartarFicha = () => {
    if (
      examenes.length > 0 &&
      !window.confirm("¿Descartar los resultados cargados sin guardarlos?")
    )
      return;
    // Si se estaba editando una ficha guardada, se restaura tal cual estaba.
    if (editandoFichaId && fichaOriginal) {
      const lista = [...historial];
      const idx = Math.min(fichaOriginal.indice, lista.length);
      lista.splice(idx, 0, fichaOriginal.grupo);
      actualizar({ examenes: [], ficha: fichaVacia(), historial: lista });
      setEditandoFichaId(null);
      setFichaOriginal(null);
      setAviso("");
      return;
    }
    actualizar({ examenes: [], ficha: fichaVacia() });
    setAviso("");
  };

  // ── Detalle (modal) por parámetro ──
  const abrirDetalle = (e: ExamenBioquimico) => {
    setEditando({ ...e });
    setAbiertoDetalle(true);
  };

  const cerrarDetalle = () => {
    setAbiertoDetalle(false);
    setEditando(null);
  };

  const guardarDetalle = () => {
    if (!editando) return;
    if (!(editando.parametro || "").trim()) return;
    actualizar({
      examenes: examenes.map((e) => (e.id === editando.id ? editando : e)),
    });
    cerrarDetalle();
  };

  const actualizarDetalle = (campo: keyof ExamenBioquimico, valor: any) =>
    setEditando((prev) => (prev ? { ...prev, [campo]: valor } : prev));

  const handleArchivo = (file: File | undefined) => {
    if (!file || !editando) return;
    const reader = new FileReader();
    reader.onload = () =>
      setEditando((prev) =>
        prev
          ? { ...prev, archivo: reader.result as string, archivoNombre: file.name }
          : prev,
      );
    reader.readAsDataURL(file);
  };

  const esNumericos = (tipo?: string) =>
    !!tipo && tipo.toLowerCase().includes("num");

  return (
    <div className="space-y-4">
      {/* ── Disponibilidad ── */}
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
          {/* ── 1. Selector de tipo de examen (perfil) ── */}
          <div ref={refPerfil} className="relative">
            <label className="mb-1 block text-xs font-semibold uppercase text-gray-500">
              Tipo de examen (perfil)
            </label>
            <div className="relative">
              <MdSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                autoComplete="off"
                value={abiertoPerfil ? busquedaPerfil : perfil?.nombre || ""}
                placeholder="Buscar perfil: hematología, renal, glucémico, lipídico…"
                onChange={(e) => {
                  setBusquedaPerfil(e.target.value);
                  setAbiertoPerfil(true);
                }}
                onFocus={() => {
                  setBusquedaPerfil("");
                  setAbiertoPerfil(true);
                }}
                className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-9 pr-3 text-sm font-semibold text-navy-700 outline-none transition focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            {abiertoPerfil && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-navy-800">
                {perfilesFiltrados.length === 0 && (
                  <p className="px-3 py-2 text-sm text-gray-400">
                    Sin coincidencias.
                  </p>
                )}
                {perfilesFiltrados.map((pf) => (
                  <button
                    key={pf.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => seleccionarPerfil(pf.id)}
                    className={`block w-full rounded-lg px-3 py-2 text-left transition ${
                      fichaActual.perfilId === pf.id
                        ? "bg-brand-100 dark:bg-brand-900/30"
                        : "hover:bg-brand-50 dark:hover:bg-navy-700"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
                        {pf.id}
                      </span>
                      <span className="text-sm font-bold text-navy-700 dark:text-white">
                        {pf.nombre}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-gray-500">
                      {pf.categoria} · {pf.parametros.length} parámetro(s)
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {perfil && (
            <p className="rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-700 dark:bg-brand-900/20 dark:text-brand-300">
              <strong>{perfil.nombre}</strong> — {perfil.descripcion}
            </p>
          )}

          {/* ── 2. Datos generales ── */}
          {perfil && (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800">
              <p className="mb-2 text-xs font-bold uppercase text-gray-500">
                Datos generales
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-gray-600">
                    Fecha del examen
                  </label>
                  <input
                    type="date"
                    value={fichaActual.fecha || ""}
                    onChange={(e) => setFicha({ fecha: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-gray-600">
                    Laboratorio
                  </label>
                  <input
                    type="text"
                    value={fichaActual.laboratorio || ""}
                    placeholder="Nombre del laboratorio"
                    onChange={(e) => setFicha({ laboratorio: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-gray-600">
                    Tipo de muestra
                  </label>
                  <input
                    type="text"
                    list="muestras-examen"
                    value={fichaActual.muestra || ""}
                    placeholder="Cuando aplique"
                    onChange={(e) => setFicha({ muestra: e.target.value })}
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                  <datalist id="muestras-examen">
                    {TIPOS_MUESTRA.map((m) => (
                      <option key={m} value={m} />
                    ))}
                  </datalist>
                </div>
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-[11px] font-medium text-gray-600">
                    Observaciones
                  </label>
                  <input
                    type="text"
                    value={fichaActual.observaciones || ""}
                    placeholder="Notas del examen (opcional)"
                    onChange={(e) =>
                      setFicha({ observaciones: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── 3. Tabla de resultados ── */}
          {examenes.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/10">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-gray-100 text-left text-[11px] uppercase text-gray-600 dark:bg-navy-700 dark:text-gray-300">
                  <tr>
                    <th className="px-3 py-2">Parámetro</th>
                    <th className="px-2 py-2">Unidad</th>
                    <th className="px-2 py-2">Referencia</th>
                    <th className="px-2 py-2">Resultado</th>
                    <th className="px-2 py-2">Interpretación</th>
                    <th className="px-2 py-2 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {examenes.map((e) => {
                    const auto = permiteClasificacionAutomatica(
                      e.referencia || "",
                    );
                    return (
                      <tr
                        key={e.id}
                        className="border-t border-gray-100 align-top dark:border-white/5"
                      >
                        <td className="px-3 py-2">
                          <span className="block font-semibold text-navy-700 dark:text-white">
                            {e.parametro || "(sin nombre)"}
                          </span>
                          {e.tipoDato && (
                            <span className="text-[10px] text-gray-400">
                              {e.tipoDato}
                              {e.notas ? ` · ${e.notas}` : ""}
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2 text-xs text-gray-600 dark:text-gray-300">
                          {e.unidad || "—"}
                        </td>
                        <td className="max-w-[13rem] px-2 py-2 text-xs text-gray-500 dark:text-gray-400">
                          {e.referencia || "—"}
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="text"
                            inputMode={esNumericos(e.tipoDato) ? "decimal" : "text"}
                            value={e.resultado || ""}
                            placeholder="—"
                            onChange={(ev) =>
                              cambiarResultado(e.id, ev.target.value)
                            }
                            className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <select
                            value={e.interpretacion || ""}
                            onChange={(ev) =>
                              cambiarInterpretacion(e.id, ev.target.value)
                            }
                            title={
                              auto
                                ? "Clasificación sugerida según el rango del catálogo"
                                : "Sin criterio automático: clasifica manualmente"
                            }
                            className="flex h-10 w-full cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white p-2.5 text-sm outline-none dark:border-white/10 dark:bg-navy-900 dark:text-white"
                          >
                            {INTERPRETACION_OPCIONES.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                          {!auto && (e.resultado || "").trim() !== "" && (
                            <span className="mt-1 block text-[10px] text-gray-400">
                              sin criterio automático
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-2">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => abrirDetalle(e)}
                              title="Detalle, adjunto y notas"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-navy-700"
                            >
                              <MdEdit className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => eliminarFila(e.id)}
                              title="Quitar parámetro"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                            >
                              <MdDelete className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {examenes.length > 0 && (
            <p className="text-[11px] text-gray-400">
              Los valores de referencia son orientativos para adultos: debe
              configurarse según laboratorio, método, edad, sexo y población. Un
              parámetro sin resultado permanece vacío (no se infiere).
            </p>
          )}

          {/* ── 4. Agregar parámetro fuera de la plantilla (solo con examen seleccionado) ── */}
          {perfil && (
          <div ref={refLibre} className="relative">
            <p className="mb-1 text-xs font-semibold text-gray-500">
              ¿Falta un parámetro? Búscalo en el catálogo
            </p>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <MdSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  autoComplete="off"
                  value={busquedaLibre}
                  placeholder="Ej.: ferritina, HbA1c, vitamina D…"
                  onChange={(e) => {
                    setBusquedaLibre(e.target.value);
                    setAbiertoLibre(true);
                  }}
                  onFocus={() => setAbiertoLibre(true)}
                  className="w-full rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
                {abiertoLibre && busquedaLibre.trim() !== "" && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1 shadow-xl dark:border-white/10 dark:bg-navy-800">
                    {libresFiltrados.length === 0 && (
                      <p className="px-3 py-2 text-sm text-gray-400">
                        Sin coincidencias.
                      </p>
                    )}
                    {libresFiltrados.map(({ perfil: pf, parametro: x }) => (
                      <button
                        key={`${pf.id}-${x.clave}`}
                        type="button"
                        onMouseDown={(ev) => ev.preventDefault()}
                        onClick={() => agregarLibre(pf.id, x)}
                        className="block w-full rounded-lg px-3 py-2 text-left transition hover:bg-brand-50 dark:hover:bg-navy-700"
                      >
                        <span className="text-sm font-bold text-navy-700 dark:text-white">
                          {x.parametro}
                        </span>
                        <span className="ml-2 text-[10px] font-bold text-brand-600">
                          {pf.id}
                        </span>
                        <span className="block text-[11px] text-gray-500">
                          {x.unidad} · {x.referencia}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={agregarFilaBlanca}
                className="flex items-center gap-1 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-navy-700 transition hover:border-brand-500 hover:text-brand-600 dark:border-white/10 dark:text-white"
              >
                <MdAdd className="h-4 w-4" /> En blanco
              </button>
            </div>
          </div>
          )}

          {/* ── 5. Guardar ficha ── */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={guardarFicha}
              disabled={examenes.length === 0 || resultadosCargados === 0}
              className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <MdSave className="h-4 w-4" />
              {editandoFichaId ? "Guardar cambios" : "Guardar ficha de examen"}
            </button>
            {examenes.length > 0 && (
              <button
                type="button"
                onClick={descartarFicha}
                className="rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
              >
                Descartar
              </button>
            )}
            <span className="text-xs text-gray-500">
              {resultadosCargados} / {examenes.length} parámetro(s) con resultado
            </span>
          </div>
          {aviso && <p className="text-xs font-semibold text-amber-600">{aviso}</p>}

          {/* ── 6. Historial: por defecto solo el nombre; detalles al pedirlos ── */}
          {historial.length > 0 && (
            <div className="rounded-xl border border-gray-200 dark:border-white/10">
              <p className="border-b border-gray-200 bg-gray-100 px-3 py-2 text-xs font-bold uppercase text-gray-600 dark:border-white/10 dark:bg-navy-700 dark:text-gray-300">
                Historial de exámenes ({historial.length})
              </p>
              <ul className="divide-y divide-gray-100 dark:divide-white/5">
                {historial.map((h, indice) => {
                  const conResultado = (h.examenes || []).filter(
                    (x) => (x.resultado || "").trim() !== "",
                  ).length;
                  const abierto = expandido === h.id;
                  return (
                    <li key={h.id} className="px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-navy-700 dark:text-white">
                            {h.perfilNombre || "Examen de laboratorio"}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {h.fecha}
                            {h.laboratorio ? ` · ${h.laboratorio}` : ""}
                            {` · ${conResultado}/${h.examenes.length} con resultado`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setExpandido(abierto ? null : h.id)}
                            className="rounded-lg bg-brand-50 px-3 py-1.5 text-[11px] font-bold text-brand-700 transition hover:bg-brand-100 dark:bg-brand-900/30 dark:text-brand-300"
                          >
                            {abierto ? "Ocultar detalles" : "Ver detalles"}
                          </button>
                          <button
                            type="button"
                            onClick={() => editarFicha(h, indice)}
                            className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-[11px] font-bold text-gray-600 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                          >
                            <MdEdit className="h-3.5 w-3.5" /> Editar
                          </button>
                        </div>
                      </div>
                      {abierto && (
                        <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800">
                          <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600 dark:text-gray-300">
                            <span>
                              <strong>Fecha:</strong> {h.fecha}
                            </span>
                            <span>
                              <strong>Perfil:</strong> {h.perfilNombre || "—"}
                            </span>
                            <span>
                              <strong>Laboratorio:</strong>{" "}
                              {h.laboratorio || "—"}
                            </span>
                            <span>
                              <strong>Muestra:</strong> {h.muestra || "—"}
                            </span>
                            <span>
                              <strong>Resultados:</strong> {conResultado}/
                              {h.examenes.length}
                            </span>
                          </div>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-xs">
                                    <thead className="text-left uppercase text-gray-400">
                                      <tr>
                                        <th className="px-2 py-1">Parámetro</th>
                                        <th className="px-2 py-1">Resultado</th>
                                        <th className="px-2 py-1">Unidad</th>
                                        <th className="px-2 py-1">Referencia</th>
                                        <th className="px-2 py-1">Interpretación</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {(h.examenes || []).map((x) => (
                                        <tr
                                          key={x.id}
                                          className="border-t border-gray-100 dark:border-white/5"
                                        >
                                          <td className="px-2 py-1 font-semibold text-navy-700 dark:text-white">
                                            {x.parametro}
                                          </td>
                                          <td className="px-2 py-1 font-bold text-navy-700 dark:text-white">
                                            {x.resultado || (
                                              <span className="font-normal text-gray-400">
                                                sin resultado
                                              </span>
                                            )}
                                          </td>
                                          <td className="px-2 py-1 text-gray-500">
                                            {x.unidad || "—"}
                                          </td>
                                          <td className="px-2 py-1 text-gray-500">
                                            {x.referencia || "—"}
                                          </td>
                                          <td className="px-2 py-1">
                                            <span
                                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${claseBadge(
                                                x.interpretacion,
                                              )}`}
                                            >
                                              {x.interpretacion
                                                ? etiquetaInterpretacion(
                                                    x.interpretacion,
                                                  )
                                                : "—"}
                                            </span>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                                {h.observaciones && (
                                  <p className="mt-2 text-[11px] text-gray-500">
                                    Observaciones: {h.observaciones}
                                  </p>
                                )}
                                {(h.examenes || []).some((x) => x.archivo) && (
                                  <div className="mt-2 flex flex-wrap gap-3">
                                    {(h.examenes || [])
                                      .filter((x) => x.archivo)
                                      .map((x) => (
                                        <a
                                          key={x.id}
                                          href={x.archivo}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-[11px] font-semibold text-brand-600 underline"
                                        >
                                          📎 {x.archivoNombre || x.parametro}
                                        </a>
                                      ))}
                                  </div>
                                )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
            )}
        </>
      )}

      {/* ── Modal de detalle por parámetro ── */}
      <Modal
        isOpen={abiertoDetalle && !!editando}
        onClose={cerrarDetalle}
        title="Detalle del parámetro"
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={cerrarDetalle}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardarDetalle}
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
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Parámetro
              </label>
              <input
                type="text"
                value={editando.parametro}
                onChange={(e) => actualizarDetalle("parametro", e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Resultado
                </label>
                <input
                  type="text"
                  value={editando.resultado}
                  onChange={(e) => actualizarDetalle("resultado", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Unidad
                </label>
                <input
                  type="text"
                  value={editando.unidad}
                  onChange={(e) => actualizarDetalle("unidad", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Referencia / criterio
              </label>
              <input
                type="text"
                value={editando.referencia || ""}
                onChange={(e) => actualizarDetalle("referencia", e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Interpretación
                </label>
                <input
                  type="text"
                  placeholder="Normal / Alto / Bajo / Revisión"
                  value={etiquetaInterpretacion(editando.interpretacion)}
                  onChange={(e) =>
                    actualizarDetalle(
                      "interpretacion",
                      valorInterpretacion(e.target.value),
                    )
                  }
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600">
                  Fecha
                </label>
                <input
                  type="date"
                  value={editando.fecha || ""}
                  onChange={(e) => actualizarDetalle("fecha", e.target.value)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Laboratorio
              </label>
              <input
                type="text"
                value={editando.laboratorio || ""}
                onChange={(e) =>
                  actualizarDetalle("laboratorio", e.target.value)
                }
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Observaciones
              </label>
              <input
                type="text"
                value={editando.observaciones || ""}
                onChange={(e) =>
                  actualizarDetalle("observaciones", e.target.value)
                }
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
