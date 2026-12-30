export type Sexo = "masculino" | "femenino" | "";

export type CondicionMedicaKey =
  | "diabetes"
  | "resistenciaInsulina"
  | "hipertension"
  | "dislipidemia"
  | "artrosis"
  | "hipoHipertiroidismo"
  | "gastritis"
  | "sindromeMetabolico"
  | "reflujo"
  | "colitisUlceroas"
  | "enfermedadRenal"
  | "litiasisRenal"
  | "tca"
  | "somp"
  | "enfermedadHepatica"
  | "enfermedadCardiovascular"
  | "anemia"
  | "cancer"
  | "insuficienciaCardiaca"
  | "enfermedadesCronicasAvanzadas"
  | "otra"
  | "pendientePrecisar";

export interface CondicionesMedicas
  extends Record<CondicionMedicaKey, boolean> {}

export interface Objetivo {
  id: string;
  texto: string;
  prioridad: "alta" | "media" | "baja" | "";
  fecha: string;
}

export interface Habito {
  activo: boolean;
  frecuencia: string;
  /** Cantidad numérica (objetiva): cigarrillos/día, unidades/semana, min/sesión… */
  cantidad?: string;
  /** Unidad concreta de la cantidad. */
  unidad?: string;
}

export interface Habitos {
  tabaco: Habito;
  alcohol: Habito;
  ejercicio: Habito;
  agua: Habito;
}

export interface OtraComida {
  id: string;
  nombre: string;
  hora: string;
  regularidad: "fijo" | "variable" | "irregular";
}

export interface RutinaDiaria {
  horaDespertar: string;
  horaDesayuno: string;
  horaAlmuerzo: string;
  horaMerienda: string;
  horaCena: string;
  horaDormir: string;
  actividades: string;
  otrasComidas?: OtraComida[];
  intervaloEntreComidas?: string;
  ingestaNocturna?: string;
  relacionEntrenamiento?: string;
}

export interface Entrenamiento {
  id: string;
  tipo: string;
  duracionMin: string;
  diasSemana: string;
  intensidad?: "baja" | "moderada" | "alta" | "";
  /** Esfuerzo percibido del1 al10 (escala de intensidad subjetiva). */
  rpe?: string;
  horario?: string;
  observaciones?: string;
  esEstructurado?: boolean;
}

export interface Sintomas {
  reflujo: boolean;
  cefalea: boolean;
  nauseas?: boolean;
  vomitos?: boolean;
  distension?: boolean;
  dolorAbdominal?: boolean;
  diarrea?: boolean;
  estrenimiento?: boolean;
  otros?: string;
}

export interface AnsiedadAlimentaria {
  activo: boolean;
  momentos: string[];
  vecesSemana: number;
}

export interface CalidadSueno {
  horas: string;
  calidad: "buena" | "regular" | "mala" | "";
}

export interface Hidratacion {
  cantidad: string;
  unidad: "ml" | "l" | "vasos" | "botellas" | "";
  tipoBebida: string;
  estimacionTotal: string;
}

export interface CamposPoblacion {
  pediatrico?: {
    pesoNacimiento?: string;
    tallaNacimiento?: string;
    semanasGestacion?: string;
    prematuro?: boolean;
    tipoMedicion?: "longitud" | "estatura";
    responsableCuidado?: string;
  };
  adolescente?: {
    etapaDesarrollo?: string;
    observaciones?: string;
  };
  adultoMayor?: {
    polifarmacia?: boolean;
    riesgoCaidas?: boolean;
    dependenciaFuncional?: string;
    observaciones?: string;
  };
  embarazo?: {
    semanasGestacion?: string;
    fechaUltimaMenstruacion?: string;
    numeroGestas?: string;
    numeroPartos?: string;
    observaciones?: string;
  };
  lactancia?: {
    mesesLactancia?: string;
    tipoLactancia?: "exclusiva" | "mixta" | "complementaria" | "";
    observaciones?: string;
  };
}

