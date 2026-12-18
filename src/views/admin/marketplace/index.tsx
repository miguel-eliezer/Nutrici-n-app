import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import InputField from "components/fields/InputField";
import ModalSelect from "components/fields/ModalSelect";
import ModalSelectMedicamentos from "components/fields/ModalSelectMedicamentos";
import Checkbox from "components/checkbox";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { edadParaPaciente, edadAnios, calcularEdad } from "utils/edad";
import { vaciarPendientesAsync } from "utils/persistencia";
import {
  PacienteHistoria,
  CondicionMedicaKey,
  Objetivo,
  CondicionesMedicas,
  Habitos,
  Hidratacion,
  AmbitoAtencion,
  PoblacionObjetivo,
  AMBITO_ATENCION_LABELS,
  POBLACION_OBJETIVO_LABELS,
} from "views/admin/pacientes/types";
import SelectorAlimentosMaestra from "views/admin/pacientes/components/SelectorAlimentosMaestra";
import SituacionClinicaPanel from "views/admin/pacientes/components/SituacionClinica";
import AntecedentesMedicos from "views/admin/pacientes/components/AntecedentesMedicos";
import AntecedentesFamiliares from "views/admin/pacientes/components/AntecedentesFamiliares";
import RegistroMedicamentos from "views/admin/pacientes/components/RegistroMedicamentos";
import RegistroSuplementos from "views/admin/pacientes/components/RegistroSuplementos";
import ExamenBioquimicoPanel from "views/admin/pacientes/components/ExamenBioquimico";
import ValoracionNutricionalPanel from "views/admin/pacientes/components/ValoracionNutricional";
import EntrenamientosPanel from "views/admin/pacientes/components/EntrenamientosPanel";
import RutinaDiariaPanel from "views/admin/pacientes/components/RutinaDiariaPanel";
import DetallesCondicionesModal from "views/admin/pacientes/components/DetallesCondicionesModal";
import ObjetivosPanel from "views/admin/pacientes/components/ObjetivosPanel";
import EstiloVidaPanel from "views/admin/pacientes/components/EstiloVidaPanel";
import { CATALOGO_MEDICAMENTOS } from "data/catalogoMedicamentos";

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const deepMerge = (base: any, incoming: any): any => {
  if (!incoming || typeof incoming !== "object") return base;
  const out: any = { ...base };
  Object.keys(incoming).forEach((key) => {
    const baseVal = base?.[key];
    const incomingVal = incoming[key];
    if (
      incomingVal &&
      typeof incomingVal === "object" &&
      !Array.isArray(incomingVal) &&
      baseVal &&
      typeof baseVal === "object" &&
      !Array.isArray(baseVal)
    ) {
      out[key] = deepMerge(baseVal, incomingVal);
    } else {
      out[key] = incomingVal;
    }
  });
  return out;
};

function getEditId(): string | null {
  return new URLSearchParams(window.location.search).get("editar");
}

/**
 * Separa los suplementos que estaban guardados junto a los medicamentos en el
 * campo único "medicamentos" (migración al crear campos independientes).
 * Es idempotente: si no hay suplementos mezclados, no cambia nada.
 */
function separarSuplementos(p: any): any {
  const texto = p?.medicamentos;
  if (!texto || typeof texto !== "string") return p;
  const items = texto.split(",").map((s: string) => s.trim()).filter(Boolean);
  const nombresSuplementos = new Set(
    CATALOGO_MEDICAMENTOS.filter((i) => i.tipo === "suplemento").map((i) =>
      i.nombre.trim().toLowerCase(),
    ),
  );
  const meds = items.filter((i) => !nombresSuplementos.has(i.toLowerCase()));
  const sups = items.filter((i) => nombresSuplementos.has(i.toLowerCase()));
  if (sups.length === 0) return p;
  const supExistentes = (p.suplementosTexto || "")
    .split(",")
    .map((s: string) => s.trim())
    .filter(Boolean);
  return {
    ...p,
    medicamentos: meds.join(", "),
    suplementosTexto: Array.from(new Set([...supExistentes, ...sups])).join(", "),
  };
}

/** Tipos de paciente que se calculan con la fecha de nacimiento. */
const POBLACION_AUTO: PoblacionObjetivo[] = [
  "bebe",
  "pediatrico",
  "adolescente",
  "adulto",
  "adulto_mayor",
];

/** Tipos de paciente que se eligen a mano. */
const POBLACION_MANUAL: PoblacionObjetivo[] = [
  "embarazo",
  "lactancia",
  "oncologico",
  "bariatrico",
  "ecnt",
  "digestivo",
  "tca",
  "hormonal_femenina",
  "deportista",
  "vegetariano_vegano",
  "alergias",
  "critico_hospitalizado",
];

/**
 * Asegura la estructura de los hábitos y que "Consumo de agua" venga marcado
 * por defecto: se marca cuando no se ha definido nada para ese hábito
 * (registro antiguo o sin tocar). Si el usuario lo desmarcó o ya hay datos
 * de consumo, se respeta lo guardado.
 */
function normalizarHabitos(p: any): any {
  if (!p) return p;
  const originales = p.habitos && typeof p.habitos === "object" ? p.habitos : {};
  const habitos: any = { ...originales };

  for (const clave of ["tabaco", "alcohol", "ejercicio", "agua"]) {
    const actual = habitos[clave] && typeof habitos[clave] === "object" ? habitos[clave] : {};
    const sinDatos = !actual.frecuencia && !actual.cantidad;
    const activo =
      typeof actual.activo === "boolean"
        ? clave === "agua" && actual.activo === false && sinDatos
          ? true
          : actual.activo
        : clave === "agua";
    habitos[clave] = { ...actual, activo, frecuencia: actual.frecuencia || "" };
  }

  return { ...p, habitos };
}

/** Valores de ámbito que se eligen a mano (los demás se deducen). */
const AMBITO_MANUAL: AmbitoAtencion[] = [
  "clinica_hospitalaria",
  "aps",
  "consulta_privada",
  "teleconsulta",
  "visita_domiciliaria",
  "casa_reposo",
  "institucion_educativa",
  "programa_comunitario",
  "hospital_dia",
];

/** Opciones del modal de Ámbito de atención. */
const AMBITO_OPCIONES: { value: string; label: string }[] = AMBITO_MANUAL.map(
  (a) => ({ value: a, label: AMBITO_ATENCION_LABELS[a] }),
);

/** Todos los ámbitos que conoce el sistema (los de fuera se consideran propios). */
const AMBITOS_CONOCIDOS: string[] = Object.keys(AMBITO_ATENCION_LABELS);

/**
 * Opciones del modal de Tipo de paciente (solo las manuales: las5 por edad
 * no se listan porque se calculan con la fecha de nacimiento).
 */
const POBLACION_OPCIONES: { value: string; label: string }[] =
  POBLACION_MANUAL.map((p) => ({
    value: p,
    label: POBLACION_OBJETIVO_LABELS[p],
  }));

/**
 * Completa los datos que ya se pueden deducir de otros campos del formulario:
 * - Tipo de paciente por la edad (fecha de nacimiento): <1 bebé, 1-11
 *   pediátrico, 12-19 adolescente, 20-59 adulto, 60 o más adulto mayor.
 *   El resto de tipos (embarazo, oncológico, TCA, deportista…) son manuales.
 * - Ámbito de atención: "clínica/hospitalaria" cuando hay situación clínica
 *   registrada (el resto se elige a mano).
 * - Migra "Nutrición deportiva" (ámbito) a "Deportista" (tipo de paciente).
 * Es idempotente: no cambia nada si no hay datos de los que deducir.
 */
