/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Respaldo de localStorage en IndexedDB para la versión web.
 *
 * El navegador limita localStorage a ~5 MB por origen. Cuando se llena,
 * `setItem` lanza `QuotaExceededError` y el dato no se guarda (por ejemplo,
 * el historial de antropometría). IndexedDB tiene una cuota mucho mayor, así
 * que lo usamos como respaldo sin cambiar el resto de la app:
 *
 *  - Al iniciar se cargan en memoria las claves respaldadas.
 *  - Si una escritura falla por cuota, el valor se guarda en IndexedDB y se
 *    libera la copia de localStorage.
 *  - Las lecturas siguen siendo síncronas (desde memoria), por lo que todos
 *    los componentes que usan `localStorage.getItem` funcionan igual.
 *  - El historial de antropometría se migra a IndexedDB desde el inicio para
 *    dejar espacio libre en localStorage.
 */

const DB_NAME = "nutricion-datos-web";
const DB_VERSION = 1;
const STORE = "claves";
const CLAVE_ANTROPOMETRIA = "registrosAntropometria";

const memoria = new Map<string, string>();
const respaldadas = new Set<string>();

let shimInstalado = false;
let nativoGetItem: ((key: string) => string | null) | null = null;
let nativoSetItem:
  | ((key: string, value: string) => void)
  | null = null;
let nativoRemoveItem: ((key: string) => void) | null = null;
let nativoKey: ((index: number) => string | null) | null = null;
let nativoClear: (() => void) | null = null;
let nativoLength: (() => number) | null = null;

function hayStorage(): boolean {
  return typeof window !== "undefined" && typeof Storage !== "undefined";
}

function capturarMetodosNativos() {
  if (nativoGetItem || !hayStorage()) return;
  nativoGetItem = Storage.prototype.getItem;
  nativoSetItem = Storage.prototype.setItem;
  nativoRemoveItem = Storage.prototype.removeItem;
  nativoKey = Storage.prototype.key;
  nativoClear = Storage.prototype.clear;
  const descriptor = Object.getOwnPropertyDescriptor(
    Storage.prototype,
    "length"
  );
  nativoLength = descriptor?.get
    ? () => descriptor.get!.call(window.localStorage)
    : () => window.localStorage.length;
}

function esErrorDeCuota(error: unknown): boolean {
  if (!error) return false;
  const e = error as any;
  return (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    e.code === 22 ||
    e.code === 1014
  );
}

function abrirDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "clave" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function leerTodasLasClaves(): Promise<Record<string, string>> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      const resultado: Record<string, string> = {};
      for (const item of (req.result || []) as Array<{
        clave: string;
        valor: string;
      }>) {
        if (item && typeof item.clave === "string") {
          resultado[item.clave] = String(item.valor ?? "");
        }
      }
      resolve(resultado);
      db.close();
    };
    req.onerror = () => {
      reject(req.error);
      db.close();
    };
  });
}

async function escribirClaveDB(clave: string, valor: string): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put({ clave, valor });
    tx.oncomplete = () => {
      resolve();
      db.close();
    };
    tx.onerror = () => {
      reject(tx.error);
      db.close();
    };
  });
}

async function eliminarClaveDB(clave: string): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(clave);
    tx.oncomplete = () => {
      resolve();
      db.close();
    };
    tx.onerror = () => {
      reject(tx.error);
      db.close();
    };
  });
}

// ── Fusión de historiales ────────────────────────────────────────────────────

function claveDeRegistro(item: any): string {
  const id = item?.id;
  if (id !== undefined && id !== null && String(id) !== "") {
    return `id:${id}`;
  }
  if (item?.fecha) return `fecha:${item.fecha}`;
  return "";
}

/**
 * Une dos versiones del historial sin perder registros. Ante un mismo `id`
 * prevalece la versión de IndexedDB (más reciente) conservando los campos que
 * sólo estén en la copia de localStorage.
 */
