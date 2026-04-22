import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import { MdAssignment, MdStraighten, MdRestaurantMenu, MdArrowBack } from "react-icons/md";

const PacientePerfil = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");

  // Cargar nombre del paciente al entrar para personalizar la vista
  useEffect(() => {
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw) {
      const historias = JSON.parse(dataRaw);
      // Buscar en array por ID
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : historias[id];
      
      if (encontrado) {
        setNombrePaciente(encontrado.nombre);
      } else {
        setNombrePaciente("Paciente no encontrado");
      }
    } else {
      setNombrePaciente("Paciente no encontrado");
    }
  }, [id]);

  const secciones = [
    {
      id: "historia",
      titulo: "HISTORIA CLÍNICA NUTRICIONAL",
      descripcion: "Antecedentes, hábitos y motivos de consulta",
      icon: <MdAssignment className="h-12 w-12 text-brand-500" />,
      color: "bg-blue-50",
      ruta: `/admin/paciente/historia/${id}` // Ajustado a la ruta de tu formulario
    },
    {
      id: "antropometria",
      titulo: "DATOS ANTROPOMÉTRICOS",
      descripcion: "Peso, medidas corporales y pliegues",
      icon: <MdStraighten className="h-12 w-12 text-green-500" />,
      color: "bg-green-50",
      ruta: `/admin/paciente/antropometria/${id}`
    },
    {
      id: "plan",
      titulo: "PLAN NUTRICIONAL",
      descripcion: "Asignación de dietas y objetivos",
      icon: <MdRestaurantMenu className="h-12 w-12 text-orange-500" />,
      color: "bg-orange-50",
      ruta: `/admin/paciente/plan/${id}`
    },
  ];

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate("/admin/pacientes")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
            {nombrePaciente}
          </h2>
          <p className="text-sm text-gray-600">Expediente ID: {id}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
        {secciones.map((seccion) => (
          <button
            key={seccion.id}
            onClick={() => navigate(seccion.ruta)}
            className="text-left transition-transform hover:scale-105 active:scale-95"
          >
            <Card extra="p-6 h-full flex flex-col items-center text-center justify-center border-2 border-transparent hover:border-brand-500 transition-all">
              <div className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full ${seccion.color}`}>
                {seccion.icon}
              </div>
              <h3 className="text-xl font-bold text-navy-700 dark:text-white mb-2">
                {seccion.titulo}
              </h3>
              <p className="text-sm text-gray-500">
                {seccion.descripcion}
              </p>
            </Card>
          </button>
        ))}
      </div>
    </div>
  );
};

export default PacientePerfil;