import assert from "node:assert/strict";
import test from "node:test";
import { crearEstadoInicial } from "@/lib/storage";
import {
  generarDocxAnexo2,
  generarDocxAnexo5,
  generarDocxValoracion,
} from "@/lib/exportacion/word";
import {
  generarXlsxAnexo2,
  generarXlsxValoracion,
} from "@/lib/exportacion/excel";

function crearEstadoEjemplo() {
  const estado = crearEstadoInicial();
  estado.anexo5.datosGenerales = {
    establecimientoEducativo: "I.E. José María Campos Serrano",
    codigoDane: "120011000123",
    nombreEvaluado: "Juan José Ortiz Valderrama",
    cedulaEvaluado: "12345678",
    nombreEvaluador: "Rector Evaluador",
    cedulaEvaluador: "87654321",
    ciudad: "Aguachica, Cesar",
    fechaConcertacion: "2026-02-15",
    anioEscolar: 2026,
  };
  estado.anexo5.contribuciones[0].contribucion =
    "Diseñar e implementar guías de aprendizaje por competencias.";
  estado.anexo5.contribuciones[0].criterios = "100 % de guías entregadas a tiempo.";
  estado.anexo5.contribuciones[0].evidenciasPrevistas = "Plan de aula y guías.";
  estado.anexo5.comportamentales = [
    {
      competenciaId: "comp-liderazgo",
      competenciaNombre: "Liderazgo",
      evidenciasPrevistas: "Actas de proyecto",
    },
    {
      competenciaId: "comp-comunicacion",
      competenciaNombre: "Comunicación y relaciones interpersonales",
      evidenciasPrevistas: "Encuestas de clima",
    },
    {
      competenciaId: "comp-trabajo-equipo",
      competenciaNombre: "Trabajo en equipo",
      evidenciasPrevistas: "Actas de reunión de área",
    },
  ];
  estado.evidencias = [
    {
      id: "ev-1",
      numeroFolio: 1,
      fechaIncorporacion: "2026-05-10",
      tipo: "D",
      nombre: "Plan de área actualizado",
      descripcionOEnlace: "Carpeta institucional 2026",
      competenciasSoportadas: [
        estado.anexo5.contribuciones[0].competenciaId,
        "comp-liderazgo",
      ],
      firma: "J. Ortiz",
      observaciones: "Aprobado en consejo académico",
    },
  ];

  const califs: Record<string, number> = {};
  for (const c of estado.anexo5.contribuciones) califs[c.competenciaId] = 92;
  for (const c of estado.anexo5.comportamentales) califs[c.competenciaId] = 90;

  estado.valoracion = {
    calificaciones: califs,
    observacionesEvaluador: "Desempeño sobresaliente durante el año escolar.",
    fechaNotificacion: "2026-11-28",
  };
  estado.planDesarrollo = [
    {
      id: "plan-1",
      competenciaId: estado.anexo5.contribuciones[0].competenciaId,
      competenciaNombre: estado.anexo5.contribuciones[0].competenciaNombre,
      fortalezas: "Planeación estructurada",
      oportunidadesMejoramiento: "Integración de recursos interactivos",
      accionesDesarrollo: "Implementar evaluaciones formativas digitales",
      fechaSeguimiento: "2027-04-01",
    },
  ];

  return estado;
}

function assertZipValido(bytes: Uint8Array, etiqueta: string) {
  assert.ok(bytes instanceof Uint8Array, `${etiqueta}: debe ser Uint8Array`);
  assert.ok(bytes.byteLength > 1000, `${etiqueta}: tamaño insuficiente (${bytes.byteLength})`);
  assert.equal(bytes[0], 0x50, `${etiqueta}: falta firma ZIP 'P'`);
  assert.equal(bytes[1], 0x4b, `${etiqueta}: falta firma ZIP 'K'`);
}

test("genera archivos Word (.docx) válidos para Anexo 5 (1 y 2 columnas), Anexo 2 y Valoración", async () => {
  const estado = crearEstadoEjemplo();

  const docxA5 = await generarDocxAnexo5(estado.anexo5);
  assertZipValido(docxA5, "Anexo 5 1-col .docx");

  const docxA5DosCol = await generarDocxAnexo5({
    ...estado.anexo5,
    plantilla: "guia-31-2-col",
  });
  assertZipValido(docxA5DosCol, "Anexo 5 2-col .docx");

  const docxA2 = await generarDocxAnexo2(estado.anexo5, estado.evidencias);
  assertZipValido(docxA2, "Anexo 2 .docx");

  const docxVal = await generarDocxValoracion(estado);
  assertZipValido(docxVal, "Valoración .docx");
});

test("genera archivos Excel (.xlsx) válidos para Anexo 2 y Valoración", async () => {
  const estado = crearEstadoEjemplo();

  const xlsxA2 = await generarXlsxAnexo2(estado.anexo5, estado.evidencias);
  assertZipValido(xlsxA2, "Anexo 2 .xlsx");

  const xlsxVal = await generarXlsxValoracion(estado);
  assertZipValido(xlsxVal, "Valoración .xlsx");
});
