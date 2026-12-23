"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  FileEdit,
  FileSpreadsheet,
  FileText,
  Info,
  Plus,
  Printer,
  Save,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useCargarEstadoPorAmbito } from "@/lib/use-ambito-local";
import {
  CloudSyncBanner,
  type EstadoNube,
} from "@/components/CloudSyncBanner";
import {
  DOCX_MIME,
  generarDocxValoracion,
} from "@/lib/exportacion/word";
import {
  XLSX_MIME,
  generarXlsxValoracion,
} from "@/lib/exportacion/excel";
import {
  cargarEvaluacionDesdeNube,
  guardarAnexo5EnNube,
  guardarValoracionEnNube,
  sincronizarPlanDesarrolloEnNube,
  subirEstadoLocalANube,
} from "@/lib/supabase/cloud-sync";
import { tieneDatosLocalesSignificativos } from "@/lib/supabase/storage-paths";
import {
  cargarEstadoLocal,
  crearEstadoInicial,
  descargarBinario,
  guardarEstadoLocal,
} from "@/lib/storage";
import type {
  AccionPlanDesarrollo,
  AreaGestionDocente,
  EscalaValoracion,
  EstadoEvaluacionLocal,
  ValoracionFinal,
} from "@/lib/types";
import { calcularCobertura, formatearFechaMEN } from "@/lib/validaciones";
import {
  calcularValoracionAnual,
  crearValoracionInicial,
  normalizarCalificacion,
} from "@/lib/valoracion";

const AREAS_ORDENADAS: AreaGestionDocente[] = [
  "Académica",
  "Administrativa",
  "Comunitaria",
];

function badgeEscala(escala: EscalaValoracion | null): {
  texto: string;
  clase: string;
} {
  if (escala === "Sobresaliente") {
    return {
      texto: "Sobresaliente (90–100)",
      clase: "bg-emerald-100 text-emerald-800 border-emerald-200",
    };
  }
  if (escala === "Satisfactorio") {
    return {
      texto: "Satisfactorio (60–89,99)",
      clase: "bg-blue-100 text-blue-800 border-blue-200",
    };
  }
  if (escala === "No satisfactorio") {
    return {
      texto: "No satisfactorio (1–59,99)",
      clase: "bg-red-100 text-red-800 border-red-200",
    };
  }
  return {
    texto: "Pendiente de calificación",
    clase: "bg-slate-100 text-slate-600 border-slate-200",
  };
}

