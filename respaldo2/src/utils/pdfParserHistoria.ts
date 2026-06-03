/* eslint-disable @typescript-eslint/no-explicit-any */
export interface HistoriaClinicaParseada {
  nutricionista: string;
  fechaPrimeraConsulta: string;
  nombre: string;
  edad: string;
  fechaNacimiento: string;
  sexo: "masculino" | "femenino" | "";
  motivoConsulta: string;

  patologias: Record<string, boolean>;
  antecedentesQuirurgicos: string;
  fechaOperacion: string;
  comentariosExtra: string;

  antecedentesFamiliares: {
    abuela: string;
    madre: string;
    hermano: string;
    padre: string;
  };

  medicamentos: string;
  suplementos: string;

  ocupacion: string;
  estiloVidaNarrativo: string;

  digestivas: {
    heces: string;
    bristol: string;
    cefalea: string;
    opbx: string;
    reflujo: string;
    hidratacion: string;
    orina: string;
    ansiedad: string;
  };
}

const PATOLOGIAS_CONOCIDAS = [
  "Dislipidemia",
  "Hipertensión",
  "HTA",
  "Diabetes",
  "DM",
  "Diabetes tipo 2",
  "Diabetes tipo 1",
  "Hipotiroidismo",
  "Hipertiroidismo",
  "Obesidad",
  "Sobrepeso",
  "Síndrome metabólico",
  "Sindrome metabolico",
  "Celiaquía",
  "Celiaquia",
  "Anemia",
  "Asma",
  "EPOC",
  "Cardiopatía",
  "Cardiopatia",
  "Insuficiencia renal",
  "Hígado graso",
  "Higado graso",
  "Gastritis",
  "Colon irritable",
  "SII",
];

function buscar(regex: RegExp, texto: string): string {
  const m = texto.match(regex);
  if (!m) return "";
  return (m[1] ?? "").trim();
}

function limpiar(valor: string): string {
  return valor.replace(/\s+/g, " ").trim();
}

function normalizarSexo(s: string): "masculino" | "femenino" | "" {
  const v = s.trim().toUpperCase();
  if (v.startsWith("M")) return "masculino";
  if (v.startsWith("F")) return "femenino";
  return "";
}

function parsearPatologias(texto: string): Record<string, boolean> {
  const patologias: Record<string, boolean> = {};
  const seccion = texto.match(
    /Patolog[íi]as personales actuales:?\s*([\s\S]*?)(?=Antecedentes familiares|$)/i,
  );
  if (!seccion) return patologias;

  const bloque = seccion[1].toLowerCase();
  for (const p of PATOLOGIAS_CONOCIDAS) {
    if (bloque.includes(p.toLowerCase())) {
      const key = p.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, "");
      patologias[key] = true;
    }
  }
  return patologias;
}

function parsearAntecedentesFamiliares(texto: string) {
  const familia: Record<string, string> = {
    abuela: "",
    madre: "",
    hermano: "",
    padre: "",
  };

  for (const key of Object.keys(familia)) {
    const patron = new RegExp(
      `-\\s*${key}\\s*:?\\s*([^\\n]+)`,
      "i",
    );
    const v = buscar(patron, texto);
    familia[key] = limpiar(v);
  }
  return familia;
}

function parsearEstiloVidaNarrativo(texto: string): string {
  const m = texto.match(/Se despierta[\s\S]*?(?=Ocupaci[óo]n|Operaci[óo]n|$)/i);
  if (m) return limpiar(m[0]);
  const m2 = texto.match(/4\.\s*Estilo de vida\s*([\s\S]*?)(?=5\.|6\.|Ocupaci[óo]n|$)/i);
  if (m2) return limpiar(m2[1]);
  return "";
}

function parsearOperacion(texto: string): {
  texto: string;
  fecha: string;
} {
  const m = texto.match(/Operaci[óo]n\s*;?\s*([^\n]+)/i);
  if (!m) return { texto: "", fecha: "" };
  const raw = limpiar(m[1]);
  if (raw.toLowerCase() === "no" || raw === "-") return { texto: "No", fecha: "" };
  return { texto: raw, fecha: "" };
}

function parsearDigestivas(texto: string) {
  const get = (label: string) => {
    const patron = new RegExp(
      `${label}\\s*:?\\s*([^\\n]+)`,
      "i",
    );
    return limpiar(buscar(patron, texto));
  };
  return {
    heces: get("Heces"),
    bristol: get("Escala Bristol"),
    cefalea: get("Cefalea"),
    opbx: get("Opbx"),
    reflujo: get("Reflujo"),
    hidratacion: get("Hidrataci[óo]n"),
    orina: get("Orina"),
    ansiedad: get("Ansiedad"),
  };
}

export function parseHistoriaClinica(texto: string): HistoriaClinicaParseada {
  const nutricionista = limpiar(
    buscar(/Nutricionista:\s*([^\n]+)/i, texto),
  );
  const fechaPrimeraConsulta = limpiar(
    buscar(/Fecha primera consulta:?\s*([^\n]+)/i, texto),
  );

  const nombre = limpiar(buscar(/Nombre completo:?\s*([^\n]+)/i, texto));

  const edadCompleto = buscar(
    /Edad\s*a[ñn]os?:?\s*(\d+)\s*(\d{2}\/\d{2}\/\d{4})?/i,
    texto,
  );
  const partes = edadCompleto.split(/\s+/);
  const edad = partes[0] ?? "";
  const fechaNacimiento = partes[1] ?? "";

  const sexoRaw = limpiar(buscar(/Sexo:?\s*([MF])/i, texto));

  const motivoConsulta = limpiar(
    buscar(/Motivo de consulta:?\s*([^\n]+)/i, texto),
  );

  const patologias = parsearPatologias(texto);
  const antecedentesQuirurgicos = "";
  const operacion = parsearOperacion(texto);
  const comentariosExtra = operacion.texto
    ? operacion.texto.toLowerCase() === "no"
      ? "Sin operaciones previas"
      : `Operación: ${operacion.texto}`
    : "";

  const antecedentesFamiliares: HistoriaClinicaParseada["antecedentesFamiliares"] =
    parsearAntecedentesFamiliares(texto) as HistoriaClinicaParseada["antecedentesFamiliares"];

  const medicamentos = limpiar(
    buscar(/Medicamentos:?\s*([^\n]+)/i, texto),
  );
  const suplementos = limpiar(buscar(/Suplementos:?\s*([^\n]+)/i, texto));

  const ocupacion = limpiar(buscar(/Ocupaci[óo]n:?\s*([^\n]+)/i, texto));
  const estiloVidaNarrativo = parsearEstiloVidaNarrativo(texto);

  const digestivas = parsearDigestivas(texto);

  return {
    nutricionista,
    fechaPrimeraConsulta,
    nombre,
    edad,
    fechaNacimiento,
    sexo: normalizarSexo(sexoRaw),
    motivoConsulta,
    patologias,
    antecedentesQuirurgicos,
    fechaOperacion: operacion.fecha,
    comentariosExtra,
    antecedentesFamiliares,
    medicamentos,
    suplementos,
    ocupacion,
    estiloVidaNarrativo,
    digestivas,
  };
}
