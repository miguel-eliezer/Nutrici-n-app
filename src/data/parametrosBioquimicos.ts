export interface ParametroBioquimico {
  id: string;
  valor: string;
  unidad: string;
  fecha: string;
}

export interface RangoReferencia {
  desde?: number;
  hasta?: number;
  categoria: string;
  texto: string;
}

export interface ParametroBaseDef {
  clave: string;
  etiqueta: string;
  unidadDefecto: string;
}

export interface MarcadorProteicoVisceralDef {
  clave: string;
  etiqueta: string;
  unidad: string;
  rangosTexto: { normal: string; leve: string; moderada: string; severa: string };
  umbrales: { normal: number; leve: number; moderada: number };
  normalInclusivo: boolean;
}

export interface GrupoBioquimicoDef {
  id: string;
  etiqueta: string;
  condiciones: string[];
  opcional?: boolean;
  nota?: string;
  parametros: string[];
}

export const PCR_DEF = {
  clave: "pcr",
  etiqueta: "PCR / CRP",
  unidad: "mg/L",
  umbralElevada: 10,
};

export const MARCADORES_PROTEICOS_VISCERALES: MarcadorProteicoVisceralDef[] = [
  {
    clave: "albumina",
    etiqueta: "Albúmina",
    unidad: "g/dL",
    rangosTexto: { normal: "≥3,5", leve: "2,8–3,4", moderada: "2,1–2,7", severa: "<2,1" },
    umbrales: { normal: 3.5, leve: 2.8, moderada: 2.1 },
    normalInclusivo: true,
  },
  {
    clave: "transferrina",
    etiqueta: "Transferrina",
    unidad: "mg/dL",
    rangosTexto: { normal: ">250", leve: "150–250", moderada: "100–149", severa: "<100" },
    umbrales: { normal: 250, leve: 150, moderada: 100 },
    normalInclusivo: false,
  },
  {
    clave: "prealbumina",
    etiqueta: "Prealbúmina / Transtiretina",
    unidad: "mg/dL",
    rangosTexto: { normal: ">18", leve: "15–18", moderada: "10–14", severa: "<10" },
    umbrales: { normal: 18, leve: 15, moderada: 10 },
    normalInclusivo: false,
  },
  {
    clave: "proteinaRetinol",
    etiqueta: "Proteína transportadora de retinol",
    unidad: "mg/dL",
    rangosTexto: { normal: ">2,6", leve: "2,0–2,6", moderada: "1,5–1,9", severa: "<1,5" },
    umbrales: { normal: 2.6, leve: 2.0, moderada: 1.5 },
    normalInclusivo: false,
  },
];

// ── Biblioteca de parámetros bioquímicos (crecimiento data-driven) ─────────

export interface DefinicionParametro {
  id: string;
  etiqueta: string;
  unidad: string;
  opcional?: boolean;
  rangos?: RangoReferencia[];
  nota?: string;
}

