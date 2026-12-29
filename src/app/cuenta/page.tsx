"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  KeyRound,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { AndroidInstallCard } from "@/components/AndroidInstallCard";
import { useAuth } from "@/components/AuthProvider";
import {
  cargarEstadoLocal,
  estadoProvieneDeBorradorAnonimo,
  guardarEstadoLocal,
} from "@/lib/storage";
import { useAmbitoLocal } from "@/lib/use-ambito-local";
import {
  cargarEvaluacionDesdeNube,
  subirEstadoLocalANube,
} from "@/lib/supabase/cloud-sync";
import { tieneDatosLocalesSignificativos } from "@/lib/supabase/storage-paths";
import { resumirContribuciones } from "@/lib/contribuciones";
import {
  translateAuthError,
  translateAuthException,
} from "@/lib/auth-errores";
import { urlRedireccionRecuperacion } from "@/lib/recuperacion";
import type { EstadoEvaluacionLocal } from "@/lib/types";

export default function CuentaPage() {
  const { supabase, supabaseConfigured, user, loading, signOut } = useAuth();

  const [modoAuth, setModoAuth] = useState<"login" | "registro" | "recuperar">(
    "login"
  );
  const [nombreCompleto, setNombreCompleto] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [estadoLocal, setEstadoLocal] = useState<EstadoEvaluacionLocal | null>(null);
  const [resumenNube, setResumenNube] = useState<{
    cargando: boolean;
    existe: boolean;
    anio?: number;
    evidencias?: number;
    contribucionesCompletas?: number;
  }>({ cargando: false, existe: false });
  const [sincronizando, setSincronizando] = useState(false);

  const ambito = useAmbitoLocal();

  // Enlace «Pedir un enlace nuevo» desde la página de restablecer contraseña.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("recuperar") === "1") setModoAuth("recuperar");
  }, []);

  // Recargar el estado local cada vez que cambia el usuario o la sesión.
  useEffect(() => {
    if (ambito === undefined) return;
    setEstadoLocal(cargarEstadoLocal());
  }, [ambito, user]);

  useEffect(() => {
    if (!supabase || !user) {
      setResumenNube({ cargando: false, existe: false });
      return;
    }

    let activo = true;
    setResumenNube((prev) => ({ ...prev, cargando: true }));

    cargarEvaluacionDesdeNube(supabase, user.id)
      .then((res) => {
        if (!activo) return;
        if (res.estado) {
          const completas = res.estado.anexo5.contribuciones.filter(
            (c) => resumirContribuciones([c]).completas === 1
          ).length;
          setResumenNube({
            cargando: false,
            existe: true,
            anio: res.estado.anexo5.datosGenerales.anioEscolar,
            evidencias: res.estado.evidencias.length,
            contribucionesCompletas: completas,
          });
        } else {
          setResumenNube({ cargando: false, existe: false });
        }
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setResumenNube({ cargando: false, existe: false });
        setErrorMsg(
          translateAuthException(err, "No se pudo consultar el estado de la nube.")
        );
      });

    return () => {
      activo = false;
    };
  }, [supabase, user]);

  async function handleIniciarSesion(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setEnviando(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
      } else {
        setInfoMsg("Sesión iniciada correctamente. Tus datos ya se sincronizan con la nube.");
        setPassword("");
      }
    } catch (err) {
      setErrorMsg(translateAuthException(err, "Error inesperado al iniciar sesión."));
    } finally {
      setEnviando(false);
    }
  }

  async function handleRecuperarContrasena(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setInfoMsg(null);
    const correo = email.trim();
    if (!correo) {
      setErrorMsg("Escribe el correo electrónico con el que creaste tu cuenta.");
      return;
    }
    setEnviando(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(correo, {
        redirectTo: urlRedireccionRecuperacion(),
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
      } else {
        setInfoMsg(
          "Si existe una cuenta con ese correo, te enviamos un mensaje con un enlace para crear una nueva contraseña. Revisa tu bandeja de entrada y la carpeta de spam. El enlace vence después de un tiempo y solo sirve una vez."
        );
      }
    } catch (err) {
      setErrorMsg(
        translateAuthException(err, "No se pudo enviar el correo de recuperación.")
      );
    } finally {
      setEnviando(false);
    }
  }

  async function handleCrearCuenta(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setInfoMsg(null);

    if (!nombreCompleto.trim()) {
      setErrorMsg("Escribe tu nombre completo para crear tu perfil docente.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setEnviando(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            nombre_completo: nombreCompleto.trim(),
          },
        },
      });
      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
      } else if (!data.session) {
        setInfoMsg(
          "Cuenta creada. Revisa tu correo electrónico y abre el enlace de confirmación para activar tu sesión."
        );
        setPassword("");
      } else {
        setInfoMsg(
          "¡Cuenta creada e iniciada! Ya puedes guardar tus Anexos 5 y 2 y adjuntar archivos en la nube."
        );
        setPassword("");
      }
    } catch (err) {
      setErrorMsg(translateAuthException(err, "Error inesperado al crear la cuenta."));
    } finally {
      setEnviando(false);
    }
  }

  async function handleSubirLocalANube() {
    if (!supabase || !user) return;
    const local = cargarEstadoLocal();
    setSincronizando(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const { evidencias } = await subirEstadoLocalANube(
        supabase,
        user.id,
        local
      );
      const actualizado: EstadoEvaluacionLocal = {
        ...local,
        evidencias,
      };
      guardarEstadoLocal(actualizado);
      setEstadoLocal(actualizado);

      const completas = actualizado.anexo5.contribuciones.filter(
        (c) => resumirContribuciones([c]).completas === 1
      ).length;
      setResumenNube({
        cargando: false,
        existe: true,
        anio: actualizado.anexo5.datosGenerales.anioEscolar,
        evidencias: evidencias.length,
        contribucionesCompletas: completas,
      });
      setInfoMsg(
        "Tus datos locales (Anexo 5 y Anexo 2) se subieron correctamente a tu cuenta en la nube."
      );
    } catch (err) {
      setErrorMsg(
        translateAuthException(err, "No se pudieron subir los datos locales a la nube.")
      );
    } finally {
      setSincronizando(false);
    }
  }

  async function handleDescargarDesdeNube() {
    if (!supabase || !user) return;
    setSincronizando(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const { estado } = await cargarEvaluacionDesdeNube(supabase, user.id);
      if (!estado) {
        setInfoMsg(
          "Aún no tienes evaluaciones guardadas en la nube. Puedes subir tus datos locales o empezar en el Anexo 5."
        );
      } else {
        guardarEstadoLocal(estado);
        setEstadoLocal(estado);
        setInfoMsg(
          "Copia descargada desde la nube (año escolar " +
            estado.anexo5.datosGenerales.anioEscolar +
            ", " +
            estado.evidencias.length +
            " evidencia(s))."
        );
      }
    } catch (err) {
      setErrorMsg(
        translateAuthException(err, "No se pudo descargar la copia desde la nube.")
      );
    } finally {
      setSincronizando(false);
    }
  }

  async function handleCerrarSesion() {
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await signOut();
    } catch (err) {
      setErrorMsg(translateAuthException(err, "No se pudo cerrar la sesión. Inténtalo de nuevo."));
      return;
    }
    setEstadoLocal(cargarEstadoLocal());
    setInfoMsg(
      "Se cerraron la sesión y la copia local de este navegador por privacidad. Tu expediente sigue guardado en la nube."
    );
  }

  // Solo se ofrecen datos locales propios del usuario o un borrador anónimo sin
  // dueño; nunca datos pertenecientes a otro usuario.
  const hayDatosLocales =
    Boolean(user) && estadoLocal !== null && tieneDatosLocalesSignificativos(estadoLocal);
  const datosVienenDeBorradorAnonimo = user
    ? estadoProvieneDeBorradorAnonimo(user.id)
    : false;

  const nombreUsuario =
    typeof user?.user_metadata?.nombre_completo === "string" &&
    user.user_metadata.nombre_completo.trim()
      ? user.user_metadata.nombre_completo.trim()
      : user?.email ?? "Docente";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Cuenta y sincronización en la nube
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Puedes usar la aplicación libremente sin registrarte (guardado local en tu navegador),
          o crear una cuenta gratuita para respaldar tu Anexo 5, tu Anexo 2 y adjuntar archivos
          de evidencias de forma privada.
        </p>
      </div>

      {!supabaseConfigured && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <div className="flex items-start gap-3">
            <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-2">
              <h2 className="font-semibold">
                Sincronización en la nube aún no activada en este entorno
              </h2>
              <p className="text-xs leading-relaxed text-amber-900">
                Esta instancia está ejecutándose en <strong>modo local</strong> (todos tus
                datos se guardan en este navegador con <code>localStorage</code>). Para activar
                cuentas de usuario y guardado en la nube con Supabase, define las variables de
                entorno <code>NEXT_PUBLIC_SUPABASE_URL</code> y{" "}
                <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (o{" "}
                <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) en Vercel o en tu archivo{" "}
                <code>.env.local</code>.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href="/anexo-5"
                  className="inline-flex items-center rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  Continuar en Anexo 5 (modo local)
                </Link>
                <Link
                  href="/anexo-2"
                  className="inline-flex items-center rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  Ir a Anexo 2
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{infoMsg}</span>
        </div>
      )}

      {supabaseConfigured && loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          Verificando estado de tu sesión...
        </div>
      )}

      {supabaseConfigured && !loading && !user && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => {
                setModoAuth("login");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition " +
                (modoAuth !== "registro"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100")
              }
            >
              <LogIn className="h-4 w-4" />
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setModoAuth("registro");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={
                "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition " +
                (modoAuth === "registro"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:bg-slate-100")
              }
            >
              <UserPlus className="h-4 w-4" />
              Crear cuenta
            </button>
          </div>

          {modoAuth === "recuperar" ? (
            <form onSubmit={handleRecuperarContrasena} className="space-y-4">
              <div className="space-y-1">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <KeyRound className="h-4 w-4 text-blue-700" />
                  Recuperar contraseña
                </h2>
                <p className="text-xs leading-relaxed text-slate-600">
                  Escribe el correo con el que creaste tu cuenta. Te enviaremos
                  un enlace para crear una nueva contraseña.
                </p>
              </div>
              <div>
                <label
                  htmlFor="cuenta-recuperar-correo"
                  className="block text-xs font-medium text-slate-700"
                >
                  Correo electrónico
                </label>
                <input
                  id="cuenta-recuperar-correo"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="docente@institucion.edu.co"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={enviando}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
                >
                  <KeyRound className="h-4 w-4" />
                  {enviando ? "Enviando..." : "Enviar enlace de recuperación"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModoAuth("login");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  ← Volver a iniciar sesión
                </button>
              </div>
            </form>
          ) : modoAuth === "login" ? (
            <form onSubmit={handleIniciarSesion} className="space-y-4">
              <div>
                <label
                  htmlFor="cuenta-login-correo"
                  className="block text-xs font-medium text-slate-700"
                >
                  Correo electrónico
                </label>
                <input
                  id="cuenta-login-correo"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="docente@institucion.edu.co"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="cuenta-login-contrasena"
                  className="block text-xs font-medium text-slate-700"
                >
                  Contraseña
                </label>
                <input
                  id="cuenta-login-contrasena"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                <LogIn className="h-4 w-4" />
                {enviando ? "Ingresando..." : "Iniciar sesión"}
              </button>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setModoAuth("recuperar");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCrearCuenta} className="space-y-4">
              <div>
                <label
                  htmlFor="cuenta-nombre-completo"
                  className="block text-xs font-medium text-slate-700"
                >
                  Nombre completo
                </label>
                <input
                  id="cuenta-nombre-completo"
                  type="text"
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Ej. María Fernanda Gómez"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="cuenta-registro-correo"
                  className="block text-xs font-medium text-slate-700"
                >
                  Correo electrónico
                </label>
                <input
                  id="cuenta-registro-correo"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="docente@institucion.edu.co"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="cuenta-registro-contrasena"
                  className="block text-xs font-medium text-slate-700"
                >
                  Contraseña (mínimo 6 caracteres)
                </label>
                <input
                  id="cuenta-registro-contrasena"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={enviando}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {enviando ? "Creando cuenta..." : "Crear cuenta gratuita"}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-start gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
            <p>
              Tus evaluaciones y archivos adjuntos son privados: cada docente solo puede ver
              y editar su propia información gracias a las políticas de seguridad por fila
              (RLS) en Supabase.
            </p>
          </div>
        </section>
      )}

      {supabaseConfigured && !loading && user && (
        <section className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Cloud className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Sesión activa en la nube
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {nombreUsuario}
                </h2>
                <p className="text-xs text-slate-500">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCerrarSesion}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
            <p className="font-semibold text-slate-800">
              Estado de sincronización
            </p>
            {resumenNube.cargando ? (
              <p className="mt-1 text-xs text-slate-500">
                Consultando tus registros en la nube...
              </p>
            ) : resumenNube.existe ? (
              <p className="mt-1 text-xs text-slate-600">
                Tienes una evaluación guardada en la nube para el año escolar{" "}
                <strong>{resumenNube.anio}</strong> (
                <strong>{resumenNube.contribucionesCompletas}/8</strong>{" "}
                contribuciones diligenciadas y{" "}
                <strong>{resumenNube.evidencias}</strong> evidencia(s) en el Anexo 2).
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-600">
                Aún no tienes evaluaciones guardadas en tu cuenta en la nube.
                {hayDatosLocales
                  ? datosVienenDeBorradorAnonimo
                    ? " Detectamos un borrador creado en este navegador sin iniciar sesión: puedes subirlo ahora con un clic."
                    : " Detectamos datos guardados en este navegador: puedes subirlos ahora con un clic."
                  : " Comienza en el Anexo 5 y tus cambios se guardarán automáticamente."}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-3">
            {hayDatosLocales && (
              <button
                type="button"
                disabled={sincronizando}
                onClick={handleSubirLocalANube}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
              >
                <CloudUpload className="h-4 w-4" />
                {sincronizando
                  ? "Sincronizando..."
                  : "Subir mis datos locales a la nube"}
              </button>
            )}
            <button
              type="button"
              disabled={sincronizando}
              onClick={handleDescargarDesdeNube}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              <CloudDownload className="h-4 w-4" />
              Descargar copia desde la nube
            </button>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 text-xs">
            <Link
              href="/anexo-5"
              className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200"
            >
              Ir al Anexo 5 (Concertación) →
            </Link>
            <Link
              href="/anexo-2"
              className="rounded-lg bg-slate-100 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-200"
            >
              Ir al Anexo 2 (Evidencias y archivos) →
            </Link>
          </div>
        </section>
      )}

      <AndroidInstallCard />
    </div>
  );
}
