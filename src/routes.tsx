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
    path: "paciente/historia/:id", // <--- ESTA ES LA RUTA QUE FALTA
    icon: <MdAssignment className="h-6 w-6" />,
    component: <HistoriaNutricional />,
    display: false, // Oculto
  },

  
];
export default routes;
