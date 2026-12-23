import {
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type {
  AccionPlanDesarrollo,
  AreaGestionDocente,
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
  ValoracionFinal,
} from "@/lib/types";
import { renumerarFolios } from "@/lib/validaciones";
import { crearValoracionInicial } from "@/lib/valoracion";


export function crearAnexo5Inicial(): EstadoAnexo5 {
  const hoy = new Date().toISOString().slice(0, 10);
  const anioActual = new Date().getFullYear();

  return {
    datosGenerales: {
      establecimientoEducativo: "",
      codigoDane: "",
      nombreEvaluado: "",
      cedulaEvaluado: "",
      nombreEvaluador: "",
      cedulaEvaluador: "",
      ciudad: "",
      fechaConcertacion: hoy,
      anioEscolar: anioActual,
    },
    ponderaciones: {
      Académica: 40,
      Administrativa: 15,
      Comunitaria: 15,
    },
    contribuciones: COMPETENCIAS_FUNCIONALES_DOCENTE.map((comp) => ({
      competenciaId: comp.id,
      area: comp.area as AreaGestionDocente,
      competenciaNombre: obtenerNombreOficialAnexo5(comp),
      contribucion: "",
      criterios: "",
      evidenciasPrevistas: "",
      evidenciasSegundaValoracion: "",
    })),
    comportamentales: [],
    plantilla: "men-vigente-1-col",
    actualizadoEn: new Date().toISOString(),
  };
}

export function crearEstadoInicial(): EstadoEvaluacionLocal {
  return {
    version: 1,
    anexo5: crearAnexo5Inicial(),
    evidencias: [],
    valoracion: crearValoracionInicial(),
    planDesarrollo: [],
  };
}

/**
 * Almacenamiento local aislado por usuario.
 *
 * - `decreto-1278-evaluacion-v1:anonimo`: espacio del borrador ANÓNIMO (modo sin cuenta).
 * - `decreto-1278-evaluacion-v1:usuario:<userId>`: espacio propio de cada usuario autenticado.
 * - `decreto-1278-evaluacion-v1` (clave heredada): donde las versiones anteriores
 *   guardaban el expediente de cualquier sesión.
 * - `decreto-1278-evaluacion-v1:dueno-legado`: dueño explícito de la clave heredada
 *   ("anonimo" o un `user.id`), si se conoce.
 * - `decreto-1278-evaluacion-v1:ultimo-usuario`: último usuario autenticado en este
 *   navegador (ayuda a atribuir datos heredados sin dueño).
 */
export const STORAGE_KEY = "decreto-1278-evaluacion-v1";
export const CLAVE_ANONIMA = STORAGE_KEY + ":anonimo";
export const PREFIJO_CLAVE_USUARIO = STORAGE_KEY + ":usuario:";
export const META_DUENO_LEGADO_KEY = STORAGE_KEY + ":dueno-legado";
export const META_ULTIMO_USUARIO_KEY = STORAGE_KEY + ":ultimo-usuario";
const DUENO_ANONIMO = "anonimo";

export function claveUsuario(userId: string): string {
  return PREFIJO_CLAVE_USUARIO + userId;
}

/** `undefined` = la sesión aún no se ha resuelto; `null` = sin sesión. */
let ambitoActivo: string | null | undefined = undefined;

function almacen(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function leer(clave: string): string | null {
  try {
    return almacen()?.getItem(clave) ?? null;
  } catch {
    return null;
  }
}

function escribir(clave: string, valor: string): void {
  try {
    almacen()?.setItem(clave, valor);
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

function borrar(clave: string): void {
  try {
    almacen()?.removeItem(clave);
  } catch {
    // Ignorar
  }
}

/** Lee el usuario de la sesión de Supabase persistida en este navegador (si existe). */
export function leerUsuarioSesionPersistida(): string | null {
  const st = almacen();
  if (!st) return null;
  try {
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i);
      if (!k || !/^sb-.*-auth-token$/.test(k)) continue;
      const raw = st.getItem(k);
      if (!raw) continue;
      let texto = raw;
      if (texto.startsWith("base64-")) {
        try {
          texto = atob(texto.slice(7));
        } catch {
          continue;
        }
      }
      try {
        const obj = JSON.parse(texto) as {
          user?: { id?: string };
          currentSession?: { user?: { id?: string } };
        };
        const id = obj.user?.id ?? obj.currentSession?.user?.id;
        if (typeof id === "string" && id) return id;
      } catch {
        // continuar
      }
    }
  } catch {
    return null;
  }
  return null;
}

function normalizarEstado(parsed: Partial<EstadoEvaluacionLocal>): EstadoEvaluacionLocal {
  const base = crearEstadoInicial();
  const valoracionBase = crearValoracionInicial();
  const valoracionParsed = parsed.valoracion as Partial<ValoracionFinal> | undefined;
  const anexo5 = parsed.anexo5 as EstadoAnexo5;

  return {
    version: 1,
    anexo5: {
      ...base.anexo5,
      ...anexo5,
      datosGenerales: {
        ...base.anexo5.datosGenerales,
        ...(anexo5.datosGenerales ?? {}),
      },
      ponderaciones: {
        ...base.anexo5.ponderaciones,
        ...(anexo5.ponderaciones ?? {}),
      },
      contribuciones:
        Array.isArray(anexo5.contribuciones) && anexo5.contribuciones.length === 8
          ? anexo5.contribuciones
          : base.anexo5.contribuciones,
      comportamentales: Array.isArray(anexo5.comportamentales)
        ? anexo5.comportamentales
        : [],
    },
    evidencias: Array.isArray(parsed.evidencias)
      ? renumerarFolios(parsed.evidencias as EvidenciaAnexo2[])
      : [],
    valoracion: {
      calificaciones:
        valoracionParsed &&
        typeof valoracionParsed.calificaciones === "object" &&
        valoracionParsed.calificaciones !== null
          ? { ...valoracionParsed.calificaciones }
          : valoracionBase.calificaciones,
      observacionesEvaluador:
        typeof valoracionParsed?.observacionesEvaluador === "string"
          ? valoracionParsed.observacionesEvaluador
          : "",
      fechaNotificacion:
        typeof valoracionParsed?.fechaNotificacion === "string"
          ? valoracionParsed.fechaNotificacion
          : "",
    },
    planDesarrollo: Array.isArray(parsed.planDesarrollo)
      ? (parsed.planDesarrollo as AccionPlanDesarrollo[])
      : [],
  };
}

function parsearEstado(raw: string | null): EstadoEvaluacionLocal | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<EstadoEvaluacionLocal>;
    if (!parsed || !parsed.anexo5) return null;
    return normalizarEstado(parsed);
  } catch {
    return null;
  }
}

