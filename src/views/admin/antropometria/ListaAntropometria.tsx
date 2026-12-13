import React, { useState, useEffect, useRef } from "react";
import { aFechaLocal, fechaValida } from "utils/fechas";
import { clasificarIMC } from "utils/clasificacionIMC";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Card from "components/card";
import {
  MdArrowBack,
  MdAdd,
  MdVisibility,
  MdDelete,
  MdPerson,
  MdStraighten,
  MdCalculate,
  MdTrendingUp,
  MdTrendingDown,
  MdFitnessCenter,
  MdMonitorWeight,
  MdSpeed,
  MdFavorite,
  MdAccessTime,
  MdChildCare,
  MdAssignment,
  MdRestaurantMenu,
  MdPictureAsPdf,
  MdCheckCircle,
} from "react-icons/md";
import ProgresoAntropometria from "components/charts/ProgresoAntropometria";
import CurvasCrecimientoPediatricas from "components/charts/CurvasCrecimientoPediatricas";
import { clasificarAreasBrazo } from "utils/areasBrazo";
import type { ResultadoAreasBrazo } from "utils/areasBrazo";
import { construirDiagnosticoAntropometrico } from "utils/diagnosticoAntropometrico";
import { generarPDFProgresoAntropometrico, generarPDFEvaluacionIndividual } from "utils/generarPDFProgresoAntropometrico";

interface RegistroAntropometrico {
  id: string;
  pacienteId: string;
  fecha: string;
  peso: number | string;
  talla: number | string;
  edad: number | string;
  fechaNacimiento?: string;
  sexo: string;
  imc: number;
  clasificacionIMC: string;
  clasificacionZScore?: string;
  registroDETexto?: string;
  zScorePrincipal?: number;
  zScoreTallaEdad?: number;
  clasificacionTalla?: string;
  indicadorUsado?: string;
  edadMeses?: number;
  fuenteReferencia?: string;
  relacionCC: number;
  clasificacionCC: string;
  rangoPesoIdealMin: number;
  rangoPesoIdealMax: number;
  pesoIdealPromedio: number;
  pesoMinimoReferenciaEnergetica?: number;
  pesoMaximoReferenciaEnergetica?: number;
  densidadCorporal: number;
  grasaCorporal: number;
  clasificacionGrasa: string;
  masaMagra: number;
  grasaIdealKg: number;
  masaMagraIdealKg: number;
  pesoTotalIdeal?: number;
  ffmiMinBueno?: number;
  grasaIdealPorcentaje?: number;
  ffmi: number;
  clasificacionFFMI: string;
  cintura: number | string;
  cadera: number | string;
  tricipital: string;
  bicipital: string;
  subescapular: string;
  suprailiaco: string;
  brazo: number | string;
  circunferenciaBraquial?: number | string;
  maximaProtuberanciaBiceps?: number | string;
  muneca: number | string;
  pantorrilla: number | string;
  muslo?: number | string;
  circunferenciaCefalica?: number | string;
  reservaProteica: string;
  reservaProteicaFuente?: string;
  riesgoNutricionalMayor?: string;
  masaMuscularPantorrilla: string;
  diagnosticoAntropometrico: string;
  riesgoNutricional: string;
  esPediatrico: boolean;
  esAdultoMayorFlag?: boolean;
  plieguesCalculados: boolean;
  /** Áreas del brazo (AB, CMB, AMB, AGB, AMBc) */
  areasBrazo?: ResultadoAreasBrazo;
  areasBrazoError?: string;
  aplicarCorreccionAMB?: boolean;
  resumenConsulta?: string;
  observacionesEnfoque?: string;
  metas?: string;
}

function referenciasEnergeticas(registro: RegistroAntropometrico) {
  if (registro.esPediatrico || Number(registro.edad) < 18) return { minimo: 0, maximo: 0 };
  const tallaM = Number(registro.talla) / 100;
  if (!(tallaM > 0)) return { minimo: 0, maximo: 0 };
  return {
    minimo: Number(registro.pesoMinimoReferenciaEnergetica) || Math.round(18.5 * tallaM * tallaM * 100) / 100,
    maximo: Number(registro.pesoMaximoReferenciaEnergetica) || Math.round(24.9 * tallaM * tallaM * 100) / 100,
  };
}

