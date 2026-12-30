# Checklist Maestro — Estado del proyecto

**Fuente:** transcripción de las 7 fotos de la carpeta `Notas/` (checklist impreso + anotaciones a mano).
**Documento original:** *CHECKLIST MAESTRO — PROGRAMA DE NUTRICIÓN / Seguimiento de requisitos con Miguel*
**Fecha de reunión:** 18/12/26 · **Responsable:** Miguel (M…) · **Versión / actualización:** sin completar · **Próxima revisión:** sin completar

---

## 1. Leyenda de estados (tal como está impresa en el checklist)

| Símbolo | Significado |
|---|---|
| **P** | Pendiente |
| **D** | En desarrollo |
| **E** | Entregado |
| **V** | Validado |
| *(vacío)* | Sin marcar (no evaluado / sin revisar) |

> Nota del propio documento: *«marcar cada casilla únicamente cuando la función esté implementada y probada con un caso real o de prueba. Si está en desarrollo, pendiente de revisión o presenta errores, dejar sin marcar.»*

---

## 2. Resumen general

| Estado | Items | % |
|---|---:|---:|
| ✅ **V — Validado** | 59 | 40 % |
| 🟦 **E — Entregado** | 48 | 33 % |
| 🟨 **D — En desarrollo** | 0 | 0 % |
| 🟥 **P — Pendiente** | 24 | 16 % |
| ⬜ **Sin marcar** | 16 | 11 % |
| **Total de items** | **147** | 100 % |

**En resumen:**

- **Hechas y probadas (V): 59 items (40 %)**
- **Entregadas pero aún no validadas (E): 48 items (33 %)** → *validar = pendiente*
- **En construcción (D): 0 items (0 %)** ← sin items en desarrollo
- **Sin hacer (P): 24 items (16 %)**
- **Sin evaluar (secciones 14 y 15): 16 items (11 %)**

> **Actualización 29/12/26 (revisión contra el código):** se marcaron como **E** un total de
> **17 items** que estaban en P o D y están implementados:
> **S1.2** edad automática · **S1.6** advertencia al salir · **S3.7** y **S3.8** preferencias/
> aversiones (guardado dedicado + exclusión en el generador) · **S5.1, S5.3, S5.4** recomendaciones
> automáticas con Bristol · **S6.5** historial de exámenes · **S8.1, 8.2, 8.4, 8.5, 8.7, 8.8**
> consultas sucesivas · **S9.3** fichas educativas · **S10.2, S10.3** calendario.
> Detalle de evidencia en «Notas de verificación» (sección 7).
>
> **Actualización 30/12/26 (segunda ronda):** nuevos **E** — **S3.3** (IDs muertos,
> contradicciones morcilla/almejas y destrucción de porciones al guardar), **S3.11**
> (kcal rotas, fila TOTAL y coherencia del PDF), **S3.5** (fuentes proteicas
> reabiertas), **S4.13** (matriz §9 activa + aviso de coherencia en el menú),
> **S5.7** (objetivos sugeridos desde hallazgos/síntomas/hábitos), **S9.6**
> (material educativo entregado con fecha) y **S10.4** (filtros de sexo/población,
> orden y buscador en Fichas).
> **Actualización 30/12/26 (tercera ronda — cerrados los 5 items en D):**
> **S2.12** (figura corporal paramétrica con puntos de medición en la página 3
> del plan), **S3.1** (vocabulario único de medidas + `bebidas` dentro de la
> comparación), **S3.2** (subgrupos de proteínas y decisión del huevo),
> **S3.6** (desglose de fuentes proteicas por tipo) y **S9.5** (material por
> población: 6 PDFs generados, **borrador pendiente de validación**).
> Con esto **no queda ningún item en D**. Detalle de evidencia en la sección 7.

### Secciones por estado global

| # | Sección | Items | Estado dominante |
|---|---|---:|---|
| 1 | Historia clínica nutricional | 13 | 🟦 avanzado (6V / 5E / 2P) |
| 2 | Evaluación antropométrica | 16 | 🟦 muy avanzado (11V / 4P / 1E) |
| 3 | Anamnesis alimentaria y base de alimentos | 11 | 🟦 **todo cerrado** (8E / 3V) |
| 4 | Cálculo de requerimientos y plan nutricional | 15 | 🟦 avanzado (6E / 4V / 4P / 1 sin marcar) |
| 5 | Recomendaciones automáticas según síntomas | 7 | ✅ (4E / 3V) |
| 6 | Parámetros clínicos y bioquímicos | 20 | ✅ casi validado (15V / 3E / 2P) |
| 7 | Base de datos de medicamentos y suplementos | 8 | ✅ (6V / 2P) |
| 8 | Consultas sucesivas y seguimiento | 8 | 🟦 avanzado (6E / 2V) |
| 9 | Biblioteca de fichas educativas y documentos | 6 | 🟦 mixto (3E / 2V / 1P) |
| 10 | Gestión de pacientes, agenda y búsqueda | 4 | 🟦 (3E / 1V) |
| 11 | Informes y documentos PDF | 9 | ✅ (6V / 2E / 1P) |
| 12 | Base de datos de porciones e intercambios | 7 | 🟦 **todo E** (entregado, falta validar) |
| 13 | Módulo de pacientes hospitalizados | 8 | 🟥 **todo P** (no iniciado) |
| 14 | Plataforma, acceso y aspectos comerciales/técnicos | 8 | ⬜ **sin evaluar** |
| 15 | Incidencias y validaciones antes de cerrar un módulo | 7 | ⬜ **sin evaluar** |
| 16 | Priorización sugerida para las reuniones | — | 🟥 prioridad **Alta** |
| 17 | Control de acuerdos | — | tabla (parcialmente fotografiada) |

