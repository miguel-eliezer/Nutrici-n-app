import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdPictureAsPdf,
  MdAdd,
  MdEdit,
  MdDelete,
  MdSave,
  MdCheckCircle,
  MdCancel,
  MdHistory,
  MdInsights,
  MdStickyNote2,
  MdStraighten,
  MdChevronRight,
  MdRestaurantMenu,
  MdAssignment,
  MdPerson,
  MdNote,
  MdFlag,
} from "react-icons/md";
import { Consulta, consultaVacia, normalizarConsulta, nuevoObjetivo } from "./types";
import type { PlanNutricionalData } from "views/admin/plan/types";
import { generarPDFConsultaNutricional } from "utils/generarPDFConsultaNutricional";

const PREFIJO_CONSULTAS = "consultas_";
const PREFIJO_PLANES = "planesNutricionales_";
const PREFIJO_NOTAS_RAPIDAS = "notas_rapidas_";
/** Borrador de la consulta en curso: evita perder lo escrito al navegar
 *  a Antropometría / Plan Nutricional y volver atrás. */
const PREFIJO_BORRADOR = "consultaDraft_";

const CAMPOS_TEXTO_CONSULTA: (keyof Consulta)[] = [
  "duracionMin",
  "motivo",
  "evaluacionUltima",
  "adherencia",
  "cambiosAlimentacion",
  "actividadFisica",
  "sintomasGastro",
  "otrosSintomas",
  "cambiosClinicos",
  "medicamentos",
  "suplementos",
  "examenesFecha",
  "examenesComentarios",
  "evaluacionNutricional",
  "intervencionNutricional",
  "modificacionesPlan",
  "tareas",
  "observaciones",
];

/** ¿La consulta tiene algo escrito por la profesional? (para no restaurar
 *  borradores vacíos). */
const tieneContenido = (c: Consulta): boolean => {
  if (!c) return false;
  if (c.huboEntrenamiento) return true;
  if (CAMPOS_TEXTO_CONSULTA.some((k) => String((c as any)[k] || "").trim() !== "")) {
    return true;
  }
  if ((c.objetivos || []).some((o) => (o.texto || "").trim() !== "")) return true;
  if ((c.revisionObjetivos || []).some((o) => (o.comentario || "").trim() !== "")) {
    return true;
  }
  if ((c.revisionPuntosMejorar || []).some((p) => (p.comentario || "").trim() !== "")) {
    return true;
  }
  return false;
};

const OPCIONES_ADHERENCIA = ["Muy buena", "Buena", "Regular", "Mala", "No aplica"];

const formatearFecha = (iso: string): string => {
  if (!iso) return "—";
  try {
    return new Date(
      iso + (iso.length === 10 ? "T00:00:00" : "")
    ).toLocaleDateString("es-ES");
  } catch {
    return iso;
  }
};

const etiquetaConsulta = (numero: number): string =>
  numero === 1 ? "Evaluación inicial" : "Seguimiento";

// ── Componentes del formulario (edición) ─────────────────────────────────────

const Seccion: React.FC<{ numero: number; titulo: string; children: React.ReactNode }> = ({
  numero,
  titulo,
  children,
}) => (
  <Card extra="p-5">
    <div className="mb-4 flex items-center gap-3">
      <span className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-brand-500 text-sm font-bold text-white">
        {numero}
      </span>
      <h4 className="text-base font-bold text-navy-700 dark:text-white">{titulo}</h4>
    </div>
    <div className="space-y-3">{children}</div>
  </Card>
);

const Campo: React.FC<{
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
}> = ({ label, value, onChange, placeholder, rows = 3 }) => (
  <div>
    {label && (
      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
        {label}
      </label>
    )}
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
    />
  </div>
);

// ── Componentes de vista (lectura) ───────────────────────────────────────────

const SeccionVista: React.FC<{ numero?: number; titulo: string; children: React.ReactNode }> = ({
  titulo,
  children,
}) => (
  <Card extra="p-5">
    <div className="mb-4 flex items-center gap-3 border-b border-gray-100 pb-3 dark:border-white/10">
      <span className="h-5 w-1.5 flex-shrink-0 rounded-full bg-brand-500" />
      <h4 className="text-base font-bold text-navy-700 dark:text-white">{titulo}</h4>
    </div>
    <div className="space-y-3">{children}</div>
  </Card>
);

const CampoVista: React.FC<{ label?: string; valor: string }> = ({ label, valor }) => (
  <div className="rounded-xl bg-gray-50 px-4 py-3 dark:bg-navy-800">
    {label && (
      <p className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">
        {label}
      </p>
    )}
    <p className="whitespace-pre-line text-sm leading-relaxed text-navy-700 dark:text-white">
      {valor && valor.trim() !== "" ? valor : "—"}
    </p>
  </div>
);

