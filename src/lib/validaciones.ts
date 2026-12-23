import {
  ETIQUETAS_CAMPOS_CONTRIBUCION,
  evaluarContribucion,
} from "@/lib/contribuciones";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type {
  DetalleCoberturaCompetencia,
  EstadoAnexo5,
  EvidenciaAnexo2,
  PonderacionAreasDocente,
  ResultadoValidacionAnexo5,
  ResultadoValidacionPonderacion,
  ResumenCobertura,
} from "@/lib/types";

export const TOTAL_PONDERACION_FUNCIONAL = 70;
export const TOTAL_CONTRIBUCIONES_DOCENTE = 8;
export const TOTAL_COMPORTAMENTALES_SELECCIONADAS = 3;

const IDS_FUNCIONALES_DOCENTE = new Set(
  COMPETENCIAS_FUNCIONALES_DOCENTE.map((c) => c.id)
);
const IDS_COMPORTAMENTALES = new Set(
  COMPETENCIAS_COMPORTAMENTALES.map((c) => c.id)
);

/**
 * Valida que las ponderaciones de las 3 áreas de gestión docente
 * (Académica, Administrativa, Comunitaria) sean no negativas y sumen exactamente 70 %.
 */
export function validarPonderacionAreas(
  ponderaciones: PonderacionAreasDocente
): ResultadoValidacionPonderacion {
  const errores: string[] = [];
  const valores = [
    { area: "Académica", valor: ponderaciones.Académica },
    { area: "Administrativa", valor: ponderaciones.Administrativa },
    { area: "Comunitaria", valor: ponderaciones.Comunitaria },
  ];

  for (const item of valores) {
    if (!Number.isFinite(item.valor) || item.valor < 0) {
      errores.push(
        `La ponderación del área ${item.area} debe ser un número mayor o igual a 0.`
      );
    }
    if (item.valor > TOTAL_PONDERACION_FUNCIONAL) {
      errores.push(
        `La ponderación del área ${item.area} no puede superar el ${TOTAL_PONDERACION_FUNCIONAL} %.`
      );
    }
  }

  const suma = Number(
    (
      (Number.isFinite(ponderaciones.Académica) ? ponderaciones.Académica : 0) +
      (Number.isFinite(ponderaciones.Administrativa)
        ? ponderaciones.Administrativa
        : 0) +
      (Number.isFinite(ponderaciones.Comunitaria)
        ? ponderaciones.Comunitaria
        : 0)
    ).toFixed(2)
  );

  const diferencia = Number((TOTAL_PONDERACION_FUNCIONAL - suma).toFixed(2));

  if (suma !== TOTAL_PONDERACION_FUNCIONAL) {
    errores.push(
      `La suma de las áreas de gestión debe ser exactamente ${TOTAL_PONDERACION_FUNCIONAL} % (actualmente suma ${suma} %).${
        diferencia > 0
          ? ` Faltan ${diferencia} puntos porcentuales.`
          : ` Sobran ${Math.abs(diferencia)} puntos porcentuales.`
      }`
    );
  }

  return {
    valida: errores.length === 0,
    suma,
    diferencia,
    errores,
  };
}

/**
 * Valida las reglas normativas del Anexo 5 para un docente (Decreto 1278 / Guía 31):
 * - Suma de áreas = 70 %
 * - Exactamente 8 contribuciones funcionales (una por cada competencia funcional docente)
 * - Exactamente 3 competencias comportamentales seleccionadas de las 7 oficiales
 */
