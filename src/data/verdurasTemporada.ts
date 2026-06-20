// Verduras venezolanas por temporada

export interface TemporadaVerdura {
  temporada: string;
  descripcion?: string;
  verduras: { nombre: string }[];
}

export const VERDURAS_POR_TEMPORADA: TemporadaVerdura[] = [
  {
    temporada: "Todo el año",
    descripcion: "Disponibles prácticamente todo el año",
    verduras: [
      { nombre: "Tomate" },
      { nombre: "Cebolla" },
      { nombre: "Ajo" },
      { nombre: "Pimentón" },
      { nombre: "Cebollín" },
      { nombre: "Cilantro" },
      { nombre: "Perejil" },
      { nombre: "Lechuga" },
      { nombre: "Zanahoria" },
      { nombre: "Pepino" },
      { nombre: "Berenjena" },
    ],
  },
  {
    temporada: "Enero - Marzo",
    descripcion: "Verduras de inicio de año",
    verduras: [
      { nombre: "Tomate" },
      { nombre: "Cebolla" },
      { nombre: "Ajo" },
      { nombre: "Lechuga" },
      { nombre: "Zanahoria" },
      { nombre: "Pepino" },
      { nombre: "Repollo" },
      { nombre: "Acelga" },
      { nombre: "Espinaca" },
      { nombre: "Apio" },
    ],
  },
  {
    temporada: "Abril - Junio",
    descripcion: "Verduras de primavera-verano",
    verduras: [
      { nombre: "Tomate" },
      { nombre: "Cebolla" },
      { nombre: "Ajo" },
      { nombre: "Pimentón" },
      { nombre: "Berenjena" },
      { nombre: "Pepino" },
      { nombre: "Lechuga" },
      { nombre: "Ayote (calabaza)" },
      { nombre: "Remolacha" },
      { nombre: "Zanahoria" },
    ],
  },
  {
    temporada: "Julio - Septiembre",
    descripcion: "Verduras de media estación",
    verduras: [
      { nombre: "Tomate" },
      { nombre: "Cebolla" },
      { nombre: "Ajo" },
      { nombre: "Pimentón" },
      { nombre: "Berenjena" },
      { nombre: "Ayote (calabaza)" },
      { nombre: "Lechuga" },
      { nombre: "Repollo" },
      { nombre: "Coliflor" },
      { nombre: "Brócoli" },
    ],
  },
  {
    temporada: "Octubre - Diciembre",
    descripcion: "Verduras de fin de año",
    verduras: [
      { nombre: "Tomate" },
      { nombre: "Cebolla" },
      { nombre: "Ajo" },
      { nombre: "Lechuga" },
      { nombre: "Repollo" },
      { nombre: "Coliflor" },
      { nombre: "Brócoli" },
      { nombre: "Zanahoria" },
      { nombre: "Remolacha" },
      { nombre: "Acelga" },
      { nombre: "Espinaca" },
      { nombre: "Apio" },
    ],
  },
];
