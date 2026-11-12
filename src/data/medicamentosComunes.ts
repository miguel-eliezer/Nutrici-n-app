/** Medicamentos y suplementos comunes de la historia clínica. */
export interface MedicamentoDef {
  value: string;
  label: string;
}

export const MEDICAMENTOS_COMUNES: MedicamentoDef[] = [
  { value: "Paracetamol", label: "Paracetamol (Acetaminofén)" },
  { value: "Ibuprofeno", label: "Ibuprofeno" },
  { value: "Aspirina", label: "Aspirina (Ácido acetilsalicílico)" },
  { value: "Omeprazol", label: "Omeprazol" },
  { value: "Lansoprazol", label: "Lansoprazol" },
  { value: "Ranitidina", label: "Ranitidina" },
  { value: "Metformina", label: "Metformina" },
  { value: "Insulina", label: "Insulina" },
  { value: "Enalapril", label: "Enalapril" },
  { value: "Losartán", label: "Losartán" },
  { value: "Candesartán", label: "Candesartán" },
  { value: "Amlodipino", label: "Amlodipino" },
  { value: "Atorvastatina", label: "Atorvastatina" },
  { value: "Simvastatina", label: "Simvastatina" },
  { value: "Hidroclorotiazida", label: "Hidroclorotiazida" },
  { value: "Furosemida", label: "Furosemida" },
  { value: "Salbutamol", label: "Salbutamol (Albuterol)" },
  { value: "Fluticasona", label: "Fluticasona" },
  { value: "Montelukast", label: "Montelukast" },
  { value: "Loratadina", label: "Loratadina" },
  { value: "Cetirizina", label: "Cetirizina" },
  { value: "Diphenhydramine", label: "Difenhidramina" },
  { value: "Prednisona", label: "Prednisona" },
  { value: "Dexametasona", label: "Dexametasona" },
  { value: "Levothyroxine", label: "Levothyroxine" },
  { value: "Sertralina", label: "Sertralina" },
  { value: "Fluoxetina", label: "Fluoxetina" },
  { value: "Alprazolam", label: "Alprazolam" },
  { value: "Lorazepam", label: "Lorazepam" },
  { value: "Gabapentin", label: "Gabapentin" },
  { value: "Pregabalin", label: "Pregabalin" },
  { value: "Tramadol", label: "Tramadol" },
  { value: "Oxicodona", label: "Oxicodona" },
  { value: "Metoclopramida", label: "Metoclopramida" },
  { value: "Ondansetron", label: "Ondansetron" },
  { value: "Vitamina D", label: "Vitamina D" },
  { value: "Vitamina B12", label: "Vitamina B12" },
  { value: "Hierro", label: "Hierro" },
  { value: "Calcio", label: "Calcio" },
  { value: "Ácido fólico", label: "Ácido fólico" },
  { value: "Omega-3", label: "Omega-3" },
  { value: "Probióticos", label: "Probióticos" },
  { value: "Glucosamina", label: "Glucosamina" },
  { value: "Coenzima Q10", label: "Coenzima Q10" },
  { value: "Magnesio", label: "Magnesio" },
  { value: "Zinc", label: "Zinc" },
  { value: "Vitamina C", label: "Vitamina C" },
  { value: "Multivitamínicos", label: "Multivitamínicos" },
  { value: "Creatina", label: "Creatina" },
  { value: "Proteína en polvo", label: "Proteína en polvo" },
  { value: "BCAA", label: "BCAA (Aminoácidos ramificados)" },
  { value: "Pre-workout", label: "Pre-workout" },
  { value: "Cafeína", label: "Cafeína (suplemento)" },
  { value: "Melatonina", label: "Melatonina" },
  { value: "Valeriana", label: "Valeriana" },
  { value: "Manzanilla", label: "Manzanilla" },
  { value: "Ginkgo biloba", label: "Ginkgo biloba" },
  { value: "Ginseng", label: "Ginseng" },
  { value: "Té verde", label: "Té verde (extracto)" },
  { value: "Curcumina", label: "Curcumina (Cúrcuma)" },
  { value: "Jengibre", label: "Jengibre" },
  { value: "Probióticos digestivos", label: "Probióticos digestivos" },
  { value: "Enzimas digestivas", label: "Enzimas digestivas" },
  { value: "Fibra", label: "Fibra (suplemento)" },
  { value: "Colágeno", label: "Colágeno" },
  { value: "Biotina", label: "Biotina" },
  { value: "Vitamina E", label: "Vitamina E" },
];

/** Normaliza para comparar sin acentos ni mayúsculas. */
export function normalizarMedicamento(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

/** Indica si el medicamento de la ficha está entre los del paciente. */
export function pacienteTomaMedicamento(
  medicamentosPaciente: string,
  medicamentoFicha: string,
): boolean {
  const objetivo = normalizarMedicamento(medicamentoFicha);
  if (!objetivo) return false;
  return medicamentosPaciente
    .split(",")
    .map((m) => normalizarMedicamento(m))
    .some((m) => m && (m === objetivo || m.includes(objetivo) || objetivo.includes(m)));
}
