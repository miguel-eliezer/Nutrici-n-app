/**
 * Genera los PDFs de material educativo por POBLACIÓN (S9.5) y los guarda en
 * public/fichas-patologias/ con extensión .pdf.bin (misma convención que las
 * fichas de patologías: son PDFs normales renombrados).
 *
 * Todos los documentos salen con la marca "BORRADOR — pendiente de validación
 * de la nutricionista": el contenido es una propuesta de trabajo basada en
 * recomendaciones estándar y debe ser revisado antes de entregarlo a pacientes.
 *
 * Uso:  node scripts/generarFichasPoblaciones.js
 */
const fs = require("fs");
const path = require("path");
const jsPDF = require("jspdf").jsPDF;
const autoTable = require("jspdf-autotable").default || require("jspdf-autotable");

const SALIDA = path.join(__dirname, "..", "public", "fichas-patologias");

const MORADO = [107, 0, 179];
const GRIS = [90, 90, 90];
const GRIS_CLARO = [130, 130, 130];
const NEGRO = [0, 0, 0];

const MARCA = "BORRADOR — pendiente de validación de la nutricionista";

/**
 * @param {{ archivo: string, titulo: string, subtitulo: string,
 *           secciones: { titulo: string, items: string[] }[],
 *           tabla?: { titulo: string, head: string[], body: string[][] } } doc
 */
function generar(doc) {
  const pdf = new jsPDF("p", "mm", "letter");
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();
  const margin = 18;
  const contentW = pageW - margin * 2;
  let y = margin;

  const salto = (espacio) => {
    if (y + espacio > pageH - 24) {
      pie();
      pdf.addPage();
      y = margin;
    }
  };

  const pie = () => {
    const h = pageH - 12;
    pdf.setFont("helvetica", "italic");
    pdf.setFontSize(7.5);
    pdf.setTextColor(...GRIS_CLARO);
    pdf.text(MARCA, margin, h);
    pdf.text(
      `Página ${pdf.internal.getNumberOfPages()}`,
      pageW - margin,
      h,
      { align: "right" }
    );
  };

  // ── Encabezado ────────────────────────────────────────────────────────────
  pdf.setFillColor(...MORADO);
  pdf.rect(0, 0, pageW, 3, "F");

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.setTextColor(...MORADO);
  const tituloLineas = pdf.splitTextToSize(doc.titulo, contentW);
  tituloLineas.forEach((l) => {
    pdf.text(l, margin, y + 7);
    y += 8;
  });

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(10.5);
  pdf.setTextColor(...GRIS);
  pdf.splitTextToSize(doc.subtitulo, contentW).forEach((l) => {
    pdf.text(l, margin, y + 3);
    y += 5;
  });
  y += 4;

  // Cinta de borrador
  pdf.setFillColor(255, 244, 200);
  pdf.setDrawColor(230, 190, 80);
  const cintaH = 9;
  pdf.roundedRect(margin, y, contentW, cintaH, 2, 2, "FD");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.setTextColor(150, 100, 0);
  pdf.text(MARCA, margin + 4, y + 6);
  y += cintaH + 8;

  // ── Secciones ─────────────────────────────────────────────────────────────
  doc.secciones.forEach((sec) => {
    salto(16);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...MORADO);
    pdf.text(sec.titulo, margin, y);
    y += 6;
    pdf.setDrawColor(220, 210, 235);
    pdf.line(margin, y, pageW - margin, y);
    y += 5;

    sec.items.forEach((item) => {
      const esBullet = item.startsWith("- ");
      const texto = esBullet ? item.slice(2) : item;
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(...(esBullet ? NEGRO : [40, 40, 40]));
      const x = esBullet ? margin + 3 : margin;
      if (esBullet) {
        pdf.setFillColor(...MORADO);
        pdf.circle(margin + 1.2, y - 1.1, 0.7, "F");
      }
      const lineas = pdf.splitTextToSize(texto, contentW - (x - margin));
      lineas.forEach((l) => {
        salto(6);
        pdf.text(l, x, y);
        y += 4.6;
      });
      y += 1.6;
    });
    y += 4;
  });

  // ── Tabla opcional ────────────────────────────────────────────────────────
  if (doc.tabla) {
    salto(40);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.setTextColor(...MORADO);
    pdf.text(doc.tabla.titulo, margin, y);
    y += 4;
    autoTable(pdf, {
      startY: y,
      head: [doc.tabla.head],
      body: doc.tabla.body,
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: MORADO, fontSize: 9 },
      margin: { left: margin, right: margin },
      didDrawPage: () => pie(),
    });
    y = pdf.lastAutoTable.finalY + 8;
  }

  pie();

  const salida = path.join(SALIDA, doc.archivo);
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.writeFileSync(salida, Buffer.from(pdf.output("arraybuffer")));
  console.log(
    `✓ ${doc.archivo} — ${pdf.internal.getNumberOfPages()} página(s), ${(
      fs.statSync(salida).size / 1024
    ).toFixed(0)} KB`
  );
}

