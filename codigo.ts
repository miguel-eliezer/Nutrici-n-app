function reemplazarPaginaDatosPaciente(
  page: HTMLElement,
  paciente: any,
  anamnesis: any,
  plan: PlanNutricionalData | null
) {
  const container = page.querySelector(".text-container");
  if (!container) return;

  while (container.firstChild) container.removeChild(container.firstChild);

  const PAGE_W = 909;
  const PAGE_H = 1286;
  const TEAL = "#2C5F50";
  const TURQUOISE = "#2AA198";
  const TEXT = "#222";

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "-2";
  container.appendChild(cover);

  // Sabella-lavender gradient
  const headerBg = document.createElement("div");
  headerBg.style.position = "absolute";
  headerBg.style.left = "0";
  headerBg.style.top = "0";
  headerBg.style.width = `${PAGE_W}px`;
  headerBg.style.height = "118px";
  headerBg.style.background = "linear-gradient(to right, #c5b3d4 0%, #d8c8e4 25%, #ede4f2 50%, #f5fef8 70%, #faf8fb 85%, #ffffff 100%)";
  headerBg.style.zIndex = "3";
  container.appendChild(headerBg);

  // Main content wrapper
  const wrapper = document.createElement("div");
  wrapper.style.position = "absolute";
  wrapper.style.left = "0";
  wrapper.style.top = "0";
  wrapper.style.width = `${PAGE_W}px`;
  wrapper.style.height = `${PAGE_H}px`;
  wrapper.style.zIndex = "4";
  wrapper.style.padding = "0";
  wrapper.style.boxSizing = "border-box";
  wrapper.style.whiteSpace = "normal";
  wrapper.style.fontFamily = 'Georgia, "Times New Roman", serif';
  wrapper.style.color = TEXT;
  container.appendChild(wrapper);

  // Header
  const headerRow = document.createElement("div");
  headerRow.style.textAlign = "center";
  headerRow.style.padding = "22px 55px 0 55px";

  const titleEl = document.createElement("div");
  titleEl.style.fontSize = "46px";
  titleEl.style.fontFamily = 'Lora-Regular_1hl, serif';
  titleEl.style.color = "#3a3a3a";
  titleEl.style.letterSpacing = "-0.5px";
  titleEl.style.fontStyle = "italic";
  titleEl.textContent = "Plan de alimentación";
  headerRow.appendChild(titleEl);
  wrapper.appendChild(headerRow);

  // Thin separator below header
  const sepHeader = document.createElement("div");
  sepHeader.style.position = "absolute";
  sepHeader.style.left = "60px";
  sepHeader.style.right = "60px";
  sepHeader.style.top = "108px";
  sepHeader.style.height = "1px";
  sepHeader.style.backgroundColor = "#ddd";
  sepHeader.style.zIndex = "5";
  wrapper.appendChild(sepHeader);

  // Content
  const content = document.createElement("div");
  content.style.padding = "10px 60px 30px 60px";

  // Intro text
  const intro = document.createElement("p");
  intro.style.fontSize = "16px";
  intro.style.lineHeight = "1.6";
  intro.style.color = "#666";
  intro.style.margin = "12px 10px 0";
  intro.style.fontStyle = "italic";
  intro.textContent =
    "Este plan fue diseñado para acompañar tu proceso, tratamiento y mejora de hábitos de forma preventiva, entregándote herramientas claras para apoyar tu rendimiento y recuperación de forma sostenible, sin enfoques restrictivos.";
  content.appendChild(intro);

  // Datos del paciente
  const secDatos = document.createElement("h2");
  secDatos.style.fontSize = "38px";
  secDatos.style.fontFamily = 'Lora-Regular_1hl, serif';
  secDatos.style.color = TEAL;
  secDatos.style.margin = "0 0 10px 0";
  secDatos.style.fontWeight = "normal";
  secDatos.textContent = "Datos del paciente:";
  content.appendChild(secDatos);

  const edadStr = String(paciente.edad || "");
  const fnacStr = paciente.fechaNacimiento
    ? new Date(paciente.fechaNacimiento + "T00:00:00").toLocaleDateString("es-VE", { day: "2-digit", month: "2-digit", year: "numeric" })
    : "";

  const addField = (label: string, value: string) => {
    if (!value) return;
    const row = document.createElement("div");
    row.style.marginBottom = "5px";
    row.style.fontSize = "24px";
    row.style.lineHeight = "1.65";
    const b = document.createElement("strong");
    b.style.fontWeight = "700";
    b.textContent = label + ":";
    row.appendChild(b);
    row.appendChild(document.createTextNode(value));
    content.appendChild(row);
  };

  addField("Nombre y apellido", paciente.nombre);
  if (edadStr) addField("Edad", edadStr + " años");
  if (fnacStr) addField("Fecha de nacimiento", fnacStr);
  addField("Motivo de consulta", paciente.motivoConsulta);

  // Antecedentes relevantes (tags)
  const antecedentesClaves: string[] = [
    ...(Array.isArray(paciente.antecedentesClinicos?.condiciones) ? paciente.antecedentesClinicos.condiciones : []),
    ...(Array.isArray(paciente.situacionClinica?.situaciones) ? paciente.situacionClinica.situaciones : []),
    ...(Array.isArray(paciente.situacionClinica?.valoraciones) ? paciente.situacionClinica.valoraciones : [])
  ];

  if (antecedentesClaves.length > 0) {
    const etiquetas = obtenerEtiquetasClinicas(antecedentesClaves);
    if (etiquetas.length > 0) {
      const antLabel = document.createElement("div");
      antLabel.style.fontSize = "24px";
      antLabel.style.fontWeight = "700";
      antLabel.style.marginTop = "10px";
      antLabel.style.marginBottom = "6px";
      antLabel.textContent = "Antecedentes relevantes:";
      content.appendChild(antLabel);

      const tagsRow = document.createElement("div");
      tagsRow.style.display = "flex";
      tagsRow.style.flexWrap = "wrap";
      tagsRow.style.gap = "8px";
      tagsRow.style.marginBottom = "14px";
      etiquetas.forEach((etq: string) => {
        const tag = document.createElement("span");
        tag.style.fontSize = "18px";
        tag.style.padding = "6px 18px";
        tag.style.borderRadius = "14px";
        tag.style.backgroundColor = "#d6e8e4";
        tag.style.color = TEAL;
        tag.style.fontWeight = "600";
        tag.style.whiteSpace = "nowrap";
        tag.textContent = etq;
        tagsRow.appendChild(tag);
      });
      content.appendChild(tagsRow);
    }
  }

  // Tratamiento actual (tags)
  const meds = (paciente.medicamentos || "").trim();
  if (meds) {
    const medsLabel = document.createElement("div");
    medsLabel.style.fontSize = "24px";
    medsLabel.style.fontWeight = "700";
    medsLabel.style.marginTop = "4px";
    medsLabel.style.marginBottom = "6px";
    medsLabel.textContent = "Tratamiento actual:";
    content.appendChild(medsLabel);

    const medsList = meds.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
    const medsRow = document.createElement("div");
    medsRow.style.display = "flex";
    medsRow.style.flexWrap = "wrap";
    medsRow.style.gap = "8px";
    medsRow.style.marginBottom = "20px";
    medsList.forEach((m: string) => {
      const tag = document.createElement("span");
      tag.style.fontSize = "18px";
      tag.style.padding = "6px 18px";
      tag.style.borderRadius = "14px";
      tag.style.backgroundColor = "#e0deeb";
      tag.style.color = "#643070";
      tag.style.fontWeight = "500";
      tag.style.whiteSpace = "nowrap";
      tag.textContent = m;
      medsRow.appendChild(tag);
    });
    content.appendChild(medsRow);
  }

  // Comparación de alimentación
  const secComp = document.createElement("h2");
  secComp.style.fontSize = "26px";
  secComp.style.fontFamily = 'Lora-Regular_1hl, serif';
  secComp.style.color = TEAL;
  secComp.style.margin = "14px 0 12px 0";
  secComp.style.fontWeight = "normal";
  secComp.textContent = "Comparación de la alimentación actual vs. pauta propuesta";
  content.appendChild(secComp);

  // Get comparison data
  const recordatorio = anamnesis?.recordatorio24h || [];
  const filas = calcularComparacion(recordatorio, plan);

  // Build table commentary side by side
  const tableWrap = document.createElement("div");
  tableWrap.style.display = "flex";
  tableWrap.style.gap = "14px";
  tableWrap.style.alignItems = "flex-start";

  // Table (left side 63%)
  const tableContainer = document.createElement("div");
  tableContainer.style.flex = "0 0 63%";

  const table = document.createElement("table");
  table.style.width = "100%";
  table.style.borderCollapse = "collapse";
  table.style.fontSize = "17px";

  const thead = document.createElement("thead");
  const hr = document.createElement("tr");
  hr.style.backgroundColor = TURQUOISE;
  hr.style.color = "#fff";
  ["Grupo de alimentos", "Consumo actual", "Pauta propuesta"].forEach((txt) => {
    const th = document.createElement("th");
    th.style.padding = "9px 12px";
    th.style.textAlign = "left";
    th.style.fontWeight = "700";
    th.style.fontSize = "17px";
    th.textContent = txt;
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  filas.forEach((f, i) => {
    const tr = document.createElement("tr");
    tr.style.backgroundColor = i % 2 === 0 ? "#f4f7f6" : "#fff";

    const tdGrupo = document.createElement("td");
    tdGrupo.style.padding = "8px 12px";
    tdGrupo.style.fontWeight = "500";
    tdGrupo.style.borderBottom = "1px solid #ebede0";
    tdGrupo.style.fontSize = "17px";
    tdGrupo.textContent = f.nombre;
    tr.appendChild(tdGrupo);

    const tdConsumo = document.createElement("td");
    tdConsumo.style.padding = "8px 12px";
    tdConsumo.style.borderBottom = "1px solid #ebede0";
    tdConsumo.style.fontSize = "17px";
    tdConsumo.textContent = f.consumido > 0 ? `${f.consumido} porciones` : "No reportado";
    tr.appendChild(tdConsumo);

    const tdPauta = document.createElement("td");
    tdPauta.style.padding = "8px 12px";
    tdPauta.style.borderBottom = "1px solid #ebede0";
    tdPauta.style.fontSize = "17px";
    tdPauta.textContent = f.pauta > 0 ? `${f.pauta} porciones/día` : "-";
    tr.appendChild(tdPauta);

    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  tableContainer.appendChild(table);
  tableWrap.appendChild(tableContainer);

  // Commentary (right side -33%)
  const commentary = document.createElement("div");
  commentary.style.flex = "0 0 34%";
  commentary.style.fontSize = "15px";
  commentary.style.lineHeight = "1.5";
  commentary.style.color = "#555";
  commentary.style.paddingTop = "4px";

  const observacionTexto = plan.pagina2?.diagnosticoIntegrado || "";
  if (observacionTexto) {
    const obsP = document.createElement("p");
    obsP.style.margin = "0";
    obsP.style.textAlign = "justify";
    obsP.textContent = observacionTexto;
    commentary.appendChild(obsP);
  } else {
    const criticas = filas.filter((f) => Math.abs(f.diferencia) >= 1);
    if (criticas.length > 0) {
      const obsP = document.createElement("p");
      obsP.style.margin = "0";
      obsP.style.textAlign = "justify";
      const textoObservacion = criticas.map((f) => {
        const dir = f.diferencia > 0 ? "por encima" : "por debajo";
        return `${f.nombre}: consumo actual ${dir} de lo recomendado (${f.consumido} vs ${f.pauta} porciones).`;
      }).join(" ");
      obsP.textContent =
        "Se observa una alimentación con distribución poco equilibrada, destacando un consumo elevado de alimentos ricos en grasas, especialmente frutos secos, junto con una baja y poco distribuida ingesta de proteínas y cereales. " +
        textoObservacion;
      commentary.appendChild(obsP);
    }
  }

  tableWrap.appendChild(commentary);
  content.appendChild(tableWrap);
  wrapper.appendChild(content);
}

function fmtKcalDistribucion(v: any): string {
  const n = Number(v);
  return isNaN(n) ? "0" : String(Math.round(n));
}

function fmtGrDistribucion(v: any, decimales = 1): string {
  const n = Number(v);
  return isNaN(n) ? "0" : n.toFixed(decimales).replace(".", ",");
}

function fmtPctDistribucion(v: any): string {
  const n = Number(v);
  return isNaN(n) ? "0%" : `${n.toFixed(1).replace(".", ",")}%`;
}

interface SeccionGrupo {
  dosColumnas?: boolean;
  extra?: string;
  nombre: string;
  color: string;
  alimentos: string[];
  subtitulo?: string;
  nota?: string;
  libreConsumo?: boolean;
  extraJuntoALinea?: number;
  porcionesIds?: string[];
  porcionesSubgrupos?: { label: string; ids: string[] }[];
}

const PAGINA_PORCIONES_11: SeccionGrupo[] = [
  {
    nombre: "CEREALES\nY\nTUBÉRCULOS",
    color: "#C75812",
    porcionesIds: ["cereales"],
    alimentos: [
      "1 arepa mediana 100gr peso completo (4 cdas de harina de maíz)",
      "½ taza de arroz cocido 80gr",
      "1 taza quinoa cocida 150gr",
      "½ taza de pasta cocida 80gr",
      "1 unidad mediana de papa cocida 150gr",
      "1 taza de yuca sancochada 120gr",
      "½ taza de avena 40gr",
      "½ unidad de plátano maduro 100gr",
      "4 cdas de harina de trigo 40gr",
      "1 rueda mediana de casabe 30gr",
      "½ unidad de pan canilla 50gr",
      "3 tazas de cotufas al aire 20gr",
      "1 taza de cornflakes 30gr",
      "1 paquete de club social 6 galletas (alto en grasa)",
      "4 unidades de galleta María 28gr",
      "1 taza de arvejas cocidas 160gr",
      "1 lámina de masa fácil para pastelitos 45gr",
      "1 taza de cereal de avena aros 30gr",
      "½ taza de cereal siluet original 30gr"
    ]
  },
  {
    nombre: "VERDURAS\nDE COLOR",
    color: "#FF6F00",
    porcionesIds: ["verduras_color"],
    dosColumnas: true,
    alimentos: [
      "1 unidad regular de tomate 120gr",
      "½ taza de zanahoria cruda 50gr",
      "1 taza de berenjena cocida 100gr",
      "½ taza de cebolla 60gr",
      "1 taza de brócoli cocido 100gr",
      "1 taza de coliflor cocido 110gr",
      "5 u de espárragos 100gr",
      "1 taza de champiñones 100gr"
    ],
    nota: "Las verduras de color aportan antioxidantes y micronutrientes clave para el metabolismo energético"
  },
  {
    nombre: "VERDURAS DE HOJA\nVERDE",
    color: "#F9A825",
    porcionesIds: ["verduras_hoja"],
    alimentos: [
      "Acelga, lechuga, espinaca, repollo, apio, rúcula, pepino, calabacín, pimentón"
    ],
    libreConsumo: true
  },
  {
    nombre: "FRUTAS",
    color: "#E53935",
    porcionesIds: ["frutas"],
    dosColumnas: true,
    alimentos: [
      "1 manzana mediana 100 gr",
      "1 mango pequeño 120gr",
      "2 mandarinas 110gr",
      "1 taza de fresas 140gr",
      "1 unidad pera 100 gr",
      "1 guayaba pequeña 90gr",
      "1 naranja 120 gr",
      "½ cambur 60 gr",
      "1 durazno 130 gr",
      "1 taza de piña 120 gr",
      "½ taza de moras 120 gr",
      "½ taza de jugo de frutas/ naranja/ limón 50 ml"
    ]
  }
];

const PAGINA_PORCIONES_12: SeccionGrupo[] = [
  {
    nombre: "CARNES, \nPESCADOS\nY MARISCOS",
    color: "#1565C0",
    porcionesIds: ["carnes_bg", "carnes_ag"],
    porcionesSubgrupos: [
      { label: "Bajo en grasa", ids: ["carnes_bg"] },
      { label: "Alto en grasa", ids: ["carnes_ag"] }
    ],
    subtitulo: "¡PESO EN COCIDO!",
    extra: "1 scoop de whey protein",
    extraJuntoALinea: 4,
    alimentos: [
      "GRUPO BAJO EN GRASAS:",
      "1 filete pequeño de pechuga de pollo sin piel 45g",
      "4 lonchas de jamón de pavo 70g",
      "1 trozo pequeño de róbalo o merluza 60g",
      "4 cdas de atún al agua 55g",
      "½ taza de camarones 60g",
      "4 unidades de clara de huevo",
      "4 cdas de carne molida magra 50g",
      "2 trozos de pulpa negra 50g (ideal para guisos)",
      "4 cdas de muchacho cuadrado y redondo 50g (desmechado)",
      "1 filete pequeño de chocozuela 55g",
      "1 trozo pequeño de solomo 55g",
      "GRUPO ALTO EN GRASAS:",
      "1 unidad pequeña de muslo de pollo con piel 60 g",
      "1 unidad pequeña de costilla de cerdo 55 g",
      "1 trozo pequeño de carne de res semi-magra 55 g",
      "4 cdas de atún en aceite 55 g",
      "2 huevos pequeños",
      "1 lámina pequeña de chuleta de cerdo 55 g",
      "3 cdas de carne molida común 50 g",
      "1 unidad pequeña de paleta 60 g",
      "1 trozo delgado pequeño de falda 60 g",
      "EMBUTIDOS:",
      "1 unidad de morcilla 60 g",
      "2 unidades de salchicha tipo viena 55 g"
    ]
  },
  {
    nombre: "ALIMENTOS RICOS EN\nLÍPIDOS",
    color: "#2E7D32",
    porcionesIds: ["lipidos"],
    alimentos: [
      "2 cucharadas de mantequilla de maní 32 g",
      "2 cucharadas de semillas de chía o linaza 25 g",
      "2½ cucharadas de semillas de ajonjolí 25 g",
      "1/2 unidad pequeña de aguacate 90 g",
      "¼ taza de maní o merey 25 g",
      "20 unidades de almendras 25 g",
      "7 mitades de nueces 25 g"
    ]
  }
];

const PAGINA_PORCIONES_13: SeccionGrupo[] = [
  {
    nombre: "AZÚCAR",
    color: "#AB47BC",
    porcionesIds: ["azucar"],
    alimentos: [
      "1 cucharadita de azúcar 5g",
      "1 cucharadita de miel de abeja 7 g",
      "1 cucharadita de miel de palma 7 g",
      "¼ taza de refresco regular 50ml",
      "1 cdta de azúcar 5gr",
      "¼ de la botella de 500ml de té lipton durazno - 12",
      "1 porción de chocolates con almendra, maní o cereal, chocolate, bombones, chocolate en barra"
    ],
    nota: "Masas dulces: Alfajor, bizcocho simple o relleno, pie de limón, strudel de manzana, sustancia simple o con grasa (1/4 unidad)"
  },
  {
    nombre: "LEGUMBRES",
    color: "#1E88E5",
    porcionesIds: ["legumbres"],
    subtitulo: "¡PESO EN COCIDO!",
    alimentos: [
      "½ taza de caraotas negras 120gr",
      "½ taza de lentejas 120gr",
      "½ taza frijoles 120gr",
      "½ taza de garbanzos 120gr"
    ]
  },
  {
    nombre: "LECHE Y DERIVADOS",
    color: "#26A69A",
    porcionesIds: ["lacteos_bg", "lacteos_mg", "lacteos_ag"],
    porcionesSubgrupos: [
      { label: "Bajo en grasa", ids: ["lacteos_bg"] },
      { label: "Alto en grasa", ids: ["lacteos_ag"] }
    ],
    alimentos: [
      "GRUPO BAJO EN GRASAS:",
      "1 taza de leche descremada 200ml",
      "½ taza de yogurt descremado 100g",
      "½ taza de queso ricotta descremado 30g",
      "1 rebanada delgada de queso tipo paisa bajo en grasa 30g",
      "¼ taza de requesón bajo en grasa 50g",
      "GRUPO ALTO EN GRASAS:",
      "1 taza de leche entera 200ml",
      "½ taza de yogurt entero 100g",
      "1 trozo pequeño de queso tipo llanero 30g",
      "1 rebanada de queso amarillo (gouda o cheddar) 30g",
      "2 cdas de crema 30g",
      "1 cda de queso parmesano 30g"
    ],
    nota: "Preferir opciones altas en proteína y bajas en azúcar añadida."
  },
  {
    nombre: "ACEITES",
    color: "#78909C",
    porcionesIds: ["aceites"],
    alimentos: [
      "1 cda de aceite de oliva virgen, canola 15ml (RECOMENDADOS)",
      "1 cda de soya/maíz/girasol 15ml",
      "1½ cucharadas de mayonesa regular 20g",
      "1½ cdas de mantequilla, margarina 24g",
      "¼ taza de crema de leche 60ml"
    ]
  }
];

interface PorcionGrupo {
  id: string;
  nombre: string;
  cantidad: number;
}

function crearPaginaPorciones(secciones: SeccionGrupo[], porciones?: PorcionGrupo[]): HTMLElement[] {
  const PAGE_W = 909;
  const PAGE_H = 1286;
  const MARGIN_LEFT = 70;
  const MARGIN_RIGHT = 50;
  const MARGIN_BOTTOM = 30;
  const BOX_WIDTH = 145;
  const CONTENT_PAD = 12;
  const FONT_SIZE = 18;

  const TITLE_BLOCK_H = 190;
  const TOPBAR_H = 6;
  const HEADER_ROW_H = 42;
  const CONTENT_TOP = TITLE_BLOCK_H + TOPBAR_H + HEADER_ROW_H + 8;
  const CONTENT_WIDTH = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;

  const pages: HTMLElement[] = [];
  let container: HTMLElement;
  let yCursor = 0;

  function dibujarEncabezado(cont: HTMLElement) {
    // Logo
    const logoWrap = document.createElement("div");
    logoWrap.style.position = "absolute";
    logoWrap.style.left = "60px";
    logoWrap.style.top = "20px";
    logoWrap.style.display = "flex";
    logoWrap.style.flexDirection = "column";
    logoWrap.style.alignItems = "center";
    logoWrap.style.fontFamily = '"Lora-Bold_1hm", serif';
    logoWrap.style.color = "#8E6BBF";
    logoWrap.style.lineHeight = "1";
    cont.appendChild(logoWrap);

    const logoCirculo = document.createElement("div");
    logoCirculo.style.width = "86px";
    logoCirculo.style.height = "86px";
    logoCirculo.style.borderRadius = "50%";
    logoCirculo.style.border = "2px solid #8E6BBF";
    logoCirculo.style.display = "flex";
    logoCirculo.style.alignItems = "center";
    logoCirculo.style.justifyContent = "center";
    logoCirculo.style.marginBottom = "4px";
    logoWrap.appendChild(logoCirculo);

    const logoIniciales = document.createElement("span");
    logoIniciales.style.fontSize = "40px";
    logoIniciales.style.letterSpacing = "-2px";
    logoIniciales.textContent = "FP";
    logoCirculo.appendChild(logoIniciales);

    const logoNombre = document.createElement("div");
    logoNombre.style.fontSize = "10px";
    logoNombre.style.letterSpacing = "0.5px";
    logoNombre.style.marginTop = "3px";
    logoNombre.style.textTransform = "uppercase";
    logoNombre.style.textAlign = "center";
    logoNombre.style.whiteSpace = "pre-line";
    logoNombre.style.lineHeight = "1.15";
    logoNombre.textContent = "CAMILA\nESPINOZA";
    logoWrap.appendChild(logoNombre);

    const logoSub = document.createElement("div");
    logoSub.style.fontSize = "8px";
    logoSub.style.letterSpacing = "0.4px";
    logoSub.style.marginTop = "2px";
    logoSub.style.fontFamily = '"Lora-Italic_1hh", serif';
    logoSub.textContent = "-Nutrición y Dietética-";
    logoWrap.appendChild(logoSub);
    logoWrap.style.display = "none";

    // Título centrado
    const tituloWrap = document.createElement("div");
    tituloWrap.style.position = "absolute";
    tituloWrap.style.left = "0";
    tituloWrap.style.top = "48px";
    tituloWrap.style.width = "100%";
    tituloWrap.style.textAlign = "center";
    cont.appendChild(tituloWrap);

    const tituloPaginas = document.createElement("div");
    tituloPaginas.style.fontSize = "44px";
    tituloPaginas.style.fontFamily = 'Georgia, "Times New Roman", serif';
    tituloPaginas.style.color = "#2C5F5D";
    tituloPaginas.style.letterSpacing = "0.5px";
    tituloPaginas.style.lineHeight = "1.25";
    tituloPaginas.style.whiteSpace = "pre-line";
    tituloPaginas.textContent = "PORCIONES SEGÚN\nREQUERIMIENTO";
    tituloWrap.appendChild(tituloPaginas);

    const tituloLinea = document.createElement("div");
    tituloLinea.style.width = "95px";
    tituloLinea.style.height = "2px";
    tituloLinea.style.backgroundColor = "#2C5F5D";
    tituloLinea.style.margin = "10px auto 0 auto";
    tituloWrap.appendChild(tituloLinea);

    // Barra verde superior
    const topBar = document.createElement("div");
    topBar.style.position = "absolute";
    topBar.style.top = `${TITLE_BLOCK_H}px`;
    topBar.style.left = "0";
    topBar.style.width = "100%";
    topBar.style.height = `${TOPBAR_H}px`;
    topBar.style.backgroundColor = "#2C5F5D";
    cont.appendChild(topBar);

    // Header row
    const headerRow = document.createElement("div");
    headerRow.style.position = "absolute";
    headerRow.style.top = `${TITLE_BLOCK_H + TOPBAR_H}px`;
    headerRow.style.left = `${MARGIN_LEFT}px`;
    headerRow.style.width = `${CONTENT_WIDTH}px`;
    headerRow.style.height = `${HEADER_ROW_H}px`;
    headerRow.style.display = "flex";
    headerRow.style.alignItems = "center";
    headerRow.style.borderBottom = "2px solid #2C5F5D";
    cont.appendChild(headerRow);

    const lblGrupo = document.createElement("div");
    lblGrupo.style.width = `${BOX_WIDTH}px`;
    lblGrupo.style.flexShrink = "0";
    lblGrupo.style.textAlign = "center";
    lblGrupo.style.fontSize = "14px";
    lblGrupo.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblGrupo.style.fontWeight = "bold";
    lblGrupo.style.color = "#2C5F5D";
    lblGrupo.style.letterSpacing = "0.5px";
    lblGrupo.style.textTransform = "uppercase";
    lblGrupo.style.borderRight = "2px solid #2C5F5D";
    lblGrupo.style.padding = "4px 2px";
    lblGrupo.textContent = "GRUPO DE ALIMENTO";
    headerRow.appendChild(lblGrupo);

    const lblPorcion = document.createElement("div");
    lblPorcion.style.flex = "1";
    lblPorcion.style.textAlign = "center";
    lblPorcion.style.fontSize = "14px";
    lblPorcion.style.fontFamily = 'Georgia, "Times New Roman", serif';
    lblPorcion.style.fontWeight = "bold";
    lblPorcion.style.color = "#2C5F5D";
    lblPorcion.style.letterSpacing = "0.5px";
    lblPorcion.style.padding = "4px 2px";
    lblPorcion.textContent = "1 PORCIÓN EQUIVALE A:";
    headerRow.appendChild(lblPorcion);
  }

  function nuevaPagina(): HTMLElement {
    const page = document.createElement("div");
    page.className = "page";
    page.style.position = "relative";
    page.style.width = `${PAGE_W}px`;
    page.style.height = `${PAGE_H}px`;
    page.style.overflow = "hidden";
    page.style.backgroundColor = "#fff";
    page.style.flexShrink = "0";

    const cont = document.createElement("div");
    cont.className = "text-container";
    cont.style.position = "relative";
    cont.style.width = "100%";
    cont.style.height = "100%";
    cont.style.overflow = "hidden";
    page.appendChild(cont);

    dibujarEncabezado(cont);
    pages.push(page);
    container = cont;
    yCursor = CONTENT_TOP;
    return cont;
  }

  function lineaAlimento(texto: string, colWidth: number): HTMLElement {
    const esTituloGrupo = texto.endsWith(":");
    const linea = document.createElement("div");
    linea.style.fontSize = `${FONT_SIZE}px`;
    linea.style.fontFamily = 'Georgia, "Times New Roman", serif';
    linea.style.color = "#111";
    linea.style.lineHeight = "1.15";
    linea.style.marginTop = esTituloGrupo ? "5px" : "0";
    linea.style.width = colWidth ? `${colWidth}px` : "auto";
    linea.textContent = esTituloGrupo ? texto : `• ${texto}`;
    return linea;
  }

  function construirSeccion(sec: SeccionGrupo): HTMLElement {
    const seccionDiv = document.createElement("div");
    seccionDiv.style.display = "flex";
    seccionDiv.style.alignItems = "stretch";
    seccionDiv.style.width = `${CONTENT_WIDTH}px`;
    seccionDiv.style.pageBreakInside = "avoid";
    seccionDiv.style.breakInside = "avoid";

    const box = document.createElement("div");
    box.style.width = `${BOX_WIDTH}px`;
    box.style.flexShrink = "0";
    box.style.backgroundColor = sec.color;
    box.style.display = "flex";
    box.style.alignItems = "center";
    box.style.justifyContent = "center";
    box.style.padding = "4px 4px";
    box.style.boxSizing = "border-box";
    seccionDiv.appendChild(box);

    const boxLabel = document.createElement("div");
    boxLabel.style.color = "#fff";
    boxLabel.style.fontSize = "20px";
    boxLabel.style.fontFamily = 'Georgia, "Times New Roman", serif';
    boxLabel.style.textAlign = "center";
    boxLabel.style.letterSpacing = "0.5px";
    boxLabel.style.whiteSpace = "normal";
    boxLabel.style.lineHeight = "1.0";
    boxLabel.style.maxWidth = `${BOX_WIDTH - 12}px`;
    
    const nombreGrupo = sec.nombre.replace(/\n/g, " ");
    const gruposRotados = new Set([
      "AZÚCAR",
      "LECHE Y DERIVADOS",
      "CARNES, PESCADOS Y MARISCOS",
      "CEREALES Y TUBÉRCULOS",
      "ALIMENTOS RICOS EN LÍPIDOS",
    ]);
    const rotarTitulo = gruposRotados.has(nombreGrupo);

    if (rotarTitulo) {
      boxLabel.style.whiteSpace = "nowrap";
      boxLabel.style.writingMode = "vertical-rl";
      boxLabel.style.transform = "rotate(180deg)";
    } else {
      boxLabel.style.textAlign = "center";
    }
    boxLabel.textContent = nombreGrupo;
    box.appendChild(boxLabel);

    const numBox = document.createElement("div");
    numBox.style.width = "90px";
    numBox.style.flexShrink = "0";
    numBox.style.display = "flex";
    numBox.style.flexDirection = "column";
    numBox.style.alignItems = "center";
    numBox.style.justifyContent = "center";
    numBox.style.alignSelf = "stretch";
    numBox.style.padding = "6px 4px";
    numBox.style.boxSizing = "border-box";
    numBox.style.gap = "4px";
    seccionDiv.appendChild(numBox);

    function formatoPorcion(v: number): string {
      return v % 1 === 0 ? `${v}` : v.toFixed(1);
    }

    if (porciones && sec.porcionesSubgrupos && sec.porcionesSubgrupos.length > 0) {
      for (const sg of sec.porcionesSubgrupos) {
        const sgTotal = sg.ids.reduce((sum, id) => {
          const p = porciones.find((x) => x.id === id);
          return sum + (p ? p.cantidad : 0);
        }, 0);

        const sgWrap = document.createElement("div");
        sgWrap.style.display = "flex";
        sgWrap.style.flexDirection = "column";
        sgWrap.style.alignItems = "center";
        numBox.appendChild(sgWrap);

        const sgCuadro = document.createElement("div");
        sgCuadro.style.textAlign = "center";
        sgCuadro.style.backgroundColor = "#fff";
        sgWrap.appendChild(sgCuadro);

        const sgNum = document.createElement("div");
        sgNum.style.fontSize = "36px";
        sgNum.style.fontFamily = 'Georgia, "Times New Roman", serif';
        sgNum.style.fontWeight = "bold";
        sgNum.style.color = sec.color;
        sgNum.style.lineHeight = "1.1";
        sgNum.textContent = formatoPorcion(sgTotal);
        sgCuadro.appendChild(sgNum);

        const sgLabel = document.createElement("div");
        sgLabel.style.fontSize = "14px";
        sgLabel.style.fontFamily = 'Georgia, "Times New Roman", serif';
        sgLabel.style.fontWeight = "bold";
        sgLabel.style.color = sec.color;
        sgLabel.style.textAlign = "center";
        sgLabel.style.lineHeight = "1.2";
        sgLabel.style.marginTop = "3px";
        sgLabel.style.whiteSpace = "nowrap";
        sgLabel.textContent = sg.label;
        sgWrap.appendChild(sgLabel);
      }
    } else if (porciones && sec.porcionesIds) {
      const total = sec.porcionesIds.reduce((sum, id) => {
        const p = porciones.find((x) => x.id === id);
        return sum + (p ? p.cantidad : 0);
      }, 0);

      const sgCuadro = document.createElement("div");
      sgCuadro.style.textAlign = "center";
      sgCuadro.style.backgroundColor = "#fff";
      numBox.appendChild(sgCuadro);

      const numValor = document.createElement("div");
      numValor.style.fontSize = "38px";
      numValor.style.fontFamily = 'Georgia, "Times New Roman", serif';
      numValor.style.fontWeight = "bold";
      numValor.style.color = sec.color;
      numValor.textContent = formatoPorcion(total);
      sgCuadro.appendChild(numValor);
    } else {
      const sgCuadro = document.createElement("div");
      sgCuadro.style.textAlign = "center";
      sgCuadro.style.backgroundColor = "#fff";
      numBox.appendChild(sgCuadro);

      const numValor = document.createElement("div");
      numValor.style.fontSize = "38px";
      numValor.style.fontFamily = 'Georgia, "Times New Roman", serif';
      numValor.style.fontWeight = "bold";
      numValor.style.color = sec.color;
      numValor.textContent = "";
      sgCuadro.appendChild(numValor);
    }

    const content = document.createElement("div");
    content.style.flex = "1";
    content.style.paddingLeft = `${CONTENT_PAD}px`;
    content.style.paddingTop = "4px";
    content.style.paddingBottom = "4px";
    content.style.minWidth = "0";
    content.style.overflow = "hidden";
    content.style.overflowWrap = "break-word";
    content.style.wordBreak = "break-word";
    seccionDiv.appendChild(content);

    if (sec.subtitulo) {
      const sub = document.createElement("div");
      sub.style.fontSize = "16px";
      sub.style.fontFamily = 'Georgia, "Times New Roman", serif';
      sub.style.fontWeight = "bold";
      sub.style.color = "#222";
      sub.style.letterSpacing = "0.5px";
      sub.style.marginBottom = "4px";
      sub.textContent = sec.subtitulo;
      content.appendChild(sub);
    }

    const sep = document.createElement("div");
    sep.style.width = "100%";
    sep.style.height = "1px";
    sep.style.backgroundColor = "#ddd";
    sep.style.marginBottom = "4px";
    content.appendChild(sep);

    if (sec.extra) {
      const extraEl = document.createElement("div");
      extraEl.style.fontSize = `${FONT_SIZE}px`;
      extraEl.style.fontFamily = '"Lora-Regular_1h3", serif';
      extraEl.style.color = "#333";
      extraEl.style.textAlign = "right";
      extraEl.style.lineHeight = "1.45";
      extraEl.style.marginBottom = "4px";
      extraEl.textContent = `${sec.extra}`;
      content.appendChild(extraEl);
    }

    if (sec.dosColumnas) {
      const mitad = Math.ceil(sec.alimentos.length / 2);
      const colIzq = sec.alimentos.slice(0, mitad);
      const colDer = sec.alimentos.slice(mitad);

      const fila = document.createElement("div");
      fila.style.display = "flex";
      fila.style.gap = "12px";
      content.appendChild(fila);

      const colIzqDiv = document.createElement("div");
      colIzqDiv.style.flex = "1";
      colIzqDiv.style.minWidth = "0";
      colIzq.forEach((a) => colIzqDiv.appendChild(lineaAlimento(a, 0)));
      fila.appendChild(colIzqDiv);

      const colDerDiv = document.createElement("div");
      colDerDiv.style.flex = "1";
      colDerDiv.style.minWidth = "0";
      colDer.forEach((a) => colDerDiv.appendChild(lineaAlimento(a, 0)));
      fila.appendChild(colDerDiv);
    } else {
      sec.alimentos.forEach((a) => content.appendChild(lineaAlimento(a, 0)));
    }

    if (sec.nota) {
      const notaEl = document.createElement("div");
      notaEl.style.fontSize = "13px";
      notaEl.style.fontFamily = '"Lora-Italic_1hh", serif';
      notaEl.style.color = "#E65100";
      notaEl.style.lineHeight = "1.45";
      notaEl.style.marginTop = "5px";
      notaEl.textContent = sec.nota;
      content.appendChild(notaEl);
    }

    if (sec.libreConsumo) {
      const lc = document.createElement("div");
      lc.style.fontSize = "16px";
      lc.style.fontFamily = '"OpenSans-Bold_1j6", sans-serif';
      lc.style.color = "#388E3C";
      lc.style.letterSpacing = "0.5px";
      lc.style.marginTop = "4px";
      lc.textContent = "LIBRE CONSUMO";
      content.appendChild(lc);
    }

    return seccionDiv;
  }

  const medidor = document.createElement("div");
  medidor.style.position = "fixed";
  medidor.style.left = "-99999px";
  medidor.style.top = "0";
  medidor.style.visibility = "hidden";
  document.body.appendChild(medidor);

  nuevaPagina();

  secciones.forEach((sec, idx) => {
    const seccionDiv = construirSeccion(sec);
    medidor.appendChild(seccionDiv);
    const altoSeccion = seccionDiv.getBoundingClientRect().height;
    medidor.removeChild(seccionDiv);

    const altoConDivisor = altoSeccion;
    if (yCursor + altoConDivisor > PAGE_H - MARGIN_BOTTOM && yCursor > CONTENT_TOP) {
      nuevaPagina();
    }

    seccionDiv.style.position = "absolute";
    seccionDiv.style.left = `${MARGIN_LEFT}px`;
    seccionDiv.style.top = `${yCursor}px`;
    container.appendChild(seccionDiv);

    yCursor += altoSeccion + 8;
  });

  document.body.removeChild(medidor);
  return pages;
}

function tintHex(hex: string, t=0.62): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgb(${Math.round(r + (255 - r) * t)}, ${Math.round(g + (255 - g) * t)}, ${Math.round(b + (255 - b) * t)})`;
}

function fmtPorcionNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(1).replace(".", ",");
}

function parseDistValor(v: number | string | undefined): {n: number; tag: string} {
  if (v === undefined || v === null || v === "") return {n: 0, tag: ""};
  if (typeof v === "number") return {n: v, tag: ""};
  const s = String(v).trim();
  const m = s.match(/^([\d]+(?:[.,]\d+)?)\s*(AG|BG)?$/i);
  if (!m) return {n: 0, tag: ""};
  return {n: parseFloat(m[1].replace(",", ".")), tag: (m[2] || "").toUpperCase()};
}

function etiquetarGrasa(
  porComida: Record<string, number>,
  agTotal: number,
  bgTotal: number
): Record<string, string> {
  const out: Record<string, string> = {
    desayuno: "",
    meriendaAM: "",
    almuerzo: "",
    meriendaPM: "",
    cena: "",
  };
  let ag = agTotal;
  let bg = bgTotal;
  const ordenBG: string[] = ["almuerzo", "meriendaPM", "meriendaAM", "cena", "desayuno"];
  
  ordenBG.forEach((c) => {
    const n = porComida[c];
    if (n <= 0) return;
    if (bg >= n) {
      out[c] = `${fmtPorcionNum(n)}BG`;
      bg -= n;
    } else if (ag >= n) {
      out[c] = `${fmtPorcionNum(n)}AG`;
      ag -= n;
    } else if (bg > 0) {
      out[c] = `${fmtPorcionNum(n)}BG`;
      bg = 0;
    } else if (ag > 0) {
      out[c] = `${fmtPorcionNum(n)}AG`;
      ag = 0;
    } else {
      out[c] = fmtPorcionNum(n);
    }
  });
  return out;
}

function crearPaginaDistribucionPorcionesDia(planData: any): HTMLElement {
  const PAGE_W = 2200;
  const PAGE_H = 1237;
  const VERDE = "#275061";

  const page = document.createElement("section");
  page.className = "page";
  page.setAttribute("style", `width: ${PAGE_W}px; height: ${PAGE_H}px;`);
  
  const container = document.createElement("div");
  container.className = "text-container";
  container.style.position = "relative";
  container.style.width = `${PAGE_W}px`;
  container.style.height = `${PAGE_H}px`;
  container.style.backgroundColor = "#fff";
  container.style.overflow = "hidden";
  page.appendChild(container);

  const titulo = document.createElement("div");
  titulo.style.position = "absolute";
  titulo.style.left = "0";
  titulo.style.top = "32px";
  titulo.style.width = "100%";
  titulo.style.textAlign = "center";
  titulo.style.fontFamily = '"Lora-Regular_1h3", serif';
  titulo.style.fontSize = "58px";
  titulo.style.color = VERDE;
  titulo.style.letterSpacing = "0.5px";
  titulo.style.lineHeight = "1.12";
  titulo.style.whiteSpace = "pre-line";
  titulo.textContent = "DISTRIBUCIÓN DE PORCIONES POR DÍA";
  container.appendChild(titulo);

  const linea = document.createElement("div");
  linea.style.position = "absolute";
  linea.style.left = "50%";
  linea.style.top = "172px";
  linea.style.transform = "translateX(-50%)";
  linea.style.width = "780px";
  linea.style.height = "5px";
  linea.style.backgroundColor = VERDE;
  container.appendChild(linea);

  const sub = document.createElement("div");
  sub.style.position = "absolute";
  sub.style.left = "0";
  sub.style.top = "188px";
  sub.style.width = "100%";
  sub.style.textAlign = "center";
  sub.style.fontFamily = '"Lora-Italic_1hh", serif';
  sub.style.fontSize = "38px";
  sub.style.color = VERDE;
  sub.textContent = "Plan de alimentación";
  container.appendChild(sub);

  const horasDefault: Record<string, string> = {
    desayuno: "8:00AM",
    meriendaAM: "10:00AM",
    almuerzo: "1:00PM",
    meriendaPM: "4:00PM",
    cena: "7:00PM",
  };
  
  const horaCol = (c: string) => {
    const h = (planData.ejemplosMenu?.[c]?.hora || "").replace(/\s+/g, "");
    return h || horasDefault[c];
  };

  const columnas = [
    { key: "total", titulo: "TOTAL", subtitulo: "Porciones/Día" },
    { key: "desayuno", titulo: "Desayuno", subtitulo: horaCol("desayuno") },
    { key: "meriendaAM", titulo: "Merienda", subtitulo: horaCol("meriendaAM") },
    { key: "almuerzo", titulo: "Almuerzo", subtitulo: horaCol("almuerzo") },
    { key: "meriendaPM", titulo: "Merienda", subtitulo: horaCol("meriendaPM") },
    { key: "cena", titulo: "Cena", subtitulo: horaCol("cena") },
  ];

  const cant = (ids: string[]) =>
    ids.reduce((s, id) => s + (planData.porciones?.find((p: any) => p.id === id)?.cantidad || 0), 0);

  const filas: any[] = [
    { label: "Cereales", color: "#C4783A", grupo: "cereales", totalIds: ["cereales"] },
    { label: "Verduras de hoja verde", color: "#F5C518", grupo: "verdurasHoja", totalIds: ["verduras_hoja"] },
    { label: "Verduras de color", color: "#FF8A3D", grupo: "verdurasColor", totalIds: ["verduras_color"] },
    { label: "Frutas", color: "#E53935", grupo: "frutas", totalIds: ["frutas"] },
    { label: "Carnes, pescados o mariscos", color: "#1A4A9C", grupo: "carnes", totalIds: ["carnes_ag", "carnes_bg"], grasa: true },
    { label: "Leche y derivados", color: "#7EC8C8", grupo: "lacteos", totalIds: ["lacteos_ag", "lacteos_mg", "lacteos_bg"], grasa: true },
    { label: "Alimentos ricos en lípidos", color: "#2E7D32", grupo: "lipidos", totalIds: ["lipidos"] },
    { label: "Aceites", color: "#4A7A7A", grupo: "aceites", totalIds: ["aceites"] },
    { label: "Azúcar", color: "#CE93D8", totalIds: ["azucar"], semanal: true },
    { label: "Legumbres", color: "#587FD8", totalIds: ["legumbres"], semanal: true },
  ];

  const comidasOrden = ["desayuno", "meriendaAM", "almuerzo", "meriendaPM", "cena"];
  const etiquetasGrasa: any = {};
  
  filas.filter((f) => f.grasa && f.grupo).forEach((f) => {
    const porComida: any = {};
    const tagsExistentes: any = {};
    let yaTieneTags = false;
    
    comidasOrden.forEach((c) => {
      const parsed = parseDistValor(planData.distribucion?.[c]?.[f.grupo]);
      porComida[c] = parsed.n;
      if (parsed.tag) {
        tagsExistentes[c] = `${fmtPorcionNum(parsed.n)}${parsed.tag}`;
        yaTieneTags = true;
      }
    });

    if (yaTieneTags) {
      const map: any = {};
      comidasOrden.forEach((c) => {
        map[c] = tagsExistentes[c] || (porComida[c] > 0 ? fmtPorcionNum(porComida[c]) : "");
      });
      etiquetasGrasa[f.grupo!] = map;
    } else if (f.grupo === "carnes") {
      etiquetasGrasa[f.grupo] = etiquetarGrasa(porComida, cant(["carnes_ag"]), cant(["carnes_bg"]));
    } else if (f.grupo === "lacteos") {
      etiquetasGrasa[f.grupo] = etiquetarGrasa(porComida, cant(["lacteos_ag"]), cant(["lacteos_bg"]));
    }
  });

  const GRID_W = 1680;
  const grid = document.createElement("div");
  grid.style.position = "absolute";
  grid.style.left = `${(PAGE_W - GRID_W) / 2}px`;
  grid.style.top = "240px";
  grid.style.width = `${GRID_W}px`;
  grid.style.display = "grid";
  grid.style.gridTemplateColumns = "420px 120px 40px repeat(5, 1fr)";
  grid.style.gridTemplateRows = "70px repeat(10, 62px)";
  grid.style.columnGap = "10px";
  grid.style.rowGap = "8px";
  grid.style.alignItems = "stretch";
  container.appendChild(grid);

  const celdaVacia = () => {
    const d = document.createElement("div");
    grid.appendChild(d);
    return d;
  };

  celdaVacia();
  columnas.forEach((col, i) => {
    const h = document.createElement("div");
    h.style.gridRow = "1";
    h.style.gridColumn = i === 0 ? "2" : String(i + 3);
    h.style.display = "flex";
    h.style.flexDirection = "column";
    h.style.alignItems = "center";
    h.style.justifyContent = "flex-end";
    h.style.paddingBottom = "6px";
    h.style.fontFamily = 'Georgia, "Times New Roman", serif';
    h.style.color = "#333";
    h.style.textAlign = "center";
    h.style.lineHeight = "1.15";
    
    const t1 = document.createElement("div");
    t1.style.fontSize = "20px";
    t1.style.fontWeight = "bold";
    t1.textContent = col.titulo;
    h.appendChild(t1);
    
    const t2 = document.createElement("div");
    t2.style.fontSize = "16px";
    t2.textContent = col.subtitulo;
    h.appendChild(t2);
    
    grid.appendChild(h);
  });

  filas.forEach((fila, ri) => {
    const row = ri + 2;
    const label = document.createElement("div");
    label.style.gridColumn = "1";
    label.style.gridRow = String(row);
    label.style.backgroundColor = fila.color;
    label.style.color = "#fff";
    label.style.display = "flex";
    label.style.alignItems = "center";
    label.style.padding = "0 16px";
    label.style.fontFamily = 'Georgia, "Times New Roman", serif';
    label.style.fontSize = "26px";
    label.style.fontWeight = "bold";
    label.style.whiteSpace = "normal";
    label.style.lineHeight = "1.15";
    label.textContent = fila.label;
    grid.appendChild(label);

    const total = document.createElement("div");
    total.style.gridColumn = "2";
    total.style.gridRow = String(row);
    total.style.backgroundColor = "#E6E6E6";
    total.style.display = "flex";
    total.style.alignItems = "center";
    total.style.justifyContent = "center";
    total.style.fontFamily = 'Georgia, "Times New Roman", serif';
    total.style.fontSize = "38px";
    total.style.fontWeight = "bold";
    total.style.color = "#111";
    total.textContent = fmtPorcionNum(cant(fila.totalIds));
    grid.appendChild(total);

    if (!fila.semanal) {
      comidasOrden.forEach((c, ci) => {
        const cell = document.createElement("div");
        cell.style.gridColumn = String(ci + 4);
        cell.style.gridRow = String(row);
        cell.style.backgroundColor = tintHex(fila.color, 0.55);
        cell.style.display = "flex";
        cell.style.alignItems = "center";
        cell.style.justifyContent = "center";
        cell.style.fontFamily = 'Georgia, "Times New Roman", serif';
        cell.style.fontSize = "34px";
        cell.style.fontWeight = "bold";
        cell.style.color = "#111";
        
        if (fila.grupo) {
          const parsed = parseDistValor(planData.distribucion?.[c]?.[fila.grupo]);
          if (parsed.tag && parsed.n > 0) {
            cell.textContent = `${fmtPorcionNum(parsed.n)}${parsed.tag}`;
          } else if (fila.grasa && etiquetasGrasa[fila.grupo]?.[c]) {
            cell.textContent = etiquetasGrasa[fila.grupo]![c];
          } else {
            cell.textContent = parsed.n > 0 ? fmtPorcionNum(parsed.n) : "";
          }
        }
        grid.appendChild(cell);
      });
    }
  });

  const brace = document.createElement("div");
  brace.style.gridColumn = "3";
  brace.style.gridRow = "10/12";
  brace.style.display = "flex";
  brace.style.alignItems = "center";
  brace.style.justifyContent = "center";
  brace.style.fontFamily = "Georgia, serif";
  brace.style.fontSize = "92px";
  brace.style.lineHeight = "0.8";
  brace.style.color = "#333";
  brace.style.fontWeight = "normal";
  brace.textContent = "{";
  grid.appendChild(brace);

  const xSemana = document.createElement("div");
  xSemana.style.gridColumn = "4/6";
  xSemana.style.gridRow = "10/12";
  xSemana.style.display = "flex";
  xSemana.style.alignItems = "center";
  xSemana.style.fontFamily = 'Georgia, "Times New Roman", serif';
  xSemana.style.fontSize = "26px";
  xSemana.style.color = "#111";
  xSemana.style.paddingLeft = "4px";
  xSemana.textContent = "x semana";
  grid.appendChild(xSemana);

  const leyenda = document.createElement("div");
  leyenda.style.gridColumn = "6/8";
  leyenda.style.gridRow = "10/12";
  leyenda.style.display = "flex";
  leyenda.style.flexDirection = "column";
  leyenda.style.justifyContent = "center";
  leyenda.style.fontFamily = 'Georgia, "Times New Roman", serif';
  leyenda.style.fontSize = "22px";
  leyenda.style.color = "#111";
  leyenda.style.lineHeight = "1.45";
  leyenda.innerHTML = "<div>BG: Bajo en grasa</div><div>AG: Alto en grasa</div>";
  grid.appendChild(leyenda);

  return page;
}

function crearPaginaDistribucionCalorica(planData: any, paciente: any): HTMLElement | null {
  const PAGE_W = 2200;
  const PAGE_H = 1237;
  const VERDE = "#275061";
  const PIE_LIPIDOS = "#666604";
  const PIE_PROTEINAS = "#0E7490";
  const PIE_CARBOHIDRATOS = "#AB55F7";
  const TEXT = "#111";

  const page = document.createElement("section");
  page.className = "page";
  page.setAttribute("style", `width: ${PAGE_W}px; height: ${PAGE_H}px;`);
  
  const container = document.createElement("div");
  container.className = "text-container";
  page.appendChild(container);

  const cover = document.createElement("div");
  cover.style.position = "absolute";
  cover.style.left = "0";
  cover.style.top = "0";
  cover.style.width = `${PAGE_W}px`;
  cover.style.height = `${PAGE_H}px`;
  cover.style.backgroundColor = "#fff";
  cover.style.zIndex = "2";
  container.appendChild(cover);

  const content = document.createElement("div");
  content.style.position = "absolute";
  content.style.left = "0";
  content.style.top = "0";
  content.style.width = `${PAGE_W}px`;
  content.style.height = `${PAGE_H}px`;
  content.style.zIndex = "3";
  content.style.display = "flex";
  content.style.flexDirection = "column";
  content.style.whiteSpace = "normal";
  content.style.fontFamily = '"Lora-Regular_1hl", serif';
  content.style.color = TEXT;
  container.appendChild(content);

  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.alignItems = "center";
  header.style.justifyContent = "center";
  header.style.width = "100%";
  header.style.height = "120px";
  header.style.flexShrink = "0";
  header.style.backgroundColor = "#8FB889";
  header.style.padding = "0 10px";
  header.style.boxSizing = "border-box";
  header.style.borderBottom = "4px solid #2C5F5D";
  content.appendChild(header);

  const tituloHeader = document.createElement("div");
  tituloHeader.style.textAlign = "center";
  tituloHeader.style.fontSize = "36px";
  tituloHeader.style.fontFamily = '"Lora-Regular_1h3", serif';
  tituloHeader.style.color = "#000";
  tituloHeader.style.letterSpacing = "-1.5px";
  tituloHeader.style.textTransform = "uppercase";
  tituloHeader.textContent = "DISTRIBUCIÓN DE LA MOLÉCULA CALÓRICA";
  header.appendChild(tituloHeader);

  const body = document.createElement("div");
  body.style.flex = "1";
  body.style.display = "flex";
  body.style.flexDirection = "column";
  body.style.justifyContent = "center";
  body.style.padding = "40px 90px 60px 90px";
  body.style.boxSizing = "border-box";
  content.appendChild(body);

  const titulo = document.createElement("h1");
  titulo.style.margin = "0 0 20px 0";
  titulo.style.fontSize = "42px";
  titulo.style.fontFamily = '"Lora-Bold_1hm", serif';
  titulo.style.color = VERDE;
  titulo.style.fontWeight = "normal";
  titulo.textContent = "Requerimientos nutricionales";
  body.appendChild(titulo);

  const desc = document.createElement("p");
  desc.style.margin = "0 44px 0";
  desc.style.fontSize = "17px";
  desc.style.lineHeight = "1.7";
  desc.style.color = "#444";
  desc.style.textAlign = "justify";
  desc.textContent = "Los requerimientos nutricionales fueron estimados considerando su edad, estado nutricional actual, composición corporal, nivel de actividad física y antecedentes clínicos y metabólicos, incluyendo obesidad grado I, hipertensión arterial, hipercolesterolemia, hipotiroidismo y osteoporosis. Estos valores servirán como guía para estructurar una alimentación que permita cubrir sus necesidades nutricionales, favorecer una reducción progresiva de la masa grasa, preservar su masa muscular y contribuir al cuidado de su salud ósea y cardiometabólica, pudiendo ajustarse progresivamente de acuerdo con su evolución clínica, antropométrica, bioquímica y nutricional.";
  body.appendChild(desc);

  const macros = planData?.pagina2?.macronutrientes || {};
  const energia = fmtKcalDistribucion(macros.energia);
  const proteinas = fmtGrDistribucion(macros.proteinas, 1);
  const lipidos = fmtGrDistribucion(macros.lipidos, 2);
  const carbohidratos = fmtGrDistribucion(macros.carbohidratos, 0);
  
  const pctP = Number(macros.pctProteinas) || 25;
  const pctC = Number(macros.pctCarbohidratos) || 50;
  const pctL = Number(macros.pctLipidos) || 25;
  const totalPct = pctP + pctC + pctL || 100;
  
  const aL = (pctL / totalPct) * 100;
  const aP = (pctP / totalPct) * 100;
  const aC = (pctC / totalPct) * 100;

  const row = document.createElement("div");
  row.style.display = "flex";
  row.style.alignItems = "center";
  row.style.justifyContent = "space-between";
  row.style.gap = "40px";
  row.style.marginTop = "20px";
  body.appendChild(row);

  const colValores = document.createElement("div");
  colValores.style.width = "300px";
  colValores.style.flexShrink = "0";
  row.appendChild(colValores);

  function lineaValor(label: string, valor: string) {
    const p = document.createElement("p");
    p.style.margin = "10px 0";
    p.style.fontSize = "21px";
    p.style.fontFamily = '"Lora-Regular_1hl", serif';
    p.style.color = TEXT;
    
    const lbl = document.createElement("span");
    lbl.style.fontFamily = '"Lora-Bold_1hm", serif';
    lbl.style.color = VERDE;
    lbl.textContent = label + ": ";
    
    const val = document.createElement("span");
    val.style.fontFamily = '"Lora-Bold_1hm", serif';
    val.textContent = valor;
    
    p.appendChild(lbl);
    p.appendChild(val);
    return p;
  }

  colValores.appendChild(lineaValor("Energía", `${energia} Kcal`));
  colValores.appendChild(lineaValor("Proteínas", `${proteinas} gr`));
  colValores.appendChild(lineaValor("Lípidos", `${lipidos} gr`));
  colValores.appendChild(lineaValor("Carbohidratos", `${carbohidratos} gr`));

  const colGrafico = document.createElement("div");
  colGrafico.style.position = "relative";
  colGrafico.style.width = "550px";
  colGrafico.style.height = "800px";
  colGrafico.style.flexShrink = "0";
  row.appendChild(colGrafico);

  const pie = document.createElement("div");
  pie.style.position = "absolute";
  pie.style.left = "120px";
  pie.style.top = "120px";
  pie.style.width = "550px";
  pie.style.height = "550px";
  pie.style.borderRadius = "50%";
  pie.style.background = `conic-gradient(${PIE_CARBOHIDRATOS} 0% ${aC}%, ${PIE_PROTEINAS} ${aC}% ${aC + aP}%, ${PIE_LIPIDOS} ${aC + aP}% 100%)`;
  colGrafico.appendChild(pie);

  function etiquetaGrafico(texto: string, left: string, top: string, color: string) {
    const s = document.createElement("span");
    s.style.position = "absolute";
    s.style.left = left;
    s.style.top = top;
    s.style.fontSize = "20px";
    s.style.fontFamily = '"Lora-Bold_1hm", serif';
    s.style.color = color;
    s.style.whiteSpace = "nowrap";
    s.textContent = texto;
    return s;
  }

  colGrafico.appendChild(etiquetaGrafico(`Lípidos ${fmtPctDistribucion(pctL)}`, "30px", "100px", PIE_LIPIDOS));
  colGrafico.appendChild(etiquetaGrafico(`Proteínas ${fmtPctDistribucion(pctP)}`, "30px", "680px", PIE_PROTEINAS));
  colGrafico.appendChild(etiquetaGrafico(`Carbohidratos ${fmtPctDistribucion(pctC)}`, "685px", "385px", PIE_CARBOHIDRATOS));

  const colPresc = document.createElement("div");
  colPresc.style.width = "420px";
  colPresc.style.flexShrink = "0";
  row.appendChild(colPresc);

  const prescLabel = document.createElement("p");
  prescLabel.style.margin = "0 0 14px 0";
  prescLabel.style.fontSize = "20px";
  prescLabel.style.fontFamily = '"Lora-Bold_1hm", serif';
  prescLabel.style.color = VERDE;
  prescLabel.textContent = "Prescripción dietética:";
  colPresc.appendChild(prescLabel);

  const clasiflower = String(planData?.datosAntropometricos?.clasificacionIMC || "").toLowerCase();
  const regimenCal = /obes|sobrepeso/.test(clasiflower)
    ? "hipocalórico"
    : /bajo peso|desnutric/.test(clasiflower)
    ? "hipercalórico"
    : "normocalórico";

  const narrativa = `Régimen ${regimenCal} de ${energia} Kcal, con distribución de ${fmtPctDistribucion(pctP)} proteínas, ${fmtPctDistribucion(pctC)} carbohidratos y ${fmtPctDistribucion(pctL)} lípidos. 

Se sugiere fraccionar la alimentación en 3 comidas principales y 2 meriendas, priorizar carbohidratos complejos, proteínas de alto valor biológico y grasas insaturadas (PUFA/MUFA), con volumen normal, temperatura templada y valor sápido agradable. 

El ajuste será progresivo según su evolución clínica, antropométrica y bioquímica.`;

  const prescBody = document.createElement("div");
  prescBody.style.fontSize = "15.5px";
  prescBody.style.lineHeight = "1.65";
  prescBody.style.color = "#333";
  prescBody.style.whiteSpace = "pre-line";
  prescBody.style.textAlign = "justify";
  prescBody.textContent = narrativa;
  colPresc.appendChild(prescBody);

  const objetivos = (planData?.pagina2?.objetivos || []).filter((o: any) => (o.titulo || "").trim().length >= 1);
  if (objetivos.length > 0) {
    const sep = document.createElement("div");
    sep.style.height = "20px";
    colPresc.appendChild(sep);

    const objTitulo = document.createElement("p");
    objTitulo.style.margin = "0 0 8px 0";
    objTitulo.style.fontSize = "16px";
    objTitulo.style.fontFamily = '"Lora-Bold_1hm", serif';
    objTitulo.style.color = TEXT;
    objTitulo.textContent = "Recomendaciones específicas:";
    colPresc.appendChild(objTitulo);

    objetivos.forEach((o: any) => {
      const p = document.createElement("p");
      p.style.margin = "0 0 8px 0";
      p.style.fontSize = "14.5px";
      p.style.lineHeight = "1.55";
      p.style.color = "#444";
      p.textContent = `${o.titulo}${o.ejemplo ? `: ${o.ejemplo}` : ""}`;
      colPresc.appendChild(p);
    });
  }

  const footer = document.createElement("div");
  footer.style.position = "absolute";
  footer.style.left = "90px";
  footer.style.bottom = "30px";
  footer.style.width = "2020px";
  footer.style.textAlign = "center";
  footer.style.fontSize = "13px";
  footer.style.fontFamily = '"Lora-Italic_1hh", serif';
  footer.style.color = "#777";
  footer.textContent = "Energía estimada según fórmula de Mifflin-St Jeor con factor de actividad 1.375, ajustada al estado nutricional del paciente. La distribución porcentual corresponde a la pauta asignada en el plan nutricional.";
  content.appendChild(footer);

  return page;
}

// Variables dummy para el contexto final basado en el documento
declare const planData: any;
declare const paciente: any;
declare const idxUltimaPuntos: number;
declare const pagesList: any[];
declare const allPages: any[];

// Insertar página de distribución de la molécula calórica (datos reales del paciente)
// después de la(s) página(s) de "Puntos a mejorar"
const paginaDistribucion = crearPaginaDistribucionCalorica(planData, paciente);
if (paginaDistribucion) {
  const idxDist = idxUltimaPuntos > 0 ? idxUltimaPuntos : pagesList.indexOf(allPages[3]);
  pagesList.splice(idxDist + 1, 0, paginaDistribucion);
}

// Reemplazar páginas 11-13 del template por páginas generadas dinámicamente
{
  const nuevaP11 = crearPaginaPorciones(PAGINA_PORCIONES_11, planData.porciones);
  const nuevaP12 = crearPaginaPorciones(PAGINA_PORCIONES_12, planData.porciones);
  const nuevaP13 = crearPaginaPorciones(PAGINA_PORCIONES_13, planData.porciones);
  
  const idx11 = pagesList.indexOf(allPages[6]);
  const idx12 = pagesList.indexOf(allPages[7]);
  const idx13 = pagesList.indexOf(allPages[8]);
  
  // Se reemplaza de atrás hacia adelante para no invalidar los índices ya calculados
  if (idx13 > 0) pagesList.splice(idx13, 1, ...nuevaP13);
  if (idx12 > 0) pagesList.splice(idx12, 1, ...nuevaP12);
  if (idx11 > 0) pagesList.splice(idx11, 1, ...nuevaP11);
  
  const paginaPlan = crearPaginaDistribucionPorcionesDia(planData);
  const idx14 = pagesList.indexOf(allPages[9]);
  
  if (idx14 > 0) pagesList.splice(idx14, 1, paginaPlan);
}