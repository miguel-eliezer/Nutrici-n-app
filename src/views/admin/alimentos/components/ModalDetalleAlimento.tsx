import React, { useEffect, useMemo, useState } from "react";
import { MdSearch, MdClose } from "react-icons/md";
import type { Alimento, GrupoAlimento, GrupoPorcion } from "data/alimentos";
import { GRUPOS, MEDIDAS_PORCION } from "data/alimentos";

interface ModalDetalleAlimentoProps {
  alimento: Alimento;
  onChange: (alimento: Partial<Alimento>) => void;
}

export const ModalDetalleAlimento: React.FC<ModalDetalleAlimentoProps> = ({
  alimento,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [tempGrupos, setTempGrupos] = useState<GrupoPorcion[]>(
    alimento.grupos || []
  );
  const [tempKcal, setTempKcal] = useState<number | "">(alimento.calorias ?? "");
  const [tempMedida, setTempMedida] = useState<string>(alimento.medida || "");

  useEffect(() => {
    setTempGrupos(alimento.grupos || []);
    setTempKcal(alimento.calorias ?? "");
    setTempMedida(alimento.medida || "");
  }, [alimento, isOpen]);

  const opciones = useMemo(
    () =>
      (Object.entries(GRUPOS) as [GrupoAlimento, string][]).map(
        ([clave, etiqueta]) => ({ clave, etiqueta })
      ),
    []
  );

  const filtradas = useMemo(
    () =>
      opciones.filter(
        (o) =>
          o.etiqueta.toLowerCase().includes(busqueda.toLowerCase()) ||
          o.clave.toLowerCase().includes(busqueda.toLowerCase())
      ),
    [opciones, busqueda]
  );

  const mapa = useMemo(() => {
    const m = new Map<GrupoAlimento, number>();
    tempGrupos.forEach((g) => m.set(g.grupo, g.porciones));
    return m;
  }, [tempGrupos]);

  const toggle = (grupo: GrupoAlimento) => {
    if (mapa.has(grupo)) {
      setTempGrupos((prev) => prev.filter((g) => g.grupo !== grupo));
    } else {
      setTempGrupos((prev) => [...prev, { grupo, porciones: 1 }]);
    }
  };

  const cambiarPorcion = (grupo: GrupoAlimento, porciones: number) => {
    setTempGrupos((prev) =>
      prev.map((g) => (g.grupo === grupo ? { ...g, porciones } : g))
    );
  };

  const confirmar = () => {
    const grupos = tempGrupos.filter((g) => g.porciones > 0);
    onChange({
      grupos,
      calorias:
        tempKcal === "" ? undefined : Number(tempKcal),
      // No se envía cantidad: se conserva la porción curada del alimento.
      medida: tempMedida || undefined,
    });
    setIsOpen(false);
    setBusqueda("");
  };

  const cancelar = () => {
    setTempGrupos(alimento.grupos || []);
    setTempKcal(alimento.calorias ?? "");
    setTempMedida(alimento.medida || "");
    setIsOpen(false);
    setBusqueda("");
  };

  const resumen = useMemo(() => {
    const partes: string[] = [];
    if (alimento.grupos && alimento.grupos.length > 0) {
      partes.push(
        alimento.grupos
          .map((g) => `${GRUPOS[g.grupo]} (${g.porciones})`)
          .join(", ")
      );
    }
    if (alimento.calorias) {
      partes.push(`${alimento.calorias} kcal`);
    }
    if (alimento.porcion && String(alimento.porcion).trim()) {
      partes.push(String(alimento.porcion));
    } else if (alimento.medida) {
      partes.push(`1 ${alimento.medida}`);
    }
    return partes.length > 0 ? partes.join(" · ") : "Editar detalles...";
  }, [alimento]);

  const medidasDisponibles = useMemo(() => {
    const base = [...MEDIDAS_PORCION];
    if (tempMedida && !base.some((m) => m.value === tempMedida)) {
      base.unshift({ value: tempMedida, label: tempMedida });
    }
    return base;
  }, [tempMedida]);

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex h-auto min-h-[2.25rem] w-full items-center rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-left text-sm text-navy-700 outline-none transition hover:border-brand-500 focus:border-brand-500"
      >
        <span className="line-clamp-2">{resumen}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-brand-200 bg-gradient-to-r from-brand-50 to-brand-100 p-5">
              <h3 className="text-lg font-bold text-brand-700">
                Detalles de alimento
              </h3>
              <button
                type="button"
                onClick={cancelar}
                className="rounded-full p-2 text-gray-500 transition-all hover:bg-white/50 hover:text-brand-600"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-white p-5">
              {/* Campos básicos */}
              <div className="mb-5 grid grid-cols-1 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600">
                    Calorías que contiene {alimento.nombre || "el alimento"}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={tempKcal}
                    onChange={(e) =>
                      setTempKcal(
                        e.target.value === "" ? "" : Number(e.target.value)
                      )
                    }
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-gray-600">
                    Medida que se usa para {alimento.nombre || "el alimento"}
                  </label>
                  <select
                    value={tempMedida}
                    onChange={(e) => setTempMedida(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500"
                  >
                    <option value="">— Seleccionar medida —</option>
                    {medidasDisponibles.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-2 text-sm font-bold text-navy-700">
                Grupos y equivalencias
              </div>

              {/* Buscador */}
              <div className="relative mb-3">
                <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-brand-500" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full rounded-xl border border-brand-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-200"
                  autoFocus
                />
              </div>

              {/* Lista */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setTempGrupos([])}
                  className={`flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                    tempGrupos.length === 0
                      ? "border-brand-300 bg-brand-50"
                      : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                  }`}
                >
                  <div
                    className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
                      tempGrupos.length === 0
                        ? "border-brand-500 bg-brand-500"
                        : "border-gray-300"
                    }`}
                  >
                    {tempGrupos.length === 0 && (
                      <div className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      tempGrupos.length === 0 ? "text-brand-700" : "text-navy-700"
                    }`}
                  >
                    Ninguna
                  </span>
                </button>

                {filtradas.map(({ clave, etiqueta }) => {
                  const seleccionado = mapa.has(clave);
                  const porciones = mapa.get(clave) ?? 1;
                  return (
                    <div
                      key={clave}
                      className={`rounded-xl border p-3 transition-all ${
                        seleccionado
                          ? "border-brand-300 bg-brand-50"
                          : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggle(clave)}
                        className="flex w-full items-center gap-3 text-left"
                      >
                        <div
                          className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border-2 ${
                            seleccionado
                              ? "border-brand-500 bg-brand-500"
                              : "border-gray-300"
                          }`}
                        >
                          {seleccionado && (
                            <div className="h-2 w-2 rounded-full bg-white" />
                          )}
                        </div>
                        <span
                          className={`text-sm font-medium ${
                            seleccionado ? "text-brand-700" : "text-navy-700"
                          }`}
                        >
                          {etiqueta}
                        </span>
                      </button>

                      {seleccionado && (
                        <div className="mt-2 flex items-center gap-2 pl-7">
                          <span className="text-xs text-gray-500">
                            Equivale a
                          </span>
                          <input
                            type="number"
                            min="0"
                            step="0.25"
                            value={porciones}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              cambiarPorcion(
                                clave,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="w-20 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center text-sm text-navy-700 outline-none focus:border-brand-500"
                          />
                          <span className="text-xs text-gray-500">
                            porción(es) de este grupo
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}

                {filtradas.length === 0 && (
                  <div className="py-6 text-center text-sm text-gray-500">
                    No se encontraron grupos
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-gray-200 bg-lightPrimary p-5">
              <span className="whitespace-nowrap text-sm text-navy-700">
                {tempGrupos.length} grupo(s) seleccionado(s)
              </span>
              <button
                type="button"
                onClick={confirmar}
                className="whitespace-nowrap rounded-xl bg-brand-500 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-600"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ModalDetalleAlimento;
