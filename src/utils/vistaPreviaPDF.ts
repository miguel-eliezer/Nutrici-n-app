/**
 * Vista previa de la página 1 de un PDF.
 *
 * Se usa en la lista de Fichas para mostrar un miniatura de cada ficha sin
 * tener que abrir el archivo. El render lo hace pdf.js en un <canvas> y se
 * devuelve como data URL (JPEG) para pintarla en un <img>.
 *
 * El worker se sirve desde `public/pdf.worker.min.mjs` (mismo origen).
 */
import * as pdfjs from "pdfjs-dist";

let workerListo = false;

function asegurarWorker(): void {
  if (workerListo) return;
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  workerListo = true;
}

/**
 * Renderiza la primera página del PDF y devuelve un data URL.
 * Devuelve `null` si el archivo no se puede leer (se muestra un hueco).
 *
 * @param bytes  Contenido del PDF.
 * @param anchoPx Ancho deseado de la miniatura (el alto sale proporcional).
 */
export async function renderizarPagina1(
  bytes: ArrayBuffer,
  anchoPx = 220,
): Promise<string | null> {
  if (!bytes || bytes.byteLength === 0) return null;
  try {
    asegurarWorker();
    // Copia defensiva: pdf.js puede transferir el buffer y no queremos
    // dejarlo inutilizable para otras vistas previas.
    const doc = await pdfjs.getDocument({
      data: new Uint8Array(bytes.slice(0)),
    }).promise;
    const pagina = await doc.getPage(1);
    const base = pagina.getViewport({ scale: 1 });
    const escala = anchoPx / base.width;
    const viewport = pagina.getViewport({ scale: escala });
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(viewport.width));
    canvas.height = Math.max(1, Math.ceil(viewport.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      await doc.cleanup();
      return null;
    }
    await pagina.render({ canvas, viewport }).promise;
    const url = canvas.toDataURL("image/jpeg", 0.75);
    await doc.cleanup();
    return url;
  } catch (error) {
    console.warn("No se pudo generar la vista previa del PDF:", error);
    return null;
  }
}
