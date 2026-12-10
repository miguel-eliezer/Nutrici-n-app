/**
 * Motor de sugerencias de "puntos a mejorar" a partir de la sintomatología.
 *
 * PDF §2 (matriz de sugerencias) y §3 (lógica funcional):
 * - Disparador: al guardar la anamnesis o marcar/editar un síntoma.
 * - Generación: una sugerencia por síntoma; si varias reglas generan el mismo
 *   objetivo se consolida conservando todos los síntomas origen.
 * - Cruce clínico: si hay conflicto con patologías del paciente NO se muestra
 *   la sugerencia estándar y se marca "requiere personalización profesional".
 * - Validación: son borradores; la nutricionista debe aprobarlos.
 * - Trazabilidad: se conserva síntoma origen, regla aplicada y advertencias.
 */

import {
  FRECUENCIAS_SINTOMA,
  GRUPOS_SINTOMAS,
  REGLAS_SINTOMAS,
  SINTOMAS_ALERTA,
  TEXTO_ALERTA_CLINICA,
  etiquetaSintoma,
  type Sintomatologia,
} from "data/sintomatologia";

export interface PuntoSintomatologia {
  titulo: string;
  descripcion: string;
  /** Regla de seguridad del PDF que acompaña la sugerencia. */
  reglaSeguridad: string;
  /** Síntomas origen (trazabilidad, PDF §3). */
  sintomasOrigen: string[];
  /** true = conflicto clínico → no aplicar estándar (PDF §3 cruce clínico). */
  requierePersonalizacion: boolean;
  /** Frecuencias individuales registradas (solo ordenan prioridad, PDF §3). */
  frecuencias: string[];
  /** true = asociado a una alerta clínica del PDF §5. */
  alertaClinica: boolean;
}

function normalizar(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/**
 * Genera los puntos a mejorar sugeridos (borradores) desde la sintomatología
 * del paciente + sus condiciones médicas (APP).
 */
export function sugerirPuntosSintomatologia(
  sintomatologia: Sintomatologia | null | undefined,
  app?: Record<string, boolean> | null,
  /** Escala de Bristol del paciente (vive en el nivel raíz de la historia). */
  escalaBristol?: string
): PuntoSintomatologia[] {
  if (!sintomatologia || !sintomatologia.sintomas) return [];

  const marcados = Object.entries(sintomatologia.sintomas)
    .filter(([, r]) => r?.marcado)
    .map(([id, r]) => ({ id, registro: r }));

  if (marcados.length === 0 && !escalaBristol) return [];

  const idsMarcados = new Set(marcados.map((m) => m.id));
  const bristol = String(escalaBristol || "").trim();
  const condiciones = app || {};

  const resultado: PuntoSintomatologia[] = [];
  const titulosVistos = new Map<string, PuntoSintomatologia>();

  for (const regla of REGLAS_SINTOMAS) {
    // Disparador: síntoma marcado o Bristol dentro del rango de la regla.
    const gatilloSintoma = regla.ids.some((id) => idsMarcados.has(id));
    const gatilloBristol =
      !!bristol && !!regla.bristol && regla.bristol.includes(bristol);
    if (!gatilloSintoma && !gatilloBristol) continue;

    // Cruce clínico (PDF §3): conflicto con patologías del paciente.
    const conflicto = (regla.contraindicaciones || []).some(
      (c) => condiciones[c] === true
    );

    const sintomasOrigen = regla.ids.filter((id) => idsMarcados.has(id));
    const frecuencias = sintomasOrigen
      .map((id) => sintomatologia.sintomas[id]?.frecuencia)
      .filter((f): f is string => !!f);

    const alertaClinica = sintomasOrigen.some((id) => !!SINTOMAS_ALERTA[id]);

    const punto: PuntoSintomatologia = {
      titulo: regla.titulo,
      descripcion: conflicto
        ? `Requiere personalización profesional: ${regla.descripcion}`
        : regla.descripcion,
      reglaSeguridad: regla.reglaSeguridad,
      sintomasOrigen: conflicto
        ? [...sintomasOrigen, ...regla.contraindicaciones!.filter((c) => condiciones[c])]
            .filter((v, i, a) => a.indexOf(v) === i)
            .map((c) =>
              GRUPOS_SINTOMAS.some((g) => g.sintomas.some((s) => s.id === c))
                ? etiquetaSintoma(c)
                : c
            )
        : sintomasOrigen.map(etiquetaSintoma),
      requierePersonalizacion: conflicto,
      frecuencias,
      alertaClinica,
    };

    // Consolidación (PDF §3): mismo título → conservar todos los síntomas.
    const clave = normalizar(punto.titulo);
    const existente = titulosVistos.get(clave);
    if (existente) {
      existente.sintomasOrigen = [
        ...new Set([...existente.sintomasOrigen, ...punto.sintomasOrigen]),
      ];
      existente.frecuencias = [
        ...new Set([...existente.frecuencias, ...punto.frecuencias]),
      ];
      existente.requierePersonalizacion =
        existente.requierePersonalizacion || punto.requierePersonalizacion;
      existente.alertaClinica = existente.alertaClinica || punto.alertaClinica;
      continue;
    }

    titulosVistos.set(clave, punto);
    resultado.push(punto);
  }

  // Prioridad de seguimiento por frecuencia (PDF §3: frecuencia solo ordena,
  // no equivale a gravedad). Más frecuente primero.
  const pesoFrecuencia = (f: string) => {
    const n = normalizar(f);
    if (n.includes("diario")) return 4;
    if (n.includes("5-7")) return 3;
    if (n.includes("3-4")) return 2;
    if (n.includes("1-2")) return 1;
    return 0;
  };
  resultado.sort((a, b) => {
    const fa = Math.max(0, ...a.frecuencias.map(pesoFrecuencia));
    const fb = Math.max(0, ...b.frecuencias.map(pesoFrecuencia));
    return fb - fa;
  });

  return resultado;
}

/** Alertas clínicas activas (PDF §5) para mostrar aviso destacado. */
export function alertasClinicasActivas(
  sintomatologia: Sintomatologia | null | undefined
): string[] {
  if (!sintomatologia?.sintomas) return [];
  return Object.entries(sintomatologia.sintomas)
    .filter(([id, r]) => r?.marcado && SINTOMAS_ALERTA[id])
    .map(([id]) => SINTOMAS_ALERTA[id]);
}

export { TEXTO_ALERTA_CLINICA };
