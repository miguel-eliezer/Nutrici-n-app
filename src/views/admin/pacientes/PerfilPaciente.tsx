import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import {
  MdAssignment,
  MdStraighten,
  MdRestaurantMenu,
  MdArrowBack,
  MdChildCare,
  MdPerson,
  MdPictureAsPdf,
} from "react-icons/md";
import { esPediatrico } from "config/antropometriaReglas";
import { generarPDFConsulta } from "utils/generarPDFConsulta";
import { generarPlanNutricional } from "utils/generarPlanNutricional";

const PacientePerfil = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [edadPaciente, setEdadPaciente] = useState<string>("");
  const [ultimoCierre, setUltimoCierre] = useState<{
    resumenConsulta?: string;
    observacionesEnfoque?: string;
    fecha?: string;
  } | null>(null);
  const [anamnesisPreview, setAnamnesisPreview] = useState<{
    fecha: string;
    totalRegistros: number;
    nTiemposComida: number;
    nAlimentosFrecuentes: number;
  } | null>(null);
  const [generandoPlan, setGenerandoPlan] = useState(false);

  useEffect(() => {
    const dataRaw = localStorage.getItem("historiasClinicas");
    if (dataRaw) {
      const historias = JSON.parse(dataRaw);
      const encontrado = Array.isArray(historias)
        ? historias.find((p: any) => String(p.id) === String(id))
        : historias[id];

      if (encontrado) {
        setNombrePaciente(encontrado.nombre);
        setEdadPaciente(encontrado.edad || "");
      } else {
        setNombrePaciente("Paciente no encontrado");
      }
    } else {
      setNombrePaciente("Paciente no encontrado");
    }

    // Cargar último cierre de consulta
    const registrosRaw = localStorage.getItem("registrosAntropometria");
    if (registrosRaw && id) {
      const registros = JSON.parse(registrosRaw);
      const delPaciente = registros
        .filter((r: any) => String(r.pacienteId) === String(id))
        .sort(
          (a: any, b: any) =>
            new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
        );
      if (delPaciente.length > 0) {
        const ultimo = delPaciente[0];
        setUltimoCierre({
          resumenConsulta: ultimo.resumenConsulta,
          observacionesEnfoque: ultimo.observacionesEnfoque,
          fecha: ultimo.fecha,
        });
      }
    }

    // Cargar historial de anamnesis (nueva clave) y migración
    const keyHist = "anamnesisAlimentariaHistorial_" + id;
    let lista: any[] = [];
    const rawHist = localStorage.getItem(keyHist);
    if (rawHist) {
      try {
        const parsed = JSON.parse(rawHist);
        if (Array.isArray(parsed)) lista = parsed;
      } catch {
        // ignore
      }
    }
    if (lista.length === 0) {
      const oldRaw = localStorage.getItem("anamnesisAlimentaria_" + id);
      if (oldRaw) {
        try {
          const old = JSON.parse(oldRaw);
          lista = [old];
        } catch {
          // ignore
        }
      }
    }
    if (lista.length > 0) {
      lista.sort(
        (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime(),
      );
      const ultima = lista[0];
      const nTiempos = Array.isArray(ultima.recordatorio24h)
        ? ultima.recordatorio24h.length
        : 0;
      const nAlimentos = Object.values(
        ultima.frecuenciaConsumo?.diasPorSemana ?? {},
      ).filter((v: any) => v > 0).length;
      setAnamnesisPreview({
        fecha: ultima.fecha,
        totalRegistros: lista.length,
        nTiemposComida: nTiempos,
        nAlimentosFrecuentes: nAlimentos,
      });
    }
  }, [id]);

  const esPedi = esPediatrico(parseInt(edadPaciente, 10));

  const secciones = [
    {
      id: "historia",
      titulo: "HISTORIA CLÍNICA NUTRICIONAL",
      descripcion: "Antecedentes, hábitos y motivos de consulta",
      icon: <MdAssignment className="h-12 w-12 text-brand-500" />,
      color: "bg-blue-50",
      ruta: `/admin/paciente/historia/${id}`,
    },
    {
      id: "antropometria",
      titulo: "DATOS ANTROPOMÉTRICOS",
      descripcion: "Peso, medidas corporales y pliegues",
      icon: <MdStraighten className="h-12 w-12 text-green-500" />,
      color: "bg-green-50",
      ruta: `/admin/paciente/antropometria/${id}`,
    },
    {
      id: "anamnesis",
      titulo: "ANAMNESIS ALIMENTARIA",
      descripcion: anamnesisPreview
        ? `Última: ${new Date(anamnesisPreview.fecha).toLocaleDateString(
            "es-ES",
          )} · ${anamnesisPreview.nAlimentosFrecuentes} alimentos`
        : "Recordatorio 24h y frecuencia de consumo",
      icon: <MdRestaurantMenu className="h-12 w-12 text-purple-500" />,
      color: "bg-purple-50",
      ruta: `/admin/paciente/anamnesis/${id}`,
    },
    {
      id: "plan",
      titulo: "PLAN NUTRICIONAL",
      descripcion: "Próximamente",
      icon: <MdRestaurantMenu className="h-12 w-12 text-orange-500" />,
      color: "bg-orange-50",
      ruta: `/admin/paciente/plan/${id}`,
      deshabilitado: true,
    },
  ];

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate("/admin/pacientes")}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => generarPDFConsulta(id!)}
              className="flex items-center gap-2 rounded-xl bg-red-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-red-600"
            >
              <MdPictureAsPdf className="h-4 w-4" /> Descargar PDF
            </button>
            <button
              onClick={async () => {
                setGenerandoPlan(true);
                try {
                  await generarPlanNutricional(id!);
                } finally {
                  setGenerandoPlan(false);
                }
              }}
              disabled={generandoPlan}
              className="flex items-center gap-2 rounded-xl bg-brand-500 px-4 py-2 text-sm font-bold text-white shadow transition hover:bg-brand-600 disabled:opacity-70"
            >
              <MdPictureAsPdf className="h-4 w-4" /> Plan Nutricional
              {generandoPlan && (
                <span className="ml-1 inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              )}
            </button>
            <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
              {nombrePaciente}
            </h2>
            <span
              className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                esPedi
                  ? "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300"
                  : "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
              }`}
            >
              {esPedi ? (
                <>
                  <MdChildCare className="h-4 w-4" /> Pediátrico
                </>
              ) : (
                <>
                  <MdPerson className="h-4 w-4" /> Adulto
                </>
              )}
            </span>
          </div>
          <p className="text-sm text-gray-600">Expediente ID: {id}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4">
        {secciones.map((seccion) => (
          <button
            key={seccion.id}
            onClick={() => !seccion.deshabilitado && navigate(seccion.ruta)}
            disabled={seccion.deshabilitado}
            className={`text-left transition-transform ${
              seccion.deshabilitado
                ? "cursor-not-allowed opacity-50"
                : "hover:scale-105 active:scale-95"
            }`}
          >
            <Card
              extra={`p-6 h-full flex flex-col items-center text-center justify-center border-2 border-transparent ${
                seccion.deshabilitado ? "" : "hover:border-brand-500"
              } transition-all`}
            >
              <div
                className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full ${seccion.color}`}
              >
                {seccion.icon}
              </div>
              <h3 className="mb-2 text-xl font-bold text-navy-700 dark:text-white">
                {seccion.titulo}
              </h3>
              <p className="text-sm text-gray-500">{seccion.descripcion}</p>
            </Card>
          </button>
        ))}
      </div>

      {ultimoCierre && ultimoCierre.resumenConsulta && (
        <Card extra="w-full p-6">
          <h4 className="mb-3 text-base font-bold text-navy-700 dark:text-white">
            Último cierre de consulta
          </h4>
          {ultimoCierre.fecha && (
            <p className="mb-3 text-xs text-gray-500">
              {new Date(ultimoCierre.fecha).toLocaleString("es-ES")}
            </p>
          )}
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-white/10 dark:bg-navy-700">
            <p className="mb-1 text-xs font-bold uppercase text-gray-500">
              Resumen y material
            </p>
            <p className="whitespace-pre-line text-sm text-navy-700 dark:text-white">
              {ultimoCierre.resumenConsulta || "No registrado"}
            </p>
          </div>
        </Card>
      )}

      {anamnesisPreview && (
        <Card extra="w-full p-6">
          <h4 className="mb-3 flex items-center gap-2 text-base font-bold text-navy-700 dark:text-white">
            <MdRestaurantMenu className="h-5 w-5 text-purple-500" />
            Última anamnesis alimentaria
          </h4>
          <p className="mb-3 text-xs text-gray-500">
            Registrada el{" "}
            {new Date(anamnesisPreview.fecha).toLocaleString("es-ES")}
            {anamnesisPreview.totalRegistros > 1 &&
              ` · ${anamnesisPreview.totalRegistros} anamnesis en total`}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-gray-200 bg-purple-50 p-4 dark:border-white/10 dark:bg-navy-700">
              <p className="mb-1 text-xs font-bold uppercase text-gray-500">
                Tiempos de comida (24h)
              </p>
              <p className="text-2xl font-bold text-purple-600">
                {anamnesisPreview.nTiemposComida}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-purple-50 p-4 dark:border-white/10 dark:bg-navy-700">
              <p className="mb-1 text-xs font-bold uppercase text-gray-500">
                Alimentos frecuentes
              </p>
              <p className="text-2xl font-bold text-purple-600">
                {anamnesisPreview.nAlimentosFrecuentes}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/admin/paciente/anamnesis/${id}`)}
            className="mt-4 text-sm font-semibold text-brand-500 hover:underline"
          >
            Ver anamnesis completa →
          </button>
        </Card>
      )}
    </div>
  );
};

export default PacientePerfil;
