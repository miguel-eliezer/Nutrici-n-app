import React, { useState, useEffect } from "react";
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
import { ALIMENTOS, GRUPOS, GrupoAlimento } from "data/alimentos";
import { generarPDFConsulta } from "utils/generarPDFConsulta";
import ProgresoAntropometria from "components/charts/ProgresoAntropometria";

interface HistoriaClinica {
  id: number;
  nombre: string;
  cedula: string;
  edad: string;
  sexo?: string;
  fechaNacimiento?: string;
  ocupacion: string;
  telefono: string;
  email: string;
  motivoConsulta: string;
  comentariosExtra?: string;
  antecedentesQuirurgicos?: string;
  medicamentos: string;
  alergias: string;
  intolerancias: string;
  preferencias: string;
  aversiones: string;
  objetivos: string | Objetivo[];
  fechaCreacion: string;
  horaCreacion: string;
  app: Record<string, boolean>;
  apf: Record<string, boolean>;
  habitos: Record<string, { activo: boolean; frecuencia: string }>;
  tipoPaciente?: string;
  convenio?: string;
  proximaConsulta?: string;
  rutinaDiaria?: { horaDespertar: string; horaDesayuno: string; horaAlmuerzo: string; horaMerienda: string; horaCena: string; horaDormir: string; actividades: string };
  entrenamientos?: { id: string; tipo: string; duracionMin: string; diasSemana: string }[];
  sintomas?: { reflujo: boolean; cefalea: boolean };
  colorOrina?: string;
  ansiedadAlimentaria?: string;
  calidadSueno?: string;
  escalaBristol?: string;
}

interface Objetivo {
  id?: string;
  texto: string;
  prioridad?: "alta" | "media" | "baja" | "";
  fecha?: string;
}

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
  pacienteId: string;
}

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

