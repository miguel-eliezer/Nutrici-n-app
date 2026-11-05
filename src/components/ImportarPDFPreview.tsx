import React, { useState } from "react";
import { MdCheck, MdEdit, MdClose, MdRefresh, MdInfo } from "react-icons/md";
import { DatosParseadosPDF, ModoImportar } from "./ImportarPDF";
import { edadTexto } from "utils/edadPaciente";

interface ImportarPDFPreviewProps {
  datos: DatosParseadosPDF;
  modo: ModoImportar;
  onConfirm: () => void;
  onCancel: () => void;
  onVolver: () => void;
}

type Tab = "general" | "antecedentes" | "anamnesis" | "recordatorio" | "frecuencia";

const labelSiNo = (v: string) => {
  if (!v) return "—";
  if (v.toLowerCase() === "no") return "No";
  if (v.toLowerCase() === "si" || v.toLowerCase() === "sí") return "Sí";
  return v;
};

const Campo: React.FC<{ label: string; valor: string; multiline?: boolean }> = ({
  label,
  valor,
  multiline,
}) => {
  const empty = !valor || valor.trim() === "" || valor === "—";
  return (
    <div
      className={`rounded-lg border p-3 ${
        empty
          ? "border-dashed border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-navy-700"
          : "border-green-200 bg-green-50/40 dark:border-green-700/30 dark:bg-green-500/5"
      }`}
    >
      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p
        className={`text-sm ${multiline ? "whitespace-pre-line" : ""} ${
          empty
            ? "italic text-gray-400"
            : "text-navy-700 dark:text-white"
        }`}
      >
        {empty ? "No detectado" : valor}
      </p>
    </div>
  );
};

