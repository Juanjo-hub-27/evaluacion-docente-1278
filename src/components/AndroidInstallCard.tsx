"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Download, ExternalLink, Smartphone } from "lucide-react";
import {
  type BeforeInstallPromptEvent,
  getDeferredInstallPrompt,
  isStandaloneMode,
  setDeferredInstallPrompt,
  subscribeInstallPrompt,
} from "@/lib/pwa-install";

/** Descarga directa y pública del APK (release continua «apk-latest»); no requiere cuenta de GitHub. */
export const APK_DESCARGA_PUBLICA_URL =
  "https://github.com/Juanjo-hub-27/evaluacion-docente-1278/releases/download/apk-latest/evaluacion-docente-1278.apk";
const RELEASES_URL =
  "https://github.com/Juanjo-hub-27/evaluacion-docente-1278/releases";

export function AndroidInstallCard() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [instalando, setInstalando] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);

  useEffect(() => {
    setInstallPrompt(getDeferredInstallPrompt());
    setStandalone(isStandaloneMode());

    const unsubscribe = subscribeInstallPrompt(() => {
      setInstallPrompt(getDeferredInstallPrompt());
    });
    return unsubscribe;
  }, []);

  async function handleInstalarPwa() {
    if (!installPrompt) return;
    setInstalando(true);
    setMensaje(null);
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setMensaje("Aplicación instalada en tu dispositivo.");
        setDeferredInstallPrompt(null);
      }
    } catch {
      setMensaje(
        "No se pudo abrir el asistente de instalación. Usa el menú de Chrome → «Instalar aplicación»."
      );
    } finally {
      setInstalando(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-white">
          <Smartphone className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-1">
          <h2 className="text-base font-semibold text-slate-900">
            Aplicación para Android (PWA y APK)
          </h2>
          <p className="text-xs leading-relaxed text-slate-600">
            Usa <strong>Evaluación Docente 1278</strong> como aplicación en tu
            celular Android con la misma cuenta y sincronización en la nube de
            Supabase.
          </p>
        </div>
      </div>

      {standalone ? (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Ya estás usando la aplicación en modo instalado.</span>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {installPrompt ? (
            <button
              type="button"
              disabled={instalando}
              onClick={handleInstalarPwa}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {instalando ? "Instalando..." : "Instalar en Android"}
            </button>
          ) : (
            <p className="text-xs text-slate-600">
              En Chrome para Android, abre el menú <strong>⋮</strong> y elige{" "}
              <strong>«Instalar aplicación»</strong> o{" "}
              <strong>«Añadir a pantalla de inicio»</strong>.
            </p>
          )}
        </div>
      )}

      {mensaje && (
        <p className="mt-3 text-xs font-medium text-blue-800">{mensaje}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 text-xs">
        <a
          href={APK_DESCARGA_PUBLICA_URL}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3 py-2 font-semibold text-white hover:bg-blue-800"
        >
          <Download className="h-3.5 w-3.5" />
          Descargar APK para Android
        </a>
        <span className="text-slate-300">·</span>
        <a
          href={RELEASES_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 hover:underline"
        >
          Otras versiones
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        La descarga del APK es pública: no necesitas cuenta de GitHub. Si Android
        avisa que el archivo puede ser peligroso, elige «Descargar de todos modos»
        y, al abrirlo, permite «Instalar aplicaciones desconocidas» para tu
        navegador.
      </p>
    </section>
  );
}