function fusionarHistorial(base: string, extra: string): string {
  let listaBase: any[] = [];
  let listaExtra: any[] = [];
  try {
    const a = JSON.parse(base);
    if (Array.isArray(a)) listaBase = a;
  } catch {
    return extra;
  }
  try {
    const b = JSON.parse(extra);
    if (Array.isArray(b)) listaExtra = b;
  } catch {
    return base;
  }

  const porClave = new Map<string, any>();
  const sinClave: any[] = [];
  for (const item of listaBase) {
    const k = claveDeRegistro(item);
    if (!k) sinClave.push(item);
    else porClave.set(k, item);
  }
  for (const item of listaExtra) {
    const k = claveDeRegistro(item);
    if (!k) {
      sinClave.push(item);
      continue;
    }
    const anterior = porClave.get(k);
    porClave.set(k, anterior ? { ...item, ...anterior } : item);
  }

  return JSON.stringify([...porClave.values(), ...sinClave]);
}

// ── Respaldo perezoso (cualquier clave que exceda la cuota) ──────────────────

// Serializa las operaciones por clave para que una escritura y un borrado
// seguidos no se pisen entre sí (IndexedDB es asíncrono).
const colas = new Map<string, Promise<void>>();

function encolar(clave: string, tarea: () => Promise<void>): Promise<void> {
  const previo = colas.get(clave) ?? Promise.resolve();
  const siguiente = previo.catch(() => undefined).then(tarea);
  colas.set(clave, siguiente);
  void siguiente
    .finally(() => {
      if (colas.get(clave) === siguiente) colas.delete(clave);
    })
    .catch(() => undefined);
  return siguiente;
}

function moverARespaldo(clave: string, valor: string) {
  memoria.set(clave, valor);
  respaldadas.add(clave);
  void encolar(clave, async () => {
    await escribirClaveDB(clave, valor);
    // Si mientras tanto se guardó otra versión o se borró la clave, no tocar
    // la copia nativa: la operación más reciente ya se encargará.
    if (respaldadas.has(clave) && memoria.get(clave) === valor) {
      try {
        nativoRemoveItem?.call(window.localStorage, clave);
      } catch {
        /* ignore */
      }
    }
  }).catch((e) => {
    console.error(
      `[almacenWeb] No se pudo respaldar "${clave}" en IndexedDB:`,
      e
    );
  });
}

function instalarShim() {
  if (shimInstalado || !hayStorage()) return;
  if (!nativoGetItem || !nativoSetItem || !nativoRemoveItem) return;

  const almacenamiento = window.localStorage;
  shimInstalado = true;

  Storage.prototype.getItem = function (this: Storage, key: string) {
    const k = String(key);
    if (this === almacenamiento && respaldadas.has(k)) {
      return memoria.get(k) ?? null;
    }
    return nativoGetItem!.call(this, key);
  };

  Storage.prototype.setItem = function (
    this: Storage,
    key: string,
    value: string
  ) {
    if (this !== almacenamiento) {
      nativoSetItem!.call(this, key, value);
      return;
    }
    const k = String(key);
    const v = String(value);
    if (respaldadas.has(k)) {
      moverARespaldo(k, v);
      return;
    }
    try {
      nativoSetItem!.call(this, k, v);
    } catch (e) {
      if (!esErrorDeCuota(e)) throw e;
      console.warn(
        `[almacenWeb] localStorage lleno al guardar "${k}"; se usará IndexedDB.`
      );
      moverARespaldo(k, v);
    }
  };

  Storage.prototype.removeItem = function (this: Storage, key: string) {
    if (this === almacenamiento) {
      const k = String(key);
      if (respaldadas.has(k)) {
        memoria.delete(k);
        respaldadas.delete(k);
        void encolar(k, () => eliminarClaveDB(k)).catch((e) =>
          console.error(`[almacenWeb] No se pudo borrar "${k}":`, e)
        );
      }
      nativoRemoveItem!.call(this, k);
      return;
    }
    nativoRemoveItem!.call(this, key);
  };

  Storage.prototype.clear = function (this: Storage) {
    if (this !== almacenamiento) {
      nativoClear?.call(this);
      return;
    }
    const claves = Array.from(respaldadas);
    memoria.clear();
    respaldadas.clear();
    for (const k of claves) {
      void encolar(k, () => eliminarClaveDB(k)).catch((e) =>
        console.error(`[almacenWeb] No se pudo borrar "${k}":`, e)
      );
    }
    nativoClear?.call(this);
  };

  Storage.prototype.key = function (this: Storage, index: number) {
    if (this !== almacenamiento || !nativoKey) {
      return nativoKey!.call(this, index);
    }
    const totalNativo = nativoLength ? nativoLength.call(this) : 0;
    const claves: string[] = [];
    for (let i = 0; i < totalNativo; i++) {
      const k = nativoKey.call(this, i);
      if (k) claves.push(k);
    }
    for (const k of respaldadas) {
      if (!claves.includes(k)) claves.push(k);
    }
    return claves[index] ?? null;
  };

  const descriptorLength = Object.getOwnPropertyDescriptor(
    Storage.prototype,
    "length"
  );
  if (descriptorLength?.configurable !== false) {
    Object.defineProperty(Storage.prototype, "length", {
      configurable: true,
      enumerable: true,
      get() {
        if (this !== almacenamiento) {
          return descriptorLength?.get?.call(this) ?? 0;
        }
        const totalNativo = descriptorLength?.get?.call(this) ?? 0;
        let total = totalNativo;
        if (nativoGetItem) {
          for (const k of respaldadas) {
            if (nativoGetItem.call(this, k) === null) total++;
          }
        }
        return total;
      },
    });
  }
}

