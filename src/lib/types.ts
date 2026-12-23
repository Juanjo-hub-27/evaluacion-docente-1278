export type CargoGlosario = "docente" | "coordinador" | "rector";

export type AreaGestion =
  | "Directiva"
  | "Académica"
  | "Administrativa"
  | "Comunitaria";

export type AreaGestionDocente = "Académica" | "Administrativa" | "Comunitaria";

export interface CompetenciaFuncionalGlosario {
  id: string;
  cargo: CargoGlosario;
  area: AreaGestion;
  areaDescripcion: string;
  nombre: string;
  /** Nombre tal como aparece en la tabla oficial del Anexo 5 cuando difiere del encabezado del glosario */
  nombreAnexo5?: string;
  definicion: string;
  actuacionesIntencionales: string[];
}

export interface CompetenciaComportamentalGlosario {
  id: string;
  nombre: string;
  definicion: string;
  actuacionesIntencionales: string[];
}

export interface ContribucionSugerida {
  id: string;
  competenciaId: string;
  verbo: string;
  objeto: string;
  condicionCalidad: string;
  texto: string;
  criteriosSugeridos: string[];
  evidenciasSugeridas: string[];
  origen: "guia-31-oficial" | "sugerencia-editable";
  notaOrigen: string;
}

export interface DatosGeneralesEvaluacion {
  establecimientoEducativo: string;
  codigoDane: string;
  nombreEvaluado: string;
  cedulaEvaluado: string;
  nombreEvaluador: string;
  cedulaEvaluador: string;
  ciudad: string;
  fechaConcertacion: string;
  anioEscolar: number;
}

export interface PonderacionAreasDocente {
  Académica: number;
  Administrativa: number;
  Comunitaria: number;
}

export interface ContribucionConcertada {
  competenciaId: string;
  area: AreaGestionDocente;
  competenciaNombre: string;
  contribucion: string;
  criterios: string;
  evidenciasPrevistas: string;
  /** Solo se usa cuando el usuario elige la plantilla histórica de Guía 31 (2 columnas) */
  evidenciasSegundaValoracion?: string;
}

export interface ComportamentalConcertada {
  competenciaId: string;
  competenciaNombre: string;
  evidenciasPrevistas: string;
  /** Solo se usa cuando el usuario elige la plantilla histórica de Guía 31 (2 columnas) */
  evidenciasSegundaValoracion?: string;
}

export type PlantillaAnexo5 = "men-vigente-1-col" | "guia-31-2-col";

export interface EstadoAnexo5 {
  datosGenerales: DatosGeneralesEvaluacion;
  ponderaciones: PonderacionAreasDocente;
  contribuciones: ContribucionConcertada[];
  comportamentales: ComportamentalConcertada[];
  plantilla: PlantillaAnexo5;
  actualizadoEn: string;
}

export type TipoEvidencia = "D" | "T";

export interface EvidenciaAnexo2 {
  id: string;
  numeroFolio: number;
  fechaIncorporacion: string; // YYYY-MM-DD (se formatea dd/mm/aaaa en tabla oficial)
  tipo: TipoEvidencia; // D: Documental, T: Testimonial
  nombre: string;
  descripcionOEnlace: string;
  competenciasSoportadas: string[]; // IDs de competencias funcionales o comportamentales
  firma: string;
  observaciones: string;
  archivoStoragePath?: string | null;
  archivoNombreOriginal?: string | null;
  archivoMime?: string | null;
  archivoSizeBytes?: number | null;
}

export type EscalaValoracion =
  | "Sobresaliente"
  | "Satisfactorio"
  | "No satisfactorio";

export interface ValoracionFinal {
  /** Calificación 1–100 (o null si aún no se califica) por competenciaId */
  calificaciones: Record<string, number | null>;
  observacionesEvaluador: string;
  fechaNotificacion: string; // YYYY-MM-DD o ""
}

export interface AccionPlanDesarrollo {
  id: string;
  competenciaId: string;
  competenciaNombre: string;
  fortalezas: string;
  oportunidadesMejoramiento: string;
  accionesDesarrollo: string;
  fechaSeguimiento: string; // YYYY-MM-DD o ""
}

export interface DetalleCalificacionCompetencia {
  competenciaId: string;
  nombre: string;
  tipo: "funcional" | "comportamental";
  area?: AreaGestionDocente;
  pesoPorcentual: number;
  calificacion: number | null;
  aportePonderado: number;
}

export interface ResultadoValoracionAnual {
  puntajeFuncional: number;
  puntajeComportamental: number;
  puntajeTotal: number;
  escala: EscalaValoracion | null;
  funcionalesCalificadas: number;
  totalFuncionales: number;
  comportamentalesCalificadas: number;
  totalComportamentales: number;
  completa: boolean;
  detallesFuncionales: DetalleCalificacionCompetencia[];
  detallesComportamentales: DetalleCalificacionCompetencia[];
}

export interface EstadoEvaluacionLocal {
  version: number;
  anexo5: EstadoAnexo5;
  evidencias: EvidenciaAnexo2[];
  valoracion?: ValoracionFinal;
  planDesarrollo?: AccionPlanDesarrollo[];
}

export interface ResultadoValidacionPonderacion {
  valida: boolean;
  suma: number;
  diferencia: number;
  errores: string[];
}

export interface ResultadoValidacionAnexo5 {
  valido: boolean;
  ponderacion: ResultadoValidacionPonderacion;
  /** Contribuciones con los 3 campos obligatorios diligenciados. */
  contribucionesCompletas: number;
  /** Contribuciones con algún campo diligenciado pero a las que les falta otro (borrador). */
  contribucionesIncompletas: number;
  /** Contribuciones sin ningún campo diligenciado. */
  contribucionesSinIniciar: number;
  totalContribucionesRequeridas: number;
  comportamentalesSeleccionadas: number;
  totalComportamentalesRequeridas: number;
  errores: string[];
  advertencias: string[];
}

export interface DetalleCoberturaCompetencia {
  competenciaId: string;
  nombre: string;
  tipo: "funcional" | "comportamental";
  area?: AreaGestionDocente;
  cantidadEvidencias: number;
  folios: number[];
  cubierta: boolean;
}

export interface ResumenCobertura {
  funcionalesCubiertas: number;
  totalFuncionales: number;
  comportamentalesCubiertas: number;
  totalComportamentales: number;
  porcentajeTotal: number;
  detalles: DetalleCoberturaCompetencia[];
}
