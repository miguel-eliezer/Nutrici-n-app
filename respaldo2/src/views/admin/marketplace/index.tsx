import React, { useState } from "react";
import Card from "components/card";
import InputField from "components/fields/InputField";
import ModalSelect from "components/fields/ModalSelect";
import ModalSelectMedicamentos from "components/fields/ModalSelectMedicamentos";
import Checkbox from "components/checkbox";
import { MdAdd, MdDelete, MdLocalHospital } from "react-icons/md";

interface Objetivo {
  id: string;
  texto: string;
  prioridad: "alta" | "media" | "baja" | "";
  fecha: string;
}

const generarId = () => Date.now().toString() + Math.random().toString(36).slice(2, 8);

const NFTMarketplace = () => {
  const [paciente, setPaciente] = useState({
    nombre: "",
    cedula: "",
    edad: "",
    telefono: "",
    email: "",
    ocupacion: "",
    motivoConsulta: "",
    comentariosExtra: "",
    antecedentesQuirurgicos: "",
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
    objetivos: [] as Objetivo[],
  });

  
  const handleInputChange = (field: string, value: string) => {
    setPaciente((prev) => ({ ...prev, [field]: value }));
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

  const handleHabitoChange = (habito: string, field: string, value: string | boolean) => {
    setPaciente((prev) => ({
      ...prev,
      habitos: {
        ...prev.habitos,
        [habito]: { ...prev.habitos[habito as keyof typeof prev.habitos], [field]: value },
      },
    }));
  };

  
  const guardarHistoria = () => {
    // Obtener historias existentes del localStorage
    const historiasGuardadas = JSON.parse(localStorage.getItem("historiasClinicas") || "[]");

    // Crear nueva historia con ID único y fecha
    const nuevaHistoria = {
      ...paciente,
      id: Date.now(),
      fechaCreacion: new Date().toLocaleDateString(),
      horaCreacion: new Date().toLocaleTimeString(),
    };

    // Agregar al array y guardar
    historiasGuardadas.push(nuevaHistoria);
    localStorage.setItem("historiasClinicas", JSON.stringify(historiasGuardadas));

    alert("Historia clínica guardada exitosamente!");

    // Limpiar formulario después de guardar
    setPaciente({
      nombre: "",
      cedula: "",
      edad: "",
      telefono: "",
      email: "",
      ocupacion: "",
      motivoConsulta: "",
      comentariosExtra: "",
      antecedentesQuirurgicos: "",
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
      objetivos: [],
    });
  };

  const agregarObjetivo = () => {
    setPaciente((prev) => ({
      ...prev,
      objetivos: [
        ...prev.objetivos,
        { id: generarId(), texto: "", prioridad: "", fecha: "" },
      ],
    }));
  };

  const actualizarObjetivo = (id: string, campo: keyof Objetivo, valor: string) => {
    setPaciente((prev) => ({
      ...prev,
      objetivos: prev.objetivos.map((o) =>
        o.id === id ? { ...o, [campo]: valor } : o,
      ),
    }));
  };

  const eliminarObjetivo = (id: string) => {
    setPaciente((prev) => ({
      ...prev,
      objetivos: prev.objetivos.filter((o) => o.id !== id),
    }));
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
  ];

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-2xl md:text-3xl font-bold text-brand-700 text-center">HISTORIA CLÍNICA NUTRICIONAL</h2>
        <p className="text-sm text-gray-500">Camila Espinoza - Nutrición y Dietética</p>
      </div>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Datos del Paciente</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          <InputField id="nombre" label="Nombre*" extra="" placeholder="Nombre completo" variant="default" value={paciente.nombre} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("nombre", e.target.value)} />
          <InputField id="cedula" label="Cédula*" extra="" placeholder="Número de cédula" variant="default" value={paciente.cedula} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("cedula", e.target.value)} />
          <InputField id="edad" label="Edad*" extra="" placeholder="Edad en años" variant="default" type="number" value={paciente.edad} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("edad", e.target.value)} />
          <InputField id="telefono" label="Teléfono*" extra="" placeholder="Número de teléfono" variant="default" value={paciente.telefono} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("telefono", e.target.value)} />
          <InputField id="email" label="E-mail*" extra="" placeholder="correo@ejemplo.com" variant="default" type="email" value={paciente.email} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleInputChange("email", e.target.value)} />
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
        <h3 className="mb-4 text-xl font-bold text-brand-700">Motivo de Consulta / Comentarios</h3>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-sm font-semibold text-navy-700 dark:text-white">
              Motivo de consulta
            </label>
            <textarea
              placeholder="Describa el motivo por el cual el paciente acude a la consulta..."
              value={paciente.motivoConsulta}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                handleInputChange("motivoConsulta", e.target.value)
              }
              rows={3}
              className="flex w-full rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-semibold text-navy-700 dark:text-white">
              Comentarios extra / notas libres
            </label>
            <textarea
              placeholder="Observaciones adicionales o notas libres de la consulta..."
              value={paciente.comentariosExtra}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
                handleInputChange("comentariosExtra", e.target.value)
              }
              rows={3}
              className="flex w-full rounded-xl border border-gray-200 bg-white/0 p-3 text-sm outline-none dark:border-white/10 dark:text-white resize-none"
            />
          </div>
        </div>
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
          <h3 className="mb-4 text-lg font-bold text-brand-700">Antecedentes Patológicos Personales (x)</h3>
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
          <h3 className="mb-4 text-lg font-bold text-brand-700">Antecedentes Patológicos Familiares (x)</h3>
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
              ]}
            />
          </div>
        </div>
      </Card>

      <Card extra="w-full p-4">
        <h3 className="mb-4 text-xl font-bold text-brand-700">Hábitos (✓/✗)</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { key: "tabaco", label: "Tabaco" },
            { key: "alcohol", label: "Alcohol" },
            { key: "ejercicio", label: "Ejercicio físico" },
            { key: "agua", label: "Consumo de agua" },
          ].map((habito) => (
            <div key={habito.key} className="flex items-center gap-4 rounded-lg border border-gray-200 p-3">
              <label className="flex items-center gap-2">
                <Checkbox checked={paciente.habitos[habito.key as keyof typeof paciente.habitos].activo} onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleHabitoChange(habito.key, "activo", e.target.checked)} />
                <span className="font-medium text-navy-700">{habito.label}</span>
              </label>
              <ModalSelect
                id={`habito-${habito.key}`}
                extra="mb-0 flex-1"
                placeholder="Frecuencia"
                value={paciente.habitos[habito.key as keyof typeof paciente.habitos].frecuencia}
                onChange={(value: string) => handleHabitoChange(habito.key, "frecuencia", value)}
                options={[
                  { value: "Nunca", label: "Nunca" },
                  { value: "1 vez/semana", label: "1 vez por semana" },
                  { value: "2 veces/semana", label: "2 veces por semana" },
                  { value: "3 veces/semana", label: "3 veces por semana" },
                  { value: "4 veces/semana", label: "4 veces por semana" },
                  { value: "5 veces/semana", label: "5 veces por semana" },
                  { value: "6 veces/semana", label: "6 veces por semana" },
                  { value: "1 vez/día", label: "1 vez al día" },
                  { value: "2 veces/día", label: "2 veces al día" },
                  { value: "3 veces/día", label: "3 veces al día" },
                  { value: "4+ veces/día", label: "4 o más veces al día" },
                ]}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card extra="w-full p-4">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-xl font-bold text-brand-700">Objetivos del Tratamiento</h3>
          <button
            type="button"
            onClick={agregarObjetivo}
            className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
          >
            <MdAdd className="h-4 w-4" /> Agregar objetivo
          </button>
        </div>
        {paciente.objetivos.length === 0 ? (
          <p className="text-sm italic text-gray-400">
            Aún no se han definido objetivos. Haga clic en &quot;Agregar objetivo&quot; para
            registrar metas nutricionales o del paciente.
          </p>
        ) : (
          <div className="space-y-2">
            {paciente.objetivos.map((o) => (
              <div
                key={o.id}
                className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:grid-cols-12 dark:border-white/10 dark:bg-navy-700"
              >
                <input
                  type="text"
                  value={o.texto}
                  onChange={(e) => actualizarObjetivo(o.id, "texto", e.target.value)}
                  placeholder="Describir el objetivo..."
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-6"
                />
                <select
                  value={o.prioridad}
                  onChange={(e) => actualizarObjetivo(o.id, "prioridad", e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-2"
                >
                  <option value="">Prioridad</option>
                  <option value="alta">Alta</option>
                  <option value="media">Media</option>
                  <option value="baja">Baja</option>
                </select>
                <input
                  type="date"
                  value={o.fecha}
                  onChange={(e) => actualizarObjetivo(o.id, "fecha", e.target.value)}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={() => eliminarObjetivo(o.id)}
                  className="flex items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10 sm:col-span-1"
                  title="Eliminar objetivo"
                >
                  <MdDelete className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="flex justify-end gap-4">
        <button onClick={guardarHistoria} className="px-6 py-3 rounded-xl bg-brand-500 text-white font-medium hover:bg-brand-600 transition">Guardar Historia Clínica</button>
      </div>
    </div>
  );
};

export default NFTMarketplace;
