import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { check, Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { FiDownload } from "react-icons/fi";
import { esTauri } from "utils/persistencia";

/**
 * Icono de actualización para la barra lateral.
 *
 * - Círculo oscuro con flecha de descarga.
 * - Se pone VERDE cuando hay una versión nueva disponible.
 * - Al hacer clic comprueba actualizaciones; si hay una, descarga e instala.
 * - **Durante la descarga muestra una barra de progreso de 0 % a 100 %**
 *   con los bytes descargados (panel fijo en la esquina inferior derecha).
 * - En el navegador no hay actualizador: se muestra una vista previa
 *   simulada de la barra de progreso (sin función real).
 */
type Estado = "inactivo" | "verificando" | "disponible" | "actualizando";

const formatoBytes = (b: number): string => {
  if (!b || b <= 0) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
};

const BotonActualizacion: React.FC = () => {
  const [estado, setEstado] = useState<Estado>("inactivo");
  const [update, setUpdate] = useState<Update | null>(null);
  /** Porcentaje 0-100; null cuando el servidor no informa el total. */
  const [progreso, setProgreso] = useState<number | null>(null);
  const [bytes, setBytes] = useState<{ recibido: number; total: number }>({
    recibido: 0,
    total: 0,
  });
  const timerRef = useRef<number | null>(null);

  const verificar = useCallback(async (silencioso: boolean) => {
    if (!esTauri) return;
    if (!silencioso) setEstado("verificando");
    try {
      const res = await check();
      if (res) {
        setUpdate(res);
        setEstado("disponible");
      } else if (!silencioso) {
        setEstado("inactivo");
      }
    } catch (e) {
      console.warn("No se pudo verificar actualizaciones:", e);
      if (!silencioso) setEstado("inactivo");
    }
  }, []);

  // Comprobación automática al iniciar (solo en la app de escritorio).
  useEffect(() => {
    if (esTauri) verificar(true);
  }, [verificar]);

  // Limpia el temporizador de la vista previa al desmontar.
  useEffect(
    () => () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    },
    [],
  );

  /** Descarga real con barra de progreso (app de escritorio). */
  const descargar = async () => {
    if (!update) return;
    setEstado("actualizando");
    setProgreso(0);
    setBytes({ recibido: 0, total: 0 });
    try {
      let total = 0;
      let recibido = 0;
      await update.downloadAndInstall((ev) => {
        if (ev.event === "Started") {
          total = ev.data.contentLength || 0;
          recibido = 0;
          setBytes({ recibido: 0, total });
          setProgreso(total ? 0 : null);
        } else if (ev.event === "Progress") {
          recibido += ev.data.chunkLength;
          setBytes({ recibido, total });
          setProgreso(
            total ? Math.min(100, Math.round((recibido / total) * 100)) : null,
          );
        } else if (ev.event === "Finished") {
          setProgreso(100);
          setBytes((b) => ({ ...b, recibido: b.total || b.recibido }));
        }
      });
      setProgreso(100);
      await relaunch();
    } catch (e) {
      console.error("Error al actualizar:", e);
      setEstado("disponible");
      setProgreso(null);
      setBytes({ recibido: 0, total: 0 });
    }
  };

  /** Vista previa de la barra en el navegador (no descarga nada). */
  const previsualizar = () => {
    const TOTAL = 8_400_000;
    setEstado("actualizando");
    setProgreso(0);
    setBytes({ recibido: 0, total: TOTAL });
    if (timerRef.current) window.clearInterval(timerRef.current);
    let p = 0;
    timerRef.current = window.setInterval(() => {
      p = Math.min(100, p + Math.random() * 14 + 6);
      const redondeado = Math.round(p);
      setProgreso(redondeado);
      setBytes({ recibido: Math.round((TOTAL * p) / 100), total: TOTAL });
      if (p >= 100) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        timerRef.current = null;
        window.setTimeout(() => {
          setEstado("inactivo");
          setProgreso(null);
          setBytes({ recibido: 0, total: 0 });
        }, 1100);
      }
    }, 240);
  };

  const manejarClick = async () => {
    // En el navegador no hay actualizador: vista previa de la barra.
    if (!esTauri) {
      if (estado === "actualizando") return;
      previsualizar();
      return;
    }
    if (estado === "actualizando") return;
    if (estado === "disponible" && update) {
      await descargar();
    } else {
      verificar(false);
    }
  };

  const verde = estado === "disponible";
  const girando = estado === "verificando" || estado === "actualizando";
  const descargando = estado === "actualizando";
  const pct = progreso === null ? null : Math.max(0, Math.min(100, progreso));
  const indeterminado = descargando && pct === null;

  return (
    <>
      <button
        type="button"
        onClick={manejarClick}
        title={verde ? "Actualizar aplicación" : "Buscar actualizaciones"}
        aria-label={verde ? "Actualizar aplicación" : "Buscar actualizaciones"}
        className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-all duration-200 ${
          verde
            ? "bg-green-500 text-white shadow-lg shadow-green-500/40 hover:bg-green-600"
            : "bg-gray-200 text-gray-400 hover:bg-gray-300 hover:text-gray-500 dark:bg-white/10 dark:text-gray-500 dark:hover:bg-white/20"
        }`}
      >
        <FiDownload
          className={`h-3.5 w-3.5 ${girando ? "animate-spin" : ""}`}
        />
      </button>

      {/* ── Barra de progreso de la descarga (0 % → 100 %) ──
          Se monta en <body> porque el sidebar tiene transform y
          rompería el position: fixed. */}
      {descargando &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-[100] w-80 rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-white/10 dark:bg-navy-800"
          >
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-500">
              Actualización
            </p>
            <span className="text-sm font-extrabold text-brand-600 dark:text-brand-400">
              {pct === null ? "…" : `${pct}%`}
            </span>
          </div>

          <p className="mt-1 text-sm font-semibold text-navy-700 dark:text-white">
            {pct === null
              ? "Descargando actualización…"
              : pct >= 100
                ? "Descarga completa · instalando…"
                : "Descargando actualización…"}
          </p>

          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-white/10">
            <div
              className={`h-full rounded-full bg-brand-500 transition-all duration-300 ease-out ${
                indeterminado ? "w-1/3 animate-pulse" : ""
              }`}
              style={
                indeterminado ? undefined : { width: `${pct ?? 0}%` }
              }
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
            <span>
              {bytes.total
                ? `${formatoBytes(bytes.recibido)} de ${formatoBytes(bytes.total)}`
                : "Descargando…"}
            </span>
            <span className="font-bold text-navy-700 dark:text-white">
              {pct === null ? "" : `${pct}%`}
            </span>
          </div>
          </div>,
          document.body,
        )}
    </>
  );
};

export default BotonActualizacion;
