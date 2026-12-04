import React, { useCallback, useEffect, useState } from "react";
import { check, Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { FiDownload } from "react-icons/fi";
import { esTauri } from "utils/persistencia";

/**
 * Icono de actualización para la barra lateral.
 *
 * - Círculo oscuro con flecha de descarga.
 * - Se pone VERDE cuando hay una versión nueva disponible.
 * - Al hacer clic comprueba actualizaciones; si hay una, la descarga e
 *   instala directamente y reinicia la aplicación.
 * - En el navegador solo se muestra como vista previa (sin función real).
 */
type Estado = "inactivo" | "verificando" | "disponible" | "actualizando";

const BotonActualizacion: React.FC = () => {
  const [estado, setEstado] = useState<Estado>("inactivo");
  const [update, setUpdate] = useState<Update | null>(null);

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

  const manejarClick = async () => {
    // En el navegador no hay actualizador: solo feedback visual breve.
    if (!esTauri) {
      setEstado("verificando");
      setTimeout(() => setEstado("inactivo"), 800);
      return;
    }
    if (estado === "actualizando") return;
    if (estado === "disponible" && update) {
      // Hay versión nueva: descargar e instalar directamente.
      setEstado("actualizando");
      try {
        await update.downloadAndInstall();
        await relaunch();
      } catch (e) {
        console.error("Error al actualizar:", e);
        setEstado("disponible");
      }
    } else {
      verificar(false);
    }
  };

  const verde = estado === "disponible";
  const girando = estado === "verificando" || estado === "actualizando";

  return (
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
      <FiDownload className={`h-3.5 w-3.5 ${girando ? "animate-spin" : ""}`} />
    </button>
  );
};

export default BotonActualizacion;
