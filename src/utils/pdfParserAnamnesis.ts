/* eslint-disable @typescript-eslint/no-explicit-any */
export interface AnamnesisAlimentariaParseada {
  cocina: string;
  energia: string;
  preferencias: string;
  intolerancias: string;
  aversiones: string;
  chucheriasDias: number;
  chucheriasTexto: string;
  dolorTobillos: string;
}

function buscar(regex: RegExp, texto: string): string {
  const m = texto.match(regex);
  if (!m) return "";
  return (m[1] ?? "").trim();
}

function limpiar(valor: string): string {
  return valor.replace(/\s+/g, " ").trim();
}

function parsearFraseXde7(texto: string, label: string): number {
  const patron = new RegExp(`${label}\\s*(\\d+)\\s*\\/\\s*7`, "i");
  const m = texto.match(patron);
  if (!m) return 0;
  const n = parseInt(m[1], 10);
  if (isNaN(n) || n < 0 || n > 7) return 0;
  return n;
}

export function parseAnamnesisAlimentaria(
  texto: string,
): AnamnesisAlimentariaParseada {
  const cocina = limpiar(
    buscar(/[¿]Qui[ée]n cocina en casa[?]?:?\s*([^\n]+)/i, texto),
  );
  const energia = limpiar(buscar(/Energ[íi]a:?\s*([^\n]+)/i, texto));
  const preferencias = limpiar(
    buscar(/Preferencias alimentarias:?\s*([^\n]+)/i, texto),
  );
  const intolerancias = limpiar(
    buscar(/Intolerancias:?\s*([^\n]*)/i, texto),
  );
  const aversiones = limpiar(
    buscar(/Aversiones:?\s*([^\n]+)/i, texto),
  );

  const chuchDias = parsearFraseXde7(texto, "Chucher[íi]as");

  const chuchMatch = texto.match(/Chucher[íi]as\s*\d+\s*\/\s*7\s*\n?\s*([^\n]+)/i);
  const chucheriasTexto = chuchMatch ? limpiar(chuchMatch[1]) : "";

  const dolorMatch = texto.match(
    /Dolor en los tobillos cuando\s*([^\n]+)/i,
  );
  const dolorTobillos = dolorMatch ? limpiar(dolorMatch[0]) : "";

  return {
    cocina,
    energia,
    preferencias,
    intolerancias,
    aversiones,
    chucheriasDias: chuchDias,
    chucheriasTexto,
    dolorTobillos,
  };
}
