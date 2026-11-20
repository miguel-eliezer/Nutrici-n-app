/* eslint-disable @typescript-eslint/no-explicit-any */
import { ALIMENTOS, GrupoAlimento, gruposAlimento } from "data/alimentos";

export interface FrecuenciaParseada {
  diasPorSemana: Record<string, number>;
  frutas: {
    tipos: string[];
    presupuesto: "" | "bajo" | "medio" | "alto";
    comentario: string;
  };
  gruposDetectados: { grupo: string; dias: number; cantidad: number }[];
}

const MAPEO_GRUPOS_PDF: { patron: RegExp; grupos: GrupoAlimento[] }[] = [
  { patron: /^Frutas$/i, grupos: ["frutas"] },
  { patron: /^Jugo/i, grupos: ["bebidas"] },
  { patron: /^Verduras?$/i, grupos: ["verduras"] },
  { patron: /^Vegetales?$/i, grupos: ["verduras"] },
  { patron: /^L[áa]cteos?$/i, grupos: ["lacteos"] },
  { patron: /^Prote[íi]nas?$/i, grupos: ["proteinas_animales", "proteinas_vegetales"] },
  { patron: /^Carnes?$/i, grupos: ["proteinas_animales"] },
  { patron: /^Cereales?$/i, grupos: ["cereales"] },
  { patron: /^Az[úu]cares?$/i, grupos: ["azucares"] },
  { patron: /^Grasas?$/i, grupos: ["grasas"] },
];

function limpiarNumero(s: string): number {
  const n = parseInt(s, 10);
  if (isNaN(n) || n < 0) return 0;
  if (n > 7) return 7;
  return n;
}

export function parseFrecuencia(texto: string): FrecuenciaParseada {
  const marcadorInicio = texto.search(/Frecuencia de consumo/i);
  const segmento =
    marcadorInicio === -1 ? texto : texto.slice(marcadorInicio);

  const diasPorSemana: Record<string, number> = {};
  const gruposDetectados: { grupo: string; dias: number; cantidad: number }[] = [];

  const lineas = segmento.split(/\n+/);

  for (const linea of lineas) {
    const limpio = linea.trim();
    if (!limpio) continue;

    const patronXde7 = /^([A-Za-záéíóúÁÉÍÓÚñÑ]+)\s*(\d+)\s*\/\s*7/;
    const m = limpio.match(patronXde7);
    if (!m) continue;

    const etiqueta = m[1];
    const dias = limpiarNumero(m[2]);

    for (const mapeo of MAPEO_GRUPOS_PDF) {
      if (mapeo.patron.test(etiqueta)) {
        const alimentosDelGrupo = ALIMENTOS.filter((a) =>
          gruposAlimento(a).some((g) => mapeo.grupos.includes(g.grupo)),
        );
        alimentosDelGrupo.forEach((a) => {
          diasPorSemana[a.id] = dias;
        });
        gruposDetectados.push({
          grupo: mapeo.grupos.join(", "),
          dias,
          cantidad: alimentosDelGrupo.length,
        });
        break;
      }
    }
  }

  return {
    diasPorSemana,
    frutas: {
      tipos: [],
      presupuesto: "",
      comentario: "",
    },
    gruposDetectados,
  };
}
