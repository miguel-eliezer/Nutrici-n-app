export interface InteraccionFarmacoNutriente {
  nutrienteAlimento: string;
  mecanismo: string;
  relevancia: string;
  conductaDocumentada: string;
  fuente?: string;
}

export interface MedicamentoCatalogo {
  id: string;
  principioActivo: string;
  nombresComerciales: string[];
  grupoFarmacologico: string;
  consideracionNutricional?: string;
  interacciones: InteraccionFarmacoNutriente[];
  dosisPresentaciones?: string[];
  precauciones?: string[];
  fuente?: string;
  fechaRevision?: string;
  fichaEducativa?: boolean;
}

export const MEDICAMENTOS_CATALOGO: MedicamentoCatalogo[] = [
  {
    id: "metformina",
    principioActivo: "Metformina",
    nombresComerciales: ["Glucophage", "Dabex"],
    grupoFarmacologico: "Biguanida",
    consideracionNutricional:
      "Uso crónico puede reducir la absorción de vitamina B12; considerar monitoreo periódico.",
    interacciones: [
      {
        nutrienteAlimento: "Vitamina B12",
        mecanismo: "Disminución de absorción intestinal",
        relevancia: "Media",
        conductaDocumentada:
          "Valorar niveles de B12 en tratamiento prolongado",
        fuente: "ADA Standards of Care 2023",
      },
    ],
    dosisPresentaciones: ["500 mg", "850 mg", "1000 mg"],
    precauciones: ["Suspender antes de estudios con contraste yodado"],
    fuente: "ADA Standards of Care 2023",
    fechaRevision: "2024-01",
    fichaEducativa: true,
  },
  {
    id: "atorvastatina",
    principioActivo: "Atorvastatina",
    nombresComerciales: ["Lipitor"],
    grupoFarmacologico: "Estatina",
    consideracionNutricional:
      "No consumir toronja/ pomelo por posible aumento de niveles plasmáticos.",
    interacciones: [
      {
        nutrienteAlimento: "Toronja (pomelo)",
        mecanismo: "Inhibición de CYP3A4",
        relevancia: "Alta",
        conductaDocumentada: "Evitar consumo de toronja y su jugo",
        fuente: "FDA Drug Label",
      },
    ],
    dosisPresentaciones: ["10 mg", "20 mg", "40 mg", "80 mg"],
    fuente: "FDA",
    fechaRevision: "2024-01",
  },
  {
    id: "enalapril",
    principioActivo: "Enalapril",
    nombresComerciales: ["Vasotec"],
    grupoFarmacologico: "IECA",
    consideracionNutricional:
      "Puede aumentar el potasio sérico; moderar suplementos de potasio y sustitutos de sal con potasio.",
    interacciones: [
      {
        nutrienteAlimento: "Potasio",
        mecanismo: "Reducción de la secrección de aldosterona",
        relevancia: "Media",
        conductaDocumentada: "Evitar suplementos de potasio sin indicación",
        fuente: "UpToDate",
      },
    ],
    dosisPresentaciones: ["5 mg", "10 mg", "20 mg"],
    fuente: "UpToDate",
    fechaRevision: "2024-01",
  },
  {
    id: "warfarina",
    principioActivo: "Warfarina",
    nombresComerciales: ["Coumadin"],
    grupoFarmacologico: "Anticoagulante oral",
    consideracionNutricional:
      "La vitamina K antagoniza el efecto; mantener ingesta estable de vegetales de hoja verde.",
    interacciones: [
      {
        nutrienteAlimento: "Vitamina K",
        mecanismo: "Antagonismo farmacológico",
        relevancia: "Alta",
        conductaDocumentada:
          "Mantener ingesta estable de vitamina K, no eliminar vegetales",
        fuente: "ASHP",
      },
    ],
    dosisPresentaciones: ["2.5 mg", "5 mg"],
    fuente: "ASHP",
    fechaRevision: "2024-01",
  },
  {
    id: "levotiroxina",
    principioActivo: "Levotiroxina",
    nombresComerciales: ["Eutirox", "Synthroid"],
    grupoFarmacologico: "Hormona tiroidea",
    consideracionNutricional:
      "Tomar en ayunas; evitar café, calcio, hierro y soja cerca de la dosis.",
    interacciones: [
      {
        nutrienteAlimento: "Calcio / Hierro / Soja",
        mecanismo: "Disminución de absorción",
        relevancia: "Media",
        conductaDocumentada:
          "Separar al menos 4 horas de suplementos minerales y soja",
        fuente: "Endocrine Society",
      },
    ],
    dosisPresentaciones: ["25 mcg", "50 mcg", "100 mcg", "150 mcg"],
    fuente: "Endocrine Society",
    fechaRevision: "2024-01",
  },
  {
    id: "omeprazol",
    principioActivo: "Omeprazol",
    nombresComerciales: ["Prilosec"],
    grupoFarmacologico: "IBP",
    consideracionNutricional:
      "Uso prolongado puede afectar absorción de B12, magnesio y calcio.",
    interacciones: [
      {
        nutrienteAlimento: "Vitamina B12, magnesio, calcio",
        mecanismo: "Reducción de secreción ácida",
        relevancia: "Baja-Media",
        conductaDocumentada: "Valorar en uso crónico",
        fuente: "ACG",
      },
    ],
    dosisPresentaciones: ["20 mg", "40 mg"],
    fuente: "ACG",
    fechaRevision: "2024-01",
  },
  {
    id: "furosemida",
    principioActivo: "Furosemida",
    nombresComerciales: ["Lasix"],
    grupoFarmacologico: "Diurético del asa",
    consideracionNutricional:
      "Puede aumentar pérdidas de potasio, magnesio y tiazidas; vigilar electrolitos.",
    interacciones: [
      {
        nutrienteAlimento: "Potasio, magnesio",
        mecanismo: "Pérdida renal aumentada",
        relevancia: "Alta",
        conductaDocumentada: "Monitorear electrolitos",
        fuente: "KDIGO",
      },
    ],
    dosisPresentaciones: ["20 mg", "40 mg"],
    fuente: "KDIGO",
    fechaRevision: "2024-01",
  },
  {
    id: "prednisona",
    principioActivo: "Prednisona",
    nombresComerciales: ["Deltasone"],
    grupoFarmacologico: "Corticosteroide",
    consideracionNutricional:
      "Puede aumentar glucemia, promover pérdida de masa ósea y muscular; asegurar ingesta adecuada de proteína y calcio/vitamina D.",
    interacciones: [
      {
        nutrienteAlimento: "Glucosa, calcio, vitamina D, proteína",
        mecanismo: "Efecto catabólico y metabólico",
        relevancia: "Media",
        conductaDocumentada: "Ajustar plan según contexto clínico",
        fuente: "Clinical Guidelines",
      },
    ],
    dosisPresentaciones: ["5 mg", "10 mg", "20 mg", "50 mg"],
    fuente: "Clinical Guidelines",
    fechaRevision: "2024-01",
  },
  {
    id: "paracetamol",
    principioActivo: "Paracetamol",
    nombresComerciales: ["Tylenol", "Acetaminofén"],
    grupoFarmacologico: "Analgésico / antipirético",
    consideracionNutricional:
      "Sin consideración nutricional específica registrada a dosis habituales.",
    interacciones: [],
    dosisPresentaciones: ["500 mg", "750 mg"],
    fechaRevision: "2024-01",
  },
];

export function buscarMedicamentoCatalogo(termino: string): MedicamentoCatalogo[] {
  const t = termino.toLowerCase().trim();
  if (!t) return [];
  return MEDICAMENTOS_CATALOGO.filter(
    (m) =>
      m.principioActivo.toLowerCase().includes(t) ||
      m.grupoFarmacologico.toLowerCase().includes(t) ||
      m.nombresComerciales.some((n) => n.toLowerCase().includes(t)),
  );
}

export function obtenerMedicamentoCatalogoPorId(
  id: string,
): MedicamentoCatalogo | undefined {
  return MEDICAMENTOS_CATALOGO.find((m) => m.id === id);
}

export function tieneConsideracionNutricional(
  medicamento: MedicamentoCatalogo | undefined,
): boolean {
  if (!medicamento) return false;
  return (
    !!medicamento.consideracionNutricional &&
    medicamento.consideracionNutricional !==
      "Sin consideración nutricional específica registrada a dosis habituales."
  );
}
