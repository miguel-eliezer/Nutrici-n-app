import { useState, useEffect } from "react";
import { edadAnios } from "utils/edadPaciente";

interface PacienteInfo {
  id: string;
  nombre: string;
  edad: string;
  fechaNacimiento?: string;
  sexo: string;
  preferencias?: string;
  aversiones?: string;
  escalaBristol?: string;
  medicamentos?: string;
  calidadSueno?: string;
  ansiedadAlimentaria?: string;
  habitos?: any;
  sintomas?: any;
  entrenamientos?: any[];
  /** Antecedentes patológicos personales (para cruce clínico del PDF §3). */
  app?: Record<string, boolean>;
  /** Sintomatología y funciones fisiológicas (ficha del PDF). */
  sintomatologia?: import("data/sintomatologia").Sintomatologia;
  /** Estilo de vida (para generar sugerencias de puntos a mejorar). */
  colorOrina?: string;
  frecuenciaEvacuaciones?: string;
  detallesSintomas?: string;
}

interface AntropometriaInfo {
  peso: number;
  talla: number;
  imc: number;
  clasificacionIMC: string;
  cintura: number;
  grasaCorporal: number;
  masaMagra: number;
  ffmi: number;
  diagnosticoAntropometrico?: string;
  metas?: string;
  subescapular?: number;
  suprailiaco?: number;
  bicipital?: number;
  braquial?: number;
}

interface UsePlanPacienteReturn {
  paciente: PacienteInfo | null;
  antropometria: AntropometriaInfo | null;
  anamnesis: any | null;
  loading: boolean;
  error: string;
}

export function usePlanPaciente(pacienteId: string | undefined): UsePlanPacienteReturn {
  const [paciente, setPaciente] = useState<PacienteInfo | null>(null);
  const [antropometria, setAntropometria] = useState<AntropometriaInfo | null>(null);
  const [anamnesis, setAnamnesis] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pacienteId) {
      setLoading(false);
      setError("ID de paciente no proporcionado.");
      return;
    }

    const rawHistorias = localStorage.getItem("historiasClinicas");
    const historias = rawHistorias ? JSON.parse(rawHistorias) : [];
    const historia = Array.isArray(historias)
      ? historias.find((p: any) => String(p.id) === String(pacienteId))
      : historias[pacienteId];

    if (!historia) {
      setLoading(false);
      setError("Paciente no encontrado.");
      return;
    }

    const edadCalculada = edadAnios(historia.fechaNacimiento, historia.edad);
    setPaciente({
      id: String(historia.id),
      nombre: historia.nombre || "",
      edad: edadCalculada !== null ? String(edadCalculada) : String(historia.edad || ""),
      fechaNacimiento: historia.fechaNacimiento || "",
      sexo: historia.sexo || "masculino",
      preferencias: historia.preferencias || "",
      aversiones: historia.aversiones || "",
      escalaBristol: historia.escalaBristol || "",
      medicamentos: historia.medicamentos || "",
      calidadSueno: historia.calidadSueno?.calidad || historia.calidadSueno || "",
      ansiedadAlimentaria: historia.ansiedadAlimentaria?.activo
        ? "frecuente"
        : "",
      habitos: historia.habitos || {},
      sintomas: historia.sintomas || {},
      entrenamientos: historia.entrenamientos || [],
      app: historia.app || {},
      sintomatologia: historia.sintomatologia || undefined,
      colorOrina: historia.colorOrina || "",
      frecuenciaEvacuaciones: historia.frecuenciaEvacuaciones || "",
      detallesSintomas: historia.detallesSintomas || "",
    });

    const rawRegistros = localStorage.getItem("registrosAntropometria");
    const registros = rawRegistros ? JSON.parse(rawRegistros) : [];
    const delPaciente = Array.isArray(registros)
      ? registros
          .filter((r: any) => String(r.pacienteId) === String(pacienteId))
          .sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          )
      : [];

    if (delPaciente.length > 0) {
      const ultimo = delPaciente[0];
      setAntropometria({
        peso: Number(ultimo.peso) || 0,
        talla: Number(ultimo.talla) || 0,
        imc: Number(ultimo.imc) || 0,
        clasificacionIMC: ultimo.clasificacionIMC || "",
        cintura: Number(ultimo.cintura) || 0,
        grasaCorporal: Number(ultimo.grasaCorporal) || 0,
        masaMagra: Number(ultimo.masaMagra) || 0,
        ffmi: Number(ultimo.ffmi) || 0,
        diagnosticoAntropometrico: ultimo.diagnosticoAntropometrico || "",
        metas: ultimo.metas || "",
        subescapular: Number(ultimo.subescapular) || undefined,
        suprailiaco: Number(ultimo.suprailiaco) || undefined,
        bicipital: Number(ultimo.bicipital) || undefined,
        braquial: Number(ultimo.circunferenciaBraquial ?? ultimo.brazo) || undefined,
      });
    }

    const rawAnamnesis = localStorage.getItem(
      "anamnesisAlimentariaHistorial_" + pacienteId
    );
    if (rawAnamnesis) {
      try {
        const lista = JSON.parse(rawAnamnesis);
        if (Array.isArray(lista) && lista.length > 0) {
          lista.sort(
            (a: any, b: any) =>
              new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
          );
          setAnamnesis(lista[0]);
        }
      } catch {
        setAnamnesis(null);
      }
    }

    setLoading(false);
  }, [pacienteId]);

  return { paciente, antropometria, anamnesis, loading, error };
}

export type { PacienteInfo, AntropometriaInfo };