export const PARAMETROS_BIOQUIMICOS: DefinicionParametro[] = [
  // Control glucémico
  {
    id: "glucemiaAyunas",
    etiqueta: "Glucemia en ayunas",
    unidad: "mg/dL",
    rangos: [
      { hasta: 99.9, categoria: "normal", texto: "<100: normal" },
      { desde: 100, hasta: 125, categoria: "prediabetes", texto: "100–125: alteración de glucemia en ayunas / prediabetes" },
      { desde: 126, categoria: "diabetes", texto: "≥126: compatible con diabetes, sujeto a confirmación diagnóstica según contexto clínico" },
    ],
  },
  {
    id: "glucemiaPostprandial",
    etiqueta: "Glucemia 2 horas postprandial",
    unidad: "mg/dL",
    nota: "Utilizar principalmente para seguimiento del control glucémico.",
  },
  {
    id: "hba1c",
    etiqueta: "Hemoglobina glucosilada (HbA1c)",
    unidad: "%",
    rangos: [
      { hasta: 5.7, categoria: "normal", texto: "<5,7: normal" },
      { desde: 5.7, hasta: 6.5, categoria: "prediabetes", texto: "5,7–6,4: prediabetes" },
      { desde: 6.5, categoria: "diabetes", texto: "≥6,5: rango diagnóstico de diabetes, sujeto a confirmación cuando corresponda" },
    ],
    nota: "En diabetes ya diagnosticada se utiliza como indicador de control glucémico, no como diagnóstico.",
  },
  // Perfil lipídico
  { id: "colesterolTotal", etiqueta: "Colesterol total", unidad: "mg/dL", nota: "Las metas de LDL varían según el riesgo cardiovascular global; no se aplica un rango único." },
  { id: "ldl", etiqueta: "LDL-c", unidad: "mg/dL", nota: "META V. El objetivo de LDL depende del riesgo cardiovascular global del paciente." },
  { id: "hdl", etiqueta: "HDL-c", unidad: "mg/dL" },
  { id: "trigliceridos", etiqueta: "Triglicéridos", unidad: "mg/dL" },
  { id: "noHdl", etiqueta: "No-HDL colesterol", unidad: "mg/dL" },
  // Función renal
  { id: "creatinina", etiqueta: "Creatinina", unidad: "mg/dL" },
  {
    id: "egfr",
    etiqueta: "TFG / eGFR",
    unidad: "mL/min/1,73 m²",
    rangos: [
      { desde: 90, categoria: "g1", texto: "G1 (≥90): normal o alta" },
      { desde: 60, hasta: 89.9, categoria: "g2", texto: "G2 (60–89): levemente disminuida" },
      { desde: 45, hasta: 59.9, categoria: "g3a", texto: "G3a (45–59): disminución leve-moderada" },
      { desde: 30, hasta: 44.9, categoria: "g3b", texto: "G3b (30–44): disminución moderada-severa" },
      { desde: 15, hasta: 29.9, categoria: "g4", texto: "G4 (15–29): severamente disminuida" },
      { hasta: 14.9, categoria: "g5", texto: "G5 (<15): falla renal" },
    ],
  },
  {
    id: "uacr",
    etiqueta: "Relación albúmina/creatinina urinaria (ACR/UACR)",
    unidad: "mg/g",
    rangos: [
      { hasta: 29.9, categoria: "a1", texto: "A1 (<30 mg/g): normal o ligeramente aumentada" },
      { desde: 30, hasta: 300, categoria: "a2", texto: "A2 (30–300 mg/g): moderadamente aumentada" },
      { desde: 300, categoria: "a3", texto: "A3 (>300 mg/g): severamente aumentada" },
    ],
  },
  // Electrolitos y minerales (ERC)
  { id: "sodio", etiqueta: "Sodio", unidad: "mEq/L" },
  { id: "potasio", etiqueta: "Potasio", unidad: "mEq/L" },
  { id: "calcio", etiqueta: "Calcio", unidad: "mg/dL" },
  { id: "fosforo", etiqueta: "Fósforo", unidad: "mg/dL" },
  { id: "pth", etiqueta: "PTH", unidad: "pg/mL" },
  // Función hepática
  { id: "ast", etiqueta: "AST", unidad: "U/L" },
  { id: "alt", etiqueta: "ALT", unidad: "U/L" },
  { id: "ggt", etiqueta: "GGT", unidad: "U/L" },
  { id: "fa", etiqueta: "Fosfatasa alcalina (FA)", unidad: "U/L" },
  { id: "bilirrubina", etiqueta: "Bilirrubina", unidad: "mg/dL" },
  { id: "tpinr", etiqueta: "TP / INR", unidad: "seg / ratio" },
  // Anemia / hematología
  { id: "hemoglobina", etiqueta: "Hemoglobina", unidad: "g/dL" },
  { id: "hematocrito", etiqueta: "Hematocrito", unidad: "%" },
  { id: "vcm", etiqueta: "VCM", unidad: "fL" },
  { id: "ferritina", etiqueta: "Ferritina", unidad: "ng/mL" },
  { id: "hierro", etiqueta: "Hierro", unidad: "µg/dL" },
  { id: "tiac", etiqueta: "TIBC", unidad: "µg/dL" },
  { id: "saturacionTransferrina", etiqueta: "Saturación de transferrina", unidad: "%" },
  { id: "b12", etiqueta: "Vitamina B12", unidad: "pg/mL" },
  { id: "folato", etiqueta: "Folato", unidad: "ng/mL" },
  // Adicionales diabetes (opcionales según contexto clínico)
  { id: "cetonas", etiqueta: "Cetonas", unidad: "", opcional: true },
  { id: "cetonemia", etiqueta: "Cetonemia", unidad: "mmol/L", opcional: true },
  { id: "cetonuria", etiqueta: "Cetonuria", unidad: "", opcional: true },
  { id: "insulina", etiqueta: "Insulina", unidad: "µU/mL", opcional: true },
  { id: "peptidoC", etiqueta: "Péptido C", unidad: "ng/mL", opcional: true },
];

