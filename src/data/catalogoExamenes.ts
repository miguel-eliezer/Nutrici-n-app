/**
 * Catálogo de perfiles y parámetros bioquímicos.
 *
 * Fuente: `Catalogo_perfiles_y_parametros_bioquimicos.xlsx` (hojas «Perfiles» y
 * «Catalogo_parametros») + especificación funcional del documento
 * `Instrucciones_programacion_registro_examenes.docx`.
 *
 * Reglas del archivo fuente que este módulo respeta:
 *  - El programa DEBE leer el catálogo y generar la ficha según el perfil
 *    seleccionado; no crear un formulario distinto por cada perfil.
 *  - Los intervalos son orientativos para adultos: deben validarse según
 *    laboratorio, método, edad, sexo, embarazo y población.
 *  - Un parámetro sin resultado permanece vacío (nunca se infiere valor).
 *  - La clasificación automática solo se aplica cuando existe un rango o
 *    criterio simple válido; la interpretación clínica siempre es editable.
 *  - Los IDs deben mantenerse estables para no perder registros históricos.
 *
 * ⚠️ Plantilla funcional inicial, NO es una base validada para diagnóstico
 * automático. Requiere revisión clínica antes de producción.
 */

export interface ParametroCatalogo {
  /** ID estable tomado del XLSX (puede repetirse entre perfiles). */
  clave: string;
  parametro: string;
  tipoDato: string;
  unidad: string;
  /** Referencia orientativa para adultos / criterio clínico. */
  referencia: string;
  /** Regla de interpretación indicada en el catálogo. */
  regla: string;
  notas?: string;
}

export interface PerfilCatalogo {
  id: string;
  nombre: string;
  categoria: string;
  descripcion: string;
  parametros: ParametroCatalogo[];
}

const p = (
  clave: string,
  parametro: string,
  tipoDato: string,
  unidad: string,
  referencia: string,
  regla: string,
  notas?: string,
): ParametroCatalogo => ({ clave, parametro, tipoDato, unidad, referencia, regla, notas });

const f = (
  id: string,
  nombre: string,
  categoria: string,
  descripcion: string,
  parametros: ParametroCatalogo[],
): PerfilCatalogo => ({ id, nombre, categoria, descripcion, parametros });

