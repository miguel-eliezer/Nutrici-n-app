import React, { useState, useEffect } from "react";
import Card from "components/card";
import ConfirmModal from "components/ConfirmModal";
import {
  MdPerson,
  MdDelete,
  MdVisibility,
  MdSearch,
  MdChildCare,
  MdViewModule,
  MdViewList,
  // MdEmail,
  // MdContentCopy,
  // MdCheck,
} from "react-icons/md";
import { useNavigate } from "react-router-dom";
import { esPediatrico } from "config/antropometriaReglas";
import { edadAnios, edadTexto } from "utils/edadPaciente";
// import Modal from "components/Modal";
import {
  CONDICIONES_MEDICAS_LABELS,
  POBLACIONES_CON_FICHA,
  POBLACION_OBJETIVO_LABELS,
  type CondicionMedicaKey,
} from "views/admin/pacientes/types";

/** Timestamp desde "dd/mm/yyyy" (toLocaleDateString); inválido → 0. */
const timestampFecha = (f?: string): number => {
  if (!f) return 0;
  const m = String(f).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) {
    return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])).getTime();
  }
  const t = Date.parse(String(f));
  return isNaN(t) ? 0 : t;
};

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

interface Objetivo {
  id?: string;
  texto: string;
}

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
  comentariosExtra?: string;
  antecedentesQuirurgicos?: string;
  medicamentos: string;
  alergias: string;
  intolerancias: string;
  preferencias: string;
  aversiones: string;
  app: CondicionesMedicas;
  apf: CondicionesMedicas;
  habitos: Habitos;
  objetivos: string[] | Objetivo[];
  fechaCreacion: string;
  horaCreacion: string;
  tipoPaciente?: string;
  convenio?: string;
  /** Sexo del paciente (histórico: "masculino" | "femenino"). */
  sexo?: string;
}

type FiltroTipo = "todos" | "adulto" | "pediatrico";

/** Claves de patología con al menos un paciente registrado. */
const patologiasDePaciente = (p: any): string[] => {
  const claves: string[] = [];
  const revisar = (obj: any) => {
    if (!obj || typeof obj !== "object") return;
    Object.entries(obj).forEach(([k, v]) => {
      if (v) claves.push(k);
    });
  };
  revisar(p?.app);
  revisar(p?.condicionesActivas);
  return Array.from(new Set(claves));
};

