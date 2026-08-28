import React, { useEffect, useMemo, useState } from "react";
import Card from "components/card";
import {
  MdAdd,
  MdChevronLeft,
  MdChevronRight,
  MdCake,
  MdClose,
  MdEvent,
  MdSearch,
} from "react-icons/md";

interface Evento {
  fecha: Date;
  tipo: "privado" | "sitssa" | "cumple";
  nombre: string;
  pacienteId?: string;
}

const DIAS_SEMANA = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

const MESES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const COLORES_EVENTO: Record<string, string> = {
  privado: "bg-purple-100 text-purple-800 border-purple-200",
  sitssa: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cumple: "bg-amber-100 text-amber-800 border-amber-200",
};

function mismoDia(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseFecha(valor: string): Date | null {
  if (!valor) return null;
  const d = new Date(valor + (valor.length <= 10 ? "T00:00:00" : ""));
  return isNaN(d.getTime()) ? null : d;
}

function leerHistorias(): any[] {
  try {
    const raw = localStorage.getItem("historiasClinicas");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

const Calendario: React.FC = () => {
  const hoy = new Date();
  const [vista, setVista] = useState<"mes" | "semana" | "dia">("mes");
  const [fechaRef, setFechaRef] = useState(
    new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  );
  const [mostrarModal, setMostrarModal] = useState(false);
  const [pacienteSelect, setPacienteSelect] = useState("");
  const [busquedaPaciente, setBusquedaPaciente] = useState("");
  const [fechaNueva, setFechaNueva] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [historias, setHistorias] = useState<any[]>([]);
  const [estadoModal, setEstadoModal] = useState("");

  useEffect(() => {
    setHistorias(leerHistorias());
  }, []);

  const cargarHistorias = () => setHistorias(leerHistorias());

  const pacientes = useMemo(
    () =>
      (Array.isArray(historias) ? historias : []).map((h: any) => ({
        id: String(h.id),
        nombre: h.nombre || "Paciente",
        tipo: h.tipoPaciente === "sitssa" ? "sitssa" : "privado",
        proximaConsulta: h.proximaConsulta || "",
        consultas: Array.isArray(h.consultas) ? h.consultas : [],
        fechaNacimiento: h.fechaNacimiento || "",
      })),
    [historias]
  );

  const listaPacientes = useMemo(() => {
    const q = busquedaPaciente.trim().toLowerCase();
    const filtrados = q
      ? pacientes.filter((p) => p.nombre.toLowerCase().includes(q))
      : pacientes;
    return filtrados.slice(0, 100);
  }, [pacientes, busquedaPaciente]);

  const eventos: Evento[] = useMemo(() => {
    const lista: Evento[] = [];
    pacientes.forEach((p) => {
      const fechasConsultas =
        p.consultas && p.consultas.length > 0
          ? p.consultas.map((c: any) => c.fecha)
          : [p.proximaConsulta];
      fechasConsultas.forEach((f: string) => {
        const fc = parseFecha(f);
        if (fc) {
          lista.push({ fecha: fc, tipo: p.tipo as "privado" | "sitssa", nombre: p.nombre, pacienteId: p.id });
        }
      });
      const fn = p.fechaNacimiento ? new Date(p.fechaNacimiento + "T00:00:00") : null;
      if (fn && !isNaN(fn.getTime())) {
        const cumple = new Date(fechaRef.getFullYear(), fn.getMonth(), fn.getDate());
        lista.push({ fecha: cumple, tipo: "cumple", nombre: p.nombre, pacienteId: p.id });
      }
    });
    return lista;
  }, [pacientes, fechaRef]);

  const eventosDelDia = (d: Date) =>
    eventos.filter((e) => mismoDia(e.fecha, d));

  const diasDelMes = useMemo(() => {
    const año = fechaRef.getFullYear();
    const mes = fechaRef.getMonth();
    const primero = new Date(año, mes, 1);
    const inicio = new Date(año, mes, 1 - primero.getDay());
    const celda: Date[] = [];
    for (let i = 0; i < 42; i++) {
      celda.push(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i));
    }
    return celda;
  }, [fechaRef]);

  const semanaActual = useMemo(() => {
    const dia = fechaRef.getDay();
    const lunes = new Date(fechaRef.getFullYear(), fechaRef.getMonth(), fechaRef.getDate() - dia);
    return Array.from({ length: 7 }, (_, i) => new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i));
  }, [fechaRef]);

  const navegar = (dir: number) => {
    setFechaRef(
      (prev) =>
        vista === "dia"
          ? new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + dir)
          : new Date(prev.getFullYear(), prev.getMonth() + dir, 1)
    );
  };

  const proximasConsultas = useMemo(() => {
    const ahora = new Date();
    ahora.setHours(0, 0, 0, 0);
    return eventos
      .filter((e) => e.tipo !== "cumple" && e.fecha.getTime() >= ahora.getTime())
      .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
      .slice(0, 5);
  }, [eventos]);

  const guardarConsulta = () => {
    console.log("pacienteSelect:", pacienteSelect, "fechaNueva:", fechaNueva);
    if (!pacienteSelect) {
      setEstadoModal("Selecciona un paciente de la lista.");
      return;
    }
    if (!fechaNueva) {
      setEstadoModal("Selecciona una fecha para la consulta.");
      return;
    }
    try {
      const historiasRaw = localStorage.getItem("historiasClinicas");
      if (!historiasRaw) {
        setEstadoModal("No se encontraron historias clínicas.");
        return;
      }
      const historiasLista = JSON.parse(historiasRaw);
      const lista = Array.isArray(historiasLista) ? historiasLista : [];
      const idx = lista.findIndex(
        (h: any) => String(h.id) === String(pacienteSelect)
      );
      if (idx < 0) {
        setEstadoModal("Paciente no encontrado en la historia clínica.");
        return;
      }
      const consultasPrevias = Array.isArray(lista[idx].consultas)
        ? lista[idx].consultas
        : [];
      lista[idx] = {
        ...lista[idx],
        proximaConsulta: fechaNueva,
        consultas: [
          ...consultasPrevias,
          { id: String(Date.now()), fecha: fechaNueva, fechaModificacion: new Date().toLocaleDateString() },
        ],
        fechaModificacion: new Date().toLocaleDateString(),
      };
      localStorage.setItem("historiasClinicas", JSON.stringify(lista));
      cargarHistorias();
      setEstadoModal("Consulta guardada correctamente.");
      setTimeout(() => {
        setMostrarModal(false);
        setPacienteSelect("");
        setBusquedaPaciente("");
        setEstadoModal("");
      }, 800);
      const fechaObjetivo = parseFecha(fechaNueva);
      if (fechaObjetivo) {
        setVista("mes");
        setFechaRef(new Date(fechaObjetivo.getFullYear(), fechaObjetivo.getMonth(), 1));
      }
    } catch (e) {
      console.error("Error al guardar la consulta:", e);
      setEstadoModal("Error al guardar: " + String(e));
    }
  };

  const pacienteSeleccionado = pacientes.find((p) => p.id === pacienteSelect) || null;

  const leyenda = (clave: string, etiqueta: string, color: string) => (
    <span key={clave} className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300">
      <span className={`h-3 w-3 rounded-full ${color}`} /> {etiqueta}
    </span>
  );

  return (
    <div className="flex w-full flex-col gap-5 px-2 py-5 md:px-4 lg:px-6">
      {/* Encabezado */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy-700 dark:text-white md:text-3xl">
            Calendario de Consultas
          </h1>
          <p className="mt-1 text-sm text-gray-500">Gestiona tu agenda y consultas</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 px-3 py-2 dark:border-white/10">
            {leyenda("privado", "Paciente Privado", "bg-purple-400")}
            {leyenda("sitssa", "Paciente SITSSA", "bg-emerald-400")}
            {leyenda("cumple", "Cumpleaños", "bg-amber-400")}
          </div>
          <button
            type="button"
            onClick={() => setMostrarModal(true)}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            <MdAdd className="h-5 w-5" /> Nueva Consulta
          </button>
        </div>
      </div>

      {/* Controles */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFechaRef(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()))}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-navy-700 transition hover:bg-gray-50 dark:border-white/10 dark:text-white dark:hover:bg-navy-700"
          >
            Hoy
          </button>
          <div className="flex items-center gap-1 rounded-xl border border-gray-200 p-1 dark:border-white/10">
            <button type="button" onClick={() => navegar(-1)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-navy-700">
              <MdChevronLeft className="h-5 w-5" />
            </button>
            <button type="button" onClick={() => navegar(1)} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-navy-700">
              <MdChevronRight className="h-5 w-5" />
            </button>
          </div>
          <span className="text-lg font-bold text-navy-700 dark:text-white">
            {MESES[fechaRef.getMonth()]} {fechaRef.getFullYear()}
          </span>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 p-1 text-sm font-semibold text-gray-600 dark:border-white/10">
          {(["mes", "semana", "dia"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVista(v)}
              className={
                "rounded-lg px-4 py-1.5 capitalize transition " +
                (vista === v
                  ? "bg-brand-500 text-white"
                  : "text-gray-500 hover:bg-gray-100 dark:hover:bg-navy-700")
              }
            >
              {v === "dia" ? "Día" : v === "mes" ? "Mes" : "Semana"}
            </button>
          ))}
        </div>
      </div>

      {/* Cuerpo del calendario */}
      <Card extra="p-4">
        {vista === "mes" && (
          <div>
            <div className="grid grid-cols-7 border-b border-gray-200 pb-2 dark:border-white/10">
              {DIAS_SEMANA.map((d) => (
                <div key={d} className="text-center text-xs font-bold uppercase text-gray-400">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {diasDelMes.map((d) => {
                const esMes = d.getMonth() === fechaRef.getMonth();
                const esHoy = mismoDia(d, hoy);
                const diaEventos = eventosDelDia(d);
                return (
                  <div
                    key={d.toISOString()}
                    className={
                      "min-h-[110px] border-b border-r border-gray-100 p-1.5 last:border-r-0 dark:border-white/5 " +
                      (esMes ? "bg-white dark:bg-navy-800" : "bg-gray-50 dark:bg-navy-700/40 text-gray-400")
                    }
                    onClick={() => {
                      setFechaRef(d);
                      setVista("dia");
                    }}
                  >
                    <div className="mb-1 flex justify-end">
                      <span
                        className={
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold " +
                          (esHoy
                            ? "bg-brand-500 text-white"
                            : esMes
                              ? "text-navy-700 dark:text-white"
                              : "text-gray-400")
                        }
                      >
                        {d.getDate()}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {diaEventos.slice(0, 3).map((e, i) => (
                        <div
                          key={i}
                          className={
                            "flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight " +
                            (COLORES_EVENTO[e.tipo] || "")
                          }
                        >
                          {e.tipo === "cumple" ? <MdCake className="h-3 w-3 shrink-0" /> : <MdEvent className="h-3 w-3 shrink-0" />}
                          <span className="truncate">{e.nombre}</span>
                        </div>
                      ))}
                      {diaEventos.length > 3 && (
                        <p className="text-[10px] text-gray-400">+{diaEventos.length - 3} más</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {vista === "semana" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
            {semanaActual.map((d) => {
              const esHoy = mismoDia(d, hoy);
              const diaEventos = eventosDelDia(d);
              return (
                <div
                  key={d.toISOString()}
                  className={
                    "min-h-[120px] rounded-xl border p-2 " +
                    (esHoy ? "border-brand-400 bg-brand-50 dark:bg-brand-900/20" : "border-gray-200 dark:border-white/10")
                  }
                  onClick={() => {
                    setFechaRef(d);
                    setVista("dia");
                  }}
                >
                  <p className="mb-2 text-center text-xs font-bold text-navy-700 dark:text-white">
                    {DIAS_SEMANA[d.getDay()]} <span className="text-gray-400">{d.getDate()}</span>
                  </p>
                  <div className="space-y-1">
                    {diaEventos.map((e, i) => (
                      <div
                        key={i}
                        className={
                          "flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-tight " +
                          (COLORES_EVENTO[e.tipo] || "")
                        }
                      >
                        <span className="truncate">{e.nombre}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {vista === "dia" && (
          <div>
            <p className="mb-3 text-sm font-bold text-navy-700 dark:text-white">
              {DIAS_SEMANA[fechaRef.getDay()]}, {fechaRef.getDate()} de {MESES[fechaRef.getMonth()]} de {fechaRef.getFullYear()}
            </p>
            {eventosDelDia(fechaRef).length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-400">
                No hay consultas ni cumpleaños para este día.
              </p>
            ) : (
              <div className="space-y-2">
                {eventosDelDia(fechaRef).map((e, i) => (
                  <div
                    key={i}
                    className={
                      "flex items-center gap-3 rounded-xl border px-4 py-3 " +
                      (COLORES_EVENTO[e.tipo] || "")
                    }
                  >
                    {e.tipo === "cumple" ? <MdCake className="h-5 w-5" /> : <MdEvent className="h-5 w-5" />}
                    <div>
                      <p className="text-sm font-bold">{e.nombre}</p>
                      <p className="text-xs">
                        {e.tipo === "cumple"
                          ? "🎂 Cumpleaños"
                          : e.tipo === "privado"
                            ? "Consulta - Paciente Privado"
                            : "Consulta - Paciente SITSSA"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Próximas consultas */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">Próximas Consultas</h3>
          <button
            type="button"
            onClick={() => setVista("semana")}
            className="flex items-center gap-1 text-sm font-semibold text-brand-500 hover:underline"
          >
            Ver agenda semanal →
          </button>
        </div>
        {proximasConsultas.length === 0 ? (
          <p className="text-sm text-gray-400">
            No hay consultas programadas. Usa "Nueva Consulta" para agendar.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {proximasConsultas.map((e, i) => {
              const esHoyEvento = mismoDia(e.fecha, hoy);
              const mañana = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 1);
              const etiqueta = esHoyEvento
                ? "Hoy"
                : mismoDia(e.fecha, mañana)
                  ? "Mañana"
                  : `${e.fecha.getDate()} ${MESES[e.fecha.getMonth()].slice(0, 3)}`;
              return (
                <div key={i} className="flex items-center gap-3 rounded-xl border border-gray-200 px-4 py-3 dark:border-white/10">
                  <span className={`h-2.5 w-2.5 rounded-full ${e.tipo === "privado" ? "bg-purple-400" : "bg-emerald-400"}`} />
                  <div className="flex-1">
                    <p className="text-sm font-bold text-navy-700 dark:text-white">{e.nombre}</p>
                    <p className="text-xs text-gray-500">
                      {etiqueta} · {e.fecha.getDate()}/{String(e.fecha.getMonth() + 1).padStart(2, "0")}/{e.fecha.getFullYear()}
                    </p>
                  </div>
                  <span
                    className={
                      "rounded-full px-2.5 py-1 text-[10px] font-bold uppercase " +
                      (e.tipo === "privado" ? "bg-purple-100 text-purple-700" : "bg-emerald-100 text-emerald-700")
                    }
                  >
                    {e.tipo === "privado" ? "Privado" : "SITSSA"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Modal Nueva Consulta */}
      {mostrarModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setMostrarModal(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-navy-800">
            <h3 className="mb-4 text-lg font-bold text-navy-700 dark:text-white">Nueva Consulta</h3>

            <div className="relative mb-4">
              <label className="mb-1 block text-xs font-bold uppercase text-gray-500">
                Buscar paciente
              </label>
              {pacienteSeleccionado ? (
                <div className="flex items-center justify-between rounded-xl border border-brand-300 bg-brand-50 px-3 py-2.5 dark:border-brand-700 dark:bg-brand-900/20">
                  <div>
                    <p className="text-sm font-bold text-navy-700 dark:text-white">
                      {pacienteSeleccionado.nombre}
                    </p>
                    <p className="text-xs text-gray-500">
                      {pacienteSeleccionado.tipo === "privado" ? "Privado" : "SITSSA"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPacienteSelect("");
                      setBusquedaPaciente("");
                    }}
                    className="rounded-lg p-1.5 text-gray-400 hover:bg-white dark:hover:bg-navy-700"
                  >
                    <MdClose className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="relative">
                    <MdSearch className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={busquedaPaciente}
                      onChange={(e) => setBusquedaPaciente(e.target.value)}
                      placeholder="Escribe el nombre del paciente..."
                      className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                    />
                  </div>
                  {listaPacientes.length > 0 ? (
                    <div className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-lg dark:border-white/10 dark:bg-navy-700">
                      {listaPacientes.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            setPacienteSelect(p.id);
                            setBusquedaPaciente("");
                          }}
                          onClick={() => {
                            setPacienteSelect(p.id);
                            setBusquedaPaciente("");
                          }}
                          className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm transition hover:bg-gray-50 dark:hover:bg-navy-600"
                        >
                          <span className="font-semibold text-navy-700 dark:text-white">{p.nombre}</span>
                          <span
                            className={
                              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase " +
                              (p.tipo === "privado" ? "bg-purple-100 text-purple-700" : "bg-emerald-100 text-emerald-700")
                            }
                          >
                            {p.tipo === "privado" ? "Privado" : "SITSSA"}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    busquedaPaciente.trim() && (
                      <p className="mt-1 text-xs text-gray-400">No se encontraron pacientes con ese nombre.</p>
                    )
                  )}
                </>
              )}
            </div>

            <div className="mb-4">
              <label className="mb-1 block text-xs font-bold uppercase text-gray-500">Fecha de la consulta</label>
              <input
                type="date"
                value={fechaNueva}
                onChange={(e) => setFechaNueva(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setMostrarModal(false)}
                className="rounded-xl bg-gray-100 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={guardarConsulta}
                className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                Guardar consulta
              </button>
            </div>
            {estadoModal && (
              <p className="mt-3 rounded-lg bg-gray-100 px-3 py-2 text-center text-xs font-semibold text-gray-600 dark:bg-navy-700 dark:text-gray-200">{estadoModal}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Calendario;