function nuevoIdAccion(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `plan-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ValoracionPage() {
  const { supabase, user } = useAuth();
  const [estado, setEstado] = useState<EstadoEvaluacionLocal>(() =>
    crearEstadoInicial()
  );
  const [cargado, setCargado] = useState(false);
  const [vista, setVista] = useState<"editor" | "preview">("editor");
  const [exportando, setExportando] = useState<"word" | "excel" | null>(null);

  const [periodoIdNube, setPeriodoIdNube] = useState<string | null>(null);
  const [estadoNube, setEstadoNube] = useState<EstadoNube>("local");
  const [errorNube, setErrorNube] = useState<string | null>(null);
  const [nubeVaciaConLocal, setNubeVaciaConLocal] = useState(false);
  const nubeListaRef = useRef(false);
  const ultimoHashGuardadoRef = useRef<string>("");

  // Cargar estado local del ámbito actual (anónimo o usuario) y recargar al cambiar de usuario
  const { ambito, ambitoCargado } = useCargarEstadoPorAmbito(
    setEstado,
    setCargado,
    () => {
      nubeListaRef.current = false;
      setPeriodoIdNube(null);
      setNubeVaciaConLocal(false);
      ultimoHashGuardadoRef.current = "";
    }
  );
  const ambitoVigente = ambito !== undefined && ambitoCargado === ambito;

  // Guardar automáticamente en localStorage
  useEffect(() => {
    if (!cargado || !ambitoVigente) return;
    guardarEstadoLocal(estado);
  }, [estado, cargado, ambitoVigente]);

  // Cargar desde Supabase cuando hay sesión activa
  useEffect(() => {
    if (!cargado) return;
    if (!user || !supabase) {
      nubeListaRef.current = false;
      setPeriodoIdNube(null);
      setEstadoNube("local");
      setErrorNube(null);
      setNubeVaciaConLocal(false);
      return;
    }

    let cancelado = false;
    setEstadoNube("cargando");
    setErrorNube(null);

    cargarEvaluacionDesdeNube(supabase, user.id)
      .then(({ periodoId, estado: estadoRemoto }) => {
        if (cancelado) return;
        if (estadoRemoto && periodoId) {
          setPeriodoIdNube(periodoId);
          ultimoHashGuardadoRef.current = JSON.stringify({
            valoracion: estadoRemoto.valoracion ?? crearValoracionInicial(),
            planDesarrollo: estadoRemoto.planDesarrollo ?? [],
          });
          setEstado(estadoRemoto);
          setNubeVaciaConLocal(false);
          setEstadoNube("guardado");
        } else {
          setPeriodoIdNube(null);
          const localActual = cargarEstadoLocal();
          setNubeVaciaConLocal(tieneDatosLocalesSignificativos(localActual));
          setEstadoNube("guardado");
        }
        nubeListaRef.current = true;
      })
      .catch((err) => {
        if (cancelado) return;
        setEstadoNube("error");
        setErrorNube(
          err instanceof Error
            ? err.message
            : "No se pudo cargar la valoración desde la nube."
        );
      });

    return () => {
      cancelado = true;
    };
  }, [cargado, supabase, user]);

  const valoracion: ValoracionFinal = useMemo(
    () => estado.valoracion ?? crearValoracionInicial(),
    [estado.valoracion]
  );

  const planDesarrollo: AccionPlanDesarrollo[] = useMemo(
    () => estado.planDesarrollo ?? [],
    [estado.planDesarrollo]
  );

  const guardarEnNubeAhora = useCallback(async () => {
    if (!user || !supabase) return;
    setEstadoNube("guardando");
    setErrorNube(null);
    try {
      let pid = periodoIdNube;
      if (!pid) {
        const res = await guardarAnexo5EnNube(supabase, user.id, estado.anexo5);
        pid = res.periodoId;
        setPeriodoIdNube(pid);
      }
      await guardarValoracionEnNube(
        supabase,
        user.id,
        pid,
        valoracion,
        estado.anexo5
      );
      const planSync = await sincronizarPlanDesarrolloEnNube(
        supabase,
        user.id,
        pid,
        planDesarrollo
      );
      const hash = JSON.stringify({
        valoracion,
        planDesarrollo: planSync,
      });
      ultimoHashGuardadoRef.current = hash;
      setNubeVaciaConLocal(false);
      setEstadoNube("guardado");
    } catch (err) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error
          ? err.message
          : "Error guardando valoración y plan de desarrollo en la nube."
      );
    }
  }, [estado.anexo5, periodoIdNube, planDesarrollo, supabase, user, valoracion]);

  // Autoguardado con debounce hacia Supabase
  useEffect(() => {
    if (!cargado || !user || !supabase || !nubeListaRef.current) return;
    // No autoguardar en la nube si el estado en memoria aún no corresponde a este usuario.
    if (!ambitoVigente) return;
    if (nubeVaciaConLocal) return;

    const hashActual = JSON.stringify({ valoracion, planDesarrollo });
    if (hashActual === ultimoHashGuardadoRef.current) return;

    const timer = setTimeout(() => {
      void guardarEnNubeAhora();
    }, 1300);

    return () => clearTimeout(timer);
  }, [
    cargado,
    guardarEnNubeAhora,
    ambitoVigente,
    nubeVaciaConLocal,
    planDesarrollo,
    supabase,
    user,
    valoracion,
  ]);

  async function handleSubirLocal() {
    if (!user || !supabase) return;
    setEstadoNube("guardando");
    setErrorNube(null);
    try {
      const { periodoId } = await subirEstadoLocalANube(
        supabase,
        user.id,
        estado
      );
      setPeriodoIdNube(periodoId);
      ultimoHashGuardadoRef.current = JSON.stringify({
        valoracion,
        planDesarrollo,
      });
      setNubeVaciaConLocal(false);
      setEstadoNube("guardado");
    } catch (err) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error
          ? err.message
          : "No se pudieron subir los datos locales."
      );
    }
  }

  const resultado = useMemo(
    () => calcularValoracionAnual(estado.anexo5, valoracion),
    [estado.anexo5, valoracion]
  );

  const cobertura = useMemo(
    () => calcularCobertura(estado.anexo5, estado.evidencias),
    [estado.anexo5, estado.evidencias]
  );

  const mapaCobertura = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const det of cobertura.detalles) {
      mapa[det.competenciaId] = det.cantidadEvidencias;
    }
    return mapa;
  }, [cobertura]);

  const opcionesCompetenciasPlan = useMemo(() => {
    const lista: { id: string; label: string }[] = [
      ...estado.anexo5.contribuciones.map((c) => ({
        id: c.competenciaId,
        label: `Funcional (${c.area}) · ${c.competenciaNombre}`,
      })),
      ...estado.anexo5.comportamentales.map((c) => ({
        id: c.competenciaId,
        label: `Comportamental · ${c.competenciaNombre}`,
      })),
    ];
    return lista;
  }, [estado.anexo5.comportamentales, estado.anexo5.contribuciones]);

  const mapaNombresCompetencia = useMemo(() => {
    const m: Record<string, string> = {};
    for (const c of estado.anexo5.contribuciones) {
      m[c.competenciaId] = c.competenciaNombre;
    }
    for (const c of estado.anexo5.comportamentales) {
      m[c.competenciaId] = c.competenciaNombre;
    }
    return m;
  }, [estado.anexo5.comportamentales, estado.anexo5.contribuciones]);

  function actualizarCalificacion(competenciaId: string, raw: string) {
    const limpia = raw.trim();
    const valorNormalizado =
      limpia === "" ? null : normalizarCalificacion(limpia);
    setEstado((prev) => {
      const actual = prev.valoracion ?? crearValoracionInicial();
      return {
        ...prev,
        valoracion: {
          ...actual,
          calificaciones: {
            ...actual.calificaciones,
            [competenciaId]: valorNormalizado,
          },
        },
      };
    });
  }

  function actualizarCampoValoracion(
    campo: "observacionesEvaluador" | "fechaNotificacion",
    valor: string
  ) {
    setEstado((prev) => {
      const actual = prev.valoracion ?? crearValoracionInicial();
      return {
        ...prev,
        valoracion: {
          ...actual,
          [campo]: valor,
        },
      };
    });
  }

  function agregarAccionPlan() {
    const primera = opcionesCompetenciasPlan[0];
    const nueva: AccionPlanDesarrollo = {
      id: nuevoIdAccion(),
      competenciaId: primera?.id ?? "general",
      competenciaNombre: primera
        ? (mapaNombresCompetencia[primera.id] ?? primera.label)
        : "General",
      fortalezas: "",
      oportunidadesMejoramiento: "",
      accionesDesarrollo: "",
      fechaSeguimiento: "",
    };
    setEstado((prev) => ({
      ...prev,
      planDesarrollo: [...(prev.planDesarrollo ?? []), nueva],
    }));
  }

  function actualizarAccionPlan(
    id: string,
    campo: keyof AccionPlanDesarrollo,
    valor: string
  ) {
    setEstado((prev) => ({
      ...prev,
      planDesarrollo: (prev.planDesarrollo ?? []).map((item) => {
        if (item.id !== id) return item;
        if (campo === "competenciaId") {
          return {
            ...item,
            competenciaId: valor,
            competenciaNombre: mapaNombresCompetencia[valor] ?? valor,
          };
        }
        return { ...item, [campo]: valor };
      }),
    }));
  }

  function eliminarAccionPlan(id: string) {
    setEstado((prev) => ({
      ...prev,
      planDesarrollo: (prev.planDesarrollo ?? []).filter((item) => item.id !== id),
    }));
  }

  function handleImprimir() {
    setVista("preview");
    setTimeout(() => {
      window.print();
    }, 150);
  }

  async function handleDescargarWord() {
    setExportando("word");
    try {
      const bytes = await generarDocxValoracion(estado);
      descargarBinario(
        bytes,
        `valoracion-final-1278-${estado.anexo5.datosGenerales.anioEscolar}.docx`,
        DOCX_MIME
      );
    } finally {
      setExportando(null);
    }
  }

  async function handleDescargarExcel() {
    setExportando("excel");
    try {
      const bytes = await generarXlsxValoracion(estado);
      descargarBinario(
        bytes,
        `valoracion-final-1278-${estado.anexo5.datosGenerales.anioEscolar}.xlsx`,
        XLSX_MIME
      );
    } finally {
      setExportando(null);
    }
  }

  const infoEscala = badgeEscala(resultado.escala);
  const { datosGenerales } = estado.anexo5;

  return (
    <div className="space-y-6">
      <CloudSyncBanner
        userEmail={user?.email ?? null}
        estadoNube={estadoNube}
        mensajeError={errorNube}
        mostrarSubirLocal={nubeVaciaConLocal}
        onGuardarAhora={guardarEnNubeAhora}
        onSubirLocal={handleSubirLocal}
      />

      {/* Encabezado y barra de acciones */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Valoración Final Anual y Plan de Desarrollo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Calificación única anual (70 % funcionales + 30 % comportamentales) y plan de mejoramiento para el cierre del año escolar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-xs">
            <button
              type="button"
              onClick={() => setVista("editor")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                vista === "editor"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" />
              Editor
            </button>
            <button
              type="button"
              onClick={() => setVista("preview")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                vista === "preview"
                  ? "bg-blue-700 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Vista previa oficial
            </button>
          </div>

          <button
            type="button"
            onClick={handleImprimir}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>

          <button
            type="button"
            disabled={exportando !== null}
            onClick={handleDescargarWord}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />
            {exportando === "word" ? "Generando..." : "Word (.docx)"}
          </button>

          <button
            type="button"
            disabled={exportando !== null}
            onClick={handleDescargarExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {exportando === "excel" ? "Generando..." : "Excel (.xlsx)"}
          </button>

          {user && (
            <button
              type="button"
              disabled={estadoNube === "guardando"}
              onClick={guardarEnNubeAhora}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar en la nube
            </button>
          )}
        </div>
      </div>

      {/* Banner normativo */}
      <div className="no-print flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-slate-700">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
        <p>
          <strong>Directiva Ministerial 26 de 2010 (Decreto 1278 / Guía 31 MEN):</strong>{" "}
          la evaluación anual de desempeño se consolida en una{" "}
          <strong>calificación única anual</strong> sobre 100 puntos: 70 % de las 8
          competencias funcionales (distribuidas según la ponderación de áreas de tu
          Anexo 5) + 30 % de las 3 competencias comportamentales (10 % cada una).
          Escala oficial: <strong>Sobresaliente</strong> (90–100),{" "}
          <strong>Satisfactorio</strong> (60–89,99) y{" "}
          <strong>No satisfactorio</strong> (1–59,99).
        </p>
      </div>

      {/* Tarjeta resumen de puntajes en tiempo real */}
      <section className="no-print grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Puntaje funcional (70 %)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {resultado.puntajeFuncional.toFixed(2).replace(".", ",")}{" "}
            <span className="text-sm font-normal text-slate-400">/ 70</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {resultado.funcionalesCalificadas} de {resultado.totalFuncionales}{" "}
            calificadas
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Puntaje comportamental (30 %)
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {resultado.puntajeComportamental.toFixed(2).replace(".", ",")}{" "}
            <span className="text-sm font-normal text-slate-400">/ 30</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {resultado.comportamentalesCalificadas} de{" "}
            {resultado.totalComportamentales} calificadas
          </p>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 shadow-xs">
          <p className="text-xs font-medium text-blue-800">
            Puntaje total anual
          </p>
          <p className="mt-1 text-2xl font-bold text-blue-950">
            {resultado.puntajeTotal.toFixed(2).replace(".", ",")}{" "}
            <span className="text-sm font-normal text-blue-600">/ 100</span>
          </p>
          <p className="mt-1 text-xs text-blue-700">
            {resultado.completa ? (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Calificación completa
              </span>
            ) : (
              "Faltan competencias por calificar"
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Escala oficial Decreto 1278
          </p>
          <div className="mt-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${infoEscala.clase}`}
            >
              <Award className="h-3.5 w-3.5" />
              {infoEscala.texto}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Año escolar: <strong>{datosGenerales.anioEscolar}</strong>
          </p>
        </div>
      </section>

      {vista === "editor" ? (
        <div className="no-print space-y-6">
          {/* Tabla de 8 competencias funcionales */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  1. Calificación de Competencias Funcionales (70 %)
                </h2>
                <p className="text-xs text-slate-500">
                  Ingresa una nota de 1 a 100 por cada competencia. El peso se calcula automáticamente desde la ponderación de áreas de tu Anexo 5.
                </p>
              </div>
              <Link
                href="/anexo-5"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Ajustar ponderaciones en Anexo 5 →
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Competencia y contribución</th>
                    <th className="px-3 py-2.5 text-center">Peso %</th>
                    <th className="px-3 py-2.5 text-center">Evidencias Anexo 2</th>
                    <th className="px-3 py-2.5 text-center">Calificación (1–100)</th>
                    <th className="px-3 py-2.5 text-right">Aporte (/70)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {AREAS_ORDENADAS.map((area) => {
                    const detallesArea = resultado.detallesFuncionales.filter(
                      (d) => d.area === area
                    );
                    const pesoArea = estado.anexo5.ponderaciones[area];
                    return (
                      <FragmentArea
                        key={area}
                        area={area}
                        pesoArea={pesoArea}
                        detalles={detallesArea}
                        contribuciones={estado.anexo5.contribuciones}
                        mapaCobertura={mapaCobertura}
                        onCambiar={actualizarCalificacion}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Tabla de 3 competencias comportamentales */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  2. Calificación de Competencias Comportamentales (30 %)
                </h2>
                <p className="text-xs text-slate-500">
                  Cada una de las 3 competencias elegidas en el Anexo 5 tiene un peso fijo de 10 %.
                </p>
              </div>
              <Link
                href="/anexo-5"
                className="text-xs font-semibold text-blue-700 hover:underline"
              >
                Elegir comportamentales en Anexo 5 →
              </Link>
            </div>

            {estado.anexo5.comportamentales.length < 3 && (
              <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  Has seleccionado{" "}
                  <strong>{estado.anexo5.comportamentales.length} de 3</strong>{" "}
                  competencias comportamentales en el Anexo 5. Completa las 3 en{" "}
                  <Link href="/anexo-5" className="font-semibold underline">
                    /anexo-5
                  </Link>{" "}
                  para obtener el 30 % completo.
                </div>
              </div>
            )}

            {resultado.detallesComportamentales.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Aún no hay competencias comportamentales seleccionadas en el Anexo 5.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5 text-left">Competencia comportamental</th>
                      <th className="px-3 py-2.5 text-center">Peso %</th>
                      <th className="px-3 py-2.5 text-center">Evidencias Anexo 2</th>
                      <th className="px-3 py-2.5 text-center">Calificación (1–100)</th>
                      <th className="px-3 py-2.5 text-right">Aporte (/30)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resultado.detallesComportamentales.map((det) => {
                      const cantEv = mapaCobertura[det.competenciaId] ?? 0;
                      return (
                        <tr key={det.competenciaId} className="hover:bg-slate-50/60">
                          <td className="px-3 py-3 font-medium text-slate-900">
                            {det.nombre}
                          </td>
                          <td className="px-3 py-3 text-center text-xs font-semibold text-slate-600">
                            10 %
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                cantEv > 0
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {cantEv} {cantEv === 1 ? "evidencia" : "evidencias"}
                            </span>
                          </td>
                          <td className="px-3 py-3 text-center">
                            <input
                              type="number"
                              aria-label={`Calificación (1 a 100) de ${det.nombre}`}
                              min={1}
                              max={100}
                              step="0.5"
                              placeholder="1–100"
                              value={det.calificacion ?? ""}
                              onChange={(e) =>
                                actualizarCalificacion(
                                  det.competenciaId,
                                  e.target.value
                                )
                              }
                              className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-right font-semibold text-slate-900">
                            {det.aportePonderado.toFixed(2).replace(".", ",")}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Observaciones del evaluador y notificación */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="mb-4 text-base font-semibold text-slate-900">
              3. Observaciones del Evaluador y Notificación
            </h2>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <label
                  htmlFor="val-fecha-de-notificacion"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Fecha de notificación
                </label>
                <input
                  id="val-fecha-de-notificacion"
                  type="date"
                  value={valoracion.fechaNotificacion}
                  onChange={(e) =>
                    actualizarCampoValoracion("fechaNotificacion", e.target.value)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                />
              </div>
              <div className="md:col-span-2">
                <label
                  htmlFor="val-observaciones-y-retroalimentacion-del-ev"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Observaciones y retroalimentación del evaluador
                </label>
                <textarea
                  id="val-observaciones-y-retroalimentacion-del-ev"
                  rows={3}
                  placeholder="Registra fortalezas destacadas, acuerdos de cierre anual y observaciones de notificación..."
                  value={valoracion.observacionesEvaluador}
                  onChange={(e) =>
                    actualizarCampoValoracion(
                      "observacionesEvaluador",
                      e.target.value
                    )
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* Plan de Desarrollo Personal y Profesional */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  4. Plan de Desarrollo Personal y Profesional
                </h2>
                <p className="text-xs text-slate-500">
                  Registra fortalezas, oportunidades de mejoramiento, acciones de desarrollo y fecha de seguimiento para el siguiente año escolar.
                </p>
              </div>
              <button
                type="button"
                onClick={agregarAccionPlan}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar acción al plan
              </button>
            </div>

            {planDesarrollo.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                Aún no hay acciones en el Plan de Desarrollo. Pulsa{" "}
                <strong>&ldquo;Agregar acción al plan&rdquo;</strong> para registrar
                compromisos de mejoramiento.
              </div>
            ) : (
              <div className="space-y-4">
                {planDesarrollo.map((accion, idx) => (
                  <div
                    key={accion.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-blue-800">
                        Acción #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => eliminarAccionPlan(accion.id)}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label
                          htmlFor={`val-plan-${accion.id}-competencia-asociada`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Competencia asociada
                        </label>
                        <select
                          id={`val-plan-${accion.id}-competencia-asociada`}
                          value={accion.competenciaId}
                          onChange={(e) =>
                            actualizarAccionPlan(
                              accion.id,
                              "competenciaId",
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        >
                          {opcionesCompetenciasPlan.map((op) => (
                            <option key={op.id} value={op.id}>
                              {op.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor={`val-plan-${accion.id}-fecha-de-seguimiento`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Fecha de seguimiento
                        </label>
                        <input
                          id={`val-plan-${accion.id}-fecha-de-seguimiento`}
                          type="date"
                          value={accion.fechaSeguimiento}
                          onChange={(e) =>
                            actualizarAccionPlan(
                              accion.id,
                              "fechaSeguimiento",
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`val-plan-${accion.id}-fortalezas-identificadas`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Fortalezas identificadas
                        </label>
                        <textarea
                          id={`val-plan-${accion.id}-fortalezas-identificadas`}
                          rows={2}
                          placeholder="Aspectos sobresalientes evidenciados durante el año..."
                          value={accion.fortalezas}
                          onChange={(e) =>
                            actualizarAccionPlan(
                              accion.id,
                              "fortalezas",
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor={`val-plan-${accion.id}-oportunidades-de-mejoramiento`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Oportunidades de mejoramiento
                        </label>
                        <textarea
                          id={`val-plan-${accion.id}-oportunidades-de-mejoramiento`}
                          rows={2}
                          placeholder="Aspectos por fortalecer en el próximo periodo..."
                          value={accion.oportunidadesMejoramiento}
                          onChange={(e) =>
                            actualizarAccionPlan(
                              accion.id,
                              "oportunidadesMejoramiento",
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label
                          htmlFor={`val-plan-${accion.id}-acciones-concretas-de-desarrollo`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          Acciones concretas de desarrollo
                        </label>
                        <textarea
                          id={`val-plan-${accion.id}-acciones-concretas-de-desarrollo`}
                          rows={2}
                          placeholder="Ej.: Participar en formación en evaluación formativa, diseñar rúbricas por periodo y socializar resultados en reunión de área."
                          value={accion.accionesDesarrollo}
                          onChange={(e) =>
                            actualizarAccionPlan(
                              accion.id,
                              "accionesDesarrollo",
                              e.target.value
                            )
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* Vista previa oficial imprimible */}
      <article
        className={`rounded-xl border border-slate-300 bg-white p-6 shadow-xs print:border-0 print:p-0 print:shadow-none ${
          vista === "editor" ? "hidden print:block" : "block"
        }`}
      >
        <div className="border-b-2 border-slate-900 pb-3 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
            República de Colombia · Ministerio de Educación Nacional · Decreto Ley 1278 de 2002
          </p>
          <h2 className="mt-1 text-lg font-bold text-slate-900">
            INFORME DE VALORACIÓN FINAL ANUAL Y PLAN DE DESARROLLO
          </h2>
          <p className="text-xs text-slate-600">
            Calificación Única Anual · Guía Metodológica 31 · Directiva Ministerial 26 de 2010
          </p>
        </div>

        {/* Datos generales */}
        <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 border border-slate-300 p-3 text-xs">
          <div>
            <strong>Establecimiento educativo:</strong>{" "}
            {datosGenerales.establecimientoEducativo || "—"}
          </div>
          <div>
            <strong>Código DANE:</strong> {datosGenerales.codigoDane || "—"}
          </div>
          <div>
            <strong>Docente evaluado:</strong>{" "}
            {datosGenerales.nombreEvaluado || "—"} (C.C.{" "}
            {datosGenerales.cedulaEvaluado || "—"})
          </div>
          <div>
            <strong>Evaluador:</strong> {datosGenerales.nombreEvaluador || "—"} (C.C.{" "}
            {datosGenerales.cedulaEvaluador || "—"})
          </div>
          <div>
            <strong>Ciudad / Municipio:</strong> {datosGenerales.ciudad || "—"}
          </div>
          <div>
            <strong>Año escolar / Notificación:</strong>{" "}
            {datosGenerales.anioEscolar} ·{" "}
            {formatearFechaMEN(valoracion.fechaNotificacion) || "Pendiente"}
          </div>
        </div>

        {/* Resumen numérico */}
        <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
          <div className="border border-slate-300 p-2">
            <div className="text-slate-600">Funcionales (70 %)</div>
            <div className="mt-1 text-base font-bold text-slate-900">
              {resultado.puntajeFuncional.toFixed(2).replace(".", ",")}
            </div>
          </div>
          <div className="border border-slate-300 p-2">
            <div className="text-slate-600">Comportamentales (30 %)</div>
            <div className="mt-1 text-base font-bold text-slate-900">
              {resultado.puntajeComportamental.toFixed(2).replace(".", ",")}
            </div>
          </div>
          <div className="border border-slate-300 bg-slate-50 p-2">
            <div className="text-slate-700 font-semibold">Puntaje Total (/100)</div>
            <div className="mt-1 text-base font-bold text-slate-900">
              {resultado.puntajeTotal.toFixed(2).replace(".", ",")}
            </div>
          </div>
          <div className="border border-slate-300 bg-slate-50 p-2">
            <div className="text-slate-700 font-semibold">Escala Oficial</div>
            <div className="mt-1 text-sm font-bold text-slate-900">
              {resultado.escala ?? "Pendiente"}
            </div>
          </div>
        </div>

        {/* Tabla funcionales */}
        <h3 className="mt-5 text-xs font-bold uppercase text-slate-900">
          1. Competencias Funcionales (70 %)
        </h3>
        <table className="mt-1.5 w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-left">Área</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Competencia</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Peso %</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Nota</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Aporte</th>
            </tr>
          </thead>
          <tbody>
            {resultado.detallesFuncionales.map((d) => (
              <tr key={d.competenciaId}>
                <td className="border border-slate-300 px-2 py-1">{d.area}</td>
                <td className="border border-slate-300 px-2 py-1 font-medium">
                  {d.nombre}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center">
                  {d.pesoPorcentual.toFixed(2).replace(".", ",")} %
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center">
                  {d.calificacion !== null
                    ? d.calificacion.toFixed(2).replace(".", ",")
                    : "—"}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center font-semibold">
                  {d.aportePonderado.toFixed(2).replace(".", ",")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Tabla comportamentales */}
        <h3 className="mt-5 text-xs font-bold uppercase text-slate-900">
          2. Competencias Comportamentales (30 %)
        </h3>
        <table className="mt-1.5 w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-left">Competencia</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Peso %</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Nota</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Aporte</th>
            </tr>
          </thead>
          <tbody>
            {resultado.detallesComportamentales.map((d) => (
              <tr key={d.competenciaId}>
                <td className="border border-slate-300 px-2 py-1 font-medium">
                  {d.nombre}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center">
                  10 %
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center">
                  {d.calificacion !== null
                    ? d.calificacion.toFixed(2).replace(".", ",")
                    : "—"}
                </td>
                <td className="border border-slate-300 px-2 py-1 text-center font-semibold">
                  {d.aportePonderado.toFixed(2).replace(".", ",")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Observaciones */}
        <div className="mt-4 border border-slate-300 p-3 text-xs">
          <strong>Observaciones del evaluador:</strong>{" "}
          {valoracion.observacionesEvaluador.trim() || "Sin observaciones."}
        </div>

        {/* Plan de desarrollo */}
        <h3 className="mt-5 text-xs font-bold uppercase text-slate-900">
          3. Plan de Desarrollo Personal y Profesional
        </h3>
        <table className="mt-1.5 w-full border-collapse border border-slate-300 text-xs">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2 py-1.5 text-left">Competencia</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Fortalezas</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Oportunidades</th>
              <th className="border border-slate-300 px-2 py-1.5 text-left">Acciones de desarrollo</th>
              <th className="border border-slate-300 px-2 py-1.5 text-center">Seguimiento</th>
            </tr>
          </thead>
          <tbody>
            {planDesarrollo.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="border border-slate-300 px-2 py-2 text-center text-slate-500"
                >
                  Sin acciones registradas en el Plan de Desarrollo.
                </td>
              </tr>
            ) : (
              planDesarrollo.map((a) => (
                <tr key={a.id}>
                  <td className="border border-slate-300 px-2 py-1 font-medium">
                    {a.competenciaNombre}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">
                    {a.fortalezas || "—"}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">
                    {a.oportunidadesMejoramiento || "—"}
                  </td>
                  <td className="border border-slate-300 px-2 py-1">
                    {a.accionesDesarrollo || "—"}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-center">
                    {formatearFechaMEN(a.fechaSeguimiento) || "—"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Firmas */}
        <div className="mt-8 grid grid-cols-2 gap-8 pt-6 text-center text-xs">
          <div>
            <div className="border-t border-slate-500 pt-1.5 font-semibold text-slate-900">
              {datosGenerales.nombreEvaluado || "Firma del docente evaluado"}
            </div>
            <div className="text-slate-500">Docente evaluado</div>
          </div>
          <div>
            <div className="border-t border-slate-500 pt-1.5 font-semibold text-slate-900">
              {datosGenerales.nombreEvaluador || "Firma del evaluador"}
            </div>
            <div className="text-slate-500">Evaluador (Rector / Director)</div>
          </div>
        </div>
      </article>
    </div>
  );
}

function FragmentArea({
  area,
  pesoArea,
  detalles,
  contribuciones,
  mapaCobertura,
  onCambiar,
}: {
  area: AreaGestionDocente;
  pesoArea: number;
  detalles: ReturnType<typeof calcularValoracionAnual>["detallesFuncionales"];
  contribuciones: EstadoEvaluacionLocal["anexo5"]["contribuciones"];
  mapaCobertura: Record<string, number>;
  onCambiar: (competenciaId: string, raw: string) => void;
}) {
  return (
    <>
      <tr className="bg-blue-50/70">
        <td
          colSpan={5}
          className="px-3 py-2 text-xs font-bold uppercase tracking-wide text-blue-900"
        >
          Área de Gestión {area} — Ponderación del área: {pesoArea} %
        </td>
      </tr>
      {detalles.map((det) => {
        const contrib = contribuciones.find(
          (c) => c.competenciaId === det.competenciaId
        );
        const cantEv = mapaCobertura[det.competenciaId] ?? 0;
        return (
          <tr key={det.competenciaId} className="hover:bg-slate-50/60">
            <td className="px-3 py-3">
              <div className="font-medium text-slate-900">{det.nombre}</div>
              <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                {contrib?.contribucion?.trim() ||
                  "Contribución aún sin redactar en el Anexo 5."}
              </p>
            </td>
            <td className="px-3 py-3 text-center text-xs font-semibold text-slate-600">
              {det.pesoPorcentual.toFixed(2).replace(".", ",")} %
            </td>
            <td className="px-3 py-3 text-center">
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  cantEv > 0
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {cantEv} {cantEv === 1 ? "evidencia" : "evidencias"}
              </span>
            </td>
            <td className="px-3 py-3 text-center">
              <input
                type="number"
                aria-label={`Calificación (1 a 100) de ${det.nombre}`}
                min={1}
                max={100}
                step="0.5"
                placeholder="1–100"
                value={det.calificacion ?? ""}
                onChange={(e) => onCambiar(det.competenciaId, e.target.value)}
                className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-sm font-semibold text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 focus:outline-none"
              />
            </td>
            <td className="px-3 py-3 text-right font-semibold text-slate-900">
              {det.aportePonderado.toFixed(2).replace(".", ",")}
            </td>
          </tr>
        );
      })}
    </>
  );
}
