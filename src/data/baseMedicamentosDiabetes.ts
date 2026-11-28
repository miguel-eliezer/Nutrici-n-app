/**
 * BASE DE DATOS DE MEDICAMENTOS — Diabetes mellitus v1.2 (formato unificado).
 * Transcripción del documento "Base_datos_medicamentos_diabetes_v1_2_formato_unificado".
 *
 * Documento de apoyo del programa nutricional: NO prescribe ni calcula dosis.
 * La dosis indicada por el paciente se registra como dato referido en la
 * historia clínica, nunca se infiere a partir de la presentación.
 *
 * IMPORTANTE: las marcas y presentaciones son pistas pendientes de verificación.
 * `verificado: false` significa "por verificar": confirmar composición,
 * concentración, fabricante y presentación en una fuente fiable antes de
 * activar la opción en el software.
 */

export type GrupoMedicamentoDiabetes =
  | "antidiabetico_oral"
  | "combinacion_fija"
  | "glp1"
  | "insulina";

export const GRUPOS_DIABETES_LABELS: Record<GrupoMedicamentoDiabetes, string> = {
  antidiabetico_oral: "1. Antidiabéticos orales",
  combinacion_fija: "2. Combinaciones fijas",
  glp1: "3. Agonistas del receptor GLP-1",
  insulina: "4. Insulinas",
};

export interface MedicamentoDiabetes {
  /** ID del documento (MED-DM-001 … MED-DM-029). */
  id: string;
  grupo: GrupoMedicamentoDiabetes;
  /** Nombre con el que se busca y se guarda en la historia clínica. */
  principioActivo: string;
  /** Clase farmacológica o perfil de acción. */
  clase: string;
  /** Todos los principios activos (en combinaciones fijas hay más de uno). */
  componentes: string[];
  /** Marcas confirmadas en el documento; vacío = "por verificar". */
  nombresComerciales: string[];
  presentaciones: string[];
  /** Nota de verificación / aclaratoria de marcas o presentaciones. */
  nota?: string;
  consideracionNutricional: string;
  /** Ficha educativa propuesta en el documento (no implica adjuntarla). */
  /** False = "por verificar" (R5 del documento). */
  verificado: boolean;
}

