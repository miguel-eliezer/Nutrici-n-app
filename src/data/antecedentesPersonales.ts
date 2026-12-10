/**
 * Antecedentes Patológicos Personales (APP) de la historia clínica.
 * Las claves coinciden con el objeto `app` del paciente.
 */
export interface AntecedentePersonalDef {
  clave: string;
  etiqueta: string;
}

export const ANTECEDENTES_PERSONALES: AntecedentePersonalDef[] = [
  { clave: "diabetes", etiqueta: "Diabetes" },
  { clave: "resistenciaInsulina", etiqueta: "Resistencia a la insulina" },
  { clave: "hipertension", etiqueta: "Hipertensión" },
  { clave: "dislipidemia", etiqueta: "Dislipidemia" },
  { clave: "artrosis", etiqueta: "Artrosis" },
  { clave: "hipoHipertiroidismo", etiqueta: "Hipo/hipertiroidismo" },
  { clave: "gastritis", etiqueta: "Gastritis" },
  { clave: "sindromeMetabolico", etiqueta: "Síndrome metabólico" },
  { clave: "reflujo", etiqueta: "Reflujo" },
  { clave: "colitisUlceroas", etiqueta: "Colitis ulcerosa" },
  { clave: "enfermedadRenal", etiqueta: "Enfermedad renal" },
  { clave: "litiasisRenal", etiqueta: "Litiasis renal" },
  { clave: "tca", etiqueta: "TCA" },
  {
    clave: "somp",
    etiqueta: "Síndrome Ovárico Metabólico Poliendocrino (SOMP)",
  },
  { clave: "enfermedadHepatica", etiqueta: "Enfermedad hepática" },
  {
    clave: "enfermedadCardiovascular",
    etiqueta: "Enfermedad cardiovascular",
  },
  { clave: "anemia", etiqueta: "Anemia" },
  { clave: "cancer", etiqueta: "Cáncer" },
  { clave: "insuficienciaCardiaca", etiqueta: "Insuficiencia cardíaca" },
  {
    clave: "enfermedadesCronicasAvanzadas",
    etiqueta: "Enfermedades crónicas avanzadas",
  },
];

export function etiquetaAntecedente(clave: string): string {
  return (
    ANTECEDENTES_PERSONALES.find((a) => a.clave === clave)?.etiqueta || clave
  );
}