---

## 3. Detalle item por item

### 1. Historia clínica nutricional — Estructura, registro y funcionamiento

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Revisar y reorganizar los campos de la ficha clínica para que el registro sea claro, completo y fácil de completar | **V** |
| 2 | Calcular automáticamente la edad a partir de la fecha de nacimiento (años, meses y días cuando corresponda) | **E** |
| 3 | Permitir editar la fecha de consulta y conservar correctamente la información histórica de cada atención | **V** |
| 4 | Corregir los problemas que impiden guardar historias clínicas y verificar que los datos permanezcan guardados al salir y volver a entrar | **E** |
| 5 | Al desmarcar una opción, no borrar información previamente registrada sin confirmación | **V** |
| 6 | Mostrar una advertencia antes de salir si existen cambios sin guardar | **E** |
| 7 | Permitir una ficha adaptada al tipo de paciente y al contexto de atención (adulto, pediátrico, adulto mayor, embarazo/lactancia, deportista, consulta privada, APS, hospitalización) | **P** |
| 8 | Incluir antecedentes personales, familiares, alergias, cirugías, hospitalizaciones, diagnósticos y tratamientos | **V** |
| 9 | Ampliar antecedentes relevantes: lesión renal aguda, enfermedad renal crónica, estadio, tóxicos y otros antecedentes pertinentes | **P** |
| 10 | Incluir antecedentes digestivos, hepáticos, cardiovasculares y metabólicos relevantes (p. ej. H. pylori y ostomías, cuando aplique) | **E** |
| 11 | Registrar situación clínica actual: infección, sepsis, cirugía, trauma, quimioterapia, estrés metabólico y condición crítica | **V** |
| 12 | Incluir hábitos y contexto: actividad física, sueño, hidratación, consumo de alcohol/tabaquismo, rutina diaria | **V** |
| 13 | Separar riesgo nutricional de los factores asociados y permitir que las opciones se adapten al paciente | **E** |

> **Nota manuscrita:** «Falta completar datos en Px ped. · Advertencia para salir en controles · Pendiente ficha ped. · E – revisar ajustes de corrección»
> **Anotación al margen del item 7:** «Paciente hospitalizado o con edema»

---

### 2. Evaluación antropométrica

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Revisar y validar las fórmulas y resultados antropométricos (evitar % de grasa, masa muscular u otros resultados incoherentes) | **V** |
| 2 | Incluir y mostrar correctamente IMC, IMCp, AB, AGB, OMB, AMBc y clasificación según Frisancho | **V** |
| 3 | Revisar composición corporal: % de grasa, masa muscular y FFMI; comprobar coherencia entre indicadores | **V** |
| 4 | Revisar discrepancias entre perímetros, pliegues y resultados derivados | **V** |
| 5 | Adaptar indicadores y referencias por edad y sexo; incorporar estándares pediátricos y puntuaciones Z | **V** |
| 6 | Incluir perímetro cefálico pediátrico y perímetro de cintura cuando sean pertinentes | **V** |
| 7 | Ajustar la evaluación para adultos mayores y pacientes con limitaciones para la medición convencional | **P** |
| 8 | Crear una valoración adaptada para pacientes postrados y amputados, con métodos alternativos o estimaciones cuando corresponda | **P** |
| 9 | Permitir seleccionar evaluación antropométrica básica o completa, según el caso | **V** |
| 10 | Añadir un botón «+» junto a cada parámetro para registrar un valor objetivo o meta futura ⭐ *resaltado* | **P** |
| 11 | Mostrar la evolución histórica de las mediciones y sus gráficos comparativos | **V** |
| 12 | Corregir la figura ilustrativa para que corresponda a las mediciones, especialmente en imágenes inadecuadas | **E** |
| 13 | Revisar la visualización y legibilidad de los informes, especialmente para adultos mayores | **P** |
| 14 | Permitir corregir o editar la fecha asociada a una evaluación cuando sea necesario | **V** |
| 15 | Cambiar el nombre del archivo descargado | **V** |
| 16 | Revisar la tabla antropométrica y recuperar los campos o resultados que no están apareciendo correctamente | **V** |

> **Notas manuscritas:** «Comité: enviar ficha Px hospitalizado + editar (calcular talla y peso) · Antropometría de Px ped (no guardó Px pediatr.) · Adecuar parámetro de talla en adultos (10–220 cms) – editar gráfica (70–180 cms)»

---

### 3. Anamnesis alimentaria y base de alimentos

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Revisar la clasificación de alimentos y sus grupos; mantener criterios consistentes en todo el programa | **E** |
| 2 | Incluir adecuadamente los grupos y subgrupos de alimentos (carnes, huevos, frutas y otros alimentos reportados) | **E** |
| 3 | Corregir equivalencias y porciones de alimentos con asaciones incorrectas | **E** |
| 4 | Permitir cuantificar porciones y cantidades de preparación/recomendación de consumo semanal o mensual | **V** |
| 5 | Registrar tipos de carnes, pescados, legumbres y otras fuentes proteicas | **E** |
| 6 | Distinguir tipos de carnes, pescados, legumbres y otras fuentes proteicas | **E** |
| 7 | Mantener las preferencias, aversiones y alimentos no aceptados del paciente sin que se pierdan al editar la ficha | **E** |
| 8 | Usar esas preferencias para excluir alimentos del generador de menús ⭐ *resaltado* | **E** |
| 9 | Generar un documento PDF independiente del alimentario cuando se solicite | **V** |
| 10 | Comparar consumo registrado con recomendaciones y mostrar diferencias de forma comprensible | **V** |
| 11 | Revisar el cálculo de porciones por grupo y los totales consumidos | **E** |

