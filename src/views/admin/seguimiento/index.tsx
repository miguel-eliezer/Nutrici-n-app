import React, { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdPerson,
  MdLocalHospital,
  MdRestaurantMenu,
  MdAssignment,
  MdTrackChanges,
  MdNote,
  MdCalendarToday,
  MdFitnessCenter,
  MdPictureAsPdf,
} from "react-icons/md";
import {
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
} from "recharts";
import { generarPDFSeguimiento } from "utils/generarPDFSeguimiento";

interface HistoriaClinica {
  id: string | number;
  nombre: string;
  edad?: string;
  sexo?: string;
  fechaNacimiento?: string;
}

interface RegistroAntropometrico {
  id: string;
  pacienteId: string | number;
  fecha: string;
  peso?: number | string;
  talla?: number | string;
  imc?: number | string;
  cintura?: number | string;
  grasaCorporal?: number | string;
  masaMagra?: number | string;
  ffmi?: number | string;
  resumenConsulta?: string;
  clasificacionIMC?: string;
  esPediatrico?: boolean;
  [key: string]: any;
}

interface AnamnesisData {
  pacienteId: string;
  fecha: string;
  recordatorio24h?: any[];
  resumenDia?: Record<string, number | string>;
  frecuenciaConsumo?: any;
  entorno?: any;
}

interface PlanNutricional {
  id: string;
  fecha: string;
  pacienteId: string;
  pacienteNombre?: string;
}

type TabSeguimiento = "evolucion" | "antropometria" | "alimentacion" | "adherencia" | "objetivos" | "plan";

