import React, { useMemo, useState } from "react";
import {
  MdAdd,
  MdCheck,
  MdDelete,
  MdSchedule,
} from "react-icons/md";
import { ALIMENTOS } from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import {
  MEDIDAS_ETIQUETA,
  MEDIDAS_KEY,
  medidasParaGrupo,
  equivalenciaPorAlimento,
  calcularPorciones,
} from "data/equivalenciasPorciones";
import {
  resumenDia,
  consumoPorGrupos,
  energiaEstimada,
  requerimientoEnergia,
  ICONO_GRUPO,
} from "utils/comparacionPauta";
import type { ItemComida, TiempoComidaData } from "./components/TiempoComida";
import type { PlanNutricionalData } from "views/admin/plan/types";

interface Recordatorio24hProps {
  tiempos: TiempoComidaData[];
  onChange: (tiempos: TiempoComidaData[]) => void;
  pacienteId?: string;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIEMPOS_SUGERIDOS = [
  { nombre: "Desayuno", hora: "08:00" },
  { nombre: "Media mañana", hora: "11:00" },
  { nombre: "Almuerzo", hora: "" },
  { nombre: "Merienda", hora: "" },
  { nombre: "Cena", hora: "20:00" },
  { nombre: "Antes de dormir", hora: "22:30" },
];

const COLOR_GRUPO: Record<string, { bg: string; dot: string }> = {
  cereales: { bg: "#FDF3DC", dot: "#E8A33D" },
  verduras: { bg: "#E9F3E7", dot: "#4C9A3C" },
  frutas: { bg: "#FBEBE5", dot: "#E2703A" },
  lacteos: { bg: "#E4F0FA", dot: "#4A90D9" },
  proteinas_animales: { bg: "#DCE8F6", dot: "#1F4F9E" },
  proteinas_vegetales: { bg: "#E9F3E7", dot: "#5AA657" },
  grasas: { bg: "#FBF3DC", dot: "#D9A93B" },
  azucares: { bg: "#F4EFF6", dot: "#9E7FB8" },
  bebidas: { bg: "#E0F1F0", dot: "#3D9E96" },
};

const ETIQUETA_GRUPO_CORTO: Record<string, string> = {
  cereales: "Cereales y tubérculos",
  verduras: "Verduras y hortalizas",
  frutas: "Frutas",
  lacteos: "Lácteos",
  proteinas_animales: "Proteína (carnes y huevos)",
  proteinas_vegetales: "Leguminosas",
  grasas: "Grasas y aceites",
  azucares: "Azúcares y dulces",
  bebidas: "Bebidas",
};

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

function opcionesCantidad(grupo?: string, item?: ItemComida): { label: string; value: string }[] {
  const medidas = medidasParaGrupo(grupo);
  const cantidades = [0.5, 1, 1.5, 2, 2.5, 3, 4, 5];
  const opts: { label: string; value: string }[] = [];
  medidas.forEach((m) => {
    cantidades.forEach((c) => {
      const medidaLabel = etiquetaMedida(m.medida).toLowerCase();
      opts.push({
        label: `${formatearNum(c)} ${medidaLabel}`,
        value: `${c}|${m.medida}`,
      });
    });
  });
  if (
    item?.cantidadValor &&
    item?.medida &&
    !opts.some((o) => o.value === `${item.cantidadValor}|${item.medida}`)
  ) {
    opts.unshift({
      label: `${item.cantidadValor} ${etiquetaMedida(item.medida).toLowerCase()}`,
      value: `${item.cantidadValor}|${item.medida}`,
    });
  }
  return opts;
}

const Recordatorio24h: React.FC<Recordatorio24hProps> = ({ tiempos, onChange, pacienteId }) => {
  const [tiempoSeleccionadoId, setTiempoSeleccionadoId] = useState<string>("");

  const tiempoActual =
    tiempos.find((t) => t.id === tiempoSeleccionadoId) || tiempos[0] || null;

  const planPorciones: PlanNutricionalData | null = useMemo(() => {
    if (!pacienteId) return null;
    try {
      const raw = localStorage.getItem(`planesNutricionales_${pacienteId}`);
      if (!raw) return null;
      const planes = JSON.parse(raw);
      if (!Array.isArray(planes) || planes.length === 0) return null;
      const ultimo = planes.sort(
        (a: any, b: any) =>
          new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      )[0] as PlanNutricionalData;
      return ultimo;
    } catch {
      return null;
    }
  }, [pacienteId]);

  const filasResumen = resumenDia(tiempos, planPorciones);
  const consumo = consumoPorGrupos(tiempos);
  const energia = Math.round(energiaEstimada(consumo));
  const requerimiento = pacienteId ? requerimientoEnergia(pacienteId) : null;

  const agregarTiempo = (nombreSugerido?: string, horaSugerida?: string) => {
    const nuevo: TiempoComidaData = {
      id: generarId(),
      nombre: nombreSugerido ?? "Nuevo tiempo",
      hora: horaSugerida ?? "",
      observaciones: "",
      items: [],
    };
    onChange([...tiempos, nuevo]);
    setTiempoSeleccionadoId(nuevo.id);
  };

  const eliminarTiempo = (idT: string) => {
    const nuevos = tiempos.filter((t) => t.id !== idT);
    onChange(nuevos);
    if (tiempoSeleccionadoId === idT) setTiempoSeleccionadoId("");
  };

  const actualizarTiempoCampo = (idT: string, campo: "nombre" | "hora" | "observaciones", valor: string) => {
    onChange(tiempos.map((t) => (t.id === idT ? { ...t, [campo]: valor } : t)));
  };

  const actualizarItem = (idT: string, itemId: string, cambios: Partial<ItemComida>) => {
    onChange(
      tiempos.map((t) =>
        t.id === idT
          ? { ...t, items: t.items.map((it) => (it.id === itemId ? { ...it, ...cambios } : it)) }
          : t
      )
    );
  };

  const cambiarAlimento = (idT: string, itemId: string, texto: string) => {
    const alim = ALIMENTOS.find((a) => a.nombre.toLowerCase() === texto.trim().toLowerCase());
    actualizarItem(idT, itemId, {
      alimento: texto,
      alimentoId: alim?.id || "",
      grupoAlimento: alim?.grupo || "",
    });
  };

  const recalcularPorciones = (idT: string, itemId: string, cambios: Partial<ItemComida>) => {
    const t = tiempos.find((x) => x.id === idT);
    const it = t?.items.find((i) => i.id === itemId);
    if (!it) return;
    const final = { ...it, ...cambios };
    const porc = calcularPorciones(
      final.grupoAlimento,
      final.medida,
      final.cantidadValor,
      final.alimentoId
    );
    actualizarItem(idT, itemId, {
      ...cambios,
      porciones: porc > 0 ? String(porc) : "",
      cantidad: final.cantidadValor
        ? `${final.cantidadValor} ${etiquetaMedida(final.medida).toLowerCase()}`
        : "",
    });
  };

  const elegirCantidad = (idT: string, itemId: string, valor: string) => {
    const [cant, medida] = valor.split("|");
    recalcularPorciones(idT, itemId, { cantidadValor: cant, medida });
  };

  const eliminarItem = (idT: string, itemId: string) => {
    onChange(
      tiempos.map((t) =>
        t.id === idT ? { ...t, items: t.items.filter((it) => it.id !== itemId) } : t
      )
    );
  };

  const agregarItem = (idT: string) => {
    onChange(
      tiempos.map((t) =>
        t.id === idT ? { ...t, items: [...t.items, nuevoItem()] } : t
      )
    );
  };

  const chipTiempo = (sug: { nombre: string; hora: string }) => {
    const existe = tiempos.find(
      (t) => t.nombre.trim().toLowerCase() === sug.nombre.trim().toLowerCase()
    );
    const activo = existe?.id === tiempoActual?.id;
    return (
      <button
        key={sug.nombre}
        type="button"
        onClick={() => {
          if (existe) {
            setTiempoSeleccionadoId(existe.id);
          } else {
            agregarTiempo(sug.nombre, sug.hora);
          }
        }}
        className={
          "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition " +
          (activo
            ? "border-brand-500 bg-brand-500 text-white"
            : existe
              ? "border-green-400 bg-green-50 text-green-700 hover:bg-green-100"
              : "border-gray-200 bg-white text-gray-600 hover:border-brand-400 dark:border-white/10 dark:bg-navy-800 dark:text-white")
        }
      >
        {activo || existe ? <MdCheck className="h-3 w-3" /> : <MdAdd className="h-3 w-3" />}
        {sug.nombre} {sug.hora ? `• ${sug.hora}` : "+"}
      </button>
    );
  };

  const renderItem = (idT: string, item: ItemComida) => {
    const grupo = item.grupoAlimento as GrupoAlimento | undefined;
    const colores = grupo ? COLOR_GRUPO[grupo] : null;
    const especial = equivalenciaPorAlimento(item.alimentoId);
    const medidas = medidasParaGrupo(grupo);
    const medidaActual = item.medida || especial?.medida || medidas[0]?.medida || "";
    const porcNum = parseFloat(String(item.porciones ?? "").replace(",", "."));
    const opciones = opcionesCantidad(grupo, item);
    const valorCombo = item.cantidadValor && medidaActual ? `${item.cantidadValor}|${medidaActual}` : "";

    return (
      <div
        key={item.id}
        className="grid grid-cols-1 gap-3 rounded-xl border border-gray-100 bg-white p-3 sm:grid-cols-12 md:items-center dark:border-white/5 dark:bg-navy-800"
      >
        <div className="flex flex-col sm:col-span-4">
          <div className="flex items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-full"
              style={{ backgroundColor: colores?.dot || "#CCCCCC" }}
            />
            <input
              list={`dl-alim-${idT}`}
              type="text"
              value={item.alimento ?? ""}
              onChange={(e) => cambiarAlimento(idT, item.id, e.target.value)}
              placeholder="Alimento (ej: Arepa, Harina de maíz...)"
              className="w-full rounded-lg border-0 bg-transparent px-0 py-1 text-sm font-semibold text-navy-700 outline-none placeholder:font-normal placeholder:text-gray-400 dark:text-white"
            />
          </div>
          {especial?.nota && (
            <p className="ml-6 text-[11px] italic text-gray-400">{especial.nota}</p>
          )}
        </div>

        <div className="sm:col-span-3">
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            Cantidad consumida
          </label>
          <select
            value={valorCombo}
            onChange={(e) => elegirCantidad(idT, item.id, e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          >
            {opciones.length === 0 && <option value="">Seleccionar</option>}
            {opciones.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-4">
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            Equivalencias en porciones
          </label>
          <div
            className="inline-flex flex-col rounded-lg px-3 py-1.5 text-xs"
            style={{ backgroundColor: colores?.bg || "#F3F4F6" }}
          >
            <span className="font-bold" style={{ color: colores?.dot || "#6B7280" }}>
              {isNaN(porcNum) || porcNum <= 0 ? "—" : `${formatearNum(porcNum)} porción`}
            </span>
            <span className="text-[10px] text-gray-600 dark:text-gray-300">
              {grupo ? ETIQUETA_GRUPO_CORTO[grupo] || grupo : "Grupo no identificado"}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end sm:col-span-1">
          <button
            type="button"
            onClick={() => eliminarItem(idT, item.id)}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10"
            title="Quitar alimento"
          >
            <MdDelete className="h-4 w-4" />
          </button>
        </div>

        <datalist id={`dl-alim-${idT}`}>
          {ALIMENTOS.map((a) => (
            <option key={a.id} value={a.nombre} />
          ))}
        </datalist>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
      {/* Columna izquierda */}
      <div className="space-y-4">
        {/* Tiempo de comida */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-bold text-navy-700 dark:text-white">
                Tiempo de comida
              </label>
              <select
                value={tiempoActual?.id || ""}
                onChange={(e) => setTiempoSeleccionadoId(e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
              >
                {tiempos.length === 0 && <option value="">Sin tiempos registrados</option>}
                {tiempos.map((t) => (
                  <option key={t.id} value={t.id}>{t.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-700 dark:text-white">
                Hora
              </label>
              <input
                type="time"
                value={tiempoActual?.hora ?? ""}
                onChange={(e) => tiempoActual && actualizarTiempoCampo(tiempoActual.id, "hora", e.target.value)}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => tiempoActual && eliminarTiempo(tiempoActual.id)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10"
              title="Eliminar tiempo de comida"
            >
              <MdDelete className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => agregarTiempo()}
              className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-600 transition hover:bg-brand-100 dark:bg-white/5 dark:text-brand-300"
            >
              <MdAdd className="h-4 w-4" /> Agregar tiempo de comida
            </button>
          </div>

          {tiempoActual && (
            <>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-sm font-bold text-navy-700 dark:text-white">
                  Alimentos consumidos
                </h4>
              </div>

              {tiempoActual.items.length === 0 ? (
                <p className="mb-3 rounded-lg border border-dashed border-gray-200 p-4 text-center text-xs italic text-gray-400">
                  Aún no hay alimentos registrados para este tiempo.
                </p>
              ) : (
                <div className="space-y-2">
                  {tiempoActual.items.map((item) => renderItem(tiempoActual.id, item))}
                </div>
              )}

              <button
                type="button"
                onClick={() => agregarItem(tiempoActual.id)}
                className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-brand-300 px-4 py-2 text-sm font-semibold text-brand-500 transition hover:bg-brand-50"
              >
                <MdAdd className="h-4 w-4" /> Agregar alimento
              </button>

              <div className="mt-4">
                <label className="mb-1 block text-xs font-bold text-navy-700 dark:text-white">
                  Observaciones del tiempo de comida (opcional)
                </label>
                <textarea
                  value={tiempoActual.observaciones ?? ""}
                  onChange={(e) => actualizarTiempoCampo(tiempoActual.id, "observaciones", e.target.value)}
                  rows={2}
                  placeholder="Ej: Café negro sin azúcar..."
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                />
              </div>
            </>
          )}
        </div>

        {/* Agregar otro tiempo de comida */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">
            <MdSchedule className="h-4 w-4" /> Agregar otro tiempo de comida
          </p>
          <div className="flex flex-wrap gap-2">
            {TIEMPOS_SUGERIDOS.map((sug) => chipTiempo(sug))}
          </div>
        </div>
      </div>

      {/* Columna derecha: Resumen del día */}
      <div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
          <h4 className="text-base font-bold text-navy-700 dark:text-white">Resumen del día</h4>
          <p className="mb-3 text-xs text-gray-500">Total de porciones consumidas</p>

          <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-gray-400">
            <span>Grupo</span>
            <span className="flex gap-4">
              <span className="w-14 text-right">Consumido</span>
              <span className="w-14 text-right">Recomendado</span>
            </span>
          </div>

          <div className="space-y-1">
            {filasResumen.map((f) => {
              return (
                <div
                  key={f.clave}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5 odd:bg-gray-50 dark:odd:bg-navy-700/50"
                >
                  <span className="text-base leading-none">{ICONO_GRUPO[f.clave] || "•"}</span>
                  <span className="flex-1 text-xs font-semibold text-navy-700 dark:text-white">
                    {f.nombre}
                  </span>
                  <span className="w-14 text-right text-xs text-navy-700 dark:text-gray-300">
                    {f.consumido || "0"}
                  </span>
                  <span className="w-14 text-right text-xs text-navy-700 dark:text-gray-300">
                    {f.pauta || "0"}
                  </span>
                </div>
              );
            })}
          </div>

          {!planPorciones && (
            <p className="mt-2 text-[10px] italic text-gray-400">
              Sin plan guardado: recomendado en 0. Guarde un plan nutricional para comparar.
            </p>
          )}

          <div className="mt-4 rounded-xl bg-brand-50 p-3 dark:bg-brand-900/20">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">
                  Energía estimada
                </p>
                <p className="text-xl font-bold text-brand-600">{energia} kcal</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wide text-gray-500">
                  Requerimiento
                </p>
                <p className="text-xl font-bold text-navy-700 dark:text-white">
                  {requerimiento ?? "—"} kcal
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {}}
              className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand-500 hover:underline"
            >
              Ver detalle de macronutrientes <span aria-hidden="true">›</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Recordatorio24h;