export type TipoAntecedenteMedico =
  | "cirugia"
  | "accidente"
  | "fractura"
  | "hospitalizacion"
  | "enfermedad_cronica"
  | "otro";

export interface AntecedenteMedico {
  id: string;
  tipo: TipoAntecedenteMedico;
  descripcion: string;
  fecha?: string;
  anio?: string;
  complicaciones?: string;
  secuelas?: string;
}

export interface AntecedenteFamiliar {
  id: string;
  condicion: CondicionMedicaKey | "otra";
  otraCondicion?: string;
  parentesco: string;
  edadDiagnostico?: string;
  observaciones?: string;
}

export type EstadoMedicamento =
  | "activo"
  | "suspendido"
  | "finalizado"
  | "temporal"
  | "cronico"
  | "por_confirmar";

export type ViaAdministracion =
  | "oral"
  | "topica"
  | "inhalada"
  | "inyectable"
  | "otra";

export interface MedicamentoRegistro {
  id: string;
  principioActivo: string;
  marca?: string;
  /** Presentación / concentración referida (dato referido, no inferido). */
  presentacion?: string;
  dosis?: string;
  unidad?: string;
  via: ViaAdministracion;
  frecuencia: string;
  horario: string;
  fechaInicio?: string;
  fechaFin?: string;
  tratamientoContinuo: boolean;
  motivo: string;
  estado: EstadoMedicamento;
  prescriptor?: string;
  observaciones?: string;
  esCatalogado: boolean;
  pendienteCatalogacion?: boolean;
  catalogoId?: string;
}

export interface SuplementoRegistro {
  id: string;
  nombre: string;
  marca?: string;
  composicion?: string;
  dosis?: string;
  frecuencia?: string;
  horario?: string;
  duracion?: string;
  objetivo?: string;
  indicacion?: string;
  observaciones?: string;
  esCatalogado?: boolean;
  pendienteCatalogacion?: boolean;
  catalogoId?: string;
}

export interface ExamenBioquimico {
  id: string;
  parametro: string;
  /** ID estable del parámetro en el catálogo (cuando viene de una plantilla). */
  clave?: string;
  /** Perfil del que proviene el parámetro (HEM, REN, GLU…). */
  perfilId?: string;
  resultado: string;
  unidad: string;
  /** Referencia orientativa precargada desde el catálogo. */
  referencia?: string;
  /** Tipo de dato del catálogo (Numérico, Cualitativo, Texto, Calculado…). */
  tipoDato?: string;
  interpretacion?: "normal" | "alto" | "bajo" | "revision" | "";
  /** true si el profesional fijó la clasificación a mano (no se pisa sola). */
  interpManual?: boolean;
  /** Notas de configuración del catálogo. */
  notas?: string;
  fecha?: string;
  laboratorio?: string;
  observaciones?: string;
  archivo?: string;
  archivoNombre?: string;
}

/** Datos generales de la ficha de examen en curso (cabecera del formulario). */
export interface FichaExamenGeneral {
  perfilId?: string;
  perfilNombre?: string;
  fecha: string;
  laboratorio?: string;
  muestra?: string;
  observaciones?: string;
}

/** Ficha de examen guardada en el historial (agrupada por fecha y perfil). */
export interface GrupoExamenesHistorial {
  id: string;
  fecha: string;
  examenes: ExamenBioquimico[];
  laboratorio?: string;
  observaciones?: string;
  perfilId?: string;
  perfilNombre?: string;
  muestra?: string;
}

export type TipoSituacionClinica =
  | "hospitalizacion"
  | "cirugia_reciente"
  | "cirugia_programada"
  | "infeccion_activa"
  | "sepsis"
  | "traumatismo"
  | "quemaduras"
  | "estres_metabolico"
  | "enfermedad_aguda_descompensada"
  | "otra";

export interface SituacionClinica {
  id: string;
  tipo: TipoSituacionClinica;
  fecha?: string;
  motivo?: string;
  servicio?: string;
  diagnostico?: string;
  observaciones?: string;
}

