/* eslint-disable @typescript-eslint/no-explicit-any */
import { FICHAS_PATOLOGIAS, FICHAS_POBLACIONES } from "data/fichasPatologias";

/**
 * Almacén de fichas educativas de patologías subidas por la profesional.
 * Se guarda en IndexedDB (permite archivos grandes sin el límite de
 * localStorage) y se asocia a un Antecedente Patológico Personal (`appKey`).
 */

export type TipoFicha =
  | "patologia"
  | "medicamento"
  | "ambito"
  | "poblacion"
  | "cuchara";

export interface FichaGuardada {
  id: string;
  /** Tipo de asociación. Las fichas antiguas sin este campo son de patología. */
  tipo?: TipoFicha;
  /** Antecedente Patológico Personal asociado (tipo patología). */
  appKey?: string;
  /** Medicamento asociado (tipo medicamento). */
  medicamento?: string;
  /** Ámbito de atención asociado (tipo ámbito). */
  ambito?: string;
  /** Tipo de paciente asociado (antes "población objetivo"). */
  poblacion?: string;
  etiqueta: string;
  nombreArchivo: string;
  bytes: ArrayBuffer;
  creado: string;
  /** True para las fichas que vienen incluidas por defecto. */
  predeterminada?: boolean;
}

const DB_NAME = "nutricion-fichas";
const STORE = "fichas";
const SEED_KEY = "nutricion-fichas-seed-v3";
/** Semilla de las fichas por población (S9.5): clave aparte para no volver a
 *  sembrar las de patologías (que la profesional puede haber eliminado). */
const SEED_POBLACIONES_KEY = "nutricion-fichas-seed-poblaciones-v1";

function abrirDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Carga un archivo como bytes. */
function cargarArrayBuffer(url: string): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url);
    xhr.responseType = "arraybuffer";
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
      else reject(new Error(`No se pudo cargar ${url} (HTTP ${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error(`Error de red al cargar ${url}`));
    xhr.send();
  });
}

export async function listarFichasGuardadas(): Promise<FichaGuardada[]> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => {
      resolve((req.result as FichaGuardada[]) || []);
      db.close();
    };
    req.onerror = () => {
      reject(req.error);
      db.close();
    };
  });
}

async function existeFicha(id: string): Promise<boolean> {
  const db = await abrirDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(id);
    req.onsuccess = () => {
      resolve(!!req.result);
      db.close();
    };
    req.onerror = () => {
      resolve(false);
      db.close();
    };
  });
}

async function ponerFicha(ficha: FichaGuardada): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(ficha);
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

/**
 * Inserta las fichas predeterminadas (las incluidas en la app) en IndexedDB la
 * primera vez, para que aparezcan en "Fichas guardadas" y se puedan editar o
 * eliminar. Si se eliminan, no se vuelven a sembrar.
 */
/** Elimina registros sembrados con la versión anterior (ids `custom:seed_`). */
async function limpiarSemillasAntiguas(): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const req = store.getAllKeys();
    req.onsuccess = () => {
      (req.result || []).forEach((key) => {
        if (typeof key === "string" && key.startsWith("custom:seed_")) {
          store.delete(key);
        }
      });
    };
    tx.oncomplete = () => {
      resolve();
      db.close();
    };
    tx.onerror = () => {
      resolve();
      db.close();
    };
  });
}

export async function sembrarFichasPorDefecto(): Promise<void> {
  try {
    await limpiarSemillasAntiguas();
    const patologiasListas = localStorage.getItem(SEED_KEY) === "ok";
    const poblacionesListas =
      localStorage.getItem(SEED_POBLACIONES_KEY) === "ok";
    if (patologiasListas && poblacionesListas) return;

    if (!patologiasListas) {
      for (const def of FICHAS_PATOLOGIAS) {
        const id = `seed_${def.clave}`;
        if ((await existeFicha(id)) || (await existeFicha(`custom:${id}`))) {
          continue;
        }
        try {
          const bytes = await cargarArrayBuffer(
            `/fichas-patologias/${def.archivo}`,
          );
          await ponerFicha({
            id,
            tipo: "patologia",
            appKey: def.appFlag || "",
            etiqueta: def.etiqueta,
            nombreArchivo: def.archivo.replace(/\.bin$/, ""),
            bytes,
            creado: new Date().toISOString(),
            predeterminada: true,
          });
        } catch (error) {
          console.warn(`No se pudo sembrar la ficha ${def.archivo}`, error);
        }
      }
      localStorage.setItem(SEED_KEY, "ok");
    }

    // Material por población (S9.5): deportista, pediatría, adulto mayor,
    // embarazo, lactancia y dietas de origen vegetal.
    if (!poblacionesListas) {
      for (const def of FICHAS_POBLACIONES) {
        const id = `seed_${def.clave}`;
        if ((await existeFicha(id)) || (await existeFicha(`custom:${id}`))) {
          continue;
        }
        try {
          const bytes = await cargarArrayBuffer(
            `/fichas-patologias/${def.archivo}`,
          );
          await ponerFicha({
            id,
            tipo: "poblacion",
            poblacion: def.poblaciones[0] || "",
            etiqueta: def.etiqueta,
            nombreArchivo: def.archivo.replace(/\.bin$/, ""),
            bytes,
            creado: new Date().toISOString(),
            predeterminada: true,
          });
        } catch (error) {
          console.warn(`No se pudo sembrar la ficha ${def.archivo}`, error);
        }
      }
      localStorage.setItem(SEED_POBLACIONES_KEY, "ok");
    }
  } catch {
    /* IndexedDB no disponible */
  }
}

/** Lista las fichas, sembrando primero las predeterminadas. */
export async function listarFichasConPredeterminadas(): Promise<
  FichaGuardada[]
> {
  await sembrarFichasPorDefecto();
  return listarFichasGuardadas();
}

export async function guardarFichaGuardada(
  datos: {
    tipo: TipoFicha;
    appKey?: string;
    medicamento?: string;
    ambito?: string;
    poblacion?: string;
    etiqueta: string;
    nombreArchivo: string;
    bytes: ArrayBuffer;
  },
): Promise<FichaGuardada> {
  const ficha: FichaGuardada = {
    id: `ficha_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    ...datos,
    creado: new Date().toISOString(),
  };
  await ponerFicha(ficha);
  return ficha;
}

