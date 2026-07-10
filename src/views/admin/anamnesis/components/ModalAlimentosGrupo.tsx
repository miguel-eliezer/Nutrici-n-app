import React, { useState } from "react";
import { MdClose, MdCheck, MdAdd } from "react-icons/md";
import Checkbox from "components/checkbox";

interface ModalAlimentosGrupoProps {
  grupo: string;
  alimentos: { id: string; nombre: string }[];
  seleccionados: string;
  onChange: (value: string) => void;
}

const ModalAlimentosGrupo: React.FC<ModalAlimentosGrupoProps> = ({
  grupo,
  alimentos,
  seleccionados,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [temp, setTemp] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [customItems, setCustomItems] = useState<string[]>([]);

  const abrirModal = () => {
    const items = seleccionados ? seleccionados.split(", ").filter(Boolean) : [];
    const catNombres = new Set(alimentos.map((a) => a.nombre));
    setTemp(items.filter((i) => catNombres.has(i)));
    setCustomItems(items.filter((i) => !catNombres.has(i)));
    setIsOpen(true);
  };

  const confirmar = () => {
    onChange([...temp, ...customItems].join(", "));
    setIsOpen(false);
  };

  const toggle = (nombre: string) => {
    setTemp((prev) =>
      prev.includes(nombre) ? prev.filter((x) => x !== nombre) : [...prev, nombre],
    );
  };

  const addCustom = () => {
    const val = customInput.trim();
    if (!val || customItems.includes(val)) return;
    setCustomItems((prev) => [...prev, val]);
    setCustomInput("");
  };

  const count = seleccionados ? seleccionados.split(", ").filter(Boolean).length : 0;

  return (
    <div>
      <button
        type="button"
        onClick={abrirModal}
        className="flex w-full items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-left text-sm transition hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white dark:hover:bg-navy-700"
      >
        <span className="flex-1 truncate text-gray-500">
          {count > 0 ? seleccionados : `Seleccionar...`}
        </span>
        <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
          {count}
        </span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsOpen(false)} />
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-navy-800">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-700">
              <h3 className="text-lg font-bold text-navy-700 dark:text-white">
                {grupo} — {temp.length + customItems.length} seleccionados
              </h3>
              <button onClick={() => setIsOpen(false)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-navy-700">
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-4" style={{ maxHeight: "45vh" }}>
              <div className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/5 dark:bg-navy-700">
                <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                  {alimentos.map((a) => (
                    <label key={a.id} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-white dark:hover:bg-navy-800">
                      <Checkbox checked={temp.includes(a.nombre)} onChange={() => toggle(a.nombre)} />
                      <span className={temp.includes(a.nombre) ? "font-semibold text-navy-700 dark:text-white" : "text-gray-600 dark:text-gray-400"}>
                        {a.nombre}
                      </span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Custom items */}
              {customItems.length > 0 && (
                <div className="mt-3 space-y-1">
                  <p className="text-xs font-bold text-gray-500">Agregados</p>
                  {customItems.map((item) => (
                    <div key={item} className="flex items-center justify-between rounded-md bg-brand-50 px-2 py-1 text-xs dark:bg-brand-900/20">
                      <span className="font-semibold text-brand-600">{item}</span>
                      <button onClick={() => setCustomItems((p) => p.filter((x) => x !== item))} className="text-red-400 hover:text-red-600">
                        <MdClose className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add custom input */}
              <div className="mt-3 flex gap-2 border-t border-gray-100 pt-3 dark:border-gray-700">
                <input
                  type="text"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCustom()}
                  placeholder="Agregar alimento no listado..."
                  className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
                <button type="button" onClick={addCustom} className="flex items-center gap-1 rounded-xl bg-brand-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-600">
                  <MdAdd className="h-4 w-4" /> Agregar
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-200 px-6 py-4 dark:border-gray-700">
              <button onClick={() => setIsOpen(false)} className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white">
                Cancelar
              </button>
              <button onClick={confirmar} className="flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
                <MdCheck className="h-4 w-4" /> Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModalAlimentosGrupo;
