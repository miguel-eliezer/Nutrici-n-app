# Informe de análisis: migración de funcionalidades de historia clínica

**Proyecto referencia:** `C:\xampp2\htdocs\Protecto nuticionista2`  
**Proyecto actual:** `C:\xampp2\htdocs\Protecto nuticionista`  
**Fecha:** 25 de noviembre de 2026  
**Alcance:** comparación detallada para migrar formulario, guardado y PDF de la historia clínica. **No se migra código en este informe**, solo se identifican diferencias y se propone plan.

---

## 1. Archivos faltantes por copiar desde el proyecto referencia

### 1.1 Tipos centralizados
| Archivo referencia | Propósito | Destino sugerido |
|---|---|---|
| `src/views/admin/pacientes/types.ts` | Define `PacienteHistoria` y todos los tipos/labels de condiciones, medicamentos, suplementos, exámenes, valoración, población, ámbito, antecedentes, etc. | Copiar como `src/views/admin/pacientes/types.ts` |

Contenido clave de `types.ts` que no existe en el actual:
- `CondicionMedicaKey` (incluye `somp`, `otra`, `pendientePrecisar`).
- `MedicamentoRegistro`, `SuplementoRegistro`, `ExamenBioquimico`, `SituacionClinica`, `ValoracionNutricional`.
- `ExamenesBioquimicosState` (con `disponibilidad`, `examenes`, `historial`).
- `AmbitoAtencion`, `PoblacionObjetivo`, `CamposPoblacion`.
- `AntecedenteMedico`, `AntecedenteFamiliar`.
- Labels: `CONDICIONES_MEDICAS_LABELS`, `FACTORES_RIESGO_LABELS`, `TIPOS_SITUACION_CLINICA_LABELS`, `VIA_ADMINISTRACION_LABELS`, `ESTADO_MEDICAMENTO_LABELS`, etc.

### 1.2 Componentes estructurados de historia clínica
| Archivo referencia | Propósito | Destino sugerido |
|---|---|---|
| `src/views/admin/pacientes/components/AntecedentesMedicos.tsx` | Registro estructurado de antecedentes médicos/quirúrgicos (tipo, descripción, fecha, complicaciones, secuelas). | `src/views/admin/pacientes/components/AntecedentesMedicos.tsx` |
| `src/views/admin/pacientes/components/AntecedentesFamiliares.tsx` | Registro estructurado de antecedentes familiares (condición, parentesco, edad diagnóstico, observaciones). | `src/views/admin/pacientes/components/AntecedentesFamiliares.tsx` |
| `src/views/admin/pacientes/components/SituacionClinica.tsx` | Registro estructurado de situación clínica actual (hospitalización, cirugía, infección, sepsis, etc.). | `src/views/admin/pacientes/components/SituacionClinica.tsx` |
| `src/views/admin/pacientes/components/RegistroMedicamentos.tsx` | Registro estructurado de medicamentos con búsqueda en catálogo, vía, estado, dosis, frecuencia, horario, prescriptor. | `src/views/admin/pacientes/components/RegistroMedicamentos.tsx` |
| `src/views/admin/pacientes/components/RegistroSuplementos.tsx` | Registro estructurado de suplementos con búsqueda en catálogo, dosis, frecuencia, horario, duración, objetivo. | `src/views/admin/pacientes/components/RegistroSuplementos.tsx` |
| `src/views/admin/pacientes/components/ExamenBioquimico.tsx` | Gestión de exámenes bioquímicos: disponibilidad, parámetros, resultados, unidades, interpretación, adjuntos, historial y "perfil 20". | `src/views/admin/pacientes/components/ExamenBioquimico.tsx` |
| `src/views/admin/pacientes/components/ValoracionNutricional.tsx` | Valoración nutricional con estados (`no_evaluado`, `sin_hallazgos`, `hallazgo_presente`, `dato_desconocido`) y 12 factores de riesgo con detalles. | `src/views/admin/pacientes/components/ValoracionNutricional.tsx` |
| `src/views/admin/pacientes/components/SelectorAlimentosMaestra.tsx` | Selector maestro de alimentos por grupos para preferencias/aversiones (usa `data/alimentos`). | `src/views/admin/pacientes/components/SelectorAlimentosMaestra.tsx` |

