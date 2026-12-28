import React, { useState, useEffect } from "react";
import { MdSearch, MdClose, MdAdd, MdRemove } from "react-icons/md";

interface ModalSelectProps {
  id: string;
  label?: string;
  extra?: string;
  value?: string;
  onChange?: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
  /** Texto del campo "especificar una opción que no está en la lista". */
  otherPlaceholder?: string;
  allowOther?: boolean;
  multiple?: boolean;
}

function ModalSelect({ id, label, extra, value = "", onChange, options, placeholder, otherPlaceholder, allowOther = false, multiple = false }: ModalSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [isOther, setIsOther] = useState(false);
  const [otherValue, setOtherValue] = useState("");
  const [selectedValues, setSelectedValues] = useState<string[]>([]);

  useEffect(() => {
    if (value) {
      const values = value.split(", ").filter(v => v.trim());
      setSelectedValues(values);
      
      // Check if there's a value not in options (for "Other")
      const hasOther = values.some(v => !options.some(opt => opt.value === v));
      if (hasOther) {
        setIsOther(true);
        const otherVals = values.filter(v => !options.some(opt => opt.value === v));
        setOtherValue(otherVals.join(", "));
      }
    } else {
      setSelectedValues([]);
      setIsOther(false);
      setOtherValue("");
    }
  }, [value, options]);

  const opcionesFiltradas = options.filter(option =>
    option.label.toLowerCase().includes(busqueda.toLowerCase()) ||
    option.value.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleToggleOption = (optionValue: string) => {
    if (multiple) {
      const newSelected = selectedValues.includes(optionValue)
        ? selectedValues.filter(v => v !== optionValue)
        : [...selectedValues, optionValue];
      
      setSelectedValues(newSelected);
      onChange?.(newSelected.join(", "));
    } else {
      // Single selection behavior
      setSelectedValues([optionValue]);
      onChange?.(optionValue);
      setIsOpen(false);
      setBusqueda("");
    }
  };

  const handleAddOther = () => {
    if (otherValue.trim() && otherValue.trim() !== "__other__") {
      const otherVals = otherValue.split(",").map(v => v.trim()).filter(v => v);
      // Se MANTIENEN las opciones predeterminadas ya seleccionadas; sólo se
      // agregan los valores escritos a mano (sin duplicados).
      const newSelected = multiple
        ? Array.from(new Set([...selectedValues, ...otherVals]))
        : otherVals;

      setSelectedValues(newSelected);
      onChange?.(newSelected.join(", "));
      setOtherValue("");
    }
  };

  const handleRemoveOther = (val: string) => {
    const newSelected = selectedValues.filter(v => v !== val);
    setSelectedValues(newSelected);
    onChange?.(newSelected.join(", "));
    
    if (selectedValues.filter(v => !options.some(opt => opt.value === v)).length <= 1) {
      setIsOther(false);
      setOtherValue("");
    }
  };

  const handleOpenModal = () => {
    setIsOpen(true);
    setBusqueda("");
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    setBusqueda("");
  };

  const getSelectedLabels = () => {
    return selectedValues.map(val => {
      const option = options.find(opt => opt.value === val);
      return option ? option.label : val;
    });
  };

// eslint-disable-next-line @typescript-eslint/no-unused-vars
  const allOptions = allowOther ? [...options, { value: "__other__", label: "Otro (especificar)" }] : options;

  return (
    <div className={`${extra || ""}`}>
      {label && (
        <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
          {label}
        </label>
      )}
      
      {/* Input que abre el modal */}
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={handleOpenModal}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleOpenModal();
          }
        }}
        className="mt-2 flex h-12 w-full cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none transition-colors hover:border-brand-500 dark:border-white/10 dark:text-white dark:bg-navy-900"
      >
        <span className={`min-w-0 truncate text-center ${selectedValues.length > 0 || otherValue ? "text-navy-700 dark:text-white" : "text-gray-400"}`}>
          {multiple
            ? selectedValues.length > 0
              ? getSelectedLabels().join(", ")
              : placeholder || "Seleccionar opción(es)..."
            : getSelectedLabels()[0] || otherValue || placeholder || "Seleccionar opción..."
          }
        </span>
      </div>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-hidden rounded-3xl bg-white shadow-2xl border border-gray-100">
            {/* Header del modal */}
            <div className="flex items-center justify-between p-5 bg-gradient-to-r from-brand-50 to-brand-100 border-b border-brand-200">
              <h3 className="text-lg font-bold text-brand-700">
                {multiple ? "Seleccionar opciones" : "Seleccionar opción"}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-500 hover:text-brand-600 hover:bg-white/50 rounded-full p-2 transition-all"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Campo específico */}
            {allowOther && (
              <div className="p-5 bg-lightPrimary border-b border-gray-200">
                <div className="flex gap-2">
                  <div className="flex-1 relative">
                    <input
                      type="text"
                      placeholder={otherPlaceholder || "Especificar opción no listada..."}
                      value={otherValue}
                      onChange={(e) => setOtherValue(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleAddOther()}
                      className="w-full pl-4 pr-4 py-3 rounded-xl border border-brand-200 bg-white text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 transition-all"
                    />
                  </div>
                  <button
                    onClick={handleAddOther}
                    className="px-4 py-3 bg-brand-500 text-white rounded-xl hover:bg-brand-600 transition-colors flex-shrink-0"
                  >
                    <MdAdd className="h-5 w-5" />
                  </button>
                </div>
                {selectedValues.filter(v => !options.some(opt => opt.value === v)).length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedValues.filter(v => !options.some(opt => opt.value === v)).map((val, index) => (
                      <div key={index} className="flex items-center gap-1 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm">
                        <span>{val}</span>
                        <button
                          onClick={() => handleRemoveOther(val)}
                          className="text-brand-500 hover:text-brand-700"
                        >
                          <MdRemove className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Buscador */}
            <div className="p-5 bg-white border-b border-gray-200">
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-500" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-brand-200 bg-white text-sm focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-200 transition-all"
                  autoFocus
                />
              </div>
            </div>

            {/* Lista de opciones */}
            <div className="max-h-96 overflow-y-auto p-3 bg-white">
              {opcionesFiltradas.length === 0 ? (
                <div className="text-center py-8">
                  <MdSearch className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                  <p className="text-gray-500 text-sm">No se encontraron resultados</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {opcionesFiltradas.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => handleToggleOption(option.value)}
                      className={`w-full text-left p-4 rounded-xl border transition-all group ${
                        selectedValues.includes(option.value)
                          ? 'bg-brand-50 border-brand-300'
                          : 'hover:bg-brand-50 hover:border-brand-300 border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {multiple && (
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                            selectedValues.includes(option.value)
                              ? 'bg-brand-500 border-brand-500'
                              : 'border-gray-300'
                          }`}>
                            {selectedValues.includes(option.value) && (
                              <div className="w-2 h-2 bg-white rounded-full"></div>
                            )}
                          </div>
                        )}
                        <p className={`text-sm font-medium transition-colors ${
                          selectedValues.includes(option.value)
                            ? 'text-brand-700'
                            : 'text-navy-700 group-hover:text-brand-700'
                        }`}>
                          {option.label}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer para selección múltiple */}
            {multiple && (
              <div className="p-5 bg-lightPrimary border-t border-gray-200">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-navy-700 whitespace-nowrap min-w-0">
                    {selectedValues.length} opción(es) seleccionada(s)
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

export default ModalSelect;
