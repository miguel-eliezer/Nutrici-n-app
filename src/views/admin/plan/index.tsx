import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import ConfirmDialog from "components/ConfirmDialog";
import { useUnsavedChanges } from "utils/useUnsavedChanges";
import { usePlanPaciente } from "./hooks/usePlanPaciente";
import {
  PlanNutricionalData,
  PorcionGrupo,
  PuntoMejorar,
  Comida,
  GrupoDistribucion,
} from "./types";
import {
  crearPlanDesdeDatos,
  pagina4PorDefecto,
  migrarPagina2,
  completarPagina2SiVacio,
  comidasOrden,
  nombresComida,
  gruposDistribucion,
  nombresGrupoDistribucion,
  sugerirDistribucion,
  sugerirEjemplosMenu,
  formatearCantidadDistribucion,
} from "./utils/planDefaults";
import { sugerirPuntosMejorar } from "./utils/sugerenciasPagina4";
import { generarPlanNutricional } from "utils/generarPlanNutricional";
import {
  MdArrowBack,
  MdSave,
  MdPerson,
  MdWarning,
  MdRestaurantMenu,
  MdAdd,
  MdDelete,
  MdEdit,
  MdPictureAsPdf,
  MdLightbulb,
} from "react-icons/md";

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
  const { paciente, antropometria, anamnesis, loading, error } = usePlanPaciente(id);

  const [plan, setPlan] = useState<PlanNutricionalData | null>(null);
  const [modoEdicion, setModoEdicion] = useState(false);
  const [guardadoExito, setGuardadoExito] = useState(false);
  const [generandoPDF, setGenerandoPDF] = useState(false);

  const isDirty = modoEdicion && !!plan;
  const confirm = useUnsavedChanges(
    isDirty,
    "Cambios sin guardar",
    "Tienes un plan nutricional sin guardar. Si sales ahora, perderás los cambios."
  );

  useEffect(() => {
    if (!paciente || !id) return;

    const ultimo = obtenerUltimoPlan(id);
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
      planCargado = completarPagina2SiVacio(planCargado, paciente, antBase);
      setPlan(planCargado);
      setModoEdicion(false);
    } else {
      const planNuevo = crearPlanDesdeDatos(
        paciente.id,
        paciente.nombre,
        paciente.edad,
        paciente.sexo,
        antropometria || {
          peso: 0,
          talla: 0,
          imc: 0,
          clasificacionIMC: "",
          cintura: 0,
          grasaCorporal: 0,
          masaMagra: 0,
          ffmi: 0,
        }
      );
      const sugerencias = sugerirPuntosMejorar(paciente, anamnesis);
      planNuevo.pagina4 = {
        puntos: sugerencias.puntos,
        variabilidad: sugerencias.variabilidad,
      };
      setPlan(planNuevo);
      setModoEdicion(true);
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
    setGuardadoExito(true);
    setTimeout(() => setGuardadoExito(false), 3000);
    setModoEdicion(false);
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

  const agregarPorcion = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        porciones: [
          ...prev.porciones,
          { id: Date.now().toString(), nombre: "Nuevo grupo", cantidad: 0 },
        ],
      };
    });
  };

  const eliminarPorcion = (index: number) => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        porciones: prev.porciones.filter((_, i) => i !== index),
      };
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

  const actualizarPagina2Campo = (
    campo: "diagnosticoIntegrado" | "odin" | "metaProximaSesion",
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
      const calPorGram = campo === "pctLipidos" ? 9 : 4;
      const gramos = Math.round(((energia * (valor / 100)) / calPorGram) * 10) / 10;
      const macroCampo = campo === "pctProteinas" ? "proteinas" : campo === "pctCarbohidratos" ? "carbohidratos" : "lipidos";
      return {
        ...prev,
        pagina2: {
          ...prev.pagina2,
          macronutrientes: {
            ...prev.pagina2.macronutrientes,
            [campo]: valor,
            [macroCampo]: gramos,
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
        const num = parseFloat(limpio);
        comidaMap[grupo] = Number.isNaN(num) ? limpio : num;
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
      return {
        ...prev,
        pagina4: {
          puntos: sugerencias.puntos,
          variabilidad: sugerencias.variabilidad,
        },
      };
    });
  };

  const aplicarSugerenciaDistribucion = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        distribucion: sugerirDistribucion(prev.porciones),
      };
    });
  };

  const aplicarSugerenciaEjemplosMenu = () => {
    setPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        ejemplosMenu: sugerirEjemplosMenu(prev.distribucion, anamnesis?.aversiones),
      };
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

  return (
    <div className="flex w-full flex-col gap-5 p-5">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(`/admin/paciente/${id}`)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
            Plan Nutricional
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {paciente.nombre} · {paciente.edad} años · {paciente.sexo}
          </p>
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
        <div className="flex items-start gap-3 rounded-xl bg-orange-50 p-4 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300">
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

      {/* Resumen automático */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card extra="p-5">
          <div className="mb-4 flex items-center gap-2">
            <MdPerson className="h-5 w-5 text-brand-500" />
            <h3 className="text-lg font-bold text-navy-700 dark:text-white">
              Datos del paciente
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Nombre</p>
              <p className="font-semibold">{plan.datosPaciente.nombre}</p>
            </div>
            <div>
              <p className="text-gray-500">Edad</p>
              <p className="font-semibold">{plan.datosPaciente.edad}</p>
            </div>
            <div>
              <p className="text-gray-500">Sexo</p>
              <p className="font-semibold">{plan.datosPaciente.sexo}</p>
            </div>
          </div>
        </Card>

        <Card extra="p-5">
          <div className="mb-4 flex items-center gap-2">
            <MdRestaurantMenu className="h-5 w-5 text-green-500" />
            <h3 className="text-lg font-bold text-navy-700 dark:text-white">
              Última antropometría
            </h3>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Peso</p>
              <p className="font-semibold">{plan.datosAntropometricos.peso || "--"} kg</p>
            </div>
            <div>
              <p className="text-gray-500">Talla</p>
              <p className="font-semibold">{plan.datosAntropometricos.talla || "--"} cm</p>
            </div>
            <div>
              <p className="text-gray-500">IMC</p>
              <p className="font-semibold">{plan.datosAntropometricos.imc || "--"}</p>
            </div>
            <div>
              <p className="text-gray-500">Clasificación IMC</p>
              <p className="font-semibold">{plan.datosAntropometricos.clasificacionIMC || "--"}</p>
            </div>
            <div>
              <p className="text-gray-500">Cintura</p>
              <p className="font-semibold">{plan.datosAntropometricos.cintura || "--"} cm</p>
            </div>
            <div>
              <p className="text-gray-500">% Grasa</p>
              <p className="font-semibold">{plan.datosAntropometricos.grasaCorporal || "--"}%</p>
            </div>
            <div>
              <p className="text-gray-500">Masa magra</p>
              <p className="font-semibold">{plan.datosAntropometricos.masaMagra || "--"} kg</p>
            </div>
            <div>
              <p className="text-gray-500">FFMI</p>
              <p className="font-semibold">{plan.datosAntropometricos.ffmi || "--"}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Página 2 — Diagnóstico y requerimiento nutricional */}
      <Card extra="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">
            Página 2 — Diagnóstico y requerimiento nutricional
          </h3>
          {modoEdicion && (
            <button
              onClick={agregarObjetivo}
              className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-200"
            >
              <MdAdd className="h-4 w-4" /> Agregar objetivo
            </button>
          )}
        </div>

        <div className="space-y-4">
          {/* Diagnóstico integrado */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Diagnóstico nutricional integrado
            </label>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.diagnosticoIntegrado}
                onChange={(e) =>
                  actualizarPagina2Campo("diagnosticoIntegrado", e.target.value)
                }
                rows={3}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
              />
            ) : (
              <p className="whitespace-pre-line rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700 dark:border-navy-700 dark:bg-navy-900 dark:text-gray-300">
                {plan.pagina2.diagnosticoIntegrado || "—"}
              </p>
            )}
          </div>

          {/* ODIN */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Datos de interés nutricional
            </label>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.odin}
                onChange={(e) =>
                  actualizarPagina2Campo("odin", e.target.value)
                }
                rows={2}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
              />
            ) : (
              <p className="whitespace-pre-line rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700 dark:border-navy-700 dark:bg-navy-900 dark:text-gray-300">
                {plan.pagina2.odin || "—"}
              </p>
            )}
          </div>

          {/* Meta próxima sesión */}
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Meta próxima sesión
            </label>
            {modoEdicion ? (
              <textarea
                value={plan.pagina2.metaProximaSesion}
                onChange={(e) =>
                  actualizarPagina2Campo("metaProximaSesion", e.target.value)
                }
                rows={2}
                className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
              />
            ) : (
              <p className="whitespace-pre-line rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm text-gray-700 dark:border-navy-700 dark:bg-navy-900 dark:text-gray-300">
                {plan.pagina2.metaProximaSesion || "—"}
              </p>
            )}
          </div>

          {/* Macronutrientes */}
          <div>
            <label className="mb-2 block text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
              Requerimiento calórico y macronutrientes
            </label>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Energía (Kcal)", campo: "energia" as const, pct: undefined },
                { label: "Proteínas (g)", campo: "proteinas" as const, pct: "pctProteinas" as const },
                { label: "Carbohidratos (g)", campo: "carbohidratos" as const, pct: "pctCarbohidratos" as const },
                { label: "Lípidos (g)", campo: "lipidos" as const, pct: "pctLipidos" as const },
              ].map((m) => (
                <div key={m.campo}>
                  <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">
                    {m.label}
                  </p>
                  {modoEdicion ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={plan.pagina2.macronutrientes[m.campo]}
                        onChange={(e) =>
                          actualizarMacro(m.campo, parseFloat(e.target.value) || 0)
                        }
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                      />
                      {m.pct && (
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={(plan.pagina2.macronutrientes as any)[m.pct] ?? ""}
                          onChange={(e) =>
                            actualizarPorcentajeMacro(m.pct!, parseFloat(e.target.value) || 0)
                          }
                          className="w-16 rounded-xl border border-gray-200 bg-white px-2 py-2 text-sm text-center outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                          title="Porcentaje"
                        />
                      )}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-gray-100 bg-gray-50 p-3 text-sm font-semibold text-navy-700 dark:border-navy-700 dark:bg-navy-900 dark:text-white">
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
          </div>

          {/* Objetivos */}
          <div className="pt-2">
            <h4 className="mb-3 text-sm font-bold uppercase text-gray-500 dark:text-gray-400">
              Objetivos
            </h4>
            <div className="space-y-4">
              {plan.pagina2.objetivos.map((obj, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-gray-100 p-4 dark:border-navy-700"
                >
                  {modoEdicion ? (
                    <>
                      <div className="mb-2 flex items-center justify-between">
                        <h4 className="text-sm font-bold text-navy-700 dark:text-white">
                          Objetivo {index + 1}
                        </h4>
                        <button
                          onClick={() => eliminarObjetivo(index)}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50"
                        >
                          <MdDelete className="h-4 w-4" />
                        </button>
                      </div>
                      <textarea
                        value={obj.titulo}
                        onChange={(e) =>
                          actualizarObjetivo(index, "titulo", e.target.value)
                        }
                        rows={2}
                        placeholder="Título del objetivo"
                        className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                      />
                      <textarea
                        value={obj.ejemplo}
                        onChange={(e) =>
                          actualizarObjetivo(index, "ejemplo", e.target.value)
                        }
                        rows={3}
                        placeholder="Descripción. Puedes usar viñetas al inicio de cada línea (• o -) para mostrar subpuntos."
                        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                      />
                    </>
                  ) : (
                    <>
                      <h4 className="text-sm font-bold text-navy-700 dark:text-white">
                        {index + 1}. {obj.titulo || "—"}
                      </h4>
                      {obj.ejemplo && (
                        <p className="mt-1 whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">
                          {obj.ejemplo}
                        </p>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* Puntos a mejorar */}
      <Card extra="p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">
            Página 4 — Puntos a mejorar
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
              className="rounded-xl border border-gray-100 p-4 dark:border-navy-700"
            >
              {modoEdicion ? (
                <>
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="text-sm font-bold text-navy-700 dark:text-white">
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
                    className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                  <textarea
                    value={punto.descripcion}
                    onChange={(e) =>
                      actualizarPunto(index, "descripcion", e.target.value)
                    }
                    rows={2}
                    placeholder="Descripción o recomendación"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                </>
              ) : (
                <>
                  <h4 className="text-sm font-bold text-navy-700 dark:text-white">
                    Punto {index + 1}
                  </h4>
                  <p className="text-sm text-gray-700 dark:text-gray-300">
                    {punto.titulo ? `• ${punto.titulo}` : "—"}
                  </p>
                  {punto.descripcion && (
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      {punto.descripcion}
                    </p>
                  )}
                </>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5">
          <h4 className="mb-2 text-sm font-bold text-navy-700 dark:text-white">
            Variabilidad y calidad de la alimentación
          </h4>
          {modoEdicion ? (
            <textarea
              value={plan.pagina4.variabilidad}
              onChange={(e) => actualizarVariabilidad(e.target.value)}
              rows={4}
              placeholder="Texto opcional para la sección inferior de la página 4"
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
            />
          ) : (
            <p className="whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">
              {plan.pagina4.variabilidad || "—"}
            </p>
          )}
        </div>
      </Card>

      {/* Porciones por grupo */}
      <Card extra="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">
            Porciones por grupo
          </h3>
          {modoEdicion && (
            <button
              onClick={agregarPorcion}
              className="flex items-center gap-1 rounded-lg bg-brand-100 px-3 py-1.5 text-sm font-semibold text-brand-600 transition hover:bg-brand-200"
            >
              <MdAdd className="h-4 w-4" /> Agregar grupo
            </button>
          )}
        </div>
        <div className="space-y-3">
          {plan.porciones.map((porcion, index) => (
            <div key={porcion.id} className="flex items-center gap-3">
              {modoEdicion ? (
                <>
                  <input
                    type="text"
                    value={porcion.nombre}
                    onChange={(e) => actualizarPorcion(index, "nombre", e.target.value)}
                    className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                    placeholder="Nombre del grupo"
                  />
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={porcion.cantidad}
                    onChange={(e) =>
                      actualizarPorcion(index, "cantidad", parseFloat(e.target.value) || 0)
                    }
                    className="w-24 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                  <button
                    onClick={() => eliminarPorcion(index)}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-red-500 transition hover:bg-red-50"
                  >
                    <MdDelete className="h-5 w-5" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm font-medium text-navy-700 dark:text-white">
                    {porcion.nombre}
                  </span>
                  <span className="w-24 text-sm text-gray-600 dark:text-gray-300">
                    {porcion.cantidad}
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Distribución por tiempo de comida */}
      <Card extra="p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">
            Distribución por tiempo de comida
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
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-brand-50 text-navy-700 dark:bg-navy-800 dark:text-white">
                <th className="px-3 py-2 text-left">Grupo</th>
                {comidasOrden.map((comida) => (
                  <th key={comida} className="px-3 py-2 text-center">
                    {nombresComida[comida]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {gruposDistribucion.map((grupo) => (
                <tr key={grupo} className="border-b border-gray-100 dark:border-navy-700">
                  <td className="px-3 py-2 font-medium text-navy-700 dark:text-white">
                    {nombresGrupoDistribucion[grupo]}
                  </td>
                  {comidasOrden.map((comida) => (
                    <td key={`${grupo}-${comida}`} className="px-2 py-1 text-center">
                      {modoEdicion ? (
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          value={plan.distribucion[comida]?.[grupo] ?? ""}
                          onChange={(e) =>
                            actualizarDistribucion(comida, grupo, e.target.value)
                          }
                          placeholder={
                            grupo === "aceites"
                              ? "Ej: 0.5"
                              : "Ej: 1"
                          }
                          className="w-24 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                        />
                      ) : (
                        <span className="text-gray-700 dark:text-gray-300">
                          {formatearCantidadDistribucion(plan.distribucion[comida]?.[grupo]) || "—"}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Ejemplos de menú */}
      <Card extra="p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-navy-700 dark:text-white">
            Ejemplos de menú
          </h3>
          {modoEdicion && (
            <button
              onClick={aplicarSugerenciaEjemplosMenu}
              className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white hover:bg-brand-600"
            >
              Sugerir menú
            </button>
          )}
        </div>
        <div className="space-y-4">
          {comidasOrden.map((comida) => (
            <div key={comida}>
              <h4 className="mb-1 text-sm font-bold text-brand-600 dark:text-brand-400">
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
                    className="w-36 rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                ) : (
                  <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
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
                    className="mb-2 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                  <textarea
                    value={plan.ejemplosMenu[comida]?.ejemplo || ""}
                    onChange={(e) =>
                      actualizarEjemploMenu(comida, "ejemplo", e.target.value)
                    }
                    placeholder="Ejemplo concreto: 1 arepa + 2 huevos + 1 taza de espinaca..."
                    rows={2}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-navy-700 dark:bg-navy-900 dark:text-white"
                  />
                </>
              ) : (
                <>
                  <p className="text-sm text-navy-700 dark:text-white">
                    {plan.ejemplosMenu[comida]?.composicion || "—"}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {plan.ejemplosMenu[comida]?.ejemplo || "—"}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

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
