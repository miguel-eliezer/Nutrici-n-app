import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Card from "components/card";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { usePlanPaciente } from "./hooks/usePlanPaciente";
import {
  PlanNutricionalData,
  PorcionGrupo,
  PuntoMejorar,
  ObjetivoPagina,
  Comida,
  GrupoDistribucion,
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
  formatearCantidadDistribucion,
  sugerirObjetivos,
  pagina2PorDefecto,
  calcularMacronutrientes,
} from "./utils/planDefaults";
import { sugerirPuntosMejorar } from "./utils/sugerenciasPagina4";
import { calcularComparacion, consumoPorGrupos, ETIQUETA_CORTA } from "utils/comparacionPauta";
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
  precargarCondicionesDesdeAppApf,
  interpretarBioquimicosProteicos,
  esMarcadorProteico,
  gruposActivados,
  interpretarParametros,
  interpretarHbA1cParaDiabetico,
  clasificarParametro,
} from "./utils/condicionesClinicas";

const STORAGE_KEY = (id: string) => `planesNutricionales_${id}`;

function obtenerUltimoPlan(pacienteId: string): PlanNutricionalData | undefined {
  const raw = localStorage.getItem(STORAGE_KEY(pacienteId));
  if (!raw) return undefined;
  const planes: PlanNutricionalData[] = JSON.parse(raw);
  if (!Array.isArray(planes) || planes.length === 0) return undefined;
  return planes.sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  )[0];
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

