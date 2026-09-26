/* eslint-disable @typescript-eslint/no-explicit-any */

const CLAVES_BACKUP = [
  "historiasClinicas",
  "registrosAntropometria",
];

// Prefijos de claves dinámicas (por paciente) que también se respaldan.
const PREFIJOS_DATOS = [
  "anamnesisAlimentariaHistorial_",
  "anamnesisAlimentaria_",
  "planesNutricionales_",
  "notas_evolucion_",
  "consultas_",
  "notas_rapidas_",
];

function esClaveDatos(key: string): boolean {
  return PREFIJOS_DATOS.some((p) => key.startsWith(p));
}

export function exportarDatos(): string {
  const datos: Record<string, any> = {
    _exportadoEl: new Date().toISOString(),
    _app: "Nutrición y Dietética - Camila Espinoza",
  };

  for (const clave of CLAVES_BACKUP) {
    const raw = localStorage.getItem(clave);
    if (raw) {
      try {
        datos[clave] = JSON.parse(raw);
      } catch {
        datos[clave] = raw;
      }
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && esClaveDatos(key)) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          datos[key] = JSON.parse(raw);
        } catch {
          datos[key] = raw;
        }
      }
    }
  }

  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const fecha = new Date().toISOString().slice(0, 10);
  const nombreArchivo = `Backup_Nutricion_${fecha}.json`;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return nombreArchivo;
}

export function importarDatos(
  archivo: File,
  callback: (mensaje: string) => void,
): void {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const contenido = e.target?.result as string;
      const datos = JSON.parse(contenido);

      const entradas = Object.entries(datos).filter(
        ([k]) => !k.startsWith("_"),
      );

      const esExport = Boolean(datos._app && datos._exportadoEl);
      const pareceDump =
        entradas.length > 0 &&
        entradas.every(([, v]) => typeof v === "string");

      if (!esExport && !pareceDump) {
        callback(
          "El archivo no parece ser un backup válido de Nutrición y Dietética."
        );
        return;
      }

      // Confirmar antes de sobrescribir
      const totalClaves = entradas.length;

      if (
        !window.confirm(
          `¿Restaurar ${totalClaves} claves de datos?\n\n` +
            `Esto SOBRESCRIBIRÁ los datos actuales.${
              datos._exportadoEl
                ? ` El backup es del ${new Date(
                    datos._exportadoEl
                  ).toLocaleString("es-ES")}.`
                : ""
            }\n\n` +
            `Recomendación: haga un respaldo (Exportar) de los datos actuales antes de continuar.`,
        )
      ) {
        return;
      }

      // Importar (acepta formato de exportación y dump crudo)
      let importadas = 0;
      for (const [clave, valor] of entradas) {
        if (esExport) {
          localStorage.setItem(clave, JSON.stringify(valor));
        } else {
          localStorage.setItem(clave, String(valor));
        }
        importadas++;
      }

      callback(
        `¡Backup restaurado! ${importadas} claves importadas.\n\nRecarga la página para ver los cambios.`,
      );
    } catch (err) {
      callback("Error al leer el archivo. Asegúrate de que sea un JSON válido.");
      console.error("Error importando backup:", err);
    }
  };
  reader.readAsText(archivo);
}
