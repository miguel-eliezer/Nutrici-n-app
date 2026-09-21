import React, { useState, useEffect } from "react";
import { MdCloudUpload, MdCloudDownload, MdCheckCircle, MdClose, MdFolderOpen, MdRefresh } from "react-icons/md";
import { exportarDatos, importarDatos } from "utils/backupRestore";
import { esTauri, obtenerRutaCarpeta, abrirCarpetaDatos, recargarDesdeArchivo } from "utils/persistencia";

const SidebarCard = () => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [toast, setToast] = useState<{ mensaje: string; tipo: "ok" | "error" | "" }>({ mensaje: "", tipo: "" });

  useEffect(() => {
    if (toast.tipo) {
      const timer = setTimeout(() => setToast({ mensaje: "", tipo: "" }), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleImportar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importarDatos(file, (mensaje) => {
        if (mensaje.includes("restaurado")) {
          setToast({ mensaje, tipo: "ok" });
          setTimeout(() => window.location.reload(), 2000);
        } else {
          setToast({ mensaje, tipo: "error" });
        }
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="relative mt-14 flex w-[256px] flex-col items-center rounded-[20px] bg-white px-4 pb-4 pt-4 shadow-lg dark:!bg-navy-700">
      {/* Toast notification */}
      {toast.tipo && (
        <div className={`absolute -top-16 left-2 right-2 z-10 flex items-start gap-2 rounded-xl px-3 py-2 text-xs shadow-lg animate-fade-in ${
          toast.tipo === "ok"
            ? "bg-green-50 text-green-800 border border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-700/50"
            : "bg-red-50 text-red-800 border border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-700/50"
        }`}>
          <MdCheckCircle className={`mt-0.5 h-4 w-4 flex-shrink-0 ${
            toast.tipo === "ok" ? "text-green-500" : "text-red-500"
          }`} />
          <span className="flex-1 leading-tight whitespace-pre-line">{toast.mensaje}</span>
          <button onClick={() => setToast({ mensaje: "", tipo: "" })} className="flex-shrink-0 opacity-50 hover:opacity-100">
            <MdClose className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <p className="mb-3 text-sm font-bold text-navy-700 dark:text-white">
        Respaldo de Datos
      </p>

      {esTauri && obtenerRutaCarpeta() && (
        <div className="mb-3 w-full rounded-xl bg-gray-50 p-2 dark:bg-navy-800">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
            Carpeta de datos
          </p>
          <p className="mb-2 break-all text-[10px] leading-tight text-gray-500">
            {obtenerRutaCarpeta()}
          </p>
          <button
            onClick={() => abrirCarpetaDatos()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-200 px-3 py-1.5 text-[11px] font-semibold text-navy-700 transition hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
          >
            <MdFolderOpen className="h-4 w-4" /> Abrir carpeta
          </button>
          <button
            onClick={async () => {
              if (
                !window.confirm(
                  "¿Recargar los datos desde los archivos?\n\nSe reemplazarán los datos actuales en memoria por los del archivo. La página se recargará."
                )
              )
                return;
              try {
                await recargarDesdeArchivo();
                window.location.reload();
              } catch (e) {
                alert("No se pudo recargar desde el archivo: " + e);
              }
            }}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-gray-200 px-3 py-1.5 text-[11px] font-semibold text-navy-700 transition hover:bg-gray-300 dark:bg-navy-700 dark:text-white"
          >
            <MdRefresh className="h-4 w-4" /> Recargar desde archivo
          </button>
        </div>
      )}

      <button
        onClick={() => {
          const nombre = exportarDatos();
          setToast({
            mensaje: `Archivo guardado:\n${nombre}`,
            tipo: "ok",
          });
        }}
        className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
      >
        <MdCloudDownload className="h-5 w-5" /> Exportar
      </button>

      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-300 px-4 py-2.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-50 dark:border-brand-500/30 dark:text-white"
      >
        <MdCloudUpload className="h-5 w-5" /> Importar
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleImportar}
        className="hidden"
      />
    </div>
  );
};

export default SidebarCard;