const PlanNutricional = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromSeguimiento = (location.state as any)?.from === "seguimiento";
  const fechaFiltroRef = useRef((location.state as any)?.fecha || null);
  if ((location.state as any)?.fecha && !fechaFiltroRef.current) {
    fechaFiltroRef.current = (location.state as any)?.fecha;
  }
  const { paciente, antropometria, anamnesis, loading, error } = usePlanPaciente(id);

  const [plan, setPlan] = useState<PlanNutricionalData | null>(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [guardadoExito, setGuardadoExito] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(false);
  const [objetivosPlan, setObjetivosPlan] = useState<any[]>([]);
  const [proximaConsultaPlan, setProximaConsultaPlan] = useState("");
  const [resumenConsultaPlan, setResumenConsultaPlan] = useState("");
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
  const esPrimeraCreacion = useRef(false);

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

    let condiciones = Array.isArray(pcPaciente?.antecedentesClinicos?.condiciones)
      ? pcPaciente.antecedentesClinicos.condiciones
      : [];
    if (condiciones.length === 0) {
      condiciones = precargarCondicionesDesdeAppApf(pcPaciente?.app, pcPaciente?.apf);
    }
    const sitCl = pcPaciente?.situacionClinica || { situaciones: [], otras: "", valoraciones: [] };
    const cliCargada = {
      antecedentesClinicos: { condiciones, otras: pcPaciente?.antecedentesClinicos?.otras || "" },
      situacionClinica: {
        situaciones: Array.isArray(sitCl.situaciones) ? sitCl.situaciones : [],
        otras: sitCl.otras || "",
        valoraciones: Array.isArray(sitCl.valoraciones) ? sitCl.valoraciones : [],
      },
      parametrosBioquimicos: Array.isArray(pcPaciente?.parametrosBioquimicos) ? pcPaciente.parametrosBioquimicos : [],
      evaluarProtVisceral: !!pcPaciente?.evaluarProtVisceral,
      objetivoHbA1c: pcPaciente?.objetivoHbA1c || "",
    };
    setClinica(cliCargada);
    if (pcPaciente) {
      setObjetivosPlan(Array.isArray(pcPaciente.objetivos) ? pcPaciente.objetivos : []);
      setProximaConsultaPlan(pcPaciente.proximaConsulta || "");
    }
    const contextoClinico = {
      condiciones: cliCargada.antecedentesClinicos.condiciones,
      situaciones: cliCargada.situacionClinica.situaciones,
      valoraciones: cliCargada.situacionClinica.valoraciones,
      bioquimicos: cliCargada.parametrosBioquimicos,
      evaluarProtVisceral: cliCargada.evaluarProtVisceral,
    };

    const fechaFiltro = fechaFiltroRef.current;
    let ultimo = obtenerUltimoPlan(id);
    let planEncontradoPorFecha = false;
    if (fechaFiltro) {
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
      planCargado = completarPagina2SiVacio(planCargado, paciente, antBase, contextoClinico);
      if (!planCargado.pagina5) {
        planCargado.pagina5 = pagina5PorDefecto();
      }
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
      planNuevo.porciones = planNuevo.porciones.map((p) => ({ ...p, cantidad: 0 }));
      const pagina2Nuevo = pagina2PorDefecto(paciente, ant, [], contextoClinico);
      planNuevo.pagina2 = {
        diagnosticoIntegrado: pagina2Nuevo.diagnosticoIntegrado,
        odin: pagina2Nuevo.odin,
        metaProximaSesion: pagina2Nuevo.metaProximaSesion,
        prescripcionDietetica: pagina2Nuevo.prescripcionDietetica,
        objetivos: [],
        macronutrientes: pagina2Nuevo.macronutrientes,
      };
      planNuevo.pagina4 = { puntos: [], variabilidad: "" };
      setPlan(planNuevo);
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
  }, [paciente, antropometria, anamnesis, id]);

  const handleGuardar = () => {
    if (!plan || !id) return;

    const raw = localStorage.getItem(STORAGE_KEY(id));
    const historial: PlanNutricionalData[] = raw ? JSON.parse(raw) : [];

    const planGuardar = { ...plan, fecha: new Date().toISOString() };
    const indexExistente = historial.findIndex((p) => p.id === plan.id);

    if (indexExistente >= 0) {
      historial[indexExistente] = planGuardar;
    } else {
      historial.push(planGuardar);
    }

    localStorage.setItem(STORAGE_KEY(id), JSON.stringify(historial));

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
    setModoEdicion(false);
    esPrimeraCreacion.current = false;
    confirm.skipOnce();
  };

  const iniciarEdicion = () => {
    setModoEdicion(true);
  };

  const cancelarEdicion = () => {
    if (!id) return;
    const ultimo = obtenerUltimoPlan(id);
    if (ultimo) {
      setPlan(JSON.parse(JSON.stringify(ultimo)));
      setModoEdicion(false);
    }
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
      const porDefecto = pagina2PorDefecto(
        paciente,
        prev.datosAntropometricos,
        prev.pagina2.objetivos,
        contexto
      );
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          diagnosticoIntegrado: porDefecto.diagnosticoIntegrado,
          odin: porDefecto.odin,
          metaProximaSesion: porDefecto.metaProximaSesion,
          macronutrientes: porDefecto.macronutrientes,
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
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...prev.pagina2.macronutrientes,
            [campo]: valor,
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
      const energia = prev.pagina2.macronutrientes.energia;
      if (!energia) return prev;

      const pctProteinas = prev.pagina2.macronutrientes.pctProteinas ?? 25;
      const pctCarbohidratos = prev.pagina2.macronutrientes.pctCarbohidratos ?? 50;
      const pctLipidos = prev.pagina2.macronutrientes.pctLipidos ?? 25;

      let nuevoPctP = pctProteinas;
      let nuevoPctC = pctCarbohidratos;
      let nuevoPctL = pctLipidos;

      if (campo === "pctProteinas") {
        nuevoPctP = Math.min(valor, 100);
        const resto = Math.max(0, 100 - nuevoPctP);
        const sumaOtros = pctCarbohidratos + pctLipidos;
        if (sumaOtros > 0) {
          nuevoPctC = Math.round((pctCarbohidratos / sumaOtros) * resto * 10) / 10;
          nuevoPctL = Math.round((resto - nuevoPctC) * 10) / 10;
        } else {
          nuevoPctC = Math.round(resto / 2 * 10) / 10;
          nuevoPctL = Math.round((resto - nuevoPctC) * 10) / 10;
        }
      } else if (campo === "pctCarbohidratos") {
        nuevoPctC = Math.min(valor, 100);
        const resto = Math.max(0, 100 - nuevoPctC);
        const sumaOtros = pctProteinas + pctLipidos;
        if (sumaOtros > 0) {
          nuevoPctP = Math.round((pctProteinas / sumaOtros) * resto * 10) / 10;
          nuevoPctL = Math.round((resto - nuevoPctP) * 10) / 10;
        } else {
          nuevoPctP = Math.round(resto / 2 * 10) / 10;
          nuevoPctL = Math.round((resto - nuevoPctP) * 10) / 10;
        }
      } else {
        nuevoPctL = Math.min(valor, 100);
        const resto = Math.max(0, 100 - nuevoPctL);
        const sumaOtros = pctProteinas + pctCarbohidratos;
        if (sumaOtros > 0) {
          nuevoPctP = Math.round((pctProteinas / sumaOtros) * resto * 10) / 10;
          nuevoPctC = Math.round((resto - nuevoPctP) * 10) / 10;
        } else {
          nuevoPctP = Math.round(resto / 2 * 10) / 10;
          nuevoPctC = Math.round((resto - nuevoPctP) * 10) / 10;
        }
      }

      nuevoPctP = Math.max(0, Math.min(100, nuevoPctP));
      nuevoPctC = Math.max(0, Math.min(100, nuevoPctC));
      nuevoPctL = Math.max(0, Math.min(100, nuevoPctL));

      const calcMacros = (pct: number, calPorGram: number) =>
        Math.round(((energia * (pct / 100)) / calPorGram) * 10) / 10;

      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...prev.pagina2.macronutrientes,
            pctProteinas: nuevoPctP,
            pctCarbohidratos: nuevoPctC,
            pctLipidos: nuevoPctL,
            proteinas: calcMacros(nuevoPctP, 4),
            carbohidratos: calcMacros(nuevoPctC, 4),
            lipidos: calcMacros(nuevoPctL, 9),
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
      ejemplos[comida] = { ...ejemplos[comida], [campo]: valor };
      return { ...prev, ejemplosMenu: ejemplos };
    });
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

  const aplicarSugerencias = () => {
    setPlan((prev) => {
      if (!prev || !paciente) return prev;
      const sugerencias = sugerirPuntosMejorar(paciente, anamnesis);
      const existentes = prev.pagina4.puntos.filter(
        (p) => (p.titulo || "").trim() !== ""
      );
      const usados = new Set(
        existentes.map((p) => (p.titulo || "").trim().toLowerCase())
      );
      const disponibles = sugerencias.puntos.filter(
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

  const aplicarSugerenciaDistribucion = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      const sugerida = sugerirDistribucion(prev.porciones);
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
      const sugeridos = sugerirEjemplosMenu(
        prev.distribucion,
        paciente?.aversiones,
        paciente?.preferencias
      );

      const horasAnamnesis: Record<string, string> = {};
      if (anamnesis?.recordatorio24h) {
        const mapa: Record<string, string> = {
          desayuno: "desayuno",
          "merienda am": "meriendaAM",
          "merienda de la mañana": "meriendaAM",
          almuerzo: "almuerzo",
          lunch: "almuerzo",
          "merienda pm": "meriendaPM",
          "merienda de la tarde": "meriendaPM",
          cena: "cena",
        };
        anamnesis.recordatorio24h.forEach((t: any) => {
          const key = mapa[(t.nombre || "").toLowerCase().trim()];
          if (key && t.hora) {
            horasAnamnesis[key] = inputToHora(t.hora);
          }
        });
      }

      const ejemplosMenu = { ...prev.ejemplosMenu };
      comidasOrden.forEach((comida) => {
        if (!ejemplosMenu[comida]) ejemplosMenu[comida] = { composicion: "", ejemplo: "", hora: "" };
        const actual = ejemplosMenu[comida];
        const sugerido = sugeridos[comida];
        if (sugerido) {
          if (!actual.composicion) actual.composicion = sugerido.composicion || "";
          if (!actual.ejemplo) actual.ejemplo = sugerido.ejemplo || "";
        }
        if (horasAnamnesis[comida]) actual.hora = horasAnamnesis[comida];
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
              {paciente.edad} años · {paciente.sexo}
            </p>
          </div>
        </div>
        {!modoEdicion && (
          <div className="flex items-center gap-2">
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
      <div className={esPrimeraCreacion.current ? "grid grid-cols-1 gap-6" : "grid grid-cols-1 gap-6 lg:grid-cols-3"}>
        {/* Left column */}
        <div className="lg:col-span-1 space-y-6">
          {/* Última antropometría */}
          {!esPrimeraCreacion.current && (
            <Card extra="p-6">
              <h4 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
                <MdRestaurantMenu className="text-green-500" /> Última antropometría
              </h4>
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
          )}

          {/* Alimentación actual */}
          {!esPrimeraCreacion.current && (() => {
            const recordatorio = anamnesis?.recordatorio24h;
            if (!recordatorio || !Array.isArray(recordatorio) || recordatorio.length === 0) return null;
            const consumo = consumoPorGrupos(recordatorio);
            const gruposPlaneacion = [
              { key: "cereales", label: "Cereales" },
              { key: "verduras", label: "Verduras" },
              { key: "frutas", label: "Frutas" },
              { key: "lacteos", label: "Lácteos" },
              { key: "proteinas_animales", label: "Carnes, pescados y huevos" },
              { key: "proteinas_vegetales", label: "Legumbres" },
              { key: "grasas", label: "Grasas y aceites" },
              { key: "azucares", label: "Azúcares" },
            ];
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

        </div>

        {/* Right column */}
        <div className="lg:col-span-2 space-y-6">

      {/* Requerimiento calórico y macronutrientes */}
      <Card extra="p-6">
        <h3 className="mb-4 flex items-center gap-2 text-lg font-bold text-navy-700">
          <MdAssignment className="text-brand-500" /> Requerimiento calórico y macronutrientes
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            { label: "Energía (Kcal)", campo: "energia" as const, pct: undefined },
            { label: "Proteínas (g)", campo: "proteinas" as const, pct: "pctProteinas" as const },
            { label: "Carbohidratos (g)", campo: "carbohidratos" as const, pct: "pctCarbohidratos" as const },
            { label: "Lípidos (g)", campo: "lipidos" as const, pct: "pctLipidos" as const },
          ].map((m) => (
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
                        title="Porcentaje"
                      />
                      <span className="ml-0.5 text-sm text-gray-400">%</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="rounded-xl border border-gray-200 p-3 text-sm font-semibold text-navy-700">
                  {plan.pagina2.macronutrientes[m.campo] || "—"}
                  {m.pct && (plan.pagina2.macronutrientes as any)[m.pct] != null
                    ? ` (${(plan.pagina2.macronutrientes as any)[m.pct]}%)`
                    : ""}
                </p>
              )}
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] italic text-gray-400 leading-relaxed">
          Fórmula Mifflin-St Jeor: TMB (Tasa Metabólica Basal) = 10 × peso(kg) + 6.25 × talla(cm) − 5 × edad(años)
          {plan.datosPaciente?.sexo?.toLowerCase() === "masculino" ? " + 5" : " − 161"}.
          GET (Gasto Energético Total) = TMB × 1.375.{" "}
          {(() => {
            const p = plan.datosPaciente;
            const a = plan.datosAntropometricos;
            if (p && a) {
              const peso = Number(a.peso) || 0;
              const talla = Number(a.talla) || 0;
              const edad = parseInt(p.edad || "0", 10);
              if (peso && talla && edad) {
                const ajuste = p.sexo?.toLowerCase() === "masculino" ? 5 : -161;
                const bmr = 10 * peso + 6.25 * talla - 5 * edad + ajuste;
                const tdee = Math.round(bmr * 1.375);
                const imc = peso / ((talla / 100) * (talla / 100));
                const deficit = imc >= 25 ? 500 : 0;
                return `Datos: peso ${peso}kg, talla ${talla}cm, edad ${edad} años, sexo ${p.sexo?.toLowerCase() === "masculino" ? "masculino" : "femenino"}. → TMB = ${Math.round(bmr)} Kcal → GET = ${tdee} Kcal${deficit ? ` − déficit ${deficit} Kcal` : ""} = ${tdee - deficit} Kcal.`;
              }
            }
            return "";
          })()}
        </p>
      </Card>

      {/* Prescripción dietética */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdAssignment className="text-brand-500" /> Prescripción dietética
          </h3>
          {modoEdicion && (
            <button
              onClick={() => {
                const macros = plan.pagina2.macronutrientes;
                const energia = macros.energia || 0;
                const imc = plan.datosAntropometricos.imc || 0;
                const regimen = imc >= 30 ? "hipocalórico" : imc < 18.5 ? "hipercalórico" : "normocalórico";
                const proteinas = macros.proteinas || 0;
                const lipidos = macros.lipidos || 0;
                const carbohidratos = macros.carbohidratos || 0;
                const esHiperproteico = proteinas > 100;
                const esHiperlipidico = lipidos > 80;
                const base = `Régimen ${regimen}${esHiperproteico ? ", hiperproteico" : ""}${esHiperlipidico ? ", normolipídico" : ""}`;
                const opciones = [
                  `${base}, normoglucídico con selección de carbohidratos complejos, normolipídico con selección de ácidos grasos mono y poliinsaturados (PUFA y MUFA), normohídrico, volumen normal, horario fraccionado 3 comidas principales 2 meriendas, temperatura templada, valor sápido agradable.`,
                  `${base}, normoglucídico con predominio de carbohidratos de bajo índice glucémico, normolipídico con énfasis en grasas insaturadas (PUFA/MUFA), alto en fibra soluble, normohídrico, horario fraccionado 5 tiempos de comida, temperatura templada, consistencia variada.`,
                  `${base}, alto en proteínas de alto valor biológico, bajo en grasas saturadas, con selección de carbohidratos complejos ricos en fibra, fraccionado en 3 comidas principales y 2 meriendas, volumen moderado, temperatura templada, preparaciones al horno, vapor o plancha.`,
                  `${base}, con énfasis en proteínas magras y grasas saludables (omega-3, PUFA/MUFA), carbohidratos complejos con bajo índice glucémico, alto contenido de fibra dietaria, horario fraccionado 3 comidas principales y 2 colaciones, volumen normal, valor sápido agradable.`,
                  `${base}, normoglucídico, normolipídico con restricción de grasas saturadas y trans, alto en fibra soluble e insoluble, normohídrico, horario fraccionado en 6 tomas, volumen controlado, preparaciones al vapor, horno o plancha, temperatura templada.`,
                  `${base}, con predominio de proteínas magras (aves, pescado, legumbres), carbohidratos complejos de digestión lenta, grasas insaturadas de origen vegetal y marino, horario fraccionado 3 comidas y 2 meriendas, volumen según tolerancia, valor sápido agradable.`,
                  `${base}, alto en fibra dietaria (30g/día), con selección de carbohidratos integrales, proteínas de alto valor biológico, grasas mono y poliinsaturadas, normohídrico, horario fraccionado 5 tiempos, temperatura y consistencia variada.`,
                  `${base}, con restricción de sodio, alto en potasio mediante frutas y verduras frescas, proteínas magras, carbohidratos complejos, grasas saludables (PUFA/MUFA), horario fraccionado, volumen normal, valor sápido agradable.`,
                  `${base}, normoglucídico con énfasis en carbohidratos de bajo índice glucémico, rico en fibra, proteínas de alto valor biológico, grasas poliinsaturadas (omega-3), normohídrico, 3 comidas principales y 2 colaciones, preparaciones simples.`,
                  `${base}, con selección de alimentos integrales y mínimamente procesados, proteínas magras, aceites vegetales prensados en frío, alto en antioxidantes, horario fraccionado, volumen moderado, temperatura templada.`,
                  `${base}, normolipídico con restricción de grasas saturadas, alto en fibra soluble (avena, legumbres), proteínas magras, carbohidratos complejos, normohídrico, fraccionado en 5 tomas, preparaciones al horno o vapor.`,
                  `${base}, con énfasis en omega-3 (pescado azul, chía, linaza), bajo en grasas saturadas, carbohidratos complejos de bajo IG, proteínas de alto valor biológico, horario fraccionado, volumen normal, valor sápido agradable.`,
                  `${base}, alto en proteínas para preservación de masa magra, carbohidratos complejos para energía sostenida, grasas monoinsaturadas (aceite de oliva), normohídrico, fraccionado 6 tomas, temperatura variada.`,
                  `${base}, normoglucídico con predominio de vegetales, legumbres y cereales integrales, proteínas vegetales complementadas, grasas saludables, alto en fibra, horario fraccionado, volumen alto, valor sápido agradable.`,
                  `${base}, con restricción de azúcares libres, carbohidratos complejos con bajo IG, proteínas magras, grasas insaturadas, alto en micronutrientes mediante frutas y verduras de temporada, fraccionado 5 tiempos, preparaciones ligeras.`,
                  `${base}, normolipídico con selección de cortes magros, grasas vegetales (aguacate, frutos secos, aceite de oliva), carbohidratos integrales, normohídrico, horario fraccionado, volumen según necesidades energéticas.`,
                  `${base}, con predominio de alimentos naturales y frescos, bajo en ultraprocesados, proteínas de calidad, fibra dietaria elevada, grasas saludables (PUFA/MUFA), normohídrico, fraccionado 5 tomas, temperatura templada.`,
                  `${base}, alto en calcio y vitamina D para salud ósea, proteínas magras, carbohidratos complejos, grasas poliinsaturadas, normohídrico, horario fraccionado 3 comidas y 2 meriendas, preparaciones variadas.`,
                  `${base}, con énfasis en antiinflamatorios naturales (cúrcuma, jengibre, frutos rojos), proteínas magras, grasas omega-3, carbohidratos de bajo IG, alto en fibra, fraccionado 5 tiempos, valor sápido agradable.`,
                  `${base}, normoglucídico, normolipídico, alto en proteínas de digestión rápida y lenta combinadas, fibra soluble e insoluble, grasas mono y poliinsaturadas, horario fraccionado 6 tomas, volumen controlado.`,
                ];
                const idx = typeof (window as any).__prescIdx === "number" ? (window as any).__prescIdx + 1 : 0;
                (window as any).__prescIdx = idx % opciones.length;
                actualizarPagina2Campo("prescripcionDietetica", opciones[idx % opciones.length]);
              }}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir prescripción
            </button>
          )}
        </div>
        {modoEdicion ? (
          <textarea
            value={plan.pagina2.prescripcionDietetica}
            onChange={(e) =>
              actualizarPagina2Campo("prescripcionDietetica", e.target.value)
            }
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
          )}
        </div>
      </Card>

      {/* Distribución por tiempo de comida */}
      <Card extra="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdRestaurantMenu className="text-brand-500" /> Distribución por tiempo de comida
          </h3>
          {modoEdicion && (
            <button
              onClick={aplicarSugerenciaDistribucion}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir distribución
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="bg-brand-500 text-white text-xs uppercase tracking-wide">
                <th className="px-3 py-2.5 text-left font-bold w-56">Grupo</th>
                {comidasOrden.map((comida) => (
                  <th key={comida} className="px-3 py-2.5 text-center font-bold">
                    {nombresComida[comida]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gruposDistribucion.map((grupo) => (
                <tr key={grupo} className="border-b border-gray-100">
                  <td className="px-3 py-2.5 font-semibold text-navy-700 text-sm leading-snug w-56">
                    {nombresGrupoDistribucion[grupo]}
                  </td>
                  {comidasOrden.map((comida) => {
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
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          BG: Bajo en grasa · AG: Alto en grasa. Si no aplica, deja el selector en —.
        </p>
      </Card>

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
            <button
              onClick={agregarObjetivoPagina5}
              className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-200"
            >
              <MdAdd className="h-4 w-4" /> Agregar objetivo
            </button>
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

      {/* Ejemplos de menú */}
      <Card extra="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-lg font-bold text-navy-700">
            <MdRestaurantMenu className="text-brand-500" /> Ejemplos de menú
          </h3>
          {modoEdicion && (
            <button
              onClick={aplicarSugerenciaEjemplosMenu}
              className="flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1.5 text-sm font-semibold text-amber-700 transition hover:bg-amber-200"
            >
              <MdLightbulb className="h-4 w-4" /> Sugerir menú
            </button>
          )}
        </div>
        <div className="space-y-4">
          {comidasOrden.map((comida) => (
            <div key={comida}>
              <h4 className="mb-1 text-sm font-bold text-brand-600">
                {nombresComida[comida]}
              </h4>
              <div className="mb-2 flex items-center gap-2">
                <span className="text-xs font-semibold text-gray-500">HORA:</span>
                {modoEdicion ? (
                  <input
                    type="time"
                    value={horaToInput(plan.ejemplosMenu[comida]?.hora || "")}
                    onChange={(e) =>
                      actualizarEjemploMenu(comida, "hora", inputToHora(e.target.value))
                    }
                    className="w-36 rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm outline-none focus:border-brand-500"
                  />
                ) : (
                  <span className="text-sm font-medium text-navy-700">
                    {plan.ejemplosMenu[comida]?.hora || "—"}
                  </span>
                )}
              </div>
              {modoEdicion ? (
                <>
                  <input
                    type="text"
                    value={plan.ejemplosMenu[comida]?.composicion || ""}
                    onChange={(e) =>
                      actualizarEjemploMenu(comida, "composicion", e.target.value)
                    }
                    placeholder="Composición: 1 porción de cereales + 1 porción de proteína..."
                    className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                  <textarea
                    value={plan.ejemplosMenu[comida]?.ejemplo || ""}
                    onChange={(e) =>
                      actualizarEjemploMenu(comida, "ejemplo", e.target.value)
                    }
                    placeholder="Ejemplo concreto: 1 arepa + 2 huevos + 1 taza de espinaca..."
                    rows={2}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
                  />
                </>
              ) : (
                <>
                  <div className="rounded-xl border border-gray-200 p-3 mb-2">
                    <p className="text-sm text-navy-700 leading-relaxed">
                      {plan.ejemplosMenu[comida]?.composicion || "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 p-3">
                    <p className="text-sm text-navy-700 leading-relaxed">
                      {plan.ejemplosMenu[comida]?.ejemplo || "—"}
                    </p>
                  </div>
                </>
              )}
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
                className="grid grid-cols-1 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:grid-cols-12 dark:border-white/10 dark:bg-navy-700"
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
          <div className="max-w-md">
            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Fecha de pr&oacute;xima consulta</label>
            <input
              type="date"
              value={proximaConsultaPlan}
              onChange={(e) => setProximaConsultaPlan(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-navy-700 outline-none focus:border-brand-500 dark:border-white/10 dark:bg-navy-800 dark:text-white"
            />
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
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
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
