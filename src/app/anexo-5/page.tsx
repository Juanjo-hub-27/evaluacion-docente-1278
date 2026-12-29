"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileEdit,
  FileText,
  Printer,
  Trash2,
  Sparkles,
} from "lucide-react";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
} from "@/data/anexo1-glosario";
import { obtenerSugerenciasPorCompetencia } from "@/data/contribuciones-sugeridas";
import { useAuth } from "@/components/AuthProvider";
import { useCargarEstadoPorAmbito } from "@/lib/use-ambito-local";
import {
  CloudSyncBanner,
  type EstadoNube,
} from "@/components/CloudSyncBanner";
import {
  cargarEvaluacionDesdeNube,
  guardarAnexo5EnNube,
  subirEstadoLocalANube,
} from "@/lib/supabase/cloud-sync";
import { tieneDatosLocalesSignificativos } from "@/lib/supabase/storage-paths";
import {
  cargarEstadoLocal,
  crearEstadoInicial,
  descargarArchivo,
  descargarBinario,
  guardarEstadoLocal,
  limpiarEstadoLocal,
} from "@/lib/storage";
import type {
  AreaGestionDocente,
  EstadoEvaluacionLocal,
  PlantillaAnexo5,
} from "@/lib/types";
import { DOCX_MIME, generarDocxAnexo5 } from "@/lib/exportacion/word";
import {
  exportarAnexo5JSON,
  formatearFechaMEN,
  validarAnexo5,
} from "@/lib/validaciones";
import { evaluarContribucion } from "@/lib/contribuciones";

