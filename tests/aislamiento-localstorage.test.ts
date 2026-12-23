import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  CLAVE_ANONIMA,
  META_ULTIMO_USUARIO_KEY,
  STORAGE_KEY,
  cargarEstadoLocal,
  claveUsuario,
  crearEstadoInicial,
  definirAmbitoLocal,
  estadoProvieneDeBorradorAnonimo,
  guardarEstadoLocal,
  hayBorradorAnonimo,
  limpiarDatosLocalesAlCerrarSesion,
} from "../src/lib/storage";
import { tieneDatosLocalesSignificativos } from "../src/lib/supabase/storage-paths";
import type { EstadoEvaluacionLocal } from "../src/lib/types";

class MemoriaStorage {
  private datos = new Map<string, string>();
  get length() {
    return this.datos.size;
  }
  key(i: number) {
    return Array.from(this.datos.keys())[i] ?? null;
  }
  getItem(k: string) {
    return this.datos.has(k) ? (this.datos.get(k) as string) : null;
  }
  setItem(k: string, v: string) {
    this.datos.set(k, String(v));
  }
  removeItem(k: string) {
    this.datos.delete(k);
  }
  clear() {
    this.datos.clear();
  }
  claves() {
    return Array.from(this.datos.keys());
  }
}

let memoria: MemoriaStorage;

function instalarNavegador() {
  memoria = new MemoriaStorage();
  (globalThis as unknown as { window: unknown }).window = { localStorage: memoria };
}

function expediente(nombre: string, ciudad: string): EstadoEvaluacionLocal {
  const e = crearEstadoInicial();
  e.anexo5.datosGenerales.nombreEvaluado = nombre;
  e.anexo5.datosGenerales.ciudad = ciudad;
  e.anexo5.contribuciones[0].contribucion = "Contribución de " + nombre;
  return e;
}

function sesionSupabasePersistida(userId: string) {
  memoria.setItem(
    "sb-proyecto-auth-token",
    JSON.stringify({ access_token: "x", user: { id: userId } })
  );
}

/** Simula el botón «Subir mis datos locales a la nube»: solo ofrece datos significativos visibles. */
function seOfreceSubirDatosLocales(): boolean {
  return tieneDatosLocalesSignificativos(cargarEstadoLocal());
}

beforeEach(() => {
  instalarNavegador();
  definirAmbitoLocal(undefined);
});

describe("Cierre de sesión en navegador compartido", () => {
  it("borra la copia local del usuario y deja el estado en blanco", () => {
    definirAmbitoLocal("user-A");
    guardarEstadoLocal(expediente("Docente A", "Aguachica"));
    assert.ok(memoria.getItem(claveUsuario("user-A")));

    // «Cerrar sesión»
    limpiarDatosLocalesAlCerrarSesion("user-A");

    assert.equal(memoria.getItem(claveUsuario("user-A")), null);
    assert.equal(memoria.getItem(STORAGE_KEY), null);
    assert.equal(memoria.getItem(CLAVE_ANONIMA), null);
    const despues = cargarEstadoLocal();
    assert.equal(despues.anexo5.datosGenerales.nombreEvaluado, "");
    assert.equal(despues.anexo5.contribuciones[0].contribucion, "");
    assert.equal(tieneDatosLocalesSignificativos(despues), false);
  });

  it("también borra el residuo de la clave heredada de la versión anterior", () => {
    memoria.setItem(STORAGE_KEY, JSON.stringify(expediente("Docente A", "Aguachica")));
    sesionSupabasePersistida("user-A");
    definirAmbitoLocal("user-A");
    // Al activar A, lo heredado pasa a su espacio propio.
    assert.equal(memoria.getItem(STORAGE_KEY), null);

    // Residuo heredado que quedara marcado como de A
    memoria.setItem(STORAGE_KEY, JSON.stringify(expediente("Docente A", "Aguachica")));
    limpiarDatosLocalesAlCerrarSesion("user-A");
    assert.equal(memoria.getItem(STORAGE_KEY), null);
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "");
  });

  it("el mensaje de /cuenta ya no dice que deja los datos en el navegador", () => {
    const cuenta = fs.readFileSync(
      path.join(process.cwd(), "src/app/cuenta/page.tsx"),
      "utf8"
    );
    assert.ok(!cuenta.includes("sigue funcionando en modo local en este navegador"));
    assert.ok(
      cuenta.includes(
        "Se cerraron la sesión y la copia local de este navegador por privacidad. Tu expediente sigue guardado en la nube."
      )
    );
  });
});

