export interface PlanTextos {
  [key: string]: string | string[] | undefined;
}

export interface DatosPacienteResumen {
  nombre: string;
  edad: string;
  sexo: string;
}

export interface DatosAntropometricosResumen {
  peso: number;
  talla: number;
  imc: number;
  clasificacionIMC: string;
  cintura: number;
  grasaCorporal: number;
  masaMagra: number;
  ffmi: number;
  subescapular?: number;
  suprailiaco?: number;
  bicipital?: number;
  braquial?: number;
}

export interface PorcionGrupo {
  id: string;
  nombre: string;
  cantidad: number;
}

export type Comida = "desayuno" | "meriendaAM" | "almuerzo" | "meriendaPM" | "cena";

export type GrupoDistribucion =
  | "cereales"
  | "verdurasColor"
  | "verdurasHoja"
  | "frutas"
  | "carnesAG"
  | "carnesBG"
  | "lacteos"
  | "aceites"
  | "lipidos";

/**
 * Selección estructurada de una porción dentro del ejemplo de un día de
 * alimentación: el alimento elegido en el desplegable y su porción.
 */
export interface SeleccionMenu {
  grupo: GrupoDistribucion;
  /** Alimento elegido en la flechita (nombre del catálogo). */
  alimento: string;
  /** Porción / cantidad editable, ej. "4 cucharadas" o "2 huevos". */
  porcion: string;
  /** Porción típica del alimento elegido: sirve para saber si fue modificada. */
  tipica?: string;
}

export interface EjemploComida {
  composicion: string;
  ejemplo: string;
  hora?: string;
  /** Porciones elegidas una a una (alimento + porción). */
  selecciones?: SeleccionMenu[];
}

export interface ObjetivoPlan {
  titulo: string;
  ejemplo: string;
}

export type MetodoEnergetico =
  | "mifflin"
  | "factorial"
  | "kcalkg"
  | "ingesta"
  | "personalizado";

export type TipoPesoCalculo =
  | "actual"
  | "minimo"
  | "maximo"
  | "objetivo"
  | "ajustado"
  | "personalizado";

export type ObjetivoPeso = "aumentar" | "mantener" | "reducir" | "personalizado";

export type ModoProteina = "porcentaje" | "gkg";

export type TipoCarbohidratoRegimen = "simples_complejos" | "complejos_fibra";
export type VolumenRegimen = "disminuido" | "normal" | "aumentado";
export type HorarioRegimen = "automatico" | "fraccionado" | "tres_comidas" | "concentrado";

/** Selecciones estructuradas del régimen, además del texto clínico editable. */
export interface RegimenPlan {
  tipoCarbohidratos: TipoCarbohidratoRegimen;
  fuentesProteicas: string[];
  incluirMufa: boolean;
  incluirPufa: boolean;
  horario: HorarioRegimen;
  volumen: VolumenRegimen;
  sabor: string;
}

/** Snapshot de ingesta habitual de la anamnesis asociado al plan. */
export interface IngestaHabitualResumenPlan {
  porciones: Record<string, number>;
  porcionesPorComida: Record<string, Record<string, number>>;
  kcal: number;
  proteinas: number;
  carbohidratos: number;
  lipidos: number;
}

/** Registro inmutable de cada guardado clínico relevante. */
export interface AuditoriaCambioPlan {
  fecha: string;
  usuario: string;
  cambios: string[];
  metodo?: MetodoEnergetico;
  formula?: string;
  tmbCalculada?: number;
  getEstimado?: number;
  pesoCalculoKg?: number;
  energiaCalculada?: number;
  energiaPrescrita?: number;
  macronutrientes?: {
    energia: number;
    proteinas: number;
    carbohidratos: number;
    lipidos: number;
    pctProteinas?: number;
    pctCarbohidratos?: number;
    pctLipidos?: number;
    proteinaModo?: ModoProteina;
    proteinaObjetivoGKg?: number;
  };
  clasificaciones?: {
    energetico: string;
    proteico: string;
    glucidico: string;
    lipidico: string;
  };
  regimen?: RegimenPlan;
  ingestaHabitual?: IngestaHabitualResumenPlan;
}

