import React, { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdRestaurantMenu,
  MdAssignmentTurnedIn,
  MdSave,
  MdCheckCircle,
  MdHistory,
  MdAdd,
  MdCalendarToday,
} from "react-icons/md";
import Recordatorio24h from "./Recordatorio24h";
import FrecuenciaConsumo, { FrecuenciaConsumoData } from "./FrecuenciaConsumo";
import { TiempoComidaData } from "./components/TiempoComida";
import ModalVerduras from "./components/ModalVerduras";

type Tab = "recordatorio" | "frecuencia";

export interface AnamnesisData {
  pacienteId: string;
  fecha: string;
  recordatorio24h: TiempoComidaData[];
  frecuenciaConsumo: FrecuenciaConsumoData;
  entorno?: {
    quienCocina: string;
    mayorApetito: string;
    mayorEnergia: string;
  };
  frutasDetalle?: {
    vecesSemana: number;
    cuales: string;
    temporada: { nombre: string; frutas: string }[];
  };
  verdurasDetalle?: {
    vecesSemana: number;
    cuales: string;
  };
}

const STORAGE_KEY_PREFIX = "anamnesisAlimentariaHistorial_";
const STORAGE_KEY_OLD = "anamnesisAlimentaria_";

const estadoInicial = (pacienteId: string): AnamnesisData => ({
  pacienteId,
  fecha: new Date().toISOString(),
  recordatorio24h: [],
  frecuenciaConsumo: {
    diasPorSemana: {},
    frutas: { tipos: [], presupuesto: "", comentario: "" },
  },
  entorno: {
    quienCocina: "",
    mayorApetito: "",
    mayorEnergia: "",
  },
  frutasDetalle: {
    vecesSemana: 0,
    cuales: "",
    temporada: [
      { nombre: "Verano", frutas: "" },
      { nombre: "Invierno", frutas: "" },
      { nombre: "Primavera", frutas: "" },
      { nombre: "Otoño", frutas: "" },
    ],
  },
  verdurasDetalle: {
    vecesSemana: 0,
    cuales: "",
  },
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
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [tab, setTab] = useState<Tab>("recordatorio");
  const [historial, setHistorial] = useState<AnamnesisData[]>([]);
  const [indiceSeleccionado, setIndiceSeleccionado] = useState<number>(-1);
  const [data, setData] = useState<AnamnesisData>(estadoInicial(id ?? ""));
  const [esNuevo, setEsNuevo] = useState<boolean>(false);
  const [guardado, setGuardado] = useState(false);
  const [cargado, setCargado] = useState(false);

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
      setData(lista[0]);
      setIndiceSeleccionado(0);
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

  const totalAlimentosRegistrados = useMemo(() => {
    return Object.values(data.frecuenciaConsumo.diasPorSemana).filter(
      (v) => v > 0,
    ).length;
  }, [data.frecuenciaConsumo.diasPorSemana]);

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
            onClick={() => navigate(`/admin/paciente/${id}`)}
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
                  {!esNuevo && ` · ${totalAlimentosRegistrados} alimentos con consumo`}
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

      <Card extra="w-full p-2">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setTab("recordatorio")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "recordatorio"
                ? "bg-brand-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            }`}
          >
            <MdRestaurantMenu className="h-4 w-4" />
            Recordatorio de 24 horas
          </button>
          <button
            onClick={() => setTab("frecuencia")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === "frecuencia"
                ? "bg-brand-500 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            }`}
          >
            <MdAssignmentTurnedIn className="h-4 w-4" />
            Frecuencia de Consumo
          </button>
        </div>
      </Card>

      {tab === "recordatorio" ? (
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
        </Card>
      ) : (
        <Card extra="w-full p-4">
          <div className="mb-4 flex items-center gap-2">
            <MdAssignmentTurnedIn className="h-6 w-6 text-brand-500" />
            <h4 className="text-lg font-bold text-navy-700 dark:text-white">
              Encuesta de Frecuencia de Consumo
            </h4>
            {esNuevo && (
              <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
                Nueva
              </span>
            )}
          </div>
          <FrecuenciaConsumo
            data={data.frecuenciaConsumo}
            onChange={(frecuenciaConsumo) =>
              setData({ ...data, frecuenciaConsumo })
            }
          />

          {/* Entorno del paciente */}
          <div className="mt-6">
            <h4 className="mb-3 text-base font-bold text-navy-700 dark:text-white">
              Entorno del Paciente
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                  ¿Quién cocina en casa?
                </label>
                <input
                  type="text"
                  value={data.entorno?.quienCocina || ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), quienCocina: e.target.value },
                    })
                  }
                  placeholder="Ej: Mamá, Pareja, Yo mismo/a..."
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                  Mayor apetito (hora)
                </label>
                <input
                  type="time"
                  value={data.entorno?.mayorApetito || ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), mayorApetito: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                  Mayor energía (hora)
                </label>
                <input
                  type="time"
                  value={data.entorno?.mayorEnergia || ""}
                  onChange={(e) =>
                    setData({
                      ...data,
                      entorno: { ...(data.entorno || { quienCocina: "", mayorApetito: "", mayorEnergia: "" }), mayorEnergia: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          {/* Verduras detalle */}
          <div className="mt-4">
            <h4 className="mb-3 text-base font-bold text-navy-700 dark:text-white">
              Verduras — Detalle de Consumo
            </h4>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                  Días por semana (0-7)
                </label>
                <select
                  value={data.verdurasDetalle?.vecesSemana || 0}
                  onChange={(e) =>
                    setData({
                      ...data,
                      verdurasDetalle: { ...(data.verdurasDetalle || { vecesSemana: 0, cuales: "" }), vecesSemana: parseInt(e.target.value) },
                    })
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
                  ¿Cuáles?
                </label>
                <ModalVerduras
                  seleccionadas={data.verdurasDetalle?.cuales || ""}
                  onChange={(value) =>
                    setData({
                      ...data,
                      verdurasDetalle: { ...(data.verdurasDetalle || { vecesSemana: 0, cuales: "" }), cuales: value },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </Card>
      )}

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
              const total = Object.values(h.frecuenciaConsumo.diasPorSemana).filter(
                (v) => v > 0,
              ).length;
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
                    {total} alimentos · {tiempos} tiempos de comida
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
