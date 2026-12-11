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

function parsearConsumoAgua(agua: any): { texto: string; mlDia: number | null } {
  const cantidad = String(agua?.cantidad ?? "").trim();
  const unidad = String(agua?.unidad ?? "").trim();
  const aLitros = (n: number, u: string): number => {
    const norm = u.toLowerCase();
    if (norm.startsWith("ml")) return n;
    if (norm.startsWith("litro") || norm === "l") return n * 1000;
    return n * 250; // 1 vaso ≈ 250 ml
  };

  // Formato actual: cantidad numérica + unidad (p. ej. "8" "vasos/día").
  if (cantidad && unidad) {
    const n = parseFloat(cantidad.replace(",", "."));
    if (!isNaN(n)) {
      return {
        texto: `${cantidad} ${unidad}`,
        mlDia: Math.round(aLitros(n, unidad)),
      };
    }
  }

  // Formato antiguo: texto libre en cantidad o frecuencia ("4-6 vasos", "7 vasos/día").
  const texto = [cantidad, unidad, String(agua?.frecuencia || "").trim()]
    .filter(Boolean)
    .join(" ");
  if (!texto) return { texto: "", mlDia: null };
  const match = texto.match(/([\d.,]+)\s*(vasos?|ml|litros?|l)\b/i);
  if (!match) return { texto, mlDia: null };
  const n = parseFloat(match[1].replace(",", "."));
  if (isNaN(n)) return { texto, mlDia: null };
  return { texto, mlDia: Math.round(aLitros(n, match[2])) };
}

function contextoConsumoAgua(agua: any): string {
  const { texto, mlDia } = parsearConsumoAgua(agua);
  if (!texto || mlDia === null) return "";
  return `Consumo actual registrado: ${texto} (≈${mlDia} ml/día).`;
}