### 1.3 Catálogos de datos
| Archivo referencia | Propósito | Destino sugerido |
|---|---|---|
| `src/data/medicamentos.ts` | Catálogo de medicamentos con principio activo, interacciones fármaco-nutriente, precauciones, consideraciones nutricionales, funciones de búsqueda. | `src/data/medicamentos.ts` |
| `src/data/suplementos.ts` | Catálogo de suplementos con composición, indicaciones, contraindicaciones, precauciones, funciones de búsqueda. | `src/data/suplementos.ts` |

### 1.4 Utilidad de edad
| Archivo referencia | Propósito | Destino sugerido |
|---|---|---|
| `src/utils/edad.ts` | Calcula edad con `calcularEdad`, `edadParaPaciente`, `edadAnios`; devuelve objeto con años, meses, días y textos pediátricos. | Reemplazar o complementar `src/utils/edadPaciente.ts` |

> **Nota:** el actual usa `utils/edadPaciente.ts` (`calcularEdadDetallada`, `edadAnios`, `edadTexto`). El referencia usa `utils/edad.ts` (`calcularEdad`, `edadParaPaciente`, `edadAnios`). Si se copian los componentes del referencia, hay que unificar la firma de `edadAnios` porque el referencia acepta `(paciente, fechaEvaluacion)` mientras el actual acepta `(fechaNacimiento, edad)`.

---

## 2. Archivos actuales que deben modificarse

### 2.1 Formulario de historia clínica
| Archivo actual | Cambios requeridos |
|---|---|
| `src/views/admin/marketplace/index.tsx` | Reemplazar el estado anónimo por `PacienteHistoria`; importar tipos y componentes del referencia; añadir handlers para `antecedentesMedicos`, `antecedentesFamiliares`, `situacionClinicaActual`, `medicamentosRegistro`, `suplementos`, `examenesBioquimicos`, `valoracionNutricional`, `ambitoAtencion`, `poblacionObjetivo`, `camposPoblacion`, `condicionesActivas`, `detallesCondiciones`, `preferenciasAlimentos`, `aversionesAlimentos`, `frecuenciaAlimentos`, `frutasFrecuentes`, `verdurasFrecuentes`, `hidratacion` extendida, `sintomas` extendidos, etc. |

Detalles específicos del marketplace actual que cambian:
- El estado local usa un objeto literal sin tipo (`useState({...})`) con campos propios como `representante`, `antecedentesClinicos`, `situacionClinica`, `parametrosBioquimicos`, `evaluarProtVisceral`, `objetivoHbA1c`.
- Debe migrarse a `PacienteHistoria` con `deepMerge(PACIENTE_DEFAULT, found)` como en el referencia.
- Añadir barra de progreso y navegación por secciones (`datos`, `antecedentes`, `estilo`, `rutina`, `alimentacion`, `clinicos`, `objetivos`) que ya existe en el referencia.
- Incluir el componente `EmailField` ya existe en ambos, se puede conservar.

### 2.2 Vista de lectura / impresión
| Archivo actual | Cambios requeridos |
|---|---|
| `src/views/admin/pacientes/HistoriaNutricional.tsx` | Actualizar la interfaz `HistoriaClinica` a `PacienteHistoria`; renderizar los nuevos componentes estructurados (antecedentes médicos/familiares, situación clínica, medicamentos, suplementos, exámenes bioquímicos, valoración nutricional, ámbito/población, campos poblacionales). |

Cambios visuales específicos:
- Añadir tarjeta de **Ámbito y población**.
- Añadir tarjeta de **Hidratación**.
- Añadir tarjeta de **Datos por población** (pediátrico, adolescente, adulto mayor, embarazo, lactancia).
- Reemplazar listado simple de medicamentos por tarjetas estructuradas con vía, frecuencia, estado, etc.
- Añadir sección de **Suplementos**.
- Añadir sección de **Exámenes bioquímicos** (activos + historial + adjuntos).
- Añadir sección de **Valoración nutricional y factores de riesgo**.
- Añadir sección de **Antecedentes médicos estructurados** y **Antecedentes familiares estructurados**.
- Añadir sección de **Situación clínica actual**.

