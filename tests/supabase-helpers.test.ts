import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { COMPETENCIAS_COMPORTAMENTALES } from "../src/data/anexo1-glosario";
import { crearEstadoInicial } from "../src/lib/storage";
import {
  MAX_EVIDENCIA_BYTES,
  construirRutaStorageEvidencia,
  formatearTamanoArchivo,
  mapearLocalAEvidenciasNube,
  mapearLocalAPeriodoNube,
  mapearNubeAEstadoLocal,
  sanitizarNombreArchivo,
  tieneDatosLocalesSignificativos,
  validarArchivoEvidencia,
} from "../src/lib/supabase/storage-paths";
import type { EvidenciaAnexo2 } from "../src/lib/types";

describe("sanitizarNombreArchivo", () => {
  it("elimina tildes, espacios y caracteres inseguros conservando la extensión", () => {
    const limpio = sanitizarNombreArchivo(
      "Acta Evaluación Diagnóstica #1 (Grado 11°).PDF"
    );
    assert.equal(limpio, "Acta_Evaluacion_Diagnostica_1_Grado_11.pdf");
  });

  it("elimina prefijos de ruta y maneja nombres vacíos o sin extensión", () => {
    assert.equal(
      sanitizarNombreArchivo("../../secreto/informe final.docx"),
      "informe_final.docx"
    );
    assert.equal(sanitizarNombreArchivo("   "), "archivo");
    assert.equal(sanitizarNombreArchivo("Planilla_2026"), "Planilla_2026");
  });
});

describe("construirRutaStorageEvidencia", () => {
  it("construye ruta con prefijo obligatorio <userId>/<periodoId>/<timestamp>-<safeName>", () => {
    const ruta = construirRutaStorageEvidencia(
      "11111111-1111-4111-8111-111111111111",
      "22222222-2222-4222-8222-222222222222",
      "Evidencia Guía 31.pdf",
      1735000000000
    );
    assert.equal(
      ruta,
      "11111111-1111-4111-8111-111111111111/22222222-2222-4222-8222-222222222222/1735000000000-Evidencia_Guia_31.pdf"
    );
  });

  it("rechaza identificadores con traversal o barras", () => {
    assert.throws(() =>
      construirRutaStorageEvidencia("../otro", "periodo-1", "a.pdf", 1)
    );
    assert.throws(() =>
      construirRutaStorageEvidencia("user-1", "a/b", "a.pdf", 1)
    );
  });
});

describe("validarArchivoEvidencia", () => {
  it("acepta archivos hasta exactamente 20 MB y rechaza los mayores o vacíos", () => {
    assert.equal(
      validarArchivoEvidencia({ name: "acta.pdf", size: MAX_EVIDENCIA_BYTES })
        .valido,
      true
    );

    const muyGrande = validarArchivoEvidencia({
      name: "video.mp4",
      size: MAX_EVIDENCIA_BYTES + 1,
    });
    assert.equal(muyGrande.valido, false);
    assert.match(muyGrande.error ?? "", /20 MB/);

    const vacio = validarArchivoEvidencia({ name: "vacio.pdf", size: 0 });
    assert.equal(vacio.valido, false);
  });

  it("formatea tamaños de archivo en B, KB y MB", () => {
    assert.equal(formatearTamanoArchivo(512), "512 B");
    assert.equal(formatearTamanoArchivo(2048), "2,0 KB");
    assert.equal(formatearTamanoArchivo(5 * 1024 * 1024), "5,00 MB");
  });
});

