"use client";

import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  CloudUpload,
  Loader2,
  Save,
} from "lucide-react";

export type EstadoNube =
  | "local"
  | "cargando"
  | "guardando"
  | "guardado"
  | "error";

interface CloudSyncBannerProps {
  userEmail: string | null;
  estadoNube: EstadoNube;
  mensajeError?: string | null;
  mostrarSubirLocal?: boolean;
  onGuardarAhora?: () => void;
  onSubirLocal?: () => void;
}

export function CloudSyncBanner({
  userEmail,
  estadoNube,
  mensajeError,
  mostrarSubirLocal = false,
  onGuardarAhora,
  onSubirLocal,
}: CloudSyncBannerProps) {
  if (!userEmail) {
    return (
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 shadow-xs">
        <div className="flex items-center gap-2">
          <CloudOff className="h-4 w-4 text-slate-400" />
          <span>
            <strong>Modo local:</strong> tus cambios se guardan automáticamente
            en este navegador.
          </span>
        </div>
        <Link
          href="/cuenta"
          className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
        >
          Iniciar sesión para guardar en la nube →
        </Link>
      </div>
    );
  }

  return (
    <div
      className={
        "no-print flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs shadow-xs " +
        (estadoNube === "error"
          ? "border-red-200 bg-red-50 text-red-900"
          : "border-emerald-200 bg-emerald-50/70 text-emerald-950")
      }
    >
      <div className="flex items-center gap-2">
        {estadoNube === "cargando" || estadoNube === "guardando" ? (
          <Loader2 className="h-4 w-4 animate-spin text-emerald-700" />
        ) : estadoNube === "error" ? (
          <AlertCircle className="h-4 w-4 text-red-600" />
        ) : estadoNube === "guardado" ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        ) : (
          <Cloud className="h-4 w-4 text-emerald-600" />
        )}
        <div>
          <span className="font-semibold">
            {estadoNube === "cargando"
              ? "Cargando datos desde la nube..."
              : estadoNube === "guardando"
                ? "Guardando en la nube..."
                : estadoNube === "error"
                  ? "Error al sincronizar con la nube"
                  : "Guardado en la nube"}
          </span>{" "}
          <span className="text-slate-600">({userEmail})</span>
          {estadoNube === "error" && mensajeError && (
            <p className="mt-0.5 text-[11px] text-red-700">{mensajeError}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {mostrarSubirLocal && onSubirLocal && (
          <button
            type="button"
            disabled={estadoNube === "guardando" || estadoNube === "cargando"}
            onClick={onSubirLocal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            Subir datos locales a la nube
          </button>
        )}
        {onGuardarAhora && (
          <button
            type="button"
            disabled={estadoNube === "guardando" || estadoNube === "cargando"}
            onClick={onGuardarAhora}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            Guardar en la nube
          </button>
        )}
      </div>
    </div>
  );
}
