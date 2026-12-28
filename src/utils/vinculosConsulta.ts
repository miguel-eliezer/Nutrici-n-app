/**
 * Vinculación electiva de registros a una consulta (sección 4 de la
 * propuesta de mejora del módulo de consultas).
 *
 * Cada consulta guarda los IDs de los registros que la profesional asoció
 * (antropometría, anamnesis, plan). La relación es opcional y editable:
 * nunca se deduce solo por fecha ni por "último registro".
 */

export type TipoVinculo = "antropometria" | "anamnesis" | "plan";

export interface VinculosConsulta {
  antropometriaId?: string;
  anamnesisId?: string;
  /** Fecha del registro de anamnesis (para navegar a él). */
  anamnesisFecha?: string;
  planId?: string;
  /** Fecha del plan (para navegar a él). */
  planFecha?: string;
}

const PREFIJO_CONSULTAS = "consultas_";

/** Escribe los vínculos en la consulta guardada (si existe). */
export function guardarVinculosConsulta(
  pacienteId: string,
  consultaId: string,
  vinculos: VinculosConsulta
): void {
  try {
    const raw = localStorage.getItem(PREFIJO_CONSULTAS + pacienteId);
    const lista = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(lista)) return;
    const idx = lista.findIndex(
      (c: any) => String(c.id) === String(consultaId)
    );
    if (idx < 0) return;
    lista[idx].vinculos = vinculos;
    localStorage.setItem(PREFIJO_CONSULTAS + pacienteId, JSON.stringify(lista));
  } catch {
    /* ignore */
  }
}

/**
 * Vincula un registro recién creado a una consulta. Lo usan los módulos de
 * antropometría / anamnesis / plan cuando se les pasa `vinculoPendiente`
 * en el estado de navegación ("Crear nuevo y vincular").
 */
export function vincularRegistroCreado(
  pacienteId: string,
  consultaId: string,
  tipo: TipoVinculo,
  registroId: string,
  fecha?: string
): void {
  try {
    const raw = localStorage.getItem(PREFIJO_CONSULTAS + pacienteId);
    const lista = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(lista)) return;
    const idx = lista.findIndex(
      (c: any) => String(c.id) === String(consultaId)
    );
    if (idx < 0) return;
    const vinculos: VinculosConsulta = { ...(lista[idx].vinculos || {}) };
    if (tipo === "antropometria") vinculos.antropometriaId = registroId;
    if (tipo === "anamnesis") {
      vinculos.anamnesisId = registroId;
      vinculos.anamnesisFecha = fecha || "";
    }
    if (tipo === "plan") {
      vinculos.planId = registroId;
      vinculos.planFecha = fecha || "";
    }
    lista[idx].vinculos = vinculos;
    localStorage.setItem(PREFIJO_CONSULTAS + pacienteId, JSON.stringify(lista));
  } catch {
    /* ignore */
  }
}
