"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  ExternalLink,
  FolderPlus,
  Paperclip,
  FileSpreadsheet,
  FileText,
  Printer,
  Trash2,
} from "lucide-react";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import { useAuth } from "@/components/AuthProvider";
import { useCargarEstadoPorAmbito } from "@/lib/use-ambito-local";
import {
  CloudSyncBanner,
  type EstadoNube,
} from "@/components/CloudSyncBanner";
import {
  cargarEvaluacionDesdeNube,
  eliminarArchivoEvidencia,
  guardarAnexo5EnNube,
  obtenerUrlFirmadaEvidencia,
  sincronizarEvidenciasEnNube,
  subirArchivoEvidencia,
  subirEstadoLocalANube,
} from "@/lib/supabase/cloud-sync";
import {
  formatearTamanoArchivo,
  tieneDatosLocalesSignificativos,
  validarArchivoEvidencia,
} from "@/lib/supabase/storage-paths";
import {
  cargarEstadoLocal,
  crearEstadoInicial,
  descargarArchivo,
  descargarBinario,
  guardarEstadoLocal,
} from "@/lib/storage";
import type {
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
  TipoEvidencia,
} from "@/lib/types";
import { DOCX_MIME, generarDocxAnexo2 } from "@/lib/exportacion/word";
import { XLSX_MIME, generarXlsxAnexo2 } from "@/lib/exportacion/excel";
import {
  calcularCobertura,
  exportarAnexo2CSV,
  formatearFechaMEN,
  moverEvidencia,
  renumerarFolios,
} from "@/lib/validaciones";
import { NOTA_SOPORTES_VINCULADOS } from "@/lib/contribuciones";

