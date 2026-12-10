import React, { useState } from "react";
import Modal from "components/Modal";
import {
  FRECUENCIAS_SINTOMA,
  GRUPOS_SINTOMAS,
  INTENSIDADES_SINTOMA,
  OPCIONES_ESFUERZO,
  TEXTO_ALERTA_CLINICA,
  TIEMPOS_EVOLUCION,
  etiquetaSintoma,
  type Sintomatologia,
  type SintomaRegistro,
} from "data/sintomatologia";
import { alertasClinicasActivas } from "views/admin/plan/utils/sintomatologiaReglas";

interface Props {
  value?: Sintomatologia;
  onChange?: (valor: Sintomatologia) => void;
}

const VACIO: Sintomatologia = { sintomas: {} };

const inputCls =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white";

/** Cantidad de síntomas marcados (para el resumen del panel contenedor). */
export function contarSintomasMarcados(value?: Sintomatologia): number {
  return Object.values(value?.sintomas || {}).filter((r) => r?.marcado).length;
}

/**
 * Formulario de "Sintomatología y funciones fisiológicas" (PDF de propuesta):
 * - Función intestinal: esfuerzo, urgencia, evacuación incompleta.
 * - Síntomas frecuentes por grupo, con frecuencia/intensidad/tiempo/
 *   observaciones INDIVIDUALES por síntoma (PDF §1).
 * - Aviso de alertas clínicas (PDF §5).
 *
 * Se exporta aparte para embeberse dentro del modal de EstiloVidaPanel
 * (las dos secciones se muestran juntas).
 */
