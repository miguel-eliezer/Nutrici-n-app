import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Card from "components/card";
import { MdAccessibility, MdCalculate, MdSave, MdPerson, MdArrowBack } from "react-icons/md";

interface AntropometriaData {
  peso: string;
  talla: string;
  edad: string;
  sexo: string;
  // Circunferencias
  cintura: string;
  cadera: string;
  brazo: string;
  muneca: string;
  pantorrilla: string;
  // Pliegues (requeridos)
  tricipital: string;
  bicipital: string;
  subescapular: string;
  suprailiaco: string;
}

interface Resultados {
  imc: number;
  clasificacionIMC: string;
  colorIMC: string;
  relacionCC: number;
  clasificacionCC: string;
  colorCC: string;
  pesoIdeal: number;
  // Durnin y Womersley
  densidadCorporal: number;
  grasaCorporal: number;
  clasificacionGrasa: string;
  masaMagra: number;
  // FFMI
  ffmi: number;
  clasificacionFFMI: string;
  colorFFMI: string;
  // Circunferencia braquial
  riesgoNutricional: string;
}

const Antropometria = () => {
  const { id, registroId } = useParams(); // registroId para modo ver, id para modo nuevo
  const navigate = useNavigate();
  const [nombrePaciente, setNombrePaciente] = useState("Cargando...");
  const [loading, setLoading] = useState(true);
  const [esModoVer, setEsModoVer] = useState(false);
  const [registroExistenteId, setRegistroExistenteId] = useState<string | null>(null);
  const [registroActual, setRegistroActual] = useState<any>(null);
  
  const [datos, setDatos] = useState<AntropometriaData>({
    peso: "",
    talla: "",
    edad: "",
    sexo: "masculino",
    cintura: "",
    cadera: "",
    brazo: "",
    muneca: "",
    pantorrilla: "",
    tricipital: "",
    bicipital: "",
    subescapular: "",
    suprailiaco: "",
  });

  const [resultados, setResultados] = useState<Resultados>({
    imc: 0,
    clasificacionIMC: "",
    colorIMC: "",
    relacionCC: 0,
    clasificacionCC: "",
    colorCC: "",
    pesoIdeal: 0,
    densidadCorporal: 0,
    grasaCorporal: 0,
    clasificacionGrasa: "",
    masaMagra: 0,
    ffmi: 0,
    clasificacionFFMI: "",
    colorFFMI: "",
    riesgoNutricional: "",
  });

  // Cargar datos del paciente al inicio
  useEffect(() => {
    // Determinar si es modo ver o modo nuevo
    if (registroId) {
      setEsModoVer(true);
      setRegistroExistenteId(registroId);
      // Cargar registro existente
      const registrosRaw = localStorage.getItem("registrosAntropometria");
      if (registrosRaw) {
        const todosRegistros = JSON.parse(registrosRaw);
        const registro = todosRegistros.find((r: any) => r.id === registroId);
        
        if (registro) {
          setRegistroActual(registro);
          // Cargar nombre del paciente
          const dataRaw = localStorage.getItem("historiasClinicas");
          if (dataRaw) {
            const historias = JSON.parse(dataRaw);
            const paciente = Array.isArray(historias)
              ? historias.find((p: any) => String(p.id) === String(registro.pacienteId))
              : historias[registro.pacienteId];
            if (paciente) {
              setNombrePaciente(paciente.nombre);
            }
          }
          
          // Cargar datos del registro
          setDatos({
            peso: registro.peso || "",
            talla: registro.talla || "",
            edad: registro.edad || "",
            sexo: registro.sexo || "masculino",
            cintura: registro.cintura || "",
            cadera: registro.cadera || "",
            brazo: registro.brazo || "",
            muneca: registro.muneca || "",
            pantorrilla: registro.pantorrilla || "",
            tricipital: registro.tricipital || "",
            bicipital: registro.bicipital || "",
            subescapular: registro.subescapular || "",
            suprailiaco: registro.suprailiaco || "",
          });
          
          setResultados({
            imc: registro.imc || 0,
            clasificacionIMC: registro.clasificacionIMC || "",
            colorIMC: "",
            relacionCC: registro.relacionCC || 0,
            clasificacionCC: registro.clasificacionCC || "",
            colorCC: "",
            pesoIdeal: registro.pesoIdeal || 0,
            densidadCorporal: registro.densidadCorporal || 0,
            grasaCorporal: registro.grasaCorporal || 0,
            clasificacionGrasa: registro.clasificacionGrasa || "",
            masaMagra: registro.masaMagra || 0,
            ffmi: registro.ffmi || 0,
            clasificacionFFMI: registro.clasificacionFFMI || "",
            colorFFMI: "",
            riesgoNutricional: registro.riesgoNutricional || "",
          });
        }
      }
    } else if (id) {
      // Modo nuevo: cargar datos del paciente
      const dataRaw = localStorage.getItem("historiasClinicas");
      if (dataRaw) {
        const historias = JSON.parse(dataRaw);
        const encontrado = Array.isArray(historias)
          ? historias.find((p: any) => String(p.id) === String(id))
          : historias[id];
        
        if (encontrado) {
          setNombrePaciente(encontrado.nombre);
          // Precargar datos del paciente si existen
          setDatos(prev => ({
            ...prev,
            peso: encontrado.peso || "",
            talla: encontrado.talla || "",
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

  // Calcular IMC automáticamente
  useEffect(() => {
    if (datos.peso && datos.talla) {
      const peso = parseFloat(datos.peso);
      const talla = parseFloat(datos.talla) / 100; // convertir a metros
      
      if (peso > 0 && talla > 0) {
        const imc = peso / (talla * talla);
        const { clasificacion, color } = clasificarIMC(imc);
        
        setResultados(prev => ({
          ...prev,
          imc: Math.round(imc * 100) / 100,
          clasificacionIMC: clasificacion,
          colorIMC: color,
        }));
      }
    }
  }, [datos.peso, datos.talla, datos.sexo]);

  // Calcular Peso Ideal automáticamente
  useEffect(() => {
    if (datos.talla) {
      const talla = parseFloat(datos.talla); // mantener en cm para la fórmula
      
      if (talla > 0) {
        const pesoIdeal = calcularPesoIdeal(talla, datos.sexo);
        
        setResultados(prev => ({
          ...prev,
          pesoIdeal: Math.round(pesoIdeal * 100) / 100,
        }));
      }
    }
  }, [datos.talla, datos.sexo]);

  // Calcular riesgo nutricional según circunferencia braquial
  useEffect(() => {
    if (datos.brazo && resultados.imc > 0 && resultados.grasaCorporal > 0 && datos.edad) {
      const brazo = parseFloat(datos.brazo);
      const edad = parseInt(datos.edad) || 0;
      if (brazo > 0) {
        const riesgo = calcularRiesgoBraquial(brazo, datos.sexo, resultados.imc, resultados.grasaCorporal, edad);
        setResultados(prev => ({
          ...prev,
          riesgoNutricional: riesgo,
        }));
      }
    }
  }, [datos.brazo, datos.sexo, resultados.imc, resultados.grasaCorporal, datos.edad]);

  // Calcular relación cintura/cadera
  useEffect(() => {
    if (datos.cintura && datos.cadera) {
      const cintura = parseFloat(datos.cintura);
      const cadera = parseFloat(datos.cadera);
      
      if (cintura > 0 && cadera > 0) {
        const relacion = cintura / cadera;
        const { clasificacion, color } = clasificarRelacionCC(relacion, datos.sexo);
        
        setResultados(prev => ({
          ...prev,
          relacionCC: Math.round(relacion * 100) / 100,
          clasificacionCC: clasificacion,
          colorCC: color,
        }));
      }
    }
  }, [datos.cintura, datos.cadera, datos.sexo]);

  // Calcular % grasa corporal (fórmulas de Durnin y Womersley)
  useEffect(() => {
    if (datos.tricipital && datos.bicipital && datos.subescapular && datos.suprailiaco && datos.edad && datos.sexo && datos.peso && datos.talla) {
      const pliegues = [
        parseFloat(datos.tricipital) || 0,
        parseFloat(datos.bicipital) || 0,
        parseFloat(datos.subescapular) || 0,
        parseFloat(datos.suprailiaco) || 0,
      ].filter(p => p > 0);
      
      if (pliegues.length === 4) {
        const sumaPliegues = pliegues.reduce((a, b) => a + b, 0);
        const logSuma = Math.log10(sumaPliegues);
        const edad = parseInt(datos.edad) || 0;
        const peso = parseFloat(datos.peso);
        const talla = parseFloat(datos.talla) / 100; // metros
        
        // Fórmulas de Durnin y Womersley según edad y sexo
        let DC = 0; // Densidad corporal
        
        if (datos.sexo === "masculino") {
          if (edad < 17) {
            DC = 1.1533 - 0.0643 * logSuma;
          } else if (edad < 19) {
            DC = 1.1620 - 0.0630 * logSuma;
          } else if (edad < 29) {
            DC = 1.1631 - 0.0632 * logSuma;
          } else if (edad < 39) {
            DC = 1.1423 - 0.0632 * logSuma;
          } else if (edad < 49) {
            DC = 1.1620 - 0.0700 * logSuma;
          } else {
            DC = 1.1715 - 0.0779 * logSuma;
          }
        } else {
          if (edad < 17) {
            DC = 1.1369 - 0.0598 * logSuma;
          } else if (edad < 19) {
            DC = 1.1549 - 0.0678 * logSuma;
          } else if (edad < 29) {
            DC = 1.1599 - 0.0717 * logSuma;
          } else if (edad < 39) {
            DC = 1.1423 - 0.0632 * logSuma;
          } else if (edad < 49) {
            DC = 1.1333 - 0.0612 * logSuma;
          } else {
            DC = 1.1339 - 0.0645 * logSuma;
          }
        }
        
        // Fórmula de Siri para calcular % grasa
        const grasa = (495 / DC) - 450;
        const masaMagra = peso * (1 - grasa / 100);
        
        // Calcular FFMI (Fat Free Mass Index)
        const ffmi = masaMagra / (talla * talla);
        const { clasificacion, color } = clasificarFFMI(ffmi, datos.sexo);
        
        setResultados(prev => ({
          ...prev,
          densidadCorporal: Math.round(DC * 1000) / 1000,
          grasaCorporal: Math.round(grasa * 100) / 100,
          clasificacionGrasa: clasificarGrasaCorporal(Math.round(grasa * 100) / 100, datos.sexo),
          masaMagra: Math.round(masaMagra * 100) / 100,
          ffmi: Math.round(ffmi * 100) / 100,
          clasificacionFFMI: clasificacion,
          colorFFMI: color,
        }));
      }
    }
  }, [datos.tricipital, datos.bicipital, datos.subescapular, datos.suprailiaco, datos.edad, datos.sexo, datos.peso, datos.talla]);

  const clasificarIMC = (imc: number): { clasificacion: string; color: string } => {
    if (imc < 18.5) return { clasificacion: "Bajo peso", color: "text-blue-500" };
    if (imc < 25) return { clasificacion: "Peso normal", color: "text-green-500" };
    if (imc < 30) return { clasificacion: "Sobrepeso", color: "text-yellow-500" };
    if (imc < 35) return { clasificacion: "Obesidad Grado I", color: "text-orange-500" };
    if (imc < 40) return { clasificacion: "Obesidad Grado II", color: "text-red-500" };
    return { clasificacion: "Obesidad Grado III", color: "text-red-700" };
  };

  const clasificarRelacionCC = (relacion: number, sexo: string): { clasificacion: string; color: string } => {
    if (sexo === "masculino") {
      if (relacion < 0.9) return { clasificacion: "Riesgo bajo", color: "text-green-500" };
      if (relacion < 1.0) return { clasificacion: "Riesgo moderado", color: "text-yellow-500" };
      return { clasificacion: "Riesgo alto", color: "text-red-500" };
    } else {
      if (relacion < 0.8) return { clasificacion: "Riesgo bajo", color: "text-green-500" };
      if (relacion < 0.85) return { clasificacion: "Riesgo moderado", color: "text-yellow-500" };
      return { clasificacion: "Riesgo alto", color: "text-red-500" };
    }
  };

  const calcularPesoIdeal = (talla: number, sexo: string): number => {
    // Fórmula de Broca modificada
    return sexo === "masculino" 
      ? (talla - 100) * 0.9
      : (talla - 100) * 0.85;
  };

  // Clasificar FFMI según tabla del usuario
  const clasificarFFMI = (ffmi: number, sexo: string): { clasificacion: string; color: string } => {
    if (sexo === "masculino") {
      if (ffmi < 17) return { clasificacion: "Bajo (posible déficit de masa magra)", color: "text-red-500" };
      if (ffmi < 19) return { clasificacion: "Promedio", color: "text-yellow-500" };
      if (ffmi < 22) return { clasificacion: "Bueno", color: "text-green-500" };
      if (ffmi <= 25) return { clasificacion: "Alto", color: "text-blue-500" };
      return { clasificacion: "Muy alto (límite natural sin esteroides)", color: "text-purple-500" };
    } else {
      if (ffmi < 14) return { clasificacion: "Bajo (posible déficit de masa magra)", color: "text-red-500" };
      if (ffmi < 17) return { clasificacion: "Promedio", color: "text-yellow-500" };
      if (ffmi < 19) return { clasificacion: "Bueno", color: "text-green-500" };
      if (ffmi <= 22) return { clasificacion: "Alto", color: "text-blue-500" };
      return { clasificacion: "Muy alto (límite natural sin esteroides)", color: "text-purple-500" };
    }
  };

  // Calcular riesgo nutricional según circunferencia braquial (CB) - según tabla
  const calcularRiesgoBraquial = (brazo: number, sexo: string, imc: number, grasaCorporal: number, edad: number): string => {
    // Determinar si es adulto mayor (≥60 años)
    const esAdultoMayor = edad >= 60;
    
    // Evaluar déficit nutricional según tabla
    let riesgoDeficit = "";
    if (sexo === "masculino") {
      if (brazo < 29) {
        riesgoDeficit = brazo < 27 ? "Disminuido" : "Límite";
      }
    } else {
      if (brazo < 27) {
        riesgoDeficit = brazo < 25 ? "Disminuido" : "Límite";
      }
    }

    // Evaluar exceso y riesgos asociados según tabla
    let riesgoExceso = "";
    const grasaClasificacion = clasificarGrasaCorporal(grasaCorporal, sexo);
    
    if (esAdultoMayor) {
      // IMC para adultos mayores según tabla
      if (imc < 23) {
        riesgoExceso = "Bajo peso (adulto mayor)";
      } else if (imc >= 32) {
        riesgoExceso = `Obesidad (adulto mayor) - ${grasaClasificacion}`;
      } else if (imc >= 28 && imc < 32) {
        riesgoExceso = `Sobrepeso (adulto mayor) - ${grasaClasificacion}`;
      }
    } else {
      // IMC para adultos según tabla OMS
      if (imc >= 30) {
        if (grasaCorporal > (sexo === "masculino" ? 25 : 35)) {
          riesgoExceso = "Obesidad con alto riesgo cardiovascular";
        } else if (grasaCorporal > (sexo === "masculino" ? 20 : 30)) {
          riesgoExceso = "Obesidad con riesgo moderado";
        } else {
          riesgoExceso = "Obesidad - posible sarcopenia";
        }
      } else if (imc >= 25 && imc < 30) {
        if (grasaCorporal > (sexo === "masculino" ? 20 : 30)) {
          riesgoExceso = "Sobrepeso con alta adiposidad";
        } else {
          riesgoExceso = "Sobrepeso - vigilancia recomendada";
        }
      }
    }

    // Combinar diagnósticos
    if (riesgoDeficit) {
      return `Riesgo nutricional - CB ${riesgoDeficit}`;
    } else if (riesgoExceso) {
      return riesgoExceso;
    } else if (brazo >= (sexo === "masculino" ? 31 : 29)) {
      // Evaluar estado óptimo según % grasa ideal
      const grasaOptima = sexo === "masculino" ? (grasaCorporal >= 10 && grasaCorporal <= 14) : (grasaCorporal >= 18 && grasaCorporal <= 22);
      const imcNormal = esAdultoMayor ? (imc >= 23 && imc < 28) : (imc >= 18.5 && imc < 25);
      
      if (grasaOptima && imcNormal) {
        return "Estado nutricional óptimo";
      } else if (imcNormal) {
        return "Estado nutricional adecuado";
      } else {
        return "Estado nutricional aceptable - CB adecuada";
      }
    }
    
    return "Requiere evaluación completa";
  };

  // Clasificar % grasa corporal según tabla
  const clasificarGrasaCorporal = (grasa: number, sexo: string): string => {
    if (sexo === "masculino") {
      if (grasa < 10) return "Atlético";
      if (grasa <= 14) return "Bueno";
      if (grasa <= 20) return "Normal";
      if (grasa <= 25) return "Alto";
      return "Muy alto";
    } else {
      if (grasa < 18) return "Atlético";
      if (grasa <= 22) return "Bueno";
      if (grasa <= 30) return "Normal";
      if (grasa <= 35) return "Alto";
      return "Muy alto";
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setDatos(prev => ({ ...prev, [name]: value }));
  };

  const guardarDatos = () => {
    // Validar que todos los pliegues estén completos
    if (!datos.tricipital || !datos.bicipital || !datos.subescapular || !datos.suprailiaco) {
      alert("Por favor complete todos los pliegues cutáneos (Tricipital, Bicipital, Subescapular y Suprailíaco)");
      return;
    }
    
    // Validar datos básicos
    if (!datos.peso || !datos.talla) {
      alert("Por favor ingrese el peso y la talla del paciente");
      return;
    }
    
    // Obtener registros existentes
    const registrosRaw = localStorage.getItem("registrosAntropometria");
    let registros = registrosRaw ? JSON.parse(registrosRaw) : [];
    
    if (esModoVer && registroExistenteId) {
      // Actualizar registro existente
      const indice = registros.findIndex((r: any) => r.id === registroExistenteId);
      if (indice !== -1) {
        const registroActualizado = {
          ...registros[indice],
          ...datos,
          ...resultados,
          fecha: new Date().toISOString(), // Actualizar fecha de modificación
        };
        registros[indice] = registroActualizado;
        localStorage.setItem("registrosAntropometria", JSON.stringify(registros));
        alert("Registro antropométrico actualizado correctamente");
      }
    } else {
      // Crear nuevo registro
      const dataToSave: any = {
        id: Date.now().toString(), // ID único basado en timestamp
        ...datos,
        ...resultados,
        pacienteId: id,
        fecha: new Date().toISOString(),
      };
      
      // Agregar nuevo registro
      registros.push(dataToSave);
      
      // Guardar en localStorage
      localStorage.setItem("registrosAntropometria", JSON.stringify(registros));
      
      alert("Datos antropométricos guardados correctamente");
    }
    
    // Navegar a la lista de registros
    const pacienteIdFinal = esModoVer && registroActual ? registroActual.pacienteId || id : id;
    navigate(`/admin/paciente/antropometria/${pacienteIdFinal}`);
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
      {/* Encabezado con botón volver */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(`/admin/paciente/${id}`)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-lightPrimary text-brand-500 transition hover:bg-gray-100"
        >
          <MdArrowBack className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-2xl font-bold text-navy-700 dark:text-white uppercase">
            {nombrePaciente}
          </h2>
          <p className="text-sm text-gray-600">{esModoVer ? "Ver Registro Antropométrico" : "Evaluación Antropométrica"} - Expediente ID: {esModoVer ? registroActual?.pacienteId || id : id}</p>
        </div>
      </div>

      <div className="mt-3 grid h-full w-full grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Formulario de entrada */}
        <div className="lg:col-span-2">
          <Card extra="w-full h-full p-4">
            <div className="flex items-center gap-2 mb-6">
              <MdAccessibility className="h-8 w-8 text-brand-500" />
              <h4 className="text-xl font-bold text-navy-700 dark:text-white">
                Evaluación Antropométrica
              </h4>
            </div>

          {/* Datos básicos */}
          <div className="mb-6">
            <h5 className="text-lg font-semibold text-navy-700 dark:text-white mb-4">
              Datos Básicos
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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

          {/* Circunferencias */}
          <div className="mb-6">
            <h5 className="text-lg font-semibold text-navy-700 dark:text-white mb-4">
              Circunferencias (cm)
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Brazo
                </label>
                <input
                  type="number"
                  name="brazo"
                  value={datos.brazo}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  placeholder="Ej: 28"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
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
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Pantorrilla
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
          </div>

          {/* Pliegues cutáneos (requeridos) */}
          <div className="mb-6">
            <h5 className="text-lg font-semibold text-navy-700 dark:text-white mb-4">
              Pliegues Cutáneos (mm) *
            </h5>
            <p className="text-sm text-gray-500 mb-4">
              Todos los pliegues son obligatorios para calcular el porcentaje de grasa corporal
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Tricipital *
                </label>
                <input
                  type="number"
                  name="tricipital"
                  value={datos.tricipital}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  placeholder="Ej: 12"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Bicipital *
                </label>
                <input
                  type="number"
                  name="bicipital"
                  value={datos.bicipital}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  placeholder="Ej: 8"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Subescapular *
                </label>
                <input
                  type="number"
                  name="subescapular"
                  value={datos.subescapular}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  placeholder="Ej: 15"
                  step="0.1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                  Suprailíaco *
                </label>
                <input
                  type="number"
                  name="suprailiaco"
                  value={datos.suprailiaco}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-navy-700 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-gray-700 dark:bg-navy-800 dark:text-white"
                  placeholder="Ej: 18"
                  step="0.1"
                />
              </div>
            </div>
          </div>

          {/* Botón guardar */}
          <button
            onClick={guardarDatos}
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 font-bold text-white transition-all hover:bg-brand-600 active:bg-brand-700"
          >
            <MdSave className="h-5 w-5" />
            {esModoVer ? "Actualizar Registro" : "Guardar Evaluación"}
          </button>
        </Card>
      </div>

      {/* Panel de resultados */}
      <div className="lg:col-span-1">
        <Card extra="w-full h-full p-4">
          <div className="flex items-center gap-2 mb-6">
            <MdCalculate className="h-8 w-8 text-brand-500" />
            <h4 className="text-xl font-bold text-navy-700 dark:text-white">
              Resultados
            </h4>
          </div>

          {/* IMC */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                IMC
              </span>
              <MdPerson className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.imc > 0 ? resultados.imc : "--"}
            </div>
            <div className={`text-sm font-medium ${resultados.colorIMC}`}>
              {resultados.clasificacionIMC || "Ingrese peso y talla"}
            </div>
          </div>

          {/* Peso Ideal */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Peso Ideal
              </span>
              <MdAccessibility className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.pesoIdeal > 0 ? `${resultados.pesoIdeal} kg` : "--"}
            </div>
            <div className="text-sm text-gray-500">
              Fórmula de Broca
            </div>
          </div>

          {/* Relación Cintura/Cadera */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Relación C/C
              </span>
              <MdAccessibility className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.relacionCC > 0 ? resultados.relacionCC : "--"}
            </div>
            <div className={`text-sm font-medium ${resultados.colorCC}`}>
              {resultados.clasificacionCC || "Ingrese cintura y cadera"}
            </div>
          </div>

          {/* Densidad Corporal */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Densidad Corporal
              </span>
              <MdPerson className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.densidadCorporal > 0 ? resultados.densidadCorporal : "--"}
            </div>
            <div className="text-sm text-gray-500">
              g/cm³ (Durnin y Womersley)
            </div>
          </div>

          {/* Grasa Corporal */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                % Grasa Corporal
              </span>
              <MdPerson className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-2xl font-bold text-navy-700 dark:text-white">
              {resultados.grasaCorporal > 0 ? `${resultados.grasaCorporal}%` : "--"}
            </div>
            <div className="text-sm font-medium text-brand-600 dark:text-brand-400">
              {resultados.clasificacionGrasa || "Complete todos los datos"}
            </div>
          </div>

          {/* Masa Magra */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Masa Magra
              </span>
              <MdPerson className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.masaMagra > 0 ? `${resultados.masaMagra} kg` : "--"}
            </div>
            <div className="text-sm text-gray-500">
              Calculada automáticamente
            </div>
          </div>

          {/* FFMI */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                FFMI
              </span>
              <MdAccessibility className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-3xl font-bold text-navy-700 dark:text-white mb-1">
              {resultados.ffmi > 0 ? resultados.ffmi : "--"}
            </div>
            <div className={`text-sm font-medium ${resultados.colorFFMI}`}>
              {resultados.clasificacionFFMI || "Complete todos los datos"}
            </div>
          </div>

          {/* Riesgo Nutricional Braquial */}
          <div className="mb-6 p-4 rounded-xl bg-gray-50 dark:bg-navy-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Circ. Braquial (CB)
              </span>
              <MdPerson className="h-5 w-5 text-brand-500" />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {resultados.riesgoNutricional || "Ingrese circunferencia del brazo"}
            </div>
          </div>

          {/* Referencias IMC */}
          <div className="mb-4 p-4 rounded-xl bg-blue-50 dark:bg-navy-700">
            <h6 className="text-sm font-semibold text-navy-700 dark:text-white mb-2">
              Referencias IMC (OMS)
            </h6>
            <ul className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
              <li>• &lt; 18.5: Bajo peso</li>
              <li>• 18.5 - 24.9: Normal</li>
              <li>• 25 - 29.9: Sobrepeso</li>
              <li>• 30 - 34.9: Obesidad I</li>
              <li>• 35 - 39.9: Obesidad II</li>
              <li>• ≥ 40: Obesidad III</li>
            </ul>
          </div>

          {/* Referencias FFMI */}
          <div className="p-4 rounded-xl bg-green-50 dark:bg-navy-700">
            <h6 className="text-sm font-semibold text-navy-700 dark:text-white mb-2">
              Referencias FFMI
            </h6>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400">
              <div>
                <strong>Hombres:</strong>
                <ul className="space-y-1 mt-1">
                  <li>• &lt; 17: Bajo</li>
                  <li>• 17-19: Promedio</li>
                  <li>• 19-22: Alto</li>
                  <li>• &gt; 22: Muy alto</li>
                </ul>
              </div>
              <div>
                <strong>Mujeres:</strong>
                <ul className="space-y-1 mt-1">
                  <li>• &lt; 14: Bajo</li>
                  <li>• 14-16: Promedio</li>
                  <li>• 16-18: Alto</li>
                  <li>• &gt; 18: Muy alto</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  </div>
  );
};

export default Antropometria;