const Pacientes = () => {
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [pacientesFiltrados, setPacientesFiltrados] = useState<Paciente[]>([]);
  const [busqueda, setBusqueda] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<FiltroTipo>("todos");
  const [filtroConvenio, setFiltroConvenio] = useState<string>("todos");
  const [filtroPatologia, setFiltroPatologia] = useState<string>("todas");
  const [filtroSexo, setFiltroSexo] = useState<
    "todos" | "masculino" | "femenino"
  >("todos");
  const [filtroPoblacion, setFiltroPoblacion] = useState<string>("todas");
  const [orden, setOrden] = useState<"az" | "proxima" | "ultima">("az");
  /* Listado de correos desactivado a pedido (no se usa por ahora):
  const [modalCorreos, setModalCorreos] = useState(false);
  const [copiado, setCopiado] = useState<string>("");
  */
  const [vista, setVista] = useState<"grid" | "lista">("grid");
  const [modalEliminar, setModalEliminar] = useState<{ abierto: boolean; id: number | null }>({
    abierto: false,
    id: null,
  });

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
      lista = lista.filter((p) => {
        const patologias = patologiasDePaciente(p)
          .map((k) => CONDICIONES_MEDICAS_LABELS[k as CondicionMedicaKey] || k)
          .join(" ");
        return (
          (p.nombre || "").toLowerCase().includes(termino) ||
          (p.cedula || "").toLowerCase().includes(termino) ||
          (p.telefono || "").includes(termino) ||
          (p.email || "").toLowerCase().includes(termino) ||
          patologias.toLowerCase().includes(termino)
        );
      });
    }
    if (filtroTipo !== "todos") {
      lista = lista.filter((p) => {
        const esPedi = esPediatrico(edadAnios(p.fechaNacimiento, p.edad) ?? NaN);
        return filtroTipo === "pediatrico" ? esPedi : !esPedi;
      });
    }
    if (filtroPatologia !== "todas") {
      lista = lista.filter((p) => patologiasDePaciente(p).includes(filtroPatologia));
    }
    if (filtroConvenio !== "todos") {
      lista = lista.filter((p) => {
        const tipo = (p as any).tipoPaciente || "privado";
        const nombre = (p as any).convenio || "";
        // Si es filtro por tipo (sitssa, privado)
        if (filtroConvenio === "sitssa" || filtroConvenio === "privado") {
          return tipo === filtroConvenio;
        }
        // Si es filtro por nombre específico de privado
        return tipo === "privado" && nombre.toLowerCase().includes(filtroConvenio.toLowerCase());
      });
    }
    if (filtroSexo !== "todos") {
      lista = lista.filter((p) => (p.sexo || "") === filtroSexo);
    }
    if (filtroPoblacion !== "todas") {
      lista = lista.filter((p) =>
        ((p as any).poblacionObjetivo || []).includes(filtroPoblacion)
      );
    }

    // Ordenamiento (A-Z por defecto; próximas consultas y última atención
    // para localizar rápido a quién atender).
    const porNombre = (a: Paciente, b: Paciente) =>
      (a.nombre || "").localeCompare(b.nombre || "", "es");
    const ultimaAtencion = (p: any): number => {
      const hs = Array.isArray(p?.historialConsultas)
        ? p.historialConsultas
        : [];
      let max = 0;
      hs.forEach((h: any) => {
        const t = timestampFecha(h?.fecha);
        if (t > max) max = t;
      });
      if (max === 0) max = timestampFecha(p?.fechaModificacion);
      return max;
    };
    if (orden === "az") {
      lista = [...lista].sort(porNombre);
    } else if (orden === "proxima") {
      lista = [...lista].sort((a, b) => {
        const fa = (a as any).proximaConsulta || "";
        const fb = (b as any).proximaConsulta || "";
        if (fa && fb) return fa.localeCompare(fb);
        if (fa) return -1;
        if (fb) return 1;
        return porNombre(a, b);
      });
    } else {
      lista = [...lista].sort(
        (a, b) => ultimaAtencion(b) - ultimaAtencion(a) || porNombre(a, b)
      );
    }

    setPacientesFiltrados(lista);
  }, [
    busqueda,
    pacientes,
    filtroTipo,
    filtroConvenio,
    filtroPatologia,
    filtroSexo,
    filtroPoblacion,
    orden,
  ]);

  const eliminarPaciente = (id: number) => {
    setModalEliminar({ abierto: true, id });
  };

  const confirmarEliminar = () => {
    if (modalEliminar.id !== null) {
      const nuevosPacientes = pacientes.filter((p) => p.id !== modalEliminar.id);
      localStorage.setItem("historiasClinicas", JSON.stringify(nuevosPacientes));
      setPacientes(nuevosPacientes);
      setBusqueda("");
    }
    setModalEliminar({ abierto: false, id: null });
  };

  const verDetalles = (paciente: Paciente) => {
    navigate(`/admin/paciente/${paciente.id}`);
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

  // Extraer nombres únicos de pacientes privados
  const nombresPrivados: string[] = [];
  pacientes.forEach((p: any) => {
    const tipo = p.tipoPaciente || "privado";
    const nombre = (p.convenio || "").trim();
    if (tipo === "privado" && nombre && !nombresPrivados.includes(nombre)) {
      nombresPrivados.push(nombre);
    }
  });
  nombresPrivados.sort((a, b) => a.localeCompare(b, "es"));

  // Patologías existentes entre los pacientes, con su conteo.
  const patologiasDisponibles = Object.entries(CONDICIONES_MEDICAS_LABELS)
    .map(([clave, etiqueta]) => ({
      clave,
      etiqueta,
      count: pacientes.filter((p) => patologiasDePaciente(p).includes(clave)).length,
    }))
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count || a.etiqueta.localeCompare(b.etiqueta, "es"));

  /* Listado de correos desactivado a pedido (no se usa por ahora):
  const patologiaSeleccionada = filtroPatologia;
  const etiquetaPatologia =
    patologiaSeleccionada !== "todas"
      ? CONDICIONES_MEDICAS_LABELS[patologiaSeleccionada as CondicionMedicaKey] ||
        patologiaSeleccionada
      : "";

  // Correos de la lista filtrada (sin duplicados y sin vacíos).
  const correos = Array.from(
    new Set(
      pacientesFiltrados
        .map((p) => (p.email || "").trim())
        .filter((e) => e !== ""),
    ),
  );
  const sinCorreo = pacientesFiltrados.filter(
    (p) => !(p.email || "").trim(),
  );

  const copiar = async (texto: string) => {
    if (!texto) return;
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiado(texto);
    window.setTimeout(() => setCopiado(""), 2000);
  };
  */

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-center text-2xl font-bold text-brand-700 md:text-3xl">
          PACIENTES
        </h2>
        <p className="text-sm text-gray-500">Lista de historias clínicas guardadas</p>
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
            <span className="mx-1 text-gray-300 dark:text-gray-600">|</span>
            {(
              [
                { key: "todos", label: "Todos los tipos" },
                { key: "sitssa", label: "SITSSA" },
                { key: "privado", label: "Privado" },
              ] as { key: string; label: string }[]
            ).map((f) => (
              <button
                key={f.key}
                onClick={() => setFiltroConvenio(f.key)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filtroConvenio === f.key
                    ? "bg-purple-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
            {nombresPrivados.map((nombre) => (
              <button
                key={nombre}
                onClick={() => setFiltroConvenio(filtroConvenio === nombre ? "todos" : nombre)}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filtroConvenio === nombre
                    ? "bg-green-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                }`}
              >
                {nombre}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-white/10">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Patología
            </span>
            <select
              value={filtroPatologia}
              onChange={(e) => setFiltroPatologia(e.target.value)}
              className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            >
              <option value="todas">
                Todas las patologías ({pacientes.length})
              </option>
              {patologiasDisponibles.map((p) => (
                <option key={p.clave} value={p.clave}>
                  {p.etiqueta} ({p.count})
                </option>
              ))}
            </select>
            {filtroPatologia !== "todas" && (
              <button
                type="button"
                onClick={() => setFiltroPatologia("todas")}
                className="rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-500 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
                title="Quitar filtro de patología"
              >
                ✕ Limpiar
              </button>
            )}
            <span className="mx-1 text-gray-300 dark:text-gray-600">|</span>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Sexo
            </span>
            <select
              value={filtroSexo}
              onChange={(e) => setFiltroSexo(e.target.value as "todos" | "masculino" | "femenino")}
              className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            >
              <option value="todos">Todos</option>
              <option value="masculino">Masculino</option>
              <option value="femenino">Femenino</option>
            </select>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Población
            </span>
            <select
              value={filtroPoblacion}
              onChange={(e) => setFiltroPoblacion(e.target.value)}
              className="max-w-[13rem] rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            >
              <option value="todas">Todas las poblaciones</option>
              {POBLACIONES_CON_FICHA.map((p) => (
                <option key={p} value={p}>
                  {POBLACION_OBJETIVO_LABELS[p] || p}
                </option>
              ))}
            </select>
            <span className="ml-auto text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              Orden
            </span>
            <select
              value={orden}
              onChange={(e) => setOrden(e.target.value as "az" | "proxima" | "ultima")}
              className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            >
              <option value="az">Nombre (A-Z)</option>
              <option value="proxima">Próxima consulta</option>
              <option value="ultima">Última atención</option>
            </select>
            {/* Botón de correos desactivado a pedido (no se usa por ahora):
            <button
              type="button"
              onClick={() => setModalCorreos(true)}
              disabled={pacientesFiltrados.length === 0}
              className="ml-auto flex items-center gap-2 rounded-full bg-brand-500 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              title="Ver y copiar los correos de la lista filtrada"
            >
              <MdEmail className="h-4 w-4" /> Correos ({correos.length})
            </button>
            */}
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

                    <div className="mt-5 flex w-full gap-2">
                      <button
                        onClick={() => verDetalles(paciente)}
                        className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-50 py-2 text-sm font-bold text-brand-500 transition hover:bg-brand-100 active:bg-brand-200 dark:bg-white/5"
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
                        onClick={() => verDetalles(paciente)}
                        className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-brand-600 active:bg-brand-700"
                      >
                        <MdVisibility className="h-4 w-4" /> Ver
                      </button>
                      <button
                        onClick={() => eliminarPaciente(paciente.id)}
                        className="flex items-center justify-center rounded-xl bg-red-50 p-2.5 text-red-500 transition hover:bg-red-100 active:bg-red-200 dark:bg-red-500/10"
                      >
                        <MdDelete className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Listado de correos desactivado a pedido (no se usa por ahora):
      <Modal
        isOpen={modalCorreos}
        onClose={() => setModalCorreos(false)}
        title="Correos de los pacientes filtrados"
        size="lg"
        footer={
          <button
            type="button"
            onClick={() => setModalCorreos(false)}
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Cerrar
          </button>
        }
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-gray-100 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-700">
            <p className="text-sm font-bold text-navy-700 dark:text-white">
              {etiquetaPatologia
                ? `Pacientes con «${etiquetaPatologia}»`
                : "Pacientes mostrados en la lista"}
              : {pacientesFiltrados.length}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {correos.length} con correo · {sinCorreo.length} sin correo
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => copiar(correos.join(", "))}
              disabled={correos.length === 0}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {copiado === correos.join(", ") ? (
                <MdCheck className="h-4 w-4" />
              ) : (
                <MdContentCopy className="h-4 w-4" />
              )}
              Copiar todos ({correos.length})
            </button>
            {correos.length > 0 && (
              <a
                href={`mailto:?bcc=${encodeURIComponent(correos.join(","))}`}
                className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-navy-700 transition hover:border-brand-400 hover:text-brand-600 dark:border-white/10 dark:text-white"
                title="Abre tu programa de correo con estos destinatarios en copia oculta"
              >
                <MdEmail className="h-4 w-4" /> Abrir en el correo (Cco)
              </a>
            )}
          </div>

          <p className="text-[11px] text-gray-400">
            Formato copiado: a@correo.com, b@correo.com — pégalo en el campo
            <span className="font-semibold text-gray-500"> Cco (Copia oculta) </span>
            de tu correo para enviarles a todos a la vez.
          </p>

          <div className="max-h-72 divide-y overflow-y-auto rounded-xl border border-gray-100 dark:border-white/10">
            {correos.length === 0 ? (
              <p className="p-4 text-sm text-gray-500">
                Ningún paciente de esta lista tiene correo registrado.
              </p>
            ) : (
              correos.map((c) => (
                <div
                  key={c}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="truncate text-sm text-navy-700 dark:text-white">
                    {c}
                  </span>
                  <button
                    type="button"
                    onClick={() => copiar(c)}
                    className="rounded-lg p-1.5 transition hover:bg-gray-100 dark:hover:bg-navy-700"
                    title="Copiar correo"
                  >
                    {copiado === c ? (
                      <MdCheck className="h-4 w-4 text-green-500" />
                    ) : (
                      <MdContentCopy className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              ))
            )}
          </div>

          {sinCorreo.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-500">
                Sin correo registrado ({sinCorreo.length})
              </p>
              <p className="mt-1 text-xs text-gray-400">
                {sinCorreo.map((p) => p.nombre).join(" · ")}
              </p>
            </div>
          )}
        </div>
      </Modal>
      */}

      <ConfirmModal
        abierto={modalEliminar.abierto}
        titulo="Eliminar paciente"
        mensaje="¿Estás seguro de que quieres eliminar este paciente? Esta acción no se puede deshacer y se perderán todos los datos asociados."
        textoConfirmar="Eliminar"
        textoCancelar="Cancelar"
        onConfirmar={confirmarEliminar}
        onCancelar={() => setModalEliminar({ abierto: false, id: null })}
      />
    </div>
  );
};

export default Pacientes;
