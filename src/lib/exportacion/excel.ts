import ExcelJS from "exceljs";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type {
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
} from "@/lib/types";
import { NOTA_SOPORTES_VINCULADOS } from "@/lib/contribuciones";
import {
  calcularCobertura,
  formatearFechaMEN,
  renumerarFolios,
} from "@/lib/validaciones";
import { calcularValoracionAnual } from "@/lib/valoracion";

export const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF1E3A8A" },
};

const SUBHEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFDBEAFE" },
};

const ZEBRA_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF8FAFC" },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFCBD5E1" } },
  left: { style: "thin", color: { argb: "FFCBD5E1" } },
  bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
  right: { style: "thin", color: { argb: "FFCBD5E1" } },
};

function construirMapaNombres(): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const c of COMPETENCIAS_FUNCIONALES_DOCENTE) {
    mapa[c.id] = obtenerNombreOficialAnexo5(c);
  }
  for (const c of COMPETENCIAS_COMPORTAMENTALES) {
    mapa[c.id] = c.nombre;
  }
  return mapa;
}

function estilizarFilaEncabezado(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 10, name: "Calibri" };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
    cell.border = THIN_BORDER;
  });
}

function estilizarFilaDatos(row: ExcelJS.Row, zebra: boolean = false) {
  row.eachCell((cell) => {
    if (zebra) {
      cell.fill = ZEBRA_FILL;
    }
    cell.font = { size: 10, name: "Calibri", color: { argb: "FF0F172A" } };
    cell.alignment = { vertical: "top", wrapText: true };
    cell.border = THIN_BORDER;
  });
}

function agregarTituloHoja(
  sheet: ExcelJS.Worksheet,
  titulo: string,
  subtitulo: string,
  colSpan: number
) {
  const r1 = sheet.addRow([titulo]);
  sheet.mergeCells(r1.number, 1, r1.number, colSpan);
  r1.height = 26;
  const c1 = r1.getCell(1);
  c1.font = { bold: true, size: 13, color: { argb: "FF1E3A8A" }, name: "Calibri" };
  c1.alignment = { vertical: "middle", horizontal: "left" };

  const r2 = sheet.addRow([subtitulo]);
  sheet.mergeCells(r2.number, 1, r2.number, colSpan);
  r2.height = 18;
  const c2 = r2.getCell(1);
  c2.font = { italic: true, size: 9.5, color: { argb: "FF475569" }, name: "Calibri" };
  c2.alignment = { vertical: "middle", horizontal: "left" };

  sheet.addRow([]);
}

async function workbookAUint8Array(workbook: ExcelJS.Workbook): Promise<Uint8Array> {
  const buffer = await workbook.xlsx.writeBuffer();
  return new Uint8Array(buffer as ArrayBuffer);
}

/**
 * Genera el libro Excel (.xlsx) del Anexo 2 con dos hojas:
 * 1) "Anexo 2 - Evidencias" (tabla foliada oficial)
 * 2) "Resumen Cobertura" (cruce Anexo 5 <-> Anexo 2)
 */
