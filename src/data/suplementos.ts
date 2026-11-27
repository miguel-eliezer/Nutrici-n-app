export interface SuplementoCatalogo {
  id: string;
  nombre: string;
  marcas?: string[];
  composicion?: string;
  objetivo?: string;
  indicacion?: string;
  poblacion?: string;
  contraindicaciones?: string[];
  precauciones?: string[];
  interacciones?: string[];
  recomendacionesUso?: string;
  fuente?: string;
  fechaRevision?: string;
  fichaEducativa?: boolean;
}

export const SUPLEMENTOS_CATALOGO: SuplementoCatalogo[] = [
  {
    id: "omega3",
    nombre: "Omega-3 (EPA/DHA)",
    marcas: ["Nordic Naturals", "Now Foods", "Solgar"],
    composicion: "Ácidos grasos omega-3 (EPA y DHA)",
    objetivo: "Apoyo cardiovascular, antiinflamatorio y neurológico",
    indicacion: "Personas con ingestas bajas de pescado o requerimientos específicos",
    poblacion: "Adultos; dosis pediátrica con supervisión",
    contraindicaciones: ["Hipersensibilidad a pescado/mariscos (si proviene de estos)"],
    precauciones: ["Mayor riesgo de sangrado si se usa con anticoagulantes"],
    interacciones: ["Puede potenciar efecto de anticoagulantes orales"],
    recomendacionesUso: "Tomar con las comidas para mejor absorción",
    fuente: "NIH Office of Dietary Supplements",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "vitamina_d",
    nombre: "Vitamina D",
    marcas: ["Vigantoletten", "Now Foods", "Nature Made"],
    composicion: "Colecalciferol (D3) o ergocalciferol (D2)",
    objetivo: "Mantenimiento de huesos, función inmune y metabólica",
    indicacion: "Deficiencia documentada o baja exposición solar",
    poblacion: "Adultos, adultos mayores, embarazo bajo indicación",
    contraindicaciones: ["Hipercalcemia", "Sarcoidosis activa"],
    precauciones: ["Monitorear en uso prolongado o altas dosis"],
    interacciones: ["Orlistat y colestiramina reducen absorción"],
    recomendacionesUso: "Tomar con alimento que contenga grasa",
    fuente: "Endocrine Society",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "calcio",
    nombre: "Calcio",
    marcas: ["Caltrate", "Citracal", "Os-Cal"],
    composicion: "Carbonato o citrato de calcio",
    objetivo: "Mantenimiento de masa ósea",
    indicacion: "Baja ingesta de calcio, osteoporosis, adulto mayor",
    poblacion: "Adultos, adultos mayores, embarazo/lactancia bajo indicación",
    contraindicaciones: ["Hipercalcemia", "Litiasis cálcica recurrente"],
    precauciones: ["Dosis altas pueden interferir con absorción de hierro y zinc"],
    interacciones: ["Levotiroxina, fluoroquinolonas, bisfosfonatos: separar al menos 4 h"],
    recomendacionesUso: "Dividir dosis si supera 500 mg de calcio elemental",
    fuente: "NOF / NIH",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "hierro",
    nombre: "Hierro",
    marcas: ["Fero-Gradumet", "Fefol", "Solgar Gentle Iron"],
    composicion: "Sulfato, gluconato o bisglicinato ferroso",
    objetivo: "Corrección o prevención de anemia ferropénica",
    indicacion: "Deficiencia confirmada o riesgo elevado",
    poblacion: "Mujeres en edad fértil, embarazo, lactancia, pediatría bajo control",
    contraindicaciones: ["Hemocromatosis", "talasemia mayor sin indicación"],
    precauciones: ["Sobredosis accidental en niños puede ser grave"],
    interacciones: ["Levotiroxina, antibióticos, inhibidores de bomba de protones"],
    recomendacionesUso: "Tomar con jugo de naranja; evitar café, té, lácteos cerca de la dosis",
    fuente: "WHO / NIH",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "magnesio",
    nombre: "Magnesio",
    marcas: ["Nature Made", "Doctor's Best", "Now Foods"],
    composicion: "Óxido, citrato o glicinato de magnesio",
    objetivo: "Función muscular, nerviosa y metabólica",
    indicacion: "Deficiencia, calambres, migraña (bajo supervisión)",
    poblacion: "Adultos",
    contraindicaciones: ["Insuficiencia renal grave", "miastenia gravis"],
    precauciones: ["Dosis altas pueden causar diarrea"],
    interacciones: ["Bisfosfonatos, antibióticos de quinolona/tetraciclina: separar"],
    recomendacionesUso: "Tomar con alimento si causa molestias gastrointestinales",
    fuente: "NIH ODS",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "probióticos",
    nombre: "Probióticos",
    marcas: ["Align", "Culturelle", "Bio-K+"],
    composicion: "Mezclas de cepas de Lactobacillus y Bifidobacterium",
    objetivo: "Apoyo a la microbiota intestinal",
    indicacion: "Trastornos funcionales intestinales, uso reciente de antibióticos",
    poblacion: "Adultos; población pediátrica e inmunocomprometida con precaución",
    contraindicaciones: ["Inmunosupresión severa, catéter central"],
    precauciones: ["Usar con precaución en pacientes inmunocomprometidos"],
    interacciones: ["Antibióticos pueden reducir viabilidad: separar al menos 2 h"],
    recomendacionesUso: "Conservar según indicaciones del producto; tomar regularmente",
    fuente: "WGO / ESPGHAN",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "creatina",
    nombre: "Creatina monohidratada",
    marcas: ["Creapure", "Optimum Nutrition", "Thorne"],
    composicion: "Creatina monohidratada",
    objetivo: "Apoyo a rendimiento deportivo de alta intensidad",
    indicacion: "Atletas de fuerza/potencia bajo plan de entrenamiento",
    poblacion: "Adultos sanos",
    contraindicaciones: ["Enfermedad renal preexistente no evaluada"],
    precauciones: ["Mantener hidratación adecuada"],
    interacciones: ["No interacciones nutricionales relevantes documentadas"],
    recomendacionesUso: "Dosis de mantenimiento de 3-5 g/día; no requiere fase de carga obligatoria",
    fuente: "ISSN Position Stand",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "proteina_polvo",
    nombre: "Proteína en polvo",
    marcas: ["Whey Protein", "PlantFusion", "Optimum Nutrition"],
    composicion: "Proteína de suero, caseína o vegetal",
    objetivo: "Alcanzar requerimientos proteicos",
    indicacion: "Requerimientos elevados o dificultad para cubrir con alimentos",
    poblacion: "Adultos; embarazo/lactancia bajo indicación",
    contraindicaciones: ["Alergia al componente proteico (lactosa, soja, etc.)"],
    precauciones: ["No sustituye una dieta equilibrada"],
    interacciones: ["Levadopac (levodopa): proteínas pueden interferir"],
    recomendacionesUso: "Distribuir en comidas/meriendas; elegir según tolerancia",
    fuente: "AND / IOC",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
];

export function buscarSuplementoCatalogo(termino: string): SuplementoCatalogo[] {
  const t = termino.toLowerCase().trim();
  if (!t) return [];
  return SUPLEMENTOS_CATALOGO.filter(
    (s) =>
      s.nombre.toLowerCase().includes(t) ||
      (s.composicion || "").toLowerCase().includes(t) ||
      (s.marcas || []).some((m) => m.toLowerCase().includes(t)),
  );
}

export function obtenerSuplementoCatalogoPorId(
  id: string,
): SuplementoCatalogo | undefined {
  return SUPLEMENTOS_CATALOGO.find((s) => s.id === id);
}