export async function actualizarFichaGuardada(
  id: string,
  cambios: {
    tipo?: TipoFicha;
    appKey?: string;
    medicamento?: string;
    ambito?: string;
    poblacion?: string;
    etiqueta?: string;
    nombreArchivo?: string;
    bytes?: ArrayBuffer;
  },
): Promise<void> {
  const lista = await listarFichasGuardadas();
  const actual = lista.find((f) => f.id === id);
  if (!actual) return;
  await ponerFicha({
    ...actual,
    ...cambios,
  });
}

export async function eliminarFichaGuardada(id: string): Promise<void> {
  const db = await abrirDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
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

/**
 * Guía de porciones de la cuchara amarilla: el PDF que se anexa al plan
 * cuando está marcado "Se entregó la cuchara amarilla". La profesional puede
 * reemplazarlo desde la sección Fichas; si no, se usa el incluido por defecto.
 */
export const FICHA_CUCHARA_ID = "guia_porciones_amarilla";

/** PDF de la guía actualmente cargado (el propio o el por defecto). */
export async function obtenerGuiaCuchara(): Promise<
  { personalizado: boolean; nombreArchivo: string } | null
> {
  try {
    const lista = await listarFichasGuardadas();
    const propia = lista.find(
      (f) => f.id === FICHA_CUCHARA_ID || f.tipo === "cuchara",
    );
    if (propia) {
      return { personalizado: true, nombreArchivo: propia.nombreArchivo };
    }
    return { personalizado: false, nombreArchivo: "Guía de porciones amarilla" };
  } catch {
    return { personalizado: false, nombreArchivo: "Guía de porciones amarilla" };
  }
}

/** Guarda (o reemplaza) el PDF de la guía de la cuchara amarilla. */
export async function guardarGuiaCuchara(
  bytes: ArrayBuffer,
  nombreArchivo: string,
): Promise<void> {
  await ponerFicha({
    id: FICHA_CUCHARA_ID,
    tipo: "cuchara",
    etiqueta: "Guía de porciones amarilla",
    nombreArchivo,
    bytes,
    creado: new Date().toISOString(),
    predeterminada: false,
  });
}

/** Vuelve al PDF incluido por defecto en la app. */
export async function eliminarGuiaCuchara(): Promise<void> {
  await eliminarFichaGuardada(FICHA_CUCHARA_ID);
}
