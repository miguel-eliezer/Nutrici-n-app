import React, { useState } from "react";
import {
  Hidratacion,
  AnsiedadAlimentaria,
} from "views/admin/pacientes/types";
import type { Sintomatologia } from "data/sintomatologia";
import { FormularioSintomatologia } from "views/admin/pacientes/components/SintomatologiaPanel";
import Modal from "components/Modal";

interface Props {
  hidratacion?: Hidratacion;
  onChangeHidratacion?: (campo: keyof Hidratacion, valor: string) => void;
  ansiedadAlimentaria?: AnsiedadAlimentaria;
  onChangeAnsiedad?: (campo: keyof AnsiedadAlimentaria, valor: any) => void;
  actualizarMomentoAnsiedad?: (i: number, valor: string) => void;
  eliminarMomentoAnsiedad?: (i: number) => void;
  agregarMomentoAnsiedad?: () => void;
  calidadSueno?: { horas?: string; calidad?: string };
  onChangeSueno?: (campo: "horas" | "calidad", valor: string) => void;
  colorOrina?: string;
  onChangeColorOrina?: (valor: string) => void;
  frecuenciaEvacuaciones?: string;
  onChangeFrecuencia?: (valor: string) => void;
  escalaBristol?: string;
  onChangeEscala?: (valor: string) => void;
  detallesSintomas?: string;
  onChangeDetalles?: (valor: string) => void;
  /** Sintomatología y funciones fisiológicas (sección embebida). */
  sintomatologia?: Sintomatologia;
  onChangeSintomatologia?: (valor: Sintomatologia) => void;
}