function sugerenciaHidratacion(agua: any): { titulo: string; descripcion: string } {
  const { texto, mlDia } = parsearConsumoAgua(agua);
  const objetivoMl = 2000;

  if (!texto || mlDia === null) {
    return {
      titulo: "Registrar y mejorar el consumo de agua",
      descripcion:
        "se recomienda consumir al menos 2 litros (8 vasos) de agua al día, distribuidos a lo largo de la jornada; registrar la ingesta ayuda a verificar el cumplimiento.",
    };
  }

  if (mlDia < objetivoMl) {
    const faltan = objetivoMl - mlDia;
    return {
      titulo: `Aumentar el consumo de agua (actual: ${texto})`,
      descripcion: `actualmente consume aproximadamente ${texto} (≈${mlDia} ml/día); se sugiere incrementar de forma progresiva alrededor de ${faltan} ml más al día hasta alcanzar al menos 2 litros (8 vasos), distribuidos en la mañana, tarde y noche.`,
    };
  }

  return {
    titulo: `Mantener el consumo de agua (${texto})`,
    descripcion: `su ingesta actual (≈${mlDia} ml/día) es adecuada; mantenga el hábito y auméntelo en días calurosos o con mayor actividad física.`,
  };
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

const BRISTOL_SUGERENCIAS: Record<string, { titulo: string; descripcion: string }[]> = {
  "1": [
    {
      titulo: "Aumentar progresivamente el consumo de agua",
      descripcion: "durante el día.",
    },
    {
      titulo: "Incluir más alimentos ricos en fibra",
      descripcion: "como frutas, verduras y cereales integrales, según su plan.",
    },
  ],
  "2": [
    {
      titulo: "Revisar que esté tomando suficiente agua",
      descripcion: "durante el día.",
    },
    {
      titulo: "Aumentar gradualmente la fibra de la alimentación",
      descripcion: "y mantener actividad física regular.",
    },
  ],
  "3": [
    {
      titulo: "Mantener una buena hidratación",
      descripcion: "durante el día.",
    },
    {
      titulo: "Procurar mantener un consumo regular de frutas, verduras y otras fuentes de fibra",
      descripcion: "para favorecer el tránsito intestinal.",
    },
  ],
  "4": [
    {
      titulo: "¡Muy bien! Mantener el consumo habitual de agua",
      descripcion: "que favorece una consistencia intestinal normal.",
    },
    {
      titulo: "Continuar con una alimentación variada",
      descripcion: "con suficiente fibra, frutas y verduras.",
    },
  ],
  "5": [
    {
      titulo: "Observar si está evacuando con mayor frecuencia de lo habitual",
      descripcion: "",
    },
    {
      titulo: "Revisar si recientemente aumentó mucho la fibra, el café, los edulcorantes o algún alimento específico",
      descripcion: "",
    },
  ],
  "6": [
    {
      titulo: "Asegurar una buena hidratación",
      descripcion: "especialmente si ha tenido varias evacuaciones.",
    },
    {
      titulo: "Observar qué alimentos, bebidas o cambios recientes en su alimentación pueden estar relacionados con esta consistencia",
      descripcion: "",
    },
  ],
  "7": [
    {
      titulo: "Priorizar la hidratación y la reposición de líquidos y electrolitos",
      descripcion: "para evitar la deshidratación.",
    },
    {
      titulo: "Consultar con un profesional de salud",
      descripcion: "si esta consistencia persiste o aparece sangre, fiebre, dolor intenso, vómitos o mucha debilidad.",
    },
  ],
};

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

  // Punto según la Escala de Bristol seleccionada en la historia del paciente
  const tipoBristol = String(paciente?.escalaBristol || "").trim();
  const opcionesBristol = BRISTOL_SUGERENCIAS[tipoBristol];
  let puntoBristol =
    opcionesBristol && opcionesBristol.length > 0
      ? opcionesBristol[Math.floor(Math.random() * opcionesBristol.length)]
      : null;

  // Si la recomendación de Bristol habla de hidratación, se personaliza con el consumo real
  if (
    puntoBristol &&
    /hidrat|agua/i.test(`${puntoBristol.titulo} ${puntoBristol.descripcion}`)
  ) {
    const contexto = contextoConsumoAgua(paciente?.habitos?.agua);
    if (contexto) {
      puntoBristol = {
        ...puntoBristol,
        descripcion: `${puntoBristol.descripcion} ${contexto}`.trim(),
      };
    }
  }

  // ── Sugerencias desde "Síntomas y Estilo de Vida" (pedido de la clienta) ──
  // Se generan aunque no haya anamnesis cargada.
  const puntosEstilo: { titulo: string; descripcion: string }[] = [];
  if (String(paciente?.ansiedadAlimentaria || "").trim()) {
    puntosEstilo.push({
      titulo: "Manejo de la ansiedad alimentaria",
      descripcion:
        "Registrar los momentos de ansiedad y trabajar la regularidad de las tomas: programar horarios de comida, masticar despacio y usar técnicas de manejo (respiración, distracción) antes de recurrir a la alimentación.",
    });
  }
  const suenoCalidad = String(paciente?.calidadSueno || "").trim().toLowerCase();
  if (suenoCalidad === "regular" || suenoCalidad === "mala") {
    puntosEstilo.push({
      titulo: "Calidad del sueño",
      descripcion:
        "Revisar la higiene del sueño (horario estable, evitar pantallas y cafeína al final del día): un sueño irregular o insuficiente altera el apetito y la adherencia al plan.",
    });
  }
  const colorOrina = String(paciente?.colorOrina || "").trim();
  if (colorOrina === "amarillo_oscuro" || colorOrina === "marron") {
    puntosEstilo.push({
      titulo: "Hidratación según el color de orina",
      descripcion:
        "El color de orina oscuro indica hidratación baja: aumentar los líquidos de forma gradual (salvo restricción hídrica indicada) y reevaluar el color en la próxima consulta.",
    });
  } else if (colorOrina === "rojo") {
    puntosEstilo.push({
      titulo: "Color de orina rojo",
      descripcion:
        "Requiere valoración clínica antes de ajustar la alimentación: puede deberse a sangre, alimentos o medicación. Registrar el hallazgo y consultar al profesional.",
    });
  }
  const frecEvac = String(paciente?.frecuenciaEvacuaciones || "")
    .trim()
    .toLowerCase();
  if (frecEvac.includes("cada 3")) {
    puntosEstilo.push({
      titulo: "Evacuaciones poco frecuentes",
      descripcion:
        "Evacuar cada 3 días o más: revisar fibra dietética, líquidos y rutina de horarios; incorporar alimentos con fibra de forma gradual según tolerancia.",
    });
  } else if (frecEvac.includes("más de 3")) {
    puntosEstilo.push({
      titulo: "Evacuaciones frecuentes",
      descripcion:
        "Más de 3 evacuaciones al día: registrar duración, relación con comidas y posibles desencadenantes; si persiste o hay sangre o fiebre, derivar a valoración clínica.",
    });
  }

  if (!anamnesis || !Array.isArray(anamnesis.recordatorio24h)) {
    const base = [...(puntoBristol ? [puntoBristol] : []), ...puntosEstilo];
    return {
      puntos: base.length > 0 ? base : [{ titulo: "", descripcion: "" }],
      variabilidad: "",
    };
  }

  // El punto de Bristol siempre aparece primero
  if (puntoBristol) {
    agregarPunto(puntoBristol.titulo, puntoBristol.descripcion);
  }
  // Sugerencias desde "Síntomas y Estilo de Vida" (deduplicadas por título).
  for (const p of puntosEstilo) {
    agregarPunto(p.titulo, p.descripcion);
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

  // 1. Hidratación personalizada según el consumo de agua registrado
  {
    const hidra = sugerenciaHidratacion(agua);
    agregarPunto(hidra.titulo, hidra.descripcion);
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

  const variabilidad =
    "Aumentar la diversidad de alimentos dentro del plan, incorporando distintas fuentes de proteínas, carbohidratos y micronutrientes para mejorar la calidad nutricional global y favorecer la adherencia, evitando patrones repetitivos.";

  return {
    puntos:
      puntos.length > 0
        ? puntos
        : [{ titulo: "", descripcion: "" }],
    variabilidad,
  };
}