const ImportarPDFPreview: React.FC<ImportarPDFPreviewProps> = ({
  datos,
  modo,
  onConfirm,
  onCancel,
  onVolver,
}) => {
  const [tab, setTab] = useState<Tab>("general");
  const { historia, anamnesis, recordatorio, frecuencia } = datos;

  const patologiasActivas = Object.entries(historia.patologias).filter(
    ([, v]) => v,
  );

  const totalAlimentos = Object.values(frecuencia.diasPorSemana).filter(
    (v) => v > 0,
  ).length;
  const totalItemsRecordatorio = recordatorio.reduce(
    (acc, t) => acc + t.items.length,
    0,
  );

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "general", label: "Datos generales" },
    {
      id: "antecedentes",
      label: "Antecedentes",
      count: patologiasActivas.length || undefined,
    },
    { id: "anamnesis", label: "Anamnesis alimentaria" },
    {
      id: "recordatorio",
      label: "Recordatorio 24h",
      count: recordatorio.length || undefined,
    },
    {
      id: "frecuencia",
      label: "Frecuencia de consumo",
      count: totalAlimentos || undefined,
    },
  ];

  const textoConfirmar =
    modo.tipo === "nuevo-paciente"
      ? "✓ Crear paciente con estos datos"
      : "✓ Cargar datos en el formulario";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 dark:border-green-700 dark:bg-green-900/10">
        <MdInfo className="h-5 w-5 flex-shrink-0 text-green-600" />
        <div className="flex-1">
          <p className="text-sm font-bold text-green-800 dark:text-green-200">
            Datos extraídos del PDF
          </p>
          <p className="text-xs text-green-700 dark:text-green-300">
            Revisa la información en las pestañas. Los campos resaltados en
            verde fueron detectados automáticamente; los demás quedan vacíos
            para que los completes.
          </p>
        </div>
        <button
          onClick={onVolver}
          className="flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-green-700 shadow-sm transition hover:bg-gray-50"
        >
          <MdRefresh className="h-3.5 w-3.5" /> Subir otro PDF
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-white/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2 text-sm font-bold transition ${
              tab === t.id
                ? "border-brand-500 text-brand-600 dark:text-brand-300"
                : "border-transparent text-gray-500 hover:text-navy-700 dark:hover:text-white"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-white">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="rounded-xl bg-gray-50 p-4 dark:bg-navy-700">
        {tab === "general" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Campo label="Nutricionista" valor={historia.nutricionista} />
            <Campo
              label="Fecha primera consulta"
              valor={historia.fechaPrimeraConsulta}
            />
            <Campo label="Nombre completo" valor={historia.nombre} />
            <Campo
              label="Edad / Fecha de nacimiento"
              valor={
                historia.edad || historia.fechaNacimiento
                  ? `${edadTexto(historia.fechaNacimiento, historia.edad, historia.edad ? `${historia.edad} años` : "")} ${historia.fechaNacimiento}`.trim()
                  : ""
              }
            />
            <Campo
              label="Sexo"
              valor={
                historia.sexo === "masculino"
                  ? "Masculino"
                  : historia.sexo === "femenino"
                    ? "Femenino"
                    : ""
              }
            />
            <Campo label="Motivo de consulta" valor={historia.motivoConsulta} />
            <Campo label="Ocupación" valor={historia.ocupacion} />
            <Campo
              label="Estilo de vida"
              valor={historia.estiloVidaNarrativo}
              multiline
            />
          </div>
        )}

        {tab === "antecedentes" && (
          <div className="space-y-4">
            <div>
              <h4 className="mb-2 text-sm font-bold text-navy-700 dark:text-white">
                Patologías personales
              </h4>
              {patologiasActivas.length === 0 ? (
                <p className="rounded-lg border border-dashed border-gray-200 bg-white p-3 text-xs italic text-gray-500">
                  No se detectaron patologías.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {patologiasActivas.map(([key]) => (
                    <span
                      key={key}
                      className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700 dark:bg-green-500/20 dark:text-green-300"
                    >
                      ✓ {key}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-navy-700 dark:text-white">
                Antecedentes familiares
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <Campo
                  label="Abuela"
                  valor={historia.antecedentesFamiliares.abuela}
                />
                <Campo
                  label="Madre"
                  valor={historia.antecedentesFamiliares.madre}
                />
                <Campo
                  label="Hermano"
                  valor={historia.antecedentesFamiliares.hermano}
                />
                <Campo
                  label="Padre"
                  valor={historia.antecedentesFamiliares.padre}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Campo label="Medicamentos" valor={historia.medicamentos} />
              <Campo label="Suplementos" valor={historia.suplementos} />
              <Campo
                label="Comentarios / operación"
                valor={historia.comentariosExtra}
              />
            </div>

            <div>
              <h4 className="mb-2 text-sm font-bold text-navy-700 dark:text-white">
                Anamnesis clínica
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                <Campo label="Heces" valor={historia.digestivas.heces} />
                <Campo
                  label="Escala Bristol"
                  valor={historia.digestivas.bristol}
                />
                <Campo label="Cefalea" valor={historia.digestivas.cefalea} />
                <Campo label="Opbx" valor={historia.digestivas.opbx} />
                <Campo label="Reflujo" valor={historia.digestivas.reflujo} />
                <Campo
                  label="Hidratación"
                  valor={historia.digestivas.hidratacion}
                />
                <Campo label="Orina" valor={historia.digestivas.orina} />
                <Campo
                  label="Ansiedad"
                  valor={historia.digestivas.ansiedad}
                />
              </div>
            </div>
          </div>
        )}

        {tab === "anamnesis" && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <Campo
              label="¿Quién cocina en casa?"
              valor={anamnesis.cocina}
            />
            <Campo label="Energía" valor={anamnesis.energia} />
            <Campo
              label="Preferencias alimentarias"
              valor={anamnesis.preferencias}
            />
            <Campo label="Intolerancias" valor={anamnesis.intolerancias} />
            <Campo label="Aversiones" valor={anamnesis.aversiones} />
            <Campo
              label="Chucherías (días/semana)"
              valor={
                anamnesis.chucheriasDias > 0
                  ? `${anamnesis.chucheriasDias}/7${
                      anamnesis.chucheriasTexto
                        ? " · " + anamnesis.chucheriasTexto
                        : ""
                    }`
                  : ""
              }
            />
            <Campo
              label="Dolor en tobillos (al saltar la cuerda)"
              valor={anamnesis.dolorTobillos}
            />
          </div>
        )}

        {tab === "recordatorio" && (
          <div className="space-y-3">
            {recordatorio.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 bg-white p-3 text-xs italic text-gray-500">
                No se detectaron tiempos de comida en el PDF.
              </p>
            ) : (
              recordatorio.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-green-200 bg-white p-3 dark:border-green-700/30 dark:bg-navy-800"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-bold text-navy-700 dark:text-white">
                      {t.nombre}
                      {t.hora && (
                        <span className="ml-2 text-xs font-normal text-gray-500">
                          ({t.hora})
                        </span>
                      )}
                    </p>
                    <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-700">
                      {t.items.length} items
                    </span>
                  </div>
                  {t.items.length === 0 ? (
                    <p className="text-xs italic text-gray-500">
                      Sin items detectados.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {t.items.map((it) => (
                        <li
                          key={it.id}
                          className="flex flex-wrap items-baseline gap-1 text-xs text-gray-700 dark:text-gray-300"
                        >
                          <span className="font-semibold text-navy-700 dark:text-white">
                            • {it.nombre}
                          </span>
                          {it.cantidad && (
                            <span className="text-gray-500">
                              ({it.cantidad})
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
            <p className="text-xs italic text-gray-500">
              Total: {recordatorio.length} tiempos ·{" "}
              {totalItemsRecordatorio} alimentos
            </p>
          </div>
        )}

        {tab === "frecuencia" && (
          <div className="space-y-3">
            {frecuencia.gruposDetectados.length === 0 ? (
              <p className="rounded-lg border border-dashed border-gray-200 bg-white p-3 text-xs italic text-gray-500">
                No se detectaron frecuencias con formato X/7.
              </p>
            ) : (
              <>
                <p className="text-xs text-gray-500">
                  Se asignaron los siguientes días por semana a los alimentos
                  del catálogo venezolano según los grupos detectados:
                </p>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {frecuencia.gruposDetectados.map((g, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg border border-green-200 bg-white p-3 dark:border-green-700/30 dark:bg-navy-800"
                    >
                      <div>
                        <p className="text-xs font-bold text-navy-700 dark:text-white">
                          {g.grupo}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {g.cantidad} alimentos del catálogo
                        </p>
                      </div>
                      <span className="rounded-full bg-brand-500 px-3 py-1 text-sm font-bold text-white">
                        {g.dias}/7
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          onClick={onCancel}
          className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-600 transition hover:bg-gray-50 dark:border-white/10 dark:bg-navy-700 dark:text-gray-300"
        >
          <MdClose className="h-4 w-4" /> Cancelar
        </button>
        <button
          onClick={onConfirm}
          className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-brand-600"
        >
          <MdCheck className="h-4 w-4" /> {textoConfirmar}
        </button>
      </div>
    </div>
  );
};

export default ImportarPDFPreview;
