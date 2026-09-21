/* eslint-disable @typescript-eslint/no-explicit-any */
import { invoke } from "@tauri-apps/api/core";

/**
 * Persistencia en archivos físicos (solo en la app de escritorio Tauri).
 *
 * La carpeta de datos es: Documentos\Nutrición App
 * Cada clave de localStorage se guarda en un archivo JSON legible.
 *
 * Etapa 1: detección de Tauri, mapeo de claves y lectura/hidratación.
 */

// ¿Estamos corriendo dentro de la app Tauri? (no en un navegador normal)
export const esTauri =
  typeof window !== "undefined" &&
  ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

// ── Mapeo clave localStorage ↔ ruta relativa del archivo ─────────────────────

export function rutaDeClave(key: string): string {
  if (key === "historiasClinicas") return "pacientes.json";
  if (key === "registrosAntropometria") return "antropometria.json";

  let m = key.match(/^anamnesisAlimentariaHistorial_(.+)$/);
  if (m) return `anamnesis/${m[1]}.json`;

  m = key.match(/^planesNutricionales_(.+)$/);
  if (m) return `planes/${m[1]}.json`;

  m = key.match(/^notas_evolucion_(.+)$/);
  if (m) return `notas/${m[1]}.json`;

  return `otros/${key}.json`;
}

export function claveDeRuta(ruta: string): string | null {
  const r = ruta.replace(/\\/g, "/");
  if (r === "pacientes.json") return "historiasClinicas";
  if (r === "antropometria.json") return "registrosAntropometria";

  let m = r.match(/^anamnesis\/(.+)\.json$/);
  if (m) return `anamnesisAlimentariaHistorial_${m[1]}`;

  m = r.match(/^planes\/(.+)\.json$/);
  if (m) return `planesNutricionales_${m[1]}`;

  m = r.match(/^notas\/(.+)\.json$/);
  if (m) return `notas_evolucion_${m[1]}`;

  m = r.match(/^otros\/(.+)\.json$/);
  if (m) return m[1];

  return null;
}

// ── Estado interno ───────────────────────────────────────────────────────────

let inicializado = false;
let hidratando = false;
let rutaCarpeta = "";

export function estaInicializado(): boolean {
  return inicializado;
}

export function estaHidratando(): boolean {
  return hidratando;
}

export function obtenerRutaCarpeta(): string {
  return rutaCarpeta;
}

// ── Inicialización ───────────────────────────────────────────────────────────

/**
 * Lee los archivos de la carpeta de datos y rellena localStorage.
 * Debe llamarse (y esperarse) antes de renderizar la app.
 */
export async function inicializarPersistencia(): Promise<void> {
  if (!esTauri) {
    console.info(
      "[persistencia] Modo navegador: se usa localStorage (sin archivos)."
    );
    inicializado = true;
    return;
  }

  try {
    rutaCarpeta = await invoke<string>("ruta_base");
    console.info(`[persistencia] Carpeta de datos: ${rutaCarpeta}`);

    const archivos = await invoke<Record<string, string>>("leer_archivos");
    const rutas = Object.keys(archivos);
    console.info(
      `[persistencia] Archivos encontrados: ${rutas.length}`,
      rutas
    );

    if (rutas.length === 0) {
      // Primera ejecución con el nuevo sistema: todavía no hay archivos.
      console.info(
        "[persistencia] Carpeta vacía. (La migración se hará en la Etapa 2)."
      );
    } else {
      hidratando = true;
      try {
        for (const [rel, contenido] of Object.entries(archivos)) {
          const clave = claveDeRuta(rel);
          if (!clave) continue;
          try {
            localStorage.setItem(clave, contenido);
          } catch (e) {
            console.warn(`[persistencia] No se pudo hidratar ${clave}`, e);
          }
        }
      } finally {
        hidratando = false;
      }
      console.info("[persistencia] localStorage hidratado desde los archivos.");
    }
  } catch (e) {
    console.error(
      "[persistencia] Error al inicializar (se seguirá usando localStorage):",
      e
    );
  } finally {
    inicializado = true;
  }
}

/**
 * Vuelve a leer los archivos y reemplaza localStorage (para el botón manual).
 */
export async function recargarDesdeArchivo(): Promise<void> {
  if (!esTauri) return;
  const archivos = await invoke<Record<string, string>>("leer_archivos");
  hidratando = true;
  try {
    for (const [rel, contenido] of Object.entries(archivos)) {
      const clave = claveDeRuta(rel);
      if (clave) localStorage.setItem(clave, contenido);
    }
  } finally {
    hidratando = false;
  }
}

/**
 * Abre la carpeta de datos en el Explorador (solo Tauri).
 */
export async function abrirCarpetaDatos(): Promise<void> {
  if (!esTauri) return;
  await invoke("abrir_carpeta");
}

/**
 * Escribe un archivo (usado en la Etapa 2 por el shim). Por ahora expuesto
 * para pruebas y para la migración.
 */
export async function escribirArchivo(
  ruta: string,
  contenido: string
): Promise<void> {
  if (!esTauri) return;
  await invoke("escribir_archivo", { ruta, contenido });
}
