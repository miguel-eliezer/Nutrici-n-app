import { PuntoMejorar } from "../types";

interface AnamnesisItem {
  id?: string;
  nombre: string;
  cantidad?: string;
  preparacion?: string;
}

interface TiempoComida {
  id?: string;
  nombre: string;
  hora?: string;
  items: AnamnesisItem[];
}

interface AnamnesisData {
  recordatorio24h?: TiempoComida[];
  frecuenciaConsumo?: {
    diasPorSemana?: Record<string, number>;
    frutas?: { tipos?: string[]; presupuesto?: string; comentario?: string };
  };
}

function normalizar(texto: string): string {
  return (texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function contieneAlgunTermino(texto: string, terminos: string[]): boolean {
  const n = normalizar(texto);
  return terminos.some((t) => n.includes(normalizar(t)));
}

function horaAMinutos(hora: string): number | null {
  if (!hora) return null;
  const [h, m] = hora.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function hayCategoria(items: AnamnesisItem[], terminos: string[]): boolean {
  return items.some((it) => contieneAlgunTermino(it.nombre, terminos));
}

function contarCategoria(items: AnamnesisItem[], terminos: string[]): number {
  return items.filter((it) => contieneAlgunTermino(it.nombre, terminos)).length;
}

function buscarTiempo(tiempos: TiempoComida[], nombre: string): TiempoComida | undefined {
  return tiempos.find((t) => normalizar(t.nombre).includes(normalizar(nombre)));
}

const PROTEINAS = [
  "pollo", "carne", "pescado", "pescados", "mariscos", "huevo", "huevos",
  "lomo", "pechuga", "res", "ternera", "cerdo", "jamón", "jamon", "atún", "atun", "salmón", "salmon",
  "queso", "yogur", "leche", "proteina", "proteína", "whey", "polvo",
];

const PESCADOS = [
  "pescado", "pescados", "atún", "atun", "salmón", "salmon", "merluza",
  "corvina", "trucha", "mojarra", "sardina", "sardinas", "bacalao",
];

const EMBUTIDOS_PROCESADOS = [
  "tocineta", "tocino", "salchicha", "salchichas", "chorizo", "mortadela",
  "jamón", "jamon", "embutido", "embutidos", "salami", "pepperoni",
  "hamburguesa", "hamburguesas", "perro", "hot dog", "pizza",
];

const FRUTAS_VERDURAS = [
  "manzana", "pera", "banano", "plátano", "platano", "naranja", "mandarina",
  "uva", "fresa", "fresas", "mora", "moras", "piña", "sandía", "sandia", "papaya",
  "mango", "kiwi", "limón", "limon", "aguacate", "tomate", "lechuga", "espinaca",
  "brocoli", "brócoli", "coliflor", "zanahoria", "pepino", "pimentón", "pimenton",
  "cebolla", "ajo", "calabacín", "calabacin", "berenjena", "remolacha", "apio",
  "verduras", "frutas", "ensalada",
];

const LEGUMBRES = [
  "lentejas", "garbanzos", "frijoles", "habichuelas", "alubias", "soya", "soja",
  "tofu", "guisantes", "arvejas", "chícharos", "chicharos",
];

const INTEGRALES = [
  "avena", "quinoa", "quínoa", "cebada", "salvado", "integral", "centeno",
  "bulgur", "mijo", "amaranto",
];

const REFINADOS = [
  "pan blanco", "arroz blanco", "pasta", "fideo", "fideos", "arepa blanca",
  "pan de molde", "baguette", "pan francés", "pan frances",
];

const FUERA_CASA = [
  "restaurante", "comedor", "cafetería", "cafeteria", "calle", "delivery",
  "domicilio", "pedido", "rápida", "rapida", "mc", "burger", "kentucky",
  "pizza", "subway", "arepera", "panadería", "panaderia",
];

const AZUCARES = [
  "gaseosa", "refresco", "jugo", "jugos", "jugo de caja", "dulce", "dulces",
  "chocolate", "chocolates", "galleta dulce", "galletas dulces", "helado", "helados",
  "postre", "postres", "azucar", "azúcar", "mermelada", "cereal azucarado",
  "pan dulce", "ponque", "torta", "pastel",
];

const FRITOS = [
  "frito", "fritos", "empanizado", "empanizados", "crocante", "crocantes",
  "papas fritas", "patatas fritas", "pollo frito", "chicharrón", "chicharron",
  "patacón", "patacon", "empanada frita", "tequeño",
];

const SODIO = [
  "sopa instantanea", "sopa instantánea", "ramen", "maggi", "conserva", "conservas",
  "enlatado", "enlatados", "snack salado", "papas fritas", "palomitas", "salchichas",
  "embutidos", "tocineta", "tocino",
];

const LACTEOS = [
  "leche", "yogur", "yogurt", "queso", "quesillo", "cuajada", "nata", "kumis",
];

const CALCIO_ALTERNATIVAS = [
  "tofu", "sardinas", "almendras", "naranja", "brócoli", "brocoli", "hojas verdes",
];

const GRASAS_SALUDABLES = [
  "aguacate", "aceite de oliva", "oliva", "nueces", "almendras", "semillas",
  "linaza", "linaza molida", "chia", "chía", "aceitunas", "palta",
];

const CAFEINA = ["cafe", "café", "energizante", "red bull", "monster", "guarana", "guaraná"];

export function sugerirPuntosMejorar(
  paciente: any,
  anamnesis: AnamnesisData | null | undefined
): { puntos: PuntoMejorar[]; variabilidad: string } {
  const puntos: PuntoMejorar[] = [];
  const titulosAgregados = new Set<string>();

  const agregarPunto = (titulo: string, descripcion: string) => {
    const clave = normalizar(titulo);
    if (titulosAgregados.has(clave)) return;
    titulosAgregados.add(clave);
    puntos.push({ titulo, descripcion });
  };

  if (!anamnesis || !Array.isArray(anamnesis.recordatorio24h)) {
    return { puntos: [{ titulo: "", descripcion: "" }], variabilidad: "" };
  }

  const tiempos = anamnesis.recordatorio24h.filter(
    (t) => Array.isArray(t.items) && t.items.length > 0
  );
  const todosLosItems = tiempos.flatMap((t) => t.items);
  const horarios = tiempos
    .map((t) => horaAMinutos(t.hora))
    .filter((m): m is number => m !== null)
    .sort((a, b) => a - b);

  const entrena =
    Array.isArray(paciente?.entrenamientos) && paciente.entrenamientos.length > 0;
  const ejercicio = paciente?.habitos?.ejercicio;
  const agua = paciente?.habitos?.agua;
  const alcohol = paciente?.habitos?.alcohol;
  const medicamentos = normalizar(paciente?.medicamentos || "");

  // 1. Agua
  if (!agua?.activo) {
    agregarPunto(
      "Aumentar el consumo de agua",
      "durante el día, ya que la ingesta reportada podría ser insuficiente para su nivel de actividad física y metabolismo actual."
    );
  }

  // 2. Distribución de proteínas
  const tiemposConProteina = tiempos.filter((t) =>
    hayCategoria(t.items, PROTEINAS)
  ).length;
  if (tiemposConProteina <= 2) {
    agregarPunto(
      "Mejorar la distribución de proteínas a lo largo del día",
      "incorporando fuentes proteicas en más tiempos de comida para favorecer la recuperación muscular y el mantenimiento de masa magra."
    );
  }

  // 3. Post-entrenamiento
  const proteinaEnCena = tiempos.some(
    (t) =>
      normalizar(t.nombre).includes("cena") &&
      hayCategoria(t.items, ["proteina", "proteína", "whey", "polvo"])
  );
  if (entrena && proteinaEnCena) {
    agregarPunto(
      "Optimizar la alimentación post-entrenamiento",
      "estableciendo una estrategia que permita aprovechar mejor la recuperación sin generar molestias digestivas asociadas al consumo de proteína en polvo junto con la cena."
    );
  }

  // 4. Grasas saturadas / procesados
  if (hayCategoria(todosLosItems, EMBUTIDOS_PROCESADOS)) {
    agregarPunto(
      "Reducir el consumo de alimentos ricos en grasas saturadas",
      "especialmente preparaciones con tocineta, embutidos y otros productos procesados, para favorecer el control del perfil lipídico y disminuir el riesgo cardiovascular."
    );
  }

  // 5. Períodos prolongados sin comer
  let maxGap = 0;
  for (let i = 1; i < horarios.length; i++) {
    maxGap = Math.max(maxGap, horarios[i] - horarios[i - 1]);
  }
  if (maxGap > 330) {
    agregarPunto(
      "Evitar períodos prolongados sin comer",
      "especialmente durante la jornada laboral, para mejorar el control del apetito, la energía y la adherencia al plan alimentario."
    );
  }

  // 6. Pescado
  if (!hayCategoria(todosLosItems, PESCADOS)) {
    agregarPunto(
      "Aumentar la frecuencia y variedad de pescados preparados con técnicas saludables",
      "como horno, plancha o vapor, para favorecer el aporte de proteínas de alta calidad y ácidos grasos omega-3."
    );
  }

  // 7. Frutas y verduras
  const fvCount = contarCategoria(todosLosItems, FRUTAS_VERDURAS);
  if (fvCount <= 2) {
    agregarPunto(
      "Incrementar el consumo de frutas y verduras variadas durante la semana",
      "con el fin de mejorar el aporte de fibra, antioxidantes y compuestos beneficiosos para la salud cardiometabólica."
    );
  }

  // 8. Actividad física
  if (!ejercicio?.activo && !entrena) {
    agregarPunto(
      "Mantener y reforzar el hábito de actividad física regular",
      "priorizando la constancia del entrenamiento de fuerza para preservar la masa muscular durante el proceso de reducción de grasa corporal."
    );
  }

  // 9. Comidas fuera de casa
  if (hayCategoria(todosLosItems, FUERA_CASA)) {
    agregarPunto(
      "Planificar mejor las comidas realizadas fuera del hogar",
      "seleccionando preparaciones con fuentes de proteína magra, vegetales y carbohidratos de buena calidad nutricional."
    );
  }

  // 10. Omeprazol
  if (medicamentos.includes("omeprazol") || medicamentos.includes("ranitidina")) {
    agregarPunto(
      "Monitorear el uso prolongado de omeprazol",
      "considerando la importancia de vigilar periódicamente nutrientes cuya absorción podría verse afectada, como vitamina B12, magnesio y hierro."
    );
  }

  // 11. Fibra
  const tieneLegumbres = hayCategoria(todosLosItems, LEGUMBRES);
  const tieneIntegrales = hayCategoria(todosLosItems, INTEGRALES);
  if (fvCount <= 2 && !tieneLegumbres && !tieneIntegrales) {
    agregarPunto(
      "Aumentar el aporte de fibra dietética",
      "incorporando cereales integrales, legumbres, frutas y verduras para mejorar el tránsito intestinal, la saciedad y el control glucémico."
    );
  }

  // 12. Azúcares añadidos
  if (hayCategoria(todosLosItems, AZUCARES)) {
    agregarPunto(
      "Reducir el consumo de azúcares añadidos y alimentos ultraprocesados dulces",
      "favoreciendo el consumo de fruta completa, postres caseros moderados y bebidas sin azúcar para mejorar el control metabólico."
    );
  }

  // 13. Alimentos fritos
  if (hayCategoria(todosLosItems, FRITOS)) {
    agregarPunto(
      "Reducir el consumo de alimentos fritos y empanizados",
      "priorizando técnicas de cocción como horno, plancha, vapor o hervido para disminuir el aporte de grasas saturadas y trans."
    );
  }

  // 14. Sodio/sal
  if (hayCategoria(todosLosItems, SODIO)) {
    agregarPunto(
      "Moderar el consumo de sodio/sal",
      "reduciendo alimentos enlatados, sopas instantáneas, embutidos y snacks salados, lo que ayuda al control de la presión arterial."
    );
  }

  // 15. Cereales integrales
  if (hayCategoria(todosLosItems, REFINADOS) && !tieneIntegrales) {
    agregarPunto(
      "Preferir cereales integrales",
      "reemplazando panes, arroces y pastas refinadas por opciones integrales para aumentar la fibra, vitaminas y minerales del plan."
    );
  }

  // 16. Grasas saludables
  if (!hayCategoria(todosLosItems, GRASAS_SALUDABLES)) {
    agregarPunto(
      "Incluir fuentes de grasas saludables",
      "como aguacate, aceite de oliva, frutos secos y semillas, que aportan ácidos grasos beneficiosos para la salud cardiovascular."
    );
  }

  // 17. Calcio
  if (!hayCategoria(todosLosItems, LACTEOS) && !hayCategoria(todosLosItems, CALCIO_ALTERNATIVAS)) {
    agregarPunto(
      "Incluir fuentes de calcio",
      "como lácteos, tofu, sardinas con hueso, almendras o verduras de hoja verde, para apoyar la salud ósea y dental."
    );
  }

  // 18. Desayuno
  const hayDesayuno = tiempos.some(
    (t) =>
      normalizar(t.nombre).includes("desayuno") ||
      (horaAMinutos(t.hora) !== null && horaAMinutos(t.hora)! < 660)
  );
  if (!hayDesayuno) {
    agregarPunto(
      "No omitir el desayuno",
      "incluyendo una primera comida equilibrada dentro de las primeras horas del día para regular el apetito y la energía."
    );
  }

  // 19. Cena tardía
  const cena = buscarTiempo(tiempos, "cena");
  const horaCena = horaAMinutos(cena?.hora || "");
  if (horaCena !== null && horaCena >= 1260) {
    // >= 21:00
    agregarPunto(
      "Adelantar la hora de la cena",
      "intentando que la última comida principal sea al menos 2-3 horas antes de acostarse para favorecer la digestión y la calidad del sueño."
    );
  }

  // 20. Cafeína tarde
  const cafeinaTarde = tiempos.some(
    (t) =>
      hayCategoria(t.items, CAFEINA) &&
      horaAMinutos(t.hora) !== null &&
      horaAMinutos(t.hora)! >= 900
  );
  if (cafeinaTarde) {
    agregarPunto(
      "Moderar la cafeína después del mediodía",
      "evitando café, té negro o bebidas energizantes en horas de la tarde/noche para no interferir con el sueño."
    );
  }

  // 21. Alcohol
  if (alcohol?.activo) {
    agregarPunto(
      "Moderar el consumo de alcohol",
      "dado que el alcohol puede afectar la recuperación, la calidad del sueño y el control de la composición corporal."
    );
  }

  // 22. Reflujo
  if (paciente?.sintomas?.reflujo) {
    agregarPunto(
      "Manejar síntomas de reflujo gastroesofágico",
      "evitando comidas abundantes, picantes, grasosas, café y acostarse inmediatamente después de comer."
    );
  }

  // 23. Calidad de sueño
  if (paciente?.calidadSueno === "mala" || paciente?.calidadSueno === "regular") {
    agregarPunto(
      "Cuidar la cena para mejorar la calidad del sueño",
      "optando por cenas ligeras, evitando estimulantes y alimentos pesados en horas nocturnas."
    );
  }

  // 24. Ansiedad alimentaria
  if (
    paciente?.ansiedadAlimentaria === "frecuente" ||
    paciente?.ansiedadAlimentaria === "siempre"
  ) {
    agregarPunto(
      "Trabajar la relación con la comida",
      "implementando pausas conscientes antes de comer, horarios regulares y buscando apoyo cuando la ansiedad condicione la alimentación."
    );
  }

  // 25. Monotonía / repetición
  const conteoPorNombre: Record<string, number> = {};
  todosLosItems.forEach((it) => {
    const clave = normalizar(it.nombre);
    conteoPorNombre[clave] = (conteoPorNombre[clave] || 0) + 1;
  });
  const hayRepeticion = Object.values(conteoPorNombre).some((c) => c >= 3);
  if (hayRepeticion) {
    agregarPunto(
      "Aumentar la variedad de alimentos",
      "rotando proteínas, cereales, frutas y verduras para mejorar el aporte de nutrientes y evitar la monotonía del plan."
    );
  }

  // 26. Comer consciente
  agregarPunto(
    "Practicar alimentación consciente",
    "comer sin distracciones (pantallas, trabajo), masticar lentamente y reconocer las señales de hambre y saciedad para mejorar la digestión y la relación con la comida."
  );

  // 27. Higiene de sueño
  agregarPunto(
    "Establecer una rutina de sueño regular",
    "dormir al menos 7-8 horas diarias y mantener horarios consistentes, ya que el sueño insuficiente afecta el hambre, el metabolismo y la recuperación."
  );

  // 28. Supervisión médica
  agregarPunto(
    "Mantener controles médicos periódicos",
    "realizar chequeos regulares de perfil lipídico, glicemia, presión arterial y función tiroidea para monitorear el impacto de los cambios en la alimentación."
  );

  // 29. Apoyo nutricional
  agregarPunto(
    "Seguir las indicaciones del plan nutricional",
    "respetar las porciones sugeridas, los horarios de comida y las frecuencias recomendadas para asegurar el logro de los objetivos establecidos."
  );

  // 30. Hidratación general
  agregarPunto(
    "Mantener una hidratación adecuada",
    "consumir al menos 1.5-2 litros de agua al día, aumentando en días calurosos o con actividad física, para apoyar el metabolismo y la función celular."
  );

  const variabilidad =
    "Aumentar la diversidad de alimentos dentro del plan, incorporando distintas fuentes de proteínas, carbohidratos y micronutrientes para mejorar la calidad nutricional global y favorecer la adherencia, evitando patrones repetitivos.";

  return {
    puntos: puntos.length > 0 ? puntos : [{ titulo: "", descripcion: "" }],
    variabilidad,
  };
}
