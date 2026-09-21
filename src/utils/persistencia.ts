/* eslint-disable @typescript-eslint/no-explicit-any */
import { invoke } from "@tauri-apps/api/core";

/**
 * Persistencia en archivos físicos (solo en la app de escritorio Tauri).
 *
 * La carpeta de datos es: Documentos\Nutrición App
 * Cada clave de localStorage se guarda en un archivo JSON legible.
 *
 * - Al iniciar: lee los archivos y rellena localStorage (o migra si está vacía).
 * - Al guardar: cada escritura en localStorage se refleja en su archivo.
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
let shimInstalado = false;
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

// ── Escritura / borrado de archivos ──────────────────────────────────────────

export async function escribirArchivo(
  ruta: string,
  contenido: string
): Promise<void> {
  if (!esTauri) return;
  await invoke("escribir_archivo", { ruta, contenido });
}

async function eliminarArchivo(ruta: string): Promise<void> {
  if (!esTauri) return;
  await invoke("eliminar_archivo", { ruta });
}

// ── "Shim": refleja cada escritura de localStorage en su archivo ─────────────

const ELIMINAR = "\u0000__eliminar__";
const pendientes = new Map<string, string>(); // key -> contenido (o ELIMINAR)
const temporizadores = new Map<string, ReturnType<typeof setTimeout>>();

function escribirPendiente(key: string) {
  const t = temporizadores.get(key);
  if (t) clearTimeout(t);
  temporizadores.delete(key);

  if (!pendientes.has(key)) return;
  const value = pendientes.get(key) as string;
  pendientes.delete(key);

  const ruta = rutaDeClave(key);
  if (value === ELIMINAR) {
    eliminarArchivo(ruta).catch((e) =>
      console.error(`[persistencia] No se pudo eliminar ${ruta}:`, e)
    );
  } else {
    escribirArchivo(ruta, value).catch((e) =>
      console.error(`[persistencia] No se pudo escribir ${ruta}:`, e)
    );
  }
}

function programar(key: string, value: string) {
  pendientes.set(key, value);
  const previo = temporizadores.get(key);
  if (previo) clearTimeout(previo);
  const t = setTimeout(() => escribirPendiente(key), 250);
  temporizadores.set(key, t);
}

/** Fuerza la escritura inmediata de todo lo pendiente (al cerrar la app). */
export function vaciarPendientes() {
  for (const key of Array.from(pendientes.keys())) escribirPendiente(key);
}

function instalarShim() {
  if (shimInstalado || !esTauri) return;
  shimInstalado = true;

  const setItemOriginal = Storage.prototype.setItem;
  const removeItemOriginal = Storage.prototype.removeItem;

  Storage.prototype.setItem = function (
    this: Storage,
    key: string,
    value: string
  ) {
    setItemOriginal.call(this, key, value);
    if (this === localStorage && !hidratando && typeof key === "string") {
      programar(key, String(value));
    }
  };

  Storage.prototype.removeItem = function (this: Storage, key: string) {
    removeItemOriginal.call(this, key);
    if (this === localStorage && !hidratando && typeof key === "string") {
      programar(key, ELIMINAR);
    }
  };

  window.addEventListener("beforeunload", () => vaciarPendientes());

  console.info("[persistencia] Escritura directa a archivos activada.");
}

// ── Inicialización ───────────────────────────────────────────────────────────

async function migrarLocalStorageAArchivos(): Promise<void> {
  console.info(
    "[persistencia] Carpeta vacía: migrando localStorage a archivos..."
  );
  let migradas = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const value = localStorage.getItem(key);
    if (value == null) continue;
    try {
      await escribirArchivo(rutaDeClave(key), value);
      migradas++;
    } catch (e) {
      console.error(`[persistencia] Error migrando ${key}:`, e);
    }
  }
  console.info(`[persistencia] Migración completa: ${migradas} claves.`);
}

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
      await migrarLocalStorageAArchivos();
    } else {
      hidratando = true;
      try {
        // Los archivos son la fuente de verdad: limpiar y volver a llenar.
        localStorage.clear();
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

    instalarShim();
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
    localStorage.clear();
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
