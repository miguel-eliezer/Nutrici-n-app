import React, { useEffect, useMemo, useState } from "react";
import Card from "components/card";
import { MdAdd, MdDelete, MdFilterList, MdSearch } from "react-icons/md";
import {
  ALIMENTOS,
  GRUPOS,
  MEDIDAS_PORCION,
  MOMENTOS,
  cargarAlimentos,
  componerPorcion,
  generarIdAlimento,
  normalizarMedida,
  parsearPorcion,
  reemplazarAlimentos,
  type Alimento,
  type GrupoAlimento,
  type MomentoAlimento,
} from "data/alimentos";

type OrdenLista = "nombre" | "kcal_asc" | "kcal_desc";

const normalizar = (a: Alimento): Alimento => {
  const { cantidad, medida } = parsearPorcion(a.porcion);
  const medidaFinal = normalizarMedida(a.medida ?? medida);
  return {
    ...a,
    cantidad: a.cantidad ?? cantidad,
    medida: medidaFinal,
  };
};

const AlimentosPage = () => {
  const [lista, setLista] = useState<Alimento[]>([]);
  const [mensaje, setMensaje] = useState("");
  const [mostrarFiltros, setMostrarFiltros] = useState(false);

  const [busqueda, setBusqueda] = useState("");
  const [filtroGrupo, setFiltroGrupo] = useState<"todos" | GrupoAlimento>(
    "todos",
  );
  const [filtroMomento, setFiltroMomento] = useState<
    "todos" | "sin" | MomentoAlimento
  >("todos");
  const [kcalMin, setKcalMin] = useState("");
  const [kcalMax, setKcalMax] = useState("");
  const [orden, setOrden] = useState<OrdenLista>("nombre");

  useEffect(() => {
    cargarAlimentos();
    setLista(ALIMENTOS.map((a) => normalizar({ ...a })));
  }, []);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const min = kcalMin.trim() === "" ? null : Number(kcalMin);
    const max = kcalMax.trim() === "" ? null : Number(kcalMax);

    const resultado = lista.filter((a) => {
      if (
        q &&
        !a.nombre.toLowerCase().includes(q) &&
        !(GRUPOS[a.grupo] || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      if (filtroGrupo !== "todos" && a.grupo !== filtroGrupo) return false;
      if (filtroMomento !== "todos") {
        if (filtroMomento === "sin") {
          if (a.momento) return false;
        } else if (a.momento !== filtroMomento) {
          return false;
        }
      }
      const kcal = Number(a.calorias) || 0;
      if (min !== null && !Number.isNaN(min) && kcal < min) return false;
      if (max !== null && !Number.isNaN(max) && kcal > max) return false;
      return true;
    });

    return resultado.sort((a, b) => {
      if (orden === "kcal_asc")
        return (Number(a.calorias) || 0) - (Number(b.calorias) || 0);
      if (orden === "kcal_desc")
        return (Number(b.calorias) || 0) - (Number(a.calorias) || 0);
      return a.nombre.localeCompare(b.nombre, "es");
    });
  }, [lista, busqueda, filtroGrupo, filtroMomento, kcalMin, kcalMax, orden]);

  const actualizarCampo = (
    id: string,
    campo: keyof Alimento,
    valor: string | number | undefined,
  ) => {
    setLista((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const actualizado = { ...a, [campo]: valor };
        // Mantener el texto de porción sincronizado con cantidad + medida.
        if (campo === "cantidad" || campo === "medida") {
          actualizado.porcion = componerPorcion(
            actualizado.cantidad,
            actualizado.medida,
          );
        }
        return actualizado;
      }),
    );
  };

  const agregar = () => {
    const nuevo: Alimento = {
      id: generarIdAlimento("nuevo"),
      nombre: "",
      grupo: "cereales",
      calorias: 0,
      cantidad: 0,
      medida: "unidad",
      porcion: "",
    };
    setLista((prev) => [nuevo, ...prev]);
    setBusqueda("");
  };

  const eliminar = (id: string) => {
    if (!window.confirm("¿Eliminar este alimento?")) return;
    setLista((prev) => prev.filter((a) => a.id !== id));
  };

  const guardar = () => {
    const limpia = lista
      .map((a) => ({
        ...a,
        nombre: a.nombre.trim(),
        porcion: componerPorcion(a.cantidad, a.medida),
      }))
      .filter((a) => a.nombre);
    reemplazarAlimentos(limpia);
    setLista(limpia);
    setMensaje("Alimentos guardados correctamente.");
  };

  const medidasDisponibles = (medida?: string) => {
    const base = [...MEDIDAS_PORCION];
    if (medida && !base.some((m) => m.value === medida)) {
      base.unshift({ value: medida, label: medida });
    }
    return base;
  };

  const filtrosActivos =
    filtroGrupo !== "todos" ||
    filtroMomento !== "todos" ||
    kcalMin.trim() !== "" ||
    kcalMax.trim() !== "" ||
    orden !== "nombre";

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-center text-2xl font-bold text-brand-700 md:text-3xl">
          ALIMENTOS
        </h2>
        <p className="text-sm text-gray-500">
          Alimentos usados en preferencias, aversiones y anamnesis alimentaria
        </p>
      </div>

      <Card extra="w-full p-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar alimento..."
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-500"
            />
          </div>
          <button
            type="button"
            onClick={() => setMostrarFiltros((v) => !v)}
            className={`relative flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition ${
              mostrarFiltros || filtrosActivos
                ? "border-brand-500 bg-brand-50 text-brand-600"
                : "border-gray-200 bg-white text-gray-600 hover:border-brand-400"
            }`}
            title="Filtros de búsqueda"
          >
            <MdFilterList className="h-5 w-5" />
            Filtros
            {filtrosActivos && (
              <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-brand-500" />
            )}
          </button>
        </div>

        {mostrarFiltros && (
          <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Grupo de alimento
              </label>
              <select
                value={filtroGrupo}
                onChange={(e) =>
                  setFiltroGrupo(e.target.value as "todos" | GrupoAlimento)
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500"
              >
                <option value="todos">Todos los grupos</option>
                {(Object.entries(GRUPOS) as [GrupoAlimento, string][]).map(
                  ([clave, etiqueta]) => (
                    <option key={clave} value={clave}>
                      {etiqueta}
                    </option>
                  ),
                )}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Momento del día
              </label>
              <select
                value={filtroMomento}
                onChange={(e) =>
                  setFiltroMomento(
                    e.target.value as "todos" | "sin" | MomentoAlimento,
                  )
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500"
              >
                <option value="todos">Todos los momentos</option>
                {(Object.entries(MOMENTOS) as [MomentoAlimento, string][]).map(
                  ([clave, etiqueta]) => (
                    <option key={clave} value={clave}>
                      {etiqueta}
                    </option>
                  ),
                )}
                <option value="sin">Sin momento</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Calorías (kcal)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  value={kcalMin}
                  onChange={(e) => setKcalMin(e.target.value)}
                  placeholder="mín"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
                <span className="text-gray-400">–</span>
                <input
                  type="number"
                  min="0"
                  value={kcalMax}
                  onChange={(e) => setKcalMax(e.target.value)}
                  placeholder="máx"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-gray-600">
                Ordenar por
              </label>
              <select
                value={orden}
                onChange={(e) => setOrden(e.target.value as OrdenLista)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500"
              >
                <option value="nombre">Nombre (A-Z)</option>
                <option value="kcal_asc">Calorías (menor a mayor)</option>
                <option value="kcal_desc">Calorías (mayor a menor)</option>
              </select>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-gray-500">
            {filtrados.length} de {lista.length} alimentos
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={agregar}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/20 transition hover:bg-brand-600"
            >
              <MdAdd className="h-5 w-5" /> Agregar alimento
            </button>
            <button
              type="button"
              onClick={guardar}
              className="rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-green-700"
            >
              Guardar cambios
            </button>
          </div>
        </div>
        {mensaje && (
          <p className="mt-3 text-sm font-medium text-brand-600">{mensaje}</p>
        )}
      </Card>

      <Card extra="w-full p-0 overflow-hidden">
        <div className="max-h-[70vh] overflow-auto">
          <table className="w-full min-w-[1080px] text-sm">
            <thead className="sticky top-0 z-10 bg-brand-500 text-xs uppercase tracking-wide text-white">
              <tr>
                <th className="px-3 py-3 text-left font-bold">Alimento</th>
                <th className="w-56 px-3 py-3 text-left font-bold">Grupo</th>
                <th className="w-40 px-3 py-3 text-left font-bold">Momento</th>
                <th className="w-24 px-3 py-3 text-center font-bold">kcal</th>
                <th
                  className="w-32 px-3 py-3 text-center font-bold"
                  title="Cantidad de una porción típica del alimento. Ej: 1 Taza, 2 Cucharadas. No es frecuencia diaria/semanal."
                >
                  Cantidad por porción
                </th>
                <th className="w-48 px-3 py-3 text-left font-bold">Medida</th>
                <th className="w-16 px-3 py-3 text-center font-bold"></th>
              </tr>
            </thead>
            <tbody>
              {filtrados.map((alimento) => (
                <tr
                  key={alimento.id}
                  className="border-b border-gray-100 hover:bg-gray-50"
                >
                  <td className="px-3 py-2">
                    <input
                      value={alimento.nombre}
                      onChange={(e) =>
                        actualizarCampo(alimento.id, "nombre", e.target.value)
                      }
                      placeholder="Nombre del alimento"
                      className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm text-navy-700 outline-none hover:border-gray-200 focus:border-brand-500 focus:bg-white"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={alimento.grupo}
                      onChange={(e) =>
                        actualizarCampo(
                          alimento.id,
                          "grupo",
                          e.target.value as GrupoAlimento,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500"
                    >
                      {(
                        Object.entries(GRUPOS) as [GrupoAlimento, string][]
                      ).map(([clave, etiqueta]) => (
                        <option key={clave} value={clave}>
                          {etiqueta}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={alimento.momento || ""}
                      onChange={(e) =>
                        actualizarCampo(
                          alimento.id,
                          "momento",
                          (e.target.value || undefined) as
                            | MomentoAlimento
                            | undefined,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500"
                    >
                      <option value="">—</option>
                      {(
                        Object.entries(MOMENTOS) as [MomentoAlimento, string][]
                      ).map(([clave, etiqueta]) => (
                        <option key={clave} value={clave}>
                          {etiqueta}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={alimento.calorias ?? ""}
                      onChange={(e) =>
                        actualizarCampo(
                          alimento.id,
                          "calorias",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm text-navy-700 outline-none focus:border-brand-500"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.25"
                      value={alimento.cantidad ?? ""}
                      onChange={(e) =>
                        actualizarCampo(
                          alimento.id,
                          "cantidad",
                          parseFloat(e.target.value) || 0,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm text-navy-700 outline-none focus:border-brand-500"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={alimento.medida || ""}
                      onChange={(e) =>
                        actualizarCampo(alimento.id, "medida", e.target.value)
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500"
                    >
                      <option value="">—</option>
                      {medidasDisponibles(alimento.medida).map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => eliminar(alimento.id)}
                      className="rounded-lg bg-red-50 p-1.5 text-red-500 transition hover:bg-red-100"
                      title="Eliminar"
                    >
                      <MdDelete className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtrados.length === 0 && (
          <p className="p-6 text-center text-sm text-gray-500">
            No se encontraron alimentos.
          </p>
        )}
      </Card>
    </div>
  );
};

export default AlimentosPage;
