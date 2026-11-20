import React, { useState } from "react";
import { MdClose, MdCheck } from "react-icons/md";
import Checkbox from "components/checkbox";
import { ALIMENTOS, perteneceAGrupo } from "data/alimentos";
import { VERDURAS_POR_TEMPORADA } from "data/verdurasTemporada";

interface ModalVerdurasProps {
  seleccionadas: string;
  onChange: (value: string) => void;
}

const VERDURAS = ALIMENTOS.filter((a) => perteneceAGrupo(a, "verduras"));

const ModalVerduras: React.FC<ModalVerdurasProps> = ({ seleccionadas, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [temp, setTemp] = useState<string[]>([]);
  const [vista, setVista] = useState<"tipo" | "temporada">("temporada");
  const [busqueda, setBusqueda] = useState("");

  const abrirModal = () => {
    setTemp(seleccionadas ? seleccionadas.split(", ").filter(Boolean) : []);
    setBusqueda("");
    setIsOpen(true);
  };

  const confirmar = () => {
    onChange(temp.join(", "));
    setIsOpen(false);
  };

  const toggle = (nombre: string) => {
    setTemp((prev) =>
      prev.includes(nombre) ? prev.filter((x) => x !== nombre) : [...prev, nombre],
    );
  };

  const count = seleccionadas ? seleccionadas.split(", ").filter(Boolean).length : 0;

  return (
    <div>
      <button
        type="button"
        onClick={abrirModal}
        className="flex w-full items-center gap-3 rounded-xl bg-green-50 px-4 py-3 text-left transition hover:bg-green-100 dark:bg-green-900/10 dark:hover:bg-green-900/20"
      >
        <div className="flex-1">
          <p className="text-sm font-bold text-navy-700 dark:text-white">Seleccionar verduras</p>
          <p className="text-xs text-gray-500">
            {count > 0 ? `${count} verduras seleccionadas` : "No se han seleccionado verduras"}
          </p>
        </div>
        <div className="rounded-full bg-green-500 px-3 py-1 text-xs font-bold text-white">
          {count}
        </div>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-navy-800">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
              <h3 className="text-lg font-bold text-navy-700 dark:text-white">
                Seleccionar Verduras — {temp.length} seleccionadas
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
                Lista completa
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-4" style={{ maxHeight: "52vh" }}>
              <input
                type="text"
                placeholder="Buscar verdura..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="mb-3 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
              {vista === "tipo" ? (
                <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700">
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                    {VERDURAS.filter((v) =>
                      !busqueda || v.nombre.toLowerCase().includes(busqueda.toLowerCase())
                    ).map((v) => (
                      <label key={v.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-navy-800">
                        <Checkbox checked={temp.includes(v.nombre)} onChange={() => toggle(v.nombre)} />
                        <span className={temp.includes(v.nombre) ? "font-semibold text-navy-700 dark:text-white" : "text-gray-600 dark:text-gray-400"}>
                          {v.nombre}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {VERDURAS_POR_TEMPORADA.map((temporada) => {
                    const verdurasFiltradas = temporada.verduras.filter((v) =>
                      !busqueda || v.nombre.toLowerCase().includes(busqueda.toLowerCase())
                    );
                    if (verdurasFiltradas.length === 0) return null;
                    const count = verdurasFiltradas.filter((v) => temp.includes(v.nombre)).length;
                    return (
                      <div key={temporada.temporada} className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-navy-700 dark:text-white">{temporada.temporada}</p>
                            {temporada.descripcion && (
                              <p className="text-[11px] text-gray-500">{temporada.descripcion}</p>
                            )}
                          </div>
                          {count > 0 && (
                            <span className="text-xs text-gray-500">
                              {count}/{verdurasFiltradas.length}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:grid-cols-4">
                          {verdurasFiltradas.map((v) => (
                            <label key={v.nombre + temporada.temporada} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-navy-800">
                              <Checkbox checked={temp.includes(v.nombre)} onChange={() => toggle(v.nombre)} />
                              <span className={temp.includes(v.nombre) ? "font-semibold text-navy-700 dark:text-white" : "text-gray-600 dark:text-gray-400"}>
                                {v.nombre}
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

            <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
              <button onClick={() => setIsOpen(false)} className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white">
                Cancelar
              </button>
              <button onClick={confirmar} className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
                <MdCheck className="h-4 w-4" /> Aceptar ({temp.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModalVerduras;