---

### 4. Cálculo de requerimientos y plan nutricional

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Revisar las fórmulas de requerimiento y permitir seleccionar el método aplicado al contexto clínico | **V** |
| 2 | Aplicar el criterio de peso ideal solicitado, usar el límite mínimo, sobrepeso o el promedio del rango ideal | **V** |
| 3 | Permitir ajustar la distribución de macronutrientes y verificar que los porcentajes sumen 100 % | **V** |
| 4 | Mostrar los macronutrientes en gramos, kcal y porcentaje, además de kcal/kg cuando corresponda | **E** |
| 5 | Mostrar gráficos y distribución de requerimientos de forma consistente con los valores calculados | **E** |
| 6 | Distinguir requerimiento calculado, prescripción dietética y objetivos nutricionales | **E** |
| 7 | Generar características de la dieta editables: aporte energético, proteínas, carbohidratos, grasas, líquidos, volumen, fraccionamiento, temperatura y consistencia/sabor | **V** |
| 8 | Clasificar correctamente la distribución de comidas (identificar «horario fraccionado» cuando corresponda a más de tres comidas al día) | **E** |
| 9 | Permitir agregar o quitar tiempos de comida, sin limitarse a cinco comidas ⭐ *resaltado* | **P** |
| 10 | Permitir una merienda nocturna u otros tiempos de comida según la rutina | **P** |
| 11 | Copiar los horarios predeterminados desde el registro de la historia clínica, no desde el recorrido de la vista | **E** |
| 12 | Revisar la coherencia de las combinaciones del menú y evitar sugerencias cuando exista una regla indicada ⭐ *resaltado* | **P** |
| 13 | Evitar asignar alimentos y grupos de tiempo de comida que no coincidan con la preparación | **E** |
| 14 | Permitir editar la presentación del plan, sus colores, proporciones y entorno del paciente | *(sin marcar)* |
| 15 | Revisar la presentación del plan cuando no estén apareciendo correctamente | **P** |

> **Notas manuscritas (pág. 1):** «D = Falta revisar … por procesos» *(parte ilegible)*
> **Notas manuscritas (pág. 2):** «Incorporar tabla de clasificación de IMC (adultos y adulto mayor) · agregar advertencia en distribución de tiempo de comida»

---

### 5. Recomendaciones automáticas según síntomas y condición clínica

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Vincular síntomas seleccionados con recomendaciones o puntos a mejorar en el plan nutricional | **E** |
| 2 | Incluir frecuencia del síntoma y evitar listados excesivamente extensos; priorizar síntomas frecuentes y relevantes | **V** |
| 3 | Incorporar escala de Bristol cuando corresponda | **E** |
| 4 | Generar recomendaciones diferenciadas para estreñimiento, diarrea y otros síntomas digestivos frecuentes | **E** |
| 5 | Evitar recomendaciones duplicadas y permitir revisión profesional antes de incorporarlas al plan | **V** |
| 6 | Fundamentar las sugerencias en guías y recomendaciones reconocidas, sin sustituir el criterio clínico | **V** |
| 7 | Relacionar los hallazgos de historia clínica, síntomas y hábitos con los objetivos nutricionales | **E** |

> **Nota manuscrita:** «Revisar [ilegible] de [controles]» *(difícilmente legible)*

---

### 6. Parámetros clínicos y bioquímicos

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Crear o completar un apartado independiente para registrar exámenes bioquímicos | **V** |
| 2 | Permitir registrar cada examen con resultado, unidad, fecha y rango de referencia | **V** |
| 3 | Mostrar automáticamente si el resultado está **bajo, dentro o por encima del rango**, sin sustituir la interpretación clínica | **V** |
| 4 | Adaptar los valores de referencia por edad y sexo; contemplar **rangos pediátricos** *(encerrado en un círculo)* cuando corresponda | **E** |
| 5 | Conservar el historial de exámenes cuyos resultados ya estén disponibles | **E** |
| 6 | Diferenciar exámenes solicitados de exámenes ya disponibles | **P** |
| 7 | Añadir un botón «Guardar» individual por examen o registro para evitar perder resultados | **V** |
| 8 | Completar el perfil hematológico completo con sus componentes y sus referencias | **V** |
| 9 | Completar el perfil renal con sus exámenes pertinentes y sus referencias | **V** |
| 10 | Completar el perfil hepático con las condiciones clínicas en las que corresponda | **V** |
| 11 | Completar el perfil lipídico y vincularlo con las condiciones clínicas en las que corresponda | **V** |
| 12 | Completar el perfil de metabolismo de carbohidratos: glucosa, HbA1c, insulina y otros indicadores pertinentes | **V** |
| 13 | Incluir perfil de anemia y metabolismo del hierro, con **ferritina** *(encerrado en un círculo)* y criterios de interpretación contextual | **V** |
| 14 | Incluir electrolitos y otros parámetros bioquímicos relevantes | **V** |
| 15 | Incluir marcadores proteicos: albúmina, transferrina, prealbúmina y **proteína transportadora de retinol** *(subrayado)* | **V** |
| 16 | Incluir marcadores de inflamación *(resaltado en rosa/naranja)*, como proteína C reactiva, para contextualizar la interpretación de marcadores proteicos | **E** |
| 17 | Evitar diagnosticar desnutrición a partir de un único marcador bioquímico; considerar inflamación, enfermedad y contexto clínico | **V** |
| 18 | Configurar perfiles o conjuntos de exámenes según patología y situación clínica, evitando mostrar campos innecesarios | **V** |
| 19 | Revisar el funcionamiento del «Perfil 20» y la selección/identificación automática de sus valores | **V** |
| 20 | Vincular los hallazgos bioquímicos relevantes con la evaluación y el diagnóstico nutricional, manteniendo validación profesional *(resaltado en amarillo)* | **P** |