const DOCS = [
  // ── 1. Deportista ────────────────────────────────────────────────────────
  {
    archivo: "deportista.pdf.bin",
    titulo: "Alimentación del deportista",
    subtitulo:
      "Guía práctica para ajustar energía, macronutrientes e hidratación a la carga de entrenamiento.",
    secciones: [
      {
        titulo: "1. Objetivos nutricionales",
        items: [
          "- Energía suficiente para cubrir el gasto: se ajusta con el peso, la carga y la composición corporal; la pérdida de peso nunca debe comprometer el rendimiento ni la densidad ósea.",
          "- Carbohidratos: 5–7 g/kg/día en carga moderada y 7–10 g/kg/día en carga alta o doble sesión (pueden superar 10 g/kg en deportes de resistencia prolongados).",
          "- Proteína: 1.4–2.0 g/kg/día, repartida en 4–5 tomas de 0.3–0.4 g/kg (0.4 g/kg en las comidas principales).",
          "- Grasas: 20–35 % de las kcal, sin bajar de 0.8 g/kg/día; priorizar pescado azul, frutos secos, aceite de oliva y aguacate.",
        ],
      },
      {
        titulo: "2. Momentos alrededor del ejercicio",
        items: [
          "Pre (2–4 h antes): comida principal con carbohidratos de media/baja fibra, proteína magra y poca grasa. Ej: arroz + pollo + plátano.",
          "Pre inmediato (30–60 min): 15–30 g de carbohidrato fácil (plátano, barra, pan con miel) si se entrena en ayunas o con poca tolerancia.",
          "Durante (sesiones > 60–90 min): 30–60 g de carbohidrato por hora (bebida isotónica, geles, pasas); hasta 90 g/h en sesiones > 2.5 h combinando glucosa + fructosa.",
          "Post (primeras 2 h): 1.0–1.2 g/kg de carbohidrato + 20–30 g de proteína de alto valor biológico. Ej: yogurt con fruta y granola, o batido de suero con plátano.",
        ],
      },
      {
        titulo: "3. Hidratación y electrolitos",
        items: [
          "- 5–7 ml/kg de agua en las 3–4 h previas; si la orina sale oscura, repetir 3–5 ml/kg 2 h antes.",
          "- Durante: 400–800 ml/h ajustando a la sudoración (pesar antes y después para personalizar).",
          "- Sesiones > 1 h, calor o sudoración intensa: electrolitos (sodio 300–600 mg/l) y carbohidrato en la bebida.",
          "- Recuperar el peso perdido en las 2–4 h siguientes: 1,25–1,5 l por cada kg perdido.",
        ],
      },
      {
        titulo: "4. Errores frecuentes",
        items: [
          "- Entrenar en ayunas de forma habitual con sesiones exigentes (mayor catabolismo y peor recuperación).",
          "- Priorizar suplementos por encima de la alimentación: la base son los alimentos; la creatina monohidratada (3–5 g/día) es el suplemento con más respaldo.",
          "- Restricción de carbohidratos en deportes de fuerza o de intervalos.",
          "- No planificar la alimentación en viajes, competencias o dobles sesiones.",
        ],
      },
    ],
    tabla: {
      titulo: "5. Ejemplo de día con entrenamiento por la tarde",
      head: ["Momento", "Ejemplo", "Aporte aprox."],
      body: [
        ["Desayuno", "Avena con leche, plátano y huevos revueltos", "550–650 kcal"],
        ["Media mañana", "Yogurt natural con fruta y pan tostado", "250–300 kcal"],
        ["Almuerzo", "Arroz, pechuga de pollo, ensalada y 1 cda de aceite", "700–800 kcal"],
        ["Pre-entreno (60 min)", "Plátano y tostadas con miel", "180–220 kcal"],
        ["Durante", "Bebida con carbohidrato y electrolitos", "30–60 g CH/h"],
        ["Post-entreno", "Batido de suero con leche o agua de coco", "250–300 kcal"],
        ["Cena", "Pescado, papa al horno y verduras salteadas", "600–700 kcal"],
      ],
    },
  },

  // ── 2. Pediatría ─────────────────────────────────────────────────────────
  {
    archivo: "pediatria.pdf.bin",
    titulo: "Alimentación en la infancia",
    subtitulo:
      "Porciones por edad, organización de las comidas y hábitos para crecer sano sin batallas en la mesa.",
    secciones: [
      {
        titulo: "1. Principios para todas las edades",
        items: [
          "- El agua es la bebida principal; limitar jugos y azúcar añadido a < 25 g/día (6 cucharaditas).",
          "- 5 comidas al día (3 principales + 2 meriendas) con horarios regulares y sin pantallas en la mesa.",
          "- Ofrecer, no obligar: el adulto decide QUÉ se sirve, CUÁNDO y DÓNDE; el niño decide SI come y CUÁNTO.",
          "- Exponer cada alimento entre 8 y 15 veces antes de darlo por rechazado; acompañar con el propio ejemplo del adulto.",
          "- Limitar ultraprocesados (snacks, galletas, embutidos, gaseosas): no ocupan el lugar de los alimentos reales.",
        ],
      },
      {
        titulo: "2. Meriendas",
        items: [
          "- Merienda de media mañana y de la tarde: fruta, lácteo, frutos secos (sin sal, con supervisión si hay antecedentes de alergia) o un sándwich integral.",
          "- Evitar que la merienda sea una \"porción extra\" de la comida principal ni sustituir comidas con snacks.",
        ],
      },
      {
        titulo: "3. Señales de alerta",
        items: [
          "- Rechazo persistente de texturas, menos de 2 comidas familiares aceptadas, o peso que no sigue su curva: consultar.",
          "- Estreñimiento: aumentar fibra gradualmente + líquidos + actividad física.",
          "- Dietas muy restrictivas (sin lácteos, sin carnes, sin gluten sin diagnóstico): evaluar riesgo de deficiencias.",
        ],
      },
      {
        titulo: "4. Recomendaciones según edad",
        items: [
          "- 4–8 años: acompañar el desayuno siempre, servir porciones pequeñas y repetir si hay apetito, evitar bebidas con cafeína.",
          "- 9–13 años: momento de mayor crecimiento; no restringir carbohidratos ni grasas, cubrir calcio y hierro.",
          "- 14–18 años: el adolescente decide buena parte de su alimentación; enfatizar desayuno, proteína en cada comida y grasas saludables; revisar consumo de energéticas y bebidas azucaradas.",
        ],
      },
    ],
    tabla: {
      titulo: "5. Porciones diarias por edad (guías de referencia)",
      head: ["Grupo", "4–8 años", "9–13 años", "14–18 años"],
      body: [
        ["Cereales (porciones)", "5", "6", "6–8"],
        ["Verduras (porciones)", "5", "6", "6–8"],
        ["Frutas (porciones)", "4", "4–5", "4–5"],
        ["Lácteos (porciones)", "2,5", "3", "3"],
        ["Proteínas (porciones)", "4", "5", "5–6,5"],
        ["Grasas saludables", "3–4 tsp", "4–5 tsp", "5–6 tsp"],
      ],
    },
  },

  // ── 3. Adulto mayor ──────────────────────────────────────────────────────
  {
    archivo: "adulto-mayor.pdf.bin",
    titulo: "Alimentación del adulto mayor",
    subtitulo:
      "Proteína, densidad nutricional y hábitos para preservar masa muscular, función y autonomía.",
    secciones: [
      {
        titulo: "1. Proteína y masa muscular",
        items: [
          "- 1.0–1.2 g/kg de proteína por día; 1.2–1.5 g/kg si hay sarcopenia, herida, infección o recuperación de cirugía.",
          "- Repartir en 3–4 comidas con 25–30 g de proteína de alta biología en cada una (huevo, lácteo, pescado, pollo, legumbres con cereal).",
          "- Priorizar texturas masticables o blandas según la dentadura prótesis: huevo, pescado, purés, legumbres bien cocidas, quesos.",
        ],
      },
      {
        titulo: "2. Densidad nutricional y líquidos",
        items: [
          "- Comidas pequeñas y frecuentes si el apetito es bajo; usar aceite de oliva, frutos secos molidos y lácteos para sumar kcal sin volumen.",
          "- Hidratación: no depender de la sed (puede estar disminuida); 1,5–2 L/día repartidos, vigilando edemas y función renal.",
          "- Fibra + líquidos para estreñimiento (muy común por sedentarismo y medicación).",
        ],
      },
      {
        titulo: "3. Micronutrientes críticos",
        items: [
          "- Vitamina D: 800–1.000 UI/día (más si hay déficit confirmado).",
          "- Calcio: 1.000–1.200 mg/día entre alimentos y suplemento si no se llega.",
          "- Vitamina B12: 2.4 µg/día; revisar si toma metformina, antiácidos o hay gastritis atrófica.",
          "- Hierro y zinc: revisar si hay anemia o pérdida de peso involuntaria.",
        ],
      },
      {
        titulo: "4. Hábitos y riesgos",
        items: [
          "- Comer acompañado y con horarios fijos: la soledad reduce la ingesta.",
          "- Peso involuntario > 5 % en 6 meses, menos de 3 comidas al día o depender de otros para cocinar: evaluar riesgo nutricional.",
          "- Revisar la interacción de la medicación con alimentos (warfarina y vitamina K, digoxina y fibra, etc.).",
        ],
      },
    ],
    tabla: {
      titulo: "5. Ejemplo de menú de un día",
      head: ["Comida", "Ejemplo"],
      body: [
        ["Desayuno", "Avena con leche, huevo cocido y fruta picada"],
        ["Media mañana", "Yogurt natural con frutos secos molidos"],
        ["Almuerzo", "Sopa de legumbres, pollo guisado y ensalada"],
        ["Merienda", "Tostadas con queso blanco y plátano"],
        ["Cena", "Pescado al horno, puré de papa y verduras"],
      ],
    },
  },

  // ── 4. Embarazo ──────────────────────────────────────────────────────────
  {
    archivo: "embarazo.pdf.bin",
    titulo: "Alimentación en el embarazo",
    subtitulo:
      "Requerimientos por trimestre, alimentos prioritarios y precauciones de seguridad alimentaria.",
    secciones: [
      {
        titulo: "1. Energía y peso",
        items: [
          "- 1.er trimestre: sin calorías adicionales; priorizar ácido fólico y control de náuseas.",
          "- 2.º trimestre: +340 kcal/día. 3.er trimestre: +450 kcal/día (valores de referencia para peso pregestacional normal).",
          "- Ganancia de peso según IMC inicial (OMS): bajo peso +12,5–18 kg; normal +11,5–16 kg; sobrepeso +7–11,5 kg; obesidad +5–9 kg.",
          "- Evitar dietas restrictivas, ayunos prolongados y consumo de alcohol.",
        ],
      },
      {
        titulo: "2. Nutrientes clave",
        items: [
          "- Ácido fólico: 600 µg/día desde al menos 1 mes antes de la concepción y hasta la semana 12.",
          "- Hierro: 27 mg/día; combinar con vitamina C y evitar tomarlo con café/té o con las comidas ricas en calcio.",
          "- Yodo: 220 µg/día (sal yodada, pescado, lácteos); el déficit afecta el neurodesarrollo.",
          "- Calcio 1.000 mg/día y vitamina D según control; DHA 200–300 mg/día (pescado azul 2–3 porciones/semana).",
          "- Proteína: 1,1 g/kg/día (≈ 60 g/día).",
        ],
      },
      {
        titulo: "3. Precauciones de seguridad alimentaria",
        items: [
          "- Evitar: pescados altos en mercurio (pez espada, tiburón, caballa reina, atún blanco en exceso), alcohol y cigarrillo.",
          "- Evitar carnes y pescados crudos o poco cocidos, embutidos fríos sin pasteurizar, lácteos no pasteurizados y huevos crudos.",
          "- Cocinar bien las carnes (sin jugos rosados), lavar frutas y verduras, refrigerar los sobras y recalentarlos bien.",
          "- Café: limitar a 200–300 mg de cafeína/día (≈ 1–2 tazas).",
        ],
      },
      {
        titulo: "4. Molestias frecuentes",
        items: [
          "- Náuseas: comidas pequeñas cada 2–3 h, alimentos secos al despertar, evitar olores fuertes y grasas en exceso.",
          "- Estreñimiento: fibra + 2–2,5 L de líquido + movimiento diario.",
          "- Acidez: fracciones pequeñas, no acostarse justo después de comer, evitar picante y cítricos si empeoran.",
          "- Calambres y edema de piernas: revisar calcio, potasio y magnesio; elevación de piernas y caminar.",
        ],
      },
    ],
    tabla: {
      titulo: "5. Ejemplo de menú de un día",
      head: ["Comida", "Ejemplo"],
      body: [
        ["Desayuno", "Pan integral con huevo, leche y naranja"],
        ["Media mañana", "Yogurt con fruta y nueces"],
        ["Almuerzo", "Arroz, pollo, ensalada y 1 cda de aceite"],
        ["Merienda", "Tostadas con queso y plátano"],
        ["Cena", "Pescado, papa y verduras salteadas"],
      ],
    },
  },

  // ── 5. Lactancia ─────────────────────────────────────────────────────────
  {
    archivo: "lactancia.pdf.bin",
    titulo: "Alimentación en la lactancia",
    subtitulo:
      "Extracalorías, líquidos y precauciones para producir leche de calidad sin perder salud materna.",
    secciones: [
      {
        titulo: "1. Necesidades de la madre",
        items: [
          "- +450 kcal/día durante la lactancia exclusiva (además de la dieta habitual).",
          "- Proteína: 65 g/día (≈ +25 g sobre la etapa no gestacional).",
          "- Líquidos: 3,1–3,8 L/día equivalentes (agua, sopas, leche, infusiones); beber a demanda y en cada toma.",
          "- Continuar con ácido fólico (400 µg/día) y yodo según control; vitamina D para la madre y/o el lactante según orientación médica.",
        ],
      },
      {
        titulo: "2. Precauciones",
        items: [
          "- Alcohol: evitar; si se consume, esperar 2–3 horas por cada bebida antes de la siguiente toma.",
          "- Cafeína: < 200–300 mg/día y no justo antes de amamantar si el lactante muestra irritabilidad o mal sueño.",
          "- Pescados altos en mercurio: evitar (mismo criterio que en el embarazo).",
          "- La producción depende de la demanda: mamar a libre demanda y asegurar un buen acoplamiento sostiene la leche; no hacen falta \"galactogogos\".",
        ],
      },
      {
        titulo: "3. Señales en el lactante",
        items: [
          "- Rechazo repentino, vómitos, diarrea, sarpullido o sangre en heces: revisar alimentos de la madre (p. ej. leche de vaca, huevo, pescado).",
          "- Orinar 6–8 veces y ganar peso de forma sostenida = buena transferencia de leche.",
        ],
      },
      {
        titulo: "4. Recomendaciones prácticas",
        items: [
          "- Preparar colaciones listas para comer (fruta, yoghurt, sándwiches) para no saltarse comidas.",
          "- Cocinar por tandas y congelar porciones; aceptar ayuda en la cocina.",
          "- No iniciar dietas restrictivas para \"bajar el peso rápido\": afecta la producción y la recuperación.",
        ],
      },
    ],
    tabla: {
      titulo: "5. Ejemplo de menú de un día",
      head: ["Comida", "Ejemplo"],
      body: [
        ["Desayuno", "Avena con leche, huevo y fruta"],
        ["Media mañana", "Yogurt con frutos secos y agua"],
        ["Almuerzo", "Carne molida con verduras y arroz"],
        ["Merienda", "Sándwich integral con queso y tomate"],
        ["Cena", "Pescado, puré y ensalada"],
      ],
    },
  },

  // ── 6. Vegetariano / vegano ──────────────────────────────────────────────
  {
    archivo: "vegetariano-vegano.pdf.bin",
    titulo: "Dietas vegetarianas y veganas",
    subtitulo:
      "Cómo cubrir proteína, B12, hierro, calcio y omega-3 sin productos de origen animal.",
    secciones: [
      {
        titulo: "1. Proteína",
        items: [
          "- Lactovegetarianos: sin cambios especiales si hay lácteos y huevo.",
          "- Veganos: 1,0–1,2 g/kg/día (sumar 10–20 % sobre lo recomendado para omnívoros).",
          "- Combinar legumbres + cereales en el día (arroz con caraotas, pan con hummus, lentejas con maíz): no es obligatorio hacerlo en la misma comida, sí cubrir los aminoácidos esenciales a lo largo del día.",
          "- Incluir soya y derivados (tofu, tempeh, leche de soya), legumbres, frutos secos, semillas y huevos si es ovolactovegetariano.",
        ],
      },
      {
        titulo: "2. Micronutrientes que exigen atención",
        items: [
          "- Vitamina B12: solo en alimentos de origen animal. Veganos: suplemento o alimentos fortificados (2,4 µg/día); revisar anemia y neurológico.",
          "- Hierro no hemo: legumbres, cereales integrales, frutos secos, espinaca; consumirlo con vitamina C (limón, tomate, fruta) y separarlo de café/té y de las comidas ricas en calcio.",
          "- Zinc: legumbres, frutos secos, semillas y granos enteros.",
          "- Calcio: 1.000 mg/día; leches vegetales fortificadas, tofu con cuajo, brócoli, almendras.",
          "- Omega-3: semillas de chía y linaza molidas; en veganos considerar EPA/DHA de algas.",
          "- Yodo: sal yodada (las algas aportan mucho y de forma variable: con precaución).",
          "- Vitamina D: suplemento o exposición solar según control; revisar 25(OH)D.",
        ],
      },
      {
        titulo: "3. Errores frecuentes",
        items: [
          "- Basar la dieta en ultraprocesados \"veganos\" (galletas, embutidos vegetales, snacks): altos en sodio y grasas.",
          "- Poca variedad: comer solo arroz y papas limita hierro, zinc y proteína.",
          "- Restricciones adicionales innecesarias (sin gluten, sin soya) sin diagnóstico: aumentan el riesgo de deficiencias.",
        ],
      },
      {
        titulo: "4. En niños, embarazo y lactancia",
        items: [
          "- Requiere planificación: proteína, B12, hierro, yodo, calcio y DHA deben cubrirse de forma explícita.",
          "- Seguimiento de crecimiento y analítica periódica; suplementación de B12 y, según evaluación, de hierro y vitamina D.",
        ],
      },
    ],
    tabla: {
      titulo: "5. Ejemplo de menú vegano de un día",
      head: ["Comida", "Ejemplo"],
      body: [
        ["Desayuno", "Avena con leche de soya, chía y fruta"],
        ["Media mañana", "Pan integral con hummus y zanahoria"],
        ["Almuerzo", "Arroz con caraotas, ensalada y aguacate"],
        ["Merienda", "Yogurt vegetal con frutos secos"],
        ["Cena", "Tofu salteado con verduras y quinoa"],
      ],
    },
  },
];

DOCS.forEach(generar);
console.log("\nListos en:", SALIDA);