export default function Anexo5Page() {
  const { supabase, user } = useAuth();
  const [estado, setEstado] = useState<EstadoEvaluacionLocal>(() =>
    crearEstadoInicial()
  );
  const [cargado, setCargado] = useState(false);
  const [vista, setVista] = useState<"editor" | "preview">("editor");
  const [exportandoWord, setExportandoWord] = useState(false);
  const [glosarioAbierto, setGlosarioAbierto] = useState<Record<string, boolean>>(
    {}
  );
  const [estadoNube, setEstadoNube] = useState<EstadoNube>("local");
  const [errorNube, setErrorNube] = useState<string | null>(null);
  const [nubeVaciaConLocal, setNubeVaciaConLocal] = useState(false);
  const nubeListaRef = useRef(false);
  const omitirAutoGuardadoRef = useRef(false);
  const [confirmarRestablecer, setConfirmarRestablecer] = useState(false);
  const [mensajeRestablecido, setMensajeRestablecido] = useState<string | null>(
    null
  );

  const { ambito, ambitoCargado } = useCargarEstadoPorAmbito(
    setEstado,
    setCargado,
    () => {
      nubeListaRef.current = false;
      setNubeVaciaConLocal(false);
    }
  );
  const ambitoVigente = ambito !== undefined && ambitoCargado === ambito;

  useEffect(() => {
    if (cargado && ambitoVigente) {
      guardarEstadoLocal(estado);
    }
  }, [estado, cargado, ambitoVigente]);

  // Cargar evaluación desde Supabase cuando hay sesión activa
  useEffect(() => {
    if (!supabase || !user) {
      nubeListaRef.current = false;
      setEstadoNube("local");
      setErrorNube(null);
      setNubeVaciaConLocal(false);
      return;
    }

    let activo = true;
    nubeListaRef.current = false;
    setEstadoNube("cargando");
    setErrorNube(null);

    cargarEvaluacionDesdeNube(supabase, user.id)
      .then((res) => {
        if (!activo) return;
        if (res.estado) {
          omitirAutoGuardadoRef.current = true;
          setEstado(res.estado);
          guardarEstadoLocal(res.estado);
          setNubeVaciaConLocal(false);
          setEstadoNube("guardado");
        } else {
          const localActual = cargarEstadoLocal();
          setNubeVaciaConLocal(tieneDatosLocalesSignificativos(localActual));
          setEstadoNube("guardado");
        }
        nubeListaRef.current = true;
      })
      .catch((err: unknown) => {
        if (!activo) return;
        nubeListaRef.current = true;
        setEstadoNube("error");
        setErrorNube(
          err instanceof Error ? err.message : "Error cargando datos de la nube."
        );
      });

    return () => {
      activo = false;
    };
  }, [supabase, user]);

  const guardarEnNubeAhora = useCallback(async () => {
    if (!supabase || !user) return;
    setEstadoNube("guardando");
    setErrorNube(null);
    try {
      await guardarAnexo5EnNube(supabase, user.id, estado.anexo5);
      setNubeVaciaConLocal(false);
      setEstadoNube("guardado");
    } catch (err: unknown) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error ? err.message : "No se pudo guardar en la nube."
      );
    }
  }, [supabase, user, estado.anexo5]);

  const handleSubirLocal = useCallback(async () => {
    if (!supabase || !user) return;
    setEstadoNube("guardando");
    setErrorNube(null);
    try {
      const { evidencias } = await subirEstadoLocalANube(
        supabase,
        user.id,
        estado
      );
      omitirAutoGuardadoRef.current = true;
      setEstado((prev) => ({ ...prev, evidencias }));
      setNubeVaciaConLocal(false);
      setEstadoNube("guardado");
    } catch (err: unknown) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error ? err.message : "No se pudo subir el borrador local."
      );
    }
  }, [supabase, user, estado]);

  // Guardado automático en la nube con debounce al editar el Anexo 5
  useEffect(() => {
    if (!supabase || !user || !cargado || !nubeListaRef.current) return;
    // No autoguardar en la nube si el estado en memoria aún no corresponde a este usuario.
    if (!ambitoVigente) return;
    if (omitirAutoGuardadoRef.current) {
      omitirAutoGuardadoRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      guardarEnNubeAhora();
    }, 1200);

    return () => clearTimeout(timer);
  }, [estado.anexo5, supabase, user, cargado, guardarEnNubeAhora, ambitoVigente]);

  const { anexo5 } = estado;
  const validacion = useMemo(() => validarAnexo5(anexo5), [anexo5]);

  function actualizarDatosGenerales(
    campo: keyof typeof anexo5.datosGenerales,
    valor: string | number
  ) {
    setEstado((prev) => ({
      ...prev,
      anexo5: {
        ...prev.anexo5,
        datosGenerales: {
          ...prev.anexo5.datosGenerales,
          [campo]: valor,
        },
      },
    }));
  }

  function actualizarPonderacion(area: AreaGestionDocente, valor: number) {
    const numero = Number.isNaN(valor) ? 0 : valor;
    setEstado((prev) => ({
      ...prev,
      anexo5: {
        ...prev.anexo5,
        ponderaciones: {
          ...prev.anexo5.ponderaciones,
          [area]: numero,
        },
      },
    }));
  }

  function actualizarContribucion(
    competenciaId: string,
    campo:
      | "contribucion"
      | "criterios"
      | "evidenciasPrevistas"
      | "evidenciasSegundaValoracion",
    valor: string
  ) {
    setEstado((prev) => ({
      ...prev,
      anexo5: {
        ...prev.anexo5,
        contribuciones: prev.anexo5.contribuciones.map((c) =>
          c.competenciaId === competenciaId ? { ...c, [campo]: valor } : c
        ),
      },
    }));
  }

  function aplicarSugerencia(competenciaId: string, sugerenciaId: string) {
    const sug = obtenerSugerenciasPorCompetencia(competenciaId).find(
      (s) => s.id === sugerenciaId
    );
    if (!sug) return;
    setEstado((prev) => ({
      ...prev,
      anexo5: {
        ...prev.anexo5,
        contribuciones: prev.anexo5.contribuciones.map((c) =>
          c.competenciaId === competenciaId
            ? {
                ...c,
                contribucion: sug.texto,
                criterios: sug.criteriosSugeridos
                  .map((cr, i) => `${i + 1}) ${cr}`)
                  .join("\n"),
                evidenciasPrevistas: sug.evidenciasSugeridas
                  .map((ev) => `• ${ev}`)
                  .join("\n"),
              }
            : c
        ),
      },
    }));
  }

  function alternarComportamental(competenciaId: string, nombre: string) {
    setEstado((prev) => {
      const existe = prev.anexo5.comportamentales.some(
        (c) => c.competenciaId === competenciaId
      );
      if (existe) {
        return {
          ...prev,
          anexo5: {
            ...prev.anexo5,
            comportamentales: prev.anexo5.comportamentales.filter(
              (c) => c.competenciaId !== competenciaId
            ),
          },
        };
      }
      if (prev.anexo5.comportamentales.length >= 3) {
        return prev;
      }
      return {
        ...prev,
        anexo5: {
          ...prev.anexo5,
          comportamentales: [
            ...prev.anexo5.comportamentales,
            {
              competenciaId,
              competenciaNombre: nombre,
              evidenciasPrevistas: "",
              evidenciasSegundaValoracion: "",
            },
          ],
        },
      };
    });
  }

  function actualizarComportamental(
    competenciaId: string,
    campo: "evidenciasPrevistas" | "evidenciasSegundaValoracion",
    valor: string
  ) {
    setEstado((prev) => ({
      ...prev,
      anexo5: {
        ...prev.anexo5,
        comportamentales: prev.anexo5.comportamentales.map((c) =>
          c.competenciaId === competenciaId ? { ...c, [campo]: valor } : c
        ),
      },
    }));
  }

  function cambiarPlantilla(plantilla: PlantillaAnexo5) {
    setEstado((prev) => ({
      ...prev,
      anexo5: { ...prev.anexo5, plantilla },
    }));
  }

  function handleImprimir() {
    setVista("preview");
    setTimeout(() => {
      window.print();
    }, 150);
  }

  async function handleDescargarWord() {
    setExportandoWord(true);
    try {
      const bytes = await generarDocxAnexo5(anexo5);
      descargarBinario(
        bytes,
        `anexo-5-concertacion-${anexo5.datosGenerales.anioEscolar}.docx`,
        DOCX_MIME
      );
    } finally {
      setExportandoWord(false);
    }
  }

  function handleDescargarJSON() {
    const json = exportarAnexo5JSON(anexo5);
    descargarArchivo(
      json,
      `anexo-5-concertacion-${anexo5.datosGenerales.anioEscolar}.json`,
      "application/json;charset=utf-8"
    );
  }

  function handleRestablecer() {
    setMensajeRestablecido(null);
    setConfirmarRestablecer(true);
  }

  function cancelarRestablecer() {
    setConfirmarRestablecer(false);
  }

  function confirmarRestablecerBorrador() {
    // El restablecimiento solo borra la copia de ESTE navegador. Si hay sesión,
    // el cambio de estado dispararía el autoguardado en la nube y sobrescribiría
    // el Anexo 5 guardado allí con un borrador vacío: se omite ese autoguardado.
    if (user && supabase) {
      const inicial = crearEstadoInicial();
      if (JSON.stringify(estado.anexo5) !== JSON.stringify(inicial.anexo5)) {
        omitirAutoGuardadoRef.current = true;
      }
    }
    setEstado(limpiarEstadoLocal());
    setConfirmarRestablecer(false);
    setMensajeRestablecido(
      user
        ? "Se borró el borrador guardado en este navegador. Tu expediente en la nube no se modificó: usa «Descargar copia desde la nube» en Cuenta / Nube si quieres recuperarlo aquí."
        : "Se borró el borrador guardado en este navegador."
    );
  }

  const esDosColumnas = anexo5.plantilla === "guia-31-2-col";

  // Agrupar contribuciones por área para la tabla oficial con rowSpan
  const areasOrdenadas: AreaGestionDocente[] = [
    "Académica",
    "Administrativa",
    "Comunitaria",
  ];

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

      {/* Barra superior de acciones (no se imprime) */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Anexo 5 · Resumen de competencias, contribuciones, criterios y evidencias
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Concertación inicial del docente (Decreto 1278). Guardado automático en tu navegador.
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
            disabled={exportandoWord}
            onClick={handleDescargarWord}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />
            {exportandoWord ? "Generando..." : "Word (.docx)"}
          </button>

          <button
            type="button"
            onClick={handleDescargarJSON}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>

        </div>
      </div>

      {/* Zona separada: restablecer borrador local (acción destructiva) */}
      <div className="no-print flex flex-col gap-2 rounded-xl border border-dashed border-red-200 bg-red-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600">
          ¿Quieres empezar de cero en este navegador? El botón{" "}
          <strong>«Restablecer borrador local»</strong> borra la copia guardada
          en este navegador. Te pedirá confirmación antes de borrar.
        </p>
        <button
          type="button"
          onClick={handleRestablecer}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 sm:self-auto"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Restablecer borrador local
        </button>
      </div>

      {mensajeRestablecido && (
        <div
          role="status"
          className="no-print flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{mensajeRestablecido}</span>
        </div>
      )}

      {confirmarRestablecer && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
          onKeyDown={(e) => {
            if (e.key === "Escape") cancelarRestablecer();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-restablecer"
            aria-describedby="detalle-restablecer"
            className="w-full max-w-lg rounded-2xl border border-red-200 bg-white p-6 shadow-xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div className="space-y-3">
                <h2
                  id="titulo-restablecer"
                  className="text-lg font-bold text-slate-900"
                >
                  ¿Restablecer el borrador local?
                </h2>
                <div
                  id="detalle-restablecer"
                  className="space-y-2 text-sm leading-relaxed text-slate-700"
                >
                  <p>
                    Se borrará <strong>todo lo guardado en este navegador</strong>:
                  </p>
                  <ul className="list-disc space-y-1 pl-5">
                    <li>
                      el <strong>Anexo 5</strong> completo (datos generales,
                      ponderaciones, las 8 contribuciones y las 3 competencias
                      comportamentales);
                    </li>
                    <li>
                      todas las <strong>evidencias del Anexo 2</strong>;
                    </li>
                    <li>
                      la <strong>valoración final</strong> y el{" "}
                      <strong>plan de desarrollo</strong>.
                    </li>
                  </ul>
                  {user ? (
                    <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-blue-900">
                      Tienes la sesión iniciada: lo que está guardado en{" "}
                      <strong>la nube no se borra</strong>. Si luego quieres
                      recuperar esa copia en este navegador, ve a{" "}
                      <strong>Cuenta / Nube</strong> y pulsa{" "}
                      <strong>«Descargar copia desde la nube»</strong>. Ten en
                      cuenta que, si después de restablecer sigues editando con
                      la sesión iniciada, esos cambios nuevos sí se guardarán en
                      la nube.
                    </p>
                  ) : (
                    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950">
                      Estás trabajando <strong>sin cuenta</strong>: este
                      navegador es el único lugar donde está tu borrador, así
                      que <strong>no podrás recuperarlo</strong>. Si quieres
                      conservar una copia, pulsa «Cancelar» y descarga primero
                      el archivo <strong>JSON</strong> o el <strong>Word</strong>.
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={cancelarRestablecer}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarRestablecerBorrador}
                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
              >
                <Trash2 className="h-4 w-4" />
                Sí, borrar el borrador de este navegador
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Estado de validación normativa */}
      <div
        className={`no-print rounded-xl border p-4 text-sm ${
          validacion.valido
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-amber-200 bg-amber-50 text-amber-950"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            {validacion.valido ? (
              <>
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Anexo 5 cumple las reglas del Decreto 1278 (70 % ponderación, 8 contribuciones completas con criterios y evidencias previstas, y 3 comportamentales).
              </>
            ) : (
              <>
                <AlertCircle className="h-5 w-5 text-amber-600" />
                Pendientes de concertación: Ponderación {validacion.ponderacion.suma}/70 % ·
                Contribuciones completas {validacion.contribucionesCompletas}/8
                {validacion.contribucionesIncompletas > 0 &&
                  ` (${validacion.contribucionesIncompletas} en borrador/incompleta${validacion.contribucionesIncompletas === 1 ? "" : "s"})`}{" "}
                · Comportamentales{" "}
                {validacion.comportamentalesSeleccionadas}/3.
              </>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <label htmlFor="a5-plantilla" className="font-medium text-slate-600">
              Plantilla:
            </label>
            <select
              id="a5-plantilla"
              value={anexo5.plantilla}
              onChange={(e) =>
                cambiarPlantilla(e.target.value as PlantillaAnexo5)
              }
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
            >
              <option value="men-vigente-1-col">
                MEN vigente (1 columna · Directiva 26/2010)
              </option>
              <option value="guia-31-2-col">
                Guía 31 histórica (2 columnas de valoración)
              </option>
            </select>
          </div>
        </div>
        {!validacion.valido && validacion.errores.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
            {validacion.errores.slice(0, 5).map((err, i) => (
              <li key={i}>{err}</li>
            ))}
            {validacion.errores.length > 5 && (
              <li>...y {validacion.errores.length - 5} pendiente(s) adicional(es).</li>
            )}
          </ul>
        )}
      </div>

      {/* MODO EDITOR */}
      {vista === "editor" && (
        <div className="no-print space-y-6">
          {/* 1. Datos generales */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-semibold text-slate-900">
              1. Datos del establecimiento, evaluado y evaluador
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label
                  htmlFor="a5-establecimiento"
                  className="block text-xs font-medium text-slate-600"
                >
                  Establecimiento Educativo
                </label>
                <input
                  id="a5-establecimiento"
                  type="text"
                  value={anexo5.datosGenerales.establecimientoEducativo}
                  onChange={(e) =>
                    actualizarDatosGenerales(
                      "establecimientoEducativo",
                      e.target.value
                    )
                  }
                  placeholder="Ej: Institución Educativa José María Campos Serrano"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-codigo-dane"
                  className="block text-xs font-medium text-slate-600"
                >
                  Código DANE
                </label>
                <input
                  id="a5-codigo-dane"
                  type="text"
                  value={anexo5.datosGenerales.codigoDane}
                  onChange={(e) =>
                    actualizarDatosGenerales("codigoDane", e.target.value)
                  }
                  placeholder="Ej: 120011000000"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-nombre-evaluado"
                  className="block text-xs font-medium text-slate-600"
                >
                  Nombre completo del evaluado (Docente)
                </label>
                <input
                  id="a5-nombre-evaluado"
                  type="text"
                  value={anexo5.datosGenerales.nombreEvaluado}
                  onChange={(e) =>
                    actualizarDatosGenerales("nombreEvaluado", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-cedula-evaluado"
                  className="block text-xs font-medium text-slate-600"
                >
                  Cédula del evaluado (CC)
                </label>
                <input
                  id="a5-cedula-evaluado"
                  type="text"
                  value={anexo5.datosGenerales.cedulaEvaluado}
                  onChange={(e) =>
                    actualizarDatosGenerales("cedulaEvaluado", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-anio-escolar"
                  className="block text-xs font-medium text-slate-600"
                >
                  Año escolar
                </label>
                <input
                  id="a5-anio-escolar"
                  type="number"
                  min={2002}
                  max={2100}
                  value={anexo5.datosGenerales.anioEscolar}
                  onChange={(e) =>
                    actualizarDatosGenerales(
                      "anioEscolar",
                      Number(e.target.value) || new Date().getFullYear()
                    )
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-nombre-evaluador"
                  className="block text-xs font-medium text-slate-600"
                >
                  Nombre completo del evaluador (Rector/Director)
                </label>
                <input
                  id="a5-nombre-evaluador"
                  type="text"
                  value={anexo5.datosGenerales.nombreEvaluador}
                  onChange={(e) =>
                    actualizarDatosGenerales("nombreEvaluador", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div>
                <label
                  htmlFor="a5-cedula-evaluador"
                  className="block text-xs font-medium text-slate-600"
                >
                  Cédula del evaluador (CC)
                </label>
                <input
                  id="a5-cedula-evaluador"
                  type="text"
                  value={anexo5.datosGenerales.cedulaEvaluador}
                  onChange={(e) =>
                    actualizarDatosGenerales("cedulaEvaluador", e.target.value)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="a5-ciudad"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Ciudad
                  </label>
                  <input
                    id="a5-ciudad"
                    type="text"
                    value={anexo5.datosGenerales.ciudad}
                    onChange={(e) =>
                      actualizarDatosGenerales("ciudad", e.target.value)
                    }
                    placeholder="Ej: Aguachica"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
                <div>
                  <label
                    htmlFor="a5-fecha-concertacion"
                    className="block text-xs font-medium text-slate-600"
                  >
                    Fecha concertación
                  </label>
                  <input
                    id="a5-fecha-concertacion"
                    type="date"
                    value={anexo5.datosGenerales.fechaConcertacion}
                    onChange={(e) =>
                      actualizarDatosGenerales(
                        "fechaConcertacion",
                        e.target.value
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* 2. Ponderación de áreas (debe sumar 70 %) */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  2. Ponderación de áreas de gestión (debe sumar 70 %)
                </h2>
                <p className="text-xs text-slate-500">
                  Distribuye el 70 % de competencias funcionales entre Académica, Administrativa y Comunitaria según lo concertado con el rector.
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                  validacion.ponderacion.valida
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                Total: {validacion.ponderacion.suma} % / 70 %
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {areasOrdenadas.map((area) => (
                <div
                  key={area}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <label
                    htmlFor={`a5-ponderacion-${area}`}
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Gestión {area} (%)
                  </label>
                  <input
                    id={`a5-ponderacion-${area}`}
                    type="number"
                    min={0}
                    max={70}
                    step={1}
                    value={anexo5.ponderaciones[area]}
                    onChange={(e) =>
                      actualizarPonderacion(area, Number(e.target.value))
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-semibold text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 3. Las 8 contribuciones funcionales */}
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                3. Contribuciones individuales por competencia funcional (8 obligatorias)
              </h2>
              <p className="text-xs text-slate-500">
                Fórmula Guía 31: <strong>Verbo activo + Objeto + Condición de calidad</strong>. Puedes aplicar una sugerencia editable del banco y ajustarla a tu contexto.
                Una contribución solo cuenta como <strong>completa</strong> cuando tiene diligenciados los tres campos: contribución individual, criterios de evaluación y evidencias previstas. Si aplicas una sugerencia, revísala y ajústala a tu contexto.
              </p>
            </div>

            {anexo5.contribuciones.map((contrib, index) => {
              const compOficial = COMPETENCIAS_FUNCIONALES_DOCENTE.find(
                (c) => c.id === contrib.competenciaId
              );
              const sugerencias = obtenerSugerenciasPorCompetencia(
                contrib.competenciaId
              );
              const abierto = !!glosarioAbierto[contrib.competenciaId];
              const estadoContrib = evaluarContribucion(contrib);
              const idBase = `a5-${contrib.competenciaId}`;

              return (
                <article
                  key={contrib.competenciaId}
                  id={contrib.competenciaId}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                        {index + 1}. Gestión {contrib.area} (
                        {anexo5.ponderaciones[contrib.area]} %)
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {contrib.competenciaNombre}
                      </h3>
                    </div>

                    <div className="no-print flex flex-wrap items-center gap-2">
                      <span
                        data-testid="estado-contribucion"
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          estadoContrib.estado === "completa"
                            ? "bg-emerald-100 text-emerald-800"
                            : estadoContrib.estado === "incompleta"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {estadoContrib.estado === "completa" && (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        {estadoContrib.etiqueta}
                      </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGlosarioAbierto((prev) => ({
                          ...prev,
                          [contrib.competenciaId]: !prev[contrib.competenciaId],
                        }))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      {abierto ? (
                        <>
                          Ocultar Anexo 1 <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          Ver definición (Anexo 1){" "}
                          <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                    </div>
                  </div>

                  {abierto && compOficial && (
                    <div className="mt-3 rounded-lg border border-indigo-100 bg-indigo-50/50 p-3 text-xs text-slate-700">
                      <p className="font-medium text-slate-900">
                        {compOficial.definicion}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4">
                        {compOficial.actuacionesIntencionales.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Banco de sugerencias */}
                  {sugerencias.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                        Sugerencias editables:
                      </span>
                      {sugerencias.map((sug, i) => (
                        <button
                          key={sug.id}
                          type="button"
                          onClick={() =>
                            aplicarSugerencia(contrib.competenciaId, sug.id)
                          }
                          title={sug.notaOrigen}
                          className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                            sug.origen === "guia-31-oficial"
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                          }`}
                        >
                          {sug.origen === "guia-31-oficial"
                            ? "Ejemplo oficial Guía 31"
                            : `Sugerencia ${i + 1}: ${sug.verbo}...`}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 grid gap-4 lg:grid-cols-3">
                    <div>
                      <label
                        htmlFor={`${idBase}-contribucion`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Contribución individual *
                      </label>
                      <textarea
                        id={`${idBase}-contribucion`}
                        rows={4}
                        value={contrib.contribucion}
                        onChange={(e) =>
                          actualizarContribucion(
                            contrib.competenciaId,
                            "contribucion",
                            e.target.value
                          )
                        }
                        placeholder="Verbo + objeto + condición de calidad..."
                        className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`${idBase}-criterios`}
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Criterios de evaluación (2 a 3 recomendados) *
                      </label>
                      <textarea
                        id={`${idBase}-criterios`}
                        rows={4}
                        value={contrib.criterios}
                        onChange={(e) =>
                          actualizarContribucion(
                            contrib.competenciaId,
                            "criterios",
                            e.target.value
                          )
                        }
                        placeholder="1) Criterio cuantitativo o cualitativo...&#10;2) ..."
                        className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                      />
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label
                          htmlFor={`${idBase}-evidencias-previstas`}
                          className="block text-xs font-semibold text-slate-700"
                        >
                          {esDosColumnas
                            ? "Evidencias primera valoración"
                            : "Evidencias previstas"}{" "}
                          *
                        </label>
                        <textarea
                          id={`${idBase}-evidencias-previstas`}
                          rows={esDosColumnas ? 2 : 4}
                          value={contrib.evidenciasPrevistas}
                          onChange={(e) =>
                            actualizarContribucion(
                              contrib.competenciaId,
                              "evidenciasPrevistas",
                              e.target.value
                            )
                          }
                          placeholder="Documentos o testimonios esperados..."
                          className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                        />
                      </div>
                      {esDosColumnas && (
                        <div>
                          <label
                            htmlFor={`${idBase}-evidencias-segunda`}
                            className="block text-xs font-semibold text-slate-700"
                          >
                            Evidencias segunda valoración
                          </label>
                          <textarea
                            id={`${idBase}-evidencias-segunda`}
                            rows={2}
                            value={contrib.evidenciasSegundaValoracion ?? ""}
                            onChange={(e) =>
                              actualizarContribucion(
                                contrib.competenciaId,
                                "evidenciasSegundaValoracion",
                                e.target.value
                              )
                            }
                            placeholder="Evidencias de cierre..."
                            className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* 4. Competencias comportamentales (exactamente 3 de 7) */}
          <section
            id="comportamentales"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  4. Competencias comportamentales (30 %) — Selecciona exactamente 3 de 7
                </h2>
                <p className="text-xs text-slate-500">
                  Marca las 3 competencias concertadas con el evaluador y define sus evidencias previstas.
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  anexo5.comportamentales.length === 3
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {anexo5.comportamentales.length} / 3 seleccionadas
              </span>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {COMPETENCIAS_COMPORTAMENTALES.map((comp) => {
                const seleccionada = anexo5.comportamentales.find(
                  (c) => c.competenciaId === comp.id
                );
                const deshabilitada =
                  !seleccionada && anexo5.comportamentales.length >= 3;

                return (
                  <div
                    key={comp.id}
                    className={`rounded-lg border p-3.5 transition ${
                      seleccionada
                        ? "border-purple-300 bg-purple-50/40"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <label
                      htmlFor={`a5-comp-${comp.id}-seleccion`}
                      className="flex cursor-pointer items-start gap-2.5"
                    >
                      <input
                        id={`a5-comp-${comp.id}-seleccion`}
                        type="checkbox"
                        checked={!!seleccionada}
                        disabled={deshabilitada}
                        onChange={() =>
                          alternarComportamental(comp.id, comp.nombre)
                        }
                        className="mt-1 h-4 w-4 rounded border-slate-300 text-purple-700 focus:ring-purple-500 disabled:opacity-40"
                      />
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {comp.nombre}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">
                          {comp.definicion}
                        </p>
                      </div>
                    </label>

                    {seleccionada && (
                      <div className="mt-3 space-y-2 pl-6">
                        <div>
                          <label
                            htmlFor={`a5-comp-${comp.id}-evidencias-previstas`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            {esDosColumnas
                              ? "Evidencias primera valoración"
                              : "Evidencias previstas"}
                          </label>
                          <textarea
                            id={`a5-comp-${comp.id}-evidencias-previstas`}
                            rows={2}
                            value={seleccionada.evidenciasPrevistas}
                            onChange={(e) =>
                              actualizarComportamental(
                                comp.id,
                                "evidenciasPrevistas",
                                e.target.value
                              )
                            }
                            placeholder="Ej: Encuesta a padres/estudiantes, actas de trabajo en equipo..."
                            className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                          />
                        </div>
                        {esDosColumnas && (
                          <div>
                            <label
                              htmlFor={`a5-comp-${comp.id}-evidencias-segunda`}
                              className="block text-xs font-medium text-slate-700"
                            >
                              Evidencias segunda valoración
                            </label>
                            <textarea
                              id={`a5-comp-${comp.id}-evidencias-segunda`}
                              rows={2}
                              value={
                                seleccionada.evidenciasSegundaValoracion ?? ""
                              }
                              onChange={(e) =>
                                actualizarComportamental(
                                  comp.id,
                                  "evidenciasSegundaValoracion",
                                  e.target.value
                                )
                              }
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* VISTA PREVIA OFICIAL (Y FORMATO DE IMPRESIÓN) */}
      <section
        className={`print-container rounded-xl border border-slate-300 bg-white p-6 shadow-xs ${
          vista === "editor" ? "print-only" : "block"
        }`}
      >
        <div className="border-b-2 border-slate-800 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div>
              <p className="font-bold uppercase text-slate-900">
                República de Colombia
              </p>
              <p>Ministerio de Educación Nacional</p>
            </div>
            <div className="text-right">
              <p className="font-bold uppercase text-slate-900">
                Evaluación Anual de Desempeño Laboral
              </p>
              <p>Docentes y Directivos Docentes · Decreto Ley 1278 de 2002</p>
            </div>
          </div>
          <h2 className="mt-3 text-center text-base font-bold uppercase tracking-wide text-slate-900">
            Anexo 5. Resumen Competencias, Contribuciones, Criterios y Evidencias — Docente
          </h2>
          {(anexo5.datosGenerales.establecimientoEducativo ||
            anexo5.datosGenerales.codigoDane) && (
            <p className="mt-1 text-center text-xs text-slate-700">
              {anexo5.datosGenerales.establecimientoEducativo || "Establecimiento educativo"}
              {anexo5.datosGenerales.codigoDane
                ? ` · Código DANE: ${anexo5.datosGenerales.codigoDane}`
                : ""}
              {` · Año escolar: ${anexo5.datosGenerales.anioEscolar}`}
            </p>
          )}
        </div>

        {/* Tabla Competencias Funcionales */}
        <h3 className="mt-4 text-center text-xs font-bold uppercase tracking-wider text-slate-800">
          Competencias Funcionales (70 %)
        </h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left text-slate-900">
                <th className="border border-slate-400 px-2 py-1.5" colSpan={2}>
                  Área de gestión
                </th>
                <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                  Competencia
                </th>
                <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                  Contribución individual
                </th>
                <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                  Criterios de evaluación
                </th>
                {esDosColumnas ? (
                  <>
                    <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                      Evidencias primera valoración
                    </th>
                    <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                      Evidencias segunda valoración
                    </th>
                  </>
                ) : (
                  <th className="border border-slate-400 px-2 py-1.5" rowSpan={2}>
                    Evidencias
                  </th>
                )}
              </tr>
              <tr className="bg-slate-100 text-left text-slate-900">
                <th className="border border-slate-400 px-2 py-1">Área</th>
                <th className="border border-slate-400 px-2 py-1 text-center">%</th>
              </tr>
            </thead>
            <tbody>
              {areasOrdenadas.map((area) => {
                const filas = anexo5.contribuciones.filter(
                  (c) => c.area === area
                );
                return filas.map((fila, idx) => (
                  <tr key={fila.competenciaId}>
                    {idx === 0 && (
                      <>
                        <td
                          rowSpan={filas.length}
                          className="border border-slate-400 px-2 py-2 font-semibold align-middle"
                        >
                          {area}
                        </td>
                        <td
                          rowSpan={filas.length}
                          className="border border-slate-400 px-2 py-2 text-center font-semibold align-middle"
                        >
                          {anexo5.ponderaciones[area]} %
                        </td>
                      </>
                    )}
                    <td className="border border-slate-400 px-2 py-2 font-medium">
                      {fila.competenciaNombre}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                      {fila.contribucion || "—"}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                      {fila.criterios || "—"}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                      {fila.evidenciasPrevistas || "—"}
                    </td>
                    {esDosColumnas && (
                      <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                        {fila.evidenciasSegundaValoracion || "—"}
                      </td>
                    )}
                  </tr>
                ));
              })}
            </tbody>
          </table>
        </div>

        {/* Tabla Competencias Comportamentales */}
        <h3 className="mt-5 text-center text-xs font-bold uppercase tracking-wider text-slate-800">
          Competencias Comportamentales (30 %)
        </h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left text-slate-900">
                <th className="w-1/3 border border-slate-400 px-2 py-1.5">
                  Competencia
                </th>
                {esDosColumnas ? (
                  <>
                    <th className="border border-slate-400 px-2 py-1.5">
                      Evidencias primera valoración
                    </th>
                    <th className="border border-slate-400 px-2 py-1.5">
                      Evidencias segunda valoración
                    </th>
                  </>
                ) : (
                  <th className="border border-slate-400 px-2 py-1.5">
                    Evidencias
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2].map((slot) => {
                const comp = anexo5.comportamentales[slot];
                return (
                  <tr key={slot}>
                    <td className="border border-slate-400 px-2 py-2 font-medium">
                      {comp?.competenciaNombre || "— (Pendiente seleccionar)"}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                      {comp?.evidenciasPrevistas || "—"}
                    </td>
                    {esDosColumnas && (
                      <td className="border border-slate-400 px-2 py-2 whitespace-pre-wrap">
                        {comp?.evidenciasSegundaValoracion || "—"}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Bloque de firmas */}
        <div className="mt-6 grid grid-cols-2 gap-8 border-t border-slate-300 pt-4 text-xs">
          <div>
            <p className="font-semibold text-slate-800">
              Nombre completo del evaluado:{" "}
              <span className="font-normal">
                {anexo5.datosGenerales.nombreEvaluado || "____________________________"}
              </span>
            </p>
            <div className="mt-8 border-t border-slate-500 pt-1 text-slate-600">
              Firma y número de cédula:{" "}
              {anexo5.datosGenerales.cedulaEvaluado || "________________"}
            </div>
          </div>
          <div>
            <p className="font-semibold text-slate-800">
              Nombre completo del evaluador:{" "}
              <span className="font-normal">
                {anexo5.datosGenerales.nombreEvaluador || "____________________________"}
              </span>
            </p>
            <div className="mt-8 border-t border-slate-500 pt-1 text-slate-600">
              Firma y número de cédula:{" "}
              {anexo5.datosGenerales.cedulaEvaluador || "________________"}
            </div>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-700">
          <strong>Ciudad y fecha de concertación:</strong>{" "}
          {anexo5.datosGenerales.ciudad || "________________"},{" "}
          {formatearFechaMEN(anexo5.datosGenerales.fechaConcertacion) ||
            "__/__/____"}
        </p>
      </section>
    </div>
  );
}