/**
 * Activa el respaldo en IndexedDB. Debe esperarse antes de renderizar la app
 * (igual que `inicializarPersistencia`).
 */
export async function inicializarRespaldoWeb(): Promise<void> {
  if (!hayStorage() || typeof indexedDB === "undefined") return;

  capturarMetodosNativos();

  try {
    const guardadas = await leerTodasLasClaves();
    for (const [clave, valor] of Object.entries(guardadas)) {
      memoria.set(clave, valor);
      respaldadas.add(clave);
    }
  } catch (e) {
    // Sin IndexedDB no se puede respaldar: se mantiene el comportamiento
    // normal de localStorage (y el error de cuota se mostrará si ocurre).
    console.error("[almacenWeb] No se pudo abrir IndexedDB:", e);
    return;
  }

  // Migrar el historial de antropometría para liberar espacio cuanto antes.
  try {
    const nativo = nativoGetItem?.call(
      window.localStorage,
      CLAVE_ANTROPOMETRIA
    );
    if (nativo != null) {
      const enDB = memoria.get(CLAVE_ANTROPOMETRIA);
      const fusionado = enDB ? fusionarHistorial(enDB, nativo) : nativo;
      await escribirClaveDB(CLAVE_ANTROPOMETRIA, fusionado);
      memoria.set(CLAVE_ANTROPOMETRIA, fusionado);
      respaldadas.add(CLAVE_ANTROPOMETRIA);
      nativoRemoveItem?.call(window.localStorage, CLAVE_ANTROPOMETRIA);
      console.info(
        "[almacenWeb] Historial de antropometría migrado a IndexedDB."
      );
    }
  } catch (e) {
    // Si falla la migración, se conserva la copia en localStorage.
    respaldadas.delete(CLAVE_ANTROPOMETRIA);
    memoria.delete(CLAVE_ANTROPOMETRIA);
    console.error(
      "[almacenWeb] No se pudo migrar el historial de antropometría:",
      e
    );
  }

  // Las demás claves respaldadas ya viven en IndexedDB: eliminar la copia
  // antigua de localStorage para liberar cuota (IndexedDB siempre se escribe
  // antes de borrar la copia nativa).
  for (const clave of Array.from(respaldadas)) {
    if (clave === CLAVE_ANTROPOMETRIA) continue;
    try {
      if (nativoGetItem?.call(window.localStorage, clave) != null) {
        nativoRemoveItem?.call(window.localStorage, clave);
      }
    } catch {
      /* ignore */
    }
  }

  instalarShim();
}
