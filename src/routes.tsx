import React from "react";

// Admin Imports
import MainDashboard from "views/admin/default";
import NFTMarketplace from "views/admin/marketplace";
import Profile from "views/admin/profile";
import DataTables from "views/admin/tables";
import Pacientes from "views/admin/pacientes";
import RTLDefault from "views/rtl/default";
import PerfilPaciente from "views/admin/pacientes/PerfilPaciente";
import HistoriaNutricional from "views/admin/pacientes/HistoriaNutricional";
import Antropometria from "views/admin/antropometria";
import ListaAntropometria from "views/admin/antropometria/ListaAntropometria";
import AnamnesisAlimentaria from "views/admin/anamnesis";
import PlanNutricional from "views/admin/plan";
import Seguimiento from "views/admin/seguimiento";
import SeguimientoSelector from "views/admin/seguimiento/selector";
import Calendario from "views/admin/calendario";
import Consultas from "views/admin/consultas";
import FichasPatologias from "views/admin/fichas";
import AlimentosPage from "views/admin/alimentos";
import MedicamentosPage from "views/admin/medicamentos";
// Auth Imports
import SignIn from "views/auth/SignIn";

// Icon Imports
import {
  MdHome,
  MdBarChart,
  MdPerson,
  MdLock,
  MdMedicalServices,
  MdPeople,
  MdAssignment,
  MdAccessibility,
  MdRestaurantMenu,
  MdTrackChanges,
  MdEvent,
  MdMenuBook,
  MdLocalDining,
  MdLocalPharmacy,
} from "react-icons/md";

const routes = [
  {
    name: "Historias Clínicas",
    layout: "/admin",
    path: "nft-marketplace",
    icon: <MdMedicalServices className="h-6 w-6" />,
    component: <NFTMarketplace />,
    secondary: true,
  },
  {
    name: "Pacientes",
    layout: "/admin",
    path: "pacientes",
    icon: <MdPeople className="h-6 w-6" />,
    component: <Pacientes />,
    secondary: true,
  },
  {
    name: "Seguimiento",
    layout: "/admin",
    path: "seguimiento",
    icon: <MdTrackChanges className="h-6 w-6" />,
    component: <SeguimientoSelector />,
    secondary: true,
  },
  {
    name: "Calendario",
    layout: "/admin",
    path: "calendario",
    icon: <MdEvent className="h-6 w-6" />,
    component: <Calendario />,
    secondary: true,
  },
  {
    name: "Fichas",
    layout: "/admin",
    path: "fichas",
    icon: <MdMenuBook className="h-6 w-6" />,
    component: <FichasPatologias />,
    secondary: true,
  },
  {
    name: "Alimentos",
    layout: "/admin",
    path: "alimentos",
    icon: <MdLocalDining className="h-6 w-6" />,
    component: <AlimentosPage />,
    secondary: true,
  },
  {
    name: "Medicamentos",
    layout: "/admin",
    path: "medicamentos",
    icon: <MdLocalPharmacy className="h-6 w-6" />,
    component: <MedicamentosPage />,
    secondary: true,
  },

  {
    name: "Antropometría",
    layout: "/admin",
    path: "antropometria",
    icon: <MdAccessibility className="h-6 w-6" />,
    component: <Antropometria />,
    display: false, // Oculto del menú, accesible desde perfil de paciente
  },
  {
    name: "Main Dashboard",
    layout: "/admin",
    path: "default",
    icon: <MdHome className="h-6 w-6" />,
    component: <MainDashboard />,
    display: false, // Oculto pero funcional para redirección
  },
  {
    name: "Data Tables",
    layout: "/admin",
    icon: <MdBarChart className="h-6 w-6" />,
    path: "data-tables",
    component: <DataTables />,
    display: false, // Oculto
  },
  {
    name: "Profile",
    layout: "/admin",
    path: "profile",
    icon: <MdPerson className="h-6 w-6" />,
    component: <Profile />,
    display: false, // Oculto
  },
  {
    name: "Sign In",
    layout: "/auth",
    path: "sign-in",
    icon: <MdLock className="h-6 w-6" />,
    component: <SignIn />,
    display: false, // Oculto
  },
  {
    name: "RTL Admin",
    layout: "/rtl",
    path: "rtl",
    icon: <MdHome className="h-6 w-6" />,
    component: <RTLDefault />,
    display: false, // Oculto
  },

{
    name: "Perfil de Paciente",
    layout: "/admin",
    path: "paciente/:id", // Usamos el ID para cargar el paciente correcto después
    icon: <MdPerson className="h-6 w-6" />,
    component: <PerfilPaciente />,
    display: false, // Oculto
  },

  {
    name: "Historia Clínica",
    layout: "/admin",
    path: "paciente/historia/:id",
    icon: <MdAssignment className="h-6 w-6" />,
    component: <HistoriaNutricional />,
    display: false, // Oculto
  },
  {
    name: "Antropometría Paciente",
    layout: "/admin",
    path: "paciente/antropometria/:id",
    icon: <MdAccessibility className="h-6 w-6" />,
    component: <ListaAntropometria />,
    display: false, // Oculto - muestra la lista
  },
  {
    name: "Nuevo Registro Antropometría",
    layout: "/admin",
    path: "paciente/antropometria/nuevo/:id",
    icon: <MdAccessibility className="h-6 w-6" />,
    component: <Antropometria />,
    display: false, // Oculto - formulario para agregar nuevo registro
  },
  {
    name: "Ver Registro Antropometría",
    layout: "/admin",
    path: "paciente/antropometria/ver/:registroId",
    icon: <MdAccessibility className="h-6 w-6" />,
    component: <Antropometria />,
    display: false, // Oculto - ver registro existente
  },
  {
    name: "Anamnesis Alimentaria",
    layout: "/admin",
    path: "paciente/anamnesis/:id",
    icon: <MdRestaurantMenu className="h-6 w-6" />,
    component: <AnamnesisAlimentaria />,
    display: false, // Oculto - accesible desde perfil de paciente
  },
  {
    name: "Editar Historia Clínica",
    layout: "/admin",
    path: "paciente/editar/:id",
    icon: <MdAssignment className="h-6 w-6" />,
    component: <NFTMarketplace />,
    display: false, // Oculto - editar historia existente
  },
  {
    name: "Plan Nutricional",
    layout: "/admin",
    path: "paciente/plan/:id",
    icon: <MdRestaurantMenu className="h-6 w-6" />,
    component: <PlanNutricional />,
    display: false, // Oculto - accesible desde perfil de paciente
  },

  {
    name: "Seguimiento",
    layout: "/admin",
    path: "paciente/seguimiento/:id",
    icon: <MdTrackChanges className="h-6 w-6" />,
    component: <Seguimiento />,
    display: false,
  },

  {
    name: "Consultas",
    layout: "/admin",
    path: "paciente/consultas/:id",
    icon: <MdAssignment className="h-6 w-6" />,
    component: <Consultas />,
    display: false,
  },

];
export default routes;
