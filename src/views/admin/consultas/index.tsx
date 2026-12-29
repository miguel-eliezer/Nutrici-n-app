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
  MdDateRange,
  MdAccessTime,
  MdEvent,
  MdKeyboardArrowDown,
} from "react-icons/md";
import "./consultas.css";
import {
  Consulta,
  consultaVacia,
  normalizarConsulta,
  nuevoObjetivo,
  nuevoId,
  TIPOS_CONSULTA,
  PRIORIDADES_CONSULTA,
  INDICACIONES_PROXIMO_CONTROL,
  SINTOMAS_GI,
  OPCIONES_GI_ESTADO,
  FRECUENCIAS_GI,
  DURACIONES_GI,
  INTENSIDADES_GI,
  BRISTOL_GI,
  BRISTOL_DESCRIPCIONES,
  FRECUENCIA_EVACUATORIA,
  SANGRE_MOCO,
  ADHERENCIA_OPCIONES,
  COMIDAS_OPCIONES,
  REGULARIDAD_OPCIONES,
  PORCIONES_OPCIONES,
  PORCIONES_DIARIAS,
  HIDRATACION_UNIDADES,
  HIDRATACION_BEBIDAS,
  resumirHidratacion,
  DESENCADENANTES_COMUNES,
  ACTIVIDADES_COMUNES,
  DURACIONES_SESION,
  TIEMPOS_ESTIMADO,
  AF_FRECUENCIA,
  AF_INTENSIDAD,
  SUEÑO_CALIDAD,
  ESTRES_OPCIONES,
  OPCIONES_CAMBIOS_MED,
  MEDICAMENTOS_SUGERIDOS,
  SUPLEMENTOS_SUGERIDOS,
  type TipoConsulta,
  type SintomaGi,
  type HidratacionDetalle,
} from "./types";
import type { PlanNutricionalData } from "views/admin/plan/types";
import ExamenBioquimicoPanel from "views/admin/pacientes/components/ExamenBioquimico";
import type { ExamenesBioquimicosState } from "views/admin/pacientes/types";
import { generarPDFConsultaNutricional } from "utils/generarPDFConsultaNutricional";
import ModalSelect from "components/fields/ModalSelect";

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
  if ((c.prioridades || []).length > 0 || (c.profesional || "").trim()) {
    return true;
  }
  if (
    c.proximoControl?.fechaTentativa ||
    c.proximoControl?.tiempoEstimado ||
    (c.proximoControl?.indicaciones || []).length > 0
  ) {
    return true;
  }
  if ((c.sintomasGi || []).some((s) => (s.nombre || "").trim() !== "" || s.frecuencia || s.duracion || s.intensidad || s.desencadenantes)) {
    return true;
  }
  if (c.giEstado || c.giBristol || c.giFrecuenciaEvacuatoria || c.giSangreMoco) {
    return true;
  }
  if (
    c.alimComidas || c.alimHorarios || c.alimPorciones ||
    c.alimFrutas || c.alimVegetales || c.alimProteinas ||
    resumirHidratacion(c.hidratacion) ||
    c.afTipo || c.afFrecuencia || c.afDuracion || c.afIntensidad ||
    c.suenoHoras || c.suenoCalidad || c.estres
  ) {
    return true;
  }
  if (c.medCambios || c.supCambios) return true;
  if ((c.examenesPerfiles || []).length > 0) return true;
  if ((c.examenesHistorial || []).length > 0) return true;
  if (
    (c.examenesFilas || []).some(
      (e) => e.parametro || e.resultado || e.unidad || e.interpretacion
    )
  ) {
    return true;
  }
  if (
    (c.examenesResultados || []).some(
      (e) => e.prueba || e.resultado || e.unidad || e.interpretacion
    )
  ) {
    return true;
  }
  if ((c.revisionObjetivos || []).some((o) => (o.comentario || "").trim() !== "")) {
    return true;
  }
  if ((c.revisionPuntosMejorar || []).some((p) => (p.comentario || "").trim() !== "")) {
    return true;
  }
  return false;
};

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

/** Delta entre el valor actual y el anterior de un dato del paciente.
 *  Devuelve el texto (ej: "↓ -2.3"), su color y el valor anterior formateado. */
const deltaEvolucion = (
  actual: any,
  anterior: any
): { txt: string; cls: string; previo: string | null } | null => {
  const num = Number(actual);
  if (actual == null || actual === "" || isNaN(num)) return null;
  const fmt = (x: number) =>
    Math.abs(x % 1) < 1e-9 ? String(Number(x.toFixed(1))) : x.toFixed(1);
  const prev = Number(anterior);
  if (anterior == null || anterior === "" || isNaN(prev)) {
    return { txt: "Único registro", cls: "text-gray-400", previo: null };
  }
  const d = num - prev;
  if (Math.abs(d) < 1e-9) {
    return { txt: "Sin cambios", cls: "text-gray-500", previo: fmt(prev) };
  }
  const baja = d < 0;
  return {
    txt: `${baja ? "↓" : "↑"} ${d > 0 ? "+" : ""}${fmt(d)}`,
    cls: baja
      ? "text-green-600 dark:text-green-400"
      : "text-amber-600 dark:text-amber-400",
    previo: fmt(prev),
  };
};

/** Etiqueta de la consulta: usa el tipo guardado y, si no hay, lo deduce. */
const etiquetaConsulta = (numero: number, tipo?: TipoConsulta): string => {
  const encontrada = tipo
    ? TIPOS_CONSULTA.find((t) => t.value === tipo)
    : undefined;
  if (encontrada) return encontrada.label;
  return numero === 1 ? "Evaluación inicial" : "Seguimiento";
};

// ── Componentes del formulario (edición) ─────────────────────────────────────

const TOTAL_SECCIONES = 15;

const FormularioSeccionesContext = React.createContext<{
  navegar: (numero: number) => void;
} | null>(null);

const GrupoFormulario: React.FC<{
  titulo: string;
  descripcion?: string;
  children: React.ReactNode;
}> = ({ titulo, descripcion, children }) => (
  <fieldset className="consulta-field-group">
    <legend className="consulta-field-group-title">{titulo}</legend>
    {descripcion && <p className="consulta-field-group-description">{descripcion}</p>}
    <div className="mt-4 space-y-4">{children}</div>
  </fieldset>
);

const Seccion: React.FC<{ numero: number; titulo: string; children: React.ReactNode }> = ({
  numero,
  titulo,
  children,
}) => {
  const control = React.useContext(FormularioSeccionesContext);

  return (
    <Card
      id={`consulta-seccion-${numero}`}
      extra="consulta-card consulta-section consulta-section--edit overflow-hidden"
    >
      <div className="flex w-full items-center gap-3 border-b border-gray-100 p-4 text-left sm:px-5 dark:border-white/10">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-brand-500 text-sm font-bold text-white">
          {String(numero).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.12em] text-brand-600 dark:text-brand-300">
            Sección {numero} de {TOTAL_SECCIONES}
          </span>
          <h4 className="text-base font-bold leading-snug text-navy-700 dark:text-white">
            {titulo}
          </h4>
        </span>
      </div>
      <div
        id={`consulta-contenido-${numero}`}
        className="consulta-section-content space-y-5 px-4 py-5 sm:px-5"
      >
        {children}
        {control && (
          <div className="consulta-section-navigation">
            <button
              type="button"
              onClick={() => control.navegar(numero - 1)}
              disabled={numero === 1}
              className="consulta-section-nav-button consulta-section-nav-button--back"
            >
              <MdArrowBack className="h-4 w-4" /> Anterior
            </button>
            <span>{numero} de {TOTAL_SECCIONES}</span>
            {numero < TOTAL_SECCIONES ? (
              <button
                type="button"
                onClick={() => control.navegar(numero + 1)}
                className="consulta-section-nav-button consulta-section-nav-button--next"
              >
                Siguiente <MdChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <span className="consulta-last-section">
                <MdCheckCircle className="h-4 w-4" /> Última sección
              </span>
            )}
          </div>
        )}
      </div>
    </Card>
  );
};

const Campo: React.FC<{
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  ayuda?: string;
}> = ({ label, value, onChange, placeholder, rows = 3, ayuda }) => (
  <div>
    {label && (
      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
        {label}
      </label>
    )}
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="consulta-textarea w-full resize-y rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
    />
    {ayuda && <p className="consulta-field-help">{ayuda}</p>}
  </div>
);

/** Convierte una lista de strings en opciones para ModalSelect. */
const aOps = (arr: string[]): { value: string; label: string }[] =>
  arr.map((o) => ({ value: o, label: o }));

/** Campo de lista con ModalSelect (estilo Historia Clínica: abre un modal
 *  con buscador en vez de un select nativo). Conserva valores guardados. */
const CampoSelect: React.FC<{
  label?: string;
  valor: string;
  opciones: string[];
  onChange: (v: string) => void;
  placeholder?: string;
}> = ({ label, valor, opciones, onChange, placeholder = "Seleccione..." }) => (
  <div>
    {label && (
      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
        {label}
      </label>
    )}
    <ModalSelect
      id={label || "campo-select"}
      value={valor || ""}
      onChange={onChange}
      options={
        valor && !opciones.includes(valor)
          ? [{ value: valor, label: valor }, ...aOps(opciones)]
          : aOps(opciones)
      }
      placeholder={placeholder}
    />
  </div>
);

// ── Componentes de vista (lectura) ───────────────────────────────────────────