export const FormularioSintomatologia: React.FC<Props> = ({ value, onChange }) => {
  const datos: Sintomatologia = value || VACIO;

  const emitir = (nuevo: Sintomatologia) => onChange?.(nuevo);

  const cambiarCampo = (campo: keyof Sintomatologia, valor: any) => {
    emitir({ ...datos, [campo]: valor });
  };

  const alternarSintoma = (id: string) => {
    const actual = datos.sintomas?.[id];
    const marcado = !actual?.marcado;
    emitir({
      ...datos,
      sintomas: {
        ...datos.sintomas,
        [id]: marcado
          ? { marcado: true, frecuencia: "", intensidad: "", tiempo: "", observaciones: "" }
          : { marcado: false },
      },
    });
  };

  const cambiarDetalle = (
    id: string,
    campo: keyof SintomaRegistro,
    valor: string | boolean
  ) => {
    const actual = datos.sintomas?.[id] || { marcado: true };
    emitir({
      ...datos,
      sintomas: {
        ...datos.sintomas,
        [id]: { ...actual, marcado: true, [campo]: valor },
      },
    });
  };

  const marcados = Object.entries(datos.sintomas || {}).filter(([, r]) => r?.marcado);
  const alertas = alertasClinicasActivas(datos);

  return (
    <div className="space-y-6">
      {/* ── Función intestinal ── */}
      <section>
        <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-brand-600">
          Función intestinal
        </h4>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
              Esfuerzo al evacuar
            </label>
            <select
              value={datos.esfuerzoEvacuar || ""}
              onChange={(e) => cambiarCampo("esfuerzoEvacuar", e.target.value)}
              className={inputCls}
            >
              <option value="">Seleccionar</option>
              {OPCIONES_ESFUERZO.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
              Urgencia evacuatoria
            </label>
            <div className="flex gap-2">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  onClick={() => cambiarCampo("urgenciaEvacuatoria", v)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    (datos.urgenciaEvacuatoria ?? false) === v
                      ? v
                        ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300"
                        : "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {v ? "Sí" : "No"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">
              Evacuación incompleta
            </label>
            <div className="flex gap-2">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  onClick={() => cambiarCampo("evacuacionIncompleta", v)}
                  className={`flex-1 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                    (datos.evacuacionIncompleta ?? false) === v
                      ? v
                        ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300"
                        : "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {v ? "Sí" : "No"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Síntomas frecuentes ── */}
      <section>
        <h4 className="mb-1 text-sm font-bold uppercase tracking-wide text-brand-600">
          Síntomas frecuentes
        </h4>
        <p className="mb-3 text-xs text-gray-500">
          Marque los síntomas presentes. Cada uno lleva su frecuencia,
          intensidad y tiempo de evolución individual (no una frecuencia
          global para todos).
        </p>

        <div className="space-y-4">
          {GRUPOS_SINTOMAS.map((grupo) => (
            <div
              key={grupo.grupo}
              className="rounded-xl border border-gray-200 p-3 dark:border-white/10"
            >
              <p className="mb-2 text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                {grupo.grupo}
              </p>
              <div className="flex flex-wrap gap-2">
                {grupo.sintomas.map((s) => {
                  const reg = datos.sintomas?.[s.id];
                  const activo = !!reg?.marcado;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => alternarSintoma(s.id)}
                      className={`rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition ${
                        activo
                          ? "border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/20 dark:text-brand-300"
                          : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Detalle por síntoma marcado ── */}
      {marcados.length > 0 && (
        <section>
          <h4 className="mb-1 text-sm font-bold uppercase tracking-wide text-brand-600">
            Detalle por síntoma
          </h4>
          <p className="mb-3 text-xs text-gray-500">
            Frecuencia individual, intensidad, tiempo de evolución y
            observaciones para cada síntoma marcado.
          </p>
          <div className="space-y-3">
            {marcados.map(([id, reg]) => (
              <div
                key={id}
                className="rounded-xl border border-brand-200 bg-brand-50/40 p-3 dark:border-brand-500/20 dark:bg-brand-900/10"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-bold text-navy-700 dark:text-white">
                    {etiquetaSintoma(id)}
                  </span>
                  <button
                    type="button"
                    onClick={() => alternarSintoma(id)}
                    className="text-xs text-red-500 hover:text-red-700"
                  >
                    Quitar
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
                  <select
                    value={reg.frecuencia || ""}
                    onChange={(e) =>
                      cambiarDetalle(id, "frecuencia", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Frecuencia…</option>
                    {FRECUENCIAS_SINTOMA.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reg.intensidad || ""}
                    onChange={(e) =>
                      cambiarDetalle(id, "intensidad", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Intensidad…</option>
                    {INTENSIDADES_SINTOMA.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                  <select
                    value={reg.tiempo || ""}
                    onChange={(e) =>
                      cambiarDetalle(id, "tiempo", e.target.value)
                    }
                    className={inputCls}
                  >
                    <option value="">Tiempo de evolución…</option>
                    {TIEMPOS_EVOLUCION.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    {/* Conserva valores escritos a mano en registros anteriores */}
                    {reg.tiempo && !TIEMPOS_EVOLUCION.includes(reg.tiempo) && (
                      <option value={reg.tiempo}>{reg.tiempo}</option>
                    )}
                  </select>
                </div>
                <textarea
                  value={reg.observaciones || ""}
                  onChange={(e) =>
                    cambiarDetalle(id, "observaciones", e.target.value)
                  }
                  rows={2}
                  placeholder="Observaciones…"
                  className={`${inputCls} mt-2 resize-none`}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Alertas clínicas (PDF §5) ── */}
      {alertas.length > 0 && (
        <section className="rounded-xl border border-red-300 bg-red-50 p-4 dark:border-red-700 dark:bg-red-900/10">
          <p className="mb-2 text-sm font-bold text-red-700 dark:text-red-400">
            ⚠ Alertas clínicas — requieren valoración profesional
          </p>
          <p className="mb-2 text-xs font-semibold text-red-600 dark:text-red-400">
            Síntomas marcados: {alertas.join(", ")}
          </p>
          <p className="text-xs text-red-600/90 dark:text-red-400/90">
            {TEXTO_ALERTA_CLINICA}
          </p>
        </section>
      )}
    </div>
  );
};

/**
 * Versión con botón + modal propia. Se mantiene por si se quiere usar
 * de forma independiente; en la historia clínica se embebe en EstiloVidaPanel.
 */
const SintomatologiaPanel: React.FC<Props> = ({ value, onChange }) => {
  const [abierto, setAbierto] = useState(false);
  const datos: Sintomatologia = value || VACIO;

  const marcados = contarSintomasMarcados(datos);
  const alertas = alertasClinicasActivas(datos);

  const resumen: string[] = [];
  if (datos.esfuerzoEvacuar) resumen.push(`Esfuerzo: ${datos.esfuerzoEvacuar}`);
  if (datos.urgenciaEvacuatoria) resumen.push("Urgencia evacuatoria: Sí");
  if (datos.evacuacionIncompleta) resumen.push("Evacuación incompleta: Sí");
  if (marcados > 0) resumen.push(`${marcados} síntoma(s)`);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-brand-700">
          Sintomatología y funciones fisiológicas
        </h3>
      </div>

      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="w-full rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-left text-sm font-medium text-gray-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-white/10 dark:bg-navy-700 dark:text-gray-300 dark:hover:border-brand-500/30 dark:hover:bg-brand-900/20"
      >
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-100 text-xs font-bold text-brand-600">
            🩺
          </span>
          Función intestinal y síntomas frecuentes (con detalle individual)
          <span className="ml-auto text-xs text-gray-400">→</span>
        </span>
      </button>

      {(resumen.length > 0 || alertas.length > 0) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {alertas.length > 0 && (
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 dark:bg-red-500/15 dark:text-red-400">
              ⚠ {alertas.length} alerta(s) clínica(s)
            </span>
          )}
          {resumen.map((r, i) => (
            <span
              key={i}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-navy-700 dark:text-gray-300"
            >
              {r}
            </span>
          ))}
        </div>
      )}

      <Modal
        isOpen={abierto}
        onClose={() => setAbierto(false)}
        title="Sintomatología y funciones fisiológicas"
        size="2xl"
        footer={
          <button
            type="button"
            onClick={() => setAbierto(false)}
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Cerrar
          </button>
        }
      >
        <FormularioSintomatologia value={value} onChange={onChange} />
      </Modal>
    </div>
  );
};

export default SintomatologiaPanel;