const EstiloVidaPanel: React.FC<Props> = ({
  hidratacion = {},
  onChangeHidratacion,
  ansiedadAlimentaria = { activo: false, momentos: [], vecesSemana: 0 },
  onChangeAnsiedad,
  actualizarMomentoAnsiedad,
  eliminarMomentoAnsiedad,
  agregarMomentoAnsiedad,
  calidadSueno = {},
  onChangeSueno,
  colorOrina = "",
  onChangeColorOrina,
  frecuenciaEvacuaciones = "",
  onChangeFrecuencia,
  escalaBristol = "",
  onChangeEscala,
  detallesSintomas = "",
  onChangeDetalles,
  sintomatologia,
  onChangeSintomatologia,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const resumen: string[] = [];
  if (hidratacion.cantidad) resumen.push(`Hidratación: ${hidratacion.cantidad} ${hidratacion.unidad || ""}`.trim());
  if (hidratacion.tipoBebida) resumen.push(`Bebida: ${hidratacion.tipoBebida}`);
  if (ansiedadAlimentaria.activo) resumen.push("Ansiedad alimentaria: Sí");
  if (calidadSueno.horas) resumen.push(`Sueño: ${calidadSueno.horas}h (${calidadSueno.calidad || ""})`);
  if (frecuenciaEvacuaciones) resumen.push(`Evacuaciones: ${frecuenciaEvacuaciones}`);
  if (escalaBristol) resumen.push(`Bristol: ${escalaBristol}`);
  const sintomasMarcados = Object.values(sintomatologia?.sintomas || {}).filter(
    (r) => r?.marcado
  ).length;
  if (sintomasMarcados > 0) resumen.push(`${sintomasMarcados} síntoma(s)`);
  if (sintomatologia?.esfuerzoEvacuar) resumen.push(`Esfuerzo: ${sintomatologia.esfuerzoEvacuar}`);
  if (sintomatologia?.urgenciaEvacuatoria) resumen.push("Urgencia evacuatoria: Sí");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-bold text-brand-700">Síntomas y Estilo de Vida</h3>
      </div>

      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="mt-3 w-full rounded-xl border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-left text-sm font-medium text-gray-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700 dark:border-white/10 dark:bg-navy-700 dark:text-gray-300 dark:hover:border-brand-500/30 dark:hover:bg-brand-900/20"
      >
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-100 text-xs font-bold text-amber-600">🌿</span>
          Síntomas y estilo de vida (hidratación, ansiedad, sueño, evacuaciones, Bristol y síntomas frecuentes)
          <span className="ml-auto text-xs text-gray-400">→</span>
        </span>
      </button>

      {resumen.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {resumen.map((r, i) => (
            <span key={i} className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700 dark:bg-navy-700 dark:text-gray-300">
              {r}
            </span>
          ))}
        </div>
      )}

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Síntomas, estilo de vida y sintomatología"
        size="2xl"
        footer={
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            Cerrar
          </button>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Consumo por día</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  step="any"
                  inputMode="decimal"
                  placeholder="Ej: 8"
                  value={hidratacion?.cantidad || ""}
                  onChange={(e) => onChangeHidratacion?.("cantidad", e.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                />
                <select
                  value={hidratacion?.unidad || ""}
                  onChange={(e) => onChangeHidratacion?.("unidad", e.target.value)}
                  className="w-28 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                >
                  <option value="">Unidad</option>
                  <option value="vasos">vasos</option>
                  <option value="ml">ml</option>
                  <option value="l">litros</option>
                  <option value="botellas">botellas</option>
                </select>
              </div>
              <p className="mt-1 text-[11px] text-gray-400">1 vaso ≈ 250 ml.</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">Bebida principal</label>
              <select
                value={hidratacion?.tipoBebida || ""}
                onChange={(e) => onChangeHidratacion?.("tipoBebida", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                <option value="">Seleccionar</option>
                <option value="Agua simple">Agua simple</option>
                <option value="Agua con gas">Agua con gas</option>
                <option value="Jugos naturales">Jugos naturales</option>
                <option value="Jugos embotellados">Jugos embotellados</option>
                <option value="Refrescos/gaseosas">Refrescos/gaseosas</option>
                <option value="Té o café">Té o café</option>
                <option value="Bebidas deportivas">Bebidas deportivas</option>
                <option value="Otra">Otra</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600">
                Estimación total/día (litros)
              </label>
              <input
                type="number"
                min={0}
                step="any"
                inputMode="decimal"
                placeholder="Ej: 2"
                value={hidratacion?.estimacionTotal || ""}
                onChange={(e) => onChangeHidratacion?.("estimacionTotal", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
              <p className="mt-1 text-[11px] text-gray-400">Escriba el total en litros (ej: 1.5).</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-navy-700">¿Tiene ansiedad alimentaria?</p>
            <div className="flex flex-wrap items-center gap-3">
              {[{ v: false, l: "No" }, { v: true, l: "Sí" }].map((op) => (
                <button
                  key={String(op.v)}
                  type="button"
                  onClick={() => onChangeAnsiedad?.("activo", op.v)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                    (ansiedadAlimentaria?.activo ?? false) === op.v
                      ? op.v ? "border-red-500 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300" : "border-green-500 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300"
                      : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  }`}
                >
                  {op.l}
                </button>
              ))}
            </div>
            {(ansiedadAlimentaria?.activo ?? false) && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">Horas:</span>
                  {(ansiedadAlimentaria?.momentos ?? []).map((m, i) => (
                    <div key={i} className="flex items-center gap-1">
                      <input
                        type="time"
                        value={m}
                        onChange={(e) => actualizarMomentoAnsiedad?.(i, e.target.value)}
                        className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                      />
                      <button type="button" onClick={() => eliminarMomentoAnsiedad?.(i)} className="text-red-400 hover:text-red-600 text-xs">✕</button>
                    </div>
                  ))}
                  <button type="button" onClick={agregarMomentoAnsiedad} className="rounded-lg border border-dashed border-gray-300 px-2 py-1 text-xs text-gray-500 hover:border-brand-400 hover:text-brand-500 dark:border-white/10">
                    + Hora
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">Veces/semana:</span>
                  <select
                    value={ansiedadAlimentaria?.vecesSemana ?? 0}
                    onChange={(e) => onChangeAnsiedad?.("vecesSemana", parseInt(e.target.value))}
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
                  >
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>{n} vez/veces</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Horas de sueño</label>
              <input
                type="number"
                value={calidadSueno?.horas ?? ""}
                onChange={(e) => onChangeSueno?.("horas", e.target.value)}
                placeholder="Ej: 7"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Calidad de sueño</label>
              <select
                value={calidadSueno?.calidad ?? ""}
                onChange={(e) => onChangeSueno?.("calidad", e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                <option value="">Seleccionar</option>
                <option value="buena">Buena</option>
                <option value="regular">Regular</option>
                <option value="mala">Mala</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Detalles adicionales (ansiedad / sueño)</label>
            <textarea
              value={detallesSintomas}
              onChange={(e) => onChangeDetalles?.(e.target.value)}
              rows={2}
              placeholder="Detalles sobre la ansiedad alimentaria o calidad de sueño..."
              className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Frecuencia de evacuaciones</label>
              <select
                value={frecuenciaEvacuaciones || ""}
                onChange={(e) => onChangeFrecuencia?.(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none dark:border-white/10 dark:bg-navy-800 dark:text-white"
              >
                <option value="">Seleccionar</option>
                <option value="1 vez al día">1 vez al día</option>
                <option value="2-3 veces al día">2-3 veces al día</option>
                <option value="Más de 3 veces al día">Más de 3 veces al día</option>
                <option value="Cada 2 días">Cada 2 días</option>
                <option value="Cada 3 días o más">Cada 3 días o más</option>
                <option value="Variable/irregular">Variable/irregular</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-white">Color de orina</label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { v: "transparente", l: "Transparente", c: "bg-blue-200" },
                  { v: "amarillo_claro", l: "Amarillo claro", c: "bg-yellow-200" },
                  { v: "amarillo_oscuro", l: "Amarillo oscuro", c: "bg-yellow-500" },
                  { v: "marron", l: "Marrón", c: "bg-amber-700" },
                  { v: "rojo", l: "Rojo", c: "bg-red-500" },
                ].map((op) => (
                  <button
                    key={op.v}
                    type="button"
                    onClick={() => onChangeColorOrina?.(colorOrina === op.v ? "" : op.v)}
                    className={`flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-semibold transition ${
                      colorOrina === op.v
                        ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                        : "border-gray-200 hover:border-gray-300 dark:border-white/10"
                    }`}
                  >
                    <div className={`h-4 w-4 rounded-full ${op.c} border border-gray-300`} />
                    {op.l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-700 dark:text-white">Escala de Bristol</p>
            <img
              src="/escala de bristol.jpeg"
              alt="Escala de Bristol"
              className="mb-3 w-full rounded-lg border border-gray-200 max-w-md dark:border-white/10"
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                { t: 1, d: "Bolitas duras/separadas" },
                { t: 2, d: "Forma de salchicha con grumos" },
                { t: 3, d: "Con grietas en la superficie" },
                { t: 4, d: "Suave y lisa" },
                { t: 5, d: "Bolitas suaves con bordes definidos" },
                { t: 6, d: "Trozos blandos/pastosos" },
                { t: 7, d: "Líquido sin trozos sólidos" },
              ].map((item) => (
                <button
                  key={item.t}
                  type="button"
                  onClick={() => onChangeEscala?.(escalaBristol === String(item.t) ? "" : String(item.t))}
                  className={`rounded-lg border-2 px-3 py-1.5 text-xs font-semibold transition ${
                    escalaBristol === String(item.t)
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                      : "border-gray-200 hover:border-gray-300 dark:border-white/10"
                  }`}
                >
                  Tipo {item.t}
                </button>
              ))}
            </div>
          </div>

          {/* ── Sintomatología y funciones fisiológicas (PDF de propuesta) ── */}
          <div className="border-t border-dashed border-gray-300 pt-4 dark:border-white/10">
            <FormularioSintomatologia
              value={sintomatologia}
              onChange={onChangeSintomatologia}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default EstiloVidaPanel;