> Al final de la página se alcanza a leer parcialmente el título: *«Notas / acuerdos de la reunión:»* (sin anotaciones legibles).

---

### 7. Base de datos de medicamentos y suplementos

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Crear una base de datos con identificador, principio activo, nombre comercial y presentación/concentración | **V** |
| 2 | Permitir búsqueda de medicamentos y suplementos y evitar duplicados por principio activo | **V** |
| 3 | Registrar dosis, frecuencia, horario y vía de administración | **P** |
| 4 | Incluir consideraciones nutricionales e interacciones farmacológicas ⭐ *resaltado en rosa* | **P** |
| 5 | Mostrar alertas o notas educativas relevantes para la práctica nutricional | **V** |
| 6 | Permitir asociar una ficha educativa al medicamento o suplemento | **V** |
| 7 | Iniciar la organización por patología crónica y ampliar progresivamente las categorías | **V** |
| 8 | Contemplar inicialmente diabetes/hipertensión, dislipidemia, tiroideas y otras condiciones | **V** |

> **Notas manuscritas:** «Agregar en apartado de … · Lugar/nombre de …» *(parte ilegible)*

---

### 8. Consultas sucesivas y seguimiento del paciente

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Permitir registrar consultas sucesivas numeradas, cada una con su propia fecha y evolución | **E** |
| 2 | Conservar la historia de consultas anteriores sin sobreescribir la información | **E** |
| 3 | Mostrar comparación de antropometría y evolución entre consultas | **V** |
| 4 | Registrar cambios en síntomas, apetito, saciedad, sueño, hidratación, barreras y tolerancia al plan | **E** |
| 5 | Registrar cambios médicos, medicamentos, adherencia y evolución | **E** |
| 6 | Permitir actualizar diagnóstico, objetivos y plan nutricional en cada consulta | **V** |
| 7 | Facilitar el traslado de información relevante de la consulta anterior a la nueva, sin duplicar datos ni perder el historial | **E** |
| 8 | Registrar acuerdos y fecha sugerida para el próximo control | **E** |

> ✅ **Actualización 29/12/26 — items 1, 2, 4, 5, 7 y 8 pasan de P a E** (implementados y
> probados con datos de prueba; falta la validación con la clienta):
> - **1 y 2:** numeración automática (`siguiente = máximo + 1`), fecha por consulta, modo
>   ver/editar, guardado por índice (reemplaza solo la consulta editada) e Historial de
>   consultas en el panel derecho.
> - **3 (reforzado):** además del V previo, la sección 8 ahora muestra delta
>   anterior → actual en las 6 métricas con badge de fechas.
> - **4:** secciones 3 (evolución), 4 (síntomas GI con frecuencia/duración/intensidad,
>   apetito y saciedad como síntomas), 5 (hidratación estructurada, adherencia) y 6
>   (horas/calidad de sueño, estrés, otros hábitos).
> - **5:** sección 6 (medicamentos y suplementos con «Cambios»), adherencia en la 5,
>   evolución en la 3 y campo único de cambios clínicos/diagnóstico en la 4.
> - **7:** la nueva consulta prellena `cierreConsultaAnterior` y los «puntos a mejorar»
>   del plan anterior, sin duplicar el historial.
> - **8:** sección 12 (objetivos, tareas y acuerdos) + sección 13 (fecha tentativa,
>   tiempo estimado e indicaciones del próximo control).
>
> ⚠️ **Sigue en P:** la sección 8 quedó en 6E / 2V — ya no tiene pendientes funcionales;
> solo falta la validación real.

---

### 9. Biblioteca de fichas educativas y documentos

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Crear una biblioteca organizada por patologías, etapas de vida y objetivos nutricionales | **P** |
| 2 | Permitir varias fichas educativas dentro de una misma categoría | **V** |
| 3 | Permitir cargar, visualizar y seleccionar/adjuntar fichas al PDF del paciente | **E** |
| 4 | Ofrecer fichas sugeridas según el diagnóstico, con opción de selección manual | **V** |
| 5 | Incluir materiales para patologías, deportistas, adultos mayores, pediatría y tipos de alimentación específicos | **E** |
| 6 | Registrar o identificar que material educativo fue entregado al paciente | **E** |

> **Nota manuscrita:** «Hacer carpeta …» *(ilegible)*

---

### 10. Gestión de pacientes, agenda y búsqueda

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Facilitar búsqueda de pacientes por nombre y filtros clínicos pertinentes | **V** |
| 2 | Incluir herramientas de agenda para consultas, cumpleaños y eventos relevantes | **E** |
| 3 | Mostrar resumen de actividades o consultas del día | **E** |
| 4 | Permitir filtros y búsquedas para localizar pacientes y sus registros con rapidez | **E** |

> **Nota manuscrita:** «→ incluir … y gráficas» *(parte ilegible)*

---

