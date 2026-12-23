import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type {
  AreaGestionDocente,
  EstadoAnexo5,
  EstadoEvaluacionLocal,
  EvidenciaAnexo2,
} from "@/lib/types";
import { formatearFechaMEN, renumerarFolios } from "@/lib/validaciones";
import {
  calcularPesoCompetenciaFuncional,
  calcularValoracionAnual,
} from "@/lib/valoracion";

export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const AREAS_DOCENTE: AreaGestionDocente[] = [
  "Académica",
  "Administrativa",
  "Comunitaria",
];

const COLOR_PRIMARIO = "1E3A8A"; // azul institucional
const COLOR_FONDO_ENCABEZADO = "DBEAFE";
const COLOR_FONDO_SUBENCABEZADO = "EFF6FF";
const COLOR_FONDO_GRIS = "F8FAFC";
const COLOR_BORDE = "CBD5E1";

const BORDES_TABLA = {
  top: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
  left: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
  right: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: COLOR_BORDE },
};

function parrafo(
  texto: string,
  opciones?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spacingAfter?: number;
    spacingBefore?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opciones?.alignment ?? AlignmentType.LEFT,
    spacing: {
      before: opciones?.spacingBefore ?? 0,
      after: opciones?.spacingAfter ?? 60,
    },
    children: [
      new TextRun({
        text: texto || "—",
        bold: opciones?.bold,
        italics: opciones?.italics,
        size: opciones?.size ?? 19, // 9.5 pt
        color: opciones?.color ?? "0F172A",
        font: "Calibri",
      }),
    ],
  });
}

function celdaEncabezado(
  texto: string,
  anchoPct?: number,
  alignment: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT
): TableCell {
  return new TableCell({
    width: anchoPct ? { size: anchoPct, type: WidthType.PERCENTAGE } : undefined,
    shading: { type: ShadingType.CLEAR, fill: COLOR_PRIMARIO },
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment,
        children: [
          new TextRun({
            text: texto,
            bold: true,
            size: 18,
            color: "FFFFFF",
            font: "Calibri",
          }),
        ],
      }),
    ],
  });
}

function celda(
  texto: string,
  opciones?: {
    bold?: boolean;
    fill?: string;
    alignment?: (typeof AlignmentType)[keyof typeof AlignmentType];
    anchoPct?: number;
    colSpan?: number;
  }
): TableCell {
  const lineas = (texto || "—").split(/\r?\n/);
  return new TableCell({
    columnSpan: opciones?.colSpan,
    width: opciones?.anchoPct
      ? { size: opciones.anchoPct, type: WidthType.PERCENTAGE }
      : undefined,
    shading: opciones?.fill
      ? { type: ShadingType.CLEAR, fill: opciones.fill }
      : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 },
    children: lineas.map(
      (linea, idx) =>
        new Paragraph({
          alignment: opciones?.alignment ?? AlignmentType.LEFT,
          spacing: { after: idx < lineas.length - 1 ? 40 : 0 },
          children: [
            new TextRun({
              text: linea,
              bold: opciones?.bold,
              size: 18,
              color: "0F172A",
              font: "Calibri",
            }),
          ],
        })
    ),
  });
}

