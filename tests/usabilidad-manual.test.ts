import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { translateAuthError } from "../src/lib/auth-errores";
import {
  RUTA_RESTABLECER,
  URL_SITIO_PUBLICO,
  analizarRetornoAuth,
  urlRedireccionRecuperacion,
  validarNuevaContrasena,
} from "../src/lib/recuperacion";
import { APK_DESCARGA_PUBLICA_URL } from "../src/components/AndroidInstallCard";

const raiz = process.cwd();
const leer = (rel: string) => fs.readFileSync(path.resolve(raiz, rel), "utf8");

describe("Corrección 1: títulos mencionan la Valoración", () => {
  it("el inicio nombra los anexos y la valoración", () => {
    const inicio = leer("src/app/page.tsx");
    assert.match(inicio, /Módulos de la evaluación \(Anexos 1, 5 y 2, y Valoración\)/);
    assert.doesNotMatch(inicio, /Módulos de la evaluación \(Anexos 1, 5 y 2\)/);
  });

  it("el subtítulo del encabezado nombra la valoración", () => {
    const nav = leer("src/components/Navbar.tsx");
    assert.match(nav, /Guía 31 MEN · Anexos 1, 2 y 5 · Valoración/);
  });
});

describe("Corrección 2: botón «Restablecer borrador local» del Anexo 5", () => {
  const anexo5 = leer("src/app/anexo-5/page.tsx");

  it("tiene etiqueta de texto visible y ya no es un ícono sin nombre", () => {
    assert.match(anexo5, /<Trash2[^>]*\/>\s*Restablecer borrador local/);
    assert.doesNotMatch(anexo5, /RotateCcw/);
    assert.doesNotMatch(anexo5, /window\.confirm/);
  });

  it("está separado de los botones de exportación y con estilo destructivo", () => {
    const json = anexo5.indexOf("JSON\n          </button>");
    const zona = anexo5.indexOf("Zona separada: restablecer borrador local");
    const validacion = anexo5.indexOf("Estado de validación normativa");
    assert.ok(json > 0 && zona > json && validacion > zona);
    assert.match(anexo5, /border-red-300 bg-white[^"]*text-red-700/);
  });

  it("pide confirmación en un diálogo que enumera lo que se borra", () => {
    assert.match(anexo5, /role="dialog"/);
    assert.match(anexo5, /aria-modal="true"/);
    assert.match(anexo5, /evidencias del Anexo 2/);
    assert.match(anexo5, /plan de desarrollo/);
    assert.match(anexo5, /la nube no se borra/);
    assert.match(anexo5, /no podrás recuperarlo/);
  });

  it("omite el autoguardado en la nube provocado por el restablecimiento", () => {
    const fn = anexo5.slice(
      anexo5.indexOf("function confirmarRestablecerBorrador()"),
      anexo5.indexOf("const esDosColumnas")
    );
    assert.match(fn, /omitirAutoGuardadoRef\.current = true/);
    assert.match(fn, /setEstado\(limpiarEstadoLocal\(\)\)/);
  });
});

describe("Corrección 3: un solo «Guardar en la nube» en Valoración", () => {
  it("la página de valoración no repite el botón de la barra de nube", () => {
    const val = leer("src/app/valoracion/page.tsx");
    assert.equal((val.match(/Guardar en la nube/g) ?? []).length, 0);
    assert.match(val, /onGuardarAhora=\{guardarEnNubeAhora\}/);
    const banner = leer("src/components/CloudSyncBanner.tsx");
    assert.equal((banner.match(/Guardar en la nube/g) ?? []).length, 1);
  });
});

describe("Corrección 4: descarga pública del APK", () => {
  it("la tarjeta de Android enlaza la descarga directa de la release apk-latest", () => {
    assert.equal(
      APK_DESCARGA_PUBLICA_URL,
      "https://github.com/Juanjo-hub-27/evaluacion-docente-1278/releases/download/apk-latest/evaluacion-docente-1278.apk"
    );
    const card = leer("src/components/AndroidInstallCard.tsx");
    assert.doesNotMatch(card, /actions\/workflows/);
    assert.match(card, /Descargar APK para Android/);
  });

  it("el workflow publica el APK en la release continua solo desde main", () => {
    const wf = leer(".github/workflows/android-apk.yml");
    assert.match(wf, /contents: write/);
    assert.match(wf, /gh release upload apk-latest evaluacion-docente-1278\.apk --clobber/);
    assert.match(wf, /gh release create apk-latest/);
    assert.match(
      wf,
      /if: github\.event_name != 'pull_request' && github\.ref == 'refs\/heads\/main'/
    );
  });
});

describe("Corrección 5: recuperación de contraseña", () => {
  it("redirige el enlace del correo a la página de restablecer del sitio publicado", () => {
    assert.equal(
      urlRedireccionRecuperacion(),
      "https://evaluacion-docente-1278.vercel.app/cuenta/restablecer"
    );
    assert.equal(URL_SITIO_PUBLICO + RUTA_RESTABLECER, urlRedireccionRecuperacion());
  });

  it("reconoce el retorno del enlace en flujo implícito", () => {
    const r = analizarRetornoAuth("#access_token=abc&type=recovery", "");
    assert.equal(r.esRecuperacion, true);
    assert.equal(r.error, null);
  });

  it("reconoce un código PKCE y los errores de enlace vencido", () => {
    const pkce = analizarRetornoAuth("", "?code=1234");
    assert.equal(pkce.tieneCodigoPkce, true);
    const vencido = analizarRetornoAuth(
      "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired",
      ""
    );
    assert.equal(vencido.errorCode, "otp_expired");
    assert.equal(vencido.descripcionError, "Email link is invalid or has expired");
  });

  it("valida la nueva contraseña", () => {
    assert.match(validarNuevaContrasena("123", "123") ?? "", /al menos 6/);
    assert.match(validarNuevaContrasena("abcdef", "abcdeg") ?? "", /no coinciden/);
    assert.equal(validarNuevaContrasena("abcdef", "abcdef"), null);
  });

  it("la pantalla de acceso ofrece «¿Olvidaste tu contraseña?» y envía el correo", () => {
    const cuenta = leer("src/app/cuenta/page.tsx");
    assert.match(cuenta, /¿Olvidaste tu contraseña\?/);
    assert.match(cuenta, /resetPasswordForEmail\(correo, \{\s*redirectTo: urlRedireccionRecuperacion\(\),/);
  });

  it("existe la página para escribir la nueva contraseña", () => {
    const pagina = leer("src/app/cuenta/restablecer/page.tsx");
    assert.match(pagina, /updateUser\(\{ password: nueva \}\)/);
    assert.match(pagina, /Guardar nueva contraseña/);
  });

  it("traduce al español los errores propios de la recuperación", () => {
    assert.match(
      translateAuthError("Email link is invalid or has expired", "otp_expired"),
      /venció/
    );
    assert.match(
      translateAuthError("New password should be different from the old password."),
      /diferente de la anterior/
    );
    assert.match(
      translateAuthError("Email rate limit exceeded", "over_email_send_rate_limit"),
      /demasiados/
    );
    // Los mensajes anteriores siguen igual.
    assert.equal(
      translateAuthError("Invalid login credentials"),
      "Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo."
    );
  });
});
