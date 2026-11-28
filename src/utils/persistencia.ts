/* eslint-disable @typescript-eslint/no-explicit-any */
import { invoke } from "@tauri-apps/api/core";
import { inicializarRespaldoWeb } from "./almacenWeb";

/**
 * Persistencia en archivos físicos (solo en la app de escritorio Tauri).
 *
 * Carpeta base: Documentos\Nutrición App
 *
 * Estructura (un archivo por paciente, con su nombre completo):
 *   historiapacientes\<Nombre Completo>.json   → el paciente (historia clínica)
 *   antropometrias\<Nombre Completo>.json       → array de registros del paciente
 *   anamnesis\<Nombre Completo>.json            → array de anamnesis del paciente
 *   planes\<Nombre Completo>.json               → array de planes del paciente
 *   notas\<Nombre Completo>.json                → notas de evolución del paciente
 *   otros\<clave>.json                          → cualquier otra clave
 */

export const esTauri =
  typeof window !== "undefined" &&
  ("__TAURI_INTERNALS__" in window || "__TAURI__" in window);

const CARPETA_PACIENTES = "historiapacientes";
const CARPETA_ANTROPOMETRIAS = "antropometrias";
const CARPETA_ANAMNESIS = "anamnesis";
const CARPETA_PLANES = "planes";
const CARPETA_NOTAS = "notas";
const CARPETA_CONSULTAS = "consultas";
const CARPETA_NOTAS_RAPIDAS = "notasRapidas";
const CARPETA_OTROS = "otros";

const PREFIJO_ANAMNESIS = "anamnesisAlimentariaHistorial_";
const PREFIJO_PLANES = "planesNutricionales_";
const PREFIJO_NOTAS = "notas_evolucion_";
const PREFIJO_CONSULTAS = "consultas_";
const PREFIJO_NOTAS_RAPIDAS = "notas_rapidas_";

// ── Utilidades de nombres ────────────────────────────────────────────────────

