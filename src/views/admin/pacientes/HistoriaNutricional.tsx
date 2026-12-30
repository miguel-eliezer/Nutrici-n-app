import React, { useState, useEffect } from "react";
import { aFechaLocal, fechaValida } from "utils/fechas";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdPerson,
  MdLocalHospital,
  MdOutlineWaterDrop,
  MdFavorite,
  MdBlock,
  MdTrackChanges,
  MdCalendarToday,
  MdAssignment,
  MdChildCare,
  MdNote,
  MdComment,
  MdRestaurantMenu,
  MdEdit,
  MdPictureAsPdf,
  MdFitnessCenter,
  MdSchedule,
} from "react-icons/md";
import { esPediatrico } from "config/antropometriaReglas";
import { ALIMENTOS, GRUPOS, GrupoAlimento, grupoPrincipal } from "data/alimentos";
import { generarPDFConsulta } from "utils/generarPDFConsulta";
import { edadParaPaciente, edadAnios } from "utils/edad";
import ProgresoAntropometria from "components/charts/ProgresoAntropometria";
import { obtenerSuplementoCatalogoPorId } from "data/suplementos";
import {
  PacienteHistoria,
  Objetivo,
  CondicionMedicaKey,
  CONDICIONES_MEDICAS_LABELS,
  TIPO_ANTECEDENTE_LABELS,
  TIPOS_SITUACION_CLINICA_LABELS,
  VIA_ADMINISTRACION_LABELS,
  ESTADO_MEDICAMENTO_LABELS,
  FACTORES_RIESGO_LABELS,
  AMBITO_ATENCION_LABELS,
  POBLACION_OBJETIVO_LABELS,
} from "views/admin/pacientes/types";

/** ¿El adjunto de un examen es una imagen (foto subida) o un PDF/informe? */
const esImagenAdjunta = (archivo?: string, nombre?: string): boolean => {
  if (!archivo) return false;
  if (archivo.startsWith("data:image/")) return true;
  if (archivo.startsWith("data:")) return false;
  return /\.(png|jpe?g|gif|webp|bmp|svg|heic|avif)$/i.test(nombre || "");
};

const renderObjetivos = (objetivos: string | Objetivo[] | undefined): string => {
  if (!objetivos) return "No se definieron objetivos específicos.";
  if (typeof objetivos === "string") return objetivos || "No se definieron objetivos específicos.";
  if (!Array.isArray(objetivos) || objetivos.length === 0)
    return "No se definieron objetivos específicos.";
  return objetivos
    .map((o) => {
      const pri = o.prioridad ? ` (${o.prioridad})` : "";
      const f = o.fecha ? ` - ${o.fecha}` : "";
      return `• ${o.texto}${pri}${f}`;
    })
    .join("\n");
};

interface AnamnesisItem {
  id: string;
  nombre: string;
  cantidad: string;
  preparacion: string;
}

interface TiempoComida {
  id: string;
  nombre: string;
  hora: string;
  items: AnamnesisItem[];
}

interface AnamnesisAlimentaria {
  pacienteId: string;
  fecha: string;
  recordatorio24h: TiempoComida[];
  frecuenciaConsumo: {
    diasPorSemana: Record<string, number>;
    frutas: {
      tipos: string[];
      presupuesto: "" | "bajo" | "medio" | "alto";
      comentario: string;
    };
  };
}

interface AnamnesisCardProps {
  historial: AnamnesisAlimentaria[];
  seleccionada: number;
  onSeleccionar: (idx: number) => void;
}

