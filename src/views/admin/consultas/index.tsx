import React, { useEffect, useState } from "react";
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
  MdHistory,
  MdInsights,
  MdStickyNote2,
  MdStraighten,
  MdChevronRight,
  MdRestaurantMenu,
  MdAssignment,
} from "react-icons/md";
import { Consulta, consultaVacia, normalizarConsulta, nuevoObjetivo } from "./types";
import { generarPDFConsultaNutricional } from "utils/generarPDFConsultaNutricional";

const PREFIJO_CONSULTAS = "consultas_";
const PREFIJO_NOTAS_RAPIDAS = "notas_rapidas_";

const OPCIONES_ADHERENCIA = [
  "Muy buena",
  "Buena",
  "Regular",
  "Mala",
  "No aplica",
];

const formatearFecha = (iso: string): string => {
  if (!iso) return "—";
  try {
    return new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString(
      "es-ES"
    );
  } catch {
    return iso;
  }
};

// Encabezado numerado de sección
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
  const [consulta, setConsulta] = useState<Consulta>(consultaVacia(id || "", 1));
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [notasRapidas, setNotasRapidas] = useState("");
  const [guardado, setGuardado] = useState(false);

  // Referencia: última antropometría, anamnesis y plan actual
  const [ultimaAntropometria, setUltimaAntropometria] = useState<any>(null);
  const [ultimaAnamnesis, setUltimaAnamnesis] = useState<any>(null);
  const [planActual, setPlanActual] = useState<any>(null);

  useEffect(() => {
    if (!id) return;

    // Paciente
    try {
      const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : undefined;
      if (encontrado) {
        setNombrePaciente(encontrado.nombre || "Paciente");
      } else {
        setNombrePaciente("Paciente no encontrado");
      }
    } catch {
      /* ignore */
    }

    // Consultas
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
    const siguiente = lista.length > 0 ? Math.max(...lista.map((c) => c.numero || 0)) + 1 : 1;
    setConsulta(consultaVacia(id, siguiente, lista[0]?.objetivos || []));

    // Notas rápidas
    try {
      setNotasRapidas(localStorage.getItem(PREFIJO_NOTAS_RAPIDAS + id) || "");
    } catch {
      /* ignore */
    }

    // Última antropometría
    try {
      const registros = JSON.parse(localStorage.getItem("registrosAntropometria") || "[]");
      const delPaciente = Array.isArray(registros)
        ? registros
            .filter((r: any) => String(r.pacienteId) === String(id))
            .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
        : [];
      setUltimaAntropometria(delPaciente[0] || null);
    } catch {
      /* ignore */
    }

    // Última anamnesis alimentaria
    try {
      const raw = localStorage.getItem("anamnesisAlimentariaHistorial_" + id);
      if (raw) {
        const lista = JSON.parse(raw);
        if (Array.isArray(lista) && lista.length > 0) {
          lista.sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
          setUltimaAnamnesis(lista[0]);
        }
      }
    } catch {
      /* ignore */
    }

    // Plan actual
    try {
      const raw = localStorage.getItem("planesNutricionales_" + id);
      if (raw) {
        const planes = JSON.parse(raw);
        if (Array.isArray(planes) && planes.length > 0) {
          planes.sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());
          setPlanActual(planes[0]);
        }
      }
    } catch {
      /* ignore */
    }
  }, [id]);

  const etiquetaConsulta = (numero: number): string =>
    numero === 1 ? "Evaluación inicial" : "Seguimiento";

  const actualizar = (campo: keyof Consulta, valor: any) => {
    setConsulta((prev) => ({ ...prev, [campo]: valor }));
  };

  const persistir = (lista: Consulta[]) => {
    if (!id) return;
    localStorage.setItem(PREFIJO_CONSULTAS + id, JSON.stringify(lista));
    setConsultas([...lista].sort((a, b) => (b.numero || 0) - (a.numero || 0)));
  };

  const guardar = () => {
    if (!id) return;
    const aGuardar: Consulta = { ...consulta, pacienteId: id, estado: "guardada" };
    let lista = [...consultas];
    const idx = lista.findIndex((c) => c.id === aGuardar.id);
    if (idx >= 0) lista[idx] = aGuardar;
    else lista.push(aGuardar);
    persistir(lista);

    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);

    // Dejar listo un formulario nuevo, con los objetivos recién guardados
    const siguiente = Math.max(...lista.map((c) => c.numero || 0)) + 1;
    setConsulta(consultaVacia(id, siguiente, aGuardar.objetivos));
    setEditandoId(null);
  };

  const editar = (c: Consulta) => {
    setConsulta({ ...c });
    setEditandoId(c.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const eliminar = (cid: string) => {
    if (!window.confirm("¿Eliminar esta consulta?")) return;
    const lista = consultas.filter((c) => c.id !== cid);
    persistir(lista);
    if (editandoId === cid && id) {
      const siguiente = lista.length > 0 ? Math.max(...lista.map((c) => c.numero || 0)) + 1 : 1;
      const ordenadas = [...lista].sort((a, b) => (b.numero || 0) - (a.numero || 0));
      setConsulta(consultaVacia(id, siguiente, ordenadas[0]?.objetivos || []));
      setEditandoId(null);
    }
  };

  const nueva = () => {
    const siguiente = consultas.length > 0 ? Math.max(...consultas.map((c) => c.numero || 0)) + 1 : 1;
    setConsulta(consultaVacia(id || "", siguiente, consultas[0]?.objetivos || []));
    setEditandoId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const agregarObjetivo = () => {
    setConsulta((prev) => ({ ...prev, objetivos: [...prev.objetivos, nuevoObjetivo()] }));
  };
  const actualizarObjetivo = (oid: string, texto: string) => {
    setConsulta((prev) => ({
      ...prev,
      objetivos: prev.objetivos.map((o) => (o.id === oid ? { ...o, texto } : o)),
    }));
  };
  const eliminarObjetivo = (oid: string) => {
    setConsulta((prev) => ({
      ...prev,
      objetivos: prev.objetivos.filter((o) => o.id !== oid),
    }));
  };
  const actualizarRevision = (
    rid: string,
    campo: "cumplido" | "comentario",
    valor: any
  ) => {
    setConsulta((prev) => ({
      ...prev,
      revisionObjetivos: prev.revisionObjetivos.map((r) =>
        r.id === rid ? { ...r, [campo]: valor } : r
      ),
    }));
  };

  const guardarNotas = () => {
    if (!id) return;
    localStorage.setItem(PREFIJO_NOTAS_RAPIDAS + id, notasRapidas);
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2500);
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
        {/* Columna izquierda: formulario */}
        <div className="space-y-4 lg:col-span-2">
          <Card extra="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700 dark:text-white">
                <MdEdit className="text-brand-500" />
                {editandoId
                  ? `Editar consulta N.º ${consulta.numero} · ${etiquetaConsulta(
                      consulta.numero
                    )}`
                  : `Nueva consulta · ${etiquetaConsulta(consulta.numero)}`}
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => generarPDFConsultaNutricional(id!, consulta)}
                  className="flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1.5 text-sm font-semibold text-red-600 transition hover:bg-red-200"
                >
                  <MdPictureAsPdf className="h-4 w-4" /> Descargar PDF
                </button>
                <button
                  onClick={nueva}
                  className="flex items-center gap-1 rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-semibold text-navy-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                >
                  <MdAdd className="h-4 w-4" /> Nueva
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                  N.º de consulta
                </label>
                <input
                  type="number"
                  min="1"
                  value={consulta.numero}
                  onChange={(e) => actualizar("numero", parseInt(e.target.value, 10) || 1)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                  Fecha
                </label>
                <input
                  type="date"
                  value={consulta.fecha}
                  onChange={(e) => actualizar("fecha", e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-gray-500">
                  Modalidad
                </label>
                <select
                  value={consulta.modalidad}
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
                  value={consulta.duracionMin}
                  onChange={(e) => actualizar("duracionMin", e.target.value)}
                  placeholder="60"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
              </div>
            </div>
          </Card>

          <Seccion numero={1} titulo="Motivo de la consulta">
            <Campo
              value={consulta.motivo}
              onChange={(v) => actualizar("motivo", v)}
              placeholder="Ej: Control de peso, ajuste de plan, nuevos síntomas, etc."
            />
          </Seccion>

          <Seccion numero={2} titulo="Evaluación desde la última consulta">
            <Campo
              value={consulta.evaluacionUltima}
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
                value={consulta.adherencia}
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
              value={consulta.cambiosAlimentacion}
              onChange={(v) => actualizar("cambiosAlimentacion", v)}
              placeholder="Ej: mejoró el desayuno, aumentó vegetales..."
            />
            <Campo
              label="Actividad física"
              onChange={(v) => actualizar("actividadFisica", v)}
              value={consulta.actividadFisica}
              placeholder="Ej: caminatas 3 veces por semana..."
            />
          </Seccion>

          <Seccion numero={4} titulo="Síntomas y afección clínica actual">
            <Campo
              label="Síntomas gastrointestinales"
              value={consulta.sintomasGastro}
              onChange={(v) => actualizar("sintomasGastro", v)}
              placeholder="Ej: estreñimiento, distensión..."
            />
            <Campo
              label="Otros síntomas relevantes"
              value={consulta.otrosSintomas}
              onChange={(v) => actualizar("otrosSintomas", v)}
            />
            <Campo
              label="Cambios clínicos / Diagnóstico"
              value={consulta.cambiosClinicos}
              onChange={(v) => actualizar("cambiosClinicos", v)}
            />
          </Seccion>

          <Seccion numero={5} titulo="Medicación y suplementación">
            <Campo
              label="Medicamentos actuales"
              value={consulta.medicamentos}
              onChange={(v) => actualizar("medicamentos", v)}
            />
            <Campo
              label="Suplementos"
              value={consulta.suplementos}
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
                value={consulta.examenesFecha}
                onChange={(e) => actualizar("examenesFecha", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:w-64"
              />
            </div>
            <Campo
              label="Comentarios"
              value={consulta.examenesComentarios}
              onChange={(v) => actualizar("examenesComentarios", v)}
            />
          </Seccion>

          <Seccion numero={7} titulo="Evaluación nutricional">
            <Campo
              value={consulta.evaluacionNutricional}
              onChange={(v) => actualizar("evaluacionNutricional", v)}
              placeholder="Interpretación de los cambios observados"
            />
          </Seccion>

          <Seccion numero={8} titulo="Intervención nutricional">
            <Campo
              value={consulta.intervencionNutricional}
              onChange={(v) => actualizar("intervencionNutricional", v)}
              placeholder="Ajustes al plan, recomendaciones, estrategias, educación alimentaria"
            />
          </Seccion>

          <Seccion numero={9} titulo="Modificaciones del plan nutricional">
            <Campo
              value={consulta.modificacionesPlan}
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
              {consulta.objetivos.length === 0 ? (
                <p className="text-xs italic text-gray-400">
                  Sin objetivos agregados.
                </p>
              ) : (
                <div className="space-y-2">
                  {consulta.objetivos.map((o) => (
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
              value={consulta.tareas}
              onChange={(v) => actualizar("tareas", v)}
            />
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={consulta.huboEntrenamiento}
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
              value={consulta.observaciones}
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
        </div>

        {/* Columna derecha */}
        <div className="space-y-5">
          <Card extra="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h4 className="flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                <MdHistory className="text-brand-500" /> Historial de consultas
              </h4>
              <button
                onClick={nueva}
                className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
              >
                <MdAdd className="h-4 w-4" /> Agregar
              </button>
            </div>
            {consultas.length === 0 ? (
              <p className="text-sm italic text-gray-400">
                Aún no hay consultas registradas.
              </p>
            ) : (
              <div className="space-y-2">
                {consultas.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3 transition ${
                      editandoId === c.id
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                        : "border-gray-200 dark:border-white/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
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
                      </div>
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
                ))}
              </div>
            )}
          </Card>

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
                onClick={() => navigate(`/admin/paciente/antropometria/${id}`)}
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
                onClick={() => navigate(`/admin/paciente/anamnesis/${id}`)}
              />
              <RefBoton
                icon={<MdAssignment className="h-5 w-5 text-blue-500" />}
                color="bg-blue-50"
                titulo="Plan nutricional actual"
                subtitulo={planActual ? formatearFecha(planActual.fecha) : "Sin plan"}
                onClick={() => navigate(`/admin/paciente/plan/${id}`)}
              />
              <RefBoton
                icon={<MdInsights className="h-5 w-5 text-indigo-500" />}
                color="bg-indigo-50"
                titulo="Seguimiento"
                subtitulo="Ver gráficos de evolución"
                onClick={() => navigate(`/admin/paciente/seguimiento/${id}`)}
              />
            </div>
          </Card>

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

          {consulta.revisionObjetivos.length > 0 && (
            <Card extra="p-5">
              <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                <MdCheckCircle className="text-amber-500" /> Revisión de objetivos
              </h4>
              <p className="mb-3 text-xs text-gray-500">
                Objetivos de la consulta anterior
              </p>
              <div className="space-y-3">
                {consulta.revisionObjetivos.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800"
                  >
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
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default Consultas;
