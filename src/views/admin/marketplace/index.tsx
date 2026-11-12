import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Card from "components/card";
import InputField from "components/fields/InputField";
import ModalSelect from "components/fields/ModalSelect";
import ModalSelectMedicamentos from "components/fields/ModalSelectMedicamentos";
import Checkbox from "components/checkbox";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { calcularEdadDetallada, edadAnios } from "utils/edadPaciente";
import { vaciarPendientesAsync } from "utils/persistencia";
import {
  CONDICIONES_CLINICAS,
  SITUACIONES_CLINICAS,
  VALORACIONES_NUTRICIONALES,
} from "data/condicionesClinicas";
import { ALIMENTOS } from "data/alimentos";
import { MdAdd, MdDelete, MdLocalHospital, MdAssignment } from "react-icons/md";

const VALORES_GENERICOS_HABITOS = new Set([
  "Ninguna en particular", "Vegetariana", "Vegana", "Pescetariana", "Flexitariana",
  "Mediterránea", "Keto/Cetogénica", "Paleo", "Low carb", "DASH", "Comida casera",
  "Comida rápida", "Comida picante", "Comida dulce", "Comida salada", "Frutas", "Verduras",
  "Carnes rojas", "Pollo", "Pescado", "Mariscos", "Pastas", "Arroz", "Pan", "Lácteos",
  "Quesos", "Yogurt", "Jugos naturales", "Agua simple", "Té", "Café", "Huevos", "Queso",
  "Leche", "Frijoles/Legumbres", "Soja", "Tofu", "Nueces", "Cacahuates/Maní", "Semillas",
  "Aceites", "Mantequilla", "Margarina", "Azúcar", "Endulzantes artificiales", "Sal",
  "Comida grasosa", "Comida frita", "Comida procesada", "Bebidas carbonatadas", "Alcohol",
  "Jugos embotellados",
]);

const opcionesAlimentos = () =>
  Array.from(
    new Map(
      ALIMENTOS.map((a) => [a.nombre, { value: a.nombre, label: a.nombre }]),
    ).values(),
  ).filter((o) => !VALORES_GENERICOS_HABITOS.has(o.value));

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

function calcularEdadYMes(fechaNacimiento: string): { anios: number | null; meses: number } {
  if (!fechaNacimiento) return { anios: null, meses: 0 };
  const nac = new Date(fechaNacimiento + "T00:00:00");
  if (isNaN(nac.getTime())) return { anios: null, meses: 0 };
  const hoy = new Date();
  if (nac > hoy) return { anios: null, meses: 0 };
  let anios = hoy.getFullYear() - nac.getFullYear();
  let meses = hoy.getMonth() - nac.getMonth();
  if (hoy.getDate() < nac.getDate()) meses -= 1;
  if (meses < 0) {
    anios -= 1;
    meses += 12;
  }
  return { anios, meses };
}

function textoAniosM(anios: number, meses: number): string {
  const a = `${anios} ${anios === 1 ? "año" : "años"}`;
  if (meses <= 0) return a;
  const m = `${meses} ${meses === 1 ? "mes" : "meses"}`;
  return `${a} y ${m}`;
}