const formatearFechaCorta = (iso: string): string => {
  try {
    const fecha = aFechaLocal(iso);
    if (!fechaValida(fecha)) return iso;
    return fecha.toLocaleString("es-ES", {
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

const AnamnesisCard: React.FC<AnamnesisCardProps> = ({
  historial,
  seleccionada,
  onSeleccionar,
}) => {
  const actual = historial[seleccionada];
  if (!actual) return null;

  const frecuenciasActivas = Object.entries(
    actual.frecuenciaConsumo?.diasPorSemana ?? {}
  )
    .filter(([_, v]) => v > 0)
    .map(([id, v]) => {
      const alimento = ALIMENTOS.find((a) => a.id === id);
      return { id, nombre: alimento?.nombre ?? id, dias: v, grupo: grupoPrincipal(alimento) };
    });

  const alimentosPorGrupo: Record<string, typeof frecuenciasActivas> = {};
  frecuenciasActivas.forEach((f) => {
    const g = f.grupo ?? "otros";
    if (!alimentosPorGrupo[g]) alimentosPorGrupo[g] = [];
    alimentosPorGrupo[g].push(f);
  });

  const frutasActivas = (actual.frecuenciaConsumo?.frutas?.tipos ?? [])
    .map((id) => ALIMENTOS.find((a) => a.id === id)?.nombre ?? id);

  return (
    <Card extra="p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h4 className="flex items-center gap-2 text-lg font-bold text-navy-700">
          <MdRestaurantMenu className="text-brand-500" /> Anamnesis Alimentaria
        </h4>
        {historial.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Ver anamnesis del:
            </label>
            <select
              value={seleccionada}
              onChange={(e) => onSeleccionar(parseInt(e.target.value, 10))}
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
      </div>
      <p className="mb-4 text-xs text-gray-500">
        {historial.length === 1
          ? "1 anamnesis registrada"
          : `${historial.length} anamnesis registradas en total`}{" "}
        · Última: {formatearFechaCorta(actual.fecha)}
      </p>

      {/* Recordatorio 24h */}
      <div className="mb-4">
        <h5 className="mb-2 text-sm font-bold uppercase text-gray-500">
          Recordatorio de 24 horas
        </h5>
        {actual.recordatorio24h.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3 text-xs italic text-gray-500">
            No se registraron tiempos de comida.
          </p>
        ) : (
          <div className="space-y-2">
            {actual.recordatorio24h.map((t) => (
              <div
                key={t.id}
                className="rounded-xl border border-gray-200 bg-gray-50 p-3"
              >
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm font-bold text-navy-700">
                    {t.nombre}
                    {t.hora && (
                      <span className="ml-2 text-xs font-normal text-gray-500">
                        ({t.hora})
                      </span>
                    )}
                  </p>
                </div>
                {t.items.length === 0 ? (
                  <p className="text-xs italic text-gray-500">Sin alimentos.</p>
                ) : (
                  <ul className="space-y-1">
                    {t.items.map((it) => (
                      <li
                        key={it.id}
                        className="flex flex-wrap items-baseline gap-1 text-xs text-gray-700"
                      >
                        <span className="font-semibold text-navy-700">
                          • {it.nombre}
                        </span>
                        {it.cantidad && (
                          <span className="text-gray-600">— {it.cantidad}</span>
                        )}
                        {it.preparacion && (
                          <span className="text-gray-500">
                            ({it.preparacion})
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Frecuencia de consumo */}
      <div className="mb-4">
        <h5 className="mb-2 text-sm font-bold uppercase text-gray-500">
          Frecuencia de consumo (días/semana)
        </h5>
        {frecuenciasActivas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3 text-xs italic text-gray-500">
            No se registraron consumos frecuentes.
          </p>
        ) : (
          <div className="space-y-2">
            {Object.keys(alimentosPorGrupo).map((grupo) => (
              <div
                key={grupo}
                className="rounded-xl border border-gray-200 bg-gray-50 p-3"
              >
                <p className="mb-1 text-xs font-bold text-navy-700">
                  {GRUPOS[grupo as GrupoAlimento] ?? grupo}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {alimentosPorGrupo[grupo].map((f) => (
                    <span
                      key={f.id}
                      className="rounded-full bg-white px-2 py-1 text-xs text-navy-700"
                    >
                      {f.nombre}{" "}
                      <span className="font-bold text-brand-600">
                        {f.dias}/7
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Frutas y presupuesto */}
      <div>
        <h5 className="mb-2 text-sm font-bold uppercase text-gray-500">
          Frutas y presupuesto
        </h5>
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
          {frutasActivas.length > 0 ? (
            <>
              <p className="mb-2">
                <span className="text-xs font-bold text-gray-500">
                  Frutas frecuentes:{" "}
                </span>
                <span className="text-sm text-navy-700">
                  {frutasActivas.join(", ")}
                </span>
              </p>
              {actual.frecuenciaConsumo?.frutas?.presupuesto && (
                <p className="mb-1">
                  <span className="text-xs font-bold text-gray-500">
                    Presupuesto:{" "}
                  </span>
                  <span className="text-sm capitalize text-navy-700">
                    {actual.frecuenciaConsumo.frutas.presupuesto}
                  </span>
                </p>
              )}
              {actual.frecuenciaConsumo?.frutas?.comentario && (
                <p className="mt-2 text-sm italic text-gray-600">
                  &ldquo;{actual.frecuenciaConsumo.frutas.comentario}&rdquo;
                </p>
              )}
            </>
          ) : (
            <p className="text-xs italic text-gray-500">
              No se registró información de frutas.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
};

const HistoriaNutricional = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<PacienteHistoria | null>(null);
  const [cierres, setCierres] = useState<
    {
      id: string;
      fecha: string;
      resumenConsulta?: string;
      observacionesEnfoque?: string;
    }[]
  >([]);
  const [anamnesisHistorial, setAnamnesisHistorial] = useState<AnamnesisAlimentaria[]>([]);
  const [anamnesisSeleccionada, setAnamnesisSeleccionada] = useState<number>(0);
  const [registrosAntropometria, setRegistrosAntropometria] = useState<Array<{
    id: string;
    fecha: string;
    peso: number | string;
    tricipital: number | string;
    bicipital: number | string;
    subescapular: number | string;
    suprailiaco: number | string;
    grasaCorporal: number;
    masaMagra: number;
  }>>([]);

  useEffect(() => {
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw && id) {
      const historias = JSON.parse(dataRaw);
      const encontrado = Array.isArray(historias)
        ? historias.find((p) => String(p.id) === String(id))
        : historias[id];

      if (encontrado) setPaciente(encontrado);
    }

    const registrosRaw = localStorage.getItem("registrosAntropometria");
    if (registrosRaw && id) {
      const registros = JSON.parse(registrosRaw);
      const cierresPaciente = registros
        .filter(
          (r: any) =>
            String(r.pacienteId) === String(id) &&
            (r.resumenConsulta || r.observacionesEnfoque),
        )
        .map((r: any) => ({
          id: r.id,
          fecha: r.fecha,
          resumenConsulta: r.resumenConsulta,
          observacionesEnfoque: r.observacionesEnfoque,
        }))
        .sort(
          (a: any, b: any) =>
            new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
        );
      setCierres(cierresPaciente);
    }

    // Cargar historial de anamnesis alimentaria
    const anamnesisRaw = localStorage.getItem("anamnesisAlimentariaHistorial_" + id);
    if (anamnesisRaw) {
      try {
        const lista = JSON.parse(anamnesisRaw);
        if (Array.isArray(lista)) {
          lista.sort(
            (a: AnamnesisAlimentaria, b: AnamnesisAlimentaria) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
          );
          setAnamnesisHistorial(lista);
          setAnamnesisSeleccionada(0);
        }
      } catch {
        // ignore
      }
    }

    // Cargar registros antropométricos para gráfica de progreso
    const regRaw = localStorage.getItem("registrosAntropometria");
    if (regRaw) {
      try {
        const todos = JSON.parse(regRaw);
        if (Array.isArray(todos)) {
          const delPaciente = todos
            .filter((r: any) => String(r.pacienteId) === String(id))
            .map((r: any) => ({
              id: r.id,
              fecha: r.fecha,
              peso: r.peso,
              tricipital: r.tricipital,
              bicipital: r.bicipital,
              subescapular: r.subescapular,
              suprailiaco: r.suprailiaco,
              grasaCorporal: r.grasaCorporal,
              masaMagra: r.masaMagra,
            }));
          setRegistrosAntropometria(delPaciente);
        }
      } catch {
        // ignore
      }
    }
  }, [id]);

  const renderCondiciones = (items: Partial<Record<CondicionMedicaKey, boolean>> | undefined) => {
    if (!items) return "Ninguna";
    const activos = Object.entries(items)
      .filter(([_, val]) => val === true)
      .map(([key]) => CONDICIONES_MEDICAS_LABELS[key as CondicionMedicaKey] || key);
    return activos.length > 0 ? activos.join(", ") : "Ninguna";
  };

  if (!paciente) {
    return (
      <div className="flex w-full flex-col gap-5 p-5">
        <div className="text-center py-20 text-gray-400">
          <MdAssignment className="mx-auto h-16 w-16 mb-4" />
          <p>Historia clínica no encontrada</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 px-4 py-2 bg-brand-500 text-white rounded-xl"
          >
            Volver
          </button>
        </div>
      </div>
    );
  }

  const camposPoblacionActivos = (() => {
    const c = paciente.camposPoblacion;
    if (!c) return false;
    return Object.values(c).some((g: any) =>
      g && Object.values(g).some((v: any) => v !== undefined && v !== "" && v !== false),
    );
  })();

  return (
    <div className="flex w-full flex-col gap-5 pl-2 md:pl-4 lg:pl-6 pr-4 md:pr-6 py-5">
      {/* Título Principal */}
      <div className="text-center mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-brand-700 uppercase tracking-wide">
          Historial Clínico Nutricional
        </h1>
        <p className="text-sm text-gray-500 mt-1">Camila Espinoza - Nutrición y Dietética</p>
        <div className="w-24 h-1 bg-brand-500 mx-auto mt-3 rounded-full"></div>
      </div>

      {/* Header con nombre del paciente y botones de acción */}
      <div className="mb-4 flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
          >
            <MdArrowBack className="h-6 w-6" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-navy-700 dark:text-white">
                {paciente.nombre}
              </h2>
              {esPediatrico(edadAnios(paciente)) ? (
                <span className="flex items-center gap-1 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
                  <MdChildCare className="h-3 w-3" /> Pediátrico
                </span>
              ) : (
                <span className="flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700 dark:bg-blue-500/20 dark:text-blue-300">
                  <MdPerson className="h-3 w-3" /> Adulto
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500">Cédula: {paciente.cedula}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate(`/admin/paciente/editar/${id}`)}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-amber-600"
          >
            <MdEdit className="h-4 w-4" /> Editar Historia
          </button>
          <button
            onClick={() => generarPDFConsulta(id!)}
            className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-600"
          >
            <MdPictureAsPdf className="h-4 w-4" /> Descargar PDF
          </button>
        </div>
      </div>

      {/* Contenido de la Historia Clínica */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        
        {/* COLUMNA IZQUIERDA: Datos básicos */}
        <div className="lg:col-span-1 space-y-6">
          <Card extra="p-6">
            <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdPerson className="text-brand-500" /> Datos del Paciente
            </h4>
            <div className="space-y-3">
              {[
                { label: "Cédula", value: paciente.cedula },
                { label: "Edad", value: edadParaPaciente(paciente) },
                { label: "Sexo", value: paciente.sexo === "masculino" ? "Masculino" : paciente.sexo === "femenino" ? "Femenino" : "—" },
                { label: "Fecha nacimiento", value: paciente.fechaNacimiento || "—" },
                { label: "Ocupación", value: paciente.ocupacion },
                { label: "Representante", value: paciente.representante || "—" },
                { label: "Teléfono", value: paciente.telefono },
                { label: "Email", value: paciente.email },
              ].map((item, i) => (
                <div key={i} className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">{item.label}</span>
                  <span className="text-sm font-bold text-navy-700">{item.value}</span>
                </div>
              ))}
            </div>
          </Card>

          {(paciente.ambitoAtencion?.length || paciente.poblacionObjetivo?.length) ? (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Ámbito y población</h4>
              {paciente.ambitoAtencion && paciente.ambitoAtencion.length > 0 && (
                <div className="mb-3">
                  <p className="text-xs font-bold uppercase text-gray-500">Ámbito de atención</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {paciente.ambitoAtencion.map((a) => (
                      <span key={a} className="rounded-full bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
                        {AMBITO_ATENCION_LABELS[a]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {paciente.poblacionObjetivo && paciente.poblacionObjetivo.length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase text-gray-500">Tipo de paciente</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {paciente.poblacionObjetivo.map((p) => (
                      <span key={p} className="rounded-full bg-purple-50 px-2 py-0.5 text-xs text-purple-700">
                        {POBLACION_OBJETIVO_LABELS[p]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ) : null}

          <Card extra="p-6">
            <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdAssignment className="text-brand-500" /> Motivo de Consulta / Comentarios
            </h4>
            <div className="space-y-3">
              <div>
                <p className="mb-1 text-xs font-bold uppercase text-gray-500">
                  Motivo de consulta
                </p>
                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="text-sm text-navy-700">
                    {paciente.motivoConsulta || "No especificado."}
                    {paciente.motivoConsultaDetalle && (
                      <span className="mt-1 block text-sm text-gray-600 dark:text-gray-300">
                        {paciente.motivoConsultaDetalle}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div>
                <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
                  <MdComment className="h-3 w-3" /> Comentarios extra
                </p>
                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="whitespace-pre-line text-sm text-navy-700">
                    {paciente.comentariosExtra || "Sin comentarios adicionales."}
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <Card extra="p-6">
            <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-red-500">
              <MdLocalHospital /> Antecedentes Médicos y Quirúrgicos
            </h4>
            {(paciente.antecedentesMedicos || []).length > 0 ? (
              <div className="space-y-2">
                {paciente.antecedentesMedicos.map((a) => (
                  <div key={a.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                    <p className="font-bold text-navy-700">
                      {TIPO_ANTECEDENTE_LABELS[a.tipo]}: {a.descripcion}
                    </p>
                    {(a.fecha || a.anio) && (
                      <p className="text-xs text-gray-500">{a.fecha || a.anio}</p>
                    )}
                    {a.complicaciones && <p className="text-xs text-gray-600">Complicaciones: {a.complicaciones}</p>}
                    {a.secuelas && <p className="text-xs text-gray-600">Secuelas: {a.secuelas}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="whitespace-pre-line text-sm text-navy-700">
                  {paciente.antecedentesQuirurgicos || "No se registraron antecedentes."}
                </p>
              </div>
            )}
          </Card>

          {/* Hábitos */}
          <Card extra="p-6">
            <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdOutlineWaterDrop className="text-blue-500" /> Estilo de Vida
            </h4>
            <div className="space-y-4">
              {Object.entries(paciente.habitos || {}).map(([key, info]: [string, any]) => (
                <div key={key} className="flex items-center justify-between">
                  <span className="text-sm capitalize text-gray-600">{key === 'ejercicio' ? 'Actividad Física' : key}</span>
                  <div className="text-right">
                    <span className={`rounded-md px-2 py-1 text-xs font-bold ${info.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {info.activo ? info.frecuencia || 'Activo' : 'No realiza'}
                    </span>
                    {info.activo && info.cantidad && (
                      <p className="mt-1 text-xs text-gray-500">
                        {info.cantidad}{info.unidad ? ` ${info.unidad}` : ""}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {paciente.hidratacion && (
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdOutlineWaterDrop className="text-blue-500" /> Hidratación
              </h4>
              <div className="space-y-3 text-sm">
                {(paciente.hidratacion.cantidad || paciente.hidratacion.estimacionTotal) && (
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-500">Cantidad aproximada</span>
                    <span className="font-bold text-navy-700">
                      {paciente.hidratacion.cantidad} {paciente.hidratacion.unidad}
                    </span>
                  </div>
                )}
                {paciente.hidratacion.tipoBebida && (
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-500">Tipo de bebida</span>
                    <span className="font-bold text-navy-700">{paciente.hidratacion.tipoBebida}</span>
                  </div>
                )}
                {paciente.hidratacion.estimacionTotal && (
                  <div className="flex justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-500">Estimación total/día</span>
                    <span className="font-bold text-navy-700">
                      {/^\d+([.,]\d+)?$/.test(String(paciente.hidratacion.estimacionTotal).trim())
                        ? `${paciente.hidratacion.estimacionTotal} litros`
                        : paciente.hidratacion.estimacionTotal}
                    </span>
                  </div>
                )}
                {!paciente.hidratacion.cantidad && !paciente.hidratacion.tipoBebida && !paciente.hidratacion.estimacionTotal && (
                  <p className="text-xs italic text-gray-400">No se registró hidratación.</p>
                )}
              </div>
            </Card>
          )}

          {paciente.tipoPaciente && (
            <Card extra="p-6">
              <h4 className="mb-3 text-lg font-bold text-navy-700">Convenio</h4>
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold text-white ${
                paciente.tipoPaciente === "sitssa" ? "bg-blue-500" : "bg-brand-500"}`}>
                {paciente.tipoPaciente === "sitssa" ? "SITSSA" :
                 `Privado${paciente.convenio ? ` — ${paciente.convenio}` : ""}`}
              </span>
            </Card>
          )}

          {camposPoblacionActivos && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Datos por población</h4>
              <div className="space-y-4">
                {paciente.poblacionObjetivo?.includes("pediatrico") && paciente.camposPoblacion?.pediatrico && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{POBLACION_OBJETIVO_LABELS.pediatrico}</p>
                    <div className="space-y-1 text-xs text-navy-700">
                      {paciente.camposPoblacion.pediatrico.pesoNacimiento && <p><span className="text-gray-500">Peso al nacimiento:</span> {paciente.camposPoblacion.pediatrico.pesoNacimiento}</p>}
                      {paciente.camposPoblacion.pediatrico.tallaNacimiento && <p><span className="text-gray-500">Talla al nacimiento:</span> {paciente.camposPoblacion.pediatrico.tallaNacimiento}</p>}
                      {paciente.camposPoblacion.pediatrico.semanasGestacion && <p><span className="text-gray-500">Semanas de gestación:</span> {paciente.camposPoblacion.pediatrico.semanasGestacion}</p>}
                      {paciente.camposPoblacion.pediatrico.prematuro && <p><span className="text-gray-500">Prematuro:</span> Sí</p>}
                      {paciente.camposPoblacion.pediatrico.tipoMedicion && <p><span className="text-gray-500">Medición:</span> {paciente.camposPoblacion.pediatrico.tipoMedicion === "longitud" ? "Longitud" : "Estatura"}</p>}
                      {paciente.camposPoblacion.pediatrico.responsableCuidado && <p><span className="text-gray-500">Responsable:</span> {paciente.camposPoblacion.pediatrico.responsableCuidado}</p>}
                    </div>
                  </div>
                )}
                {paciente.poblacionObjetivo?.includes("adolescente") && paciente.camposPoblacion?.adolescente && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{POBLACION_OBJETIVO_LABELS.adolescente}</p>
                    <div className="space-y-1 text-xs text-navy-700">
                      {paciente.camposPoblacion.adolescente.etapaDesarrollo && <p><span className="text-gray-500">Etapa de desarrollo:</span> {paciente.camposPoblacion.adolescente.etapaDesarrollo}</p>}
                      {paciente.camposPoblacion.adolescente.observaciones && <p><span className="text-gray-500">Observaciones:</span> {paciente.camposPoblacion.adolescente.observaciones}</p>}
                    </div>
                  </div>
                )}
                {paciente.poblacionObjetivo?.includes("adulto_mayor") && paciente.camposPoblacion?.adultoMayor && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{POBLACION_OBJETIVO_LABELS.adulto_mayor}</p>
                    <div className="space-y-1 text-xs text-navy-700">
                      {paciente.camposPoblacion.adultoMayor.polifarmacia && <p><span className="text-gray-500">Polifarmacia:</span> Sí</p>}
                      {paciente.camposPoblacion.adultoMayor.riesgoCaidas && <p><span className="text-gray-500">Riesgo de caídas:</span> Sí</p>}
                      {paciente.camposPoblacion.adultoMayor.dependenciaFuncional && <p><span className="text-gray-500">Dependencia funcional:</span> {paciente.camposPoblacion.adultoMayor.dependenciaFuncional}</p>}
                      {paciente.camposPoblacion.adultoMayor.observaciones && <p><span className="text-gray-500">Observaciones:</span> {paciente.camposPoblacion.adultoMayor.observaciones}</p>}
                    </div>
                  </div>
                )}
                {paciente.poblacionObjetivo?.includes("embarazo") && paciente.camposPoblacion?.embarazo && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{POBLACION_OBJETIVO_LABELS.embarazo}</p>
                    <div className="space-y-1 text-xs text-navy-700">
                      {paciente.camposPoblacion.embarazo.semanasGestacion && <p><span className="text-gray-500">Semanas de gestación:</span> {paciente.camposPoblacion.embarazo.semanasGestacion}</p>}
                      {paciente.camposPoblacion.embarazo.fechaUltimaMenstruacion && <p><span className="text-gray-500">FUM:</span> {paciente.camposPoblacion.embarazo.fechaUltimaMenstruacion}</p>}
                      {paciente.camposPoblacion.embarazo.numeroGestas && <p><span className="text-gray-500">Gestas:</span> {paciente.camposPoblacion.embarazo.numeroGestas}</p>}
                      {paciente.camposPoblacion.embarazo.numeroPartos && <p><span className="text-gray-500">Partos:</span> {paciente.camposPoblacion.embarazo.numeroPartos}</p>}
                      {paciente.camposPoblacion.embarazo.observaciones && <p><span className="text-gray-500">Observaciones:</span> {paciente.camposPoblacion.embarazo.observaciones}</p>}
                    </div>
                  </div>
                )}
                {paciente.poblacionObjetivo?.includes("lactancia") && paciente.camposPoblacion?.lactancia && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase text-gray-500">{POBLACION_OBJETIVO_LABELS.lactancia}</p>
                    <div className="space-y-1 text-xs text-navy-700">
                      {paciente.camposPoblacion.lactancia.mesesLactancia && <p><span className="text-gray-500">Meses de lactancia:</span> {paciente.camposPoblacion.lactancia.mesesLactancia}</p>}
                      {paciente.camposPoblacion.lactancia.tipoLactancia && <p><span className="text-gray-500">Tipo:</span> {paciente.camposPoblacion.lactancia.tipoLactancia === "exclusiva" ? "Exclusiva" : paciente.camposPoblacion.lactancia.tipoLactancia === "mixta" ? "Mixta" : "Complementaria"}</p>}
                      {paciente.camposPoblacion.lactancia.observaciones && <p><span className="text-gray-500">Observaciones:</span> {paciente.camposPoblacion.lactancia.observaciones}</p>}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {paciente.rutinaDiaria && (
            <Card extra="p-6">
              <h4 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdSchedule className="text-brand-500" /> Rutina Diaria
              </h4>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[
                  { l: "Se despierta", v: paciente.rutinaDiaria.horaDespertar },
                  { l: "Desayuna", v: paciente.rutinaDiaria.horaDesayuno },
                  { l: "Almuerza", v: paciente.rutinaDiaria.horaAlmuerzo },
                  { l: "Merienda", v: paciente.rutinaDiaria.horaMerienda },
                  { l: "Cena", v: paciente.rutinaDiaria.horaCena },
                  { l: "Se acuesta", v: paciente.rutinaDiaria.horaDormir },
                ].filter((h) => h.v).map((h, i) => (
                  <div key={i} className="flex justify-between text-xs">
                    <span className="text-gray-500">{h.l}</span>
                    <span className="font-bold text-navy-700">{h.v}</span>
                  </div>
                ))}
              </div>
              {paciente.rutinaDiaria.actividades && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-navy-700">
                  {paciente.rutinaDiaria.actividades}
                </div>
              )}

              {(paciente.rutinaDiaria.intervaloEntreComidas || paciente.rutinaDiaria.ingestaNocturna || paciente.rutinaDiaria.relacionEntrenamiento) && (
                <div className="mt-3 space-y-2 text-xs">
                  {paciente.rutinaDiaria.intervaloEntreComidas && (
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Intervalo entre comidas</span>
                      <span className="font-bold text-navy-700">{paciente.rutinaDiaria.intervaloEntreComidas}</span>
                    </div>
                  )}
                  {paciente.rutinaDiaria.ingestaNocturna && (
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Ingesta nocturna</span>
                      <span className="font-bold text-navy-700">{paciente.rutinaDiaria.ingestaNocturna}</span>
                    </div>
                  )}
                  {paciente.rutinaDiaria.relacionEntrenamiento && (
                    <div className="flex justify-between border-b border-gray-100 pb-1">
                      <span className="text-gray-500">Relación con entrenamiento</span>
                      <span className="font-bold text-navy-700">{paciente.rutinaDiaria.relacionEntrenamiento}</span>
                    </div>
                  )}
                </div>
              )}

              {paciente.rutinaDiaria.otrasComidas && paciente.rutinaDiaria.otrasComidas.length > 0 && (
                <div className="mt-3">
                  <p className="mb-2 text-xs font-bold uppercase text-gray-500">Otras comidas / meriendas</p>
                  <div className="space-y-2">
                    {paciente.rutinaDiaria.otrasComidas.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg border border-gray-200 bg-white p-2 text-xs">
                        <span className="font-bold text-navy-700">{c.nombre || "Sin nombre"}</span>
                        <div className="flex items-center gap-2 text-gray-500">
                          <span>{c.hora}</span>
                          {c.regularidad && (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] uppercase">
                              {c.regularidad === "fijo" ? "Fijo" : c.regularidad === "variable" ? "Variable" : "Irregular"}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {paciente.entrenamientos && paciente.entrenamientos.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdFitnessCenter className="text-brand-500" /> Actividad Física
              </h4>
              <div className="space-y-2">
                {paciente.entrenamientos.map((e, i) => (
                  <div key={i} className="flex flex-wrap items-center justify-between rounded-lg border border-gray-200 p-2 text-xs">
                    <span className="font-bold text-navy-700">{e.tipo || "Sin especificar"}</span>
                    <span className="text-gray-500">
                      {e.duracionMin || "?"} min · {e.diasSemana || "?"} d/sem
                      {e.intensidad ? ` · ${e.intensidad}` : ""}
                      {e.rpe ? ` · RPE ${e.rpe}/10` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {paciente.proximaConsulta && (
            <Card extra="p-6">
              <h4 className="mb-2 flex items-center gap-2 text-lg font-bold text-green-600">
                <MdCalendarToday /> Próxima Consulta
              </h4>
              <p className="text-sm font-bold text-navy-700">
                {new Date(paciente.proximaConsulta + "T00:00:00").toLocaleDateString("es-ES", {
                  weekday: "long", year: "numeric", month: "long", day: "numeric",
                })}
              </p>
            </Card>
          )}

          {(paciente.materialEntregado || []).length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdAssignment /> Material educativo entregado
              </h4>
              <ul className="space-y-1.5">
                {(paciente.materialEntregado || []).map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 px-3 py-2 text-sm dark:bg-navy-800"
                  >
                    <span className="font-medium text-navy-700 dark:text-white">
                      {m.etiqueta}
                    </span>
                    <span className="flex-shrink-0 text-xs text-gray-500">
                      {m.fecha}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {(() => {
            const haySintomas = paciente.sintomas && Object.values(paciente.sintomas).some((v) => v === true || (typeof v === "string" && v));
            return haySintomas || paciente.colorOrina || paciente.ansiedadAlimentaria?.activo || paciente.calidadSueno?.calidad || paciente.calidadSueno?.horas || paciente.frecuenciaEvacuaciones || paciente.escalaBristol || paciente.detallesSintomas || (paciente.ansiedadAlimentaria?.momentos?.length ?? 0) > 0;
          })() && (
            <Card extra="p-6">
              <h4 className="mb-3 text-lg font-bold text-navy-700">Síntomas y Estilo de Vida</h4>
              <div className="space-y-2 text-sm">
                {paciente.sintomas && (
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Síntomas recurrentes</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {[
                        ["reflujo", "Reflujo"],
                        ["cefalea", "Cefalea"],
                        ["nauseas", "Náuseas"],
                        ["vomitos", "Vómitos"],
                        ["distension", "Distensión"],
                        ["dolorAbdominal", "Dolor abdominal"],
                        ["diarrea", "Diarrea"],
                        ["estrenimiento", "Estreñimiento"],
                      ].map(([key, label]) =>
                        (paciente.sintomas as any)?.[key] ? (
                          <span key={key} className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">{label}</span>
                        ) : null
                      )}
                      {paciente.sintomas?.otros && (
                        <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">{paciente.sintomas.otros}</span>
                      )}
                    </div>
                  </div>
                )}
                {paciente.frecuenciaEvacuaciones && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Frecuencia de evacuaciones</span>
                    <span className="font-bold text-navy-700">{paciente.frecuenciaEvacuaciones}</span>
                  </div>
                )}
                {paciente.escalaBristol && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Escala de Bristol</span>
                    <span className="font-bold text-navy-700">Tipo {paciente.escalaBristol}</span>
                  </div>
                )}
                {paciente.colorOrina && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Color de orina</span>
                    <span className="font-bold text-navy-700">{paciente.colorOrina === "transparente" ? "Transparente" : paciente.colorOrina === "amarillo_claro" ? "Amarillo claro" : paciente.colorOrina === "amarillo_oscuro" ? "Amarillo oscuro" : paciente.colorOrina === "marron" ? "Marrón" : paciente.colorOrina === "rojo" ? "Rojo" : ""}</span>
                  </div>
                )}
                {paciente.ansiedadAlimentaria?.activo && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Ansiedad alimentaria</span>
                    <span className="font-bold text-navy-700">{paciente.ansiedadAlimentaria.vecesSemana} vez/veces por semana</span>
                  </div>
                )}
                {paciente.ansiedadAlimentaria?.activo && (paciente.ansiedadAlimentaria.momentos?.length ?? 0) > 0 && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Momentos de ansiedad (horas)</span>
                    <span className="font-bold text-navy-700">{paciente.ansiedadAlimentaria.momentos.join(", ")}</span>
                  </div>
                )}
                {paciente.calidadSueno?.horas && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Horas de sueño</span>
                    <span className="font-bold text-navy-700">{paciente.calidadSueno.horas}</span>
                  </div>
                )}
                {paciente.calidadSueno?.calidad && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Calidad de sueño</span>
                    <span className="font-bold text-navy-700">{paciente.calidadSueno.calidad === "buena" ? "Buena" : paciente.calidadSueno.calidad === "regular" ? "Regular" : paciente.calidadSueno.calidad === "mala" ? "Mala" : ""}</span>
                  </div>
                )}
                {paciente.detallesSintomas && (
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Detalles adicionales (ansiedad / sueño)</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-navy-700">{paciente.detallesSintomas}</p>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* COLUMNA DERECHA: Clínica completa */}
        <div className="lg:col-span-2 space-y-6">
          {/* Antecedentes */}
          <Card extra="p-6">
            <h4 className="mb-6 flex items-center gap-2 text-lg font-bold text-red-500">
              <MdLocalHospital /> Antecedentes Patológicos
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-xs font-bold text-gray-400 uppercase mb-2">Personales (APP)</p>
                <p className="text-sm text-navy-700 leading-relaxed">{renderCondiciones(paciente.app)}</p>
              </div>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-xs font-bold text-gray-400 uppercase mb-2">Familiares (APF)</p>
                <p className="text-sm text-navy-700 leading-relaxed">{renderCondiciones(paciente.apf)}</p>
              </div>
            </div>
          </Card>

          {/* Duplicado: los antecedentes médicos/quirúrgicos ya se muestran en la tarjeta de la columna izquierda.
          {paciente.antecedentesMedicos && paciente.antecedentesMedicos.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Antecedentes Médicos y Quirúrgicos</h4>
              <div className="space-y-2">
                {paciente.antecedentesMedicos.map((a) => (
                  <div key={a.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                    <p className="font-bold text-navy-700">
                      {TIPO_ANTECEDENTE_LABELS[a.tipo]}: {a.descripcion}
                    </p>
                    {(a.fecha || a.anio) && (
                      <p className="text-xs text-gray-500">{a.fecha || a.anio}</p>
                    )}
                    {a.complicaciones && <p className="text-xs text-gray-600">Complicaciones: {a.complicaciones}</p>}
                    {a.secuelas && <p className="text-xs text-gray-600">Secuelas: {a.secuelas}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}
          */}
          {/* Antecedentes familiares estructurados */}
          {paciente.antecedentesFamiliares && paciente.antecedentesFamiliares.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Antecedentes Familiares</h4>
              <div className="space-y-2">
                {paciente.antecedentesFamiliares.map((a) => (
                  <div key={a.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                    <p className="font-bold text-navy-700">
                      {a.condicion === "otra"
                        ? a.otraCondicion || "Otra"
                        : CONDICIONES_MEDICAS_LABELS[a.condicion as CondicionMedicaKey]}
                      <span className="ml-2 font-normal text-gray-500">({a.parentesco})</span>
                    </p>
                    {a.edadDiagnostico && <p className="text-xs text-gray-500">Edad al diagnóstico: {a.edadDiagnostico}</p>}
                    {a.observaciones && <p className="text-xs text-gray-600">{a.observaciones}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Detalles de condiciones */}
          {paciente.detallesCondiciones && Object.entries(paciente.detallesCondiciones).some(([k, d]) => {
            const activa = paciente.condicionesActivas?.[k as CondicionMedicaKey] || paciente.app?.[k as CondicionMedicaKey];
            return activa && (d?.estadio || d?.datos || d?.observaciones);
          }) && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Detalles de condiciones</h4>
              <div className="space-y-2">
                {Object.entries(paciente.detallesCondiciones).map(([k, d]) => {
                  const key = k as CondicionMedicaKey;
                  const activa = paciente.condicionesActivas?.[key] || paciente.app?.[key];
                  if (!activa || (!d?.estadio && !d?.datos && !d?.observaciones)) return null;
                  return (
                    <div key={key} className="rounded-xl border border-gray-200 p-3 text-sm">
                      <p className="font-bold text-navy-700">{CONDICIONES_MEDICAS_LABELS[key]}</p>
                      {d?.estadio && <p className="text-xs text-gray-600">Estadio/evolución: {d.estadio}</p>}
                      {d?.datos && <p className="text-xs text-gray-600">Datos clínicos: {d.datos}</p>}
                      {d?.observaciones && <p className="text-xs text-gray-600">{d.observaciones}</p>}
                    </div>
                  );
                })}
              </div>
            </Card>
          )}

          {/* Situación clínica actual */}
          {paciente.situacionClinicaActual && paciente.situacionClinicaActual.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Situación Clínica Actual</h4>
              <div className="space-y-2">
                {paciente.situacionClinicaActual.map((s) => (
                  <div key={s.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                    <p className="font-bold text-navy-700">{TIPOS_SITUACION_CLINICA_LABELS[s.tipo]}</p>
                    {s.fecha && <p className="text-xs text-gray-500">{s.fecha}</p>}
                    {s.motivo && <p className="text-gray-700">{s.motivo}</p>}
                    {s.servicio && <p className="text-xs text-gray-600">Servicio: {s.servicio}</p>}
                    {s.diagnostico && <p className="text-xs text-gray-600">Diagnóstico: {s.diagnostico}</p>}
                    {s.observaciones && <p className="text-xs text-gray-600">{s.observaciones}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Condiciones activas */}
          {paciente.condicionesActivas && Object.values(paciente.condicionesActivas).some(Boolean) && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Condiciones Activas</h4>
              <p className="text-sm text-navy-700">{renderCondiciones(paciente.condicionesActivas)}</p>
              {paciente.condicionesActivas.enfermedadRenal && paciente.detallesCondiciones?.enfermedadRenal && (
                <div className="mt-2 rounded-lg bg-red-50 p-2 text-xs dark:bg-red-900/10">
                  {paciente.detallesCondiciones.enfermedadRenal.estadio && (
                    <p>Estadio: {paciente.detallesCondiciones.enfermedadRenal.estadio}</p>
                  )}
                  {paciente.detallesCondiciones.enfermedadRenal.datos && (
                    <p>Datos función renal: {paciente.detallesCondiciones.enfermedadRenal.datos}</p>
                  )}
                </div>
              )}
            </Card>
          )}

          {/* Medicamentos */}
          <Card extra="p-6">
            <h4 className="mb-4 text-lg font-bold text-navy-700">Medicamentos</h4>
            {(paciente.medicamentosRegistro || []).length === 0 ? (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.medicamentos || "Ninguno registrado"}</p>
              </div>
            ) : (
              <div className="space-y-2">
                {(paciente.medicamentosRegistro || []).map((m) => (
                  <div key={m.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                    <p className="font-bold text-navy-700">
                      {m.principioActivo}
                      {m.pendienteCatalogacion && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">Pendiente de catalogación</span>
                      )}
                    </p>
                    <p className="text-gray-600">
                      {m.presentacion && <span className="mr-1 rounded bg-gray-100 px-1.5 py-0.5 text-xs">{m.presentacion}</span>}
                      {m.dosis} {m.unidad} · {VIA_ADMINISTRACION_LABELS[m.via]} · {m.frecuencia} · {m.horario}
                    </p>
                    <p className="text-xs text-gray-500">
                      Estado: {ESTADO_MEDICAMENTO_LABELS[m.estado]}
                      {m.fechaInicio && ` · Inicio: ${m.fechaInicio}`}
                      {m.fechaFin && ` · Fin: ${m.fechaFin}`}
                      {m.tratamientoContinuo && " · Tratamiento continuo"}
                    </p>
                    {m.motivo && <p className="text-xs text-gray-600">Motivo: {m.motivo}</p>}
                    {m.observaciones && <p className="text-xs text-gray-600">{m.observaciones}</p>}
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Suplementos */}
          {((paciente.suplementos || []).length > 0 || !!paciente.suplementosTexto) && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Suplementos</h4>
              {(paciente.suplementos || []).length === 0 ? (
                <div className="rounded-xl border border-gray-200 p-4">
                  <p className="text-sm text-navy-700">{paciente.suplementosTexto}</p>
                </div>
              ) : (
              <div className="space-y-2">
                {paciente.suplementos.map((s) => {
                  const catalogo = s.catalogoId ? obtenerSuplementoCatalogoPorId(s.catalogoId) : undefined;
                  return (
                    <div key={s.id} className="rounded-xl border border-gray-200 p-3 text-sm">
                      <p className="font-bold text-navy-700">
                        {s.nombre}
                        {s.pendienteCatalogacion && (
                          <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-700">Pendiente de catalogación</span>
                        )}
                      </p>
                      <p className="text-gray-600">
                        {s.dosis} · {s.frecuencia} · {s.horario}
                      </p>
                      {s.objetivo && <p className="text-xs text-gray-500">Objetivo: {s.objetivo}</p>}
                      {s.observaciones && <p className="text-xs text-gray-600">{s.observaciones}</p>}
                      {catalogo && (
                        <div className="mt-2 rounded-lg bg-blue-50 p-2 text-xs text-blue-800 dark:bg-blue-900/10 dark:text-blue-200">
                          {catalogo.recomendacionesUso && <p>Uso: {catalogo.recomendacionesUso}</p>}
                          {catalogo.precauciones && catalogo.precauciones.length > 0 && <p>Precauciones: {catalogo.precauciones.join("; ")}</p>}
                          {catalogo.interacciones && catalogo.interacciones.length > 0 && <p>Interacciones: {catalogo.interacciones.join("; ")}</p>}
                          {catalogo.fuente && <p className="text-[10px] text-blue-600 dark:text-blue-400">Fuente: {catalogo.fuente}</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              )}
            </Card>
          )}

          {/* Alergias e Intolerancias */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Alergias</h4>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.alergias || "Ninguna registrada"}</p>
              </div>
            </Card>
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Intolerancias</h4>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.intolerancias || "Ninguna registrada"}</p>
              </div>
            </Card>
          </div>

          {/* Preferencias y Aversiones */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdFavorite className="text-pink-500" /> Preferencias Alimentarias
              </h4>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.preferencias || "Sin datos registrados"}</p>
                {paciente.preferenciasAlimentos && paciente.preferenciasAlimentos.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {paciente.preferenciasAlimentos.map((id) => (
                      <span key={id} className="rounded-full bg-pink-50 px-2 py-0.5 text-xs text-pink-700">
                        {ALIMENTOS.find((a) => a.id === id)?.nombre || id}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Card>
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdBlock className="text-gray-500" /> Aversiones Alimentarias
              </h4>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.aversiones || "Sin datos registrados"}</p>
                {paciente.aversionesAlimentos && paciente.aversionesAlimentos.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {paciente.aversionesAlimentos.map((id) => (
                      <span key={id} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-700">
                        {ALIMENTOS.find((a) => a.id === id)?.nombre || id}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          </div>

          {/* Exámenes bioquímicos */}
          {paciente.examenesBioquimicos &&
            (paciente.examenesBioquimicos.disponibilidad === "si" ||
              (paciente.examenesBioquimicos.examenes || []).length > 0 ||
              (paciente.examenesBioquimicos.historial || []).length > 0) && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Exámenes Bioquímicos</h4>
              {paciente.examenesBioquimicos.ficha &&
                (paciente.examenesBioquimicos.ficha.perfilNombre ||
                  paciente.examenesBioquimicos.ficha.laboratorio ||
                  paciente.examenesBioquimicos.ficha.muestra) && (
                  <p className="mb-3 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-700 dark:bg-brand-900/20 dark:text-brand-300">
                    {[
                      paciente.examenesBioquimicos.ficha.perfilNombre,
                      paciente.examenesBioquimicos.ficha.fecha &&
                        `Fecha: ${paciente.examenesBioquimicos.ficha.fecha}`,
                      paciente.examenesBioquimicos.ficha.laboratorio &&
                        `Laboratorio: ${paciente.examenesBioquimicos.ficha.laboratorio}`,
                      paciente.examenesBioquimicos.ficha.muestra &&
                        `Muestra: ${paciente.examenesBioquimicos.ficha.muestra}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              {paciente.examenesBioquimicos.examenes.length > 0 && (
                <div className="space-y-2">
                  {paciente.examenesBioquimicos.examenes.map((ex) => (
                    <div key={ex.id} className="grid grid-cols-2 md:grid-cols-4 gap-2 rounded-xl border border-gray-200 p-3 text-sm">
                      <p className="font-bold text-navy-700">{ex.parametro}</p>
                      <p>{ex.resultado} {ex.unidad}</p>
                      <p className={`text-xs ${ex.interpretacion === "normal" ? "text-green-600" : ex.interpretacion ? "text-amber-600" : "text-gray-500"}`}>
                        {ex.interpretacion ? ex.interpretacion.charAt(0).toUpperCase() + ex.interpretacion.slice(1) : "Sin interpretación"}
                      </p>
                      <p className="text-xs text-gray-500">{ex.fecha}{ex.laboratorio && ` · ${ex.laboratorio}`}</p>
                      {ex.observaciones && <p className="col-span-full text-xs text-gray-600">{ex.observaciones}</p>}
                      {ex.archivo && (
                        <div className="col-span-full">
                          {esImagenAdjunta(ex.archivo, ex.archivoNombre) ? (
                            <figure className="mt-1">
                              <a href={ex.archivo} target="_blank" rel="noreferrer">
                                <img
                                  src={ex.archivo}
                                  alt={ex.archivoNombre || "Imagen adjunta del examen"}
                                  className="max-h-64 w-auto max-w-full rounded-lg border border-gray-200 object-contain dark:border-white/10"
                                />
                              </a>
                              <figcaption className="mt-1 text-xs text-gray-500">
                                📎 {ex.archivoNombre || "Imagen adjunta"}
                              </figcaption>
                            </figure>
                          ) : (
                            <a
                              href={ex.archivo}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold text-brand-600 underline"
                            >
                              📎 {ex.archivoNombre || "Ver informe/foto"}
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {paciente.examenesBioquimicos.examenes.length === 0 && (
                <p className="text-sm italic text-gray-400">No hay exámenes activos; revise el historial si ya fueron archivados.</p>
              )}

              {paciente.examenesBioquimicos.historial && paciente.examenesBioquimicos.historial.length > 0 && (
                <div className="mt-4">
                  <p className="mb-2 text-xs font-bold uppercase text-gray-500">Historial</p>
                  <div className="space-y-2">
                    {paciente.examenesBioquimicos.historial.map((h) => (
                      <div key={h.id} className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm">
                        <p className="font-bold text-navy-700">
                          {h.fecha}
                          {h.perfilNombre ? ` · ${h.perfilNombre}` : ""}
                          {h.laboratorio ? ` · ${h.laboratorio}` : ""}
                          {h.muestra ? ` · ${h.muestra}` : ""} · {h.examenes.length} parámetro(s)
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {h.examenes.map((ex) => (
                            <span key={ex.id} className="rounded-full bg-white px-2 py-0.5 text-xs text-navy-700 border border-gray-200">
                              {ex.parametro} {ex.resultado && `= ${ex.resultado} ${ex.unidad}`}
                            </span>
                          ))}
                        </div>
                        {h.observaciones && <p className="mt-1 text-xs text-gray-600">{h.observaciones}</p>}
                        {(h.examenes || []).some((ex) => ex.archivo) && (
                          <div className="mt-2 flex flex-wrap gap-3">
                            {(h.examenes || [])
                              .filter((ex) => ex.archivo)
                              .map((ex) =>
                                esImagenAdjunta(ex.archivo, ex.archivoNombre) ? (
                                  <a key={ex.id} href={ex.archivo} target="_blank" rel="noreferrer">
                                    <img
                                      src={ex.archivo}
                                      alt={ex.archivoNombre || "Imagen adjunta"}
                                      className="max-h-40 w-auto max-w-[12rem] rounded-lg border border-gray-200 object-contain dark:border-white/10"
                                    />
                                  </a>
                                ) : (
                                  <a
                                    key={ex.id}
                                    href={ex.archivo}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs font-semibold text-brand-600 underline"
                                  >
                                    📎 {ex.archivoNombre || `${ex.parametro} — ver informe`}
                                  </a>
                                )
                              )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Valoración nutricional */}
          {paciente.valoracionNutricional && (
            <Card extra="p-6">
              <h4 className="mb-4 text-lg font-bold text-navy-700">Valoración Nutricional y Factores de Riesgo</h4>
              {(() => {
                const evRaw = paciente.valoracionNutricional?.evaluado || "no_evaluado";
                const mapa: Record<string, string> = {
                  si: "hallazgo_presente",
                  no: "no_evaluado",
                  pendientes: "dato_desconocido",
                  no_dispone: "dato_desconocido",
                };
                const ev = (mapa[evRaw as string] || evRaw) as any;
                if (ev === "sin_hallazgos") {
                  return <p className="text-sm text-navy-700">Valoración realizada: sin factores de riesgo nutricional identificados.</p>;
                }
                if (ev === "dato_desconocido") {
                  return <p className="text-sm text-gray-500">No se dispone del dato de valoración nutricional.</p>;
                }
                if (ev === "no_evaluado") {
                  return <p className="text-sm text-gray-500">La valoración nutricional aún no se ha realizado.</p>;
                }
                const factoresActivos = Object.entries(paciente.valoracionNutricional?.factores || {}).filter(([_, f]) => f?.activo);
                if (factoresActivos.length === 0) {
                  return <p className="text-sm text-navy-700">Sin factores de riesgo seleccionados.</p>;
                }
                return (
                  <div className="space-y-2">
                    {factoresActivos.map(([key, f]) => (
                      <div key={key} className="rounded-xl border border-gray-200 p-3 text-sm">
                        <p className="font-bold text-navy-700">{FACTORES_RIESGO_LABELS[key as keyof typeof FACTORES_RIESGO_LABELS]}</p>
                        {key === "perdidaPeso" && (f?.pesoHabitual || f?.pesoActual || f?.periodo || f?.porcentaje) && (
                          <p className="text-xs text-gray-600">
                            {f?.pesoHabitual && `Habitual: ${f.pesoHabitual}`}
                            {f?.pesoActual && ` · Actual: ${f.pesoActual}`}
                            {f?.periodo && ` · Período: ${f.periodo}`}
                            {f?.porcentaje && ` · %: ${f.porcentaje}`}
                          </p>
                        )}
                        {key === "disminucionIngesta" && (f?.duracion || f?.estimacionIngesta || f?.causa) && (
                          <p className="text-xs text-gray-600">
                            {f?.duracion && `Duración: ${f.duracion}`}
                            {f?.estimacionIngesta && ` · Estimación: ${f.estimacionIngesta}`}
                            {f?.causa && ` · Causa: ${f.causa}`}
                          </p>
                        )}
                        {key === "perdidaMuscular" && (f?.metodo || f?.localizacion || f?.evolucion) && (
                          <p className="text-xs text-gray-600">
                            {f?.metodo && `Método: ${f.metodo}`}
                            {f?.localizacion && ` · Localización: ${f.localizacion}`}
                            {f?.evolucion && ` · Evolución: ${f.evolucion}`}
                          </p>
                        )}
                        {f?.detalles && <p className="text-xs text-gray-600">{f.detalles}</p>}
                      </div>
                    ))}
                  </div>
                );
              })()}
            </Card>
          )}

          {/* Objetivos */}
          <Card extra="p-6">
            <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-green-600">
              <MdTrackChanges /> Objetivos del Tratamiento
            </h4>
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="whitespace-pre-line text-sm text-navy-700">
                {renderObjetivos(paciente.objetivos)}
              </p>
            </div>
          </Card>

          {/* Fecha de registro */}
          <div className="pt-4 text-center text-xs text-gray-400">
            <MdCalendarToday className="mr-1 inline" />
            Historia clínica registrada el {paciente.fechaCreacion} a las{" "}
            {paciente.horaCreacion}
          </div>

          {cierres.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdNote className="text-brand-500" /> Historial de Cierre de Consultas
              </h4>
              <div className="space-y-3">
                {cierres.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                  >
                    <p className="mb-2 text-xs font-bold text-gray-500">
                      {new Date(c.fecha).toLocaleString("es-ES")}
                    </p>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs font-bold uppercase text-gray-500">
                          Resumen y material
                        </p>
                        <p className="whitespace-pre-line text-sm text-navy-700">
                          {c.resumenConsulta || "—"}
                        </p>
                      </div>
                      <div>
                        <p className="mb-1 text-xs font-bold uppercase text-gray-500">
                          Observaciones / enfoque
                        </p>
                        <p className="whitespace-pre-line text-sm text-navy-700">
                          {c.observacionesEnfoque || "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {anamnesisHistorial.length > 0 && (
            <AnamnesisCard
              historial={anamnesisHistorial}
              seleccionada={anamnesisSeleccionada}
              onSeleccionar={setAnamnesisSeleccionada}
            />
          )}

          {registrosAntropometria.length >= 1 && (
            <ProgresoAntropometria registros={registrosAntropometria} />
          )}
        </div>
      </div>
    </div>
  );
}

export default HistoriaNutricional;