### 11. Informes y documentos PDF

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Revisar la estructura general de los informes y mantener una presentación clara | **V** |
| 2 | Incluir según corresponda: resumen, hallazgos, diagnóstico integrado, antropometría, objetivos, requerimientos, distribución de macronutrientes y plan | **E** |
| 3 | Evitar repetir el diagnóstico o mostrar información duplicada | **E** |
| 4 | Corregir textos cortados, tablas desbordadas y elementos poco legibles | **P** |
| 5 | Verificar nombre y apellido del paciente, fecha y datos de identificación en cada documento | **V** |
| 6 | Evitar que el informe emita diagnósticos incorrectos por errores de cálculo o reglas automáticas | **V** |
| 7 | Permitir adjuntar fichas educativas seleccionadas | **V** |
| 8 | Mantener la anamnesis alimentaria como documento independiente cuando se requiera | **V** |
| 9 | Revisar temporalmente la página antropométrica del PDF si sigue generando resultados o visualizaciones no confiables | **V** |

---

### 12. Base de datos de porciones e intercambios

> 🔖 **Todo el bloque está marcado con una llave y una sola letra «E» → Entregado (falta validación).**

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Consolidar la base de alimentos y equivalencias/porciones de intercambio | **E** |
| 2 | Mostrar cantidades correspondientes a cada porción y su grupo alimentario | **E** |
| 3 | Calcular totales por grupo y compararlos con las recomendaciones establecidas | **E** |
| 4 | Mostrar consumo frente a recomendación y la diferencia entre ambos | **E** |
| 5 | Incluir una nota profesional que facilite interpretar los resultados | **E** |
| 6 | Evitar duplicaciones y combinaciones incompatibles al utilizar la base en el generador de menús | **E** |
| 7 | Revisar cálculo de requerimiento y consumo de agua, mostrando la diferencia cuando sea posible | **E** |

---

### 13. Módulo de pacientes hospitalizados — *desarrollo previsto*

> 🔖 **Todo el bloque marcado con «P» → Pendiente (no iniciado).**
> *«Este apartado se plantea como una ampliación del programa. Debe validarse su alcance, criterios clínicos y bibliografía antes de implementarlo.»*

| # | Requisito | Estado |
|---|---|:--:|
| 1 | Adaptar la valoración nutricional al paciente hospitalizado y a su condición clínica | **P** |
| 2 | Contemplar pacientes postrados, amputados y personas con limitaciones para mediciones convencionales | **P** |
| 3 | Incluir métodos de estimación de peso y talla cuando no sea posible medirlos directamente | **P** |
| 4 | Diferenciar pacientes críticos y no críticos, así como situaciones de estrés metabólico | **P** |
| 5 | Adaptar el cálculo de energía y proteínas a la condición clínica y evolución | **P** |
| 6 | Contemplar enfermedad renal, hepática y otras condiciones que modifiquen los requerimientos | **P** |
| 7 | Incluir soporte nutricional, vías de alimentación y referencias utilizadas para cada criterio | **P** |
| 8 | Documentar las guías, referencias y decisiones utilizadas | **P** |

---

### 14. Plataforma, acceso y aspectos comerciales/técnicos

> ⬜ **Sin marcar ningún estado — sección aún no evaluada.**

1. Definir alcance y funcionamiento de la versión web.
2. Definir el desarrollo de una aplicación para pacientes y su sincronización con el programa profesional.
3. Evaluar qué información podrá consultar el paciente y qué registros podrá completar (por ejemplo, porciones o seguimiento).
4. Definir permisos para que el paciente visualice el plan y comunique cambios o dificultades.
5. Revisar landing page, alojamiento/hosting y soporte técnico.
6. Estimar presupuesto y requisitos para publicación en App Store y Google Play.
7. Definir opciones de personalización para otros nutricionistas y alcance de licencias.
8. Aclarar propiedad intelectual, titularidad del desarrollo y posibilidades de protección del programa.

---

### 15. Incidencias y validaciones antes de dar por terminado un módulo

> ⬜ **Sin marcar ningún estado — sección aún no evaluada.**

1. Probar el flujo completo: crear paciente, completar ficha, guardar, cerrar y volver a abrir.
2. Comprobar que los cálculos coincidan con una revisión manual usando casos de prueba.
3. Probar casos adultos, pediátricos, adultos mayores, deportistas y pacientes hospitalizados.
4. Verificar que editar un dato actualice correctamente todos los apartados relacionados.
5. Verificar que eliminar o desmarcar una opción no borre información necesaria sin aviso.
6. Probar generación y descarga de PDF en pantalla y en impresión.
7. Registrar errores encontrados, pasos para reproducirlos y fecha de corrección.

---

### 16. Priorización sugerida para las reuniones

| Prioridad | Temas para revisar |
|---|---|
| 🔴 **Alta** | **Guardado de historias clínicas** · **errores antropométricos** · **porciones y equivalencias** · **coherencia del menú** · **tabla antropométrica** · **guardado individual de exámenes** · **riesgo nutricional** |

---

### 17. Control de acuerdos

Tabla con columnas **Temas para revisar | Prioridad | Medida | Ampliación**.
Solo se alcanzó a fotografiar parcialmente; se alcanzan a leer filas como:

- «Metas antropométricas, consultas, medidas educativas, biblioteca educativa, menú…»
- «Módulo hospitalario; aplicación…»
- «…soporte y comercialización…»

*(Sin marcas de estado visibles. Falta re-fotografiar esta página completa.)*

---

## 4. Página de notas manuscritas (foto aparte)

Transcripción literal de la hoja con acuerdos sueltos:

