import React, { useMemo } from "react";
import { MdDelete, MdFastfood, MdRestaurant } from "react-icons/md";
import { ALIMENTOS, GRUPOS, grupoPrincipal, gruposAlimento } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import { alimentosSugeridosPara } from "data/comidasPorTiempo";
import {
  MEDIDAS_ETIQUETA,
  MEDIDAS_KEY,
  medidasParaGrupo,
  equivalenciaPorAlimento,
  calcularPorciones,
} from "data/equivalenciasPorciones";
import {
  claveEquivalentePorGrupo,
  EQUIVALENTES_ANAMNESIS,
  porcionesEquivalentesItem,
  porcionesTipicasAlimento,
} from "utils/ingestaHabitual";

export interface ItemComida {
  id: string;
  alimento: string;
  alimentoId?: string;
  grupoAlimento?: string;
  cantidad: string;
  cantidadValor: string;
  medida: string;
  porciones: string;
  /** @deprecated usar gruposEquivalentes */
  grupoEquivalente?: string;
  gruposEquivalentes?: string[];
  /** Porciones manuales por clave equivalente (para ajuste fino por grupo). */
  porcionesPorEquivalente?: Record<string, number>;
  preparacion: string;
}

export interface TiempoComidaData {
  id: string;
  nombre: string;
  observaciones: string;
  hora: string;
  items: ItemComida[];
}

interface TiempoComidaProps {
  tiempo: TiempoComidaData;
  onChange: (tiempo: TiempoComidaData) => void;
  onEliminar: () => void;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

function nuevoItem(): ItemComida {
  return {
    id: generarId(),
    alimento: "",
    alimentoId: "",
    grupoAlimento: "",
    cantidad: "",
    cantidadValor: "",
    medida: "",
    porciones: "",
    preparacion: "",
  };
}

function etiquetaMedida(medida: string): string {
  return MEDIDAS_ETIQUETA[medida as MEDIDAS_KEY] || medida || "";
}

function formatearNum(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",");
}

