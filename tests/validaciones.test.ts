import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES_DOCENTE,
} from "../src/data/anexo1-glosario";
import { crearAnexo5Inicial } from "../src/lib/storage";
import type { EstadoAnexo5, EvidenciaAnexo2 } from "../src/lib/types";
import {
  calcularCobertura,
  exportarAnexo2CSV,
  formatearFechaMEN,
  moverEvidencia,
  renumerarFolios,
  validarAnexo5,
  validarFoliosConsecutivos,
  validarPonderacionAreas,
} from "../src/lib/validaciones";

function crearAnexo5Valido(): EstadoAnexo5 {
  const base = crearAnexo5Inicial();
  base.ponderaciones = { Académica: 40, Administrativa: 15, Comunitaria: 15 };
  base.contribuciones = base.contribuciones.map((c, idx) => ({
    ...c,
    contribucion: `Diseñar entregable ${idx + 1} con criterios de calidad institucional.`,
    criterios: "1) Cumple cronograma\n2) Evidencia calidad pedagógica",
    evidenciasPrevistas: "• Acta o informe documental",
  }));
  base.comportamentales = COMPETENCIAS_COMPORTAMENTALES.slice(0, 3).map((c) => ({
    competenciaId: c.id,
    competenciaNombre: c.nombre,
    evidenciasPrevistas: "Encuesta o registro de participación",
  }));
  return base;
}

describe("Catálogo oficial Anexo 1", () => {
  it("contiene exactamente 8 competencias funcionales docentes y 7 comportamentales", () => {
    assert.equal(COMPETENCIAS_FUNCIONALES_DOCENTE.length, 8);
    assert.equal(COMPETENCIAS_COMPORTAMENTALES.length, 7);
  });
});

describe("validarPonderacionAreas", () => {
  it("acepta una distribución válida que suma exactamente 70 %", () => {
    const res = validarPonderacionAreas({
      Académica: 40,
      Administrativa: 15,
      Comunitaria: 15,
    });
    assert.equal(res.valida, true);
    assert.equal(res.suma, 70);
    assert.equal(res.diferencia, 0);
    assert.equal(res.errores.length, 0);
  });

  it("rechaza sumas menores o mayores a 70 %", () => {
    const menor = validarPonderacionAreas({
      Académica: 30,
      Administrativa: 15,
      Comunitaria: 15,
    });
    assert.equal(menor.valida, false);
    assert.equal(menor.suma, 60);
    assert.equal(menor.diferencia, 10);

    const mayor = validarPonderacionAreas({
      Académica: 50,
      Administrativa: 15,
      Comunitaria: 15,
    });
    assert.equal(mayor.valida, false);
    assert.equal(mayor.suma, 80);
    assert.equal(mayor.diferencia, -10);
  });

  it("rechaza valores negativos", () => {
    const neg = validarPonderacionAreas({
      Académica: 80,
      Administrativa: -5,
      Comunitaria: -5,
    });
    assert.equal(neg.valida, false);
    assert.ok(neg.errores.some((e) => e.includes("mayor o igual a 0")));
  });
});

describe("validarAnexo5", () => {
  it("valida un Anexo 5 completo con 70 %, 8 contribuciones y 3 comportamentales", () => {
    const res = validarAnexo5(crearAnexo5Valido());
    assert.equal(res.valido, true);
    assert.equal(res.contribucionesCompletas, 8);
    assert.equal(res.comportamentalesSeleccionadas, 3);
    assert.equal(res.errores.length, 0);
  });

  it("falla si falta redactar una contribución funcional", () => {
    const anexo = crearAnexo5Valido();
    anexo.contribuciones[0].contribucion = "   ";
    anexo.contribuciones[0].criterios = "";
    anexo.contribuciones[0].evidenciasPrevistas = "";
    const res = validarAnexo5(anexo);
    assert.equal(res.valido, false);
    assert.equal(res.contribucionesCompletas, 7);
    assert.equal(res.contribucionesSinIniciar, 1);
    assert.ok(res.errores.some((e) => e.includes("Falta redactar")));
  });

  it("no cuenta como completa una contribución sin criterios o evidencias previstas", () => {
    const anexo = crearAnexo5Valido();
    anexo.contribuciones[0].criterios = "  ";
    const res = validarAnexo5(anexo);
    assert.equal(res.valido, false);
    assert.equal(res.contribucionesCompletas, 7);
    assert.equal(res.contribucionesIncompletas, 1);
    assert.ok(
      res.errores.some(
        (e) => e.includes("incompleta") && e.includes("falta criterios")
      )
    );
  });

  it("falla si no hay exactamente 3 competencias comportamentales", () => {
    const anexo = crearAnexo5Valido();
    anexo.comportamentales = anexo.comportamentales.slice(0, 2);
    const res = validarAnexo5(anexo);
    assert.equal(res.valido, false);
    assert.equal(res.comportamentalesSeleccionadas, 2);
    assert.ok(res.errores.some((e) => e.includes("exactamente 3")));
  });
});

