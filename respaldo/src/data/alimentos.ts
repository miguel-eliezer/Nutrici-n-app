export type GrupoAlimento =
  | "lacteos"
  | "proteinas_animales"
  | "proteinas_vegetales"
  | "frutas"
  | "verduras"
  | "cereales"
  | "azucares"
  | "grasas"
  | "bebidas";

export type SubgrupoFruta =
  | "tropicales"
  | "citricas"
  | "templadas"
  | "otras";

export interface Alimento {
  id: string;
  nombre: string;
  grupo: GrupoAlimento;
  subgrupo?: string;
}

export const GRUPOS: Record<GrupoAlimento, string> = {
  lacteos: "Lácteos y derivados",
  proteinas_animales: "Carnes, pescados y huevos",
  proteinas_vegetales: "Legumbres y semillas",
  frutas: "Frutas",
  verduras: "Verduras y hortalizas",
  cereales: "Cereales, tubérculos y derivados",
  azucares: "Azúcares y dulces",
  grasas: "Grasas y aceites",
  bebidas: "Bebidas",
};

export const SUBGRUPOS_FRUTA: Record<SubgrupoFruta, string> = {
  tropicales: "Tropicales",
  citricas: "Cítricas",
  templadas: "Templadas",
  otras: "Otras",
};

