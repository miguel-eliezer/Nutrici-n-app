import React, { useState, useEffect } from "react";
import Card from "components/card";
import {
  MdPerson,
  MdVisibility,
  MdSearch,
  MdChildCare,
  MdViewModule,
  MdViewList,
} from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { esPediatrico } from "config/antropometriaReglas";
import { edadAnios, edadTexto } from "utils/edadPaciente";

interface Paciente {
  id: number;
  nombre: string;
  cedula: string;
  edad: string;
  fechaNacimiento?: string;
  telefono: string;
  email: string;
  ocupacion: string;
  motivoConsulta: string;
}

type FiltroTipo = "todos" | "adulto" | "pediatrico";

const SeguimientoSelector = () => {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [pacientesFiltrados, setPacientesFiltrados] = useState<Paciente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>("todos");
  const [vista, setVista] = useState<"grid" | "lista">("grid");

  const navigate = useNavigate();

  useEffect(() => {
    const historiasGuardadas = JSON.parse(
      localStorage.getItem("historiasClinicas") || "[]",
    );
    historiasGuardadas.sort((a: any, b: any) =>
      (a.nombre || "").localeCompare(b.nombre || "", "es"),
    );
    setPacientes(historiasGuardadas);
    setPacientesFiltrados(historiasGuardadas);
  }, []);

  useEffect(() => {
    let lista = pacientes;
    if (busqueda.trim() !== "") {
      const termino = busqueda.toLowerCase();
      lista = lista.filter(
        (p) =>
          p.nombre.toLowerCase().includes(termino) ||
          p.cedula.toLowerCase().includes(termino) ||
          p.telefono.includes(termino),
      );
    }
    if (filtroTipo !== "todos") {
      lista = lista.filter((p) => {
        const esPedi = esPediatrico(edadAnios(p.fechaNacimiento, p.edad) ?? NaN);
        return filtroTipo === "pediatrico" ? esPedi : !esPedi;
      });
    }
    setPacientesFiltrados(lista);
  }, [busqueda, pacientes, filtroTipo]);

  const verSeguimiento = (paciente: Paciente) => {
    navigate(`/admin/paciente/seguimiento/${paciente.id}`);
  };

  const counts = {
    todos: pacientes.length,
    adulto: pacientes.filter(
      (p) => !esPediatrico(edadAnios(p.fechaNacimiento, p.edad) ?? NaN),
    ).length,
    pediatrico: pacientes.filter((p) =>
      esPediatrico(edadAnios(p.fechaNacimiento, p.edad) ?? NaN),
    ).length,
  };

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-center text-2xl font-bold text-brand-700 md:text-3xl">
          SEGUIMIENTO
        </h2>
        <p className="text-sm text-gray-500">Evolución cronológica de pacientes</p>
        <div className="mt-1 flex items-center gap-1 rounded-lg bg-gray-100 p-1 dark:bg-navy-700">
          <button
            onClick={() => setVista("grid")}
            className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              vista === "grid"
                ? "bg-white text-brand-600 shadow dark:bg-navy-800"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
            title="Vista cuadrícula"
          >
            <MdViewModule className="h-4 w-4" /> Cuadrícula
          </button>
          <button
            onClick={() => setVista("lista")}
            className={`flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              vista === "lista"
                ? "bg-white text-brand-600 shadow dark:bg-navy-800"
                : "text-gray-500 hover:text-gray-700 dark:text-gray-400"
            }`}
            title="Vista lista"
          >
            <MdViewList className="h-4 w-4" /> Lista
          </button>
        </div>
      </div>

      <Card extra="w-full p-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <MdSearch className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 transform text-gray-400" />
              <input
                type="text"
                placeholder="Buscar por nombre, cédula o teléfono..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div className="whitespace-nowrap text-sm text-gray-500">
              {pacientesFiltrados.length} de {pacientes.length} pacientes
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "todos", label: "Todos" },
                { key: "adulto", label: "Adultos" },
                { key: "pediatrico", label: "Pediátricos" },
              ] as { key: FiltroTipo; label: string }[]
            ).map((f) => (
              <button
                key={f.key}
                onClick={() => setFiltroTipo(f.key)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filtroTipo === f.key
                    ? "bg-brand-500 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                }`}
              >
                {f.label}
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                    filtroTipo === f.key
                      ? "bg-white/20 text-white"
                      : "bg-gray-200 text-gray-600 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {counts[f.key]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </Card>

      {pacientes.length === 0 ? (
        <Card extra="w-full p-4">
          <div className="flex flex-col items-center justify-center py-12">
            <MdPerson className="mb-4 h-16 w-16 text-gray-300" />
            <p className="text-lg font-bold text-gray-500">No hay pacientes registrados</p>
            <p className="mt-2 text-sm text-gray-400">
              Crea una nueva historia clínica para comenzar
            </p>
          </div>
        </Card>
      ) : pacientesFiltrados.length === 0 ? (
        <Card extra="w-full p-4">
          <div className="flex flex-col items-center justify-center py-12">
            <MdSearch className="mb-4 h-16 w-16 text-gray-300" />
            <p className="text-lg font-bold text-gray-500">No se encontraron resultados</p>
          </div>
        </Card>
      ) : (
        <div className={vista === "grid"
          ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          : "flex w-full flex-col gap-3"
        }>
          {pacientesFiltrados.map((paciente) => {
            const esPedi = esPediatrico(
              edadAnios(paciente.fechaNacimiento, paciente.edad) ?? NaN,
            );
            return (
              <Card
                key={paciente.id}
                extra={vista === "grid"
                  ? "p-5 flex flex-col items-center text-center hover:shadow-lg transition-all duration-300 border border-transparent hover:border-brand-200 group"
                  : "p-0 hover:shadow-lg transition-all duration-300 border border-gray-100 hover:border-brand-200 group rounded-2xl overflow-hidden"
                }
              >
                {vista === "grid" ? (
                  <>
                    <div className="relative mb-3">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-lightPrimary text-brand-500 dark:bg-navy-700">
                        <span className="text-xl font-bold">
                          {paciente.nombre.charAt(0)}
                        </span>
                      </div>
                      <span
                        className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full text-white ${
                          esPedi ? "bg-orange-500" : "bg-blue-500"
                        }`}
                        title={esPedi ? "Pediátrico" : "Adulto"}
                      >
                        {esPedi ? (
                          <MdChildCare className="h-3 w-3" />
                        ) : (
                          <MdPerson className="h-3 w-3" />
                        )}
                      </span>
                    </div>

                    <h4 className="mb-2 w-full truncate text-lg font-bold text-navy-700 dark:text-white">
                      {paciente.nombre}
                    </h4>

                    <div className="mt-2 flex w-full justify-around border-t border-gray-100 pt-4 dark:border-white/10">
                      <div className="flex flex-col items-center">
                        <p className="text-xs uppercase tracking-wider text-gray-400">Edad</p>
                        <p className="text-sm font-bold text-navy-700 dark:text-white">
                          {edadTexto(paciente.fechaNacimiento, paciente.edad)}
                        </p>
                      </div>
                      <div className="flex flex-col items-center">
                        <p className="text-xs uppercase tracking-wider text-gray-400">Cédula</p>
                        <p className="text-sm font-bold text-navy-700 dark:text-white">
                          {paciente.cedula}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 flex w-full">
                      <button
                        onClick={() => verSeguimiento(paciente)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-50 py-2 text-sm font-bold text-brand-500 transition hover:bg-brand-100 active:bg-brand-200 dark:bg-white/5"
                      >
                        <MdVisibility className="h-4 w-4" /> Ver Seguimiento
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-row items-center gap-5 px-5 py-4">
                    {/* Avatar */}
                    <div className="relative flex-shrink-0">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-lightPrimary text-brand-500 dark:bg-navy-700">
                        <span className="text-lg font-bold">
                          {paciente.nombre.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full text-white ${
                          esPedi ? "bg-orange-500" : "bg-blue-500"
                        }`}
                        title={esPedi ? "Pediátrico" : "Adulto"}
                      >
                        {esPedi ? (
                          <MdChildCare className="h-2.5 w-2.5" />
                        ) : (
                          <MdPerson className="h-2.5 w-2.5" />
                        )}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex flex-1 items-center gap-6 min-w-0">
                      <h4 className="truncate text-base font-bold text-navy-700 dark:text-white min-w-0">
                        {paciente.nombre}
                      </h4>

                      <div className="hidden sm:flex items-center gap-6">
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Edad</p>
                          <p className="text-sm font-bold text-navy-700 dark:text-white">
                            {edadTexto(paciente.fechaNacimiento, paciente.edad)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Cédula</p>
                          <p className="text-sm font-bold text-navy-700 dark:text-white">{paciente.cedula}</p>
                        </div>
                        {paciente.telefono && (
                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-gray-400 font-medium">Teléfono</p>
                            <p className="text-sm font-bold text-navy-700 dark:text-white">{paciente.telefono}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Botones */}
                    <div className="flex flex-shrink-0 items-center gap-2">
                      <button
                        onClick={() => verSeguimiento(paciente)}
                        className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-brand-600 active:bg-brand-700"
                      >
                        <MdVisibility className="h-4 w-4" /> Seguimiento
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SeguimientoSelector;