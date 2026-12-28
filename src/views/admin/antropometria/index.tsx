import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import Card from "components/card";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { vincularRegistroCreado } from "utils/vinculosConsulta";
import {
  MdAccessibility,
  MdCalculate,
  MdSave,
  MdPerson,
  MdArrowBack,
  MdChildCare,
  MdWarning,
  MdInfo,
  MdAssignment,
  MdRestaurantMenu,
  MdExpandMore,
} from "react-icons/md";
import {
  reglasPediatricas,
  esPediatrico as esPediatricoRegla,
  esAdultoMayor,
  calcularRangoPesoIdeal,
  calcularComposicionIdealFFMI,
  clasificarReservaProteica,
  clasificarMasaMuscularPantorrilla,
  clasificarRiesgoNutricionalMayor,
  calcularDiagnosticoPediatricoWrapper as calcularDiagnosticoPediatrico,
} from "config/antropometriaReglas";
import { clasificarGrasaCorporal } from "utils/diagnosticoAntropometrico";
import {
  calcularEdadMeses,
  calcularEdadMesesMinsal,
  clasificarCintura,
  clasificarPerimetroCefalico,
  registroDE,
  calcularRangoPesoReferenciaPediatrico,
} from "utils/zScoreCalculator";
import { clasificarIMC, clasificarIMCPediatrico } from "utils/clasificacionIMC";
import { calcularAreasBrazo, clasificarAreasBrazo } from "utils/areasBrazo";

interface AntropometriaData {
  peso: string;
  talla: string;
  edad: string;
  /** Fecha en que se realizó la evaluación (YYYY-MM-DD). */
  fechaEvaluacion: string;
  fechaNacimiento?: string;
  sexo: "masculino" | "femenino";
  circunferenciaBraquial: string;
  maximaProtuberanciaBiceps: string;
  muneca: string;
  pantorrilla: string;
  muslo: string;
  cintura: string;
  cadera: string;
  circunferenciaCefalica: string;
  tricipital: string;
  bicipital: string;
  subescapular: string;
  suprailiaco: string;
  resumenConsulta: string;
  observacionesEnfoque: string;
  metas: string;
  // Campos pediátricos
  esPrematuro?: boolean;
  semanasGestacion?: string;
  tipoMedicion?: "longitud" | "estatura";
}

interface Resultados {
  imc: number;
  clasificacionIMC: string;
  colorIMC: string;
  relacionCC: number;
  clasificacionCC: string;
  colorCC: string;
  rangoPesoIdealMin: number;
  rangoPesoIdealMax: number;
  pesoIdealPromedio: number;
  pesoMinimoReferenciaEnergetica: number;
  pesoMaximoReferenciaEnergetica: number;
  densidadCorporal: number;
  grasaCorporal: number;
  clasificacionGrasa: string;
  masaMagra: number;
  grasaIdealKg: number;
  masaMagraIdealKg: number;
  pesoTotalIdeal: number;
  ffmiMinBueno: number;
  grasaIdealPorcentaje: number;
  ffmi: number;
  clasificacionFFMI: string;
  colorFFMI: string;
  reservaProteica: string;
  reservaProteicaFuente: string;
  riesgoNutricionalMayor: string;
  masaMuscularPantorrilla: string;
  diagnosticoAntropometrico: string;
  alertaBicepsVsCB: string;
  indiceContextura: number;
  clasificacionContextura: string;
  esPediatrico: boolean;
  esAdultoMayorFlag: boolean;
  edadMeses: number;
  plieguesCalculados: boolean;
  // Campos Z-score pediátrico
  zScorePrincipal?: number;
  clasificacionZScore?: string;
  registroDETexto?: string;
  indicadorUsado?: string;
  zScoreTallaEdad?: number;
  clasificacionTalla?: string;
  cinturaPercentil?: string;
  cinturaClasificacion?: string;
  pcCefalicoClasificacion?: string;
  pcCefalicoZ?: number;
  pcCefalicoRegistro?: string;
  /** Áreas del brazo (AB, CMB, AMB, AGB, AMBc) — CB + pliegue tricipital */
  areasBrazo?: import("utils/areasBrazo").ResultadoAreasBrazo;
  areasBrazoError?: string;
  /** Protocolo: aplicar AMBc = AMB −10 (H) / −6,5 (M) */
  aplicarCorreccionAMB?: boolean;
  fuenteReferencia: string;
}

const estadoInicialDatos = (): AntropometriaData => ({
  peso: "",
  talla: "",
  edad: "",
  fechaEvaluacion: new Date().toLocaleDateString("sv-SE"),
  fechaNacimiento: "",
  sexo: "masculino",
  circunferenciaBraquial: "",
  maximaProtuberanciaBiceps: "",
  muneca: "",
  pantorrilla: "",
  muslo: "",
  cintura: "",
  cadera: "",
  circunferenciaCefalica: "",
  tricipital: "",
  bicipital: "",
  subescapular: "",
  suprailiaco: "",
  resumenConsulta: "",
  observacionesEnfoque: "",
  metas: "",
  esPrematuro: false,
  semanasGestacion: "40",
  tipoMedicion: "estatura",
});

const estadoInicialResultados = (): Resultados => ({
  imc: 0,
  clasificacionIMC: "",
  colorIMC: "",
  relacionCC: 0,
  clasificacionCC: "",
  colorCC: "",
  rangoPesoIdealMin: 0,
  rangoPesoIdealMax: 0,
  pesoIdealPromedio: 0,
  pesoMinimoReferenciaEnergetica: 0,
  pesoMaximoReferenciaEnergetica: 0,
  densidadCorporal: 0,
  grasaCorporal: 0,
  clasificacionGrasa: "",
  masaMagra: 0,
  grasaIdealKg: 0,
  masaMagraIdealKg: 0,
  pesoTotalIdeal: 0,
  ffmiMinBueno: 0,
  grasaIdealPorcentaje: 0,
  ffmi: 0,
  clasificacionFFMI: "",
  colorFFMI: "",
  reservaProteica: "",
  reservaProteicaFuente: "",
  riesgoNutricionalMayor: "",
  masaMuscularPantorrilla: "",
  diagnosticoAntropometrico: "",
  alertaBicepsVsCB: "",
  aplicarCorreccionAMB: false,
  indiceContextura: 0,
  clasificacionContextura: "",
  esPediatrico: false,
  esAdultoMayorFlag: false,
  edadMeses: 0,
  plieguesCalculados: false,
  zScorePrincipal: undefined,
  clasificacionZScore: undefined,
  registroDETexto: undefined,
  indicadorUsado: undefined,
  zScoreTallaEdad: undefined,
  clasificacionTalla: undefined,
  cinturaPercentil: undefined,
  cinturaClasificacion: undefined,
  pcCefalicoClasificacion: undefined,
  pcCefalicoZ: undefined,
  pcCefalicoRegistro: undefined,
  fuenteReferencia: "MINSAL Chile 2018 · OMS 2006/2007 · estándares LMS 0–19 años",
});

const Antropometria = () => {
  const { id, registroId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [loading, setLoading] = useState(true);
  const [esModoVer, setEsModoVer] = useState(false);
  const [registroExistenteId, setRegistroExistenteId] = useState<string | null>(null);
  const [registroActual, setRegistroActual] = useState<any>(null);

  const [datos, setDatos] = useState<AntropometriaData>(estadoInicialDatos());
  const [resultados, setResultados] = useState<Resultados>(estadoInicialResultados());
  const [validacionError, setValidacionError] = useState("");
  const [mostrarPlieguesPediatricos, setMostrarPlieguesPediatricos] = useState(false);

  const isDirty = datos.peso !== "" || datos.talla !== "";
  const confirm = useUnsavedChanges(isDirty, "Cambios sin guardar", "Tienes datos sin guardar en la evaluación antropométrica. Si sales ahora, perderás los cambios.");

  // En modo "ver registro" la ruta trae :registroId (no :id); el paciente real está en el registro.
  const pacienteIdNavegacion =
    (esModoVer ? registroActual?.pacienteId : id) || id || "";

  const irAtras = () => {
    const volverA = (location.state as any)?.volverA;
    if (volverA) {
      navigate(volverA);
      return;
    }
    navigate(
      pacienteIdNavegacion ? `/admin/paciente/${pacienteIdNavegacion}` : "/admin/pacientes"
    );
  };

  // Edad usada para los cálculos: aproximación MINSAL (<5 años) y
  // corrección por prematuridad según semanas de gestación.
  const edadEvaluacionMeses = (): number => {
    if (!datos.fechaNacimiento) return 0;
    let meses = calcularEdadMesesMinsal(
      datos.fechaNacimiento,
      datos.fechaEvaluacion,
    );
    const semanas = parseInt(datos.semanasGestacion || "40", 10);
    if (datos.esPrematuro && semanas < 37) {
      const limite = semanas < 32 ? 24 : 12;
      if (meses <= limite) {
        meses = Math.max(0, meses - Math.floor((40 - semanas) / 4.345));
      }
    }
    return meses;
  };

  useEffect(() => {
    if (registroId) {
      setEsModoVer(true);
      setRegistroExistenteId(registroId);
      const registrosRaw = localStorage.getItem("registrosAntropometria");
      if (registrosRaw) {
        const todosRegistros = JSON.parse(registrosRaw);
        const registro = Array.isArray(todosRegistros)
          ? todosRegistros.find((r: any) => String(r.id) === String(registroId))
          : null;

        if (registro) {
          setRegistroActual(registro);
          const dataRaw = localStorage.getItem("historiasClinicas");
          if (dataRaw) {
            const historias = JSON.parse(dataRaw);
            const paciente = Array.isArray(historias)
              ? historias.find((p: any) => String(p.id) === String(registro.pacienteId))
              : historias[registro.pacienteId];
            if (paciente) setNombrePaciente(paciente.nombre);
          }

          setDatos({
            peso: registro.peso || "",
            talla: registro.talla || "",
            edad: registro.edad || "",
            fechaEvaluacion: (() => {
              const fecha = registro.fecha ? new Date(registro.fecha) : null;
              return fecha && !isNaN(fecha.getTime())
                ? fecha.toLocaleDateString("sv-SE")
                : new Date().toLocaleDateString("sv-SE");
            })(),
            sexo: registro.sexo || "masculino",
            circunferenciaBraquial:
              registro.circunferenciaBraquial ?? registro.brazo ?? "",
            maximaProtuberanciaBiceps: registro.maximaProtuberanciaBiceps ?? "",
            muneca: registro.muneca ?? "",
            pantorrilla: registro.pantorrilla ?? "",
            muslo: registro.muslo ?? "",
            cintura: registro.cintura ?? "",
            cadera: registro.cadera ?? "",
            circunferenciaCefalica: registro.circunferenciaCefalica ?? "",
            tricipital: registro.tricipital ?? "",
            bicipital: registro.bicipital ?? "",
            subescapular: registro.subescapular ?? "",
            suprailiaco: registro.suprailiaco ?? "",
            resumenConsulta: registro.resumenConsulta ?? "",
            observacionesEnfoque: registro.observacionesEnfoque ?? "",
            metas: registro.metas ?? "",
          });

          setResultados({
            ...estadoInicialResultados(),
            imc: registro.imc || 0,
            clasificacionIMC: registro.clasificacionIMC || "",
            relacionCC: registro.relacionCC || 0,
            clasificacionCC: registro.clasificacionCC || "",
            rangoPesoIdealMin: registro.rangoPesoIdealMin || 0,
            rangoPesoIdealMax: registro.rangoPesoIdealMax || 0,
            pesoIdealPromedio: registro.pesoIdealPromedio || 0,
            pesoMinimoReferenciaEnergetica: registro.pesoMinimoReferenciaEnergetica || 0,
            pesoMaximoReferenciaEnergetica: registro.pesoMaximoReferenciaEnergetica || 0,
            densidadCorporal: registro.densidadCorporal || 0,
            grasaCorporal: registro.grasaCorporal || 0,
            clasificacionGrasa: registro.clasificacionGrasa || "",
            masaMagra: registro.masaMagra || 0,
            grasaIdealKg: registro.grasaIdealKg || 0,
            masaMagraIdealKg: registro.masaMagraIdealKg || 0,
            ffmi: registro.ffmi || 0,
            clasificacionFFMI: registro.clasificacionFFMI || "",
            reservaProteica: registro.reservaProteica || "",
            masaMuscularPantorrilla: registro.masaMuscularPantorrilla || "",
            diagnosticoAntropometrico: registro.diagnosticoAntropometrico || "",
            esPediatrico: registro.esPediatrico || false,
            plieguesCalculados: registro.plieguesCalculados || false,
            zScorePrincipal: registro.zScorePrincipal,
            clasificacionZScore: registro.clasificacionZScore || "",
            indicadorUsado: registro.indicadorUsado,
            zScoreTallaEdad: registro.zScoreTallaEdad,
            clasificacionTalla: registro.clasificacionTalla || "",
            cinturaPercentil: registro.cinturaPercentil,
            cinturaClasificacion: registro.cinturaClasificacion || "",
            pcCefalicoClasificacion: registro.pcCefalicoClasificacion,
            pcCefalicoZ: registro.pcCefalicoZ,
            pcCefalicoRegistro: registro.pcCefalicoRegistro,
            areasBrazo: registro.areasBrazo,
            areasBrazoError: undefined,
            aplicarCorreccionAMB: registro.aplicarCorreccionAMB || false,
          });

          if (
            registro.esPediatrico &&
            (registro.tricipital ||
              registro.bicipital ||
              registro.subescapular ||
              registro.suprailiaco)
          ) {
            setMostrarPlieguesPediatricos(true);
          }
        }
      }
    } else if (id) {
      const dataRaw = localStorage.getItem("historiasClinicas");
      if (dataRaw) {
        const historias = JSON.parse(dataRaw);
        const encontrado = Array.isArray(historias)
          ? historias.find((p: any) => String(p.id) === String(id))
          : historias[id];

        if (encontrado) {
          setNombrePaciente(encontrado.nombre);
          setDatos((prev) => ({
            ...prev,
            peso: encontrado.peso || "",
            talla: encontrado.talla || "",
            fechaNacimiento: encontrado.fechaNacimiento || prev.fechaNacimiento || "",
            edad: encontrado.edad || "",
            sexo: encontrado.sexo || "masculino",
          }));
        } else {
          setNombrePaciente("Paciente no encontrado");
        }
      }
    }
    setLoading(false);
  }, [id, registroId]);

  // Detectar pediátrico y adulto mayor
  useEffect(() => {
    let edadEfectiva = parseInt(datos.edad, 10);
    if (datos.fechaNacimiento) {
      const nac = new Date(datos.fechaNacimiento + "T00:00:00");
      if (!isNaN(nac.getTime())) {
        const ref = datos.fechaEvaluacion
          ? new Date(datos.fechaEvaluacion + "T00:00:00")
          : new Date();
        const ahora = isNaN(ref.getTime()) ? new Date() : ref;
        let anios = ahora.getFullYear() - nac.getFullYear();
        const m = ahora.getMonth() - nac.getMonth();
        if (m < 0 || (m === 0 && ahora.getDate() < nac.getDate())) anios--;
        edadEfectiva = anios >= 0 ? anios : parseInt(datos.edad, 10) || 0;
      }
    }
    setResultados((prev) => ({
      ...prev,
      esPediatrico: esPediatricoRegla(edadEfectiva),
      esAdultoMayorFlag: esAdultoMayor(edadEfectiva),
    }));
  }, [datos.edad, datos.fechaNacimiento, datos.fechaEvaluacion]);

  // Auto-calcular edad desde fecha de nacimiento
  useEffect(() => {
    if (!datos.fechaNacimiento) return;
    const nac = new Date(datos.fechaNacimiento + "T00:00:00");
    if (isNaN(nac.getTime())) return;
    const ref = datos.fechaEvaluacion
      ? new Date(datos.fechaEvaluacion + "T00:00:00")
      : new Date();
    const ahora = isNaN(ref.getTime()) ? new Date() : ref;
    let anios = ahora.getFullYear() - nac.getFullYear();
    const m = ahora.getMonth() - nac.getMonth();
    if (m < 0 || (m === 0 && ahora.getDate() < nac.getDate())) anios--;
    if (anios >= 0) {
      setDatos((prev) => ({ ...prev, edad: String(anios) }));
    }
    // Calcular meses exactos para indicadores pediátricos
    const mesesExactos = edadEvaluacionMeses();
    setResultados((prev) => ({ ...prev, edadMeses: mesesExactos }));
  }, [
    datos.fechaNacimiento,
    datos.fechaEvaluacion,
    datos.esPrematuro,
    datos.semanasGestacion,
  ]);

  // Calcular composición corporal IDEAL (FFMI × talla²) - independiente de pliegues
  useEffect(() => {
    const tallaNum = parseFloat(datos.talla);
    if (tallaNum > 0 && datos.sexo) {
      const c = calcularComposicionIdealFFMI(tallaNum, datos.sexo);
      setResultados((prev) => ({
        ...prev,
        masaMagraIdealKg: c.masaMagraIdealKg,
        grasaIdealKg: c.grasaIdealKg,
        pesoTotalIdeal: c.pesoTotalIdeal,
        ffmiMinBueno: c.ffmiMinBueno,
        grasaIdealPorcentaje: c.grasaIdealPorcentaje,
      }));
    }
  }, [datos.talla, datos.sexo]);

  // Calcular IMC — en pediátricos la clasificación sale con z-score
  // (IMC/Edad OMS); sólo los adultos usan las tablas de IMC de adulto.
  useEffect(() => {
    if (datos.peso && datos.talla) {
      const peso = parseFloat(datos.peso);
      const talla = parseFloat(datos.talla) / 100;

      if (peso > 0 && talla > 0) {
        const imc = peso / (talla * talla);
        const edadNum = parseInt(datos.edad, 10);
        const esPed =
          resultados.esPediatrico || (!isNaN(edadNum) && edadNum >= 0 && edadNum < 20);

        let clasificacion: string;
        let color: string;
        if (esPed) {
          const meses = datos.fechaNacimiento
            ? calcularEdadMeses(datos.fechaNacimiento, datos.fechaEvaluacion)
            : !isNaN(edadNum)
              ? edadNum * 12
              : 0;
          const info = clasificarIMCPediatrico(imc, meses, datos.sexo);
          clasificacion = info ? info.clasificacion : "No evaluable antes de 5 años";
          color = info
            ? /obesidad/i.test(info.clasificacion)
              ? "text-orange-500"
              : /sobrepeso/i.test(info.clasificacion)
                ? "text-yellow-500"
                : /desnutric/i.test(info.clasificacion)
                  ? "text-blue-500"
                  : "text-green-500"
            : "text-gray-400";
        } else {
          const r = clasificarIMC(imc, datos.edad);
          clasificacion = r.clasificacion;
          color = r.color;
        }

        setResultados((prev) => ({
          ...prev,
          imc: Math.round(imc * 100) / 100,
          clasificacionIMC: clasificacion,
          colorIMC: color,
        }));
      }
    }
  }, [
    datos.peso,
    datos.talla,
    datos.edad,
    datos.fechaNacimiento,
    datos.fechaEvaluacion,
    datos.sexo,
    resultados.esPediatrico,
  ]);

  // Calcular Rango Peso Ideal
  useEffect(() => {
    if (datos.talla) {
      const talla = parseFloat(datos.talla);
      const edadNum = parseInt(datos.edad, 10) || 0;
      if (talla > 0) {
        let r: { min: number; max: number; promedio: number };
        if (resultados.esPediatrico || (edadNum > 0 && edadNum < 20)) {
          // Pediátrico: usar Z-scores OMS (-1, 0, +1)
          const edadMeses = datos.fechaNacimiento
            ? edadEvaluacionMeses()
            : edadNum * 12;
          const rangoPed = calcularRangoPesoReferenciaPediatrico(
            edadMeses,
            datos.sexo,
            talla,
            datos.tipoMedicion || "estatura",
          );
          if (rangoPed) {
            r = { min: rangoPed.min, max: rangoPed.max, promedio: rangoPed.promedio };
          } else {
            setResultados((prev) => ({
              ...prev,
              rangoPesoIdealMin: 0,
              rangoPesoIdealMax: 0,
              pesoIdealPromedio: 0,
            }));
            return;
          }
        } else {
          // Adulto: usar rangos según edad
          r = calcularRangoPesoIdeal(talla, edadNum);
        }
        setResultados((prev) => ({
          ...prev,
          rangoPesoIdealMin: Math.round(r.min * 100) / 100,
          rangoPesoIdealMax: Math.round(r.max * 100) / 100,
          pesoIdealPromedio: Math.round(r.promedio * 100) / 100,
        }));
      }
    }
  }, [datos.talla, datos.edad, datos.sexo, datos.fechaNacimiento, datos.esPrematuro, datos.semanasGestacion, resultados.esPediatrico, datos.tipoMedicion]);

  // Referencias §4 del módulo energético (separadas del rango antropométrico por edad).
  useEffect(() => {
    const talla = Number(datos.talla);
    const edad = parseInt(datos.edad, 10) || 0;
    if (talla > 0 && edad >= 18) {
      const tallaM = talla / 100;
      setResultados((prev) => ({
        ...prev,
        pesoMinimoReferenciaEnergetica: Math.round(18.5 * tallaM * tallaM * 100) / 100,
        pesoMaximoReferenciaEnergetica: Math.round(24.9 * tallaM * tallaM * 100) / 100,
      }));
    } else {
      setResultados((prev) => ({
        ...prev,
        pesoMinimoReferenciaEnergetica: 0,
        pesoMaximoReferenciaEnergetica: 0,
      }));
    }
  }, [datos.talla, datos.edad]);

  // Calcular relación cintura/cadera
  useEffect(() => {
    if (datos.cintura && datos.cadera) {
      const cintura = parseFloat(datos.cintura);
      const cadera = parseFloat(datos.cadera);

      if (cintura > 0 && cadera > 0) {
        const relacion = cintura / cadera;
        const { clasificacion, color } = clasificarRelacionCC(relacion, datos.sexo);

        setResultados((prev) => ({
          ...prev,
          relacionCC: Math.round(relacion * 100) / 100,
          clasificacionCC: clasificacion,
          colorCC: color,
        }));
      }
    }
  }, [datos.cintura, datos.cadera, datos.sexo]);

  // Calcular Durnin/FFMI/% grasa
  // En pediátricos se calcula solo si el evaluador ingresa los pliegues (opcional)
  useEffect(() => {
    const edadNum = parseInt(datos.edad, 10) || 0;
    const esPedi = esPediatricoRegla(edadNum);
    const tienePlieguesPediatricos = Boolean(
      datos.tricipital && datos.bicipital && datos.subescapular && datos.suprailiaco
    );

    if (
      esPedi &&
      !reglasPediatricas.calcularDurnin &&
      !reglasPediatricas.calcularFFMI &&
      !tienePlieguesPediatricos
    ) {
      setResultados((prev) => ({
        ...prev,
        densidadCorporal: 0,
        grasaCorporal: 0,
        clasificacionGrasa: "",
        masaMagra: 0,
        ffmi: 0,
        clasificacionFFMI: "",
        colorFFMI: "",
        plieguesCalculados: false,
      }));
      return;
    }

    if (
      datos.tricipital &&
      datos.bicipital &&
      datos.subescapular &&
      datos.suprailiaco &&
      datos.edad &&
      datos.sexo &&
      datos.peso &&
      datos.talla
    ) {
      const pliegues = [
        parseFloat(datos.tricipital) || 0,
        parseFloat(datos.bicipital) || 0,
        parseFloat(datos.subescapular) || 0,
        parseFloat(datos.suprailiaco) || 0,
      ].filter((p) => p > 0);

      if (pliegues.length === 4) {
        const sumaPliegues = pliegues.reduce((a, b) => a + b, 0);
        const logSuma = Math.log10(sumaPliegues);
        const peso = parseFloat(datos.peso);
        const talla = parseFloat(datos.talla) / 100;

        // Durnin & Womersley 1974 (documento "Contenido de grasa por
        // sumatoria de 4 pliegues"): grupos 17-29, 30-39, 40-49 y 50+.
        // (<17 no está en el documento; se mantiene la ecuación previa.)
        let DC = 0;
        if (datos.sexo === "masculino") {
          if (edadNum < 17) DC = 1.1533 - 0.0643 * logSuma;
          else if (edadNum < 30) DC = 1.1631 - 0.0632 * logSuma;
          else if (edadNum < 40) DC = 1.1423 - 0.0544 * logSuma;
          else if (edadNum < 50) DC = 1.162 - 0.07 * logSuma;
          else DC = 1.1715 - 0.0779 * logSuma;
        } else {
          if (edadNum < 17) DC = 1.1369 - 0.0598 * logSuma;
          else if (edadNum < 30) DC = 1.1599 - 0.0717 * logSuma;
          else if (edadNum < 40) DC = 1.1423 - 0.0632 * logSuma;
          else if (edadNum < 50) DC = 1.1333 - 0.0612 * logSuma;
          else DC = 1.1339 - 0.0645 * logSuma;
        }

        const grasa = (495 / DC) - 450;
        const masaMagra = peso * (1 - grasa / 100);
        const ffmi = masaMagra / (talla * talla);
        const { clasificacion, color } = clasificarFFMI(ffmi, datos.sexo);

        // Composición ideal por FFMI
        const ffmiIdeal = calcularComposicionIdealFFMI(
          parseFloat(datos.talla),
          datos.sexo,
        );

        setResultados((prev) => ({
          ...prev,
          densidadCorporal: Math.round(DC * 1000) / 1000,
          grasaCorporal: Math.round(grasa * 100) / 100,
          clasificacionGrasa: clasificarGrasaCorporal(
            Math.round(grasa * 100) / 100,
            datos.sexo,
          ),
          masaMagra: Math.round(masaMagra * 100) / 100,
          ffmi: Math.round(ffmi * 100) / 100,
          clasificacionFFMI: clasificacion,
          colorFFMI: color,
          masaMagraIdealKg: ffmiIdeal.masaMagraIdealKg,
          grasaIdealKg: ffmiIdeal.grasaIdealKg,
          pesoTotalIdeal: ffmiIdeal.pesoTotalIdeal,
          ffmiMinBueno: ffmiIdeal.ffmiMinBueno,
          grasaIdealPorcentaje: ffmiIdeal.grasaIdealPorcentaje,
          plieguesCalculados: true,
        }));
      }
    } else {
      setResultados((prev) => ({ ...prev, plieguesCalculados: false }));
    }
  }, [
    datos.tricipital,
    datos.bicipital,
    datos.subescapular,
    datos.suprailiaco,
    datos.edad,
    datos.sexo,
    datos.peso,
    datos.talla,
  ]);

  // Calcular reserva proteica (CB) y masa muscular (pantorrilla)
  // La reserva proteica se determina por CB (Frisancho en adultos / ESPEN en adultos mayores)
  useEffect(() => {
    const cb = parseFloat(datos.circunferenciaBraquial) || 0;
    const pant = parseFloat(datos.pantorrilla) || 0;
    const edadNum = parseInt(datos.edad, 10) || 0;

    let reserva = "";
    let reservaFuente = "";
    if (cb > 0) {
      if (esAdultoMayor(edadNum)) {
        reserva = clasificarReservaProteica(cb, datos.sexo, edadNum);
        reservaFuente = "ESPEN / Geriatría Clínica";
      } else {
        reserva = clasificarReservaProteica(cb, datos.sexo, edadNum);
        reservaFuente = "Frisancho (p10/p25 por edad)";
      }
    }

    setResultados((prev) => ({
      ...prev,
      reservaProteica: reserva,
      reservaProteicaFuente: reservaFuente,
      riesgoNutricionalMayor:
        esAdultoMayor(edadNum) && cb > 0
          ? clasificarRiesgoNutricionalMayor(cb, datos.sexo, edadNum)
          : "",
      masaMuscularPantorrilla:
        pant > 0 ? clasificarMasaMuscularPantorrilla(pant, datos.sexo, edadNum) : "",
    }));
  }, [datos.circunferenciaBraquial, datos.pantorrilla, datos.sexo, datos.edad]);

  // Validación visual CB vs Biceps
  useEffect(() => {
    const cb = parseFloat(datos.circunferenciaBraquial) || 0;
    const biceps = parseFloat(datos.maximaProtuberanciaBiceps) || 0;
    if (cb > 0 && biceps > 0 && biceps < cb) {
      setResultados((prev) => ({
        ...prev,
        alertaBicepsVsCB: `La máxima protuberancia del bíceps (${biceps} cm) es menor que la circunferencia braquial (${cb} cm). Posible disminución de masa muscular.`,
      }));
    } else {
      setResultados((prev) => ({ ...prev, alertaBicepsVsCB: "" }));
    }
  }, [datos.circunferenciaBraquial, datos.maximaProtuberanciaBiceps]);

  // Áreas del brazo: AB, CMB, AMB, AGB y AMBc (CB + pliegue tricipital).
  // Se recalcula al cambiar CB, PT, sexo o la corrección AMBc (trazabilidad).
  useEffect(() => {
    const cb = parseFloat(datos.circunferenciaBraquial) || 0;
    const hayCB = cb > 0;
    const hayPT = datos.tricipital !== "" && !isNaN(parseFloat(datos.tricipital));
    if (hayCB && hayPT) {
      const res = calcularAreasBrazo({
        cbCm: cb,
        ptMm: parseFloat(datos.tricipital),
        sexo: datos.sexo,
        aplicarCorreccionAMB: resultados.aplicarCorreccionAMB,
      });
      if (res.ok === true) {
        const areas = res.resultado;
        setResultados((prev) => ({ ...prev, areasBrazo: areas, areasBrazoError: undefined }));
      } else {
        const motivo = res.motivo;
        setResultados((prev) => ({ ...prev, areasBrazo: undefined, areasBrazoError: motivo }));
      }
    } else {
      setResultados((prev) => ({
        ...prev,
        areasBrazo: undefined,
        areasBrazoError:
          hayCB && !hayPT ? "Datos insuficientes para calcular (requiere CB y pliegue tricipital)" : undefined,
      }));
    }
  }, [
    datos.circunferenciaBraquial,
    datos.tricipital,
    datos.sexo,
    resultados.aplicarCorreccionAMB,
  ]);

  // Cálculo de Índice de Contextura (Talla / Muñeca)
  useEffect(() => {
    const talla = parseFloat(datos.talla) || 0;
    const muneca = parseFloat(datos.muneca) || 0;
    if (talla > 0 && muneca > 0) {
      const indice = Math.round((talla / muneca) * 100) / 100;
      let clasif = "";
      let color = "";
      if (datos.sexo === "masculino") {
        if (indice > 10.4) { clasif = "Pequeña"; color = "text-blue-500"; }
        else if (indice >= 9.6) { clasif = "Mediana"; color = "text-green-500"; }
        else { clasif = "Grande"; color = "text-purple-500"; }
      } else {
        if (indice > 11.0) { clasif = "Pequeña"; color = "text-blue-500"; }
        else if (indice >= 10.1) { clasif = "Mediana"; color = "text-green-500"; }
        else { clasif = "Grande"; color = "text-purple-500"; }
      }
      setResultados((prev) => ({
        ...prev,
        indiceContextura: indice,
        clasificacionContextura: clasif,
      }));
    }
  }, [datos.talla, datos.muneca, datos.sexo]);

  // Diagnóstico antropométrico combinado (reserva proteica CB + masa muscular pantorrilla)
  useEffect(() => {
    // Para pediátricos: usar Z-scores como diagnóstico
    if (resultados.esPediatrico) {
      const diagParts: string[] = [];
      const z = resultados.zScorePrincipal;
      const indicador = resultados.indicadorUsado || "";
      const zStr = z !== undefined ? (z >= 0 ? `+${z.toFixed(1)}` : z.toFixed(1)) : "";
      if (resultados.clasificacionZScore) {
        diagParts.push(
          indicador
            ? `${resultados.clasificacionZScore} según ${indicador.toLowerCase()}${zStr ? ` (Z: ${zStr})` : ""}`
            : resultados.clasificacionZScore,
        );
      }
      if (resultados.clasificacionTalla) diagParts.push(`Talla/Edad: ${resultados.clasificacionTalla}`);
      if (resultados.cinturaClasificacion) diagParts.push(`Cintura: ${resultados.cinturaClasificacion}`);
      const diag = diagParts.length > 0 ? diagParts.join(" · ") : "Evaluación pediátrica pendiente";
      setResultados((prev) => ({ ...prev, diagnosticoAntropometrico: diag }));
      return;
    }

    if (resultados.imc > 0) {
      let diag = "";
      const imc = resultados.imc;
      const grasa = resultados.grasaCorporal;
      const cbClasif = resultados.reservaProteica;
      const pantClasif = resultados.masaMuscularPantorrilla;
      const riesgoMayor = resultados.riesgoNutricionalMayor;

      // Riesgo cardiovascular (solo adultos con grasa calculada)
      if (
        !resultados.esPediatrico &&
        reglasPediatricas.evaluarRiesgoCardiovascular &&
        grasa > 0
      ) {
        if (imc >= 30) {
          if (grasa > (datos.sexo === "masculino" ? 25 : 35))
            diag = "Obesidad con alto riesgo cardiovascular";
          else if (grasa > (datos.sexo === "masculino" ? 20 : 30))
            diag = "Obesidad con riesgo moderado";
          else diag = "Obesidad - posible sarcopenia";
        } else if (imc >= 25 && imc < 30) {
          diag =
            grasa > (datos.sexo === "masculino" ? 20 : 30)
              ? "Sobrepeso con alta adiposidad"
              : "Sobrepeso - vigilancia recomendada";
        }
      }

      // Riesgo nutricional en adultos mayores (ESPEN)
      if (riesgoMayor === "Con riesgo nutricional") {
        diag = diag
          ? `${diag} | Riesgo nutricional (ESPEN)`
          : "Riesgo nutricional - CB por debajo del punto de corte (ESPEN)";
      }

      // Combinar con reserva proteica (CB)
      if (cbClasif === "Disminuida") {
        diag = diag
          ? `${diag} | Reserva proteica (CB) disminuida`
          : "Reserva proteica (CB) disminuida";
      } else if (cbClasif === "L\u00edmite") {
        diag = diag
          ? `${diag} | Reserva proteica (CB) en l\u00edmite`
          : "Reserva proteica (CB) en l\u00edmite";
      }

      // Combinar con masa muscular (pantorrilla)
      if (pantClasif === "Reducida") {
        diag = diag
          ? `${diag} | Masa muscular (pantorrilla) reducida`
          : "Masa muscular reducida seg\u00fan pantorrilla";
      }

      // Estado \u00f3ptimo
      if (
        !diag &&
        imc >= 18.5 &&
        imc < 25 &&
        cbClasif === "Adecuada" &&
        pantClasif === "Adecuada"
      ) {
        diag = "Estado nutricional \u00f3ptimo";
      } else if (!diag && imc >= 18.5 && imc < 25) {
        diag = "Estado nutricional adecuado";
      } else if (!diag) {
        diag = "Requiere evaluaci\u00f3n completa";
      }

      setResultados((prev) => ({ ...prev, diagnosticoAntropometrico: diag }));
    }
  }, [
    resultados.imc,
    resultados.grasaCorporal,
    resultados.reservaProteica,
    resultados.masaMuscularPantorrilla,
    resultados.riesgoNutricionalMayor,
    resultados.esPediatrico,
    resultados.clasificacionZScore,
    resultados.clasificacionTalla,
    resultados.cinturaClasificacion,
    datos.sexo,
  ]);

  // Cálculo de Z-scores para pacientes pediátricos
  useEffect(() => {
    if (!resultados.esPediatrico) {
      setResultados((prev) => ({
        ...prev,
        zScorePrincipal: undefined,
        clasificacionZScore: undefined,
        registroDETexto: undefined,
        indicadorUsado: undefined,
        zScoreTallaEdad: undefined,
        clasificacionTalla: undefined,
      }));
      return;
    }

    const peso = parseFloat(datos.peso) || 0;
    const talla = parseFloat(datos.talla) || 0;
    const edadNum = parseInt(datos.edad, 10) || 0;

    if (peso <= 0 || talla <= 0 || (!datos.fechaNacimiento && edadNum <= 0)) return;

    // Calcular edad en meses (aproximación MINSAL + corrección por prematuridad)
    const edadMeses = datos.fechaNacimiento ? edadEvaluacionMeses() : edadNum * 12;

    if (edadMeses <= 0 || edadMeses > 228) return;

    // La corrección por prematuridad ya se aplicó en edadEvaluacionMeses().
    const semanasGest = parseInt(datos.semanasGestacion || "40", 10);
    const esPrematuro = false;

    calcularDiagnosticoPediatrico(
      edadMeses,
      datos.sexo,
      peso,
      talla,
      datos.tipoMedicion || "estatura",
      esPrematuro,
      semanasGest,
    ).then((resultado) => {
      if (resultado) {
        // Calcular clasificación de cintura (≥5 años)
        const edadAnos = Math.floor(edadMeses / 12);
        const cinturaCm = parseFloat(datos.cintura) || 0;
        let cinturaPercentil: string | undefined;
        let cinturaClasificacion: string | undefined;

        if (edadAnos >= 5 && edadAnos <= 18 && cinturaCm > 0) {
          const cinturaResult = clasificarCintura(edadAnos, datos.sexo, cinturaCm);
          if (cinturaResult) {
            cinturaPercentil = cinturaResult.percentil;
            cinturaClasificacion = cinturaResult.clasificacion;
          }
        }

        setResultados((prev) => ({
          ...prev,
          zScorePrincipal: resultado.zScorePrincipal,
          clasificacionZScore: resultado.clasificacionPrincipal,
          registroDETexto: registroDE(
            resultado.zScorePrincipal,
            resultado.indicadorUsado === "IMC/Edad" ? "imc" : "nutricional",
          ),
          indicadorUsado: resultado.indicadorUsado,
          zScoreTallaEdad: resultado.zScoreTallaEdad,
          clasificacionTalla: resultado.clasificacionTalla,
          cinturaPercentil,
          cinturaClasificacion,
          fuenteReferencia: "MINSAL Chile 2018 · OMS 2006/2007 · estándares LMS 0–19 años",
        }));
      }
    });
  }, [
    resultados.esPediatrico,
    datos.peso,
    datos.talla,
    datos.edad,
    datos.fechaNacimiento,
    datos.sexo,
    datos.tipoMedicion,
    datos.esPrematuro,
    datos.semanasGestacion,
    datos.cintura,
  ]);

  // Perímetro cefálico (PCe/E): sólo hasta los 3 años de vida (MINSAL 2018).
  useEffect(() => {
    const cefalica = parseFloat(datos.circunferenciaCefalica) || 0;
    if (!resultados.esPediatrico || resultados.edadMeses <= 0 || resultados.edadMeses > 36 || cefalica <= 0) {
      setResultados((prev) => {
        if (prev.pcCefalicoClasificacion === undefined && prev.pcCefalicoZ === undefined) return prev;
        return { ...prev, pcCefalicoClasificacion: undefined, pcCefalicoZ: undefined, pcCefalicoRegistro: undefined };
      });
      return;
    }
    const clasificacion = clasificarPerimetroCefalico(resultados.edadMeses, datos.sexo, cefalica);
    if (!clasificacion) return;
    setResultados((prev) => ({
      ...prev,
      pcCefalicoClasificacion: clasificacion.clasificacion,
      pcCefalicoZ: clasificacion.zEstimado,
      pcCefalicoRegistro: clasificacion.registro,
    }));
  }, [resultados.esPediatrico, resultados.edadMeses, datos.sexo, datos.circunferenciaCefalica]);


  const clasificarRelacionCC = (relacion: number, sexo: string) => {
    if (sexo === "masculino") {
      if (relacion < 0.9) return { clasificacion: "Riesgo bajo", color: "text-green-500" };
      if (relacion < 1.0)
        return { clasificacion: "Riesgo moderado", color: "text-yellow-500" };
      return { clasificacion: "Riesgo alto", color: "text-red-500" };
    }
    if (relacion < 0.8) return { clasificacion: "Riesgo bajo", color: "text-green-500" };
    if (relacion < 0.85)
      return { clasificacion: "Riesgo moderado", color: "text-yellow-500" };
    return { clasificacion: "Riesgo alto", color: "text-red-500" };
  };

  const clasificarFFMI = (ffmi: number, sexo: string) => {
    if (sexo === "masculino") {
      if (ffmi < 17)
        return {
          clasificacion: "Bajo (posible déficit de masa magra)",
          color: "text-red-500",
        };
      if (ffmi < 19) return { clasificacion: "Promedio", color: "text-yellow-500" };
      if (ffmi < 22) return { clasificacion: "Bueno", color: "text-green-500" };
      if (ffmi <= 25) return { clasificacion: "Alto", color: "text-blue-500" };
      return {
        clasificacion: "Muy alto (límite natural sin esteroides)",
        color: "text-purple-500",
      };
    }
    if (ffmi < 14)
      return {
        clasificacion: "Bajo (posible déficit de masa magra)",
        color: "text-red-500",
      };
    if (ffmi < 17) return { clasificacion: "Promedio", color: "text-yellow-500" };
    if (ffmi < 19) return { clasificacion: "Bueno", color: "text-green-500" };
    if (ffmi <= 22) return { clasificacion: "Alto", color: "text-blue-500" };
    return {
      clasificacion: "Muy alto (límite natural sin esteroides)",
      color: "text-purple-500",
    };
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    const { name, value } = e.target;
    setDatos((prev) => ({ ...prev, [name]: value }));
  };

  /**
   * Guarda el historial completo. En el navegador el respaldo en IndexedDB
   * evita el error de cuota; si aun así falla, se avisa sin continuar como si
   * se hubiera guardado.
   */
  const guardarRegistrosAntropometricos = (registros: any[]): boolean => {
    try {
      localStorage.setItem(
        "registrosAntropometria",
        JSON.stringify(registros),
      );
      return true;
    } catch (e) {
      console.error("No se pudieron guardar los registros antropométricos:", e);
      setValidacionError(
        "No se pudo guardar: el almacenamiento del navegador está lleno. Usa la app de escritorio o libera espacio.",
      );
      setTimeout(() => setValidacionError(""), 6000);
      return false;
    }
  };

  const guardarDatos = () => {
    if (!datos.peso || !datos.talla) {
      setValidacionError("Completa los campos obligatorios: Peso y Talla.");
      setTimeout(() => setValidacionError(""), 4000);
      return;
    }

    if (!resultados.esPediatrico && (!datos.circunferenciaBraquial || !datos.maximaProtuberanciaBiceps || !datos.pantorrilla)) {
      setValidacionError("Completa los campos obligatorios: CB, Bíceps y Pantorrilla.");
      setTimeout(() => setValidacionError(""), 4000);
      return;
    }

    const registrosRaw = localStorage.getItem("registrosAntropometria");
    const registros = registrosRaw ? JSON.parse(registrosRaw) : [];

    // Fecha de la evaluación elegida por la profesional (por defecto hoy).
    const fechaElegida = datos.fechaEvaluacion
      ? new Date(`${datos.fechaEvaluacion}T12:00:00`)
      : new Date();
    const fechaGuardado = (
      isNaN(fechaElegida.getTime()) ? new Date() : fechaElegida
    ).toISOString();

    const dataToSave: any = {
      ...datos,
      // Mantener compatibilidad con el campo "brazo" legacy
      brazo: datos.circunferenciaBraquial,
      ...resultados,
      pacienteId: esModoVer && registroActual ? registroActual.pacienteId : id,
    };

    if (esModoVer && registroExistenteId) {
        const indice = registros.findIndex((r: any) => String(r.id) === String(registroExistenteId));
      if (indice !== -1) {
        registros[indice] = {
          ...registros[indice],
          ...dataToSave,
          fecha: fechaGuardado,
        };
        if (!guardarRegistrosAntropometricos(registros)) return;
        alert("Registro antropométrico actualizado correctamente");
      }
    } else {
      const nuevo = {
        id: Date.now().toString(),
        ...dataToSave,
        fecha: fechaGuardado,
      };
      registros.push(nuevo);
      if (!guardarRegistrosAntropometricos(registros)) return;
      // Si se vino de "Crear nuevo y vincular" en Consultas, asociar el registro.
      const vp = (location.state as any)?.vinculoPendiente;
      if (vp?.consultaId) {
        vincularRegistroCreado(
          String(nuevo.pacienteId || id),
          String(vp.consultaId),
          "antropometria",
          nuevo.id,
          nuevo.fecha
        );
      }
      alert("Datos antropométricos guardados correctamente");
    }

    const pacienteIdFinal = pacienteIdNavegacion;

    // Saltar protección tras guardar exitoso
    confirm.skipOnce();
    navigate(`/admin/paciente/antropometria/${pacienteIdFinal}`, {
      state: { volverA: (location.state as any)?.volverA },
    });
  };

  if (loading) {
    return (
      <div className="flex w-full items-center justify-center p-10">
        <div className="text-lg font-semibold text-gray-600">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex items-center gap-4">
        <button
          onClick={irAtras}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
            {nombrePaciente}
          </h2>
          <p className="text-sm text-gray-600">
            {esModoVer ? "Ver Registro Antropométrico" : "Evaluación Antropométrica"} -
            Expediente ID: {pacienteIdNavegacion || "—"}
          </p>
      </div>

      {resultados.esPediatrico && (
        <span className="flex items-center gap-1 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
          <MdChildCare className="h-4 w-4" /> Paciente Pediátrico
        </span>
      )}
    </div>

    <div className="mt-3 grid h-full w-full grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="lg:col-span-2">
          <Card extra="w-full h-full p-4">
            <div className="mb-6 flex items-center gap-2">
              <MdAccessibility className="h-8 w-8 text-brand-500" />
              <h4 className="text-xl font-bold text-navy-700 dark:text-white">
                Evaluación Antropométrica
              </h4>
            </div>

            <div className="mb-6">
              <h5 className="mb-4 text-lg font-semibold text-navy-700 dark:text-white">
                Datos Básicos
              </h5>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Peso (kg) *
                  </label>
                  <input
                    type="number"
                    name="peso"
                    value={datos.peso}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                    placeholder="Ej: 70.5"
                    step="0.1"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Talla (cm) *
                  </label>
                  <input
                    type="number"
                    name="talla"
                    value={datos.talla}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                    placeholder="Ej: 170"
                    step="0.1"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Fecha de evaluación
                  </label>
                  <input
                    type="date"
                    name="fechaEvaluacion"
                    value={datos.fechaEvaluacion}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Por defecto hoy; puedes cambiarla para registrar pacientes antiguos.
                  </p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Fecha de nacimiento
                  </label>
                  <input
                    type="date"
                    name="fechaNacimiento"
                    value={datos.fechaNacimiento}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                    placeholder="YYYY-MM-DD"
                  />
                  <p className="mt-1 text-xs text-gray-400">La edad se calcula automáticamente.</p>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Edad (años)
                  </label>
                  <input
                    type="number"
                    name="edad"
                    value={datos.edad}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                    placeholder="Ej: 30"
                  />
                  {(() => {
                    const nac = datos.fechaNacimiento ? new Date(datos.fechaNacimiento + "T00:00:00") : null;
                    if (!nac || isNaN(nac.getTime()) || resultados.edadMeses <= 0) return null;
                    const anios = Math.floor(resultados.edadMeses / 12);
                    const meses = resultados.edadMeses % 12;
                    if (anios >= 20) return null;
                    return (
                      <p className="mt-1 text-xs text-brand-600">
                        {anios} {anios === 1 ? "año" : "años"}
                        {meses > 0 && ` y ${meses} ${meses === 1 ? "mes" : "meses"}`}
                      </p>
                    );
                  })()}
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Sexo *
                  </label>
                  <select
                    name="sexo"
                    value={datos.sexo}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  >
                    <option value="masculino">Masculino</option>
                    <option value="femenino">Femenino</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h5 className="mb-4 text-lg font-semibold text-navy-700 dark:text-white">
                Circunferencias (cm)
              </h5>
              {resultados.esPediatrico ? (
                <>
                  <p className="mb-3 text-xs text-gray-500">
                    En pacientes pediátricos se registra la circunferencia de cintura.
                    Abre &quot;Antropometría completa&quot; para registrar el resto de las circunferencias y los pliegues.
                    {resultados.edadMeses > 0 && resultados.edadMeses <= 36 && " Se registra el perímetro cefálico hasta los 3 años de vida."}
                  </p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {!mostrarPlieguesPediatricos && (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Circunferencia de Cintura
                      </label>
                      <input
                        type="number"
                        name="cintura"
                        value={datos.cintura}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 55"
                        step="0.1"
                      />
                    </div>
                    )}
                    {resultados.edadMeses > 0 && resultados.edadMeses <= 36 && (
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                          Circunferencia Cefálica (Perímetro Cefálico)
                        </label>
                        <input
                          type="number"
                          name="circunferenciaCefalica"
                          value={datos.circunferenciaCefalica}
                          onChange={handleChange}
                          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                          placeholder="Ej: 45"
                          step="0.1"
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="mb-3 text-xs text-gray-500">
                    La circunferencia braquial y la máxima protuberancia del bíceps
                    representan la reserva proteica del paciente. La circunferencia
                    braquial sirve como referencia visual: si es menor que la máxima
                    protuberancia del bíceps, podría indicar disminución de masa
                    muscular.
                  </p>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Circunferencia Braquial (CB) *
                      </label>
                      <input
                        type="number"
                        name="circunferenciaBraquial"
                        value={datos.circunferenciaBraquial}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 32"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Máx. Protuberancia del Bíceps *
                      </label>
                      <input
                        type="number"
                        name="maximaProtuberanciaBiceps"
                        value={datos.maximaProtuberanciaBiceps}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 28"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Cintura
                      </label>
                      <input
                        type="number"
                        name="cintura"
                        value={datos.cintura}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 80"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Cadera
                      </label>
                      <input
                        type="number"
                        name="cadera"
                        value={datos.cadera}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 95"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Muslo
                      </label>
                      <input
                        type="number"
                        name="muslo"
                        value={datos.muslo}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 55"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Muñeca
                      </label>
                      <input
                        type="number"
                        name="muneca"
                        value={datos.muneca}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 16"
                        step="0.1"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                        Pantorrilla *
                      </label>
                      <input
                        type="number"
                        name="pantorrilla"
                        value={datos.pantorrilla}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                        placeholder="Ej: 33"
                        step="0.1"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            {resultados.esPediatrico && (
              <div className="mb-6 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setMostrarPlieguesPediatricos((v) => !v)}
                  className="flex w-full items-center justify-between gap-3 text-left"
                >
                  <span className="flex items-center gap-2 text-lg font-semibold text-navy-700 dark:text-white">
                    <MdAccessibility className="h-5 w-5 text-brand-500" />
                    Antropometría completa
                  </span>
                  <MdExpandMore
                    className={`h-6 w-6 text-brand-500 transition-transform ${
                      mostrarPlieguesPediatricos ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <p className="mt-2 text-xs text-gray-500">
                  Para pacientes deportistas o cuando se requiera estimar el % de
                  grasa y masa magra. No es obligatorio en todos los casos
                  pediátricos.
                </p>
                {mostrarPlieguesPediatricos && (
                  <div className="mt-4">
                    <h5 className="mb-3 text-base font-semibold text-navy-700 dark:text-white">
                      Circunferencias (cm)
                    </h5>
                    <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                      {[
                        { name: "circunferenciaBraquial", label: "Circunferencia Braquial (CB)" },
                        { name: "maximaProtuberanciaBiceps", label: "Máx. Protuberancia del Bíceps" },
                        { name: "cintura", label: "Cintura" },
                        { name: "cadera", label: "Cadera" },
                        { name: "muslo", label: "Muslo" },
                        { name: "muneca", label: "Muñeca" },
                        { name: "pantorrilla", label: "Pantorrilla" },
                      ].map((c) => (
                        <div key={c.name}>
                          <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                            {c.label}
                          </label>
                          <input
                            type="number"
                            name={c.name}
                            value={(datos as any)[c.name]}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                            placeholder="Ej: 25"
                            step="0.1"
                          />
                        </div>
                      ))}
                    </div>

                    <h5 className="mb-3 text-base font-semibold text-navy-700 dark:text-white">
                      Pliegues Cutáneos (mm)
                    </h5>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {[
                        { name: "tricipital", label: "Tricipital" },
                        { name: "bicipital", label: "Bicipital" },
                        { name: "subescapular", label: "Subescapular" },
                        { name: "suprailiaco", label: "Suprailíaco" },
                      ].map((p) => (
                        <div key={p.name}>
                          <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                            {p.label}
                          </label>
                          <input
                            type="number"
                            name={p.name}
                            value={(datos as any)[p.name]}
                            onChange={handleChange}
                            className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                            placeholder="Ej: 12"
                            step="0.1"
                          />
                        </div>
                      ))}
                    </div>
                    <p className="mt-2 text-xs text-gray-500">
                      Complete los 4 pliegues para calcular el % de grasa y la masa
                      magra.
                    </p>
                  </div>
                )}
              </div>
            )}

            {!resultados.esPediatrico && (
            <div className="mb-6">
              <h5 className="mb-4 text-lg font-semibold text-navy-700 dark:text-white">
                Pliegues Cutáneos (mm) *
              </h5>
              <p className="mb-4 text-sm text-gray-500">
                Todos los pliegues son obligatorios para calcular el porcentaje de grasa corporal.
              </p>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { name: "tricipital", label: "Tricipital" },
                  { name: "bicipital", label: "Bicipital" },
                  { name: "subescapular", label: "Subescapular" },
                  { name: "suprailiaco", label: "Suprailíaco" },
                ].map((p) => (
                  <div key={p.name}>
                    <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                      {p.label} *
                    </label>
                    <input
                      type="number"
                      name={p.name}
                      value={(datos as any)[p.name]}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                      placeholder="Ej: 12"
                      step="0.1"
                    />
                  </div>
                ))}
              </div>
            </div>
            )}

            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                <MdAssignment className="h-6 w-6 text-brand-500" />
                <h5 className="text-lg font-semibold text-navy-700 dark:text-white">
                  Diagnóstico Nutricional Integrado
                </h5>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-600 dark:text-gray-400">
                    Resumen de la consulta y material entregado
                  </label>
                  <textarea
                    name="resumenConsulta"
                    value={datos.resumenConsulta}
                    onChange={handleChange}
                    rows={5}
                    placeholder="Describa brevemente lo realizado en la consulta y el material didáctico/de apoyo entregado al paciente (varía según la patología)."
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white resize-none"
                  />
                </div>
              </div>
            </div>

            <div className="mb-6">
              <div className="mb-3 flex items-center gap-2">
                <MdAssignment className="h-6 w-6 text-brand-500" />
                <h5 className="text-lg font-semibold text-navy-700 dark:text-white">
                  Metas 
                </h5>
              </div>
              <textarea
                name="metas"
                value={datos.metas}
                onChange={handleChange}
                rows={4}
                placeholder="Establezca metas y objetivos para el paciente"
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-navy-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white resize-none"
              />
            </div>

            {validacionError && (
              <div className="mb-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-900/10">
                <MdWarning className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-500" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-800 dark:text-amber-200">Campos obligatorios</p>
                  <p className="text-xs text-amber-700 dark:text-amber-300">{validacionError}</p>
                </div>
                <button onClick={() => setValidacionError("")} className="text-amber-400 hover:text-amber-600">
                  <MdWarning className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              onClick={guardarDatos}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition-all hover:bg-brand-600 active:bg-brand-700"
            >
              <MdSave className="h-5 w-5" />
              {esModoVer ? "Actualizar Registro" : "Guardar Evaluación"}
            </button>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card extra="w-full h-full p-4">
            <div className="mb-6 flex items-center gap-2">
              <MdCalculate className="h-8 w-8 text-brand-500" />
              <h4 className="text-xl font-bold text-navy-700 dark:text-white">
                Resultados
              </h4>
            </div>

            {!resultados.esPediatrico && (
              <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    IMC
                  </span>
                  <MdPerson className="h-5 w-5 text-brand-500" />
                </div>
                <div className="mb-1 text-3xl font-bold text-navy-700 dark:text-white">
                  {resultados.imc > 0 ? resultados.imc : "--"}
                </div>
                <div className={`text-sm font-medium ${resultados.colorIMC}`}>
                  {resultados.clasificacionIMC || "Ingrese peso y talla"}
                </div>
              </div>
            )}

            {resultados.esPediatrico && resultados.zScorePrincipal !== undefined && (
              <div className="mb-6 rounded-xl bg-orange-50 p-4 dark:bg-orange-900/10">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-orange-700 dark:text-orange-300">
                    Puntaje Z real · {resultados.indicadorUsado || "Indicador OMS"}
                  </span>
                  <MdChildCare className="h-5 w-5 text-orange-500" />
                </div>
                <div className="mb-1 text-3xl font-bold text-navy-700 dark:text-white">
                  {resultados.zScorePrincipal}
                </div>
                <div className="flex items-center gap-2 text-sm font-medium text-orange-600 dark:text-orange-400">
                  <span>{resultados.clasificacionZScore || "--"}</span>
                  {resultados.registroDETexto && (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:bg-orange-900/40 dark:text-orange-300">
                      Registro: {resultados.registroDETexto}
                    </span>
                  )}
                </div>
                {resultados.edadMeses >= 61 &&
                  parseFloat(datos.peso) > 0 &&
                  parseFloat(datos.talla) > 0 && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    IMC calculado: <span className="font-bold text-navy-700 dark:text-white">
                      {(parseFloat(datos.peso) / Math.pow(parseFloat(datos.talla) / 100, 2)).toFixed(2)} kg/m²
                    </span>
                  </div>
                )}
                {resultados.edadMeses > 0 && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    Edad exacta: <span className="font-bold text-navy-700 dark:text-white">
                      {Math.floor(resultados.edadMeses / 12)} años y {resultados.edadMeses % 12} meses
                    </span>
                  </div>
                )}
                {resultados.zScoreTallaEdad !== undefined && (
                  <div className="mt-3 border-t border-orange-200 pt-3 dark:border-orange-700">
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      Talla/Edad: <span className="font-bold text-navy-700 dark:text-white">{resultados.zScoreTallaEdad}</span> ({resultados.clasificacionTalla})
                    </div>
                    {resultados.zScoreTallaEdad > 3 && (
                      <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300">
                        Talla muy por encima de la referencia. Verifique la medición y la fecha de nacimiento.
                      </p>
                    )}
                  </div>
                )}
                {resultados.cinturaClasificacion && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    Cintura: <span className="font-bold text-navy-700 dark:text-white">{datos.cintura} cm</span> — {resultados.cinturaClasificacion} ({resultados.cinturaPercentil})
                    <div className="mt-1 text-[10px] text-gray-400">Referencia: Fernández et al. · percentiles PC/E.</div>
                  </div>
                )}
                {resultados.pcCefalicoClasificacion && (
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                    Perímetro cefálico:{" "}
                    <span className="font-bold text-navy-700 dark:text-white">{datos.circunferenciaCefalica} cm</span> —{" "}
                    {resultados.pcCefalicoClasificacion} (Z ≈ {resultados.pcCefalicoZ}, registro: {resultados.pcCefalicoRegistro})
                    <div className="mt-1 text-[10px] text-gray-400">
                      PCe/E · MINSAL Chile 2018 · hasta 3 años.
                    </div>
                  </div>
                )}
                <p className="mt-3 border-t border-orange-200 pt-2 text-[10px] text-gray-500 dark:border-orange-700 dark:text-gray-400">
                  Referencia: MINSAL Chile 2018 · OMS 2006/2007 · estándares LMS 0–19 años.
                </p>
              </div>
            )}

            <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/20">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                   Rango de peso de referencia
                </span>
                <MdAccessibility className="h-5 w-5 text-brand-500" />
              </div>
              {resultados.rangoPesoIdealMin > 0 ? (
                <>
                  <div className="text-2xl font-bold text-navy-700 dark:text-white">
                    {resultados.rangoPesoIdealMin} - {resultados.rangoPesoIdealMax} kg
                  </div>
                  <div className="text-sm text-gray-500">
                     Promedio: {resultados.pesoIdealPromedio} kg
                  </div>
                  <div className="text-xs text-gray-400">
                     {resultados.esPediatrico
                       ? `OMS/MINSAL Chile · ${resultados.edadMeses < 12 ? "peso/edad" : resultados.edadMeses < 24 ? "peso/longitud" : resultados.edadMeses < 61 ? "peso/estatura" : "IMC/edad"} · rango Z -1 a +1`
                      : parseInt(datos.edad, 10) >= 60
                      ? "Rango por IMC 22–27 para adulto mayor"
                      : "Rango por IMC 18,5–24,9"}
                  </div>
                </>
              ) : (
                <div className="text-sm text-gray-400">Ingrese talla</div>
              )}
            </div>

            {/* Área muscular y grasa del brazo: AB, CMB, AMB, AGB y AMBc */}
            <div className="mb-6 rounded-xl border border-teal-200 bg-teal-50 p-4 dark:border-teal-700 dark:bg-teal-900/10">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-teal-800 dark:text-teal-300">
                  Área muscular y grasa del brazo
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                  <input
                    type="checkbox"
                    checked={!!resultados.aplicarCorreccionAMB}
                    onChange={(e) =>
                      setResultados((prev) => ({ ...prev, aplicarCorreccionAMB: e.target.checked }))
                    }
                    className="accent-teal-600"
                  />
                  Aplicar corrección AMBc
                </label>
              </div>

              {resultados.areasBrazo ? (
                (() => {
                  const areas = resultados.areasBrazo!;
                  const edadAnos =
                    resultados.edadMeses > 0
                      ? resultados.edadMeses / 12
                      : parseFloat(datos.edad) || 0;
                  const clasif = clasificarAreasBrazo(areas, datos.sexo, edadAnos);
                  const fila = (
                    etiqueta: string,
                    valor: string,
                    ind?: "cmb" | "amb" | "agb",
                  ) => (
                    <div
                      key={etiqueta}
                      className="flex items-center justify-between gap-2 rounded-lg border border-teal-100 bg-white px-3 py-2 text-xs dark:border-teal-800 dark:bg-navy-800"
                    >
                      <span className="font-medium text-gray-600 dark:text-gray-400">
                        {etiqueta}
                      </span>
                      <span className="text-right">
                        <span className="font-bold text-navy-700 dark:text-white">{valor}</span>
                        {ind && (
                          <span className="ml-2 text-[10px] text-gray-500 dark:text-gray-400">
                            {clasif[ind]?.banda
                              ? `${clasif[ind]!.banda}${
                                  clasif[ind]!.percentilEstimado !== null
                                    ? ` · p${clasif[ind]!.percentilEstimado}`
                                    : ""
                                }`
                              : "Referencia no disponible"}
                          </span>
                        )}
                      </span>
                    </div>
                  );
                  return (
                    <>
                      {fila("Área total del brazo (AB)", `${areas.ab} cm²`)}
                      {fila("Circ. muscular del brazo (CMB)", `${areas.cmb} cm`, "cmb")}
                      {fila("Área muscular del brazo (AMB)", `${areas.amb} cm²`, "amb")}
                      {fila("Área grasa del brazo (AGB)", `${areas.agb} cm²`, "agb")}
                      {areas.ambc !== undefined &&
                        fila("Área muscular corregida (AMBc)", `${areas.ambc} cm²`)}
                      {areas.correccionAplicada && (
                        <p className="mt-1 text-[10px] text-teal-700 dark:text-teal-400">
                          Corrección aplicada: {areas.correccionAplicada}
                        </p>
                      )}
                      {areas.revisarMediciones && (
                        <p className="mt-1 rounded bg-red-50 p-1.5 text-[10px] font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-300">
                          Valor negativo (AGB/CMB): revisar las mediciones antes de interpretar.
                        </p>
                      )}
                      <p className="mt-1.5 text-[10px] text-gray-500 dark:text-gray-400">
                        Referencia:{" "}
                        {clasif.cmb?.fuente ?? clasif.amb?.fuente ?? clasif.agb?.fuente ??
                          "Frisancho 1981 — sin tabla para esta edad"}
                        {" · "}PT convertido de mm a cm (PT/10)
                      </p>
                    </>
                  );
                })()
              ) : (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {resultados.areasBrazoError ||
                    "Ingrese circunferencia braquial y pliegue tricipital para calcular AB, CMB, AMB y AGB."}
                </p>
              )}
            </div>

            {false && !resultados.esPediatrico && resultados.pesoMinimoReferenciaEnergetica > 0 && (
              <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-700 dark:bg-brand-900/20">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                    Referencias para cálculo energético
                  </span>
                  <MdCalculate className="h-5 w-5 text-brand-500" />
                </div>
                <div className="text-lg font-bold text-navy-700 dark:text-white">
                  {resultados.pesoMinimoReferenciaEnergetica}–{resultados.pesoMaximoReferenciaEnergetica} kg
                </div>
                <p className="text-xs text-brand-700 dark:text-brand-300">
                  IMC 18,5–24,9 × talla². Son referencias calculadas, no un “peso ideal”. En el Plan se elige cuál usar.
                </p>
              </div>
            )}

            {!resultados.esPediatrico && (
            <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  Relación C/C
                </span>
                <MdAccessibility className="h-5 w-5 text-brand-500" />
              </div>
              <div className="mb-1 text-3xl font-bold text-navy-700 dark:text-white">
                {resultados.relacionCC > 0 ? resultados.relacionCC : "--"}
              </div>
              <div className={`text-sm font-medium ${resultados.colorCC}`}>
                {resultados.clasificacionCC || "Ingrese cintura y cadera"}
              </div>
              {parseFloat(datos.cintura) > 0 && (
                <div className="mt-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-navy-900">
                  <span className="text-gray-500">Riesgo CV (cintura): </span>
                  {(() => {
                    const c = parseFloat(datos.cintura);
                    const muyAlto = (datos.sexo === "masculino" && c >= 102) || (datos.sexo === "femenino" && c >= 88);
                    const alto = (datos.sexo === "masculino" && c >= 94) || (datos.sexo === "femenino" && c >= 80);
                    if (muyAlto) {
                      return <span className="font-bold text-red-600">Muy alto (IDF)</span>;
                    }
                    if (alto) {
                      return <span className="font-bold text-amber-600">Alto (ATP III)</span>;
                    }
                    return <span className="font-bold text-green-600">Bajo</span>;
                  })()}
                  <span className="ml-1 text-gray-400">
                    (H: &lt;94 bajo, 94-102 alto, ≥102 muy alto | M: &lt;80 bajo, 80-88 alto, ≥88 muy alto)
                  </span>
                </div>
              )}
            </div>
            )}

            {!resultados.esPediatrico && resultados.indiceContextura > 0 && (
              <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                    Índice de Contextura
                  </span>
                  <MdPerson className="h-5 w-5 text-brand-500" />
                </div>
                <div className="mb-1 text-3xl font-bold text-navy-700 dark:text-white">
                  {resultados.indiceContextura}
                </div>
                <div className="text-sm font-medium">
                  Contextura:{" "}
                  <span className={
                    resultados.clasificacionContextura === "Pequeña"
                      ? "text-blue-500"
                      : resultados.clasificacionContextura === "Mediana"
                        ? "text-green-500"
                        : "text-purple-500"
                  }>
                    {resultados.clasificacionContextura}
                  </span>
                </div>
                <div className="mt-2 rounded-lg bg-white px-3 py-2 text-xs dark:bg-navy-900">
                  <span className="text-gray-500">
                    Talla ÷ Muñeca · {datos.sexo === "masculino" ? "H: >10.4 Pequeña, 9.6-10.4 Mediana, <9.6 Grande" : "M: >11.0 Pequeña, 10.1-11.0 Mediana, <10.1 Grande"}
                  </span>
                </div>
              </div>
            )}

            {!resultados.esPediatrico && resultados.alertaBicepsVsCB && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 dark:border-red-700 dark:bg-red-900/10">
                <div className="flex items-center gap-2">
                  <MdWarning className="h-4 w-4 flex-shrink-0 text-red-500" />
                  <p className="text-[11px] leading-tight text-red-600 dark:text-red-400">
                    {resultados.alertaBicepsVsCB}
                  </p>
                </div>
              </div>
            )}

            {(!resultados.esPediatrico || mostrarPlieguesPediatricos) && (
              <>
                <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Densidad Corporal
                    </span>
                    <MdPerson className="h-5 w-5 text-brand-500" />
                  </div>
                  <div className="text-3xl font-bold text-navy-700 dark:text-white">
                    {resultados.densidadCorporal > 0
                      ? resultados.densidadCorporal
                      : "--"}
                  </div>
                  <div className="text-sm text-gray-500">
                    g/cm³ (Durnin y Womersley)
                  </div>
                </div>

                <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      % Grasa Corporal
                    </span>
                    <MdPerson className="h-5 w-5 text-brand-500" />
                  </div>
                  <div className="text-2xl font-bold text-navy-700 dark:text-white">
                    {resultados.grasaCorporal > 0
                      ? `${resultados.grasaCorporal}%`
                      : "--"}
                  </div>
                  {!resultados.esPediatrico && (
                    <div className="text-sm font-medium text-brand-600 dark:text-brand-400">
                      {resultados.clasificacionGrasa || "Complete todos los datos"}
                    </div>
                  )}
                </div>

                <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Masa Magra
                    </span>
                    <MdPerson className="h-5 w-5 text-brand-500" />
                  </div>
                  <div className="text-3xl font-bold text-navy-700 dark:text-white">
                    {resultados.masaMagra > 0
                      ? `${resultados.masaMagra} kg`
                      : "--"}
                  </div>
                  <div className="text-sm text-gray-500">Calculada automáticamente</div>
                </div>

                {!resultados.esPediatrico && (
                <div className="mb-6 rounded-xl bg-brand-50 p-4 dark:bg-brand-900/20">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-semibold text-brand-700 dark:text-brand-300">
                      Composición Corporal Ideal
                    </span>
                    <MdRestaurantMenu className="h-5 w-5 text-brand-500" />
                  </div>
                  {resultados.masaMagraIdealKg > 0 ? (
                    <>
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-xs font-medium uppercase text-gray-500">
                          Masa magra ideal
                        </span>
                        <span className="text-xl font-bold text-navy-700 dark:text-white">
                          {resultados.masaMagraIdealKg} kg
                        </span>
                      </div>
                      <div className="mb-2 flex items-baseline justify-between">
                        <span className="text-xs font-medium uppercase text-gray-500">
                          Grasa ideal
                        </span>
                        <span className="text-xl font-bold text-navy-700 dark:text-white">
                          {resultados.grasaIdealKg} kg
                        </span>
                      </div>
                      <div className="mb-2 flex items-baseline justify-between border-t border-brand-200 pt-2 dark:border-brand-700">
                        <span className="text-xs font-medium uppercase text-gray-500">
                          Peso total ideal
                        </span>
                        <span className="text-lg font-bold text-brand-700 dark:text-brand-300">
                          {resultados.pesoTotalIdeal} kg
                        </span>
                      </div>
                      <div className="rounded-lg bg-white/60 p-2 text-xs text-gray-600 dark:bg-navy-800/40 dark:text-gray-300">
                        <p>
                          <strong>FFMI bueno:</strong> ≥ {resultados.ffmiMinBueno} kg/m²
                        </p>
                        <p>
                          <strong>% Grasa ideal:</strong> {resultados.grasaIdealPorcentaje}%
                        </p>
                        <p className="mt-1 italic">
                          Masa magra = FFMI × talla² = {resultados.masaMagraIdealKg} kg
                        </p>
                      </div>
                    </>
                  ) : (
                    <div className="text-sm text-gray-400">
                      Ingrese talla y sexo
                    </div>
                  )}
                </div>
                )}

                <div className="mb-6 rounded-xl bg-gray-50 p-4 dark:bg-navy-800">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      FFMI actual
                    </span>
                    <MdAccessibility className="h-5 w-5 text-brand-500" />
                  </div>
                  <div className="text-3xl font-bold text-navy-700 dark:text-white">
                    {resultados.ffmi > 0 ? resultados.ffmi : "--"}
                  </div>
                  {!resultados.esPediatrico && (
                    <div className={`text-sm font-medium ${resultados.colorFFMI}`}>
                      {resultados.clasificacionFFMI || "Complete pliegues"}
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="mb-4 rounded-xl bg-blue-50 p-4 dark:bg-navy-700">
              <h6 className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
                {resultados.esPediatrico
                  ? "Referencias IMC/E — Z-Scores (OMS)"
                  : "Referencias IMC (OMS)"}
              </h6>
              {resultados.esPediatrico ? (
                <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                  <li>• &lt; -3 DE: Desnutrición severa</li>
                  <li>• -3 a -2 DE: Desnutrición</li>
                  <li>• -2 a -1 DE: Riesgo de desnutrición</li>
                  <li>• -1 a +1 DE: Eutrófico (normal)</li>
                  <li>• +1 a +2 DE: Sobrepeso</li>
                  <li>• +2 a +3 DE: Obesidad</li>
                  <li>• &gt; +3 DE: Obesidad severa</li>
                </ul>
              ) : (
                <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                  <li>• &lt; 18.5: Bajo peso</li>
                  <li>• 18.5 - 24.9: Normal</li>
                  <li>• 25 - 29.9: Sobrepeso</li>
                  <li>• 30 - 34.9: Obesidad I</li>
                  <li>• 35 - 39.9: Obesidad II</li>
                  <li>• ≥ 40: Obesidad III</li>
                </ul>
              )}
            </div>

            <div className="mb-4 rounded-xl bg-blue-50 p-4 dark:bg-navy-700">
              <h6 className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
                CB — Reserva Proteica
              </h6>
              <p className="mb-1 text-[10px] font-semibold uppercase text-gray-500">
                Frisancho — percentiles p10 / p25 por edad y sexo (1-74.9 años)
              </p>
              <ul className="mb-2 space-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                <li>• Disminuida: CB &lt; percentil 10</li>
                <li>• Límite: CB entre p10 y p25</li>
                <li>• Adecuada: CB &gt; percentil 25</li>
                <li>• Ejemplo (hombres 25-34): &lt;28,2 | 28,2-30,0 | &gt;30,0 cm</li>
              </ul>
              <p className="mb-1 text-[10px] font-semibold uppercase text-gray-500">
                ESPEN (adultos ≥65 años)
              </p>
              <ul className="space-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                <li>• Hombres: riesgo &lt;27 cm</li>
                <li>• Mujeres: riesgo &lt;26 cm</li>
              </ul>
            </div>

            <div className="mb-4 rounded-xl bg-blue-50 p-4 dark:bg-navy-700">
              <h6 className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
                Circunferencia de Pantorrilla
              </h6>
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                <li>• Hombres: Reducida &lt;34 cm</li>
                <li>• Mujeres: Reducida &lt;33 cm</li>
              </ul>
            </div>

            <div className="mb-4 rounded-xl bg-blue-50 p-4 dark:bg-navy-700">
              <h6 className="mb-2 text-sm font-semibold text-navy-700 dark:text-white">
                FFMI
              </h6>
              <p className="mb-1 text-[10px] font-semibold uppercase text-gray-500">
                Hombres
              </p>
              <ul className="mb-2 space-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                <li>• &lt;17: bajo (déficit masa magra)</li>
                <li>• 17-19: promedio</li>
                <li>• 19-22: bueno (mínimo 20)</li>
                <li>• &gt;22: alto</li>
              </ul>
              <p className="mb-1 text-[10px] font-semibold uppercase text-gray-500">
                Mujeres
              </p>
              <ul className="space-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                <li>• &lt;14-15: bajo (déficit masa magra)</li>
                <li>• 15-17: promedio</li>
                <li>• 17-19: bueno (mínimo 18)</li>
                <li>• &gt;19: alto</li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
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

export default Antropometria;