```
- Vista previa de doc. en fichas.
- Modificar en portada: error al lado de "próx. consulta"

  → Enviar:            (flecha resaltada en rosado)
  → modificaciones en puntos a mejorar
  → PDF con aporte de suplementos y fórmulas
  → Modificación en Plan para px pediátrico.
  → Revisar valor de ferritina
  → Enviar PDF con esp. sobre pax (px) hospitalizado
```

**Pendientes concretos que salen de esta hoja:**

| # | Acción | Estado |
|---|---|:--:|
| 1 | Vista previa de documentos en las fichas | ✅ hecho (29/12: `vistaPreviaPDF` + vista previa de página 1 en Fichas) |
| 2 | Corregir en portada el error al lado de «próx. consulta» | por hacer |
| 3 | Enviar: modificaciones en «puntos a mejorar» | por enviar |
| 4 | Enviar: PDF con aporte de suplementos y fórmulas | por enviar |
| 5 | Enviar: modificación en el Plan para paciente pediátrico | por enviar |
| 6 | Revisar valor de ferritina | por revisar |
| 7 | Enviar: PDF con esp. sobre paciente hospitalizado | por enviar |

---

## 5. Acciones concretas que faltan (síntesis)

### 📝 De la hoja de notas manuscritas (envíos y correcciones inmediatos)
1. Vista previa de los documentos en las fichas.
2. Corregir en la portada el error al lado de «próx. consulta».
3. **Enviar** las modificaciones de «puntos a mejorar».
4. **Enviar** el PDF con aporte de suplementos y fórmulas.
5. **Enviar** la modificación del Plan para paciente pediátrico.
6. Revisar el valor de ferritina.
7. **Enviar** el PDF con la sección específica de paciente hospitalizado.

### 🔴 Prioridad alta (marcada en la sección 16)
1. **Guardar historias clínicas** sin pérdida de datos (sección 1, items 4 y 5).
2. **Corregir errores antropométricos** y fórmulas (sección 2).
3. **Porciones e intercambios**: está en E, falta **validar** (sección 12).
4. **Coherencia del menú** (sección 4, item 12) y sugerencias automáticas (sección 5).
5. **Tabla antropométrica** (sección 2, item 16).
6. **Guardado individual de exámenes** (sección 6, item 7).
7. **Riesgo nutricional** (sección 1, item 13).

### 🟥 Bloques enteros sin iniciar
- **Sección 13 — Pacientes hospitalizados**: los 8 items en **P**.
- **Secciones 14 y 15**: 15 items **sin evaluar**.

### 🟦 Sección 8 — Consultas sucesivas: CERRADA en lo funcional (29/12/26)
- 6 items que estaban en **P** pasaron a **E** (numeración, conservación del historial,
  registro de cambios, traslado desde la consulta anterior, acuerdos y próximo control).
- Queda solo **validar con la clienta** (2 items ya estaban en **V**).

### 🟩 Sin items en **D** (30/12/26 — se cerraron los últimos 5)
- **Sección 3 — Anamnesis**: items 1, 2 y 6 → **E** (vocabulario único de
  medidas, `bebidas` en la comparación, subgrupos de proteínas, decisión del
  huevo y desglose por tipo).
- **Sección 2 — Antropométrica**: item 12 → **E** (figura corporal paramétrica
  con puntos de medición; los fixes previos de imagen ya estaban en E parcial).
- **Sección 9 — Fichas**: item 5 → **E** con **6 PDFs de poblaciones en
  borrador** (deportista, pediatría, adulto mayor, embarazo, lactancia y
  dietas vegetarianas/veganas) — *pendiente de validación de la nutricionista*.

### 🟦 Entregado pero **sin validar** (siguiente paso rápido)
- **Sección 8 completa** (6 items nuevos en E: numeración, historial, cambios, traslado, acuerdos y próximo control).
- **Sección 12 completa** (7 items en E).
- **Sección 1**: items 2 (edad automática), 4, 6 (advertencia al salir), 10, 13.
- **Sección 2**: item 12 — figura corporal paramétrica con puntos de medición (cintura, cadera, CB, pliegue tricipital y pantorrilla) + fixes previos (object-fit, caja alineada, edad por fecha del plan).
- **Sección 3**: items 1, 2, 3, 5, 6, 7, 8 y 11 (vocabulario de medidas, subgrupos, IDs/contradicciones, fuentes proteicas, desglose, preferencias, exclusión del generador, kcal/fila TOTAL/PDF). *Los 5 juicios clínicos quedaron resueltos con criterio estándar y documentados para su validación (ver nota de S3.3 y la sección 7).*
- **Sección 4**: items 4, 5, 6, 8, 11 y **13** (matriz §9 + aviso de coherencia).
- **Sección 5**: items 1, 3, 4 y **7** (objetivos sugeridos desde hallazgos).
- **Sección 6**: items 4, 5 (historial de exámenes) y 16.
- **Sección 9**: items 3 (fichas: cargar, vista previa y adjuntar), **5** (material por población — *6 PDFs en borrador, pendiente de validación*) y **6** (material entregado con fecha).
- **Sección 10**: items 2, 3 y **4** (filtros de sexo/población, orden y buscador en Fichas).
- **Sección 7**: ninguna (todo V/P).
- **Sección 11**: items 2 y 3.