function tablaDatosGenerales(anexo5: EstadoAnexo5): Table {
  const dg = anexo5.datosGenerales;
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDES_TABLA,
    rows: [
      new TableRow({
        children: [
          celda("Establecimiento educativo", { bold: true, fill: COLOR_FONDO_GRIS, anchoPct: 22 }),
          celda(dg.establecimientoEducativo || "Sin diligenciar", { anchoPct: 43 }),
          celda("Código DANE", { bold: true, fill: COLOR_FONDO_GRIS, anchoPct: 15 }),
          celda(dg.codigoDane || "—", { anchoPct: 20 }),
        ],
      }),
      new TableRow({
        children: [
          celda("Docente evaluado", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(dg.nombreEvaluado || "Sin diligenciar"),
          celda("Cédula", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(dg.cedulaEvaluado || "—"),
        ],
      }),
      new TableRow({
        children: [
          celda("Evaluador (Rector/Director)", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(dg.nombreEvaluador || "Sin diligenciar"),
          celda("Cédula", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(dg.cedulaEvaluador || "—"),
        ],
      }),
      new TableRow({
        children: [
          celda("Ciudad / Municipio", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(dg.ciudad || "—"),
          celda("Año escolar / Fecha", { bold: true, fill: COLOR_FONDO_GRIS }),
          celda(
            `${dg.anioEscolar} · ${formatearFechaMEN(dg.fechaConcertacion) || "—"}`
          ),
        ],
      }),
    ],
  });
}

function bloqueFirmas(nombreEvaluado: string, nombreEvaluador: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDES_TABLA,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            margins: { top: 360, bottom: 120, left: 160, right: 160 },
            children: [
              parrafo("_________________________________________", {
                alignment: AlignmentType.CENTER,
                spacingAfter: 40,
              }),
              parrafo(nombreEvaluado || "Firma del docente evaluado", {
                bold: true,
                alignment: AlignmentType.CENTER,
                spacingAfter: 20,
              }),
              parrafo("Docente evaluado", {
                size: 16,
                color: "475569",
                alignment: AlignmentType.CENTER,
                spacingAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: 50, type: WidthType.PERCENTAGE },
            margins: { top: 360, bottom: 120, left: 160, right: 160 },
            children: [
              parrafo("_________________________________________", {
                alignment: AlignmentType.CENTER,
                spacingAfter: 40,
              }),
              parrafo(nombreEvaluador || "Firma del evaluador", {
                bold: true,
                alignment: AlignmentType.CENTER,
                spacingAfter: 20,
              }),
              parrafo("Evaluador (Rector / Director Rural)", {
                size: 16,
                color: "475569",
                alignment: AlignmentType.CENTER,
                spacingAfter: 0,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function construirMapaNombresCompetencias(): Record<string, string> {
  const mapa: Record<string, string> = {};
  for (const c of COMPETENCIAS_FUNCIONALES_DOCENTE) {
    mapa[c.id] = obtenerNombreOficialAnexo5(c);
  }
  for (const c of COMPETENCIAS_COMPORTAMENTALES) {
    mapa[c.id] = c.nombre;
  }
  return mapa;
}

/**
 * Genera el documento Word (.docx) oficial del Anexo 5 (Concertación de contribuciones,
 * criterios y evidencias — Decreto Ley 1278 de 2002 / Guía 31 MEN).
 */
export async function generarDocxAnexo5(anexo5: EstadoAnexo5): Promise<Uint8Array> {
  const esDosColumnas = anexo5.plantilla === "guia-31-2-col";
  const sumaAreas =
    (Number(anexo5.ponderaciones.Académica) || 0) +
    (Number(anexo5.ponderaciones.Administrativa) || 0) +
    (Number(anexo5.ponderaciones.Comunitaria) || 0);

  const filasFuncionales: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: esDosColumnas
        ? [
            celdaEncabezado("Competencia funcional", 18),
            celdaEncabezado("Peso %", 8, AlignmentType.CENTER),
            celdaEncabezado("Contribución individual", 24),
            celdaEncabezado("Criterios de evaluación", 20),
            celdaEncabezado("Evidencias 1.ª valoración", 15),
            celdaEncabezado("Evidencias 2.ª valoración", 15),
          ]
        : [
            celdaEncabezado("Competencia funcional", 20),
            celdaEncabezado("Peso %", 8, AlignmentType.CENTER),
            celdaEncabezado("Contribución individual", 28),
            celdaEncabezado("Criterios de evaluación", 22),
            celdaEncabezado("Evidencias previstas (valoración anual)", 22),
          ],
    }),
  ];

  for (const area of AREAS_DOCENTE) {
    const pesoArea = anexo5.ponderaciones[area];
    filasFuncionales.push(
      new TableRow({
        children: [
          celda(`Área de Gestión ${area} — Ponderación del área: ${pesoArea} %`, {
            bold: true,
            fill: COLOR_FONDO_ENCABEZADO,
            colSpan: esDosColumnas ? 6 : 5,
          }),
        ],
      })
    );

    const contribucionesArea = anexo5.contribuciones.filter(
      (c) => c.area === area
    );
    const pesoIndividual = calcularPesoCompetenciaFuncional(
      area,
      anexo5.ponderaciones
    );

    for (const item of contribucionesArea) {
      filasFuncionales.push(
        new TableRow({
          children: esDosColumnas
            ? [
                celda(item.competenciaNombre, { bold: true }),
                celda(`${pesoIndividual.toFixed(2).replace(".", ",")} %`, {
                  alignment: AlignmentType.CENTER,
                }),
                celda(item.contribucion || "Sin definir"),
                celda(item.criterios || "Sin definir"),
                celda(item.evidenciasPrevistas || "Sin definir"),
                celda(item.evidenciasSegundaValoracion || "—"),
              ]
            : [
                celda(item.competenciaNombre, { bold: true }),
                celda(`${pesoIndividual.toFixed(2).replace(".", ",")} %`, {
                  alignment: AlignmentType.CENTER,
                }),
                celda(item.contribucion || "Sin definir"),
                celda(item.criterios || "Sin definir"),
                celda(item.evidenciasPrevistas || "Sin definir"),
              ],
        })
      );
    }
  }

  const filasComportamentales: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: esDosColumnas
        ? [
            celdaEncabezado("Competencia comportamental (30 %)", 34),
            celdaEncabezado("Peso %", 10, AlignmentType.CENTER),
            celdaEncabezado("Evidencias 1.ª valoración", 28),
            celdaEncabezado("Evidencias 2.ª valoración", 28),
          ]
        : [
            celdaEncabezado("Competencia comportamental (30 %)", 40),
            celdaEncabezado("Peso %", 12, AlignmentType.CENTER),
            celdaEncabezado("Evidencias previstas (valoración anual)", 48),
          ],
    }),
  ];

  if (anexo5.comportamentales.length === 0) {
    filasComportamentales.push(
      new TableRow({
        children: [
          celda("Aún no se han seleccionado las 3 competencias comportamentales.", {
            colSpan: esDosColumnas ? 4 : 3,
          }),
        ],
      })
    );
  } else {
    for (const comp of anexo5.comportamentales) {
      filasComportamentales.push(
        new TableRow({
          children: esDosColumnas
            ? [
                celda(comp.competenciaNombre, { bold: true }),
                celda("10 %", { alignment: AlignmentType.CENTER }),
                celda(comp.evidenciasPrevistas || "Sin definir"),
                celda(comp.evidenciasSegundaValoracion || "—"),
              ]
            : [
                celda(comp.competenciaNombre, { bold: true }),
                celda("10 %", { alignment: AlignmentType.CENTER }),
                celda(comp.evidenciasPrevistas || "Sin definir"),
              ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: "ANEXO 5 — RESUMEN DE COMPETENCIAS, CONTRIBUCIONES, CRITERIOS Y EVIDENCIAS",
                bold: true,
                size: 24,
                color: COLOR_PRIMARIO,
                font: "Calibri",
              }),
            ],
          }),
          parrafo(
            "Evaluación Anual de Desempeño Laboral Docente · Decreto Ley 1278 de 2002 · Guía Metodológica 31 (MEN) · Directiva Ministerial 26 de 2010",
            {
              alignment: AlignmentType.CENTER,
              size: 17,
              color: "475569",
              spacingAfter: 160,
            }
          ),
          tablaDatosGenerales(anexo5),
          parrafo(
            `1. COMPETENCIAS FUNCIONALES (Suma de áreas: ${sumaAreas} % — Requerido: 70 %)`,
            { bold: true, size: 20, color: COLOR_PRIMARIO, spacingBefore: 200, spacingAfter: 80 }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filasFuncionales,
          }),
          parrafo(
            "2. COMPETENCIAS COMPORTAMENTALES (3 seleccionadas × 10 % = 30 %)",
            { bold: true, size: 20, color: COLOR_PRIMARIO, spacingBefore: 200, spacingAfter: 80 }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filasComportamentales,
          }),
          parrafo("3. CONSTANCIA DE CONCERTACIÓN", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 200,
            spacingAfter: 80,
          }),
          bloqueFirmas(
            anexo5.datosGenerales.nombreEvaluado,
            anexo5.datosGenerales.nombreEvaluador
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toArrayBuffer(doc);
  return new Uint8Array(buffer);
}

/**
 * Genera el documento Word (.docx) oficial del Anexo 2 (Tabla resumen de evidencias).
 */
export async function generarDocxAnexo2(
  anexo5: EstadoAnexo5,
  evidencias: EvidenciaAnexo2[]
): Promise<Uint8Array> {
  const mapaNombres = construirMapaNombresCompetencias();
  const ordenadas = renumerarFolios(evidencias);

  const filas: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        celdaEncabezado("Folio", 7, AlignmentType.CENTER),
        celdaEncabezado("Fecha (dd/mm/aaaa)", 12, AlignmentType.CENTER),
        celdaEncabezado("Tipo (D/T)", 8, AlignmentType.CENTER),
        celdaEncabezado("Nombre de la evidencia y referencia", 30),
        celdaEncabezado("Competencias que soporta", 28),
        celdaEncabezado("Firma", 15),
      ],
    }),
  ];

  if (ordenadas.length === 0) {
    filas.push(
      new TableRow({
        children: [
          celda("No hay evidencias registradas en la carpeta.", { colSpan: 6 }),
        ],
      })
    );
  } else {
    for (const ev of ordenadas) {
      const detalleNombre = [
        ev.nombre,
        ev.descripcionOEnlace ? `Ref.: ${ev.descripcionOEnlace}` : "",
        ev.archivoNombreOriginal ? `Adjunto: ${ev.archivoNombreOriginal}` : "",
        ev.observaciones ? `Obs.: ${ev.observaciones}` : "",
      ]
        .filter(Boolean)
        .join("\n");

      const comps = ev.competenciasSoportadas
        .map((id) => mapaNombres[id] ?? id)
        .join("; ");

      filas.push(
        new TableRow({
          children: [
            celda(String(ev.numeroFolio), {
              bold: true,
              alignment: AlignmentType.CENTER,
            }),
            celda(formatearFechaMEN(ev.fechaIncorporacion) || "—", {
              alignment: AlignmentType.CENTER,
            }),
            celda(ev.tipo, { bold: true, alignment: AlignmentType.CENTER }),
            celda(detalleNombre),
            celda(comps || "Sin asignar"),
            celda(ev.firma || "—"),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { orientation: PageOrientation.LANDSCAPE },
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: "ANEXO 2 — TABLA RESUMEN DE EVIDENCIAS",
                bold: true,
                size: 24,
                color: COLOR_PRIMARIO,
                font: "Calibri",
              }),
            ],
          }),
          parrafo(
            "Carpeta de Evidencias · Decreto Ley 1278 de 2002 · Guía Metodológica 31 (MEN) · Tipo: D = Documental, T = Testimonial",
            {
              alignment: AlignmentType.CENTER,
              size: 17,
              color: "475569",
              spacingAfter: 160,
            }
          ),
          tablaDatosGenerales(anexo5),
          parrafo(`Total de evidencias foliadas: ${ordenadas.length}`, {
            bold: true,
            size: 19,
            color: COLOR_PRIMARIO,
            spacingBefore: 160,
            spacingAfter: 80,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filas,
          }),
          parrafo("FIRMAS DE CONSTANCIA", {
            bold: true,
            size: 19,
            color: COLOR_PRIMARIO,
            spacingBefore: 200,
            spacingAfter: 80,
          }),
          bloqueFirmas(
            anexo5.datosGenerales.nombreEvaluado,
            anexo5.datosGenerales.nombreEvaluador
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toArrayBuffer(doc);
  return new Uint8Array(buffer);
}

/**
 * Genera el documento Word (.docx) del Informe de Valoración Final Anual
 * (Directiva Ministerial 26 de 2010) y Plan de Desarrollo Personal y Profesional.
 */
export async function generarDocxValoracion(
  estado: EstadoEvaluacionLocal
): Promise<Uint8Array> {
  const { anexo5, valoracion, planDesarrollo = [] } = estado;
  const resultado = calcularValoracionAnual(anexo5, valoracion);

  const tablaResumen = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: BORDES_TABLA,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          celdaEncabezado("Competencias Funcionales (70 %)", 25, AlignmentType.CENTER),
          celdaEncabezado("Competencias Comportamentales (30 %)", 25, AlignmentType.CENTER),
          celdaEncabezado("Puntaje Total Anual (/100)", 25, AlignmentType.CENTER),
          celdaEncabezado("Escala Oficial Decreto 1278", 25, AlignmentType.CENTER),
        ],
      }),
      new TableRow({
        children: [
          celda(`${resultado.puntajeFuncional.toFixed(2).replace(".", ",")} / 70`, {
            bold: true,
            alignment: AlignmentType.CENTER,
            fill: COLOR_FONDO_SUBENCABEZADO,
          }),
          celda(`${resultado.puntajeComportamental.toFixed(2).replace(".", ",")} / 30`, {
            bold: true,
            alignment: AlignmentType.CENTER,
            fill: COLOR_FONDO_SUBENCABEZADO,
          }),
          celda(`${resultado.puntajeTotal.toFixed(2).replace(".", ",")} / 100`, {
            bold: true,
            alignment: AlignmentType.CENTER,
            fill: COLOR_FONDO_ENCABEZADO,
          }),
          celda(resultado.escala ?? "Pendiente de calificación", {
            bold: true,
            alignment: AlignmentType.CENTER,
            fill: COLOR_FONDO_ENCABEZADO,
          }),
        ],
      }),
    ],
  });

  const filasFuncionales: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        celdaEncabezado("Área de gestión", 18),
        celdaEncabezado("Competencia funcional", 40),
        celdaEncabezado("Peso %", 12, AlignmentType.CENTER),
        celdaEncabezado("Calificación (1–100)", 15, AlignmentType.CENTER),
        celdaEncabezado("Aporte ponderado", 15, AlignmentType.CENTER),
      ],
    }),
    ...resultado.detallesFuncionales.map(
      (d) =>
        new TableRow({
          children: [
            celda(d.area ?? ""),
            celda(d.nombre, { bold: true }),
            celda(`${d.pesoPorcentual.toFixed(2).replace(".", ",")} %`, {
              alignment: AlignmentType.CENTER,
            }),
            celda(
              d.calificacion !== null
                ? d.calificacion.toFixed(2).replace(".", ",")
                : "Sin calificar",
              { alignment: AlignmentType.CENTER }
            ),
            celda(d.aportePonderado.toFixed(2).replace(".", ","), {
              bold: true,
              alignment: AlignmentType.CENTER,
            }),
          ],
        })
    ),
    new TableRow({
      children: [
        celda("Subtotal Competencias Funcionales (sobre 70)", {
          bold: true,
          fill: COLOR_FONDO_ENCABEZADO,
          colSpan: 4,
          alignment: AlignmentType.RIGHT,
        }),
        celda(resultado.puntajeFuncional.toFixed(2).replace(".", ","), {
          bold: true,
          fill: COLOR_FONDO_ENCABEZADO,
          alignment: AlignmentType.CENTER,
        }),
      ],
    }),
  ];

  const filasComportamentales: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        celdaEncabezado("Competencia comportamental", 58),
        celdaEncabezado("Peso %", 12, AlignmentType.CENTER),
        celdaEncabezado("Calificación (1–100)", 15, AlignmentType.CENTER),
        celdaEncabezado("Aporte ponderado", 15, AlignmentType.CENTER),
      ],
    }),
  ];

  if (resultado.detallesComportamentales.length === 0) {
    filasComportamentales.push(
      new TableRow({
        children: [
          celda("No hay competencias comportamentales seleccionadas en el Anexo 5.", {
            colSpan: 4,
          }),
        ],
      })
    );
  } else {
    for (const d of resultado.detallesComportamentales) {
      filasComportamentales.push(
        new TableRow({
          children: [
            celda(d.nombre, { bold: true }),
            celda("10 %", { alignment: AlignmentType.CENTER }),
            celda(
              d.calificacion !== null
                ? d.calificacion.toFixed(2).replace(".", ",")
                : "Sin calificar",
              { alignment: AlignmentType.CENTER }
            ),
            celda(d.aportePonderado.toFixed(2).replace(".", ","), {
              bold: true,
              alignment: AlignmentType.CENTER,
            }),
          ],
        })
      );
    }
  }

  filasComportamentales.push(
    new TableRow({
      children: [
        celda("Subtotal Competencias Comportamentales (sobre 30)", {
          bold: true,
          fill: COLOR_FONDO_ENCABEZADO,
          colSpan: 3,
          alignment: AlignmentType.RIGHT,
        }),
        celda(resultado.puntajeComportamental.toFixed(2).replace(".", ","), {
          bold: true,
          fill: COLOR_FONDO_ENCABEZADO,
          alignment: AlignmentType.CENTER,
        }),
      ],
    })
  );

  const filasPlan: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        celdaEncabezado("Competencia", 18),
        celdaEncabezado("Fortalezas", 20),
        celdaEncabezado("Oportunidades de mejoramiento", 22),
        celdaEncabezado("Acciones de desarrollo", 28),
        celdaEncabezado("Fecha seguimiento", 12, AlignmentType.CENTER),
      ],
    }),
  ];

  if (planDesarrollo.length === 0) {
    filasPlan.push(
      new TableRow({
        children: [
          celda("No se han registrado acciones en el Plan de Desarrollo.", {
            colSpan: 5,
          }),
        ],
      })
    );
  } else {
    for (const accion of planDesarrollo) {
      filasPlan.push(
        new TableRow({
          children: [
            celda(accion.competenciaNombre || accion.competenciaId, { bold: true }),
            celda(accion.fortalezas || "—"),
            celda(accion.oportunidadesMejoramiento || "—"),
            celda(accion.accionesDesarrollo || "—"),
            celda(formatearFechaMEN(accion.fechaSeguimiento) || "—", {
              alignment: AlignmentType.CENTER,
            }),
          ],
        })
      );
    }
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, right: 720, bottom: 720, left: 720 },
          },
        },
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: "INFORME DE VALORACIÓN FINAL ANUAL Y PLAN DE DESARROLLO",
                bold: true,
                size: 24,
                color: COLOR_PRIMARIO,
                font: "Calibri",
              }),
            ],
          }),
          parrafo(
            "Calificación Única Anual · Decreto Ley 1278 de 2002 · Guía Metodológica 31 (MEN) · Directiva Ministerial 26 de 2010",
            {
              alignment: AlignmentType.CENTER,
              size: 17,
              color: "475569",
              spacingAfter: 160,
            }
          ),
          tablaDatosGenerales(anexo5),
          parrafo("1. RESUMEN DE CALIFICACIÓN ÚNICA ANUAL", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 180,
            spacingAfter: 80,
          }),
          tablaResumen,
          parrafo(
            "Escala oficial: Sobresaliente (90–100) · Satisfactorio (60–89,99) · No satisfactorio (1–59,99).",
            { size: 16, italics: true, color: "475569", spacingBefore: 60, spacingAfter: 120 }
          ),
          parrafo("2. DESGLOSE DE COMPETENCIAS FUNCIONALES (70 %)", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 120,
            spacingAfter: 80,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filasFuncionales,
          }),
          parrafo("3. DESGLOSE DE COMPETENCIAS COMPORTAMENTALES (30 %)", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 180,
            spacingAfter: 80,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filasComportamentales,
          }),
          parrafo("4. OBSERVACIONES DEL EVALUADOR Y NOTIFICACIÓN", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 180,
            spacingAfter: 80,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: [
              new TableRow({
                children: [
                  celda("Fecha de notificación", {
                    bold: true,
                    fill: COLOR_FONDO_GRIS,
                    anchoPct: 26,
                  }),
                  celda(
                    formatearFechaMEN(valoracion?.fechaNotificacion ?? "") ||
                      "Pendiente",
                    { anchoPct: 74 }
                  ),
                ],
              }),
              new TableRow({
                children: [
                  celda("Observaciones del evaluador", {
                    bold: true,
                    fill: COLOR_FONDO_GRIS,
                  }),
                  celda(
                    valoracion?.observacionesEvaluador?.trim() ||
                      "Sin observaciones registradas."
                  ),
                ],
              }),
            ],
          }),
          parrafo("5. PLAN DE DESARROLLO PERSONAL Y PROFESIONAL", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 200,
            spacingAfter: 80,
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: BORDES_TABLA,
            rows: filasPlan,
          }),
          parrafo("6. NOTIFICACIÓN Y FIRMAS", {
            bold: true,
            size: 20,
            color: COLOR_PRIMARIO,
            spacingBefore: 200,
            spacingAfter: 80,
          }),
          bloqueFirmas(
            anexo5.datosGenerales.nombreEvaluado,
            anexo5.datosGenerales.nombreEvaluador
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toArrayBuffer(doc);
  return new Uint8Array(buffer);
}
