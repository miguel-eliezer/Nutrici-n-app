import React from "react";
import { MdCloudUpload, MdCloudDownload } from "react-icons/md";
import { exportarDatos, importarDatos } from "utils/backupRestore";

const SidebarCard = () => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleImportar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importarDatos(file, (mensaje) => {
        alert(mensaje);
        if (mensaje.includes("restaurado")) {
          window.location.reload();
        }
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="relative mt-14 flex w-[256px] flex-col items-center rounded-[20px] bg-white px-4 pb-4 pt-4 shadow-lg dark:!bg-navy-700">
      <p className="mb-3 text-sm font-bold text-navy-700 dark:text-white">
        Respaldo de Datos
      </p>

      <button
        onClick={exportarDatos}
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