### 2.3 Generadores PDF
| Archivo actual | Cambios requeridos |
|---|---|
| `src/utils/generarPDFConsulta.ts` | Añadir secciones para medicamentos estructurados, suplementos, exámenes bioquímicos, valoración nutricional, antecedentes estructurados, situación clínica, ámbito/población, campos poblacionales. Actualizar helpers para leer `PacienteHistoria`. |
| `src/utils/generarPDFConsultaNutricional.ts` | Es un PDF de consulta/seguimiento, no de historia clínica completa. No requiere cambios forzosos, pero conviene revisar que los nombres de campos coincidan si se refactoriza el tipo de paciente. |

### 2.4 Datos/utilidades del actual
| Archivo actual | Cambios requeridos |
|---|---|
| `src/utils/edadPaciente.ts` | Unificar con `utils/edad.ts` del referencia para que `edadAnios` y `edadTexto`/`edadParaPaciente` tengan firma compatible. |
| `src/data/alimentos.ts` | Verificar compatibilidad con `SelectorAlimentosMaestra` del referencia. El referencia usa `Alimento { id, nombre, grupo, subgrupo? }` y `GRUPOS` sin `lipidos`. El actual tiene `lipidos` además de `grasas`. Se debe revisar que el selector funcione con ambos catálogos o unificarlos. |
| `src/data/condicionesClinicas.ts` | El actual tiene `CondicionClinicaDef` con `activaEvaluacionProteica` y `precargarDesde`. El referencia no usa este archivo en `marketplace`; en su lugar usa `types.ts`. Se puede conservar para otras vistas, pero no es necesario en la historia clínica si se migra al modelo del referencia. |
| `src/data/parametrosBioquimicos.ts` | El actual tiene definiciones de marcadores proteicos viscerales (`MARCADORES_PROTEICOS_VISCERALES`, `PCR_DEF`, grupos bioquímicos). El referencia no usa este archivo; su componente `ExamenBioquimico` tiene lista propia `PARAMETROS_EJEMPLO` y `PERFIL_20`. Decidir si se migra el catálogo o se conserva para lógica futura. |
| `src/data/medicamentosComunes.ts` | Catálogo simple de `{value, label}`. El referencia lo reemplaza por `data/medicamentos.ts` con estructura mucho más rica. Se puede deprecar o mantener para compatibilidad del componente `ModalSelectMedicamentos`. |

### 2.5 Rutas (opcional)
| Archivo actual | Cambios requeridos |
|---|---|
| `src/routes.tsx` | El actual tiene rutas adicionales (`Seguimiento`, `Consultas`, `FichasPatologias`, `AlimentosPage`, `Calendario`) que no están en el referencia. No es necesario modificarlas, pero hay que asegurar que la ruta de edición de historia (`/admin/paciente/editar/:id`) siga funcionando. |

---

## 3. Campos y funcionalidades nuevas a añadir (del referencia)

### 3.1 Datos generales
- `ambitoAtencion`: multiselect (`clinica_hospitalaria`, `aps`, `consulta_privada`, `nutricion_deportiva`, `otro`).
- `poblacionObjetivo`: multiselect (`adulto`, `pediatrico`, `adolescente`, `adulto_mayor`, `embarazo`, `lactancia`).
- `camposPoblacion`: datos específicos según población seleccionada:
  - Pediátrico: `pesoNacimiento`, `tallaNacimiento`, `semanasGestacion`, `prematuro`, `tipoMedicion`, `responsableCuidado`.
  - Adolescente: `etapaDesarrollo`, `observaciones`.
  - Adulto mayor: `polifarmacia`, `riesgoCaidas`, `dependenciaFuncional`, `observaciones`.
  - Embarazo: `semanasGestacion`, `fechaUltimaMenstruacion`, `numeroGestas`, `numeroPartos`, `observaciones`.
  - Lactancia: `mesesLactancia`, `tipoLactancia`, `observaciones`.

### 3.2 Antecedentes estructurados
- `antecedentesMedicos`: array de `{ id, tipo, descripcion, fecha?, anio?, complicaciones?, secuelas? }`.
- `antecedentesFamiliares`: array de `{ id, condicion, otraCondicion?, parentesco, edadDiagnostico?, observaciones? }`.

