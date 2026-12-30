import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Card from "components/card";
import Modal from "components/Modal";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { esTauri, escribirClave } from "utils/persistencia";
import { vincularRegistroCreado } from "utils/vinculosConsulta";
import { FICHAS_PATOLOGIAS, FICHAS_POBLACIONES, type FichaDisponible } from "data/fichasPatologias";
import {
  listarFichasConPredeterminadas,
  obtenerGuiaCuchara,
  guardarGuiaCuchara,
  eliminarGuiaCuchara,
  FICHA_CUCHARA_ID,
  type TipoFicha,
} from "utils/fichasStore";
import { pacienteTomaMedicamento } from "data/medicamentosComunes";
import { edadTexto } from "utils/edadPaciente";
import { usePlanPaciente } from "./hooks/usePlanPaciente";
import {
  PlanNutricionalData,
  PorcionGrupo,
  PuntoMejorar,
  ObjetivoPagina,
  Comida,
  GrupoDistribucion,
  ConfigEnergiaPlan,
  ModoProteina,
  RegimenPlan,
  SeleccionMenu,
} from "./types";
import {
  crearPlanVacio,
  pagina4PorDefecto,
  pagina5PorDefecto,
  migrarPagina2,
  completarPagina2SiVacio,
  comidasOrden,
  nombresComida,
  gruposDistribucion,
  nombresGrupoDistribucion,
  parseValorDistribucion,
  combinarValorDistribucion,
  sugerirDistribucion,
  sugerirEjemplosMenu,
  sugerirPorciones,
  slotsDeMenu,
  seleccionesDesdeEjemplo,
  regenerarMenuDesdeSlots,
  textoDeSeleccion,
  type SlotMenu,
  formatearCantidadDistribucion,
  sugerirObjetivos,
  pagina2PorDefecto,
  calcularMacronutrientes,
} from "./utils/planDefaults";
import {
  calcularGramosMacronutrientes,
  regimenPorDefecto,
  sugerirPrescripcion,
  clasificarPrescripcion,
  validarMacros,
} from "./utils/prescripcion";
import {
  calcularEnergiaObjetivo,
  defaultConfigEnergia,
  registrarResultadoEnergia,
  resolverDatosClinicosCalculo,
} from "./utils/requerimientos";
import { sugerirPuntosMejorar } from "./utils/sugerenciasPagina4";
import { sugerirObjetivosPagina5 } from "./utils/objetivosDesdeHallazgos";
import { sugerirPuntosSintomatologia } from "./utils/sintomatologiaReglas";
import { calcularComparacion, consumoPorGrupos, energiaEstimada, ETIQUETA_CORTA, GRUPOS_COMPARACION } from "utils/comparacionPauta";
import { GRUPOS } from "data/alimentos";
import { calcularIngestaHabitual } from "utils/ingestaHabitual";
import { generarPlanNutricional } from "utils/generarPlanNutricional";
import {
  MdArrowBack,
  MdSave,
  MdWarning,
  MdRestaurantMenu,
  MdAssignment,
  MdAdd,
  MdDelete,
  MdEdit,
  MdPictureAsPdf,
  MdLightbulb,
  MdChecklist,
  MdTrackChanges,
  MdCalendarToday,
  MdNote,
} from "react-icons/md";

import {
  PARAMETROS_BIOQUIMICOS_BASE,
  MARCADORES_PROTEICOS_VISCERALES,
  PCR_DEF,
  ParametroBioquimico,
  GRUPOS_BIOQUIMICOS,
  getParametroDef,
} from "data/parametrosBioquimicos";

import {
  debeEvaluarEstadoProteico,
  interpretarBioquimicosProteicos,
  esMarcadorProteico,
  gruposActivados,
  interpretarParametros,
  interpretarHbA1cParaDiabetico,
  clasificarParametro,
  normalizarClinicaDesdeHistoria,
} from "./utils/condicionesClinicas";

const STORAGE_KEY = (id: string) => `planesNutricionales_${id}`;

function obtenerHistorialPlanes(pacienteId: string): PlanNutricionalData[] {
  const raw = localStorage.getItem(STORAGE_KEY(pacienteId));
  if (!raw) return [];
  try {
    const planes = JSON.parse(raw);
    return Array.isArray(planes)
      ? planes.sort((a: PlanNutricionalData, b: PlanNutricionalData) =>
          new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
        )
      : [];
  } catch {
    return [];
  }
}

function obtenerUltimoPlan(pacienteId: string): PlanNutricionalData | undefined {
  return obtenerHistorialPlanes(pacienteId)[0];
}

function getVariabilidadString(v: any): string {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.map((b: any) => b.contenido || b.titulo || "").filter(Boolean).join("\n");
  return "";
}