describe("Folios consecutivos del Anexo 2", () => {
  const baseEvidencias: EvidenciaAnexo2[] = [
    {
      id: "e1",
      numeroFolio: 1,
      fechaIncorporacion: "2026-02-15",
      tipo: "D",
      nombre: "Plan anual de trabajo",
      descripcionOEnlace: "",
      competenciasSoportadas: ["docente-planeacion-y-organizacion-academica"],
      firma: "JJO",
      observaciones: "",
    },
    {
      id: "e2",
      numeroFolio: 4, // hueco intencional
      fechaIncorporacion: "2026-04-10",
      tipo: "T",
      nombre: "Encuesta a padres de familia",
      descripcionOEnlace: "",
      competenciasSoportadas: ["docente-comunicacion-institucional"],
      firma: "JJO",
      observaciones: "",
    },
    {
      id: "e3",
      numeroFolio: 7,
      fechaIncorporacion: "2026-06-20",
      tipo: "D",
      nombre: "Rúbrica de evaluación",
      descripcionOEnlace: "",
      competenciasSoportadas: ["docente-evaluacion-del-aprendizaje"],
      firma: "JJO",
      observaciones: "",
    },
  ];

  it("detecta huecos y renumera folios consecutivos 1..n", () => {
    assert.equal(validarFoliosConsecutivos(baseEvidencias).validos, false);
    const renumeradas = renumerarFolios(baseEvidencias);
    assert.deepEqual(
      renumeradas.map((e) => e.numeroFolio),
      [1, 2, 3]
    );
    assert.equal(validarFoliosConsecutivos(renumeradas).validos, true);
  });

  it("reordena evidencias conservando folios consecutivos sin huecos", () => {
    const inicial = renumerarFolios(baseEvidencias);
    const movidas = moverEvidencia(inicial, 2, "arriba");
    assert.deepEqual(
      movidas.map((e) => e.id),
      ["e1", "e3", "e2"]
    );
    assert.deepEqual(
      movidas.map((e) => e.numeroFolio),
      [1, 2, 3]
    );
    assert.equal(validarFoliosConsecutivos(movidas).validos, true);
  });
});

describe("Cobertura Anexo 5 <-> Anexo 2 y utilidades de exportación", () => {
  it("calcula cobertura de contribuciones funcionales y comportamentales", () => {
    const anexo5 = crearAnexo5Valido();
    const primeraFunc = anexo5.contribuciones[0].competenciaId;
    const segundaFunc = anexo5.contribuciones[1].competenciaId;
    const primeraComp = anexo5.comportamentales[0].competenciaId;

    const evidencias: EvidenciaAnexo2[] = [
      {
        id: "ev-1",
        numeroFolio: 1,
        fechaIncorporacion: "2026-03-01",
        tipo: "D",
        nombre: "Malla curricular y plan de área",
        descripcionOEnlace: "",
        competenciasSoportadas: [primeraFunc, segundaFunc],
        firma: "JJO",
        observaciones: "",
      },
      {
        id: "ev-2",
        numeroFolio: 2,
        fechaIncorporacion: "2026-05-12",
        tipo: "T",
        nombre: "Acta de liderazgo comunitario",
        descripcionOEnlace: "",
        competenciasSoportadas: [primeraComp],
        firma: "JJO",
        observaciones: "",
      },
    ];

    const cob = calcularCobertura(anexo5, evidencias);
    assert.equal(cob.funcionalesCubiertas, 2);
    assert.equal(cob.totalFuncionales, 8);
    assert.equal(cob.comportamentalesCubiertas, 1);
    assert.equal(cob.totalComportamentales, 3);
    assert.equal(cob.porcentajeTotal, Math.round((3 / 11) * 100));
  });

  it("formatea fechas al estándar dd/mm/aaaa y exporta CSV válido", () => {
    assert.equal(formatearFechaMEN("2026-03-05"), "05/03/2026");
    const csv = exportarAnexo2CSV(
      [
        {
          id: "1",
          numeroFolio: 1,
          fechaIncorporacion: "2026-03-05",
          tipo: "D",
          nombre: "Plan de trabajo, 2026",
          descripcionOEnlace: "https://ejemplo.edu.co/plan",
          competenciasSoportadas: ["docente-uso-de-recursos"],
          firma: "Docente",
          observaciones: "",
        },
      ],
      { "docente-uso-de-recursos": "Uso de recursos" }
    );
    assert.ok(csv.startsWith("\uFEFFNo. Folio,"));
    assert.ok(csv.includes("05/03/2026"));
    assert.ok(csv.includes('"Plan de trabajo, 2026"'));
    assert.ok(csv.includes("Uso de recursos"));
  });
});