### 3.3 Situación clínica actual
- `situacionClinicaActual`: array de `{ id, tipo, fecha?, motivo?, servicio?, diagnostico?, observaciones? }`.
- Tipos: hospitalización, cirugía reciente/programada, infección activa, sepsis, traumatismo, quemaduras, estrés metabólico, enfermedad aguda descompensada, otra.

### 3.4 Condiciones activas y detalles
- `condicionesActivas`: `Partial<Record<CondicionMedicaKey, boolean>>`.
- `detallesCondiciones`: `Partial<Record<CondicionMedicaKey, { estadio?, datos?, observaciones? }>>`.

### 3.5 Medicamentos estructurados
- `medicamentosRegistro`: array de `MedicamentoRegistro` con:
  - `principioActivo`, `marca`, `dosis`, `unidad`, `via`, `frecuencia`, `horario`.
  - `fechaInicio`, `fechaFin`, `tratamientoContinuo`.
  - `motivo`, `estado`, `prescriptor`, `observaciones`.
  - `esCatalogado`, `catalogoId`, `pendienteCatalogacion`.
- Integración con catálogo `data/medicamentos.ts` que muestra consideraciones nutricionales e interacciones.

### 3.6 Suplementos estructurados
- `suplementos`: array de `SuplementoRegistro` con:
  - `nombre`, `marca`, `composicion`, `dosis`, `frecuencia`, `horario`, `duracion`, `objetivo`, `indicacion`, `observaciones`.
  - `esCatalogado`, `catalogoId`, `pendienteCatalogacion`.
- Integración con catálogo `data/suplementos.ts`.

### 3.7 Exámenes bioquímicos
- `examenesBioquimicos`: objeto `ExamenesBioquimicosState`:
  - `disponibilidad`: `si | no | pendientes | no_dispone`.
  - `examenes`: array de exámenes con `parametro`, `resultado`, `unidad`, `interpretacion`, `fecha`, `laboratorio`, `observaciones`, `archivo`, `archivoNombre`.
  - `historial`: archivos de exámenes anteriores.
- Funcionalidad de adjuntar archivo (imagen/PDF en base64).
- Botón "Cargar perfil 20".
- Botón "Archivar resultados actuales".

### 3.8 Valoración nutricional
- `valoracionNutricional`: objeto con:
  - `evaluado`: `no_evaluado | sin_hallazgos | hallazgo_presente | dato_desconocido`.
  - `tieneRiesgo`.
  - `factores`: 12 factores de riesgo (`perdidaPeso`, `disminucionIngesta`, `perdidaMuscular`, `reduccionGrasa`, `edemasAscitis`, `aumentoRequerimientos`, `perdidasAumentadas`, `alteracionDeglucionMasticacion`, `alteracionGastrointestinal`, `riesgoCribado`, `sospechaDesnutricion`, `otro`).
  - Detalles específicos para pérdida de peso, disminución de ingesta y pérdida muscular.

### 3.9 Alimentación
- `frecuenciaAlimentos`: días/semana por grupo y cuáles.
- `frutasFrecuentes`: array de IDs de frutas.
- `verdurasFrecuentes`: `{ vecesSemana, cuales }`.
- `preferenciasAlimentos` / `aversionesAlimentos`: arrays de IDs desde `data/alimentos` usando `SelectorAlimentosMaestra`.

### 3.10 Hábitos y síntomas extendidos
- `habitos`: añadir campo `cantidad` a cada hábito.
- `sintomas`: añadir `nauseas`, `vomitos`, `distension`, `dolorAbdominal`, `diarrea`, `estrenimiento`, `otros`.
- `hidratacion`: `{ cantidad, unidad, tipoBebida, estimacionTotal }`.
- `frecuenciaEvacuaciones`, `detallesSintomas`.

### 3.11 Entrenamientos extendidos
- `entrenamientos`: añadir `intensidad`, `horario`, `observaciones`, `esEstructurado`.

### 3.12 Rutina diaria extendida
- `rutinaDiaria`: añadir `otrasComidas` (array con `id`, `nombre`, `hora`, `regularidad`), `intervaloEntreComidas`, `ingestaNocturna`, `relacionEntrenamiento`.