export const ALIMENTOS: Alimento[] = [
  // ===== LÁCTEOS Y DERIVADOS =====
  { id: "leche_entera", nombre: "Leche entera", grupo: "lacteos" },
  { id: "leche_descremada", nombre: "Leche descremada", grupo: "lacteos" },
  { id: "queso_blanco", nombre: "Queso blanco (Llanero)", grupo: "lacteos" },
  { id: "queso_paisa", nombre: "Queso paisa", grupo: "lacteos" },
  { id: "queso_amarillo", nombre: "Queso amarillo", grupo: "lacteos" },
  { id: "queso_crema", nombre: "Queso crema", grupo: "lacteos" },
  { id: "queso_guayanes", nombre: "Queso guayanés", grupo: "lacteos" },
  { id: "yogurt_natural", nombre: "Yogurt natural", grupo: "lacteos" },
  { id: "yogurt_frutas", nombre: "Yogurt de frutas", grupo: "lacteos" },
  { id: "suero_costenio", nombre: "Suero costeño", grupo: "lacteos" },
  { id: "mantequilla", nombre: "Mantequilla", grupo: "lacteos" },
  { id: "natilla", nombre: "Natilla", grupo: "lacteos" },
  { id: "requeson", nombre: "Requesón", grupo: "lacteos" },

  // ===== PROTEÍNAS ANIMALES =====
  { id: "carne_res", nombre: "Carne de res", grupo: "proteinas_animales" },
  { id: "carne_pollo", nombre: "Pollo", grupo: "proteinas_animales" },
  { id: "carne_cerdo", nombre: "Cerdo", grupo: "proteinas_animales" },
  { id: "chuleta_ahumada", nombre: "Chuleta ahumada", grupo: "proteinas_animales" },
  { id: "pabellon_carne", nombre: "Carne molida (pabellón)", grupo: "proteinas_animales" },
  { id: "pescado_blanco", nombre: "Pescado blanco (corvina, pargo)", grupo: "proteinas_animales" },
  { id: "pescado_azul", nombre: "Pescado azul (sardina, atún)", grupo: "proteinas_animales" },
  { id: "cachama", nombre: "Cachama", grupo: "proteinas_animales" },
  { id: "curbinata", nombre: "Curbinata", grupo: "proteinas_animales" },
  { id: "camarones", nombre: "Camarones", grupo: "proteinas_animales" },
  { id: "mejillones", nombre: "Mejillones", grupo: "proteinas_animales" },
  { id: "calamares", nombre: "Calamares", grupo: "proteinas_animales" },
  { id: "pulpo", nombre: "Pulpo", grupo: "proteinas_animales" },
  { id: "huevo", nombre: "Huevos", grupo: "proteinas_animales" },
  { id: "jamon", nombre: "Jamón", grupo: "proteinas_animales" },
  { id: "mortadela", nombre: "Mortadela", grupo: "proteinas_animales" },
  { id: "salchicha", nombre: "Salchicha", grupo: "proteinas_animales" },
  { id: "vísceras_hígado", nombre: "Hígado de res", grupo: "proteinas_animales" },
  { id: "riñonada", nombre: "Riñonada", grupo: "proteinas_animales" },

  // ===== PROTEÍNAS VEGETALES =====
  { id: "caraotas_negras", nombre: "Caraotas negras", grupo: "proteinas_vegetales" },
  { id: "caraotas_blancas", nombre: "Caraotas blancas", grupo: "proteinas_vegetales" },
  { id: "caraotas_rojas", nombre: "Caraotas rojas", grupo: "proteinas_vegetales" },
  { id: "lentejas", nombre: "Lentejas", grupo: "proteinas_vegetales" },
  { id: "garbanzos", nombre: "Garbanzos", grupo: "proteinas_vegetales" },
  { id: "frijoles", nombre: "Frijoles", grupo: "proteinas_vegetales" },
  { id: "arvejas", nombre: "Arvejas", grupo: "proteinas_vegetales" },
  { id: "quinoa", nombre: "Quinoa", grupo: "proteinas_vegetales" },
  { id: "soya", nombre: "Soya", grupo: "proteinas_vegetales" },
  { id: "tofu", nombre: "Tofu", grupo: "proteinas_vegetales" },
  { id: "maní", nombre: "Maní", grupo: "proteinas_vegetales" },
  { id: "nueces", nombre: "Nueces", grupo: "proteinas_vegetales" },
  { id: "almendras", nombre: "Almendras", grupo: "proteinas_vegetales" },
  { id: "semillas_girasol", nombre: "Semillas de girasol", grupo: "proteinas_vegetales" },
  { id: "semillas_ajonjoli", nombre: "Semillas de ajonjolí", grupo: "proteinas_vegetales" },
  { id: "chía", nombre: "Chía", grupo: "proteinas_vegetales" },
  { id: "linaza", nombre: "Linaza", grupo: "proteinas_vegetales" },

  // ===== FRUTAS =====
  // Tropicales
  { id: "platano", nombre: "Plátano", grupo: "frutas", subgrupo: "tropicales" },
  { id: "cambur", nombre: "Cambur (banano)", grupo: "frutas", subgrupo: "tropicales" },
  { id: "mango", nombre: "Mango", grupo: "frutas", subgrupo: "tropicales" },
  { id: "papaya", nombre: "Papaya", grupo: "frutas", subgrupo: "tropicales" },
  { id: "piña", nombre: "Piña", grupo: "frutas", subgrupo: "tropicales" },
  { id: "patilla", nombre: "Patilla (sandía)", grupo: "frutas", subgrupo: "tropicales" },
  { id: "melón", nombre: "Melón", grupo: "frutas", subgrupo: "tropicales" },
  { id: "lechosa", nombre: "Lechosa", grupo: "frutas", subgrupo: "tropicales" },
  { id: "guanábana", nombre: "Guanábana", grupo: "frutas", subgrupo: "tropicales" },
  { id: "mamón", nombre: "Mamón (rambutan)", grupo: "frutas", subgrupo: "tropicales" },
  { id: "níspero", nombre: "Níspero", grupo: "frutas", subgrupo: "tropicales" },
  { id: "tamarindo", nombre: "Tamarindo", grupo: "frutas", subgrupo: "tropicales" },
  { id: "merey", nombre: "Merey (marañón)", grupo: "frutas", subgrupo: "tropicales" },
  { id: "guayaba", nombre: "Guayaba", grupo: "frutas", subgrupo: "tropicales" },
  // Cítricas
  { id: "naranja", nombre: "Naranja", grupo: "frutas", subgrupo: "citricas" },
  { id: "mandarina", nombre: "Mandarina", grupo: "frutas", subgrupo: "citricas" },
  { id: "limón", nombre: "Limón", grupo: "frutas", subgrupo: "citricas" },
  { id: "lima", nombre: "Lima", grupo: "frutas", subgrupo: "citricas" },
  { id: "toronja", nombre: "Toronja (pomelo)", grupo: "frutas", subgrupo: "citricas" },
  { id: "cidra", nombre: "Cidra", grupo: "frutas", subgrupo: "citricas" },
  // Templadas
  { id: "manzana", nombre: "Manzana", grupo: "frutas", subgrupo: "templadas" },
  { id: "pera", nombre: "Pera", grupo: "frutas", subgrupo: "templadas" },
  { id: "durazno", nombre: "Durazno", grupo: "frutas", subgrupo: "templadas" },
  { id: "ciruela", nombre: "Ciruela", grupo: "frutas", subgrupo: "templadas" },
  { id: "uva", nombre: "Uva", grupo: "frutas", subgrupo: "templadas" },
  { id: "fresa", nombre: "Fresa", grupo: "frutas", subgrupo: "templadas" },
  { id: "kiwi", nombre: "Kiwi", grupo: "frutas", subgrupo: "templadas" },
  // Otras
  { id: "coco", nombre: "Coco", grupo: "frutas", subgrupo: "otras" },
  { id: "dátil", nombre: "Dátil", grupo: "frutas", subgrupo: "otras" },
  { id: "higo", nombre: "Higo", grupo: "frutas", subgrupo: "otras" },

  // ===== VERDURAS Y HORTALIZAS =====
  { id: "tomate", nombre: "Tomate", grupo: "verduras" },
  { id: "cebolla", nombre: "Cebolla", grupo: "verduras" },
  { id: "ajo", nombre: "Ajo", grupo: "verduras" },
  { id: "pimenton", nombre: "Pimentón", grupo: "verduras" },
  { id: "cebollin", nombre: "Cebollín", grupo: "verduras" },
  { id: "apio", nombre: "Apio", grupo: "verduras" },
  { id: "cilantro", nombre: "Cilantro", grupo: "verduras" },
  { id: "perejil", nombre: "Perejil", grupo: "verduras" },
  { id: "lechuga", nombre: "Lechuga", grupo: "verduras" },
  { id: "espinaca", nombre: "Espinaca", grupo: "verduras" },
  { id: "acelga", nombre: "Acelga", grupo: "verduras" },
  { id: "brócoli", nombre: "Brócoli", grupo: "verduras" },
  { id: "coliflor", nombre: "Coliflor", grupo: "verduras" },
  { id: "repollo", nombre: "Repollo", grupo: "verduras" },
  { id: "zanahoria", nombre: "Zanahoria", grupo: "verduras" },
  { id: "remolacha", nombre: "Remolacha", grupo: "verduras" },
  { id: "pepino", nombre: "Pepino", grupo: "verduras" },
  { id: "ayote", nombre: "Ayote (calabaza)", grupo: "verduras" },
  { id: "berenjena", nombre: "Berenjena", grupo: "verduras" },
  { id: "ocumo", nombre: "Ocumo", grupo: "verduras" },
  { id: "apio_españa", nombre: "Apio España (arracacha)", grupo: "verduras" },
  { id: "ñame", nombre: "Ñame", grupo: "verduras" },
  { id: "yuca", nombre: "Yuca", grupo: "verduras" },

  // ===== CEREALES, TUBÉRCULOS Y DERIVADOS =====
  { id: "arroz_blanco", nombre: "Arroz blanco", grupo: "cereales" },
  { id: "arroz_integral", nombre: "Arroz integral", grupo: "cereales" },
  { id: "pan_blanco", nombre: "Pan blanco", grupo: "cereales" },
  { id: "pan_integral", nombre: "Pan integral", grupo: "cereales" },
  { id: "pan_cortado", nombre: "Pan cortado (canilla)", grupo: "cereales" },
  { id: "arepa", nombre: "Arepa de maíz", grupo: "cereales" },
  { id: "cachapa", nombre: "Cachapa", grupo: "cereales" },
  { id: "empanada", nombre: "Empanada", grupo: "cereales" },
  { id: "hallaca", nombre: "Hallaca", grupo: "cereales" },
  { id: "pasta", nombre: "Pasta (espagueti, macarrones)", grupo: "cereales" },
  { id: "avena", nombre: "Avena", grupo: "cereales" },
  { id: "cereal_caja", nombre: "Cereal de caja", grupo: "cereales" },
  { id: "harina_maiz", nombre: "Harina de maíz precocida", grupo: "cereales" },
  { id: "harina_trigo", nombre: "Harina de trigo", grupo: "cereales" },
  { id: "tortilla", nombre: "Tortilla de maíz", grupo: "cereales" },
  { id: "galletas_saladas", nombre: "Galletas saladas", grupo: "cereales" },
  { id: "galletas_dulces", nombre: "Galletas dulces", grupo: "cereales" },
  { id: "polenta", nombre: "Polenta", grupo: "cereales" },
  { id: "cebada", nombre: "Cebada", grupo: "cereales" },
  { id: "papa", nombre: "Papa", grupo: "cereales" },
  { id: "batata", nombre: "Batata (camote)", grupo: "cereales" },

  // ===== AZÚCARES Y DULCES =====
  { id: "azucar_blanca", nombre: "Azúcar blanca", grupo: "azucares" },
  { id: "azucar_morena", nombre: "Azúcar morena", grupo: "azucares" },
  { id: "miel", nombre: "Miel de abeja", grupo: "azucares" },
  { id: "papelon", nombre: "Papelón (panela)", grupo: "azucares" },
  { id: "chocolate", nombre: "Chocolate", grupo: "azucares" },
  { id: "dulce_lechoza", nombre: "Dulce de lechosa", grupo: "azucares" },
  { id: "dulce_higos", nombre: "Dulce de higos", grupo: "azucares" },
  { id: "majarete", nombre: "Majarete", grupo: "azucares" },
  { id: "quesillo", nombre: "Quesillo", grupo: "azucares" },
  { id: "bienmesabe", nombre: "Bienmesabe", grupo: "azucares" },
  { id: "torta", nombre: "Torta / Keke", grupo: "azucares" },
  { id: "helado", nombre: "Helado", grupo: "azucares" },
  { id: "mermelada", nombre: "Mermelada", grupo: "azucares" },
  { id: "refresco_polvo", nombre: "Refresco en polvo", grupo: "azucares" },
  { id: "gomitas", nombre: "Gomitas / Caramelos", grupo: "azucares" },

  // ===== GRASAS Y ACEITES =====
  { id: "aceite_girasol", nombre: "Aceite de girasol", grupo: "grasas" },
  { id: "aceite_oliva", nombre: "Aceite de oliva", grupo: "grasas" },
  { id: "aceite_maiz", nombre: "Aceite de maíz", grupo: "grasas" },
  { id: "aceite_coco", nombre: "Aceite de coco", grupo: "grasas" },
  { id: "mayonesa", nombre: "Mayonesa", grupo: "grasas" },
  { id: "margarina", nombre: "Margarina", grupo: "grasas" },
  { id: "manteca_cerdo", nombre: "Manteca de cerdo", grupo: "grasas" },
  { id: "aguacate", nombre: "Aguacate", grupo: "grasas" },
  { id: "aceitunas", nombre: "Aceitunas", grupo: "grasas" },
  { id: "crema_leche", nombre: "Crema de leche", grupo: "grasas" },

  // ===== BEBIDAS =====
  { id: "agua", nombre: "Agua", grupo: "bebidas" },
  { id: "refresco_cola", nombre: "Refresco de cola", grupo: "bebidas" },
  { id: "refresco_naranja", nombre: "Refresco de naranja", grupo: "bebidas" },
  { id: "jugo_natural", nombre: "Jugo natural", grupo: "bebidas" },
  { id: "jugo_pack", nombre: "Jugo empacado", grupo: "bebidas" },
  { id: "cafe", nombre: "Café", grupo: "bebidas" },
  { id: "te", nombre: "Té", grupo: "bebidas" },
  { id: "mate", nombre: "Mate", grupo: "bebidas" },
  { id: "chicha", nombre: "Chicha", grupo: "bebidas" },
  { id: "cerveza", nombre: "Cerveza", grupo: "bebidas" },
  { id: "vino", nombre: "Vino", grupo: "bebidas" },
  { id: "ron", nombre: "Ron", grupo: "bebidas" },
  { id: "bebida_energetica", nombre: "Bebida energética", grupo: "bebidas" },
  { id: "malta", nombre: "Malta", grupo: "bebidas" },
  { id: "papelon_con_limon", nombre: "Papelón con limón", grupo: "bebidas" },
];

export const alimentosPorGrupo = (grupo: GrupoAlimento): Alimento[] =>
  ALIMENTOS.filter((a) => a.grupo === grupo);

export const frutasPorSubgrupo = (subgrupo: string): Alimento[] =>
  ALIMENTOS.filter((a) => a.grupo === "frutas" && a.subgrupo === subgrupo);
