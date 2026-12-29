/**
 * Traduce al español los mensajes de error más comunes de Supabase Auth,
 * con redacción clara para docentes. Si el mensaje ya está en español
 * (mensajes propios de la aplicación) se devuelve tal cual; si llega otro
 * mensaje técnico desconocido se devuelve un texto amigable de respaldo.
 */

const RESPALDO_GENERICO =
  "No pudimos completar la operación de tu cuenta. Inténtalo de nuevo en unos minutos; si el problema continúa, revisa tu conexión a internet.";

const MENSAJE_RED =
  "No pudimos conectarnos con el servidor. Revisa tu conexión a internet e inténtalo de nuevo.";

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function pareceEspanol(original: string): boolean {
  if (/[áéíóúñ¿¡]/i.test(original)) return true;
  const n = normalizar(original);
  return /\b(escribe|correo|contrasena|sesion|cuenta|nube|datos|intenta|intentalo|revisa|no se pudo|no se pudieron|error inesperado|debes|tienes|tu)\b/.test(
    n
  );
}

export function translateAuthError(
  message: string | null | undefined,
  code?: string | null
): string {
  const original = (message ?? "").trim();
  const m = normalizar(`${code ?? ""} ${original}`);

  if (!original && !code) return RESPALDO_GENERICO;

  if (
    m.includes("invalid login credentials") ||
    m.includes("invalid_credentials") ||
    m.includes("invalid credentials")
  ) {
    return "Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.";
  }

  if (m.includes("email not confirmed") || m.includes("email_not_confirmed")) {
    return "Tu correo aún no ha sido confirmado. Revisa tu bandeja de entrada (o la carpeta de spam) y abre el enlace de confirmación que te enviamos.";
  }

  if (
    m.includes("already registered") ||
    m.includes("already been registered") ||
    m.includes("user_already_exists") ||
    m.includes("email_exists")
  ) {
    return "Ya existe una cuenta con este correo. Inicia sesión en la pestaña «Iniciar sesión».";
  }

  const passwordCorta = m.match(
    /password should be at least (\d+) characters?/
  );
  if (passwordCorta || m.includes("weak_password") || m.includes("password is too short")) {
    const minimo = passwordCorta?.[1] ?? "6";
    return `La contraseña debe tener al menos ${minimo} caracteres.`;
  }

  if (
    m.includes("unable to validate email") ||
    m.includes("invalid format") ||
    m.includes("invalid email") ||
    m.includes("email_address_invalid") ||
    m.includes("validation_failed")
  ) {
    return "El correo electrónico no es válido. Revisa que esté bien escrito (por ejemplo, docente@institucion.edu.co).";
  }

  if (
    m.includes("rate limit") ||
    m.includes("rate_limit") ||
    m.includes("too many requests") ||
    m.includes("over_request_rate_limit") ||
    m.includes("for security purposes")
  ) {
    return "Hiciste demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.";
  }

  if (
    m.includes("failed to fetch") ||
    m.includes("network") ||
    m.includes("networkerror") ||
    m.includes("load failed") ||
    m.includes("fetch failed") ||
    m.includes("timeout") ||
    m.includes("timed out") ||
    m.includes("offline")
  ) {
    return MENSAJE_RED;
  }

  if (
    m.includes("signup is disabled") ||
    m.includes("signups not allowed") ||
    m.includes("signup_disabled")
  ) {
    return "El registro de nuevas cuentas está deshabilitado en este momento. Consulta con el administrador de la aplicación.";
  }

  if (
    m.includes("otp_expired") ||
    m.includes("email link is invalid or has expired") ||
    m.includes("token has expired or is invalid") ||
    m.includes("invalid or expired") ||
    m.includes("flow state") ||
    m.includes("flow_state") ||
    m.includes("code verifier") ||
    m.includes("bad_code_verifier") ||
    m.includes("access_denied")
  ) {
    return "El enlace para restablecer la contraseña no es válido, ya venció o ya fue usado. Pide un enlace nuevo desde «¿Olvidaste tu contraseña?».";
  }

  if (
    m.includes("same_password") ||
    m.includes("should be different from the old password")
  ) {
    return "La nueva contraseña debe ser diferente de la anterior. Escribe otra contraseña.";
  }

  if (
    m.includes("email address not authorized") ||
    m.includes("email_address_not_authorized")
  ) {
    return "No se pudo enviar el correo a esa dirección. Revisa que el correo esté bien escrito o consulta con el administrador de la aplicación.";
  }

  if (m.includes("over_email_send_rate_limit") || m.includes("email rate limit")) {
    return "Se enviaron demasiados correos en poco tiempo. Espera unos minutos antes de pedir otro enlace.";
  }

  if (m.includes("session missing") || m.includes("session_not_found") || m.includes("jwt expired")) {
    return "Tu sesión expiró. Vuelve a iniciar sesión para continuar.";
  }

  if (pareceEspanol(original)) return original;

  return RESPALDO_GENERICO;
}

/** Traduce un error capturado (Error, AuthError de Supabase u otro valor). */
export function translateAuthException(err: unknown, respaldo?: string): string {
  if (err && typeof err === "object") {
    const e = err as { message?: unknown; code?: unknown };
    const mensaje = typeof e.message === "string" ? e.message : "";
    const code = typeof e.code === "string" ? e.code : undefined;
    if (mensaje || code) return translateAuthError(mensaje, code);
  }
  if (typeof err === "string" && err.trim()) return translateAuthError(err);
  return respaldo ?? RESPALDO_GENERICO;
}
