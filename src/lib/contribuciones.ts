import type { ContribucionConcertada } from "@/lib/types";

/** Campos obligatorios de una contribución funcional del Anexo 5. */
export type CampoContribucion = "contribucion" | "criterios" | "evidenciasPrevistas";

export type EstadoContribucion = "completa" | "incompleta" | "sin_iniciar";

export const ETIQUETAS_CAMPOS_CONTRIBUCION: Record<CampoContribucion, string> = {
  contribucion: "contribución individual",
  criterios: "criterios",
  evidenciasPrevistas: "evidencias previstas",
};

const CAMPOS_OBLIGATORIOS: CampoContribucion[] = [
  "contribucion",
  "criterios",
  "evidenciasPrevistas",
];

export interface EvaluacionContribucion {
  estado: EstadoContribucion;
  completa: boolean;
  /** Campos obligatorios vacíos (tras quitar espacios) en el orden oficial. */
  faltantes: CampoContribucion[];
  /** Texto corto para mostrar como insignia, p. ej. "Incompleta: falta criterios / evidencias previstas". */
  etiqueta: string;
}

function estaVacio(valor: unknown): boolean {
  return typeof valor !== "string" || valor.trim().length === 0;
}

/**
 * Determina si una contribución funcional está completa, incompleta o sin iniciar.
 *
 * Solo es **completa** cuando los tres campos obligatorios tienen texto tras `.trim()`:
 * contribución individual, criterios de evaluación y evidencias previstas.
 * Si tiene al menos un campo diligenciado pero le falta otro, es **incompleta**
 * (borrador). Si los tres están vacíos, está **sin iniciar**.
 */
export function evaluarContribucion(
  contribucion: Pick<
    ContribucionConcertada,
    "contribucion" | "criterios" | "evidenciasPrevistas"
  >
): EvaluacionContribucion {
  const faltantes = CAMPOS_OBLIGATORIOS.filter((campo) =>
    estaVacio(contribucion[campo])
  );

  if (faltantes.length === 0) {
    return { estado: "completa", completa: true, faltantes, etiqueta: "Completa" };
  }

  if (faltantes.length === CAMPOS_OBLIGATORIOS.length) {
    return {
      estado: "sin_iniciar",
      completa: false,
      faltantes,
      etiqueta: "Sin iniciar",
    };
  }

  const nombres = faltantes.map((campo) => ETIQUETAS_CAMPOS_CONTRIBUCION[campo]);
  return {
    estado: "incompleta",
    completa: false,
    faltantes,
    etiqueta: `Incompleta: falta ${nombres.join(" / ")}`,
  };
}

export interface ResumenContribuciones {
  completas: number;
  incompletas: number;
  sinIniciar: number;
  total: number;
}

/** Cuenta contribuciones completas, incompletas (borrador) y sin iniciar. */
export function resumirContribuciones(
  contribuciones: Array<
    Pick<ContribucionConcertada, "contribucion" | "criterios" | "evidenciasPrevistas">
  >
): ResumenContribuciones {
  const resumen: ResumenContribuciones = {
    completas: 0,
    incompletas: 0,
    sinIniciar: 0,
    total: contribuciones.length,
  };
  for (const c of contribuciones) {
    const ev = evaluarContribucion(c);
    if (ev.estado === "completa") resumen.completas += 1;
    else if (ev.estado === "incompleta") resumen.incompletas += 1;
    else resumen.sinIniciar += 1;
  }
  return resumen;
}

/**
 * Nota honesta sobre el indicador de "cobertura" (competencias con soporte vinculado).
 */
export const NOTA_SOPORTES_VINCULADOS =
  "Indica cuántas competencias tienen al menos una evidencia vinculada en el Anexo 2. No significa que los soportes sean suficientes ni que el evaluador los haya revisado o aprobado.";
