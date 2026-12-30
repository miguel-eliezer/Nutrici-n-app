import React, { useMemo, useState, useEffect } from "react";
import {
  MdAdd,
  MdCheck,
  MdDelete,
  MdSchedule,
} from "react-icons/md";
import {
  ALIMENTOS,
  buscarAlimento,
  buscarAlimentoSeguro,
  grupoPrincipal,
  gruposAlimento,
  normalizarMedida,
  medidaDePorcion,
  cantidadPorPorcionTipica,
  subgrupoDeAlimento,
} from "data/alimentos";
import type { GrupoAlimento } from "data/alimentos";
import { alimentosSugeridosPara } from "data/comidasPorTiempo";
import {
  MEDIDAS_ETIQUETA,
  MEDIDA_DEFAULT_POR_GRUPO,
  medidasParaGrupo,
  equivalenciaPorAlimento,
  calcularPorciones,
  cantidadDefaultPorMedida,
  ETIQUETA_UNIDAD_POR_ALIMENTO,
} from "data/equivalenciasPorciones";
import {
  resumenDia,
  consumoPorGrupos,
  requerimientoEnergia,
  ICONO_GRUPO,
} from "utils/comparacionPauta";
import { desgloseProteinas } from "utils/desgloseProteinas";
import {
  calcularIngestaHabitual,
  claveEquivalentePorGrupo,
  clavesEquivalentesAlimento,
  EQUIVALENTES_ANAMNESIS,
  equivalenteDeItem,
  porcionesEquivalentesItem,
  porcionesTipicasAlimento,
  kcalDelItem,
} from "utils/ingestaHabitual";
import type { ItemComida, TiempoComidaData } from "./components/TiempoComida";
import { ModalGrupoEquivalente } from "./components/ModalGrupoEquivalente";
import type { PlanNutricionalData } from "views/admin/plan/types";

interface Recordatorio24hProps {
  tiempos: TiempoComidaData[];
  onChange: (tiempos: TiempoComidaData[]) => void;
  pacienteId?: string;
  recomendados?: Record<string, number | string>;
  onRecomendadosChange?: (rec: Record<string, number | string>) => void;
  observacion?: string;
  onObservacionChange?: (valor: string) => void;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const TIEMPOS_SUGERIDOS = [
  { nombre: "Desayuno", hora: "08:00" },
  { nombre: "Media mañana", hora: "11:00" },
  { nombre: "Almuerzo", hora: "" },
  { nombre: "Merienda de la tarde", hora: "16:30" },
  { nombre: "Cena", hora: "20:00" },
  { nombre: "Merienda nocturna", hora: "22:00" },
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
  lipidos: { bg: "#F1EAD9", dot: "#B8860B" },
  azucares: { bg: "#F4EFF6", dot: "#9E7FB8" },
  bebidas: { bg: "#E0F1F0", dot: "#3D9E96" },
};

// Alineado con la fuente canónica `GRUPOS` (data/alimentos).
const ETIQUETA_GRUPO_CORTO: Record<string, string> = {
  cereales: "Cereales, tubérculos y derivados",
  verduras: "Verduras y hortalizas",
  frutas: "Frutas",
  lacteos: "Lácteos y derivados",
  proteinas_animales: "Carnes, pescados y huevos",
  proteinas_vegetales: "Legumbres y semillas",
  grasas: "Aceites y grasas",
  lipidos: "Alimentos ricos en lípidos",
  azucares: "Azúcares y dulces",
  bebidas: "Bebidas",
};

const NOMBRE_EQUIVALENTE_RESUMEN: Record<string, string> = {
  azucar: "azúcar",
  bebidas: "bebidas",
  lacteos_ag: "lácteos",
  lacteos_mg: "lácteos",
  lacteos_bg: "lácteos",
  cereales: "cereales",
  verduras_color: "verduras",
  verduras_verdes: "verduras",
  frutas: "frutas",
  carnes_ag: "carnes altas en grasa",
  carnes_bg: "carnes bajas en grasa",
  leguminosas: "leguminosas",
  grasas: "grasas",
  aceites: "aceites",
};

function nombreEquivalenteResumen(clave: string, nombreDefault: string): string {
  return NOMBRE_EQUIVALENTE_RESUMEN[clave] || nombreDefault.toLowerCase();
}

const GRUPO_VISUAL_POR_EQUIVALENTE: Record<string, GrupoAlimento> = {
  cereales: "cereales",
  verduras_color: "verduras",
  verduras_verdes: "verduras",
  frutas: "frutas",
  carnes_ag: "proteinas_animales",
  carnes_bg: "proteinas_animales",
  leguminosas: "proteinas_vegetales",
  lacteos_ag: "lacteos",
  lacteos_mg: "lacteos",
  lacteos_bg: "lacteos",
  grasas: "lipidos",
  aceites: "grasas",
  azucar: "azucares",
  bebidas: "bebidas",
};

function grupoVisualDesdeEquivalente(clave?: string): GrupoAlimento | undefined {
  return clave ? GRUPO_VISUAL_POR_EQUIVALENTE[clave] : undefined;
}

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
  if (!medida) return "";
  const canon = normalizarMedida(medida);
  return MEDIDAS_ETIQUETA[canon] || MEDIDAS_ETIQUETA[medida] || canon || medida;
}