function aplicarDerivados(p: any): any {
  if (!p) return p;
  const out = { ...p };

  const manualPob: string[] = (
    Array.isArray(out.poblacionObjetivo) ? out.poblacionObjetivo : []
  ).filter((x: string) => !POBLACION_AUTO.includes(x as PoblacionObjetivo));

  const ambitoPrevio: string[] = Array.isArray(out.ambitoAtencion)
    ? out.ambitoAtencion
    : [];
  // Migración: "Nutrición deportiva" (ámbito) pasa a "Deportista" (tipo de paciente).
  const deporteMovido = ambitoPrevio.includes("nutricion_deportiva");

  const edad = calcularEdad(out.fechaNacimiento);
  let autoPob: string[] = [];
  if (edad) {
    if (edad.anios < 1) autoPob = ["bebe"];
    else if (edad.anios < 12) autoPob = ["pediatrico"];
    else if (edad.anios < 20) autoPob = ["adolescente"];
    else if (edad.anios < 60) autoPob = ["adulto"];
    else autoPob = ["adulto_mayor"];
  }
  out.poblacionObjetivo = Array.from(
    new Set([...autoPob, ...manualPob, ...(deporteMovido ? ["deportista"] : [])]),
  );

  // Se conservan los ámbitos seleccionados y también los escritos a mano
  // (no listados); se descartan los que el sistema ya no ofrece.
  const manualAmbito: string[] = ambitoPrevio.filter(
    (a: string) =>
      AMBITO_MANUAL.includes(a as AmbitoAtencion) ||
      !AMBITOS_CONOCIDOS.includes(a),
  );
  const derivados: string[] = [];
  if (Array.isArray(out.situacionClinicaActual) && out.situacionClinicaActual.length > 0) {
    derivados.push("clinica_hospitalaria");
  }
  out.ambitoAtencion = Array.from(new Set([...manualAmbito, ...derivados]));
  return out;
}

// Componente simple para email con selector de dominio
const DOMINIOS_EMAIL = ["@gmail.com", "@hotmail.com", "@outlook.com", "@yahoo.com", "@icloud.com"];

const EmailField: React.FC<{ onChange: (value: string) => void }> = ({ onChange }) => {
  const [local, setLocal] = useState("");
  const [dom, setDom] = useState("@gmail.com");
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">E-mail</label>
      <div className="flex gap-1">
        <input
          placeholder="usuario"
          value={local}
          onChange={(e) => { setLocal(e.target.value); onChange(e.target.value + dom); }}
          className="flex-1 rounded-xl border border-gray-200 bg-white/0 px-3 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:text-white"
        />
        <select
          value={dom}
          onChange={(e) => { setDom(e.target.value); onChange(local + e.target.value); }}
          className="rounded-xl border border-gray-200 bg-white px-2 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
        >
          {DOMINIOS_EMAIL.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
    </div>
  );
};

const CONDICIONES_DEFAULT: CondicionesMedicas = {
  diabetes: false,
  resistenciaInsulina: false,
  hipertension: false,
  dislipidemia: false,
  artrosis: false,
  hipoHipertiroidismo: false,
  gastritis: false,
  sindromeMetabolico: false,
  reflujo: false,
  colitisUlceroas: false,
  enfermedadRenal: false,
  litiasisRenal: false,
  tca: false,
  somp: false,
  enfermedadHepatica: false,
  enfermedadCardiovascular: false,
  anemia: false,
  cancer: false,
  insuficienciaCardiaca: false,
  enfermedadesCronicasAvanzadas: false,
  otra: false,
  pendientePrecisar: false,
};

/** Motivos de consulta del selector principal. */
const MOTIVOS_CONSULTA: { value: string; label: string }[] = [
  { value: "Control o reducción de peso", label: "Control o reducción de peso" },
  { value: "Aumento de masa muscular", label: "Aumento de masa muscular" },
  { value: "Aumento de peso / recuperación nutricional", label: "Aumento de peso / recuperación nutricional" },
  { value: "Manejo de diabetes / glucemia", label: "Manejo de diabetes / glucemia" },
  { value: "Manejo de hipertensión", label: "Manejo de hipertensión" },
  { value: "Manejo de dislipidemia / colesterol", label: "Manejo de dislipidemia / colesterol" },
  { value: "Manejo de enfermedad renal", label: "Manejo de enfermedad renal" },
  { value: "Síntomas gastrointestinales", label: "Síntomas gastrointestinales" },
  { value: "Mejorar hábitos alimentarios", label: "Mejorar hábitos alimentarios" },
  { value: "Optimizar deporte / rendimiento", label: "Optimizar deporte / rendimiento" },
  { value: "Embarazo / lactancia", label: "Embarazo / lactancia" },
  { value: "Pediatría / crecimiento", label: "Pediatría / crecimiento" },
  { value: "Control pre-operatorio", label: "Control pre-operatorio" },
  { value: "Otro (especificar)", label: "Otro (especificar)" },
];

const PACIENTE_DEFAULT: PacienteHistoria = {
  id: 0,
  nombre: "",
  cedula: "",
  edad: "",
  sexo: "",
  telefono: "",
  email: "",
  ocupacion: "",
  motivoConsulta: "",
  motivoConsultaDetalle: "",
  comentariosExtra: "",
  antecedentesQuirurgicos: "",
  antecedentesMedicos: [],
  antecedentesFamiliares: [],
  fechaNacimiento: "",
  representante: "",
  tipoPaciente: "privado",
  convenio: "",
  entrenamientos: [],
  rutinaDiaria: {
    horaDespertar: "",
    horaDesayuno: "",
    horaAlmuerzo: "",
    horaMerienda: "",
    horaCena: "",
    horaDormir: "",
    actividades: "",
  },
  app: { ...CONDICIONES_DEFAULT },
  apf: { ...CONDICIONES_DEFAULT },
  condicionesActivas: {},
  detallesCondiciones: {},
  medicamentos: "",
  medicamentosRegistro: [],
  suplementos: [],
  alergias: "",
  intolerancias: "",
  preferencias: "",
  preferenciasAlimentos: [],
  aversiones: "",
  aversionesAlimentos: [],
  habitos: {
    tabaco: { activo: false, frecuencia: "" },
    alcohol: { activo: false, frecuencia: "" },
    ejercicio: { activo: false, frecuencia: "" },
    agua: { activo: true, frecuencia: "" },
  },
  objetivos: [],
  proximaConsulta: "",
  sintomas: { reflujo: false, cefalea: false },
  colorOrina: "",
  ansiedadAlimentaria: { activo: false, momentos: [], vecesSemana: 0 },
  calidadSueno: { horas: "", calidad: "" },
  hidratacion: { cantidad: "", unidad: "", tipoBebida: "", estimacionTotal: "" },
  detallesSintomas: "",
  escalaBristol: "",
  frecuenciaEvacuaciones: "",
  examenesBioquimicos: { disponibilidad: "no", examenes: [], historial: [] },
  valoracionNutricional: { evaluado: "no_evaluado", factores: {} },
  situacionClinicaActual: [],
  ambitoAtencion: [],
  poblacionObjetivo: [],
  camposPoblacion: {},
  fechaCreacion: "",
  horaCreacion: "",
  escalaBristolObs: "",
  antecedentesClinicos: { condiciones: [], otras: "" },
  situacionClinica: { situaciones: [], otras: "", valoraciones: [] },
  parametrosBioquimicos: [],
  evaluarProtVisceral: false,
  objetivoHbA1c: "",
};