export default function Anexo2Page() {
  const { supabase, user } = useAuth();
  const [estado, setEstado] = useState<EstadoEvaluacionLocal>(() =>
    crearEstadoInicial()
  );
  const [cargado, setCargado] = useState(false);
  const [periodoId, setPeriodoId] = useState<string | null>(null);
  const [estadoNube, setEstadoNube] = useState<EstadoNube>("local");
  const [errorNube, setErrorNube] = useState<string | null>(null);
  const [nubeVaciaConLocal, setNubeVaciaConLocal] = useState(false);

  // Campos del formulario de nueva evidencia
  const [fechaIncorporacion, setFechaIncorporacion] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [tipo, setTipo] = useState<TipoEvidencia>("D");
  const [nombre, setNombre] = useState("");
  const [descripcionOEnlace, setDescripcionOEnlace] = useState("");
  const [competenciasSoportadas, setCompetenciasSoportadas] = useState<
    string[]
  >([]);
  const [firma, setFirma] = useState("");
  const [observaciones, setObservaciones] = useState("");
  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(
    null
  );
  const [subiendoForm, setSubiendoForm] = useState(false);
  const [abriendoArchivoId, setAbriendoArchivoId] = useState<string | null>(
    null
  );
  const [errorForm, setErrorForm] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const { ambito, ambitoCargado } = useCargarEstadoPorAmbito(
    setEstado,
    setCargado,
    () => {
      setPeriodoId(null);
      setNubeVaciaConLocal(false);
    }
  );
  const ambitoVigente = ambito !== undefined && ambitoCargado === ambito;

  useEffect(() => {
    if (cargado && ambitoVigente) {
      guardarEstadoLocal(estado);
    }
  }, [estado, cargado, ambitoVigente]);

  // Cargar datos desde Supabase cuando hay sesión activa
  useEffect(() => {
    if (!supabase || !user) {
      setPeriodoId(null);
      setEstadoNube("local");
      setErrorNube(null);
      setNubeVaciaConLocal(false);
      return;
    }

    let activo = true;
    setEstadoNube("cargando");
    setErrorNube(null);

    cargarEvaluacionDesdeNube(supabase, user.id)
      .then((res) => {
        if (!activo) return;
        setPeriodoId(res.periodoId);
        if (res.estado) {
          setEstado(res.estado);
          guardarEstadoLocal(res.estado);
          setNubeVaciaConLocal(false);
        } else {
          const localActual = cargarEstadoLocal();
          setNubeVaciaConLocal(tieneDatosLocalesSignificativos(localActual));
        }
        setEstadoNube("guardado");
      })
      .catch((err: unknown) => {
        if (!activo) return;
        setEstadoNube("error");
        setErrorNube(
          err instanceof Error ? err.message : "Error cargando evidencias de la nube."
        );
      });

    return () => {
      activo = false;
    };
  }, [supabase, user]);

  const asegurarPeriodoEnNube = useCallback(
    async (anexo5Actual: EstadoEvaluacionLocal["anexo5"]): Promise<string> => {
      if (!supabase || !user) {
        throw new Error("No hay sesión activa en la nube.");
      }
      if (periodoId) return periodoId;
      const { periodoId: nuevoId } = await guardarAnexo5EnNube(
        supabase,
        user.id,
        anexo5Actual
      );
      setPeriodoId(nuevoId);
      setNubeVaciaConLocal(false);
      return nuevoId;
    },
    [supabase, user, periodoId]
  );

  const persistirEvidenciasEnNube = useCallback(
    async (
      evidenciasActualizadas: EvidenciaAnexo2[],
      anexo5Actual: EstadoEvaluacionLocal["anexo5"]
    ) => {
      if (!supabase || !user) return;
      setEstadoNube("guardando");
      setErrorNube(null);
      try {
        const pid = await asegurarPeriodoEnNube(anexo5Actual);
        const sincronizadas = await sincronizarEvidenciasEnNube(
          supabase,
          user.id,
          pid,
          evidenciasActualizadas
        );
        setEstado((prev) => ({ ...prev, evidencias: sincronizadas }));
        setEstadoNube("guardado");
      } catch (err: unknown) {
        setEstadoNube("error");
        setErrorNube(
          err instanceof Error
            ? err.message
            : "No se pudo sincronizar el Anexo 2 en la nube."
        );
      }
    },
    [supabase, user, asegurarPeriodoEnNube]
  );

  const handleSubirLocal = useCallback(async () => {
    if (!supabase || !user) return;
    setEstadoNube("guardando");
    setErrorNube(null);
    try {
      const { periodoId: pid, evidencias } = await subirEstadoLocalANube(
        supabase,
        user.id,
        estado
      );
      setPeriodoId(pid);
      setEstado((prev) => ({ ...prev, evidencias }));
      setNubeVaciaConLocal(false);
      setEstadoNube("guardado");
    } catch (err: unknown) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error ? err.message : "No se pudieron subir los datos locales."
      );
    }
  }, [supabase, user, estado]);

  const mapaNombresCompetencias = useMemo(() => {
    const mapa: Record<string, string> = {};
    for (const c of COMPETENCIAS_FUNCIONALES_DOCENTE) {
      mapa[c.id] = obtenerNombreOficialAnexo5(c);
    }
    for (const c of COMPETENCIAS_COMPORTAMENTALES) {
      mapa[c.id] = c.nombre;
    }
    return mapa;
  }, []);

  const cobertura = useMemo(
    () => calcularCobertura(estado.anexo5, estado.evidencias),
    [estado.anexo5, estado.evidencias]
  );

  const idsComportamentalesElegidas = useMemo(
    () => new Set(estado.anexo5.comportamentales.map((c) => c.competenciaId)),
    [estado.anexo5.comportamentales]
  );

  function alternarCompetenciaForm(id: string) {
    setCompetenciasSoportadas((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  async function handleAgregarEvidencia(e: React.FormEvent) {
    e.preventDefault();
    if (!nombre.trim()) {
      setErrorForm("Escribe el nombre de la evidencia antes de registrarla.");
      return;
    }
    if (competenciasSoportadas.length === 0) {
      setErrorForm(
        "Selecciona al menos una competencia funcional o comportamental que soporte esta evidencia."
      );
      return;
    }

    if (archivoSeleccionado) {
      const val = validarArchivoEvidencia(archivoSeleccionado);
      if (!val.valido) {
        setErrorForm(val.error ?? "Archivo inválido.");
        return;
      }
    }

    setErrorForm(null);
    setSubiendoForm(true);

    try {
      let archivoMeta: {
        archivoStoragePath: string | null;
        archivoNombreOriginal: string | null;
        archivoMime: string | null;
        archivoSizeBytes: number | null;
      } = {
        archivoStoragePath: null,
        archivoNombreOriginal: null,
        archivoMime: null,
        archivoSizeBytes: null,
      };

      if (archivoSeleccionado && supabase && user) {
        const pid = await asegurarPeriodoEnNube(estado.anexo5);
        const subido = await subirArchivoEvidencia(
          supabase,
          user.id,
          pid,
          archivoSeleccionado
        );
        archivoMeta = {
          archivoStoragePath: subido.path,
          archivoNombreOriginal: subido.nombreOriginal,
          archivoMime: subido.mime,
          archivoSizeBytes: subido.sizeBytes,
        };
      }

      const nueva: EvidenciaAnexo2 = {
        id:
          typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : "ev-" + Date.now(),
        numeroFolio: estado.evidencias.length + 1,
        fechaIncorporacion,
        tipo,
        nombre: nombre.trim(),
        descripcionOEnlace: descripcionOEnlace.trim(),
        competenciasSoportadas,
        firma: firma.trim(),
        observaciones: observaciones.trim(),
        ...archivoMeta,
      };

      const siguientes = renumerarFolios([...estado.evidencias, nueva]);
      setEstado((prev) => ({
        ...prev,
        evidencias: siguientes,
      }));

      if (supabase && user) {
        await persistirEvidenciasEnNube(siguientes, estado.anexo5);
      }

      // Limpiar formulario
      setNombre("");
      setDescripcionOEnlace("");
      setCompetenciasSoportadas([]);
      setObservaciones("");
      setArchivoSeleccionado(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setErrorForm(null);
    } catch (err: unknown) {
      setErrorForm(
        err instanceof Error
          ? err.message
          : "No se pudo registrar la evidencia o subir el archivo."
      );
    } finally {
      setSubiendoForm(false);
    }
  }

  async function handleEliminar(id: string) {
    const objetivo = estado.evidencias.find((ev) => ev.id === id);
    const restantes = renumerarFolios(
      estado.evidencias.filter((ev) => ev.id !== id)
    );
    setEstado((prev) => ({
      ...prev,
      evidencias: restantes,
    }));

    if (supabase && user) {
      if (objetivo?.archivoStoragePath) {
        try {
          await eliminarArchivoEvidencia(supabase, objetivo.archivoStoragePath);
        } catch {
          // Continuar con la eliminación del registro aunque Storage falle
        }
      }
      await persistirEvidenciasEnNube(restantes, estado.anexo5);
    }
  }

  async function handleMover(indice: number, direccion: "arriba" | "abajo") {
    const reordenadas = moverEvidencia(estado.evidencias, indice, direccion);
    setEstado((prev) => ({
      ...prev,
      evidencias: reordenadas,
    }));
    if (supabase && user) {
      await persistirEvidenciasEnNube(reordenadas, estado.anexo5);
    }
  }

  async function handleVerArchivo(ev: EvidenciaAnexo2) {
    if (!supabase || !ev.archivoStoragePath) return;
    setAbriendoArchivoId(ev.id);
    setErrorNube(null);
    try {
      const url = await obtenerUrlFirmadaEvidencia(
        supabase,
        ev.archivoStoragePath,
        3600
      );
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err: unknown) {
      setEstadoNube("error");
      setErrorNube(
        err instanceof Error
          ? err.message
          : "No se pudo abrir el archivo adjunto."
      );
    } finally {
      setAbriendoArchivoId(null);
    }
  }

  const [exportandoFormato, setExportandoFormato] = useState<"word" | "excel" | null>(null);

  async function handleDescargarWord() {
    setExportandoFormato("word");
    try {
      const bytes = await generarDocxAnexo2(estado.anexo5, estado.evidencias);
      descargarBinario(
        bytes,
        `anexo-2-evidencias-${estado.anexo5.datosGenerales.anioEscolar}.docx`,
        DOCX_MIME
      );
    } finally {
      setExportandoFormato(null);
    }
  }

  async function handleDescargarExcel() {
    setExportandoFormato("excel");
    try {
      const bytes = await generarXlsxAnexo2(estado.anexo5, estado.evidencias);
      descargarBinario(
        bytes,
        `anexo-2-evidencias-${estado.anexo5.datosGenerales.anioEscolar}.xlsx`,
        XLSX_MIME
      );
    } finally {
      setExportandoFormato(null);
    }
  }

  function handleDescargarCSV() {
    const csv = exportarAnexo2CSV(estado.evidencias, mapaNombresCompetencias);
    descargarArchivo(
      csv,
      `anexo-2-evidencias-${estado.anexo5.datosGenerales.anioEscolar}.csv`,
      "text/csv;charset=utf-8"
    );
  }

  const { datosGenerales } = estado.anexo5;

  return (
    <div className="space-y-6">
      <CloudSyncBanner
        userEmail={user?.email ?? null}
        estadoNube={estadoNube}
        mensajeError={errorNube}
        mostrarSubirLocal={nubeVaciaConLocal}
        onGuardarAhora={() =>
          persistirEvidenciasEnNube(estado.evidencias, estado.anexo5)
        }
        onSubirLocal={handleSubirLocal}
      />

      {/* Encabezado y acciones */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Anexo 2 · Carpeta y Tabla Resumen de Evidencias
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Registra evidencias documentales (D) y testimoniales (T) durante el año con foliado consecutivo automático.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>
          <button
            type="button"
            disabled={exportandoFormato !== null}
            onClick={handleDescargarWord}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
          >
            <FileText className="h-3.5 w-3.5" />
            {exportandoFormato === "word" ? "Generando..." : "Word (.docx)"}
          </button>
          <button
            type="button"
            disabled={exportandoFormato !== null}
            onClick={handleDescargarExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {exportandoFormato === "excel" ? "Generando..." : "Excel (.xlsx)"}
          </button>
          <button
            type="button"
            onClick={handleDescargarCSV}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Panel de cobertura Anexo 5 <-> Anexo 2 */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Competencias con soporte vinculado (Anexo 5 ↔ Anexo 2)
            </h2>
            <p className="text-xs text-slate-500">
              {cobertura.funcionalesCubiertas} de {cobertura.totalFuncionales}{" "}
              contribuciones funcionales y {cobertura.comportamentalesCubiertas}{" "}
              de {cobertura.totalComportamentales} comportamentales elegidas tienen al menos un soporte vinculado.
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-800">
            {cobertura.porcentajeTotal} % con al menos un soporte vinculado
          </span>
        </div>

        <p className="mt-2 text-xs text-slate-600">
          {NOTA_SOPORTES_VINCULADOS}
        </p>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${cobertura.porcentajeTotal}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {cobertura.detalles.map((det) => (
            <span
              key={det.competenciaId}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
                det.cubierta
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              {det.cubierta && <CheckCircle2 className="h-3.5 w-3.5" />}
              {det.nombre}
              {det.cubierta ? ` (Folio ${det.folios.join(", ")})` : " (0)"}
            </span>
          ))}
        </div>
      </section>

      {/* Formulario de registro de evidencia */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <FolderPlus className="h-4 w-4 text-blue-700" />
          Registrar nueva evidencia (se asignará Folio #{estado.evidencias.length + 1})
        </h2>

        <form onSubmit={handleAgregarEvidencia} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="a2-fecha-de-incorporacion"
                className="block text-xs font-medium text-slate-600"
              >
                Fecha de incorporación *
              </label>
              <input
                id="a2-fecha-de-incorporacion"
                type="date"
                required
                value={fechaIncorporacion}
                onChange={(e) => setFechaIncorporacion(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label
                htmlFor="a2-tipo-de-evidencia"
                className="block text-xs font-medium text-slate-600"
              >
                Tipo de evidencia *
              </label>
              <select
                id="a2-tipo-de-evidencia"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as TipoEvidencia)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="D">D — Documental (actas, planes, informes, guías)</option>
                <option value="T">T — Testimonial (encuestas, observaciones, entrevistas)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="a2-nombre-de-la-evidencia"
                className="block text-xs font-medium text-slate-600"
              >
                Nombre de la evidencia *
              </label>
              <input
                id="a2-nombre-de-la-evidencia"
                type="text"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Plan anual de trabajo del área de Tecnología e Informática"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="a2-descripcion-o-enlace-de-referencia-drive"
                className="block text-xs font-medium text-slate-600"
              >
                Descripción o enlace de referencia (Drive / archivo)
              </label>
              <input
                id="a2-descripcion-o-enlace-de-referencia-drive"
                type="text"
                value={descripcionOEnlace}
                onChange={(e) => setDescripcionOEnlace(e.target.value)}
                placeholder="Opcional: URL de Google Drive o ubicación física en carpeta"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label
                htmlFor="a2-firma-quien-consigna-valora"
                className="block text-xs font-medium text-slate-600"
              >
                Firma (quien consigna / valora)
              </label>
              <input
                id="a2-firma-quien-consigna-valora"
                type="text"
                value={firma}
                onChange={(e) => setFirma(e.target.value)}
                placeholder="Nombre o iniciales"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>

            <div>
              <label
                htmlFor="a2-observaciones"
                className="block text-xs font-medium text-slate-600"
              >
                Observaciones
              </label>
              <input
                id="a2-observaciones"
                type="text"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Nota breve (opcional)"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>

          {/* Archivo adjunto privado en la nube (hasta 20 MB) */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            {user ? (
              <label
                htmlFor="a2-archivo-soporte"
                className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              >
                <Paperclip className="h-3.5 w-3.5 text-blue-700" />
                Archivo de soporte (PDF, imagen, Office o video corto · máx. 20 MB)
              </label>
            ) : (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Paperclip className="h-3.5 w-3.5 text-blue-700" />
                Archivo de soporte (PDF, imagen, Office o video corto · máx. 20 MB)
              </p>
            )}
            {user ? (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <input
                  id="a2-archivo-soporte"
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mov,.webm"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null;
                    if (file) {
                      const val = validarArchivoEvidencia(file);
                      if (!val.valido) {
                        setErrorForm(val.error ?? "Archivo inválido.");
                        setArchivoSeleccionado(null);
                        e.target.value = "";
                        return;
                      }
                      setErrorForm(null);
                    }
                    setArchivoSeleccionado(file);
                  }}
                  className="block text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                />
                {archivoSeleccionado && (
                  <span className="text-xs text-slate-600">
                    {archivoSeleccionado.name} (
                    {formatearTamanoArchivo(archivoSeleccionado.size)})
                  </span>
                )}
              </div>
            ) : (
              <p className="mt-1 text-xs text-slate-500">
                Para adjuntar archivos reales en tu carpeta privada (hasta 20 MB),{" "}
                <Link
                  href="/cuenta"
                  className="font-semibold text-blue-700 hover:underline"
                >
                  inicia sesión en Cuenta / Nube
                </Link>
                . Sin sesión puedes seguir usando el campo de enlace o referencia local.
              </p>
            )}
          </div>

          {/* Selección múltiple de competencias */}
          <div>
            <p className="text-xs font-semibold text-slate-700">
              Competencias que soporta esta evidencia * (puedes marcar varias)
            </p>
            <div className="mt-2 grid gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
                  Funcionales docentes (8)
                </p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {COMPETENCIAS_FUNCIONALES_DOCENTE.map((c) => (
                    <label
                      key={c.id}
                      htmlFor={`a2-soporta-${c.id}`}
                      className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                    >
                      <input
                        id={`a2-soporta-${c.id}`}
                        type="checkbox"
                        checked={competenciasSoportadas.includes(c.id)}
                        onChange={() => alternarCompetenciaForm(c.id)}
                        className="h-3.5 w-3.5 rounded border-slate-300 text-blue-700"
                      />
                      <span>{obtenerNombreOficialAnexo5(c)}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-purple-800">
                  Comportamentales (7)
                </p>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {COMPETENCIAS_COMPORTAMENTALES.map((c) => {
                    const concertada = idsComportamentalesElegidas.has(c.id);
                    return (
                      <label
                        key={c.id}
                        htmlFor={`a2-soporta-${c.id}`}
                        className="flex cursor-pointer items-center gap-2 text-xs text-slate-700"
                      >
                        <input
                          id={`a2-soporta-${c.id}`}
                          type="checkbox"
                          checked={competenciasSoportadas.includes(c.id)}
                          onChange={() => alternarCompetenciaForm(c.id)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-purple-700"
                        />
                        <span>
                          {c.nombre}
                          {concertada && (
                            <span className="ml-1 font-semibold text-purple-700">
                              ★
                            </span>
                          )}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {errorForm && (
            <p className="text-xs font-medium text-red-600">{errorForm}</p>
          )}

          <button
            type="submit"
            disabled={subiendoForm}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-800 disabled:opacity-60"
          >
            <FolderPlus className="h-4 w-4" />
            {subiendoForm
              ? "Subiendo archivo y guardando..."
              : "Agregar a la Tabla Resumen (Anexo 2)"}
          </button>
        </form>
      </section>

      {/* Tabla oficial Anexo 2 (lista para imprimir / guardar PDF) */}
      <section className="print-container rounded-xl border border-slate-300 bg-white p-6 shadow-xs">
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
            Anexo 2. Tabla Resumen de Evidencias
          </h2>
        </div>

        {/* Cabecera de datos generales */}
        <div className="mt-3 grid grid-cols-1 gap-2 border border-slate-400 p-3 text-xs sm:grid-cols-3">
          <div className="sm:col-span-2">
            <strong>Establecimiento Educativo:</strong>{" "}
            {datosGenerales.establecimientoEducativo || "—"}
          </div>
          <div>
            <strong>Código DANE:</strong> {datosGenerales.codigoDane || "—"}
          </div>
          <div className="sm:col-span-2">
            <strong>Nombre del evaluado:</strong>{" "}
            {datosGenerales.nombreEvaluado || "—"}
          </div>
          <div>
            <strong>CC:</strong> {datosGenerales.cedulaEvaluado || "—"}
          </div>
          <div className="sm:col-span-2">
            <strong>Nombre del evaluador:</strong>{" "}
            {datosGenerales.nombreEvaluador || "—"}
          </div>
          <div>
            <strong>CC:</strong> {datosGenerales.cedulaEvaluador || "—"}
          </div>
        </div>

        {/* Tabla principal */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse border border-slate-400 text-xs">
            <thead>
              <tr className="bg-slate-100 text-left text-slate-900">
                <th className="w-14 border border-slate-400 px-2 py-2 text-center">
                  No. Folio
                </th>
                <th className="w-28 border border-slate-400 px-2 py-2">
                  Fecha incorporación (dd/mm/aaaa)
                </th>
                <th className="w-24 border border-slate-400 px-2 py-2 text-center">
                  Tipo de evidencia (D / T)
                </th>
                <th className="border border-slate-400 px-2 py-2">
                  Nombre de la evidencia
                </th>
                <th className="border border-slate-400 px-2 py-2">
                  Competencias que soporta
                </th>
                <th className="w-28 border border-slate-400 px-2 py-2">
                  Firma
                </th>
                <th className="no-print w-24 border border-slate-400 px-2 py-2 text-center">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {estado.evidencias.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="border border-slate-400 px-4 py-8 text-center text-slate-500"
                  >
                    Aún no has registrado evidencias. Usa el formulario superior para añadir el Folio #1.
                  </td>
                </tr>
              ) : (
                estado.evidencias.map((ev, index) => (
                  <tr key={ev.id}>
                    <td className="border border-slate-400 px-2 py-2 text-center font-bold">
                      {ev.numeroFolio}
                    </td>
                    <td className="border border-slate-400 px-2 py-2">
                      {formatearFechaMEN(ev.fechaIncorporacion)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 text-center font-semibold">
                      {ev.tipo}
                    </td>
                    <td className="border border-slate-400 px-2 py-2">
                      <p className="font-medium text-slate-900">{ev.nombre}</p>
                      {ev.descripcionOEnlace && (
                        <p className="mt-0.5 text-[11px] text-slate-500 break-all">
                          {ev.descripcionOEnlace}
                        </p>
                      )}
                      {ev.archivoStoragePath && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-medium text-blue-800">
                            <Paperclip className="h-3 w-3" />
                            {ev.archivoNombreOriginal ?? "Archivo adjunto"}
                            {ev.archivoSizeBytes
                              ? " (" + formatearTamanoArchivo(ev.archivoSizeBytes) + ")"
                              : ""}
                          </span>
                          {user && (
                            <button
                              type="button"
                              disabled={abriendoArchivoId === ev.id}
                              onClick={() => handleVerArchivo(ev)}
                              className="no-print inline-flex items-center gap-1 rounded border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-60"
                            >
                              <ExternalLink className="h-3 w-3" />
                              {abriendoArchivoId === ev.id
                                ? "Abriendo..."
                                : "Ver archivo"}
                            </button>
                          )}
                        </div>
                      )}
                      {ev.observaciones && (
                        <p className="mt-0.5 text-[11px] italic text-slate-500">
                          Obs: {ev.observaciones}
                        </p>
                      )}
                    </td>
                    <td className="border border-slate-400 px-2 py-2">
                      {ev.competenciasSoportadas
                        .map((id) => mapaNombresCompetencias[id] ?? id)
                        .join(", ")}
                    </td>
                    <td className="border border-slate-400 px-2 py-2">
                      {ev.firma || "—"}
                    </td>
                    <td className="no-print border border-slate-400 px-1.5 py-2">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMover(index, "arriba")}
                          disabled={index === 0}
                          className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          title="Subir folio"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMover(index, "abajo")}
                          disabled={index === estado.evidencias.length - 1}
                          className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                          title="Bajar folio"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminar(ev.id)}
                          className="rounded p-1 text-red-600 hover:bg-red-50"
                          title="Eliminar evidencia y renumerar folios"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