function formatearNum(valor: number): string {
  return Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",");
}

function opcionesCantidad(grupo?: string, item?: ItemComida): { label: string; value: string }[] {
  const medidas = [...medidasParaGrupo(grupo)];
  const esp = equivalenciaPorAlimento(item?.alimentoId);
  if (esp && !medidas.some((m) => m.medida === esp.medida)) {
    medidas.push({
      medida: esp.medida,
      etiqueta: MEDIDAS_ETIQUETA[esp.medida] || esp.medida,
      cantidadPorPorcion: 1,
    });
  }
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

const Recordatorio24h: React.FC<Recordatorio24hProps> = ({ tiempos, onChange, pacienteId, recomendados, onRecomendadosChange, observacion, onObservacionChange }) => {
  const [tiempoSeleccionadoId, setTiempoSeleccionadoId] = useState<string>("");

  // Backfill: completa grupoAlimento/alimentoId/porciones de items guardados
  // que no traían esos campos. Sólo clasifica con coincidencia SEGURA (exacta
  // o prefijo): un texto libre nunca debe quedar adivinado como otro alimento
  // (p. ej. una fruta) porque el resumen terminaría mostrando grupos que nunca
  // se registraron. La corrección manual de "Grupo equivalente" se respeta.
  useEffect(() => {
    let cambio = false;
    const nuevos = tiempos.map((t) => ({
      ...t,
      items: t.items.map((it) => {
        if (it.grupoEquivalente || (it.gruposEquivalentes && it.gruposEquivalentes.length > 0)) return it;
        const alim = buscarAlimentoSeguro(it.alimento ?? "");
        if (!alim) {
          if (it.grupoAlimento || it.alimentoId) {
            cambio = true;
            return { ...it, grupoAlimento: "", alimentoId: "" };
          }
          return it;
        }
        // El item ya está clasificado: no se toca. Así se respeta lo que la
        // profesional escribió (incluido dejar la porción vacía a propósito);
        // sólo se rellenan los registros viejos que no traían `porciones`.
        if (it.grupoAlimento && it.alimentoId && it.porciones !== undefined) return it;
        const esp = equivalenciaPorAlimento(alim.id);
        const grupoAlim = grupoPrincipal(alim);
        const medida =
          it.medida ||
          alim.medida ||
          (esp ? esp.medida : MEDIDA_DEFAULT_POR_GRUPO[grupoAlim!]) ||
          "";
        const cant = it.cantidadValor || "";
        const porc = cant
          ? porcionesTipicasAlimento(alim, medida, cant) *
            (gruposAlimento(alim)[0]?.porciones || 1)
          : 0;
        const porciones = porc > 0 ? String(porc) : it.porciones || "";
        const cantidad =
          cant && medida
            ? `${cant} ${etiquetaMedida(medida).toLowerCase()}`
            : it.cantidad;
        const nuevo = {
          ...it,
          grupoAlimento: grupoAlim,
          alimentoId: alim.id,
          medida,
          porciones,
          cantidad,
        };
        if (
          nuevo.grupoAlimento !== it.grupoAlimento ||
          nuevo.alimentoId !== it.alimentoId ||
          nuevo.medida !== it.medida ||
          nuevo.porciones !== it.porciones ||
          nuevo.cantidad !== it.cantidad
        ) {
          cambio = true;
          return nuevo;
        }
        return it;
      }),
    }));
    if (cambio) onChange(nuevos);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tiempos]);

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

  const filasResumen = resumenDia(tiempos, planPorciones, recomendados);
  const consumo = consumoPorGrupos(tiempos);
  const desglose = desgloseProteinas(tiempos);
  const resumenIngesta = calcularIngestaHabitual(tiempos);
  const energia = resumenIngesta.kcal;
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
    const alim = buscarAlimento(texto);
    const grupoAlim = grupoPrincipal(alim);
    const especial = equivalenciaPorAlimento(alim?.id);
    const medida =
      alim?.medida ||
      (alim && especial
        ? especial.medida
        : alim
        ? MEDIDA_DEFAULT_POR_GRUPO[grupoAlim!]
        : "");
    const cantidadValor = alim
      ? String(cantidadDefaultPorMedida(grupoAlim, medida, alim.id))
      : "";
    const gruposEquivalentes = alim ? clavesEquivalentesAlimento({ alimentoId: alim.id }) : [];
    const porcionesPorEquivalente = alim
      ? (porcionesEquivalentesItem({
          alimentoId: alim.id,
          cantidadValor,
          medida,
          gruposEquivalentes,
        }) as Record<string, number>)
      : {};
    actualizarItem(idT, itemId, {
      alimento: texto,
      alimentoId: alim?.id || "",
      grupoAlimento: grupoAlim || "",
      gruposEquivalentes,
      porcionesPorEquivalente,
      medida,
      cantidadValor,
      cantidad:
        cantidadValor && medida
          ? `${cantidadValor} ${etiquetaMedida(medida).toLowerCase()}`
          : "",
    });
  };


  const recalcularPorciones = (idT: string, itemId: string, cambios: Partial<ItemComida>) => {
    const t = tiempos.find((x) => x.id === idT);
    const it = t?.items.find((i) => i.id === itemId);
    if (!it) return;
    const final = { ...it, ...cambios };
    const alim = final.alimentoId ? ALIMENTOS.find((a) => a.id === final.alimentoId) : undefined;
    const porcionesPorEquivalente = alim
      ? (porcionesEquivalentesItem({
          ...final,
          alimentoId: alim.id,
        }) as Record<string, number>)
      : undefined;
    actualizarItem(idT, itemId, {
      ...cambios,
      porcionesPorEquivalente,
      cantidad: final.cantidadValor
        ? `${final.cantidadValor} ${etiquetaMedida(final.medida).toLowerCase()}`
        : "",
    });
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
    return (
      <button
        key={sug.nombre}
        type="button"
        onClick={() => {
          if (!existe) agregarTiempo(sug.nombre, sug.hora);
        }}
        disabled={!!existe}
        className={
          "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition " +
          (existe
            ? "cursor-default border-green-400 bg-green-50 text-green-700 dark:bg-green-500/10"
            : "border-gray-200 bg-white text-gray-600 hover:border-brand-400 dark:border-white/10 dark:bg-navy-800 dark:text-white")
        }
      >
        {existe ? <MdCheck className="h-3 w-3" /> : <MdAdd className="h-3 w-3" />}
        {sug.nombre} {sug.hora ? `• ${sug.hora}` : "+"}
      </button>
    );
  };

  const renderItem = (idT: string, item: ItemComida) => {
    const alimRender = buscarAlimentoSeguro(item.alimento ?? "");
    // Sugerencias filtradas por el tiempo de comida (no bloquea lo escrito a mano)
    const nombreTiempo = tiempos.find((t) => t.id === idT)?.nombre ?? "";
    const alimentosSugeridos = alimentosSugeridosPara(nombreTiempo);
    const grupoEquivalenteVisual = item.gruposEquivalentes?.[0] || item.grupoEquivalente;
    const grupo = (
      grupoVisualDesdeEquivalente(grupoEquivalenteVisual) || item.grupoAlimento || grupoPrincipal(alimRender) || ""
    ) as GrupoAlimento | undefined;
    const colores = grupo ? COLOR_GRUPO[grupo] : null;
    const especial = equivalenciaPorAlimento(item.alimentoId || alimRender?.id);
    const medidas = medidasParaGrupo(grupo);
    // Medida propia del alimento declarada en su porción típica ("2 cdas",
    // "1 bola"): se agrega a la lista si el grupo no la tiene, para poder
    // registrar la cantidad tal como está en el catálogo.
    const medidaPropia = normalizarMedida(
      medidaDePorcion(alimRender?.porcion) || alimRender?.medida || ""
    );
    const cantPropia = medidaPropia ? cantidadPorPorcionTipica(alimRender?.porcion) ?? 1 : 1;
    const listaMedidas = [
      ...medidas,
      ...(alimRender?.medida &&
      !medidas.some((m) => normalizarMedida(m.medida) === normalizarMedida(alimRender.medida))
        ? [
            {
              medida: normalizarMedida(alimRender.medida),
              etiqueta:
                (MEDIDAS_ETIQUETA as Record<string, string>)[normalizarMedida(alimRender.medida)] ||
                alimRender.medida,
              cantidadPorPorcion: 1,
            },
          ]
        : []),
      ...(medidaPropia &&
      !medidas.some((m) => normalizarMedida(m.medida) === medidaPropia)
        ? [
            {
              medida: medidaPropia,
              etiqueta:
                (MEDIDAS_ETIQUETA as Record<string, string>)[medidaPropia] || medidaPropia,
              cantidadPorPorcion: cantPropia,
            },
          ]
        : []),
      ...(especial && !medidas.some((m) => normalizarMedida(m.medida) === normalizarMedida(especial.medida))
        ? [
            {
              medida: normalizarMedida(especial.medida),
              etiqueta:
                (MEDIDAS_ETIQUETA as Record<string, string>)[normalizarMedida(especial.medida)] ||
                especial.medida,
              cantidadPorPorcion: 1,
            },
          ]
        : []),
    ];
    // La medida guardada puede venir en plural o en otra forma ("tazas" vs
    // "taza"): se alinea con la opción existente para que el select la muestre.
    const medidaBruta = item.medida || especial?.medida || medidas[0]?.medida || "";
    const medidaActual = medidaBruta
      ? (listaMedidas.find((m) => normalizarMedida(m.medida) === normalizarMedida(medidaBruta))
          ?.medida || medidaBruta)
      : "";
    const porcCalculada = calcularPorciones(
      grupo,
      medidaActual,
      item.cantidadValor,
      item.alimentoId || alimRender?.id
    );
    const porcNum = item.porciones
      ? parseFloat(String(item.porciones).replace(",", "."))
      : porcCalculada;
    const equivalente = equivalenteDeItem(item);
    const porcionesPorEquivalente = item.alimentoId
      ? porcionesEquivalentesItem(item)
      : {};
    let kcalItem = kcalDelItem(item, alimRender);
    if (kcalItem === 0 && item.alimentoId && Object.keys(porcionesPorEquivalente).length > 0) {
      kcalItem = Math.round(
        Object.entries(porcionesPorEquivalente).reduce((acc, [clave, cantidad]) => {
          const eq = EQUIVALENTES_ANAMNESIS.find((e) => e.clave === clave);
          return acc + (cantidad || 0) * (eq?.kcal || 0);
        }, 0)
      );
    } else if (kcalItem === 0 && !isNaN(porcNum) && porcNum > 0) {
      kcalItem = Math.round(porcNum * (equivalente?.kcal || 0));
    }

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
            <div className="flex flex-col">
              <input
                list={`dl-alim-${idT}`}
                type="text"
                defaultValue={item.alimento ?? ""}
                key={`${item.id}-food`}
                onInput={(e) => {
                  const texto = (e.target as HTMLInputElement).value;
                  const val = texto.trim();
                  // Sólo se asigna alimento/grupo con coincidencia segura
                  // (exacta o prefijo): mientras se escribe texto libre no se
                  // debe adivinar un alimento (p. ej. "Piña" al escribir
                  // "pizza…") y dejarlo clasificado como fruta.
                  const alim = buscarAlimentoSeguro(val);
                  if (alim) {
                    const especial = equivalenciaPorAlimento(alim.id);
                    const grupoAlim = grupoPrincipal(alim);
                    const grupoMedidas = medidasParaGrupo(grupoAlim);
                    const esNuevo = alim.id !== item.alimentoId && !!item.alimentoId;
                    const nuevaMedida = alim.medida || especial?.medida || grupoMedidas[0]?.medida || "";
                    const nuevaCantidad = esNuevo ? "" : item.cantidadValor;
                    const nuevosGrupos = clavesEquivalentesAlimento({ alimentoId: alim.id });
                    const porcionesPorEquivalente = (porcionesEquivalentesItem({
                      alimentoId: alim.id,
                      cantidadValor: nuevaCantidad,
                      medida: nuevaMedida,
                      gruposEquivalentes: nuevosGrupos,
                    }) as Record<string, number>) || {};
                    actualizarItem(idT, item.id, {
                      alimento: texto,
                      alimentoId: alim.id,
                      grupoAlimento: grupoAlim,
                      gruposEquivalentes: nuevosGrupos,
                      porcionesPorEquivalente,
                      medida: nuevaMedida,
                      ...(esNuevo ? { cantidadValor: "" } : {}),
                    });
                  } else if (item.alimentoId || item.grupoAlimento) {
                    // El texto ya no corresponde a un alimento del catálogo:
                    // se retira la clasificación para que el resumen no cuente
                    // un grupo que nunca se registró.
                    actualizarItem(idT, item.id, {
                      alimento: texto,
                      alimentoId: "",
                      grupoAlimento: "",
                      medida: "",
                    });
                  } else {
                    actualizarItem(idT, item.id, { alimento: texto });
                  }
                }}
                placeholder="Alimento (ej: Arepa, Harina de maíz...)"
                className="w-full rounded-lg border-0 bg-transparent px-0 py-1 text-sm font-semibold text-navy-700 outline-none placeholder:font-normal placeholder:text-gray-400 dark:text-white"
              />
              {item.alimentoId && (() => {
                if (alimRender?.calorias) {
                  return (
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">
                      {alimRender.calorias} kcal por{" "}
                      {alimRender.porcion || etiquetaMedida(alimRender.medida || "").toLowerCase()}
                    </span>
                  );
                }
                if (equivalente) {
                  return (
                    <span className="text-[11px] text-gray-400 dark:text-gray-500">
                      {equivalente.kcal} kcal por porción equivalente · {equivalente.grupo}
                    </span>
                  );
                }
                return null;
              })()}
            </div>
          </div>
          {especial?.nota && (
            <p className="ml-6 text-[11px] italic text-gray-400">{especial.nota}</p>
          )}
          {subgrupoDeAlimento(alimRender) && (
            <p className="ml-6 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
              Subgrupo: {subgrupoDeAlimento(alimRender)}
            </p>
          )}
          {kcalItem > 0 && (
            <span className="ml-6 inline-flex w-fit items-center rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
              ≈ {kcalItem} kcal
            </span>
          )}
        </div>

        <div className="flex gap-2 sm:col-span-4">
          <div className="flex-1">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
              Cantidad
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={item.cantidadValor ?? ""}
              onChange={(e) => recalcularPorciones(idT, item.id, { cantidadValor: e.target.value })}
              placeholder="0"
              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
            />
          </div>
          <div className="w-36">
            <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
              Medida
            </label>
            <select
              value={medidaActual}
              onChange={(e) => recalcularPorciones(idT, item.id, { medida: e.target.value })}
              className="w-full rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
            >
              {listaMedidas.length === 0 && <option value="">—</option>}
              {listaMedidas.map((m) => {
                const etiquetaCustom = m.medida === "unidades" && (item.alimentoId || alimRender?.id)
                  ? ETIQUETA_UNIDAD_POR_ALIMENTO[item.alimentoId || alimRender?.id || ""]
                  : undefined;
                return (
                  <option key={m.medida} value={m.medida}>
                    {etiquetaCustom || m.etiqueta}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="sm:col-span-4 sm:border-l sm:border-gray-100 sm:pl-4 dark:sm:border-white/10">
          <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-400">
            Equivalencias en porciones
          </label>
          <div
            className="inline-flex flex-col rounded-lg px-3 py-1.5 text-xs"
            style={{ backgroundColor: colores?.bg || "#F3F4F6" }}
          >
            {item.alimentoId ? (() => {
              const entradas = Object.entries(porcionesPorEquivalente).filter(
                ([, cantidad]) => (cantidad || 0) > 0
              );
              if (entradas.length > 0) {
                return (
                  <>
                    {entradas.map(([clave, cantidad]) => {
                      const eq = EQUIVALENTES_ANAMNESIS.find((e) => e.clave === clave);
                      return (
                        <span
                          key={clave}
                          className="font-bold"
                          style={{ color: colores?.dot || "#6B7280" }}
                        >
                          {formatearNum(cantidad || 0)} {(cantidad || 0) === 1 ? "porción" : "porciones"} · {eq?.nombre || clave}
                        </span>
                      );
                    })}
                    {kcalItem > 0 && (
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {kcalItem.toLocaleString("es")} kcal
                      </span>
                    )}
                  </>
                );
              }
              const clavesAlim = clavesEquivalentesAlimento(item);
              if (clavesAlim.length > 0) {
                return (
                  <>
                    {clavesAlim.map((clave) => {
                      const eq = EQUIVALENTES_ANAMNESIS.find((e) => e.clave === clave);
                      return (
                        <span
                          key={clave}
                          className="font-bold"
                          style={{ color: colores?.dot || "#6B7280" }}
                        >
                          {eq?.nombre || clave}
                        </span>
                      );
                    })}
                    {equivalente?.kcal && (
                      <span className="text-[11px] text-gray-500 dark:text-gray-400">
                        {equivalente.kcal} kcal/porción
                      </span>
                    )}
                  </>
                );
              }
              return (
                <>
                  <span className="font-bold text-gray-400">
                    {equivalente?.kcal ? `${equivalente.kcal} kcal/porción` : "—"}
                  </span>
                  <span className="text-[10px] text-gray-600 dark:text-gray-300">
                    {equivalente?.nombre || "Ingrese cantidad"}
                  </span>
                </>
              );
            })() : (
              <span className="font-bold text-gray-400">—</span>
            )}
          </div>

          {alimRender && gruposAlimento(alimRender).length > 0 && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
              <span className="font-medium text-navy-700 dark:text-white">
                {alimRender.cantidad || 1} {etiquetaMedida(alimRender.medida).toLowerCase()}
              </span>{" "}
              ={" "}
              {gruposAlimento(alimRender)
                .map((g) => {
                  const clave = claveEquivalentePorGrupo(g.grupo, alimRender.id);
                  const eq = clave
                    ? EQUIVALENTES_ANAMNESIS.find((e) => e.clave === clave)
                    : undefined;
                  const nombre = nombreEquivalenteResumen(clave || g.grupo, eq?.nombre || g.grupo);
                  const porcion = g.porciones;
                  return `${porcion} ${porcion === 1 ? "porción" : "porciones"} ${nombre}`;
                })
                .join(" + ")}
            </p>
          )}

          <div className="mt-2 grid grid-cols-1 gap-2">
            <label className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
              Grupos equivalentes
              <div className="mt-1">
                <ModalGrupoEquivalente
                  alimentoId={item.alimentoId}
                  cantidadValor={item.cantidadValor}
                  medida={item.medida}
                  gruposEquivalentes={
                    item.gruposEquivalentes ||
                    (item.grupoEquivalente ? [item.grupoEquivalente] : [])
                  }
                  porcionesPorEquivalente={item.porcionesPorEquivalente}
                  onChange={({ gruposEquivalentes, porcionesPorEquivalente }) =>
                    actualizarItem(idT, item.id, {
                      gruposEquivalentes,
                      porcionesPorEquivalente,
                      grupoAlimento:
                        grupoVisualDesdeEquivalente(gruposEquivalentes[0]) ||
                        item.grupoAlimento,
                      grupoEquivalente: undefined,
                    })
                  }
                />
              </div>
            </label>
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
          {alimentosSugeridos.map((a) => (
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
        {/* Tiempos de comida (todos visibles y editables a la vez) */}
        {tiempos.length === 0 && (
          <p className="rounded-lg border border-dashed border-gray-200 p-4 text-center text-xs italic text-gray-400">
            Aún no hay tiempos de comida registrados. Use las sugerencias de abajo para agregar uno.
          </p>
        )}

        {tiempos.map((t) => (
          <div key={t.id} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
            <div className="mb-3 flex flex-wrap items-end gap-3">
              <div className="flex-1">
                <label className="mb-1 block text-xs font-bold text-navy-700 dark:text-white">
                  Tiempo de comida
                </label>
                <input
                  type="text"
                  list="dl-tiempos"
                  value={t.nombre}
                  onChange={(e) => actualizarTiempoCampo(t.id, "nombre", e.target.value)}
                  placeholder="Ej: Desayuno"
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-navy-700 dark:text-white">
                  Hora
                </label>
                <input
                  type="time"
                  value={t.hora ?? ""}
                  onChange={(e) => actualizarTiempoCampo(t.id, "hora", e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => eliminarTiempo(t.id)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10"
                title="Eliminar tiempo de comida"
              >
                <MdDelete className="h-4 w-4" />
              </button>
            </div>

            <h4 className="mb-2 text-sm font-bold text-navy-700 dark:text-white">
              Alimentos consumidos
            </h4>

            {t.items.length === 0 ? (
              <p className="mb-3 rounded-lg border border-dashed border-gray-200 p-4 text-center text-xs italic text-gray-400">
                Aún no hay alimentos registrados para este tiempo.
              </p>
            ) : (
              <div className="space-y-2">
                {t.items.map((item) => renderItem(t.id, item))}
              </div>
            )}

            <button
              type="button"
              onClick={() => agregarItem(t.id)}
              className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-brand-300 px-4 py-2 text-sm font-semibold text-brand-500 transition hover:bg-brand-50"
            >
              <MdAdd className="h-4 w-4" /> Agregar alimento
            </button>
          </div>
        ))}

        <datalist id="dl-tiempos">
          {TIEMPOS_SUGERIDOS.map((s) => (
            <option key={s.nombre} value={s.nombre} />
          ))}
        </datalist>

        {/* Agregar otro tiempo de comida */}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-gray-500">
            <MdSchedule className="h-4 w-4" /> Agregar otro tiempo de comida
          </p>
          <div className="flex flex-wrap gap-2">
            {TIEMPOS_SUGERIDOS.map((sug) => chipTiempo(sug))}
          </div>
        </div>

        {/* Observaciones generales de la anamnesis */}
        <div className="mt-4">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
            Observaciones de la Anamnesis Alimentaria
          </label>
          <textarea
            value={observacion ?? ""}
            onChange={(e) => onObservacionChange?.(e.target.value)}
            rows={5}
            placeholder="Describa las observaciones generales de la anamnesis alimentaria del paciente..."
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          />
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
              const valorGuardado = recomendados?.[f.clave];
              // Grupos sin pauta (bebidas): sin valor guardado queda vacío y
              // se muestra "Libre" en vez de un 0 que parecería recomendación.
              const valorRecomendado =
                valorGuardado !== undefined
                  ? Number(valorGuardado)
                  : f.sinPauta
                  ? null
                  : f.pauta;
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
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={valorRecomendado ?? ""}
                    placeholder={f.sinPauta ? "Libre" : ""}
                    onChange={(e) => {
                      const val = e.target.value === "" ? 0 : parseFloat(e.target.value);
                      if (onRecomendadosChange) {
                        onRecomendadosChange({ ...recomendados, [f.clave]: val });
                      }
                    }}
                    className="w-14 text-center text-xs font-bold text-green-600 rounded-lg border border-gray-200 bg-white px-1 py-1 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-green-400 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]"
                  />
                </div>
              );
            })}
            {filasResumen.length > 0 && (
              <div className="mt-1 flex items-center gap-2 rounded-lg border-t-2 border-gray-200 px-2 py-2 dark:border-white/10">
                <span className="flex-1 text-xs font-extrabold uppercase tracking-wide text-navy-700 dark:text-white">
                  Total del día
                </span>
                <span className="w-14 text-right text-xs font-extrabold text-navy-700 dark:text-white">
                  {Math.round(
                    filasResumen
                      .filter((f) => f.clave !== "bebidas")
                      .reduce((s, f) => s + (Number(f.consumido) || 0), 0) * 2
                  ) / 2}
                </span>
                <span className="w-14 text-right text-xs font-extrabold text-green-600 dark:text-green-400">
                  {Math.round(
                    filasResumen
                      .filter((f) => f.clave !== "bebidas")
                      .reduce((s, f) => {
                        const v = recomendados?.[f.clave];
                        return s + (v !== undefined ? Number(v) : f.pauta || 0);
                      }, 0) * 2
                  ) / 2}
                </span>
              </div>
            )}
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
          </div>

          {/* Desglose de fuentes proteicas por subgrupo (S3.2 / S3.6) */}
          {desglose.length > 0 && (
            <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-navy-800">
              <h4 className="text-base font-bold text-navy-700 dark:text-white">
                Fuentes proteicas
              </h4>
              <p className="mb-3 text-xs text-gray-500">
                Desglose por tipo de alimento consumido
              </p>
              <div className="space-y-1">
                {desglose.map((f) => (
                  <div
                    key={`${f.grupo}-${f.clave}`}
                    className="flex items-center justify-between rounded-lg px-2 py-1.5 odd:bg-gray-50 dark:odd:bg-navy-700/50"
                  >
                    <span className="text-xs font-semibold text-navy-700 dark:text-white">
                      {f.nombre}
                    </span>
                    <span className="text-xs text-gray-500">
                      {f.porciones} porc.
                      {f.kcal > 0 ? ` · ≈${f.kcal} kcal` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Recordatorio24h;