export const PERFILES_EXAMENES: PerfilCatalogo[] = [
  f("HEM", "Hematología completa", "Hematología",
    "Incluye hemograma, índices eritrocitarios, plaquetas y diferencial leucocitario.", [
    p("leucocitos_totales", "Leucocitos totales", "Numérico", "10³/µL", "4,0-10,0", "Comparar con intervalo del laboratorio"),
    p("hematíes", "Hematíes", "Numérico", "106/µL", "Mujer: 4,0-5,2; hombre: 4,5-5,9", "Comparar según sexo y laboratorio"),
    p("hemoglobina", "Hemoglobina", "Numérico", "g/dL", "Mujer: 12-15; hombre: 13-17", "Comparar según sexo, edad y contexto"),
    p("hematocrito", "Hematocrito", "Numérico", "%", "Mujer: 36-47; hombre: 40-52", "Comparar según sexo y laboratorio"),
    p("vcm", "VCM", "Numérico", "fL", "80-100", "Microcítico / normocítico / macrocítico solo con umbrales configurados"),
    p("hcm", "HCM", "Numérico", "pg", "27-33 aprox.", "Comparar con intervalo del laboratorio"),
    p("chcm", "CHCM", "Numérico", "g/dL", "30-35 aprox.", "Comparar con intervalo del laboratorio"),
    p("rdw_/_ade", "RDW / ADE", "Numérico", "%", "11,5-14,5 aprox.", "Comparar con intervalo del laboratorio"),
    p("plaquetas", "Plaquetas", "Numérico", "10³/µL", "150-400", "Comparar con intervalo del laboratorio"),
    p("volumen_plaquetario_", "Volumen plaquetario medio (VPM)", "Numérico", "fL", "7,5-11,5 aprox.", "Comparar con intervalo del laboratorio"),
    p("pdw", "PDW", "Numérico", "fL o %", "Según método", "Sin clasificación universal"),
    p("pct_plaquetario", "PCT plaquetario", "Numérico", "%", "Según método", "Sin clasificación universal"),
    p("neutrófilos_%", "Neutrófilos %", "Numérico", "%", "46-78 aprox.", "Comparar con intervalo del laboratorio"),
    p("neutrófilos_absoluto", "Neutrófilos absolutos", "Numérico", "10³/µL", "Según laboratorio; aprox. 1,5-7,5", "Comparar con intervalo del laboratorio"),
    p("linfocitos_%", "Linfocitos %", "Numérico", "%", "18-52 aprox.", "Comparar con intervalo del laboratorio"),
    p("linfocitos_absolutos", "Linfocitos absolutos", "Numérico", "10³/µL", "Según laboratorio; aprox. 1,0-4,0", "Comparar con intervalo del laboratorio"),
    p("monocitos_%", "Monocitos %", "Numérico", "%", "3-10 aprox.", "Comparar con intervalo del laboratorio"),
    p("monocitos_absolutos", "Monocitos absolutos", "Numérico", "10³/µL", "Según laboratorio", "Comparar con intervalo del laboratorio"),
    p("eosinófilos_%", "Eosinófilos %", "Numérico", "%", "0-6 aprox.", "Comparar con intervalo del laboratorio"),
    p("eosinófilos_absoluto", "Eosinófilos absolutos", "Numérico", "10³/µL", "Según laboratorio", "Comparar con intervalo del laboratorio"),
    p("basófilos_%", "Basófilos %", "Numérico", "%", "0-3 aprox.", "Comparar con intervalo del laboratorio"),
    p("basófilos_absolutos", "Basófilos absolutos", "Numérico", "10³/µL", "Según laboratorio", "Comparar con intervalo del laboratorio"),
    p("reticulocitos", "Reticulocitos", "Numérico", "%", "0,5-2,5 aprox.", "Comparar con intervalo del laboratorio", "Opcional"),
    p("granulocitos_inmadur", "Granulocitos inmaduros", "Numérico", "% o 10³/µL", "Según método", "Comparar con intervalo del laboratorio", "Opcional"),
  ]),

  f("REN", "Perfil renal / función renal", "Función renal",
    "Incluye marcadores séricos y urinarios para valoración renal.", [
    p("urea", "Urea", "Numérico", "mg/dL", "15-40 aprox.", "Comparar con intervalo del laboratorio"),
    p("nitrógeno_ureico_(bu", "Nitrógeno ureico (BUN)", "Numérico", "mg/dL", "8-21 aprox.", "Comparar con intervalo del laboratorio"),
    p("creatinina_sérica", "Creatinina sérica", "Numérico", "mg/dL", "Aprox. 0,6-1,3; depende de edad, sexo y masa muscular", "No interpretar aislada; revisar TFGe y contexto"),
    p("tfge_/_egfr", "TFGe / eGFR", "Numérico", "mL/min/1,73 m²", "=90 habitual; interpretar por categorías KDIGO", "Registrar ecuación usada y categoría si procede"),
    p("ácido_úrico", "Ácido úrico", "Numérico", "mg/dL", "Mujer: 2,4-6,0; hombre: 3,4-7,0 aprox.", "Comparar según laboratorio"),
    p("relación_albúmina/cr", "Relación albúmina/creatinina urinaria (ACR)", "Numérico", "mg/g", "A1 <30; A2 30-300; A3 >300", "Clasificar por categorías KDIGO; confirmar persistencia"),
    p("relación_proteína/cr", "Relación proteína/creatinina urinaria (PCR)", "Numérico", "mg/g", "Según laboratorio", "Comparar con método y rango local"),
    p("proteinuria_24_horas", "Proteinuria 24 horas", "Numérico", "mg/24 h", "<150 aprox.", "Considerar recolección y contexto"),
    p("cistatina_c", "Cistatina C", "Numérico", "mg/L", "Según método y laboratorio", "Registrar ecuación si se calcula TFGe", "Opcional"),
    p("clearance_de_creatin", "Clearance de creatinina", "Numérico", "mL/min", "Depende de edad, sexo y superficie corporal", "Registrar método y superficie corporal", "Opcional"),
  ]),

  f("GLU", "Perfil metabólico / glucémico", "Metabolismo de carbohidratos",
    "Incluye glucosa, HbA1c, insulina y pruebas relacionadas.", [
    p("glucosa_en_ayunas", "Glucosa en ayunas", "Numérico", "mg/dL", "Normal <100; prediabetes 100-125; diabetes =126", "Criterio diagnóstico clínico; confirmar según guía si aplica", "Ayuno requerido; diferenciar referencia vs criterio diagnóstico"),
    p("glucosa_al_azar", "Glucosa al azar", "Numérico", "mg/dL", "=200 con síntomas clásicos puede cumplir criterio diagnóstico", "No usar como rango de referencia universal", "Registrar síntomas/contexto"),
    p("glucosa_2_h_poscarga", "Glucosa 2 h poscarga 75 g (PTGO)", "Numérico", "mg/dL", "Normal <140; prediabetes 140-199; diabetes =200", "Criterio diagnóstico; registrar protocolo"),
    p("hemoglobina_glicosil", "Hemoglobina glicosilada (HbA1c)", "Numérico", "%", "Normal <5,7; prediabetes 5,7-6,4; diabetes =6,5", "Criterio diagnóstico; considerar condiciones que alteran HbA1c"),
    p("insulina_basal", "Insulina basal", "Numérico", "µUI/mL", "No universal; depende del ensayo", "Usar rango del laboratorio; registrar ayuno"),
    p("péptido_c", "Péptido C", "Numérico", "ng/mL", "No universal; depende de ayuno, estímulo y ensayo", "Interpretar con glucosa simultánea y contexto"),
    p("homa-ir_(calculado)", "HOMA-IR (calculado)", "Calculado", "Índice", "Sin punto de corte universal", "Configurar fórmula y criterio local; no diagnóstico aislado", "Fórmula según unidades: glucosa mg/dL × insulina / 405; mmol/L × insulina / 22,5"),
    p("fructosamina", "Fructosamina", "Numérico", "µmol/L", "205-285 aprox.; método dependiente", "Interpretar según laboratorio y albúmina", "Opcional"),
    p("glucosa_media_estima", "Glucosa media estimada (eAG)", "Calculado", "mg/dL", "Derivada de HbA1c; no es medición independiente", "Calcular solo si HbA1c disponible; mostrar fórmula", "Opcional"),
    p("glucosa_1_h_poscarga", "Glucosa 1 h poscarga", "Numérico", "mg/dL", "Según protocolo / criterio aplicado", "Registrar tiempo de toma y protocolo", "Opcional"),
    p("glucosa_posprandial", "Glucosa posprandial", "Numérico", "mg/dL", "Interpretar según tiempo desde comida y objetivo clínico", "Registrar horas desde comida"),
  ]),

  f("LIP", "Perfil lipídico", "Metabolismo lipídico",
    "Incluye colesterol, triglicéridos y lipoproteínas.", [
    p("colesterol_total", "Colesterol total", "Numérico", "mg/dL", "Deseable <200", "Interpretar junto al riesgo cardiovascular"),
    p("hdl-colesterol", "HDL-colesterol", "Numérico", "mg/dL", ">40 hombre; >50 mujer como referencia frecuente", "Objetivos dependen de riesgo y contexto"),
    p("ldl-colesterol", "LDL-colesterol", "Numérico", "mg/dL", "Objetivo individual según riesgo cardiovascular", "No asignar un único objetivo universal"),
    p("triglicéridos", "Triglicéridos", "Numérico", "mg/dL", "Normal <150", "Confirmar ayuno cuando corresponda"),
    p("colesterol_no-hdl", "Colesterol no-HDL", "Calculado", "mg/dL", "Objetivo individual según riesgo", "Calcular colesterol total - HDL si ambos disponibles"),
    p("vldl", "VLDL", "Numérico", "mg/dL", "5-40 aprox.; depende del método", "Mostrar solo si reportado o calculado con método válido"),
    p("apolipoproteína_b", "Apolipoproteína B", "Numérico", "mg/dL", "Objetivo individual según riesgo", "Interpretar según riesgo cardiovascular", "Opcional"),
    p("lipoproteína(a)", "Lipoproteína(a)", "Numérico", "nmol/L o mg/dL", "Interpretar según unidad y método; no convertir directamente", "Conservar unidad original", "Opcional"),
  ]),

  f("HEP", "Perfil hepático", "Función hepática",
    "Incluye enzimas, bilirrubinas y proteínas.", [
    p("alt_/_tgp", "ALT / TGP", "Numérico", "U/L", "5-40 aprox.; laboratorio dependiente", "Comparar con límite superior del laboratorio"),
    p("ast_/_tgo", "AST / TGO", "Numérico", "U/L", "5-40 aprox.; laboratorio dependiente", "Comparar con límite superior del laboratorio"),
    p("fosfatasa_alcalina_(", "Fosfatasa alcalina (FA)", "Numérico", "U/L", "40-130 aprox.; edad y embarazo modifican", "Interpretar según edad y contexto"),
    p("ggt", "GGT", "Numérico", "U/L", "Sexo y método dependientes", "Usar rango del laboratorio"),
    p("bilirrubina_total", "Bilirrubina total", "Numérico", "mg/dL", "0,2-1,2 aprox.", "Comparar con intervalo del laboratorio"),
    p("bilirrubina_directa", "Bilirrubina directa", "Numérico", "mg/dL", "0-0,3 aprox.", "Comparar con intervalo del laboratorio"),
    p("bilirrubina_indirect", "Bilirrubina indirecta", "Calculado", "mg/dL", "Calculada: total - directa", "Calcular solo si ambas están disponibles"),
    p("albúmina", "Albúmina", "Numérico", "g/dL", "3,5-5,0 aprox.", "No usar aislada como marcador nutricional"),
    p("proteínas_totales", "Proteínas totales", "Numérico", "g/dL", "6,0-8,0 aprox.", "Comparar con intervalo del laboratorio"),
    p("globulinas", "Globulinas", "Numérico", "g/dL", "Según laboratorio", "Comparar con intervalo del laboratorio"),
    p("relación_albúmina/gl", "Relación albúmina/globulina", "Calculado", "Índice", "Según laboratorio", "Calcular si albúmina y globulinas disponibles"),
    p("tiempo_de_protrombin", "Tiempo de protrombina (TP)", "Numérico", "s", "Aprox. 11-14; reactivo dependiente", "Registrar INR junto al TP", "Opcional"),
  ]),

  f("TIR", "Perfil tiroideo", "Función tiroidea",
    "Incluye hormonas tiroideas y autoanticuerpos cuando se soliciten.", [
    p("tsh", "TSH", "Numérico", "mUI/L", "0,4-4,5 aprox.; edad/embarazo modifican", "Usar rango específico de laboratorio y situación clínica"),
    p("t4_libre", "T4 libre", "Numérico", "ng/dL", "0,8-1,8 aprox.", "Comparar con intervalo del laboratorio"),
    p("t4_total", "T4 total", "Numérico", "µg/dL", "5-12 aprox.", "Comparar con intervalo del laboratorio"),
    p("t3_libre", "T3 libre", "Numérico", "pg/mL", "Según método y laboratorio", "Comparar con intervalo del laboratorio"),
    p("t3_total", "T3 total", "Numérico", "ng/dL", "Según método y laboratorio", "Comparar con intervalo del laboratorio"),
    p("anti-tpo", "Anti-TPO", "Numérico/cualitativo", "UI/mL", "Negativo según punto de corte del ensayo", "Usar punto de corte del método"),
    p("anti-tiroglobulina", "Anti-tiroglobulina", "Numérico/cualitativo", "UI/mL", "Negativo según punto de corte del ensayo", "Usar punto de corte del método"),
    p("trab_/_tsi", "TRAb / TSI", "Numérico/cualitativo", "UI/L", "Según método", "Usar punto de corte del ensayo", "Opcional"),
  ]),

  f("HIE", "Perfil de hierro y anemia", "Hierro y anemia",
    "Incluye hierro, ferritina, transferrina y vitaminas vinculadas a anemia.", [
    p("hierro_sérico", "Hierro sérico", "Numérico", "µg/dL", "Mujer: 30-170; hombre: 65-180 aprox.", "Variación diurna; interpretar con ferritina y saturación"),
    p("ferritina", "Ferritina", "Numérico", "ng/mL", "Mujer: 12-150; hombre: 12-300 aprox.", "Reactante de fase aguda; interpretar con inflamación"),
    p("transferrina", "Transferrina", "Numérico", "mg/dL", "200-350 aprox.", "Comparar con laboratorio"),
    p("capacidad_total_de_f", "Capacidad total de fijación de hierro (TIBC)", "Numérico", "µg/dL", "Según laboratorio", "Comparar con laboratorio"),
    p("saturación_de_transf", "Saturación de transferrina", "Numérico", "%", "20-50 aprox.", "Calcular o registrar valor reportado"),
    p("receptor_soluble_de_", "Receptor soluble de transferrina", "Numérico", "mg/L", "Método dependiente", "Usar intervalo del ensayo", "Opcional"),
    p("hemoglobina_reticulo", "Hemoglobina reticulocitaria", "Numérico", "pg", "Método dependiente", "Usar intervalo del laboratorio", "Opcional"),
    p("vitamina_b12", "Vitamina B12", "Numérico", "pg/mL", "Aprox. 200-900; puntos de corte clínicos varían", "Considerar marcadores funcionales si indicado"),
    p("folato_sérico", "Folato sérico", "Numérico", "ng/mL", "Según laboratorio", "Usar intervalo del ensayo"),
  ]),

  f("VIT", "Vitaminas y micronutrientes", "Micronutrientes",
    "Incluye vitaminas y oligoelementos.", [
    p("25-oh_vitamina_d", "25-OH vitamina D", "Numérico", "ng/mL", "Interpretación depende de guía; <12 bajo; 12-20 posible insuficiencia; =20 suficiente para la mayoría según NASEM", "No confundir 25-OH con 1,25-(OH)²D; documentar guía usada"),
    p("vitamina_a_(retinol)", "Vitamina A (retinol)", "Numérico", "µg/dL", "Método y laboratorio dependientes", "Usar rango del ensayo"),
    p("vitamina_e_(alfa-toc", "Vitamina E (alfa-tocoferol)", "Numérico", "mg/L", "Método y laboratorio dependientes", "Usar rango del ensayo"),
    p("vitamina_b1_(tiamina", "Vitamina B1 (tiamina)", "Numérico", "nmol/L", "Según método; considerar sangre total", "Registrar tipo de muestra"),
    p("vitamina_b6_(plp)", "Vitamina B6 (PLP)", "Numérico", "nmol/L", "Según método y laboratorio", "Usar rango del ensayo"),
    p("zinc_sérico", "Zinc sérico", "Numérico", "µg/dL", "Depende de hora, ayuno, inflamación y laboratorio", "Registrar hora y condiciones de muestra cuando estén disponibles"),
    p("cobre_sérico", "Cobre sérico", "Numérico", "µg/dL", "Depende de sexo, embarazo e inflamación", "Usar rango del laboratorio"),
    p("selenio", "Selenio", "Numérico", "µg/L", "Método y laboratorio dependientes", "Usar rango del ensayo"),
    p("magnesio", "Magnesio", "Numérico", "mg/dL", "1,7-2,2 aprox.", "También puede aparecer en electrolitos"),
    p("calcio_total", "Calcio total", "Numérico", "mg/dL", "8,5-10,2 aprox.", "Interpretar junto a albúmina cuando corresponda"),
    p("calcio_ionizado", "Calcio ionizado", "Numérico", "mmol/L", "1,12-1,32 aprox.", "Usar rango del laboratorio"),
    p("fósforo", "Fósforo", "Numérico", "mg/dL", "2,5-4,5 aprox.", "Edad modifica rangos"),
  ]),

  f("ELE", "Electrolitos y minerales", "Electrolitos",
    "Incluye electrolitos y minerales séricos.", [
    p("sodio", "Sodio", "Numérico", "mmol/L", "135-145", "Comparar con intervalo del laboratorio"),
    p("potasio", "Potasio", "Numérico", "mmol/L", "3,5-5,0", "Comparar con intervalo del laboratorio"),
    p("cloro", "Cloro", "Numérico", "mmol/L", "95-105 aprox.", "Comparar con intervalo del laboratorio"),
    p("bicarbonato_/_co²_to", "Bicarbonato / CO² total", "Numérico", "mmol/L", "22-29 aprox.", "Comparar con intervalo del laboratorio"),
    p("calcio_total", "Calcio total", "Numérico", "mg/dL", "8,5-10,2 aprox.", "Interpretar junto a albúmina cuando corresponda"),
    p("calcio_ionizado", "Calcio ionizado", "Numérico", "mmol/L", "1,12-1,32 aprox.", "Comparar con intervalo del laboratorio"),
    p("magnesio", "Magnesio", "Numérico", "mg/dL", "1,7-2,2 aprox.", "Comparar con intervalo del laboratorio"),
    p("fósforo", "Fósforo", "Numérico", "mg/dL", "2,5-4,5 aprox.", "Rangos pediátricos diferentes"),
  ]),

  f("EGO", "Examen general de orina", "Orina",
    "Incluye evaluación física, química y sedimento urinario.", [
    p("color", "Color", "Cualitativo", "Cualitativo", "Amarillo (habitual)", "Registrar descripción reportada"),
    p("aspecto", "Aspecto", "Cualitativo", "Cualitativo", "Claro", "Registrar descripción reportada"),
    p("densidad", "Densidad", "Numérico", "Índice", "1,002-1,030 aprox.", "Comparar con método"),
    p("ph", "pH", "Numérico", "Unidades", "5,0-8,0 aprox.", "Comparar con método"),
    p("proteínas", "Proteínas", "Cualitativo", "Cualitativo", "Negativo", "Registrar trazas/+/++ según informe"),
    p("glucosa", "Glucosa", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("cetonas", "Cetonas", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("bilirrubina", "Bilirrubina", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("urobilinógeno", "Urobilinógeno", "Cualitativo/numérico", "Cualitativo", "Según método", "Registrar unidad y rango del laboratorio"),
    p("sangre_/_hemoglobina", "Sangre / hemoglobina", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("nitritos", "Nitritos", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("esterasa_leucocitari", "Esterasa leucocitaria", "Cualitativo", "Cualitativo", "Negativo", "Registrar resultado literal"),
    p("leucocitos_en_sedime", "Leucocitos en sedimento", "Numérico", "por campo", "0-5/campo aprox.", "Registrar método y campo de aumento"),
    p("eritrocitos_en_sedim", "Eritrocitos en sedimento", "Numérico", "por campo", "0-5/campo aprox.", "Registrar método y campo de aumento"),
    p("células_epiteliales", "Células epiteliales", "Cualitativo/numérico", "por campo", "Escasas", "Registrar tipo y cantidad"),
    p("bacterias", "Bacterias", "Cualitativo", "Cualitativo", "Ausentes o escasas según informe", "Correlacionar con muestra y clínica"),
    p("cilindros", "Cilindros", "Cualitativo", "Cualitativo", "Ausentes; informar tipo si presentes", "Registrar tipo y cantidad"),
    p("cristales", "Cristales", "Cualitativo", "Cualitativo", "Ausentes o tipo reportado", "Registrar tipo y cantidad"),
  ]),

  f("URO", "Urocultivo", "Microbiología urinaria",
    "Incluye cultivo, identificación, recuento y antibiograma.", [
    p("resultado_del_cultiv", "Resultado del cultivo", "Cualitativo", "Cualitativo", "Sin desarrollo / desarrollo bacteriano", "No aplicar intervalo numérico universal"),
    p("microorganismo_aisla", "Microorganismo aislado", "Texto", "Texto", "No aplica", "Registrar identificación del laboratorio"),
    p("recuento_bacteriano", "Recuento bacteriano", "Numérico", "UFC/mL", "Interpretación según recuento, síntomas y tipo de muestra", "No usar un umbral único para todos los casos"),
    p("tipo_de_muestra", "Tipo de muestra", "Lista", "Lista/texto", "No aplica", "Chorro medio, sonda u otro"),
    p("antibiograma", "Antibiograma", "Texto estructurado", "S/I/R y MIC", "Según microorganismo y laboratorio", "Registrar antibiótico, sensibilidad y MIC si disponible"),
  ]),

  f("COP", "Estudios coprocológicos / coproparasitario", "Heces",
    "Incluye examen macroscópico, microscópico y pruebas específicas.", [
    p("color_de_heces", "Color de heces", "Cualitativo", "Cualitativo", "Descriptivo", "Registrar descripción"),
    p("consistencia", "Consistencia", "Cualitativo", "Cualitativo", "Descriptivo", "Registrar descripción; opcional escala de Bristol"),
    p("moco", "Moco", "Cualitativo", "Cualitativo", "No observado habitualmente", "Registrar presencia/ausencia"),
    p("sangre_visible", "Sangre visible", "Cualitativo", "Cualitativo", "No observado habitualmente", "Registrar presencia/ausencia"),
    p("leucocitos_fecales", "Leucocitos fecales", "Numérico/cualitativo", "por campo", "Según método", "Registrar por campo y método"),
    p("eritrocitos_fecales", "Eritrocitos fecales", "Numérico/cualitativo", "por campo", "Según método", "Registrar por campo y método"),
    p("levaduras", "Levaduras", "Numérico/cualitativo", "por campo", "Según método", "Registrar por campo y método"),
    p("coproparasitario_ser", "Coproparasitario seriado", "Cualitativo", "Cualitativo", "No se observan parásitos", "Identificar especie/forma si positivo"),
    p("sangre_oculta_en_hec", "Sangre oculta en heces (FIT/guayaco)", "Cualitativo/numérico", "Cualitativo/cuanti.", "Negativo según método", "Registrar método y punto de corte"),
    p("grasa_fecal", "Grasa fecal", "Cualitativo/numérico", "Cualitativo o g/24 h", "Método dependiente", "Registrar dieta y método cuando aplique"),
    p("elastasa_pancreática", "Elastasa pancreática fecal", "Numérico", "µg/g", ">200 usualmente normal; 100-200 indeterminado; <100 bajo", "Considerar consistencia de muestra y contexto"),
    p("calprotectina_fecal", "Calprotectina fecal", "Numérico", "µg/g", "Punto de corte depende del método; <50 frecuente en adultos", "Interpretar según edad, método y clínica"),
    p("antígeno_de_h._pylor", "Antígeno de H. pylori en heces", "Cualitativo", "Cualitativo", "Negativo", "Registrar método"),
  ]),

  f("CULT", "Coprocultivo", "Microbiología fecal",
    "Incluye identificación de microorganismos y sensibilidad cuando aplique.", [
    p("resultado_del_coproc", "Resultado del coprocultivo", "Cualitativo", "Cualitativo", "Sin patógenos aislados", "Interpretar según patógeno y técnica"),
    p("microorganismo_aisla", "Microorganismo aislado", "Texto", "Texto", "No aplica", "Registrar identificación"),
    p("panel_molecular_/_pc", "Panel molecular / PCR", "Texto estructurado", "Texto/cualitativo", "No aplica", "Registrar agente detectado y método"),
    p("antibiograma", "Antibiograma", "Texto estructurado", "S/I/R y MIC", "Según microorganismo y laboratorio", "Registrar sensibilidad si se realizó"),
  ]),

  f("SER", "Serología e inmunología", "Serología",
    "Incluye pruebas infecciosas, autoinmunidad y anticuerpos específicos.", [
    p("vih_1/2_ag/ac_(4.ª_g", "VIH 1/2 Ag/Ac (4.ª generación)", "Cualitativo/numérico", "Cualitativo/índice", "No reactivo", "Reactivo requiere algoritmo confirmatorio"),
    p("hbsag", "HBsAg", "Cualitativo/numérico", "Cualitativo/índice", "No reactivo", "Interpretar con panel de hepatitis B"),
    p("anti-hbs", "Anti-HBs", "Numérico", "mUI/mL", "=10 suele indicar respuesta protectora en contexto de vacunación", "Interpretar según contexto y guía"),
    p("anti-hbc_total", "Anti-HBc total", "Cualitativo", "Cualitativo", "No reactivo", "Interpretar con HBsAg y anti-HBs"),
    p("anti-hbc_igm", "Anti-HBc IgM", "Cualitativo", "Cualitativo", "No reactivo", "Interpretar patrón serológico"),
    p("anti-vhc", "Anti-VHC", "Cualitativo/numérico", "Cualitativo/índice", "No reactivo", "Reactivo requiere ARN-VHC para infección activa"),
    p("vdrl_/_rpr", "VDRL / RPR", "Cualitativo/numérico", "Cualitativo/título", "No reactivo", "Confirmación treponémica según algoritmo"),
    p("tppa_/_fta-abs", "TPPA / FTA-ABS", "Cualitativo", "Cualitativo", "No reactivo", "Interpretar con historia y prueba no treponémica"),
    p("anti-transglutaminas", "Anti-transglutaminasa tisular IgA", "Numérico", "U/mL", "Punto de corte del ensayo", "Acompañar IgA total; correlacionar con contexto"),
    p("iga_total", "IgA total", "Numérico", "mg/dL", "Rangos por edad y laboratorio", "Necesaria para interpretar tTG-IgA"),
    p("ana", "ANA", "Cualitativo/numérico", "Título/patrón", "Negativo según título de corte del laboratorio", "Registrar título y patrón; correlación clínica"),
    p("anti-ccp", "Anti-CCP", "Numérico", "U/mL", "Punto de corte del ensayo", "Interpretar con clínica"),
    p("factor_reumatoide", "Factor reumatoide", "Numérico", "UI/mL", "Punto de corte del ensayo", "Interpretar con clínica"),
    p("igg", "IgG", "Numérico", "mg/dL", "Rangos por edad y laboratorio", "Usar rango por edad"),
    p("iga", "IgA", "Numérico", "mg/dL", "Rangos por edad y laboratorio", "Usar rango por edad"),
    p("igm", "IgM", "Numérico", "mg/dL", "Rangos por edad y laboratorio", "Usar rango por edad"),
    p("ebv_/_cmv_/_toxoplas", "EBV / CMV / toxoplasma IgM e IgG", "Cualitativo/numérico", "Cualitativo/índice", "Según método", "Interpretar patrón y momento de infección"),
  ]),

  f("COA", "Coagulación", "Hemostasia",
    "Incluye TP, INR, TTPa, fibrinógeno y dímero D.", [
    p("tiempo_de_protrombin", "Tiempo de protrombina (TP)", "Numérico", "s", "11-14 aprox.; reactivo dependiente", "Usar rango del laboratorio"),
    p("inr", "INR", "Numérico", "Índice", "0,9-1,2 si no anticoagulado", "Objetivo cambia con anticoagulación"),
    p("ttpa_/_aptt", "TTPa / aPTT", "Numérico", "s", "20-40 aprox.; reactivo dependiente", "Usar rango del laboratorio"),
    p("fibrinógeno", "Fibrinógeno", "Numérico", "mg/dL", "200-400 aprox.", "Reactante de fase aguda"),
    p("dímero_d", "Dímero D", "Numérico", "ng/mL FEU", "<500 frecuente; depende del ensayo y protocolo", "No usar aislado para diagnóstico"),
  ]),

  f("INF", "Inflamación e infección", "Inflamación",
    "Incluye reactantes de fase aguda y marcadores asociados.", [
    p("proteína_c_reactiva_", "Proteína C reactiva (PCR)", "Numérico", "mg/L", "<5 frecuente; método dependiente", "Interpretar como reactante de fase aguda"),
    p("velocidad_de_sedimen", "Velocidad de sedimentación globular (VSG)", "Numérico", "mm/h", "Edad y sexo dependientes", "Usar intervalo por edad/sexo del laboratorio"),
    p("procalcitonina", "Procalcitonina", "Numérico", "ng/mL", "<0,1-0,25 frecuente en población sana; contextual", "No interpretar aisladamente"),
    p("ferritina", "Ferritina", "Numérico", "ng/mL", "Ver perfil de hierro", "Reactante de fase aguda", "Referencia cruzada al perfil de hierro"),
    p("ldh", "LDH", "Numérico", "U/L", "Método y laboratorio dependientes", "Usar rango del laboratorio"),
  ]),

  f("PAN", "Perfil pancreático", "Función pancreática",
    "Incluye enzimas pancreáticas.", [
    p("lipasa", "Lipasa", "Numérico", "U/L", "Método y laboratorio dependientes", "Usar intervalo del laboratorio"),
    p("amilasa", "Amilasa", "Numérico", "U/L", "30-125 aprox.; método dependiente", "Usar intervalo del laboratorio"),
  ]),

  f("CAR", "Marcadores cardíacos y otros", "Marcadores especiales",
    "Incluye marcadores cardíacos y otros estudios seleccionados.", [
    p("ck_total", "CK total", "Numérico", "U/L", "Sexo, masa muscular y método influyen", "Usar rango del laboratorio"),
    p("troponina", "Troponina", "Numérico", "ng/L o ng/mL", "Percentil 99 específico del ensayo", "No usar rango universal; interpretar clínicamente"),
    p("bnp", "BNP", "Numérico", "pg/mL", "Cortes según edad, contexto y método", "Usar punto de corte validado"),
    p("nt-probnp", "NT-proBNP", "Numérico", "pg/mL", "Cortes según edad, contexto y método", "Usar punto de corte validado"),
    p("lactato", "Lactato", "Numérico", "mmol/L", "0,5-2,0 aprox.", "Contexto clínico y tipo de muestra"),
  ]),

  f("IND", "Examen individual / otros", "Otros",
    "Permite agregar un parámetro fuera de las plantillas.", [
    p("parámetro_personaliz", "Parámetro personalizado", "Variable", "Según examen", "Configurable por laboratorio", "No interpretar automáticamente sin referencia configurada", "Campo libre"),
  ]),
];

/** Tipos de muestra ofrecidos en el desplegable (cuando aplique). */
export const TIPOS_MUESTRA: string[] = [
  "Sangre (suero)",
  "Sangre (plasma)",
  "Sangre total",
  "Orina",
  "Orina de 24 h",
  "Heces",
  "Otra",
];

export const obtenerPerfil = (id?: string): PerfilCatalogo | undefined =>
  id ? PERFILES_EXAMENES.find((pf) => pf.id === id) : undefined;

/** Búsqueda de perfiles por id, nombre o categoría (para el selector). */
export const buscarPerfiles = (texto: string): PerfilCatalogo[] => {
  const t = texto.trim().toLowerCase();
  if (!t) return PERFILES_EXAMENES;
  return PERFILES_EXAMENES.filter(
    (pf) =>
      pf.id.toLowerCase().includes(t) ||
      pf.nombre.toLowerCase().includes(t) ||
      pf.categoria.toLowerCase().includes(t),
  );
};

/** Búsqueda de parámetros dentro de un perfil. */
export const buscarParametrosDePerfil = (
  perfilId: string,
  texto: string,
): ParametroCatalogo[] => {
  const pf = obtenerPerfil(perfilId);
  if (!pf) return [];
  const t = texto.trim().toLowerCase();
  if (!t) return pf.parametros;
  return pf.parametros.filter(
    (x) =>
      x.parametro.toLowerCase().includes(t) ||
      x.clave.toLowerCase().includes(t) ||
      (x.referencia || "").toLowerCase().includes(t),
  );
};

export interface ParametroEncontrado {
  perfil: PerfilCatalogo;
  parametro: ParametroCatalogo;
}

/** Búsqueda global (todos los perfiles) — para autocompletar parámetros sueltos. */
export const buscarParametrosGlobal = (texto: string): ParametroEncontrado[] => {
  const t = texto.trim().toLowerCase();
  if (t.length < 2) return [];
  const res: ParametroEncontrado[] = [];
  for (const pf of PERFILES_EXAMENES) {
    for (const x of pf.parametros) {
      if (x.parametro.toLowerCase().includes(t) || x.clave.toLowerCase().includes(t)) {
        res.push({ perfil: pf, parametro: x });
      }
      if (res.length >= 30) return res;
    }
  }
  return res;
};

export type InterpretacionExamen = "normal" | "alto" | "bajo" | "revision" | "";

/**
 * Clasificación automática CONSERVATIVA.
 *
 * Solo se aplica cuando la referencia es un rango o criterio simple inequívoco
 * (p. ej. «4,0-10,0», «<100», «>40»). Si la referencia es un criterio clínico
 * compuesto, textual o dependiente del método, se devuelve vacío para que el
 * profesional clasifique a mano (regla del catálogo fuente).
 */
export const clasificarResultado = (
  referencia: string,
  valorTexto: string,
): InterpretacionExamen => {
  const ref = (referencia || "").trim();
  const valor = Number(String(valorTexto || "").replace(",", ".").trim());
  if (!ref || valorTexto === "" || valorTexto == null || Number.isNaN(valor)) return "";

  // Referencias que NO permiten clasificación automática.
  const textoRef = ref.toLowerCase();
  const bloques = [
    ";", "criterio", "diabetes", "prediabetes", "objetivo individual", "según",
    "dependiente", "depende", "no universal", "no aplica", "descriptivo",
    "ver perfil", "configurable", "interpretar", "punto de corte", "percentil",
    "no usar", "sin punto", "negativo", "ausente", "no observado", "claro",
    "amarillo", "habitual", "desarrollo", "escasas",
  ];
  if (bloques.some((b) => textoRef.includes(b))) return "";

  const num = (s: string) => Number(s.replace(",", "."));
  // Admite una palabra introductoria inocua: «Normal <100», «Deseable <200».
  const ref2 = ref.replace(/^(normal|deseable)\s+/i, "");
  let m = ref2.match(/^(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)/);
  if (m) {
    const min = num(m[1]);
    const max = num(m[2]);
    if (valor < min) return "bajo";
    if (valor > max) return "alto";
    return "normal";
  }
  m = ref2.match(/^<\s*(\d+(?:[.,]\d+)?)/);
  if (m) return valor >= num(m[1]) ? "alto" : "normal";
  m = ref2.match(/^>\s*(\d+(?:[.,]\d+)?)/);
  if (m) return valor <= num(m[1]) ? "bajo" : "normal";
  return "";
};

/** ¿La referencia permite clasificación automática? (para mostrar la pista) */
export const permiteClasificacionAutomatica = (referencia: string): boolean =>
  clasificarResultado(referencia, "0") !== "";