const TiempoComida: React.FC<TiempoComidaProps> = ({ tiempo, onChange, onEliminar }) => {
  const actualizarCampo = (campo: keyof TiempoComidaData, valor: string) => {
    onChange({ ...tiempo, [campo]: valor });
  };

  const agregarItem = () => {
    onChange({ ...tiempo, items: [...tiempo.items, nuevoItem()] });
  };

  const actualizarItem = (itemId: string, campo: keyof ItemComida, valor: string) => {
    onChange({
      ...tiempo,
      items: tiempo.items.map((it) =>
        it.id === itemId ? { ...it, [campo]: valor } : it,
      ),
    });
  };

  const cambiarAlimento = (itemId: string, texto: string) => {
    const alim = ALIMENTOS.find((a) => a.nombre.toLowerCase() === texto.trim().toLowerCase());
    updateItem(itemId, {
      alimento: texto,
      alimentoId: alim?.id || "",
      grupoAlimento: grupoPrincipal(alim) || "",
    });
  };

  const updateItem = (itemId: string, cambios: Partial<ItemComida>) => {
    onChange({
      ...tiempo,
      items: tiempo.items.map((it) =>
        it.id === itemId ? { ...it, ...cambios } : it,
      ),
    });
  };

  const recalcularPorciones = (itemId: string, cambios: Partial<ItemComida>) => {
    const it = tiempo.items.find((i) => i.id === itemId);
    if (!it) return;
    const final = { ...it, ...cambios };
    const alim = final.alimentoId ? ALIMENTOS.find((a) => a.id === final.alimentoId) : undefined;
    const porc = alim
      ? porcionesTipicasAlimento(alim, final.medida, final.cantidadValor) *
        (gruposAlimento(alim)[0]?.porciones || 1)
      : calcularPorciones(
          final.grupoAlimento,
          final.medida,
          final.cantidadValor,
          final.alimentoId
        );
    const cantidadTexto = final.cantidadValor
      ? `${final.cantidadValor} ${etiquetaMedida(final.medida)}`
      : "";
    updateItem(itemId, { ...cambios, porciones: porc > 0 ? String(porc) : "", cantidad: cantidadTexto });
  };

  const eliminarItem = (itemId: string) => {
    onChange({
      ...tiempo,
      items: tiempo.items.filter((it) => it.id !== itemId),
    });
  };

  const datalistId = useMemo(() => `dl-alimentos-${tiempo.id}`, [tiempo.id]);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <MdRestaurant className="h-5 w-5 text-brand-500" />
          <input
            type="text"
            value={tiempo.nombre}
            onChange={(e) => actualizarCampo("nombre", e.target.value)}
            placeholder="Nombre del tiempo (ej: Desayuno, Merienda, Snack)"
            className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={tiempo.hora}
            onChange={(e) => actualizarCampo("hora", e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          />
          <button
            type="button"
            onClick={onEliminar}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10"
            title="Eliminar tiempo de comida"
          >
            <MdDelete className="h-5 w-5" />
          </button>
        </div>
      </div>

      {tiempo.items.length === 0 ? (
        <p className="mb-3 text-xs italic text-gray-400">
          Aún no hay alimentos registrados para este tiempo.
        </p>
      ) : (
        <div className="mb-3 space-y-2">
          {tiempo.items.map((item) => {
            const grupo = item.grupoAlimento as GrupoAlimento | undefined;
            const medidas = medidasParaGrupo(grupo);
            const especial = equivalenciaPorAlimento(item.alimentoId);
            const medidaActual = item.medida || especial?.medida || medidas[0]?.medida || "";
            return (
              <div
                key={item.id}
                className="rounded-lg border border-gray-100 bg-gray-50 p-2 dark:border-white/5 dark:bg-navy-700"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <input
                      list={datalistId}
                      type="text"
                      value={item.alimento ?? ""}
                      onChange={(e) => cambiarAlimento(item.id, e.target.value)}
                      placeholder="Alimento (ej: Harina de maíz, Arepa...)"
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                    {item.alimentoId && (() => {
                      const alim = ALIMENTOS.find((a) => a.id === item.alimentoId);
                      if (!alim) return null;
                      const entradas = Object.entries(
                        porcionesEquivalentesItem(item)
                      ).filter(([, cantidad]) => (cantidad || 0) > 0);
                      if (entradas.length === 0) {
                        const g = grupoPrincipal(alim);
                        return g ? (
                          <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-brand-500">
                            <MdFastfood className="h-3 w-3" />
                            {GRUPOS[g]}
                          </p>
                        ) : null;
                      }
                      return (
                        <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px]">
                          <MdFastfood className="h-3 w-3 text-brand-500" />
                          {entradas.map(([clave, cantidad], i) => {
                            const eq = EQUIVALENTES_ANAMNESIS.find((e) => e.clave === clave);
                            return (
                              <span key={clave} className="font-semibold text-brand-500">
                                {eq?.nombre || clave}: {formatearNum(cantidad || 0)}
                                {i < entradas.length - 1 && (
                                  <span className="mx-1 text-gray-400">·</span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                  <input
                    type="number"
                    step="0.5"
                    value={item.cantidadValor ?? ""}
                    onChange={(e) => recalcularPorciones(item.id, { cantidadValor: e.target.value })}
                    placeholder="Cantidad"
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-2"
                  />
                  <select
                    value={medidaActual}
                    onChange={(e) => recalcularPorciones(item.id, { medida: e.target.value })}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-2"
                  >
                    {medidas.length === 0 && <option value="">Medida</option>}
                    {medidas.map((m) => (
                      <option key={m.medida} value={m.medida}>{m.etiqueta}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-1 sm:col-span-1">
                    <label className="text-xs font-semibold text-gray-500">=</label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={item.porciones ?? ""}
                      onChange={(e) => updateItem(item.id, { porciones: e.target.value })}
                      placeholder="Porc."
                      className="w-full rounded-lg border border-brand-200 bg-brand-50 px-2 py-2 text-sm font-semibold text-brand-700 outline-none focus:border-brand-500 dark:border-brand-700 dark:bg-brand-900/20 dark:text-brand-300"
                    />
                  </div>
                  <div className="flex items-center text-xs font-medium text-gray-600">
                    porciones
                  </div>
                  <input
                    type="text"
                    value={item.preparacion ?? ""}
                    onChange={(e) => actualizarItem(item.id, "preparacion", e.target.value)}
                    placeholder="Preparación"
                    className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => eliminarItem(item.id)}
                    className="flex items-center justify-center rounded-lg bg-red-50 px-2 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10 sm:col-span-1"
                    title="Quitar alimento"
                  >
                    <MdDelete className="h-4 w-4" />
                  </button>
                </div>
                {especial?.nota && (
                  <p className="mt-1 text-[11px] italic text-gray-500">{especial.nota}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <datalist id={datalistId}>
        {alimentosSugeridosPara(tiempo.nombre).map((a) => (
          <option key={a.id} value={a.nombre}>{GRUPOS[grupoPrincipal(a)!]}</option>
        ))}
      </datalist>

      <button
        type="button"
        onClick={agregarItem}
        className="rounded-lg bg-brand-50 px-4 py-2 text-xs font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-white/5 dark:text-brand-300"
      >
        + Agregar alimento
      </button>
    </div>
  );
};

export default TiempoComida;
