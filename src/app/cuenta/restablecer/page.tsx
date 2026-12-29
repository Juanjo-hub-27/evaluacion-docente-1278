"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Loader2,
  LogIn,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import {
  translateAuthError,
  translateAuthException,
} from "@/lib/auth-errores";
import {
  capturarRetornoAuthInicial,
  validarNuevaContrasena,
} from "@/lib/recuperacion";

type Fase = "verificando" | "lista" | "enlace-invalido" | "guardada";

export default function RestablecerContrasenaPage() {
  const {
    supabase,
    supabaseConfigured,
    user,
    loading,
    recuperacionContrasena,
    finalizarRecuperacion,
  } = useAuth();

  const [fase, setFase] = useState<Fase>("verificando");
  const [motivoInvalido, setMotivoInvalido] = useState<string | null>(null);
  const [nueva, setNueva] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Leer errores del enlace (vencido o ya usado) al llegar desde el correo.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const retorno = capturarRetornoAuthInicial();
    if (!retorno) return;
    if (retorno.error || retorno.errorCode) {
      setMotivoInvalido(
        translateAuthError(
          retorno.descripcionError ?? retorno.error ?? "otp_expired",
          retorno.errorCode
        )
      );
      setFase("enlace-invalido");
    }
  }, []);

  // Esperar a que Supabase procese el enlace y cree la sesión de recuperación.
  useEffect(() => {
    if (fase === "enlace-invalido" || fase === "guardada") return;
    if (!supabaseConfigured) {
      setFase("enlace-invalido");
      setMotivoInvalido(
        "La sincronización en la nube no está activada en este entorno, así que no hay cuentas ni contraseñas que restablecer."
      );
      return;
    }
    if (loading) return;
    if (user) {
      setFase("lista");
      return;
    }
    // Dar unos segundos a que se procese el código del enlace antes de
    // declarar el enlace inválido.
    const temporizador = window.setTimeout(() => {
      setFase((actual) => (actual === "verificando" ? "enlace-invalido" : actual));
    }, 4000);
    return () => window.clearTimeout(temporizador);
  }, [supabaseConfigured, loading, user, fase, recuperacionContrasena]);

  async function handleGuardar(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    const problema = validarNuevaContrasena(nueva, confirmacion);
    if (problema) {
      setErrorMsg(problema);
      return;
    }
    setGuardando(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: nueva });
      if (error) {
        setErrorMsg(translateAuthError(error.message, error.code));
        return;
      }
      finalizarRecuperacion();
      setNueva("");
      setConfirmacion("");
      setFase("guardada");
      // Limpiar restos del enlace en la barra de direcciones.
      if (typeof window !== "undefined" && window.location.hash) {
        window.history.replaceState(null, "", window.location.pathname);
      }
    } catch (err) {
      setErrorMsg(
        translateAuthException(err, "No se pudo guardar la nueva contraseña.")
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-slate-900">
          <KeyRound className="h-6 w-6 text-blue-700" />
          Restablecer contraseña
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Escribe una nueva contraseña para tu cuenta de Evaluación Docente 1278.
        </p>
      </div>

      {fase === "verificando" && (
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          Verificando el enlace de recuperación...
        </div>
      )}

      {fase === "enlace-invalido" && (
        <section className="space-y-4 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-2">
              <h2 className="font-semibold">
                El enlace no es válido o ya venció
              </h2>
              <p className="text-xs leading-relaxed">
                {motivoInvalido ??
                  "Los enlaces para restablecer la contraseña vencen después de un tiempo y solo se pueden usar una vez. Pide un enlace nuevo desde la página de tu cuenta."}
              </p>
            </div>
          </div>
          <Link
            href="/cuenta?recuperar=1"
            className="inline-flex items-center gap-2 rounded-lg bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
          >
            Pedir un enlace nuevo
          </Link>
        </section>
      )}

      {fase === "lista" && (
        <form
          onSubmit={handleGuardar}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          {user?.email && (
            <p className="text-xs text-slate-600">
              Cuenta: <strong>{user.email}</strong>
            </p>
          )}
          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div>
            <label
              htmlFor="restablecer-nueva"
              className="block text-xs font-medium text-slate-700"
            >
              Nueva contraseña (mínimo 6 caracteres)
            </label>
            <input
              id="restablecer-nueva"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={nueva}
              onChange={(e) => setNueva(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="restablecer-confirmacion"
              className="block text-xs font-medium text-slate-700"
            >
              Repite la nueva contraseña
            </label>
            <input
              id="restablecer-confirmacion"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmacion}
              onChange={(e) => setConfirmacion(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {guardando ? "Guardando..." : "Guardar nueva contraseña"}
          </button>
        </form>
      )}

      {fase === "guardada" && (
        <section className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-sm text-emerald-950">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="space-y-1">
              <h2 className="font-semibold">Tu contraseña se cambió correctamente</h2>
              <p className="text-xs leading-relaxed">
                Ya iniciaste sesión con tu nueva contraseña. La próxima vez,
                entra con tu correo y esta nueva contraseña.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/cuenta"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <LogIn className="h-4 w-4" />
              Ir a mi cuenta
            </Link>
            <Link
              href="/anexo-5"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              Ir al Anexo 5
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