### 3.13 Objetivos estructurados
- `objetivos`: array de `{ id, texto, prioridad, fecha }` en lugar de solo string.
- Sugerencias automáticas basadas en condiciones activas y medicamentos (ver función `objetivosSugeridos` en el referencia).

### 3.14 Guardado con historial de consultas
- El referencia guarda un `historialConsultas` con snapshot del paciente en cada guardado.
- Drafts automáticos en `localStorage` (`historiaClinicaDraft_<id>` / `historiaClinicaDraft_nuevo`).

---

## 4. Campos y funcionalidades actuales que deben conservarse

### 4.1 Datos del paciente
- `nombre`, `cedula`, `edad`, `sexo`, `fechaNacimiento`, `telefono`, `email`, `ocupacion`.
- **Campo `representante`**: el actual lo muestra condicionalmente si la edad es < 20 años. El referencia no lo tiene. Se recomienda conservarlo como campo opcional en `PacienteHistoria`.

### 4.2 Motivo y comentarios
- `motivoConsulta`, `comentariosExtra`.

### 4.3 Antecedentes quirúrgicos libres
- `antecedentesQuirurgicos` (textarea libre). El referencia lo mantiene junto a `antecedentesMedicos` estructurados.

### 4.4 Patologías personales y familiares (checklist)
- `app` y `apf` con las condiciones médicas actuales. El referencia amplía la lista con `somp`, `otra`, `pendientePrecisar`.
- Condiciones adicionales del actual (`enfermedadHepatica`, `enfermedadCardiovascular`, `anemia`, `cancer`, `insuficienciaCardiaca`, `enfermedadesCronicasAvanzadas`) deben incorporarse al `CondicionMedicaKey` del referencia o manejarse como `otra`/`pendientePrecisar`.

### 4.5 Tipo de paciente y convenio
- `tipoPaciente` (`sitssa` | `privado`) y `convenio`.

### 4.6 Rutina diaria básica
- Horarios de despertar, comidas y dormir; actividades del día.

### 4.7 Entrenamientos básicos
- `tipo`, `duracionMin`, `diasSemana`.

### 4.8 Hábitos básicos
- `tabaco`, `alcohol`, `ejercicio`, `agua` con `activo`/`frecuencia`.
- **Nota:** el actual tiene un control especial para agua (cantidad + unidad vasos/ml). El referencia usa `cantidad` genérica. Se puede conservar la UX del actual para agua.

### 4.9 Síntomas básicos
- `reflujo`, `cefalea`, `colorOrina`.
- `ansiedadAlimentaria`: el actual la guarda como string (`nunca`, `a_veces`, `frecuente`, `siempre`) y también como objeto `{ activo, momentos, vecesSemana }`. El referencia solo usa el objeto. Hay que migrar datos legacy.
- `calidadSueno`: el actual la guarda como string y como objeto `{ horas, calidad }`. El referencia usa el objeto.
- `escalaBristol`, `escalaBristolObs`: el referencia no tiene `escalaBristolObs`. Conservar campo opcional.

### 4.10 Medicamentos legacy
- `medicamentos` (string libre usado por `ModalSelectMedicamentos`). El referencia lo conserva como "Resumen libre legacy (opcional)".

### 4.11 Alergias, intolerancias, preferencias, aversiones
- Los cuatro campos string actuales se mantienen; el referencia los complementa con selects maestros de alimentos.

### 4.12 Sincronización Tauri
- El actual llama `vaciarPendientesAsync()` tras guardar. El referencia no lo tiene. **Conservar** esta llamada en la migración para no perder la persistencia en escritorio.

### 4.13 Generador PDF adicional
- `src/utils/generarPDFConsultaNutricional.ts` genera PDF de seguimiento/consulta. No eliminar; mantener funcional.

### 4.14 Manejo de errores de almacenamiento
- El actual tiene `esErrorDeEspacio()` y mensaje específico cuando `localStorage` está lleno. Conservar.

---

## 5. Recomendación de estrategia de migración

### Fase 0: Preparación y análisis de datos
1. Hacer respaldo completo del proyecto actual (`Protecto nuticionista`).
2. Revisar localStorage de usuarios existentes: exportar `historiasClinicas` de un navegador de prueba para validar migración de datos.
3. Definir si se hará migración "big bang" o incremental por sección.