### ⚠️ Items sueltos marcados en P en secciones ya avanzadas
- S1: ficha adaptable por tipo de paciente, antecedentes renales ampliados.
- S2: adultos mayores, pacientes postrados/amputados, botón «+» de meta futura, legibilidad de informes.
- S4: agregar/quitar tiempos de comida, merienda nocturna, coherencia del menú, presentación del plan.
- S6: diferenciar exámenes solicitados/disponibles, vincular hallazgos bioquímicos.
- S7: dosis/frecuencia/horario y consideraciones nutricionales.
- S11: corregir textos cortados y tablas desbordadas.

---

## 6. Observaciones sobre esta transcripción

- Las letras (P/D/E/V) se leyeron ampliando la columna de casillas de cada página; son **marcas manuscritas**.
- **Sección 6 (Parámetros clínicos y bioquímicos): verificada al 100 %** — los 20 estados coinciden con la revisión externa. Además se registraron las marcas gráficas: *rangos pediátricos* y *ferritina* encerrados en círculo, *proteína transportadora de retinol* subrayado, *marcadores de inflamación* resaltado en rosa y *hallazgos bioquímicos* resaltado en amarillo.
- **Hoja de notas manuscritas: corregida** con la revisión externa (ver sección 4).
- Items con posible duda de lectura que quedan por confirmar: **S2 item 8** (P/R), **S4 items 1–3** (una línea de continuación arrastra letra), **S8 item 5** (P/V) → *resuelto: S8.5 quedó en E tras verificar el código.*
- Las secciones **14, 15 y 17** no tienen ninguna marca de estado en las fotos.
- Falta re-fotografiar: **página de la sección 17 completa** y la **sección 6 completa** (el borde exterior de los items 7–20 queda cortado en una foto).

---

## 7. Notas de verificación 29/12/26 (revisión contra el código)

Items que estaban en **P** o **D** y se marcaron **E** tras revisar el código, con su evidencia:

