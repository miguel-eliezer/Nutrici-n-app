import React, { useEffect, useMemo, useState } from "react";
import { MdSearch, MdClose } from "react-icons/md";
import {
  EQUIVALENTES_ANAMNESIS,
  claveEquivalentePorGrupo,
  porcionesTipicasAlimento,
} from "utils/ingestaHabitual";
import { ALIMENTOS, gruposAlimento } from "data/alimentos";

interface ModalGrupoEquivalenteProps {
  alimentoId?: string;
  cantidadValor?: string;
  medida?: string;
  gruposEquivalentes?: string[];
  porcionesPorEquivalente?: Record<string, number>;
  onChange: (cambios: {
    gruposEquivalentes: string[];
    porcionesPorEquivalente: Record<string, number>;
  }) => void;
  placeholder?: string;
}

function formatearNum(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(2).replace(".", ",");
}

/** Guarda las porciones como TEXTO mientras se editan (evita que se borren "0.5" o "1,"). */
function aTexto(porciones?: Record<string, number>): Record<string, string> {
  const out: Record<string, string> = {};
  Object.entries(porciones || {}).forEach(([k, v]) => {
    out[k] = typeof v === "number" ? formatearNum(v) : String(v ?? "");
  });
  return out;
}

export const ModalGrupoEquivalente: React.FC<ModalGrupoEquivalenteProps> = ({
  alimentoId,
  cantidadValor,
  medida,
  gruposEquivalentes = [],
  porcionesPorEquivalente = {},
  onChange,
  placeholder = "Seleccionar grupo equivalente...",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [tempClaves, setTempClaves] = useState<string[]>(gruposEquivalentes);
  const [tempPorciones, setTempPorciones] = useState<Record<string, string>>(() =>
    aTexto(porcionesPorEquivalente),
  );

  // Porciones automáticas según el alimento y la cantidad/medida.
  const automaticas = useMemo(() => {
    const alim = alimentoId ? ALIMENTOS.find((a) => a.id === alimentoId) : undefined;
    if (!alim) return {} as Record<string, number>;
    const tipicas = porcionesTipicasAlimento(alim, medida, cantidadValor);
    const map: Record<string, number> = {};
    gruposAlimento(alim).forEach((g) => {
      const clave = claveEquivalentePorGrupo(g.grupo, alim.id);
      if (!clave) return;
      map[clave] = tipicas * g.porciones;
    });
    return map;
  }, [alimentoId, cantidadValor, medida]);

  // Se sincroniza SÓLO al abrir el modal. Antes dependía también de los props,
  // y como el padre crea arrays/objetos nuevos en cada render (o el prop llega
  // como `{}` por el valor por defecto), el efecto se disparaba mientras se
  // escribía y borraba las porciones: no dejaba editarlas.
  useEffect(() => {
    if (!isOpen) return;
    setTempClaves(gruposEquivalentes);
    setTempPorciones(aTexto(porcionesPorEquivalente));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const opciones = useMemo(() => [...EQUIVALENTES_ANAMNESIS], []);

  const filtradas = useMemo(
    () =>
      opciones.filter(
        (o) =>
          o.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
          o.grupo.toLowerCase().includes(busqueda.toLowerCase()) ||
          o.clave.toLowerCase().includes(busqueda.toLowerCase())
      ),
    [opciones, busqueda]
  );

  const porcionDeClave = (clave: string): string => {
    if (tempPorciones[clave] !== undefined) return tempPorciones[clave];
    if (automaticas[clave] !== undefined) return formatearNum(automaticas[clave]);
    return "";
  };

  const toggle = (clave: string) => {
    setTempClaves((prev) =>
      prev.includes(clave) ? prev.filter((c) => c !== clave) : [...prev, clave],
    );
  };

  const cambiarPorcion = (clave: string, texto: string) => {
    setTempPorciones((prev) => ({ ...prev, [clave]: texto }));
  };

  const parsePorcionInput = (valor: string): number => {
    const limpio = valor.replace(",", ".").trim();
    const num = parseFloat(limpio);
    return Number.isFinite(num) ? num : 0;
  };

  const limpiar = () => {
    setTempClaves([]);
    setTempPorciones({});
  };

  const confirmar = () => {
    const porciones: Record<string, number> = {};
    tempClaves.forEach((clave) => {
      const crudo = tempPorciones[clave];
      const valor =
        crudo !== undefined ? parsePorcionInput(crudo) : automaticas[clave] ?? 0;
      if (valor > 0) porciones[clave] = valor;
    });
    onChange({
      gruposEquivalentes: tempClaves,
      porcionesPorEquivalente: porciones,
    });
    setIsOpen(false);
    setBusqueda("");
  };

  const cancelar = () => {
    setTempClaves(gruposEquivalentes);
    setTempPorciones(aTexto(porcionesPorEquivalente));
    setIsOpen(false);
    setBusqueda("");
  };

  const etiquetaSeleccionada = useMemo(() => {
    if (tempClaves.length === 0) return placeholder;
    return tempClaves
      .map((v) => opciones.find((o) => o.clave === v)?.nombre || v)
      .join(", ");
  }, [tempClaves, opciones, placeholder]);

  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="flex h-auto min-h-[2.25rem] w-full items-center rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-left text-sm text-navy-700 outline-none transition hover:border-brand-500 focus:border-brand-500"
      >
        <span className="line-clamp-2">{etiquetaSeleccionada}</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="flex w-full max-w-md max-h-[90vh] flex-col overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-brand-200 bg-gradient-to-r from-brand-50 to-brand-100 p-5">
              <h3 className="text-lg font-bold text-brand-700">
                Grupos equivalentes
              </h3>
              <button
                type="button"
                onClick={cancelar}
                className="rounded-full p-2 text-gray-500 transition-all hover:bg-white/50 hover:text-brand-600"
              >
                <MdClose className="h-5 w-5" />
              </button>
            </div>

            {/* Buscador */}
            <div className="border-b border-gray-200 bg-white p-5">
              <div className="relative">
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
            </div>

            {/* Lista */}
            <div className="max-h-96 flex-1 overflow-y-auto bg-white p-3">
              <button
                type="button"
                onClick={limpiar}
                className={`mb-2 flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                  tempClaves.length === 0
                    ? "border-brand-300 bg-brand-50"
                    : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                }`}
              >
                <div
                  className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
                    tempClaves.length === 0
                      ? "border-brand-500 bg-brand-500"
                      : "border-gray-300"
                  }`}
                >
                  {tempClaves.length === 0 && (
                    <div className="h-2 w-2 rounded-full bg-white" />
                  )}
                </div>
                <span
                  className={`text-sm font-medium ${
                    tempClaves.length === 0 ? "text-brand-700" : "text-navy-700"
                  }`}
                >
                  Ninguno
                </span>
              </button>

              <div className="space-y-2">
                {filtradas.map((opcion) => {
                  const seleccionado = tempClaves.includes(opcion.clave);
                  const porcion = porcionDeClave(opcion.clave);
                  return (
                    <div
                      key={opcion.clave}
                      className={`rounded-xl border p-3 transition-all ${
                        seleccionado
                          ? "border-brand-300 bg-brand-50"
                          : "border-transparent hover:border-brand-300 hover:bg-brand-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggle(opcion.clave)}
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
                        <div className="flex flex-col">
                          <span
                            className={`text-sm font-medium ${
                              seleccionado ? "text-brand-700" : "text-navy-700"
                            }`}
                          >
                            {opcion.nombre}
                          </span>
                        </div>
                      </button>

                      {seleccionado && (
                        <div className="mt-2 flex items-center gap-2 pl-7">
                          <span className="text-xs text-gray-500">Porciones</span>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={porcion}
                            placeholder="0"
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              cambiarPorcion(opcion.clave, e.target.value)
                            }
                            className="w-20 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center text-sm text-navy-700 outline-none focus:border-brand-500"
                          />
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
                {tempClaves.length} grupo(s) seleccionado(s)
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

export default ModalGrupoEquivalente;
