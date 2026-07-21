import React, { useState } from "react";
import { MdClose, MdCheck } from "react-icons/md";
import Checkbox from "components/checkbox";
import { frutasPorSubgrupo, SUBGRUPOS_FRUTA, SubgrupoFruta } from "data/alimentos";
import { FRUTAS_POR_TEMPORADA } from "data/frutasTemporada";

export interface FrutasPresupuestoData {
  tipos: string[];
  presupuesto: "" | "bajo" | "medio" | "alto";
  comentario: string;
}

interface FrutasPresupuestoProps {
  data: FrutasPresupuestoData;
  onChange: (data: FrutasPresupuestoData) => void;
}

const FrutasPresupuesto: React.FC<FrutasPresupuestoProps> = ({ data, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [tempTipos, setTempTipos] = useState<string[]>([]);
  const [vista, setVista] = useState<"tipo" | "temporada">("temporada");
  const [busqueda, setBusqueda] = useState("");

  const abrirModal = () => {
    setTempTipos([...data.tipos]);
    setBusqueda("");
    setIsOpen(true);
  };

  const confirmar = () => {
    onChange({ ...data, tipos: tempTipos });
    setIsOpen(false);
  };

  const toggleTemp = (id: string) => {
    setTempTipos((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
      <button
        type="button"
        onClick={abrirModal}
        className="flex w-full items-center gap-3 rounded-xl bg-brand-50 px-4 py-3 text-left transition hover:bg-brand-100 dark:bg-brand-900/10 dark:hover:bg-brand-900/20"
      >
        <div className="flex-1">
          <p className="text-sm font-bold text-navy-700 dark:text-white">Frutas</p>
          <p className="text-xs text-gray-500">
            {data.tipos.length > 0
              ? `${data.tipos.length} frutas seleccionadas`
              : "No se han seleccionado frutas"}
          </p>
        </div>
        <span className="text-sm font-bold text-navy-700 dark:text-white">
          {data.tipos.length}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-navy-800">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
              <h3 className="text-lg font-bold text-navy-700 dark:text-white">
                Seleccionar Frutas — {tempTipos.length} seleccionadas
              </h3>
              <button onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-navy-700">
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-gray-200 px-6 py-2 dark:border-gray-700">
              <button
                onClick={() => setVista("temporada")}
                className={`rounded-t-lg px-4 py-2 text-xs font-semibold transition ${
                  vista === "temporada"
                    ? "border-b-2 border-brand-500 text-brand-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Por Temporada
              </button>
              <button
                onClick={() => setVista("tipo")}
                className={`rounded-t-lg px-4 py-2 text-xs font-semibold transition ${
                  vista === "tipo"
                    ? "border-b-2 border-brand-500 text-brand-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                Por Tipo de Fruta
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-6 py-4" style={{ maxHeight: "52vh" }}>
              <input
                type="text"
                placeholder="Buscar fruta..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="mb-3 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
              {vista === "tipo" ? (
                /* Vista por tipo */
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {(Object.keys(SUBGRUPOS_FRUTA) as SubgrupoFruta[]).map((sub) => {
                    const frutas = frutasPorSubgrupo(sub).filter((f) =>
                      !busqueda || f.nombre.toLowerCase().includes(busqueda.toLowerCase())
                    );
                    if (frutas.length === 0) return null;
                    const count = frutas.filter((f) => tempTipos.includes(f.id)).length;
                    return (
                      <div key={sub} className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700">
                        <div className="mb-2 flex items-center justify-between">
                          <p className="text-xs font-bold uppercase text-gray-500">{SUBGRUPOS_FRUTA[sub]}</p>
                          {count > 0 && (
                            <span className="text-xs text-gray-500">({count})</span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                          {frutas.map((f) => (
                            <label key={f.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-navy-800">
                              <Checkbox checked={tempTipos.includes(f.id)} onChange={() => toggleTemp(f.id)} />
                              <span className={tempTipos.includes(f.id) ? "font-semibold text-navy-700 dark:text-white" : "text-gray-600 dark:text-gray-400"}>
                                {f.nombre}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Vista por temporada */
                <div className="space-y-4">
                  {FRUTAS_POR_TEMPORADA.map((temp) => {
                    const frutasFiltradas = temp.frutas.filter((f) =>
                      !busqueda || f.nombre.toLowerCase().includes(busqueda.toLowerCase())
                    );
                    if (frutasFiltradas.length === 0) return null;
                    const count = frutasFiltradas.filter((f) => tempTipos.includes(f.id)).length;
                    return (
                      <div key={temp.temporada} className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-navy-700 dark:text-white">{temp.temporada}</p>
                            {temp.descripcion && (
                              <p className="text-[11px] text-gray-500">{temp.descripcion}</p>
                            )}
                          </div>
                          {count > 0 && (
                            <span className="rounded-full bg-brand-500 px-2 py-0.5 text-xs font-bold text-white">
                              {count}/{frutasFiltradas.length}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-4">
                          {frutasFiltradas.map((f) => (
                            <label key={f.id + temp.temporada} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-navy-800">
                              <Checkbox checked={tempTipos.includes(f.id)} onChange={() => toggleTemp(f.id)} />
                              <span className={tempTipos.includes(f.id) ? "font-semibold text-navy-700 dark:text-white" : "text-gray-600 dark:text-gray-400"}>
                                {f.nombre}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
              <button onClick={() => setIsOpen(false)} className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white">
                Cancelar
              </button>
              <button onClick={confirmar} className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
                <MdCheck className="h-4 w-4" /> Aceptar ({tempTipos.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FrutasPresupuesto;