function horaToInput(hora: string): string {
  if (!hora) return "";
  const m = hora.match(/^(\d+):(\d+)\s*(AM|PM)$/i);
  if (!m) return hora;
  let h = parseInt(m[1]);
  if (m[3].toUpperCase() === "PM" && h !== 12) h += 12;
  if (m[3].toUpperCase() === "AM" && h === 12) h = 0;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

function inputToHora(val: string): string {
  if (!val) return "";
  const [hh, mm] = val.split(":");
  let h = parseInt(hh);
  const p = h >= 12 ? "PM" : "AM";
  if (h > 12) h -= 12;
  if (h === 0) h = 12;
  return `${h}:${mm} ${p}`;
}

/**
 * Estilos del ejemplo de un día de alimentación: color de píldora por grupo
 * y emoji para las tarjetas del menú generado.
 */
/**
 * Color único de las píldoras de porción: el mismo del campo
 * "Método factorial" (teal sobre fondo claro).
 */
const COLOR_PASTILLA =
  "border border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-700 dark:bg-teal-900/10 dark:text-teal-300";

const EMOJI_GRUPO: Record<GrupoDistribucion, string> = {
  cereales: "🌾",
  verdurasHoja: "🥬",
  verdurasColor: "🥕",
  frutas: "🍎",
  carnesAG: "🍖",
  carnesBG: "🍗",
  lacteos: "🥛",
  lipidos: "🥑",
  aceites: "🫒",
};

/** Emoji según el alimento, con respaldo por grupo. */
function emojiDe(texto: string, grupo: GrupoDistribucion): string {
  const t = (texto || "").toLowerCase();
  if (/huevo/.test(t)) return "🥚";
  if (/caf[eé]|té/.test(t)) return "☕";
  if (/leche|queso|yogur|suero|natilla|requesón/.test(t)) return "🥛";
  if (/arroz|pasta|avena|ma[ií]z|pan|arepa|tortilla|casabe|galleta|cereal/.test(t)) return "🍞";
  if (/pollo|carne|res\b|cerdo|pescado|camar[oó]n|at[uú]n|jam[oó]n|h[ií]gado|riñonada/.test(t)) return "🍗";
  if (/aceite|mantequilla/.test(t)) return "🫒";
  if (/nuez|almendra|man[ií]|semilla|cacahuete/.test(t)) return "🥜";
  if (/papa|patata|yuca|boniato/.test(t)) return "🥔";
  if (/pl[aá]tano|cambur|manzana|banana/.test(t)) return "🍌";
  return EMOJI_GRUPO[grupo] || "🍽️";
}

/** Píldora de una porción: "0.5 Porción Cereales" / "3.5 Porciones Lácteos". */
function etiquetaPorcion(
  grupo: GrupoDistribucion,
  valor: number | string | undefined
): string {
  const cantidad = formatearCantidadDistribucion(valor);
  if (!cantidad) return "";
  const num = parseFloat(String(cantidad).replace(",", "."));
  if (Number.isNaN(num)) {
    return `${cantidad} Porciones ${nombresGrupoDistribucion[grupo]}`;
  }
  // Un decimal como en la maqueta: "1.0 Porción Cereales", "0.5 Porción".
  const mostrado = Number.isInteger(num) ? num.toFixed(1) : String(num);
  const palabra = num <= 1 ? "Porción" : "Porciones";
  return `${mostrado} ${palabra} ${nombresGrupoDistribucion[grupo]}`;
}

const PlanNutricional = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromSeguimiento = (location.state as any)?.from === "seguimiento";
  const planIdFiltro = (location.state as any)?.planId || "";
  const fechaFiltroRef = useRef((location.state as any)?.fecha || null);
  if ((location.state as any)?.fecha && !fechaFiltroRef.current) {
    fechaFiltroRef.current = (location.state as any)?.fecha;
  }
  const { paciente, antropometria, anamnesis, loading, error } = usePlanPaciente(id);

  const [plan, setPlan] = useState<PlanNutricionalData | null>(null);
  const [planesHistorial, setPlanesHistorial] = useState<PlanNutricionalData[]>([]);
  const [fechaPlanVista, setFechaPlanVista] = useState<string | null>(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [modoNuevoPlan, setModoNuevoPlan] = useState(
    !!(location.state as any)?.nuevoPlan
  );
  const [guardadoExito, setGuardadoExito] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(false);
  const [objetivosPlan, setObjetivosPlan] = useState<any[]>([]);
  const [proximaConsultaPlan, setProximaConsultaPlan] = useState("");
  const [cucharaAmarilla, setCucharaAmarilla] = useState(false);
  const [materialEntregado, setMaterialEntregado] = useState<
    { id: string; etiqueta: string; fecha: string }[]
  >([]);
  const [resumenConsultaPlan, setResumenConsultaPlan] = useState("");
  const [fechaPlan, setFechaPlan] = useState("");
  const [clinica, setClinica] = useState<{
    antecedentesClinicos: { condiciones: string[]; otras: string };
    situacionClinica: { situaciones: string[]; otras: string; valoraciones: string[] };
    parametrosBioquimicos: ParametroBioquimico[];
    evaluarProtVisceral: boolean;
    objetivoHbA1c: string;
  }>({
    antecedentesClinicos: { condiciones: [], otras: "" },
    situacionClinica: { situaciones: [], otras: "", valoraciones: [] },
    parametrosBioquimicos: [],
    evaluarProtVisceral: false,
    objetivoHbA1c: "",
  });
  const [appAntecedentes, setAppAntecedentes] = useState<Record<string, any>>({});
  const [medicamentosPaciente, setMedicamentosPaciente] = useState<string>("");
  const [ambitoPaciente, setAmbitoPaciente] = useState<string[]>([]);
  const [poblacionPaciente, setPoblacionPaciente] = useState<string[]>([]);
  const [rutinaPaciente, setRutinaPaciente] = useState<{
    horaDesayuno?: string;
    horaMerienda?: string;
    horaAlmuerzo?: string;
    horaCena?: string;
  }>({});
  const [fichasSeleccionadas, setFichasSeleccionadas] = useState<string[]>([]);
  /** PDF de la guía de la cuchara amarilla (el de la app o uno propio). */
  const [guiaCuchara, setGuiaCuchara] = useState<{
    personalizado: boolean;
    nombreArchivo: string;
  } | null>(null);
  const [fichasCustom, setFichasCustom] = useState<
    (FichaDisponible & {
      tipo: TipoFicha;
      appKey?: string;
      medicamento?: string;
      ambito?: string;
      poblacion?: string;
    })[]
  >([]);
  /** Vista ampliada de la tabla de distribución (pedido: verla completa). */
  const [distAmpliada, setDistAmpliada] = useState(false);
  /** Tiempos de comida ocultos en la tabla (se pueden quitar y volver a agregar). */
  const [comidasOcultas, setComidasOcultas] = useState<string[]>([]);
  const comidasActivas = comidasOrden.filter((c) => !comidasOcultas.includes(c));
  /** Selector múltiple de sugerencias (pedido: elegir varias a la vez). */
  const [modalSug, setModalSug] = useState(false);
  const [listaSug, setListaSug] = useState<PuntoMejorar[]>([]);
  const [selSug, setSelSug] = useState<number[]>([]);
  // Selector de objetivos sugeridos (página 5).
  const [modalObj, setModalObj] = useState(false);
  const [listaObj, setListaObj] = useState<ObjetivoPagina[]>([]);
  const [selObj, setSelObj] = useState<number[]>([]);
  const esPrimeraCreacion = useRef(false);
  const planBaseRef = useRef<PlanNutricionalData | null>(null);
  const prescAnteriorRef = useRef("");

  useEffect(() => {
    if (plan?.fecha) {
      setFechaPlan(String(plan.fecha).slice(0, 10));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan?.id]);

  useEffect(() => {
    if (modoEdicion && plan) {
      prescAnteriorRef.current = plan.pagina2.prescripcionDietetica;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modoEdicion]);

  useEffect(() => {
    let activo = true;
    listarFichasConPredeterminadas()
      .then((lista) => {
        if (!activo) return;
        const vistos = new Set<string>();
        const mapped = lista
          // La guía de la cuchara amarilla no se marca como ficha del plan:
          // se anexa con el check de "Se entregó la cuchara amarilla".
          .filter(
            (f) =>
              String(f.id) !== FICHA_CUCHARA_ID && f.tipo !== "cuchara",
          )
          .map((f) => ({
            id: `custom:${String(f.id).replace(/^custom:/, "")}`,
            etiqueta: f.etiqueta,
            origen: "personalizada" as const,
            customId: f.id,
            tipo: f.tipo || "patologia",
            appKey: f.appKey,
            medicamento: f.medicamento,
            ambito: f.ambito,
            poblacion: f.poblacion,
          }))
          .filter((f) => {
            if (vistos.has(f.id)) return false;
            vistos.add(f.id);
            return true;
          });
        setFichasCustom(mapped);
      })
      .catch(() => {
        /* IndexedDB no disponible */
      });
    obtenerGuiaCuchara()
      .then((g) => {
        if (activo && g) setGuiaCuchara(g);
      })
      .catch(() => {
        /* IndexedDB no disponible */
      });
    return () => {
      activo = false;
    };
  }, []);

  /** Cambia el PDF de la guía de la cuchara amarilla (pedido por la nutricionista). */
  const cambiarGuiaCuchara = async (file?: File | null) => {
    if (!file) return;
    try {
      const bytes = await file.arrayBuffer();
      await guardarGuiaCuchara(bytes, file.name);
      setGuiaCuchara({ personalizado: true, nombreArchivo: file.name });
    } catch (error) {
      console.error("No se pudo guardar la guía de la cuchara amarilla:", error);
      alert("No se pudo guardar el PDF de la guía.");
    }
  };

  /** Vuelve al PDF incluido por defecto en la app. */
  const restablecerGuiaCuchara = async () => {
    try {
      await eliminarGuiaCuchara();
      setGuiaCuchara({
        personalizado: false,
        nombreArchivo: "Guía de porciones amarilla",
      });
    } catch (error) {
      console.error("No se pudo restablecer la guía:", error);
    }
  };

  const condicionesClinicaTexto = (): string[] => [
    ...clinica.antecedentesClinicos.condiciones,
    clinica.antecedentesClinicos.otras,
    ...clinica.situacionClinica.situaciones,
    clinica.situacionClinica.otras,
  ];

  const datosCalculoDe = (p: PlanNutricionalData) =>
    resolverDatosClinicosCalculo(
      p.datosPaciente,
      p.datosAntropometricos,
      paciente ?? undefined,
      antropometria ?? undefined
    );

  const configEnergiaDe = (p: PlanNutricionalData): ConfigEnergiaPlan => {
    const datos = datosCalculoDe(p);
    return {
      ...defaultConfigEnergia(datos.paciente, datos.antropometria),
      ...(p.pagina2.configEnergia || {}),
    };
  };

  const registrarEnergia = (
    cfg: ConfigEnergiaPlan,
    calc: ReturnType<typeof calcularEnergiaObjetivo>,
    prescrita: number
  ): ConfigEnergiaPlan => ({
    ...registrarResultadoEnergia(cfg, calc),
    energiaEditadaManual:
      prescrita > 0 && calc.energiaCalculada > 0 && prescrita !== calc.energiaCalculada,
  });

  /** §3–§5: propuesta de ingesta habitual a partir del recordatorio 24 h de la anamnesis. */
  const estimarIngestaAnamnesis = (): number => {
    const rec = anamnesis?.recordatorio24h;
    if (!Array.isArray(rec) || rec.length === 0) return 0;
    return Math.round(energiaEstimada(consumoPorGrupos(rec), rec));
  };

  /** Rellena la ingesta habitual (cuando está en 0) con la estimación de la anamnesis. */
  const completarIngestaDesdeAnamnesis = (p: PlanNutricionalData): PlanNutricionalData => {
    const rec = anamnesis?.recordatorio24h;
    const resumen = Array.isArray(rec) && rec.length > 0 ? calcularIngestaHabitual(rec) : undefined;
    const est = resumen?.kcal || estimarIngestaAnamnesis();
    const cfg = p.pagina2.configEnergia;
    const completarKcal = !!cfg && est > 0 && !(Number(cfg.ingestaHabitualKcal) > 0);
    const guardarResumen = !!resumen && !p.pagina2.ingestaHabitual;
    if (!completarKcal && !guardarResumen) return p;

    let nuevo = cfg;
    if (completarKcal && cfg) {
      nuevo = { ...cfg, ingestaHabitualKcal: est };
      const datos = datosCalculoDe(p);
      const calc = calcularEnergiaObjetivo(nuevo, datos.paciente, datos.antropometria);
      nuevo = registrarEnergia(nuevo, calc, p.pagina2.macronutrientes.energia);
    }
    return {
      ...p,
      pagina2: {
        ...p.pagina2,
        configEnergia: nuevo,
        ingestaHabitual: p.pagina2.ingestaHabitual || resumen,
      },
    };
  };

  /**
   * El snapshot clínico del plan se escribe al crearlo; si faltaba un dato entonces
   * (edad, sexo, peso, talla, IMC) el cálculo queda en 0 para siempre. Completa los
   * campos vacíos con los datos vivos y recalcula la auditoría si el cálculo previo falló.
   */
  const sincronizarDatosClinicos = (p: PlanNutricionalData): PlanNutricionalData => {
    const dp = { ...p.datosPaciente };
    const da = { ...p.datosAntropometricos };
    const edadValida = (v: unknown) => parseInt(String(v ?? "").trim(), 10) > 0;
    let cambios = false;
    if (!edadValida(dp.edad) && edadValida(paciente?.edad)) {
      dp.edad = String(paciente?.edad ?? "");
      cambios = true;
    }
    const sexoVigente = String(paciente?.sexo ?? "").trim();
    if (sexoVigente && String(dp.sexo ?? "").trim().toLowerCase() !== sexoVigente.toLowerCase()) {
      dp.sexo = sexoVigente;
      cambios = true;
    }
    if (!String(dp.nombre ?? "").trim() && paciente?.nombre) {
      dp.nombre = paciente.nombre;
      cambios = true;
    }
    if (!(Number(da.peso) > 0) && Number(antropometria?.peso) > 0) {
      da.peso = Number(antropometria.peso);
      cambios = true;
    }
    if (!(Number(da.talla) > 0) && Number(antropometria?.talla) > 0) {
      da.talla = Number(antropometria.talla);
      cambios = true;
    }
    if (!(Number(da.imc) > 0) && Number(antropometria?.imc) > 0) {
      da.imc = Number(antropometria.imc);
      cambios = true;
    }
    // Concordancia con Antropometría: los campos de composición corporal se
    // refrescan con el registro vigente para que el plan nunca muestre
    // números discordantes (pedido por la clienta).
    const refrescar = (campo: keyof typeof da, valor: unknown) => {
      const v = Number(valor);
      if (Number.isFinite(v) && v > 0 && Number(da[campo]) !== v) {
        (da as any)[campo] = v;
        cambios = true;
      }
    };
    refrescar("cintura", antropometria?.cintura);
    refrescar("grasaCorporal", antropometria?.grasaCorporal);
    refrescar("masaMagra", antropometria?.masaMagra);
    refrescar("ffmi", antropometria?.ffmi);
    const responsableGuardado = String(localStorage.getItem("profesionalResponsable") || "").trim();
    const profesionalResponsable = String(p.profesionalResponsable || responsableGuardado).trim();
    const cambiaResponsable = !p.profesionalResponsable && !!profesionalResponsable;
    if (!cambios && !cambiaResponsable) return p;

    let cfg = p.pagina2.configEnergia;
    if (cfg && cambios) {
      const datos = resolverDatosClinicosCalculo(dp, da, paciente ?? undefined, antropometria ?? undefined);
      const calc = calcularEnergiaObjetivo(cfg, datos.paciente, datos.antropometria);
      cfg = registrarEnergia(cfg, calc, p.pagina2.macronutrientes.energia);
    }
    return {
      ...p,
      datosPaciente: dp,
      datosAntropometricos: da,
      profesionalResponsable: profesionalResponsable || p.profesionalResponsable,
      pagina2: { ...p.pagina2, configEnergia: cfg },
    };
  };

  const actualizarConfigEnergia = <K extends keyof ConfigEnergiaPlan>(
    campo: K,
    valor: ConfigEnergiaPlan[K]
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const cfg: ConfigEnergiaPlan = {
        ...configEnergiaDe(prev),
        [campo]: valor,
      };
      const datos = datosCalculoDe(prev);
      const calc = calcularEnergiaObjetivo(
        cfg,
        datos.paciente,
        datos.antropometria,
        condicionesClinicaTexto()
      );
      Object.assign(cfg, registrarEnergia(cfg, calc, prev.pagina2.macronutrientes.energia));
      return { ...prev, pagina2: { ...prev.pagina2, configEnergia: cfg } };
    });
  };

  const aplicarCalculoEnergia = () => {
    if (!plan) return;
    const cfg = configEnergiaDe(plan);
    const datos = datosCalculoDe(plan);
    const calc = calcularEnergiaObjetivo(
      cfg,
      datos.paciente,
      datos.antropometria,
      condicionesClinicaTexto()
    );
    if (calc.energiaCalculada <= 0) {
      window.alert(
        calc.advertencias[0] ||
          "No se puede calcular la energía con la configuración actual (faltan datos o el método no tiene valor)."
      );
      return;
    }
    if (
      calc.advertencias.length > 0 &&
      !window.confirm(
        `Advertencias:\n- ${calc.advertencias.join("\n- ")}\n\n¿Aplicar ${calc.energiaCalculada} Kcal de todos modos?`
      )
    ) {
      return;
    }
    setPlan((prev) => {
      if (!prev) return prev;
      const macros = prev.pagina2.macronutrientes;
      const energia = calc.energiaCalculada;
      const p = macros.pctProteinas ?? 25;
      const c = macros.pctCarbohidratos ?? 50;
      const l = macros.pctLipidos ?? 25;
      const datosActuales = datosCalculoDe(prev);
      const gramos = calcularGramosMacronutrientes(
        energia,
        { proteinas: p, carbohidratos: c, lipidos: l },
        datosActuales.antropometria.peso,
        macros.proteinaModo || "porcentaje",
        Number(macros.proteinaObjetivoGKg) || 0
      );
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            energia,
            pctProteinas: p,
            pctCarbohidratos: c,
            pctLipidos: l,
            proteinas: gramos.proteinas,
            carbohidratos: gramos.carbohidratos,
            lipidos: gramos.lipidos,
            proteinaModo: macros.proteinaModo || "porcentaje",
            proteinaObjetivoGKg: Number(macros.proteinaObjetivoGKg) || 0,
          },
          configEnergia: registrarEnergia(cfg, calc, energia),
        },
      };
    });
  };

  const calcularMacronutrientesPlan = () => {
    if (!plan) return;
    const cfgE = configEnergiaDe(plan);
    const datos = datosCalculoDe(plan);
    const calcE = calcularEnergiaObjetivo(
      cfgE,
      datos.paciente,
      datos.antropometria,
      condicionesClinicaTexto()
    );
    const macrosActuales = plan.pagina2.macronutrientes;
    const energiaParaPrescribir = Number(macrosActuales.energia) || calcE.energiaCalculada;
    if (!(energiaParaPrescribir > 0)) return;
    const porcentajes = {
      proteinas: Number(macrosActuales.pctProteinas) || 25,
      carbohidratos: Number(macrosActuales.pctCarbohidratos) || 50,
      lipidos: Number(macrosActuales.pctLipidos) || 25,
    };
    const gramos = calcularGramosMacronutrientes(
      energiaParaPrescribir,
      porcentajes,
      datos.antropometria.peso,
      macrosActuales.proteinaModo || "porcentaje",
      Number(macrosActuales.proteinaObjetivoGKg) || 0
    );
    setPlan((prev) => prev ? {
      ...prev,
      pagina2: {
        ...prev.pagina2,
        macronutrientes: {
          ...prev.pagina2.macronutrientes,
          energia: energiaParaPrescribir,
          pctProteinas: porcentajes.proteinas,
          pctCarbohidratos: porcentajes.carbohidratos,
          pctLipidos: porcentajes.lipidos,
          ...gramos,
        },
      },
    } : prev);
  };

  const sugerirTextoPrescripcionPlan = () => {
    if (!plan || !(Number(plan.pagina2.macronutrientes.energia) > 0)) return;
    const cfgE = configEnergiaDe(plan);
    const datos = datosCalculoDe(plan);
    const calcE = calcularEnergiaObjetivo(
      cfgE,
      datos.paciente,
      datos.antropometria,
      condicionesClinicaTexto()
    );
    const texto = sugerirPrescripcion(plan.pagina2.macronutrientes, {
      paciente: datos.paciente,
      antropometria: datos.antropometria,
      comidasDia: comidasOrden.filter((c) =>
        Object.values(plan.distribucion[c] || {}).some((v) => Number(v) > 0)
      ).length,
      get: calcE.get,
      rangoNormoPct: cfgE.rangoNormoPct,
      regimen: plan.pagina2.regimen || regimenPorDefecto(),
    });
    if (!texto) return;
    setPlan((prev) => prev ? {
      ...prev,
      pagina2: {
        ...prev.pagina2,
        prescripcionDietetica: texto,
      },
    } : prev);
    prescAnteriorRef.current = texto;
  };

  const isDirty = modoEdicion && !!plan;
  const confirm = useUnsavedChanges(
    isDirty,
    "Cambios sin guardar",
    "Tienes un plan nutricional sin guardar. Si sales ahora, perderás los cambios."
  );

  useEffect(() => {
    if (!paciente || !id) return;

    // Cargar datos clínicos y objetivos desde historiasClinicas
    let pcPaciente: any = null;
    try {
      const rawHistorias = localStorage.getItem("historiasClinicas");
      if (rawHistorias) {
        const historias = JSON.parse(rawHistorias);
        pcPaciente = Array.isArray(historias)
          ? historias.find((p: any) => String(p.id) === String(id)) || null
          : null;
      }
    } catch { pcPaciente = null; }

    const cliCargada = normalizarClinicaDesdeHistoria(pcPaciente);
    setClinica(cliCargada);
    setAppAntecedentes(pcPaciente?.app || {});
    const medicamentosTexto = (pc: any): string => {
      const partes: string[] = [];
      if (pc?.medicamentos) partes.push(pc.medicamentos);
      (pc?.medicamentosRegistro || []).forEach((m: any) => {
        if (m?.principioActivo) partes.push(m.principioActivo);
      });
      return partes.join(", ");
    };
    setMedicamentosPaciente(medicamentosTexto(pcPaciente));
    setAmbitoPaciente(
      Array.isArray(pcPaciente?.ambitoAtencion) ? pcPaciente.ambitoAtencion : [],
    );
    setPoblacionPaciente(
      Array.isArray(pcPaciente?.poblacionObjetivo)
        ? pcPaciente.poblacionObjetivo
        : [],
    );
    setRutinaPaciente(pcPaciente?.rutinaDiaria || {});
    // Migra selecciones antiguas (claves integradas) a los ids del almacén.
    const seleccionCruda: string[] = Array.isArray(pcPaciente?.fichasPatologias)
      ? pcPaciente.fichasPatologias
      : [];
    const seleccionMigrada = seleccionCruda.map((id) =>
      id.startsWith("custom:")
        ? id
        : FICHAS_PATOLOGIAS.some((f) => f.clave === id)
          ? `custom:seed_${id}`
          : id,
    );
    setFichasSeleccionadas(seleccionMigrada);
    if (
      seleccionMigrada.length !== seleccionCruda.length ||
      seleccionMigrada.some((id, i) => id !== seleccionCruda[i])
    ) {
      // Persistir la migración para que el PDF use los mismos ids.
      try {
        const raw = localStorage.getItem("historiasClinicas");
        if (raw) {
          const historias = JSON.parse(raw);
          if (Array.isArray(historias)) {
            const idx = historias.findIndex(
              (p: any) => String(p.id) === String(id),
            );
            if (idx >= 0) {
              historias[idx] = {
                ...historias[idx],
                fichasPatologias: seleccionMigrada,
              };
              const serializado = JSON.stringify(historias);
              localStorage.setItem("historiasClinicas", serializado);
              if (esTauri) {
                void escribirClave("historiasClinicas", serializado).catch(
                  () => undefined,
                );
              }
            }
          }
        }
      } catch {
        /* ignore */
      }
    }
    if (pcPaciente) {
      setObjetivosPlan(Array.isArray(pcPaciente.objetivos) ? pcPaciente.objetivos : []);
      setProximaConsultaPlan(pcPaciente.proximaConsulta || "");
      setCucharaAmarilla(!!pcPaciente.cucharaAmarilla);
      setMaterialEntregado(
        Array.isArray((pcPaciente as any).materialEntregado)
          ? (pcPaciente as any).materialEntregado
          : []
      );
    }
    const contextoClinico = {
      condiciones: cliCargada.antecedentesClinicos.condiciones,
      situaciones: cliCargada.situacionClinica.situaciones,
      valoraciones: cliCargada.situacionClinica.valoraciones,
      bioquimicos: cliCargada.parametrosBioquimicos,
      evaluarProtVisceral: cliCargada.evaluarProtVisceral,
    };

    const fechaFiltro = fechaFiltroRef.current;
    const historialPlanes = obtenerHistorialPlanes(id);
    setPlanesHistorial(historialPlanes);
    let ultimo = modoNuevoPlan
      ? undefined
      : planIdFiltro
      ? historialPlanes.find((p) => String(p.id) === String(planIdFiltro))
      : obtenerUltimoPlan(id);
    let planEncontradoPorFecha = false;
    if (!modoNuevoPlan && !planIdFiltro && fechaFiltro) {
      const raw = localStorage.getItem(STORAGE_KEY(id));
      if (raw) {
        const planes = JSON.parse(raw);
        if (Array.isArray(planes)) {
          ultimo = planes.find((p: any) => {
            try { return new Date(p.fecha).toLocaleDateString("sv-SE") === fechaFiltro; } catch { return false; }
          });
          planEncontradoPorFecha = !!ultimo;
        }
      }
      if (!planEncontradoPorFecha) {
        setPlan(null);
        setModoEdicion(false);
        return;
      }
    }
    if (!modoNuevoPlan && planIdFiltro && !ultimo) {
      setPlan(null);
      setModoEdicion(false);
      return;
    }
    if (ultimo) {
      let planCargado: PlanNutricionalData = JSON.parse(JSON.stringify(ultimo));
      if (!planCargado.pagina4) {
        planCargado.pagina4 = pagina4PorDefecto();
      }
      const antBase = antropometria || {
        peso: 0,
        talla: 0,
        imc: 0,
        cintura: 0,
        clasificacionIMC: "",
        grasaCorporal: 0,
        masaMagra: 0,
        ffmi: 0,
      };
      planCargado = migrarPagina2(planCargado, paciente, antBase);
      planCargado = sincronizarDatosClinicos(planCargado);
      planCargado = completarPagina2SiVacio(planCargado, paciente, antBase, contextoClinico);
      planCargado = completarIngestaDesdeAnamnesis(planCargado);
      if (!planCargado.pagina5) {
        planCargado.pagina5 = pagina5PorDefecto();
      }
      planBaseRef.current = JSON.parse(JSON.stringify(planCargado));
      setPlan(planCargado);
      setModoEdicion(false);
      esPrimeraCreacion.current = false;
    } else {
      esPrimeraCreacion.current = true;
      const ant = antropometria || {
        peso: 0, talla: 0, imc: 0, clasificacionIMC: "",
        cintura: 0, grasaCorporal: 0, masaMagra: 0, ffmi: 0,
      };
      const planNuevo = crearPlanVacio(paciente.id, paciente.nombre, paciente.edad, paciente.sexo);
      planNuevo.datosAntropometricos = { ...ant };
      planNuevo.profesionalResponsable = String(localStorage.getItem("profesionalResponsable") || "").trim();
      planNuevo.porciones = planNuevo.porciones.map((p) => ({ ...p, cantidad: 0 }));
      const pagina2Nuevo = pagina2PorDefecto(paciente, ant, [], contextoClinico);
      planNuevo.pagina2 = {
        ...pagina2Nuevo,
        objetivos: [],
        diagnosticoIntegrado: antropometria?.diagnosticoAntropometrico || "",
        metaProximaSesion: antropometria?.metas || "",
        prescripcionDietetica: "",
        macronutrientes: {
          ...pagina2Nuevo.macronutrientes,
          energia: 0,
          proteinas: 0,
          carbohidratos: 0,
          lipidos: 0,
          pctProteinas: 0,
          pctCarbohidratos: 0,
          pctLipidos: 0,
        },
      };
      planNuevo.pagina4 = { puntos: [], variabilidad: "" };
      const creado = completarIngestaDesdeAnamnesis(planNuevo);
      planBaseRef.current = JSON.parse(JSON.stringify(creado));
      setPlan(creado);
      setModoEdicion(true);
    }

    // Cargar cierre de consulta desde registrosAntropometria
    if (id) {
      try {
        const raw = localStorage.getItem("registrosAntropometria");
        if (raw) {
          const registros = JSON.parse(raw);
          const delPaciente = Array.isArray(registros)
            ? registros.filter((r: any) => String(r.pacienteId) === String(id))
                .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
            : [];
          if (delPaciente.length > 0) {
            setResumenConsultaPlan(delPaciente[0].resumenConsulta || "");
          }
        }
      } catch { /* ignore */ }
    }
    // Helpers dependen de los mismos datos clínicos listados aquí; no añadirlos como deps
    // porque se recrean en cada render y volverían a cargar/reemplazar el plan continuamente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente, antropometria, anamnesis, id, modoNuevoPlan, planIdFiltro]);

  const handleGuardar = async () => {
    if (!plan || !id) return;
    const profesional =
      String(plan.profesionalResponsable || localStorage.getItem("profesionalResponsable") || "").trim() ||
      "No registrado";


    const cfgEnergia = configEnergiaDe(plan);
    const regimen = { ...regimenPorDefecto(), ...(plan.pagina2.regimen || {}) };
    const datosEnergia = datosCalculoDe(plan);
    const resultadoEnergia = calcularEnergiaObjetivo(
      cfgEnergia,
      datosEnergia.paciente,
      datosEnergia.antropometria,
      condicionesClinicaTexto()
    );
    const clasificacionFinal = clasificarPrescripcion(plan.pagina2.macronutrientes, {
      paciente: datosEnergia.paciente,
      antropometria: datosEnergia.antropometria,
      get: resultadoEnergia.get,
      rangoNormoPct: cfgEnergia.rangoNormoPct,
    });
    const alertasGuardar = [
      ...resultadoEnergia.advertencias,
      ...validarMacros(plan.pagina2.macronutrientes, cfgEnergia.toleranciaKcalPct, {
        pesoActual: datosEnergia.antropometria.peso,
      }),
      ...(!Array.isArray(regimen.fuentesProteicas) || regimen.fuentesProteicas.length === 0
        ? ["No se seleccionaron fuentes de proteína de alto valor biológico para el régimen."]
        : []),
      ...(!regimen.incluirMufa && !regimen.incluirPufa
        ? ["No se seleccionó MUFA ni PUFA para el régimen."]
        : []),
    ];
    if (
      alertasGuardar.length > 0 &&
      !window.confirm(
        `Revisión clínica antes de guardar:\n- ${alertasGuardar.join("\n- ")}\n\n¿Guardar el plan de todos modos?`
      )
    ) {
      return;
    }

    const raw = localStorage.getItem(STORAGE_KEY(id));
    const historial: PlanNutricionalData[] = raw ? JSON.parse(raw) : [];
    const indexExistente = historial.findIndex((p) => p.id === plan.id);
    const anterior = indexExistente >= 0 ? historial[indexExistente] : null;
    const horaActual = new Date().toTimeString().slice(0, 8);
    const fechaElegida = fechaPlan ? new Date(`${fechaPlan}T${horaActual}`) : null;
    const fechaGuardado = fechaElegida && !isNaN(fechaElegida.getTime())
      ? fechaElegida.toISOString()
      : new Date().toISOString();
    const planGuardar: PlanNutricionalData = {
      ...plan,
      fecha: fechaGuardado,
      profesionalResponsable: profesional,
      pagina2: { ...plan.pagina2, regimen },
    };
    const cambios: string[] = [];
    if (!anterior) cambios.push("Creación del plan");
    else {
      if (anterior.pagina2.configEnergia?.metodo !== cfgEnergia.metodo) cambios.push("Método energético");
      if (JSON.stringify(anterior.pagina2.configEnergia) !== JSON.stringify(plan.pagina2.configEnergia)) cambios.push("Configuración/cálculo energético");
      if (JSON.stringify(anterior.pagina2.macronutrientes) !== JSON.stringify(plan.pagina2.macronutrientes)) cambios.push("Macronutrientes prescritos");
      if (JSON.stringify(anterior.pagina2.regimen) !== JSON.stringify(regimen)) cambios.push("Características del régimen");
      if (anterior.pagina2.prescripcionDietetica !== plan.pagina2.prescripcionDietetica) cambios.push("Texto de prescripción");
      if (anterior.profesionalResponsable !== profesional) cambios.push("Profesional responsable");
    }
    const eventoAuditoria = {
      fecha: fechaGuardado,
      usuario: profesional,
      cambios: cambios.length ? cambios : ["Guardado sin cambios en energía, macros o régimen"],
      metodo: cfgEnergia.metodo,
      formula: resultadoEnergia.descripcion,
      tmbCalculada: resultadoEnergia.tmb,
      getEstimado: resultadoEnergia.get,
      pesoCalculoKg: resultadoEnergia.pesoCalculoKg,
      energiaCalculada: resultadoEnergia.energiaCalculada,
      energiaPrescrita: plan.pagina2.macronutrientes.energia,
      macronutrientes: { ...plan.pagina2.macronutrientes },
      clasificaciones: clasificacionFinal,
      regimen: { ...regimen, fuentesProteicas: Array.isArray(regimen.fuentesProteicas) ? [...regimen.fuentesProteicas] : [] },
    };
    planGuardar.auditoria = [...(plan.auditoria || []), eventoAuditoria];
    if (profesional !== "No registrado") {
      localStorage.setItem("profesionalResponsable", profesional);
    }
    planBaseRef.current = JSON.parse(JSON.stringify(planGuardar));

    if (indexExistente >= 0) {
      historial[indexExistente] = planGuardar;
    } else {
      historial.push(planGuardar);
    }

    if (esTauri) {
      try {
        await escribirClave(STORAGE_KEY(id), JSON.stringify(historial));
      } catch (e) {
        alert("No se pudo guardar el plan en disco.");
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEY(id), JSON.stringify(historial));
      } catch (e) {
        // localStorage lleno: se ignora porque el disco es la fuente de verdad
      }
    } else {
      try {
        localStorage.setItem(STORAGE_KEY(id), JSON.stringify(historial));
      } catch (e) {
        alert("No se pudo guardar: almacenamiento del navegador lleno. Exporta o respalda los planes.");
        return;
      }
    }
    setPlanesHistorial(
      [...historial].sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
    );
    setPlan(planGuardar);

    // Si se vino de "Crear nuevo y vincular" en Consultas, asociar el plan nuevo.
    if (indexExistente < 0) {
      const vp = (location.state as any)?.vinculoPendiente;
      if (vp?.consultaId) {
        vincularRegistroCreado(
          id,
          String(vp.consultaId),
          "plan",
          planGuardar.id,
          planGuardar.fecha
        );
      }
    }

    // Guardar objetivos y próxima consulta en historiasClinicas
    try {
      const historiasRaw = localStorage.getItem("historiasClinicas");
      if (historiasRaw) {
        const historias = JSON.parse(historiasRaw);
        const idx = Array.isArray(historias)
          ? historias.findIndex((p: any) => String(p.id) === String(id))
          : -1;
        if (idx >= 0) {
          historias[idx] = {
            ...historias[idx],
            objetivos: objetivosPlan,
            proximaConsulta: proximaConsultaPlan,
            cucharaAmarilla,
            materialEntregado,
            parametrosBioquimicos: clinica.parametrosBioquimicos,
            evaluarProtVisceral: clinica.evaluarProtVisceral,
            objetivoHbA1c: clinica.objetivoHbA1c,
          };
          localStorage.setItem("historiasClinicas", JSON.stringify(historias));
        }
      }
    } catch { /* ignore */ }

    // Guardar cierre de consulta en registrosAntropometria
    try {
      const registrosRaw = localStorage.getItem("registrosAntropometria");
      if (registrosRaw) {
        const registros = JSON.parse(registrosRaw);
        const pacRegistros = Array.isArray(registros)
          ? registros.filter((r: any) => String(r.pacienteId) === String(id))
              .sort((a: any, b: any) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime())
          : [];
        if (pacRegistros.length > 0) {
          const idx = registros.indexOf(pacRegistros[0]);
          registros[idx] = { ...registros[idx], resumenConsulta: resumenConsultaPlan };
        } else if (resumenConsultaPlan) {
          registros.push({ id: Date.now().toString(), pacienteId: id, fecha: new Date().toISOString(), resumenConsulta: resumenConsultaPlan });
        }
        localStorage.setItem("registrosAntropometria", JSON.stringify(registros));
      } else if (resumenConsultaPlan) {
        localStorage.setItem("registrosAntropometria", JSON.stringify([{ id: Date.now().toString(), pacienteId: id, fecha: new Date().toISOString(), resumenConsulta: resumenConsultaPlan }]));
      }
    } catch { /* ignore */ }

    setGuardadoExito(true);
    setTimeout(() => setGuardadoExito(false), 3000);
    window.scrollTo({ top: 0, behavior: "smooth" });
    setModoEdicion(false);
    setModoNuevoPlan(false);
    setFechaPlanVista(null);
    esPrimeraCreacion.current = false;
    confirm.skipOnce();
  };

  const iniciarEdicion = () => {
    setModoEdicion(true);
  };

  const cancelarEdicion = () => {
    if (!id) return;
    setModoNuevoPlan(false);
    const base = planBaseRef.current;
    if (base) {
      setPlan(JSON.parse(JSON.stringify(base)));
      setModoEdicion(false);
      return;
    }
    const ultimo = obtenerUltimoPlan(id);
    if (ultimo) {
      setPlan(sincronizarDatosClinicos(JSON.parse(JSON.stringify(ultimo))));
      setModoEdicion(false);
    }
  };

  const abrirPlanHistorico = (planHistorico: PlanNutricionalData, esAnterior = true) => {
    setModoNuevoPlan(false);
    const antBase = antropometria || {
      peso: 0,
      talla: 0,
      imc: 0,
      cintura: 0,
      clasificacionIMC: "",
      grasaCorporal: 0,
      masaMagra: 0,
      ffmi: 0,
    };
    let copia = JSON.parse(JSON.stringify(planHistorico)) as PlanNutricionalData;
    if (!copia.pagina2) {
      copia.pagina2 = pagina2PorDefecto(paciente, antBase, []);
    }
    copia = migrarPagina2(copia, paciente, antBase);
    copia = sincronizarDatosClinicos(copia);
    copia = completarPagina2SiVacio(copia, paciente, antBase);
    if (!copia.pagina4) copia.pagina4 = pagina4PorDefecto();
    if (!copia.pagina5) copia.pagina5 = pagina5PorDefecto();
    planBaseRef.current = copia;
    setPlan(copia);
    setModoEdicion(false);
    setFechaPlanVista(esAnterior ? copia.fecha || null : null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const abrirPlanActual = () => {
    const actual = planesHistorial[0];
    if (actual) abrirPlanHistorico(actual, false);
  };

  const setCampoParametro = (index: number, campo: keyof ParametroBioquimico, valor: string) => {
    setClinica((prev) => {
      const params = [...prev.parametrosBioquimicos];
      if (params[index]) params[index] = { ...params[index], [campo]: valor };
      return { ...prev, parametrosBioquimicos: params };
    });
  };

  const setUnidadPorDefecto = (index: number, id: string) => {
    setClinica((prev) => {
      const params = [...prev.parametrosBioquimicos];
      if (!params[index]) return prev;
      const base = PARAMETROS_BIOQUIMICOS_BASE.find((b) => b.clave === id);
      const marcador = MARCADORES_PROTEICOS_VISCERALES.find((m) => m.clave === id);
      const unidad =
        base?.unidadDefecto ||
        marcador?.unidad ||
        (id === PCR_DEF.clave ? PCR_DEF.unidad : params[index].unidad);
      params[index] = { ...params[index], id, unidad };
      return { ...prev, parametrosBioquimicos: params };
    });
  };

  const agregarParametro = () => {
    setClinica((prev) => ({
      ...prev,
      parametrosBioquimicos: [
        ...prev.parametrosBioquimicos,
        { id: "", valor: "", unidad: "", fecha: "" },
      ],
    }));
  };

  const eliminarParametro = (index: number) => {
    setClinica((prev) => ({
      ...prev,
      parametrosBioquimicos: prev.parametrosBioquimicos.filter((_, i) => i !== index),
    }));
  };

  const setParametroPorClave = (clave: string, campo: "valor" | "unidad" | "fecha", valor: string) => {
    setClinica((prev) => {
      const params = [...prev.parametrosBioquimicos];
      const i = params.findIndex((p) => p.id === clave);
      if (i >= 0) {
        params[i] = { ...params[i], [campo]: valor };
      } else {
        const base = PARAMETROS_BIOQUIMICOS_BASE.find((b) => b.clave === clave);
        const marcador = MARCADORES_PROTEICOS_VISCERALES.find((m) => m.clave === clave);
        const unidadBase =
          base?.unidadDefecto ||
          marcador?.unidad ||
          (clave === PCR_DEF.clave ? PCR_DEF.unidad : "");
        params.push({
          id: clave,
          valor: campo === "valor" ? valor : "",
          unidad: unidadBase,
          fecha: campo === "fecha" ? valor : "",
        });
      }
      return { ...prev, parametrosBioquimicos: params };
    });
  };


  const setEvaluarProtVisceral = (valor: boolean) => {
    setClinica((prev) => ({ ...prev, evaluarProtVisceral: valor }));
  };

  const setObjetivoHbA1c = (valor: string) => {
    setClinica((prev) => ({ ...prev, objetivoHbA1c: valor }));
  };


  const imprimirPlan = async () => {
    if (!id || !plan) return;
    setGenerandoPDF(true);
    try {
      await generarPlanNutricional(id, plan);
    } finally {
      setGenerandoPDF(false);
    }
  };

  const actualizarPorcion = (index: number, campo: keyof PorcionGrupo, valor: any) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevas = [...prev.porciones];
      nuevas[index] = { ...nuevas[index], [campo]: valor };
      return { ...prev, porciones: nuevas };
    });
  };

  const actualizarObjetivo = (index: number, campo: "titulo" | "ejemplo", valor: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevos = [...prev.pagina2.objetivos];
      nuevos[index] = { ...nuevos[index], [campo]: valor };
      return { ...prev, pagina2: { ...prev.pagina2, objetivos: nuevos } };
    });
  };

  const agregarObjetivo = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          objetivos: [...prev.pagina2.objetivos, { titulo: "", ejemplo: "" }],
        },
      };
    });
  };

  const eliminarObjetivo = (index: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          objetivos: prev.pagina2.objetivos.filter((_, i) => i !== index),
        },
      };
    });
  };

  const aplicarSugerenciaObjetivos = () => {
    if (!plan) return;
    const existentes = plan.pagina2.objetivos;
    const count = existentes.length;
    const sugeridos = sugerirObjetivos(paciente, plan.datosAntropometricos, count);
    const merged = count > 0
      ? existentes.map((obj, i) => obj.titulo ? obj : sugeridos[i] || { titulo: "", ejemplo: "" })
      : sugeridos;
    setPlan({ ...plan, pagina2: { ...plan.pagina2, objetivos: merged } });
  };

  const aplicarSugerenciaRequerimientos = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      const contexto = {
        condiciones: clinica.antecedentesClinicos.condiciones,
        situaciones: clinica.situacionClinica.situaciones,
        valoraciones: clinica.situacionClinica.valoraciones,
        bioquimicos: clinica.parametrosBioquimicos,
        evaluarProtVisceral: clinica.evaluarProtVisceral,
      };
      const datos = datosCalculoDe(prev);
      const porDefecto = pagina2PorDefecto(
        { ...paciente, ...datos.paciente },
        datos.antropometria,
        prev.pagina2.objetivos,
        contexto
      );
      // Respeta el método/peso de cálculo elegidos (§3–§5) al re-sugerir.
      const cfg =
        prev.pagina2.configEnergia ||
        porDefecto.configEnergia ||
        defaultConfigEnergia(datos.paciente, datos.antropometria);
      const macrosBase = calcularMacronutrientes(datos.paciente, datos.antropometria, cfg);
      const calc = calcularEnergiaObjetivo(
        cfg,
        datos.paciente,
        datos.antropometria,
        condicionesClinicaTexto()
      );
      const modoProteina = prev.pagina2.macronutrientes.proteinaModo || "porcentaje";
      const objetivoGKg = Number(prev.pagina2.macronutrientes.proteinaObjetivoGKg) || 0;
      const porcentajes = {
        proteinas: prev.pagina2.macronutrientes.pctProteinas ?? macrosBase.pctProteinas ?? 25,
        carbohidratos: prev.pagina2.macronutrientes.pctCarbohidratos ?? macrosBase.pctCarbohidratos ?? 50,
        lipidos: prev.pagina2.macronutrientes.pctLipidos ?? macrosBase.pctLipidos ?? 25,
      };
      const gramos = calcularGramosMacronutrientes(
        macrosBase.energia,
        porcentajes,
        datos.antropometria.peso,
        modoProteina,
        objetivoGKg
      );
      const macros = {
        ...macrosBase,
        ...porcentajes,
        pctProteinas: porcentajes.proteinas,
        pctCarbohidratos: porcentajes.carbohidratos,
        pctLipidos: porcentajes.lipidos,
        ...gramos,
        proteinaModo: modoProteina,
        proteinaObjetivoGKg: objetivoGKg,
      };
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          diagnosticoIntegrado: porDefecto.diagnosticoIntegrado,
          odin: porDefecto.odin,
          metaProximaSesion: porDefecto.metaProximaSesion,
          macronutrientes: macros,
          configEnergia: registrarEnergia(cfg, calc, macros.energia),
        },
      };
    });
  };

  const actualizarPagina2Campo = (
    campo: "diagnosticoIntegrado" | "odin" | "metaProximaSesion" | "prescripcionDietetica",
    valor: string
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina2: { ...prev.pagina2, [campo]: valor },
      };
    });
  };

  const actualizarMacro = (
    campo: "energia" | "proteinas" | "carbohidratos" | "lipidos",
    valor: number
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const macrosPrev = prev.pagina2.macronutrientes;
      const macrosActualizados = { ...macrosPrev, [campo]: valor };
      if (campo === "energia" && valor <= 0) {
        Object.assign(macrosActualizados, {
          proteinas: 0,
          carbohidratos: 0,
          lipidos: 0,
          pctProteinas: 0,
          pctCarbohidratos: 0,
          pctLipidos: 0,
        });
      }
      if (campo === "energia" && valor > 0) {
        const datos = datosCalculoDe(prev);
        Object.assign(
          macrosActualizados,
          calcularGramosMacronutrientes(
            valor,
            {
              proteinas: macrosPrev.pctProteinas ?? 25,
              carbohidratos: macrosPrev.pctCarbohidratos ?? 50,
              lipidos: macrosPrev.pctLipidos ?? 25,
            },
            datos.antropometria.peso,
            macrosPrev.proteinaModo || "porcentaje",
            Number(macrosPrev.proteinaObjetivoGKg) || 0
          )
        );
      }
      let configEnergia = prev.pagina2.configEnergia;
      if (campo === "energia" && configEnergia) {
        // Auditoría §10: kcal prescritas manuales ≠ kcal calculadas.
        configEnergia = {
          ...configEnergia,
          energiaEditadaManual:
            configEnergia.energiaCalculada > 0 &&
            valor !== configEnergia.energiaCalculada,
        };
      }
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          configEnergia,
          macronutrientes: macrosActualizados,
        },
      };
    });
  };

  // Factor por kg bajo cada requerimiento (kcal/kg o g/kg): editarlo
  // recalcula el valor prescrito (factor × peso) e integra el cálculo de macros.
  const aplicarFactorMacro = (
    campo: "energia" | "proteinas" | "carbohidratos" | "lipidos",
    factor: number
  ) => {
    if (!plan) return;
    const peso = Number(datosCalculoDe(plan).antropometria.peso) || 0;
    if (!(peso > 0) || !(factor >= 0)) return;
    const valor =
      campo === "energia"
        ? Math.round(factor * peso)
        : Math.round(factor * peso * 10) / 10;
    actualizarMacro(campo, valor);
  };

  // Requerimiento de agua — método factorial (factor ml/kg × peso).
  const actualizarAguaMl = (ml: number) => {
    setPlan((prev) =>
      prev
        ? {
            ...prev,
            pagina2: {
              ...prev.pagina2,
              requerimientoAguaMl: Math.max(0, Math.round(ml)),
            },
          }
        : prev
    );
  };

  const aplicarFactorAgua = (factorMlKg: number) => {
    if (!plan) return;
    const peso = Number(datosCalculoDe(plan).antropometria.peso) || 0;
    if (!(peso > 0) || !(factorMlKg >= 0)) return;
    actualizarAguaMl(factorMlKg * peso);
  };

  const actualizarRegimen = <K extends keyof RegimenPlan>(campo: K, valor: RegimenPlan[K]) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const regimen = { ...regimenPorDefecto(), ...(prev.pagina2.regimen || {}), [campo]: valor };
      return { ...prev, pagina2: { ...prev.pagina2, regimen } };
    });
  };

  const actualizarModoProteina = (modo: ModoProteina) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const macros = prev.pagina2.macronutrientes;
      const peso = datosCalculoDe(prev).antropometria.peso;
      const objetivoGKg =
        Number(macros.proteinaObjetivoGKg) > 0
          ? Number(macros.proteinaObjetivoGKg)
          : peso > 0
          ? (Number(macros.proteinas) || 0) / peso
          : 0;
      const gramos = calcularGramosMacronutrientes(
        macros.energia,
        {
          proteinas: macros.pctProteinas ?? 25,
          carbohidratos: macros.pctCarbohidratos ?? 50,
          lipidos: macros.pctLipidos ?? 25,
        },
        peso,
        modo,
        objetivoGKg
      );
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...macros,
            ...gramos,
            proteinaModo: modo,
            proteinaObjetivoGKg: objetivoGKg,
          },
        },
      };
    });
  };

  const actualizarObjetivoProteinaGKg = (objetivoGKg: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const macros = prev.pagina2.macronutrientes;
      const peso = datosCalculoDe(prev).antropometria.peso;
      const gramos = calcularGramosMacronutrientes(
        macros.energia,
        {
          proteinas: macros.pctProteinas ?? 25,
          carbohidratos: macros.pctCarbohidratos ?? 50,
          lipidos: macros.pctLipidos ?? 25,
        },
        peso,
        "gkg",
        objetivoGKg
      );
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...macros,
            ...gramos,
            proteinaModo: "gkg",
            proteinaObjetivoGKg: objetivoGKg,
          },
        },
      };
    });
  };

  const actualizarPorcentajeMacro = (
    campo: "pctProteinas" | "pctCarbohidratos" | "pctLipidos",
    valor: number
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const macros = prev.pagina2.macronutrientes;
      const energia = Number(macros.energia) || 0;
      const nuevo = Math.max(0, Math.min(100, valor));

      const pctProteinas = campo === "pctProteinas" ? nuevo : macros.pctProteinas ?? 25;
      const pctCarbohidratos = campo === "pctCarbohidratos" ? nuevo : macros.pctCarbohidratos ?? 50;
      const pctLipidos = campo === "pctLipidos" ? nuevo : macros.pctLipidos ?? 25;

      const modoProteina = macros.proteinaModo || "porcentaje";
      const objetivoGKg = Number(macros.proteinaObjetivoGKg) || 0;
      const datos = datosCalculoDe(prev);
      const gramos = energia > 0
        ? calcularGramosMacronutrientes(
            energia,
            { proteinas: pctProteinas, carbohidratos: pctCarbohidratos, lipidos: pctLipidos },
            datos.antropometria.peso,
            modoProteina,
            objetivoGKg
          )
        : {};

      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...macros,
            pctProteinas,
            pctCarbohidratos,
            pctLipidos,
            ...gramos,
            proteinaModo: modoProteina,
            proteinaObjetivoGKg: objetivoGKg,
          },
        },
      };
    });
  };

  const actualizarDistribucion = (
    comida: Comida,
    grupo: GrupoDistribucion,
    valor: string
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const limpio = valor.trim();
      const distribucion = { ...prev.distribucion };
      const comidaMap = { ...distribucion[comida] };
      if (limpio === "") {
        delete comidaMap[grupo];
      } else {
        const parsed = parseValorDistribucion(limpio);
        if (parsed.tag) {
          comidaMap[grupo] = combinarValorDistribucion(parsed.cantidad, parsed.tag);
        } else {
          const num = parseFloat(parsed.cantidad);
          comidaMap[grupo] = Number.isNaN(num) ? limpio : num;
        }
      }
      distribucion[comida] = comidaMap;
      return { ...prev, distribucion };
    });
  };

  const actualizarEjemploMenu = (
    comida: Comida,
    campo: "composicion" | "ejemplo" | "hora",
    valor: string
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const ejemplos = { ...prev.ejemplosMenu };
      const actual = { ...ejemplos[comida], [campo]: valor };
      // Si se edita el ejemplo a mano, las tarjetas se rehacen desde el texto
      // para que no se desincronicen.
      if (campo === "ejemplo") {
        actual.selecciones = seleccionesDesdeEjemplo(
          valor,
          slotsDeMenu(
            comida,
            prev.distribucion[comida] || {},
            paciente?.aversiones,
            paciente?.preferencias
          )
        );
      }
      ejemplos[comida] = actual;
      return { ...prev, ejemplosMenu: ejemplos };
    });
  };

  // ── Ejemplo de un día de alimentación: porciones seleccionables ────────────
  // Pedido de la nutricionista: una flechita por porción para elegir el
  // alimento (tipo de cereal…) y la cantidad ("4 cucharadas", "2 huevos").

  const aversionesMenu = paciente?.aversiones || "";
  const preferenciasMenu = paciente?.preferencias || "";

  /** Ranuras de un tiempo de comida: una fila por grupo de alimento. */
  const layoutDeComida = (comida: Comida): SlotMenu[] => {
    if (!plan) return [];
    return slotsDeMenu(
      comida,
      plan.distribucion[comida] || {},
      aversionesMenu,
      preferenciasMenu
    );
  };

  /** Porciones alineadas con las ranuras (guardadas o desde el texto). */
  const seleccionesDeComida = (comida: Comida): SeleccionMenu[] => {
    if (!plan) return [];
    const slots = layoutDeComida(comida);
    const guardadas = plan.ejemplosMenu[comida]?.selecciones;
    if (guardadas && guardadas.length > 0) {
      return slots.map((sl, i) => {
        const s = guardadas[i];
        return s && s.grupo === sl.grupo
          ? s
          : { grupo: sl.grupo, alimento: "", porcion: "" };
      });
    }
    return seleccionesDesdeEjemplo(
      plan.ejemplosMenu[comida]?.ejemplo || "",
      slots
    );
  };

  /** Escribe las porciones elegidas y regenera composición + ejemplo. */
  const guardarMenu = (comida: Comida, selecciones: SeleccionMenu[]) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const regenerado = regenerarMenuDesdeSlots(
        comida,
        prev.distribucion[comida] || {},
        selecciones,
        aversionesMenu
      );
      const ejemplos = { ...prev.ejemplosMenu };
      const actual = ejemplos[comida] || { composicion: "", ejemplo: "" };
      ejemplos[comida] = {
        ...actual,
        composicion: regenerado.composicion || actual.composicion,
        ejemplo: regenerado.ejemplo,
        selecciones,
      };
      return { ...prev, ejemplosMenu: ejemplos };
    });
  };

  const actualizarSeleccion = (
    comida: Comida,
    indice: number,
    campo: "alimento" | "porcion",
    valor: string
  ) => {
    const slots = layoutDeComida(comida);
    const actuales = seleccionesDeComida(comida);
    const nuevas = slots.map((sl, i) => {
      const s = actuales[i] || { grupo: sl.grupo, alimento: "", porcion: "" };
      if (i !== indice) return s;
      if (campo === "porcion") return { ...s, porcion: valor };
      const opcion = (sl.opciones || []).find((o) => o.nombre === valor);
      const tipica = opcion?.tipica || "";
      // La porción típica solo se completa si no fue editada a mano y el
      // alimento elegido aporta una cantidad.
      const intacta = !s.porcion || s.porcion === (s.tipica || "");
      return {
        ...s,
        grupo: sl.grupo,
        alimento: valor,
        tipica,
        porcion: intacta && tipica ? tipica : s.porcion,
      };
    });
    guardarMenu(comida, nuevas);
  };

  /** Rellena de una vez todas las porciones de un tiempo de comida. */
  const sugerirSlotsComida = (comida: Comida) => {
    const slots = layoutDeComida(comida);
    const usados = new Set<string>();
    const nuevas: SeleccionMenu[] = slots.map((sl) => {
      const libres = sl.opciones.filter((o) => !usados.has(o.texto));
      const pool = libres.length > 0 ? libres : sl.opciones;
      const elegida =
        pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null;
      if (elegida) usados.add(elegida.texto);
      return {
        grupo: sl.grupo,
        alimento: elegida?.nombre || "",
        porcion: elegida?.tipica || "",
        tipica: elegida?.tipica || "",
      };
    });
    guardarMenu(comida, nuevas);
  };

  /** Píldoras de la composición requerida de un tiempo de comida. */
  const porcionesDeComida = (
    comida: Comida
  ): { grupo: GrupoDistribucion; texto: string }[] => {
    if (!plan) return [];
    const dist = plan.distribucion[comida] || {};
    return gruposDistribucion
      .map((grupo) => {
        const texto = etiquetaPorcion(grupo, dist[grupo] as number | string | undefined);
        return texto ? { grupo, texto } : null;
      })
      .filter((c): c is { grupo: GrupoDistribucion; texto: string } => c !== null);
  };

  /** Tarjetas del menú generado: emoji + alimento + porción requerida. */
  const itemsDeEjemplo = (
    comida: Comida
  ): { grupo: GrupoDistribucion; texto: string; porcion: string; emoji: string }[] => {
    const slots = layoutDeComida(comida);
    return seleccionesDeComida(comida)
      .map((s, i) => {
        const texto = textoDeSeleccion(s);
        const slot = slots[i];
        return {
          grupo: s.grupo,
          texto,
          porcion: slot ? etiquetaPorcion(slot.grupo, slot.cantidad) : "",
          emoji: emojiDe(texto, s.grupo),
        };
      })
      .filter((it) => it.texto.trim() !== "");
  };

  /** Reconstruye composición + ejemplo a partir de lo ya seleccionado. */
  const regenerarMenu = (comida: Comida) => {
    guardarMenu(comida, seleccionesDeComida(comida));
  };

  /** Borra el ejemplo de la comida (alimento y cantidad de cada porción). */
  const limpiarMenu = (comida: Comida) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const ejemplos = { ...prev.ejemplosMenu };
      ejemplos[comida] = {
        ...ejemplos[comida],
        ejemplo: "",
        selecciones: [],
      };
      return { ...prev, ejemplosMenu: ejemplos };
    });
  };

  /** Agrega una fracción (½ ¼ ¾ ⅓) a la cantidad de una porción. */
  const agregarFraccion = (comida: Comida, indice: number, frac: string) => {
    const actuales = seleccionesDeComida(comida);
    const actual = actuales[indice];
    if (!actual) return;
    const texto = (actual.porcion || "").trim();
    if (texto.includes(frac)) return;
    actualizarSeleccion(comida, indice, "porcion", texto ? `${texto} ${frac}` : frac);
  };

  const actualizarPunto = (
    index: number,
    campo: keyof PuntoMejorar,
    valor: string
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevos = [...prev.pagina4.puntos];
      nuevos[index] = { ...nuevos[index], [campo]: valor };
      return { ...prev, pagina4: { ...prev.pagina4, puntos: nuevos } };
    });
  };

  const agregarPunto = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina4: {
          ...prev.pagina4,
          puntos: [...prev.pagina4.puntos, { titulo: "", descripcion: "" }],
        },
      };
    });
  };

  const eliminarPunto = (index: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina4: {
          ...prev.pagina4,
          puntos: prev.pagina4.puntos.filter((_, i) => i !== index),
        },
      };
    });
  };

  const actualizarObjetivoPagina5 = (
    index: number,
    campo: keyof ObjetivoPagina,
    valor: string
  ) => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevos = [...prev.pagina5.objetivos];
      nuevos[index] = { ...nuevos[index], [campo]: valor };
      return { ...prev, pagina5: { ...prev.pagina5, objetivos: nuevos } };
    });
  };

  const agregarObjetivoPagina5 = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina5: {
          ...prev.pagina5,
          objetivos: [...prev.pagina5.objetivos, { titulo: "", descripcion: "" }],
        },
      };
    });
  };

  const eliminarObjetivoPagina5 = (index: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        pagina5: {
          ...prev.pagina5,
          objetivos: prev.pagina5.objetivos.filter((_, i) => i !== index),
        },
      };
    });
  };

  const actualizarVariabilidad = (valor: string) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return { ...prev, pagina4: { ...prev.pagina4, variabilidad: valor } };
    });
  };

  /** Todas las sugerencias aún no incorporadas al plan (anamnesis + síntomas). */
  const calcularSugerenciasDisponibles = (): PuntoMejorar[] => {
    if (!plan || !paciente) return [];
    const base = sugerirPuntosMejorar(paciente, anamnesis);
    const sint = sugerirPuntosSintomatologia(
      paciente.sintomatologia,
      paciente.app,
      paciente.escalaBristol
    ).map((p) => ({
      titulo: p.requierePersonalizacion
        ? `${p.titulo} (requiere personalización profesional)`
        : p.titulo,
      descripcion: `${p.descripcion} [Regla de seguridad: ${p.reglaSeguridad}]${
        p.sintomasOrigen.length
          ? ` (Síntomas origen: ${p.sintomasOrigen.join(", ")})`
          : ""
      }`,
    }));
    const todas = [...base.puntos, ...sint].filter(
      (s) => (s.titulo || "").trim() !== ""
    );
    const existentes = new Set(
      (plan.pagina4?.puntos || []).map((p) => (p.titulo || "").trim().toLowerCase())
    );
    const vistas = new Set<string>();
    return todas.filter((s) => {
      const k = s.titulo.trim().toLowerCase();
      if (existentes.has(k) || vistas.has(k)) return false;
      vistas.add(k);
      return true;
    });
  };

  const abrirSelectorSugerencias = () => {
    setSelSug([]);
    setListaSug(calcularSugerenciasDisponibles());
    setModalSug(true);
  };

  /** Agrega al plan solo las sugerencias marcadas (sin duplicados). */
  const agregarSeleccionadas = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevas = selSug
        .map((i) => listaSug[i])
        .filter((s): s is PuntoMejorar => !!s);
      if (nuevas.length === 0) return prev;
      const existentes = prev.pagina4.puntos.filter(
        (p) => (p.titulo || "").trim() !== ""
      );
      const usados = new Set(
        existentes.map((p) => p.titulo.trim().toLowerCase())
      );
      const agregadas = nuevas.filter(
        (s) => !usados.has(s.titulo.trim().toLowerCase())
      );
      if (agregadas.length === 0) return prev;
      return {
        ...prev,
        pagina4: { ...prev.pagina4, puntos: [...existentes, ...agregadas] },
      };
    });
    setModalSug(false);
    setSelSug([]);
    setListaSug([]);
  };

  /** Objetivos sugeridos desde hallazgos clínicos, síntomas y hábitos. */
  const abrirSelectorObjetivos = () => {
    const existentes = new Set(
      (plan.pagina5?.objetivos || []).map((o) =>
        (o.titulo || "").trim().toLowerCase()
      )
    );
    const sugeridos = sugerirObjetivosPagina5({
      paciente,
      anamnesis,
      clinica,
      metaProximaSesion: plan.pagina2?.metaProximaSesion,
    }).filter((o) => !existentes.has(o.titulo.trim().toLowerCase()));
    setSelObj([]);
    setListaObj(sugeridos);
    setModalObj(true);
  };

  /** Agrega al plan solo los objetivos marcados (sin duplicar por título). */
  const agregarObjetivosSeleccionados = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      const nuevos = selObj
        .map((i) => listaObj[i])
        .filter((o): o is ObjetivoPagina => !!o);
      if (nuevos.length === 0) return prev;
      const actuales = prev.pagina5.objetivos;
      const usados = new Set(
        actuales.map((o) => (o.titulo || "").trim().toLowerCase())
      );
      const agregados = nuevos.filter(
        (o) => !usados.has(o.titulo.trim().toLowerCase())
      );
      if (agregados.length === 0) return prev;
      return {
        ...prev,
        pagina5: { ...prev.pagina5, objetivos: [...actuales, ...agregados] },
      };
    });
    setModalObj(false);
    setSelObj([]);
    setListaObj([]);
  };

  const aplicarSugerencias = () => {
    setPlan((prev) => {
      if (!prev || !paciente) return prev;
      const sugerencias = sugerirPuntosMejorar(paciente, anamnesis);

      // Puntos derivados de la sintomatología (PDF §2): son borradores con
      // regla de seguridad; la nutricionista aprueba antes de incorporarlos.
      const puntosSintoma = sugerirPuntosSintomatologia(
        paciente.sintomatologia,
        paciente.app,
        paciente.escalaBristol
      ).map((p) => ({
        titulo: p.requierePersonalizacion
          ? `${p.titulo} (requiere personalización profesional)`
          : p.titulo,
        descripcion: `${p.descripcion} [Regla de seguridad: ${p.reglaSeguridad}]${
          p.sintomasOrigen.length
            ? ` (Síntomas origen: ${p.sintomasOrigen.join(", ")})`
            : ""
        }`,
      }));

      const sugerenciasTotales = [...sugerencias.puntos, ...puntosSintoma];
      const existentes = prev.pagina4.puntos.filter(
        (p) => (p.titulo || "").trim() !== ""
      );
      const usados = new Set(
        existentes.map((p) => (p.titulo || "").trim().toLowerCase())
      );
      const disponibles = sugerenciasTotales.filter(
        (s) =>
          (s.titulo || "").trim() !== "" &&
          !usados.has(s.titulo.trim().toLowerCase())
      );
      // Primera vez: agrega 6. Después: agrega 1 por clic hasta agotar.
      const cantidad = existentes.length === 0 ? 6 : 1;
      const nuevas = disponibles.slice(0, cantidad);
      const merged = [...existentes, ...nuevas];
      return {
        ...prev,
        pagina4: {
          puntos: merged.length > 0 ? merged : [{ titulo: "", descripcion: "" }],
          variabilidad: sugerencias.variabilidad || prev.pagina4.variabilidad,
        },
      };
    });
  };

  const alternarFicha = async (clave: string, activa: boolean) => {
    const nuevas = activa
      ? [...fichasSeleccionadas.filter((c) => c !== clave), clave]
      : fichasSeleccionadas.filter((c) => c !== clave);
    setFichasSeleccionadas(nuevas);
    setPlan((prev) => (prev ? { ...prev, fichasPatologias: nuevas } : prev));

    // Persistir la selección en la historia clínica del paciente para que
    // aplique a cualquier plan que se cree o edite.
    try {
      const raw = localStorage.getItem("historiasClinicas");
      if (!raw || !id) return;
      const historias = JSON.parse(raw);
      if (!Array.isArray(historias)) return;
      const idx = historias.findIndex((p: any) => String(p.id) === String(id));
      if (idx < 0) return;
      historias[idx] = { ...historias[idx], fichasPatologias: nuevas };
      const serializado = JSON.stringify(historias);
      if (esTauri) {
        try {
          await escribirClave("historiasClinicas", serializado);
        } catch {
          /* se tolera el fallo de disco; localStorage queda como respaldo */
        }
      }
      try {
        localStorage.setItem("historiasClinicas", serializado);
      } catch {
        /* localStorage lleno: el disco ya tiene la versión actualizada */
      }
    } catch {
      /* ignore */
    }
  };

  /** Alterna el registro de material educativo ENTREGADO (con fecha) y lo
   *  persiste de inmediato en la historia clínica, como fichasPatologias. */
  const alternarEntregado = async (idFicha: string, etiqueta: string) => {
    const ya = materialEntregado.some((m) => m.id === idFicha);
    const nuevas = ya
      ? materialEntregado.filter((m) => m.id !== idFicha)
      : [
          ...materialEntregado,
          {
            id: idFicha,
            etiqueta,
            fecha: new Date().toISOString().split("T")[0],
          },
        ];
    setMaterialEntregado(nuevas);

    try {
      const raw = localStorage.getItem("historiasClinicas");
      if (!raw || !id) return;
      const historias = JSON.parse(raw);
      if (!Array.isArray(historias)) return;
      const idx = historias.findIndex((p: any) => String(p.id) === String(id));
      if (idx < 0) return;
      historias[idx] = { ...historias[idx], materialEntregado: nuevas };
      const serializado = JSON.stringify(historias);
      if (esTauri) {
        try {
          await escribirClave("historiasClinicas", serializado);
        } catch {
          /* se tolera el fallo de disco; localStorage queda como respaldo */
        }
      }
      try {
        localStorage.setItem("historiasClinicas", serializado);
      } catch {
        /* localStorage lleno: el disco ya tiene la versión actualizada */
      }
    } catch {
      /* ignore */
    }
  };

  const aplicarSugerenciaDistribucion = () => {    if (!plan) return;
    const sugerida = sugerirDistribucion(plan.porciones);

    // Sin porciones cargadas no hay nada que repartir: se avisa en vez de
    // dejar el botón como si no hiciera nada.
    const sinDatos = comidasOrden.every((comida) =>
      gruposDistribucion.every((grupo) => {
        const v = sugerida[comida]?.[grupo];
        return v === undefined || v === null || v === "";
      }),
    );
    if (sinDatos) {
      alert(
        "No hay nada que repartir: completa primero el apartado «Porciones por grupo» (por ejemplo Leche y derivados BAJO en grasa) y vuelve a pulsar Sugerir distribución.",
      );
      return;
    }

    // Si la distribución está completa, solo sobreescribe con confirmación
    // (los cambios de matriz no llegarían a planes ya llenos).
    const completa = comidasOrden.every((comida) =>
      gruposDistribucion.every((grupo) => {
        const actual = plan.distribucion[comida]?.[grupo];
        return actual !== undefined && actual !== null && actual !== "";
      })
    );
    if (
      completa &&
      !window.confirm(
        "La distribución por tiempo de comida ya está completa. ¿Reemplazarla con la sugerencia?"
      )
    ) {
      return;
    }
    if (completa) {
      setPlan({ ...plan, distribucion: sugerida });
      return;
    }

    setPlan((prev) => {
      if (!prev) return prev;
      const distribucion = { ...prev.distribucion };
      comidasOrden.forEach((comida) => {
        gruposDistribucion.forEach((grupo) => {
          const actual = distribucion[comida]?.[grupo];
          if (!actual || actual === "") {
            const sugerido = sugerida[comida]?.[grupo];
            if (sugerido !== undefined && sugerido !== "") {
              if (!distribucion[comida]) distribucion[comida] = {};
              (distribucion[comida] as any)[grupo] = sugerido;
            }
          }
        });
      });
      return { ...prev, distribucion };
    });
  };

  const aplicarSugerenciaPorciones = () => {
    if (!plan) return;
    const sugeridas = sugerirPorciones(paciente, plan.datosAntropometricos, plan.pagina2.macronutrientes);
    setPlan({ ...plan, porciones: sugeridas });
  };

  const aplicarSugerenciaEjemplosMenu = () => {
    setPlan((prev) => {
      if (!prev) return prev;

      // Horas tomadas de la Rutina Diaria de la historia clínica.
      const horasRutina: Partial<Record<string, string>> = {};
      if (rutinaPaciente?.horaDesayuno) {
        horasRutina.desayuno = rutinaPaciente.horaDesayuno;
      }
      if (rutinaPaciente?.horaMerienda) {
        horasRutina.meriendaAM = rutinaPaciente.horaMerienda;
        horasRutina.meriendaPM = rutinaPaciente.horaMerienda;
      }
      if (rutinaPaciente?.horaAlmuerzo) {
        horasRutina.almuerzo = rutinaPaciente.horaAlmuerzo;
      }
      if (rutinaPaciente?.horaCena) {
        horasRutina.cena = rutinaPaciente.horaCena;
      }

      const sugeridos = sugerirEjemplosMenu(
        prev.distribucion,
        paciente?.aversiones,
        paciente?.preferencias,
        prev.porciones,
        horasRutina as any
      );

      const ejemplosMenu = { ...prev.ejemplosMenu };
      comidasOrden.forEach((comida) => {
        const actual = ejemplosMenu[comida] || {
          composicion: "",
          ejemplo: "",
          hora: "",
        };
        const sugerido = sugeridos[comida];
        if (sugerido) {
          actual.composicion = sugerido.composicion || "";
          actual.ejemplo = sugerido.ejemplo || "";
          actual.hora = sugerido.hora || actual.hora;
          // Congela las selecciones a partir del texto sugerido, para que las
          // flechitas ya muestren los alimentos elegidos.
          actual.selecciones = seleccionesDesdeEjemplo(
            actual.ejemplo,
            slotsDeMenu(
              comida,
              prev.distribucion[comida] || {},
              paciente?.aversiones,
              paciente?.preferencias
            )
          );
        }
        ejemplosMenu[comida] = actual;
      });
      return { ...prev, ejemplosMenu };
    });
  };

  if (loading) {
    return (
      <div className="flex w-full items-center justify-center p-10">
        <div className="text-lg font-semibold text-gray-600">Cargando...</div>
      </div>
    );
  }

  if (error || !paciente || !plan) {
    return (
      <div className="flex w-full flex-col gap-5 p-5">
        <div className="rounded-xl bg-red-50 p-6 text-red-700">
          <h3 className="text-lg font-bold">Error</h3>
          <p>{error || "No se pudo cargar el plan nutricional."}</p>
        </div>
      </div>
    );
  }


  const puedeEvaluarProteico = debeEvaluarEstadoProteico(
    clinica.antecedentesClinicos.condiciones,
    clinica.situacionClinica.situaciones
  );
  const interpretacionProteica = interpretarBioquimicosProteicos(
    clinica.parametrosBioquimicos.filter((p2) => esMarcadorProteico(p2.id)),
    {
      condiciones: clinica.antecedentesClinicos.condiciones,
      situaciones: clinica.situacionClinica.situaciones,
      valoraciones: clinica.situacionClinica.valoraciones,
    }
  );

  const gruposActivos = gruposActivados(clinica.antecedentesClinicos.condiciones);
  const interpretacionGeneral = interpretarParametros(clinica.parametrosBioquimicos);
  const interpretacionHbA1c = interpretarHbA1cParaDiabetico(
    clinica.parametrosBioquimicos.find((x) => x.id === "hba1c")?.valor || "",
    clinica.objetivoHbA1c
  );
  const comparacion = calcularComparacion(
    anamnesis?.recordatorio24h ?? [],
    plan
  );
  return (
    <div className="flex w-full flex-col gap-5 pl-2 md:pl-4 lg:pl-6 pr-4 md:pr-6 py-5">
      {/* Título Principal */}
      <div className="text-center mb-4">
        <h1 className="text-2xl md:text-3xl font-bold text-brand-700 uppercase tracking-wide">
          Plan Nutricional
        </h1>
        <p className="text-sm text-gray-500 mt-1">Camila Espinoza - Nutrición y Dietética</p>
        <div className="w-24 h-1 bg-brand-500 mx-auto mt-3 rounded-full"></div>
      </div>

      {fechaPlanVista && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 text-base text-brand-700">
          <p>
            <span className="font-bold">Plan anterior:</span>{" "}
            {new Date(fechaPlanVista).toLocaleString("es-ES", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
            . Estás consultando un plan anterior.
          </p>
          <button
            type="button"
            onClick={abrirPlanActual}
            className="rounded-lg border border-brand-300 px-3 py-1 text-sm font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            Ver plan actual
          </button>
        </div>
      )}

      <div className="mb-4 flex flex-col items-start justify-between gap-3 md:flex-row md:items-center">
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
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-navy-700">
                {paciente.nombre}
              </h2>
            </div>
            <p className="text-sm text-gray-500">
              {edadTexto(paciente.fechaNacimiento, paciente.edad)} · {paciente.sexo}
            </p>
          </div>
        </div>
        {!modoEdicion && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setModoNuevoPlan(true);
                setModoEdicion(true);
                setFechaPlanVista(null);
              }}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-brand-600"
            >
              <MdAdd className="h-4 w-4" /> Nuevo Plan
            </button>
            <button
              onClick={imprimirPlan}
              disabled={generandoPDF}
              className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-red-600 disabled:opacity-70"
            >
              <MdPictureAsPdf className="h-4 w-4" /> Plan Nutricional
              {generandoPDF && (
                <span className="ml-1 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
            </button>
            <button
              onClick={iniciarEdicion}
              className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-amber-600"
            >
              <MdEdit className="h-4 w-4" /> Editar Plan
            </button>
          </div>
        )}
      </div>

      {!antropometria && (
        <div className="flex items-start gap-3 rounded-xl bg-orange-50 p-4 text-orange-700">
          <MdWarning className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">No hay registro antropométrico</p>
            <p className="text-sm">
              Puedes crear el plan, pero el resumen antropométrico usará valores por defecto.
            </p>
          </div>
        </div>
      )}

      {guardadoExito && (
        <div className="rounded-xl bg-green-50 p-4 text-green-700">
          Plan nutricional guardado correctamente.
        </div>
      )}

      {/* Main grid layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Última antropometría (snapshot del plan) */}
          <Card extra="p-6">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-2 text-lg font-bold text-navy-700">
                  <MdRestaurantMenu className="text-green-500" /> Antropometría del plan
                </h4>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/paciente/antropometria/${id}`, { state: { volverA: location.pathname } })}
                  className="rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 transition hover:bg-brand-100"
                >
                  Ver registros
                </button>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-gray-400">
                Datos usados para los cálculos de este plan. Las mediciones nuevas y las referencias se gestionan en Antropometría.
              </p>
              <div className="space-y-3">
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">Peso</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.peso || "--"} kg</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">Talla</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.talla || "--"} cm</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">IMC</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.imc || "--"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">Clasificación IMC</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.clasificacionIMC || "--"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">Cintura</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.cintura || "--"} cm</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">% Grasa</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.grasaCorporal || "--"}%</span>
                </div>
                <div className="flex justify-between border-b border-gray-100 pb-2">
                  <span className="text-sm text-gray-500">Masa magra</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.masaMagra || "--"} kg</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-sm text-gray-500">FFMI</span>
                  <span className="text-sm font-bold text-navy-700">{plan.datosAntropometricos.ffmi || "--"}</span>
                </div>
              </div>
            </Card>


          {/* Alimentación actual */}
          {!esPrimeraCreacion.current && (() => {
            const recordatorio = anamnesis?.recordatorio24h;
            if (!recordatorio || !Array.isArray(recordatorio) || recordatorio.length === 0) return null;
            const consumo = consumoPorGrupos(recordatorio);
            // Etiquetas tomadas de la fuente canónica `GRUPOS` (data/alimentos)
            // y del mismo listado que usa la comparación, para que los grupos
            // sean idénticos en todo el programa (incluye Bebidas).
            const gruposPlaneacion = GRUPOS_COMPARACION.map((key) => ({
              key: key as string,
              label: GRUPOS[key],
            }));
            const hayDatos = gruposPlaneacion.some((g) => (consumo[g.key] || 0) > 0);
            if (!hayDatos) return null;
            return (
              <Card extra="p-6">
                <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                  <MdRestaurantMenu className="text-brand-500" /> Alimentación actual
                </h4>
                <div className="space-y-3">
                  {gruposPlaneacion.map((g) => {
                    const cant = Math.round((consumo[g.key] || 0) * 2) / 2;
                    return (
                      <div key={g.key} className="flex justify-between border-b border-gray-100 pb-2">
                        <span className="text-sm text-gray-500">{g.label}</span>
                        <span className="text-sm font-bold text-navy-700">
                          {cant > 0 ? `${cant} porciones/día` : "No reportado"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })()}

      {/* Fichas educativas */}
      {(() => {
        const fichas: FichaDisponible[] = fichasCustom.filter((f) => {
          if (f.tipo === "medicamento") {
            return (
              !!f.medicamento &&
              pacienteTomaMedicamento(medicamentosPaciente, f.medicamento)
            );
          }
          if (f.tipo === "ambito") {
            // Ficha asociada al ámbito de atención del paciente.
            return !!f.ambito && ambitoPaciente.includes(f.ambito);
          }
          if (f.tipo === "poblacion") {
            // Ficha asociada al tipo de paciente (población) del paciente
            // (la edad la calcula la historia clínica sola). Las fichas
            // integradas por población pueden cubrir varias poblaciones a la
            // vez (p. ej. pediatría: bebé, niño y adolescente), así que se
            // consulta el catálogo además del valor guardado (S9.5).
            const def = FICHAS_POBLACIONES.find(
              (d) =>
                f.id === `seed_${d.clave}` ||
                f.id === `custom:seed_${d.clave}` ||
                f.id === d.clave,
            );
            const poblaciones = def?.poblaciones?.length
              ? def.poblaciones
              : [f.poblacion || ""];
            return poblaciones.some((p) => !!p && poblacionPaciente.includes(p));
          }
          return !!f.appKey && appAntecedentes[f.appKey] === true;
        });
        // Fichas que la app NO sugiere para este paciente: se listan aparte
        // para que se puedan agregar igualmente (pedido por la nutricionista).
        const otrasFichas = fichasCustom.filter(
          (f) => !fichas.some((s) => s.id === f.id)
        );
        if (fichas.length === 0 && otrasFichas.length === 0 && !guiaCuchara) {
          return null;
        }
        const seleccionadas = fichasSeleccionadas;
        return (
          <Card extra="p-6">
            <h4 className="mb-3 flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdRestaurantMenu className="text-brand-500" /> Fichas
            </h4>
            <p className="mb-3 text-xs text-gray-500">
              Marca las fichas que quieras adjuntar al final del plan nutricional.
            </p>
            <div className="space-y-2">
              {fichas.map((ficha) => {
                const activa = seleccionadas.includes(ficha.id);
                const entrega = materialEntregado.find(
                  (m) => m.id === ficha.id
                );
                return (
                  <div
                    key={ficha.id}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2"
                  >
                    <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={activa}
                        onChange={(e) => {
                          void alternarFicha(ficha.id, e.target.checked);
                        }}
                        className="h-4 w-4"
                      />
                      <span className="truncate text-sm font-medium text-navy-700">
                        Agregar ficha de {ficha.etiqueta}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => void alternarEntregado(ficha.id, ficha.etiqueta)}
                      title="Registrar que esta ficha fue entregada al paciente"
                      className={
                        entrega
                          ? "flex-shrink-0 rounded-lg bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-700 transition hover:bg-green-200"
                          : "flex-shrink-0 rounded-lg border border-dashed border-gray-300 px-2.5 py-1 text-[11px] font-bold text-gray-500 transition hover:border-green-400 hover:text-green-600"
                      }
                    >
                      {entrega ? `✓ Entregado ${entrega.fecha}` : "Entregado"}
                    </button>
                  </div>
                );
              })}
            </div>
            {otrasFichas.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
                  Otras fichas disponibles — también se pueden agregar
                </p>
                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {otrasFichas.map((ficha) => {
                    const activa = seleccionadas.includes(ficha.id);
                    const entrega = materialEntregado.find(
                      (m) => m.id === ficha.id
                    );
                    return (
                      <div
                        key={ficha.id}
                        className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2"
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                          <input
                            type="checkbox"
                            checked={activa}
                            onChange={(e) => {
                              void alternarFicha(ficha.id, e.target.checked);
                            }}
                            className="h-4 w-4"
                          />
                          <span className="truncate text-sm font-medium text-navy-700">
                            Agregar ficha de {ficha.etiqueta}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            void alternarEntregado(ficha.id, ficha.etiqueta)
                          }
                          title="Registrar que esta ficha fue entregada al paciente"
                          className={
                            entrega
                              ? "flex-shrink-0 rounded-lg bg-green-100 px-2.5 py-1 text-[11px] font-bold text-green-700 transition hover:bg-green-200"
                              : "flex-shrink-0 rounded-lg border border-dashed border-gray-300 px-2.5 py-1 text-[11px] font-bold text-gray-500 transition hover:border-green-400 hover:text-green-600"
                          }
                        >
                          {entrega ? `✓ Entregado ${entrega.fecha}` : "Entregado"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cuchara amarilla: el PDF que se anexa al plan con el check de
                "Se entregó la cuchara amarilla" en Próxima Consulta. */}
            <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-navy-700 dark:text-white">
                    🥄 Cuchara amarilla — Guía de porciones
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {guiaCuchara
                      ? guiaCuchara.personalizado
                        ? `PDF propio: ${guiaCuchara.nombreArchivo}`
                        : "PDF incluido por defecto en la app"
                      : "Cargando…"}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="flex cursor-pointer items-center gap-1 rounded-lg bg-brand-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-brand-600">
                    📎 {guiaCuchara?.personalizado ? "Cambiar PDF" : "Subir PDF"}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        void cambiarGuiaCuchara(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {guiaCuchara?.personalizado && (
                    <button
                      type="button"
                      onClick={() => void restablecerGuiaCuchara()}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 transition hover:border-gray-300 dark:border-white/10 dark:bg-navy-900 dark:text-gray-300"
                    >
                      Restablecer
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-2 text-[11px] text-gray-400">
                Se anexa al final del plan cuando marcas «Se entregó la cuchara
                amarilla» en Próxima Consulta.
              </p>
            </div>
          </Card>
        );
      })()}

      {/* Selector múltiple de sugerencias (elegir varias a la vez) */}
      <Modal
        isOpen={modalSug}
        onClose={() => setModalSug(false)}
        title="Elegir sugerencias de puntos a mejorar"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalSug(false)}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={agregarSeleccionadas}
              disabled={selSug.length === 0}
              className="rounded-xl bg-brand-500 px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Agregar seleccionadas ({selSug.length})
            </button>
          </>
        }
      >
        {listaSug.length === 0 ? (
          <p className="text-sm text-gray-500">
            No hay sugerencias pendientes: todas las disponibles ya están en el
            plan.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">
              Marca las sugerencias que quieras incorporar al plan — puedes
              seleccionar varias a la vez.
            </p>
            {listaSug.map((s, i) => {
              const activa = selSug.includes(i);
              return (
                <label
                  key={i}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    activa
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                      : "border-gray-200 hover:border-brand-300 dark:border-white/10"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={activa}
                    onChange={() =>
                      setSelSug((prev) =>
                        activa ? prev.filter((x) => x !== i) : [...prev, i]
                      )
                    }
                    className="mt-0.5 h-4 w-4"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-navy-700 dark:text-white">
                      {s.titulo}
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                      {s.descripcion}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Selector múltiple de objetivos sugeridos (página 5) */}
      <Modal
        isOpen={modalObj}
        onClose={() => setModalObj(false)}
        title="Sugerir objetivos de la consulta"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setModalObj(false)}
              className="rounded-xl bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-200 dark:bg-navy-700 dark:text-white"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={agregarObjetivosSeleccionados}
              disabled={selObj.length === 0}
              className="rounded-xl bg-brand-500 px-5 py-2 text-sm font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Agregar seleccionados ({selObj.length})
            </button>
          </>
        }
      >
        {listaObj.length === 0 ? (
          <p className="text-sm text-gray-500">
            No hay objetivos pendientes: todos los sugeridos por tus hallazgos,
            síntomas y hábitos ya están en el plan.
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-gray-500">
              Objetivos derivados de la historia clínica, los síntomas y los
              hábitos del paciente. Marca los que quieras incorporar — solo se
              agregan, nunca reemplazan los objetivos escritos a mano.
            </p>
            {listaObj.map((o, i) => {
              const activa = selObj.includes(i);
              return (
                <label
                  key={i}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition ${
                    activa
                      ? "border-brand-500 bg-brand-50 dark:bg-brand-900/20"
                      : "border-gray-200 hover:border-brand-300 dark:border-white/10"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={activa}
                    onChange={() =>
                      setSelObj((prev) =>
                        activa ? prev.filter((x) => x !== i) : [...prev, i]
                      )
                    }
                    className="mt-0.5 h-4 w-4"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-navy-700 dark:text-white">
                      {o.titulo}
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
                      {o.descripcion}
                    </span>
                    {o.origen && (
                      <span className="mt-1 block text-[11px] font-semibold text-brand-600 dark:text-brand-400">
                        Origen: {o.origen}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </Modal>

      {!modoNuevoPlan && planesHistorial.length > 0 && (
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdCalendarToday className="text-brand-500" /> Historial de planes
              </h4>
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {planesHistorial.map((planHistorico) => (
                  <button
                    key={String(planHistorico.id)}
                    type="button"
                    onClick={() => abrirPlanHistorico(planHistorico)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      String(planHistorico.id) === String(plan?.id)
                        ? "border-brand-300 bg-brand-50 text-brand-700"
                        : "border-gray-200 bg-white text-gray-600 hover:border-brand-200 hover:bg-brand-50"
                    }`}
                  >
                    <span>
                      {new Date(planHistorico.fecha).toLocaleDateString("es-ES")} · {planHistorico.pagina2?.macronutrientes?.energia || "—"} Kcal
                    </span>
                    <span className="font-semibold">Ver</span>
                  </button>
                ))}
              </div>
            </Card>
          )}

      {/* Datos del último plan guardado, visibles siempre (aunque no se
          pulse "Nuevo Plan") — pedido de la nutricionista: kcal, macros y
          fichas del plan anterior mientras se prepara uno nuevo. */}
      {planesHistorial.length > 0 && (() => {
        const anterior = planesHistorial[0];
        const macros = anterior.pagina2?.macronutrientes;
        const clavesFichas = Array.isArray(anterior.fichasPatologias)
          ? anterior.fichasPatologias
          : [];
        const nombresFichas = clavesFichas.map((clave) => {
          const propia = fichasCustom.find((f) => f.id === clave);
          if (propia) return propia.etiqueta;
          const integrada = FICHAS_PATOLOGIAS.find((f) => f.clave === clave);
          return integrada ? integrada.etiqueta : clave;
        });
        const gramos = (v?: number) =>
          Number(v) > 0 ? `${Math.round(Number(v))} g` : "—";
        const porcentaje = (v?: number) =>
          Number(v) > 0 ? `${Math.round(Number(v))}%` : "—";
        const fechaAnterior = anterior.fecha
          ? new Date(anterior.fecha).toLocaleDateString("es-ES")
          : "—";
        return (
          <Card extra="p-6">
            <h4 className="mb-1 flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdCalendarToday className="text-brand-500" /> Último plan
              guardado
            </h4>
            <p className="mb-3 text-xs text-gray-500">
              Kcal, macros y fichas del plan más reciente, sin necesidad de
              abrirlo.
            </p>
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800">
              <p className="text-sm font-bold text-navy-700 dark:text-white">
                {fechaAnterior} ·{" "}
                {Number(macros?.energia) > 0
                  ? `${Math.round(Number(macros!.energia))} Kcal`
                  : "— Kcal"}
              </p>
              <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                Proteínas {gramos(macros?.proteinas)} ({porcentaje(macros?.pctProteinas)})
                {" · "}Carbohidratos {gramos(macros?.carbohidratos)} (
                {porcentaje(macros?.pctCarbohidratos)})
                {" · "}Lípidos {gramos(macros?.lipidos)} ({porcentaje(macros?.pctLipidos)})
              </p>
              {nombresFichas.length > 0 && (
                <div className="mt-2">
                  <p className="text-[11px] font-bold uppercase text-gray-500">
                    Fichas
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {nombresFichas.map((nombre) => (
                      <span
                        key={nombre}
                        className="rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-navy-700 dark:border-white/10 dark:bg-navy-700 dark:text-white"
                      >
                        {nombre}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {nombresFichas.length === 0 && (
                <p className="mt-2 text-[11px] text-gray-400">
                  Este plan no tiene fichas adjuntas.
                </p>
              )}
            </div>
          </Card>
        );
      })()}

        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">

      {/* Requerimiento calórico y macronutrientes */}
      {/* Diseño separado temporalmente desactivado; se mantienen los cálculos y validaciones del PDF. */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Requerimiento calórico y macronutrientes
          </h3>
          {modoEdicion && (
            <button
              type="button"
              onClick={calcularMacronutrientesPlan}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Calcular macronutrientes
            </button>
          )}
        </div>
        <div className="order-2">
        {/* TEMPORAL: título añadido por el rediseño oculto. */}
        {false && (
          <p className="mb-4 text-xs font-bold uppercase tracking-wide text-brand-600">
            2 · Prescripción final
          </p>
        )}
        {/* TEMPORAL: selector de proteína ocultado para volver a la vista anterior. */}
        {false && (() => {
          const macros = plan.pagina2.macronutrientes;
          const pesoActual = datosCalculoDe(plan).antropometria.peso;
          const modo = macros.proteinaModo || "porcentaje";
          const porGKg = (Number(macros.proteinas) || 0) / (pesoActual || 1);
          const porPct = macros.energia > 0
            ? macros.energia * (Number(macros.pctProteinas) || 0) / 100 / 4
            : 0;
          const discrepancia = modo === "gkg" && Math.abs(porGKg * pesoActual - porPct) > 0.5;
          return (
            <div className="mb-4 border-b border-gray-100 pb-4">
              {modoEdicion ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold text-gray-500">
                    Método para fijar proteína
                    <select
                      value={modo}
                      onChange={(e) => actualizarModoProteina(e.target.value as ModoProteina)}
                      className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                    >
                      <option value="porcentaje">Porcentaje del VCT</option>
                       <option value="gkg">Objetivo de proteína (g/kg de peso actual)</option>
                    </select>
                  </label>
                  {modo === "gkg" && (
                    <label className="text-xs font-semibold text-gray-500">
                      Objetivo de proteína (g/kg)
                      <div className="mt-1 flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step="0.1"
                          value={macros.proteinaObjetivoGKg || ""}
                          onChange={(e) => actualizarObjetivoProteinaGKg(parseFloat(e.target.value) || 0)}
                          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                        />
                        {/* TEMPORAL: explicación inline añadida por el rediseño oculto. */}
                      </div>
                    </label>
                  )}
                </div>
              ) : (
                <p className="text-xs text-gray-500">
                  Proteína: {modo === "gkg" ? `${macros.proteinaObjetivoGKg || 0} g/kg objetivo · ` : ""}
                  {(pesoActual > 0 ? porGKg.toFixed(2) : "—")} g/kg del peso actual
                </p>
              )}
              {/* TEMPORAL: fórmula visible añadida por el rediseño oculto. */}
              {modo === "gkg" && pesoActual > 0 && (
                <p className={`mt-2 text-xs ${discrepancia ? "font-semibold text-amber-700" : "text-gray-500"}`}>
                  Por g/kg: {Math.round((Number(macros.proteinaObjetivoGKg) || 0) * pesoActual * 10) / 10} g ·
                  por porcentaje: {Math.round(porPct * 10) / 10} g
                  {discrepancia ? " · discrepancia entre métodos; revisar antes de guardar" : ""}
                </p>
              )}
            </div>
          );
        })()}
        {(() => {
          const peso = Number(datosCalculoDe(plan).antropometria.peso) || 0;
          const macros = plan.pagina2.macronutrientes;
          const aguaMl =
            plan.pagina2.requerimientoAguaMl ??
            (peso > 0 ? Math.round(40 * peso) : 0);
          const factorAgua = peso > 0 ? Math.round((aguaMl / peso) * 100) / 100 : 0;
          const fmt = (v: number) => v.toLocaleString("es-ES", { maximumFractionDigits: 2 });
          return (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  { label: "Energía prescrita (Kcal)", campo: "energia" as const, pct: undefined, unidad: "kcal/kg" },
                  { label: "Proteínas (g)", campo: "proteinas" as const, pct: "pctProteinas" as const, unidad: "g/kg" },
                  { label: "Carbohidratos (g)", campo: "carbohidratos" as const, pct: "pctCarbohidratos" as const, unidad: "g/kg" },
                  { label: "Lípidos (g)", campo: "lipidos" as const, pct: "pctLipidos" as const, unidad: "g/kg" },
                ].map((m) => {
                  const valor = Number(macros[m.campo]) || 0;
                  const factor = peso > 0 && valor > 0 ? Math.round((valor / peso) * 100) / 100 : 0;
                  return (
                    <div key={m.campo}>
                      <p className="mb-1 text-sm text-gray-500">
                        {m.label}
                      </p>
                      {modoEdicion ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={plan.pagina2.macronutrientes[m.campo] || ""}
                            onChange={(e) => {
                              const raw = e.target.value.replace(/^0+(?=\d)/, "");
                              actualizarMacro(m.campo, parseFloat(raw) || 0);
                            }}
                            className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500"
                          />
                          {m.pct && (
                            <div className="flex items-center">
                              <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                value={(plan.pagina2.macronutrientes as any)[m.pct] || ""}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(/[^0-9]/g, "");
                                  actualizarPorcentajeMacro(m.pct!, parseInt(raw, 10) || 0);
                                }}
                                className="w-16 rounded-xl border border-gray-200 bg-white px-2 py-2.5 text-base text-center outline-none focus:border-brand-500"
                                title={m.campo === "proteinas" && plan.pagina2.macronutrientes.proteinaModo === "gkg"
                                  ? "Porcentaje de proteína de referencia para comparar con el objetivo g/kg"
                                  : "Porcentaje del VCT"}
                              />
                              <span className="ml-0.5 text-sm text-gray-400">%</span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-gray-200 p-3 text-sm font-semibold text-navy-700">
                          {plan.pagina2.macronutrientes[m.campo] || "—"}
                          {m.pct && (plan.pagina2.macronutrientes as any)[m.pct] != null
                            ? (() => {
                                const pctActual = m.campo === "proteinas" && macros.proteinaModo === "gkg" && (Number(macros.energia) || 0) > 0
                                  ? (Number(macros.proteinas) * 4 / Number(macros.energia)) * 100
                                  : Number((macros as any)[m.pct]);
                                return ` (${Math.round(pctActual * 10) / 10}%)`;
                              })()
                            : ""}
                        </p>
                      )}
                      {/* Factor por kg: se integra al cálculo (factor × peso = valor) */}
                      {peso > 0 && (valor > 0 || modoEdicion) &&
                        (modoEdicion ? (
                          <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              value={factor > 0 ? factor : ""}
                              placeholder="0.00"
                              onChange={(e) => aplicarFactorMacro(m.campo, parseFloat(e.target.value) || 0)}
                              className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs outline-none focus:border-brand-500"
                              title={`Editable: ${m.unidad} × peso recalcula este requerimiento`}
                            />
                            <span>
                              {m.unidad} ({peso} kg)
                            </span>
                          </div>
                        ) : (
                          <p className="mt-1 text-xs text-gray-400">
                            {fmt(factor)} {m.unidad} ({peso} kg)
                          </p>
                        ))}
                    </div>
                  );
                })}
              </div>

              {/* Requerimiento de agua — método factorial (factor ml/kg × peso) */}
              <div className="mt-5 border-t border-gray-100 pt-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-sm text-gray-500">Requerimiento de agua</p>
                    {modoEdicion ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="10"
                          min="0"
                          value={aguaMl || ""}
                          onChange={(e) => actualizarAguaMl(parseFloat(e.target.value) || 0)}
                          className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-base outline-none focus:border-brand-500"
                        />
                        <span className="text-sm text-gray-400">ml/día</span>
                      </div>
                    ) : (
                      <p className="rounded-xl border border-gray-200 p-3 text-sm font-semibold text-navy-700">
                        {aguaMl > 0 ? `${aguaMl} ml/día` : "—"}
                      </p>
                    )}
                    {peso > 0 &&
                      (modoEdicion ? (
                        <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={factorAgua || ""}
                            placeholder="0.0"
                            onChange={(e) => aplicarFactorAgua(parseFloat(e.target.value) || 0)}
                            className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs outline-none focus:border-brand-500"
                            title="Factor ml/kg (método factorial): factor × peso recalcula ml/día"
                          />
                          <span>ml/kg ({peso} kg)</span>
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-gray-400">
                          {fmt(factorAgua)} ml/kg ({peso} kg)
                        </p>
                      ))}
                  </div>
                  <div className="rounded-xl border border-teal-200 bg-teal-50 p-3 dark:border-teal-700 dark:bg-teal-900/10">
                    <p className="text-sm font-bold text-teal-700 dark:text-teal-300">Método factorial</p>
                    <p className="text-xs text-teal-600 dark:text-teal-400">En base al peso</p>
                    <p className="text-xs text-teal-600 dark:text-teal-400">
                      Se usó: {peso > 0 ? fmt(factorAgua) : "—"} ml/kg/día.
                    </p>
                  </div>
                </div>
              </div>
            </>
          );
        })()}
        {(() => {
          const macros = plan.pagina2.macronutrientes;
          if (!(macros.energia > 0)) return null;
          const cfg = configEnergiaDe(plan);
          const pesoActual = datosCalculoDe(plan).antropometria.peso;
          const avisos = validarMacros(macros, cfg.toleranciaKcalPct, { pesoActual });
          const macronutrientesCompletos = [
            macros.proteinas,
            macros.carbohidratos,
            macros.lipidos,
          ].every((valor) => Number(valor) > 0);
          if (!macronutrientesCompletos || avisos.length === 0) return null;
          return (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
              {avisos.map((aviso, i) => (
                <p key={i} className="text-xs text-amber-800">• {aviso}</p>
              ))}
            </div>
          );
        })()}
        {(() => {
          const cfg = configEnergiaDe(plan);
          const datos = datosCalculoDe(plan);
          const calc = calcularEnergiaObjetivo(
            cfg,
            datos.paciente,
            datos.antropometria,
            condicionesClinicaTexto()
          );
          const peso = Number(datos.antropometria.peso) || 0;
          const talla = Number(datos.antropometria.talla) || 0;
          const edad = Number(datos.paciente.edad) || 0;
          if (!(peso > 0 && talla > 0 && edad > 0)) return null;
          const formato = (valor: number) => valor.toLocaleString("en-US", { maximumFractionDigits: 1 });
          const sexo = String(datos.paciente.sexo || "").toLowerCase();
          const terminoSexo = sexo === "masculino" ? "+ 5" : "− 161";
          const detalleObjetivo = cfg.objetivoPeso === "aumentar" && Number(cfg.superavitPct) > 0
            ? ` · superávit ${formato(Number(cfg.superavitPct))}% = ${formato(calc.energiaCalculada)} Kcal.`
            : cfg.objetivoPeso === "reducir" && Number(cfg.deficitPct) > 0
            ? ` · déficit ${formato(Number(cfg.deficitPct))}% = ${formato(calc.energiaCalculada)} Kcal.`
            : ` · energía objetivo = ${formato(calc.energiaCalculada)} Kcal.`;
          const texto = cfg.metodo === "mifflin"
            ? `Fórmula Mifflin-St Jeor: TMB (Tasa Metabólica Basal) = 10 × peso(kg) + 6.25 × talla(cm) − 5 × edad(años) ${terminoSexo}. GET (Gasto Energético Total) = TMB × ${formato(Number(cfg.factorActividad) || 0)}. Datos: peso ${formato(peso)} kg, talla ${formato(talla)} cm, edad ${formato(edad)} años, sexo ${sexo || "no especificado"}. → TMB = ${formato(calc.tmb)} Kcal → GET = ${formato(calc.get)} Kcal${detalleObjetivo}`
            : `Método ${cfg.metodo}: datos de peso ${formato(peso)} kg, talla ${formato(talla)} cm y edad ${formato(edad)} años. → energía objetivo = ${formato(calc.energiaCalculada)} Kcal.`;
          return <p className="mt-3 text-[11px] italic leading-relaxed text-gray-400">{texto}</p>;
        })()}
        </div>
        {/* TEMPORAL: interfaz nueva del cálculo energético ocultada; se conserva la lógica interna. */}
        {false && (() => {
          const cfg = configEnergiaDe(plan);
          const datos = datosCalculoDe(plan);
          const calc = calcularEnergiaObjetivo(
            cfg,
            datos.paciente,
            datos.antropometria,
            condicionesClinicaTexto()
          );
          const imc = Number(datos.antropometria.imc) || 0;
          const ingestaEstimada = estimarIngestaAnamnesis();
          const ajustesIngesta = [0, 5, 10, 15, 20, -5, -10, -15, -20];
          const opcionesAjuste = ajustesIngesta.includes(cfg.ajusteIngestaPct)
            ? ajustesIngesta
            : [...ajustesIngesta, cfg.ajusteIngestaPct].sort((a, b) => a - b);

          const numInput = (
            label: string,
            campo: any,
            valor: number,
            opts: { step?: number; min?: number; sufijo?: string } = {}
          ) => (
            <div key={campo} className="min-w-0">
              <p className="mb-1 text-xs text-gray-500">{label}</p>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step={opts.step ?? 1}
                  min={opts.min ?? 0}
                  value={valor || ""}
                  onChange={(e) =>
                    actualizarConfigEnergia(campo, parseFloat(e.target.value) || 0)
                  }
                  className="w-full min-w-0 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm outline-none focus:border-brand-500"
                />
                {opts.sufijo && <span className="shrink-0 text-xs text-gray-400">{opts.sufijo}</span>}
              </div>
            </div>
          );
          const selInput = (
            label: string,
            campo: any,
            valor: string,
            opciones: Array<{ v: string; t: string }>
          ) => (
            <div key={campo} className="min-w-0">
              <p className="mb-1 text-xs text-gray-500">{label}</p>
              <select
                value={valor}
                onChange={(e) => actualizarConfigEnergia(campo, e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm outline-none focus:border-brand-500"
              >
                {opciones.map((o) => (
                  <option key={o.v} value={o.v}>
                    {o.t}
                  </option>
                ))}
              </select>
            </div>
          );

          return (
            <div className="order-1">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                  1 · Método energético y energía objetivo
                </p>
                <p className="mt-1 w-full text-xs leading-relaxed text-gray-500">
                  Elige cómo estimar la energía y el objetivo del paciente. Luego aplica el resultado
                  para usarlo como energía prescrita.
                </p>
                {modoEdicion && (
                  <button
                    onClick={aplicarCalculoEnergia}
                    className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
                  >
                    Usar como energía prescrita
                  </button>
                )}
              </div>

              {cfg.metodo === "kcalkg" &&
                Number(datos.antropometria.peso) > 0 &&
                calc.pesoMinimo > 0 && (
                  <div className="mb-4 rounded-lg border border-brand-100 bg-white p-3 text-xs text-navy-700">
                    <b>Comparación kcal/kg ({cfg.kcalPorKg} kcal/kg):</b>{" "}
                    peso actual {datos.antropometria.peso} kg → {Math.round(
                      cfg.kcalPorKg * Number(datos.antropometria.peso)
                    )} Kcal · peso mínimo saludable {calc.pesoMinimo} kg → {Math.round(
                      cfg.kcalPorKg * calc.pesoMinimo
                    )} Kcal. Seleccionado: {calc.pesoCalculoKg} kg ({calc.pesoCalculoOrigen}).
                  </div>
                )}

              {modoEdicion ? (
                <div className="space-y-4">
                  {/* 1. Método y objetivo */}
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy-700">
                      Método y objetivo
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {selInput("Método energético", "metodo", cfg.metodo, [
                        { v: "mifflin", t: "Mifflin-St Jeor" },
                        { v: "factorial", t: "Factorial" },
                        { v: "kcalkg", t: "kcal/kg" },
                        { v: "ingesta", t: "Ingesta habitual ajustada" },
                        { v: "personalizado", t: "Personalizado" },
                      ])}
                      {selInput("Objetivo de peso", "objetivoPeso", cfg.objetivoPeso, [
                        { v: "aumentar", t: "Aumentar peso" },
                        { v: "mantener", t: "Mantener peso" },
                        { v: "reducir", t: "Reducir peso" },
                        { v: "personalizado", t: "Personalizado" },
                      ])}
                      {cfg.objetivoPeso === "personalizado" &&
                        numInput("Energía objetivo personalizada (Kcal)", "energiaObjetivoPersonalizada", cfg.energiaObjetivoPersonalizada, { step: 10 })}
                    </div>
                  </div>

                  {/* 2. Peso de cálculo */}
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy-700">
                      Peso de cálculo
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {selInput("Peso que se usa para calcular", "pesoCalculo", cfg.pesoCalculo, [
                        { v: "actual", t: "Peso actual" },
                        { v: "minimo", t: "Peso mínimo saludable" },
                        { v: "maximo", t: "Peso máximo saludable" },
                        { v: "objetivo", t: "Peso objetivo" },
                        { v: "ajustado", t: "Peso ajustado" },
                        { v: "personalizado", t: "Peso personalizado" },
                      ])}
                      {cfg.pesoCalculo === "objetivo" &&
                        numInput("Peso objetivo (kg)", "pesoObjetivo", cfg.pesoObjetivo, { step: 0.1 })}
                      {cfg.pesoCalculo === "personalizado" &&
                        numInput("Peso personalizado (kg)", "pesoPersonalizado", cfg.pesoPersonalizado, {
                          step: 0.1,
                        })}
                    </div>
                    {cfg.pesoCalculo === "ajustado" && calc.pesoAjustado > 0 && (
                      <p className="mt-2 text-xs text-gray-500">
                        Peso ajustado elegido: {calc.pesoAjustado} kg (referencia + {Math.round(
                          (Number(cfg.coeficienteAjustado) || 0) * 100
                        )}% × diferencia con el peso actual).
                      </p>
                    )}
                  </div>

                  {/* 3. Parámetros del método elegido */}
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-navy-700">
                      Parámetros del método
                    </p>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {(cfg.metodo === "mifflin" || cfg.metodo === "factorial") &&
                        numInput("Factor de actividad", "factorActividad", cfg.factorActividad, { step: 0.025 })}
                      {cfg.metodo === "factorial" &&
                        numInput("Factor clínico/estrés", "factorClinico", cfg.factorClinico, { step: 0.05 })}
                      {cfg.metodo === "kcalkg" &&
                        numInput("kcal/kg", "kcalPorKg", cfg.kcalPorKg, {
                          step: 0.5,
                          sufijo: imc > 0 && imc < 18.5 ? "propuesta 35" : undefined,
                        })}
                      {cfg.metodo === "ingesta" && (
                        <>
                          <div key="ingestaHabitualKcal" className="min-w-0">
                            <p className="mb-1 text-xs text-gray-500">Ingesta habitual (Kcal)</p>
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step={10}
                                min={0}
                                value={cfg.ingestaHabitualKcal || ""}
                                onChange={(e) =>
                                  actualizarConfigEnergia(
                                    "ingestaHabitualKcal",
                                    parseFloat(e.target.value) || 0
                                  )
                                }
                                className="w-full min-w-0 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm outline-none focus:border-brand-500"
                              />
                              {ingestaEstimada > 0 &&
                                ingestaEstimada !== cfg.ingestaHabitualKcal && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      actualizarConfigEnergia("ingestaHabitualKcal", ingestaEstimada)
                                    }
                                    title="Tomar la energía estimada del recordatorio 24 h de la anamnesis"
                                    className="shrink-0 rounded-lg border border-brand-200 bg-brand-50 px-2 py-2 text-[11px] font-semibold text-brand-600 transition hover:bg-brand-100"
                                  >
                                    ≈ {ingestaEstimada} kcal del recordatorio
                                  </button>
                                )}
                            </div>
                          </div>
                          {selInput("Ajuste de ingesta (%)", "ajusteIngestaPct", String(cfg.ajusteIngestaPct), [
                            ...opcionesAjuste.map((p) => ({
                              v: String(p),
                              t: p === 0 ? "Sin ajuste (0%)" : `${p > 0 ? "+" : ""}${p}%`,
                            })),
                          ])}
                        </>
                      )}
                      {cfg.metodo === "personalizado" &&
                        numInput("Kcal personalizadas", "kcalPersonalizadas", cfg.kcalPersonalizadas, { step: 10 })}
                      {(cfg.metodo === "mifflin" || cfg.metodo === "factorial") &&
                        cfg.objetivoPeso === "aumentar" &&
                        numInput("Superávit (%)", "superavitPct", cfg.superavitPct, { step: 1 })}
                      {(cfg.metodo === "mifflin" || cfg.metodo === "factorial") &&
                        cfg.objetivoPeso === "reducir" &&
                        numInput("Déficit (%)", "deficitPct", cfg.deficitPct, { step: 1 })}
                    </div>
                  </div>

                  {/* 4. Opciones avanzadas (rara vez se tocan) */}
                  <details className="rounded-lg border border-gray-100 px-3 py-2">
                    <summary className="cursor-pointer text-xs font-semibold text-gray-500 select-none">
                      Opciones avanzadas (tolerancias, ajuste)
                    </summary>
                    <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                      {numInput("Rango normocalórico (±%)", "rangoNormoPct", cfg.rangoNormoPct, { step: 0.5 })}
                      {numInput("Tolerancia kcal↔gramos (%)", "toleranciaKcalPct", cfg.toleranciaKcalPct, {
                        step: 0.5,
                      })}
                      {cfg.pesoCalculo === "ajustado" &&
                        numInput("Peso referencia del ajuste (0 = auto)", "pesoReferenciaAjuste", cfg.pesoReferenciaAjuste, {
                          step: 0.1,
                        })}
                      {cfg.pesoCalculo === "ajustado" &&
                        numInput("Coeficiente del ajuste", "coeficienteAjustado", cfg.coeficienteAjustado, {
                          step: 0.05,
                        })}
                    </div>
                  </details>
                </div>
              ) : null}

              {calc.advertencias.length > 0 && (
                <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                  {calc.advertencias.map((a, i) => (
                    <p key={i} className="text-xs text-amber-700">
                      • {a}
                    </p>
                  ))}
                </div>
              )}

              <details className="mt-3">
                <summary className="cursor-pointer text-[11px] font-semibold text-gray-400 select-none">
                  Ver detalle y fórmula del cálculo
                </summary>
                <p className="mt-1 text-xs text-gray-600">
                  Energía sugerida por el método: <span className="font-semibold">
                    {calc.energiaCalculada > 0 ? `${calc.energiaCalculada} Kcal` : "—"}
                  </span>
                  {calc.get > 0
                    ? ` · GET de referencia: ${calc.get} Kcal · diferencia: ${calc.deltaVsGetPct >= 0 ? "+" : ""}${calc.deltaVsGetPct}%`
                    : " · falta calcular el GET de referencia."}
                </p>
                {Number(plan.pagina2.ingestaHabitual?.kcal || ingestaEstimada) > 0 && (
                  <p className="mt-2 text-xs text-gray-500">
                    Referencia de ingesta habitual: {plan.pagina2.ingestaHabitual?.kcal || ingestaEstimada} Kcal/día
                    (no sustituye la prescripción).
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-gray-600">
                  {calc.descripcion || (modoEdicion ? "Sin cálculo previo." : "Sin cálculo energético registrado.")}
                </p>
                <p className="mt-1 text-[11px] italic leading-relaxed text-gray-400">
                  Mifflin-St Jeor: TMB = 10 × peso(kg) + 6,25 × talla(cm) − 5 × edad(años)
                  {datos.paciente.sexo?.toLowerCase() === "masculino" ? " + 5" : " − 161"} · GET = TMB ×
                  factor de actividad · kcal/kg = kcal/kg × peso de cálculo · ingesta = ingesta habitual × (1 ± %).
                  Todos los valores automáticos son editables.
                </p>
              </details>

            </div>
          );
        })()}
      </Card>

      {/* Prescripción dietética */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Prescripción dietética
          </h3>
          {modoEdicion && (
            <button
              type="button"
              onClick={sugerirTextoPrescripcionPlan}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir texto del régimen
            </button>
          )}
        </div>
        {/* Configuración del régimen (reabierta29/12/26): fuentes proteicas,
            tipo de carbohidratos, horario y grasas; el estado fluye al texto
            del régimen vía sugerirPrescripcion(). */}
        {modoEdicion && (() => {
          const regimen = { ...regimenPorDefecto(), ...(plan.pagina2.regimen || {}) };
          const fuentesProteicas = Array.isArray(regimen.fuentesProteicas) ? regimen.fuentesProteicas : [];
          const fuentesDisponibles = ["huevo", "lácteos", "aves", "pescados", "carnes magras", "whey"];
          return (
            <div className="mb-4 grid grid-cols-1 gap-3 border-b border-gray-100 pb-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-gray-500">
                Tipo de carbohidratos
                <select
                  value={regimen.tipoCarbohidratos}
                  onChange={(e) => actualizarRegimen("tipoCarbohidratos", e.target.value as RegimenPlan["tipoCarbohidratos"])}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                >
                  <option value="simples_complejos">Simples y complejos</option>
                  <option value="complejos_fibra">Complejos ricos en fibra</option>
                </select>
              </label>
              <label className="text-xs font-semibold text-gray-500">
                Horario
                <select
                  value={regimen.horario}
                  onChange={(e) => actualizarRegimen("horario", e.target.value as RegimenPlan["horario"])}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                >
                  <option value="automatico">Automático según comidas planificadas</option>
                  <option value="fraccionado">Fraccionado (≥4 tomas)</option>
                  <option value="tres_comidas">3 comidas al día</option>
                  <option value="concentrado">Concentrado (1–2 comidas)</option>
                </select>
              </label>
              <fieldset className="rounded-lg border border-gray-200 bg-white p-2">
                <legend className="px-1 text-xs font-semibold text-gray-500">Proteínas de alto valor biológico</legend>
                <div className="grid grid-cols-2 gap-1">
                  {fuentesDisponibles.map((fuente) => (
                    <label key={fuente} className="flex items-center gap-1 text-xs text-navy-700">
                      <input
                        type="checkbox"
                        checked={fuentesProteicas.includes(fuente)}
                        onChange={(e) => {
                          const fuentesProteicas = e.target.checked
                            ? [...(Array.isArray(regimen.fuentesProteicas) ? regimen.fuentesProteicas : []), fuente]
                            : (Array.isArray(regimen.fuentesProteicas) ? regimen.fuentesProteicas : []).filter((x) => x !== fuente);
                          actualizarRegimen("fuentesProteicas", fuentesProteicas);
                        }}
                      />
                      {fuente}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid grid-cols-1 gap-3">
                <fieldset className="rounded-lg border border-gray-200 bg-white p-2">
                  <legend className="px-1 text-xs font-semibold text-gray-500">Grasas seleccionadas</legend>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1 text-xs text-navy-700">
                      <input type="checkbox" checked={regimen.incluirMufa} onChange={(e) => actualizarRegimen("incluirMufa", e.target.checked)} /> MUFA
                    </label>
                    <label className="flex items-center gap-1 text-xs text-navy-700">
                      <input type="checkbox" checked={regimen.incluirPufa} onChange={(e) => actualizarRegimen("incluirPufa", e.target.checked)} /> PUFA
                    </label>
                  </div>
                </fieldset>
                <label className="text-xs font-semibold text-gray-500">
                  Volumen del régimen
                  <select
                    value={regimen.volumen}
                    onChange={(e) => actualizarRegimen("volumen", e.target.value as RegimenPlan["volumen"])}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                  >
                    <option value="disminuido">Disminuido</option>
                    <option value="normal">Normal</option>
                    <option value="aumentado">Aumentado</option>
                  </select>
                </label>
              </div>
              <label className="text-xs font-semibold text-gray-500 sm:col-span-2">
                Sabor / característica sápida
                <input
                  type="text"
                  value={regimen.sabor}
                  onChange={(e) => actualizarRegimen("sabor", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700"
                />
              </label>
              <p className="text-[11px] text-gray-400 sm:col-span-2">
                El horario automático sigue la regla del PDF: ≥4 fraccionado, 3 comidas o 1–2 concentrado. Puedes elegir una opción explícita.
              </p>
            </div>
          );
        })()}
        {modoEdicion ? (
          <textarea
            value={plan.pagina2.prescripcionDietetica}
            onChange={(e) =>
              actualizarPagina2Campo("prescripcionDietetica", e.target.value)
            }
            onBlur={() => {
              const actual = plan.pagina2.prescripcionDietetica;
              if (!actual.trim()) return;
              prescAnteriorRef.current = actual;
            }}
            rows={8}
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
          />
        ) : (
          <div className="rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-navy-700 leading-relaxed whitespace-pre-line">
              {plan.pagina2.prescripcionDietetica || "—"}
            </p>
          </div>
        )}
      </Card>

      {/* Porciones por grupo */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdRestaurantMenu className="text-brand-500" /> Porciones por grupo
          </h4>
        </div>
        <div className="space-y-3">
          {plan.porciones.map((porcion, index) =>
            porcion.id === "lacteos_mg" ? null : (
            modoEdicion ? (
              <div key={porcion.id} className="flex items-center gap-3">
                <span className="flex-1 text-sm font-medium text-navy-700">{porcion.nombre}</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={porcion.cantidad || ""}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/^0+(?=\d)/, "");
                    actualizarPorcion(index, "cantidad", parseFloat(raw) || 0);
                  }}
                  className="w-24 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-center outline-none focus:border-brand-500"
                />
              </div>
            ) : (
              <div key={porcion.id} className="flex justify-between border-b border-gray-100 pb-2">
                <span className="text-sm text-gray-500">{porcion.nombre}</span>
                <span className="text-sm font-bold text-navy-700">{porcion.cantidad}</span>
              </div>
            )
          ))}
        </div>
      </Card>

      {/* Distribución por tiempo de comida */}
      <div
        className={distAmpliada ? "fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 backdrop-blur-md" : ""}
        style={distAmpliada ? { backgroundColor: "rgba(0, 0, 0, 0.5)" } : undefined}
      >
      <div className={distAmpliada ? "mt-10 w-full max-w-[1500px] rounded-2xl bg-white shadow-2xl dark:bg-navy-800" : ""}>
      <Card extra="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdRestaurantMenu className="text-brand-500" /> Distribución por tiempo de comida
          </h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setDistAmpliada((v) => !v)}
              className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-700 transition hover:bg-brand-200"
            >
              {distAmpliada ? "Cerrar vista ampliada" : "Ampliar"}
            </button>
            {modoEdicion && (
              <button
                onClick={aplicarSugerenciaDistribucion}
                className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
              >
                <MdLightbulb className="h-4 w-4" /> Sugerir distribución
              </button>
            )}
          </div>
        </div>

        {/* Tiempos de comida: se pueden quitar y volver a agregar */}
        {modoEdicion && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-gray-500">Tiempos de comida:</span>
            {comidasOrden.map((c) => (
              <label
                key={c}
                className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-navy-700"
              >
                <input
                  type="checkbox"
                  checked={!comidasOcultas.includes(c)}
                  onChange={(e) =>
                    setComidasOcultas((prev) =>
                      e.target.checked ? prev.filter((x) => x !== c) : [...prev, c]
                    )
                  }
                  className="h-3.5 w-3.5"
                />
                {nombresComida[c]}
              </label>
            ))}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="bg-brand-500 text-white text-xs uppercase tracking-wide">
                <th className="px-3 py-2.5 text-left font-bold w-56">Grupo</th>
                {comidasActivas.map((comida) => (
                  <th key={comida} className="px-3 py-2.5 text-center font-bold">
                    {nombresComida[comida]}
                  </th>
                ))}
                <th className="px-3 py-2.5 text-center font-bold">Total</th>
              </tr>
            </thead>
            <tbody>
              {gruposDistribucion.map((grupo) => {
                // Total de porciones del grupo en los tiempos visibles.
                const totalFila = comidasActivas.reduce((acc, c) => {
                  const v = parseValorDistribucion(plan.distribucion[c]?.[grupo]).cantidad;
                  const n = parseFloat(String(v).replace(",", "."));
                  return acc + (Number.isFinite(n) ? n : 0);
                }, 0);
                return (
                <tr key={grupo} className="border-b border-gray-100">
                  <td className="px-3 py-2.5 font-semibold text-navy-700 text-sm leading-snug w-56">
                    {nombresGrupoDistribucion[grupo]}
                  </td>
                  {comidasActivas.map((comida) => {
                    const parsed = parseValorDistribucion(plan.distribucion[comida]?.[grupo]);
                    const defaultTag = grupo === "carnesAG" ? "AG" : grupo === "carnesBG" ? "BG" : "";
                    const effectiveTag = parsed.tag || defaultTag;
                    return (
                    <td key={`${grupo}-${comida}`} className="px-2 py-2 text-center">
                      {modoEdicion ? (
                          <div className="mx-auto flex h-9 w-[118px] items-center gap-1">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              value={parsed.cantidad === "0" ? "" : parsed.cantidad.replace(/^0+(?=\d)/, "")}
                              onChange={(e) =>
                                actualizarDistribucion(
                                  comida,
                                  grupo,
                                  combinarValorDistribucion(
                                    e.target.value.replace(/^0+(?=\d)/, ""),
                                    effectiveTag
                                  )
                                )
                              }
                              placeholder="0"
                              className="h-9 w-16 rounded-lg border border-gray-200 bg-white px-1 text-center outline-none focus:border-brand-500"
                            />
                            <select
                              value={effectiveTag}
                              onChange={(e) =>
                                actualizarDistribucion(
                                  comida,
                                  grupo,
                                  combinarValorDistribucion(parsed.cantidad, e.target.value)
                                )
                              }
                              className="h-9 w-[46px] rounded-lg border border-gray-200 bg-white px-0 text-center text-xs outline-none focus:border-brand-500"
                            >
                              <option value="">—</option>
                              <option value="BG">BG</option>
                              <option value="AG">AG</option>
                            </select>
                          </div>
                      ) : (
                        <span className="font-semibold text-navy-700">
                          {formatearCantidadDistribucion(plan.distribucion[comida]?.[grupo]) || "—"}
                        </span>
                      )}
                    </td>
                    );
                  })}
                  <td className="px-2 py-2 text-center">
                    <span className="font-bold text-brand-600">
                      {totalFila > 0 ? Math.round(totalFila * 100) / 100 : "—"}
                    </span>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          BG: Bajo en grasa · AG: Alto en grasa. Si no aplica, deja el selector en —.
        </p>
      </Card>
      </div>
      </div>

      {/* Diagnóstico nutricional */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Diagnóstico nutricional
          </h3>
          {modoEdicion && (
            <button
              onClick={aplicarSugerenciaRequerimientos}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir requerimientos
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* Diagnóstico integrado */}
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
              Diagnóstico nutricional integrado
            </p>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.diagnosticoIntegrado}
                onChange={(e) =>
                  actualizarPagina2Campo("diagnosticoIntegrado", e.target.value)
                }
                rows={3}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            ) : (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700 leading-relaxed">
                  {plan.pagina2.diagnosticoIntegrado || "—"}
                </p>
              </div>
            )}
          </div>

          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
              Meta antropométrica
            </p>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.metaProximaSesion}
                onChange={(e) => actualizarPagina2Campo("metaProximaSesion", e.target.value)}
                rows={3}
                placeholder="Escriba la meta antropométrica del paciente..."
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            ) : (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="whitespace-pre-line text-sm leading-relaxed text-navy-700">
                  {plan.pagina2.metaProximaSesion || "—"}
                </p>
              </div>
            )}
          </div>

          {/* ODIN - Deshabilitado: no se renderiza en el PDF actual
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
              Datos de interés nutricional
            </p>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.odin}
                onChange={(e) =>
                  actualizarPagina2Campo("odin", e.target.value)
                }
                rows={2}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            ) : (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="text-sm text-navy-700 leading-relaxed">
                  {plan.pagina2.odin || "—"}
                </p>
              </div>
            )}
          </div>

          Meta próxima sesión - Deshabilitado: no se renderiza en el PDF actual
          <div>
            <p className="mb-1 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
              Meta próxima sesión
            </p>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.metaProximaSesion}
                onChange={(e) =>
                  actualizarPagina2Campo("metaProximaSesion", e.target.value)
                }
                rows={2}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
            ) : (
              <div className="rounded-xl border border-gray-200 p-4">
                <p className="whitespace-pre-line text-sm text-navy-700 leading-relaxed">
                  {plan.pagina2.metaProximaSesion || "—"}
                </p>
              </div>
            )}
          </div>
          */}
        </div>
      </Card>

      {/* TODO: Parámetros bioquímicos (pendiente de integración)
      <Card extra="p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
          <MdAssignment className="text-brand-500" /> Parámetros bioquímicos
        </h3>
        ...
      </Card>
      */}

      {/* Puntos a mejorar */}
      <Card extra="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Puntos a mejorar
          </h3>
          {modoEdicion && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={aplicarSugerencias}
                className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
              >
                <MdLightbulb className="h-4 w-4" /> Sugerir desde anamnesis
              </button>
              <button
                onClick={abrirSelectorSugerencias}
                className="flex items-center gap-1 rounded-lg bg-blue-100 px-3 py-1.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-200"
              >
                <MdChecklist className="h-4 w-4" /> Elegir sugerencias
              </button>
              <button
                onClick={agregarPunto}
                className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-200"
              >
                <MdAdd className="h-4 w-4" /> Agregar punto
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {plan.pagina4.puntos.map((punto, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 p-4"
            >
              {modoEdicion ? (
                <>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-navy-700">
                      Punto {index + 1}
                    </h4>
                    <button
                      onClick={() => eliminarPunto(index)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50"
                    >
                      <MdDelete className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    value={punto.titulo}
                    onChange={(e) =>
                      actualizarPunto(index, "titulo", e.target.value)
                    }
                    rows={2}
                    placeholder="Título del punto (aparece en negrita)"
                    className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
                  />
                  <textarea
                    value={punto.descripcion}
                    onChange={(e) =>
                      actualizarPunto(index, "descripcion", e.target.value)
                    }
                    rows={2}
                    placeholder="Descripción o recomendación"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </>
              ) : (
                <>
                  <h4 className="text-sm font-bold text-navy-700">
                    Punto {index + 1}
                  </h4>
                  <p className="text-sm text-gray-600 leading-relaxed mt-1">
                    {punto.titulo || "—"}
                  </p>
                  {punto.descripcion && (
                    <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                      {punto.descripcion}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5">
          <h4 className="mb-2 flex items-center gap-1 text-xs font-bold uppercase text-gray-500">
            Variabilidad y calidad de la alimentación
          </h4>
          {modoEdicion ? (
            <>
              <textarea
                value={getVariabilidadString(plan.pagina4.variabilidad)}
                onChange={(e) => {
                  if (e.target.value.length <= 350) actualizarVariabilidad(e.target.value);
                }}
                rows={4}
                maxLength={350}
                placeholder="Texto opcional para la sección inferior de la página 4 (máx. 350 caracteres)"
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {getVariabilidadString(plan.pagina4.variabilidad).length}/350
              </p>
            </>
          ) : (
            <div className="rounded-xl border border-gray-200 p-4">
              <p className="whitespace-pre-line text-sm text-navy-700 leading-relaxed">
                {getVariabilidadString(plan.pagina4.variabilidad) || "—"}
              </p>
            </div>
          )}
        </div>
      </Card>

      {/* Objetivos */}
      <Card extra="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Objetivos
          </h3>
          {modoEdicion && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={abrirSelectorObjetivos}
                className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
              >
                <MdLightbulb className="h-4 w-4" /> Sugerir objetivos
              </button>
              <button
                onClick={agregarObjetivoPagina5}
                className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-200"
              >
                <MdAdd className="h-4 w-4" /> Agregar objetivo
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {(plan.pagina5?.objetivos || []).map((objetivo, index) => (
            <div
              key={index}
              className="rounded-xl border border-gray-200 p-4"
            >
              {modoEdicion ? (
                <>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-navy-700">
                      Objetivo {index + 1}
                    </h4>
                    <button
                      onClick={() => eliminarObjetivoPagina5(index)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50"
                    >
                      <MdDelete className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    value={objetivo.titulo}
                    onChange={(e) =>
                      actualizarObjetivoPagina5(index, "titulo", e.target.value)
                    }
                    rows={2}
                    placeholder="Título del objetivo (aparece en negrita)"
                    className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500"
                  />
                  <textarea
                    value={objetivo.descripcion}
                    onChange={(e) =>
                      actualizarObjetivoPagina5(index, "descripcion", e.target.value)
                    }
                    rows={2}
                    placeholder="Descripción o justificación del objetivo"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </>
              ) : (
                <>
                  <h4 className="text-sm font-bold text-navy-700">
                    {index + 1}. {objetivo.titulo || "—"}
                  </h4>
                  {objetivo.descripcion && (
                    <p className="mt-1 text-sm text-gray-500 leading-relaxed">
                      {objetivo.descripcion}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Ejemplos de menú: un día de alimentación */}
      <Card extra="p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
              <MdRestaurantMenu className="text-brand-500" /> Ejemplos de menú
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Un ejemplo de lo que come la persona en el día: elegís el alimento
              de cada porción y la cantidad.
            </p>
          </div>
          {modoEdicion && (
            <button
              onClick={aplicarSugerenciaEjemplosMenu}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir menú (todas)
            </button>
          )}
        </div>

        <div className="space-y-4">
          {comidasOrden.map((comida) => (
            <div
              key={comida}
              className="rounded-xl border border-gray-200 p-4 dark:border-white/10"
            >
              {/* Encabezado: comida, hora y resumen de porciones */}
              <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h4 className="flex flex-wrap items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
                    {nombresComida[comida]}
                    <span className="flex items-center gap-1 text-sm font-medium text-gray-500">
                      <span aria-hidden="true">🕘</span>
                      {modoEdicion ? (
                        <input
                          type="time"
                          value={horaToInput(plan.ejemplosMenu[comida]?.hora || "")}
                          onChange={(e) =>
                            actualizarEjemploMenu(comida, "hora", inputToHora(e.target.value))
                          }
                          className="w-32 rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
                        />
                      ) : (
                        <span>{plan.ejemplosMenu[comida]?.hora || "—"}</span>
                      )}
                    </span>
                  </h4>
                </div>
                {modoEdicion && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => sugerirSlotsComida(comida)}
                      className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
                    >
                      <MdLightbulb className="h-3.5 w-3.5" /> Sugerir este menú
                    </button>
                    <button
                      type="button"
                      onClick={() => limpiarMenu(comida)}
                      className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-600 transition hover:border-red-300 hover:text-red-600 dark:border-white/10 dark:bg-navy-800 dark:text-gray-300"
                    >
                      🧹 Limpiar
                    </button>
                  </div>
                )}
              </div>

              {/* Composición de porciones requerida */}
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500">
                Composición de porciones requerida
              </p>
              <div className="mb-4 flex flex-wrap gap-1.5">
                {(() => {
                  const porciones = porcionesDeComida(comida);
                  if (porciones.length === 0) {
                    return (
                      <span className="text-xs text-gray-400">
                        Sin porciones asignadas.
                      </span>
                    );
                  }
                  return porciones.map((p) => (
                    <span
                      key={p.grupo}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${COLOR_PASTILLA}`}
                    >
                      {p.texto}
                    </span>
                  ));
                })()}
              </div>

              {/* Selección de alimentos y porciones (solo edición) */}
              {modoEdicion && (
                <>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500">
                    Selección de alimentos y porciones
                  </p>
                  {(() => {
                    const slots = layoutDeComida(comida);
                    const selecciones = seleccionesDeComida(comida);
                    if (slots.length === 0) {
                      return (
                        <p className="mb-3 text-xs text-gray-400">
                          Asigna porciones en «Distribución por tiempo de comida»
                          y aquí podrás elegir el alimento de cada una.
                        </p>
                      );
                    }
                    return (
                      <div className="mb-3 grid gap-2 lg:grid-cols-2">
                        {slots.map((slot, i) => {
                          const sel = selecciones[i] || {
                            grupo: slot.grupo,
                            alimento: "",
                            porcion: "",
                          };
                          const opciones = [...slot.opciones];
                          if (
                            sel.alimento &&
                            !opciones.some((o) => o.nombre === sel.alimento)
                          ) {
                            opciones.unshift({
                              nombre: sel.alimento,
                              tipica: "",
                              texto: sel.alimento,
                              etiqueta: sel.alimento,
                            });
                          }
                          return (
                            <div
                              key={slot.grupo}
                              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 dark:border-white/10 dark:bg-navy-800"
                            >
                              <p
                                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-600"
                                title={slot.etiqueta}
                              >
                                <span aria-hidden="true">
                                  {EMOJI_GRUPO[slot.grupo]}
                                </span>
                                <span className="truncate">{slot.etiqueta}</span>
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                {/* Buscador de alimento estilo Anamnesis (lista
                                    enorme escribiendo, con autocompletado) */}
                                <div className="flex min-w-[11rem] flex-1 flex-col gap-1">
                                  <input
                                    list={`dl-${comida}-${slot.grupo}`}
                                    type="text"
                                    autoComplete="off"
                                    value={
                                      sel.alimento
                                        ? (opciones.find(
                                            (o) => o.nombre === sel.alimento
                                          )?.etiqueta || sel.alimento)
                                        : ""
                                    }
                                    placeholder="— elegir alimento —"
                                    onChange={(e) => {
                                      const texto = e.target.value;
                                      const op = opciones.find(
                                        (o) =>
                                          o.etiqueta.toLowerCase() ===
                                          texto.trim().toLowerCase()
                                      );
                                      actualizarSeleccion(
                                        comida,
                                        i,
                                        "alimento",
                                        op ? op.nombre : texto
                                      );
                                    }}
                                    className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-900 dark:text-white"
                                  />
                                  {sel.alimento &&
                                    !opciones.some(
                                      (o) => o.nombre === sel.alimento
                                    ) && (
                                      <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                                        ⚠ Fuera de las sugerencias para esta
                                        comida (revisar coherencia)
                                      </span>
                                    )}
                                  <datalist id={`dl-${comida}-${slot.grupo}`}>
                                    {opciones.map((o) => (
                                      <option key={o.texto} value={o.etiqueta} />
                                    ))}
                                  </datalist>
                                </div>

                                {/* Cantidad + fracciones rápidas (½ ¼ ¾ ⅓) */}
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="text"
                                    value={sel.porcion}
                                    onChange={(e) =>
                                      actualizarSeleccion(
                                        comida,
                                        i,
                                        "porcion",
                                        e.target.value
                                      )
                                    }
                                    placeholder="Porción: 4 cucharadas"
                                    className="w-full rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-900 dark:text-white sm:w-36"
                                  />
                                  <span className="flex gap-1">
                                    {["½", "¼", "¾", "⅓"].map((frac) => (
                                      <button
                                        key={frac}
                                        type="button"
                                        title={`Agregar ${frac}`}
                                        onClick={() =>
                                          agregarFraccion(comida, i, frac)
                                        }
                                        className="h-6 w-6 rounded border border-gray-200 bg-white text-xs font-bold text-gray-600 transition hover:border-brand-400 hover:text-brand-600 dark:border-white/10 dark:bg-navy-900 dark:text-gray-300"
                                      >
                                        {frac}
                                      </button>
                                    ))}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </>
              )}

              {/* Menú sugerido (tarjetas visuales) */}
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500">
                Menú sugerido
              </p>
              <div className="mb-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {(() => {
                  const items = itemsDeEjemplo(comida);
                  if (items.length === 0) {
                    return (
                      <p className="text-xs text-gray-400 sm:col-span-2 xl:col-span-3">
                        Sin ejemplo todavía: pulsa «Sugerir este menú».
                      </p>
                    );
                  }
                  return items.map((it, i) => (
                    <div
                      key={`${it.grupo}-${i}`}
                      className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-navy-800"
                    >
                      <span className="text-2xl leading-none" aria-hidden="true">
                        {it.emoji}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-navy-700 dark:text-white">
                          {it.texto}
                        </span>
                        {it.porcion && (
                          <span
                            className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${COLOR_PASTILLA}`}
                          >
                            {it.porcion}
                          </span>
                        )}
                      </span>
                    </div>
                  ));
                })()}
              </div>

              {/* Ejemplo de menú: el texto final que va al PDF (editable) */}
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-white/10 dark:bg-navy-800">
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wide text-gray-500">
                  Ejemplo de menú
                  <span className="ml-2 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[10px] font-bold text-gray-500 dark:border-white/10 dark:bg-transparent dark:text-gray-400">
                    Texto generado
                  </span>
                </p>

                <textarea
                  value={plan.ejemplosMenu[comida]?.ejemplo || ""}
                  onChange={(e) =>
                    actualizarEjemploMenu(comida, "ejemplo", e.target.value)
                  }
                  readOnly={!modoEdicion}
                  rows={2}
                  placeholder="Ej: 1 arepa + 2 huevos + 1 taza de espinaca + café"
                  className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm leading-relaxed text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-900 dark:text-white"
                />

                {(() => {
                  const items = itemsDeEjemplo(comida);
                  if (items.length === 0) return null;
                  return (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {items.map((it, i) => (
                        <span
                          key={`${it.grupo}-${i}`}
                          className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-0.5 text-[11px] font-medium text-gray-600 dark:border-white/10 dark:bg-transparent dark:text-gray-300"
                        >
                          <span aria-hidden="true">{it.emoji}</span>
                          {it.texto}
                        </span>
                      ))}
                    </div>
                  );
                })()}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* TODO: Comparación consumo vs pauta (pendiente de integración)
      <Card extra="p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
          <MdTrackChanges className="text-brand-500" /> Comparación consumo vs pauta
        </h3>
        {comparacion.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center dark:border-white/10 dark:bg-navy-800">
            <p className="text-sm text-gray-500">
              Registre el recordatorio de 24 horas con las porciones consumidas para comparar
              contra la pauta de alimentación.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-left text-gray-600 dark:bg-navy-800">
                  <th className="px-3 py-2 font-semibold">Grupo de alimento</th>
                  <th className="px-3 py-2 text-center font-semibold">Consumido</th>
                  <th className="px-3 py-2 text-center font-semibold">Pauta</th>
                  <th className="px-3 py-2 text-center font-semibold">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                {comparacion.map((fila) => (
                  <tr key={fila.clave} className="border-t border-gray-200">
                    <td className="px-3 py-2 font-medium text-navy-700">{fila.nombre}</td>
                    <td className="px-3 py-2 text-center text-navy-700">{fila.consumido} porc.</td>
                    <td className="px-3 py-2 text-center text-navy-700">{fila.pauta} porc.</td>
                    <td className="px-3 py-2 text-center">
                      <span
                        className={
                          "font-bold " +
                          (fila.diferencia === 0
                            ? "text-green-600"
                            : fila.diferencia > 0
                              ? "text-amber-600"
                              : "text-blue-600")
                        }
                      >
                        {fila.diferencia > 0 ? `+${fila.diferencia}` : fila.diferencia} porc.
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs italic text-gray-500">
          Basado en el recordatorio de 24 horas más reciente y las porciones de la pauta.
          El objetivo es que el paciente identifique si consume más o menos de lo recomendado
          en cada grupo de alimento.
        </p>
      </Card>
      */}

      {/* Objetivos del Tratamiento - deshabilitado, se usa pagina5 en PDF
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h4 className="flex items-center gap-2 text-lg font-bold text-green-600">
            <MdTrackChanges /> Objetivos del Tratamiento
          </h4>
          {modoEdicion && (
            <button
              type="button"
              onClick={() => setObjetivosPlan((prev) => [...prev, { id: Date.now().toString() + Math.random().toString(36).slice(2, 8), texto: "" }])}
              className="flex items-center gap-1 rounded-lg bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600"
            >
              <MdAdd className="h-4 w-4" /> Agregar objetivo
            </button>
          )}
        </div>
        {objetivosPlan.length === 0 ? (
          <p className="text-sm italic text-gray-400">
            Aún no se han definido objetivos. Haga clic en &quot;Agregar objetivo&quot; para
            registrar metas nutricionales o del paciente.
          </p>
        ) : modoEdicion ? (
          <div className="space-y-2">
            {objetivosPlan.map((o: any, idx: number) => (
              <div
                key={o.id}
                className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-12 dark:border-white/10 dark:bg-navy-700"
              >
                <input
                  type="text"
                  value={o.texto}
                  onChange={(e) => {
                    const nuevos = [...objetivosPlan];
                    nuevos[idx] = { ...nuevos[idx], texto: e.target.value };
                    setObjetivosPlan(nuevos);
                  }}
                  placeholder="Describir el objetivo..."
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white sm:col-span-10"
                />
                <button
                  type="button"
                  onClick={() => setObjetivosPlan((prev) => prev.filter((_, i) => i !== idx))}
                  className="flex items-center justify-center rounded-lg bg-red-50 text-red-500 transition hover:bg-red-100 dark:bg-red-500/10 sm:col-span-2"
                  title="Eliminar objetivo"
                >
                  <MdDelete className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 p-4">
            <p className="whitespace-pre-line text-sm text-navy-700">
              {objetivosPlan.map((o: any) => `- ${o.texto}`).join("\n")}
            </p>
          </div>
        )}
      </Card>
      */}

      {/* Próxima Consulta */}
      <Card extra="p-6">
        <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-green-600">
          <MdCalendarToday /> Próxima Consulta
        </h4>
        {modoEdicion ? (
          <div className="max-w-md space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Fecha de esta consulta (del plan)</label>
              <input
                type="date"
                value={fechaPlan}
                onChange={(e) => setFechaPlan(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Fecha de pr&oacute;xima consulta</label>
              <input
                type="date"
                value={proximaConsultaPlan}
                onChange={(e) => setProximaConsultaPlan(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 pt-1">
              <input
                type="checkbox"
                checked={cucharaAmarilla}
                onChange={(e) => setCucharaAmarilla(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-brand-500 focus:ring-brand-500"
              />
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Se entreg&oacute; la cuchara amarilla (medici&oacute;n de porciones)
              </span>
            </label>
          </div>
        ) : proximaConsultaPlan ? (
          <p className="text-sm font-bold text-navy-700">
            {new Date(proximaConsultaPlan + "T00:00:00").toLocaleDateString("es-ES", {
              weekday: "long", year: "numeric", month: "long", day: "numeric",
            })}
          </p>
        ) : (
          <p className="text-sm italic text-gray-400">No se ha programado una pr&oacute;xima consulta.</p>
        )}
        {!modoEdicion && cucharaAmarilla && (
          <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
            Cuchara amarilla entregada
          </p>
        )}
      </Card>

      {/* Cierre de Consulta */}
      <Card extra="p-6">
        <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-purple-600">
          <MdNote /> Cierre de Consulta
        </h4>
        {modoEdicion ? (
          <textarea
            value={resumenConsultaPlan}
            onChange={(e) => setResumenConsultaPlan(e.target.value)}
            rows={4}
            placeholder="Escriba el cierre de la consulta..."
            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
          />
        ) : resumenConsultaPlan ? (
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="whitespace-pre-line text-sm text-navy-700">{resumenConsultaPlan}</p>
          </div>
        ) : (
          <p className="text-sm italic text-gray-400">No hay cierre de consulta registrado.</p>
        )}
      </Card>
      </div>
      </div>

      {modoEdicion && (
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={cancelarEdicion}
            className="rounded-xl bg-gray-200 px-6 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-300"
          >
            Cancelar
          </button>
          <button
            onClick={handleGuardar}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white shadow transition hover:bg-brand-600"
          >
            <MdSave className="h-4 w-4" /> Guardar Plan
          </button>
        </div>
      )}

      <ConfirmDialog
        open={confirm.showConfirm}
        title={confirm.confirmTitle}
        message={confirm.confirmMessage}
        onConfirm={confirm.handleConfirm}
        onCancel={confirm.handleCancel}
      />
    </div>
  );
};

export default PlanNutricional;
