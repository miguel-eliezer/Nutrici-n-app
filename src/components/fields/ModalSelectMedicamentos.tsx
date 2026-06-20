import React, { useState, useEffect } from "react";
import { MdSearch, MdClose, MdAdd, MdRemove } from "react-icons/md";

interface ModalSelectMedicamentosProps {
  id: string;
  label?: string;
  extra?: string;
  value?: string;
  onChange?: (value: string) => void;
  multiple?: boolean;
}

function ModalSelectMedicamentos({ id, label, extra, value = "", onChange, multiple = true }: ModalSelectMedicamentosProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [especifico, setEspecifico] = useState("");
  const [medicamentosSeleccionados, setMedicamentosSeleccionados] = useState<string[]>([]);

  const medicamentosComunes = [
    { value: "Paracetamol", label: "Paracetamol (Acetaminofén)" },
    { value: "Ibuprofeno", label: "Ibuprofeno" },
    { value: "Aspirina", label: "Aspirina (Ácido acetilsalicílico)" },
    { value: "Omeprazol", label: "Omeprazol" },
    { value: "Lansoprazol", label: "Lansoprazol" },
    { value: "Ranitidina", label: "Ranitidina" },
    { value: "Metformina", label: "Metformina" },
    { value: "Insulina", label: "Insulina" },
    { value: "Enalapril", label: "Enalapril" },
    { value: "Losartán", label: "Losartán" },
    { value: "Candesartán", label: "Candesartán" },
    { value: "Amlodipino", label: "Amlodipino" },
    { value: "Atorvastatina", label: "Atorvastatina" },
    { value: "Simvastatina", label: "Simvastatina" },
    { value: "Hidroclorotiazida", label: "Hidroclorotiazida" },
    { value: "Furosemida", label: "Furosemida" },
    { value: "Salbutamol", label: "Salbutamol (Albuterol)" },
    { value: "Fluticasona", label: "Fluticasona" },
    { value: "Montelukast", label: "Montelukast" },
    { value: "Loratadina", label: "Loratadina" },
    { value: "Cetirizina", label: "Cetirizina" },
    { value: "Diphenhydramine", label: "Difenhidramina" },
    { value: "Prednisona", label: "Prednisona" },
    { value: "Dexametasona", label: "Dexametasona" },
    { value: "Levothyroxine", label: "Levothyroxine" },
    { value: "Sertralina", label: "Sertralina" },
    { value: "Fluoxetina", label: "Fluoxetina" },
    { value: "Alprazolam", label: "Alprazolam" },
    { value: "Lorazepam", label: "Lorazepam" },
    { value: "Gabapentin", label: "Gabapentin" },
    { value: "Pregabalin", label: "Pregabalin" },
    { value: "Tramadol", label: "Tramadol" },
    { value: "Oxicodona", label: "Oxicodona" },
    { value: "Metoclopramida", label: "Metoclopramida" },
    { value: "Ondansetron", label: "Ondansetron" },
    { value: "Vitamina D", label: "Vitamina D" },
    { value: "Vitamina B12", label: "Vitamina B12" },
    { value: "Hierro", label: "Hierro" },
    { value: "Calcio", label: "Calcio" },
    { value: "Ácido fólico", label: "Ácido fólico" },
    { value: "Omega-3", label: "Omega-3" },
    { value: "Probióticos", label: "Probióticos" },
    { value: "Glucosamina", label: "Glucosamina" },
    { value: "Coenzima Q10", label: "Coenzima Q10" },
    { value: "Magnesio", label: "Magnesio" },
    { value: "Zinc", label: "Zinc" },
    { value: "Vitamina C", label: "Vitamina C" },
    { value: "Multivitamínicos", label: "Multivitamínicos" },
    { value: "Creatina", label: "Creatina" },
    { value: "Proteína en polvo", label: "Proteína en polvo" },
    { value: "BCAA", label: "BCAA (Aminoácidos ramificados)" },
    { value: "Pre-workout", label: "Pre-workout" },
    { value: "Cafeína", label: "Cafeína (suplemento)" },
    { value: "Melatonina", label: "Melatonina" },
    { value: "Valeriana", label: "Valeriana" },
    { value: "Manzanilla", label: "Manzanilla" },
    { value: "Ginkgo biloba", label: "Ginkgo biloba" },
    { value: "Ginseng", label: "Ginseng" },
    { value: "Té verde", label: "Té verde (extracto)" },
    { value: "Curcumina", label: "Curcumina (Cúrcuma)" },
    { value: "Jengibre", label: "Jengibre" },
    { value: "Probióticos digestivos", label: "Probióticos digestivos" },
    { value: "Enzimas digestivas", label: "Enzimas digestivas" },
    { value: "Fibra", label: "Fibra (suplemento)" },
    { value: "Colágeno", label: "Colágeno" },
    { value: "Biotina", label: "Biotina" },
    { value: "Vitamina E", label: "Vitamina E" },
  ];

  useEffect(() => {
    if (value) {
      setMedicamentosSeleccionados(value.split(", ").filter(m => m.trim()));
    }
  }, [value]);

  const medicamentosFiltrados = medicamentosComunes.filter(medicamento =>
    medicamento.label.toLowerCase().includes(busqueda.toLowerCase()) ||
    medicamento.value.toLowerCase().includes(busqueda.toLowerCase())
  );

  const handleSeleccionarMedicamento = (medicamento: { value: string; label: string }) => {
    if (medicamentosSeleccionados.includes(medicamento.value)) {
      // Si ya está seleccionado, deseleccionarlo
      const nuevosMedicamentos = medicamentosSeleccionados.filter(m => m !== medicamento.value);
      setMedicamentosSeleccionados(nuevosMedicamentos);
      onChange?.(nuevosMedicamentos.join(", "));
    } else {
      // Si no está seleccionado, agregarlo
      const nuevosMedicamentos = [...medicamentosSeleccionados, medicamento.value];
      setMedicamentosSeleccionados(nuevosMedicamentos);
      onChange?.(nuevosMedicamentos.join(", "));
    }
    // No cerrar el modal automáticamente
  };

  const handleEliminarMedicamento = (medicamento: string) => {
    const nuevosMedicamentos = medicamentosSeleccionados.filter(m => m !== medicamento);
    setMedicamentosSeleccionados(nuevosMedicamentos);
    onChange?.(nuevosMedicamentos.join(", "));
  };

  const handleAgregarEspecifico = () => {
    if (especifico.trim() && !medicamentosSeleccionados.includes(especifico.trim())) {
      const nuevosMedicamentos = [...medicamentosSeleccionados, especifico.trim()];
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
  };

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
            ? `${medicamentosSeleccionados.length} medicamento(s) seleccionado(s)` 
            : "Seleccionar medicamentos..."}
        </span>
      </div>

      {/* Modal */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-hidden rounded-3xl bg-white shadow-2xl border border-gray-100 flex flex-col">
            {/* Header del modal */}
            <div className="flex items-center justify-between p-5 bg-gradient-to-r from-brand-50 to-brand-100 border-b border-brand-200 flex-shrink-0">
              <h3 className="text-lg font-bold text-brand-700">Seleccionar Medicamentos</h3>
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
                      placeholder="Especificar medicamento no listado..."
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
                    placeholder="Buscar en lista común..."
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
                  <h4 className="text-sm font-bold text-navy-700 mb-3">Medicamentos seleccionados:</h4>
                  <div className="flex flex-wrap gap-2">
                    {medicamentosSeleccionados.map((medicamento, index) => (
                      <div key={index} className="flex items-center gap-1 bg-brand-100 text-brand-700 px-3 py-1 rounded-full text-sm">
                        <span>{medicamento}</span>
                        <button
                          onClick={() => handleEliminarMedicamento(medicamento)}
                          className="text-brand-500 hover:text-brand-700"
                        >
                          <MdRemove className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista de opciones */}
              <div className="max-h-96 overflow-y-auto p-3 bg-white">
                {medicamentosFiltrados.length === 0 ? (
                  <div className="text-center py-8">
                    <MdSearch className="mx-auto h-12 w-12 text-gray-300 mb-3" />
                    <p className="text-gray-500 text-sm">No se encontraron medicamentos</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {medicamentosFiltrados.map((medicamento) => (
                      <button
                        key={medicamento.value}
                        onClick={() => handleSeleccionarMedicamento(medicamento)}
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
                          <p className={`text-sm font-medium transition-colors ${
                            medicamentosSeleccionados.includes(medicamento.value)
                              ? 'text-brand-700'
                              : 'text-navy-700 group-hover:text-brand-700'
                          }`}>
                            {medicamento.label}
                          </p>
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
                    {medicamentosSeleccionados.length} medicamento(s) seleccionado(s)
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
