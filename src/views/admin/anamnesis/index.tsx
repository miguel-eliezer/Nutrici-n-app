import React, { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdRestaurantMenu,
  MdSave,
  MdCheckCircle,
  MdHistory,
  MdAdd,
  MdCalendarToday,
  MdEco,
  MdSpa,
  MdRestaurant,
  MdFavorite,
  MdSetMeal,
  MdFastfood,
  MdLocalDrink,
  MdCake,
  MdDateRange,
} from "react-icons/md";
import Recordatorio24h from "./Recordatorio24h";
import { TiempoComidaData } from "./components/TiempoComida";
import FrecuenciaConsumo, { FrecuenciaConsumoData } from "./FrecuenciaConsumo";
import { calcularMacronutrientes } from "views/admin/plan/utils/planDefaults";

interface CategoriaResumen {
  id: string;
  label: string;
  icon: React.ReactNode;
  bgColor: string;
  iconColor: string;
  unidad: string;
}

interface ResumenDiaData {
  [categoriaId: string]: number | string;
}

export interface AnamnesisData {
  pacienteId: string;
  fecha: string;
  recordatorio24h: TiempoComidaData[];
  resumenDia?: ResumenDiaData;
  frecuenciaConsumo?: FrecuenciaConsumoData;
  entorno?: {
    quienCocina: string;
    mayorApetito: string;
    mayorEnergia: string;
  };
}

const STORAGE_KEY_PREFIX = "anamnesisAlimentariaHistorial_";
const STORAGE_KEY_OLD = "anamnesisAlimentaria_";

const estadoInicial = (pacienteId: string): AnamnesisData => ({
  pacienteId,
  fecha: new Date().toISOString(),
  recordatorio24h: [],
  resumenDia: {},
  frecuenciaConsumo: {
    diasPorSemana: {},
    frutas: { tipos: [], presupuesto: "", comentario: "" },
    cualesPorGrupo: {},
  },
  entorno: { quienCocina: "", mayorApetito: "", mayorEnergia: "" },
});

