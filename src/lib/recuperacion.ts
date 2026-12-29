/**
 * Recuperación de contraseña («¿Olvidaste tu contraseña?»).
 *
 * Supabase envía un correo con un enlace que vuelve a la aplicación con una
 * sesión temporal de recuperación. Según la configuración del proyecto, el
 * enlace puede llegar de dos formas:
 * - flujo implícito: `#access_token=...&type=recovery`
 * - flujo PKCE: `?code=...` (el parámetro `type` no siempre viaja)
 * y, si el enlace venció o ya se usó: `#error=...&error_code=otp_expired`.
 */

/** Dirección pública de la aplicación (producción en Vercel). */
export const URL_SITIO_PUBLICO = "https://evaluacion-docente-1278.vercel.app";

/** Página donde el docente escribe su nueva contraseña. */
export const RUTA_RESTABLECER = "/cuenta/restablecer";

/** Marca en sessionStorage: hay una recuperación de contraseña en curso. */
export const CLAVE_RECUPERACION = "decreto-1278-recuperacion-contrasena";

/** URL a la que Supabase redirige después de abrir el enlace del correo. */
export function urlRedireccionRecuperacion(): string {
  return URL_SITIO_PUBLICO + RUTA_RESTABLECER;
}

export interface ParametrosRetornoAuth {
  esRecuperacion: boolean;
  tieneCodigoPkce: boolean;
  error: string | null;
  errorCode: string | null;
  descripcionError: string | null;
}

function leerParametros(parte: string): URLSearchParams {
  const limpio = parte.replace(/^[#?]/, "");
  return new URLSearchParams(limpio);
}

/** Analiza la URL de retorno (hash y query) después de abrir un enlace de correo. */
export function analizarRetornoAuth(
  hash: string | null | undefined,
  search: string | null | undefined
): ParametrosRetornoAuth {
  const h = leerParametros(hash ?? "");
  const q = leerParametros(search ?? "");
  const tipo = h.get("type") ?? q.get("type");
  const error = h.get("error") ?? q.get("error");
  const errorCode = h.get("error_code") ?? q.get("error_code");
  const descripcionError =
    h.get("error_description") ?? q.get("error_description");
  return {
    esRecuperacion: tipo === "recovery",
    tieneCodigoPkce: Boolean(q.get("code")),
    error: error ?? null,
    errorCode: errorCode ?? null,
    descripcionError: descripcionError
      ? descripcionError.replace(/\+/g, " ")
      : null,
  };
}

/** Validación local de la nueva contraseña. Devuelve un mensaje o null si es válida. */
export function validarNuevaContrasena(
  nueva: string,
  confirmacion: string
): string | null {
  if (nueva.length < 6) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  if (nueva !== confirmacion) {
    return "Las dos contraseñas no coinciden. Escríbelas de nuevo.";
  }
  return null;
}

let retornoInicialCapturado: ParametrosRetornoAuth | null = null;

/**
 * Guarda los parámetros de retorno del enlace del correo la primera vez que se
 * consultan. Supabase limpia el hash de la URL al procesar el enlace, así que
 * la página de restablecer podría llegar tarde para leer el error.
 */
export function capturarRetornoAuthInicial(): ParametrosRetornoAuth | null {
  if (typeof window === "undefined") return null;
  if (!retornoInicialCapturado) {
    retornoInicialCapturado = analizarRetornoAuth(
      window.location.hash,
      window.location.search
    );
  }
  return retornoInicialCapturado;
}
