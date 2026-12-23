import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import { crearAnexo5Inicial } from "@/lib/storage";
import type {
  AccionPlanDesarrollo,
  AreaGestionDocente,
  ComportamentalConcertada,
  ContribucionConcertada,
  EscalaValoracion,
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
  PlantillaAnexo5,
  TipoEvidencia,
  ValoracionFinal,
} from "@/lib/types";
import {
  calcularValoracionAnual,
  crearValoracionInicial,
  normalizarCalificacion,
} from "@/lib/valoracion";
import { renumerarFolios } from "@/lib/validaciones";

export const BUCKET_EVIDENCIAS = "evidencias";
export const MAX_EVIDENCIA_BYTES = 20 * 1024 * 1024; // 20 MB

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function esUuidValido(valor: string): boolean {
  return UUID_REGEX.test(valor);
}

/**
 * Sanitiza un nombre de archivo eliminando tildes, rutas y caracteres especiales,
 * preservando la extensión cuando exista y limitando su longitud.
 */
export function sanitizarNombreArchivo(nombre: string): string {
  const soloNombre = nombre.trim().replace(/^.*[\/\\]/, "");
  if (!soloNombre) return "archivo";

  const sinTildes = soloNombre
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const ultimoPunto = sinTildes.lastIndexOf(".");
  const tieneExtension = ultimoPunto > 0 && ultimoPunto < sinTildes.length - 1;

  const baseRaw = tieneExtension ? sinTildes.slice(0, ultimoPunto) : sinTildes;
  const extRaw = tieneExtension ? sinTildes.slice(ultimoPunto + 1) : "";

  const baseLimpia = baseRaw
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
    .slice(0, 80);

  const extLimpia = extRaw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 12);

  const baseFinal = baseLimpia || "archivo";
  return extLimpia ? `${baseFinal}.${extLimpia}` : baseFinal;
}

/**
 * Construye una ruta segura dentro del bucket privado `evidencias` con prefijo
 * obligatorio `<userId>/<periodoId>/<timestamp>-<safeName>` compatible con RLS.
 */
export function construirRutaStorageEvidencia(
  userId: string,
  periodoId: string,
  nombreArchivo: string,
  timestamp: number = Date.now()
): string {
  const uid = userId.trim();
  const pid = periodoId.trim();

  if (!uid || uid.includes("/") || uid.includes("..")) {
    throw new Error("Identificador de usuario inválido para ruta de almacenamiento.");
  }
  if (!pid || pid.includes("/") || pid.includes("..")) {
    throw new Error("Identificador de periodo inválido para ruta de almacenamiento.");
  }

  const nombreSeguro = sanitizarNombreArchivo(nombreArchivo);
  return `${uid}/${pid}/${timestamp}-${nombreSeguro}`;
}

export function validarArchivoEvidencia(archivo: {
  name: string;
  size: number;
  type?: string;
}): { valido: boolean; error?: string } {
  if (!archivo || !archivo.name?.trim()) {
    return { valido: false, error: "Selecciona un archivo válido." };
  }
  if (archivo.size <= 0) {
    return {
      valido: false,
      error: "El archivo seleccionado está vacío (0 bytes).",
    };
  }
  if (archivo.size > MAX_EVIDENCIA_BYTES) {
    return {
      valido: false,
      error: `El archivo supera el límite permitido de 20 MB (${formatearTamanoArchivo(archivo.size)}).`,
    };
  }
  return { valido: true };
}

