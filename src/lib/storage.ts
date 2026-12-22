import {
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type {
  AreaGestionDocente,
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
} from "@/lib/types";
import { renumerarFolios } from "@/lib/validaciones";

export const STORAGE_KEY = "decreto-1278-evaluacion-v1";

export function crearAnexo5Inicial(): EstadoAnexo5 {
  const hoy = new Date().toISOString().slice(0, 10);
  const anioActual = new Date().getFullYear();

  return {
    datosGenerales: {
      establecimientoEducativo: "",
      codigoDane: "",
      nombreEvaluado: "",
      cedulaEvaluado: "",
      nombreEvaluador: "",
      cedulaEvaluador: "",
      ciudad: "",
      fechaConcertacion: hoy,
      anioEscolar: anioActual,
    },
    ponderaciones: {
      Académica: 40,
      Administrativa: 15,
      Comunitaria: 15,
    },
    contribuciones: COMPETENCIAS_FUNCIONALES_DOCENTE.map((comp) => ({
      competenciaId: comp.id,
      area: comp.area as AreaGestionDocente,
      competenciaNombre: obtenerNombreOficialAnexo5(comp),
      contribucion: "",
      criterios: "",
      evidenciasPrevistas: "",
      evidenciasSegundaValoracion: "",
    })),
    comportamentales: [],
    plantilla: "men-vigente-1-col",
    actualizadoEn: new Date().toISOString(),
  };
}

export function crearEstadoInicial(): EstadoEvaluacionLocal {
  return {
    version: 1,
    anexo5: crearAnexo5Inicial(),
    evidencias: [],
  };
}

export function cargarEstadoLocal(): EstadoEvaluacionLocal {
  if (typeof window === "undefined") {
    return crearEstadoInicial();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return crearEstadoInicial();
    const parsed = JSON.parse(raw) as Partial<EstadoEvaluacionLocal>;
    if (!parsed || !parsed.anexo5) return crearEstadoInicial();

    const base = crearEstadoInicial();
    return {
      version: 1,
      anexo5: {
        ...base.anexo5,
        ...parsed.anexo5,
        datosGenerales: {
          ...base.anexo5.datosGenerales,
          ...(parsed.anexo5.datosGenerales ?? {}),
        },
        ponderaciones: {
          ...base.anexo5.ponderaciones,
          ...(parsed.anexo5.ponderaciones ?? {}),
        },
        contribuciones:
          Array.isArray(parsed.anexo5.contribuciones) &&
          parsed.anexo5.contribuciones.length === 8
            ? parsed.anexo5.contribuciones
            : base.anexo5.contribuciones,
        comportamentales: Array.isArray(parsed.anexo5.comportamentales)
          ? parsed.anexo5.comportamentales
          : [],
      },
      evidencias: Array.isArray(parsed.evidencias)
        ? renumerarFolios(parsed.evidencias as EvidenciaAnexo2[])
        : [],
    };
  } catch {
    return crearEstadoInicial();
  }
}

export function guardarEstadoLocal(estado: EstadoEvaluacionLocal): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...estado,
        anexo5: {
          ...estado.anexo5,
          actualizadoEn: new Date().toISOString(),
        },
      })
    );
  } catch {
    // Ignorar errores de cuota de almacenamiento
  }
}

export function limpiarEstadoLocal(): EstadoEvaluacionLocal {
  const inicial = crearEstadoInicial();
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  return inicial;
}

export function descargarArchivo(
  contenido: string,
  nombreArchivo: string,
  tipoMime: string
): void {
  if (typeof window === "undefined") return;
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  URL.revokeObjectURL(url);
}