const AnamnesisCard: React.FC<AnamnesisCardProps> = ({
  historial,
  seleccionada,
  onSeleccionar,
  pacienteId,
}) => {
  const actual = historial[seleccionada];
  if (!actual) return null;

  // Cargar frecuencia desde historiasClinicas como fuente principal
  const getPacienteClinico = () => {
    const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
    const pac = Array.isArray(historias)
      ? historias.find((p: any) => String(p.id) === String(pacienteId))
      : undefined;
    return pac || null;
  };

  const pacClinico = getPacienteClinico();
  const freqClinicas = pacClinico?.frecuenciaAlimentos || null;
  const tieneAnamnesisFreq = actual.frecuenciaConsumo?.diasPorSemana
    && Object.values(actual.frecuenciaConsumo.diasPorSemana).some(v => v > 0);

  // Si hay datos en el historial de anamnesis, usar esos
  const frecuenciasActivas = tieneAnamnesisFreq
    ? Object.entries(actual.frecuenciaConsumo?.diasPorSemana ?? {})
        .filter(([_, v]) => v > 0)
        .map(([id, v]) => {
          const alimento = ALIMENTOS.find((a) => a.id === id);
          return { id, nombre: alimento?.nombre ?? id, dias: v, grupo: alimento?.grupo };
        })
    : [];

  const alimentosPorGrupo: Record<string, typeof frecuenciasActivas> = {};
  frecuenciasActivas.forEach((f) => {
    const g = f.grupo ?? "otros";
    if (!alimentosPorGrupo[g]) alimentosPorGrupo[g] = [];
    alimentosPorGrupo[g].push(f);
  });

  const frutasActivas = tieneAnamnesisFreq
    ? (actual.frecuenciaConsumo?.frutas?.tipos ?? [])
        .map((id) => ALIMENTOS.find((a) => a.id === id)?.nombre ?? id)
    : [];

  // Armar datos desde historiasClinicas para el formato nuevo
  const gruposFrecClinicas = freqClinicas?.diasPorSemana
    ? Object.entries(freqClinicas.diasPorSemana).filter(([_, v]) => (v as number) > 0)
    : [];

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
        {frecuenciasActivas.length === 0 && gruposFrecClinicas.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3 text-xs italic text-gray-500">
            No se registraron consumos frecuentes.
          </p>
        ) : frecuenciasActivas.length > 0 ? (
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
        ) : (
          <div className="space-y-2">
            {gruposFrecClinicas.map(([grupo, dias]) => {
              const label = grupo.replace(/_/g, " ");
              const cuales = (freqClinicas?.cualesPorGrupo?.[grupo] || "").split(",").filter(Boolean).map((s: string) => s.trim());
              return (
                <div
                  key={grupo}
                  className="rounded-xl border border-gray-200 bg-gray-50 p-3"
                >
                  <p className="mb-1 text-xs font-bold text-navy-700">
                    {label} — <span className="text-brand-600">{String(dias)}/7</span>
                  </p>
                  {cuales.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {cuales.map((nombre: string, i: number) => (
                        <span
                          key={i}
                          className="rounded-full bg-white px-2 py-1 text-xs text-navy-700"
                        >
                          {nombre}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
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

      {/* Desglose de carnes */}
      {(pacClinico?.proteinasDetalle && Object.values(pacClinico.proteinasDetalle).some((v: any) => v > 0)) && (
        <div className="mt-3">
          <h5 className="mb-2 text-sm font-bold uppercase text-gray-500">Proteínas animales (días/semana)</h5>
          <div className="space-y-1 rounded-xl border border-gray-200 bg-gray-50 p-3">
            {[
              { key: "carne_roja", label: "Carne roja" },
              { key: "pollo", label: "Pollo" },
              { key: "huevo", label: "Huevo" },
              { key: "cerdo", label: "Cerdo" },
            ].map(({ key, label }) => {
              const v = pacClinico.proteinasDetalle[key] || 0;
              return v > 0 ? (
                <div key={key} className="flex justify-between text-xs text-navy-700">
                  <span>{label}</span>
                  <span className="font-bold text-brand-600">{v}/7</span>
                </div>
              ) : null;
            })}
          </div>
        </div>
      )}

      {/* Frecuencia mensual */}
      {(pacClinico?.frecuenciaMensual && Object.values(pacClinico.frecuenciaMensual).some((v: any) => v > 0)) && (
        <div className="mt-3">
          <h5 className="mb-2 text-sm font-bold uppercase text-gray-500">Frecuencia mensual</h5>
          <div className="space-y-1 rounded-xl border border-gray-200 bg-gray-50 p-3">
            {[
              { key: "pescado", label: "Pescado" },
              { key: "legumbres", label: "Legumbres" },
            ].map(({ key, label }) => {
              const v = pacClinico.frecuenciaMensual[key] || 0;
              return v > 0 ? (
                <div key={key} className="flex justify-between text-xs text-navy-700">
                  <span>{label}</span>
                  <span className="font-bold text-brand-600">{v}/30</span>
                </div>
              ) : null;
            })}
          </div>
        </div>
      )}
    </Card>
  );
};

const HistoriaNutricional = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<HistoriaClinica | null>(null);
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

  const renderCondiciones = (items: Record<string, boolean>) => {
    if (!items) return "Ninguna";
    const activos = Object.entries(items)
      .filter(([_, val]) => val === true)
      .map(([key]) => key.replace(/([A-Z])/g, ' $1').trim());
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
              {esPediatrico(parseInt(paciente.edad, 10)) ? (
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
                { label: "Edad", value: `${paciente.edad} años` },
                { label: "Sexo", value: paciente.sexo === "masculino" ? "Masculino" : paciente.sexo === "femenino" ? "Femenino" : "—" },
                { label: "Fecha nacimiento", value: paciente.fechaNacimiento || "—" },
                { label: "Ocupación", value: paciente.ocupacion },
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
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="whitespace-pre-line text-sm text-navy-700">
                {paciente.antecedentesQuirurgicos || "No se registraron antecedentes."}
              </p>
            </div>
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
                  <span className={`rounded-md px-2 py-1 text-xs font-bold ${info.activo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {info.activo ? info.frecuencia || 'Activo' : 'No realiza'}
                  </span>
                </div>
              ))}
            </div>
          </Card>

          {paciente.tipoPaciente && (
            <Card extra="p-6">
              <h4 className="mb-3 text-lg font-bold text-navy-700">Tipo de Paciente</h4>
              <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold text-white ${
                paciente.tipoPaciente === "sitssa" ? "bg-blue-500" : "bg-brand-500"}`}>
                {paciente.tipoPaciente === "sitssa" ? "SITSSA" :
                 `Privado${paciente.convenio ? ` — ${paciente.convenio}` : ""}`}
              </span>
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
                    <span className="text-gray-500">{e.duracionMin || "?"} min · {e.diasSemana || "?"} d/sem</span>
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

          {(paciente.sintomas?.reflujo || paciente.sintomas?.cefalea || paciente.colorOrina || paciente.ansiedadAlimentaria || paciente.calidadSueno) && (
            <Card extra="p-6">
              <h4 className="mb-3 text-lg font-bold text-navy-700">Síntomas y Estilo de Vida</h4>
              <div className="space-y-2 text-sm">
                {(paciente.sintomas?.reflujo || paciente.sintomas?.cefalea) && (
                  <div>
                    <p className="text-xs font-bold uppercase text-gray-500">Síntomas recurrentes</p>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {paciente.sintomas?.reflujo && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">Reflujo</span>}
                      {paciente.sintomas?.cefalea && <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">Cefalea</span>}
                    </div>
                  </div>
                )}
                {paciente.colorOrina && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Color de orina</span>
                    <span className="font-bold text-navy-700">{paciente.colorOrina === "transparente" ? "Transparente" : paciente.colorOrina === "amarillo_claro" ? "Amarillo claro" : paciente.colorOrina === "amarillo_oscuro" ? "Amarillo oscuro" : paciente.colorOrina === "marron" ? "Marrón" : paciente.colorOrina === "rojo" ? "Rojo" : ""}</span>
                  </div>
                )}
                {paciente.ansiedadAlimentaria && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Ansiedad alimentaria</span>
                    <span className="font-bold text-navy-700">{paciente.ansiedadAlimentaria === "nunca" ? "Nunca" : paciente.ansiedadAlimentaria === "a_veces" ? "A veces" : paciente.ansiedadAlimentaria === "frecuente" ? "Frecuente" : paciente.ansiedadAlimentaria === "siempre" ? "Siempre" : ""}</span>
                  </div>
                )}
                {paciente.calidadSueno && (
                  <div className="flex justify-between border-b border-gray-100 pb-1">
                    <span className="text-gray-500">Calidad de sueño</span>
                    <span className="font-bold text-navy-700">{paciente.calidadSueno === "buena" ? "Buena" : paciente.calidadSueno === "regular" ? "Regular" : paciente.calidadSueno === "mala" ? "Mala" : ""}</span>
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

          {/* Medicamentos */}
          <Card extra="p-6">
            <h4 className="mb-4 text-lg font-bold text-navy-700">Medicamentos y Suplementos</h4>
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="text-sm text-navy-700">{paciente.medicamentos || "Ninguno registrado"}</p>
            </div>
          </Card>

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
              </div>
            </Card>
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdBlock className="text-gray-500" /> Aversiones Alimentarias
              </h4>
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700">{paciente.aversiones || "Sin datos registrados"}</p>
              </div>
            </Card>
          </div>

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
                pacienteId={id!}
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