const formatearFechaCorta = (iso: string): string => {
  try {
    return new Date(iso).toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
};

const AnamnesisAlimentaria = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromSeguimiento = (location.state as any)?.from === "seguimiento";
  const fechaFiltroRef = useRef((location.state as any)?.fecha || null);
  if ((location.state as any)?.fecha && !fechaFiltroRef.current) {
    fechaFiltroRef.current = (location.state as any)?.fecha;
  }
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [historial, setHistorial] = useState<AnamnesisData[]>([]);
  const [indiceSeleccionado, setIndiceSeleccionado] = useState<number>(-1);
  const [data, setData] = useState<AnamnesisData>(estadoInicial(id ?? ""));
  const [esNuevo, setEsNuevo] = useState<boolean>(false);
  const [guardado, setGuardado] = useState(false);
  const [cargado, setCargado] = useState(false);
  const [recomendados, setRecomendados] = useState<Record<string, number>>({});
  const [caloriasRecomendadas, setCaloriasRecomendadas] = useState(0);

  useEffect(() => {
    if (!id) return;

    // Calcular recomendaciones desde el plan nutricional
    const historiasRaw = localStorage.getItem("historiasClinicas");
    const registrosRaw = localStorage.getItem("registrosAntropometria");
    if (historiasRaw && id) {
      try {
        const historias = JSON.parse(historiasRaw);
        const paciente = Array.isArray(historias)
          ? historias.find((p: any) => String(p.id) === String(id))
          : null;
        if (paciente) {
          // Leer antropometría desde registrosAntropometria (igual que usePlanPaciente)
          let peso = 0, talla = 0, imc = 0, cintura = 0;
          if (registrosRaw) {
            try {
              const registros = JSON.parse(registrosRaw);
              const delPaciente = Array.isArray(registros)
                ? registros.filter((r: any) => String(r.pacienteId) === String(id))
                    .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
                : [];
              if (delPaciente.length > 0) {
                const ultimo = delPaciente[0];
                peso = Number(ultimo.peso) || 0;
                talla = Number(ultimo.talla) || 0;
                imc = Number(ultimo.imc) || 0;
                cintura = Number(ultimo.cintura) || 0;
              }
            } catch { /* ignore */ }
          }
          const antropometria = { peso, talla, imc, cintura };
          const calc = calcularMacronutrientes(
            { edad: paciente.edad || "30", sexo: paciente.sexo || "masculino" },
            antropometria,
          );
          const energia = calc?.energia || 0;
          setCaloriasRecomendadas(energia);

          // Reparto de intercambios estándar basado en energía
          const factor = energia > 0 ? energia / 1633 : 1;
          const redondear = (val: number) => Math.max(1, Math.round(val * factor));
          const totalCarnes = redondear(5);
          const grasasBase = energia >= 2000 ? 4 : 3;
          const lipidosBase = Math.max(1, Math.round(grasasBase * 0.4));
          const aceitesBase = grasasBase - lipidosBase;
          const recomendadosMap: Record<string, number> = {
            cereales: redondear(6),
            verduras_hoja: redondear(2),
            verduras_color: redondear(2),
            frutas: redondear(3),
            carnes_bg: Math.max(1, Math.round(totalCarnes * 0.8)),
            carnes_ag: Math.max(0, Math.round(totalCarnes * 0.2)),
            legumbres: Math.max(1, Math.round(1 * factor)),
            lacteos: redondear(2),
            grasas: aceitesBase,
            lipidos: lipidosBase,
            azucares: 0,
          };
          setRecomendados(recomendadosMap);
        }
      } catch { /* ignore */ }
    }
  }, [id]);

  useEffect(() => {
    if (!id) return;

    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw) {
      try {
        const historias = JSON.parse(dataRaw);
        const encontrado = Array.isArray(historias)
          ? historias.find((p: any) => String(p.id) === String(id))
          : historias[id];
        if (encontrado) setNombrePaciente(encontrado.nombre);
        else setNombrePaciente("Paciente no encontrado");
      } catch {
        setNombrePaciente("Paciente no encontrado");
      }
    }

    // Cargar historial (nuevo formato) o migrar desde el viejo
    const keyHist = STORAGE_KEY_PREFIX + id;
    const rawHist = localStorage.getItem(keyHist);
    let lista: AnamnesisData[] = [];

    if (rawHist) {
      try {
        lista = JSON.parse(rawHist);
        if (!Array.isArray(lista)) lista = [];
      } catch {
        lista = [];
      }
    }

    // Migración: si existe el formato viejo, agregarlo como primera entrada
    if (lista.length === 0) {
      const oldRaw = localStorage.getItem(STORAGE_KEY_OLD + id);
      if (oldRaw) {
        try {
          const oldData = JSON.parse(oldRaw);
          if (oldData && oldData.pacienteId) {
            lista = [{ ...oldData, pacienteId: id }];
            localStorage.setItem(keyHist, JSON.stringify(lista));
            localStorage.removeItem(STORAGE_KEY_OLD + id);
          }
        } catch {
          // ignore
        }
      }
    }

    // Ordenar por fecha descendente
    lista.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );
    setHistorial(lista);

    if (lista.length > 0) {
      const fechaFiltro = fechaFiltroRef.current;
      let idxSeleccionado = 0;
      let exacto = true;
      if (fechaFiltro) {
        const encontrado = lista.findIndex((h) => {
          try { return new Date(h.fecha).toLocaleDateString("sv-SE") === fechaFiltro; } catch { return false; }
        });
        if (encontrado >= 0) {
          idxSeleccionado = encontrado;
        } else {
          setCargado(true);
          return; // No hay registro para esta fecha, dejar vacío
        }
      }
      setData(lista[idxSeleccionado]);
      setIndiceSeleccionado(idxSeleccionado);
      setEsNuevo(false);
    } else {
      setData(estadoInicial(id));
      setIndiceSeleccionado(-1);
      setEsNuevo(true);
    }
    setCargado(true);

  }, [id]);

  const guardar = () => {
    if (!id) return;
    const payload: AnamnesisData = {
      ...data,
      pacienteId: id,
      fecha: new Date().toISOString(),
    };

    // Sincronizar resumen del día con historiasClinicas
    const historiasRaw = localStorage.getItem("historiasClinicas");
    if (historiasRaw) {
      try {
        const historias = JSON.parse(historiasRaw);
        const idx = Array.isArray(historias)
          ? historias.findIndex((p: any) => String(p.id) === String(id))
          : -1;
        if (idx >= 0) {
          const paciente = historias[idx];
          historias[idx] = {
            ...paciente,
            resumenDia: payload.resumenDia || {},
            frecuenciaConsumo: payload.frecuenciaConsumo || {},
          };
          localStorage.setItem("historiasClinicas", JSON.stringify(historias));
        }
      } catch { /* ignore */ }
    }

    let nuevaLista: AnamnesisData[];
    if (esNuevo) {
      nuevaLista = [payload, ...historial];
    } else {
      // Actualizar la entrada seleccionada con la nueva fecha
      nuevaLista = historial.map((item, idx) =>
        idx === indiceSeleccionado ? payload : item,
      );
    }
    nuevaLista.sort(
      (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
    );
    localStorage.setItem(STORAGE_KEY_PREFIX + id, JSON.stringify(nuevaLista));
    setHistorial(nuevaLista);
    setData(payload);
    const nuevoIdx = nuevaLista.findIndex((x) => x.fecha === payload.fecha);
    setIndiceSeleccionado(nuevoIdx >= 0 ? nuevoIdx : 0);
    setEsNuevo(false);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
  };

  const seleccionarAnamnesis = (idx: number) => {
    if (idx < 0 || idx >= historial.length) return;
    setData(historial[idx]);
    setIndiceSeleccionado(idx);
    setEsNuevo(false);
  };

  const nuevaAnamnesis = () => {
    setData(estadoInicial(id ?? ""));
    setIndiceSeleccionado(-1);
    setEsNuevo(true);
  };

  if (!cargado) {
    return (
      <div className="flex w-full items-center justify-center p-10">
        <div className="text-lg font-semibold text-gray-600">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(fromSeguimiento ? "/admin/seguimiento" : `/admin/paciente/${id}`)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
          >
            <MdArrowBack className="h-6 w-6" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
              {nombrePaciente}
            </h2>
            <p className="text-sm text-gray-600">
              Anamnesis Alimentaria - Expediente ID: {id}
            </p>
          </div>
        </div>
        <button
          onClick={guardar}
          className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition-all hover:bg-brand-600 active:bg-brand-700"
        >
          {guardado ? <MdCheckCircle className="h-5 w-5" /> : <MdSave className="h-5 w-5" />}
          {guardado ? "Guardado" : esNuevo ? "Guardar nueva anamnesis" : "Actualizar"}
        </button>
      </div>

      {historial.length > 0 && (
        <Card extra="w-full p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <MdHistory className="h-5 w-5 text-brand-500" />
              <div>
                <p className="text-sm font-bold text-navy-700 dark:text-white">
                  {esNuevo
                    ? "Nueva anamnesis (sin guardar)"
                    : `Última anamnesis: ${formatearFechaCorta(data.fecha)}`}
                </p>
                <p className="text-xs text-gray-500">
                  {historial.length === 1
                    ? "1 anamnesis registrada en total"
                    : `${historial.length} anamnesis registradas en total`}
                  {!esNuevo && ` · ${data.recordatorio24h.length} comidas registradas`}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {historial.length > 0 && (
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
                    Ver:
                  </label>
                  <select
                    value={indiceSeleccionado}
                    onChange={(e) => seleccionarAnamnesis(parseInt(e.target.value, 10))}
                    className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                  >
                    {historial.map((h, idx) => (
                      <option key={idx} value={idx}>
                        {formatearFechaCorta(h.fecha)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                type="button"
                onClick={nuevaAnamnesis}
                className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
              >
                <MdAdd className="h-4 w-4" /> Nueva anamnesis
              </button>
            </div>
          </div>
        </Card>
      )}

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-2">
          <MdRestaurantMenu className="h-6 w-6 text-brand-500" />
          <h4 className="text-lg font-bold text-navy-700 dark:text-white">
            Recordatorio de 24 horas
          </h4>
          {esNuevo && (
            <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
              Nueva
            </span>
          )}
        </div>
        <Recordatorio24h
          tiempos={data.recordatorio24h}
          onChange={(tiempos) => setData({ ...data, recordatorio24h: tiempos })}
        />

        <div className="mt-6">
          <h4 className="mb-3 text-base font-bold text-navy-700 dark:text-white">
            Entorno del Paciente
          </h4>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">¿Quién cocina?</label>
              <input type="text" value={data.entorno?.quienCocina || ""}
                onChange={(e) => setData({ ...data, entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), quienCocina: e.target.value } })}
                placeholder="Ej: Mamá, Pareja, Yo..."
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Mayor apetito (hora)</label>
              <input type="time" value={data.entorno?.mayorApetito || ""}
                onChange={(e) => setData({ ...data, entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), mayorApetito: e.target.value } })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Mayor energía (hora)</label>
              <input type="time" value={data.entorno?.mayorEnergia || ""}
                onChange={(e) => setData({ ...data, entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), mayorEnergia: e.target.value } })}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
            </div>
          </div>
        </div>
      </Card>

      <Card extra="w-full p-4">
        <div className="mb-5 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-100">
            <MdRestaurant className="h-5 w-5 text-brand-600" />
          </div>
          <h4 className="text-lg font-bold text-navy-700 dark:text-white">
            Resumen del día
          </h4>
        </div>

        {/* Tabla de categorías */}
        {(() => {
          const CATEGORIAS: CategoriaResumen[] = [
            { id: "cereales", label: "Cereales", icon: <MdEco />, bgColor: "bg-teal-100", iconColor: "text-teal-600", unidad: "porciones/día" },
            { id: "verduras_hoja", label: "Verduras de hoja", icon: <MdSpa />, bgColor: "bg-lime-100", iconColor: "text-lime-600", unidad: "porciones/día" },
            { id: "verduras_color", label: "Verduras de color", icon: <MdRestaurant />, bgColor: "bg-orange-100", iconColor: "text-orange-600", unidad: "porciones/día" },
            { id: "frutas", label: "Frutas", icon: <MdFavorite />, bgColor: "bg-red-100", iconColor: "text-red-500", unidad: "porciones/día" },
            { id: "carnes_bg", label: "Carnes BG (bajo graso)", icon: <MdSetMeal />, bgColor: "bg-blue-100", iconColor: "text-blue-600", unidad: "porciones/día" },
            { id: "carnes_ag", label: "Carnes AG (alto graso)", icon: <MdFastfood />, bgColor: "bg-indigo-100", iconColor: "text-indigo-600", unidad: "porciones/día" },
            { id: "legumbres", label: "Legumbres", icon: <MdEco />, bgColor: "bg-purple-100", iconColor: "text-purple-600", unidad: "porciones/día" },
            { id: "lacteos", label: "Lácteos", icon: <MdLocalDrink />, bgColor: "bg-emerald-100", iconColor: "text-emerald-600", unidad: "porciones/día" },
            { id: "grasas", label: "Aceites y grasas", icon: <MdSpa />, bgColor: "bg-green-100", iconColor: "text-green-700", unidad: "porciones/día" },
            { id: "lipidos", label: "Alimentos ricos en lípidos", icon: <MdSpa />, bgColor: "bg-amber-100", iconColor: "text-amber-600", unidad: "porciones/día" },
            { id: "azucares", label: "Azúcares", icon: <MdCake />, bgColor: "bg-violet-100", iconColor: "text-violet-600", unidad: "porciones/día" },
          ];

          const handleConsumidoChange = (id: string, value: number | string) => {
            const next = { ...(data.resumenDia || {}) };
            if (typeof value === "string" && (value === "." || value === "0.")) {
              next[id] = value;
            } else {
              const num = Math.round(Math.max(0, typeof value === "string" ? parseFloat(value) : value) * 10) / 10;
              next[id] = num;
            }
            setData({ ...data, resumenDia: next });
          };

          return (
            <div>
              <p className="mb-3 text-xs text-gray-500">
                Ingresa las porciones que consumiste <strong>hoy</strong> de cada grupo. 
                La columna <strong>Recomendado</strong> muestra las porciones/día sugeridas según tus datos.
              </p>
              <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
              {/* Encabezados */}
              <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-gray-200 bg-gray-50 px-4 py-3 text-xs font-bold uppercase text-gray-500 dark:border-white/10 dark:bg-navy-700">
                <div className="w-8" />
                <div>Alimento</div>
                <div className="text-center min-w-[80px]">Consumido</div>
                <div className="text-center min-w-[80px]">Recomendado</div>
              </div>

              {/* Filas */}
              {CATEGORIAS.map((cat) => {
                const rd = data.resumenDia || {};
                const tieneValor = cat.id in rd;
                const rawVal = tieneValor ? rd[cat.id] : "";
                const mostrarValor = typeof rawVal === "string" ? rawVal : rawVal;
                const recomendado = recomendados[cat.id] ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-gray-100 px-4 py-2.5 last:border-b-0 items-center dark:border-white/5"
                  >
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full ${cat.bgColor} ${cat.iconColor}`}>
                      {cat.icon}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy-700 dark:text-white">{cat.label}</p>
                      <p className="text-xs text-gray-400">{cat.unidad}</p>
                    </div>
                    <div className="min-w-[80px]">
                      <input
                        type="text" inputMode="decimal"
                        value={mostrarValor}
                        placeholder="0"
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "" || val === "-") {
                            const next = { ...(data.resumenDia || {}) };
                            delete next[cat.id];
                            setData({ ...data, resumenDia: next });
                          } else if (val === "." || val === "0.") {
                            handleConsumidoChange(cat.id, val);
                          } else {
                            handleConsumidoChange(cat.id, val);
                          }
                        }}
                        className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-center text-sm font-bold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      />
                    </div>
                    <div className="flex min-w-[80px] items-center justify-center">
                      <span className="text-sm font-bold text-green-600">{recomendado % 1 === 0 ? recomendado : recomendado.toFixed(1)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          );
        })()}

        {/* Footer lavanda con datos calóricos */}
        <div className="mt-5 rounded-2xl bg-purple-50 px-5 py-4 dark:bg-purple-900/10">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs font-semibold text-purple-700 dark:text-purple-300">Calorías consumidas</p>
              <p className="text-xl font-bold text-purple-900 dark:text-purple-100">
                {(() => {
                  const rd = data.resumenDia || {};
                  const tieneDatos = Object.keys(rd).length > 0;
                  if (!tieneDatos) return "-- kcal";
                  const n = (v: any) => { const x = typeof v === "string" ? parseFloat(v) : v; return isNaN(x) ? 0 : x; };
                  const bruta =
                    n(rd.cereales) * 80 +
                    n(rd.verduras_hoja) * 25 +
                    n(rd.verduras_color) * 25 +
                    n(rd.frutas) * 60 +
                    n(rd.carnes_bg) * 75 +
                    n(rd.carnes_ag) * 120 +
                    n(rd.legumbres) * 120 +
                    n(rd.lacteos) * 110 +
                    n(rd.grasas) * 45 +
                    n(rd.lipidos) * 100 +
                    n(rd.azucares) * 40;
                  if (bruta <= 0) return "0 kcal";
                  const base = (recomendados.cereales ?? 6) * 80
                    + (recomendados.verduras_hoja ?? 2) * 25
                    + (recomendados.verduras_color ?? 2) * 25
                    + (recomendados.frutas ?? 3) * 60
                    + (recomendados.carnes_bg ?? 4) * 75
                    + (recomendados.carnes_ag ?? 1) * 120
                    + (recomendados.legumbres ?? 1) * 120
                    + (recomendados.lacteos ?? 2) * 110
                    + (recomendados.grasas ?? 1) * 45
                    + (recomendados.lipidos ?? 1) * 100
                    + (recomendados.azucares ?? 0) * 40;
                  const factor = base > 0 && caloriasRecomendadas > 0 ? caloriasRecomendadas / base : 1;
                  return `${Math.round(bruta * factor)} kcal`;
                })()}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-purple-700 dark:text-purple-300">Calorías recomendadas</p>
              <p className="text-xl font-bold text-purple-900 dark:text-purple-100">{caloriasRecomendadas > 0 ? `${caloriasRecomendadas} kcal` : "-- kcal"}</p>
            </div>
          </div>
        </div>
      </Card>

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-2">
          <MdDateRange className="h-6 w-6 text-brand-500" />
          <h4 className="text-lg font-bold text-navy-700 dark:text-white">
            Frecuencia de consumo
          </h4>
        </div>
        <FrecuenciaConsumo
          data={data.frecuenciaConsumo || {
            diasPorSemana: {},
            frutas: { tipos: [], presupuesto: "", comentario: "" },
            cualesPorGrupo: {},
          }}
          onChange={(frecuenciaConsumo) => setData({ ...data, frecuenciaConsumo })}
        />
      </Card>

      {historial.length > 1 && !esNuevo && (
        <Card extra="w-full p-4">
          <div className="mb-3 flex items-center gap-2">
            <MdCalendarToday className="h-5 w-5 text-brand-500" />
            <h4 className="text-base font-bold text-navy-700 dark:text-white">
              Resumen histórico ({historial.length} anamnesis)
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
            {historial.map((h, idx) => {
              const tiempos = h.recordatorio24h.length;
              return (
                <button
                  key={idx}
                  onClick={() => seleccionarAnamnesis(idx)}
                  className={`rounded-xl border p-3 text-left transition ${
                    idx === indiceSeleccionado
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                      : "border-gray-200 bg-gray-50 hover:border-brand-300 dark:border-white/10 dark:bg-navy-700"
                  }`}
                >
                  <p className="text-xs font-bold text-gray-500">
                    {formatearFechaCorta(h.fecha)}
                  </p>
                  <p className="mt-1 text-sm text-navy-700 dark:text-white">
                    {tiempos} tiempos de comida
                  </p>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
};

export default AnamnesisAlimentaria;