export function validarAnexo5(anexo5: EstadoAnexo5): ResultadoValidacionAnexo5 {
  const errores: string[] = [];
  const advertencias: string[] = [];

  const ponderacion = validarPonderacionAreas(anexo5.ponderaciones);
  if (!ponderacion.valida) {
    errores.push(...ponderacion.errores);
  }

  // Validar contribuciones funcionales (8 exactas, únicas, oficiales)
  const idsVistos = new Set<string>();
  let contribucionesCompletas = 0;
  let contribucionesIncompletas = 0;
  let contribucionesSinIniciar = 0;

  if (anexo5.contribuciones.length !== TOTAL_CONTRIBUCIONES_DOCENTE) {
    errores.push(
      `El Anexo 5 de docente debe tener exactamente ${TOTAL_CONTRIBUCIONES_DOCENTE} contribuciones funcionales (tiene ${anexo5.contribuciones.length}).`
    );
  }

  for (const c of anexo5.contribuciones) {
    if (!IDS_FUNCIONALES_DOCENTE.has(c.competenciaId)) {
      errores.push(
        `La competencia funcional "${c.competenciaId}" no pertenece al catálogo oficial de docentes.`
      );
      continue;
    }
    if (idsVistos.has(c.competenciaId)) {
      errores.push(
        `La competencia funcional "${c.competenciaNombre}" está duplicada.`
      );
      continue;
    }
    idsVistos.add(c.competenciaId);

    // Una contribución solo cuenta como completa si tiene los 3 campos
    // obligatorios: contribución individual, criterios y evidencias previstas.
    const evaluacion = evaluarContribucion(c);

    if (evaluacion.completa) {
      contribucionesCompletas += 1;
    } else if (evaluacion.estado === "incompleta") {
      contribucionesIncompletas += 1;
      const faltan = evaluacion.faltantes.map(
        (campo) => ETIQUETAS_CAMPOS_CONTRIBUCION[campo]
      );
      errores.push(
        `La contribución de "${c.competenciaNombre}" está incompleta (borrador): falta ${faltan.join(" / ")}.`
      );
    } else {
      contribucionesSinIniciar += 1;
      errores.push(
        `Falta redactar la contribución individual para "${c.competenciaNombre}".`
      );
    }
  }

  // Verificar que estén presentes las 8 competencias oficiales
  for (const comp of COMPETENCIAS_FUNCIONALES_DOCENTE) {
    if (!idsVistos.has(comp.id)) {
      errores.push(
        `Falta la competencia funcional obligatoria "${obtenerNombreOficialAnexo5(comp)}".`
      );
    }
  }

  // Validar exactamente 3 competencias comportamentales distintas
  const compIdsVistos = new Set<string>();
  for (const comp of anexo5.comportamentales) {
    if (!IDS_COMPORTAMENTALES.has(comp.competenciaId)) {
      errores.push(
        `La competencia comportamental "${comp.competenciaId}" no pertenece al catálogo oficial.`
      );
      continue;
    }
    if (compIdsVistos.has(comp.competenciaId)) {
      errores.push(
        `La competencia comportamental "${comp.competenciaNombre}" está repetida.`
      );
      continue;
    }
    compIdsVistos.add(comp.competenciaId);

    if (comp.evidenciasPrevistas.trim().length === 0) {
      advertencias.push(
        `Faltan evidencias previstas para la competencia comportamental "${comp.competenciaNombre}".`
      );
    }
  }

  if (compIdsVistos.size !== TOTAL_COMPORTAMENTALES_SELECCIONADAS) {
    errores.push(
      `Debes seleccionar exactamente ${TOTAL_COMPORTAMENTALES_SELECCIONADAS} competencias comportamentales (actualmente hay ${compIdsVistos.size}).`
    );
  }

  return {
    valido: errores.length === 0,
    ponderacion,
    contribucionesCompletas,
    contribucionesIncompletas,
    contribucionesSinIniciar,
    totalContribucionesRequeridas: TOTAL_CONTRIBUCIONES_DOCENTE,
    comportamentalesSeleccionadas: compIdsVistos.size,
    totalComportamentalesRequeridas: TOTAL_COMPORTAMENTALES_SELECCIONADAS,
    errores,
    advertencias,
  };
}

/**
 * Renumera los folios de las evidencias del Anexo 2 de forma consecutiva (1, 2, 3...)
 * sin huecos ni duplicados, conservando el orden actual de la lista.
 */
export function renumerarFolios(
  evidencias: EvidenciaAnexo2[]
): EvidenciaAnexo2[] {
  return evidencias.map((ev, index) => ({
    ...ev,
    numeroFolio: index + 1,
  }));
}

/**
 * Valida que los números de folio sean consecutivos empezando en 1 (1, 2, ..., n) sin huecos.
 */
export function validarFoliosConsecutivos(
  evidencias: EvidenciaAnexo2[]
): { validos: boolean; errores: string[] } {
  const errores: string[] = [];
  for (let i = 0; i < evidencias.length; i++) {
    const esperado = i + 1;
    if (evidencias[i].numeroFolio !== esperado) {
      errores.push(
        `El elemento en posición ${esperado} tiene folio ${evidencias[i].numeroFolio} en lugar de ${esperado}.`
      );
    }
  }
  return { validos: errores.length === 0, errores };
}

/**
 * Reordena una evidencia moviéndola una posición arriba o abajo y renumera folios consecutivos.
 */
export function moverEvidencia(
  evidencias: EvidenciaAnexo2[],
  indice: number,
  direccion: "arriba" | "abajo"
): EvidenciaAnexo2[] {
  const destino = direccion === "arriba" ? indice - 1 : indice + 1;
  if (
    indice < 0 ||
    indice >= evidencias.length ||
    destino < 0 ||
    destino >= evidencias.length
  ) {
    return renumerarFolios(evidencias);
  }
  const copia = [...evidencias];
  const [movida] = copia.splice(indice, 1);
  copia.splice(destino, 0, movida);
  return renumerarFolios(copia);
}