/** §3–§5 y §10: configuración energética, peso de cálculo y auditoría. */
export interface ConfigEnergiaPlan {
  metodo: MetodoEnergetico;
  pesoCalculo: TipoPesoCalculo;
  pesoObjetivo: number;
  pesoPersonalizado: number;
  /** Peso de referencia para el peso ajustado; 0 = auto (mínimo saludable o peso objetivo). */
  pesoReferenciaAjuste: number;
  coeficienteAjustado: number;
  factorActividad: number;
  factorClinico: number;
  kcalPorKg: number;
  ingestaHabitualKcal: number;
  /** ±% sobre la ingesta habitual (+5…+20 / −5…−20 / personalizado). */
  ajusteIngestaPct: number;
  kcalPersonalizadas: number;
  objetivoPeso: ObjetivoPeso;
  superavitPct: number;
  deficitPct: number;
  /** Kcal objetivo cuando la profesional elige un objetivo energético personalizado. */
  energiaObjetivoPersonalizada: number;
  /** Rango de "normocalórico" alrededor del mantenimiento estimado (%). */
  rangoNormoPct: number;
  /** Tolerancia de redondeo kcal↔gramos para validaciones (§9). */
  toleranciaKcalPct: number;
  /** Auditoría §10. */
  pesoCalculoKg: number;
  energiaCalculada: number;
  energiaEditadaManual: boolean;
  descripcionCalculo: string;
  tmbCalculada?: number;
  getEstimado?: number;
  energiaBase?: number;
  fechaCalculo?: string;
}

export interface Pagina2Plan {
  diagnosticoIntegrado: string;
  odin: string;
  metaProximaSesion: string;
  prescripcionDietetica: string;
  objetivos: ObjetivoPlan[];
  configEnergia?: ConfigEnergiaPlan;
  regimen?: RegimenPlan;
  ingestaHabitual?: IngestaHabitualResumenPlan;
  /** Requerimiento de agua en ml/día (método factorial: factor ml/kg × peso). */
  requerimientoAguaMl?: number;
  macronutrientes: {
    energia: number;
    proteinas: number;
    carbohidratos: number;
    lipidos: number;
    pctProteinas?: number;
    pctCarbohidratos?: number;
    pctLipidos?: number;
    proteinaModo?: ModoProteina;
    proteinaObjetivoGKg?: number;
  };
}

export interface PuntoMejorar {
  titulo: string;
  descripcion: string;
}

export interface Pagina4Plan {
  puntos: PuntoMejorar[];
  variabilidad: string;
}

export interface ObjetivoPagina {
  titulo: string;
  descripcion: string;
  /** Trazabilidad: de dónde salió el objetivo (síntoma, hallazgo, hábitos…). */
  origen?: string;
}

export interface Pagina5Plan {
  objetivos: ObjetivoPagina[];
}

export interface PlanNutricionalData {
  id: string;
  pacienteId: string;
  fecha: string;

  datosPaciente: DatosPacienteResumen;
  datosAntropometricos: DatosAntropometricosResumen;

  resumenPagina3: string[];
  pagina2: Pagina2Plan;
  pagina4: Pagina4Plan;
  pagina5: Pagina5Plan;

  porciones: PorcionGrupo[];
  distribucion: Record<Comida, Partial<Record<GrupoDistribucion, number | string>>>;
  ejemplosMenu: Record<Comida, EjemploComida>;
  hidratacion: string;
  /** Claves de fichas de patologías a adjuntar al PDF del plan. */
  fichasPatologias?: string[];
  profesionalResponsable?: string;
  auditoria?: AuditoriaCambioPlan[];
}
