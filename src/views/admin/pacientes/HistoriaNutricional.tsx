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
  MdAssignment
} from "react-icons/md";

interface HistoriaClinica {
  id: number;
  nombre: string;
  cedula: string;
  edad: string;
  ocupacion: string;
  telefono: string;
  email: string;
  motivoConsulta: string;
  medicamentos: string;
  alergias: string;
  intolerancias: string;
  preferencias: string;
  aversiones: string;
  objetivos: string;
  fechaCreacion: string;
  horaCreacion: string;
  app: Record<string, boolean>;
  apf: Record<string, boolean>;
  habitos: Record<string, { activo: boolean; frecuencia: string }>;
}

const HistoriaNutricional = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [paciente, setPaciente] = useState<HistoriaClinica | null>(null);

  useEffect(() => {
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw && id) {
      const historias = JSON.parse(dataRaw);
      const encontrado = Array.isArray(historias) 
        ? historias.find(p => String(p.id) === String(id))
        : historias[id];
      
      if (encontrado) setPaciente(encontrado);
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

      {/* Header con nombre del paciente y botón volver */}
      <div className="flex items-center gap-4 mb-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-navy-700 dark:text-white">
            {paciente.nombre}
          </h2>
          <p className="text-sm text-gray-500">Cédula: {paciente.cedula}</p>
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
              <MdAssignment className="text-brand-500" /> Motivo de Consulta
            </h4>
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="text-sm text-navy-700">
                {paciente.motivoConsulta || "No especificado."}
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
              <p className="text-sm text-navy-700">
                {paciente.objetivos || "No se definieron objetivos específicos."}
              </p>
            </div>
          </Card>

          {/* Fecha de registro */}
          <div className="text-center text-xs text-gray-400 pt-4">
            <MdCalendarToday className="inline mr-1" />
            Historia clínica registrada el {paciente.fechaCreacion} a las {paciente.horaCreacion}
          </div>
        </div>
      </div>
    </div>
  );
}

export default HistoriaNutricional;