const NFTMarketplace = () => {
  const navigate = useNavigate();
  const { id: paramId } = useParams<{ id?: string }>();
  const editandoId = paramId || getEditId() || null;
  const [paciente, setPaciente] = useState<PacienteHistoria>(PACIENTE_DEFAULT);
  const [guardadoSeccion, setGuardadoSeccion] = useState(false);
  const isDirty = paciente.nombre !== "" || paciente.cedula !== "";
  const confirm = useUnsavedChanges(isDirty, "Cambios sin guardar", "Tienes datos sin guardar en la historia clínica. Si sales ahora, perderás los cambios.");

  useEffect(() => {
    if (editandoId) {
      const raw = localStorage.getItem("historiasClinicas");
      if (raw) {
        const list = JSON.parse(raw);
        const found = list.find((h: any) => String(h.id) === String(editandoId));
        if (found) {
          const draftKey = `historiaClinicaDraft_${editandoId}`;
          const draftRaw = localStorage.getItem(draftKey);
          if (draftRaw) {
            try {
              const draft = JSON.parse(draftRaw);
              setPaciente(
                aplicarDerivados(
                  normalizarHabitos(
                    separarSuplementos(deepMerge(PACIENTE_DEFAULT, deepMerge(found, draft))),
                  ),
                ),
              );
            } catch {
              setPaciente(
                aplicarDerivados(
                  normalizarHabitos(separarSuplementos(deepMerge(PACIENTE_DEFAULT, found))),
                ),
              );
            }
          } else {
            setPaciente(
              aplicarDerivados(
                normalizarHabitos(separarSuplementos(deepMerge(PACIENTE_DEFAULT, found))),
              ),
            );
          }
        } else {
          alert("No se encontró la historia para editar.");
          navigate("/admin/historias");
        }
      }
    } else {
      const draftRaw = localStorage.getItem("historiaClinicaDraft_nuevo");
      if (draftRaw) {
        try {
          const draft = JSON.parse(draftRaw);
          setPaciente(
            aplicarDerivados(
              normalizarHabitos(separarSuplementos(deepMerge(PACIENTE_DEFAULT, draft))),
            ),
          );
        } catch {
          // ignore
        }
      }
    }
  }, [editandoId, navigate]);

  // Borrador de la historia clínica: se guarda mientras se escribe y,
  // sobre todo, al salir de la pestaña. Antes el cleanup solo cancelaba el
  // temporizador, así que si se salía antes de 1,5 s se perdía lo escrito.
  useEffect(() => {
    if (!isDirty) return;
    const draftKey = editandoId
      ? `historiaClinicaDraft_${editandoId}`
      : "historiaClinicaDraft_nuevo";
    const guardarBorrador = () => {
      try {
        localStorage.setItem(draftKey, JSON.stringify(paciente));
      } catch (error) {
        console.error("No se pudo guardar el borrador de la historia:", error);
      }
    };
    const timeout = setTimeout(guardarBorrador, 1500);
    return () => {
      clearTimeout(timeout);
      guardarBorrador(); // al desmontar (cambio de pestaña) se escribe igual
    };
  }, [paciente, editandoId, isDirty]);

  const handleInputChange = (field: string, value: string) => {
    setPaciente((prev) => ({ ...prev, [field]: value }));
  };

  const handleCheckboxChange = (
    section: "app" | "apf" | "condicionesActivas",
    field: string,
    checked: boolean,
  ) => {
    setPaciente((prev) => {
      if (section === "condicionesActivas") {
        return {
          ...prev,
          condicionesActivas: { ...prev.condicionesActivas, [field]: checked },
        };
      }
      const sectionData = section === "app" ? prev.app : prev.apf;
      return {
        ...prev,
        [section]: { ...sectionData, [field]: checked },
      };
    });
  };

  const handleHabitoChange = (
    habito: keyof Habitos,
    field: "activo" | "frecuencia" | "cantidad" | "unidad",
    value: string | boolean,
  ) => {
    setPaciente((prev) => ({
      ...prev,
      habitos: {
        ...prev.habitos,
        [habito]: { ...prev.habitos[habito], [field]: value },
      },
    }));
  };

  const handlePreferenciasAlimentosChange = (preferenciasAlimentos: string[]) => {
    setPaciente((prev) => ({ ...prev, preferenciasAlimentos }));
  };

  const handleAversionesAlimentosChange = (aversionesAlimentos: string[]) => {
    setPaciente((prev) => ({ ...prev, aversionesAlimentos }));
  };

  const handleSituacionClinicaChange = (situacionClinicaActual: any[]) => {
    setPaciente((prev) => aplicarDerivados({ ...prev, situacionClinicaActual }));
  };

  const handleAntecedentesMedicosChange = (antecedentesMedicos: any[]) => {
    setPaciente((prev) => ({ ...prev, antecedentesMedicos }));
  };

  const handleAntecedentesFamiliaresChange = (antecedentesFamiliares: any[]) => {
    setPaciente((prev) => ({ ...prev, antecedentesFamiliares }));
  };

  const handleMedicamentosChange = (medicamentosRegistro: any[]) => {
    setPaciente((prev) => ({ ...prev, medicamentosRegistro }));
  };

  const handleSuplementosChange = (suplementos: any[]) => {
    setPaciente((prev) => ({ ...prev, suplementos }));
  };

  const handleHidratacionChange = (campo: keyof Hidratacion, valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      hidratacion: { ...(prev.hidratacion || { cantidad: "", unidad: "", tipoBebida: "", estimacionTotal: "" }), [campo]: valor },
    }));
  };

  function esErrorDeEspacio(error: unknown): boolean {
    const nombre = error instanceof DOMException ? error.name : "";
    return nombre === "QuotaExceededError" || /quota|storage|espacio/i.test(String(error || ""));
  }

  /**
   * Guarda la historia clínica SIN salir de la página.
   * Botón dedicado de la sección de preferencias/aversiones (pedido por la
   * nutricionista): permite persistir sin tener que bajar hasta el final.
   */
  const guardarSeccion = async () => {
    try {
      if (editandoId) {
        const historias = JSON.parse(
          localStorage.getItem("historiasClinicas") || "[]",
        );
        const idx = Array.isArray(historias)
          ? historias.findIndex((h: any) => String(h.id) === String(editandoId))
          : -1;
        if (idx < 0) {
          alert("No se encontró la historia para guardar.");
          return;
        }
        historias[idx] = {
          ...historias[idx],
          ...paciente,
          // El historial de consultas vive solo en el registro guardado.
          historialConsultas: historias[idx].historialConsultas,
          id: Number(editandoId),
          fechaModificacion: new Date().toLocaleDateString(),
          horaModificacion: new Date().toLocaleTimeString(),
        };
        localStorage.setItem("historiasClinicas", JSON.stringify(historias));
        try {
          await vaciarPendientesAsync();
        } catch (error) {
          console.error("No se pudo sincronizar con el escritorio:", error);
        }
      } else {
        // Historía nueva: todavía no existe el registro, se conserva el borrador.
        localStorage.setItem("historiaClinicaDraft_nuevo", JSON.stringify(paciente));
      }
      setGuardadoSeccion(true);
      window.setTimeout(() => setGuardadoSeccion(false), 2500);
    } catch (error) {
      console.error("No se pudo guardar la sección:", error);
      alert("No se pudo guardar la historia clínica.");
    }
  };

  const guardarHistoria = async () => {
    try {
      const faltantes: string[] = [];
      if (!paciente.nombre.trim()) faltantes.push("Nombre");
      if (!paciente.cedula.trim()) faltantes.push("Cédula");
      if (!paciente.fechaNacimiento) faltantes.push("Fecha de nacimiento");
      if (!paciente.sexo) faltantes.push("Sexo");
      if (faltantes.length > 0) {
        alert(`Por favor complete los datos mínimos requeridos para guardar:\n${faltantes.join("\n")}`);
        return;
      }

      const historiasGuardadas = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");

      const snapshot: PacienteHistoria = { ...paciente, historialConsultas: undefined };
      const entradaHistorial = {
        id: generarId(),
        fecha: new Date().toLocaleDateString(),
        hora: new Date().toLocaleTimeString(),
        paciente: snapshot,
      };
      const historialConsultas = [...(paciente.historialConsultas || []), entradaHistorial];

      if (editandoId) {
        const idx = historiasGuardadas.findIndex(
          (h: any) => String(h.id) === String(editandoId),
        );
        if (idx >= 0) {
          historiasGuardadas[idx] = {
            ...historiasGuardadas[idx],
            ...paciente,
            historialConsultas,
            id: Number(editandoId),
            fechaModificacion: new Date().toLocaleDateString(),
            horaModificacion: new Date().toLocaleTimeString(),
          };
          localStorage.setItem("historiasClinicas", JSON.stringify(historiasGuardadas));
          localStorage.removeItem(`historiaClinicaDraft_${editandoId}`);
          try {
            confirm.skipOnce();
          } catch (error) {
            console.error("No se pudo desactivar la protección de salida:", error);
          }
          try {
            await vaciarPendientesAsync();
          } catch (error) {
            console.error("No se pudo sincronizar la actualización con el escritorio:", error);
          }
          alert("Historia clínica actualizada!");
          navigate(`/admin/paciente/${editandoId}`);
          return;
        }
      }

      // Crear nueva historia
      const nuevaHistoria = {
        ...paciente,
        id: Date.now(),
        fechaCreacion: new Date().toLocaleDateString(),
        horaCreacion: new Date().toLocaleTimeString(),
      };

      historiasGuardadas.push(nuevaHistoria);
      localStorage.setItem("historiasClinicas", JSON.stringify(historiasGuardadas));
      localStorage.removeItem("historiaClinicaDraft_nuevo");

      try {
        confirm.skipOnce();
      } catch (error) {
        console.error("No se pudo desactivar la protección de salida:", error);
      }
      try {
        await vaciarPendientesAsync();
      } catch (error) {
        console.error("No se pudo sincronizar la nueva historia con el escritorio:", error);
      }

      alert("Historia clínica guardada exitosamente!");
      navigate(`/admin/paciente/antropometria/nuevo/${nuevaHistoria.id}`);

      // Limpiar formulario después de guardar
      setPaciente(PACIENTE_DEFAULT);
    } catch (error) {
      console.error("Error al guardar la historia clínica:", error);
      alert(
        esErrorDeEspacio(error)
          ? "No hay suficiente espacio para guardar todos los pacientes en el almacenamiento local. Exporte un respaldo y libere espacio antes de continuar."
          : "No se pudo guardar la historia clínica. Revise los datos e inténtelo nuevamente.",
      );
    }
  };

  /** Guarda al instante la Valoración Nutricional en la historia clínica
   *  (botón dedicado de la tarjeta, pedido por la nutricionista). */
  const guardarValoracionNutricional = (): boolean => {
    if (!editandoId) {
      alert(
        "Primero guarda la historia clínica con el botón principal para poder persistir la valoración."
      );
      return false;
    }
    try {
      const historias = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");
      const idx = Array.isArray(historias)
        ? historias.findIndex((h: any) => String(h.id) === String(editandoId))
        : -1;
      if (idx < 0) {
        alert("No se encontró la historia para guardar.");
        return false;
      }
      historias[idx] = {
        ...historias[idx],
        ...paciente,
        // El historial de consultas vive solo en el registro guardado.
        historialConsultas: historias[idx].historialConsultas,
        id: Number(editandoId),
        fechaModificacion: new Date().toLocaleDateString(),
        horaModificacion: new Date().toLocaleTimeString(),
      };
      localStorage.setItem("historiasClinicas", JSON.stringify(historias));
      // El shim de persistencia refleja el cambio en los archivos del escritorio.
      void vaciarPendientesAsync().catch(() => undefined);
      return true;
    } catch (error) {
      console.error("Error al guardar la valoración nutricional:", error);
      alert("No se pudo guardar la valoración nutricional.");
      return false;
    }
  };

  const handleObjetivosChange = (objetivos: Objetivo[]) => {
    setPaciente((prev) => ({ ...prev, objetivos }));
  };

  const condicionesMedicas = [
    { key: "diabetes", label: "Diabetes" },
    { key: "resistenciaInsulina", label: "Resistencia a la insulina" },
    { key: "hipertension", label: "Hipertensión" },
    { key: "dislipidemia", label: "Dislipidemia" },
    { key: "artrosis", label: "Artrosis" },
    { key: "hipoHipertiroidismo", label: "Hipo/hipertiroidismo" },
    { key: "gastritis", label: "Gastritis" },
    { key: "sindromeMetabolico", label: "Síndrome metabólico" },
    { key: "reflujo", label: "Reflujo" },
    { key: "colitisUlceroas", label: "Colitis ulcerosa" },
    { key: "enfermedadRenal", label: "Enfermedad renal" },
    { key: "litiasisRenal", label: "Litiasis renal" },
    { key: "tca", label: "TCA" },
    { key: "somp", label: "Síndrome Ovárico Metabólico Poliendocrino (SOMP)" },
  ];

  const handleAnsiedadChange = (field: string, value: any) => {
    setPaciente((prev) => ({
      ...prev,
      ansiedadAlimentaria: { ...(prev.ansiedadAlimentaria ?? { activo: false, momentos: [], vecesSemana: 0 }), [field]: value },
    }));
  };

  const agregarMomentoAnsiedad = () => {
    setPaciente((prev) => ({
      ...prev,
      ansiedadAlimentaria: { ...(prev.ansiedadAlimentaria ?? { activo: false, momentos: [], vecesSemana: 0 }), momentos: [...(prev.ansiedadAlimentaria?.momentos ?? []), ""] },
    }));
  };

  const actualizarMomentoAnsiedad = (index: number, valor: string) => {
    setPaciente((prev) => {
      const momentos = [...(prev.ansiedadAlimentaria?.momentos ?? [])];
      momentos[index] = valor;
      return { ...prev, ansiedadAlimentaria: { ...(prev.ansiedadAlimentaria ?? { activo: false, momentos: [], vecesSemana: 0 }), momentos } };
    });
  };

  const eliminarMomentoAnsiedad = (index: number) => {
    setPaciente((prev) => ({
      ...prev,
      ansiedadAlimentaria: { ...(prev.ansiedadAlimentaria ?? { activo: false, momentos: [], vecesSemana: 0 }), momentos: (prev.ansiedadAlimentaria?.momentos ?? []).filter((_, i) => i !== index) },
    }));
  };

  const handleSuenoChange = (field: string, value: any) => {
    setPaciente((prev) => ({
      ...prev,
      calidadSueno: { ...(prev.calidadSueno ?? { horas: "", calidad: "" }), [field]: value },
    }));
  };

  useEffect(() => {
    setPaciente((prev) => {
      let base = prev;
      const calculada = edadAnios({ fechaNacimiento: prev.fechaNacimiento });
      if (calculada > 0 && String(calculada) !== prev.edad) {
        base = { ...prev, edad: String(calculada) };
      }
      const siguiente = aplicarDerivados(base);
      // Evita re-renders en cadena cuando nada cambió de verdad.
      return JSON.stringify(siguiente) === JSON.stringify(base) ? base : siguiente;
    });
  }, [paciente.fechaNacimiento, paciente.edad]);

  const objetivosSugeridos = (): string[] => {
    const sugerencias: string[] = [];
    const condiciones = Object.entries(paciente.condicionesActivas || {})
      .filter(([_, v]) => v)
      .map(([k]) => k);
    if (condiciones.includes("diabetes") || condiciones.includes("resistenciaInsulina")) {
      sugerencias.push("Manejo de glucemia con distribución de carbohidratos y monitoreo");
    }
    if (condiciones.includes("hipertension")) {
      sugerencias.push("Reducir sodio y mantener adecuado aporte de potasio/magnesio");
    }
    if (condiciones.includes("dislipidemia")) {
      sugerencias.push("Ajustar perfil lipídico mediante grasas saludables y fibra");
    }
    if (condiciones.includes("enfermedadRenal")) {
      sugerencias.push("Individualizar proteína, sodio, potasio y fósforo según función renal");
    }
    if (condiciones.includes("gastritis") || condiciones.includes("reflujo")) {
      sugerencias.push("Evitar irritantes gastrointestinales y ajustar horarios de comidas");
    }
    if (paciente.medicamentosRegistro?.some((m) => m.principioActivo.toLowerCase().includes("metformina"))) {
      sugerencias.push("Monitorear vitamina B12 por uso crónico de metformina");
    }
    if (paciente.medicamentosRegistro?.some((m) => m.principioActivo.toLowerCase().includes("warfarina"))) {
      sugerencias.push("Mantener ingesta estable de vitamina K");
    }
    if (paciente.medicamentosRegistro?.some((m) => m.principioActivo.toLowerCase().includes("atorvastatina"))) {
      sugerencias.push("Evitar toronja/pomelo por interacción con estatina");
    }
    if (paciente.suplementos && paciente.suplementos.length > 0) {
      sugerencias.push("Revisar adherencia, dosis y justificación de suplementos");
    }
    if (Object.values(paciente.valoracionNutricional?.factores || {}).some((f) => f?.activo)) {
      sugerencias.push("Intervenir factores de riesgo nutricional identificados");
    }
    if ((paciente.entrenamientos || []).length > 0) {
      sugerencias.push("Alinear plan alimentario con cargas de entrenamiento");
    }
    return sugerencias;
  };

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-2xl md:text-3xl font-bold text-brand-700 text-center">
          {editandoId ? "EDITAR HISTORIA CLÍNICA" : "HISTORIA CLÍNICA NUTRICIONAL"}
        </h2>
        <p className="text-sm text-gray-500">Camila Espinoza - Nutrición y Dietética</p>
      </div>

      <div id="seccion-datos" style={{ scrollMarginTop: "7rem" }} />
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-xl">👤</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Datos del Paciente</h3>
            <p className="text-xs text-gray-500">Información personal y de contacto</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <InputField id="nombre" label="Nombre*" extra="" placeholder="Nombre completo" variant="default" value={paciente.nombre} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("nombre", e.target.value)} />
          <InputField id="cedula" label="Cédula*" extra="" placeholder="Número de cédula" variant="default" value={paciente.cedula} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("cedula", e.target.value)} />
          <InputField id="fechaNacimiento" label="Fecha de nacimiento" extra="" placeholder="YYYY-MM-DD" variant="default" type="date" value={paciente.fechaNacimiento} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("fechaNacimiento", e.target.value)} />
          <div>
            <label className="text-sm text-navy-700 dark:text-white ml-3 font-bold">
              Edad calculada
            </label>
            <div className="mt-2 flex h-12 w-full items-center rounded-xl border border-gray-200 bg-white/0 p-3 text-sm text-navy-700 outline-none dark:!border-white/10 dark:text-white">
              {edadParaPaciente(paciente)}
              {!paciente.fechaNacimiento && (
                <span className="ml-2 text-xs text-gray-400">
                  (Ingrese fecha de nacimiento)
                </span>
              )}
            </div>
            <input
              type="hidden"
              value={paciente.edad}
              onChange={(e) => handleInputChange("edad", e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Sexo</label>
            <div className="flex gap-2">
              {[
                { value: "masculino", label: "Masculino" },
                { value: "femenino", label: "Femenino" },
              ].map((op) => (
                <button
                  key={op.value}
                  type="button"
                  onClick={() => handleInputChange("sexo", paciente.sexo === op.value ? "" : op.value)}
                  className={`rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                    paciente.sexo === op.value
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>
          </div>
          {edadAnios(paciente) > 0 && edadAnios(paciente) < 20 && (
            <InputField id="representante" label="Nombre del representante" extra="" placeholder="Nombre del representante o tutor" variant="default" value={paciente.representante || ""} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("representante", e.target.value)} />
          )}
          <InputField id="telefono" label="Teléfono*" extra="" placeholder="Número de teléfono" variant="default" value={paciente.telefono} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("telefono", e.target.value)} />
          <EmailField onChange={(value: string) => handleInputChange("email", value)} />
          <ModalSelect
            id="ocupacion"
            label="Ocupación*"
            extra=""
            placeholder="Seleccione ocupación"
            value={paciente.ocupacion}
            onChange={(value) => handleInputChange("ocupacion", value)}
            allowOther={true}
            options={[
              { value: "Médico", label: "Médico" },
              { value: "Enfermero/a", label: "Enfermero/a" },
              { value: "Dentista", label: "Dentista" },
              { value: "Farmacéutico", label: "Farmacéutico" },
              { value: "Fisioterapeuta", label: "Fisioterapeuta" },
              { value: "Nutricionista", label: "Nutricionista" },
              { value: "Psicólogo", label: "Psicólogo" },
              { value: "Ingeniero", label: "Ingeniero" },
              { value: "Arquitecto", label: "Arquitecto" },
              { value: "Abogado", label: "Abogado" },
              { value: "Contador", label: "Contador" },
              { value: "Administrador", label: "Administrador" },
              { value: "Docente/Profesor", label: "Docente/Profesor" },
              { value: "Estudiante", label: "Estudiante" },
              { value: "Comerciante", label: "Comerciante" },
              { value: "Vendedor", label: "Vendedor" },
              { value: "Cajero", label: "Cajero" },
              { value: "Secretario/a", label: "Secretario/a" },
              { value: "Recepcionista", label: "Recepcionista" },
              { value: "Asistente administrativo", label: "Asistente administrativo" },
              { value: "Operario de fábrica", label: "Operario de fábrica" },
              { value: "Albañil", label: "Albañil" },
              { value: "Electricista", label: "Electricista" },
              { value: "Plomero", label: "Plomero" },
              { value: "Carpintero", label: "Carpintero" },
              { value: "Mecánico", label: "Mecánico" },
              { value: "Chofer/Conductor", label: "Chofer/Conductor" },
              { value: "Taxista", label: "Taxista" },
              { value: "Mesero/Camarero", label: "Mesero/Camarero" },
              { value: "Cocinero/Chef", label: "Cocinero/Chef" },
              { value: "Bartender", label: "Bartender" },
              { value: "Policía", label: "Policía" },
              { value: "Militar", label: "Militar" },
              { value: "Bombero", label: "Bombero" },
              { value: "Seguridad/Guardia", label: "Seguridad/Guardia" },
              { value: "Ama de casa", label: "Ama de casa" },
              { value: "Niñera/Cuidador", label: "Niñera/Cuidador" },
              { value: "Jardinero", label: "Jardinero" },
              { value: "Empleada doméstica", label: "Empleada doméstica" },
              { value: "Peluquero/Estilista", label: "Peluquero/Estilista" },
              { value: "Maquillista", label: "Maquillista" },
              { value: "Manicurista", label: "Manicurista" },
              { value: "Entrenador personal", label: "Entrenador personal" },
              { value: "Atleta/Deportista", label: "Atleta/Deportista" },
              { value: "Artista/Músico", label: "Artista/Músico" },
              { value: "Actor/Actriz", label: "Actor/Actriz" },
              { value: "Diseñador gráfico", label: "Diseñador gráfico" },
              { value: "Fotógrafo", label: "Fotógrafo" },
              { value: "Periodista", label: "Periodista" },
              { value: "Escritor", label: "Escritor" },
              { value: "Programador/Desarrollador", label: "Programador/Desarrollador" },
              { value: "Diseñador web", label: "Diseñador web" },
              { value: "Community manager", label: "Community manager" },
              { value: "Consultor", label: "Consultor" },
              { value: "Empresario/CEO", label: "Empresario/CEO" },
              { value: "Gerente/Director", label: "Gerente/Director" },
              { value: "Jubilado/Pensionado", label: "Jubilado/Pensionado" },
              { value: "Desempleado/Buscando empleo", label: "Desempleado/Buscando empleo" },
              { value: "Freelance/Autónomo", label: "Freelance/Autónomo" },
            ]}
          />
        </div>
      </Card>

      

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-xl">💬</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Motivo de Consulta</h3>
            <p className="text-xs text-gray-500">¿Por qué acude el paciente?</p>
          </div>
        </div>
        <ModalSelect
          id="motivoConsulta"
          label="Seleccione el motivo principal"
          extra=""
          placeholder="Motivo de consulta"
          value={paciente.motivoConsulta}
          onChange={(value: string) => handleInputChange("motivoConsulta", value === "Otro (especificar)" ? "" : value)}
          allowOther={true}
          multiple={false}
          options={MOTIVOS_CONSULTA}
        />
        {/* Cuadro de texto siempre visible para describir el motivo con sus
            propias palabras (se guarda en motivoConsultaDetalle). */}
        <label className="mt-3 mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500">
          Describa el motivo
        </label>
        <textarea
          placeholder="Describa el motivo por el cual el paciente acude a la consulta..."
          value={
            paciente.motivoConsultaDetalle ||
            (paciente.motivoConsulta &&
            !MOTIVOS_CONSULTA.some((o) => o.value === paciente.motivoConsulta)
              ? paciente.motivoConsulta
              : "")
          }
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            handleInputChange("motivoConsultaDetalle", e.target.value)
          }
          rows={3}
          className="w-full resize-none rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white"
        />
      </Card>

      {/* [OCULTO] Campo duplicado: los antecedentes se registran en "Antecedentes médicos y quirúrgicos" de abajo.
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-xl">🏥</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Antecedentes Médicos y Quirúrgicos</h3>
            <p className="text-xs text-gray-500">Eventos médicos relevantes</p>
          </div>
        </div>
        <p className="mb-3 text-xs text-gray-500">
          Registre operaciones, accidentes, hospitalizaciones, fracturas u otros eventos médicos
          relevantes. Esta información influye directamente en el contexto nutricional.
        </p>
        <textarea
          placeholder="Ej: Cirugía de rodilla derecha (2022), fractura de muñeca (2018), hospitalización por neumonía (2020)..."
          value={paciente.antecedentesQuirurgicos}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            handleInputChange("antecedentesQuirurgicos", e.target.value)
          }
          rows={4}
          className="flex w-full rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {["Cirugía", "Accidente", "Fractura", "Hospitalización", "Enfermedad crónica", "Otro"].map(
            (s) => (
              <span
                key={s}
                className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 dark:bg-red-500/10 dark:text-red-300"
              >
                {s}
              </span>
            ),
          )}
        </div>

      </Card>
      */}

      {/* Ambito de Atencion */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-xl">🏥</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Ambito de Atencion</h3>
            <p className="text-xs text-gray-500">Contexto de atencion y tipo de paciente</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <ModalSelect
              id="ambito-atencion"
              label="Ámbito de atención:"
              value={(paciente.ambitoAtencion || []).join(", ")}
              onChange={(v) =>
                setPaciente((prev) =>
                  aplicarDerivados({
                    ...prev,
                    ambitoAtencion: (v ? v.split(", ") : []) as AmbitoAtencion[],
                  }),
                )
              }
              options={AMBITO_OPCIONES}
              multiple
              allowOther
              otherPlaceholder="Especificar ámbito no listado..."
              placeholder="Seleccionar ámbito de atención..."
            />
          </div>
          <div>
            <ModalSelect
              id="tipo-paciente"
              label="Tipo de paciente:"
              value={(paciente.poblacionObjetivo || [])
                .filter((p) => !POBLACION_AUTO.includes(p))
                .join(", ")}
              onChange={(v) =>
                setPaciente((prev) =>
                  aplicarDerivados({
                    ...prev,
                    poblacionObjetivo: (v ? v.split(", ") : []) as PoblacionObjetivo[],
                  }),
                )
              }
              options={POBLACION_OPCIONES}
              multiple
              allowOther
              otherPlaceholder="Especificar tipo de paciente no listado..."
              placeholder="Seleccionar tipo de paciente..."
            />
            {/* Etiquetas "calculado por edad" ocultas a pedido.
            {POBLACION_AUTO.filter((p) =>
              (paciente.poblacionObjetivo || []).includes(p),
            ).map((p) => (
              <span
                key={p}
                className="ml-3 mt-3 inline-block rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700"
                title="Calculado con la fecha de nacimiento"
              >
                {POBLACION_OBJETIVO_LABELS[p]} (calculado por edad)
              </span>
            ))}
            */}
          </div>
        </div>
      </Card>

      {/* Situacion Clinica Actual */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-100 text-xl">🚨</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Situacion Clinica Actual</h3>
            <p className="text-xs text-gray-500">Estado clinico en el momento</p>
          </div>
        </div>
        <SituacionClinicaPanel
          value={paciente.situacionClinicaActual || []}
          onChange={handleSituacionClinicaChange}
        />
      </Card>

      <div id="seccion-antecedentes" style={{ scrollMarginTop: "7rem" }} />

      {/* Antecedentes Medicos Estructurados */}
      <Card extra="w-full p-4">
        <AntecedentesMedicos
          value={paciente.antecedentesMedicos || []}
          onChange={handleAntecedentesMedicosChange}
        />
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card extra="w-full p-4">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-sm">📋</span>
            <div>
              <h3 className="text-lg font-bold text-brand-700">Antecedentes Patológicos Personales</h3>
              <p className="text-xs text-gray-500">Condiciones diagnosticadas</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {condicionesMedicas.map((cond) => (
              <label key={cond.key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={paciente.app[cond.key as keyof typeof paciente.app]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleCheckboxChange("app", cond.key, e.target.checked)} />
                <span className="text-sm text-navy-700">{cond.label}</span>
              </label>
            ))}
          </div>
          {condicionesMedicas.some((cond) => paciente.app[cond.key as keyof typeof paciente.app]) && (
            <div className="mt-4">
              <DetallesCondicionesModal
                condiciones={condicionesMedicas
                  .filter((cond) => paciente.app[cond.key as keyof typeof paciente.app])
                  .map((cond) => ({ key: cond.key as CondicionMedicaKey, label: cond.label }))}
                detalles={paciente.detallesCondiciones}
                onChange={(detalles) => setPaciente((prev) => ({ ...prev, detallesCondiciones: detalles }))}
              />
            </div>
          )}
        </Card>

        <Card extra="w-full p-4">
          <div className="mb-4 flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-sm">👨‍👩‍👧</span>
            <div>
              <h3 className="text-lg font-bold text-brand-700">Antecedentes Familiares</h3>
              <p className="text-xs text-gray-500">Condiciones en la familia</p>
            </div>
          </div>
          <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
            <AntecedentesFamiliares
              value={paciente.antecedentesFamiliares || []}
              onChange={handleAntecedentesFamiliaresChange}
            />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {condicionesMedicas.map((cond) => (
              <label key={cond.key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={paciente.apf[cond.key as keyof typeof paciente.apf]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleCheckboxChange("apf", cond.key, e.target.checked)} />
                <span className="text-sm text-navy-700">{cond.label}</span>
              </label>
            ))}
          </div>
          
        </Card>
      </div>

      {/* "Condiciones Activas" comentado: duplica el campo de patologías
      (Antecedentes Patológicos Personales). Los datos siguen en
      paciente.condicionesActivas y se siguen usando en el PDF y el plan.
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-100 text-sm">✅</span>
          <div>
            <h3 className="text-lg font-bold text-brand-700">Condiciones Activas</h3>
            <p className="text-xs text-gray-500">Patologías vigentes en esta consulta</p>
          </div>
        </div>
        <p className="mb-3 text-xs text-gray-500">
          Seleccione las condiciones que están activas en esta consulta. Esto no duplica el diagnóstico original registrado en antecedentes.
        </p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {condicionesMedicas.map((cond) => (
            <label key={`activa-${cond.key}`} className="flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={!!paciente.condicionesActivas?.[cond.key as CondicionMedicaKey]}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  handleCheckboxChange("condicionesActivas", cond.key, e.target.checked)
                }
              />
              <span className="text-sm text-navy-700">{cond.label}</span>
            </label>
          ))}
        </div>
        {condicionesMedicas.some((cond) => paciente.condicionesActivas?.[cond.key as CondicionMedicaKey]) && (
          <div className="mt-4">
            <DetallesCondicionesModal
              condiciones={condicionesMedicas
                .filter((cond) => paciente.condicionesActivas?.[cond.key as CondicionMedicaKey])
                .map((cond) => ({ key: cond.key as CondicionMedicaKey, label: cond.label }))}
              detalles={paciente.detallesCondiciones}
              onChange={(detalles) => setPaciente((prev) => ({ ...prev, detallesCondiciones: detalles }))}
            />
          </div>
        )}
      </Card>
      */}

      {/* Medicamentos Estructurados y Suplementos (comentado: se usa el campo "Medicamentos y suplementos" más abajo) */}
      {/*
      <Card extra="w-full p-4">
        <RegistroMedicamentos
          value={paciente.medicamentosRegistro || []}
          onChange={handleMedicamentosChange}
          label="Medicamentos"
        />
      </Card>

      <Card extra="w-full p-4">
        <RegistroSuplementos
          value={paciente.suplementos || []}
          onChange={handleSuplementosChange}
          label="Suplementos"
        />
      </Card>
      */}

      <Card extra="w-full p-4">
        <div className="grid grid-cols-1 gap-4">
          <ModalSelectMedicamentos
            id="medicamentos"
            label="Medicamentos:"
            value={paciente.medicamentos}
            onChange={(value: string) => handleInputChange("medicamentos", value)}
            filtroTipo="medicamento"
            registros={paciente.medicamentosRegistro || []}
            onRegistrosChange={handleMedicamentosChange}
          />
          <ModalSelectMedicamentos
            id="suplementos"
            label="Suplementos:"
            value={paciente.suplementosTexto || ""}
            onChange={(value: string) => handleInputChange("suplementosTexto", value)}
            filtroTipo="suplemento"
          />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <ModalSelect
              id="alergias"
              label="Alergias:"
              extra=""
              placeholder="Seleccione alergias"
              value={paciente.alergias}
              onChange={(value: string) => handleInputChange("alergias", value)}
              allowOther={true}
              multiple={true}
              options={[
                { value: "Ninguna", label: "Ninguna" },
                { value: "Mariscos", label: "Mariscos" },
                { value: "Pescado", label: "Pescado" },
                { value: "Maní/Cacahuate", label: "Maní/Cacahuate" },
                { value: "Frutos secos", label: "Frutos secos (nueces, almendras, etc.)" },
                { value: "Lactosa", label: "Lactosa" },
                { value: "Gluten", label: "Gluten" },
                { value: "Huevo", label: "Huevo" },
                { value: "Soja", label: "Soja" },
                { value: "Trigo", label: "Trigo" },
                { value: "Sésamo", label: "Sésamo" },
                { value: "Mostaza", label: "Mostaza" },
                { value: "Apio", label: "Apio" },
                { value: "Sulfitos", label: "Sulfitos" },
                { value: "Lupino", label: "Lupino" },
                { value: "Moluscos", label: "Moluscos" },
                { value: "Kiwi", label: "Kiwi" },
                { value: "Fresa", label: "Fresa" },
                { value: "Cítricos", label: "Cítricos" },
                { value: "Chocolate", label: "Chocolate" },
                { value: "Colorantes", label: "Colorantes alimentarios" },
                { value: "Conservantes", label: "Conservantes" },
                { value: "Penicilina", label: "Penicilina" },
                { value: "Ácaros", label: "Ácaros" },
                { value: "Polen", label: "Polen" },
                { value: "Pelos de mascota", label: "Pelos de mascota" },
                { value: "Picadura de insectos", label: "Picadura de insectos" },
                { value: "Látex", label: "Látex" },
              ]}
            />
            <ModalSelect
              id="intolerancias"
              label="Intolerancias:"
              extra=""
              placeholder="Seleccione intolerancias"
              value={paciente.intolerancias}
              onChange={(value: string) => handleInputChange("intolerancias", value)}
              allowOther={true}
              multiple={true}
              options={[
                { value: "Ninguna", label: "Ninguna" },
                { value: "Lactosa", label: "Lactosa" },
                { value: "Gluten", label: "Gluten (No celiaquía)" },
                { value: "Fructosa", label: "Fructosa" },
                { value: "Sorbitol", label: "Sorbitol" },
                { value: "Xilitol", label: "Xilitol" },
                { value: "Histamina", label: "Histamina" },
                { value: "Alimentos fermentables (FODMAPs)", label: "Alimentos fermentables (FODMAPs)" },
                { value: "Grasas", label: "Grasas" },
                { value: "Alcohol", label: "Alcohol" },
                { value: "Cafeína", label: "Cafeína" },
                { value: "Alimentos picantes", label: "Alimentos picantes" },
                { value: "Alimentos ácidos", label: "Alimentos ácidos" },
              ]}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <SelectorAlimentosMaestra
              label="Preferencias alimentarias"
              value={paciente.preferenciasAlimentos || []}
              onChange={handlePreferenciasAlimentosChange}
            />
            <SelectorAlimentosMaestra
              label="Aversiones alimentarias"
              value={paciente.aversionesAlimentos || []}
              onChange={handleAversionesAlimentosChange}
              advertencias={paciente.preferenciasAlimentos || []}
            />
          </div>

          {/* Guardado dedicado de esta sección (pedido por la nutricionista) */}
          <div className="flex items-center justify-end gap-3 pt-2">
            {guardadoSeccion && (
              <span className="text-xs font-bold text-green-600">✓ Guardado</span>
            )}
            <button
              type="button"
              onClick={guardarSeccion}
              className="rounded-xl bg-brand-500 px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-600"
            >
              Guardar preferencias y aversiones
            </button>
          </div>
        </div>
      </Card>

      <div id="seccion-rutina" style={{ scrollMarginTop: "7rem" }} />
      {/* Rutina Diaria */}
      <Card extra="w-full p-4">
        <RutinaDiariaPanel
          value={paciente.rutinaDiaria}
          onChange={(rutina) => setPaciente((prev) => ({ ...prev, rutinaDiaria: rutina }))}
        />
      </Card>

      {/* Entrenamientos */}
      <Card extra="w-full p-4">
        <EntrenamientosPanel
          value={paciente.entrenamientos}
          onChange={(entrenamientos) => setPaciente((prev) => ({ ...prev, entrenamientos }))}
        />
      </Card>

      {/* Convenio (antes "Tipo de Paciente") */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-xl">💳</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Convenio</h3>
            <p className="text-xs text-gray-500">Esquema de cobertura del paciente</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-4">
          {[
            { value: "sitssa", label: "SITSSA" },
            { value: "privado", label: "Privado" },
          ].map((op) => (
            <button
              key={op.value}
              type="button"
              onClick={() => setPaciente((prev) => aplicarDerivados({ ...prev, tipoPaciente: op.value as "sitssa" | "privado" }))}
              className={`rounded-lg border px-5 py-2.5 text-sm font-semibold transition ${
                paciente.tipoPaciente === op.value
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>
        {paciente.tipoPaciente === "privado" && (
          <div className="mt-4">
            <InputField id="convenio" label="Nombre / Empresa (opcional)" extra="" placeholder="Ej: Gimnasio FitLife, Empresa X, Particular" variant="default" value={paciente.convenio} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("convenio", e.target.value)} />
          </div>
        )}
      </Card>

      

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-xl">🌿</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Hábitos y Síntomas</h3>
            <p className="text-xs text-gray-500">Estilo de vida y síntomas recurrentes</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            {
              key: "tabaco",
              label: "Tabaco",
              cantidadPlaceholder: "Cigarrillos por día",
              unidades: ["cigarrillos/día", "cigarrillos/semana", "vape/día"],
              nota: "Indique el número exacto (ej: 8).",
            },
            {
              key: "alcohol",
              label: "Alcohol",
              cantidadPlaceholder: "Unidades por semana",
              unidades: ["unidades/semana", "unidades/día", "vasos/semana", "latas/semana"],
              nota: "1 unidad ≈ cerveza 330 ml, vino 150 ml o destilado 40 ml.",
            },
            /* [OCULTO] Duplicado con el panel "Actividad Física / Entrenamientos".
            {
              key: "ejercicio",
              label: "Ejercicio físico",
              cantidadPlaceholder: "Minutos por sesión",
              unidades: ["minutos/sesión", "horas/sesión", "minutos/semana", "horas/semana"],
              nota: "Indique los minutos exactos de cada sesión (ej: 45).",
            },
            */
            {
              key: "agua",
              label: "Consumo de agua",
              cantidadPlaceholder: "Vasos por día",
              unidades: ["vasos/día", "litros/día", "ml/día"],
              nota: "1 vaso ≈ 250 ml.",
            },
          ].map((habito) => {
            const info = paciente.habitos[habito.key as keyof Habitos];
            return (
            <div key={habito.key} className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2">
                  <Checkbox checked={info.activo} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleHabitoChange(habito.key as keyof Habitos, "activo", e.target.checked)} />
                  <span className="font-medium text-navy-700">{habito.label}</span>
                </label>
                <ModalSelect
                  id={`habito-${habito.key}`}
                  extra="mb-0 flex-1"
                  placeholder="Frecuencia"
                  value={info.frecuencia}
                  onChange={(value: string) => handleHabitoChange(habito.key as keyof Habitos, "frecuencia", value)}
                  options={[
                    { value: "Nunca", label: "Nunca" },
                    { value: "1 vez/semana", label: "1 vez por semana" },
                    { value: "2 veces/semana", label: "2 veces por semana" },
                    { value: "3 veces/semana", label: "3 veces por semana" },
                    { value: "4 veces/semana", label: "4 veces por semana" },
                    { value: "5 veces/semana", label: "5 veces por semana" },
                    { value: "6 veces/semana", label: "6 veces por semana" },
                    { value: "1 vez/mes", label: "1 vez al mes" },
                    { value: "2 veces/mes", label: "2 veces al mes" },
                    { value: "3 veces/mes", label: "3 veces al mes" },
                    { value: "4+ veces/mes", label: "4 o más veces al mes" },
                    { value: "1 vez/día", label: "1 vez al día" },
                    { value: "2 veces/día", label: "2 veces al día" },
                    { value: "3 veces/día", label: "3 veces al día" },
                    { value: "4+ veces/día", label: "4 o más veces al día" },
                  ]}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-gray-500">
                    Cantidad
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    placeholder={habito.cantidadPlaceholder}
                    value={info.cantidad || ""}
                    onChange={(e) => handleHabitoChange(habito.key as keyof Habitos, "cantidad", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-gray-500">
                    Unidad
                  </label>
                  <select
                    value={info.unidad || ""}
                    onChange={(e) => handleHabitoChange(habito.key as keyof Habitos, "unidad", e.target.value)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    <option value="">Unidad</option>
                    {habito.unidades.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-[11px] text-gray-400">{habito.nota}</p>
            </div>
            );
          })}
        </div>
      </Card>

      
      

      

      <div id="seccion-clinicos" style={{ scrollMarginTop: "7rem" }} />
      {/* Examen Bioquimico */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-100 text-xl">🧪</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Examenes Bioquimicos</h3>
            <p className="text-xs text-gray-500">Resultados de laboratorio</p>
          </div>
        </div>
        <ExamenBioquimicoPanel
          disponibilidad={paciente.examenesBioquimicos?.disponibilidad === "si" ? "si" : "no"}
          examenes={paciente.examenesBioquimicos?.examenes || []}
          historial={paciente.examenesBioquimicos?.historial || []}
          ficha={paciente.examenesBioquimicos?.ficha}
          onChange={(payload) => setPaciente((prev) => ({
            ...prev,
            examenesBioquimicos: { ...(prev.examenesBioquimicos || { disponibilidad: "no", examenes: [], historial: [] }), ...payload },
          }))}
        />
      </Card>

      {/* Valoracion Nutricional */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl">⚖️</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Valoracion Nutricional</h3>
            <p className="text-xs text-gray-500">Factores de riesgo y evaluacion</p>
          </div>
        </div>
        <ValoracionNutricionalPanel
          value={paciente.valoracionNutricional || { evaluado: "no_evaluado", factores: {} }}
          onChange={(valoracionNutricional) => setPaciente((prev) => ({ ...prev, valoracionNutricional }))}
          onGuardar={guardarValoracionNutricional}
        />
      </Card>

      <div id="seccion-estilo" style={{ scrollMarginTop: "7rem" }} />
      <Card extra="w-full p-4">
        <EstiloVidaPanel
          hidratacion={paciente.hidratacion}
          onChangeHidratacion={handleHidratacionChange}
          ansiedadAlimentaria={paciente.ansiedadAlimentaria}
          onChangeAnsiedad={handleAnsiedadChange}
          actualizarMomentoAnsiedad={actualizarMomentoAnsiedad}
          eliminarMomentoAnsiedad={eliminarMomentoAnsiedad}
          agregarMomentoAnsiedad={agregarMomentoAnsiedad}
          calidadSueno={paciente.calidadSueno}
          onChangeSueno={handleSuenoChange}
          colorOrina={paciente.colorOrina}
          onChangeColorOrina={(v) => handleInputChange("colorOrina", v)}
          frecuenciaEvacuaciones={paciente.frecuenciaEvacuaciones}
          onChangeFrecuencia={(v) => handleInputChange("frecuenciaEvacuaciones", v)}
          escalaBristol={paciente.escalaBristol}
          onChangeEscala={(v) => handleInputChange("escalaBristol", v)}
          detallesSintomas={paciente.detallesSintomas}
          onChangeDetalles={(v) => handleInputChange("detallesSintomas", v)}
          sintomatologia={paciente.sintomatologia}
          onChangeSintomatologia={(sintomatologia) =>
            setPaciente((prev) => ({ ...prev, sintomatologia }))
          }
        />
      </Card>

      <div id="seccion-objetivos" style={{ scrollMarginTop: "7rem" }} />
      <Card extra="w-full p-4">
        <ObjetivosPanel
          value={Array.isArray(paciente.objetivos) ? paciente.objetivos : []}
          onChange={handleObjetivosChange}
          sugerencias={objetivosSugeridos()}
        />
      </Card>

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl">📅</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Próxima Consulta</h3>
            <p className="text-xs text-gray-500">Programa el siguiente control</p>
          </div>
        </div>
        <div className="max-w-md">
          <InputField id="proximaConsulta" label="Fecha de próxima consulta" extra="" type="date" variant="default" value={paciente.proximaConsulta} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("proximaConsulta", e.target.value)} />
        </div>
      </Card>

      <div className="flex justify-end gap-4">
        {editandoId && (
          <button
            onClick={() => navigate(`/admin/paciente/${editandoId}`)}
            className="px-6 py-3 rounded-xl bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition"
          >
            Cancelar
          </button>
        )}
        <button onClick={guardarHistoria} className="px-6 py-3 rounded-xl bg-brand-500 text-white font-medium hover:bg-brand-600 transition">
          {editandoId ? "Actualizar Historia" : "Guardar Historia Clínica"}
        </button>
      </div>
      <ConfirmDialog
        open={confirm.showConfirm}
        title={confirm.confirmTitle}
        message={confirm.confirmMessage}
        onConfirm={confirm.handleConfirm}
        onCancel={confirm.handleCancel}
      />
    </div>
  );
};

export default NFTMarketplace;
