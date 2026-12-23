import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AccionPlanDesarrollo,
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
  ValoracionFinal,
} from "@/lib/types";
import {
  BUCKET_EVIDENCIAS,
  construirRutaStorageEvidencia,
  mapearLocalAEvidenciasNube,
  mapearLocalAPeriodoNube,
  mapearLocalAPlanDesarrolloNube,
  mapearLocalAValoracionNube,
  mapearNubeAEstadoLocal,
  validarArchivoEvidencia,
  type ComportamentalRow,
  type ContribucionRow,
  type EvidenciaRow,
  type PeriodoAnualRow,
  type PlanDesarrolloRow,
  type PonderacionAreaRow,
  type ValoracionFinalRow,
} from "@/lib/supabase/storage-paths";

export interface ResultadoCargaNube {
  periodoId: string | null;
  estado: EstadoEvaluacionLocal | null;
}

export interface ArchivoSubidoEvidencia {
  path: string;
  nombreOriginal: string;
  mime: string;
  sizeBytes: number;
}

/**
 * Asegura que el usuario autenticado tenga fila en `public.perfiles`
 * (respaldo idempotente al trigger `on_auth_user_created`).
 */
async function asegurarPerfilExiste(
  supabase: SupabaseClient,
  userId: string
): Promise<void> {
  const { data: userResp } = await supabase.auth.getUser();
  const user = userResp?.user;
  const nombreDesdeMeta =
    typeof user?.user_metadata?.nombre_completo === "string"
      ? user.user_metadata.nombre_completo.trim()
      : "";
  const nombre =
    nombreDesdeMeta ||
    (user?.email ? user.email.split("@")[0] : "") ||
    "Docente";

  await supabase.from("perfiles").upsert(
    {
      id: userId,
      nombre_completo: nombre,
      rol: "docente",
    },
    { onConflict: "id", ignoreDuplicates: true }
  );
}

/**
 * Carga la evaluación anual del docente autenticado desde Supabase
 * (Anexo 5, Anexo 2, Valoración Final y Plan de Desarrollo).
 */
export async function cargarEvaluacionDesdeNube(
  supabase: SupabaseClient,
  userId: string,
  anioEscolar?: number
): Promise<ResultadoCargaNube> {
  let query = supabase
    .from("periodos_anuales")
    .select("*")
    .eq("docente_id", userId);

  if (typeof anioEscolar === "number") {
    query = query.eq("anio_escolar", anioEscolar);
  } else {
    query = query.order("anio_escolar", { ascending: false }).limit(1);
  }

  const { data: periodos, error: periodoError } = await query;
  if (periodoError) {
    throw new Error(`No se pudo consultar el periodo anual: ${periodoError.message}`);
  }

  const periodo = (periodos?.[0] as PeriodoAnualRow | undefined) ?? null;
  if (!periodo) {
    return { periodoId: null, estado: null };
  }

  const [pondRes, contribRes, compRes, evidRes, valRes, planRes] =
    await Promise.all([
      supabase
        .from("ponderaciones_area")
        .select("periodo_id, area, porcentaje")
        .eq("periodo_id", periodo.id),
      supabase
        .from("contribuciones")
        .select(
          "periodo_id, competencia_id, area, texto, criterios_texto, evidencias_previstas_texto, evidencias_segunda_valoracion_texto"
        )
        .eq("periodo_id", periodo.id),
      supabase
        .from("comportamentales_seleccionadas")
        .select(
          "periodo_id, competencia_id, evidencias_previstas, evidencias_segunda_valoracion"
        )
        .eq("periodo_id", periodo.id),
      supabase
        .from("evidencias")
        .select(
          "id, periodo_id, numero_folio, fecha_incorporacion, tipo, nombre, descripcion_o_enlace, archivo_storage_path, archivo_nombre_original, archivo_mime, archivo_size_bytes, competencias_soportadas, firma, observaciones"
        )
        .eq("periodo_id", periodo.id)
        .order("numero_folio", { ascending: true }),
      supabase
        .from("valoraciones_finales")
        .select(
          "id, periodo_id, puntaje_funcional, puntaje_comportamental, puntaje_total, escala, observaciones_evaluador, fecha_notificacion, calificaciones_detalle"
        )
        .eq("periodo_id", periodo.id)
        .maybeSingle(),
      supabase
        .from("planes_desarrollo")
        .select(
          "id, periodo_id, competencia_id, fortalezas, oportunidades_mejoramiento, acciones_desarrollo, fecha_seguimiento"
        )
        .eq("periodo_id", periodo.id)
        .order("created_at", { ascending: true }),
    ]);

  if (pondRes.error) {
    throw new Error(`Error cargando ponderaciones: ${pondRes.error.message}`);
  }
  if (contribRes.error) {
    throw new Error(`Error cargando contribuciones: ${contribRes.error.message}`);
  }
  if (compRes.error) {
    throw new Error(`Error cargando comportamentales: ${compRes.error.message}`);
  }
  if (evidRes.error) {
    throw new Error(`Error cargando evidencias: ${evidRes.error.message}`);
  }
  if (valRes.error) {
    throw new Error(`Error cargando valoración final: ${valRes.error.message}`);
  }
  if (planRes.error) {
    throw new Error(`Error cargando plan de desarrollo: ${planRes.error.message}`);
  }

  const estado = mapearNubeAEstadoLocal({
    periodo,
    ponderaciones: (pondRes.data ?? []) as PonderacionAreaRow[],
    contribuciones: (contribRes.data ?? []) as ContribucionRow[],
    comportamentales: (compRes.data ?? []) as ComportamentalRow[],
    evidencias: (evidRes.data ?? []) as EvidenciaRow[],
    valoracion: (valRes.data as ValoracionFinalRow | null) ?? null,
    planDesarrollo: (planRes.data ?? []) as PlanDesarrolloRow[],
  });

  return { periodoId: periodo.id, estado };
}