function normalizar(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizar(s: string): string {
  const limpio = (s || "")
    .replace(/[\\/:*?"<>|]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim();
  return limpio || "Sin nombre";
}

// ── Estado interno ───────────────────────────────────────────────────────────

let inicializado = false;
let hidratando = false;
let shimInstalado = false;
let rutaCarpeta = "";
// En Tauri, localStorage solo sirve como API síncrona para la app. Los datos
// viven en esta memoria y se reflejan en archivos para no agotar la cuota web.
const memoriaTauri = new Map<string, string>();

let nombrePorId: Record<string, string> = {};
let idPorNombre: Record<string, string> = {};
let nombresDuplicados = new Set<string>();
let archivosExistentes = new Set<string>();

export function estaInicializado(): boolean {
  return inicializado;
}
export function estaHidratando(): boolean {
  return hidratando;
}
export function obtenerRutaCarpeta(): string {
  return rutaCarpeta;
}

function nombreArchivoPorId(id: string): string {
  const nombre = nombrePorId[id];
  if (!nombre) return sanitizar(id);
  const norm = normalizar(nombre);
  if (nombresDuplicados.has(norm)) return `${sanitizar(nombre)} (${id})`;
  return sanitizar(nombre);
}

function reconstruirMapas(pacientes: any[]) {
  nombrePorId = {};
  idPorNombre = {};
  const conteo: Record<string, number> = {};
  for (const p of pacientes) {
    const id = String(p?.id ?? "");
    if (!id) continue;
    nombrePorId[id] = p?.nombre || "";
    const norm = normalizar(p?.nombre || "");
    idPorNombre[norm] = id;
    // También indexar el nombre ya saneado (como queda en el archivo)
    idPorNombre[normalizar(sanitizar(p?.nombre || ""))] = id;
    conteo[norm] = (conteo[norm] || 0) + 1;
  }
  nombresDuplicados = new Set(
    Object.keys(conteo).filter((k) => conteo[k] > 1)
  );
}

function idDesdeContenido(contenido: string): string | null {
  try {
    const data = JSON.parse(contenido);
    if (Array.isArray(data)) {
      const conId = data.find((x) => x && x.pacienteId != null);
      if (conId) return String(conId.pacienteId);
      return null;
    }
    if (data && typeof data === "object" && data.pacienteId != null) {
      return String(data.pacienteId);
    }
  } catch {
    /* ignore */
  }
  return null;
}

function idDesdeNombreArchivo(base: string): string | null {
  // "Nombre (123)" → 123
  const m = base.match(/^(.*) \((\d+)\)$/);
  if (m && nombrePorId[m[2]] !== undefined) return m[2];
  const nombre = m ? m[1] : base;
  const norm = normalizar(nombre);
  if (idPorNombre[norm] !== undefined) return idPorNombre[norm];
  if (nombrePorId[base] !== undefined) return base;
  return null;
}

// ── Escritura / borrado de archivos ──────────────────────────────────────────

export async function escribirArchivo(
  ruta: string,
  contenido: string
): Promise<void> {
  if (!esTauri) return;
  await invoke("escribir_archivo", { ruta, contenido });
  archivosExistentes.add(ruta);
}

async function eliminarArchivo(ruta: string): Promise<void> {
  if (!esTauri) return;
  await invoke("eliminar_archivo", { ruta });
  archivosExistentes.delete(ruta);
}

async function limpiarCarpeta(carpeta: string, deseados: Set<string>) {
  const prefijo = carpeta + "/";
  const existentes = Array.from(archivosExistentes).filter((r) =>
    r.startsWith(prefijo)
  );
  for (const r of existentes) {
    if (!deseados.has(r)) {
      try {
        await eliminarArchivo(r);
      } catch (e) {
        console.error(`[persistencia] No se pudo borrar ${r}:`, e);
      }
    }
  }
  for (const r of deseados) archivosExistentes.add(r);
}

// ── Escritura por clave (con división por paciente) ──────────────────────────

async function escribirPacientes(value: string) {
  let pacientes: any[] = [];
  try {
    pacientes = JSON.parse(value);
  } catch {
    return;
  }
  if (!Array.isArray(pacientes)) return;

  reconstruirMapas(pacientes);
  const deseados = new Set<string>();
  for (const p of pacientes) {
    const id = String(p?.id ?? "");
    if (!id) continue;
    const ruta = `${CARPETA_PACIENTES}/${nombreArchivoPorId(id)}.json`;
    deseados.add(ruta);
    await escribirArchivo(ruta, JSON.stringify(p, null, 2));
  }
  await limpiarCarpeta(CARPETA_PACIENTES, deseados);
}

async function escribirAntropometrias(value: string) {
  let registros: any[] = [];
  try {
    registros = JSON.parse(value);
  } catch {
    return;
  }
  if (!Array.isArray(registros)) return;

  const grupos = new Map<string, any[]>();
  for (const r of registros) {
    const id = String(r?.pacienteId ?? "");
    if (!id) continue;
    if (!grupos.has(id)) grupos.set(id, []);
    grupos.get(id)!.push(r);
  }

  const deseados = new Set<string>();
  for (const [id, arr] of grupos) {
    const ruta = `${CARPETA_ANTROPOMETRIAS}/${nombreArchivoPorId(id)}.json`;
    deseados.add(ruta);
    await escribirArchivo(ruta, JSON.stringify(arr, null, 2));
  }
  await limpiarCarpeta(CARPETA_ANTROPOMETRIAS, deseados);
}

export async function escribirClave(key: string, value: string): Promise<void> {
  if (key === "historiasClinicas") {
    await escribirPacientes(value);
    return;
  }
  if (key === "registrosAntropometria") {
    await escribirAntropometrias(value);
    return;
  }
  if (key === "alimentos") {
    await escribirArchivo("alimentos.json", value);
    return;
  }
  if (key === "medicamentos") {
    await escribirArchivo("medicamentos.json", value);
    return;
  }

  let m = key.match(new RegExp(`^${PREFIJO_ANAMNESIS}(.+)$`));
  if (m) {
    await escribirArchivo(
      `${CARPETA_ANAMNESIS}/${nombreArchivoPorId(m[1])}.json`,
      value
    );
    return;
  }
  m = key.match(new RegExp(`^${PREFIJO_PLANES}(.+)$`));
  if (m) {
    await escribirArchivo(
      `${CARPETA_PLANES}/${nombreArchivoPorId(m[1])}.json`,
      value
    );
    return;
  }
  m = key.match(new RegExp(`^${PREFIJO_NOTAS}(.+)$`));
  if (m) {
    await escribirArchivo(
      `${CARPETA_NOTAS}/${nombreArchivoPorId(m[1])}.json`,
      value
    );
    return;
  }
  m = key.match(new RegExp(`^${PREFIJO_CONSULTAS}(.+)$`));
  if (m) {
    await escribirArchivo(
      `${CARPETA_CONSULTAS}/${nombreArchivoPorId(m[1])}.json`,
      value
    );
    return;
  }
  m = key.match(new RegExp(`^${PREFIJO_NOTAS_RAPIDAS}(.+)$`));
  if (m) {
    await escribirArchivo(
      `${CARPETA_NOTAS_RAPIDAS}/${nombreArchivoPorId(m[1])}.json`,
      value
    );
    return;
  }

  await escribirArchivo(`${CARPETA_OTROS}/${sanitizar(key)}.json`, value);
}

async function eliminarClave(key: string): Promise<void> {
  if (key === "historiasClinicas") {
    await limpiarCarpeta(CARPETA_PACIENTES, new Set());
    return;
  }
  if (key === "registrosAntropometria") {
    await limpiarCarpeta(CARPETA_ANTROPOMETRIAS, new Set());
    return;
  }
  if (key === "alimentos") {
    try {
      await eliminarArchivo("alimentos.json");
    } catch {
      /* ignore */
    }
    return;
  }
  if (key === "medicamentos") {
    try {
      await eliminarArchivo("medicamentos.json");
    } catch {
      /* ignore */
    }
    return;
  }
  const mapaPrefijos: [string, string][] = [
    [PREFIJO_ANAMNESIS, CARPETA_ANAMNESIS],
    [PREFIJO_PLANES, CARPETA_PLANES],
    [PREFIJO_NOTAS, CARPETA_NOTAS],
    [PREFIJO_CONSULTAS, CARPETA_CONSULTAS],
    [PREFIJO_NOTAS_RAPIDAS, CARPETA_NOTAS_RAPIDAS],
  ];
  for (const [prefijo, carpeta] of mapaPrefijos) {
    if (key.startsWith(prefijo)) {
      const id = key.slice(prefijo.length);
      try {
        await eliminarArchivo(`${carpeta}/${nombreArchivoPorId(id)}.json`);
      } catch {
        /* ignore */
      }
      return;
    }
  }
  try {
    await eliminarArchivo(`${CARPETA_OTROS}/${sanitizar(key)}.json`);
  } catch {
    /* ignore */
  }
}

/** Reescribe los archivos por paciente (anamnesis, planes, notas, consultas). */
async function reescribirPerPaciente() {
  const grupos: [string, string][] = [
    [PREFIJO_ANAMNESIS, CARPETA_ANAMNESIS],
    [PREFIJO_PLANES, CARPETA_PLANES],
    [PREFIJO_NOTAS, CARPETA_NOTAS],
    [PREFIJO_CONSULTAS, CARPETA_CONSULTAS],
    [PREFIJO_NOTAS_RAPIDAS, CARPETA_NOTAS_RAPIDAS],
  ];

  for (const [prefijo, carpeta] of grupos) {
    const deseados = new Set<string>();
    for (const id of Object.keys(nombrePorId)) {
      const valor = localStorage.getItem(prefijo + id);
      if (valor == null) continue;
      const ruta = `${carpeta}/${nombreArchivoPorId(id)}.json`;
      await escribirArchivo(ruta, valor);
      deseados.add(ruta);
    }
    await limpiarCarpeta(carpeta, deseados);
  }
}

// ── "Shim": refleja cada escritura de localStorage en los archivos ───────────

const ELIMINAR = "\u0000__eliminar__";
const pendientes = new Map<string, string>();
const temporizadores = new Map<string, ReturnType<typeof setTimeout>>();

async function procesarPendiente(key: string, value = pendientes.get(key)) {
  if (value === undefined) return;
  pendientes.delete(key);
  try {
    if (value === ELIMINAR) {
      await eliminarClave(key);
    } else {
      await escribirClave(key, value);
      if (key === "historiasClinicas") {
        await reescribirPerPaciente();
      }
    }
  } catch (e) {
    console.error(`[persistencia] Error escribiendo ${key}:`, e);
  }
}

function escribirPendiente(key: string) {
  const t = temporizadores.get(key);
  if (t) clearTimeout(t);
  temporizadores.delete(key);
  if (!pendientes.has(key)) return;
  void procesarPendiente(key, pendientes.get(key));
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

/** Espera a que las escrituras pendientes terminen antes de cambiar de pantalla. */
export async function vaciarPendientesAsync(): Promise<void> {
  const trabajos: Promise<void>[] = [];
  for (const key of Array.from(pendientes.keys())) {
    const timer = temporizadores.get(key);
    if (timer) clearTimeout(timer);
    temporizadores.delete(key);
    const value = pendientes.get(key);
    if (value !== undefined) trabajos.push(procesarPendiente(key, value));
  }
  await Promise.all(trabajos);
}

function instalarShim() {
  if (shimInstalado || !esTauri) return;
  const almacenamiento = window.localStorage;
  const setItemOriginal = Storage.prototype.setItem;
  const getItemOriginal = Storage.prototype.getItem;
  const removeItemOriginal = Storage.prototype.removeItem;
  const clearOriginal = Storage.prototype.clear;
  const keyOriginal = Storage.prototype.key;

  for (let i = 0; i < almacenamiento.length; i++) {
    const key = almacenamiento.key(i);
    if (key) {
      const value = getItemOriginal.call(almacenamiento, key);
      if (value !== null) memoriaTauri.set(key, value);
    }
  }

  shimInstalado = true;

  Storage.prototype.getItem = function (this: Storage, key: string) {
    if (this === almacenamiento) return memoriaTauri.get(String(key)) ?? null;
    return getItemOriginal.call(this, key);
  };

  Storage.prototype.setItem = function (
    this: Storage,
    key: string,
    value: string,
  ) {
    if (this !== almacenamiento) {
      setItemOriginal.call(this, key, value);
      return;
    }
    const texto = String(value);
    memoriaTauri.set(String(key), texto);
    if (!hidratando && typeof key === "string") {
      programar(key, texto);
    }
  };

  Storage.prototype.removeItem = function (this: Storage, key: string) {
    if (this !== almacenamiento) {
      removeItemOriginal.call(this, key);
      return;
    }
    memoriaTauri.delete(String(key));
    if (!hidratando && typeof key === "string") {
      programar(key, ELIMINAR);
    }
  };

  Storage.prototype.clear = function (this: Storage) {
    if (this !== almacenamiento) {
      clearOriginal.call(this);
      return;
    }
    const claves = Array.from(memoriaTauri.keys());
    memoriaTauri.clear();
    if (!hidratando) claves.forEach((key) => programar(key, ELIMINAR));
  };

  Storage.prototype.key = function (this: Storage, index: number) {
    if (this !== almacenamiento) return keyOriginal.call(this, index);
    return Array.from(memoriaTauri.keys())[index] ?? null;
  };

  const descriptorLength = Object.getOwnPropertyDescriptor(Storage.prototype, "length");
  if (descriptorLength?.configurable !== false) {
    Object.defineProperty(Storage.prototype, "length", {
      configurable: true,
      enumerable: true,
      get() {
        return this === almacenamiento
          ? memoriaTauri.size
          : descriptorLength?.get?.call(this) ?? 0;
      },
    });
  }

  window.addEventListener("beforeunload", () => vaciarPendientes());

  console.info("[persistencia] Escritura directa a archivos activada.");
}

// ── Lectura / hidratación ────────────────────────────────────────────────────

function leerCarpeta(archivos: Record<string, string>, carpeta: string): string[] {
  const prefijo = carpeta + "/";
  return Object.keys(archivos).filter((r) => r.startsWith(prefijo));
}

function asignarPorCarpeta(
  archivos: Record<string, string>,
  carpeta: string,
  prefijoClave: string
) {
  for (const r of leerCarpeta(archivos, carpeta)) {
    const base = r
      .slice(carpeta.length + 1)
      .replace(/\.json$/i, "");
    const id = idDesdeContenido(archivos[r]) || idDesdeNombreArchivo(base);
    if (!id) {
      console.warn(`[persistencia] No se pudo identificar el paciente de ${r}`);
      continue;
    }
    localStorage.setItem(prefijoClave + id, archivos[r]);
  }
}

function hidratarDesdeArchivos(archivos: Record<string, string>) {
  // Si no hay archivos, NO tocar localStorage: se migrará desde él.
  if (Object.keys(archivos).length === 0) return;

  const localAntes: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) localAntes[key] = localStorage.getItem(key) || "";
  }

  hidratando = true;
  try {
    localStorage.clear();

    // 1) Pacientes
    let pacientes: any[] = [];
    const rutasPac = leerCarpeta(archivos, CARPETA_PACIENTES);
    if (rutasPac.length > 0) {
      for (const r of rutasPac) {
        try {
          const p = JSON.parse(archivos[r]);
          if (p && typeof p === "object") pacientes.push(p);
        } catch {
          /* ignore */
        }
      }
    } else if (archivos["pacientes.json"]) {
      try {
        const arr = JSON.parse(archivos["pacientes.json"]);
        if (Array.isArray(arr)) pacientes = arr;
      } catch {
        /* ignore */
      }
    }
    reconstruirMapas(pacientes);
    if (pacientes.length > 0) {
      localStorage.setItem("historiasClinicas", JSON.stringify(pacientes));
    }

    // 2) Antropometrías
    let registros: any[] = [];
    const rutasAnt = leerCarpeta(archivos, CARPETA_ANTROPOMETRIAS);
    if (rutasAnt.length > 0) {
      for (const r of rutasAnt) {
        try {
          const a = JSON.parse(archivos[r]);
          if (Array.isArray(a)) registros.push(...a);
        } catch {
          /* ignore */
        }
      }
    } else if (archivos["antropometria.json"]) {
      try {
        const a = JSON.parse(archivos["antropometria.json"]);
        if (Array.isArray(a)) registros = a;
      } catch {
        /* ignore */
      }
    }
    if (registros.length > 0) {
      localStorage.setItem("registrosAntropometria", JSON.stringify(registros));
    }

    // Lista editable de alimentos
    if (archivos["alimentos.json"]) {
      localStorage.setItem("alimentos", archivos["alimentos.json"]);
    }

    // Catálogo de medicamentos y suplementos
    if (archivos["medicamentos.json"]) {
      localStorage.setItem("medicamentos", archivos["medicamentos.json"]);
    }

    // 3) Anamnesis / planes / notas / consultas
    asignarPorCarpeta(archivos, CARPETA_ANAMNESIS, PREFIJO_ANAMNESIS);
    asignarPorCarpeta(archivos, CARPETA_PLANES, PREFIJO_PLANES);
    asignarPorCarpeta(archivos, CARPETA_NOTAS, PREFIJO_NOTAS);
    asignarPorCarpeta(archivos, CARPETA_CONSULTAS, PREFIJO_CONSULTAS);
    asignarPorCarpeta(archivos, CARPETA_NOTAS_RAPIDAS, PREFIJO_NOTAS_RAPIDAS);

    // 4) Otros
    for (const r of leerCarpeta(archivos, CARPETA_OTROS)) {
      const clave = r.slice(CARPETA_OTROS.length + 1).replace(/\.json$/i, "");
      if (clave) localStorage.setItem(clave, archivos[r]);
    }

    // No perder datos antiguos que todavía estaban en localStorage.
    for (const [key, value] of Object.entries(localAntes)) {
      const actual = localStorage.getItem(key);
      if (actual == null) {
        localStorage.setItem(key, value);
        continue;
      }

      const esHistorial =
        key === "historiasClinicas" ||
        key === "registrosAntropometria" ||
        key.startsWith(PREFIJO_ANAMNESIS) ||
        key.startsWith(PREFIJO_PLANES) ||
        key.startsWith(PREFIJO_NOTAS) ||
        key.startsWith(PREFIJO_CONSULTAS) ||
        key.startsWith(PREFIJO_NOTAS_RAPIDAS);
      if (!esHistorial) continue;

      try {
        const listaArchivo = JSON.parse(actual);
        const listaLocal = JSON.parse(value);
        if (!Array.isArray(listaArchivo) || !Array.isArray(listaLocal)) continue;
        // Identidad: id si existe, si no fecha (las anamnesis no traen id;
        // antes se deduplicaba sólo por id y las entradas sin id se
        // concatenaban en cada inicio, duplicando el historial).
        const claveDe = (item: any): string => {
          const id = item?.id;
          if (id !== undefined && id !== null && String(id) !== "") return `id:${id}`;
          if (item?.fecha) return `fecha:${item.fecha}`;
          return "";
        };
        const vistas = new Set<string>();
        const combinada = [...listaArchivo, ...listaLocal].filter((item: any) => {
          const k = claveDe(item);
          if (!k) return true; // sin identificador: conservar (no perder datos)
          if (vistas.has(k)) return false;
          vistas.add(k);
          return true;
        });
        localStorage.setItem(key, JSON.stringify(combinada));
      } catch {
        // Conservar la versión de archivo si el formato antiguo no es JSON válido.
      }
    }
  } finally {
    hidratando = false;
  }
}

function necesitaMigracion(archivos: Record<string, string>): boolean {
  const hayNuevo =
    leerCarpeta(archivos, CARPETA_PACIENTES).length > 0 ||
    leerCarpeta(archivos, CARPETA_ANTROPOMETRIAS).length > 0;
  const hayViejo =
    archivos["pacientes.json"] !== undefined ||
    archivos["antropometria.json"] !== undefined;
  return !hayNuevo || hayViejo;
}

async function reescribirTodo() {
  // Respaldo de seguridad: volcar todo el localStorage actual a un archivo
  // antes de migrar (por si algo sale mal).
  try {
    const dump: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) dump[k] = localStorage.getItem(k) || "";
    }
    if (Object.keys(dump).length > 0) {
      await escribirArchivo(
        "_respaldo_antes_de_migrar.json",
        JSON.stringify(dump, null, 2)
      );
    }
  } catch {
    /* ignore */
  }

  const rawPac = localStorage.getItem("historiasClinicas");
  if (rawPac != null) await escribirClave("historiasClinicas", rawPac);

  const rawAnt = localStorage.getItem("registrosAntropometria");
  if (rawAnt != null) await escribirClave("registrosAntropometria", rawAnt);

  await reescribirPerPaciente();

  for (const viejo of ["pacientes.json", "antropometria.json"]) {
    if (archivosExistentes.has(viejo)) {
      try {
        await eliminarArchivo(viejo);
      } catch {
        /* ignore */
      }
    }
  }
}