export const PARAMETROS_BIOQUIMICOS_BASE: ParametroBaseDef[] =
  PARAMETROS_BIOQUIMICOS.map((p) => ({
    clave: p.id,
    etiqueta: p.etiqueta,
    unidadDefecto: p.unidad,
  }));

export const GRUPOS_BIOQUIMICOS: GrupoBioquimicoDef[] = [
  {
    id: "controlGlucemico",
    etiqueta: "Marcadores metabólicos – Diabetes",
    condiciones: ["diabetesMellitus"],
    parametros: ["glucemiaAyunas", "glucemiaPostprandial", "hba1c"],
  },
  {
    id: "perfilLipidico",
    etiqueta: "Perfil lipídico",
    condiciones: ["diabetesMellitus", "dislipidemia", "enfermedadCardiovascular", "insuficienciaCardiaca"],
    parametros: ["colesterolTotal", "ldl", "hdl", "trigliceridos", "noHdl"],
    nota: "La interpretación NO debe basarse en un único rango fijo: las metas de LDL dependen del riesgo cardiovascular global del paciente.",
  },
  {
    id: "funcionRenalDiabetes",
    etiqueta: "Función renal (diabetes)",
    condiciones: ["diabetesMellitus"],
    parametros: ["creatinina", "egfr", "uacr"],
  },
  {
    id: "funcionRenalERC",
    etiqueta: "Función renal",
    condiciones: ["enfermedadRenalCronica"],
    parametros: ["creatinina", "egfr", "uacr", "sodio", "potasio", "calcio", "fosforo", "pth"],
    nota: "Ampliar la evaluación según estadio y contexto clínico de la ERC.",
  },
  {
    id: "funcionHepatica",
    etiqueta: "Función hepática",
    condiciones: ["enfermedadHepatica"],
    parametros: ["ast", "alt", "ggt", "fa", "bilirrubina", "albumina", "tpinr"],
    nota: "Seleccionar según la patología hepática y su estadio.",
  },
  {
    id: "anemia",
    etiqueta: "Anemia / hematología",
    condiciones: ["anemia"],
    parametros: [
      "hemoglobina",
      "hematocrito",
      "vcm",
      "ferritina",
      "hierro",
      "transferrina",
      "tiac",
      "saturacionTransferrina",
      "b12",
      "folato",
    ],
  },
  {
    id: "adicionalesDiabetes",
    etiqueta: "Parámetros adicionales (opcionales)",
    condiciones: ["diabetesMellitus"],
    opcional: true,
    parametros: ["cetonas", "cetonemia", "cetonuria", "insulina", "peptidoC"],
    nota: "Activar solo si hay síntomas, tratamiento específico o sospecha de complicaciones.",
  },

];

export function getParametroDef(id: string): DefinicionParametro | undefined {
  return PARAMETROS_BIOQUIMICOS.find((p) => p.id === id);
}