export function formatearTamanoArchivo(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1).replace(".", ",")} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(".", ",")} MB`;
}

// ============================================================================
// Tipos de filas en Supabase y mapeo ida/vuelta con EstadoEvaluacionLocal
// ============================================================================

export interface PeriodoAnualRow {
  id: string;
  docente_id: string;
  establecimiento_nombre: string | null;
  codigo_dane: string | null;
  nombre_evaluado: string | null;
  cedula_evaluado: string | null;
  nombre_evaluador: string | null;
  cedula_evaluador: string | null;
  anio_escolar: number;
  ciudad: string | null;
  fecha_concertacion: string | null;
  estado: "concertacion" | "en_seguimiento" | "cerrado";
  plantilla_anexo5: PlantillaAnexo5;
  updated_at?: string;
}

export interface PonderacionAreaRow {
  periodo_id: string;
  area: AreaGestionDocente;
  porcentaje: number;
}

export interface ContribucionRow {
  periodo_id: string;
  competencia_id: string;
  area: AreaGestionDocente;
  texto: string;
  criterios_texto: string;
  evidencias_previstas_texto: string;
  evidencias_segunda_valoracion_texto: string;
}

export interface ComportamentalRow {
  periodo_id: string;
  competencia_id: string;
  evidencias_previstas: string;
  evidencias_segunda_valoracion: string;
}

export interface EvidenciaRow {
  id: string;
  periodo_id: string;
  numero_folio: number;
  fecha_incorporacion: string;
  tipo: TipoEvidencia;
  nombre: string;
  descripcion_o_enlace: string | null;
  archivo_storage_path: string | null;
  archivo_nombre_original: string | null;
  archivo_mime: string | null;
  archivo_size_bytes: number | null;
  competencias_soportadas: string[];
  firma: string | null;
  observaciones: string | null;
}

export interface ValoracionFinalRow {
  id?: string;
  periodo_id: string;
  puntaje_funcional: number | null;
  puntaje_comportamental: number | null;
  puntaje_total?: number | null;
  escala: EscalaValoracion | null;
  observaciones_evaluador: string | null;
  fecha_notificacion: string | null;
  calificaciones_detalle?: Record<string, number | null> | null;
}

export interface PlanDesarrolloRow {
  id: string;
  periodo_id: string;
  competencia_id: string;
  fortalezas: string | null;
  oportunidades_mejoramiento: string | null;
  acciones_desarrollo: string;
  fecha_seguimiento: string | null;
}

export interface DatosPeriodoNube {
  periodo: PeriodoAnualRow;
  ponderaciones: PonderacionAreaRow[];
  contribuciones: ContribucionRow[];
  comportamentales: ComportamentalRow[];
  evidencias: EvidenciaRow[];
  valoracion?: ValoracionFinalRow | null;
  planDesarrollo?: PlanDesarrolloRow[];
}

export function mapearLocalAPeriodoNube(
  userId: string,
  anexo5: EstadoAnexo5
): {
  periodo: Omit<PeriodoAnualRow, "id" | "updated_at">;
  ponderaciones: Omit<PonderacionAreaRow, "periodo_id">[];
  contribuciones: Omit<ContribucionRow, "periodo_id">[];
  comportamentales: Omit<ComportamentalRow, "periodo_id">[];
} {
  const dg = anexo5.datosGenerales;
  const fechaValida =
    dg.fechaConcertacion && /^\d{4}-\d{2}-\d{2}$/.test(dg.fechaConcertacion)
      ? dg.fechaConcertacion
      : null;

  return {
    periodo: {
      docente_id: userId,
      establecimiento_nombre: dg.establecimientoEducativo.trim() || null,
      codigo_dane: dg.codigoDane.trim() || null,
      nombre_evaluado: dg.nombreEvaluado.trim() || null,
      cedula_evaluado: dg.cedulaEvaluado.trim() || null,
      nombre_evaluador: dg.nombreEvaluador.trim() || null,
      cedula_evaluador: dg.cedulaEvaluador.trim() || null,
      anio_escolar: dg.anioEscolar,
      ciudad: dg.ciudad.trim() || null,
      fecha_concertacion: fechaValida,
      estado: "concertacion",
      plantilla_anexo5: anexo5.plantilla,
    },
    ponderaciones: [
      { area: "Académica", porcentaje: Number(anexo5.ponderaciones.Académica) || 0 },
      {
        area: "Administrativa",
        porcentaje: Number(anexo5.ponderaciones.Administrativa) || 0,
      },
      {
        area: "Comunitaria",
        porcentaje: Number(anexo5.ponderaciones.Comunitaria) || 0,
      },
    ],
    contribuciones: anexo5.contribuciones.map((c) => ({
      competencia_id: c.competenciaId,
      area: c.area,
      texto: c.contribucion,
      criterios_texto: c.criterios,
      evidencias_previstas_texto: c.evidenciasPrevistas,
      evidencias_segunda_valoracion_texto: c.evidenciasSegundaValoracion ?? "",
    })),
    comportamentales: anexo5.comportamentales.map((c) => ({
      competencia_id: c.competenciaId,
      evidencias_previstas: c.evidenciasPrevistas,
      evidencias_segunda_valoracion: c.evidenciasSegundaValoracion ?? "",
    })),
  };
}

export function mapearLocalAEvidenciasNube(
  periodoId: string,
  evidencias: EvidenciaAnexo2[],
  generarId: () => string = () => {
    return typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "00000000-0000-4000-8000-000000000000";
  }
): EvidenciaRow[] {
  const renumeradas = renumerarFolios(evidencias);
  const hoy = new Date().toISOString().slice(0, 10);

  return renumeradas.map((ev) => ({
    id: esUuidValido(ev.id) ? ev.id : generarId(),
    periodo_id: periodoId,
    numero_folio: ev.numeroFolio,
    fecha_incorporacion:
      ev.fechaIncorporacion && /^\d{4}-\d{2}-\d{2}$/.test(ev.fechaIncorporacion)
        ? ev.fechaIncorporacion
        : hoy,
    tipo: ev.tipo,
    nombre: ev.nombre.trim(),
    descripcion_o_enlace: ev.descripcionOEnlace.trim() || null,
    archivo_storage_path: ev.archivoStoragePath ?? null,
    archivo_nombre_original: ev.archivoNombreOriginal ?? null,
    archivo_mime: ev.archivoMime ?? null,
    archivo_size_bytes:
      typeof ev.archivoSizeBytes === "number" ? ev.archivoSizeBytes : null,
    competencias_soportadas: ev.competenciasSoportadas,
    firma: ev.firma.trim() || null,
    observaciones: ev.observaciones.trim() || null,
  }));
}

export function mapearLocalAValoracionNube(
  periodoId: string,
  valoracion: ValoracionFinal,
  anexo5?: EstadoAnexo5
): Omit<ValoracionFinalRow, "id" | "puntaje_total"> {
  const calificacionesLimpias: Record<string, number | null> = {};
  for (const [compId, rawVal] of Object.entries(valoracion.calificaciones ?? {})) {
    const norm = normalizarCalificacion(rawVal);
    if (norm !== null) {
      calificacionesLimpias[compId] = norm;
    }
  }

  const fechaValida =
    valoracion.fechaNotificacion &&
    /^\d{4}-\d{2}-\d{2}$/.test(valoracion.fechaNotificacion)
      ? valoracion.fechaNotificacion
      : null;

  if (anexo5) {
    const resultado = calcularValoracionAnual(anexo5, {
      ...valoracion,
      calificaciones: calificacionesLimpias,
    });
    const hayCalifs =
      resultado.funcionalesCalificadas > 0 ||
      resultado.comportamentalesCalificadas > 0;
    return {
      periodo_id: periodoId,
      puntaje_funcional: hayCalifs ? resultado.puntajeFuncional : null,
      puntaje_comportamental: hayCalifs ? resultado.puntajeComportamental : null,
      escala: resultado.escala,
      observaciones_evaluador: valoracion.observacionesEvaluador.trim() || null,
      fecha_notificacion: fechaValida,
      calificaciones_detalle: calificacionesLimpias,
    };
  }

  return {
    periodo_id: periodoId,
    puntaje_funcional: null,
    puntaje_comportamental: null,
    escala: null,
    observaciones_evaluador: valoracion.observacionesEvaluador.trim() || null,
    fecha_notificacion: fechaValida,
    calificaciones_detalle: calificacionesLimpias,
  };
}

export function mapearLocalAPlanDesarrolloNube(
  periodoId: string,
  plan: AccionPlanDesarrollo[],
  generarId: () => string = () => {
    return typeof crypto !== "undefined" &&
      typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : "00000000-0000-4000-8000-000000000000";
  }
): PlanDesarrolloRow[] {
  return plan
    .filter((item) => item.competenciaId.trim() || item.accionesDesarrollo.trim())
    .map((item) => ({
      id: esUuidValido(item.id) ? item.id : generarId(),
      periodo_id: periodoId,
      competencia_id: item.competenciaId.trim() || "general",
      fortalezas: item.fortalezas.trim() || null,
      oportunidades_mejoramiento: item.oportunidadesMejoramiento.trim() || null,
      acciones_desarrollo: item.accionesDesarrollo.trim() || "Por definir",
      fecha_seguimiento:
        item.fechaSeguimiento && /^\d{4}-\d{2}-\d{2}$/.test(item.fechaSeguimiento)
          ? item.fechaSeguimiento
          : null,
    }));
}

export function mapearNubeAEstadoLocal(
  datos: DatosPeriodoNube
): EstadoEvaluacionLocal {
  const baseAnexo5 = crearAnexo5Inicial();
  const { periodo } = datos;

  const ponderaciones = { ...baseAnexo5.ponderaciones };
  for (const p of datos.ponderaciones) {
    if (
      p.area === "Académica" ||
      p.area === "Administrativa" ||
      p.area === "Comunitaria"
    ) {
      ponderaciones[p.area] = Number(p.porcentaje);
    }
  }

  const mapaContribuciones = new Map<string, ContribucionRow>();
  for (const row of datos.contribuciones) {
    mapaContribuciones.set(row.competencia_id, row);
  }

  const contribuciones: ContribucionConcertada[] =
    COMPETENCIAS_FUNCIONALES_DOCENTE.map((comp) => {
      const row = mapaContribuciones.get(comp.id);
      return {
        competenciaId: comp.id,
        area: comp.area as AreaGestionDocente,
        competenciaNombre: obtenerNombreOficialAnexo5(comp),
        contribucion: row?.texto ?? "",
        criterios: row?.criterios_texto ?? "",
        evidenciasPrevistas: row?.evidencias_previstas_texto ?? "",
        evidenciasSegundaValoracion:
          row?.evidencias_segunda_valoracion_texto ?? "",
      };
    });

  const mapaComportamentales = new Map(
    COMPETENCIAS_COMPORTAMENTALES.map((c) => [c.id, c.nombre])
  );

  const comportamentales: ComportamentalConcertada[] = datos.comportamentales.map(
    (row) => ({
      competenciaId: row.competencia_id,
      competenciaNombre:
        mapaComportamentales.get(row.competencia_id) ?? row.competencia_id,
      evidenciasPrevistas: row.evidencias_previstas ?? "",
      evidenciasSegundaValoracion: row.evidencias_segunda_valoracion ?? "",
    })
  );

  const evidenciasOrdenadas = [...datos.evidencias]
    .sort((a, b) => a.numero_folio - b.numero_folio)
    .map<EvidenciaAnexo2>((row) => ({
      id: row.id,
      numeroFolio: row.numero_folio,
      fechaIncorporacion: row.fecha_incorporacion,
      tipo: row.tipo,
      nombre: row.nombre,
      descripcionOEnlace: row.descripcion_o_enlace ?? "",
      competenciasSoportadas: Array.isArray(row.competencias_soportadas)
        ? row.competencias_soportadas
        : [],
      firma: row.firma ?? "",
      observaciones: row.observaciones ?? "",
      archivoStoragePath: row.archivo_storage_path ?? null,
      archivoNombreOriginal: row.archivo_nombre_original ?? null,
      archivoMime: row.archivo_mime ?? null,
      archivoSizeBytes: row.archivo_size_bytes ?? null,
    }));

  return {
    version: 1,
    anexo5: {
      datosGenerales: {
        establecimientoEducativo: periodo.establecimiento_nombre ?? "",
        codigoDane: periodo.codigo_dane ?? "",
        nombreEvaluado: periodo.nombre_evaluado ?? "",
        cedulaEvaluado: periodo.cedula_evaluado ?? "",
        nombreEvaluador: periodo.nombre_evaluador ?? "",
        cedulaEvaluador: periodo.cedula_evaluador ?? "",
        ciudad: periodo.ciudad ?? "",
        fechaConcertacion:
          periodo.fecha_concertacion ?? baseAnexo5.datosGenerales.fechaConcertacion,
        anioEscolar: periodo.anio_escolar,
      },
      ponderaciones,
      contribuciones,
      comportamentales,
      plantilla: periodo.plantilla_anexo5 ?? "men-vigente-1-col",
      actualizadoEn: periodo.updated_at ?? new Date().toISOString(),
    },
    evidencias: renumerarFolios(evidenciasOrdenadas),
    valoracion: datos.valoracion
      ? {
          calificaciones:
            datos.valoracion.calificaciones_detalle &&
            typeof datos.valoracion.calificaciones_detalle === "object"
              ? { ...datos.valoracion.calificaciones_detalle }
              : {},
          observacionesEvaluador:
            datos.valoracion.observaciones_evaluador ?? "",
          fechaNotificacion: datos.valoracion.fecha_notificacion ?? "",
        }
      : crearValoracionInicial(),
    planDesarrollo: Array.isArray(datos.planDesarrollo)
      ? datos.planDesarrollo.map<AccionPlanDesarrollo>((row) => {
          const nombreFunc = COMPETENCIAS_FUNCIONALES_DOCENTE.find(
            (c) => c.id === row.competencia_id
          );
          const nombreComp = COMPETENCIAS_COMPORTAMENTALES.find(
            (c) => c.id === row.competencia_id
          );
          return {
            id: row.id,
            competenciaId: row.competencia_id,
            competenciaNombre: nombreFunc
              ? obtenerNombreOficialAnexo5(nombreFunc)
              : (nombreComp?.nombre ?? row.competencia_id),
            fortalezas: row.fortalezas ?? "",
            oportunidadesMejoramiento: row.oportunidades_mejoramiento ?? "",
            accionesDesarrollo: row.acciones_desarrollo ?? "",
            fechaSeguimiento: row.fecha_seguimiento ?? "",
          };
        })
      : [],
  };
}

export function tieneDatosLocalesSignificativos(
  estado: EstadoEvaluacionLocal
): boolean {
  const dg = estado.anexo5.datosGenerales;
  const tieneDatosGenerales = Boolean(
    dg.establecimientoEducativo.trim() ||
      dg.codigoDane.trim() ||
      dg.nombreEvaluado.trim() ||
      dg.nombreEvaluador.trim() ||
      dg.ciudad.trim()
  );
  const tieneContribuciones = estado.anexo5.contribuciones.some(
    (c) =>
      c.contribucion.trim().length > 0 ||
      c.criterios.trim().length > 0 ||
      c.evidenciasPrevistas.trim().length > 0
  );
  const tieneComportamentales = estado.anexo5.comportamentales.length > 0;
  const tieneEvidencias = estado.evidencias.length > 0;
  const tieneValoracion = Boolean(
    estado.valoracion &&
      (Object.values(estado.valoracion.calificaciones ?? {}).some(
        (v) => v !== null && v !== undefined
      ) ||
        estado.valoracion.observacionesEvaluador.trim().length > 0 ||
        estado.valoracion.fechaNotificacion.trim().length > 0)
  );
  const tienePlan = (estado.planDesarrollo?.length ?? 0) > 0;

  return (
    tieneDatosGenerales ||
    tieneContribuciones ||
    tieneComportamentales ||
    tieneEvidencias ||
    tieneValoracion ||
    tienePlan
  );
}
