/* eslint-disable @typescript-eslint/no-explicit-any */
export interface ItemRecordatorio {
  id: string;
  nombre: string;
  cantidad: string;
  preparacion: string;
}

export interface TiempoComidaParseado {
  id: string;
  nombre: string;
  hora: string;
  items: ItemRecordatorio[];
}

const TIEMPOS_CONOCIDOS: { patron: RegExp; nombre: string }[] = [
  { patron: /Desayuno/i, nombre: "Desayuno" },
  { patron: /Merienda\s*AM/i, nombre: "Media mañana" },
  { patron: /Merienda\s*PM/i, nombre: "Merienda PM" },
  { patron: /Merienda\s*Gym/i, nombre: "Merienda Gym" },
  { patron: /Almuerzo/i, nombre: "Almuerzo" },
  { patron: /Cena/i, nombre: "Cena" },
  { patron: /Otros/i, nombre: "Otros" },
];

function generarId(): string {
  return "rc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function dividirEnItems(texto: string): ItemRecordatorio[] {
  if (!texto) return [];
  const limpio = texto.replace(/\s+/g, " ").trim();
  const partes = limpio
    .split(/\s*\+\s*|\s*,\s+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 1);

  return partes.map((parte) => {
    const matchCant = parte.match(
      /^(\d+\s*(?:gr|g|ml|tazas?|cdas?|cucharadas?|rebanadas?|piezas?|unidades?)?)/i,
    );
    const cantidad = matchCant ? matchCant[1].trim() : "";
    const nombre = cantidad
      ? parte.slice(cantidad.length).replace(/^[^\wáéíóúÁÉÍÓÚñÑ]+/, "").trim()
      : parte;
    return {
      id: generarId(),
      nombre: nombre || parte,
      cantidad,
      preparacion: "",
    };
  });
}

function extraerHora(bloque: string): string {
  const m = bloque.match(/\b(\d{1,2}:\d{2})\b/);
  return m ? m[1] : "";
}

export function parseRecordatorio24h(texto: string): TiempoComidaParseado[] {
  const marcadorInicio = texto.search(
    /Recordatorio\s*24\s*horas[\s\S]*?(?=Frecuencia|Evoluci[óo]n|$)/i,
  );
  if (marcadorInicio === -1) return [];

  const segmento = texto.slice(marcadorInicio);

  const indices: { idx: number; nombre: string; match: RegExpMatchArray }[] = [];
  for (const t of TIEMPOS_CONOCIDOS) {
    const re = new RegExp(
      `\\b${t.patron.source.replace(/^\/|i$/g, "")}\\s*\\d*:?\\d*`,
      "gi",
    );
    let m: RegExpExecArray | null;
    while ((m = re.exec(segmento)) !== null) {
      indices.push({ idx: m.index, nombre: t.nombre, match: m });
    }
  }

  indices.sort((a, b) => a.idx - b.idx);

  if (indices.length === 0) return [];

  const tiempos: TiempoComidaParseado[] = [];
  for (let i = 0; i < indices.length; i++) {
    const actual = indices[i];
    const siguiente = indices[i + 1];
    const inicio = actual.idx + actual.match[0].length;
    const fin = siguiente ? siguiente.idx : segmento.length;
    const bloque = segmento.slice(inicio, fin).trim();

    const hora = extraerHora(bloque);
    const items = dividirEnItems(bloque);

    tiempos.push({
      id: generarId(),
      nombre: actual.nombre,
      hora,
      items,
    });
  }

  return tiempos;
}
