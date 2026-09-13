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

export interface EjemploComida {
  composicion: string;
  ejemplo: string;
  hora?: string;
}

export interface ObjetivoPlan {
  titulo: string;
  ejemplo: string;
}

export interface Pagina2Plan {
  diagnosticoIntegrado: string;
  odin: string;
  metaProximaSesion: string;
  prescripcionDietetica: string;
  objetivos: ObjetivoPlan[];
  macronutrientes: {
    energia: number;
    proteinas: number;
    carbohidratos: number;
    lipidos: number;
    pctProteinas?: number;
    pctCarbohidratos?: number;
    pctLipidos?: number;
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
}