### Fase 1: Infraestructura de tipos y catálogos
1. Copiar `src/views/admin/pacientes/types.ts` del referencia.
2. Extender `PacienteHistoria` con campos propios del actual que no existen:
   - `representante?: string`
   - `escalaBristolObs?: string`
   - Opcionalmente ampliar `CondicionMedicaKey` con las condiciones extra del actual.
3. Copiar `src/data/medicamentos.ts` y `src/data/suplementos.ts`.
4. Crear/adaptar `src/utils/edad.ts` para que sea compatible con ambos usos, o modificar los componentes del referencia para que usen `edadPaciente.ts`.

### Fase 2: Componentes estructurados
1. Copiar la carpeta `src/views/admin/pacientes/components/` completa del referencia.
2. Verificar que todos los imports usen rutas relativas o alias correctos (`data/medicamentos`, `data/suplementos`, `views/admin/pacientes/types`).
3. Ajustar `SelectorAlimentosMaestra` si el `data/alimentos.ts` del actual difiere (grupo `lipidos`).

### Fase 3: Formulario (`marketplace/index.tsx`)
1. Reemplazar el estado por `PacienteHistoria` y `PACIENTE_DEFAULT`.
2. Importar y usar los nuevos componentes.
3. Añadir secciones nuevas: ámbito/población, campos población, antecedentes estructurados, situación clínica, medicamentos/suplementos estructurados, exámenes bioquímicos, valoración nutricional, frecuencia de consumo extendida, selector maestro de alimentos.
4. Mantener campos actuales: `representante`, `escalaBristolObs`, resumen legacy de medicamentos.
5. Mantener llamada a `vaciarPendientesAsync()` tras guardar.
6. Mantener manejo de errores de `localStorage`.

### Fase 4: Vista de lectura (`HistoriaNutricional.tsx`)
1. Reemplazar `HistoriaClinica` por `PacienteHistoria`.
2. Renderizar todas las nuevas secciones.
3. Conservar visualización de `representante` y `escalaBristolObs`.
4. Ajustar el componente `AnamnesisCard` si el actual guarda la frecuencia de consumo con estructura diferente.

### Fase 5: PDF
1. Actualizar `generarPDFConsulta.ts` para incluir:
   - Ámbito y población.
   - Antecedentes médicos/familiares estructurados.
   - Situación clínica actual.
   - Condiciones activas + detalles.
   - Medicamentos/suplementos estructurados.
   - Exámenes bioquímicos.
   - Valoración nutricional.
   - Hidratación extendida.
   - Preferencias/aversiones por IDs de alimentos.
2. No modificar `generarPDFConsultaNutricional.ts` salvo para compatibilidad de tipos.

### Fase 6: Migración de datos existentes
1. Escribir función de normalización que al cargar una historia antigua:
   - Rellene campos nuevos con valores por defecto (`deepMerge`).
   - Convierta `ansiedadAlimentaria` string a objeto si es necesario.
   - Convierta `calidadSueno` string a objeto si es necesario.
   - Mapee condiciones clínicas antiguas (`antecedentesClinicos.condiciones`) a `condicionesActivas` o `app` según corresponda.
2. Probar con datos reales antes de desplegar.

### Fase 7: Pruebas
1. Compilar TypeScript y corregir errores de tipos.
2. Probar flujo completo: crear, editar, guardar, recargar, ver historia, descargar PDF.
3. Probar migración de datos antiguos.
4. Probar modo Tauri (si aplica) para confirmar persistencia.

---

## 6. Riesgos y consideraciones

### 6.1 Pérdida o inconsistencia de datos históricos
- **Riesgo:** los pacientes existentes tienen campos como `situacionClinica`, `antecedentesClinicos`, `parametrosBioquimicos`, `evaluarProtVisceral`, `objetivoHbA1c` que no existen en el nuevo modelo.
- **Mitigación:** mantenerlos como campos opcionales legacy en `PacienteHistoria` o migrarlos a los nuevos campos con función de normalización. Nunca eliminar campos antiguos sin migrar.

