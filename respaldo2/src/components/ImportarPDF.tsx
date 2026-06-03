import React, { useState, useRef } from "react";
import { MdUploadFile, MdClose, MdError, MdPictureAsPdf } from "react-icons/md";
import { extractTextFromPDF } from "utils/pdfExtractor";
import { parseHistoriaClinica, HistoriaClinicaParseada } from "utils/pdfParserHistoria";
import { parseAnamnesisAlimentaria, AnamnesisAlimentariaParseada } from "utils/pdfParserAnamnesis";
import { parseRecordatorio24h, TiempoComidaParseado } from "utils/pdfParserRecordatorio";
import { parseFrecuencia, FrecuenciaParseada } from "utils/pdfParserFrecuencia";
import ImportarPDFPreview from "./ImportarPDFPreview";

export interface DatosParseadosPDF {
  textoCrudo: string;
  historia: HistoriaClinicaParseada;
  anamnesis: AnamnesisAlimentariaParseada;
  recordatorio: TiempoComidaParseado[];
  frecuencia: FrecuenciaParseada;
  nutricionista?: string;
  fechaPrimeraConsulta?: string;
}

export type ModoImportar =
  | { tipo: "nuevo-paciente" }
  | { tipo: "anamnesis-existente"; pacienteId: string }
  | { tipo: "historia-existente"; pacienteId: string };

interface ImportarPDFProps {
  modo: ModoImportar;
  onClose: () => void;
  onConfirm: (datos: DatosParseadosPDF) => void;
}

const ImportarPDF: React.FC<ImportarPDFProps> = ({ modo, onClose, onConfirm }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<"idle" | "cargando" | "parsed" | "error">("idle");
  const [error, setError] = useState<string>("");
  const [datos, setDatos] = useState<DatosParseadosPDF | null>(null);
  const [arrastrando, setArrastrando] = useState(false);

  const procesarArchivo = async (file: File) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("El archivo debe ser un PDF.");
      setEstado("error");
      return;
    }
    setEstado("cargando");
    setError("");

    try {
      const texto = await extractTextFromPDF(file);
      if (!texto || texto.trim().length < 50) {
        throw new Error(
          "No se pudo extraer texto del PDF. Asegúrate de que el PDF tenga texto seleccionable (no escaneado).",
        );
      }

      const historia = parseHistoriaClinica(texto);
      const anamnesis = parseAnamnesisAlimentaria(texto);
      const recordatorio = parseRecordatorio24h(texto);
      const frecuencia = parseFrecuencia(texto);

      setDatos({
        textoCrudo: texto,
        historia,
        anamnesis,
        recordatorio,
        frecuencia,
        nutricionista: historia.nutricionista,
        fechaPrimeraConsulta: historia.fechaPrimeraConsulta,
      });
      setEstado("parsed");
    } catch (e: any) {
      setError(e?.message ?? "Error al procesar el PDF.");
      setEstado("error");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void procesarArchivo(f);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setArrastrando(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void procesarArchivo(f);
  };

  const reiniciar = () => {
    setEstado("idle");
    setError("");
    setDatos(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const titulo =
    modo.tipo === "nuevo-paciente"
      ? "Importar paciente desde PDF"
      : modo.tipo === "anamnesis-existente"
        ? "Importar anamnesis desde PDF"
        : "Importar historia desde PDF";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-5xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-navy-800">
        <div className="flex items-center justify-between border-b border-gray-200 p-4 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20">
              <MdPictureAsPdf className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-navy-700 dark:text-white">
                {titulo}
              </h3>
              <p className="text-xs text-gray-500">
                Extrae automáticamente los datos de la consulta nutricional
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 transition hover:bg-gray-100 dark:hover:bg-white/10"
          >
            <MdClose className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-5">
          {estado === "idle" && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setArrastrando(true);
              }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={handleDrop}
              className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition ${
                arrastrando
                  ? "border-brand-500 bg-brand-50 dark:bg-brand-500/10"
                  : "border-gray-300 bg-gray-50 dark:border-white/10 dark:bg-navy-700"
              }`}
            >
              <MdUploadFile className="mb-4 h-16 w-16 text-brand-500" />
              <p className="mb-2 text-lg font-bold text-navy-700 dark:text-white">
                Arrastra el PDF aquí
              </p>
              <p className="mb-4 text-sm text-gray-500">
                o haz clic en el botón para seleccionarlo
              </p>
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                onClick={() => inputRef.current?.click()}
                className="rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition hover:bg-brand-600"
              >
                Seleccionar PDF
              </button>
              <p className="mt-4 text-xs italic text-gray-500">
                Solo se procesan PDFs con texto seleccionable. Las imágenes
                escaneadas no se pueden leer.
              </p>
            </div>
          )}

          {estado === "cargando" && (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-brand-200 border-t-brand-500" />
              <p className="text-sm font-semibold text-navy-700 dark:text-white">
                Extrayendo texto del PDF...
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Esto puede tardar unos segundos
              </p>
            </div>
          )}

          {estado === "error" && (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-red-200 bg-red-50 p-8 text-center dark:border-red-700 dark:bg-red-900/10">
              <MdError className="mb-3 h-12 w-12 text-red-500" />
              <p className="mb-2 text-lg font-bold text-red-700 dark:text-red-300">
                Error al procesar el PDF
              </p>
              <p className="mb-4 max-w-md text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
              <button
                onClick={reiniciar}
                className="rounded-xl bg-brand-500 px-6 py-2 font-bold text-white transition hover:bg-brand-600"
              >
                Intentar de nuevo
              </button>
            </div>
          )}

          {estado === "parsed" && datos && (
            <ImportarPDFPreview
              datos={datos}
              modo={modo}
              onConfirm={() => onConfirm(datos)}
              onCancel={onClose}
              onVolver={reiniciar}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ImportarPDF;