export type FactorRiesgoKey =
  | "perdidaPeso"
  | "disminucionIngesta"
  | "perdidaMuscular"
  | "reduccionGrasa"
  | "edemasAscitis"
  | "aumentoRequerimientos"
  | "perdidasAumentadas"
  | "alteracionDeglucionMasticacion"
  | "alteracionGastrointestinal"
  | "riesgoCribado"
  | "sospechaDesnutricion"
  | "otro";

export interface FactorRiesgoDetalle {
  activo: boolean;
  detalles?: string;
  pesoHabitual?: string;
  pesoActual?: string;
  periodo?: string;
  porcentaje?: string;
  duracion?: string;
  estimacionIngesta?: string;
  causa?: string;
  metodo?: string;
  localizacion?: string;
  evolucion?: string;
}

export type EstadoValoracionNutricional =
  | "no_evaluado"
  | "sin_hallazgos"
  | "hallazgo_presente"
  | "dato_desconocido";

export interface ValoracionNutricional {
  evaluado: EstadoValoracionNutricional;
  tieneRiesgo?: boolean;
  factores: Partial<Record<FactorRiesgoKey, FactorRiesgoDetalle>>;
}

export interface ExamenesBioquimicosState {
  disponibilidad: "si" | "no" | "pendientes" | "no_dispone";
  examenes: ExamenBioquimico[];
  historial?: GrupoExamenesHistorial[];
  /** Datos generales de la ficha que se está completando. */
  ficha?: FichaExamenGeneral;
}

export type AmbitoAtencion =
  | "clinica_hospitalaria"
  | "aps"
  | "consulta_privada"
  | "nutricion_deportiva"
  | "otro"
  | "teleconsulta"
  | "visita_domiciliaria"
  | "casa_reposo"
  | "institucion_educativa"
  | "programa_comunitario"
  | "hospital_dia";

export type PoblacionObjetivo =
  | "bebe"
  | "adulto"
  | "pediatrico"
  | "adolescente"
  | "adulto_mayor"
  | "embarazo"
  | "lactancia"
  | "oncologico"
  | "bariatrico"
  | "ecnt"
  | "digestivo"
  | "tca"
  | "hormonal_femenina"
  | "deportista"
  | "vegetariano_vegano"
  | "alergias"
  | "critico_hospitalizado";

export interface DetalleCondicion {
  estadio?: string;
  datos?: string;
  observaciones?: string;
}

export interface PacienteHistoria {
  id: number;
  nombre: string;
  cedula: string;
  edad: string;
  sexo: Sexo;
  fechaNacimiento?: string;
  telefono: string;
  email: string;
  ocupacion: string;
  motivoConsulta: string;
  /** Descripción libre del motivo de consulta (cuadro de texto siempre visible). */
  motivoConsultaDetalle?: string;
  comentariosExtra?: string;
  antecedentesQuirurgicos?: string;
  antecedentesMedicos?: AntecedenteMedico[];
  antecedentesFamiliares?: AntecedenteFamiliar[];
  medicamentos: string;
  medicamentosRegistro?: MedicamentoRegistro[];
  suplementos?: SuplementoRegistro[];
  /** Selección simple de suplementos del catálogo (campo propio). */
  suplementosTexto?: string;
  alergias: string;
  intolerancias: string;
  preferencias: string;
  preferenciasAlimentos?: string[];
  aversiones: string;
  aversionesAlimentos?: string[];
  app: CondicionesMedicas;
  apf: CondicionesMedicas;
  condicionesActivas?: Partial<Record<CondicionMedicaKey, boolean>>;
  detallesCondiciones?: Partial<Record<CondicionMedicaKey, DetalleCondicion>>;
  habitos: Habitos;
  tipoPaciente?: "sitssa" | "privado";
  convenio?: string;
  ambitoAtencion?: AmbitoAtencion[];
  poblacionObjetivo?: PoblacionObjetivo[];
  objetivos: string | Objetivo[];
  fechaCreacion: string;
  horaCreacion: string;
  fechaModificacion?: string;
  horaModificacion?: string;
  proximaConsulta?: string;
  /** Se entregó la cuchara amarilla de porciones en la consulta. */
  cucharaAmarilla?: boolean;
  /** Material educativo entregado al paciente (fichas, guías…), con fecha. */
  materialEntregado?: { id: string; etiqueta: string; fecha: string }[];
  /** Sintomatología y funciones fisiológicas (ficha del PDF de propuesta). */
  sintomatologia?: import("data/sintomatologia").Sintomatologia;
  rutinaDiaria?: RutinaDiaria;
  entrenamientos?: Entrenamiento[];
  sintomas?: Sintomas;
  colorOrina?: string;
  ansiedadAlimentaria?: AnsiedadAlimentaria;
  calidadSueno?: CalidadSueno;
  hidratacion?: Hidratacion;
  detallesSintomas?: string;
  escalaBristol?: string;
  frecuenciaEvacuaciones?: string;
  situacionClinicaActual?: SituacionClinica[];
  examenesBioquimicos?: ExamenesBioquimicosState;
  valoracionNutricional?: ValoracionNutricional;
  camposPoblacion?: CamposPoblacion;
  historialConsultas?: {
    id: string;
    fecha: string;
    hora: string;
    notas?: string;
    paciente: PacienteHistoria;
  }[];

