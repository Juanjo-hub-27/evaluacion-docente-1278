"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CloudOff,
  FolderKanban,
  Info,
  Scale,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import {
  crearEstadoInicial,
  guardarEstadoLocal,
} from "@/lib/storage";
import { useCargarEstadoPorAmbito } from "@/lib/use-ambito-local";
import { cargarEvaluacionDesdeNube } from "@/lib/supabase/cloud-sync";
import { calcularCobertura, validarAnexo5 } from "@/lib/validaciones";
import { NOTA_SOPORTES_VINCULADOS } from "@/lib/contribuciones";
import { calcularValoracionAnual } from "@/lib/valoracion";
import type { EstadoEvaluacionLocal } from "@/lib/types";

export default function HomePage() {
  const { supabase, user } = useAuth();
  const [estado, setEstado] = useState<EstadoEvaluacionLocal>(() =>
    crearEstadoInicial()
  );
  const [cargado, setCargado] = useState(false);
  const [origenNube, setOrigenNube] = useState(false);

  useCargarEstadoPorAmbito(setEstado, setCargado, () => {
    setOrigenNube(false);
  });

  useEffect(() => {
    if (!supabase || !user) {
      setOrigenNube(false);
      return;
    }
    let activo = true;
    cargarEvaluacionDesdeNube(supabase, user.id)
      .then((res) => {
        if (!activo) return;
        if (res.estado) {
          setEstado(res.estado);
          guardarEstadoLocal(res.estado);
          setOrigenNube(true);
        } else {
          setOrigenNube(false);
        }
      })
      .catch(() => {
        if (!activo) return;
        setOrigenNube(false);
      });
    return () => {
      activo = false;
    };
  }, [supabase, user]);

  const validacion = validarAnexo5(estado.anexo5);
  const cobertura = calcularCobertura(estado.anexo5, estado.evidencias);
  const valoracionAnual = calcularValoracionAnual(estado.anexo5, estado.valoracion);

  return (
    <div className="space-y-8">
      {/* Encabezado principal */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 p-6 text-white shadow-sm sm:p-8">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-100">
            <Scale className="h-3.5 w-3.5" />
            Decreto Ley 1278 de 2002 · Guía Metodológica 31 (MEN)
          </span>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Evaluación Anual de Desempeño Docente
          </h1>
          <p className="text-sm leading-relaxed text-blue-100 sm:text-base">
            Consulta el <strong>Anexo 1</strong> (Glosario de competencias), concierta tus{" "}
            <strong>8 contribuciones funcionales</strong> y <strong>3 competencias comportamentales</strong> en el{" "}
            <strong>Anexo 5</strong>, y documenta tus evidencias foliadas durante todo el año en el{" "}
            <strong>Anexo 2</strong>.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/anexo-5"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-900 shadow-sm transition hover:bg-blue-50"
            >
              Ir a concertación (Anexo 5)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/anexo-2"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700/80 px-4 py-2.5 text-sm font-semibold text-white ring-1 ring-inset ring-white/25 transition hover:bg-blue-700"
            >
              Registrar evidencias (Anexo 2)
            </Link>
            <Link
              href="/anexo-1"
              className="inline-flex items-center gap-2 rounded-lg bg-transparent px-4 py-2.5 text-sm font-semibold text-blue-100 ring-1 ring-inset ring-white/25 transition hover:bg-white/10"
            >
              Consultar Glosario (Anexo 1)
            </Link>
          </div>
        </div>
      </section>

      {/* Estado rápido del progreso local */}
      <section aria-labelledby="progreso-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="progreso-heading" className="text-lg font-semibold text-slate-900">
            Estado actual de tu evaluación {estado.anexo5.datosGenerales.anioEscolar}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              {user && origenNube ? (
                <>
                  <Cloud className="h-3.5 w-3.5 text-emerald-600" />
                  Datos sincronizados en la nube ({user.email})
                </>
              ) : cargado ? (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-slate-400" />
                  Datos guardados localmente en este navegador
                </>
              ) : (
                "Cargando progreso..."
              )}
            </span>
            <Link
              href="/cuenta"
              className="font-semibold text-blue-700 hover:underline"
            >
              {user ? "Gestionar cuenta" : "Conectar cuenta en la nube"}
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Ponderación funcional
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-900">
                {validacion.ponderacion.suma} %
              </p>
              {validacion.ponderacion.valida ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Exacto (70 %)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                  <AlertCircle className="h-3.5 w-3.5" /> Debe sumar 70 %
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Acad. {estado.anexo5.ponderaciones.Académica} % · Adm.{" "}
              {estado.anexo5.ponderaciones.Administrativa} % · Com.{" "}
              {estado.anexo5.ponderaciones.Comunitaria} %
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Anexo 5 · Contribuciones completas
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-900">
                {validacion.contribucionesCompletas} / {validacion.totalContribucionesRequeridas}
              </p>
              <span className="text-xs font-medium text-slate-600">
                Comportamentales: {validacion.comportamentalesSeleccionadas} / 3
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {validacion.valido
                ? "Las 8 contribuciones tienen contribución, criterios y evidencias previstas."
                : validacion.contribucionesIncompletas > 0
                  ? `${validacion.contribucionesIncompletas} en borrador (falta criterios o evidencias previstas). Completa las 8 y elige 3 comportamentales.`
                  : "Completa las 8 contribuciones (con criterios y evidencias previstas) y 3 comportamentales."}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Anexo 2 · Evidencias foliadas
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-900">
                {estado.evidencias.length}
              </p>
              <span className="text-xs text-slate-500">
                Folios consecutivos
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Documentales: {estado.evidencias.filter((e) => e.tipo === "D").length} ·
              Testimoniales: {estado.evidencias.filter((e) => e.tipo === "T").length}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Competencias con soporte vinculado
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="text-2xl font-bold text-slate-900">
                {cobertura.porcentajeTotal} %
              </p>
              <span className="text-xs text-slate-500">
                {cobertura.funcionalesCubiertas}/{cobertura.totalFuncionales} func. ·{" "}
                {cobertura.comportamentalesCubiertas}/{cobertura.totalComportamentales} comp.
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${cobertura.porcentajeTotal}%` }}
              />
            </div>
            <p className="mt-2 text-[11px] leading-snug text-slate-500">
              {NOTA_SOPORTES_VINCULADOS}
            </p>
          </div>
        </div>
      </section>

      {/* Accesos directos a los anexos y a la valoración */}
      <section aria-labelledby="anexos-heading" className="space-y-4">
        <h2 id="anexos-heading" className="text-lg font-semibold text-slate-900">
          Módulos de la evaluación (Anexos 1, 5 y 2, y Valoración)
        </h2>
        <div className="grid gap-5 md:grid-cols-3">
          <Link
            href="/anexo-1"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <BookOpen className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-700">
                Anexo 1 · Glosario de competencias
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Consulta las definiciones y actuaciones intencionales oficiales del MEN para docentes, coordinadores y rectores (funcionales 70 % y comportamentales 30 %).
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-700">
              Explorar glosario <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/anexo-5"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-700">
                Anexo 5 · Concertación inicial
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Define la ponderación del 70 %, selecciona o redacta las 8 contribuciones individuales y elige 3 competencias comportamentales. Imprime o guarda en PDF/JSON.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-700">
              Diligenciar Anexo 5 <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/anexo-2"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-700">
                Anexo 2 · Tabla resumen de evidencias
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Registra evidencias documentales (D) y testimoniales (T) con foliado automático consecutivo, revisa qué competencias tienen al menos un soporte vinculado frente al Anexo 5 y exporta a PDF o CSV.
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-700">
              Abrir Carpeta / Anexo 2 <ArrowRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href="/valoracion"
            className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <Award className="h-5 w-5" />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    valoracionAnual.escala === "Sobresaliente"
                      ? "bg-emerald-100 text-emerald-800"
                      : valoracionAnual.escala === "Satisfactorio"
                        ? "bg-blue-100 text-blue-800"
                        : valoracionAnual.escala === "No satisfactorio"
                          ? "bg-red-100 text-red-800"
                          : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {valoracionAnual.escala
                    ? `${valoracionAnual.puntajeTotal.toFixed(1).replace(".", ",")} · ${valoracionAnual.escala}`
                    : "Pendiente"}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-blue-700">
                Valoración final y Plan de Desarrollo
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Calcula la calificación única anual (70 % funcionales + 30 % comportamentales), registra el Plan de Desarrollo y exporta a Word (.docx) o Excel (.xlsx).
              </p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-700">
              Abrir Valoración y cierre <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* Resumen normativo */}
      <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
          <div className="space-y-2 text-sm text-slate-700">
            <h2 className="font-semibold text-slate-900">
              Marco normativo clave (Decreto Ley 1278 de 2002)
            </h2>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>Estructura de calificación (100 %):</strong> 70 % competencias funcionales (8 competencias distribuidas en áreas Académica, Administrativa y Comunitaria) + 30 % competencias comportamentales (3 elegidas de 7).
              </li>
              <li>
                <strong>Calificación única anual (Directiva Ministerial 26 de 2010):</strong> aunque la Guía 31 (2008) mostraba dos columnas de valoración, actualmente rige una <strong>única calificación al final del año escolar</strong>. Por defecto el Anexo 5 usa la plantilla vigente del MEN de 1 columna (puedes cambiar a 2 columnas si tu institución lo solicita).
              </li>
              <li>
                <strong>Escala oficial:</strong> Sobresaliente (90–100), Satisfactorio (60–89) y No satisfactorio (1–59).
              </li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
