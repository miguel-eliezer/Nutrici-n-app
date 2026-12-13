import { clasificarIMC, clasificarIMCPediatrico, palabraNutricionalPlana } from "utils/clasificacionIMC";
import { buscarLMS, calcularEdadMeses, calcularZScore, clasificarZScore } from "utils/zScoreCalculator";
import { edadAnios, edadTexto } from "utils/edadPaciente";
import { aFechaLocal, fechaValida } from "utils/fechas";

function formatearFecha(iso: string): string {
  try {
    const fecha = aFechaLocal(iso);
    if (!fechaValida(fecha)) return iso;
    return fecha.toLocaleDateString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    });
  } catch {
    return iso;
  }
}

function fmtEs(valor: string | number | undefined, decimales = 1): string {
  if (valor === undefined || valor === null || valor === "") return "—";
  const num =
    typeof valor === "string"
      ? parseFloat(valor.replace(/,/g, "."))
      : Number(valor);
  if (Number.isNaN(num)) return String(valor);
  return num.toLocaleString("es-ES", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

function num(valor: string | number | undefined): number | null {
  if (valor === undefined || valor === null || valor === "") return null;
  const n =
    typeof valor === "string"
      ? parseFloat(valor.replace(/,/g, "."))
      : Number(valor);
  return Number.isNaN(n) ? null : n;
}

export interface ContextoReemplazo {
  nombre: string;
  fechaConsulta: string;
  fechaProxima: string;
  sexo: string;
  edad: string | number;
  clasifIMC: string;
  imcFmt: string;
  cinturaFmt: string;
  grasaFmt2: string;
  grasaFmt1: string;
  subescFmt: string;
  supraFmt: string;
  bicipFmt: string;
  braquialFmt: string;
  magraFmt: string;
  ffmiFmt: string;
  cinturaObj: string;
  subescObj: string;
  supraObj: string;
  grasaObj: string;
}

export function buildContexto(
  paciente: any,
  registroAntropometria: any,
  proximaConsulta?: string
): ContextoReemplazo {
  const tokensNombre = (paciente?.nombre || "PACIENTE").trim().split(/\s+/).filter(Boolean);
  const idxApellido = tokensNombre.length <= 3 ? tokensNombre.length - 1 : tokensNombre.length - 2;
  const nombreCorto =
    tokensNombre.length > 1
      ? `${tokensNombre[0]} ${tokensNombre[idxApellido]}`
      : tokensNombre[0] || "PACIENTE";
  const nombre = nombreCorto.toUpperCase();
  const fechaConsulta = registroAntropometria?.fecha
    ? formatearFecha(registroAntropometria.fecha)
    : "—/—/—";
  const fechaProxima = proximaConsulta
    ? formatearFecha(proximaConsulta)
    : paciente?.proximaConsulta
    ? formatearFecha(paciente.proximaConsulta)
    : "—/—/—";

  const sexo = (paciente?.sexo || "").toLowerCase().startsWith("f") ? "femenino" : "masculino";
  // Texto de edad vigente (años y meses si aplica) derivado de la fecha de nacimiento.
  const edad = edadTexto(paciente?.fechaNacimiento, paciente?.edad, "—");
  const edadNum = edadAnios(paciente?.fechaNacimiento, paciente?.edad);
  const imc = registroAntropometria?.imc;
  // Pediátricos: la clasificación de IMC debe salir con z-score (IMC/Edad),
  // nunca con las tablas de adulto. Antes de5 años se usa Peso/Talla.
  const edadNumCtx = edadNum ?? parseInt(String(edad), 10);
  const esPediCtx =
    !isNaN(edadNumCtx) && edadNumCtx >= 0 && edadNumCtx < 20;
  let clasifIMC: string;
  if (esPediCtx && imc && Number(imc) > 0) {
    const mesesCtx = paciente?.fechaNacimiento
      ? calcularEdadMeses(paciente.fechaNacimiento)
      : !isNaN(edadNumCtx)
        ? edadNumCtx * 12 + 6
        : 0;
    const infoCtx = clasificarIMCPediatrico(Number(imc), mesesCtx, sexo);
    if (infoCtx) {
      // Palabra simple: el plan PDF lo lee el paciente.
      clasifIMC = palabraNutricionalPlana(infoCtx.clasificacion).toLowerCase();
    } else {
      const pesoCtx = Number(registroAntropometria?.peso) || 0;
      const tallaCtx = Number(registroAntropometria?.talla) || 0;
      const lmsCtx =
        mesesCtx < 61 && pesoCtx > 0 && tallaCtx > 0
          ? buscarLMS(mesesCtx < 24 ? "pesoLongitud" : "pesoEstatura", sexo, tallaCtx)
          : null;
      clasifIMC = (
        lmsCtx
          ? palabraNutricionalPlana(
              clasificarZScore(calcularZScore(pesoCtx, lmsCtx.L, lmsCtx.M, lmsCtx.S)),
            )
          : palabraNutricionalPlana(
              registroAntropometria?.clasificacionZScore ||
                registroAntropometria?.clasificacionIMC ||
                "normal",
            )
      ).toLowerCase();
    }
  } else {
    clasifIMC = (
      imc && imc > 0
        ? clasificarIMC(Number(imc), registroAntropometria.edad).clasificacion
        : registroAntropometria?.clasificacionIMC || "sobrepeso"
    ).toLowerCase();
  }
  const cintura = registroAntropometria?.cintura;
  const grasa = registroAntropometria?.grasaCorporal;
  const subescapular = registroAntropometria?.subescapular;
  const suprailiaco = registroAntropometria?.suprailiaco;
  const bicipital = registroAntropometria?.bicipital;
  const braquial =
    registroAntropometria?.circunferenciaBraquial ?? registroAntropometria?.brazo;
  const magra = registroAntropometria?.masaMagra;
  const ffmi = registroAntropometria?.ffmi;

  const grasaN = num(grasa);
  const grasaObj =
    grasaN !== null ? Math.max(15, +(grasaN - 4).toFixed(1)) : 28;
  const cinturaN = num(cintura);
  const cinturaObj =
    cinturaN !== null ? Math.max(60, Math.round(cinturaN - 5)) : 94;
  const subescN = num(subescapular);
  const subescObj =
    subescN !== null ? Math.max(5, Math.round(subescN - 3)) : 17;
  const supraN = num(suprailiaco);
  const supraObj =
    supraN !== null ? Math.max(5, Math.round(supraN - 4)) : 18;

  return {
    nombre,
    fechaConsulta,
    fechaProxima,
    sexo,
    edad,
    clasifIMC,
    imcFmt: fmtEs(imc, 1),
    cinturaFmt: fmtEs(cintura, 1),
    grasaFmt2: fmtEs(grasa, 2),
    grasaFmt1: fmtEs(grasa, 1),
    subescFmt: fmtEs(subescapular, 1),
    supraFmt: fmtEs(suprailiaco, 1),
    bicipFmt: fmtEs(bicipital, 1),
    braquialFmt: fmtEs(braquial, 1),
    magraFmt: fmtEs(magra, 1),
    ffmiFmt: fmtEs(ffmi, 2),
    cinturaObj: fmtEs(cinturaObj, 0),
    subescObj: fmtEs(subescObj, 0),
    supraObj: fmtEs(supraObj, 0),
    grasaObj: fmtEs(grasaObj, 0),
  };
}

export function aplicarReemplazosPagina3(
  texto: string,
  ctx: ContextoReemplazo
): string {
  let t = texto;
  const edadNum = parseInt(String(ctx.edad), 10);
  const esPedi = !isNaN(edadNum) && edadNum >= 0 && edadNum < 20;
  const esFem = (ctx.sexo || "").toLowerCase().startsWith("femen");
  const cabecera = esPedi
    ? `Paciente ${esFem ? "femenina" : "masculino"}`
    : `Paciente adult${esFem ? "a" : "o"} ${esFem ? "femenina" : "masculino"}`;
  t = t.replace(
    "Paciente adulto masculino de 60 años que presenta estado nutricional de",
    `${cabecera} de ${ctx.edad} que presenta estado nutricional de`
  );
  // MINSAL: en menores de 5 años el estado nutricional se evalúa con peso y
  // talla, nunca con IMC — se reemplaza la frase completa de la plantilla.
  if (esPedi && edadNum >= 0 && edadNum < 5) {
    t = t.replace(
      "sobrepeso según índice de masa corporal (IMC: 28,5 kg/m²)",
      `${ctx.clasifIMC} según peso y talla`,
    );
  }
  t = t.replace("sobrepeso", ctx.clasifIMC);
  t = t.replace("28,5", ctx.imcFmt);
  t = t.replace(/99,1/g, ctx.cinturaFmt);
  t = t.replace("32,83", ctx.grasaFmt2);
  t = t.replace("32,8", ctx.grasaFmt1);
  t = t.replace(/20 mm/g, `${ctx.subescFmt} mm`);
  t = t.replace(/22 mm/g, `${ctx.supraFmt} mm`);
  t = t.replace("9,5 mm", `${ctx.bicipFmt} mm`);
  t = t.replace("37,3 cm", `${ctx.braquialFmt} cm`);
  t = t.replace("57,3 kg", `${ctx.magraFmt} kg`);
  t = t.replace("19,14", ctx.ffmiFmt);
  t = t.replace("38,3 cm", `${ctx.braquialFmt} cm`);
  t = t.replace("94 cm", `${ctx.cinturaObj} cm`);
  t = t.replace("17 mm", `${ctx.subescObj} mm`);
  t = t.replace("18 mm", `${ctx.supraObj} mm`);
  t = t.replace("28%", `${ctx.grasaObj}%`);
  return t;
}

export const lineasResumenPagina3PorDefecto = [
  "Paciente adulto masculino de 60 años que presenta estado nutricional de ",
  "sobrepeso según índice de masa corporal (IMC: 28,5 kg/m²), con riesgo ",
  "cardiovascular y metabólico aumentado según circunferencia de cintura ",
  "(99,1 cm). Presenta un porcentaje de masa grasa elevado (32,83%), ",
  "compatible con exceso de adiposidad corporal, con predominio de ",
  "acumulación grasa a nivel abdominal y troncal, evidenciado por los ",
  "pliegues subescapular (20 mm) y suprailíaco (22 mm) en comparación ",
  "con el pliegue bicipital (9,5 mm), según referencias de Frisancho. ",
  "Asimismo, presenta una adecuada reserva de masa muscular según ",
  "circunferencia braquial (37,3 cm), masa magra total (57,3 kg) e índice de ",
  "masa libre de grasa (FFMI: 19,14 kg/m²), lo que sugiere una buena ",
  "conservación de tejido muscular asociada a la práctica regular de ",
  "actividad física. ",
  "Meta antropométrica: disminución del porcentaje de masa grasa de ",
  "32,8% a 28%, manteniendo la masa muscular actual; aumento de la ",
  "máxima protuberancia del bíceps de 38,3 cm a 39 cm; disminución de la ",
  "circunferencia de cintura de 99,1 cm a 94 cm; disminución del pliegue ",
  "subescapular de 20 mm a 17 mm y disminución del pliegue suprailíaco ",
  "de 22 mm a 18 mm. ",
];

export function generarResumenPagina3(ctx: ContextoReemplazo): string[] {
  return lineasResumenPagina3PorDefecto.map((linea) =>
    aplicarReemplazosPagina3(linea, ctx)
  );
}
