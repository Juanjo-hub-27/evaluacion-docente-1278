import type {
  AreaGestionDocente,
  DetalleCalificacionCompetencia,
  EscalaValoracion,
  EstadoAnexo5,
  PonderacionAreasDocente,
  ResultadoValoracionAnual,
  ValoracionFinal,
} from "@/lib/types";

/** Cantidad oficial de competencias funcionales por área de gestión (Docente — Guía 31 MEN) */
export const COMPETENCIAS_POR_AREA_DOCENTE: Record<AreaGestionDocente, number> = {
  Académica: 4,
  Administrativa: 2,
  Comunitaria: 2,
};

/** Peso fijo de cada una de las 3 competencias comportamentales seleccionadas (3 × 10 % = 30 %) */
export const PESO_COMPORTAMENTAL_INDIVIDUAL = 10;

export function crearValoracionInicial(): ValoracionFinal {
  return {
    calificaciones: {},
    observacionesEvaluador: "",
    fechaNotificacion: "",
  };
}

export function redondear2(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

/**
 * Normaliza una calificación individual al rango oficial 1–100 (o null si está vacía).
 */
export function normalizarCalificacion(
  valor: number | string | null | undefined
): number | null {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }
  const numero =
    typeof valor === "number" ? valor : Number(String(valor).replace(",", "."));
  if (!Number.isFinite(numero)) {
    return null;
  }
  if (numero < 1) return 1;
  if (numero > 100) return 100;
  return redondear2(numero);
}

/**
 * Peso porcentual de cada competencia funcional dentro del 70 % total:
 * porcentaje del área dividido en partes iguales entre las competencias del área.
 */
export function calcularPesoCompetenciaFuncional(
  area: AreaGestionDocente,
  ponderaciones: PonderacionAreasDocente
): number {
  const porcentajeArea = Number(ponderaciones[area]) || 0;
  const cantidad = COMPETENCIAS_POR_AREA_DOCENTE[area] || 1;
  return porcentajeArea / cantidad;
}

/**
 * Escala oficial Decreto Ley 1278 de 2002 / Guía 31 MEN:
 * - Sobresaliente: 90 a 100
 * - Satisfactorio: 60 a 89,99
 * - No satisfactorio: 1 a 59,99
 */
export function determinarEscalaValoracion(
  puntajeTotal: number,
  hayCalificaciones: boolean = true
): EscalaValoracion | null {
  if (!hayCalificaciones || !Number.isFinite(puntajeTotal) || puntajeTotal <= 0) {
    return null;
  }
  if (puntajeTotal >= 90) {
    return "Sobresaliente";
  }
  if (puntajeTotal >= 60) {
    return "Satisfactorio";
  }
  return "No satisfactorio";
}

/**
 * Calcula la calificación única anual (Directiva Ministerial 26 de 2010):
 * - 70 % competencias funcionales (8 competencias distribuidas en 3 áreas)
 * - 30 % competencias comportamentales (3 elegidas × 10 % cada una)
 */
export function calcularValoracionAnual(
  anexo5: EstadoAnexo5,
  valoracion?: ValoracionFinal | null
): ResultadoValoracionAnual {
  const mapaCalificaciones = valoracion?.calificaciones ?? {};

  let sumaFuncionalRaw = 0;
  let funcionalesCalificadas = 0;

  const detallesFuncionales: DetalleCalificacionCompetencia[] =
    anexo5.contribuciones.map((contrib) => {
      const peso = calcularPesoCompetenciaFuncional(
        contrib.area,
        anexo5.ponderaciones
      );
      const calificacion = normalizarCalificacion(
        mapaCalificaciones[contrib.competenciaId]
      );
      const aporteRaw = calificacion !== null ? (calificacion * peso) / 100 : 0;
      if (calificacion !== null) {
        funcionalesCalificadas += 1;
      }
      sumaFuncionalRaw += aporteRaw;

      return {
        competenciaId: contrib.competenciaId,
        nombre: contrib.competenciaNombre,
        tipo: "funcional",
        area: contrib.area,
        pesoPorcentual: redondear2(peso),
        calificacion,
        aportePonderado: redondear2(aporteRaw),
      };
    });

  let sumaComportamentalesRaw = 0;
  let comportamentalesCalificadas = 0;

  const comportamentalesElegidas = anexo5.comportamentales.slice(0, 3);
  const detallesComportamentales: DetalleCalificacionCompetencia[] =
    comportamentalesElegidas.map((comp) => {
      const calificacion = normalizarCalificacion(
        mapaCalificaciones[comp.competenciaId]
      );
      const aporteRaw =
        calificacion !== null
          ? (calificacion * PESO_COMPORTAMENTAL_INDIVIDUAL) / 100
          : 0;
      if (calificacion !== null) {
        comportamentalesCalificadas += 1;
        sumaComportamentalesRaw += calificacion;
      }

      return {
        competenciaId: comp.competenciaId,
        nombre: comp.competenciaNombre,
        tipo: "comportamental",
        pesoPorcentual: PESO_COMPORTAMENTAL_INDIVIDUAL,
        calificacion,
        aportePonderado: redondear2(aporteRaw),
      };
    });

  const puntajeFuncional = redondear2(
    Math.min(70, Math.max(0, sumaFuncionalRaw))
  );
  const puntajeComportamental = redondear2(
    Math.min(30, Math.max(0, (sumaComportamentalesRaw / 3) * 0.3))
  );
  const puntajeTotal = redondear2(puntajeFuncional + puntajeComportamental);

  const hayCalificaciones =
    funcionalesCalificadas > 0 || comportamentalesCalificadas > 0;
  const escala = determinarEscalaValoracion(puntajeTotal, hayCalificaciones);

  return {
    puntajeFuncional,
    puntajeComportamental,
    puntajeTotal,
    escala,
    funcionalesCalificadas,
    totalFuncionales: anexo5.contribuciones.length,
    comportamentalesCalificadas,
    totalComportamentales: 3,
    completa:
      funcionalesCalificadas === anexo5.contribuciones.length &&
      comportamentalesCalificadas === 3,
    detallesFuncionales,
    detallesComportamentales,
  };
}