### 6.2 Incompatibilidad de utilidades de edad
- **Riesgo:** `edadAnios` en el actual recibe `(fechaNacimiento, edad)`; en el referencia recibe `(paciente, fechaEvaluacion)`. Los componentes del referencia usan `edadAnios(paciente)`.
- **Mitigación:** unificar la firma antes de compilar. La opción más limpia es adoptar la utilidad `utils/edad.ts` del referencia y actualizar los pocos usos del actual.

### 6.3 Diferencias en catálogo de alimentos
- **Riesgo:** el actual tiene el grupo `lipidos`; el referencia no. `SelectorAlimentosMaestra` itera `Object.keys(GRUPOS)`, por lo que si el `data/alimentos.ts` actual tiene `lipidos` sin alimentos no falla, pero si hay alimentos en `lipidos` se mostrarán con el label faltante.
- **Mitigación:** agregar `lipidos` al `GRUPOS` del referencia o fusionar ambos catálogos.

### 6.4 Campos `ansiedadAlimentaria` y `calidadSueno` con tipos mixtos
- **Riesgo:** en el actual pueden ser `string` u `object` según la versión en que se guardaron. El referencia asume siempre objeto.
- **Mitigación:** normalizar al cargar: si es string, convertir a `{ activo: valor !== "nunca", ... }` según corresponda.

### 6.5 Rutas adicionales del actual
- **Riesgo:** el actual tiene módulos (`Consultas`, `Seguimiento`, `FichasPatologias`, `AlimentosPage`, `Calendario`) que no están en el referencia y que pueden depender de la estructura de paciente actual.
- **Mitigación:** al extender `PacienteHistoria` con campos legacy, estos módulos seguirán funcionando. Revisar imports de tipos si se crea `types.ts`.

### 6.6 Sincronización Tauri
- **Riesgo:** el referencia no incluye `vaciarPendientesAsync`. Si se omite, las versiones de escritorio no persistirán en archivos.
- **Mitigación:** conservar la llamada en `guardarHistoria` del `marketplace/index.tsx` actual.

### 6.7 Tamaño de `localStorage`
- **Riesgo:** nuevos campos estructurados + historial de consultas + adjuntos base64 pueden llenar `localStorage`.
- **Mitigación:** conservar el manejo de `QuotaExceededError` del actual; considerar no guardar adjuntos en base64 en `localStorage` o implementar límite.

### 6.8 Dependencias de componentes compartidos
- **Riesgo:** componentes como `Checkbox`, `InputField`, `ModalSelect`, `ConfirmDialog`, `Card` pueden tener APIs ligeramente diferentes entre proyectos.
- **Mitigación:** verificar cada import tras copiar; los componentes del referencia usan principalmente props básicas (`checked`, `onChange`) que suelen ser compatibles.

### 6.9 PDF legacy
- **Riesgo:** `generarPDFConsulta.ts` actual asume campos antiguos. Si se cambia el tipo sin actualizar el PDF, la impresión fallará o mostrará datos incompletos.
- **Mitigación:** incluir la actualización del PDF como parte obligatoria de la migración.

### 6.10 Complejidad de la interfaz
- **Riesgo:** el formulario del referencia es considerablemente más largo y con más secciones; puede afectar la experiencia en dispositivos móviles.
- **Mitigación:** la barra de progreso y navegación por secciones del referencia mitiga esto; probar en resoluciones objetivo.

---

## Resumen ejecutivo

Para migrar las funcionalidades de historia clínica del referencia al proyecto actual se deben **copiar principalmente**:

1. `src/views/admin/pacientes/types.ts`
2. `src/views/admin/pacientes/components/*.tsx` (8 componentes)
3. `src/data/medicamentos.ts` y `src/data/suplementos.ts`
4. `src/utils/edad.ts` (o adaptar `edadPaciente.ts`)

Y **modificar**:

1. `src/views/admin/marketplace/index.tsx` (formulario)
2. `src/views/admin/pacientes/HistoriaNutricional.tsx` (vista)
3. `src/utils/generarPDFConsulta.ts` (PDF)
4. `src/utils/edadPaciente.ts` (compatibilidad)

La migración debe ser **incremental y con migración de datos**, conservando campos propios del actual (`representante`, `escalaBristolObs`, resumen legacy de medicamentos) y la sincronización Tauri (`vaciarPendientesAsync`).
