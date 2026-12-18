import React, { useState, useMemo } from "react";
import { MdClose, MdSearch, MdAdd, MdRemove, MdWarning } from "react-icons/md";
import { ALIMENTOS, GRUPOS, GrupoAlimento, perteneceAGrupo } from "data/alimentos";

interface Props {
  value?: string[];
  onChange?: (value: string[]) => void;
  label?: string;
  advertencias?: string[];
  placeholder?: string;
}

const SelectorAlimentosMaestra: React.FC<Props> = ({
  value = [],
  onChange,
  label,
  advertencias = [],
  placeholder = "Seleccionar alimentos...",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [temp, setTemp] = useState<string[]>([]);
  const [customValue, setCustomValue] = useState("");
  const [customItems, setCustomItems] = useState<string[]>([]);

  const alimentosFiltrados = useMemo(() => {
    const t = busqueda.toLowerCase().trim();
    if (!t) return ALIMENTOS;
    return ALIMENTOS.filter(
      (a) =>
        a.nombre.toLowerCase().includes(t) ||
        (a.grupo && GRUPOS[a.grupo]?.toLowerCase().includes(t)),
    );
  }, [busqueda]);

  const alimentosPorGrupo = useMemo(() => {
    const map: Partial<Record<GrupoAlimento, typeof ALIMENTOS>> = {};
    (Object.keys(GRUPOS) as GrupoAlimento[]).forEach((g) => {
      map[g] = alimentosFiltrados.filter((a) => perteneceAGrupo(a, g));
    });
    return map;
  }, [alimentosFiltrados]);

  const abrir = () => {
    setTemp(value);
    setCustomItems(value.filter((v) => !ALIMENTOS.some((a) => a.id === v)));
    setBusqueda("");
    setCustomValue("");
    setIsOpen(true);
  };

  const confirmar = () => {
    onChange?.([...temp]);
    setIsOpen(false);
  };

  const toggle = (id: string) => {
    setTemp((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const agregarCustom = () => {
    const val = customValue.trim();
    if (!val) return;
    if (!customItems.includes(val)) {
      setCustomItems((prev) => [...prev, val]);
      setTemp((prev) => [...prev, val]);
    }
    setCustomValue("");
  };

  const removerCustom = (val: string) => {
    setCustomItems((prev) => prev.filter((x) => x !== val));
    setTemp((prev) => prev.filter((x) => x !== val));
  };

  const getLabel = (id: string) => {
    return ALIMENTOS.find((a) => a.id === id)?.nombre || id;
  };

  const labels = useMemo(() => value.map(getLabel), [value]);

  const advertenciasActivas = useMemo(
    () =>
      advertencias
        .filter((id) => value.includes(id))
        .map((id) => ({ id, nombre: getLabel(id) })),
    [advertencias, value],
  );

  return (
    <div>
      {label && (
        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
          {label}
        </label>
      )}

      {/* Input que abre el modal */}
      <div
        onClick={abrir}
        className="flex h-12 w-full cursor-pointer items-center justify-between rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm transition hover:border-brand-500 dark:border-white/10 dark:bg-navy-900 dark:text-white"
      >
        <span className={labels.length > 0 ? "text-navy-700 dark:text-white" : "text-gray-400"}>
          {labels.length > 0
            ? `${labels.length} alimento(s) seleccionado(s)`
            : placeholder}
        </span>
        <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
          {labels.length}
        </span>
      </div>

      {advertenciasActivas.length > 0 && (
        <p className="mt-1 flex items-center gap-1 text-xs text-amber-600">
          <MdWarning className="h-3 w-3" />
          Incluye alimentos marcados como aversión:{" "}
          {advertenciasActivas.map((a) => a.nombre).join(", ")}
        </p>
      )}

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-2xl">
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-brand-200 bg-gradient-to-r from-brand-50 to-brand-100 p-5">
              <h3 className="text-lg font-bold text-brand-700">Seleccionar opciones</h3>
              <button
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-gray-500 transition hover:bg-white/50 hover:text-brand-600"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Campo para agregar opción no listada */}
            <div className="shrink-0 border-b border-gray-200 bg-lightPrimary p-5">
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
            <div className="shrink-0 border-b border-gray-200 bg-white p-5">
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

            {/* Lista de alimentos */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-white p-3">
              {alimentosFiltrados.length === 0 && busqueda.trim().length > 0 ? (
                <div className="py-8 text-center">
                  <MdSearch className="mx-auto mb-3 h-12 w-12 text-gray-300" />
                  <p className="text-sm text-gray-500">No se encontraron resultados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {(Object.keys(GRUPOS) as GrupoAlimento[]).map((grupo) => {
                    const alimentos = alimentosPorGrupo[grupo] || [];
                    if (alimentos.length === 0) return null;
                    return (
                      <div key={grupo}>
                        <p className="mb-2 text-xs font-bold uppercase text-brand-600">
                          {GRUPOS[grupo]}
                        </p>
                        <div className="space-y-1">
                          {alimentos.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() => toggle(a.id)}
                              className={`w-full rounded-xl border p-4 text-left transition-all ${
                                temp.includes(a.id)
                                  ? "border-brand-300 bg-brand-50"
                                  : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2 ${
                                    temp.includes(a.id)
                                      ? "border-brand-500 bg-brand-500"
                                      : "border-gray-300"
                                  }`}
                                >
                                  {temp.includes(a.id) && (
                                    <div className="h-2 w-2 rounded-full bg-white" />
                                  )}
                                </div>
                                <p
                                  className={`text-sm font-medium ${
                                    temp.includes(a.id)
                                      ? "text-brand-700"
                                      : "text-navy-700"
                                  }`}
                                >
                                  {a.nombre}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="shrink-0 border-t border-gray-200 bg-lightPrimary p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="min-w-0 whitespace-nowrap text-sm text-navy-700">
                  {temp.length} opción(es) seleccionada(s)
                </span>
                <button
                  onClick={confirmar}
                  className="flex-shrink-0 whitespace-nowrap rounded-xl bg-brand-500 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectorAlimentosMaestra;