const ListaAntropometria = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromSeguimiento = (location.state as any)?.from === "seguimiento";
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [registros, setRegistros] = useState<RegistroAntropometrico[]>([]);
  const progresoRef = useRef<HTMLDivElement>(null);
  const evaluacionesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw && id) {
      const historias = JSON.parse(dataRaw);
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : historias[id];

      if (encontrado) setNombrePaciente(encontrado.nombre);
    }

    const registrosRaw = localStorage.getItem("registrosAntropometria");
    if (registrosRaw) {
      const todosRegistros = JSON.parse(registrosRaw);
      const registrosPaciente = Array.isArray(todosRegistros)
        ? todosRegistros.filter(
            (r: RegistroAntropometrico) => String(r.pacienteId) === String(id),
          )
        : [];
      registrosPaciente.sort(
        (a: RegistroAntropometrico, b: RegistroAntropometrico) =>
          new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
      );
      const fechaFiltro = (location.state as any)?.fecha;
      if (fechaFiltro) {
        setRegistros(registrosPaciente.filter((r: RegistroAntropometrico) => {
          try { return new Date(r.fecha).toLocaleDateString("sv-SE") === fechaFiltro; } catch { return false; }
        }));
      } else {
        setRegistros(registrosPaciente);
      }
    }
  }, [id]);

  const eliminarRegistro = (registroId: string) => {
    if (window.confirm("¿Está seguro de eliminar este registro antropométrico?")) {
      const registrosRaw = localStorage.getItem("registrosAntropometria");
      if (registrosRaw) {
        const todosRegistros = JSON.parse(registrosRaw);
        const nuevosRegistros = Array.isArray(todosRegistros)
          ? todosRegistros.filter(
              (r: RegistroAntropometrico) => String(r.id) !== String(registroId),
            )
          : [];
        localStorage.setItem(
          "registrosAntropometria",
          JSON.stringify(nuevosRegistros),
        );
        setRegistros(registros.filter((r) => r.id !== registroId));
      }
    }
  };

  const formatearFecha = (fecha: string) => {
    const date = aFechaLocal(fecha);
    if (!fechaValida(date)) return fecha;
    return date.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const cb = (r: RegistroAntropometrico) =>
    r.circunferenciaBraquial ?? r.brazo ?? "--";
  const biceps = (r: RegistroAntropometrico) => r.maximaProtuberanciaBiceps ?? "--";
  const esDiagnosticoPositivo = (r: RegistroAntropometrico) => {
    const txt = r.diagnosticoAntropometrico || r.riesgoNutricional || "";
    return (
      txt.toLowerCase().includes("óptimo") ||
      txt.toLowerCase().includes("adecuado") ||
      txt.toLowerCase().includes("aceptable")
    );
  };

  const colorClasificacionPediatrica = (clasif?: string) => {
    const c = (clasif || "").toLowerCase();
    if (c.includes("obesidad")) return "text-red-600 dark:text-red-400";
    if (c.includes("sobrepeso")) return "text-yellow-600 dark:text-yellow-400";
    if (c.includes("normal") || c.includes("adecuado"))
      return "text-green-600 dark:text-green-400";
    if (
      c.includes("bajo") ||
      c.includes("desnutrici") ||
      c.includes("riesgo") ||
      c.includes("emaciad")
    )
      return "text-blue-600 dark:text-blue-400";
    return "text-gray-600 dark:text-gray-400";
  };

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() =>
              navigate(
                (location.state as any)?.volverA ||
                  (fromSeguimiento ? "/admin/seguimiento" : `/admin/paciente/${id}`)
              )
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
          >
            <MdArrowBack className="h-6 w-6" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
              {nombrePaciente}
            </h2>
            <p className="text-sm text-gray-600">
              Registros Antropométricos - Expediente ID: {id}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {registros.length >= 1 && (
            <button
              onClick={() => generarPDFProgresoAntropometrico(id!, progresoRef.current, evaluacionesRef.current)}
              className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-3 font-bold text-white transition-all hover:bg-red-600 active:bg-red-700"
            >
              <MdPictureAsPdf className="h-5 w-5" />
              PDF Evolución
            </button>
          )}
          <button
              onClick={() =>
                navigate(`/admin/paciente/antropometria/nuevo/${id}`, {
                  state: { volverA: (location.state as any)?.volverA },
                })
              }
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition-all hover:bg-brand-600 active:bg-brand-700"
          >
            <MdAdd className="h-5 w-5" />
            Nuevo Registro
          </button>
        </div>
      </div>

      {registros.length === 0 ? (
        <Card extra="w-full p-10 text-center">
          <MdStraighten className="mx-auto mb-4 h-16 w-16 text-gray-400" />
          <p className="mb-4 text-lg text-gray-500">No hay registros antropométricos</p>
          <p className="text-sm text-gray-400">
            Haga clic en &quot;Nuevo Registro&quot; para agregar la primera evaluación
          </p>
        </Card>
      ) : (
        <>
          {registros.length >= 1 && (
            <div ref={progresoRef}>
              <ProgresoAntropometria
                esPediatrico={registros[0]?.esPediatrico || false}
                sexo={registros[0]?.sexo === "femenino" ? "femenino" : "masculino"}
                registros={registros.map((r) => ({
                  id: r.id,
                  fecha: r.fecha,
                  peso: r.peso,
                  talla: r.talla,
                  edad: r.edad,
                  edadMeses: r.edadMeses,
                  imc: r.imc,
                  indicadorUsado: r.indicadorUsado,
                  zScorePrincipal: r.zScorePrincipal,
                  clasificacionZScore: r.clasificacionZScore,
                  registroDETexto: r.registroDETexto,
                  zScoreTallaEdad: r.zScoreTallaEdad,
                  clasificacionTalla: r.clasificacionTalla,
                  fuenteReferencia: r.fuenteReferencia,
                  cintura: r.cintura,
                  tricipital: r.tricipital,
                  bicipital: r.bicipital,
                  subescapular: r.subescapular,
                  suprailiaco: r.suprailiaco,
                  grasaCorporal: r.grasaCorporal,
                  masaMagra: r.masaMagra,
                  plieguesCalculados: r.plieguesCalculados,
                  circunferenciaBraquial: r.circunferenciaBraquial,
                  areasBrazo: r.areasBrazo,
                }))}
              />
            </div>
          )}
        <div className="grid grid-cols-1 gap-8" ref={evaluacionesRef}>
          {registros.map((registro) => (
            <div key={registro.id} className="relative" data-eval-card="true">
              <div className="relative rounded-t-2xl bg-gradient-to-r from-brand-500 to-brand-600 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                      <MdAccessTime className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white/80">
                        Evaluación Antropométrica
                      </p>
                      <p className="text-lg font-bold" data-eval-fecha>{formatearFecha(registro.fecha)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {registro.esPediatrico && (
                      <span className="flex items-center gap-1 rounded-full bg-orange-500/30 px-3 py-1 text-xs font-bold">
                        <MdChildCare className="h-4 w-4" /> Pediátrico
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        const tarjeta = (e.currentTarget.closest('[data-eval-card="true"]') as HTMLElement) || null;
                        generarPDFEvaluacionIndividual(id!, registro.id, tarjeta);
                      }}
                      title="Imprimir esta evaluación"
                      className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/30"
                    >
                      <MdPictureAsPdf className="h-4 w-4" />
                      PDF
                    </button>
                    <button
                      onClick={() =>
                        navigate(`/admin/paciente/antropometria/ver/${registro.id}`, {
                          state: { volverA: (location.state as any)?.volverA },
                        })
                      }
                      className="flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/30"
                    >
                      <MdVisibility className="h-4 w-4" />
                      Editar
                    </button>
                    <button
                      onClick={() => eliminarRegistro(registro.id)}
                      className="flex items-center gap-2 rounded-xl bg-red-500/20 px-4 py-2 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-red-500/30"
                    >
                      <MdDelete className="h-4 w-4" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-b-2xl border border-gray-100 bg-white shadow-xl dark:border-gray-700 dark:bg-navy-800">
                <div className="grid grid-cols-1 gap-6 p-6 md:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdMonitorWeight className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                        Datos Básicos
                      </h5>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdPerson className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Peso</span>
                          </div>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">
                            {registro.peso} kg
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdStraighten className="h-4 w-4 text-brand-500" />
                            <span className="text-sm text-gray-600 dark:text-gray-400">Talla</span>
                          </div>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">
                            {registro.talla} cm
                          </span>
                        </div>
                      </div>

                      <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/20">
                        <div className="mb-1 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <MdCalculate className="h-4 w-4 text-brand-500" />
                            <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                                Rango de peso de referencia
                            </span>
                          </div>
                          <span className="text-sm font-bold text-brand-700 dark:text-brand-300">
                            {registro.rangoPesoIdealMin && registro.rangoPesoIdealMax
                              ? `${registro.rangoPesoIdealMin} - ${registro.rangoPesoIdealMax} kg`
                              : "--"}
                          </span>
                        </div>
                        <p className="text-xs text-brand-700 dark:text-brand-300">
                           Promedio: {registro.pesoIdealPromedio || "--"} kg
                          {registro.pesoIdealPromedio && Number(registro.talla) > 0
                            ? ` (IMC ${(
                                registro.pesoIdealPromedio /
                                Math.pow(Number(registro.talla) / 100, 2)
                              ).toFixed(1)})`
                            : ""}
                        </p>
                        <p className="mt-1 text-[10px] text-gray-400">
                          {registro.esPediatrico
                            ? "MINSAL Chile 2018 · OMS 2006/2007 · indicador aplicable · rango Z -1 a +1."
                            : registro.esAdultoMayorFlag || Number(registro.edad) >= 60
                            ? "Rango por IMC 22–27 para adulto mayor."
                            : "Rango por IMC 18,5–24,9."}
                        </p>
                      </div>
                      {false && (() => {
                        const refEnergia = referenciasEnergeticas(registro);
                        if (!(refEnergia.minimo > 0 && refEnergia.maximo > 0)) return null;
                        return (
                          <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 dark:border-blue-700 dark:bg-blue-900/20">
                            <div className="mb-1 flex items-center justify-between">
                              <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                                Referencias para cálculo energético
                              </span>
                              <MdCalculate className="h-4 w-4 text-blue-500" />
                            </div>
                            <p className="text-sm font-bold text-navy-700 dark:text-white">
                              {refEnergia.minimo}–{refEnergia.maximo} kg
                            </p>
                            <p className="text-xs text-blue-700 dark:text-blue-300">
                              IMC 18,5–24,9 × talla²; referencia calculada, no “peso ideal”.
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdFitnessCenter className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                        Composición Corporal
                      </h5>
                    </div>

                    <div className="space-y-4">
                      {/* MINSAL: el IMC sólo se evalúa desde 5 años (IMC/Edad);
                          antes se muestra sólo el Z (Peso/Edad o Peso/Talla). */}
                      {(!registro.esPediatrico ||
                        !(
                          (registro.edadMeses ??
                            Math.round(Number(registro.edad || 0) * 12)) < 61
                        )) && (
                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-sm text-gray-600 dark:text-gray-400">
                             {registro.esPediatrico ? "IMC calculado" : "IMC"}
                          </span>
                          <span className="text-xl font-bold text-navy-700 dark:text-white">
                             {registro.imc} {registro.esPediatrico && "kg/m²"}
                          </span>
                        </div>
                        {!registro.esPediatrico && (
                        <div
                          className={`flex items-center gap-2 text-xs font-bold ${
                            registro.imc < 18.5
                              ? "text-blue-600 dark:text-blue-400"
                              : registro.imc < 25
                                ? "text-green-600 dark:text-green-400"
                                : registro.imc < 30
                                  ? "text-yellow-600 dark:text-yellow-400"
                                  : registro.imc < 35
                                    ? "text-orange-600 dark:text-orange-400"
                                    : "text-red-600 dark:text-red-400"
                          }`}
                        >
                          {registro.imc < 25 ? (
                            <MdTrendingDown className="h-3 w-3" />
                          ) : (
                            <MdTrendingUp className="h-3 w-3" />
                          )}
                          {clasificarIMC(Number(registro.imc) || 0, registro.edad).clasificacion}
                        </div>
                        )}
                      </div>
                      )}

                      {registro.esPediatrico && (
                      <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                        <div className="space-y-1 text-xs">
                            <div className="font-bold text-orange-600 dark:text-orange-400">
                              Puntaje Z ({registro.indicadorUsado || "indicador pediátrico"}): {registro.zScorePrincipal ?? "--"}
                            </div>
                            <div className={`flex items-center gap-2 font-bold ${colorClasificacionPediatrica(registro.clasificacionZScore)}`}>
                              {(registro.clasificacionZScore || "").toLowerCase().includes("obesidad") ? <MdTrendingUp className="h-3 w-3" /> : <MdTrendingDown className="h-3 w-3" />}
                              {registro.clasificacionZScore || "Sin clasificación"}
                              {registro.registroDETexto && (
                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-bold text-gray-600 dark:bg-navy-600 dark:text-gray-200">
                                  {registro.registroDETexto}
                                </span>
                              )}
                            </div>
                            {registro.zScoreTallaEdad !== undefined && (
                              <div className="text-gray-600 dark:text-gray-300">
                                Talla/edad Z: {registro.zScoreTallaEdad} · {registro.clasificacionTalla || "Sin clasificación"}
                              </div>
                            )}
                            <div className="text-[10px] font-normal text-gray-500">
                              Edad: {registro.edadMeses !== undefined ? `${Math.floor(registro.edadMeses / 12)} años y ${registro.edadMeses % 12} meses` : `${registro.edad} años`} · MINSAL Chile 2018 / OMS
                            </div>
                          </div>
                      </div>
                      )}


                      {(!registro.esPediatrico || registro.plieguesCalculados) && (
                        <>
                          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                            <div className="mb-2 flex items-center justify-between">
                              <span className="text-sm text-gray-600 dark:text-gray-400">FFMI</span>
                              <span className="text-xl font-bold text-navy-700 dark:text-white">
                                {registro.ffmi}
                              </span>
                            </div>
                            {!registro.esPediatrico && (
                              <div
                                className={`flex items-center gap-2 text-xs font-bold ${
                                  registro.clasificacionFFMI?.includes("Bajo")
                                    ? "text-red-600 dark:text-red-400"
                                    : registro.clasificacionFFMI?.includes("Promedio")
                                      ? "text-yellow-600 dark:text-yellow-400"
                                      : "text-green-600 dark:text-green-400"
                                }`}
                              >
                                <MdSpeed className="h-3 w-3" />
                                {registro.clasificacionFFMI}
                              </div>
                            )}
                          </div>

                          <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                            <div className="mb-2 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <MdFavorite className="h-4 w-4 text-brand-500" />
                                <span className="text-sm text-gray-600 dark:text-gray-400">
                                  % Grasa
                                </span>
                              </div>
                              <span className="text-xl font-bold text-navy-700 dark:text-white">
                                {registro.grasaCorporal}%
                              </span>
                            </div>
                            {!registro.esPediatrico && (
                              <p className="text-xs font-medium text-brand-600 dark:text-brand-400">
                                {registro.clasificacionGrasa}
                              </p>
                            )}
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Masa Magra: {registro.masaMagra} kg
                            </p>
                          </div>

                          {!registro.esPediatrico && registro.masaMagraIdealKg > 0 && (
                            <div className="rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/20">
                              <div className="mb-2 flex items-center gap-2">
                                <MdRestaurantMenu className="h-4 w-4 text-brand-500" />
                                <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                                  Composición Corporal Ideal
                                </span>
                              </div>
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-600 dark:text-gray-400">
                                  Masa magra ideal
                                </span>
                                <span className="font-bold text-navy-700 dark:text-white">
                                  {registro.masaMagraIdealKg} kg
                                </span>
                              </div>
                              <div className="flex justify-between text-xs">
                                <span className="text-gray-600 dark:text-gray-400">
                                  Grasa ideal
                                </span>
                                <span className="font-bold text-navy-700 dark:text-white">
                                  {registro.grasaIdealKg} kg
                                </span>
                              </div>
                              {registro.pesoTotalIdeal && (
                                <div className="mt-1 flex justify-between border-t border-brand-200 pt-1 text-xs dark:border-brand-700">
                                  <span className="font-medium text-gray-700 dark:text-gray-300">
                                    Peso total ideal
                                  </span>
                                  <span className="font-bold text-brand-700 dark:text-brand-300">
                                    {registro.pesoTotalIdeal} kg
                                  </span>
                                </div>
                              )}
                              <p className="mt-2 text-[10px] text-gray-500">
                                FFMI ≥ {registro.ffmiMinBueno ?? (registro.sexo === "femenino" ? 18 : 20)} ·{" "}
                                Grasa ideal:{" "}
                                {registro.grasaIdealPorcentaje ?? (registro.sexo === "femenino" ? 26.5 : 17)}%
                              </p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white">
                        <MdStraighten className="h-5 w-5" />
                      </div>
                      <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                        Circunferencias
                      </h5>
                    </div>

                    <div className="space-y-3">
                        {registro.esPediatrico ? (
                          <>
                            {[
                              { label: "Cintura", value: registro.cintura },
                              ...(registro.circunferenciaCefalica ? [{ label: "Circunferencia Cefálica", value: registro.circunferenciaCefalica }] : []),
                              ...((registro.circunferenciaBraquial ?? (registro as any).brazo) ? [{ label: "Circunferencia Braquial (CB)", value: cb(registro) }] : []),
                              ...(registro.maximaProtuberanciaBiceps ? [{ label: "Máx. Protuberancia Bíceps", value: biceps(registro) }] : []),
                              ...(registro.pantorrilla ? [{ label: "Pantorrilla", value: registro.pantorrilla }] : []),
                              ...(registro.muslo ? [{ label: "Muslo", value: registro.muslo }] : []),
                            ].map((item, i) => (
                              <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                                  <span className="text-xl font-bold text-navy-700 dark:text-white">{item.value} cm</span>
                                </div>
                              </div>
                            ))}
                          </>
                        ) : (
                          <>
                            {[
                              { label: "Cintura", value: registro.cintura },
                              { label: "Cadera", value: registro.cadera },
                              { label: "Circunferencia Braquial (CB)", value: cb(registro) },
                              { label: "Máx. Protuberancia Bíceps", value: biceps(registro) },
                              { label: "Muñeca", value: registro.muneca },
                              { label: "Pantorrilla", value: registro.pantorrilla },
                              { label: "Muslo", value: registro.muslo || "--" },
                            ].map((item, i) => (
                              <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-600 dark:bg-navy-800">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm text-gray-600 dark:text-gray-400">{item.label}</span>
                                  <span className="text-xl font-bold text-navy-700 dark:text-white">{item.value} cm</span>
                                </div>
                              </div>
                            ))}
                          </>
                        )}

                        <div
                          className={`rounded-xl border p-4 ${
                            esDiagnosticoPositivo(registro)
                              ? "border-green-200 bg-green-50 dark:border-green-700 dark:bg-green-900/20"
                              : "border-red-200 bg-red-50 dark:border-red-700 dark:bg-red-900/20"
                          }`}
                        >
                          <div className="mb-2 flex items-center gap-2">
                            <div className={`h-2 w-2 rounded-full ${esDiagnosticoPositivo(registro) ? "bg-green-500" : "bg-red-500"} animate-pulse`}></div>
                            <span className={`text-sm font-bold ${esDiagnosticoPositivo(registro) ? "text-green-700 dark:text-green-300" : "text-red-700 dark:text-red-300"}`}>Diagnóstico Antropométrico</span>
                          </div>
                          <p className={`text-sm font-medium ${esDiagnosticoPositivo(registro) ? "text-green-900 dark:text-green-200" : "text-red-900 dark:text-red-200"}`}>{registro.diagnosticoAntropometrico || registro.riesgoNutricional || "Sin diagnóstico"}</p>
                          {!registro.esPediatrico && registro.reservaProteica && (
                            <div className="mt-2 space-y-1 text-xs text-gray-600 dark:text-gray-400">
                              <p><span className="font-medium text-gray-700 dark:text-gray-300">Reserva proteica (CB):</span> <span className={registro.reservaProteica === "Adecuada" ? "font-semibold text-green-700" : registro.reservaProteica === "Límite" ? "font-semibold text-yellow-700" : "font-semibold text-red-700"}>{registro.reservaProteica}</span>{registro.reservaProteicaFuente && <span className="ml-1 italic text-gray-500">({registro.reservaProteicaFuente}{registro.esAdultoMayorFlag && " · Adulto mayor"})</span>}</p>
                              {registro.riesgoNutricionalMayor && <p><span className="font-medium text-gray-700 dark:text-gray-300">Riesgo nutricional (ESPEN):</span> <span className={registro.riesgoNutricionalMayor === "Sin riesgo nutricional" ? "font-semibold text-green-700" : "font-semibold text-red-700"}>{registro.riesgoNutricionalMayor}</span></p>}
                              {registro.masaMuscularPantorrilla && <p><span className="font-medium text-gray-700 dark:text-gray-300">Masa muscular (pantorrilla):</span> <span className={registro.masaMuscularPantorrilla === "Adecuada" ? "font-semibold text-green-700" : "font-semibold text-red-700"}>{registro.masaMuscularPantorrilla}</span></p>}
                            </div>
                          )}
                        </div>
                       </div>
                     </div>
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                      <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-600 text-white">
                          <MdFitnessCenter className="h-5 w-5" />
                        </div>
                        <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                          Área muscular y grasa del brazo
                        </h5>
                      </div>
                      {(() => {
                        const areas = registro.areasBrazo;
                        if (!areas) {
                          return (
                            <p className={`text-xs ${registro.areasBrazoError ? "font-semibold text-red-600" : "text-gray-500"}`}>
                              {registro.areasBrazoError || "Sin circunferencia braquial/pliegue tricipital registrados."}
                            </p>
                          );
                        }
                        const edadMesesReg =
                          registro.edadMeses ??
                          (registro.edad ? Math.round(Number(registro.edad) * 12) : 0);
                        const edadAnos =
                          edadMesesReg > 0 ? edadMesesReg / 12 : parseFloat(String(registro.edad)) || 0;
                        const clasif = clasificarAreasBrazo(areas, registro.sexo, edadAnos);
                        const filaBrazo = (
                          etiqueta: string,
                          valor: string,
                          ind?: "cmb" | "amb" | "agb",
                        ) => (
                          <div
                            key={etiqueta}
                            className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-600 dark:bg-navy-800"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs text-gray-600 dark:text-gray-400">{etiqueta}</span>
                              <span className="text-lg font-bold text-navy-700 dark:text-white">{valor}</span>
                            </div>
                            {ind && (
                              <p className="mt-0.5 text-[10px] text-gray-500 dark:text-gray-400">
                                {clasif[ind]?.banda
                                  ? `${clasif[ind]!.banda}${
                                      clasif[ind]!.percentilEstimado !== null
                                        ? ` · p${clasif[ind]!.percentilEstimado}`
                                        : ""
                                    } (${clasif[ind]!.fuente})`
                                  : "Referencia no disponible"}
                              </p>
                            )}
                          </div>
                        );
                        return (
                          <div className="space-y-2">
                            {filaBrazo("Área total del brazo (AB)", `${areas.ab} cm²`)}
                            {filaBrazo("Circ. muscular del brazo (CMB)", `${areas.cmb} cm`, "cmb")}
                            {filaBrazo("Área muscular del brazo (AMB)", `${areas.amb} cm²`, "amb")}
                            {filaBrazo("Área grasa del brazo (AGB)", `${areas.agb} cm²`, "agb")}
                            {areas.ambc !== undefined &&
                              filaBrazo("Área muscular corregida (AMBc)", `${areas.ambc} cm²`)}
                            {areas.revisarMediciones && (
                              <p className="rounded bg-red-50 p-2 text-[10px] font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-300">
                                Valor negativo (AGB/CMB): revisar las mediciones antes de interpretar.
                              </p>
                            )}
                            {areas.correccionAplicada && (
                              <p className="text-[10px] text-teal-700 dark:text-teal-400">
                                Corrección aplicada: {areas.correccionAplicada}
                              </p>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                    {(() => {
                      const tri = Number(registro.tricipital) || 0;
                      const sub = Number(registro.subescapular) || 0;
                      const bic = Number(registro.bicipital) || 0;
                      const sup = Number(registro.suprailiaco) || 0;
                      if (tri <= 0 && sub <= 0 && bic <= 0 && sup <= 0) return null;
                      const suma = Math.round((tri + sub + bic + sup) * 10) / 10;
                      const fila = (etiqueta: string, valor: number) => (
                        <div
                          key={etiqueta}
                          className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-600 dark:bg-navy-800"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-gray-600 dark:text-gray-400">{etiqueta}</span>
                            <span className="text-lg font-bold text-navy-700 dark:text-white">
                              {valor > 0 ? `${valor} mm` : "—"}
                            </span>
                          </div>
                        </div>
                      );
                      return (
                        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                          <div className="mb-4 flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white">
                              <MdStraighten className="h-5 w-5" />
                            </div>
                            <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                              Pliegues Cutáneos
                            </h5>
                          </div>
                          <div className="space-y-2">
                            {fila("Tricipital", tri)}
                            {fila("Subescapular", sub)}
                            {fila("Bicipital", bic)}
                            {fila("Suprailíaco", sup)}
                            <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-600 dark:bg-navy-800">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-gray-700 dark:text-gray-300">Suma de pliegues</span>
                                <span className="text-lg font-bold text-navy-700 dark:text-white">
                                  {suma > 0 ? `${suma} mm` : "—"}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 dark:border-gray-600 dark:bg-navy-700">
                      <div className="mb-4 flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-600 text-white">
                          <MdCheckCircle className="h-5 w-5" />
                        </div>
                        <h5 className="text-lg font-bold text-navy-700 dark:text-white">
                          Diagnóstico antropométrico
                        </h5>
                      </div>
                      {(() => {
                        const lineas = construirDiagnosticoAntropometrico({
                          sexo: registro.sexo,
                          edad: registro.edad,
                          edadMeses: registro.edadMeses,
                          esPediatrico: registro.esPediatrico,
                          esAdultoMayor: registro.esAdultoMayorFlag,
                          imc: registro.imc,
                          clasificacionIMC: registro.clasificacionIMC,
                          clasificacionZScore: registro.clasificacionZScore,
                          circunferenciaBraquial:
                            registro.circunferenciaBraquial ?? registro.brazo,
                          reservaProteica: registro.reservaProteica,
                          areasBrazo: registro.areasBrazo ?? null,
                          cintura: registro.cintura,
                          subescapular: registro.subescapular,
                          suprailiaco: registro.suprailiaco,
                          tricipital: registro.tricipital,
                          bicipital: registro.bicipital,
                          relacionCC: registro.relacionCC,
                        });

                        return (
                          <div className="space-y-1.5">
                            {lineas.map((l) => (
                              <div
                                key={l.etiqueta}
                                className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-gray-600 dark:bg-navy-800"
                              >
                                <span className="text-xs text-gray-600 dark:text-gray-400">{l.etiqueta}</span>
                                <span className="text-right text-sm font-bold text-navy-700 dark:text-white">
                                  {l.valor}
                                </span>
                              </div>
                            ))}
                            <p className="pt-1 text-[10px] leading-tight text-gray-500 dark:text-gray-400">
                              Estimación automática · CB/AMB/AGB: Frisancho 1981 · Distribución de grasa:
                              pliegues central vs periférico · Riesgo CV: cintura (ATP III / IDF)
                            </p>
                          </div>
                        );
                      })()}
                    </div>
                    </div>
                    {registro.esPediatrico && (
                      <div className="px-6 pb-6">
                        <CurvasCrecimientoPediatricas
                          registros={[
                            {
                              fecha: registro.fecha,
                              peso: registro.peso,
                              talla: registro.talla,
                              edad: registro.edad,
                              fechaNacimiento: registro.fechaNacimiento,
                              circunferenciaCefalica: registro.circunferenciaCefalica,
                              tipoMedicion: (registro as any).tipoMedicion,
                            },
                          ]}
                          sexo={registro.sexo === "femenino" ? "femenino" : "masculino"}
                          fechaNacimiento={registro.fechaNacimiento}
                        />
                      </div>
                    )}
                  </div>

                  {registro.resumenConsulta && (
                  <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-900/10">
                    <p className="text-sm text-navy-700 dark:text-white">
                      <span className="font-bold">Diagnóstico nutricional integrado:</span> {registro.resumenConsulta}
                    </p>
                  </div>
                )}
                {registro.metas && (
                  <div className="mt-2 rounded-xl bg-green-50 p-4 dark:bg-green-900/10">
                    <p className="text-sm text-navy-700 dark:text-white">
                      <span className="font-bold">Metas:</span> {registro.metas}
                    </p>
                  </div>
                )}
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
};

export default ListaAntropometria;