const Seguimiento = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<HistoriaClinica | null>(null);
  const [registros, setRegistros] = useState<RegistroAntropometrico[]>([]);
  const [anamnesisHistorial, setAnamnesisHistorial] = useState<AnamnesisData[]>([]);
  const [planesHistorial, setPlanesHistorial] = useState<PlanNutricional[]>([]);
  const [cargado, setCargado] = useState(false);
  const [tabActiva, setTabActiva] = useState<TabSeguimiento>("evolucion");
  const [fechaSeleccionada, setFechaSeleccionada] = useState<string>("");
  const [mesCalendario, setMesCalendario] = useState<string>("");
  const [mostrarCalendario, setMostrarCalendario] = useState(false);
  const [notasEvolucion, setNotasEvolucion] = useState<Record<string, string>>({});
  const [notasGuardadas, setNotasGuardadas] = useState(false);

  // Cargar notas guardadas al iniciar
  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem(`notas_evolucion_${id}`);
      if (raw) setNotasEvolucion(JSON.parse(raw));
    } catch { /* ignore */ }
  }, [id]);

  const notaActual = notasEvolucion[fechaSeleccionada] || "";
  const setNotaActual = (texto: string) => {
    const nuevas = { ...notasEvolucion, [fechaSeleccionada]: texto };
    setNotasEvolucion(nuevas);
  };
  const guardarNotas = () => {
    if (!id) return;
    localStorage.setItem(`notas_evolucion_${id}`, JSON.stringify(notasEvolucion));
    setNotasGuardadas(true);
    setTimeout(() => setNotasGuardadas(false), 2500);
  };
  // Inicializar con la fecha más reciente de todas
  const calendarioRef = useRef<HTMLDivElement>(null);
  const contenidoRef = useRef<HTMLDivElement>(null);

  // Cerrar calendario al hacer clic fuera
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (calendarioRef.current && !calendarioRef.current.contains(e.target as Node)) {
        setMostrarCalendario(false);
      }
    };
    if (mostrarCalendario) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [mostrarCalendario]);

  const esPediatrico = useMemo(() => {
    if (!paciente) return false;
    const edad = parseInt(paciente.edad || "0", 10);
    return edad > 0 && edad < 20;
  }, [paciente]);

  // Cargar datos del paciente
  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem("historiasClinicas");
      if (!raw) return;
      const historias = JSON.parse(raw);
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : null;
      if (encontrado) setPaciente(encontrado);
    } catch { /* ignore */ }
  }, [id]);

  // Cargar registros antropométricos
  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem("registrosAntropometria");
      if (!raw) return;
      const registros = JSON.parse(raw);
      const delPaciente = Array.isArray(registros)
        ? registros.filter((r: any) => String(r.pacienteId) === String(id))
        : [];
      delPaciente.sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
      setRegistros(delPaciente);
    } catch { /* ignore */ }
  }, [id]);

  // Cargar historial de anamnesis
  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem("anamnesisAlimentariaHistorial_" + id);
      if (!raw) return;
      const lista = JSON.parse(raw);
      if (Array.isArray(lista)) {
        lista.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        setAnamnesisHistorial(lista);
      }
    } catch { /* ignore */ }
  }, [id]);

  // Cargar historial de planes
  useEffect(() => {
    if (!id) return;
    try {
      const raw = localStorage.getItem("planesNutricionales_" + id);
      if (!raw) return;
      const lista = JSON.parse(raw);
      if (Array.isArray(lista)) {
        lista.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
        setPlanesHistorial(lista);
      }
    } catch { /* ignore */ }
    setCargado(true);
  }, [id]);

  const soloFecha = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("sv-SE");
    } catch {
      return iso;
    }
  };

  // Combinar todas las fechas únicas de los 3 historiales
  const fechasUnicas = useMemo(() => {
    const seen = new Set<string>();
    const todas: { fecha: string; tipo: string }[] = [];
    [...registros, ...anamnesisHistorial, ...planesHistorial].forEach((r: any) => {
      const f = soloFecha(r.fecha);
      if (f && !seen.has(f)) {
        seen.add(f);
        todas.push({ fecha: f, tipo: "antropometria" });
      }
    });
    return todas.sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
  }, [registros, anamnesisHistorial, planesHistorial]);

  // Auto-guardar notas al cambiar de fecha
  const fechaAnteriorRef2 = useRef(fechaSeleccionada);
  useEffect(() => {
    if (fechaAnteriorRef2.current && fechaAnteriorRef2.current !== fechaSeleccionada && id) {
      localStorage.setItem(`notas_evolucion_${id}`, JSON.stringify(notasEvolucion));
    }
    fechaAnteriorRef2.current = fechaSeleccionada;
  }, [fechaSeleccionada]);

  // Inicializar con la fecha más reciente
  useEffect(() => {
    if (fechasUnicas.length > 0 && !fechaSeleccionada) {
      setFechaSeleccionada(fechasUnicas[0].fecha);
      setMesCalendario(fechasUnicas[0].fecha);
    }
  }, [fechasUnicas, fechaSeleccionada]);

  // Inicializar con la fecha más reciente de todas
  useEffect(() => {
    if (fechasUnicas.length > 0 && !fechaSeleccionada) {
      setFechaSeleccionada(fechasUnicas[0].fecha);
      setMesCalendario(fechasUnicas[0].fecha);
    }
  }, [fechasUnicas, fechaSeleccionada]);

  const registroActual = useMemo(() => {
    if (!fechaSeleccionada || registros.length === 0) return null;
    const idx = registros.findIndex((r) => soloFecha(r.fecha) === fechaSeleccionada);
    return idx >= 0 ? registros[idx] : null;
  }, [registros, fechaSeleccionada]);

  const registroAnterior = useMemo(() => {
    if (!registroActual || registros.length === 0) return null;
    const idx = registros.findIndex((r) => r.id === registroActual.id);
    return idx >= 0 && idx + 1 < registros.length ? registros[idx + 1] : null;
  }, [registros, registroActual]);

  const indiceSeleccionado = useMemo(() => {
    if (!fechaSeleccionada || fechasUnicas.length === 0) return 0;
    const idx = fechasUnicas.findIndex((f) => f.fecha === fechaSeleccionada);
    return idx >= 0 ? idx : 0;
  }, [fechasUnicas, fechaSeleccionada]);

  const anamnesisActual = useMemo(() => {
    if (!fechaSeleccionada || anamnesisHistorial.length === 0) return null;
    const idx = anamnesisHistorial.findIndex((a) => {
      try { return new Date(a.fecha).toLocaleDateString("sv-SE") === fechaSeleccionada; } catch { return false; }
    });
    return idx >= 0 ? anamnesisHistorial[idx] : null;
  }, [anamnesisHistorial, fechaSeleccionada]);

  const planActual = useMemo(() => {
    if (!fechaSeleccionada || planesHistorial.length === 0) return null;
    const idx = planesHistorial.findIndex((p) => {
      try { return new Date(p.fecha).toLocaleDateString("sv-SE") === fechaSeleccionada; } catch { return false; }
    });
    return idx >= 0 ? planesHistorial[idx] : null;
  }, [planesHistorial, fechaSeleccionada]);

  const formatearFecha = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString("es-ES", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return iso;
    }
  };

  const tabs: { id: TabSeguimiento; label: string; icon: React.ReactNode }[] = esPediatrico
    ? [
        { id: "evolucion", label: "Evolución", icon: <MdTrackChanges /> },
        { id: "antropometria", label: "Antropometría", icon: <MdFitnessCenter /> },
        { id: "alimentacion", label: "Alimentación", icon: <MdRestaurantMenu /> },
        { id: "adherencia", label: "Entorno y hábitos", icon: <MdAssignment /> },
        { id: "objetivos", label: "Objetivos", icon: <MdTrackChanges /> },
        { id: "plan", label: "Plan", icon: <MdNote /> },
      ]
    : [
        { id: "evolucion", label: "Evolución", icon: <MdTrackChanges /> },
        { id: "antropometria", label: "Antropometría", icon: <MdFitnessCenter /> },
        { id: "alimentacion", label: "Alimentación", icon: <MdRestaurantMenu /> },
        { id: "adherencia", label: "Adherencia", icon: <MdAssignment /> },
        { id: "objetivos", label: "Objetivos", icon: <MdTrackChanges /> },
        { id: "plan", label: "Plan", icon: <MdNote /> },
      ];

  if (!cargado || !paciente) {
    return (
      <div className="flex w-full items-center justify-center p-10">
        <div className="text-lg font-semibold text-gray-600">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5 p-5" ref={contenidoRef}>
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(`/admin/seguimiento`)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
          >
            <MdArrowBack className="h-6 w-6" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
              {paciente.nombre}
            </h2>
            <p className="text-sm text-gray-600">
              {paciente.edad} años · {paciente.sexo === "masculino" ? "Masculino" : "Femenino"}
              {esPediatrico ? " · Pediátrico" : " · Adulto"}
            </p>
          </div>
        </div>
        {/* PDF por ahora deshabilitado
        <button
          onClick={() => generarPDFSeguimiento(id!, contenidoRef.current)}
          className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-red-600"
        >
          <MdPictureAsPdf className="h-4 w-4" /> Descargar PDF
        </button>
        */}
      </div>

      {/* Selector de fecha compacto + popup calendario */}
      <Card extra="w-full p-4">
        <div className="relative inline-block" ref={calendarioRef}>
          <button
            onClick={() => setMostrarCalendario(!mostrarCalendario)}
            className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 hover:border-brand-300 dark:border-white/10 dark:bg-navy-700 dark:text-white"
          >
            <MdCalendarToday className="h-5 w-5 text-brand-500" />
            <span className="font-semibold">{fechaSeleccionada ? formatearFecha(fechaSeleccionada) : "Seleccionar fecha"}</span>
            <span className="text-xs text-gray-400">({fechasUnicas.length} registros)</span>
          </button>
          {mostrarCalendario && (
            <div className="absolute left-0 top-full z-50 mt-1 rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
              {(() => {
                const hoy = new Date();
                const mesRef = mesCalendario || fechaSeleccionada || soloFecha(hoy.toISOString());
                const [cmAnio, cmMes] = mesRef.split("-").map(Number);
                const primerDia = new Date(cmAnio, cmMes - 1, 1).getDay();
                const diasEnMes = new Date(cmAnio, cmMes, 0).getDate();
                const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
                const ds = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sa"];
                const disponibles = new Set(fechasUnicas.map((f) => f.fecha));
                return (
                  <div style={{ width: 224 }}>
                    <div className="mb-2 flex items-center justify-between">
                      <button onClick={() => { const d = new Date(cmAnio, cmMes - 2, 1); setMesCalendario(soloFecha(d.toISOString())); }} className="rounded px-2 py-0.5 text-xs hover:bg-gray-100">←</button>
                      <span className="text-xs font-semibold text-navy-700">{meses[cmMes - 1]} {cmAnio}</span>
                      <button onClick={() => { const d = new Date(cmAnio, cmMes, 1); setMesCalendario(soloFecha(d.toISOString())); }} className="rounded px-2 py-0.5 text-xs hover:bg-gray-100">→</button>
                    </div>
                    <div className="grid grid-cols-7 gap-0.5 text-center">
                      {ds.map((d) => <div key={d} className="text-[10px] font-semibold text-gray-400 py-0.5">{d}</div>)}
                      {Array.from({ length: primerDia }).map((_, i) => <div key={"e" + i} />)}
                      {Array.from({ length: diasEnMes }).map((_, i) => {
                        const dia = i + 1;
                        const fecha = `${String(cmAnio).padStart(4, "0")}-${String(cmMes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
                        const ok = disponibles.has(fecha);
                        const sel = fecha === fechaSeleccionada;
                        return (
                          <button
                            key={dia}
                            onClick={() => { if (ok) { setFechaSeleccionada(fecha); setMesCalendario(fecha); setMostrarCalendario(false); } }}
                            disabled={!ok}
                            className={`rounded text-[11px] py-1 font-medium ${
                              sel ? "bg-brand-500 text-white" : ok ? "hover:bg-green-50 text-green-700" : "text-gray-300 cursor-default"
                            }`}
                          >
                            {dia}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-xl bg-gray-100 p-1 dark:bg-navy-700">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTabActiva(tab.id)}
            className={`flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              tabActiva === tab.id
                ? "bg-white text-brand-600 shadow dark:bg-navy-800"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Contenido según tab */}
      <Card extra="w-full p-6">
        {tabActiva === "evolucion" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">
              Evolución {registroAnterior ? `(vs. ${formatearFecha(registroAnterior.fecha)})` : ""}
            </h3>
            {registroActual ? (
              <div className="space-y-4">
                {(() => {
                  const n = (v: any) => parseFloat(v as string) || 0;
                  const act = registroActual;
                  const ant = registroAnterior;

                  const metricas = esPediatrico
                    ? [
                        { label: "Peso", actual: n(act.peso), anterior: ant ? n(ant.peso) : 0, unidad: "kg", mejor: "down" as const },
                        { label: "Talla", actual: n(act.talla), anterior: ant ? n(ant.talla) : 0, unidad: "cm", mejor: "up" as const },
                        { label: "IMC", actual: n(act.imc), anterior: ant ? n(ant.imc) : 0, unidad: "", mejor: "stable" as const },
                        { label: "Cintura", actual: n(act.cintura), anterior: ant ? n(ant.cintura) : 0, unidad: "cm", mejor: "down" as const },
                      ]
                    : [
                        { label: "Peso", actual: n(act.peso), anterior: ant ? n(ant.peso) : 0, unidad: "kg", mejor: "down" as const },
                        { label: "IMC", actual: n(act.imc), anterior: ant ? n(ant.imc) : 0, unidad: "", mejor: "down" as const },
                        { label: "% Grasa corporal", actual: n(act.grasaCorporal), anterior: ant ? n(ant.grasaCorporal) : 0, unidad: "%", mejor: "down" as const },
                        { label: "Masa magra", actual: n(act.masaMagra), anterior: ant ? n(ant.masaMagra) : 0, unidad: "kg", mejor: "up" as const },
                        { label: "Cintura", actual: n(act.cintura), anterior: ant ? n(ant.cintura) : 0, unidad: "cm", mejor: "down" as const },
                        { label: "FFMI", actual: n(act.ffmi), anterior: ant ? n(ant.ffmi) : 0, unidad: "", mejor: "up" as const },
                      ];

                  return (
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {metricas.map((m) => {
                        const diff = ant ? m.actual - m.anterior : 0;
                        const absDiff = Math.abs(diff);
                        const sinCambio = !ant || absDiff < 0.01;
                        const mejora = m.mejor === "up" ? diff > 0 : m.mejor === "down" ? diff < 0 : false;
                        const empeora = !sinCambio && !mejora;
                        return (
                          <div
                            key={m.label}
                            className={`rounded-xl border p-4 ${
                              sinCambio
                                ? "border-gray-200 bg-white"
                                : mejora
                                ? "border-green-200 bg-green-50"
                                : "border-red-200 bg-red-50"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-gray-500">{m.label}</span>
                              {!ant ? (
                                <span className="text-xs text-gray-400">—</span>
                              ) : sinCambio ? (
                                <span className="text-lg text-gray-400">→</span>
                              ) : mejora ? (
                                <span className="text-lg text-green-500">↑</span>
                              ) : (
                                <span className="text-lg text-red-500">↓</span>
                              )}
                            </div>
                            <div className="mt-1 flex items-baseline gap-2">
                              <span className="text-2xl font-bold text-navy-700">
                                {m.actual.toFixed(m.unidad ? 1 : 2)}{m.unidad ? ` ${m.unidad}` : ""}
                              </span>
                            </div>
                            {ant && !sinCambio && (
                              <p className={`mt-1 text-xs ${mejora ? "text-green-600" : "text-red-600"}`}>
                                {diff > 0 ? "+" : ""}{diff.toFixed(m.unidad ? 1 : 2)}{m.unidad ? ` ${m.unidad}` : ""} desde la consulta anterior
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
                {!registroAnterior && (
                  <p className="text-xs italic text-gray-400">Sin consulta anterior para comparar.</p>
                )}
                {/* Gráfico de tendencia */}
                {registros.length >= 2 && (
                  <div className="mt-4">
                    <h4 className="mb-3 text-sm font-bold text-navy-700">Tendencia de peso (últimas consultas)</h4>
                    <div className="space-y-2">
                      {registros.slice(0, Math.min(8, registros.length)).reverse().map((r, i) => {
                        const peso = parseFloat(r.peso as string) || 0;
                        const maxPeso = Math.max(...registros.slice(0, 8).map((x) => parseFloat(x.peso as string) || 0));
                        const pct = maxPeso > 0 ? (peso / maxPeso) * 100 : 0;
                        const sel = registroActual && r.id === registroActual.id;
                        return (
                          <div key={r.id} className="flex items-center gap-2">
                            <span className="w-20 text-right text-[10px] text-gray-400">{formatearFecha(r.fecha)}</span>
                            <div className="flex-1 h-5 rounded bg-gray-100 overflow-hidden">
                              <div
                                className={`h-full rounded transition-all ${sel ? "bg-brand-500" : "bg-brand-300"}`}
                                style={{ width: `${Math.max(pct, 2)}%` }}
                              />
                            </div>
                            <span className={`text-xs font-bold w-14 ${sel ? "text-brand-700" : "text-gray-500"}`}>
                              {peso.toFixed(1)} kg
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                {/* Gráfico de curvas con Recharts */}
                {(() => {
                  const datos = registros.slice(0, Math.min(8, registros.length)).reverse();
                  const n = (v: any) => parseFloat(v as string) || 0;
                  const chartData = datos.map((r) => {
                    const imcRaw = parseFloat(r.imc as string);
                    const ffmiRaw = parseFloat(r.ffmi as string);
                    const grasaRaw = parseFloat(r.grasaCorporal as string);
                    return {
                      fecha: new Date(r.fecha).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" }),
                      imc: !isNaN(imcRaw) ? imcRaw : null,
                      ffmi: !isNaN(ffmiRaw) ? ffmiRaw : null,
                      grasa: !isNaN(grasaRaw) ? grasaRaw : null,
                    };
                  });
                  if (chartData.length < 2) return null;
                  return (
                    <div className="mt-6 rounded-xl border border-gray-200 bg-white p-4">
                      <h4 className="mb-3 text-sm font-bold text-navy-700">Tendencia: IMC, FFMI y % Grasa</h4>
                      <div style={{ width: "100%", height: 280 }}>
                        <ResponsiveContainer>
                          <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                            <XAxis dataKey="fecha" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                            <YAxis yAxisId="left" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                            <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                            <Tooltip />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            {/* Áreas sombreadas */}
                            <Area yAxisId="left" type="monotone" dataKey="imc" fill="rgba(129,140,248,0.12)" stroke="none" />
                            <Area yAxisId="left" type="monotone" dataKey="ffmi" fill="rgba(110,231,183,0.12)" stroke="none" />
                            <Area yAxisId="right" type="monotone" dataKey="grasa" fill="rgba(253,164,175,0.12)" stroke="none" />
                            {/* Líneas */}
                            <Line yAxisId="left" type="monotone" dataKey="imc" stroke="#818cf8" strokeWidth={2.5} name="IMC" dot={{ r: 4, fill: "#818cf8" }} connectNulls />
                            <Line yAxisId="left" type="monotone" dataKey="ffmi" stroke="#6ee7b7" strokeWidth={2.5} name="FFMI" dot={{ r: 4, fill: "#6ee7b7" }} connectNulls />
                            <Line yAxisId="right" type="monotone" dataKey="grasa" stroke="#fda4af" strokeWidth={2.5} name="% Grasa" dot={{ r: 4, fill: "#fda4af" }} connectNulls />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  );
                })()}
                {/* Notas */}
                <div className="mt-4">
                  <h4 className="mb-2 text-sm font-bold text-navy-700">Notas de evolución</h4>
                  <textarea
                    value={notaActual}
                    onChange={(e) => setNotaActual(e.target.value)}
                    rows={3}
                    placeholder="Observaciones sobre la evolución del paciente..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={guardarNotas}
                      className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-brand-600"
                    >
                      Guardar notas
                    </button>
                    {notasGuardadas && (
                      <span className="text-xs text-green-600 font-medium">✓ Guardado</span>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm italic text-gray-400">No hay registro para esta fecha.</p>
            )}
          </div>
        )}

        {tabActiva === "antropometria" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">Datos antropométricos</h3>
            {registroActual ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {[
                    { label: "Peso", valor: registroActual.peso, unidad: "kg" },
                    { label: "Talla", valor: registroActual.talla, unidad: "cm" },
                    { label: "IMC", valor: `${registroActual.imc || "—"} — ${registroActual.clasificacionIMC || ""}`, unidad: "" },
                    { label: "Cintura", valor: registroActual.cintura, unidad: "cm" },
                    ...(registroActual.circunferenciaCefalica ? [{ label: "Circunferencia Cefálica", valor: registroActual.circunferenciaCefalica, unidad: "cm" }] : []),
                    ...(!esPediatrico ? [
                      { label: "Circunferencia Braquial (CB)", valor: registroActual.circunferenciaBraquial || registroActual.brazo, unidad: "cm" },
                      { label: "Pantorrilla", valor: registroActual.pantorrilla, unidad: "cm" },
                      { label: "Muslo", valor: registroActual.muslo, unidad: "cm" },
                      { label: "Cadera", valor: registroActual.cadera, unidad: "cm" },
                      { label: "% Grasa corporal", valor: registroActual.grasaCorporal, unidad: "%" },
                      { label: "Masa magra", valor: registroActual.masaMagra, unidad: "kg" },
                      { label: "FFMI", valor: registroActual.ffmi, unidad: "" },
                      { label: "Reserva proteica (CB)", valor: registroActual.reservaProteica, unidad: "" },
                      { label: "Masa muscular (pantorrilla)", valor: registroActual.masaMuscularPantorrilla, unidad: "" },
                    ] : []),
                  ].map((d) => (
                    <div key={d.label} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">{d.label}</p>
                      <p className="text-lg font-bold text-navy-700">{d.valor || "—"} {d.unidad}</p>
                    </div>
                  ))}
                </div>
                {registroActual.diagnosticoAntropometrico && (
                  <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
                    <p className="mb-1 text-xs font-bold uppercase text-brand-700">Diagnóstico Antropométrico</p>
                    <p className="text-sm text-navy-700">{registroActual.diagnosticoAntropometrico}</p>
                  </div>
                )}
                {registroActual.resumenConsulta && (
                  <div className="rounded-xl border border-purple-200 bg-purple-50 p-4">
                    <p className="mb-1 text-xs font-bold uppercase text-purple-700">Diagnóstico Nutricional Integrado</p>
                    <p className="whitespace-pre-line text-sm text-navy-700">{registroActual.resumenConsulta}</p>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm italic text-gray-400">No hay datos antropométricos para esta fecha.</p>
            )}
            {registroActual && (
            <button
              onClick={() => navigate(`/admin/paciente/antropometria/${id}`, { state: { from: "seguimiento", fecha: fechaSeleccionada } })}
              className="mt-4 flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-200"
            >
              <MdFitnessCenter className="h-3 w-3" /> Ver antropometría completa
            </button>
            )}
          </div>
        )}

        {tabActiva === "alimentacion" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">Recordatorio de 24 horas</h3>
            {anamnesisActual?.recordatorio24h && anamnesisActual.recordatorio24h.length > 0 ? (
              <div className="space-y-2">
                {anamnesisActual.recordatorio24h.map((t: any) => (
                  <div key={t.id} className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                    <p className="text-sm font-bold text-navy-700">{t.nombre}{t.hora ? ` (${t.hora})` : ""}</p>
                    {t.items?.length > 0 ? (
                      <ul className="mt-1 space-y-1">
                        {t.items.map((it: any) => (
                          <li key={it.id} className="text-xs text-gray-600">
                            • {it.nombre}{it.cantidad ? ` — ${it.cantidad}` : ""}{it.preparacion ? ` (${it.preparacion})` : ""}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs italic text-gray-400">Sin alimentos.</p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm italic text-gray-400">No hay anamnesis para esta fecha.</p>
            )}
            {anamnesisActual && (
            <button
              onClick={() => navigate(`/admin/paciente/anamnesis/${id}`, { state: { from: "seguimiento", fecha: fechaSeleccionada } })}
              className="mt-4 flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-xs font-semibold text-brand-700 transition hover:bg-brand-200"
            >
              <MdRestaurantMenu className="h-3 w-3" /> Ver anamnesis completa
            </button>
            )}
          </div>
        )}

        {tabActiva === "adherencia" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">Adherencia</h3>
            <p className="text-sm italic text-gray-400">Funcionalidad en desarrollo.</p>
          </div>
        )}

        {tabActiva === "objetivos" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">Objetivos</h3>
            <p className="text-sm italic text-gray-400">Funcionalidad en desarrollo.</p>
          </div>
        )}

        {tabActiva === "plan" && (
          <div>
            <h3 className="mb-4 text-lg font-bold text-navy-700">Plan Nutricional</h3>
            {planActual ? (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-sm text-navy-700">
                  Plan del {formatearFecha(planActual.fecha)}
                </p>
                <button
                  onClick={() => navigate(`/admin/paciente/plan/${id}`, { state: { from: "seguimiento", fecha: fechaSeleccionada } })}
                  className="mt-2 flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
                >
                  <MdNote /> Ver plan completo
                </button>
              </div>
            ) : (
              <p className="text-sm italic text-gray-400">No hay plan nutricional para esta fecha.</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Seguimiento;