describe("Cambio de usuario sin cerrar sesión", () => {
  it("si user-A dejó datos locales y entra user-B, user-B recibe estado limpio", () => {
    definirAmbitoLocal("user-A");
    guardarEstadoLocal(expediente("Docente A", "Aguachica"));

    // A cierra la pestaña sin cerrar sesión; su sesión expira y B inicia sesión.
    memoria.removeItem("sb-proyecto-auth-token");
    definirAmbitoLocal("user-B");

    const vistoPorB = cargarEstadoLocal();
    assert.equal(vistoPorB.anexo5.datosGenerales.nombreEvaluado, "");
    assert.equal(vistoPorB.anexo5.datosGenerales.ciudad, "");
    assert.equal(vistoPorB.anexo5.contribuciones[0].contribucion, "");
    assert.equal(seOfreceSubirDatosLocales(), false);

    // B edita solo «Ciudad»: el autoguardado escribe únicamente en el espacio de B.
    vistoPorB.anexo5.datosGenerales.ciudad = "Ocaña";
    guardarEstadoLocal(vistoPorB);
    const guardadoB = JSON.parse(memoria.getItem(claveUsuario("user-B")) as string);
    assert.equal(guardadoB.anexo5.datosGenerales.nombreEvaluado, "");
    assert.equal(guardadoB.anexo5.contribuciones[0].contribucion, "");
    // Los datos de A siguen en su propio espacio, intactos y no visibles para B.
    const guardadoA = JSON.parse(memoria.getItem(claveUsuario("user-A")) as string);
    assert.equal(guardadoA.anexo5.datosGenerales.nombreEvaluado, "Docente A");
  });

  it("datos heredados (clave global antigua) de user-A no se muestran a user-B", () => {
    // Versión anterior: todo en la clave global, sesión de A aún persistida.
    memoria.setItem(STORAGE_KEY, JSON.stringify(expediente("Docente A", "Aguachica")));
    sesionSupabasePersistida("user-A");
    // La sesión de A expira (Supabase borra su token) y luego entra B.
    memoria.removeItem("sb-proyecto-auth-token");
    // Sin último usuario registrado, pero A nunca cerró sesión: simulamos que
    // la nueva versión registró a A al abrir la app con su sesión.
    memoria.setItem(META_ULTIMO_USUARIO_KEY, "user-A");

    definirAmbitoLocal("user-B");
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "");
    assert.equal(seOfreceSubirDatosLocales(), false);

    // En modo sin sesión tampoco se muestra el expediente heredado de A.
    definirAmbitoLocal(null);
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "");
  });

  it("datos heredados de la versión anterior vuelven a su propio usuario", () => {
    memoria.setItem(STORAGE_KEY, JSON.stringify(expediente("Docente A", "Aguachica")));
    sesionSupabasePersistida("user-A");
    definirAmbitoLocal("user-A");
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "Docente A");
    assert.equal(memoria.getItem(STORAGE_KEY), null);
    assert.ok(memoria.getItem(claveUsuario("user-A")));
  });
});

describe("Borrador anónimo", () => {
  it("se detecta al iniciar sesión, se migra al subirlo y no queda para un segundo usuario", () => {
    // Modo sin cuenta
    definirAmbitoLocal(null);
    guardarEstadoLocal(expediente("Borrador sin cuenta", "Aguachica"));
    assert.equal(hayBorradorAnonimo(), true);

    // Primer inicio de sesión con cuenta vacía
    definirAmbitoLocal("user-A");
    assert.equal(
      cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado,
      "Borrador sin cuenta"
    );
    assert.equal(estadoProvieneDeBorradorAnonimo("user-A"), true);
    assert.equal(seOfreceSubirDatosLocales(), true);

    // Al subirlo/guardarlo se migra al espacio de user-A
    guardarEstadoLocal(cargarEstadoLocal());
    assert.equal(hayBorradorAnonimo(), false);
    assert.equal(memoria.getItem(CLAVE_ANONIMA), null);
    assert.ok(memoria.getItem(claveUsuario("user-A")));
    assert.equal(estadoProvieneDeBorradorAnonimo("user-A"), false);

    // A sale; B entra
    limpiarDatosLocalesAlCerrarSesion("user-A");
    definirAmbitoLocal("user-B");
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "");
    assert.equal(seOfreceSubirDatosLocales(), false);
  });

  it("un borrador anónimo heredado de la versión anterior también se ofrece y se migra", () => {
    memoria.setItem(STORAGE_KEY, JSON.stringify(expediente("Anónimo antiguo", "Aguachica")));
    definirAmbitoLocal(null);
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "Anónimo antiguo");

    definirAmbitoLocal("user-A");
    assert.equal(seOfreceSubirDatosLocales(), true);
    guardarEstadoLocal(cargarEstadoLocal());
    assert.equal(memoria.getItem(STORAGE_KEY), null);
    assert.equal(hayBorradorAnonimo(), false);
  });

  it("si el usuario autenticado ya tiene datos propios, no se mezclan con el borrador anónimo", () => {
    definirAmbitoLocal(null);
    guardarEstadoLocal(expediente("Borrador sin cuenta", "Aguachica"));
    definirAmbitoLocal("user-B");
    guardarEstadoLocal(expediente("Docente B", "Ocaña"));
    assert.equal(cargarEstadoLocal().anexo5.datosGenerales.nombreEvaluado, "Docente B");
    assert.equal(hayBorradorAnonimo(), false);
  });
});