/**
 * Guarda o actualiza el Anexo 5 completo (datos generales, ponderaciones,
 * 8 contribuciones funcionales y comportamentales seleccionadas) en Supabase.
 */
export async function guardarAnexo5EnNube(
  supabase: SupabaseClient,
  userId: string,
  anexo5: EstadoAnexo5
): Promise<{ periodoId: string }> {
  await asegurarPerfilExiste(supabase, userId);

  const payload = mapearLocalAPeriodoNube(userId, anexo5);

  const { data: periodoData, error: periodoError } = await supabase
    .from("periodos_anuales")
    .upsert(
      {
        ...payload.periodo,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "docente_id,anio_escolar" }
    )
    .select("id")
    .single();

  if (periodoError || !periodoData?.id) {
    throw new Error(
      `No se pudo guardar el periodo anual: ${periodoError?.message ?? "sin ID"}`
    );
  }

  const periodoId = periodoData.id as string;

  const [pondRes, contribRes, delCompRes] = await Promise.all([
    supabase.from("ponderaciones_area").upsert(
      payload.ponderaciones.map((p) => ({ ...p, periodo_id: periodoId })),
      { onConflict: "periodo_id,area" }
    ),
    supabase.from("contribuciones").upsert(
      payload.contribuciones.map((c) => ({
        ...c,
        periodo_id: periodoId,
        updated_at: new Date().toISOString(),
      })),
      { onConflict: "periodo_id,competencia_id" }
    ),
    supabase
      .from("comportamentales_seleccionadas")
      .delete()
      .eq("periodo_id", periodoId),
  ]);

  if (pondRes.error) {
    throw new Error(`No se pudieron guardar las ponderaciones: ${pondRes.error.message}`);
  }
  if (contribRes.error) {
    throw new Error(`No se pudieron guardar las contribuciones: ${contribRes.error.message}`);
  }
  if (delCompRes.error) {
    throw new Error(
      `No se pudieron actualizar las competencias comportamentales: ${delCompRes.error.message}`
    );
  }

  if (payload.comportamentales.length > 0) {
    const { error: insCompError } = await supabase
      .from("comportamentales_seleccionadas")
      .insert(
        payload.comportamentales.map((c) => ({ ...c, periodo_id: periodoId }))
      );

    if (insCompError) {
      throw new Error(
        `No se pudieron guardar las competencias comportamentales: ${insCompError.message}`
      );
    }
  }

  return { periodoId };
}

/**
 * Sincroniza la tabla de evidencias (Anexo 2) manteniendo folios consecutivos 1..N
 * sin colisionar con la restricción `unique (periodo_id, numero_folio)`.
 */
export async function sincronizarEvidenciasEnNube(
  supabase: SupabaseClient,
  _userId: string,
  periodoId: string,
  evidencias: EvidenciaAnexo2[]
): Promise<EvidenciaAnexo2[]> {
  const filas = mapearLocalAEvidenciasNube(periodoId, evidencias);

  const { error: delError } = await supabase
    .from("evidencias")
    .delete()
    .eq("periodo_id", periodoId);

  if (delError) {
    throw new Error(
      `No se pudo actualizar la tabla de evidencias: ${delError.message}`
    );
  }

  if (filas.length > 0) {
    const { error: insError } = await supabase.from("evidencias").insert(filas);
    if (insError) {
      throw new Error(
        `No se pudieron guardar las evidencias foliadas: ${insError.message}`
      );
    }
  }

  return filas.map<EvidenciaAnexo2>((row) => ({
    id: row.id,
    numeroFolio: row.numero_folio,
    fechaIncorporacion: row.fecha_incorporacion,
    tipo: row.tipo,
    nombre: row.nombre,
    descripcionOEnlace: row.descripcion_o_enlace ?? "",
    competenciasSoportadas: row.competencias_soportadas,
    firma: row.firma ?? "",
    observaciones: row.observaciones ?? "",
    archivoStoragePath: row.archivo_storage_path,
    archivoNombreOriginal: row.archivo_nombre_original,
    archivoMime: row.archivo_mime,
    archivoSizeBytes: row.archivo_size_bytes,
  }));
}

/**
 * Guarda o actualiza la Valoración Final Anual (calificaciones por competencia,
 * puntajes ponderados, escala, observaciones y fecha de notificación) en Supabase.
 */
