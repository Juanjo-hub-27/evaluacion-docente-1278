# App web de Evaluación Anual de Desempeño Docente (Decreto Ley 1278 de 2002)

Documento de investigación, arquitectura y plan de desarrollo por fases.
Fecha: 21 de diciembre de 2026 (actualizado el 22 de diciembre de 2026). Repositorio destino: [`Juanjo-hub-27/evaluacion-docente-1278`](https://github.com/Juanjo-hub-27/evaluacion-docente-1278) (**público**).

### Decisiones confirmadas (22 de diciembre de 2026)
- **Repositorio:** nuevo y público (`Juanjo-hub-27/evaluacion-docente-1278`).
- **Alcance de uso:** aplicación pública y multiusuario abierta para todos los docentes (y evaluadores/rectores), con aislamiento de datos por usuario.
- **Anexos incluidos:** **Anexo 1** (*Glosario de competencias*), **Anexo 2** (*Tabla resumen de evidencias*) y **Anexo 5** (*Resumen de competencias, contribuciones, criterios y evidencias*).

---

## 1. Resumen rápido

- La evaluación anual de desempeño del Decreto 1278 valora **competencias**: **funcionales (70 %)** y **comportamentales (30 %)**.
- Las competencias funcionales de los docentes se agrupan en tres áreas de gestión: **Académica, Administrativa y Comunitaria**. El docente no tiene competencias del área Directiva.
- Al inicio del año, el docente y el rector **conciertan una contribución individual por cada competencia funcional** (8 en total para docentes) y eligen **3 de las 7 competencias comportamentales**.
- **Anexo 5 = «Resumen de competencias, contribuciones, criterios y evidencias»**. Se diligencia al inicio del año, en la entrevista de concertación. Registra la ponderación de cada área, las contribuciones, sus criterios y las evidencias previstas.
- **Anexo 2 = «Tabla resumen de evidencias»**. Es el índice de la **Carpeta de evidencias**. Se va llenando durante todo el año, cada vez que se incorpora una evidencia.
- Las contribuciones del Anexo 5 definen **qué evidencias** hay que reunir. Esas evidencias se archivan en la carpeta y se registran en el Anexo 2. Al final del año, el Anexo 5, el Anexo 2 y la carpeta **sustentan** la calificación.
- **Cambio normativo clave:** la Guía 31 (2008) habla de dos valoraciones (mitad y final de año). La **Directiva Ministerial 26 de 2010**, que recoge una sentencia del Consejo de Estado, establece que hay **una única calificación al final del año escolar**. Por eso el formato actual del MEN para el Anexo 5 tiene **una sola columna de «Evidencias»**.

---

## 2. Marco normativo

| Norma o documento | Qué aporta |
| --- | --- |
| **Decreto Ley 1278 de 2002** (Estatuto de Profesionalización Docente) | Art. 26: la carrera docente está ligada a la evaluación permanente. Art. 27: tipos de evaluación (periodo de prueba, ordinaria periódica de desempeño anual, competencias). Art. 32: la evaluación de desempeño es «la ponderación del grado de cumplimiento de las funciones y responsabilidades inherentes al cargo… y al logro de los resultados»; se hace al terminar cada año escolar a quien haya servido más de 3 meses; el responsable es el rector o director. Art. 33: instrumentos posibles. Art. 36: un docente con calificación inferior al 60 % durante dos años consecutivos es excluido del escalafón y retirado del servicio. |
| **Decreto 3782 de 2007** (compilado en el Decreto 1075 de 2015, arts. 2.4.1.5.1.x) | Reglamenta la evaluación anual de desempeño de los educadores del Decreto 1278. |
| **Guía Metodológica No. 31 (MEN, junio de 2008)** | Metodología, competencias, contribuciones, evidencias, etapas e instrumentos (Anexos 1 a 8). |
| **Directiva Ministerial No. 26 del 31 de agosto de 2010** | El evaluador «sólo emitirá una única calificación al finalizar el año escolar». Recomienda reuniones periódicas de seguimiento «sin que ello implique la emisión de una valoración parcial». |
| **Circular Ministerial No. 38 del 7 de diciembre de 2018** | Siguen vigentes los instrumentos aprobados por la CNSC en 2008, y también la Guía 31, «salvo las disposiciones que por pronunciamiento jurisprudencial no sean aplicables». |
| **Directiva Ministerial No. 004 del 23 de julio de 2026** | Solo para educadores con permiso sindical. Confirma las etapas de la Guía 31 y que «solo habrá una sola calificación definitiva». |

**Quiénes se evalúan:** docentes y directivos docentes del Decreto 1278 que superaron el periodo de prueba, están nombrados en propiedad y llevan mínimo 3 meses (continuos o discontinuos) en el establecimiento.

**Quién evalúa:** a los docentes y coordinadores, el rector o director rural. A los rectores y directores rurales, su superior jerárquico en la secretaría de educación.

---

## 3. Estructura de la evaluación según la Guía 31

### 3.1 Competencias funcionales (70 %)

Son las responsabilidades propias del cargo. El 70 % **se reparte entre las áreas de gestión** según las prioridades de desarrollo acordadas entre evaluador y evaluado (la suma siempre debe dar 70).

| Área de gestión | Competencias del **docente** | Competencias del directivo docente |
| --- | --- | --- |
| Directiva | — | Planeación y organización directiva; Ejecución |
| Académica | Dominio curricular; Planeación y organización académica; Pedagógica y didáctica; Evaluación del aprendizaje | Pedagógica y didáctica; Innovación y direccionamiento académico |
| Administrativa | Uso de recursos; Seguimiento de procesos | Administración de recursos; Gestión del talento humano |
| Comunitaria | Comunicación institucional; Interacción con la comunidad y el entorno | Comunicación institucional; Interacción con la comunidad y el entorno |

Ejemplo de ponderación de la Guía 31 (Tabla 5) para un docente: Académica 20 %, Administrativa 15 %, Comunitaria 35 % (total 70 %).

### 3.2 Competencias comportamentales (30 %)

Son transversales a las áreas de gestión y comunes a docentes y directivos. Se eligen **3 de las 7**:

1. Liderazgo
2. Relaciones interpersonales y comunicación
3. Trabajo en equipo
4. Negociación y mediación
5. Compromiso social e institucional
6. Iniciativa
7. Orientación al logro

Para las comportamentales **no se formulan contribuciones individuales**. Se valoran según las actuaciones intencionales del glosario (Anexo 1).

### 3.3 Contribuciones individuales

Definición de la Guía 31: «un resultado concreto y explícito, observable y medible, con el que se compromete el docente… durante el año objeto de evaluación, como aporte al cumplimiento de las metas institucionales».

Reglas de formulación (Recuadro 1):
- Se conciertan entre evaluador y evaluado.
- Son **ocho en total, una por cada competencia funcional**.
- Se redactan con brevedad y describen un resultado terminado al final del año.
- Estructura: **Verbo** (acción observable) + **Objeto** (resultado) + **Condición de calidad**.
- Ejemplo de la Guía 31 (Académica / Planeación y organización académica): «**Diseñar** *el plan anual de trabajo para su área* **basado en el PEI de la institución educativa**».
- Cada contribución lleva **criterios** (se recomiendan 2 o 3; son cuantitativos o cualitativos) y **evidencias**.

> Nota para la app: la Guía 31 **no trae un catálogo cerrado de contribuciones** para escoger. Trae un ejemplo y las actuaciones intencionales de cada competencia (Anexo 1). Por eso la app debe ofrecer un **banco de contribuciones sugeridas** (derivadas de las actuaciones intencionales, de ejemplos de la guía y de las que aporte el docente o la institución) y permitir también **escribir contribuciones propias**. Luego se conciertan con el rector.

### 3.4 Evidencias y Carpeta de evidencias

- Cada evaluado tiene una **Carpeta de evidencias**, que pueden consultar y enriquecer tanto el evaluado como el evaluador.
- **Documentales (D):** documentos escritos, fotos, videos. Ejemplos para docentes: plan anual de trabajo, certificaciones de cursos, resultados de estudiantes, muestras de trabajos, materiales didácticos, comunicaciones a padres.
- **Testimoniales (T):** percepciones de la comunidad, recogidas con encuestas, entrevistas, pautas de observación en clase o autoevaluación (Anexos 3 y 4 son modelos).
- Una misma evidencia puede sustentar más de una competencia.

### 3.5 Escala de calificación

| Categoría | Puntaje |
| --- | --- |
| Sobresaliente | 90 a 100 |
| Satisfactorio | 60 a 89 |
| No satisfactorio | 1 a 59 |

La Tabla 7 de la Guía 31 da los parámetros para calificar cada competencia según el cumplimiento de la contribución, los criterios y las actuaciones intencionales.

### 3.6 Etapas del proceso anual

1. **Planeación y preparación** (evaluador): equipo de apoyo, lineamientos de la secretaría, cronograma, identificación de evaluados y una carpeta de evidencias por evaluado.
2. **Concertación** (inicio del año, entrevista evaluador–evaluado): se diligencia el **Anexo 5** (el docente conserva una copia firmada). En el Protocolo (Anexo 6) se registran los datos, la ponderación de áreas, las contribuciones y las 3 comportamentales.
3. **Desarrollo y seguimiento durante el año**: recolección continua de evidencias, que se organizan en la carpeta y se registran en el **Anexo 2**. Se recomiendan reuniones periódicas de seguimiento, sin calificación parcial.
4. **Valoración final** (fin del año escolar): **una única calificación**, basada en las evidencias.
5. **Análisis y uso de resultados**: notificación y **Plan de Desarrollo Personal y Profesional**.
6. **Seguimiento individual e institucional** al plan de desarrollo.

---

## 4. Qué son exactamente los Anexos 2 y 5

### Anexo 2. Tabla resumen de evidencias

- **Propósito (Guía 31, sección 2.1.A):** «Para el manejo de los documentos y registros que se guardan en la Carpeta de evidencias, se debe utilizar el formato TABLA RESUMEN DE EVIDENCIAS (ANEXO 2)». El MEN lo describe como «Instrumento sugerido para la recolección y seguimiento de las evidencias».
- **Cuándo se diligencia:** durante todo el año, cada vez que se incorpora una evidencia a la carpeta.
- **Encabezado:** Establecimiento educativo, Código DANE, Nombre del evaluado y c.c., Nombre del evaluador y c.c.
- **Columnas:**

| Columna | Contenido |
| --- | --- |
| No. Folio | Número consecutivo de la evidencia en la carpeta |
| Fecha incorporación de la evidencia (dd/mm/aaaa) | Fecha en que se aportó |
| Tipo de evidencia (D: Documental; T: Testimonial) | D o T |
| Nombre de la evidencia | Ej.: plan de trabajo, informe, material pedagógico, proyecto de investigación, certificación, encuesta |
| Competencia que soporta | Competencias funcionales y comportamentales relacionadas con la evidencia |
| Firma | De quien consigna y valora la evidencia |

### Anexo 5. Resumen de competencias, contribuciones, criterios y evidencias

- **Propósito:** dejar por escrito lo concertado al inicio del proceso. El MEN lo describe como «Instrumento sugerido para la concertación de la evaluación de desempeño». Guía 31: en la entrevista inicial, evaluador y evaluado lo diligencian y «el docente o directivo docente debe conservar una copia firmada de este anexo».
- **Cuándo se diligencia:** al inicio del año escolar, en la concertación.
- **Tiene dos versiones:** Docente y Directivo docente.
- **Tabla «Competencias funcionales» (versión docente):**

| Columna | Contenido |
| --- | --- |
| Área de gestión: Área / % | Académica, Administrativa, Comunitaria, con su ponderación (%) |
| Competencia | Las 8 competencias funcionales del docente, agrupadas por área |
| Contribución individual | La contribución concertada para esa competencia |
| Criterios de evaluación | Los criterios acordados (2 o 3 recomendados) |
| Evidencias | Evidencias previstas. En la Guía 31 (2008) hay dos columnas, «Evidencias primera valoración» y «Evidencias segunda valoración». En el formato .doc vigente del MEN hay **una sola columna «Evidencias»**, coherente con la calificación única desde 2010. |

- **Tabla «Competencias comportamentales»:** Competencia (las 3 elegidas) y Evidencias.
- **Pie:** Nombre completo y firma con cédula del evaluado y del evaluador; ciudad y fecha de concertación.

**Recomendación para la app:** generar el Anexo 5 con el **formato vigente del MEN (una columna de evidencias)** y ofrecer como opción el formato de la Guía 31 (dos columnas). Así se evitan formatos desactualizados.

### 4.1 Cómo se relacionan las contribuciones con los Anexos 5 y 2

~~~mermaid
flowchart LR
  A[Guía 31 + Glosario Anexo 1<br/>competencias y actuaciones intencionales] --> B[El docente selecciona o redacta<br/>8 contribuciones, una por competencia funcional<br/>+ criterios + evidencias previstas]
  B --> C[Elige 3 competencias comportamentales<br/>+ ponderación de áreas que suma 70%]
  C --> D[ANEXO 5<br/>concertación al inicio del año]
  D --> E[Durante el año: el docente carga evidencias<br/>de cada contribución]
  E --> F[Carpeta de evidencias digital]
  E --> G[ANEXO 2<br/>Tabla resumen de evidencias<br/>folio, fecha, tipo, nombre, competencia, firma]
  D --> H[Cierre: calificación final única<br/>Protocolo Anexo 6 + Plan de Desarrollo]
  G --> H
  F --> H
  H --> I[Expediente final exportable y sustentado]
~~~

En palabras:
1. Las contribuciones seleccionadas **llenan la columna «Contribución individual» del Anexo 5**, junto con sus criterios y evidencias previstas.
2. Durante el año, cada evidencia que carga el docente se asocia a una o varias contribuciones o competencias. Eso alimenta la carpeta y **genera automáticamente una fila del Anexo 2** (folio, fecha, tipo, nombre, competencia que soporta).
3. Al cierre, la app muestra, por cada contribución del Anexo 5, las evidencias del Anexo 2 que la sustentan y los criterios cumplidos. Así queda documentada toda la evaluación.

### 4.2 Otros anexos de la Guía 31 (para referencia)
Anexo 1. Glosario de competencias · Anexo 3. Modelo de encuesta para estudiantes · Anexo 4. Modelo de pauta de observación en clase · Anexo 6. Protocolo para la evaluación de docentes · Anexo 7. Protocolo para la evaluación de directivos docentes · Anexo 8. Instructivo para diligenciar el protocolo y obtener resultados.

---

## 5. Arquitectura propuesta

Objetivo: una app sencilla de mantener, de bajo costo y usable desde el computador o el celular por docentes y rectores.

### 5.1 Componentes

| Capa | Tecnología sugerida | Función |
| --- | --- | --- |
| **Frontend** | **Next.js (App Router) + React + TypeScript + Tailwind CSS** | Asistente paso a paso para la concertación, tablero por contribución, carga de evidencias, vista previa de los anexos. |
| **Backend / API** | **Route Handlers / Server Actions de Next.js** (un solo proyecto) | Reglas de negocio (validar 8 contribuciones, 3 comportamentales, ponderación = 70), generación de documentos, control de acceso. |
| **Base de datos** | **PostgreSQL en Supabase** | Catálogo normativo, periodos, contribuciones, criterios, evidencias (metadatos), calificaciones. |
| **Autenticación y permisos** | **Supabase Auth** + Row Level Security (RLS) | Cada docente ve solo lo suyo; el rector (evaluador) ve a sus docentes. |
| **Archivos** | **Supabase Storage** (o S3 / Cloudflare R2) | PDFs, fotos, actas, videos de evidencias; documentos generados. |
| **Documentos** | PDF: \`@react-pdf/renderer\` o plantillas HTML + Playwright. DOCX: librería \`docx\` | Exportar Anexo 5 y Anexo 2 con el formato oficial, y el expediente final. |
| **Guía digitalizada** | Carga del PDF/imagen de la guía + extracción de texto (OCR si es escaneada) | Se usa para construir y validar el catálogo. El catálogo final se guarda como datos estructurados versionados (JSON/seed), no se vuelve a interpretar en cada uso. |
| **Despliegue** | Vercel (frontend/API) + Supabase (datos/archivos) | Publicación continua desde GitHub. |

### 5.2 Módulos funcionales

1. **Catálogo de la guía**: áreas, competencias funcionales y comportamentales, actuaciones intencionales (Anexo 1), banco de contribuciones sugeridas, criterios y evidencias de ejemplo.
2. **Concertación (asistente)**: datos del docente y del evaluador → ponderación de áreas → 8 contribuciones (seleccionar del banco o redactar, con verbo + objeto + condición) → criterios → evidencias previstas → 3 comportamentales → vista previa y exportación del **Anexo 5** → marcar como concertado y firmado.
3. **Carpeta de evidencias**: por cada contribución, cargar archivos o enlaces, indicar tipo D/T, fecha, descripción y competencias que soporta. Generación automática del **Anexo 2** con folios consecutivos.
4. **Seguimiento**: avance por contribución (sin evidencias / en proceso / completa), recordatorios, comentarios del evaluador, reuniones de seguimiento.
5. **Cierre y expediente final**: matriz contribución → criterios → evidencias; registro opcional de la calificación final por competencia; Protocolo (Anexo 6) y Plan de Desarrollo Personal y Profesional; exportación de un **expediente PDF único** (Anexo 5 + Anexo 2 + evidencias + resumen).

### 5.3 Rutas de API (propuesta)

| Ruta | Método | Uso |
| --- | --- | --- |
| \`/api/catalogo\` | GET | Áreas, competencias y actuaciones intencionales |
| \`/api/catalogo/importar-guia\` | POST | Subir la guía digitalizada y proponer elementos del catálogo para revisión |
| \`/api/contribuciones/sugeridas?competencia=\` | GET | Banco de contribuciones sugeridas |
| \`/api/periodos\` | GET/POST | Crear o listar el periodo anual del docente |
| \`/api/periodos/:id/concertacion\` | GET/PUT | Guardar ponderaciones, contribuciones, criterios y comportamentales |
| \`/api/periodos/:id/anexo5?formato=pdf\|docx\` | GET | Generar el Anexo 5 |
| \`/api/periodos/:id/evidencias\` | GET/POST | Listar o registrar evidencias (subida firmada a Storage) |
| \`/api/evidencias/:id\` | PATCH/DELETE | Editar o retirar una evidencia |
| \`/api/periodos/:id/anexo2?formato=pdf\|docx\` | GET | Generar el Anexo 2 |
| \`/api/periodos/:id/cierre\` | POST | Cerrar el periodo y congelar los datos |
| \`/api/periodos/:id/expediente\` | GET | Exportar el expediente final completo |

### 5.4 Modelo de datos (resumido)

| Entidad | Campos principales | Relaciones |
| --- | --- | --- |
| **Usuario / Docente** | id, nombre, tipo y número de documento, correo, rol (docente, evaluador, admin), establecimiento, código DANE, cargo, nivel | 1..n PeriodoAnual |
| **Establecimiento** | id, nombre, código DANE, municipio, secretaría | 1..n Docente |
| **PeriodoAnual** | id, docente_id, evaluador_id, año escolar, fecha_inicio, fecha_concertacion, estado (borrador, concertado, en seguimiento, cerrado), días de licencia/incapacidad | 1..n PonderacionArea, Contribucion, CompetenciaComportamentalSeleccionada, Evidencia |
| **AreaGestion** (catálogo) | id, nombre (Académica, Administrativa, Comunitaria, Directiva) | 1..n Competencia |
| **Competencia** (catálogo) | id, tipo (funcional/comportamental), nombre, definición, área_id, cargo (docente/directivo) | 1..n ActuacionIntencional |
| **ActuacionIntencional** (catálogo) | id, competencia_id, texto | — |
| **PonderacionArea** | periodo_id, área_id, porcentaje (la suma por periodo = 70) | n..1 PeriodoAnual |
| **ContribucionSugerida** (banco) | id, competencia_id, verbo, objeto, condición, texto, fuente | n..1 Competencia |
| **Contribucion** | id, periodo_id, competencia_id, texto, verbo, objeto, condición, origen (banco/propia), estado de avance | 1..n Criterio, 1..n EvidenciaPrevista, n..m Evidencia |
| **Criterio** | id, contribucion_id, texto, tipo (cuantitativo/cualitativo), cumplido (sí/no/parcial) | n..1 Contribucion |
| **EvidenciaPrevista** | id, contribucion_id o competencia_comportamental_id, descripción, momento (única / primera / segunda valoración) | — |
| **CompetenciaComportamentalSeleccionada** | periodo_id, competencia_id (3 por periodo) | n..1 PeriodoAnual |
| **Anexo5** | id, periodo_id, versión, formato_plantilla (MEN vigente / Guía 31), archivo_url, firmado_evaluado, firmado_evaluador, fecha_generacion | 1..1 PeriodoAnual |
| **Evidencia** | id, periodo_id, folio (consecutivo), fecha_incorporacion, tipo (D/T), nombre, descripción, archivo_url o enlace, aportada_por, firma_consigna, observaciones | n..m Contribucion, n..m Competencia |
| **Anexo2** | id, periodo_id, versión, archivo_url, fecha_generacion | 1..1 PeriodoAnual |
| **ValoracionFinal** (opcional) | periodo_id, competencia_id, puntaje (1–100) | n..1 PeriodoAnual |
| **ResultadoFinal** (opcional) | periodo_id, puntaje_total, categoría, fecha_notificacion | 1..1 PeriodoAnual |
| **PlanDesarrollo** | periodo_id, competencias a mejorar, estrategias, fecha | 1..1 PeriodoAnual |
| **SeguimientoReunion** | periodo_id, fecha, acuerdos, observaciones | n..1 PeriodoAnual |

Reglas de validación clave:
- 8 contribuciones por periodo de docente, una por cada competencia funcional.
- Exactamente 3 competencias comportamentales.
- La suma de ponderaciones por área = 70.
- Folios del Anexo 2 consecutivos y sin huecos.
- Un periodo cerrado no se puede modificar (solo exportar).

### 5.5 Seguridad y datos personales
- Las evidencias pueden incluir datos de estudiantes y familias: usar almacenamiento privado con enlaces firmados de corta duración.
- RLS en Supabase para que cada usuario vea solo sus periodos o los de sus evaluados.
- Registro de cambios (quién cargó o modificó cada evidencia y cuándo).

---

## 6. Plan de desarrollo por fases

| Fase | Nombre | Entregables | Criterio de terminado |
| --- | --- | --- | --- |
| **1** | Base del proyecto y catálogo digitalizado | Crear el repositorio en GitHub; Next.js + TS + Tailwind; Supabase (tablas, Auth, Storage); carga de la guía digitalizada; **seed del catálogo** (áreas, 8 competencias funcionales de docente, 7 comportamentales, actuaciones intencionales del Anexo 1); banco inicial de contribuciones sugeridas. | El catálogo se consulta en la app y coincide con la Guía 31. |
| **2** | Concertación y selección de contribuciones | Asistente paso a paso: datos, ponderación de áreas, selección o redacción de 8 contribuciones, criterios, evidencias previstas, 3 comportamentales; validaciones. | Un docente completa la concertación y queda guardada. |
| **3** | Generación automática del Anexo 5 | Plantilla fiel al formato vigente del MEN (y opción Guía 31); vista previa; exportación PDF y DOCX; marcar firmado. | El Anexo 5 exportado reproduce el formato oficial con los datos concertados. |
| **4** | Carpeta de evidencias y Anexo 2 | Carga de archivos por contribución, tipo D/T, fecha, competencias que soporta; folios automáticos; tablero de avance; **Anexo 2** en PDF/DOCX. | Cada evidencia cargada aparece en la carpeta y en el Anexo 2 con su folio. |
| **5** | Seguimiento, cierre y expediente final | Reuniones de seguimiento; matriz contribución → criterios → evidencias; registro opcional de la calificación final y categoría; Plan de Desarrollo; **expediente final PDF** con todo; rol del evaluador (rector). | Al cierre se descarga un expediente completo que sustenta la evaluación. |
| **6** (opcional) | Piloto y mejoras | Prueba con docentes de la IE; ajustes de usabilidad en celular; respaldo y exportación masiva. | Retroalimentación incorporada. |

---

## 7. Próximos pasos para empezar en GitHub

1. **Repositorio público creado:** [`Juanjo-hub-27/evaluacion-docente-1278`](https://github.com/Juanjo-hub-27/evaluacion-docente-1278).
2. **Anexos cubiertos por la app:**
   - **Anexo 1 (*Glosario de competencias*):** módulo consultable y catálogo estructurado (competencias funcionales, comportamentales y actuaciones intencionales por cargo) que sirve de base para redactar/seleccionar contribuciones y criterios.
   - **Anexo 5 (*Resumen de competencias, contribuciones, criterios y evidencias*):** generación automática y exportación (PDF/DOCX) desde la concertación inicial.
   - **Anexo 2 (*Tabla resumen de evidencias*):** generación automática y exportación (PDF/DOCX) con folios consecutivos a partir de las evidencias cargadas durante el año.
3. **Uso público multiusuario:** registro/inicio de sesión para cualquier docente y evaluador, con permisos aislados (Row Level Security en Supabase) para que cada persona vea únicamente sus evaluaciones o las de sus docentes evaluados.
4. **Arranque técnico (Fase 1):** autenticar `gh` CLI en el computador del bot, clonar el repositorio en `/workspace`, inicializar el proyecto (Next.js + TypeScript + Tailwind + seed del Anexo 1) y subir el código con PR/push.
5. **Confirmar detalles finales:** si el Anexo 5 usará por defecto el formato vigente del MEN (una columna de evidencias, con opción Guía 31) y si el cierre incluirá el cálculo de la calificación final; crear el proyecto en Supabase para base de datos y almacenamiento.

---

## 8. Fuentes consultadas

- MEN, Guía No. 31, *Guía Metodológica Evaluación Anual de Desempeño Laboral*: https://www.mineducacion.gov.co/1621/articles-169241_archivo_pdf.pdf (copia local en \`fuentes/guia31.pdf\`; Anexo 2 en la pág. 54, Anexo 5 docente en la pág. 57).
- MEN, página de la Guía 31: https://www.mineducacion.gov.co/1780/w3-article-169241.html
- MEN, *Evaluación anual de desempeño*: https://www.mineducacion.gov.co/1780/w3-article-397376.html
- MEN, formato «Competencias, criterios y evidencias» (Anexo 5, versión vigente): https://www.mineducacion.gov.co/1759/articles-246098_archivo_doc_competencias_criterios_evidencias.doc
- MEN, formato «Tabla resumen de evidencias» (Anexo 2): https://www.mineducacion.gov.co/1759/articles-246098_archivo_doc_tabla_resumen_evidencias.doc
- MEN, «Glosario de competencias» (Anexo 1): https://www.mineducacion.gov.co/1759/articles-246098_archivo_doc_glosario_competencias.doc
- MEN, Protocolo de evaluación (Excel, enero 2020): https://www.mineducacion.gov.co/1759/articles-246098_evaluacion_desempeno_laboral_enero_2020.xlsx
- Directiva Ministerial No. 26 de 2010: http://www.mineducacion.gov.co/1621/articles-249176_archivo_pdf_directiva26.pdf
- Circular 38 de 2018 (Normograma MEN): https://normograma.info/men/compilacion/compilacion/docs/circular_mineducacion_0038_2018.htm
- Directiva Ministerial No. 004 de 2026: https://www.mineducacion.gov.co/1780/articles-397376_recurso_1.pdf
- Decreto Ley 1278 de 2002: http://www.secretariasenado.gov.co/senado/basedoc/decreto_1278_2002.html

Las copias descargadas de las fuentes están en \`/workspace/decreto-1278-evaluacion/fuentes/\`.