const SeccionVista: React.FC<{ numero?: number; titulo: string; children: React.ReactNode }> = ({
  numero = 0,
  titulo,
  children,
}) => {
  const [expandida, setExpandida] = useState(true);

  return (
    <Card
      id={`consulta-seccion-${numero}`}
      extra="consulta-card consulta-section overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setExpandida((valor) => !valor)}
        aria-expanded={expandida}
        aria-controls={`consulta-contenido-${numero}`}
        className="group flex w-full items-center gap-3 p-5 text-left transition hover:bg-gray-50/70 dark:hover:bg-navy-700/30 sm:px-6"
      >
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:text-brand-200 dark:ring-brand-400/20">
          {String(numero).padStart(2, "0")}
        </span>
        <span className="min-w-0 flex-1">
          <span className="mb-0.5 block text-[10px] font-bold uppercase tracking-[0.16em] text-gray-400">
            Información clínica
          </span>
          <h4 className="text-base font-bold leading-snug text-navy-700 dark:text-white sm:text-[17px]">
            {titulo}
          </h4>
        </span>
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-gray-400 transition group-hover:bg-brand-50 group-hover:text-brand-600 dark:group-hover:bg-navy-700">
          <MdKeyboardArrowDown
            className={`h-5 w-5 transition-transform duration-200 ${expandida ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {expandida && (
        <div
          id={`consulta-contenido-${numero}`}
          className="consulta-section-content space-y-3 border-t border-gray-100 px-5 py-5 dark:border-white/10 sm:px-6"
        >
          {children}
        </div>
      )}
    </Card>
  );
};

const CampoVista: React.FC<{ label?: string; valor: string }> = ({ label, valor }) => (
  <div className="rounded-xl border border-gray-100 bg-gray-50/70 px-4 py-3.5 dark:border-white/5 dark:bg-navy-800">
    {label && (
      <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500 dark:text-gray-400">
        {label}
      </p>
    )}
    <p className="whitespace-pre-line break-words text-sm leading-relaxed text-navy-700 dark:text-gray-100">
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
    type="button"
    className="group flex w-full items-center gap-3 rounded-xl border border-gray-100 bg-white p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:bg-brand-50/40 hover:shadow-sm dark:border-white/10 dark:bg-navy-800 dark:hover:bg-navy-700"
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
  const [seccionActiva, setSeccionActiva] = useState(1);

  const [ultimaAntropometria, setUltimaAntropometria] = useState<any>(null);
  const [ultimaAnamnesis, setUltimaAnamnesis] = useState<any>(null);
  const [planActual, setPlanActual] = useState<any>(null);
  /** Listas completas de registros del paciente (para elegir con qué vincular). */
  const [regsAntropo, setRegsAntropo] = useState<any[]>([]);
  const [regsAnamnesis, setRegsAnamnesis] = useState<any[]>([]);
  const [regsPlanes, setRegsPlanes] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    setSeccionActiva(1);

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
          // Los vínculos se toman del registro guardado: mientras se estaba
          // fuera (Antropometría / Anamnesis / Plan) pudo agregarse uno nuevo
          // con "Crear nuevo y vincular" y el borrador no lo tendría.
          try {
            const rawConsultas = localStorage.getItem(PREFIJO_CONSULTAS + id);
            const guardadas = rawConsultas ? JSON.parse(rawConsultas) : [];
            const guardada = Array.isArray(guardadas)
              ? guardadas.find((c: any) => String(c.id) === String(formBorrador.id))
              : null;
            if (guardada?.vinculos) formBorrador.vinculos = guardada.vinculos;
          } catch {
            /* ignore */
          }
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
      setRegsAntropo(delPaciente);
    } catch {
      /* ignore */
    }

    try {
      const raw = localStorage.getItem("anamnesisAlimentariaHistorial_" + id);
      if (raw) {
        const lista2 = JSON.parse(raw);
        if (Array.isArray(lista2)) {
          lista2.sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          );
          setRegsAnamnesis(lista2);
          if (lista2.length > 0) setUltimaAnamnesis(lista2[0]);
        }
      }
    } catch {
      /* ignore */
    }

    try {
      const raw = localStorage.getItem("planesNutricionales_" + id);
      if (raw) {
        const planes = JSON.parse(raw);
        if (Array.isArray(planes)) {
          planes.sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          );
          setRegsPlanes(planes);
          if (planes.length > 0) setPlanActual(planes[0]);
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

  const navegarSeccion = (numero: number) => {
    if (numero < 1 || numero > TOTAL_SECCIONES) return;
    setSeccionActiva(numero);
    window.requestAnimationFrame(() => {
      document.getElementById(`consulta-seccion-${numero}`)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  };

  const actualizar = (campo: keyof Consulta, valor: any) => {
    setForm((prev) => ({ ...prev, [campo]: valor }));
  };

  /** Actualiza un campo anidado de "próximo control" (sección 13). */
  const actualizarProximo = (
    campo: "fechaTentativa" | "tiempoEstimado" | "indicacionOtra" | "indicaciones",
    valor: string | string[]
  ) => {
    setForm((prev) => ({
      ...prev,
      proximoControl: { ...(prev.proximoControl || {}), [campo]: valor },
    }));
  };

  /** Actualiza un campo de la hidratación estructurada (sección 5). */
  const actualizarHidratacion = (campo: keyof HidratacionDetalle, valor: string) => {
    setForm((prev) => ({
      ...prev,
      hidratacion: { ...(prev.hidratacion || {}), [campo]: valor },
    }));
  };

  // ── Sección 4: síntomas gastrointestinales ────────────────────────────────

  const quitarSintomaGi = (sid: string) => {
    setForm((prev) => ({
      ...prev,
      sintomasGi: (prev.sintomasGi || []).filter((s) => s.id !== sid),
    }));
  };

  const actualizarSintomaGi = (sid: string, campo: keyof SintomaGi, valor: string) => {
    setForm((prev) => ({
      ...prev,
      sintomasGi: (prev.sintomasGi || []).map((s) =>
        s.id === sid ? { ...s, [campo]: valor } : s
      ),
    }));
  };

  // ── Sección 8: resultados bioquímicos (mismo panel que la Historia) ────────

  /** Recibe los cambios del panel de exámenes de la Historia Clínica y los
   *  guarda en los campos de la consulta. */
  const actualizarExamenes = (payload: Partial<ExamenesBioquimicosState>) => {
    setForm((prev) => ({
      ...prev,
      ...(payload.disponibilidad !== undefined
        ? { examenesDisponibilidad: payload.disponibilidad }
        : {}),
      ...(payload.examenes !== undefined
        ? { examenesFilas: payload.examenes }
        : {}),
      ...(payload.historial !== undefined
        ? { examenesHistorial: payload.historial }
        : {}),
      ...(payload.ficha !== undefined ? { examenesFicha: payload.ficha } : {}),
    }));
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
    setSeccionActiva(1);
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
    setSeccionActiva(1);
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

  /** Consulta anterior a la que se edita/visualiza (número menor), para las
   *  comparativas (ej: Escala de Bristol actual vs anterior). */
  const consultaAnterior = (() => {
    const numActual = modo === "ver" ? vista?.numero || 0 : form.numero || 0;
    const idActual = modo === "ver" ? vista?.id : editandoId;
    return [...consultas]
      .filter((c) => c.id !== idActual && (c.numero || 0) < numActual)
      .sort((a, b) => (b.numero || 0) - (a.numero || 0))[0];
  })();

  const porcentajeCumplimientoPuntos = (lista: typeof puntosMejorarActual) => {
    if (!lista || lista.length === 0) return 0;
    const cumplidos = lista.filter((p) => p.cumplido).length;
    return Math.round((cumplidos / lista.length) * 100);
  };

  return (
    <div className="consultas-module mx-auto flex w-full max-w-[1700px] flex-col gap-5 p-2 sm:p-4">
      {/* Encabezado del expediente */}
      <section className="consulta-hero relative overflow-hidden rounded-[24px] bg-brand-700 px-5 py-6 text-white shadow-lg sm:px-7">
        <div className="consulta-hero-orb consulta-hero-orb--one" />
        <div className="consulta-hero-orb consulta-hero-orb--two" />
        <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate(`/admin/paciente/${id}`)}
              aria-label="Volver al perfil del paciente"
              title="Volver al perfil"
              className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <MdArrowBack className="h-5 w-5" />
            </button>
            <span className="hidden h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 shadow-sm sm:flex">
              <MdAssignment className="h-7 w-7" />
            </span>
            <div className="min-w-0">
              <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-white/65">
                Historia clínica · Consultas
              </p>
              <h1 className="break-words text-2xl font-bold leading-tight text-white sm:text-[28px]">
                {nombrePaciente}
              </h1>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/75">
                Consultas nutricionales
                <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
                <span>{consultas.length} {consultas.length === 1 ? "registro" : "registros"}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
            {guardado && (
              <span className="consulta-toast flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm">
                <MdCheckCircle className="h-4 w-4" /> Cambios guardados
              </span>
            )}
            {modo === "ver" && consultas.length > 0 && (
              <button
                type="button"
                onClick={nueva}
                className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-50"
              >
                <MdAdd className="h-5 w-5" /> Nueva consulta
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Resumen del seguimiento */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="consulta-stat">
          <span className="consulta-stat-icon bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
            <MdHistory className="h-5 w-5" />
          </span>
          <div>
            <p className="consulta-stat-label">Consultas realizadas</p>
            <p className="consulta-stat-value">{consultas.length}</p>
          </div>
        </div>
        <div className="consulta-stat">
          <span className="consulta-stat-icon bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300">
            <MdDateRange className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="consulta-stat-label">Última consulta</p>
            <p className="consulta-stat-value truncate text-base">
              {consultas[0] ? formatearFecha(consultas[0].fecha) : "Sin registros"}
            </p>
          </div>
        </div>
        <div className="consulta-stat">
          <span className="consulta-stat-icon bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
            <MdEvent className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="consulta-stat-label">Próximo control</p>
            <p className="consulta-stat-value truncate text-base">
              {consultas[0]?.proximoControl?.fechaTentativa
                ? formatearFecha(consultas[0].proximoControl.fechaTentativa)
                : "Por definir"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_310px] xl:grid-cols-[minmax(0,1fr)_340px] 4xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Columna izquierda */}
        <div className="min-w-0 space-y-4">
          {modo === "ver" ? (
            consultaVista ? (
              <>
                <Card extra="consulta-card consulta-detail overflow-hidden p-0">
                  <div className="relative overflow-hidden border-b border-brand-100 bg-gradient-to-br from-brand-50 via-white to-white p-5 dark:border-white/10 dark:from-navy-700 dark:via-navy-800 dark:to-navy-800 sm:p-6">
                    <div className="consulta-detail-accent" />
                    <div className="relative flex flex-col gap-5 3xl:flex-row 3xl:items-start 3xl:justify-between">
                      <div className="flex min-w-0 items-start gap-4">
                        <span className="flex h-14 w-14 flex-shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-500 text-white shadow-md shadow-brand-500/20">
                          <span className="text-[9px] font-bold uppercase tracking-wider text-white/70">N.º</span>
                          <span className="text-xl font-bold leading-none">{consultaVista.numero}</span>
                        </span>
                        <div className="min-w-0 pt-0.5">
                          <div className="mb-1.5 flex flex-wrap items-center gap-2">
                            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-300">
                              Consulta nutricional
                            </p>
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-500/15 dark:text-green-300">
                              <MdCheckCircle className="h-3 w-3" /> Guardada
                            </span>
                          </div>
                          <h3 className="text-xl font-bold leading-tight text-navy-700 dark:text-white sm:text-2xl">
                            {etiquetaConsulta(
                              consultaVista.numero,
                              consultaVista.tipoConsulta,
                            )}
                          </h3>
                        </div>
                      </div>
                      <div className="flex flex-shrink-0 flex-wrap gap-2 3xl:justify-end">
                        <button
                          type="button"
                          onClick={() => generarPDFConsultaNutricional(id!, consultaVista)}
                          className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-600 shadow-sm transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-white/10 dark:bg-navy-800 dark:text-gray-200"
                        >
                          <MdPictureAsPdf className="h-4 w-4" /> Exportar PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => editar(consultaVista)}
                          className="flex items-center gap-1.5 rounded-xl bg-brand-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-brand-600"
                        >
                          <MdEdit className="h-4 w-4" /> Editar
                        </button>
                      </div>
                    </div>
                    <div className="relative mt-5 flex flex-wrap items-center gap-2">
                      <span className="consulta-meta-chip">
                        <MdDateRange className="h-4 w-4 text-brand-500" />
                        {formatearFecha(consultaVista.fecha)}
                      </span>
                      {consultaVista.modalidad && (
                        <span className="consulta-meta-chip">
                          <MdPerson className="h-4 w-4 text-brand-500" />
                          {consultaVista.modalidad}
                        </span>
                      )}
                      {consultaVista.duracionMin && (
                        <span className="consulta-meta-chip">
                          <MdAccessTime className="h-4 w-4 text-brand-500" />
                          {consultaVista.duracionMin} min
                        </span>
                      )}
                      {consultaVista.profesional && (
                        <span className="consulta-meta-chip">
                          <MdAssignment className="h-4 w-4 text-brand-500" />
                          {consultaVista.profesional}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>

                <SeccionVista numero={1} titulo="Datos de la consulta">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <CampoVista label="Modalidad" valor={consultaVista.modalidad} />
                    <CampoVista label="Duración" valor={consultaVista.duracionMin ? `${consultaVista.duracionMin} min` : ""} />
                    <CampoVista label="Tipo de consulta" valor={etiquetaConsulta(consultaVista.numero, consultaVista.tipoConsulta)} />
                    <CampoVista label="Profesional" valor={consultaVista.profesional} />
                  </div>
                </SeccionVista>
                <SeccionVista numero={2} titulo="Motivo y objetivos de la consulta">
                  <CampoVista valor={consultaVista.motivo} />
                  <CampoVista
                    label="Prioridades"
                    valor={
                      (consultaVista.prioridades || []).length > 0
                        ? (consultaVista.prioridades || [])
                            .map((p) =>
                              p === "Otra" && consultaVista.prioridadOtra
                                ? consultaVista.prioridadOtra
                                : p
                            )
                            .join(", ")
                        : ""
                    }
                  />
                </SeccionVista>
                <SeccionVista numero={3} titulo="Evolución desde la última consulta">
                  <CampoVista valor={consultaVista.evaluacionUltima} />
                </SeccionVista>
                <SeccionVista numero={4} titulo="Síntomas y tolerancia gastrointestinal">
                  {consultaVista.giEstado && (
                    <CampoVista
                      label="Estado general"
                      valor={
                        OPCIONES_GI_ESTADO.find((o) => o.value === consultaVista.giEstado)
                          ?.label || ""
                      }
                    />
                  )}
                  {(consultaVista.sintomasGi || []).map((s) => (
                    <div
                      key={s.id}
                      className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700/40"
                    >
                      <p className="text-sm font-bold text-navy-700 dark:text-white">
                        {s.nombre || "Otro síntoma"}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {[
                          s.frecuencia,
                          s.duracion,
                          s.intensidad ? `Intensidad: ${s.intensidad}` : "",
                          s.desencadenantes ? `Desencadenantes: ${s.desencadenantes}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Sin detalle"}
                      </p>
                    </div>
                  ))}
                  {(consultaVista.giBristol || consultaAnterior?.giBristol) && (
                    <CampoVista label="Escala de Bristol" valor={consultaVista.giBristol ? `Tipo ${consultaVista.giBristol}` : ""} />
                  )}
                  {consultaAnterior?.giBristol && (
                    <p className="rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-xs text-blue-700 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300">
                      <span className="font-bold uppercase tracking-wide">Consulta anterior · {formatearFecha(consultaAnterior.fecha)}</span>
                      <br />
                      Tipo {consultaAnterior.giBristol} —{" "}
                      {BRISTOL_DESCRIPCIONES[consultaAnterior.giBristol] || ""}
                      {consultaVista.giBristol
                        ? consultaVista.giBristol === consultaAnterior.giBristol
                          ? " · sin cambios"
                          : ` → Tipo ${consultaVista.giBristol} (cambió)`
                        : " · sin registrar en esta consulta"}
                    </p>
                  )}
                  <CampoVista label="Frecuencia evacuatoria" valor={consultaVista.giFrecuenciaEvacuatoria} />
                  <CampoVista label="Sangre o moco en heces" valor={consultaVista.giSangreMoco} />
                  <CampoVista label="Descripción adicional, hallazgos y cambios clínicos" valor={consultaVista.sintomasGastro} />
                </SeccionVista>
                <SeccionVista numero={5} titulo="Alimentación y nutrición">
                  <CampoVista label="Adherencia al plan nutricional" valor={consultaVista.adherencia} />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <CampoVista label="Número de comidas" valor={consultaVista.alimComidas} />
                    <CampoVista label="Regularidad de horarios" valor={consultaVista.alimHorarios} />
                    <CampoVista label="Cumplimiento de porciones" valor={consultaVista.alimPorciones} />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <CampoVista label="Frutas (al día)" valor={consultaVista.alimFrutas} />
                    <CampoVista label="Vegetales (al día)" valor={consultaVista.alimVegetales} />
                    <CampoVista label="Proteínas (al día)" valor={consultaVista.alimProteinas} />
                  </div>
                  <CampoVista label="Hidratación diaria" valor={resumirHidratacion(consultaVista.hidratacion)} />
                  <CampoVista label="Cambios en la alimentación" valor={consultaVista.cambiosAlimentacion} />
                </SeccionVista>
                <SeccionVista numero={6} titulo="Actividad física, descanso y estrés">
                  <div className="rounded-xl bg-gray-50 px-4 py-3 dark:bg-navy-800">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-400">
                      Actividad física
                    </p>
                    <p className="text-sm text-navy-700 dark:text-gray-300">
                      {[
                        consultaVista.afTipo,
                        consultaVista.afFrecuencia,
                        consultaVista.afDuracion,
                        consultaVista.afIntensidad ? `Intensidad: ${consultaVista.afIntensidad}` : "",
                      ]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <CampoVista label="Horas de sueño" valor={consultaVista.suenoHoras} />
                    <CampoVista label="Calidad de sueño" valor={consultaVista.suenoCalidad} />
                    <CampoVista label="Estrés" valor={consultaVista.estres} />
                  </div>
                  <CampoVista label="Otros hábitos relevantes" valor={consultaVista.actividadFisica} />
                </SeccionVista>
                <SeccionVista numero={7} titulo="Medicación y suplementación">
                  <CampoVista label="Medicamentos actuales" valor={consultaVista.medicamentos} />
                  <CampoVista label="Cambios" valor={consultaVista.medCambios} />
                  <CampoVista label="Suplementos actuales" valor={consultaVista.suplementos} />
                  <CampoVista label="Cambios" valor={consultaVista.supCambios} />
                </SeccionVista>
                <SeccionVista numero={8} titulo="Evaluación antropométrica">
                  {ultimaAntropometria ? (
                    <div className="consulta-antropometry-card">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                          Resumen de la última evaluación
                        </p>
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                          {regsAntropo[1]
                            ? `${formatearFecha(regsAntropo[1].fecha)} → `
                            : ""}
                          {formatearFecha(ultimaAntropometria.fecha)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 4xl:grid-cols-6">
                        {[
                          { l: "Peso", k: "peso", u: "kg", v: ultimaAntropometria.peso ? `${ultimaAntropometria.peso} kg` : "—" },
                          { l: "Talla", k: "talla", u: "cm", v: ultimaAntropometria.talla ? `${ultimaAntropometria.talla} cm` : "—" },
                          { l: "IMC", k: "imc", u: "", v: ultimaAntropometria.imc ? Number(ultimaAntropometria.imc).toFixed(1) : "—" },
                          { l: "Cintura", k: "cintura", u: "cm", v: ultimaAntropometria.cintura ? `${ultimaAntropometria.cintura} cm` : "—" },
                          { l: "Grasa corporal", k: "grasaCorporal", u: "%", v: ultimaAntropometria.grasaCorporal ? `${Number(ultimaAntropometria.grasaCorporal).toFixed(1)} %` : "—" },
                          { l: "Peso ideal", k: "pesoIdealPromedio", u: "kg", v: ultimaAntropometria.pesoIdealPromedio ? `${Number(ultimaAntropometria.pesoIdealPromedio).toFixed(1)} kg` : "—" },
                        ].map((d) => {
                          const ante = regsAntropo[1];
                          const dlt = deltaEvolucion(
                            (ultimaAntropometria as any)[d.k],
                            ante ? (ante as any)[d.k] : null
                          );
                          const conDelta =
                            !!dlt && (dlt.txt.startsWith("↓") || dlt.txt.startsWith("↑"));
                          return (
                            <div key={d.l} className="consulta-metric-card">
                              <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{d.l}</p>
                              <p className="mt-0.5 text-sm font-bold text-navy-700 dark:text-white">{d.v}</p>
                              {dlt && (
                                <p className={`mt-0.5 text-[11px] font-bold ${dlt.cls}`}>
                                  {dlt.txt}
                                  {conDelta && d.u ? ` ${d.u}` : ""}
                                  {conDelta && dlt.previo
                                    ? ` · antes ${dlt.previo}${d.u ? ` ${d.u}` : ""}`
                                    : ""}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm italic text-gray-400">
                      Sin evaluación antropométrica registrada.
                    </p>
                  )}
                </SeccionVista>
                <SeccionVista numero={9} titulo="Resultados bioquímicos y clínicos">
                  <CampoVista
                    label="Ficha"
                    valor={[
                      consultaVista.examenesFicha?.perfilNombre ||
                        (consultaVista.examenesPerfiles || []).join(", "),
                      (consultaVista.examenesFicha?.fecha || consultaVista.examenesFecha)
                        ? formatearFecha(
                            consultaVista.examenesFicha?.fecha ||
                              consultaVista.examenesFecha
                          )
                        : "",
                      consultaVista.examenesFicha?.laboratorio
                        ? `Laboratorio: ${consultaVista.examenesFicha.laboratorio}`
                        : "",
                      consultaVista.examenesFicha?.muestra
                        ? `Muestra: ${consultaVista.examenesFicha.muestra}`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                  {(() => {
                    const etiqueta = (v?: string): string =>
                      v === "normal"
                        ? "Normal"
                        : v === "alto"
                        ? "Alto"
                        : v === "bajo"
                        ? "Bajo"
                        : v === "revision"
                        ? "Revisión profesional"
                        : v || "";
                    const tabla = (filas: any[], clave: string) => (
                      <div
                        key={clave}
                        className="overflow-x-auto rounded-xl border border-gray-200 dark:border-white/10"
                      >
                        <table className="w-full text-sm">
                          <thead className="bg-gray-100 text-left text-[11px] uppercase text-gray-600 dark:bg-navy-700 dark:text-gray-300">
                            <tr>
                              <th className="px-3 py-2">Parámetro</th>
                              <th className="px-2 py-2">Resultado</th>
                              <th className="px-2 py-2">Unidad</th>
                              <th className="px-2 py-2">Referencia</th>
                              <th className="px-2 py-2">Interpretación</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filas.map((e) => (
                              <tr
                                key={e.id}
                                className="border-t border-gray-100 align-top dark:border-white/5"
                              >
                                <td className="px-3 py-2 font-semibold text-navy-700 dark:text-white">
                                  {e.parametro || e.prueba || "—"}
                                </td>
                                <td className="px-2 py-2 font-bold text-navy-700 dark:text-white">
                                  {e.resultado || "—"}
                                </td>
                                <td className="px-2 py-2 text-xs text-gray-500">
                                  {e.unidad || "—"}
                                </td>
                                <td className="px-2 py-2 text-xs text-gray-500">
                                  {e.referencia || "—"}
                                </td>
                                <td className="px-2 py-2 text-xs">
                                  {etiqueta(e.interpretacion) || "—"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                    const grupos = consultaVista.examenesHistorial || [];
                    const borrador = consultaVista.examenesFilas || [];
                    const legacy = consultaVista.examenesResultados || [];
                    if (
                      grupos.length === 0 &&
                      borrador.length === 0 &&
                      legacy.length === 0
                    ) {
                      return <CampoVista valor="" />;
                    }
                    return (
                      <>
                        {grupos.map((g) => (
                          <div key={g.id} className="space-y-1">
                            <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                              {g.perfilNombre || "Examen de laboratorio"}
                              {g.fecha ? ` · ${formatearFecha(g.fecha)}` : ""}
                            </p>
                            {tabla(g.examenes || [], g.id)}
                          </div>
                        ))}
                        {borrador.length > 0 && (
                          <div className="space-y-1">
                            {grupos.length > 0 && (
                              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                                Últimos resultados
                              </p>
                            )}
                            {tabla(borrador, "borrador")}
                          </div>
                        )}
                        {grupos.length === 0 &&
                          borrador.length === 0 &&
                          legacy.length > 0 &&
                          tabla(legacy, "legacy")}
                      </>
                    );
                  })()}
                  <CampoVista label="Comentarios" valor={consultaVista.examenesComentarios} />
                </SeccionVista>
                <SeccionVista numero={10} titulo="Evaluación nutricional">
                  <CampoVista valor={consultaVista.evaluacionNutricional} />
                </SeccionVista>
                <SeccionVista numero={11} titulo="Intervención nutricional">
                  <CampoVista valor={consultaVista.intervencionNutricional} />
                </SeccionVista>
                <SeccionVista numero={12} titulo="Modificaciones del plan nutricional">
                  <CampoVista valor={consultaVista.modificacionesPlan} />
                </SeccionVista>
                <SeccionVista numero={13} titulo="Objetivos para la próxima consulta">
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
                <SeccionVista numero={14} titulo="Próximo control">
                  <CampoVista
                    label="Fecha tentativa"
                    valor={consultaVista.proximoControl?.fechaTentativa ? formatearFecha(consultaVista.proximoControl.fechaTentativa) : ""}
                  />
                  <CampoVista label="Tiempo estimado" valor={consultaVista.proximoControl?.tiempoEstimado} />
                  <CampoVista
                    label="Indicaciones previas"
                    valor={
                      (consultaVista.proximoControl?.indicaciones || []).length > 0
                        ? (consultaVista.proximoControl?.indicaciones || [])
                            .map((i) =>
                              i === "Otra" && consultaVista.proximoControl?.indicacionOtra
                                ? consultaVista.proximoControl.indicacionOtra
                                : i
                            )
                            .join(", ")
                        : ""
                    }
                  />
                </SeccionVista>
                <SeccionVista numero={15} titulo="Observaciones">
                  <CampoVista valor={consultaVista.observaciones} />
                </SeccionVista>
              </>
            ) : (
              <Card extra="consulta-card items-center border-dashed p-10 text-center sm:p-14">
                <span className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-500 ring-8 ring-brand-50/50 dark:bg-brand-500/10 dark:ring-brand-500/5">
                  <MdAssignment className="h-9 w-9" />
                </span>
                <h3 className="text-xl font-bold text-navy-700 dark:text-white">
                  Comencemos el seguimiento
                </h3>
                <p className="mb-6 mt-2 max-w-md text-sm leading-relaxed text-gray-500">
                  Este paciente aún no tiene consultas registradas. Crea la primera para documentar su evolución nutricional.
                </p>
                <button
                  type="button"
                  onClick={nueva}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-bold text-white shadow-md shadow-brand-500/20 transition hover:-translate-y-0.5 hover:bg-brand-600"
                >
                  <MdAdd className="h-5 w-5" /> Crear primera consulta
                </button>
              </Card>
            )
          ) : (
            <FormularioSeccionesContext.Provider
              value={{ navegar: navegarSeccion }}
            >
              {/* Formulario */}
              <Card extra="consulta-card consulta-form-heading overflow-hidden p-0">
                <div className="flex flex-col gap-5 border-b-4 border-brand-400 bg-white p-5 dark:border-brand-400 dark:bg-navy-800 sm:p-6 3xl:flex-row 3xl:items-center 3xl:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-md shadow-brand-500/20">
                      <MdEdit className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-600 dark:text-brand-300">
                        {editandoId ? "Edición de consulta" : "Nuevo registro clínico"}
                      </p>
                      <h3 className="text-lg font-bold leading-snug text-navy-700 dark:text-white sm:text-xl">
                        {editandoId
                          ? `Consulta N.º ${form.numero} · ${etiquetaConsulta(form.numero, form.tipoConsulta)}`
                          : `Nueva consulta · ${etiquetaConsulta(form.numero, form.tipoConsulta)}`}
                      </h3>
                      <p className="mt-1.5 flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400">
                        <MdCheckCircle className="h-3.5 w-3.5 text-green-500" />
                        Tu avance se conserva automáticamente como borrador
                      </p>
                    </div>
                  </div>
                  <div className="consulta-form-actions flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={cancelar}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-bold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-gray-200 dark:hover:bg-navy-700"
                    >
                      <MdCancel className="h-4 w-4" /> Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => generarPDFConsultaNutricional(id!, form)}
                      className="flex items-center justify-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-400/20 dark:bg-red-500/10 dark:text-red-300"
                    >
                      <MdPictureAsPdf className="h-4 w-4" /> PDF
                    </button>
                    <button
                      type="button"
                      onClick={guardar}
                      className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-brand-600"
                    >
                      <MdSave className="h-4 w-4" /> Guardar
                    </button>
                  </div>
                </div>
              </Card>

              <Seccion numero={1} titulo="Datos de la consulta">
                <GrupoFormulario
                  titulo="Información general"
                  descripcion="Estos datos identifican la consulta y aparecerán en el reporte PDF."
                >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 3xl:grid-cols-3">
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
                    <CampoSelect
                      valor={form.modalidad || ""}
                      opciones={["Presencial", "Virtual"]}
                      onChange={(v) =>
                        actualizar("modalidad", v as Consulta["modalidad"])
                      }
                      placeholder="Presencial"
                    />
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
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Tipo de consulta
                    </label>
                    <ModalSelect
                      id="tipo-consulta"
                      value={form.tipoConsulta || ""}
                      onChange={(v) => actualizar("tipoConsulta", v as TipoConsulta)}
                      options={TIPOS_CONSULTA}
                      placeholder="Seleccione..."
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Profesional
                    </label>
                    <input
                      type="text"
                      value={form.profesional || ""}
                      onChange={(e) => actualizar("profesional", e.target.value)}
                      placeholder="Nombre del profesional"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                </div>
                </GrupoFormulario>
              </Seccion>

              <Seccion numero={2} titulo="Motivo y objetivos de la consulta">
                <Campo
                  label="Motivo principal de la consulta"
                  value={form.motivo}
                  onChange={(v) => actualizar("motivo", v)}
                  rows={4}
                  placeholder="Describe brevemente por qué el paciente asiste hoy..."
                  ayuda="Ejemplo: control de peso, ajuste del plan, seguimiento de síntomas o revisión de exámenes."
                />
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Prioridades de esta consulta
                  </label>
                  <p className="consulta-field-help mb-2">Selecciona todos los temas que aplican.</p>
                  <ModalSelect
                    id="prioridades"
                    multiple
                    value={(form.prioridades || []).join(", ")}
                    onChange={(v) =>
                      actualizar("prioridades", v ? v.split(", ") : [])
                    }
                    options={aOps(PRIORIDADES_CONSULTA)}
                    placeholder="Seleccionar prioridades..."
                  />
                  {(form.prioridades || []).includes("Otra") && (
                    <input
                      type="text"
                      value={form.prioridadOtra || ""}
                      onChange={(e) => actualizar("prioridadOtra", e.target.value)}
                      placeholder="Describa la prioridad"
                      className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  )}
                </div>
              </Seccion>

              <Seccion numero={3} titulo="Evolución desde la última consulta">
                <Campo
                  label="Evolución desde la consulta anterior"
                  value={form.evaluacionUltima}
                  onChange={(v) => actualizar("evaluacionUltima", v)}
                  rows={5}
                  placeholder="Resume cómo ha estado el paciente, qué cambios logró y qué dificultades presentó..."
                  ayuda="Incluye adherencia, cambios físicos o clínicos, barreras y logros relevantes."
                />
              </Seccion>

              <Seccion numero={4} titulo="Síntomas y tolerancia gastrointestinal">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Estado general
                  </label>
                  <p className="consulta-field-help mb-2">Si no hay síntomas o no se evaluaron, selecciona una opción para simplificar esta sección.</p>
                  <ModalSelect
                    id="gi-estado"
                    value={form.giEstado || ""}
                    onChange={(v) =>
                      actualizar("giEstado", v as Consulta["giEstado"])
                    }
                    options={[
                      { value: "", label: "Con síntomas (evaluados)" },
                      ...OPCIONES_GI_ESTADO,
                    ]}
                    placeholder="Con síntomas (evaluados)"
                  />
                </div>

                {form.giEstado ? (
                  <p className="consulta-info-message">
                    {form.giEstado === "sin_sintomas"
                      ? "Paciente sin síntomas gastrointestinales."
                      : form.giEstado === "no_evaluado"
                      ? "Síntomas gastrointestinales no evaluados en esta consulta."
                      : "Sin cambios respecto a la consulta anterior."}
                  </p>
                ) : (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                        Síntomas presentes
                      </label>
                      <p className="consulta-field-help mb-2">Selecciona cada síntoma y completa su frecuencia, duración e intensidad.</p>
                      <ModalSelect
                        id="sintomas-gi"
                        multiple
                        allowOther
                        otherPlaceholder="Nombre de otro síntoma..."
                        value={(form.sintomasGi || []).map((s) => s.nombre).join(", ")}
                        onChange={(v) => {
                          const seleccionados = v ? v.split(", ") : [];
                          setForm((prev) => {
                            const actuales = prev.sintomasGi || [];
                            return {
                              ...prev,
                              sintomasGi: seleccionados.map((nombre) => {
                                const existente = actuales.find(
                                  (s) => s.nombre === nombre
                                );
                                return (
                                  existente || {
                                    id: nuevoId(),
                                    nombre,
                                    custom: !SINTOMAS_GI.includes(nombre),
                                  }
                                );
                              }),
                            };
                          });
                        }}
                        options={aOps(SINTOMAS_GI)}
                        placeholder="Seleccionar síntomas..."
                      />
                    </div>

                    {(form.sintomasGi || []).map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700/40"
                      >
                        <div className="mb-2 flex items-center gap-2">
                          {s.custom ? (
                            <input
                              type="text"
                              value={s.nombre}
                              onChange={(e) => actualizarSintomaGi(s.id, "nombre", e.target.value)}
                              placeholder="Nombre del síntoma"
                              className="flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm font-bold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                            />
                          ) : (
                            <p className="flex-1 text-sm font-bold text-navy-700 dark:text-white">
                              {s.nombre}
                            </p>
                          )}
                          <button
                            type="button"
                            onClick={() => quitarSintomaGi(s.id)}
                            aria-label={`Quitar síntoma ${s.nombre || "personalizado"}`}
                            title="Quitar síntoma"
                            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100"
                          >
                            <MdDelete className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 3xl:grid-cols-4">
                          <div className="consulta-compact-field">
                            <span>Frecuencia</span>
                            <ModalSelect
                              id={`frec-${s.id}`}
                              value={s.frecuencia || ""}
                              onChange={(v) => actualizarSintomaGi(s.id, "frecuencia", v)}
                              options={aOps(FRECUENCIAS_GI)}
                              placeholder="Selecciona..."
                            />
                          </div>
                          <div className="consulta-compact-field">
                            <span>Duración</span>
                            <ModalSelect
                              id={`dura-${s.id}`}
                              value={s.duracion || ""}
                              onChange={(v) => actualizarSintomaGi(s.id, "duracion", v)}
                              options={aOps(DURACIONES_GI)}
                              placeholder="Selecciona..."
                            />
                          </div>
                          <div className="consulta-compact-field">
                            <span>Intensidad</span>
                            <ModalSelect
                              id={`inte-${s.id}`}
                              value={s.intensidad || ""}
                              onChange={(v) => actualizarSintomaGi(s.id, "intensidad", v)}
                              options={aOps(INTENSIDADES_GI)}
                              placeholder="Selecciona..."
                            />
                          </div>
                          <div className="consulta-compact-field">
                            <span>Desencadenantes</span>
                            <ModalSelect
                              id={`desenc-${s.id}`}
                              multiple
                              allowOther
                              otherPlaceholder="Ej: otro desencadenante..."
                              value={s.desencadenantes || ""}
                              onChange={(v) => actualizarSintomaGi(s.id, "desencadenantes", v)}
                              options={aOps(DESENCADENANTES_COMUNES)}
                              placeholder="Seleccionar..."
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}

                <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-white/10 dark:bg-navy-800">
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                    Detalle intestinal
                  </p>
                      <div className="mb-3">
                        <p className="mb-2 text-sm font-medium text-navy-700 dark:text-white">
                          Escala de Bristol
                        </p>
                        <img
                          src="/escala de bristol.jpeg"
                          alt="Escala de Bristol"
                          className="mb-3 w-full rounded-lg border border-gray-200 max-w-md dark:border-white/10"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {BRISTOL_GI.map((b) => {
                            const activa = form.giBristol === b;
                            return (
                              <button
                                key={b}
                                type="button"
                                title={BRISTOL_DESCRIPCIONES[b]}
                                onClick={() => actualizar("giBristol", activa ? "" : b)}
                                aria-pressed={activa}
                                className={`rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition ${
                                  activa
                                    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                                    : "border-gray-200 hover:border-gray-300 dark:border-white/10"
                                }`}
                              >
                                Tipo {b}
                              </button>
                            );
                          })}
                        </div>
                        {form.giBristol && (
                          <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                            Tipo {form.giBristol}: {BRISTOL_DESCRIPCIONES[form.giBristol]}
                          </p>
                        )}
                        {consultaAnterior?.giBristol && (
                          <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 dark:border-blue-500/20 dark:bg-blue-500/10">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-blue-600 dark:text-blue-300">
                              Consulta anterior · {formatearFecha(consultaAnterior.fecha)}
                            </p>
                            <p className="mt-0.5 text-xs text-blue-700 dark:text-blue-300">
                              Tipo {consultaAnterior.giBristol} —{" "}
                              {BRISTOL_DESCRIPCIONES[consultaAnterior.giBristol] || ""}
                              {form.giBristol
                                ? form.giBristol === consultaAnterior.giBristol
                                  ? " · sin cambios"
                                  : ` → Tipo ${form.giBristol} (cambió)`
                                : ""}
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-gray-500">
                            Frecuencia evacuatoria
                          </p>
                          <ModalSelect
                            id="frec-evacuatoria"
                            value={form.giFrecuenciaEvacuatoria || ""}
                            onChange={(v) => actualizar("giFrecuenciaEvacuatoria", v)}
                            options={aOps(FRECUENCIA_EVACUATORIA)}
                            placeholder="Seleccione..."
                          />
                        </div>
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-gray-500">
                            Sangre o moco en heces
                          </p>
                          <ModalSelect
                            id="gi-sangre-moco"
                            value={form.giSangreMoco || ""}
                            onChange={(v) => actualizar("giSangreMoco", v)}
                            options={aOps(SANGRE_MOCO)}
                            placeholder="Seleccione..."
                          />
                        </div>
                      </div>
                    </div>

                <Campo
                  label="Descripción adicional, hallazgos y cambios clínicos"
                  value={form.sintomasGastro}
                  onChange={(v) => actualizar("sintomasGastro", v)}
                  rows={6}
                  placeholder="Detalla cuándo aparecen los síntomas, cómo evolucionan y qué los alivia o empeora; añade síntomas no gastrointestinales, hallazgos relevantes, diagnósticos nuevos o cambios clínicos..."
                  ayuda="Un solo espacio para todo lo que no cabe en los campos de arriba."
                />
              </Seccion>

              <Seccion numero={5} titulo="Alimentación y nutrición">
                <GrupoFormulario
                  titulo="Adherencia y organización"
                  descripcion="Evalúa cómo está siguiendo el plan y la distribución de sus comidas."
                >
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Adherencia al plan nutricional
                  </label>
                  <CampoSelect
                    valor={form.adherencia}
                    opciones={ADHERENCIA_OPCIONES}
                    onChange={(v) => actualizar("adherencia", v)}
                    placeholder="Seleccione..."
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <CampoSelect
                    label="Número de comidas"
                    valor={form.alimComidas}
                    opciones={COMIDAS_OPCIONES}
                    onChange={(v) => actualizar("alimComidas", v)}
                  />
                  <CampoSelect
                    label="Regularidad de horarios"
                    valor={form.alimHorarios}
                    opciones={REGULARIDAD_OPCIONES}
                    onChange={(v) => actualizar("alimHorarios", v)}
                  />
                  <CampoSelect
                    label="Cumplimiento de porciones"
                    valor={form.alimPorciones}
                    opciones={PORCIONES_OPCIONES}
                    onChange={(v) => actualizar("alimPorciones", v)}
                  />
                </div>
                </GrupoFormulario>

                <GrupoFormulario
                  titulo="Consumo diario"
                  descripcion="Registra porciones aproximadas y la hidratación habitual del paciente."
                >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <CampoSelect
                    label="Frutas (al día)"
                    valor={form.alimFrutas}
                    opciones={PORCIONES_DIARIAS}
                    onChange={(v) => actualizar("alimFrutas", v)}
                  />
                  <CampoSelect
                    label="Vegetales (al día)"
                    valor={form.alimVegetales}
                    opciones={PORCIONES_DIARIAS}
                    onChange={(v) => actualizar("alimVegetales", v)}
                  />
                  <CampoSelect
                    label="Proteínas (al día)"
                    valor={form.alimProteinas}
                    opciones={PORCIONES_DIARIAS}
                    onChange={(v) => actualizar("alimProteinas", v)}
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Hidratación diaria
                  </label>
                  <p className="consulta-field-help mb-3">1 vaso ≈ 250 ml. Registra el consumo, la bebida principal y la estimación total en litros.</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <label className="consulta-compact-field">
                      <span>Consumo por día</span>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          inputMode="decimal"
                          placeholder="Ej: 8"
                          value={form.hidratacion?.cantidad || ""}
                          onChange={(e) => actualizarHidratacion("cantidad", e.target.value)}
                          className="min-w-[110px] flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                        />
                        <select
                          value={form.hidratacion?.unidad || ""}
                          onChange={(e) => actualizarHidratacion("unidad", e.target.value)}
                          className="w-28 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                        >
                          <option value="">Unidad</option>
                          {HIDRATACION_UNIDADES.map((u) => (
                            <option key={u} value={u}>{u}</option>
                          ))}
                        </select>
                      </div>
                    </label>
                    <div className="consulta-compact-field">
                      <span>Bebida principal</span>
                      <ModalSelect
                        id="hidratacion-bebida"
                        value={form.hidratacion?.tipoBebida || ""}
                        onChange={(v) => actualizarHidratacion("tipoBebida", v)}
                        options={aOps(HIDRATACION_BEBIDAS)}
                        placeholder="Seleccionar..."
                      />
                          </div>
                    <label className="consulta-compact-field">
                      <span>Estimación total/día (litros)</span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        inputMode="decimal"
                        placeholder="Ej: 2"
                        value={form.hidratacion?.estimacionTotal || ""}
                        onChange={(e) => actualizarHidratacion("estimacionTotal", e.target.value)}
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      />
                    </label>
                    {form.hidratacion?.nota && (
                      <label className="consulta-compact-field">
                        <span>Registro anterior</span>
                        <input
                          type="text"
                          value={form.hidratacion.nota}
                          onChange={(e) => actualizarHidratacion("nota", e.target.value)}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                        />
                      </label>
                    )}
                  </div>
                </div>
                </GrupoFormulario>

                <GrupoFormulario
                  titulo="Comentarios"
                  descripcion="Anota cambios concretos en la alimentación de este período."
                >
                <Campo
                  label="Cambios en la alimentación"
                  value={form.cambiosAlimentacion}
                  onChange={(v) => actualizar("cambiosAlimentacion", v)}
                  placeholder="Ej: mejoró el desayuno, aumentó vegetales..."
                />
                </GrupoFormulario>
              </Seccion>

              <Seccion numero={6} titulo="Actividad física, descanso y estrés">
                <p className="consulta-section-intro">
                  Estos datos ayudan a interpretar la evolución y ajustar las recomendaciones.
                </p>
                <GrupoFormulario
                  titulo="Movimiento, descanso y estrés"
                  descripcion="Estos datos ayudan a interpretar la evolución y ajustar las recomendaciones."
                >
                <div className="consulta-subgroup">
                  <p className="consulta-subgroup-title">Actividad física</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 3xl:grid-cols-4">
                    <div className="consulta-compact-field">
                      <span>Tipo de actividad</span>
                      <ModalSelect
                        id="af-tipo"
                        allowOther
                        otherPlaceholder="Ej: otra actividad..."
                        value={form.afTipo || ""}
                        onChange={(v) => actualizar("afTipo", v)}
                        options={aOps(ACTIVIDADES_COMUNES)}
                        placeholder="Seleccionar..."
                      />
                    </div>
                    <div className="consulta-compact-field">
                      <span>Frecuencia</span>
                      <ModalSelect
                        id="af-frecuencia"
                        value={form.afFrecuencia || ""}
                        onChange={(v) => actualizar("afFrecuencia", v)}
                        options={aOps(AF_FRECUENCIA)}
                        placeholder="Selecciona..."
                      />
                          </div>
                    <div className="consulta-compact-field">
                      <span>Duración por sesión</span>
                      <ModalSelect
                        id="af-duracion"
                        allowOther
                        otherPlaceholder="Ej: 75 min..."
                        value={form.afDuracion || ""}
                        onChange={(v) => actualizar("afDuracion", v)}
                        options={aOps(DURACIONES_SESION)}
                        placeholder="Seleccionar..."
                      />
                    </div>
                    <div className="consulta-compact-field">
                      <span>Intensidad</span>
                      <ModalSelect
                        id="af-intensidad"
                        value={form.afIntensidad || ""}
                        onChange={(v) => actualizar("afIntensidad", v)}
                        options={aOps(AF_INTENSIDAD)}
                        placeholder="Selecciona..."
                      />
                    </div>
                  </div>
                </div>

                <div className="consulta-subgroup">
                  <p className="consulta-subgroup-title">Descanso y estrés</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Horas de sueño
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="24"
                      value={form.suenoHoras || ""}
                      onChange={(e) => actualizar("suenoHoras", e.target.value)}
                      placeholder="Ej: 7"
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <CampoSelect
                    label="Calidad de sueño"
                    valor={form.suenoCalidad}
                    opciones={SUEÑO_CALIDAD}
                    onChange={(v) => actualizar("suenoCalidad", v)}
                  />
                  <CampoSelect
                    label="Estrés"
                    valor={form.estres}
                    opciones={ESTRES_OPCIONES}
                    onChange={(v) => actualizar("estres", v)}
                  />
                </div>
                </div>
                </GrupoFormulario>

                <GrupoFormulario
                  titulo="Comentarios sobre hábitos"
                  descripcion="Anota cualquier otro hábito que pueda influir en el plan."
                >
                <Campo
                  label="Otros hábitos relevantes"
                  value={form.actividadFisica}
                  onChange={(v) => actualizar("actividadFisica", v)}
                  placeholder="Ej: horarios irregulares, pantallas antes de dormir, consumo de alcohol o tabaco..."
                />
                </GrupoFormulario>
              </Seccion>

              <Seccion numero={7} titulo="Medicación y suplementación">
                <p className="consulta-section-intro">
                  Registra lo que el paciente utiliza actualmente y cualquier cambio desde la última consulta. Si no usa medicamentos o suplementos, escribe “Ninguno”.
                </p>
                <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                  <GrupoFormulario
                    titulo="Medicamentos"
                    descripcion="Incluye nombre, dosis y frecuencia cuando estén disponibles."
                  >
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                        Medicamentos actuales
                      </label>
                      <p className="consulta-field-help mb-2">Marca los que use y usa "Otro" para añadir dosis o frecuencia.</p>
                      <ModalSelect
                        id="medicamentos-actuales"
                        multiple
                        allowOther
                        otherPlaceholder="Ej: Metformina 850 mg cada 12 h..."
                        value={form.medicamentos}
                        onChange={(v) => actualizar("medicamentos", v)}
                        options={aOps(MEDICAMENTOS_SUGERIDOS)}
                        placeholder="Seleccionar medicamentos..."
                      />
                    </div>
                    <CampoSelect
                      label="Cambios desde la consulta anterior"
                      valor={form.medCambios || ""}
                      opciones={OPCIONES_CAMBIOS_MED}
                      onChange={(v) => actualizar("medCambios", v)}
                    />
                  </GrupoFormulario>

                  <GrupoFormulario
                    titulo="Suplementos"
                    descripcion="Añade vitaminas, minerales, proteínas u otros complementos."
                  >
                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-gray-500">
                        Suplementos actuales
                      </label>
                      <p className="consulta-field-help mb-2">Marca los que usa y usa "Otro" para añadir dosis.</p>
                      <ModalSelect
                        id="suplementos-actuales"
                        multiple
                        allowOther
                        otherPlaceholder="Ej: Vitamina D 1000 UI al día..."
                        value={form.suplementos}
                        onChange={(v) => actualizar("suplementos", v)}
                        options={aOps(SUPLEMENTOS_SUGERIDOS)}
                        placeholder="Seleccionar suplementos..."
                      />
                    </div>
                    <CampoSelect
                      label="Cambios desde la consulta anterior"
                      valor={form.supCambios || ""}
                      opciones={OPCIONES_CAMBIOS_MED}
                      onChange={(v) => actualizar("supCambios", v)}
                    />
                  </GrupoFormulario>
                </div>
              </Seccion>

              <Seccion numero={8} titulo="Evaluación antropométrica">
                <p className="consulta-section-intro">
                  Revisa el resumen más reciente. Para registrar nuevas mediciones o consultar el detalle, abre la evaluación antropométrica.
                </p>
                {ultimaAntropometria ? (
                  <div className="consulta-antropometry-card">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-500">
                        Resumen de la última evaluación
                      </p>
                      <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 dark:bg-brand-500/15 dark:text-brand-200">
                        {regsAntropo[1]
                          ? `${formatearFecha(regsAntropo[1].fecha)} → `
                          : ""}
                        {formatearFecha(ultimaAntropometria.fecha)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 4xl:grid-cols-6">
                      {[
                        { l: "Peso", k: "peso", u: "kg", v: ultimaAntropometria.peso ? `${ultimaAntropometria.peso} kg` : "—" },
                        { l: "Talla", k: "talla", u: "cm", v: ultimaAntropometria.talla ? `${ultimaAntropometria.talla} cm` : "—" },
                        { l: "IMC", k: "imc", u: "", v: ultimaAntropometria.imc ? Number(ultimaAntropometria.imc).toFixed(1) : "—" },
                        { l: "Cintura", k: "cintura", u: "cm", v: ultimaAntropometria.cintura ? `${ultimaAntropometria.cintura} cm` : "—" },
                        { l: "Grasa corporal", k: "grasaCorporal", u: "%", v: ultimaAntropometria.grasaCorporal ? `${Number(ultimaAntropometria.grasaCorporal).toFixed(1)} %` : "—" },
                        { l: "Peso ideal", k: "pesoIdealPromedio", u: "kg", v: ultimaAntropometria.pesoIdealPromedio ? `${Number(ultimaAntropometria.pesoIdealPromedio).toFixed(1)} kg` : "—" },
                      ].map((d) => {
                        const ante = regsAntropo[1];
                        const dlt = deltaEvolucion(
                          (ultimaAntropometria as any)[d.k],
                          ante ? (ante as any)[d.k] : null
                        );
                        const conDelta =
                          !!dlt && (dlt.txt.startsWith("↓") || dlt.txt.startsWith("↑"));
                        return (
                          <div key={d.l} className="consulta-metric-card">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-gray-400">{d.l}</p>
                            <p className="mt-0.5 text-sm font-bold text-navy-700 dark:text-white">{d.v}</p>
                            {dlt && (
                              <p className={`mt-0.5 text-[11px] font-bold ${dlt.cls}`}>
                                {dlt.txt}
                                {conDelta && d.u ? ` ${d.u}` : ""}
                                {conDelta && dlt.previo
                                  ? ` · antes ${dlt.previo}${d.u ? ` ${d.u}` : ""}`
                                  : ""}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => irAReferencia(`/admin/paciente/antropometria/${id}`)}
                      className="consulta-primary-link mt-4"
                    >
                      <MdStraighten className="h-4 w-4" /> Ver evaluación antropométrica completa
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-gray-300 p-5 text-center dark:border-white/10">
                    <p className="text-sm text-gray-500">
                      Este paciente aún no tiene evaluación antropométrica registrada.
                    </p>
                    <button
                      type="button"
                      onClick={() => irAReferencia(`/admin/paciente/antropometria/${id}`)}
                      className="consulta-primary-link"
                    >
                      <MdStraighten className="h-4 w-4" /> Crear evaluación antropométrica
                    </button>
                  </div>
                )}
              </Seccion>

              <Seccion numero={9} titulo="Resultados bioquímicos y clínicos">
                <p className="consulta-section-intro">
                  Igual que en la Historia Clínica: elige el perfil para cargar su
                  plantilla completa con unidades, valores de referencia y
                  clasificación automática del resultado.
                </p>
                <ExamenBioquimicoPanel
                  disponibilidad={form.examenesDisponibilidad || "no"}
                  examenes={form.examenesFilas || []}
                  historial={form.examenesHistorial || []}
                  ficha={form.examenesFicha}
                  onChange={actualizarExamenes}
                />
                <Campo
                  label="Comentarios sobre los resultados"
                  value={form.examenesComentarios}
                  onChange={(v) => actualizar("examenesComentarios", v)}
                  rows={4}
                  placeholder="Resume hallazgos relevantes, comparación con exámenes anteriores o indicaciones del médico..."
                />
              </Seccion>

              <Seccion numero={10} titulo="Evaluación nutricional">
                <Campo
                  label="Interpretación y valoración nutricional"
                  value={form.evaluacionNutricional}
                  onChange={(v) => actualizar("evaluacionNutricional", v)}
                  rows={5}
                  placeholder="Integra la evolución, los hábitos, la antropometría y los resultados clínicos en una valoración..."
                  ayuda="Resume el estado actual del paciente y los hallazgos que orientarán la intervención."
                />
              </Seccion>

              <Seccion numero={11} titulo="Intervención nutricional">
                <Campo
                  label="Intervención realizada"
                  value={form.intervencionNutricional}
                  onChange={(v) => actualizar("intervencionNutricional", v)}
                  rows={5}
                  placeholder="Describe las recomendaciones, estrategias y educación alimentaria realizadas durante la consulta..."
                  ayuda="Registra las acciones acordadas con el paciente, no solo la información que se le entregó."
                />
              </Seccion>

              <Seccion numero={12} titulo="Modificaciones del plan nutricional">
                <Campo
                  label="Cambios realizados al plan nutricional"
                  value={form.modificacionesPlan}
                  onChange={(v) => actualizar("modificacionesPlan", v)}
                  rows={5}
                  placeholder="Detalla cambios en horarios, distribución, porciones, alimentos, preparaciones o suplementación..."
                  ayuda="Si no fue necesario modificar el plan, puedes escribir “Se mantiene el plan actual”."
                />
              </Seccion>

              <Seccion numero={13} titulo="Objetivos para la próxima consulta">
                <p className="consulta-section-intro">
                  Define objetivos concretos y fáciles de revisar en el próximo control. Es preferible pocos acuerdos claros que una lista extensa.
                </p>
                <div>
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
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
                    <div className="consulta-empty-inline">
                      <MdFlag className="h-6 w-6" />
                      <p>Todavía no hay objetivos para el siguiente período.</p>
                      <button type="button" onClick={agregarObjetivo}>
                        <MdAdd className="h-4 w-4" /> Agregar el primero
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {form.objetivos.map((o, indice) => (
                        <div key={o.id} className="consulta-objective-row">
                          <span className="consulta-objective-number">{indice + 1}</span>
                          <label className="sr-only" htmlFor={`objetivo-${o.id}`}>
                            Objetivo {indice + 1}
                          </label>
                          <input
                            id={`objetivo-${o.id}`}
                            type="text"
                            value={o.texto}
                            onChange={(e) => actualizarObjetivo(o.id, e.target.value)}
                            placeholder="Ej: Beber 2 litros de agua al día durante la próxima semana"
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                          />
                          <button
                            type="button"
                            onClick={() => eliminarObjetivo(o.id)}
                            aria-label={`Eliminar objetivo ${indice + 1}`}
                            title="Eliminar objetivo"
                            className="consulta-delete-button"
                          >
                            <MdDelete className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Campo
                  label="Tareas y acuerdos con el paciente"
                  value={form.tareas}
                  onChange={(v) => actualizar("tareas", v)}
                  rows={4}
                  placeholder="Ej: completar el registro alimentario, enviar fotografías de las comidas o conseguir un alimento específico..."
                />
                <label className="consulta-training-check">
                  <input
                    type="checkbox"
                    checked={form.huboEntrenamiento}
                    onChange={(e) => actualizar("huboEntrenamiento", e.target.checked)}
                    className="h-5 w-5 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
                  />
                  <span>
                    <span className="block text-sm font-bold text-navy-700 dark:text-white">
                      Se realizó entrenamiento durante la consulta
                    </span>
                    <span className="mt-0.5 block text-xs font-normal text-gray-500 dark:text-gray-400">
                      Marca esta opción si hubo práctica, demostración o educación aplicada.
                    </span>
                  </span>
                </label>
              </Seccion>

              <Seccion numero={14} titulo="Próximo control">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Fecha tentativa
                    </label>
                    <input
                      type="date"
                      value={form.proximoControl?.fechaTentativa || ""}
                      onChange={(e) => actualizarProximo("fechaTentativa", e.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                      Tiempo estimado
                    </label>
                    <ModalSelect
                      id="proximo-tiempo"
                      allowOther
                      otherPlaceholder="Ej: 10 días..."
                      value={form.proximoControl?.tiempoEstimado || ""}
                      onChange={(v) => actualizarProximo("tiempoEstimado", v)}
                      options={aOps(TIEMPOS_ESTIMADO)}
                      placeholder="Seleccionar..."
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Indicaciones previas al próximo control
                  </label>
                  <ModalSelect
                    id="indicaciones-proximo"
                    multiple
                    value={(form.proximoControl?.indicaciones || []).join(", ")}
                    onChange={(v) =>
                      actualizarProximo(
                        "indicaciones",
                        v ? v.split(", ") : []
                      )
                    }
                    options={aOps(INDICACIONES_PROXIMO_CONTROL)}
                    placeholder="Seleccionar indicaciones..."
                  />
                  {(form.proximoControl?.indicaciones || []).includes("Otra") && (
                    <input
                      type="text"
                      value={form.proximoControl?.indicacionOtra || ""}
                      onChange={(e) => actualizarProximo("indicacionOtra", e.target.value)}
                      placeholder="Describa la indicación"
                      className="mt-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                  )}
                </div>
              </Seccion>

              <Seccion numero={15} titulo="Observaciones">
                <Campo
                  value={form.observaciones}
                  onChange={(v) => actualizar("observaciones", v)}
                />
              </Seccion>

              <div className="consulta-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <p className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                  <MdCheckCircle className="h-4 w-4 flex-shrink-0 text-green-500" />
                  Revisa la información antes de finalizar el registro.
                </p>
                <div className="flex flex-wrap justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={cancelar}
                    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-gray-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={guardar}
                    className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/20 transition hover:-translate-y-0.5 hover:bg-brand-600"
                  >
                    <MdSave className="h-4 w-4" /> Guardar consulta
                  </button>
                </div>
              </div>
            </FormularioSeccionesContext.Provider>
          )}
        </div>

        {/* Columna derecha */}
        <aside className="min-w-0 space-y-4">
          {ultimaAntropometria?.metas && (
            <Card extra="consulta-card p-5">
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

          <Card extra="consulta-card overflow-hidden p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h4 className="flex items-center gap-2.5 text-base font-bold text-navy-700 dark:text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-300">
                  <MdHistory className="h-5 w-5" />
                </span>
                Historial de consultas
              </h4>
              <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-600 dark:bg-navy-700 dark:text-gray-300">
                {consultas.length}
              </span>
            </div>
            {consultas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center dark:border-white/10">
                <MdHistory className="mx-auto mb-2 h-7 w-7 text-gray-300" />
                <p className="text-xs leading-relaxed text-gray-400">
                  Las consultas guardadas aparecerán aquí.
                </p>
              </div>
            ) : (
              <>
                <div className="consulta-history-list space-y-2.5">
                  {(mostrarTodas ? consultas : consultas.slice(0, 5)).map((c) => {
                    const activa = modo === "ver" && vista?.id === c.id;
                    return (
                      <article
                        key={c.id}
                        className={`overflow-hidden rounded-xl border transition duration-200 ${
                          activa
                            ? "border-brand-400 bg-brand-50/80 shadow-sm ring-1 ring-brand-200 dark:border-brand-400/50 dark:bg-brand-500/10 dark:ring-brand-400/20"
                            : "border-gray-100 bg-white hover:border-brand-200 hover:shadow-sm dark:border-white/10 dark:bg-navy-800 dark:hover:border-brand-400/40"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => ver(c)}
                          className="group w-full p-3 text-left"
                          aria-label={`Ver consulta ${c.numero}`}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                              activa
                                ? "bg-brand-500 text-white"
                                : "bg-gray-100 text-gray-600 dark:bg-navy-700 dark:text-gray-300"
                            }`}>
                              {c.numero}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-bold leading-snug text-navy-700 dark:text-white">
                                {etiquetaConsulta(c.numero, c.tipoConsulta)}
                              </span>
                              <span className="mt-1 flex items-center gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                                <MdDateRange className="h-3.5 w-3.5" />
                                {formatearFecha(c.fecha)}
                              </span>
                            </span>
                            {activa ? (
                              <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-brand-700 dark:bg-brand-500/20 dark:text-brand-200">
                                Actual
                              </span>
                            ) : (
                              <MdChevronRight className="mt-1 h-4 w-4 flex-shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-brand-500" />
                            )}
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 pl-[42px]">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              c.modalidad === "Virtual"
                                ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                                : "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                            }`}>
                              {c.modalidad || "Presencial"}
                            </span>
                            {c.duracionMin && (
                              <span className="text-[10px] font-medium text-gray-400">
                                {c.duracionMin} min
                              </span>
                            )}
                          </div>
                          {c.motivo && (
                            <p className="consulta-history-motivo mt-2 pl-[42px] text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
                              {c.motivo}
                            </p>
                          )}
                        </button>
                        <div className="flex items-center justify-end gap-1 border-t border-gray-100/80 px-2 py-1.5 dark:border-white/5">
                          <button
                            type="button"
                            onClick={() => editar(c)}
                            className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-gray-500 transition hover:bg-gray-100 hover:text-brand-600 dark:text-gray-400 dark:hover:bg-navy-700"
                            title="Editar consulta"
                          >
                            <MdEdit className="h-3.5 w-3.5" /> Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => eliminar(c.id)}
                            aria-label={`Eliminar consulta ${c.numero}`}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-500/10"
                            title="Eliminar consulta"
                          >
                            <MdDelete className="h-4 w-4" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {consultas.length > 5 && (
                  <button
                    type="button"
                    onClick={() => setMostrarTodas((v) => !v)}
                    className="mt-3 flex w-full items-center justify-center gap-1 rounded-xl bg-gray-50 px-3 py-2.5 text-xs font-bold text-brand-600 transition hover:bg-brand-50 dark:bg-navy-700/50 dark:text-brand-300 dark:hover:bg-navy-700"
                  >
                    {mostrarTodas ? "Ver menos" : `Ver todas las consultas (${consultas.length})`}
                    <MdKeyboardArrowDown className={`h-4 w-4 transition-transform ${mostrarTodas ? "rotate-180" : ""}`} />
                  </button>
                )}
              </>
            )}
          </Card>

          {(modo === "editar" ? form.cierreConsultaAnterior : consultaVista?.cierreConsultaAnterior) && (
            <Card extra="consulta-card p-5">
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

          {/* Accesos rapidos a los modulos */}
          <Card extra="consulta-card p-5">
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
          <Card extra="consulta-card p-5">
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
            <Card extra="consulta-card p-5">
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
            <Card extra="consulta-card p-5">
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
        </aside>
      </div>
    </div>
  );
};

export default Consultas;