describe("Mapeo ida y vuelta local <-> Supabase", () => {
  it("conserva datos generales, ponderaciones, 8 contribuciones, 3 comportamentales y evidencias con archivo", () => {
    const userId = "11111111-1111-4111-8111-111111111111";
    const periodoId = "22222222-2222-4222-8222-222222222222";
    const estadoLocal = crearEstadoInicial();

    estadoLocal.anexo5.datosGenerales = {
      establecimientoEducativo: "IE José María Campos Serrano",
      codigoDane: "120011000123",
      nombreEvaluado: "Juan José Ortiz Valderrama",
      cedulaEvaluado: "12345678",
      nombreEvaluador: "Rector Evaluador",
      cedulaEvaluador: "87654321",
      ciudad: "Aguachica",
      fechaConcertacion: "2026-02-15",
      anioEscolar: 2026,
    };
    estadoLocal.anexo5.ponderaciones = {
      Académica: 45,
      Administrativa: 15,
      Comunitaria: 10,
    };
    estadoLocal.anexo5.contribuciones[0].contribucion =
      "Actualizar el plan de área de Tecnología con enfoque por proyectos.";
    estadoLocal.anexo5.contribuciones[0].criterios =
      "1) Alineado con estándares MEN";
    estadoLocal.anexo5.contribuciones[0].evidenciasPrevistas =
      "• Plan de área aprobado en Consejo Académico";

    estadoLocal.anexo5.comportamentales = COMPETENCIAS_COMPORTAMENTALES.slice(
      0,
      3
    ).map((c) => ({
      competenciaId: c.id,
      competenciaNombre: c.nombre,
      evidenciasPrevistas: "Acta de trabajo en equipo",
      evidenciasSegundaValoracion: "",
    }));

    const evidenciasLocales: EvidenciaAnexo2[] = [
      {
        id: "ev-temporal-1",
        numeroFolio: 9,
        fechaIncorporacion: "2026-04-10",
        tipo: "D",
        nombre: "Plan de área actualizado",
        descripcionOEnlace: "Carpeta institucional",
        competenciasSoportadas: ["doc-aca-dominio-curricular"],
        firma: "JJO",
        observaciones: "Aprobado",
        archivoStoragePath:
          userId + "/" + periodoId + "/1735000000000-plan_area.pdf",
        archivoNombreOriginal: "plan_area.pdf",
        archivoMime: "application/pdf",
        archivoSizeBytes: 1048576,
      },
    ];
    estadoLocal.evidencias = evidenciasLocales;

    assert.equal(tieneDatosLocalesSignificativos(estadoLocal), true);
    assert.equal(tieneDatosLocalesSignificativos(crearEstadoInicial()), false);

    const payloadPeriodo = mapearLocalAPeriodoNube(userId, estadoLocal.anexo5);
    const filasEvidencias = mapearLocalAEvidenciasNube(
      periodoId,
      estadoLocal.evidencias,
      () => "33333333-3333-4333-8333-333333333333"
    );

    // Verifica renumeración a folio 1 y conversión de ID no-UUID a UUID
    assert.equal(filasEvidencias[0].numero_folio, 1);
    assert.equal(
      filasEvidencias[0].id,
      "33333333-3333-4333-8333-333333333333"
    );

    const reconstruido = mapearNubeAEstadoLocal({
      periodo: {
        id: periodoId,
        ...payloadPeriodo.periodo,
        updated_at: "2026-04-10T12:00:00.000Z",
      },
      ponderaciones: payloadPeriodo.ponderaciones.map((p) => ({
        ...p,
        periodo_id: periodoId,
      })),
      contribuciones: payloadPeriodo.contribuciones.map((c) => ({
        ...c,
        periodo_id: periodoId,
      })),
      comportamentales: payloadPeriodo.comportamentales.map((c) => ({
        ...c,
        periodo_id: periodoId,
      })),
      evidencias: filasEvidencias,
    });

    assert.equal(
      reconstruido.anexo5.datosGenerales.establecimientoEducativo,
      "IE José María Campos Serrano"
    );
    assert.equal(reconstruido.anexo5.datosGenerales.codigoDane, "120011000123");
    assert.equal(reconstruido.anexo5.ponderaciones.Académica, 45);
    assert.equal(reconstruido.anexo5.contribuciones.length, 8);
    assert.equal(
      reconstruido.anexo5.contribuciones[0].contribucion,
      "Actualizar el plan de área de Tecnología con enfoque por proyectos."
    );
    assert.equal(reconstruido.anexo5.comportamentales.length, 3);
    assert.equal(reconstruido.evidencias.length, 1);
    assert.equal(reconstruido.evidencias[0].numeroFolio, 1);
    assert.equal(
      reconstruido.evidencias[0].archivoNombreOriginal,
      "plan_area.pdf"
    );
    assert.equal(reconstruido.evidencias[0].archivoSizeBytes, 1048576);
  });
});
