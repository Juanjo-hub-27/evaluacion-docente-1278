import type { ContribucionSugerida } from "@/lib/types";

/**
 * Banco inicial de contribuciones individuales sugeridas (editables) para docentes.
 *
 * Estructura normativa (Guía 31, p. 25): Verbo activo + Objeto + Condición de calidad.
 * - Incluye el ejemplo oficial de la Guía 31 para "Planeación y organización académica".
 * - Las demás entradas son sugerencias editables redactadas a partir de las actuaciones
 *   intencionales del Anexo 1 oficial del MEN para agilizar la concertación inicial.
 */

export const CONTRIBUCIONES_SUGERIDAS: ContribucionSugerida[] = [
  // 1. Dominio de contenidos (Dominio curricular)
  {
    id: "sug-dom-1",
    competenciaId: "docente-dominio-de-contenidos",
    verbo: "Actualizar",
    objeto: "la malla curricular del área a cargo",
    condicionCalidad: "incorporando los estándares básicos de competencias y referentes del MEN vigentes",
    texto: "Actualizar la malla curricular del área a cargo incorporando los estándares básicos de competencias y referentes del MEN vigentes.",
    criteriosSugeridos: [
      "Integra los estándares básicos y DBA del área en todos los grados asignados.",
      "Articula los contenidos con el PEI y las necesidades del contexto estudiantil.",
      "Entrega documento revisado y socializado en reunión de área.",
    ],
    evidenciasSugeridas: [
      "Malla curricular actualizada del área (Documental).",
      "Acta de socialización y revisión del equipo de área (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-dom-2",
    competenciaId: "docente-dominio-de-contenidos",
    verbo: "Elaborar",
    objeto: "una guía integradora de contenidos interdisciplinares",
    condicionCalidad: "vinculando los conocimientos disciplinares con situaciones del entorno institucional",
    texto: "Elaborar una guía integradora de contenidos interdisciplinares vinculando los conocimientos disciplinares con situaciones del entorno institucional.",
    criteriosSugeridos: [
      "Relaciona al menos dos áreas del conocimiento en secuencias prácticas.",
      "Presenta contenidos actualizados y coherentes con el nivel escolar.",
    ],
    evidenciasSugeridas: [
      "Guía didáctica interdisciplinar elaborada por el docente (Documental).",
      "Muestras de trabajos estudiantiles desarrollados con la guía (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 2. Planeación y organización académica
  {
    id: "sug-plan-oficial",
    competenciaId: "docente-planeacion-y-organizacion-academica",
    verbo: "Diseñar",
    objeto: "el plan anual de trabajo para su área",
    condicionCalidad: "basado en el PEI de la institución educativa",
    texto: "Diseñar el plan anual de trabajo para su área basado en el PEI de la institución educativa.",
    criteriosSugeridos: [
      "Entrega informes de avance y cierre de ejecución del plan de área.",
      "Especifica las metodologías y los recursos para desarrollar las competencias de los estudiantes.",
      "Incluye cartilla con actividades didácticas e instrumentos de evaluación por competencias.",
    ],
    evidenciasSugeridas: [
      "Plan anual de trabajo del área alineado al PEI (Documental).",
      "Cartilla de actividades didácticas e instrumentos de evaluación (Documental).",
      "Informe de ejecución y seguimiento del plan (Documental).",
    ],
    origen: "guia-31-oficial",
    notaOrigen: "Ejemplo oficial tomado de la Guía Metodológica 31 del MEN (págs. 25–26, Tabla 6).",
  },
  {
    id: "sug-plan-2",
    competenciaId: "docente-planeacion-y-organizacion-academica",
    verbo: "Estructurar",
    objeto: "los planes de clase por periodo académico",
    condicionCalidad: "definiendo propósitos, tiempos, recursos y criterios de evaluación coherentes con el plan de estudios",
    texto: "Estructurar los planes de clase por periodo académico definiendo propósitos, tiempos, recursos y criterios de evaluación coherentes con el plan de estudios.",
    criteriosSugeridos: [
      "Entrega oportuna de planeaciones al inicio de cada periodo académico.",
      "Contempla estrategias diferenciadas para ritmos diversos de aprendizaje.",
    ],
    evidenciasSugeridas: [
      "Planes de clase por periodo revisados por coordinación académica (Documental).",
      "Registro de cumplimiento del cronograma escolar (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 3. Pedagógica y didáctica
  {
    id: "sug-ped-1",
    competenciaId: "docente-pedagogica-y-didactica",
    verbo: "Implementar",
    objeto: "estrategias didácticas activas e incluyentes en el aula",
    condicionCalidad: "atendiendo los diferentes ritmos y estilos de aprendizaje de los estudiantes",
    texto: "Implementar estrategias didácticas activas e incluyentes en el aula atendiendo los diferentes ritmos y estilos de aprendizaje de los estudiantes.",
    criteriosSugeridos: [
      "Aplica al menos dos metodologías activas documentadas durante el año escolar.",
      "Incorpora recursos didácticos y TIC pertinentes a los objetivos de aprendizaje.",
      "Sistematiza los resultados pedagógicos y ajustes realizados en el aula.",
    ],
    evidenciasSugeridas: [
      "Secuencias o talleres didácticos aplicados en clase (Documental).",
      "Registro de observación de clase o encuesta de percepción estudiantil (Testimonial).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-ped-2",
    competenciaId: "docente-pedagogica-y-didactica",
    verbo: "Desarrollar",
    objeto: "un proyecto pedagógico de aula",
    condicionCalidad: "que promueva el aprendizaje autónomo y la participación activa de los estudiantes",
    texto: "Desarrollar un proyecto pedagógico de aula que promueva el aprendizaje autónomo y la participación activa de los estudiantes.",
    criteriosSugeridos: [
      "Formula objetivos claros, cronograma y productos verificables del proyecto.",
      "Socializa los productos logrados con la comunidad educativa.",
    ],
    evidenciasSugeridas: [
      "Documento del proyecto de aula y evidencias fotográficas o productos (Documental).",
      "Acta o registro de socialización de resultados (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 4. Evaluación del aprendizaje
  {
    id: "sug-eval-1",
    competenciaId: "docente-evaluacion-del-aprendizaje",
    verbo: "Aplicar",
    objeto: "instrumentos de evaluación formativa y rúbricas por competencias",
    condicionCalidad: "brindando retroalimentación oportuna y planes de mejoramiento a los estudiantes",
    texto: "Aplicar instrumentos de evaluación formativa y rúbricas por competencias brindando retroalimentación oportuna y planes de mejoramiento a los estudiantes.",
    criteriosSugeridos: [
      "Socializa previamente los criterios y rúbricas de evaluación con los estudiantes.",
      "Implementa estrategias de autoevaluación, coevaluación y heteroevaluación.",
      "Documenta acciones de apoyo y refuerzo para estudiantes con dificultades.",
    ],
    evidenciasSugeridas: [
      "Rúbricas e instrumentos de evaluación aplicados por periodo (Documental).",
      "Planillas de seguimiento académico y planes de apoyo/recuperación (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-eval-2",
    competenciaId: "docente-evaluacion-del-aprendizaje",
    verbo: "Analizar",
    objeto: "los resultados de las evaluaciones internas y externas del área",
    condicionCalidad: "para ajustar las prácticas pedagógicas y fortalecer el desempeño académico",
    texto: "Analizar los resultados de las evaluaciones internas y externas del área para ajustar las prácticas pedagógicas y fortalecer el desempeño académico.",
    criteriosSugeridos: [
      "Presenta análisis estadístico y pedagógico al cierre de cada periodo.",
      "Propone ajustes concretos a las estrategias de aula a partir de los hallazgos.",
    ],
    evidenciasSugeridas: [
      "Informe de análisis de resultados académicos del área (Documental).",
      "Acta de comisión de evaluación y promoción (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 5. Uso de recursos
  {
    id: "sug-rec-1",
    competenciaId: "docente-uso-de-recursos",
    verbo: "Gestionar",
    objeto: "el uso adecuado, inventario y cuidado de los recursos didácticos y tecnológicos del aula o laboratorio",
    condicionCalidad: "garantizando su disponibilidad, conservación y aprovechamiento pedagógico durante el año escolar",
    texto: "Gestionar el uso adecuado, inventario y cuidado de los recursos didácticos y tecnológicos del aula o laboratorio garantizando su disponibilidad, conservación y aprovechamiento pedagógico durante el año escolar.",
    criteriosSugeridos: [
      "Mantiene actualizado el inventario y registro de préstamo o uso de equipos.",
      "Promueve normas de cuidado y uso responsable de los recursos entre los estudiantes.",
      "Reporta oportunamente necesidades de mantenimiento o reposición.",
    ],
    evidenciasSugeridas: [
      "Formato de inventario o bitácora de uso de aula/laboratorio (Documental).",
      "Solicitudes o reportes de mantenimiento tramitados ante directivos (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-rec-2",
    competenciaId: "docente-uso-de-recursos",
    verbo: "Diseñar",
    objeto: "material educativo reutilizable y recursos digitales de bajo costo",
    condicionCalidad: "optimizando los recursos disponibles en la institución educativa",
    texto: "Diseñar material educativo reutilizable y recursos digitales de bajo costo optimizando los recursos disponibles en la institución educativa.",
    criteriosSugeridos: [
      "Produce al menos dos recursos didácticos reutilizables o digitales compartibles.",
      "Documenta su uso efectivo en las sesiones de clase.",
    ],
    evidenciasSugeridas: [
      "Repositorio o muestras del material educativo elaborado (Documental).",
      "Registro fotográfico o acta de entrega de material al banco del área (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 6. Seguimiento de procesos
  {
    id: "sug-seg-1",
    competenciaId: "docente-seguimiento-de-procesos",
    verbo: "Diligenciar",
    objeto: "de manera oportuna los registros académicos, de asistencia y de convivencia escolar",
    condicionCalidad: "cumpliendo el calendario institucional y los procedimientos administrativos vigentes",
    texto: "Diligenciar de manera oportuna los registros académicos, de asistencia y de convivencia escolar cumpliendo el calendario institucional y los procedimientos administrativos vigentes.",
    criteriosSugeridos: [
      "Entrega planillas de notas y reportes de asistencia dentro de los plazos establecidos.",
      "Mantiene actualizado el observador del estudiante conforme al Manual de Convivencia.",
      "Participa activamente en las reuniones y comités institucionales convocados.",
    ],
    evidenciasSugeridas: [
      "Planillas de asistencia y calificaciones entregadas a tiempo (Documental).",
      "Actas de asistencia a reuniones institucionales y comités (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-seg-2",
    competenciaId: "docente-seguimiento-de-procesos",
    verbo: "Sistematizar",
    objeto: "el seguimiento al rendimiento y permanencia escolar del grupo a cargo",
    condicionCalidad: "identificando alertas tempranas de deserción o bajo desempeño para su atención oportuna",
    texto: "Sistematizar el seguimiento al rendimiento y permanencia escolar del grupo a cargo identificando alertas tempranas de deserción o bajo desempeño para su atención oportuna.",
    criteriosSugeridos: [
      "Registra reportes periódicos de inasistencia reiterada y alertas académicas.",
      "Remite oportunamente casos que requieren orientación escolar o acompañamiento.",
    ],
    evidenciasSugeridas: [
      "Matriz de seguimiento de asistencia y alertas tempranas (Documental).",
      "Actas de remisión o seguimiento conjunto con coordinación/orientación (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 7. Comunicación institucional
  {
    id: "sug-com-1",
    competenciaId: "docente-comunicacion-institucional",
    verbo: "Mantener",
    objeto: "una comunicación asertiva, oportuna y respetuosa con directivos, colegas, estudiantes y familias",
    condicionCalidad: "utilizando los canales institucionales establecidos para informar avances y acuerdos",
    texto: "Mantener una comunicación asertiva, oportuna y respetuosa con directivos, colegas, estudiantes y familias utilizando los canales institucionales establecidos para informar avances y acuerdos.",
    criteriosSugeridos: [
      "Realiza citaciones y atención a padres de familia con registro de compromisos.",
      "Responde oportunamente comunicaciones y circulares institucionales.",
      "Contribuye a un clima escolar respetuoso y constructivo.",
    ],
    evidenciasSugeridas: [
      "Actas de reuniones y atención a padres de familia o acudientes (Documental).",
      "Encuesta de percepción o constancia de participación en canales institucionales (Testimonial).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-com-2",
    competenciaId: "docente-comunicacion-institucional",
    verbo: "Divulgar",
    objeto: "los avances pedagógicos, actividades del área y orientaciones del Manual de Convivencia",
    condicionCalidad: "asegurando claridad y acceso oportuno para estudiantes y familias",
    texto: "Divulgar los avances pedagógicos, actividades del área y orientaciones del Manual de Convivencia asegurando claridad y acceso oportuno para estudiantes y familias.",
    criteriosSugeridos: [
      "Publica o comparte informes claros al inicio y cierre de cada periodo.",
      "Promueve la socialización del Manual de Convivencia en dirección de grupo o clase.",
    ],
    evidenciasSugeridas: [
      "Circulares, boletines informativos o piezas de divulgación del área (Documental).",
      "Registro de socialización del Manual de Convivencia con el grupo (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },

  // 8. Interacción con la comunidad y el entorno
  {
    id: "sug-ent-1",
    competenciaId: "docente-interaccion-con-la-comunidad-y-el-entorno",
    verbo: "Promover",
    objeto: "actividades de integración y corresponsabilidad con padres de familia y comunidad local",
    condicionCalidad: "fortaleciendo el acompañamiento familiar y la proyección social de la institución",
    texto: "Promover actividades de integración y corresponsabilidad con padres de familia y comunidad local fortaleciendo el acompañamiento familiar y la proyección social de la institución.",
    criteriosSugeridos: [
      "Ejecuta al menos dos espacios formativos o de encuentro con familias durante el año.",
      "Vincula problemáticas o potencialidades del entorno local en actividades escolares.",
    ],
    evidenciasSugeridas: [
      "Listados de asistencia y actas de escuelas de padres o jornadas comunitarias (Documental).",
      "Testimonios o encuestas de satisfacción de familias participantes (Testimonial).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
  {
    id: "sug-ent-2",
    competenciaId: "docente-interaccion-con-la-comunidad-y-el-entorno",
    verbo: "Articular",
    objeto: "iniciativas pedagógicas con proyectos transversales o actores del entorno municipal",
    condicionCalidad: "fomentando la ciudadanía, el cuidado ambiental y la valoración cultural de la comunidad",
    texto: "Articular iniciativas pedagógicas con proyectos transversales o actores del entorno municipal fomentando la ciudadanía, el cuidado ambiental y la valoración cultural de la comunidad.",
    criteriosSugeridos: [
      "Participa en la ejecución de al menos un proyecto transversal institucional (PRAE, convivencia, democracia, etc.).",
      "Documenta el impacto de las actividades en la comunidad educativa.",
    ],
    evidenciasSugeridas: [
      "Informe de actividades del proyecto transversal y registro fotográfico (Documental).",
      "Constancias o actas de articulación con entidades o líderes locales (Documental).",
    ],
    origen: "sugerencia-editable",
    notaOrigen: "Sugerencia editable basada en el Glosario de competencias (Anexo 1).",
  },
];

export function obtenerSugerenciasPorCompetencia(
  competenciaId: string
): ContribucionSugerida[] {
  return CONTRIBUCIONES_SUGERIDAS.filter(
    (s) => s.competenciaId === competenciaId
  );
}
