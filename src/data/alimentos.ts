export type GrupoAlimento =
  | "lacteos"
  | "proteinas_animales"
  | "proteinas_vegetales"
  | "frutas"
  | "verduras"
  | "cereales"
  | "azucares"
  | "lipidos"
  | "grasas"
  | "bebidas";

export type SubgrupoFruta =
  | "tropicales"
  | "citricas"
  | "templadas"
  | "otras";

export type MomentoAlimento =
  | "desayuno"
  | "almuerzo"
  | "cena"
  | "merienda"
  | "todo";

export const MOMENTOS: Record<MomentoAlimento, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  cena: "Cena",
  merienda: "Merienda",
  todo: "Todo momento",
};

/** Medidas seleccionables para la porción, con etiquetas claras. */
export const MEDIDAS_PORCION: { value: string; label: string }[] = [
  { value: "taza", label: "Taza" },
  { value: "cda", label: "Cucharada (cda)" },
  { value: "cdta", label: "Cucharadita (cdta)" },
  { value: "unidad", label: "Unidad" },
  { value: "unidad pequeña", label: "Unidad pequeña" },
  { value: "unidad mediana", label: "Unidad mediana" },
  { value: "unidad regular", label: "Unidad regular" },
  { value: "trozo", label: "Trozo" },
  { value: "trozo pequeño", label: "Trozo pequeño" },
  { value: "trozo delgado", label: "Trozo delgado" },
  { value: "filete", label: "Filete" },
  { value: "filete pequeño", label: "Filete pequeño" },
  { value: "rebanada", label: "Rebanada" },
  { value: "rebanada delgada", label: "Rebanada delgada" },
  { value: "lámina", label: "Lámina" },
  { value: "lámina pequeña", label: "Lámina pequeña" },
  { value: "vaso", label: "Vaso (250 ml)" },
  { value: "lata", label: "Lata" },
  { value: "copa", label: "Copa" },
  { value: "porción", label: "Porción" },
  { value: "scoop", label: "Scoop" },
  { value: "dosificador", label: "Dosificador" },
  { value: "paquete", label: "Paquete" },
  { value: "botella", label: "Botella" },
  { value: "cucharón", label: "Cucharón" },
  { value: "g", label: "Gramos (g)" },
  { value: "ml", label: "Mililitros (ml)" },
  { value: "oz", label: "Onza (oz)" },
];