/**
 * Calcula la cobertura de evidencias cruzando el Anexo 5 con el Anexo 2:
 * cuántas de las 8 contribuciones funcionales y de las 3 comportamentales elegidas
 * tienen al menos una evidencia registrada en el Anexo 2.
 */
export function calcularCobertura(
  anexo5: EstadoAnexo5,
  evidencias: EvidenciaAnexo2[]
): ResumenCobertura {
  const detalles: DetalleCoberturaCompetencia[] = [];

  for (const contrib of anexo5.contribuciones) {
    const relacionadas = evidencias.filter((ev) =>
      ev.competenciasSoportadas.includes(contrib.competenciaId)
    );
    detalles.push({
      competenciaId: contrib.competenciaId,
      nombre: contrib.competenciaNombre,
      tipo: "funcional",
      area: contrib.area,
      cantidadEvidencias: relacionadas.length,
      folios: relacionadas.map((r) => r.numeroFolio),
      cubierta: relacionadas.length > 0,
    });
  }

  for (const comp of anexo5.comportamentales) {
    const relacionadas = evidencias.filter((ev) =>
      ev.competenciasSoportadas.includes(comp.competenciaId)
    );
    detalles.push({
      competenciaId: comp.competenciaId,
      nombre: comp.competenciaNombre,
      tipo: "comportamental",
      cantidadEvidencias: relacionadas.length,
      folios: relacionadas.map((r) => r.numeroFolio),
      cubierta: relacionadas.length > 0,
    });
  }

  const funcionalesCubiertas = detalles.filter(
    (d) => d.tipo === "funcional" && d.cubierta
  ).length;
  const comportamentalesCubiertas = detalles.filter(
    (d) => d.tipo === "comportamental" && d.cubierta
  ).length;

  const totalFuncionales = anexo5.contribuciones.length;
  const totalComportamentales = anexo5.comportamentales.length;
  const denominador = totalFuncionales + totalComportamentales;
  const porcentajeTotal =
    denominador === 0
      ? 0
      : Math.round(
          ((funcionalesCubiertas + comportamentalesCubiertas) / denominador) *
            100
        );

  return {
    funcionalesCubiertas,
    totalFuncionales,
    comportamentalesCubiertas,
    totalComportamentales,
    porcentajeTotal,
    detalles,
  };
}

/**
 * Formatea una fecha ISO (YYYY-MM-DD) al formato oficial dd/mm/aaaa de los Anexos del MEN.
 */
export function formatearFechaMEN(fechaIso: string): string {
  if (!fechaIso) return "";
  const match = fechaIso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return fechaIso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function escaparCSV(valor: string | number): string {
  const texto = String(valor ?? "");
  if (/[",\n\r;]/.test(texto)) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

/**
 * Exporta la Tabla Resumen de Evidencias (Anexo 2) a formato CSV con BOM UTF-8
 * compatible con Microsoft Excel y LibreOffice Calc.
 */
export function exportarAnexo2CSV(
  evidencias: EvidenciaAnexo2[],
  mapaNombresCompetencias: Record<string, string>
): string {
  const encabezados = [
    "No. Folio",
    "Fecha incorporación (dd/mm/aaaa)",
    "Tipo de evidencia (D/T)",
    "Nombre de la evidencia",
    "Descripción o enlace de referencia",
    "Competencias que soporta",
    "Firma",
    "Observaciones",
  ];

  const filas = renumerarFolios(evidencias).map((ev) => [
    ev.numeroFolio,
    formatearFechaMEN(ev.fechaIncorporacion),
    ev.tipo === "D" ? "D (Documental)" : "T (Testimonial)",
    ev.nombre,
    ev.descripcionOEnlace,
    ev.competenciasSoportadas
      .map((id) => mapaNombresCompetencias[id] ?? id)
      .join(" | "),
    ev.firma,
    ev.observaciones,
  ]);

  const lineas = [
    encabezados.map(escaparCSV).join(","),
    ...filas.map((f) => f.map(escaparCSV).join(",")),
  ];

  return "\uFEFF" + lineas.join("\r\n");
}

/**
 * Exporta el Anexo 5 en formato JSON legible con metadatos normativos.
 */
export function exportarAnexo5JSON(anexo5: EstadoAnexo5): string {
  return JSON.stringify(
    {
      formato: "Anexo 5 — Resumen de competencias, contribuciones, criterios y evidencias (Decreto 1278 / Guía 31 MEN)",
      exportadoEn: new Date().toISOString(),
      anexo5,
    },
    null,
    2
  );
}
