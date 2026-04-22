import React, { useState, useEffect } from "react";
import Card from "components/card";
import { MdPerson, MdDelete, MdVisibility, MdSearch } from "react-icons/md";
import { useNavigate } from "react-router-dom";

interface CondicionesMedicas {
  diabetes: boolean;
  resistenciaInsulina: boolean;
  hipertension: boolean;
  dislipidemia: boolean;
  artrosis: boolean;
  hipoHipertiroidismo: boolean;
  gastritis: boolean;
  sindromeMetabolico: boolean;
  reflujo: boolean;
  colitisUlceroas: boolean;
  enfermedadRenal: boolean;
  tca: boolean;
}

interface Habito {
  activo: boolean;
  frecuencia: string;
}

interface Habitos {
  tabaco: Habito;
  alcohol: Habito;
  ejercicio: Habito;
  agua: Habito;
}

interface Paciente {
  id: number;
  nombre: string;
  cedula: string;
  edad: string;
  telefono: string;
  email: string;
  ocupacion: string;
  motivoConsulta: string;
  medicamentos: string;
  alergias: string;
  intolerancias: string;
  preferencias: string;
  aversiones: string;
  app: CondicionesMedicas;
  apf: CondicionesMedicas;
  habitos: Habitos;
  objetivos: string[];
  fechaCreacion: string;
  horaCreacion: string;
}

const condicionesLabels: Record<string, string> = {
  diabetes: "Diabetes",
  resistenciaInsulina: "Resistencia a la insulina",
  hipertension: "Hipertensión",
  dislipidemia: "Dislipidemia",
  artrosis: "Artrosis",
  hipoHipertiroidismo: "Hipo/hipertiroidismo",
  gastritis: "Gastritis",
  sindromeMetabolico: "Síndrome metabólico",
  reflujo: "Reflujo",
  colitisUlceroas: "Colitis ulcerosa",
  enfermedadRenal: "Enfermedad renal",
  tca: "TCA",
};

const Pacientes = () => {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [pacientesFiltrados, setPacientesFiltrados] = useState<Paciente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  
  // 2. Inicializamos el hook de navegación
  const navigate = useNavigate();

  useEffect(() => {
    const historiasGuardadas = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
    setPacientes(historiasGuardadas);
    setPacientesFiltrados(historiasGuardadas);
  }, []);

  useEffect(() => {
    if (busqueda.trim() === "") {
      setPacientesFiltrados(pacientes);
    } else {
      const termino = busqueda.toLowerCase();
      const filtrados = pacientes.filter(
        (p) =>
          p.nombre.toLowerCase().includes(termino) ||
          p.cedula.toLowerCase().includes(termino) ||
          p.telefono.includes(termino)
      );
      setPacientesFiltrados(filtrados);
    }
  }, [busqueda, pacientes]);

  const eliminarPaciente = (id: number) => {
    if (window.confirm("¿Estás seguro de eliminar este paciente?")) {
      const nuevosPacientes = pacientes.filter((p) => p.id !== id);
      localStorage.setItem("historiasClinicas", JSON.stringify(nuevosPacientes));
      setPacientes(nuevosPacientes);
      setBusqueda("");
    }
  };

  // 3. Modificamos verDetalles para que navegue a la nueva ruta
  const verDetalles = (paciente: Paciente) => {
    // Esto redirige a /admin/paciente/123 (o la ruta que hayas definido en routes.tsx)
    navigate(`/admin/paciente/${paciente.id}`);
  };

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-2xl md:text-3xl font-bold text-brand-700 text-center">PACIENTES</h2>
        <p className="text-sm text-gray-500">Lista de historias clínicas guardadas</p>
      </div>

      {/* Buscador */}
      <Card extra="w-full p-4">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <MdSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nombre, cédula o teléfono..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-brand-500 dark:bg-navy-800 dark:border-white/10 dark:text-white"
            />
          </div>
          <div className="text-sm text-gray-500 whitespace-nowrap">
            {pacientesFiltrados.length} de {pacientes.length} pacientes
          </div>
        </div>
      </Card>

      {pacientes.length === 0 ? (
        <Card extra="w-full p-4">
          <div className="flex flex-col items-center justify-center py-12">
            <MdPerson className="h-16 w-16 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg font-bold">No hay pacientes registrados</p>
            <p className="text-gray-400 text-sm mt-2">Crea una nueva historia clínica para comenzar</p>
          </div>
        </Card>
      ) : pacientesFiltrados.length === 0 ? (
        <Card extra="w-full p-4">
          <div className="flex flex-col items-center justify-center py-12">
            <MdSearch className="h-16 w-16 text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg font-bold">No se encontraron resultados</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {pacientesFiltrados.map((paciente) => (
            <Card key={paciente.id} extra="p-5 flex flex-col items-center text-center hover:shadow-lg transition-all duration-300 border border-transparent hover:border-brand-200 group">
              <div className="relative mb-3">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-lightPrimary text-brand-500 dark:bg-navy-700">
                  <span className="text-xl font-bold">{paciente.nombre.charAt(0)}</span>
                </div>
              </div>

              <h4 className="text-lg font-bold text-navy-700 dark:text-white truncate w-full mb-2">
                {paciente.nombre}
              </h4>

              <div className="mt-2 flex w-full justify-around border-t border-gray-100 pt-4 dark:border-white/10">
                <div className="flex flex-col items-center">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Edad</p>
                  <p className="text-sm font-bold text-navy-700 dark:text-white">{paciente.edad} años</p>
                </div>
                <div className="flex flex-col items-center">
                  <p className="text-xs text-gray-400 uppercase tracking-wider">Cédula</p>
                  <p className="text-sm font-bold text-navy-700 dark:text-white">{paciente.cedula}</p>
                </div>
              </div>

              <div className="mt-5 flex w-full gap-2">
                <button
                  onClick={() => verDetalles(paciente)}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-brand-50 py-2 text-sm font-bold text-brand-500 transition hover:bg-brand-100 active:bg-brand-200 dark:bg-white/5"
                >
                  <MdVisibility className="h-4 w-4" /> Ver Detalles
                </button>
                <button
                  onClick={() => eliminarPaciente(paciente.id)}
                  className="flex items-center justify-center rounded-xl bg-red-50 p-2 text-red-500 transition hover:bg-red-100 active:bg-red-200 dark:bg-red-500/10"
                >
                  <MdDelete className="h-5 w-5" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
      {/* 4. He eliminado el Modal de detalles para limpiar el código ya que ahora usas la nueva vista */}
    </div>
  );
};

export default Pacientes;