/** Compara sin tildes ("lámina" ≈ "lamina"). */
function sinAcentos(txt: string): string {
  return txt.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Plurales, sinónimos y abreviaturas → forma canónica (valor de `MEDIDAS_PORCION`).
 * Las claves van sin acentos y en minúsculas; los valores son exactamente las
 * medidas base, para que "tazas", "cucharadas", "4 cdas" o "gramos" se comparen
 * siempre igual que "taza", "cda" y "g" en todo el programa.
 */
const SINONIMOS_MEDIDA: Record<string, string> = {
  cda: "cda", cdas: "cda", cucharada: "cda", cucharadas: "cda",
  cdta: "cdta", cdtas: "cdta", cucharadita: "cdta", cucharaditas: "cdta",
  taza: "taza", tazas: "taza",
  unidad: "unidad", unidades: "unidad",
  vaso: "vaso", vasos: "vaso",
  rebanada: "rebanada", rebanadas: "rebanada",
  lata: "lata", latas: "lata",
  copa: "copa", copas: "copa",
  paquete: "paquete", paquetes: "paquete",
  botella: "botella", botellas: "botella",
  cucharon: "cucharón", cucharones: "cucharón",
  trozo: "trozo", trozos: "trozo",
  filete: "filete", filetes: "filete",
  lamina: "lámina", laminas: "lámina",
  porcion: "porción", porciones: "porción",
  scoop: "scoop", scoops: "scoop",
  dosificador: "dosificador", dosificadores: "dosificador",
  g: "g", gr: "g", gramo: "g", gramos: "g",
  ml: "ml", mls: "ml", mililitro: "ml", mililitros: "ml",
  oz: "oz", onza: "oz", onzas: "oz",
  pequena: "pequeña", pequenas: "pequeña",
  mediana: "mediana", medianas: "mediana",
  regular: "regular", regulares: "regular",
  delgada: "delgada", delgadas: "delgada",
};

/**
 * Reduce una medida heredada como "lata 330ml", "tazas" o "4 cucharadas" a su
 * forma canónica ("lata", "taza", "cda"), para que el desplegable no muestre
 * números ambiguos y para que las comparaciones de porciones no dependan de si
 * se escribió el plural, la abreviatura o la palabra completa. Las medidas
 * propias de un alimento que no están en la lista (p. ej. "bola") se conservan.
 */
export function normalizarMedida(medida?: string): string {
  const bruto = (medida || "").trim();
  if (!bruto) return "";

  let palabras = bruto.split(/\s+/);
  // Descarta cantidades iniciales: "4 cdas", "1 1/2 taza", "½ taza".
  while (palabras.length > 1 && /^[\d¼½¾.,/]+$/.test(sinAcentos(palabras[0]))) {
    palabras.shift();
  }

  const canon = palabras
    .map((p) => SINONIMOS_MEDIDA[sinAcentos(p.toLowerCase())] ?? p)
    .join(" ");

  const bases = MEDIDAS_PORCION.map((x) => x.value).sort((a, b) => b.length - a.length);
  const consulta = sinAcentos(canon.toLowerCase());
  const encontrada = bases.find((b) => {
    const base = sinAcentos(b.toLowerCase());
    return consulta === base || consulta.startsWith(`${base} `);
  });
  if (encontrada) return encontrada;

  // Palabra única que empieza por una medida base ("tazas" sin sinónimo).
  const primera = sinAcentos((palabras[0] || "").toLowerCase());
  const porPrefijo =
    palabras.length === 1
      ? bases.find((b) => {
          const base = sinAcentos(b.toLowerCase());
          return base.length >= 3 && primera.startsWith(base);
        })
      : undefined;
  if (porPrefijo) return porPrefijo;

  return canon;
}

/**
 * Cantidad de porciones típicas que contiene UNA unidad de la medida declarada
 * en el texto `porcion` del catálogo ("2 cdas 32g" → 2, "½ taza 120g" → 0,5).
 * Devuelve `null` si el texto no se puede interpretar.
 */
export function cantidadPorPorcionTipica(porcion?: string): number | null {
  const txt = (porcion || "").trim();
  if (!txt) return null;
  const fracciones: Record<string, number> = { "¼": 0.25, "½": 0.5, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };
  const m = /^(\d+(?:[.,]\d+)?|[\d]*[¼½¾⅓⅔])\s*([a-zA-ZáéíóúñÁÉÍÓÚÑ]+)?/.exec(txt);
  if (!m) return null;
  const token = m[1].replace(",", ".");
  const cant = /^\d+(?:\.\d+)?$/.test(token) ? parseFloat(token) : fracciones[token];
  if (cant === undefined || !Number.isFinite(cant) || cant <= 0) return null;
  if (!m[2]) return null;
  return cant;
}

/**
 * Unidades de la porción típica del alimento que representa una cantidad
 * indicada en la MISMA medida ("2 unidades" de un alimento cuya porción es
 * "1 unidad grande" → 2). Devuelve 0 cuando la medida no corresponde.
 * Permite calcular kcal con `cantidad × calorias` en vez de multiplicar
 * porciones de grupo por kcal de alimento (2 huevos daban 35 kcal en vez de 140).
 */
export function unidadesPropiasAlimento(
  alim?: Partial<Alimento> | null,
  medida?: string,
  cantidadValor?: string | number
): number {
  if (!alim) return 0;
  const cant = parseFloat(String(cantidadValor ?? "").replace(",", "."));
  if (!Number.isFinite(cant) || cant <= 0) return 0;
  const mi = normalizarMedida(medida);
  if (!mi) return 0;

  if (alim.medida && alim.cantidad && normalizarMedida(alim.medida) === mi) {
    return cant / alim.cantidad;
  }
  const tipica = cantidadPorPorcionTipica(alim.porcion);
  const medidaTipica = medidaDePorcion(alim.porcion);
  if (tipica && medidaTipica && normalizarMedida(medidaTipica) === mi) {
    return cant / tipica;
  }
  return 0;
}

/** Medida declarada en el texto de la porción típica ("2 cdas 32g" → "cdas"). */
export function medidaDePorcion(porcion?: string): string | null {
  const txt = (porcion || "").trim();
  if (!txt) return null;
  const m = /^(?:\d+(?:[.,]\d+)?|[\d]*[¼½¾⅓⅔])\s+([a-zA-ZáéíóúñÁÉÍÓÚÑ]+(?:\s+[a-záéíóúñ]+)?)/.exec(txt);
  if (!m) return null;
  return m[1];
}

export interface GrupoPorcion {
  grupo: GrupoAlimento;
  /** Porciones equivalentes de este grupo aportadas por 1 unidad de la porción típica del alimento. */
  porciones: number;
  /** Texto descriptivo opcional de la equivalencia (ej. "1 bola"). */
  porcion?: string;
}

export interface Alimento {
  id: string;
  nombre: string;
  /** @deprecated usar grupos */
  grupo?: GrupoAlimento;
  /** Grupos a los que pertenece, cada uno con su equivalencia. */
  grupos?: GrupoPorcion[];
  subgrupo?: string;
  calorias?: number; // kcal por porción típica
  porcion?: string;  // descripción completa (ej: "1 taza 200ml")
  /** Cantidad numérica de la porción típica. */
  cantidad?: number;
  /** Medida de la porción típica (taza, cda, unidad...). */
  medida?: string;
  /** Momento del día al que se asocia. */
  momento?: MomentoAlimento;
}

export const GRUPOS: Record<GrupoAlimento, string> = {
  lacteos: "Lácteos y derivados",
  proteinas_animales: "Carnes, pescados y huevos",
  proteinas_vegetales: "Legumbres y semillas",
  frutas: "Frutas",
  verduras: "Verduras y hortalizas",
  cereales: "Cereales, tubérculos y derivados",
  azucares: "Azúcares y dulces",
  lipidos: "Alimentos ricos en lípidos",
  grasas: "Aceites y grasas",
  bebidas: "Bebidas",
};

export const SUBGRUPOS_FRUTA: Record<SubgrupoFruta, string> = {
  tropicales: "Tropicales",
  citricas: "Cítricas",
  templadas: "Templadas",
  otras: "Otras",
};

/**
 * Subgrupos de las fuentes proteicas (S3.2 / S3.6): permiten distinguir
 * carnes, pescados, mariscos, huevos, embutidos, vísceras, legumbres y
 * suplementos dentro del mismo grupo de intercambio.
 */
export const SUBGRUPOS_PROTEINA: Record<string, string> = {
  res: "Res",
  cerdo: "Cerdo",
  aves: "Aves",
  pescado: "Pescados",
  marisco: "Mariscos",
  huevo: "Huevos",
  embutidos: "Embutidos y procesados",
  visceras: "Vísceras",
  suplementos: "Suplementos proteicos",
  legumbres: "Legumbres",
  soya: "Soya y derivados",
};

/** Etiqueta legible del subgrupo de un alimento (vacío si no tiene). */
export function subgrupoDeAlimento(a?: Partial<Alimento> | null): string {
  const sub = a?.subgrupo ? String(a.subgrupo) : "";
  if (!sub) return "";
  return SUBGRUPOS_PROTEINA[sub] || sub.charAt(0).toUpperCase() + sub.slice(1);
}

/** Normaliza un alimento a su lista de grupos (migra el campo legacy "grupo"). */
export function gruposAlimento(a?: Partial<Alimento> | null): GrupoPorcion[] {
  if (!a) return [];
  if (Array.isArray(a.grupos)) {
    return a.grupos.filter((g) => g && g.grupo);
  }
  if (a.grupo) {
    return [{ grupo: a.grupo, porciones: 1 }];
  }
  return [];
}

/** Primer grupo del alimento (el grupo principal). */
export function grupoPrincipal(a?: Partial<Alimento> | null): GrupoAlimento | undefined {
  return gruposAlimento(a)[0]?.grupo;
}

/** Devuelve true si el alimento pertenece al grupo indicado. */
export function perteneceAGrupo(
  a?: Partial<Alimento> | null,
  grupo?: GrupoAlimento | string
): boolean {
  if (!a || !grupo) return false;
  return gruposAlimento(a).some((g) => g.grupo === grupo);
}

/** Equivalente del alimento para un grupo específico. */
export function porcionesPorGrupo(
  a: Alimento,
  grupoBuscado: GrupoAlimento
): number {
  const g = gruposAlimento(a).find((g) => g.grupo === grupoBuscado);
  return g?.porciones ?? 0;
}

export const ALIMENTOS_BASE: Alimento[] = [
  // ===== LÁCTEOS Y DERIVADOS =====
  { id: "leche_entera", nombre: "Leche entera", grupo: "lacteos", calorias: 120, porcion: "1 taza 200ml" },
  { id: "leche_descremada", nombre: "Leche descremada", grupo: "lacteos", calorias: 80, porcion: "1 taza 200ml" },
  { id: "queso_blanco", nombre: "Queso llanero", grupo: "lacteos", calorias: 85, porcion: "1 trozo pequeño 30g" },
  { id: "queso_paisa", nombre: "Queso paisa", grupo: "lacteos", calorias: 75, porcion: "1 rebanada delgada 30g" },
  { id: "queso_amarillo", nombre: "Queso amarillo", grupo: "lacteos", calorias: 100, porcion: "1 rebanada 30g" },
  { id: "queso_crema", nombre: "Queso crema", grupo: "lacteos", calorias: 100, porcion: "2 cdas 30g" },
  { id: "queso_guayanes", nombre: "Queso guayanés", grupo: "lacteos", calorias: 90, porcion: "1 trozo 30g" },
  { id: "yogurt_natural", nombre: "Yogur natural", grupo: "lacteos", calorias: 100, porcion: "¾ taza 180g" },
  { id: "yogurt_frutas", nombre: "Yogur de frutas", grupo: "lacteos", calorias: 120, porcion: "¾ taza 180g" },
  { id: "suero_costenio", nombre: "Suero costeño", grupo: "lacteos", calorias: 50, porcion: "2 cdas 30g" },
  { id: "mantequilla", nombre: "Mantequilla", grupo: "lacteos", calorias: 100, porcion: "1 cda 12g" },
  { id: "natilla", nombre: "Natilla", grupo: "lacteos", calorias: 70, porcion: "1 cda 15g" },
  { id: "requeson", nombre: "Requesón", grupo: "lacteos", calorias: 80, porcion: "¼ taza 50g" },
  { id: "leche_soya", nombre: "Leche de soya", grupo: "lacteos", calorias: 80, porcion: "1 taza 200ml" },
  { id: "queso_parmesano", nombre: "Queso parmesano", grupo: "lacteos", calorias: 110, porcion: "1 cda 10g" },

  // ===== PROTEÍNAS ANIMALES =====
  // Bajo en grasas
  { id: "carne_res", nombre: "Carne de res", grupo: "proteinas_animales", subgrupo: "res", calorias: 130, porcion: "1 trozo pequeño 70g" },
  { id: "carne_pollo", nombre: "Pechuga de pollo", grupo: "proteinas_animales", subgrupo: "aves", calorias: 75, porcion: "1 filete pequeño 45g" },
  { id: "muslo_pollo", nombre: "Muslo de pollo (con piel)", grupo: "proteinas_animales", subgrupo: "aves", calorias: 130, porcion: "1 unidad pequeña 60g" },
  { id: "carne_cerdo", nombre: "Cerdo", grupo: "proteinas_animales", subgrupo: "cerdo", calorias: 120, porcion: "1 trozo pequeño 60g" },
  { id: "costilla_cerdo", nombre: "Costilla de cerdo", grupo: "proteinas_animales", subgrupo: "cerdo", calorias: 140, porcion: "1 unidad pequeña 55g" },
  { id: "chuleta_cerdo", nombre: "Chuleta de cerdo", grupo: "proteinas_animales", subgrupo: "cerdo", calorias: 130, porcion: "1 lámina pequeña 55g" },
  { id: "chuleta_ahumada", nombre: "Chuleta ahumada", grupo: "proteinas_animales", subgrupo: "cerdo", calorias: 120, porcion: "1 lámina pequeña 50g" },
  { id: "paleta_res", nombre: "Paleta de res", grupo: "proteinas_animales", subgrupo: "res", calorias: 100, porcion: "1 unidad pequeña 60g" },
  { id: "falda_res", nombre: "Falda de res", grupo: "proteinas_animales", subgrupo: "res", calorias: 110, porcion: "1 trozo delgado 60g" },
  { id: "muchacho", nombre: "Muchacho (cuadrado/redondo)", grupo: "proteinas_animales", subgrupo: "res", calorias: 90, porcion: "4 cdas 50g" },
  { id: "pabellon_carne", nombre: "Carne molida", grupo: "proteinas_animales", subgrupo: "res", calorias: 90, porcion: "4 cdas 50g" },
  { id: "pulpa_negra", nombre: "Pulpa negra", grupo: "proteinas_animales", subgrupo: "res", calorias: 85, porcion: "2 trozos 50g" },
  { id: "chocozuca", nombre: "Chocozuca", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 90, porcion: "1 filete pequeño 55g" },
  { id: "costeño", nombre: "Costeño", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 95, porcion: "1 trozo pequeño 55g" },
  { id: "pescado_blanco", nombre: "Pescado blanco (corvina, pargo)", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 80, porcion: "1 filete pequeño 70g" },
  { id: "robalo", nombre: "Robalo", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 75, porcion: "1 trozo pequeño 60g" },
  { id: "merluza", nombre: "Merluza", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 70, porcion: "1 trozo pequeño 60g" },
  { id: "pescado_azul", nombre: "Pescado azul (sardina, atún)", grupo: "proteinas_animales", subgrupo: "pescado", calorias: 100, porcion: "4 cdas 55g" },
  { id: "camarones", nombre: "Camarones", grupo: "proteinas_animales", subgrupo: "marisco", calorias: 70, porcion: "½ taza 60g" },
  { id: "almejas", nombre: "Almejas", grupo: "proteinas_animales", subgrupo: "marisco", calorias: 60, porcion: "4 unidades 50g" },
  { id: "mejillones", nombre: "Mejillones", grupo: "proteinas_animales", subgrupo: "marisco", calorias: 70, porcion: "4 unidades 60g" },
  { id: "calamares", nombre: "Calamares", grupo: "proteinas_animales", subgrupo: "marisco", calorias: 75, porcion: "1 trozo pequeño 60g" },
  { id: "pulpo", nombre: "Pulpo", grupo: "proteinas_animales", subgrupo: "marisco", calorias: 70, porcion: "1 trozo pequeño 60g" },
  { id: "huevo", nombre: "Huevos", grupo: "proteinas_animales", subgrupo: "huevo", calorias: 70, porcion: "1 unidad grande 50g" },
  { id: "jamon", nombre: "Jamón", grupo: "proteinas_animales", subgrupo: "embutidos", calorias: 60, porcion: "2 lonchas 30g" },
  { id: "mortadela", nombre: "Mortadela", grupo: "proteinas_animales", subgrupo: "embutidos", calorias: 80, porcion: "2 lonchas 40g" },
  { id: "morcilla", nombre: "Morcilla", grupo: "proteinas_animales", subgrupo: "embutidos", calorias: 120, porcion: "½ unidad 60g" },
  { id: "salchicha", nombre: "Salchicha (viena)", grupo: "proteinas_animales", subgrupo: "embutidos", calorias: 110, porcion: "2 unidades 55g" },
  { id: "vísceras_hígado", nombre: "Hígado de res", grupo: "proteinas_animales", subgrupo: "visceras", calorias: 110, porcion: "1 trozo pequeño 60g" },
  { id: "riñonada", nombre: "Riñonada", grupo: "proteinas_animales", subgrupo: "visceras", calorias: 90, porcion: "1 trozo pequeño 60g" },
  { id: "whey_protein", nombre: "Proteína de suero (whey)", grupo: "proteinas_animales", subgrupo: "suplementos", calorias: 60, porcion: "½ scoop 20g" },

  // ===== PROTEÍNAS VEGETALES =====
  { id: "caraotas_negras", nombre: "Caraotas negras (cocidas)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 110, porcion: "½ taza 120g" },
  { id: "caraotas_blancas", nombre: "Caraotas blancas (cocidas)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 110, porcion: "½ taza 120g" },
  { id: "caraotas_rojas", nombre: "Caraotas rojas (cocidas)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 110, porcion: "½ taza 120g" },
  { id: "lentejas", nombre: "Lentejas (cocidas)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 110, porcion: "½ taza 120g" },
  { id: "garbanzos", nombre: "Garbanzos (cocidos)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 120, porcion: "½ taza 120g" },
  { id: "frijoles", nombre: "Frijoles (cocidos)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 110, porcion: "½ taza 120g" },
  { id: "arvejas", nombre: "Arvejas (cocidas)", grupo: "proteinas_vegetales", subgrupo: "legumbres", calorias: 60, porcion: "½ taza 80g" },
  { id: "soya", nombre: "Soya", grupo: "proteinas_vegetales", subgrupo: "soya", calorias: 100, porcion: "½ taza 80g" },
  { id: "tofu", nombre: "Tofu", grupo: "proteinas_vegetales", subgrupo: "soya", calorias: 70, porcion: "1 porción 80g" },

  // ===== FRUTAS =====
  // Tropicales
  { id: "platano", nombre: "Plátano", grupo: "frutas", subgrupo: "tropicales", calorias: 100, porcion: "½ unidad 100g" },
  { id: "cambur", nombre: "Cambur", grupo: "frutas", subgrupo: "tropicales", calorias: 100, porcion: "½ unidad mediana" },
  { id: "mango", nombre: "Mango", grupo: "frutas", subgrupo: "tropicales", calorias: 120, porcion: "1 unidad pequeña 120g" },
  { id: "papaya", nombre: "Papaya", grupo: "frutas", subgrupo: "tropicales", calorias: 55, porcion: "1 taza 100g" },
  { id: "piña", nombre: "Piña", grupo: "frutas", subgrupo: "tropicales", calorias: 50, porcion: "1 taza 120g" },
  { id: "patilla", nombre: "Patilla (sandía)", grupo: "frutas", subgrupo: "tropicales", calorias: 40, porcion: "1 taza 150g" },
  { id: "melón", nombre: "Melón", grupo: "frutas", subgrupo: "tropicales", calorias: 50, porcion: "1 taza 120g" },
  { id: "lechosa", nombre: "Lechosa", grupo: "frutas", subgrupo: "tropicales", calorias: 55, porcion: "1 taza 100g" },
  { id: "guanábana", nombre: "Guanábana", grupo: "frutas", subgrupo: "tropicales", calorias: 80, porcion: "1 taza 120g" },
  { id: "mamón", nombre: "Mamón", grupo: "frutas", subgrupo: "tropicales", calorias: 70, porcion: "1 taza 100g" },
  { id: "níspero", nombre: "Níspero", grupo: "frutas", subgrupo: "tropicales", calorias: 60, porcion: "1 taza 100g" },
  { id: "tamarindo", nombre: "Tamarindo", grupo: "frutas", subgrupo: "tropicales", calorias: 120, porcion: "1 unidad mediana 100g" },
  { id: "merey", nombre: "Merey (marañón)", grupo: "frutas", subgrupo: "tropicales", calorias: 80, porcion: "¼ taza 25g" },
  { id: "guayaba", nombre: "Guayaba", grupo: "frutas", subgrupo: "tropicales", calorias: 50, porcion: "1 unidad pequeña 90g" },
  // Cítricas
  { id: "naranja", nombre: "Naranja", grupo: "frutas", subgrupo: "citricas", calorias: 60, porcion: "1 unidad mediana 120g" },
  { id: "mandarina", nombre: "Mandarina", grupo: "frutas", subgrupo: "citricas", calorias: 40, porcion: "2 unidades 110g" },
  { id: "limón", nombre: "Limón", grupo: "frutas", subgrupo: "citricas", calorias: 20, porcion: "1 unidad 60g" },
  { id: "lima", nombre: "Lima", grupo: "frutas", subgrupo: "citricas", calorias: 20, porcion: "1 unidad 60g" },
  { id: "toronja", nombre: "Toronja (pomelo)", grupo: "frutas", subgrupo: "citricas", calorias: 50, porcion: "1 unidad mediana 150g" },
  { id: "cidra", nombre: "Cidra", grupo: "frutas", subgrupo: "citricas", calorias: 30, porcion: "1 taza 100g" },
  // Templadas
  { id: "manzana", nombre: "Manzana", grupo: "frutas", subgrupo: "templadas", calorias: 60, porcion: "1 unidad mediana 100g" },
  { id: "pera", nombre: "Pera", grupo: "frutas", subgrupo: "templadas", calorias: 60, porcion: "1 unidad 100g" },
  { id: "durazno", nombre: "Durazno", grupo: "frutas", subgrupo: "templadas", calorias: 60, porcion: "1 unidad 130g" },
  { id: "ciruela", nombre: "Ciruela", grupo: "frutas", subgrupo: "templadas", calorias: 40, porcion: "1 unidad 60g" },
  { id: "uva", nombre: "Uva", grupo: "frutas", subgrupo: "templadas", calorias: 60, porcion: "1 taza 100g" },
  { id: "fresa", nombre: "Fresa", grupo: "frutas", subgrupo: "templadas", calorias: 50, porcion: "1 taza 140g" },
  { id: "moras", nombre: "Moras", grupo: "frutas", subgrupo: "templadas", calorias: 45, porcion: "½ taza 70g" },
  { id: "kiwi", nombre: "Kiwi", grupo: "frutas", subgrupo: "templadas", calorias: 50, porcion: "1 unidad 80g" },
  // Otras
  { id: "coco", nombre: "Coco", grupo: "frutas", subgrupo: "otras", calorias: 100, porcion: "¼ unidad 30g" },
  { id: "dátil", nombre: "Dátil", grupo: "frutas", subgrupo: "otras", calorias: 70, porcion: "3 unidades 25g" },
  { id: "higo", nombre: "Higo", grupo: "frutas", subgrupo: "otras", calorias: 50, porcion: "2 unidades 80g" },

  // ===== VERDURAS Y HORTALIZAS =====
  { id: "tomate", nombre: "Tomate", grupo: "verduras", calorias: 20, porcion: "1 unidad regular 120g" },
  { id: "cebolla", nombre: "Cebolla", grupo: "verduras", calorias: 15, porcion: "½ taza 60g" },
  { id: "ajo", nombre: "Ajo", grupo: "verduras", calorias: 5, porcion: "1 diente 5g" },
  { id: "pimenton", nombre: "Pimentón", grupo: "verduras", calorias: 20, porcion: "½ unidad 80g" },
  { id: "cebollin", nombre: "Cebollín", grupo: "verduras", calorias: 5, porcion: "2 cdas 15g" },
  { id: "apio", nombre: "Apio", grupo: "verduras", calorias: 10, porcion: "1 taza picado 100g" },
  { id: "cilantro", nombre: "Cilantro", grupo: "verduras", calorias: 5, porcion: "¼ manojo 10g" },
  { id: "perejil", nombre: "Perejil", grupo: "verduras", calorias: 5, porcion: "¼ manojo 10g" },
  { id: "lechuga", nombre: "Lechuga", grupo: "verduras", calorias: 10, porcion: "1 taza hojas 50g" },
  { id: "espinaca", nombre: "Espinaca", grupo: "verduras", calorias: 15, porcion: "1 taza cruda 50g" },
  { id: "acelga", nombre: "Acelga", grupo: "verduras", calorias: 15, porcion: "1 taza picada 70g" },
  { id: "rucula", nombre: "Rúcula", grupo: "verduras", calorias: 10, porcion: "1 taza 40g" },
  { id: "brócoli", nombre: "Brócoli", grupo: "verduras", calorias: 25, porcion: "1 taza cocido 100g" },
  { id: "coliflor", nombre: "Coliflor", grupo: "verduras", calorias: 25, porcion: "1 taza cocida 100g" },
  { id: "repollo", nombre: "Repollo", grupo: "verduras", calorias: 15, porcion: "1 taza picada 80g" },
  { id: "zanahoria", nombre: "Zanahoria", grupo: "verduras", calorias: 20, porcion: "½ taza rallada 50g" },
  { id: "remolacha", nombre: "Remolacha", grupo: "verduras", calorias: 30, porcion: "½ taza 80g" },
  { id: "pepino", nombre: "Pepino", grupo: "verduras", calorias: 10, porcion: "½ taza rodajas 60g" },
  { id: "calabacin", nombre: "Calabacín", grupo: "verduras", calorias: 15, porcion: "½ taza 80g" },
  { id: "ayote", nombre: "Ayote (calabaza)", grupo: "verduras", calorias: 20, porcion: "½ taza 100g" },
  { id: "berenjena", nombre: "Berenjena", grupo: "verduras", calorias: 15, porcion: "½ taza cocida 100g" },
  { id: "esparragos", nombre: "Espárragos", grupo: "verduras", calorias: 15, porcion: "5 unidades 100g" },
  { id: "champiñones", nombre: "Champiñones", grupo: "verduras", calorias: 15, porcion: "1 taza 100g" },

  // ===== CEREALES, TUBÉRCULOS Y DERIVADOS =====
  { id: "arroz_blanco", nombre: "Arroz", grupo: "cereales", calorias: 195, porcion: "¾ taza cocido 150g" },
  { id: "arroz_integral", nombre: "Arroz integral", grupo: "cereales", calorias: 165, porcion: "¾ taza cocido 150g" },
  { id: "pan_blanco", nombre: "Pan blanco", grupo: "cereales", calorias: 75, porcion: "1 rebanada 30g" },
  { id: "pan_integral", nombre: "Pan integral", grupo: "cereales", calorias: 70, porcion: "1 rebanada 30g" },
  { id: "pan_cortado", nombre: "Pan cortado (canilla)", grupo: "cereales", calorias: 110, porcion: "1 unidad 50g" },
  // Juicio clínico (pendiente de validación): 1 pan francés ≈ 80 g = 1 porción
  // de cereales (antes decía "1 unidad 35g / 50 kcal" y 1,5 porciones).
  { id: "pan_frances", nombre: "Pan francés (sobado)", grupo: "cereales", calorias: 140, porcion: "1 unidad 80g" },
  { id: "pan_sandwich", nombre: "Pan de sándwich", grupo: "cereales", calorias: 75, porcion: "1 rebanada 25g" },
  { id: "arepa", nombre: "Arepa de maíz", grupo: "cereales", calorias: 180, porcion: "1 arepa mediana 100g" },
  { id: "cachapa", nombre: "Cachapa", grupo: "cereales", calorias: 150, porcion: "1 unidad mediana 120g" },
  { id: "empanada", nombre: "Empanada", grupo: "cereales", calorias: 180, porcion: "1 unidad mediana 80g" },
  { id: "hallaca", nombre: "Hallaca", grupo: "cereales", calorias: 200, porcion: "1 unidad 150g" },
  { id: "pasta", nombre: "Pasta (espagueti, macarrones)", grupo: "cereales", calorias: 195, porcion: "¾ taza cocida 150g" },
  { id: "avena", nombre: "Avena (en hojuelas secas)", grupo: "cereales", calorias: 150, porcion: "½ taza 40g" },
  { id: "cereal_caja", nombre: "Cereal de caja", grupo: "cereales", calorias: 100, porcion: "1 taza 30g" },
  { id: "cotufas", nombre: "Cotufas", grupo: "cereales", calorias: 50, porcion: "3 tazas 20g" },
  { id: "galletas_maria", nombre: "Galletas María", grupo: "cereales", calorias: 70, porcion: "4 unidades 28g" },
  { id: "galletas_club_social", nombre: "Galletas Club Social", grupo: "cereales", calorias: 60, porcion: "1 paquete 25g" },
  { id: "masa_pastelitos", nombre: "Masa fácil para pastelitos", grupo: "cereales", calorias: 100, porcion: "1 lámina 45g" },
  { id: "harina_maiz", nombre: "Harina de maíz", grupo: "cereales", calorias: 120, porcion: "4 cdas 40g" },
  { id: "harina_trigo", nombre: "Harina de trigo", grupo: "cereales", calorias: 110, porcion: "4 cdas 40g" },
  { id: "casabe", nombre: "Casabe", grupo: "cereales", calorias: 60, porcion: "1 rueda mediana 30g" },
  { id: "galletas_saladas", nombre: "Galletas soda", grupo: "cereales", calorias: 60, porcion: "1 paquete 25g" },
  { id: "galletas_dulces", nombre: "Galletas dulces", grupo: "cereales", calorias: 70, porcion: "2 unidades 20g" },
  { id: "funchi", nombre: "Funchi", grupo: "cereales", calorias: 130, porcion: "¾ taza 150g" },
  { id: "cebada", nombre: "Cebada", grupo: "cereales", calorias: 100, porcion: "¾ taza cocida 150g" },
  { id: "papa", nombre: "Papa", grupo: "cereales", calorias: 80, porcion: "1 unidad mediana cocida 150g" },
  { id: "quinoa_cereales", nombre: "Quinua (cocida)", grupo: "cereales", calorias: 110, porcion: "1 taza 150g" },
  { id: "batata", nombre: "Batata", grupo: "cereales", calorias: 90, porcion: "½ unidad cocida 100g" },
  { id: "ocumo", nombre: "Ocumo", grupo: "cereales", calorias: 60, porcion: "½ taza cocido 100g" },
  { id: "arracacha", nombre: "Arracacha", grupo: "cereales", calorias: 50, porcion: "½ taza cocido 80g" },
  { id: "ñame", nombre: "Ñame", grupo: "cereales", calorias: 60, porcion: "½ taza cocido 80g" },
  { id: "yuca", nombre: "Yuca", grupo: "cereales", calorias: 70, porcion: "½ taza cocida 80g" },

  // ===== AZÚCARES Y DULCES =====
  { id: "azucar_blanca", nombre: "Azúcar blanca", grupo: "azucares", calorias: 20, porcion: "1 cucharadita 5g" },
  { id: "azucar_morena", nombre: "Azúcar morena", grupo: "azucares", calorias: 20, porcion: "1 cucharadita 5g" },
  { id: "miel", nombre: "Miel de abeja", grupo: "azucares", calorias: 30, porcion: "1 cucharadita 7g" },
  { id: "miel_palma", nombre: "Miel de palma", grupo: "azucares", calorias: 30, porcion: "1 cucharadita 7g" },
  { id: "papelon", nombre: "Papelón", grupo: "azucares", calorias: 95, porcion: "1 trozo pequeño 25g" },
  { id: "chocolate", nombre: "Chocolate", grupo: "azucares", calorias: 70, porcion: "1 porción 20g" },
  { id: "dulce_lechoza", nombre: "Dulce de lechosa", grupo: "azucares", calorias: 80, porcion: "1 porción 30g" },
  { id: "dulce_higos", nombre: "Dulce de higos", grupo: "azucares", calorias: 70, porcion: "1 porción 25g" },
  { id: "quesillo", nombre: "Quesillo", grupo: "azucares", calorias: 100, porcion: "1 porción 30g" },
  { id: "bienmesabe", nombre: "Bienmesabe", grupo: "azucares", calorias: 120, porcion: "1 porción 50g" },
  { id: "torta", nombre: "Torta", grupo: "azucares", calorias: 150, porcion: "1 porción 60g" },
  { id: "helado", nombre: "Helado", grupos: [{ grupo: "azucares", porciones: 1 }, { grupo: "lacteos", porciones: 0.5 }], calorias: 100, porcion: "1 bola 70g", cantidad: 1, medida: "bola" },
  { id: "mermelada", nombre: "Mermelada", grupo: "azucares", calorias: 40, porcion: "1 cda 20g" },
  { id: "refresco_polvo", nombre: "Refresco en polvo", grupo: "azucares", calorias: 20, porcion: "1 cda 5g" },
  { id: "gomitas", nombre: "Gomitas", grupo: "azucares", calorias: 30, porcion: "4 unidades 15g" },

  // ===== GRASAS Y ACEITES =====
  { id: "aceite_girasol", nombre: "Aceite de girasol", grupo: "grasas", calorias: 120, porcion: "1 cda 15ml" },
  { id: "aceite_oliva", nombre: "Aceite de oliva", grupo: "grasas", calorias: 120, porcion: "1 cda 15ml" },
  { id: "aceite_maiz", nombre: "Aceite de maíz", grupo: "grasas", calorias: 120, porcion: "1 cda 15ml" },
  { id: "aceite_coco", nombre: "Aceite de coco", grupo: "grasas", calorias: 120, porcion: "1 cda 15ml" },
  { id: "mayonesa", nombre: "Mayonesa", grupo: "grasas", calorias: 135, porcion: "1½ cdas 20g" },
  { id: "margarina", nombre: "Margarina", grupo: "grasas", calorias: 170, porcion: "1½ cdas 24g" },
  { id: "manteca_cerdo", nombre: "Manteca de cerdo", grupo: "grasas", calorias: 100, porcion: "1 cda 12g" },
  { id: "aguacate", nombre: "Aguacate", grupo: "lipidos", calorias: 160, porcion: "½ unidad pequeña 90g" },
  // Juicio clínico (S3.1, pendiente de validación): las aceitunas son un
  // alimento rico en lípidos (grupo 8), no un aceite (grupo 9).
  { id: "aceitunas", nombre: "Aceitunas", grupo: "lipidos", calorias: 30, porcion: "5 unidades 20g" },
  { id: "crema_leche", nombre: "Crema de leche", grupo: "grasas", calorias: 100, porcion: "¼ taza 60ml" },
  { id: "mantequilla_mani", nombre: "Mantequilla de maní", grupo: "lipidos", calorias: 190, porcion: "2 cdas 32g" },
  { id: "maní", nombre: "Maní", grupo: "lipidos", calorias: 140, porcion: "¼ taza 25g" },
  { id: "nueces", nombre: "Nueces", grupo: "lipidos", calorias: 130, porcion: "7 mitades 25g" },
  { id: "almendras", nombre: "Almendras", grupo: "lipidos", calorias: 140, porcion: "20 unidades 25g" },
  { id: "semillas_girasol", nombre: "Semillas de girasol", grupo: "lipidos", calorias: 130, porcion: "2 cdas 25g" },
  { id: "semillas_ajonjoli", nombre: "Semillas de ajonjolí", grupo: "lipidos", calorias: 130, porcion: "2½ cdas 25g" },
  { id: "chía", nombre: "Chía", grupo: "lipidos", calorias: 120, porcion: "2 cdas 25g" },
  { id: "linaza", nombre: "Linaza", grupo: "lipidos", calorias: 120, porcion: "2 cdas 25g" },

  // ===== BEBIDAS =====
  { id: "agua", nombre: "Agua", grupo: "bebidas", calorias: 0, porcion: "1 vaso 250ml" },
  { id: "refresco_cola", nombre: "Refresco de cola", grupo: "bebidas", calorias: 100, porcion: "¼ botella 500ml (125ml)" },
  { id: "jugo_natural", nombre: "Jugo natural", grupo: "bebidas", calorias: 60, porcion: "1 vaso 200ml" },
  { id: "jugo_pack", nombre: "Jugo empacado", grupo: "bebidas", calorias: 80, porcion: "1 vaso 200ml" },
  { id: "cafe", nombre: "Café", grupo: "bebidas", calorias: 5, porcion: "1 taza 200ml" },
  { id: "te", nombre: "Té", grupo: "bebidas", calorias: 5, porcion: "1 taza 200ml" },
  { id: "mate", nombre: "Mate", grupo: "bebidas", calorias: 5, porcion: "1 taza 200ml" },
  { id: "chicha", nombre: "Chicha", grupo: "bebidas", calorias: 120, porcion: "1 vaso 200ml" },
  { id: "cerveza", nombre: "Cerveza", grupo: "bebidas", calorias: 100, porcion: "1 lata 330ml" },
  { id: "vino", nombre: "Vino", grupo: "bebidas", calorias: 80, porcion: "1 copa 150ml" },
  { id: "ron", nombre: "Ron", grupo: "bebidas", calorias: 100, porcion: "1 dosificador 45ml" },
  { id: "bebida_energetica", nombre: "Bebida energética", grupo: "bebidas", calorias: 80, porcion: "½ lata 250ml" },
  { id: "malta", nombre: "Malta", grupo: "bebidas", calorias: 90, porcion: "1 lata 330ml" },
  { id: "papelon_con_limon", nombre: "Papelón con limón", grupo: "bebidas", calorias: 100, porcion: "1 vaso 250ml" },
];

// ── Alimentos editables (persistidos en `alimentos.json` en escritorio) ──────

const STORAGE_KEY_ALIMENTOS = "alimentos";

/** Momento por defecto según el grupo del alimento. */
const MOMENTO_POR_GRUPO: Record<GrupoAlimento, MomentoAlimento> = {
  lacteos: "desayuno",
  proteinas_animales: "almuerzo",
  proteinas_vegetales: "almuerzo",
  frutas: "merienda",
  verduras: "almuerzo",
  cereales: "desayuno",
  azucares: "merienda",
  lipidos: "merienda",
  grasas: "almuerzo",
  bebidas: "desayuno",
};

/** Excepciones puntuales por alimento (prevalecen sobre el grupo). */
const MOMENTO_ESPECIFICO: Record<string, MomentoAlimento> = {
  arroz_blanco: "almuerzo",
  pasta: "almuerzo",
  yuca: "almuerzo",
  papa: "almuerzo",
  batata: "almuerzo",
  ocumo: "almuerzo",
  arracacha: "almuerzo",
  platano: "almuerzo",
  casabe: "almuerzo",
  funchi: "almuerzo",
  arepa: "desayuno",
  cachapa: "desayuno",
  empanada: "merienda",
  hallaca: "cena",
  torta: "merienda",
  galletas_club_social: "merienda",
  galletas_dulces: "merienda",
  galletas_maria: "desayuno",
  galletas_saladas: "merienda",
  helado: "merienda",
  gomitas: "merienda",
  chocolate: "merienda",
  cotufas: "merienda",
  bienmesabe: "merienda",
  dulce_higos: "merienda",
  dulce_lechoza: "merienda",
  quesillo: "merienda",
  jugo_natural: "merienda",
  jugo_pack: "merienda",
  refresco_cola: "merienda",
  refresco_polvo: "merienda",
  bebida_energetica: "merienda",
  malta: "merienda",
  chicha: "merienda",
  cerveza: "cena",
  vino: "cena",
  ron: "cena",
  cidra: "cena",
  papelon: "merienda",
  papelon_con_limon: "merienda",
  huevo: "desayuno",
  jamon: "almuerzo",
  mortadela: "merienda",
  salchicha: "almuerzo",
  morcilla: "almuerzo",
  mantequilla: "desayuno",
  margarina: "desayuno",
  mermelada: "desayuno",
  miel: "desayuno",
  miel_palma: "desayuno",
  azucar_blanca: "merienda",
  azucar_morena: "merienda",
  whey_protein: "merienda",
  aceite_oliva: "almuerzo",
  aceite_girasol: "almuerzo",
  aceite_maiz: "almuerzo",
  aceite_coco: "almuerzo",
  mayonesa: "almuerzo",
  manteca_cerdo: "almuerzo",
  aguacate: "desayuno",
  aceitunas: "merienda",
  almendras: "merienda",
  nueces: "merienda",
  merey: "merienda",
  semillas_ajonjoli: "merienda",
  semillas_girasol: "merienda",
  linaza: "merienda",
  mantequilla_mani: "merienda",
  coco: "merienda",
  agua: "todo",
  leche_soya: "desayuno",
  cafe: "desayuno",
  te: "desayuno",
  mate: "desayuno",
  // Cena: pescados/mariscos, vegetales y preparaciones ligeras.
  pescado_blanco: "cena",
  pescado_azul: "cena",
  robalo: "cena",
  merluza: "cena",
  camarones: "cena",
  calamares: "cena",
  almejas: "cena",
  mejillones: "cena",
  pulpo: "cena",
  espinaca: "cena",
  acelga: "cena",
  lechuga: "cena",
  repollo: "cena",
  rucula: "cena",
  pepino: "cena",
  calabacin: "cena",
  berenjena: "cena",
  coliflor: "cena",
  esparragos: "cena",
  arroz_integral: "cena",
  quinoa_cereales: "cena",
  tofu: "cena",
  soya: "cena",
};

/** Momento asignado a un alimento (respeta el ya definido). */
export function momentoPorDefecto(alimento: Alimento): MomentoAlimento {
  // El agua (y similares) aplican a cualquier momento del día.
  if (alimento.id === "agua") return "todo";
  // Las asignaciones curadas mandan sobre valores antiguos guardados.
  if (MOMENTO_ESPECIFICO[alimento.id]) return MOMENTO_ESPECIFICO[alimento.id];
  const principal = grupoPrincipal(alimento);
  return (
    alimento.momento ||
    (principal ? MOMENTO_POR_GRUPO[principal] : undefined) ||
    "almuerzo"
  );
}

/** Lista vigente de alimentos. Se reasigna al cargar/guardar. */
export let ALIMENTOS: Alimento[] = ALIMENTOS_BASE.map((a) => {
  const base = { ...a };
  if (!base.grupos && base.grupo) {
    base.grupos = [{ grupo: base.grupo, porciones: 1 }];
  }
  return { ...base, momento: momentoPorDefecto(base) };
});

/** Carga la lista guardada en localStorage (si existe). */
export function cargarAlimentos(): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ALIMENTOS);
    if (!raw) return;
    const lista = JSON.parse(raw);
    if (Array.isArray(lista)) {
      ALIMENTOS = lista
        .filter((a: any) => a && typeof a === "object" && a.nombre)
        .map((a: any) => {
          // Migrar alimentos con un solo grupo legacy al nuevo modelo.
          if (!a.grupos && a.grupo) {
            a.grupos = [{ grupo: a.grupo, porciones: 1 }];
          }
          return { ...a, momento: momentoPorDefecto(a) };
        });
    }
  } catch {
    /* conservar lista base */
  }
}

function guardarAlimentos(lista: Alimento[]): void {
  ALIMENTOS = lista;
  try {
    localStorage.setItem(STORAGE_KEY_ALIMENTOS, JSON.stringify(lista));
  } catch {
    /* localStorage lleno: la lista queda en memoria */
  }
}

export function generarIdAlimento(nombre: string): string {
  const base = (nombre || "alimento")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${base || "alimento"}_${Date.now().toString(36)}`;
}

export function agregarAlimento(alimento: Alimento): void {
  guardarAlimentos([...ALIMENTOS, alimento]);
}

export function actualizarAlimento(
  id: string,
  cambios: Partial<Omit<Alimento, "id">>,
): void {
  guardarAlimentos(
    ALIMENTOS.map((a) => (a.id === id ? { ...a, ...cambios } : a)),
  );
}

export function eliminarAlimento(id: string): void {
  guardarAlimentos(ALIMENTOS.filter((a) => a.id !== id));
}

export function reemplazarAlimentos(lista: Alimento[]): void {
  guardarAlimentos(lista);
}

export function restaurarAlimentosBase(): void {
  guardarAlimentos(
    ALIMENTOS_BASE.map((a) => {
      const base = { ...a };
      if (!base.grupos && base.grupo) {
        base.grupos = [{ grupo: base.grupo, porciones: 1 }];
      }
      return { ...base, momento: momentoPorDefecto(base) };
    }),
  );
}

const FRACCIONES: Record<string, number> = {
  "½": 0.5,
  "¼": 0.25,
  "¾": 0.75,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
};

/** Separa una porción tipo "1 taza 200ml" en cantidad y medida. */
export function parsearPorcion(porcion?: string): {
  cantidad: number;
  medida: string;
} {
  const texto = (porcion || "").trim();
  if (!texto) return { cantidad: 0, medida: "" };
  const m = texto.match(/^([0-9.,]+)?\s*([½¼¾⅓⅔])?\s*(.*)$/);
  if (!m) return { cantidad: 0, medida: texto };
  const entero = m[1] ? parseFloat(m[1].replace(",", ".")) : 0;
  const fraccion = m[2] ? FRACCIONES[m[2]] || 0 : 0;
  const cantidad = entero + fraccion;
  const medida = (m[3] || "").trim();
  if (!Number.isFinite(cantidad) || (!entero && !fraccion && !medida)) {
    return { cantidad: 0, medida: texto };
  }
  return { cantidad, medida };
}

/** Compone la porción para guardar en el campo heredado. */
export function componerPorcion(cantidad?: number, medida?: string): string {
  const cant = Number(cantidad) || 0;
  const med = (medida || "").trim();
  if (!cant && !med) return "";
  const cantTxt = Number.isInteger(cant)
    ? String(cant)
    : String(cant).replace(".", ",");
  return `${cantTxt} ${med}`.trim();
}

export const alimentosPorGrupo = (grupo: GrupoAlimento): Alimento[] =>
  ALIMENTOS.filter((a) => perteneceAGrupo(a, grupo));

export const frutasPorSubgrupo = (subgrupo: string): Alimento[] =>
  ALIMENTOS.filter(
    (a) => perteneceAGrupo(a, "frutas") && a.subgrupo === subgrupo
  );

// Busca un alimento de forma flexible: primero coincidencia exacta,
// luego el que empiece con el texto y finalmente el que lo contenga.
export const buscarAlimento = (texto: string): Alimento | undefined => {
  const t = (texto ?? "").trim().toLowerCase();
  if (!t) return undefined;
  return (
    ALIMENTOS.find((a) => a.nombre.toLowerCase() === t) ||
    ALIMENTOS.find((a) => a.nombre.toLowerCase().startsWith(t)) ||
    ALIMENTOS.find((a) => a.nombre.toLowerCase().includes(t))
  );
};

// Versión estricta, para ASIGNAR automáticamente alimento/grupo: sólo
// coincidencia exacta o prefijo de 3+ caracteres. Evita que texto libre
// (p. ej. "pizza con queso") quede clasificado a ciegas por coincidencia
// parcial (p. ej. "Piña") y el resumen muestre grupos nunca registrados.
export const buscarAlimentoSeguro = (texto: string): Alimento | undefined => {
  const t = (texto ?? "").trim().toLowerCase();
  if (t.length < 3) return undefined;
  const exacto = ALIMENTOS.find((a) => a.nombre.toLowerCase() === t);
  if (exacto) return exacto;
  return ALIMENTOS.find((a) => a.nombre.toLowerCase().startsWith(t));
};