| Item | Evidencia en el código |
|---|---|
| **S1.2** Edad automática | `utils/edadPaciente.ts`: `calcularEdadDetallada` (años + meses), `edadTexto` ("5 años y 3 meses") usado en 14 lugares (lista, seguimiento, plan, PDFs) + `actualizarEdadesHistoriasClinicas()` recalcula al iniciar. *Matiz: aún no muestra **días** en menores de 1 año.* |
| **S1.6** Advertencia al salir | Hook `utils/useUnsavedChanges.ts` usado en **historia clínica**, **antropometría** y **plan** con el mensaje "Tienes datos sin guardar…". |
| **S3.7** Preferencias sin perderse | `marketplace`: handlers dedicados `handlePreferencias/aversionesAlimentosChange` + botón **"Guardar preferencias y aversiones"** (`guardarSeccion`) que persiste sin salir de la página. |
| **S3.8** Excluir del generador ⭐ | `planDefaults.ts`: `parsearAversiones` + `filtrarPorAversiones` en `opcionesDeSlotMenu` y `regenerarMenuDesdeSlots`; `renderPorcionesPDF.ts` oculta alimentos en las páginas 11–15. Fix aplicado: *lacteos ya no se ocultan por aversión*. *Matiz pendiente: la lista `aversionesAlimentos` (alimentos marcados) aún no alimenta el generador — solo el campo de texto «Aversiones».* |
| **S5.1** Síntomas → puntos a mejorar | `plan/index.tsx`: `calcularSugerenciasDisponibles()` y `aplicarSugerencias()` combinan `sugerirPuntosMejorar` + `sugerirPuntosSintomatologia` → selector con aprobación → `pagina4.puntos` sin duplicados. |
| **S5.3** Bristol | `BRISTOL_SUGERENCIAS` en `sugerenciasPagina4` (punto de Bristol primero) + `REGLAS_SINTOMAS` con rangos de Bristol + escala completa en la consulta. |
| **S5.4** Estreñimiento/diarrea | `data/sintomatologia.ts`: reglas «Estreñimiento / Bristol 1–2» y «Diarrea / Bristol 6–7» con disparadores por síntoma y por Bristol. |
| **S6.5** Historial de exámenes | `ExamenBioquimicoPanel`: "Guardar ficha" → `historial` persistido en `paciente.examenesBioquimicos.historial` + lista "Historial de exámenes" con Ver detalles/Editar. |
| **S8.1–8.8** (6 items) | Ver detalle en la sección 8 de este documento. |
| **S9.3** Fichas | Carga (`type="file"` + IndexedDB), **vista previa de página 1** (`vistaPreviaPDF.ts`), selección `fichasSeleccionadas` y adjunte al PDF del plan (`fichasPatologias` en `generarPlanNutricional`). |
| **S10.2 / S10.3** | Módulo **Calendario**: agenda con consultas + cumpleaños por día, "Ver agenda semanal", resumen "consultas ni cumpleaños para este día". |
| **S3.3** (30/12) | 13 IDs muertos corregidos en `equivalenciasPorciones.ts` (quinoa/maní/chía/dulce_lechoza/galletas_saladas + etiquetas); morcilla factor 1→2 y almejas 6→0.25 (contradicciones resueltas); `alimentos/index` y `ModalDetalleAlimento` ya **no fuerzan `cantidad:1`** al guardar (se conservan porciones curadas como "¾ taza 150g"). *Los 5 juicios clínicos quedaron **resueltos y documentados** el 30/12/26 con
criterio estándar (huevo = carnes AG 2 unidades/1 porción; aguacate = 2
porciones de lípidos; pan francés = 1 porción; solo bebidas azucaradas cuentan
como azúcar; aceitunas → lípidos): **pendiente de validación de la
nutricionista**.* |
| **S3.11** (30/12) | Bug de kcal corregido: antes `(cant/1)×calorias` daba **15 600 kcal** con 80 g de arroz; ahora `porcionesTipicas×calorias` en badge, total y plan. Nuevo `kcalPorClave` → la columna del PDF **suma exactamente el TOTAL**. Fila **"Total del día"** (consumido/recomendado) agregada a la UI. |
| **S3.5** (30/12) | Bloque oculto con `{false && ...}` reaberrido en `plan/index`: fuentes de proteína, tipo de carbohidratos, horario y MUFA/PUFA; el estado ya fluía al texto del régimen (`prescripcion.ts:214-231`). |
| **S4.13** (30/12) | Matriz §9 (`REGLAS_COMIDA`) reactivada — antes sin ningún llamador: pescados/legumbres ya no se sugieren en desayuno. Corregida la sobre-exclusión (lácteos/frutas ahora aparecen en la comida principal). Aviso **⚠ "Fuera de las sugerencias para esta comida"** en texto libre. |
| **S5.7** (30/12) | Nuevo `plan/utils/objetivosDesdeHallazgos.ts`: metas por condición clínica + HbA1c + síntomas (sin conflicto) + hábitos/Bristol + meta antropométrica → botón **"Sugerir objetivos"** con selector múltiple, `origen` trazable y dedupe; solo agrega, nunca reemplaza. |
| **S9.6** (30/12) | `materialEntregado: {id, etiqueta, fecha}[]` en la historia clínica; botón **"Entregado"** por ficha en el Plan (persiste al instante, como `fichasPatologias`); lista con fecha en **Historia Clínica** y línea en el **PDF de consulta**. |
| **S10.4** (30/12) | Pacientes: filtros de **sexo** y **población objetivo** (17 poblaciones) + **orden** (A-Z / próxima consulta / última atención desde `historialConsultas`). Fichas: **buscador** por etiqueta/tipo/población/ámbito/medicamento con contador "N de M". |
| **S2.12** (30/12) | Nuevo `utils/figuraCorporalSVG.ts`: silueta **paramétrica** (sexo + proporciones pediátricas por edad) con **puntos de medición** etiquetados y valorados — cintura, cadera, CB, pliegue tricipital y pantorrilla (muestra "—" cuando falta medir). Se inyecta en la **página 3 del plan** en el área reservada (0,272 → 250×458 px, por debajo del título "Estado nutricional actual") y **cubre la ilustración genérica** de la plantilla; los menores de 20 años conservan la imagen de su rango de edad. Verificado midiendo el DOM: la caja tapa la imagen (contenido opaco x107-230, y286-632) y no toca el título (termina en y242). |
| **S3.1** (30/12) | `normalizarMedida` reescrita con **sinónimos/plurales/abreviaturas** (tazas→taza, cucharadas/cdas→cda, gramos→g, onzas→oz, sin acentos) + cantidades iniciales ("4 cdas"); `calcularPorciones`, `cantidadDefaultPorMedida` y el select de medidas comparan **siempre normalizando** (antes "unidad" vs "unidades" daba 0 porciones). **`bebidas` entra a `GRUPOS_COMPARACION`** (10 grupos, fila con recomendación "Libre", excluida del TOTAL) y a la "Alimentación actual" del plan. |
| **S3.2** (30/12) | Campo `subgrupo` en todas las proteínas (res, cerdo, aves, pescados, mariscos, huevo, embutidos, vísceras, suplementos, legumbres, soya) + `SUBGRUPOS_PROTEINA` y `subgrupoDeAlimento()`; el recordatorio muestra **"Subgrupo: …"** por alimento. **Decisión del huevo**: 2 unidades = 1 porción de carnes AG (coincide con el menú del plan) y kcal corregida a 140 para 2 huevos (antes 35). |
| **S3.6** (30/12) | Nuevo `utils/desgloseProteinas.ts`: agrega porciones y kcal por subgrupo → panel **"Fuentes proteicas"** en el resumen del recordatorio y tabla **"Fuentes proteicas — desglose por tipo"** en el PDF de anamnesis. |
| **S9.5** (30/12) | `FICHAS_POBLACIONES` (6 fichas) + semilla en IndexedDB (`tipo: "poblacion"`, clave de seed propia) + `scripts/generarFichasPoblaciones.js` que genera los PDFs en `public/fichas-patologias/`. Aparecen en la vista **Fichas** como predeterminadas y se **sugieren en el Plan** por población del paciente (varias poblaciones por ficha vía catálogo). **⚠ Borradores: pendiente de validación de la nutricionista.** |

### Items verificados que SIGUEN pendientes (confirmados, no marcados por error)

| Item | Por qué sigue en P/D |
|---|---|
| **S1.7** Ficha adaptable por tipo de paciente | No existe ficha diferenciada por contexto. |
| **S2.10** Botón «+» de meta por parámetro ⭐ | Solo hay un campo de texto único `metas` en antropometría. |
| **S4.9 / S4.10** Tiempos de comida y merienda nocturna | El tipo `Comida` está fijo en 5 valores (`desayuno…cena`); no hay alta/baja de tiempos ni merienda nocturna. |
| **S6.6** Exámenes solicitados vs disponibles | El panel solo ofrece disponibilidad **Sí/No** (el valor "pendientes" existe en el tipo pero no en la UI). |
| **S7.3 / S7.4** Dosis e interacciones | La base registra identificador/nombre; sin dosis-horario-vía ni interacciones farmacológicas. |
| **S13** Hospitalizados | Bloque completo sin iniciar. |
| **S14 / S15** | Sin evaluar (sin marcas en las fotos). |