export const BASE_MEDICAMENTOS_DIABETES: MedicamentoDiabetes[] = [
  // ── 1. Antidiabéticos orales ────────────────────────────────────────────
  {
    id: "MED-DM-001",
    grupo: "antidiabetico_oral",
    principioActivo: "Metformina",
    clase: "Biguanida",
    componentes: ["Metformina"],
    nombresComerciales: ["Genéricos"],
    presentaciones: ["500 mg", "850 mg"],
    nota: "Marcas locales por verificar; confirmar liberación prolongada y otras concentraciones.",
    consideracionNutricional:
      "Molestias gastrointestinales; suele tolerarse mejor con comida según producto. Considerar vitamina B12 en uso prolongado según riesgo clínico.",
    verificado: false,
  },
  {
    id: "MED-DM-002",
    grupo: "antidiabetico_oral",
    principioActivo: "Glimepirida",
    clase: "Sulfonilurea",
    componentes: ["Glimepirida"],
    nombresComerciales: [],
    presentaciones: ["1 mg", "2 mg", "3 mg", "4 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Riesgo de hipoglucemia, especialmente si se omiten o retrasan comidas.",
    verificado: false,
  },
  {
    id: "MED-DM-003",
    grupo: "antidiabetico_oral",
    principioActivo: "Gliclazida",
    clase: "Sulfonilurea",
    componentes: ["Gliclazida"],
    nombresComerciales: [],
    presentaciones: [
      "80 mg (liberación inmediata)",
      "30 mg (liberación modificada)",
      "60 mg (liberación modificada)",
    ],
    nota: "Confirmar formulación localmente.",
    consideracionNutricional:
      "Riesgo de hipoglucemia; diferenciar formulación inmediata y modificada.",
    verificado: false,
  },
  {
    id: "MED-DM-004",
    grupo: "antidiabetico_oral",
    principioActivo: "Glibenclamida",
    clase: "Sulfonilurea",
    componentes: ["Glibenclamida", "Gliburida"],
    nombresComerciales: [],
    presentaciones: ["5 mg"],
    nota: "Marca local por verificar. Glibenclamida / gliburida: mismo fármaco con otro nombre.",
    consideracionNutricional:
      "Riesgo de hipoglucemia potencialmente prolongada; atención a ingesta insuficiente y comidas omitidas.",
    verificado: false,
  },
  {
    id: "MED-DM-005",
    grupo: "antidiabetico_oral",
    principioActivo: "Sitagliptina",
    clase: "Inhibidor DPP-4",
    componentes: ["Sitagliptina"],
    nombresComerciales: ["Sitap"],
    presentaciones: ["50 mg"],
    nota: "Verificar concentración y presentación; otras concentraciones por confirmar.",
    consideracionNutricional:
      "Riesgo de hipoglucemia bajo en monoterapia; aumenta con insulina o sulfonilureas. Ajustes clínicos pueden depender de la función renal.",
    verificado: false,
  },
  {
    id: "MED-DM-006",
    grupo: "antidiabetico_oral",
    principioActivo: "Linagliptina",
    clase: "Inhibidor DPP-4",
    componentes: ["Linagliptina"],
    nombresComerciales: [],
    presentaciones: ["5 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Bajo riesgo de hipoglucemia en monoterapia; revisar combinaciones.",
    verificado: false,
  },
  {
    id: "MED-DM-007",
    grupo: "antidiabetico_oral",
    principioActivo: "Vildagliptina",
    clase: "Inhibidor DPP-4",
    componentes: ["Vildagliptina"],
    nombresComerciales: [],
    presentaciones: ["50 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Riesgo de hipoglucemia generalmente bajo en monoterapia; revisar combinación con otros agentes.",
    verificado: false,
  },
  {
    id: "MED-DM-008",
    grupo: "antidiabetico_oral",
    principioActivo: "Empagliflozina",
    clase: "Inhibidor SGLT2",
    componentes: ["Empagliflozina"],
    nombresComerciales: ["Actumir", "Empaglu", "Izaban"],
    presentaciones: ["10 mg", "25 mg"],
    nota: "Listados de Farmatodo Venezuela; confirmar producto exacto.",
    consideracionNutricional:
      "Aumenta diuresis; vigilar hidratación. Enfermedad aguda, ayuno prolongado o deshidratación pueden aumentar el riesgo de cetoacidosis en pacientes predispuestos.",
    verificado: false,
  },
  {
    id: "MED-DM-009",
    grupo: "antidiabetico_oral",
    principioActivo: "Dapagliflozina",
    clase: "Inhibidor SGLT2",
    componentes: ["Dapagliflozina"],
    nombresComerciales: [],
    presentaciones: ["5 mg", "10 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Considerar hidratación, diuresis y factores predisponentes a cetoacidosis.",
    verificado: false,
  },
  {
    id: "MED-DM-010",
    grupo: "antidiabetico_oral",
    principioActivo: "Canagliflozina",
    clase: "Inhibidor SGLT2",
    componentes: ["Canagliflozina"],
    nombresComerciales: [],
    presentaciones: ["100 mg", "300 mg"],
    nota: "No confirmada localmente; verificar comercialización en Venezuela.",
    consideracionNutricional:
      "Consideraciones de hidratación y situaciones predisponentes a cetoacidosis.",
    verificado: false,
  },
  {
    id: "MED-DM-011",
    grupo: "antidiabetico_oral",
    principioActivo: "Pioglitazona",
    clase: "Tiazolidinediona",
    componentes: ["Pioglitazona"],
    nombresComerciales: [],
    presentaciones: ["15 mg", "30 mg", "45 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Puede asociarse con aumento de peso y retención de líquidos; registrar cambios relevantes.",
    verificado: false,
  },
  {
    id: "MED-DM-012",
    grupo: "antidiabetico_oral",
    principioActivo: "Acarbosa",
    clase: "Inhibidor alfa-glucosidasa",
    componentes: ["Acarbosa"],
    nombresComerciales: [],
    presentaciones: ["50 mg", "100 mg"],
    nota: "Marcas venezolanas por verificar.",
    consideracionNutricional:
      "Gases, distensión y diarrea; relación con comidas según indicación.",
    verificado: false,
  },

  // ── 3. Agonistas del receptor GLP-1 ─────────────────────────────────────
  {
    id: "MED-DM-013",
    grupo: "glp1",
    principioActivo: "Semaglutida",
    clase: "Agonista GLP-1",
    componentes: ["Semaglutida"],
    nombresComerciales: [],
    presentaciones: ["Formulación oral", "Formulación inyectable"],
    nota: "Marca y producto local por verificar; registrar por separado con concentración y presentación exactas.",
    consideracionNutricional:
      "Puede reducir el apetito y causar síntomas gastrointestinales; vigilar ingesta, hidratación, tolerancia y evolución ponderal.",
    verificado: false,
  },
  {
    id: "MED-DM-014",
    grupo: "glp1",
    principioActivo: "Liraglutida",
    clase: "Agonista GLP-1",
    componentes: ["Liraglutida"],
    nombresComerciales: [],
    presentaciones: ["Pluma inyectable"],
    nota: "Marca y producto local por verificar; concentración por verificar.",
    consideracionNutricional:
      "Puede reducir el apetito y causar síntomas gastrointestinales; revisar suficiencia de ingesta e hidratación.",
    verificado: false,
  },
  {
    id: "MED-DM-015",
    grupo: "glp1",
    principioActivo: "Dulaglutida",
    clase: "Agonista GLP-1",
    componentes: ["Dulaglutida"],
    nombresComerciales: [],
    presentaciones: ["Pluma inyectable"],
    nota: "Marca y producto local por verificar; presentación por verificar.",
    consideracionNutricional:
      "Puede causar náuseas, vómitos, diarrea o reducción del apetito.",
    verificado: false,
  },

  // ── 4. Insulinas ────────────────────────────────────────────────────────
  {
    id: "MED-DM-016",
    grupo: "insulina",
    principioActivo: "Insulina humana regular",
    clase: "Acción corta",
    componentes: ["Insulina humana regular"],
    nombresComerciales: [],
    presentaciones: ["U-100"],
    nota: "Marca comercial local por verificar; verificar vial/dispositivo.",
    consideracionNutricional:
      "Coordinar con comidas según pauta; riesgo de hipoglucemia si la ingesta se retrasa u omite.",
    verificado: false,
  },
  {
    id: "MED-DM-017",
    grupo: "insulina",
    principioActivo: "Insulina NPH",
    clase: "Acción intermedia",
    componentes: ["Insulina NPH"],
    nombresComerciales: [],
    presentaciones: ["U-100"],
    nota: "Marca comercial local por verificar; verificar vial/pluma.",
    consideracionNutricional:
      "Tiene un pico más marcado; coordinación con comidas y vigilancia de hipoglucemia.",
    verificado: false,
  },
  {
    id: "MED-DM-018",
    grupo: "insulina",
    principioActivo: "Insulina lispro",
    clase: "Acción rápida",
    componentes: ["Insulina lispro"],
    nombresComerciales: [],
    presentaciones: ["U-100", "U-200 (según producto)"],
    nota: "Marca comercial local por verificar.",
    consideracionNutricional:
      "Relación estrecha con comidas/carbohidratos; riesgo de hipoglucemia.",
    verificado: false,
  },
  {
    id: "MED-DM-019",
    grupo: "insulina",
    principioActivo: "Insulina aspart",
    clase: "Acción rápida",
    componentes: ["Insulina aspart"],
    nombresComerciales: [],
    presentaciones: ["U-100"],
    nota: "Marca comercial local por verificar; verificar formulación y dispositivo.",
    consideracionNutricional: "Coordinar con comidas y actividad física.",
    verificado: false,
  },
  {
    id: "MED-DM-020",
    grupo: "insulina",
    principioActivo: "Insulina glulisina",
    clase: "Acción rápida",
    componentes: ["Insulina glulisina"],
    nombresComerciales: [],
    presentaciones: ["U-100"],
    nota: "Marca comercial local por verificar.",
    consideracionNutricional: "Relación con comidas y riesgo de hipoglucemia.",
    verificado: false,
  },
  {
    id: "MED-DM-021",
    grupo: "insulina",
    principioActivo: "Insulina glargina",
    clase: "Basal prolongada",
    componentes: ["Insulina glargina"],
    nombresComerciales: [],
    presentaciones: ["U-100", "U-300"],
    nota: "Marca comercial local por verificar; confirmar localmente.",
    consideracionNutricional:
      "Diferenciar formulaciones; no asumir que tienen el mismo perfil.",
    verificado: false,
  },
  {
    id: "MED-DM-022",
    grupo: "insulina",
    principioActivo: "Insulina detemir",
    clase: "Basal prolongada",
    componentes: ["Insulina detemir"],
    nombresComerciales: [],
    presentaciones: [],
    nota: "Disponibilidad actual por verificar.",
    consideracionNutricional:
      "No asumir equivalencia con otras insulinas basales.",
    verificado: false,
  },
  {
    id: "MED-DM-023",
    grupo: "insulina",
    principioActivo: "Insulina degludec",
    clase: "Ultralarga",
    componentes: ["Insulina degludec"],
    nombresComerciales: [],
    presentaciones: ["U-100", "U-200"],
    nota: "Marca comercial local por verificar; confirmar localmente.",
    consideracionNutricional: "Registrar concentración y dispositivo exactos.",
    verificado: false,
  },
  {
    id: "MED-DM-024",
    grupo: "insulina",
    principioActivo: "Insulina aspart bifásica 70/30",
    clase: "Premezcla",
    componentes: ["Insulina aspart"],
    nombresComerciales: [],
    presentaciones: ["70/30"],
    nota: "Marca comercial local por verificar; premezcla, verificar presentación exacta.",
    consideracionNutricional:
      "Mezcla perfiles de acción distintos; las comidas deben coordinarse con la pauta.",
    verificado: false,
  },
  {
    id: "MED-DM-025",
    grupo: "insulina",
    principioActivo: "Insulina lispro premezclada",
    clase: "Premezcla",
    componentes: ["Insulina lispro"],
    presentaciones: ["75/25", "50/50"],
    nombresComerciales: [],
    nota: "Las proporciones son distintas; verificar producto exacto. No agrupar como equivalente a otras premezclas.",
    consideracionNutricional:
      "No agrupar como equivalente a otras premezclas; verificar proporción exacta.",
    verificado: false,
  },
  {
    id: "MED-DM-026",
    grupo: "insulina",
    principioActivo: "Insulina humana premezclada 70/30",
    clase: "Regular/NPH",
    componentes: ["Insulina humana regular", "Insulina NPH"],
    nombresComerciales: [],
    presentaciones: ["70/30 U-100"],
    nota: "Marca comercial local por verificar; verificar disponibilidad local.",
    consideracionNutricional:
      "Comidas consistentes según pauta; riesgo de hipoglucemia.",
    verificado: false,
  },

  // ── 2. Combinaciones fijas (cada producto tiene su propio registro) ─────
  {
    id: "MED-DM-027",
    grupo: "combinacion_fija",
    principioActivo: "Sitagliptina 50 mg + metformina 500 mg",
    clase: "Combinación fija",
    componentes: ["Sitagliptina", "Metformina"],
    nombresComerciales: ["Glutaptin Met", "Crisomet"],
    presentaciones: ["50/500 mg (caja de 30 tabletas)"],
    nota: "Glutaptin Met: caja fotografiada de 30 tabletas, 50 mg/500 mg. Confirmar fabricante y presentación antes de cargar.",
    consideracionNutricional:
      "Combina consideraciones de ambos principios activos; la tolerancia gastrointestinal puede relacionarse con metformina. Revisar función renal según el tratamiento.",
    verificado: false,
  },
  {
    id: "MED-DM-028",
    grupo: "combinacion_fija",
    principioActivo: "Sitagliptina + metformina",
    clase: "Combinación fija",
    componentes: ["Sitagliptina", "Metformina"],
    nombresComerciales: ["Crisomet", "Sitaglis Met", "Sitomet", "Metsiglin"],
    presentaciones: ["50/500 mg", "50/850 mg"],
    nota: "Cada concentración/SKU debe tener registro propio. Vincular a ambos principios activos sin duplicar la toma en la historia clínica.",
    consideracionNutricional:
      "Vincular a ambos principios activos y registrar la combinación exacta, sin duplicar la toma en la historia clínica.",
    verificado: false,
  },
  {
    id: "MED-DM-029",
    grupo: "combinacion_fija",
    principioActivo: "Empagliflozina + metformina",
    clase: "Combinación fija",
    componentes: ["Empagliflozina", "Metformina"],
    nombresComerciales: ["Izaban Duo"],
    presentaciones: ["12,5/1000 mg"],
    nota: "Farmatodo lista 12,5 mg/1000 mg; confirmar si existen otras concentraciones y presentaciones.",
    consideracionNutricional:
      "Combina consideraciones SGLT2 y metformina: hidratación/diuresis, situaciones de riesgo de cetoacidosis y tolerancia gastrointestinal.",
    verificado: false,
  },
];

/** Busca en la base por principio activo, componente, nombre comercial o ID. */
export function buscarEnBaseDiabetes(termino: string): MedicamentoDiabetes[] {
  const t = (termino || "").toLowerCase().trim();
  if (!t) return [];
  return BASE_MEDICAMENTOS_DIABETES.filter(
    (m) =>
      m.principioActivo.toLowerCase().includes(t) ||
      m.id.toLowerCase().includes(t) ||
      m.componentes.some((c) => c.toLowerCase().includes(t)) ||
      m.nombresComerciales.some((n) => n.toLowerCase().includes(t)),
  );
}