/**
 * Lee los archivos y rellena localStorage. Debe llamarse (y esperarse)
 * antes de renderizar la app.
 */
export async function inicializarPersistencia(): Promise<void> {
  if (!esTauri) {
    // En el navegador, localStorage tiene una cuota pequeña. Se activa un
    // respaldo en IndexedDB para que los historiales grandes (antropometría)
    // no fallen con QuotaExceededError.
    try {
      await inicializarRespaldoWeb();
    } catch (e) {
      console.error("[persistencia] No se pudo activar el respaldo web:", e);
    }
    console.info(
      "[persistencia] Modo navegador: se usa localStorage (sin archivos)."
    );
    inicializado = true;
    return;
  }

  try {
    // Instalar antes de leer los archivos: así ningún guardado usa el
    // localStorage real (cuota del WebView), aunque falle la lectura inicial.
    instalarShim();

    rutaCarpeta = await invoke<string>("ruta_base");
    console.info(`[persistencia] Carpeta de datos: ${rutaCarpeta}`);

    const archivos = await invoke<Record<string, string>>("leer_archivos");
    archivosExistentes = new Set(Object.keys(archivos));
    console.info(
      `[persistencia] Archivos encontrados: ${archivosExistentes.size}`
    );

    // La carga inicial también usa la memoria y no la cuota del WebView.
    hidratarDesdeArchivos(archivos);

    if (necesitaMigracion(archivos)) {
      console.info("[persistencia] Migrando al formato por paciente...");
      await reescribirTodo();
      console.info("[persistencia] Migración completa.");
    }

  } catch (e) {
    console.error(
      "[persistencia] Error al inicializar los archivos (se seguirá usando la memoria interna y se reintentará escribir):",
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
  archivosExistentes = new Set(Object.keys(archivos));
  hidratarDesdeArchivos(archivos);
  // Las edades derivadas de la fecha de nacimiento se recalculan tras
  // rehidratar, por si los archivos traen valores antiguos.
  try {
    const { actualizarEdadesHistoriasClinicas } = await import("./edadPaciente");
    actualizarEdadesHistoriasClinicas();
  } catch {
    /* ignore */
  }
  try {
    const { cargarAlimentos } = await import("data/alimentos");
    cargarAlimentos();
  } catch {
    /* ignore */
  }
  try {
    const { cargarCatalogoMedicamentos } = await import("data/catalogoMedicamentos");
    cargarCatalogoMedicamentos();
  } catch {
    /* ignore */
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
 * Fuerza la escritura de TODO el localStorage a los archivos (sin esperar el
 * debounce). Útil tras una importación, antes de recargar la página.
 */
export async function sincronizarTodo(): Promise<void> {
  if (!esTauri) return;
  for (const t of temporizadores.values()) clearTimeout(t);
  temporizadores.clear();
  pendientes.clear();

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const value = localStorage.getItem(key);
    if (value == null) continue;
    try {
      await escribirClave(key, value);
    } catch (e) {
      console.error(`[persistencia] Error sincronizando ${key}:`, e);
    }
  }

  await reescribirPerPaciente();
}