const RefBoton: React.FC<{
  icon: React.ReactNode;
  color: string;
  titulo: string;
  subtitulo: string;
  onClick: () => void;
}> = ({ icon, color, titulo, subtitulo, onClick }) => (
  <button
    onClick={onClick}
    className="flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 text-left transition hover:border-brand-500 hover:shadow-sm dark:border-white/10 dark:bg-navy-800"
  >
    <span
      className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${color}`}
    >
      {icon}
    </span>
    <span className="flex-1">
      <span className="block text-sm font-bold text-navy-700 dark:text-white">
        {titulo}
      </span>
      <span className="block text-xs text-gray-500">{subtitulo}</span>
    </span>
    <MdChevronRight className="h-5 w-5 flex-shrink-0 text-gray-400" />
  </button>
);

const Consultas = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [consultas, setConsultas] = useState<Consulta[]>([]);
  const [modo, setModo] = useState<"ver" | "editar">("ver");
  const [vista, setVista] = useState<Consulta | null>(null);
  const [form, setForm] = useState<Consulta>(consultaVacia(id || "", 1));
  const [numeroTexto, setNumeroTexto] = useState("1");
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [notasRapidas, setNotasRapidas] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [mostrarTodas, setMostrarTodas] = useState(false);

  const [ultimaAntropometria, setUltimaAntropometria] = useState<any>(null);
  const [ultimaAnamnesis, setUltimaAnamnesis] = useState<any>(null);
  const [planActual, setPlanActual] = useState<any>(null);

  useEffect(() => {
    if (!id) return;

    try {
      const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : undefined;
      setNombrePaciente(encontrado?.nombre || "Paciente no encontrado");
    } catch {
      setNombrePaciente("Paciente no encontrado");
    }

    let lista: Consulta[] = [];
    try {
      const raw = localStorage.getItem(PREFIJO_CONSULTAS + id);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) lista = parsed.map(normalizarConsulta);
      }
    } catch {
      /* ignore */
    }
    lista.sort((a, b) => (b.numero || 0) - (a.numero || 0));
    setConsultas(lista);
    if (lista.length > 0) {
      setVista(lista[0]);
      setModo("ver");
    } else {
      setModo("editar");
      setForm({
        ...consultaVacia(id, 1),
        cierreConsultaAnterior: cierreAnteriorDelPaciente(),
      });
      setNumeroTexto("1");
    }

    // Restaurar la consulta que se estaba editando: si la nutricionista
    // navegó a Antropometría / Plan sin guardar, se recupera aquí.
    try {
      const rawBorrador = localStorage.getItem(PREFIJO_BORRADOR + id);
      if (rawBorrador) {
        const b = JSON.parse(rawBorrador);
        const formBorrador = b && b.form ? normalizarConsulta(b.form) : null;
        if (formBorrador && tieneContenido(formBorrador)) {
          setForm(formBorrador);
          setModo("editar");
          setEditandoId(typeof b.editandoId === "string" ? b.editandoId : null);
          setNumeroTexto(String(b.numeroTexto || formBorrador.numero || 1));
        } else {
          localStorage.removeItem(PREFIJO_BORRADOR + id);
        }
      }
    } catch {
      /* ignore */
    }

    try {
      setNotasRapidas(localStorage.getItem(PREFIJO_NOTAS_RAPIDAS + id) || "");
    } catch {
      /* ignore */
    }

    try {
      const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
      const delPaciente = Array.isArray(registros)
        ? registros
            .filter((r: any) => String(r.pacienteId) === String(id))
            .sort(
              (a: any, b: any) =>
                new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
            )
        : [];
      setUltimaAntropometria(delPaciente[0] || null);
    } catch {
      /* ignore */
    }

    try {
      const raw = localStorage.getItem("anamnesisAlimentariaHistorial_" + id);
      if (raw) {
        const lista2 = JSON.parse(raw);
        if (Array.isArray(lista2) && lista2.length > 0) {
          lista2.sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          );
          setUltimaAnamnesis(lista2[0]);
        }
      }
    } catch {
      /* ignore */
    }

    try {
      const raw = localStorage.getItem("planesNutricionales_" + id);
      if (raw) {
        const planes = JSON.parse(raw);
        if (Array.isArray(planes) && planes.length > 0) {
          planes.sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          );
          setPlanActual(planes[0]);
        }
      }
    } catch {
      /* ignore */
    }
  }, [id]);

  // Último estado del formulario: sirve para escribirlo al desmontar.
  const borradorRef = useRef({ form, modo, editandoId, numeroTexto });
  borradorRef.current = { form, modo, editandoId, numeroTexto };

  // Autoguardado del borrador mientras se escribe la consulta.
  useEffect(() => {
    if (!id || modo !== "editar") return;
    try {
      localStorage.setItem(
        PREFIJO_BORRADOR + id,
        JSON.stringify({ ...borradorRef.current, guardadoEn: Date.now() }),
      );
    } catch {
      /* ignore */
    }
  }, [id, modo, form, editandoId, numeroTexto]);

  // Al salir de la página (Antropometría, Plan, etc.) se guarda el último estado.
  useEffect(() => {
    if (!id) return;
    return () => {
      const b = borradorRef.current;
      if (b.modo !== "editar") return;
      try {
        localStorage.setItem(
          PREFIJO_BORRADOR + id,
          JSON.stringify({ ...b, guardadoEn: Date.now() }),
        );
      } catch {
        /* ignore */
      }
    };
  }, [id]);

  // Al volver a modo vista (guardar / cancelar / ver) no queda borrador.
  useEffect(() => {
    if (!id || modo !== "ver") return;
    try {
      localStorage.removeItem(PREFIJO_BORRADOR + id);
    } catch {
      /* ignore */
    }
  }, [id, modo]);

  const irAReferencia = (ruta: string) =>
    navigate(ruta, { state: { volverA: `/admin/paciente/consultas/${id}` } });

  // ── Acciones ───────────────────────────────────────────────────────────────

  const actualizar = (campo: keyof Consulta, valor: any) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  const persistir = (lista: Consulta[]) => {
    if (!id) return;
    localStorage.setItem(PREFIJO_CONSULTAS + id, JSON.stringify(lista));
    setConsultas([...lista].sort((a, b) => (b.numero || 0) - (a.numero || 0)));
  };

  const guardar = () => {
    if (!id) return;
    const numeroFinal = form.numero && form.numero > 0 ? form.numero : 1;
    const aGuardar: Consulta = {
      ...form,
      numero: numeroFinal,
      pacienteId: id,
      estado: "guardada",
    };
    const lista = [...consultas];
    const idx = lista.findIndex((c) => c.id === aGuardar.id);
    if (idx >= 0) lista[idx] = aGuardar;
    else lista.push(aGuardar);
    persistir(lista);

    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);

    setVista(aGuardar);
    setModo("ver");
    setEditandoId(null);
  };

  const editar = (c: Consulta) => {
    setForm({ ...c });
    setNumeroTexto(String(c.numero || 1));
    setEditandoId(c.id);
    setModo("editar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const ver = (c: Consulta) => {
    setVista({ ...c });
    setModo("ver");
    setEditandoId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cierre de consulta guardado en el Plan Nutricional (último registro antropométrico).
  const cierreAnteriorDelPaciente = (): string => {
    try {
      const raw = localStorage.getItem("registrosAntropometria");
      if (!raw) return "";
      const registros = JSON.parse(raw);
      const delPaciente = Array.isArray(registros)
        ? registros
            .filter((r: any) => String(r.pacienteId) === String(id))
            .sort(
              (a: any, b: any) =>
                new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
            )
        : [];
      return delPaciente[0]?.resumenConsulta || "";
    } catch {
      return "";
    }
  };

  // Puntos a mejorar del último plan nutricional guardado.
  const puntosMejorarAnterior = (): { titulo: string; descripcion: string }[] => {
    try {
      const raw = localStorage.getItem(PREFIJO_PLANES + id);
      if (!raw) return [];
      const planes: PlanNutricionalData[] = JSON.parse(raw);
      if (!Array.isArray(planes) || planes.length === 0) return [];
      const ultimo = planes.sort(
        (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      )[0];
      return (ultimo?.pagina4?.puntos || []).map((p) => ({
        titulo: p.titulo,
        descripcion: p.descripcion,
      }));
    } catch {
      return [];
    }
  };

  const nueva = () => {
    const siguiente =
      consultas.length > 0
        ? Math.max(...consultas.map((c) => c.numero || 0)) + 1
        : 1;
    setForm({
      ...consultaVacia(
        id || "",
        siguiente,
        consultas[0]?.objetivos || [],
        puntosMejorarAnterior()
      ),
      cierreConsultaAnterior: cierreAnteriorDelPaciente(),
    });
    setNumeroTexto(String(siguiente));
    setEditandoId(null);
    setModo("editar");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelar = () => {
    if (editandoId) {
      const original = consultas.find((c) => c.id === editandoId);
      if (original) setVista({ ...original });
    } else if (consultas.length > 0) {
      setVista(consultas[0]);
    }
    setModo("ver");
    setEditandoId(null);
  };

  const eliminar = (cid: string) => {
    if (!window.confirm("¿Eliminar esta consulta?")) return;
    const lista = consultas.filter((c) => c.id !== cid);
    persistir(lista);
    if (editandoId === cid) {
      setModo("ver");
      setEditandoId(null);
      setVista(lista.length > 0 ? lista[0] : null);
    }
    if (vista?.id === cid) {
      setVista(lista.length > 0 ? lista[0] : null);
    }
  };

  const guardarNotas = () => {
    if (!id) return;
    localStorage.setItem(PREFIJO_NOTAS_RAPIDAS + id, notasRapidas);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
  };

  // ── Handlers de objetivos (edición) ────────────────────────────────────────

  const agregarObjetivo = () =>
    setForm((prev) => ({ ...prev, objetivos: [...prev.objetivos, nuevoObjetivo()] }));
  const actualizarObjetivo = (oid: string, texto: string) =>
    setForm((prev) => ({
      ...prev,
      objetivos: prev.objetivos.map((o) => (o.id === oid ? { ...o, texto } : o)),
    }));
  const eliminarObjetivo = (oid: string) =>
    setForm((prev) => ({
      ...prev,
      objetivos: prev.objetivos.filter((o) => o.id !== oid),
    }));
  const actualizarRevision = (
    rid: string,
    campo: "cumplido" | "comentario",
    valor: any
  ) =>
    setForm((prev) => ({
      ...prev,
      revisionObjetivos: prev.revisionObjetivos.map((r) =>
        r.id === rid ? { ...r, [campo]: valor } : r
      ),
    }));

  const actualizarRevisionPunto = (
    rid: string,
    campo: "cumplido" | "comentario",
    valor: any
  ) =>
    setForm((prev) => ({
      ...prev,
      revisionPuntosMejorar: prev.revisionPuntosMejorar.map((r) =>
        r.id === rid ? { ...r, [campo]: valor } : r
      ),
    }));

  const actualizarRevisionPuntoVista = (
    rid: string,
    campo: "cumplido" | "comentario",
    valor: any
  ) => {
    if (!vista || !id) return;
    const nueva: Consulta = {
      ...vista,
      revisionPuntosMejorar: vista.revisionPuntosMejorar.map((r) =>
        r.id === rid ? { ...r, [campo]: valor } : r
      ),
    };
    setVista(nueva);
    const lista = consultas.map((c) => (c.id === nueva.id ? nueva : c));
    localStorage.setItem(PREFIJO_CONSULTAS + id, JSON.stringify(lista));
    setConsultas(lista);
  };

  // Cambiar el check de objetivos en una consulta ya guardada (modo ver)
  const actualizarRevisionVista = (
    rid: string,
    campo: "cumplido" | "comentario",
    valor: any
  ) => {
    if (!vista || !id) return;
    const nueva: Consulta = {
      ...vista,
      revisionObjetivos: vista.revisionObjetivos.map((r) =>
        r.id === rid ? { ...r, [campo]: valor } : r
      ),
    };
    setVista(nueva);
    const lista = consultas.map((c) => (c.id === nueva.id ? nueva : c));
    localStorage.setItem(PREFIJO_CONSULTAS + id, JSON.stringify(lista));
    setConsultas(lista);
  };

  // Datos para el panel de revisión según el modo
  const revisionActual = modo === "editar" ? form.revisionObjetivos : vista?.revisionObjetivos || [];
  const puntosMejorarActual = modo === "editar" ? form.revisionPuntosMejorar : vista?.revisionPuntosMejorar || [];
  const consultaVista = vista;

  const porcentajeCumplimientoPuntos = (lista: typeof puntosMejorarActual) => {
    if (!lista || lista.length === 0) return 0;
    const cumplidos = lista.filter((p) => p.cumplido).length;
    return Math.round((cumplidos / lista.length) * 100);
  };

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center gap-4">
        <button
          onClick={() => navigate(`/admin/paciente/${id}`)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold uppercase text-navy-700 dark:text-white">
            {nombrePaciente}
          </h2>
          <p className="text-sm text-gray-500">Consultas nutricionales</p>
        </div>
        {guardado && (
          <span className="flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
            <MdCheckCircle className="h-4 w-4" /> Guardado
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Columna izquierda */}
        <div className="space-y-4 lg:col-span-2">
          {modo === "ver" ? (
            consultaVista ? (
              <>
                <Card extra="overflow-hidden p-0">
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-brand-500 to-brand-600 p-5">
                    <div>
                      <h3 className="text-xl font-bold text-white">
                        {etiquetaConsulta(consultaVista.numero)}
                      </h3>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/90">
                        <span>{formatearFecha(consultaVista.fecha)}</span>
                        {consultaVista.modalidad && (
                          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                            {consultaVista.modalidad}
                          </span>
                        )}
                        {consultaVista.duracionMin && (
                          <span>{consultaVista.duracionMin} min</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          generarPDFConsultaNutricional(id!, consultaVista)
                        }
                        className="flex items-center gap-1 rounded-lg bg-white/20 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/30"
                      >
                        <MdPictureAsPdf className="h-4 w-4" /> PDF
                      </button>
                      <button
                        onClick={nueva}
                        className="flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-white/90"
                      >
                        <MdAdd className="h-4 w-4" /> Nueva consulta
                      </button>
                    </div>
                  </div>
                </Card>

                <SeccionVista numero={1} titulo="Motivo de la consulta">
                  <CampoVista valor={consultaVista.motivo} />
                </SeccionVista>
                <SeccionVista numero={2} titulo="Evaluación desde la última consulta">
                  <CampoVista valor={consultaVista.evaluacionUltima} />
                </SeccionVista>
                <SeccionVista numero={3} titulo="Alimentación y hábitos de vida">
                  <CampoVista label="Adherencia al plan nutricional" valor={consultaVista.adherencia} />
                  <CampoVista label="Cambios en la alimentación" valor={consultaVista.cambiosAlimentacion} />
                  <CampoVista label="Actividad física" valor={consultaVista.actividadFisica} />
                </SeccionVista>
                <SeccionVista numero={4} titulo="Síntomas y afección clínica actual">
                  <CampoVista label="Síntomas gastrointestinales" valor={consultaVista.sintomasGastro} />
                  <CampoVista label="Otros síntomas relevantes" valor={consultaVista.otrosSintomas} />
                  <CampoVista label="Cambios clínicos / Diagnóstico" valor={consultaVista.cambiosClinicos} />
                </SeccionVista>
                <SeccionVista numero={5} titulo="Medicación y suplementación">
                  <CampoVista label="Medicamentos actuales" valor={consultaVista.medicamentos} />
                  <CampoVista label="Suplementos" valor={consultaVista.suplementos} />
                </SeccionVista>
                <SeccionVista numero={6} titulo="Resultados de exámenes recientes">
                  <CampoVista label="Fecha de exámenes" valor={consultaVista.examenesFecha ? formatearFecha(consultaVista.examenesFecha) : ""} />
                  <CampoVista label="Comentarios" valor={consultaVista.examenesComentarios} />
                </SeccionVista>
                <SeccionVista numero={7} titulo="Evaluación nutricional">
                  <CampoVista valor={consultaVista.evaluacionNutricional} />
                </SeccionVista>
                <SeccionVista numero={8} titulo="Intervención nutricional">
                  <CampoVista valor={consultaVista.intervencionNutricional} />
                </SeccionVista>
                <SeccionVista numero={9} titulo="Modificaciones del plan nutricional">
                  <CampoVista valor={consultaVista.modificacionesPlan} />
                </SeccionVista>
                <SeccionVista numero={10} titulo="Objetivos y acuerdos">
                  <CampoVista
                    label="Objetivos para el siguiente período"
                    valor={
                      consultaVista.objetivos.length > 0
                        ? consultaVista.objetivos
                            .map((o, i) => `${i + 1}. ${o.texto || "—"}`)
                            .join("\n")
                        : ""
                    }
                  />
                  <CampoVista label="Tareas / acuerdos con el paciente" valor={consultaVista.tareas} />
                  <CampoVista
                    label="¿Hubo entrenamiento?"
                    valor={consultaVista.huboEntrenamiento ? "Sí" : "No"}
                  />
                </SeccionVista>
                <SeccionVista numero={11} titulo="Observaciones">
                  <CampoVista valor={consultaVista.observaciones} />
                </SeccionVista>
              </>
            ) : (
              <Card extra="p-10 text-center">
                <MdPerson className="mx-auto mb-3 h-12 w-12 text-gray-300" />
                <p className="mb-4 text-sm text-gray-500">
                  Este paciente aún no tiene consultas registradas.
                </p>
                <button
                  onClick={nueva}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  <MdAdd className="h-4 w-4" /> Crear primera consulta
                </button>
              </Card>
            )
          ) : (
            <>
              {/* Formulario */}
              <Card extra="p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700 dark:text-white">
                    <MdEdit className="text-brand-500" />
                    {editandoId
                      ? `Editar consulta N.º ${form.numero} · ${etiquetaConsulta(form.numero)}`
                      : `Nueva consulta · ${etiquetaConsulta(form.numero)}`}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={cancelar}
                      className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-semibold text-navy-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                    >
                      <MdCancel className="h-4 w-4" /> Cancelar
                    </button>
                    <button
                      onClick={() => generarPDFConsultaNutricional(id!, form)}
                      className="flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-200"
                    >
                      <MdPictureAsPdf className="h-4 w-4" /> PDF
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      N.º de consulta
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={numeroTexto}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9]/g, "");
                        setNumeroTexto(raw);
                        setForm((prev) => ({
                          ...prev,
                          numero: raw === "" ? 0 : parseInt(raw, 10),
                        }));
                      }}
                      onBlur={() => {
                        if (!numeroTexto || parseInt(numeroTexto, 10) < 1) {
                          setNumeroTexto("1");
                          setForm((prev) => ({ ...prev, numero: 1 }));
                        }
                      }}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Fecha
                    </label>
                    <input
                      type="date"
                      value={form.fecha}
                      onChange={(e) => actualizar("fecha", e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Modalidad
                    </label>
                    <select
                      value={form.modalidad}
                      onChange={(e) => actualizar("modalidad", e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    >
                      <option value="Presencial">Presencial</option>
                      <option value="Virtual">Virtual</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Duración (min)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.duracionMin}
                      onChange={(e) => actualizar("duracionMin", e.target.value)}
                      placeholder="60"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                </div>
                </Card>

              <Seccion numero={1} titulo="Motivo de la consulta">
                <Campo
                  value={form.motivo}
                  onChange={(v) => actualizar("motivo", v)}
                  placeholder="Ej: Control de peso, ajuste de plan, nuevos síntomas, etc."
                />
              </Seccion>

              <Seccion numero={2} titulo="Evaluación desde la última consulta">
                <Campo
                  value={form.evaluacionUltima}
                  onChange={(v) => actualizar("evaluacionUltima", v)}
                  placeholder="¿Cómo se ha sentido, adherencia al plan, cambios observados, dificultades, etc."
                />
              </Seccion>

              <Seccion numero={3} titulo="Alimentación y hábitos de vida">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Adherencia al plan nutricional
                  </label>
                  <select
                    value={form.adherencia}
                    onChange={(e) => actualizar("adherencia", e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    <option value="">Seleccione...</option>
                    {OPCIONES_ADHERENCIA.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <Campo
                  label="Cambios en la alimentación"
                  value={form.cambiosAlimentacion}
                  onChange={(v) => actualizar("cambiosAlimentacion", v)}
                  placeholder="Ej: mejoró el desayuno, aumentó vegetales..."
                />
                <Campo
                  label="Actividad física"
                  onChange={(v) => actualizar("actividadFisica", v)}
                  value={form.actividadFisica}
                  placeholder="Ej: caminatas 3 veces por semana..."
                />
              </Seccion>

              <Seccion numero={4} titulo="Síntomas y afección clínica actual">
                <Campo
                  label="Síntomas gastrointestinales"
                  value={form.sintomasGastro}
                  onChange={(v) => actualizar("sintomasGastro", v)}
                  placeholder="Ej: estreñimiento, distensión..."
                />
                <Campo
                  label="Otros síntomas relevantes"
                  value={form.otrosSintomas}
                  onChange={(v) => actualizar("otrosSintomas", v)}
                />
                <Campo
                  label="Cambios clínicos / Diagnóstico"
                  value={form.cambiosClinicos}
                  onChange={(v) => actualizar("cambiosClinicos", v)}
                />
              </Seccion>

              <Seccion numero={5} titulo="Medicación y suplementación">
                <Campo
                  label="Medicamentos actuales"
                  value={form.medicamentos}
                  onChange={(v) => actualizar("medicamentos", v)}
                />
                <Campo
                  label="Suplementos"
                  value={form.suplementos}
                  onChange={(v) => actualizar("suplementos", v)}
                />
              </Seccion>

              <Seccion numero={6} titulo="Resultados de exámenes recientes">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Fecha de exámenes
                  </label>
                  <input
                    type="date"
                    value={form.examenesFecha}
                    onChange={(e) => actualizar("examenesFecha", e.target.value)}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:w-64"
                  />
                </div>
                <Campo
                  label="Comentarios"
                  value={form.examenesComentarios}
                  onChange={(v) => actualizar("examenesComentarios", v)}
                />
              </Seccion>

              <Seccion numero={7} titulo="Evaluación nutricional">
                <Campo
                  value={form.evaluacionNutricional}
                  onChange={(v) => actualizar("evaluacionNutricional", v)}
                  placeholder="Interpretación de los cambios observados"
                />
              </Seccion>

              <Seccion numero={8} titulo="Intervención nutricional">
                <Campo
                  value={form.intervencionNutricional}
                  onChange={(v) => actualizar("intervencionNutricional", v)}
                  placeholder="Ajustes al plan, recomendaciones, estrategias, educación alimentaria"
                />
              </Seccion>

              <Seccion numero={9} titulo="Modificaciones del plan nutricional">
                <Campo
                  value={form.modificacionesPlan}
                  onChange={(v) => actualizar("modificacionesPlan", v)}
                  placeholder="Cambios en la distribución, porciones, alimentos, suplementación, etc."
                />
              </Seccion>

              <Seccion numero={10} titulo="Objetivos y acuerdos">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <label className="text-xs font-bold uppercase tracking-wide text-gray-500">
                      Objetivos para el siguiente período
                    </label>
                    <button
                      type="button"
                      onClick={agregarObjetivo}
                      className="flex items-center gap-1 rounded-lg bg-brand-100 px-2 py-1 text-xs font-semibold text-brand-600 transition hover:bg-brand-200"
                    >
                      <MdAdd className="h-3.5 w-3.5" /> Agregar objetivo
                    </button>
                  </div>
                  {form.objetivos.length === 0 ? (
                    <p className="text-xs italic text-gray-400">
                      Sin objetivos agregados.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {form.objetivos.map((o) => (
                        <div key={o.id} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={o.texto}
                            onChange={(e) => actualizarObjetivo(o.id, e.target.value)}
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => eliminarObjetivo(o.id)}
                            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100"
                          >
                            <MdDelete className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Campo
                  label="Tareas / acuerdos con el paciente"
                  value={form.tareas}
                  onChange={(v) => actualizar("tareas", v)}
                />
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.huboEntrenamiento}
                    onChange={(e) => actualizar("huboEntrenamiento", e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                  />
                  <span className="text-sm font-semibold text-navy-700 dark:text-white">
                    ¿Hubo entrenamiento?
                  </span>
                </label>
              </Seccion>

              <Seccion numero={11} titulo="Observaciones">
                <Campo
                  value={form.observaciones}
                  onChange={(v) => actualizar("observaciones", v)}
                />
              </Seccion>

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  onClick={guardar}
                  className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
                >
                  <MdSave className="h-4 w-4" /> Guardar consulta
                </button>
              </div>
            </>
          )}
        </div>

        {/* Columna derecha */}
        <div className="space-y-5">
          {ultimaAntropometria?.metas && (
            <Card extra="p-5">
              <div className="mb-3 flex items-center gap-2">
                <h4 className="flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                  <MdFlag className="text-brand-500" /> Metas del paciente
                </h4>
                {ultimaAntropometria.fecha && (
                  <span className="ml-auto rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                    {new Date(ultimaAntropometria.fecha).toLocaleDateString("es-ES")}
                  </span>
                )}
              </div>
              <p className="whitespace-pre-line rounded-xl bg-gray-50 p-3 text-sm text-navy-700 dark:bg-navy-700/50 dark:text-gray-300">
                {ultimaAntropometria.metas}
              </p>
            </Card>
          )}

          <Card extra="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                <MdHistory className="text-brand-500" /> Historial de consultas
              </h4>
            </div>
            {consultas.length === 0 ? (
              <p className="text-sm italic text-gray-400">
                Aún no hay consultas registradas.
              </p>
            ) : (
              <>
              <div className="space-y-2">
                {(mostrarTodas ? consultas : consultas.slice(0, 5)).map((c) => {
                  const activa = modo === "ver" && vista?.id === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`rounded-xl border p-3 transition ${
                        activa
                          ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                          : "border-gray-200 dark:border-white/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => ver(c)}
                          className="flex-1 text-left"
                        >
                          <p className="text-sm font-bold text-navy-700 dark:text-white">
                            {c.numero}. {etiquetaConsulta(c.numero)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatearFecha(c.fecha)}
                          </p>
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.modalidad === "Virtual"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-green-100 text-green-700"
                            }`}
                          >
                            {c.modalidad || "Presencial"}
                          </span>
                        </button>
                        <div className="flex flex-col gap-1">
                          <button
                            onClick={() => editar(c)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-navy-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                            title="Editar"
                          >
                            <MdEdit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => eliminar(c.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100"
                            title="Eliminar"
                          >
                            <MdDelete className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {c.motivo && (
                        <p className="mt-2 text-xs text-gray-500">
                          <span className="font-semibold">Motivo:</span> {c.motivo}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
              {consultas.length > 5 && (
                <button
                  onClick={() => setMostrarTodas((v) => !v)}
                  className="mt-3 w-full text-center text-xs font-semibold text-brand-500 hover:underline"
                >
                  {mostrarTodas
                    ? "Ver menos"
                    : `Ver todas las consultas (${consultas.length})`}
                </button>
              )}
              </>
            )}
          </Card>

          {(modo === "editar" ? form.cierreConsultaAnterior : consultaVista?.cierreConsultaAnterior) && (
            <Card extra="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                  <MdNote className="text-brand-500" /> Cierre de consulta anterior
                </h4>
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-900/40 dark:text-green-300">
                  Plan Nutricional
                </span>
              </div>
              {modo === "editar" ? (
                <>
                  <textarea
                    value={form.cierreConsultaAnterior}
                    onChange={(e) => actualizar("cierreConsultaAnterior", e.target.value)}
                    rows={5}
                    placeholder="Cierre de la consulta anterior..."
                    className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                  <p className="mt-1.5 text-[11px] text-brand-600 dark:text-brand-400">
                    Prellenado con lo escrito en el cierre de la consulta anterior; edítelo si es necesario.
                  </p>
                </>
              ) : (
                <p className="whitespace-pre-line rounded-xl border border-gray-200 bg-white p-4 text-sm text-navy-700 dark:border-white/10 dark:bg-navy-800 dark:text-white">
                  {consultaVista?.cierreConsultaAnterior}
                </p>
              )}
            </Card>
          )}

          <Card extra="p-5">
            <h4 className="mb-4 flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
              <MdInsights className="text-brand-500" /> Datos de referencia
            </h4>
            <div className="space-y-2">
              <RefBoton
                icon={<MdStraighten className="h-5 w-5 text-purple-500" />}
                color="bg-purple-50"
                titulo="Última antropometría"
                subtitulo={
                  ultimaAntropometria
                    ? formatearFecha(ultimaAntropometria.fecha)
                    : "Sin registros"
                }
                onClick={() => irAReferencia(`/admin/paciente/antropometria/${id}`)}
              />
              <RefBoton
                icon={<MdRestaurantMenu className="h-5 w-5 text-green-500" />}
                color="bg-green-50"
                titulo="Anamnesis alimentaria"
                subtitulo={
                  ultimaAnamnesis
                    ? formatearFecha(ultimaAnamnesis.fecha)
                    : "Sin registros"
                }
                onClick={() => irAReferencia(`/admin/paciente/anamnesis/${id}`)}
              />
              <RefBoton
                icon={<MdAssignment className="h-5 w-5 text-blue-500" />}
                color="bg-blue-50"
                titulo="Plan nutricional actual"
                subtitulo={planActual ? formatearFecha(planActual.fecha) : "Sin plan"}
                onClick={() => irAReferencia(`/admin/paciente/plan/${id}`)}
              />
              <RefBoton
                icon={<MdInsights className="h-5 w-5 text-indigo-500" />}
                color="bg-indigo-50"
                titulo="Seguimiento"
                subtitulo="Ver gráficos de evolución"
                onClick={() => irAReferencia(`/admin/paciente/seguimiento/${id}`)}
              />
            </div>
          </Card>

          {/* Notas rápidas - deshabilitado
          <Card extra="p-5">
            <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
              <MdStickyNote2 className="text-brand-500" /> Notas rápidas
            </h4>
            <textarea
              value={notasRapidas}
              onChange={(e) => setNotasRapidas(e.target.value)}
              rows={4}
              placeholder="Notas rápidas del paciente..."
              className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
            <button
              onClick={guardarNotas}
              className="mt-2 w-full rounded-lg bg-brand-500 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-600"
            >
              Guardar notas
            </button>
          </Card>
          */}

          {revisionActual.length > 0 && (
            <Card extra="p-5">
              <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                <MdCheckCircle className="text-amber-500" /> Revisión de objetivos
              </h4>
              <p className="mb-3 text-xs text-gray-500">
                Objetivos de la consulta anterior
              </p>
              <div className="space-y-3">
                {revisionActual.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800"
                  >
                    {modo === "editar" ? (
                      <>
                        <label className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            checked={r.cumplido}
                            onChange={(e) =>
                              actualizarRevision(r.id, "cumplido", e.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                          />
                          <span
                            className={`text-sm font-semibold ${
                              r.cumplido
                                ? "text-green-700 line-through"
                                : "text-navy-700 dark:text-white"
                            }`}
                          >
                            {r.texto || "(objetivo sin texto)"}
                          </span>
                        </label>
                        <textarea
                          value={r.comentario}
                          onChange={(e) =>
                            actualizarRevision(r.id, "comentario", e.target.value)
                          }
                          rows={2}
                          placeholder="Comentario (opcional)"
                          className="mt-2 w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                        />
                      </>
                    ) : (
                      <>
                        <label className="flex cursor-pointer items-start gap-2">
                          <input
                            type="checkbox"
                            checked={r.cumplido}
                            onChange={(e) =>
                              actualizarRevisionVista(
                                r.id,
                                "cumplido",
                                e.target.checked
                              )
                            }
                            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                          />
                          <span
                            className={`text-sm font-semibold ${
                              r.cumplido
                                ? "text-green-700 line-through"
                                : "text-navy-700 dark:text-white"
                            }`}
                          >
                            {r.texto || "(objetivo sin texto)"}
                          </span>
                        </label>
                        {r.comentario && (
                          <p className="mt-1 pl-6 text-xs text-gray-500">
                            {r.comentario}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}
          {(puntosMejorarActual.length > 0 || modo === "editar") && (
            <Card extra="p-5">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                  <MdAssignment className="text-brand-500" /> Puntos a mejorar
                </h4>
                {puntosMejorarActual.length > 0 && (
                  <span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
                    {porcentajeCumplimientoPuntos(puntosMejorarActual)}%
                  </span>
                )}
              </div>
              {puntosMejorarActual.length === 0 ? (
                <p className="text-xs italic text-gray-400">
                  No hay puntos a mejorar del plan anterior.
                </p>
              ) : (
                <>
                  <p className="mb-3 text-xs text-gray-500">
                    {puntosMejorarActual.filter((p) => p.cumplido).length} de {puntosMejorarActual.length} cumplidos
                  </p>
                  <div className="space-y-3">
                    {puntosMejorarActual.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800"
                      >
                        {modo === "editar" ? (
                          <>
                            <label className="flex items-start gap-2">
                              <input
                                type="checkbox"
                                checked={r.cumplido}
                                onChange={(e) =>
                                  actualizarRevisionPunto(r.id, "cumplido", e.target.checked)
                                }
                                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                              />
                              <div className="flex flex-col">
                                <span
                                  className={`text-sm font-semibold ${
                                    r.cumplido
                                      ? "text-green-700 line-through"
                                      : "text-navy-700 dark:text-white"
                                  }`}
                                >
                                  {r.titulo || "(punto sin título)"}
                                </span>
                                {r.descripcion && (
                                  <span className="text-xs text-gray-500">{r.descripcion}</span>
                                )}
                              </div>
                            </label>
                            <textarea
                              value={r.comentario}
                              onChange={(e) =>
                                actualizarRevisionPunto(r.id, "comentario", e.target.value)
                              }
                              rows={2}
                              placeholder="Comentario (opcional)"
                              className="mt-2 w-full resize-y rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                            />
                          </>
                        ) : (
                          <>
                            <label className="flex cursor-pointer items-start gap-2">
                              <input
                                type="checkbox"
                                checked={r.cumplido}
                                onChange={(e) =>
                                  actualizarRevisionPuntoVista(
                                    r.id,
                                    "cumplido",
                                    e.target.checked
                                  )
                                }
                                className="mt-0.5 h-4 w-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
                              />
                              <div className="flex flex-col">
                                <span
                                  className={`text-sm font-semibold ${
                                    r.cumplido
                                      ? "text-green-700 line-through"
                                      : "text-navy-700 dark:text-white"
                                  }`}
                                >
                                  {r.titulo || "(punto sin título)"}
                                </span>
                                {r.descripcion && (
                                  <span className="text-xs text-gray-500">{r.descripcion}</span>
                                )}
                              </div>
                            </label>
                            {r.comentario && (
                              <p className="mt-1 pl-6 text-xs text-gray-500">
                                {r.comentario}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Consultas;