export async function generarXlsxAnexo2(
  anexo5: EstadoAnexo5,
  evidencias: EvidenciaAnexo2[]
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Evaluación Docente 1278";
  workbook.created = new Date();

  const dg = anexo5.datosGenerales;
  const mapaNombres = construirMapaNombres();
  const ordenadas = renumerarFolios(evidencias);

  // Hoja 1: Anexo 2 - Evidencias
  const hoja1 = workbook.addWorksheet("Anexo 2 - Evidencias", {
    views: [{ state: "frozen", ySplit: 5 }],
  });

  agregarTituloHoja(
    hoja1,
    "ANEXO 2 — TABLA RESUMEN DE EVIDENCIAS (DECRETO 1278 / GUÍA 31 MEN)",
    `Establecimiento: ${dg.establecimientoEducativo || "Sin diligenciar"} · Docente: ${dg.nombreEvaluado || "Sin diligenciar"} · Año escolar: ${dg.anioEscolar}`,
    8
  );

  hoja1.columns = [
    { width: 10 },
    { width: 16 },
    { width: 16 },
    { width: 32 },
    { width: 34 },
    { width: 38 },
    { width: 18 },
    { width: 26 },
  ];

  const headerRow1 = hoja1.addRow([
    "No. Folio",
    "Fecha (dd/mm/aaaa)",
    "Tipo (D/T)",
    "Nombre de la evidencia",
    "Descripción / Enlace / Adjunto",
    "Competencias que soporta",
    "Firma",
    "Observaciones",
  ]);
  estilizarFilaEncabezado(headerRow1);

  ordenadas.forEach((ev, idx) => {
    const ref = [
      ev.descripcionOEnlace,
      ev.archivoNombreOriginal ? `Archivo: ${ev.archivoNombreOriginal}` : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const comps = ev.competenciasSoportadas
      .map((id) => mapaNombres[id] ?? id)
      .join(" | ");

    const row = hoja1.addRow([
      ev.numeroFolio,
      formatearFechaMEN(ev.fechaIncorporacion),
      ev.tipo === "D" ? "D (Documental)" : "T (Testimonial)",
      ev.nombre,
      ref,
      comps,
      ev.firma,
      ev.observaciones,
    ]);
    estilizarFilaDatos(row, idx % 2 === 1);
    row.getCell(1).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(2).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(3).alignment = { horizontal: "center", vertical: "top" };
  });

  // Hoja 2: Resumen Cobertura
  const hoja2 = workbook.addWorksheet("Soportes vinculados", {
    views: [{ state: "frozen", ySplit: 5 }],
  });
  const cobertura = calcularCobertura(anexo5, ordenadas);

  agregarTituloHoja(
    hoja2,
    "COMPETENCIAS CON SOPORTE VINCULADO — CRUCE ANEXO 5 ↔ ANEXO 2",
    `Funcionales con al menos un soporte vinculado: ${cobertura.funcionalesCubiertas}/${cobertura.totalFuncionales} · Comportamentales con al menos un soporte vinculado: ${cobertura.comportamentalesCubiertas}/${cobertura.totalComportamentales} · Porcentaje con al menos un soporte vinculado: ${cobertura.porcentajeTotal} %. ${NOTA_SOPORTES_VINCULADOS}`,
    6
  );

  hoja2.columns = [
    { width: 18 },
    { width: 18 },
    { width: 38 },
    { width: 16 },
    { width: 22 },
    { width: 16 },
  ];

  const headerRow2 = hoja2.addRow([
    "Tipo",
    "Área de gestión",
    "Competencia",
    "No. Evidencias",
    "Folios asociados",
    "Estado",
  ]);
  estilizarFilaEncabezado(headerRow2);

  cobertura.detalles.forEach((det, idx) => {
    const row = hoja2.addRow([
      det.tipo === "funcional" ? "Funcional (70 %)" : "Comportamental (30 %)",
      det.area ?? "Comportamental",
      det.nombre,
      det.cantidadEvidencias,
      det.folios.length > 0 ? det.folios.map((f) => `#${f}`).join(", ") : "—",
      det.cubierta ? "Con soporte vinculado" : "Sin soporte vinculado",
    ]);
    estilizarFilaDatos(row, idx % 2 === 1);
    row.getCell(4).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(6).alignment = { horizontal: "center", vertical: "top" };
    row.getCell(6).font = {
      bold: true,
      size: 10,
      name: "Calibri",
      color: { argb: det.cubierta ? "FF047857" : "FFB45309" },
    };
  });

  return workbookAUint8Array(workbook);
}

/**
 * Genera el libro Excel (.xlsx) de Valoración Final Anual (Decreto 1278 /
 * Directiva Ministerial 26 de 2010) y Plan de Desarrollo Personal y Profesional.
 */
export async function generarXlsxValoracion(
  estado: EstadoEvaluacionLocal
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Evaluación Docente 1278";
  workbook.created = new Date();

  const { anexo5, valoracion, planDesarrollo = [] } = estado;
  const dg = anexo5.datosGenerales;
  const resultado = calcularValoracionAnual(anexo5, valoracion);

  // Hoja 1: Valoración 1278
  const hoja1 = workbook.addWorksheet("Valoración 1278");

  agregarTituloHoja(
    hoja1,
    "VALORACIÓN FINAL ANUAL — DECRETO LEY 1278 DE 2002 (DIRECTIVA 26 DE 2010)",
    `Establecimiento: ${dg.establecimientoEducativo || "Sin diligenciar"} (DANE: ${dg.codigoDane || "—"}) · Docente: ${dg.nombreEvaluado || "Sin diligenciar"} · Evaluador: ${dg.nombreEvaluador || "Sin diligenciar"} · Año: ${dg.anioEscolar}`,
    5
  );

  hoja1.columns = [
    { width: 20 },
    { width: 42 },
    { width: 14 },
    { width: 18 },
    { width: 18 },
  ];

  // Bloque Funcionales
  const hFunc = hoja1.addRow([
    "Área de gestión",
    "Competencia funcional (70 %)",
    "Peso (%)",
    "Calificación (1–100)",
    "Aporte ponderado",
  ]);
  estilizarFilaEncabezado(hFunc);

  resultado.detallesFuncionales.forEach((d, idx) => {
    const row = hoja1.addRow([
      d.area ?? "",
      d.nombre,
      d.pesoPorcentual,
      d.calificacion ?? "",
      d.aportePonderado,
    ]);
    estilizarFilaDatos(row, idx % 2 === 1);
    row.getCell(3).numFmt = '0.00"%"';
    row.getCell(3).alignment = { horizontal: "center" };
    row.getCell(4).numFmt = "0.00";
    row.getCell(4).alignment = { horizontal: "center" };
    row.getCell(5).numFmt = "0.00";
    row.getCell(5).alignment = { horizontal: "center" };
  });

  const subFunc = hoja1.addRow([
    "",
    "SUBTOTAL COMPETENCIAS FUNCIONALES (sobre 70)",
    70,
    "",
    resultado.puntajeFuncional,
  ]);
  subFunc.eachCell((cell) => {
    cell.fill = SUBHEADER_FILL;
    cell.font = { bold: true, size: 10, name: "Calibri", color: { argb: "FF1E3A8A" } };
    cell.border = THIN_BORDER;
  });
  subFunc.getCell(3).numFmt = '0.00"%"';
  subFunc.getCell(3).alignment = { horizontal: "center" };
  subFunc.getCell(5).numFmt = "0.00";
  subFunc.getCell(5).alignment = { horizontal: "center" };

  hoja1.addRow([]);

  // Bloque Comportamentales
  const hComp = hoja1.addRow([
    "Tipo",
    "Competencia comportamental (30 %)",
    "Peso (%)",
    "Calificación (1–100)",
    "Aporte ponderado",
  ]);
  estilizarFilaEncabezado(hComp);

  resultado.detallesComportamentales.forEach((d, idx) => {
    const row = hoja1.addRow([
      "Comportamental",
      d.nombre,
      d.pesoPorcentual,
      d.calificacion ?? "",
      d.aportePonderado,
    ]);
    estilizarFilaDatos(row, idx % 2 === 1);
    row.getCell(3).numFmt = '0.00"%"';
    row.getCell(3).alignment = { horizontal: "center" };
    row.getCell(4).numFmt = "0.00";
    row.getCell(4).alignment = { horizontal: "center" };
    row.getCell(5).numFmt = "0.00";
    row.getCell(5).alignment = { horizontal: "center" };
  });

  const subComp = hoja1.addRow([
    "",
    "SUBTOTAL COMPETENCIAS COMPORTAMENTALES (sobre 30)",
    30,
    "",
    resultado.puntajeComportamental,
  ]);
  subComp.eachCell((cell) => {
    cell.fill = SUBHEADER_FILL;
    cell.font = { bold: true, size: 10, name: "Calibri", color: { argb: "FF1E3A8A" } };
    cell.border = THIN_BORDER;
  });
  subComp.getCell(3).numFmt = '0.00"%"';
  subComp.getCell(3).alignment = { horizontal: "center" };
  subComp.getCell(5).numFmt = "0.00";
  subComp.getCell(5).alignment = { horizontal: "center" };

  hoja1.addRow([]);

  // Total y escala
  const totalRow = hoja1.addRow([
    "RESULTADO FINAL",
    `ESCALA OFICIAL: ${resultado.escala ?? "Pendiente"}`,
    100,
    "",
    resultado.puntajeTotal,
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = { bold: true, size: 11, name: "Calibri", color: { argb: "FFFFFFFF" } };
    cell.border = THIN_BORDER;
  });
  totalRow.getCell(3).numFmt = '0.00"%"';
  totalRow.getCell(3).alignment = { horizontal: "center" };
  totalRow.getCell(5).numFmt = "0.00";
  totalRow.getCell(5).alignment = { horizontal: "center" };

  hoja1.addRow([]);
  const fechaRow = hoja1.addRow([
    "Fecha de notificación",
    formatearFechaMEN(valoracion?.fechaNotificacion ?? "") || "Pendiente",
  ]);
  estilizarFilaDatos(fechaRow);
  fechaRow.getCell(1).font = { bold: true, size: 10, name: "Calibri" };

  const obsRow = hoja1.addRow([
    "Observaciones evaluador",
    valoracion?.observacionesEvaluador?.trim() || "Sin observaciones.",
  ]);
  hoja1.mergeCells(obsRow.number, 2, obsRow.number, 5);
  estilizarFilaDatos(obsRow);
  obsRow.getCell(1).font = { bold: true, size: 10, name: "Calibri" };

  // Hoja 2: Plan de Desarrollo
  const hoja2 = workbook.addWorksheet("Plan de Desarrollo", {
    views: [{ state: "frozen", ySplit: 5 }],
  });

  agregarTituloHoja(
    hoja2,
    "PLAN DE DESARROLLO PERSONAL Y PROFESIONAL (CIERRE ANUAL)",
    `Docente: ${dg.nombreEvaluado || "Sin diligenciar"} · Año escolar: ${dg.anioEscolar}`,
    5
  );

  hoja2.columns = [
    { width: 28 },
    { width: 28 },
    { width: 30 },
    { width: 36 },
    { width: 18 },
  ];

  const headerPlan = hoja2.addRow([
    "Competencia",
    "Fortalezas",
    "Oportunidades de mejoramiento",
    "Acciones de desarrollo",
    "Fecha seguimiento",
  ]);
  estilizarFilaEncabezado(headerPlan);

  planDesarrollo.forEach((accion, idx) => {
    const row = hoja2.addRow([
      accion.competenciaNombre || accion.competenciaId,
      accion.fortalezas,
      accion.oportunidadesMejoramiento,
      accion.accionesDesarrollo,
      formatearFechaMEN(accion.fechaSeguimiento),
    ]);
    estilizarFilaDatos(row, idx % 2 === 1);
    row.getCell(5).alignment = { horizontal: "center", vertical: "top" };
  });

  return workbookAUint8Array(workbook);
}