  // Campos legacy del proyecto original para compatibilidad de datos existentes
  representante?: string;
  escalaBristolObs?: string;
  antecedentesClinicos?: { condiciones: string[]; otras: string };
  situacionClinica?: { situaciones: string[]; otras: string; valoraciones: string[] };
  parametrosBioquimicos?: { id: string; valor: string; unidad: string; fecha: string }[];
  evaluarProtVisceral?: boolean;
  objetivoHbA1c?: string;
}

export const CONDICIONES_MEDICAS_LABELS: Record<CondicionMedicaKey, string> = {
  diabetes: "Diabetes",
  resistenciaInsulina: "Resistencia a la insulina",
  hipertension: "Hipertensión",
  dislipidemia: "Dislipidemia",
  artrosis: "Artrosis",
  hipoHipertiroidismo: "Hipo/hipertiroidismo",
  gastritis: "Gastritis",
  sindromeMetabolico: "Síndrome metabólico",
  reflujo: "Reflujo",
  colitisUlceroas: "Colitis ulcerosa",
  enfermedadRenal: "Enfermedad renal",
  litiasisRenal: "Litiasis renal",
  tca: "TCA",
  somp: "Síndrome Ovárico Metabólico Poliendocrino (SOMP)",
  enfermedadHepatica: "Enfermedad hepática",
  enfermedadCardiovascular: "Enfermedad cardiovascular",
  anemia: "Anemia",
  cancer: "Cáncer",
  insuficienciaCardiaca: "Insuficiencia cardíaca",
  enfermedadesCronicasAvanzadas: "Enfermedades crónicas avanzadas",
  otra: "Otra",
  pendientePrecisar: "Diagnóstico pendiente de precisar",
};

export const FACTORES_RIESGO_LABELS: Record<FactorRiesgoKey, string> = {
  perdidaPeso: "Pérdida involuntaria de peso",
  disminucionIngesta: "Disminución de ingesta",
  perdidaMuscular: "Pérdida de masa muscular",
  reduccionGrasa: "Reducción de tejido adiposo",
  edemasAscitis: "Edemas/ascitis",
  aumentoRequerimientos: "Aumento de requerimientos",
  perdidasAumentadas: "Pérdidas aumentadas",
  alteracionDeglucionMasticacion: "Alteración de deglución/masticación",
  alteracionGastrointestinal: "Alteración gastrointestinal",
  riesgoCribado: "Riesgo por herramienta de cribado",
  sospechaDesnutricion: "Sospecha de desnutrición",
  otro: "Otro",
};

