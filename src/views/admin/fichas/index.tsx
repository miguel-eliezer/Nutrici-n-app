import React, { useEffect, useRef, useState } from "react";
import Card from "components/card";
import { MdAdd, MdDelete, MdEdit, MdSearch } from "react-icons/md";
import {
  ANTECEDENTES_PERSONALES,
  etiquetaAntecedente,
} from "data/antecedentesPersonales";
import ModalSelect from "components/fields/ModalSelect";
import ModalSelectMedicamentos from "components/fields/ModalSelectMedicamentos";
import {
  AMBITO_ATENCION_LABELS,
  AMBITOS_CON_FICHA,
  POBLACION_OBJETIVO_LABELS,
  POBLACIONES_CON_FICHA,
  type AmbitoAtencion,
  type PoblacionObjetivo,
} from "views/admin/pacientes/types";
import {
  actualizarFichaGuardada,
  eliminarFichaGuardada,
  guardarFichaGuardada,
  listarFichasConPredeterminadas,
  type FichaGuardada,
  type TipoFicha,
} from "utils/fichasStore";
import { renderizarPagina1 } from "utils/vistaPreviaPDF";

const CampoArchivo: React.FC<{
  id: string;
  file: File | null;
  onChange: (archivo: File | null) => void;
  texto?: string;
}> = ({ id, file, onChange, texto = "Seleccionar PDF" }) => (
  <div>
    <label
      htmlFor={id}
      className="flex h-12 cursor-pointer items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 transition hover:border-brand-400"
    >
      <span className="whitespace-nowrap rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600">
        {texto}
      </span>
      <span
        className={`truncate text-xs font-semibold ${
          file ? "text-green-600 dark:text-green-400" : "text-gray-500"
        }`}
      >
        {file?.name || "Ningún archivo seleccionado"}
      </span>
    </label>
    <input
      id={id}
      type="file"
      accept="application/pdf"
      className="hidden"
      onChange={(e) => onChange(e.target.files?.[0] || null)}
    />
  </div>
);

