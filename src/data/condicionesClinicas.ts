export interface CondicionClinicaDef {
  clave: string;
  etiqueta: string;
  activaEvaluacionProteica: boolean;
  precargarDesde?: string;
}

export const CONDICIONES_CLINICAS: CondicionClinicaDef[] = [
  {
    clave: "enfermedadRenalCronica",
    etiqueta: "Enfermedad renal crónica",
    activaEvaluacionProteica: true,
    precargarDesde: "enfermedadRenal",
  },
  {
    clave: "enfermedadHepatica",
    etiqueta: "Enfermedad hepática",
    activaEvaluacionProteica: true,
  },
  {
    clave: "diabetesMellitus",
    etiqueta: "Diabetes mellitus",
    activaEvaluacionProteica: false,
    precargarDesde: "diabetes",
  },
  {
    clave: "dislipidemia",
    etiqueta: "Dislipidemia",
    activaEvaluacionProteica: false,
    precargarDesde: "dislipidemia",
  },
  {
    clave: "enfermedadCardiovascular",
    etiqueta: "Enfermedad cardiovascular",
    activaEvaluacionProteica: false,
  },
  {
    clave: "anemia",
    etiqueta: "Anemia",
    activaEvaluacionProteica: false,
  },
  { clave: "cancer", etiqueta: "Cáncer", activaEvaluacionProteica: false },
  {
    clave: "enfermedadesGI",
    etiqueta: "Enfermedades gastrointestinales / malabsorción",
    activaEvaluacionProteica: false,
  },
  {
    clave: "insuficienciaCardiaca",
    etiqueta: "Insuficiencia cardíaca",
    activaEvaluacionProteica: false,
  },
  {
    clave: "enfermedadesCronicasAvanzadas",
    etiqueta: "Enfermedades crónicas avanzadas",
    activaEvaluacionProteica: false,
  },
];

export interface SituacionClinicaDef {
  clave: string;
  etiqueta: string;
  activaEvaluacionProteica: boolean;
}

export const SITUACIONES_CLINICAS: SituacionClinicaDef[] = [
  { clave: "hospitalizacion", etiqueta: "Hospitalización", activaEvaluacionProteica: true },
  { clave: "cirugia", etiqueta: "Cirugía reciente o programada", activaEvaluacionProteica: true },
  { clave: "infeccion", etiqueta: "Infección importante", activaEvaluacionProteica: true },
  { clave: "sepsis", etiqueta: "Sepsis", activaEvaluacionProteica: true },
  { clave: "trauma", etiqueta: "Trauma", activaEvaluacionProteica: true },
  { clave: "quemaduras", etiqueta: "Quemaduras", activaEvaluacionProteica: true },
  { clave: "estresMetabolico", etiqueta: "Estrés metabólico elevado", activaEvaluacionProteica: true },
];

export interface ValoracionNutricionalDef {
  clave: string;
  etiqueta: string;
}

export const VALORACIONES_NUTRICIONALES: ValoracionNutricionalDef[] = [
  { clave: "perdidaPesoSignificativa", etiqueta: "Pérdida de peso significativa" },
  { clave: "ingestaInsuficienteProlongada", etiqueta: "Ingesta insuficiente prolongada" },
  { clave: "perdidaMasaMuscular", etiqueta: "Pérdida de masa muscular" },
  { clave: "edemasAscitis", etiqueta: "Edemas / ascitis" },
  { clave: "riesgoNutricionalElevado", etiqueta: "Riesgo nutricional elevado" },
  { clave: "sospechaDesnutricion", etiqueta: "Sospecha de desnutrición" },
  { clave: "perdidasProteicas", etiqueta: "Pérdidas proteicas (renal, intestinal, cutánea)" },
];

const ETIQUETA_POR_CLAVE: Record<string, string> = {};
CONDICIONES_CLINICAS.forEach((c) => { ETIQUETA_POR_CLAVE[c.clave] = c.etiqueta; });
SITUACIONES_CLINICAS.forEach((s) => { ETIQUETA_POR_CLAVE[s.clave] = s.etiqueta; });
VALORACIONES_NUTRICIONALES.forEach((v) => { ETIQUETA_POR_CLAVE[v.clave] = v.etiqueta; });

export function obtenerEtiquetasClinicas(claves: string[]): string[] {
  return claves.map((k) => ETIQUETA_POR_CLAVE[k] || k).filter(Boolean);
}
