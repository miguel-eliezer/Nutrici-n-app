import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import InputField from "components/fields/InputField";
import ModalSelect from "components/fields/ModalSelect";
import ModalSelectMedicamentos from "components/fields/ModalSelectMedicamentos";
import Checkbox from "components/checkbox";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { edadParaPaciente, edadAnios } from "utils/edad";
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
              setPaciente(deepMerge(PACIENTE_DEFAULT, deepMerge(found, draft)));
            } catch {
              setPaciente(deepMerge(PACIENTE_DEFAULT, found));
            }
          } else {
            setPaciente(deepMerge(PACIENTE_DEFAULT, found));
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
          setPaciente(deepMerge(PACIENTE_DEFAULT, draft));
        } catch {
          // ignore
        }
      }
    }
  }, [editandoId, navigate]);

  useEffect(() => {
    if (isDirty) {
      const draftKey = editandoId
        ? `historiaClinicaDraft_${editandoId}`
        : "historiaClinicaDraft_nuevo";
      const timeout = setTimeout(() => {
        localStorage.setItem(draftKey, JSON.stringify(paciente));
      }, 1500);
      return () => clearTimeout(timeout);
    }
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
    field: "activo" | "frecuencia" | "cantidad",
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
    setPaciente((prev) => ({ ...prev, situacionClinicaActual }));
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
    const calculada = edadAnios({ fechaNacimiento: paciente.fechaNacimiento });
    if (calculada > 0 && String(calculada) !== paciente.edad) {
      setPaciente((prev) => ({ ...prev, edad: String(calculada) }));
    }
  }, [paciente.fechaNacimiento, paciente.edad]);

  const secciones = [
    {
      id: "datos",
      label: "Datos generales",
      completa: () =>
        !!paciente.nombre && !!paciente.cedula && !!paciente.fechaNacimiento && !!paciente.sexo,
    },
    {
      id: "antecedentes",
      label: "Antecedentes y clínica",
      completa: () =>
        Object.values(paciente.app || {}).some(Boolean) ||
        Object.values(paciente.apf || {}).some(Boolean) ||
        (paciente.condicionesActivas && Object.values(paciente.condicionesActivas).some(Boolean)) ||
        !!paciente.medicamentos?.trim() ||
        !!paciente.alergias?.trim() ||
        !!paciente.intolerancias?.trim() ||
        (paciente.preferenciasAlimentos || []).length > 0 ||
        (paciente.aversionesAlimentos || []).length > 0,
    },
    {
      id: "estilo",
      label: "Síntomas y hábitos",
      completa: () =>
        Object.values(paciente.habitos || {}).some((h: any) => h.activo) ||
        Object.values(paciente.sintomas || {}).some((v) => v === true || (typeof v === "string" && !!v)),
    },
    {
      id: "rutina",
      label: "Rutina y actividad",
      completa: () =>
        !!paciente.rutinaDiaria?.horaDespertar ||
        (paciente.entrenamientos || []).length > 0,
    },
    {
      id: "clinicos",
      label: "Exámenes y valoración",
      completa: () =>
        paciente.examenesBioquimicos?.disponibilidad === "si" ||
        (paciente.valoracionNutricional?.evaluado || "no_evaluado") !== "no_evaluado",
    },
    {
      id: "objetivos",
      label: "Objetivos",
      completa: () =>
        (Array.isArray(paciente.objetivos) ? paciente.objetivos.length > 0 : !!paciente.objetivos) ||
        !!paciente.proximaConsulta,
    },
  ];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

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

      {/* Navegación por secciones */}
      <div className="sticky top-0 z-40 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-sm backdrop-blur dark:border-white/10 dark:bg-navy-800/95">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {secciones.map((s) => {
            const completada = s.completa();
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => scrollToSection(s.id)}
                className={`whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  completada
                    ? "border-green-200 bg-green-50 text-green-700 dark:border-green-500/30 dark:bg-green-900/20 dark:text-green-300"
                    : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-gray-300"
                }`}
              >
                {completada && "✓ "}{s.label}
              </button>
            );
          })}
        </div>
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
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              Edad calculada
            </label>
            <div className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm text-navy-700 dark:border-white/10 dark:bg-navy-800 dark:text-white">
              {edadParaPaciente(paciente)}
              {!paciente.fechaNacimiento && (
                <span className="ml-2 text-xs text-amber-600">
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
          <InputField id="fechaNacimiento" label="Fecha de nacimiento" extra="" placeholder="YYYY-MM-DD" variant="default" type="date" value={paciente.fechaNacimiento} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("fechaNacimiento", e.target.value)} />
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
          options={[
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
          ]}
        />
        {(!paciente.motivoConsulta || paciente.motivoConsulta === "Otro (especificar)") && (
          <textarea
            placeholder="Describa el motivo por el cual el paciente acude a la consulta..."
            value={paciente.motivoConsulta === "Otro (especificar)" ? "" : paciente.motivoConsulta}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              handleInputChange("motivoConsulta", e.target.value)
            }
            rows={3}
            className="mt-3 w-full rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
          />
        )}
      </Card>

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

      <div id="seccion-antecedentes" style={{ scrollMarginTop: "7rem" }} />

      {/* Ambito de Atencion */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-xl">🏥</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Ambito de Atencion</h3>
            <p className="text-xs text-gray-500">Contexto de atencion y poblacion objetivo</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">Ambito de atencion (puede seleccionar varios)</p>
            <div className="flex flex-wrap gap-2">
              {(["clinica_hospitalaria", "aps", "consulta_privada", "nutricion_deportiva", "otro"] as AmbitoAtencion[]).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setPaciente((prev) => {
                    const actuales = prev.ambitoAtencion || [];
                    return { ...prev, ambitoAtencion: actuales.includes(a) ? actuales.filter((x) => x !== a) : [...actuales, a] };
                  })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    (paciente.ambitoAtencion || []).includes(a)
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {a === "clinica_hospitalaria" ? "Clinica/Hospitalaria" : a === "aps" ? "APS" : a === "consulta_privada" ? "Consulta privada" : a === "nutricion_deportiva" ? "Nutricion deportiva" : "Otro"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">Poblacion objetivo (puede seleccionar varios)</p>
            <div className="flex flex-wrap gap-2">
              {(["adulto", "pediatrico", "adolescente", "adulto_mayor", "embarazo", "lactancia"] as PoblacionObjetivo[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPaciente((prev) => {
                    const actuales = prev.poblacionObjetivo || [];
                    return { ...prev, poblacionObjetivo: actuales.includes(p) ? actuales.filter((x) => x !== p) : [...actuales, p] };
                  })}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    (paciente.poblacionObjetivo || []).includes(p)
                      ? "border-brand-500 bg-brand-500 text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {p === "adulto" ? "Adulto" : p === "pediatrico" ? "Pediatrico" : p === "adolescente" ? "Adolescente" : p === "adulto_mayor" ? "Adulto mayor" : p === "embarazo" ? "Embarazo" : "Lactancia"}
                </button>
              ))}
            </div>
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
            label="Medicamentos y suplementos:"
            value={paciente.medicamentos}
            onChange={(value: string) => handleInputChange("medicamentos", value)}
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

      {/* Tipo de Paciente */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-xl">💳</span>
          <div>
            <h3 className="text-xl font-bold text-brand-700">Tipo de Paciente</h3>
            <p className="text-xs text-gray-500">Esquema de atención y convenio</p>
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
              onClick={() => setPaciente((prev) => ({ ...prev, tipoPaciente: op.value as "sitssa" | "privado" }))}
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
              cantidadLabel: "Cantidad aproximada",
              cantidadOpciones: [
                { value: "", label: "Seleccionar" },
                { value: "Menos de 5 cigarrillos/día", label: "Menos de 5 cigarrillos/día" },
                { value: "5-10 cigarrillos/día", label: "5-10 cigarrillos/día" },
                { value: "10-20 cigarrillos/día", label: "10-20 cigarrillos/día" },
                { value: "Más de 20 cigarrillos/día", label: "Más de 20 cigarrillos/día" },
              ],
            },
            {
              key: "alcohol",
              label: "Alcohol",
              cantidadLabel: "Cantidad aproximada",
              cantidadOpciones: [
                { value: "", label: "Seleccionar" },
                { value: "Ocasional (1 vez/semana)", label: "Ocasional (1 vez/semana)" },
                { value: "1-2 unidades/día", label: "1-2 unidades/día" },
                { value: "3-4 unidades/día", label: "3-4 unidades/día" },
                { value: "5 o más unidades/día", label: "5 o más unidades/día" },
              ],
            },
            {
              key: "ejercicio",
              label: "Ejercicio físico",
              cantidadLabel: "Duración aproximada",
              cantidadOpciones: [
                { value: "", label: "Seleccionar" },
                { value: "Menos de 30 min", label: "Menos de 30 min" },
                { value: "30-60 min", label: "30-60 min" },
                { value: "1-2 horas", label: "1-2 horas" },
                { value: "Más de 2 horas", label: "Más de 2 horas" },
              ],
            },
            {
              key: "agua",
              label: "Consumo de agua",
              cantidadLabel: "Vasos aproximados",
              cantidadOpciones: [
                { value: "", label: "Seleccionar" },
                { value: "Menos de 4 vasos", label: "Menos de 4 vasos" },
                { value: "4-6 vasos", label: "4-6 vasos" },
                { value: "7-9 vasos", label: "7-9 vasos" },
                { value: "10 o más vasos", label: "10 o más vasos" },
              ],
            },
          ].map((habito) => (
            <div key={habito.key} className="flex flex-col gap-2 rounded-lg border border-gray-200 p-3">
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2">
                  <Checkbox checked={paciente.habitos[habito.key as keyof Habitos].activo} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleHabitoChange(habito.key as keyof Habitos, "activo", e.target.checked)} />
                  <span className="font-medium text-navy-700">{habito.label}</span>
                </label>
                <ModalSelect
                  id={`habito-${habito.key}`}
                  extra="mb-0 flex-1"
                  placeholder="Frecuencia"
                  value={paciente.habitos[habito.key as keyof Habitos].frecuencia}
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
              <select
                value={paciente.habitos[habito.key as keyof Habitos].cantidad || ""}
                onChange={(e) => handleHabitoChange(habito.key as keyof Habitos, "cantidad", e.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                {habito.cantidadOpciones.map((op) => (
                  <option key={op.value} value={op.value}>{op.label}</option>
                ))}
              </select>
            </div>
          ))}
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
          onChange={(payload) => setPaciente((prev) => ({
            ...prev,
            examenesBioquimicos: { ...(prev.examenesBioquimicos || { disponibilidad: "no", examenes: [], historial: [] }), ...payload },
          }))}
          onArchivar={() => {
            const actuales = paciente.examenesBioquimicos?.examenes || [];
            if (actuales.length === 0) { alert("No hay examenes actuales para archivar."); return; }
            const grupo = { id: generarId(), fecha: new Date().toISOString().split("T")[0], examenes: actuales, observaciones: "" };
            setPaciente((prev) => ({
              ...prev,
              examenesBioquimicos: {
                ...(prev.examenesBioquimicos || { disponibilidad: "si", examenes: [], historial: [] }),
                examenes: [],
                historial: [...(prev.examenesBioquimicos?.historial || []), grupo],
              },
            }));
          }}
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