function serializar(estado: EstadoEvaluacionLocal): string {
  return JSON.stringify({
    ...estado,
    anexo5: {
      ...estado.anexo5,
      actualizadoEn: new Date().toISOString(),
    },
  });
}

function borrarLegado(): void {
  borrar(STORAGE_KEY);
  borrar(META_DUENO_LEGADO_KEY);
}

/**
 * Dueño del contenido de la clave heredada: "anonimo", un user.id, o null si no
 * existe. Sin metadato explícito (datos de la versión anterior):
 * - si hay una sesión de Supabase persistida en el navegador, pertenece a ese usuario;
 * - si no, pertenece al último usuario autenticado registrado en este navegador;
 * - si nunca hubo sesión registrada, se considera borrador anónimo.
 */
function duenoLegado(): string | null {
  if (!leer(STORAGE_KEY)) return null;
  const meta = leer(META_DUENO_LEGADO_KEY);
  if (meta) return meta;
  const persistido = leerUsuarioSesionPersistida();
  if (persistido) return persistido;
  const ultimo = leer(META_ULTIMO_USUARIO_KEY);
  if (ultimo) return ultimo;
  return DUENO_ANONIMO;
}

/** Borrador anónimo: clave anónima nueva, o clave heredada si es anónima. */
function leerBorradorAnonimoRaw(): string | null {
  const propio = leer(CLAVE_ANONIMA);
  if (propio) return propio;
  if (duenoLegado() === DUENO_ANONIMO) return leer(STORAGE_KEY);
  return null;
}

/**
 * Si existe la clave heredada sin metadato de dueño, deja escrito su dueño
 * mientras todavía se puede deducir (sesión persistida o último usuario), para
 * que no cambie de atribución cuando otro usuario inicie sesión después.
 */
function sellarDuenoLegado(): void {
  if (!leer(STORAGE_KEY) || leer(META_DUENO_LEGADO_KEY)) return;
  const dueno = duenoLegado();
  if (dueno) escribir(META_DUENO_LEGADO_KEY, dueno);
}

function borrarBorradorAnonimo(): void {
  borrar(CLAVE_ANONIMA);
  if (duenoLegado() === DUENO_ANONIMO) borrarLegado();
}

/** ¿Hay un borrador anónimo (sin dueño) guardado en este navegador? */
export function hayBorradorAnonimo(): boolean {
  return leerBorradorAnonimoRaw() !== null;
}

export function leerBorradorAnonimo(): EstadoEvaluacionLocal | null {
  return parsearEstado(leerBorradorAnonimoRaw());
}