export async function guardarValoracionEnNube(
  supabase: SupabaseClient,
  _userId: string,
  periodoId: string,
  valoracion: ValoracionFinal,
  anexo5?: EstadoAnexo5
): Promise<void> {
  const payload = mapearLocalAValoracionNube(periodoId, valoracion, anexo5);

  const { error } = await supabase
    .from("valoraciones_finales")
    .upsert(payload, { onConflict: "periodo_id" });

  if (error) {
    throw new Error(`No se pudo guardar la valoración final: ${error.message}`);
  }
}

/**
 * Sincroniza el Plan de Desarrollo Personal y Profesional del periodo en Supabase.
 */
export async function sincronizarPlanDesarrolloEnNube(
  supabase: SupabaseClient,
  _userId: string,
  periodoId: string,
  plan: AccionPlanDesarrollo[]
): Promise<AccionPlanDesarrollo[]> {
  const filas = mapearLocalAPlanDesarrolloNube(periodoId, plan);

  const { error: delError } = await supabase
    .from("planes_desarrollo")
    .delete()
    .eq("periodo_id", periodoId);

  if (delError) {
    throw new Error(
      `No se pudo actualizar el plan de desarrollo: ${delError.message}`
    );
  }

  if (filas.length > 0) {
    const { error: insError } = await supabase
      .from("planes_desarrollo")
      .insert(filas);

    if (insError) {
      throw new Error(
        `No se pudieron guardar las acciones del plan de desarrollo: ${insError.message}`
      );
    }
  }

  return plan.map((item, idx) => ({
    ...item,
    id: filas[idx]?.id ?? item.id,
  }));
}

/**
 * Sube un archivo de evidencia al bucket privado `evidencias` bajo `<userId>/<periodoId>/...`.
 */
export async function subirArchivoEvidencia(
  supabase: SupabaseClient,
  userId: string,
  periodoId: string,
  archivo: File
): Promise<ArchivoSubidoEvidencia> {
  const validacion = validarArchivoEvidencia(archivo);
  if (!validacion.valido) {
    throw new Error(validacion.error ?? "Archivo no válido.");
  }

  const path = construirRutaStorageEvidencia(userId, periodoId, archivo.name);

  const { error } = await supabase.storage
    .from(BUCKET_EVIDENCIAS)
    .upload(path, archivo, {
      contentType: archivo.type || undefined,
      upsert: false,
    });

  if (error) {
    throw new Error(`No se pudo subir el archivo de evidencia: ${error.message}`);
  }

  return {
    path,
    nombreOriginal: archivo.name,
    mime: archivo.type || "application/octet-stream",
    sizeBytes: archivo.size,
  };
}

/**
 * Genera un enlace firmado temporal (por defecto 1 hora) para ver/descargar
 * un archivo privado del bucket `evidencias`.
 */
export async function obtenerUrlFirmadaEvidencia(
  supabase: SupabaseClient,
  storagePath: string,
  expiresInSeconds: number = 3600
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(BUCKET_EVIDENCIAS)
    .createSignedUrl(storagePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(
      `No se pudo generar el enlace temporal del archivo: ${error?.message ?? "sin URL"}`
    );
  }

  return data.signedUrl;
}

/**
 * Elimina un archivo del bucket privado `evidencias`.
 */
export async function eliminarArchivoEvidencia(
  supabase: SupabaseClient,
  storagePath: string
): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET_EVIDENCIAS)
    .remove([storagePath]);

  if (error) {
    throw new Error(`No se pudo eliminar el archivo en Storage: ${error.message}`);
  }
}

/**
 * Sube el estado local completo (Anexo 5 + Anexo 2 + Valoración + Plan de Desarrollo)
 * a la nube para el usuario autenticado.
 */
export async function subirEstadoLocalANube(
  supabase: SupabaseClient,
  userId: string,
  estadoLocal: EstadoEvaluacionLocal
): Promise<{ periodoId: string; evidencias: EvidenciaAnexo2[] }> {
  const { periodoId } = await guardarAnexo5EnNube(
    supabase,
    userId,
    estadoLocal.anexo5
  );
  const evidencias = await sincronizarEvidenciasEnNube(
    supabase,
    userId,
    periodoId,
    estadoLocal.evidencias
  );

  if (estadoLocal.valoracion) {
    const tieneValoracion =
      Object.values(estadoLocal.valoracion.calificaciones ?? {}).some(
        (v) => v !== null && v !== undefined
      ) ||
      estadoLocal.valoracion.observacionesEvaluador.trim().length > 0 ||
      estadoLocal.valoracion.fechaNotificacion.trim().length > 0;

    if (tieneValoracion) {
      await guardarValoracionEnNube(
        supabase,
        userId,
        periodoId,
        estadoLocal.valoracion,
        estadoLocal.anexo5
      );
    }
  }

  if (estadoLocal.planDesarrollo && estadoLocal.planDesarrollo.length > 0) {
    await sincronizarPlanDesarrolloEnNube(
      supabase,
      userId,
      periodoId,
      estadoLocal.planDesarrollo
    );
  }

  return { periodoId, evidencias };
}