const Fichas = () => {
  const [fichas, setFichas] = useState<FichaGuardada[]>([]);
  const [busquedaFichas, setBusquedaFichas] = useState("");
  /** Miniaturas de la página 1 de cada ficha (data URL). */
  const [vistasPrevias, setVistasPrevias] = useState<Record<string, string>>({});
  const vistasHechasRef = useRef<Set<string>>(new Set());
  const [tipo, setTipo] = useState<TipoFicha>("patologia");
  const [appKey, setAppKey] = useState<string>(
    ANTECEDENTES_PERSONALES[0]?.clave || "",
  );
  const [medicamento, setMedicamento] = useState<string>("");
  const [ambito, setAmbito] = useState<string>(AMBITOS_CON_FICHA[0] || "");
  const [poblacion, setPoblacion] = useState<string>(POBLACIONES_CON_FICHA[0] || "");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  // Edición
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [edicionTipo, setEdicionTipo] = useState<TipoFicha>("patologia");
  const [edicionAppKey, setEdicionAppKey] = useState<string>("");
  const [edicionMedicamento, setEdicionMedicamento] = useState<string>("");
  const [edicionAmbito, setEdicionAmbito] = useState<string>("");
  const [edicionPoblacion, setEdicionPoblacion] = useState<string>("");
  const [edicionArchivo, setEdicionArchivo] = useState<File | null>(null);

  const cargar = async () => {
    try {
      const lista = await listarFichasConPredeterminadas();
      lista.sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es"));
      setFichas(lista);
    } catch {
      setMensaje("No se pudieron cargar las fichas (IndexedDB no disponible).");
    }
  };

  useEffect(() => {
    void cargar();
  }, []);

  // Genera la vista previa de la página 1 de cada ficha (una por una, para
  // no bloquear la interfaz con archivos de varios megas).
  useEffect(() => {
    let cancelado = false;
    (async () => {
      for (const ficha of fichas) {
        if (cancelado) return;
        if (vistasHechasRef.current.has(ficha.id)) continue;
        vistasHechasRef.current.add(ficha.id);
        const url = await renderizarPagina1(ficha.bytes, 240);
        if (cancelado || !url) continue;
        setVistasPrevias((prev) => ({ ...prev, [ficha.id]: url }));
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [fichas]);

  /** Filtrado por texto para localizar fichas rápido (etiqueta, tipo,
   *  población, ámbito o medicamento). */
  const fichasVisibles = busquedaFichas.trim()
    ? fichas.filter((f) => {
        const q = busquedaFichas.toLowerCase();
        const campos = [
          f.etiqueta,
          f.tipo,
          (f as any).poblacion,
          (f as any).ambito,
          (f as any).medicamento,
          (f as any).appKey,
        ];
        return campos.some((c) => String(c || "").toLowerCase().includes(q));
      })
    : fichas;

  const etiquetaPara = (
    t: TipoFicha,
    app: string,
    med: string,
    amb: string,
    pob: string,
  ) =>
    t === "patologia"
      ? etiquetaAntecedente(app)
      : t === "ambito"
        ? AMBITO_ATENCION_LABELS[amb as AmbitoAtencion] || amb
        : t === "poblacion"
          ? POBLACION_OBJETIVO_LABELS[pob as PoblacionObjetivo] || pob
          : t === "cuchara"
            ? "Guía de porciones amarilla"
            : med;

  const agregar = async () => {
    if (!archivo) {
      setMensaje("Selecciona un archivo PDF.");
      return;
    }
    if (tipo === "patologia" && !appKey) {
      setMensaje("Selecciona una patología.");
      return;
    }
    if (tipo === "medicamento" && !medicamento.trim()) {
      setMensaje("Selecciona o escribe un medicamento.");
      return;
    }
    if (tipo === "ambito" && !ambito) {
      setMensaje("Selecciona un ámbito de atención.");
      return;
    }
    if (tipo === "poblacion" && !poblacion) {
      setMensaje("Selecciona un tipo de paciente.");
      return;
    }
    if (archivo.type && archivo.type !== "application/pdf") {
      setMensaje("El archivo debe ser un PDF.");
      return;
    }
    setGuardando(true);
    setMensaje("");
    try {
      const bytes = await archivo.arrayBuffer();
      await guardarFichaGuardada({
        tipo,
        appKey: tipo === "patologia" ? appKey : undefined,
        medicamento: tipo === "medicamento" ? medicamento.trim() : undefined,
        ambito: tipo === "ambito" ? ambito : undefined,
        poblacion: tipo === "poblacion" ? poblacion : undefined,
        etiqueta: etiquetaPara(tipo, appKey, medicamento.trim(), ambito, poblacion),
        nombreArchivo: archivo.name,
        bytes,
      });
      setArchivo(null);
      const input = document.getElementById(
        "ficha-archivo",
      ) as HTMLInputElement | null;
      if (input) input.value = "";
      await cargar();
      setMensaje("Ficha guardada correctamente.");
    } catch (error) {
      console.error(error);
      setMensaje("No se pudo guardar la ficha.");
    } finally {
      setGuardando(false);
    }
  };

  const iniciarEdicion = (ficha: FichaGuardada) => {
    setEditandoId(ficha.id);
    setEdicionTipo(ficha.tipo || "patologia");
    setEdicionAppKey(ficha.appKey || ANTECEDENTES_PERSONALES[0]?.clave || "");
    setEdicionMedicamento(ficha.medicamento || "");
    setEdicionAmbito(
      ficha.ambito || AMBITOS_CON_FICHA[0] || "",
    );
    setEdicionPoblacion(
      ficha.poblacion || POBLACIONES_CON_FICHA[0] || "",
    );
    setEdicionArchivo(null);
    setMensaje("");
  };

  const guardarEdicion = async () => {
    if (!editandoId) return;
    setGuardando(true);
    try {
      const bytes = edicionArchivo
        ? await edicionArchivo.arrayBuffer()
        : undefined;
      await actualizarFichaGuardada(editandoId, {
        tipo: edicionTipo,
        appKey: edicionTipo === "patologia" ? edicionAppKey : undefined,
        medicamento:
          edicionTipo === "medicamento"
            ? edicionMedicamento.trim()
            : undefined,
        ambito: edicionTipo === "ambito" ? edicionAmbito : undefined,
        poblacion: edicionTipo === "poblacion" ? edicionPoblacion : undefined,
        etiqueta: etiquetaPara(
          edicionTipo,
          edicionAppKey,
          edicionMedicamento,
          edicionAmbito,
          edicionPoblacion,
        ),
        ...(edicionArchivo
          ? { nombreArchivo: edicionArchivo.name, bytes }
          : {}),
      });
      setEditandoId(null);
      setEdicionArchivo(null);
      await cargar();
      setMensaje("Ficha actualizada correctamente.");
    } catch (error) {
      console.error(error);
      setMensaje("No se pudo actualizar la ficha.");
    } finally {
      setGuardando(false);
    }
  };

  const eliminar = async (id: string) => {
    if (!window.confirm("¿Eliminar esta ficha?")) return;
    try {
      await eliminarFichaGuardada(id);
      await cargar();
    } catch {
      setMensaje("No se pudo eliminar la ficha.");
    }
  };

  const selectTipo = (
    valor: TipoFicha,
    onChange: (t: TipoFicha) => void,
  ) => (
    <select
      value={valor}
      onChange={(e) => onChange(e.target.value as TipoFicha)}
      className="h-12 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-navy-700 outline-none focus:border-brand-500"
    >
      <option value="patologia">Por patología</option>
      <option value="medicamento">Por medicamento</option>
      <option value="ambito">Por ámbito de atención</option>
      <option value="poblacion">Por tipo de paciente</option>
      <option value="cuchara">Cuchara amarilla (guía de porciones)</option>
    </select>
  );

  const asociacionTexto = (ficha: FichaGuardada) =>
    ficha.tipo === "cuchara"
      ? "Cuchara amarilla — guía de porciones"
      : ficha.tipo === "medicamento"
      ? `Medicamento: ${ficha.medicamento || "—"}`
      : ficha.tipo === "ambito"
        ? `Ámbito: ${
            ficha.ambito
              ? AMBITO_ATENCION_LABELS[ficha.ambito as AmbitoAtencion] ||
                ficha.ambito
              : "—"
          }`
        : ficha.tipo === "poblacion"
          ? `Tipo de paciente: ${
              ficha.poblacion
                ? POBLACION_OBJETIVO_LABELS[ficha.poblacion as PoblacionObjetivo] ||
                  ficha.poblacion
                : "—"
            }`
          : `Patología: ${ficha.appKey ? etiquetaAntecedente(ficha.appKey) : "—"}`;

  return (
    <div className="flex w-full flex-col gap-5 px-2 md:px-4 lg:px-6">
      <div className="mt-3 flex flex-col items-center gap-2">
        <h2 className="text-center text-2xl font-bold text-brand-700 md:text-3xl">
          FICHAS
        </h2>
        <p className="text-sm text-gray-500">
          Agrega, edita o elimina fichas educativas y asócialas a una patología, a un
          medicamento, a un ámbito de atención, a un tipo de paciente o a la
          cuchara amarilla (guía de porciones)
        </p>
      </div>

      <Card extra="w-full p-6">
        <h3 className="mb-4 text-lg font-bold text-navy-700">
          Agregar nueva ficha
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-sm font-bold text-navy-700 ml-3">
              Tipo de ficha
            </label>
            <div className="mt-2">{selectTipo(tipo, setTipo)}</div>
          </div>
          {/* La ficha de la cuchara amarilla no tiene asociación: el PDF es
              el que se anexa al plan con el check de Próxima Consulta. */}
          {tipo === "cuchara" ? null : tipo === "patologia" ? (
            <div>
              <ModalSelect
                id="ficha-patologia"
                label="Antecedente Patológico Personal"
                value={appKey}
                onChange={(v) => setAppKey(v)}
                options={ANTECEDENTES_PERSONALES.map((a) => ({
                  value: a.clave,
                  label: a.etiqueta,
                }))}
              />
            </div>
          ) : tipo === "ambito" ? (
            <div>
              <ModalSelect
                id="ficha-ambito"
                label="Ámbito de atención"
                value={ambito}
                onChange={(v) => setAmbito(v)}
                options={AMBITOS_CON_FICHA.map((a) => ({
                  value: a,
                  label: AMBITO_ATENCION_LABELS[a],
                }))}
              />
            </div>
          ) : tipo === "poblacion" ? (
            <div>
              <ModalSelect
                id="ficha-poblacion"
                label="Tipo de paciente"
                value={poblacion}
                onChange={(v) => setPoblacion(v)}
                options={POBLACIONES_CON_FICHA.map((p) => ({
                  value: p,
                  label: POBLACION_OBJETIVO_LABELS[p],
                }))}
              />
            </div>
          ) : (
            <div>
              <ModalSelectMedicamentos
                id="ficha-medicamento"
                label="Medicamento"
                value={medicamento}
                onChange={(v) => setMedicamento(v)}
                multiple={false}
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-bold text-navy-700 ml-3">
              Archivo PDF
            </label>
            <div className="mt-2">
              <CampoArchivo id="ficha-archivo" file={archivo} onChange={setArchivo} />
            </div>
          </div>
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={agregar}
            disabled={guardando}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-brand-500/20 transition hover:bg-brand-600 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
          >
            <MdAdd className="h-5 w-5" />
            {guardando ? "Guardando..." : "Agregar ficha"}
          </button>
        </div>
        {mensaje && (
          <p className="mt-3 text-sm font-medium text-brand-600">{mensaje}</p>
        )}
      </Card>

      <Card extra="w-full p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-navy-700">
            Fichas guardadas
            {busquedaFichas.trim() && (
              <span className="ml-2 text-sm font-normal text-gray-400">
                ({fichasVisibles.length} de {fichas.length})
              </span>
            )}
          </h3>
          <div className="relative">
            <MdSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={busquedaFichas}
              onChange={(e) => setBusquedaFichas(e.target.value)}
              placeholder="Buscar ficha: patología, población, medicamento…"
              className="w-64 rounded-xl border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
          </div>
        </div>
        {fichas.length === 0 ? (
          <p className="text-sm text-gray-500">Aún no hay fichas guardadas.</p>
        ) : fichasVisibles.length === 0 ? (
          <p className="text-sm text-gray-500">
            Ninguna ficha coincide con «{busquedaFichas}».
          </p>
        ) : (
          <div className="space-y-2">
            {fichasVisibles.map((ficha) =>
              editandoId === ficha.id ? (
                <div
                  key={ficha.id}
                  className="flex flex-col gap-3 rounded-xl border border-brand-300 bg-brand-50/40 px-4 py-3 md:flex-row md:items-end"
                >
                  <div className="w-full shrink-0 md:w-60 lg:w-72">
                    <label className="block text-sm font-bold text-navy-700 ml-3">
                      Tipo de ficha
                    </label>
                    <div className="mt-2">
                      {selectTipo(edicionTipo, setEdicionTipo)}
                    </div>
                  </div>
                  {/* La cuchara amarilla no tiene asociación: solo el PDF. */}
                  {edicionTipo !== "cuchara" && (
                    <div className="min-w-0 flex-1">
                      {edicionTipo === "patologia" ? (
                      <ModalSelect
                        id="edicion-ficha-patologia"
                        label="Antecedente Patológico Personal"
                        value={edicionAppKey}
                        onChange={(v) => setEdicionAppKey(v)}
                        options={ANTECEDENTES_PERSONALES.map((a) => ({
                          value: a.clave,
                          label: a.etiqueta,
                        }))}
                      />
                    ) : edicionTipo === "ambito" ? (
                      <ModalSelect
                        id="edicion-ficha-ambito"
                        label="Ámbito de atención"
                        value={edicionAmbito}
                        onChange={(v) => setEdicionAmbito(v)}
                        options={AMBITOS_CON_FICHA.map((a) => ({
                          value: a,
                          label: AMBITO_ATENCION_LABELS[a],
                        }))}
                      />
                    ) : edicionTipo === "poblacion" ? (
                      <ModalSelect
                        id="edicion-ficha-poblacion"
                        label="Tipo de paciente"
                        value={edicionPoblacion}
                        onChange={(v) => setEdicionPoblacion(v)}
                        options={POBLACIONES_CON_FICHA.map((p) => ({
                          value: p,
                          label: POBLACION_OBJETIVO_LABELS[p],
                        }))}
                      />
                    ) : (
                      <ModalSelectMedicamentos
                        id="edicion-ficha-medicamento"
                        label="Medicamento"
                        value={edicionMedicamento}
                        onChange={(v) => setEdicionMedicamento(v)}
                        multiple={false}
                      />
                    )}
                    </div>
                  )}
                  <div className="min-w-0 flex-[1.5]">
                    <label className="block text-sm font-bold text-navy-700 ml-3">
                      Reemplazar PDF (opcional)
                    </label>
                    <div className="mt-2">
                      <CampoArchivo
                        id={`edicion-archivo-${ficha.id}`}
                        file={edicionArchivo}
                        onChange={setEdicionArchivo}
                      />
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={guardarEdicion}
                      disabled={guardando}
                      className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-brand-600 disabled:opacity-60"
                    >
                      Guardar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditandoId(null);
                        setEdicionArchivo(null);
                      }}
                      className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-bold text-gray-600 transition hover:bg-gray-200"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  key={ficha.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 px-4 py-3"
                >
                  {/* Vista previa de la página 1 de la ficha */}
                  {vistasPrevias[ficha.id] ? (
                    <img
                      src={vistasPrevias[ficha.id]}
                      alt={`Página 1 de ${ficha.etiqueta}`}
                      title="Vista previa de la página 1"
                      className="h-28 w-auto shrink-0 rounded-lg border border-gray-200 bg-white object-contain shadow-sm"
                    />
                  ) : (
                    <div className="flex h-28 w-[70px] shrink-0 items-center justify-center rounded-lg border border-dashed border-gray-200 bg-gray-50 text-[10px] font-semibold text-gray-400">
                      PDF
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-navy-700">
                      {ficha.etiqueta}
                      {ficha.predeterminada && (
                        <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
                          Predeterminada
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {asociacionTexto(ficha)} · {ficha.nombreArchivo} ·{" "}
                      {new Date(ficha.creado).toLocaleString("es-ES")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => iniciarEdicion(ficha)}
                      className="flex items-center justify-center rounded-xl bg-brand-50 p-2 text-brand-500 transition hover:bg-brand-100"
                      title="Editar"
                    >
                      <MdEdit className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => eliminar(ficha.id)}
                      className="flex items-center justify-center rounded-xl bg-red-50 p-2 text-red-500 transition hover:bg-red-100"
                      title="Eliminar"
                    >
                      <MdDelete className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

export default Fichas;