function esErrorDeEspacio(error: unknown): boolean {
  const nombre = error instanceof DOMException ? error.name : "";
  return nombre === "QuotaExceededError" || /quota|storage|espacio/i.test(String(error || ""));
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

const NFTMarketplace = () => {
  const navigate = useNavigate();
  const { id: paramId } = useParams<{ id?: string }>();
  const editandoId = paramId || getEditId() || null;
  const [paciente, setPaciente] = useState({
    nombre: "",
    cedula: "",
    edad: "",
    sexo: "" as "masculino" | "femenino" | "",
    telefono: "",
    email: "",
    ocupacion: "",
    motivoConsulta: "",
    comentariosExtra: "",
    antecedentesQuirurgicos: "",
    fechaNacimiento: "",
    representante: "",
    tipoPaciente: "privado" as "sitssa" | "privado",
    convenio: "",
    entrenamientos: [] as { id: string; tipo: string; duracionMin: string; diasSemana: string }[],
    rutinaDiaria: {
      horaDespertar: "",
      horaDesayuno: "",
      horaAlmuerzo: "",
      horaMerienda: "",
      horaCena: "",
      horaDormir: "",
      actividades: "",
    },
    app: {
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
    },
    apf: {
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
    },
    medicamentos: "",
    alergias: "",
    intolerancias: "",
    preferencias: "",
    aversiones: "",
    habitos: {
      tabaco: { activo: false, frecuencia: "" },
      alcohol: { activo: false, frecuencia: "" },
      ejercicio: { activo: false, frecuencia: "" },
      agua: { activo: true, frecuencia: "" },
    },
    sintomas: {
      reflujo: false,
      cefalea: false,
    },
    colorOrina: "",
      ansiedadAlimentaria: { activo: false, momentos: [], vecesSemana: 0 },
    calidadSueno: { horas: "", calidad: "" },
    detallesSintomas: "",
    escalaBristol: "",
    escalaBristolObs: "",
    antecedentesClinicos: { condiciones: [] as string[], otras: "" },
    situacionClinica: {
      situaciones: [] as string[],
      otras: "",
      valoraciones: [] as string[],
    },
    parametrosBioquimicos: [] as {
      id: string;
      valor: string;
      unidad: string;
      fecha: string;
    }[],
    evaluarProtVisceral: false,
    objetivoHbA1c: "",
  });

  const isDirty = paciente.nombre !== "" || paciente.cedula !== "";
  const confirm = useUnsavedChanges(isDirty, "Cambios sin guardar", "Tienes datos sin guardar en la historia clínica. Si sales ahora, perderás los cambios.");

  useEffect(() => {
    if (editandoId) {
      const raw = localStorage.getItem("historiasClinicas");
      if (raw) {
        const list = JSON.parse(raw);
        const found = list.find((h: any) => String(h.id) === String(editandoId));
        if (found) {
          setPaciente((prev) => {
            const merged = deepMerge(prev, found);
            // La edad se deriva de la fecha de nacimiento: recalcular al cargar
            // para que no quede desactualizada respecto al tiempo transcurrido.
            const detallada = calcularEdadDetallada(merged.fechaNacimiento);
            if (detallada) merged.edad = String(detallada.anios);
            return merged;
          });
        } else {
          alert("No se encontró la historia para editar.");
          navigate("/admin/historias");
        }
      }
    }
  }, [editandoId, navigate]);

  const handleInputChange = (field: string, value: string) => {
    setPaciente((prev) => {
      const actualizado = { ...prev, [field]: value };
      if (field === "fechaNacimiento") {
        const { anios } = calcularEdadYMes(value);
        if (anios !== null) actualizado.edad = String(anios);
      }
      return actualizado;
    });
  };

  const handleCheckboxChange = (section: "app" | "apf", field: string, checked: boolean) => {
    setPaciente((prev) => {
      const sectionData = section === "app" ? prev.app : prev.apf;
      return {
        ...prev,
        [section]: { ...sectionData, [field]: checked },
      };
    });
  };

  const toggleCondicionClinica = (clave: string) => {
    setPaciente((prev) => ({
      ...prev,
      antecedentesClinicos: {
        ...prev.antecedentesClinicos,
        condiciones: prev.antecedentesClinicos.condiciones.includes(clave)
          ? prev.antecedentesClinicos.condiciones.filter((c) => c !== clave)
          : [...prev.antecedentesClinicos.condiciones, clave],
      },
    }));
  };

  const cambiarOtrasCondicionesClinicas = (valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      antecedentesClinicos: { ...prev.antecedentesClinicos, otras: valor },
    }));
  };

  const handleHabitoChange = (habito: string, field: string, value: string | boolean) => {
    setPaciente((prev) => ({
      ...prev,
      habitos: {
        ...prev.habitos,
        [habito]: { ...prev.habitos[habito as keyof typeof prev.habitos], [field]: value },
      },
    }));
  };

  const toggleCondicion = (clave: string) => {
    setPaciente((prev) => {
      const actual = prev.antecedentesClinicos.condiciones;
      const nuevas = actual.includes(clave)
        ? actual.filter((c) => c !== clave)
        : [...actual, clave];
      return {
        ...prev,
        antecedentesClinicos: { ...prev.antecedentesClinicos, condiciones: nuevas },
      };
    });
  };

  const cambiarOtrasCondiciones = (valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      antecedentesClinicos: { ...prev.antecedentesClinicos, otras: valor },
    }));
  };

  const toggleSituacion = (clave: string) => {
    setPaciente((prev) => {
      const actual = prev.situacionClinica.situaciones;
      const nuevas = actual.includes(clave)
        ? actual.filter((s) => s !== clave)
        : [...actual, clave];
      return {
        ...prev,
        situacionClinica: { ...prev.situacionClinica, situaciones: nuevas },
      };
    });
  };

  const cambiarOtrasSituaciones = (valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      situacionClinica: { ...prev.situacionClinica, otras: valor },
    }));
  };

  const toggleValoracion = (clave: string) => {
    setPaciente((prev) => {
      const actual = prev.situacionClinica.valoraciones;
      const nuevas = actual.includes(clave)
        ? actual.filter((v) => v !== clave)
        : [...actual, clave];
      return {
        ...prev,
        situacionClinica: { ...prev.situacionClinica, valoraciones: nuevas },
      };
    });
  };

  
  const guardarHistoria = async () => {
    try {
      // La edad siempre se deriva de la fecha de nacimiento antes de persistir.
      const detallada = calcularEdadDetallada(paciente.fechaNacimiento);
      const pacienteAguardar = detallada
        ? { ...paciente, edad: String(detallada.anios) }
        : paciente;

      const raw = localStorage.getItem("historiasClinicas");
      const parseado = raw ? JSON.parse(raw) : [];
      const historiasGuardadas: any[] = Array.isArray(parseado)
        ? parseado
        : parseado && typeof parseado === "object"
          ? [parseado]
          : [];

      if (editandoId) {
        const idx = historiasGuardadas.findIndex(
          (h: any) => String(h?.id) === String(editandoId),
        );
        if (idx < 0) {
          alert("No se encontró la historia clínica para actualizar.");
          return;
        }

        historiasGuardadas[idx] = {
          ...historiasGuardadas[idx],
          ...pacienteAguardar,
          id: Number(editandoId),
          fechaModificacion: new Date().toLocaleDateString(),
          horaModificacion: new Date().toLocaleTimeString(),
        };
        localStorage.setItem("historiasClinicas", JSON.stringify(historiasGuardadas));
        // La escritura local ya terminó; no bloquear la navegación con la protección.
        try {
          confirm.markSaved();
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

      const nuevaHistoria = {
        ...pacienteAguardar,
        id: Date.now(),
        fechaCreacion: new Date().toLocaleDateString(),
        horaCreacion: new Date().toLocaleTimeString(),
      };

      historiasGuardadas.push(nuevaHistoria);
      localStorage.setItem("historiasClinicas", JSON.stringify(historiasGuardadas));

      // La escritura local ya terminó; la sincronización Tauri se espera antes de salir.
      try {
        confirm.markSaved();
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
      return;
    } catch (error) {
      console.error("Error al guardar la historia clínica:", error);
      alert(
        esErrorDeEspacio(error)
          ? "No hay suficiente espacio para guardar todos los pacientes en el almacenamiento local. Exporte un respaldo y libere espacio antes de continuar."
          : "No se pudo guardar la historia clínica. Revise los datos e inténtelo nuevamente.",
      );
      return;
    }

    // Limpiar formulario después de guardar
    setPaciente({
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
      app: {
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
      },
      apf: {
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
      },
      medicamentos: "",
      alergias: "",
      intolerancias: "",
      preferencias: "",
      aversiones: "",
      habitos: {
        tabaco: { activo: false, frecuencia: "" },
        alcohol: { activo: false, frecuencia: "" },
        ejercicio: { activo: false, frecuencia: "" },
        agua: { activo: true, frecuencia: "" },
      },
      sintomas: {
        reflujo: false,
        cefalea: false,
      },
      colorOrina: "",
    ansiedadAlimentaria: { activo: false, momentos: [] as string[], vecesSemana: 0 },
      calidadSueno: { horas: "", calidad: "" },
      detallesSintomas: "",
      escalaBristol: "",
      escalaBristolObs: "",
      antecedentesClinicos: { condiciones: [] as string[], otras: "" },
      situacionClinica: {
        situaciones: [] as string[],
        otras: "",
        valoraciones: [] as string[],
      },
      parametrosBioquimicos: [] as {
        id: string;
        valor: string;
        unidad: string;
        fecha: string;
      }[],
      evaluarProtVisceral: false,
    objetivoHbA1c: "",
    });
  };

  const actualizarRutina = (campo: string, valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      rutinaDiaria: { ...(prev.rutinaDiaria as any), [campo]: valor },
    } as any));
  };

  const agregarEntrenamiento = () => {
    setPaciente((prev) => ({
      ...prev,
      entrenamientos: [
        ...(prev.entrenamientos || []),
        { id: generarId(), tipo: "", duracionMin: "", diasSemana: "" },
      ],
    }));
  };

  const actualizarEntrenamiento = (id: string, campo: string, valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      entrenamientos: (prev.entrenamientos || []).map((e) =>
        e.id === id ? { ...e, [campo]: valor } : e,
      ),
    }));
  };

  const eliminarEntrenamiento = (id: string) => {
    setPaciente((prev) => ({
      ...prev,
      entrenamientos: (prev.entrenamientos || []).filter((e) => e.id !== id),
    }));
  };

  const TIPOS_ENTRENAMIENTO = [
    "Caminata", "Trote", "Correr", "Ciclismo", "Natación", "Pesas/Musculación",
    "Crossfit", "Funcional", "Yoga", "Pilates", "Baile/Zumba",
    "Fútbol", "Básquetbol", "Voleibol", "Tenis", "Boxeo",
    "Spinning", "Aeróbicos", "Elíptica", "Remo", "Senderismo",
    "Artes marciales", "Gimnasia", "Powerlifting",
  ];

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
    { key: "enfermedadHepatica", label: "Enfermedad hepática" },
    { key: "enfermedadCardiovascular", label: "Enfermedad cardiovascular" },
    { key: "anemia", label: "Anemia" },
    { key: "cancer", label: "Cáncer" },
    { key: "insuficienciaCardiaca", label: "Insuficiencia cardíaca" },
    { key: "enfermedadesCronicasAvanzadas", label: "Enfermedades crónicas avanzadas" },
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

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-2xl md:text-3xl font-bold text-brand-700 text-center">
          {editandoId ? "EDITAR HISTORIA CLÍNICA" : "HISTORIA CLÍNICA NUTRICIONAL"}
        </h2>
        <p className="text-sm text-gray-500">Camila Espinoza - Nutrición y Dietética</p>
      </div>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Datos del Paciente</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <InputField id="nombre" label="Nombre*" extra="" placeholder="Nombre completo" variant="default" value={paciente.nombre} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("nombre", e.target.value)} />
          <InputField id="cedula" label="Cédula*" extra="" placeholder="Número de cédula" variant="default" value={paciente.cedula} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("cedula", e.target.value)} />
          <InputField id="fechaNacimiento" label="Fecha de nacimiento" extra="" placeholder="YYYY-MM-DD" variant="default" type="date" value={paciente.fechaNacimiento} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("fechaNacimiento", e.target.value)} />
          <div>
            <label htmlFor="edad" className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Edad*</label>
            <input
              id="edad"
              type="number"
              placeholder="Se calcula con la fecha de nacimiento"
              value={paciente.edad}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("edad", e.target.value)}
              className={`focus:shadow-md h-11 w-full rounded-xl border bg-white px-3 text-sm text-gray-700 outline-none transition focus:border-brand-500 dark:bg-navy-800 dark:text-white ${paciente.fechaNacimiento ? "border-brand-400" : "border-gray-300 dark:border-white/10"}`}
            />
            {(() => {
              const { anios, meses } = calcularEdadYMes(paciente.fechaNacimiento);
              if (anios === null) return null;
              if (anios < 20 && meses > 0) {
                return <p className="mt-1 text-xs text-brand-600">Edad: {textoAniosM(anios, meses)}</p>;
              }
              return <p className="mt-1 text-xs text-gray-400">Calculada desde la fecha de nacimiento.</p>;
            })()}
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
          {(edadAnios(paciente.fechaNacimiento, paciente.edad) ?? 0) > 0 &&
            (edadAnios(paciente.fechaNacimiento, paciente.edad) ?? 0) < 20 && (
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
        <h3 className="mb-4 text-xl font-bold text-brand-700">Motivo de Consulta</h3>
        <textarea
          placeholder="Describa el motivo por el cual el paciente acude a la consulta..."
          value={paciente.motivoConsulta}
          onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
            handleInputChange("motivoConsulta", e.target.value)
          }
          rows={3}
          className="w-full rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
        />
      </Card>

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-2">
          <MdLocalHospital className="h-6 w-6 text-red-500" />
          <h3 className="text-xl font-bold text-brand-700">Antecedentes Médicos y Quirúrgicos</h3>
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card extra="w-full p-4">
          <h3 className="mb-4 text-lg font-bold text-brand-700">Antecedentes Patológicos Personales</h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {condicionesMedicas.map((cond) => (
              <label key={cond.key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={paciente.app[cond.key as keyof typeof paciente.app]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleCheckboxChange("app", cond.key, e.target.checked)} />
                <span className="text-sm text-navy-700">{cond.label}</span>
              </label>
            ))}
          </div>
        </Card>

        <Card extra="w-full p-4">
          <h3 className="mb-4 text-lg font-bold text-brand-700">Antecedentes Patológicos Familiares</h3>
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

      {/* Situación clínica actual */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center gap-2">
          <MdAssignment className="h-6 w-6 text-brand-500" />
          <h3 className="text-xl font-bold text-brand-700">Situación clínica actual</h3>
        </div>
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase text-gray-500">Situaciones clínicas</p>
            <div className="flex flex-wrap gap-2">
              {SITUACIONES_CLINICAS.map((s) => {
                const activa = paciente.situacionClinica.situaciones.includes(s.clave);
                return (
                  <button
                    key={s.clave}
                    type="button"
                    onClick={() => toggleSituacion(s.clave)}
                    className={"rounded-xl border px-3 py-1.5 text-sm font-semibold transition " + (activa ? "border-brand-500 bg-brand-500 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-white/10 dark:bg-navy-800 dark:text-white")}
                  >
                    {s.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>
          <input
            value={paciente.situacionClinica.otras}
            onChange={(e) => cambiarOtrasSituaciones(e.target.value)}
            placeholder="Otras situaciones clínicas relevantes..."
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
          <div>
            <p className="mb-2 text-xs font-bold uppercase text-gray-500">Valoración nutricional</p>
            <div className="flex flex-wrap gap-2">
              {VALORACIONES_NUTRICIONALES.map((v) => {
                const activa = paciente.situacionClinica.valoraciones.includes(v.clave);
                return (
                  <button
                    key={v.clave}
                    type="button"
                    onClick={() => toggleValoracion(v.clave)}
                    className={"rounded-xl border px-3 py-1.5 text-sm font-semibold transition " + (activa ? "border-brand-500 bg-brand-500 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-white/10 dark:bg-navy-800 dark:text-white")}
                  >
                    {v.etiqueta}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-lg font-bold text-brand-700">Antecedentes / condiciones clínicas</h3>
        <div className="mb-3 flex flex-wrap gap-2">
          {CONDICIONES_CLINICAS.map((c) => {
            const activa = paciente.antecedentesClinicos.condiciones.includes(c.clave);
            return (
              <button
                key={c.clave}
                type="button"
                onClick={() => toggleCondicionClinica(c.clave)}
                className={"rounded-xl border px-3 py-1.5 text-sm font-semibold transition " + (activa ? "border-brand-500 bg-brand-500 text-white" : "border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-white/10 dark:bg-navy-800 dark:text-white")}
              >
                {c.etiqueta}
              </button>
            );
          })}
        </div>
        <input
          value={paciente.antecedentesClinicos.otras}
          onChange={(e) => cambiarOtrasCondicionesClinicas(e.target.value)}
          placeholder="Otras condiciones clínicas relevantes..."
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
        />
      </Card>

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
            <ModalSelect
              id="preferencias"
              label="Preferencias:"
              extra=""
              placeholder="Seleccione preferencias"
              value={paciente.preferencias}
              onChange={(value: string) => handleInputChange("preferencias", value)}
              allowOther={true}
              multiple={true}
              options={[
                { value: "Ninguna en particular", label: "Ninguna en particular" },
                { value: "Vegetariana", label: "Vegetariana" },
                { value: "Vegana", label: "Vegana" },
                { value: "Pescetariana", label: "Pescetariana" },
                { value: "Flexitariana", label: "Flexitariana" },
                { value: "Mediterránea", label: "Mediterránea" },
                { value: "Keto/Cetogénica", label: "Keto/Cetogénica" },
                { value: "Paleo", label: "Paleo" },
                { value: "Low carb", label: "Low carb" },
                { value: "DASH", label: "DASH" },
                { value: "Comida casera", label: "Comida casera" },
                { value: "Comida rápida", label: "Comida rápida" },
                { value: "Comida picante", label: "Comida picante" },
                { value: "Comida dulce", label: "Comida dulce" },
                { value: "Comida salada", label: "Comida salada" },
                { value: "Frutas", label: "Frutas" },
                { value: "Verduras", label: "Verduras" },
                { value: "Carnes rojas", label: "Carnes rojas" },
                { value: "Pollo", label: "Pollo" },
                { value: "Pescado", label: "Pescado" },
                { value: "Mariscos", label: "Mariscos" },
                { value: "Pastas", label: "Pastas" },
                { value: "Arroz", label: "Arroz" },
                { value: "Pan", label: "Pan" },
                { value: "Lácteos", label: "Lácteos" },
                { value: "Quesos", label: "Quesos" },
                { value: "Yogurt", label: "Yogurt" },
                { value: "Jugos naturales", label: "Jugos naturales" },
                { value: "Agua simple", label: "Agua simple" },
                { value: "Té", label: "Té" },
                { value: "Café", label: "Café" },
                ...opcionesAlimentos(),
              ]}
            />
            <ModalSelect
              id="aversiones"
              label="Aversiones:"
              extra=""
              placeholder="Seleccione aversiones"
              value={paciente.aversiones}
              onChange={(value: string) => handleInputChange("aversiones", value)}
              allowOther={true}
              multiple={true}
              options={[
                { value: "Ninguna en particular", label: "Ninguna en particular" },
                { value: "Verduras", label: "Verduras" },
                { value: "Frutas", label: "Frutas" },
                { value: "Carnes rojas", label: "Carnes rojas" },
                { value: "Pollo", label: "Pollo" },
                { value: "Pescado", label: "Pescado" },
                { value: "Mariscos", label: "Mariscos" },
                { value: "Huevos", label: "Huevos" },
                { value: "Lácteos", label: "Lácteos" },
                { value: "Queso", label: "Queso" },
                { value: "Yogurt", label: "Yogurt" },
                { value: "Leche", label: "Leche" },
                { value: "Pan", label: "Pan" },
                { value: "Pastas", label: "Pastas" },
                { value: "Arroz", label: "Arroz" },
                { value: "Frijoles/Legumbres", label: "Frijoles/Legumbres" },
                { value: "Soja", label: "Soja" },
                { value: "Tofu", label: "Tofu" },
                { value: "Nueces", label: "Nueces" },
                { value: "Cacahuates/Maní", label: "Cacahuates/Maní" },
                { value: "Semillas", label: "Semillas" },
                { value: "Aceites", label: "Aceites" },
                { value: "Mantequilla", label: "Mantequilla" },
                { value: "Margarina", label: "Margarina" },
                { value: "Azúcar", label: "Azúcar" },
                { value: "Endulzantes artificiales", label: "Endulzantes artificiales" },
                { value: "Sal", label: "Sal" },
                { value: "Comida picante", label: "Comida picante" },
                { value: "Comida grasosa", label: "Comida grasosa" },
                { value: "Comida frita", label: "Comida frita" },
                { value: "Comida procesada", label: "Comida procesada" },
                { value: "Comida rápida", label: "Comida rápida" },
                { value: "Bebidas carbonatadas", label: "Bebidas carbonatadas" },
                { value: "Alcohol", label: "Alcohol" },
                { value: "Café", label: "Café" },
                { value: "Té", label: "Té" },
                { value: "Jugos embotellados", label: "Jugos embotellados" },
                ...opcionesAlimentos(),
              ]}
            />
          </div>
        </div>
      </Card>

      {/* Tipo de Paciente */}
      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Tipo de Paciente</h3>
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

      {/* Rutina Diaria */}
      <Card extra="w-full p-4">
        <h3 className="mb-2 text-xl font-bold text-brand-700">Rutina Diaria</h3>
        <p className="mb-3 text-sm text-gray-500">
          Registre los horarios habituales del paciente. Se usa para calcular el Gasto Energético Total (GET).
        </p>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {[
            { id: "horaDespertar", label: "Se despierta" },
            { id: "horaDesayuno", label: "Desayuna" },
            { id: "horaAlmuerzo", label: "Almuerza" },
            { id: "horaMerienda", label: "Merienda" },
            { id: "horaCena", label: "Cena" },
            { id: "horaDormir", label: "Se acuesta" },
          ].map((h) => (
            <div key={h.id}>
              <label className="mb-1 block text-xs font-medium text-gray-600">{h.label}</label>
              <input
                type="time"
                value={(paciente.rutinaDiaria as any)?.[h.id] || ""}
                onChange={(e) => actualizarRutina(h.id, e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
          ))}
        </div>
        <div className="mt-3">
          <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Actividades del día</label>
          <textarea
            value={paciente.rutinaDiaria?.actividades || ""}
            onChange={(e) => actualizarRutina("actividades", e.target.value)}
            rows={3}
            placeholder="Ej: Trabaja en oficina de 8am a 5pm, camina 20 min al trabajo..."
            className="w-full rounded-xl border border-gray-200 bg-white/0 px-4 py-3 text-sm text-navy-700 outline-none dark:border-white/10 dark:text-white resize-none"
          />
        </div>
      </Card>

      {/* Entrenamientos */}
      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-brand-700">Actividad Física / Entrenamientos</h3>
          <button type="button" onClick={agregarEntrenamiento} className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600">
            <MdAdd className="h-4 w-4" /> Agregar
          </button>
        </div>
        {(paciente.entrenamientos || []).length === 0 ? (
          <p className="text-sm italic text-gray-400">No se registraron entrenamientos.</p>
        ) : (
          <div className="space-y-3">
            {paciente.entrenamientos.map((e) => (
              <div key={e.id} className="grid grid-cols-1 items-end gap-3 rounded-xl border border-gray-200 p-3 md:grid-cols-4">
                <ModalSelect id={`tipo-${e.id}`} label="Tipo" extra="mb-0" placeholder="Deporte" value={e.tipo} onChange={(v) => actualizarEntrenamiento(e.id, "tipo", v)} allowOther={true} options={TIPOS_ENTRENAMIENTO.map((t) => ({ value: t, label: t }))} />
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-600">Duración (min)</label>
                  <input type="number" placeholder="60" value={e.duracionMin} onChange={(ev) => actualizarEntrenamiento(e.id, "duracionMin", ev.target.value)} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white" />
                </div>
                <ModalSelect id={`dias-${e.id}`} label="Días/semana" extra="mb-0" placeholder="Días" value={e.diasSemana} onChange={(v) => actualizarEntrenamiento(e.id, "diasSemana", v)} options={[{ value: "1", label: "1" },{ value: "2", label: "2" },{ value: "3", label: "3" },{ value: "4", label: "4" },{ value: "5", label: "5" },{ value: "6", label: "6" },{ value: "7", label: "7" }]} />
                <button type="button" onClick={() => eliminarEntrenamiento(e.id)} className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10">
                  <MdDelete className="h-5 w-5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Hábitos (✓/✗)</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { key: "tabaco", label: "Tabaco" },
            { key: "alcohol", label: "Alcohol" },
            { key: "ejercicio", label: "Ejercicio físico" },
            { key: "agua", label: "Consumo de agua" },
          ].map((habito) => {
            const hab = paciente.habitos[habito.key as keyof typeof paciente.habitos];

            if (habito.key === "agua") {
              const match = (hab.frecuencia || "").match(/^([\d.,]+)\s*(vasos?|ml)/i);
              const cantidad = match ? match[1] : "";
              const unidad = match && /ml/i.test(match[2]) ? "ml" : "vasos";
              const setAgua = (cant: string, uni: string) => {
                handleHabitoChange("agua", "frecuencia", cant ? `${cant} ${uni}/día` : "");
              };
              return (
                <div key={habito.key} className="flex items-center gap-4 rounded-lg border border-gray-200 p-3">
                  <label className="flex items-center gap-2">
                    <Checkbox checked={hab.activo} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleHabitoChange(habito.key, "activo", e.target.checked)} />
                    <span className="font-medium text-navy-700">{habito.label}</span>
                  </label>
                  <div className="flex flex-1 items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Cantidad"
                      value={cantidad}
                      onChange={(e) => setAgua(e.target.value, unidad)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    />
                    <select
                      value={unidad}
                      onChange={(e) => setAgua(cantidad, e.target.value)}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                    >
                      <option value="vasos">Vasos/día</option>
                      <option value="ml">ml/día</option>
                    </select>
                  </div>
                </div>
              );
            }

            return (
              <div key={habito.key} className="flex items-center gap-4 rounded-lg border border-gray-200 p-3">
                <label className="flex items-center gap-2">
                  <Checkbox checked={hab.activo} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleHabitoChange(habito.key, "activo", e.target.checked)} />
                  <span className="font-medium text-navy-700">{habito.label}</span>
                </label>
                <ModalSelect
                  id={`habito-${habito.key}`}
                  extra="mb-0 flex-1"
                  placeholder="Frecuencia"
                  value={hab.frecuencia}
                  onChange={(value: string) => handleHabitoChange(habito.key, "frecuencia", value)}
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
            );
          })}
        </div>
      </Card>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Síntomas y Estilo de Vida</h3>

        <div className="mb-4">
          <p className="mb-2 text-sm font-semibold text-navy-700">Síntomas recurrentes</p>
          <div className="flex flex-wrap gap-3">
            {[
              { key: "reflujo", label: "Reflujo" },
              { key: "cefalea", label: "Cefalea" },
            ].map((s) => (
              <label key={s.key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox
                  checked={(paciente.sintomas as any)?.[s.key]}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                    setPaciente((prev) => ({
                      ...prev,
                      sintomas: { ...prev.sintomas, [s.key]: e.target.checked },
                    }))
                  }
                />
                <span className="text-sm text-navy-700">{s.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              Color de orina
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { v: "transparente", l: "Transparente", c: "bg-blue-200" },
                { v: "amarillo_claro", l: "Amarillo claro", c: "bg-yellow-200" },
                { v: "amarillo_oscuro", l: "Amarillo oscuro", c: "bg-yellow-500" },
                { v: "marron", l: "Marrón", c: "bg-amber-700" },
                { v: "rojo", l: "Rojo", c: "bg-red-500" },
              ].map((op) => (
                <button
                  key={op.v}
                  type="button"
                  onClick={() => handleInputChange("colorOrina", paciente.colorOrina === op.v ? "" : op.v)}
                  className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition ${
                    paciente.colorOrina === op.v
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                      : "border-gray-200 hover:border-gray-300 dark:border-white/10"
                  }`}
                >
                  <div className={`h-4 w-4 rounded-full ${op.c} border border-gray-300`} />
                  {op.l}
                </button>
              ))}
            </div>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              ¿Tiene ansiedad alimentaria?
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {[
                { v: false, l: "No" },
                { v: true, l: "Sí" },
              ].map((op) => (
                <button
                  key={String(op.v)}
                  type="button"
                  onClick={() => handleAnsiedadChange("activo", op.v)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    (paciente.ansiedadAlimentaria?.activo ?? false) === op.v
                      ? op.v ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300" : "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {op.l}
                </button>
              ))}
            </div>
            {(paciente.ansiedadAlimentaria?.activo ?? false) && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">Horas:</span>
                  {(paciente.ansiedadAlimentaria?.momentos ?? []).map((m, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <input
                        type="time"
                        value={m}
                        onChange={(e) => actualizarMomentoAnsiedad(i, e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      />
                      <button type="button" onClick={() => eliminarMomentoAnsiedad(i)} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                    </div>
                  ))}
                  <button type="button" onClick={agregarMomentoAnsiedad} className="rounded-lg border border-dashed border-gray-300 px-2 py-1 text-xs text-gray-500 hover:border-brand-400 hover:text-brand-500 dark:border-white/10">
                    + Hora
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">Veces/semana:</span>
                  <select
                    value={paciente.ansiedadAlimentaria?.vecesSemana ?? 0}
                    onChange={(e) => handleAnsiedadChange("vecesSemana", parseInt(e.target.value))}
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>{n} vez/veces</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              Horas de sueño
            </label>
            <input
              type="number"
              value={paciente.calidadSueno?.horas ?? ""}
              onChange={(e) => handleSuenoChange("horas", e.target.value)}
              placeholder="Ej: 7"
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              Calidad de sueño
            </label>
            <select
              value={paciente.calidadSueno?.calidad ?? ""}
              onChange={(e) => handleSuenoChange("calidad", e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
            >
              <option value="">Seleccionar</option>
              <option value="buena">Buena</option>
              <option value="regular">Regular</option>
              <option value="mala">Mala</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">
              Detalles adicionales (ansiedad / sueño)
            </label>
            <textarea
              value={paciente.detallesSintomas}
              onChange={(e) => handleInputChange("detallesSintomas", e.target.value)}
              rows={2}
              placeholder="Detalles sobre la ansiedad alimentaria o calidad de sueño..."
              className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 border-t border-gray-100 pt-4 dark:border-gray-700">
          <p className="mb-3 text-sm font-semibold text-navy-700 dark:text-white">
            Escala de Bristol (tipo de heces)
          </p>
          <img
            src="/escala de bristol.jpeg"
            alt="Escala de Bristol"
            className="mb-3 w-full rounded-lg border border-gray-200 max-w-md dark:border-white/10"
          />
          <div className="flex flex-wrap gap-2">
            {[
              { t: 1, d: "Bolas duras separadas" },
              { t: 2, d: "Salchicha con grumos" },
              { t: 3, d: "Salchicha con grietas" },
              { t: 4, d: "Salchicha lisa y suave" },
              { t: 5, d: "Trozos blandos definidos" },
              { t: 6, d: "Trozos blandos/pastosos" },
              { t: 7, d: "Líquido sin trozos sólidos" },
            ].map((item) => (
              <button
                key={item.t}
                type="button"
                onClick={() => handleInputChange("escalaBristol", paciente.escalaBristol === String(item.t) ? "" : String(item.t))}
                className={`rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition ${
                  paciente.escalaBristol === String(item.t)
                    ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                    : "border-gray-200 hover:border-gray-300 dark:border-white/10"
                }`}
              >
                Tipo {item.t}
              </button>
            ))}
          </div>
          <div className="mt-4">
            <label className="mb-1 block text-sm font-semibold text-navy-700 dark:text-white">
              Observaciones de la Escala de Bristol
            </label>
            <textarea
              value={paciente.escalaBristolObs || ""}
              onChange={(e) => handleInputChange("escalaBristolObs", e.target.value)}
              rows={3}
              placeholder="Describa observaciones sobre el tipo de heces, frecuencia, consistencia u otros detalles..."
              className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-4">
        {editandoId && (
          <button
            type="button"
            onClick={() => navigate(`/admin/paciente/${editandoId}`)}
            className="px-6 py-3 rounded-xl bg-gray-200 text-gray-700 font-medium hover:bg-gray-300 transition"
          >
            Cancelar
          </button>
        )}
        <button type="button" onClick={guardarHistoria} className="px-6 py-3 rounded-xl bg-brand-500 text-white font-medium hover:bg-brand-600 transition">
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