/** Resuelve el ámbito si AuthProvider aún no lo hizo (lectura temprana). */
function ambito(): string | null {
  if (ambitoActivo !== undefined) return ambitoActivo;
  return leerUsuarioSesionPersistida();
}

/**
 * Define el ámbito activo del almacenamiento local.
 * - `undefined`: sesión todavía sin resolver.
 * - `null`: sin sesión (espacio anónimo).
 * - `userId`: espacio propio de ese usuario.
 *
 * Al activar un usuario se migran a su espacio los datos heredados que le
 * pertenezcan. Nunca se cargan datos de otro usuario.
 */
export function definirAmbitoLocal(userId: string | null | undefined): void {
  if (userId === undefined) {
    ambitoActivo = undefined;
    return;
  }
  ambitoActivo = userId;
  if (!almacen()) return;
  sellarDuenoLegado();
  if (!userId) return;

  // Calcular el dueño ANTES de registrar al usuario actual como último usuario.
  const dueno = duenoLegado();
  escribir(META_ULTIMO_USUARIO_KEY, userId);

  if (dueno === userId) {
    // Datos heredados de la versión anterior escritos por este mismo usuario.
    if (!leer(claveUsuario(userId))) {
      const legado = leer(STORAGE_KEY);
      if (legado) escribir(claveUsuario(userId), legado);
    }
    borrarLegado();
  }
}

export function obtenerAmbitoLocal(): string | null | undefined {
  return ambitoActivo;
}

/**
 * Estado local visible en el ámbito actual.
 * - Sin sesión: borrador anónimo (nunca datos de un usuario autenticado).
 * - Con sesión: espacio propio del usuario; si está vacío y existe un borrador
 *   anónimo, se muestra ese borrador (para poder subirlo). Nunca datos de otro usuario.
 */
export function cargarEstadoLocal(): EstadoEvaluacionLocal {
  if (!almacen()) return crearEstadoInicial();
  const userId = ambito();
  if (!userId) {
    return leerBorradorAnonimo() ?? crearEstadoInicial();
  }
  const propio = parsearEstado(leer(claveUsuario(userId)));
  if (propio) return propio;
  return leerBorradorAnonimo() ?? crearEstadoInicial();
}

/** Indica si lo que ve el usuario autenticado proviene del borrador anónimo. */
export function estadoProvieneDeBorradorAnonimo(userId: string): boolean {
  if (!almacen()) return false;
  if (leer(claveUsuario(userId))) return false;
  return hayBorradorAnonimo();
}

export function guardarEstadoLocal(estado: EstadoEvaluacionLocal): void {
  if (!almacen()) return;
  const userId = ambito();
  if (!userId) {
    escribir(CLAVE_ANONIMA, serializar(estado));
    // La versión anónima heredada ya quedó copiada en la clave anónima nueva.
    if (duenoLegado() === DUENO_ANONIMO) borrarLegado();
    return;
  }
  escribir(claveUsuario(userId), serializar(estado));
  // Si el usuario estaba viendo o editando el borrador anónimo, queda migrado a
  // su espacio y deja de estar disponible para otro docente.
  borrarBorradorAnonimo();
}

/** Limpia el espacio local del ámbito actual (botón «Restablecer»). */
export function limpiarEstadoLocal(): EstadoEvaluacionLocal {
  const userId = ambito();
  if (userId) borrar(claveUsuario(userId));
  borrarBorradorAnonimo();
  return crearEstadoInicial();
}

/**
 * Limpieza al cerrar sesión (botón «Cerrar sesión» o evento SIGNED_OUT):
 * borra el espacio local del usuario, el borrador anónimo y cualquier residuo
 * de la clave heredada, y deja el ámbito en modo anónimo limpio.
 */
export function limpiarDatosLocalesAlCerrarSesion(userId: string | null): void {
  if (userId) {
    borrar(claveUsuario(userId));
    escribir(META_ULTIMO_USUARIO_KEY, userId);
  }
  borrar(CLAVE_ANONIMA);
  borrarLegado();
  ambitoActivo = null;
}

export function descargarArchivo(
  contenido: string,
  nombreArchivo: string,
  tipoMime: string
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([contenido], { type: tipoMime });
  descargarBlob(blob, nombreArchivo);
}

export function descargarBinario(
  bytes: Uint8Array,
  nombreArchivo: string,
  tipoMime: string
): void {
  if (typeof window === "undefined") return;
  const copia = new Uint8Array(bytes.byteLength);
  copia.set(bytes);
  const blob = new Blob([copia.buffer], { type: tipoMime });
  descargarBlob(blob, nombreArchivo);
}

export function descargarBlob(blob: Blob, nombreArchivo: string): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
