import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import { 
  MdArrowBack,
  MdAdd,
  MdVisibility,
  MdDelete,
  MdCalendarToday,
  MdPerson,
  MdStraighten,
  MdCalculate,
  MdTrendingUp,
  MdTrendingDown,
  MdFitnessCenter,
  MdMonitorWeight,
  MdSpeed,
  MdFavorite,
  MdAccessTime
} from "react-icons/md";

interface RegistroAntropometrico {
  id: string;
  pacienteId: string;
  fecha: string;
  peso: number;
  talla: number;
  edad: number;
  sexo: string;
  imc: number;
  clasificacionIMC: string;
  relacionCC: number;
  clasificacionCC: string;
  pesoIdeal: number;
  densidadCorporal: number;
  grasaCorporal: number;
  clasificacionGrasa: string;
  masaMagra: number;
  ffmi: number;
  clasificacionFFMI: string;
  cintura: number;
  cadera: number;
  tricipital: string;
  bicipital: string;
  subescapular: string;
  suprailiaco: string;
  brazo: number;
  muneca: number;
  pantorrilla: number;
  riesgoNutricional: string;
}

const ListaAntropometria = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [registros, setRegistros] = useState<RegistroAntropometrico[]>([]);

  useEffect(() => {
    // Cargar nombre del paciente
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw && id) {
      const historias = JSON.parse(dataRaw);
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : historias[id];
      
      if (encontrado) {
        setNombrePaciente(encontrado.nombre);
      }
    }

    // Cargar registros antropométricos
    const registrosRaw = localStorage.getItem("registrosAntropometria");
    if (registrosRaw) {
      const todosRegistros = JSON.parse(registrosRaw);
      const registrosPaciente = todosRegistros.filter((r: RegistroAntropometrico) => String(r.pacienteId) === String(id));
      // Ordenar por fecha descendente (más reciente primero)
      registrosPaciente.sort((a: RegistroAntropometrico, b: RegistroAntropometrico) => 
        new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
      );
      setRegistros(registrosPaciente);
    }
  }, [id]);

  const eliminarRegistro = (registroId: string) => {
    if (window.confirm("¿Está seguro de eliminar este registro antropométrico?")) {
      const registrosRaw = localStorage.getItem("registrosAntropometria");
      if (registrosRaw) {
        const todosRegistros = JSON.parse(registrosRaw);
        const nuevosRegistros = todosRegistros.filter((r: RegistroAntropometrico) => r.id !== registroId);
        localStorage.setItem("registrosAntropometria", JSON.stringify(nuevosRegistros));
        setRegistros(registros.filter(r => r.id !== registroId));
      }
    }
  };

  const formatearFecha = (fecha: string) => {
    const date = new Date(fecha);
    return date.toLocaleDateString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      {/* Header con botón volver y botón agregar */}
      <div className="flex items-center justify-between">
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
            <p className="text-sm text-gray-600">Registros Antropométricos - Expediente ID: {id}</p>
          </div>
        </div>
        <button
          onClick={() => navigate(`/admin/paciente/antropometria/nuevo/${id}`)}
          className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition-all hover:bg-brand-600 active:bg-brand-700"
        >
          <MdAdd className="h-5 w-5" />
          Nuevo Registro
        </button>
      </div>

      {/* Lista de registros */}
      {registros.length === 0 ? (
        <Card extra="w-full p-10 text-center">
          <MdStraighten className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <p className="text-lg text-gray-500 mb-4">No hay registros antropométricos</p>
          <p className="text-sm text-gray-400">Haga clic en "Nuevo Registro" para agregar la primera evaluación</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-8">
          {registros.map((registro) => (
            <div key={registro.id} className="relative">
              {/* Header unificado */}
              <div className="relative bg-gradient-to-r from-brand-500 to-brand-600 rounded-t-2xl p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                      <MdAccessTime className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white/80">Evaluación Antropométrica</p>
                      <p className="text-lg font-bold">{formatearFecha(registro.fecha)}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => navigate(`/admin/paciente/antropometria/ver/${registro.id}`)}
                      className="flex items-center gap-2 rounded-xl bg-white/20 backdrop-blur-sm px-4 py-2 text-sm font-bold text-white transition hover:bg-white/30"
                    >
                      <MdVisibility className="h-4 w-4" />
                      Editar
                    </button>
                    <button
                      onClick={() => eliminarRegistro(registro.id)}
                      className="flex items-center gap-2 rounded-xl bg-red-500/20 backdrop-blur-sm px-4 py-2 text-sm font-bold text-white transition hover:bg-red-500/30"
                    >
                      <MdDelete className="h-4 w-4" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>

              {/* Contenido principal con estética unificada */}
              <div className="bg-white dark:bg-navy-800 rounded-b-2xl shadow-xl border border-gray-100 dark:border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
                  
                  {/* Tarjeta Datos Básicos */}
                  <div className="bg-gray-50 dark:bg-navy-700 rounded-2xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdMonitorWeight className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">Datos Básicos</h5>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-white dark:bg-navy-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdPerson className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Peso</span>
                          </div>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">{registro.peso} kg</span>
                        </div>
                      </div>
                      
                      <div className="bg-white dark:bg-navy-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdStraighten className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Talla</span>
                          </div>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">{registro.talla} cm</span>
                        </div>
                      </div>
                      
                      <div className="bg-brand-50 dark:bg-brand-900/20 rounded-xl p-4 border border-brand-200 dark:border-brand-700">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdCalculate className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-brand-700 dark:text-brand-300">Peso Ideal</span>
                          </div>
                          <span className="text-xl font-bold text-brand-700 dark:text-brand-300">{registro.pesoIdeal} kg</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Tarjeta Composición Corporal */}
                  <div className="bg-gray-50 dark:bg-navy-700 rounded-2xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdFitnessCenter className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">Composición Corporal</h5>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="bg-white dark:bg-navy-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400">IMC</span>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">{registro.imc}</span>
                        </div>
                        <div className={`flex items-center gap-2 text-xs font-bold ${
                          registro.imc < 18.5 ? 'text-blue-600 dark:text-blue-400' :
                          registro.imc < 25 ? 'text-green-600 dark:text-green-400' :
                          registro.imc < 30 ? 'text-yellow-600 dark:text-yellow-400' :
                          registro.imc < 35 ? 'text-orange-600 dark:text-orange-400' : 
                          'text-red-600 dark:text-red-400'
                        }`}>
                          {registro.imc < 25 ? <MdTrendingDown className="h-3 w-3" /> : <MdTrendingUp className="h-3 w-3" />}
                          {registro.clasificacionIMC}
                        </div>
                      </div>
                      
                      <div className="bg-white dark:bg-navy-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm text-gray-600 dark:text-gray-400">FFMI</span>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">{registro.ffmi}</span>
                        </div>
                        <div className={`flex items-center gap-2 text-xs font-bold ${
                          registro.clasificacionFFMI.includes('Bajo') ? 'text-red-600 dark:text-red-400' :
                          registro.clasificacionFFMI.includes('Promedio') ? 'text-yellow-600 dark:text-yellow-400' :
                          'text-green-600 dark:text-green-400'
                        }`}>
                          <MdSpeed className="h-3 w-3" />
                          {registro.clasificacionFFMI}
                        </div>
                      </div>
                      
                      <div className="bg-white dark:bg-navy-800 rounded-xl p-4 border border-gray-200 dark:border-gray-600">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <MdFavorite className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">% Grasa</span>
                          </div>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">{registro.grasaCorporal}%</span>
                        </div>
                        <p className="text-xs font-medium text-brand-600 dark:text-brand-400">{registro.clasificacionGrasa}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">Masa Magra: {registro.masaMagra} kg</p>
                      </div>
                    </div>
                  </div>

                  {/* Tarjeta Circunferencias */}
                  <div className="bg-gray-50 dark:bg-navy-700 rounded-2xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdStraighten className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">Circunferencias</h5>
                    </div>
                    
                    <div className="space-y-3">
                      {[
                        { label: "Cintura", value: registro.cintura },
                        { label: "Cadera", value: registro.cadera },
                        { label: "Brazo", value: registro.brazo },
                        { label: "Muñeca", value: registro.muneca },
                        { label: "Pantorrilla", value: registro.pantorrilla },
                      ].map((item, i) => (
                        <div key={i} className="bg-white dark:bg-navy-800 rounded-xl p-3 border border-gray-200 dark:border-gray-600">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                            <span className="text-lg font-bold text-navy-700 dark:text-white">{item.value} cm</span>
                          </div>
                        </div>
                      ))}
                      
                      <div className={`${registro.riesgoNutricional.includes("óptimo") || registro.riesgoNutricional.includes("adecuado") || registro.riesgoNutricional.includes("aceptable") ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700" : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700"} rounded-xl p-4 border`}>
                        <div className="flex items-center gap-2 mb-2">
                          <div className={`h-2 w-2 rounded-full ${registro.riesgoNutricional.includes("óptimo") || registro.riesgoNutricional.includes("adecuado") || registro.riesgoNutricional.includes("aceptable") ? "bg-green-500" : "bg-red-500"} animate-pulse`}></div>
                          <span className={`text-sm font-bold ${registro.riesgoNutricional.includes("óptimo") || registro.riesgoNutricional.includes("adecuado") || registro.riesgoNutricional.includes("aceptable") ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}`}>Riesgo Nutricional</span>
                        </div>
                        <p className={`text-sm font-medium ${registro.riesgoNutricional.includes("óptimo") || registro.riesgoNutricional.includes("adecuado") || registro.riesgoNutricional.includes("aceptable") ? "text-green-900 dark:text-green-200" : "text-red-900 dark:text-red-200"}`}>{registro.riesgoNutricional}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ListaAntropometria;