export const TIPOS_SITUACION_CLINICA_LABELS: Record<TipoSituacionClinica, string> =
  {
    hospitalizacion: "Hospitalización",
    cirugia_reciente: "Cirugía reciente",
    cirugia_programada: "Cirugía programada",
    infeccion_activa: "Infección activa",
    sepsis: "Sepsis",
    traumatismo: "Traumatismo",
    quemaduras: "Quemaduras",
    estres_metabolico: "Estrés metabólico elevado",
    enfermedad_aguda_descompensada: "Enfermedad aguda descompensada",
    otra: "Otra",
  };

export const AMBITO_ATENCION_LABELS: Record<AmbitoAtencion, string> = {
  clinica_hospitalaria: "Atención clínica/hospitalaria",
  aps: "APS",
  consulta_privada: "Consulta privada",
  nutricion_deportiva: "Nutrición deportiva",
  otro: "Otro",
  teleconsulta: "Teleconsulta / Virtual",
  visita_domiciliaria: "Visita domiciliaria",
  casa_reposo: "Casa de reposo / Geriátrico",
  institucion_educativa: "Institución educativa",
  programa_comunitario: "Programa comunitario / CPS",
  hospital_dia: "Hospital día / Urgencias",
};

/**
 * Ámbitos de atención que pueden llevar ficha educativa asociada
 * (son los que efectivamente puede tener un paciente en su historia).
 */
export const AMBITOS_CON_FICHA: AmbitoAtencion[] = [
  "clinica_hospitalaria",
  "aps",
  "consulta_privada",
  "nutricion_deportiva",
  "teleconsulta",
  "visita_domiciliaria",
  "casa_reposo",
  "institucion_educativa",
  "programa_comunitario",
  "hospital_dia",
];

/**
 * Poblaciones objetivo (tipo de paciente) que pueden llevar ficha educativa
 * asociada (las5 por edad se calculan solas; el resto se elige a mano).
 */
export const POBLACIONES_CON_FICHA: PoblacionObjetivo[] = [
  "bebe",
  "adulto",
  "pediatrico",
  "adolescente",
  "adulto_mayor",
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

export const POBLACION_OBJETIVO_LABELS: Record<PoblacionObjetivo, string> = {
  bebe: "Bebé (menor de 1 año)",
  adulto: "Adulto (20 a 59 años)",
  pediatrico: "Pediátrico (1 a 11 años)",
  adolescente: "Adolescente (12 a 19 años)",
  adulto_mayor: "Adulto mayor (60 años o más)",
  embarazo: "Embarazo",
  lactancia: "Lactancia",
  oncologico: "Paciente Oncológico",
  bariatrico: "Paciente Bariátrico / Post-cirugía",
  ecnt: "Enfermedades Crónicas No Transmisibles",
  digestivo: "Salud Digestiva / Gastrointestinal",
  tca: "Trastornos de la Conducta Alimentaria",
  hormonal_femenina: "Salud Hormonal y Femenina",
  deportista: "Deportista/Fitness",
  vegetariano_vegano: "Alimentación Vegetariana / Vegana",
  alergias: "Alergias e Intolerancias Alimentarias",
  critico_hospitalizado: "Paciente Crítico / Hospitalizado",
};

export const VIA_ADMINISTRACION_LABELS: Record<ViaAdministracion, string> = {
  oral: "Oral",
  topica: "Tópica",
  inhalada: "Inhalada",
  inyectable: "Inyectable",
  otra: "Otra",
};

export const ESTADO_MEDICAMENTO_LABELS: Record<EstadoMedicamento, string> = {
  activo: "Activo",
  suspendido: "Suspendido",
  finalizado: "Finalizado",
  temporal: "Temporal",
  cronico: "Crónico",
  por_confirmar: "Por confirmar",
};

export const TIPO_ANTECEDENTE_LABELS: Record<TipoAntecedenteMedico, string> = {
  cirugia: "Cirugía",
  accidente: "Accidente",
  fractura: "Fractura",
  hospitalizacion: "Hospitalización",
  enfermedad_cronica: "Enfermedad crónica",
  otro: "Otro",
};
