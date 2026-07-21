// Frutas venezolanas por temporada
// Cada entrada: { id: string (del catálogo de alimentos), nombre: string }

export interface TemporadaFruta {
  temporada: string;
  descripcion?: string;
  frutas: { id: string; nombre: string }[];
}

export const FRUTAS_POR_TEMPORADA: TemporadaFruta[] = [
  {
    temporada: "Todo el año",
    descripcion: "Disponibles prácticamente todo el año",
    frutas: [
      { id: "cambur", nombre: "Cambur" },
      { id: "lechosa", nombre: "Lechosa" },
      { id: "piña", nombre: "Piña" },
      { id: "guayaba", nombre: "Guayaba" },
      { id: "limon", nombre: "Limón" },
      { id: "aguacate", nombre: "Aguacate" },
      { id: "parchita", nombre: "Parchita" },
      { id: "naranja", nombre: "Naranja" },
      { id: "fresa", nombre: "Fresa" },
      { id: "durazno", nombre: "Durazno" },
    ],
  },
  {
    temporada: "Enero - Marzo",
    descripcion: "Cítricos y frutas tropicales de inicio de año",
    frutas: [
      { id: "naranja", nombre: "Naranja" },
      { id: "mandarina", nombre: "Mandarina" },
      { id: "piña", nombre: "Piña" },
      { id: "lechosa", nombre: "Lechosa" },
      { id: "melon", nombre: "Melón" },
      { id: "guayaba", nombre: "Guayaba" },
      { id: "guanabana", nombre: "Guanábana" },
      { id: "cambur", nombre: "Cambur" },
      { id: "patilla", nombre: "Patilla" },
    ],
  },
  {
    temporada: "Abril - Junio",
    descripcion: "Temporada del mango y frutas de verano",
    frutas: [
      { id: "mango", nombre: "Mango" },
      { id: "nispero", nombre: "Níspero" },
      { id: "mamon", nombre: "Mamón" },
      { id: "pomalaca", nombre: "Pomalaca" },
      { id: "patilla", nombre: "Patilla" },
      { id: "lechosa", nombre: "Lechosa" },
      { id: "piña", nombre: "Piña" },
      { id: "melon", nombre: "Melón" },
      { id: "cambur", nombre: "Cambur" },
    ],
  },
  {
    temporada: "Julio - Septiembre",
    descripcion: "Frutas tropicales de media estación",
    frutas: [
      { id: "mango", nombre: "Mango" },
      { id: "guayaba", nombre: "Guayaba" },
      { id: "patilla", nombre: "Patilla" },
      { id: "melon", nombre: "Melón" },
      { id: "parchita", nombre: "Parchita" },
      { id: "guanabana", nombre: "Guanábana" },
      { id: "piña", nombre: "Piña" },
      { id: "lechosa", nombre: "Lechosa" },
      { id: "cambur", nombre: "Cambur" },
    ],
  },
  {
    temporada: "Octubre - Diciembre",
    descripcion: "Temporada fuerte de cítricos",
    frutas: [
      { id: "mandarina", nombre: "Mandarina" },
      { id: "naranja", nombre: "Naranja" },
      { id: "guayaba", nombre: "Guayaba" },
      { id: "lechosa", nombre: "Lechosa" },
      { id: "piña", nombre: "Piña" },
      { id: "cambur", nombre: "Cambur" },
      { id: "limon", nombre: "Limón" },
      { id: "parchita", nombre: "Parchita" },
      { id: "fresa", nombre: "Fresa" },
      { id: "durazno", nombre: "Durazno" },
    ],
  },
];

// Resumen rápido para consulta
export const RESUMEN_TEMPORADAS: { temporada: string; frutas: string }[] = [
  { temporada: "Ene-Mar", frutas: "Mandarina, naranja, melón, piña" },
  { temporada: "Abr-Jun", frutas: "Mango, níspero, mamón, patilla" },
  { temporada: "Jul-Sep", frutas: "Mango, guayaba, parchita" },
  { temporada: "Oct-Dic", frutas: "Mandarina, naranja, guayaba" },
];
