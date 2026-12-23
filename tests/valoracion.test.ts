import assert from "node:assert/strict";
import test from "node:test";
import { crearEstadoInicial } from "@/lib/storage";
import {
  calcularPesoCompetenciaFuncional,
  calcularValoracionAnual,
  determinarEscalaValoracion,
  normalizarCalificacion,
} from "@/lib/valoracion";
import {
  mapearLocalAPlanDesarrolloNube,
  mapearLocalAValoracionNube,
} from "@/lib/supabase/storage-paths";

test("calcula pesos de competencias funcionales según ponderación de áreas", () => {
  const pond = { Académica: 40, Administrativa: 15, Comunitaria: 15 };
  assert.equal(calcularPesoCompetenciaFuncional("Académica", pond), 10);
  assert.equal(calcularPesoCompetenciaFuncional("Administrativa", pond), 7.5);
  assert.equal(calcularPesoCompetenciaFuncional("Comunitaria", pond), 7.5);
});

test("calcula puntajes funcional (70 %), comportamental (30 %) y total (100 %) exactos", () => {
  const estado = crearEstadoInicial();
  estado.anexo5.ponderaciones = {
    Académica: 40,
    Administrativa: 15,
    Comunitaria: 15,
  };
  estado.anexo5.comportamentales = [
    {
      competenciaId: "comp-liderazgo",
      competenciaNombre: "Liderazgo",
      evidenciasPrevistas: "Actas",
    },
    {
      competenciaId: "comp-comunicacion",
      competenciaNombre: "Comunicación y relaciones interpersonales",
      evidenciasPrevistas: "Encuestas",
    },
    {
      competenciaId: "comp-trabajo-equipo",
      competenciaNombre: "Trabajo en equipo",
      evidenciasPrevistas: "Actas de área",
    },
  ];

  // Todas las 8 funcionales en 90 -> 90 * 0.70 = 63
  // Todas las 3 comportamentales en 80 -> 80 * 0.30 = 24
  // Total = 87 -> Satisfactorio
  const calificaciones: Record<string, number> = {};
  for (const c of estado.anexo5.contribuciones) {
    calificaciones[c.competenciaId] = 90;
  }
  for (const c of estado.anexo5.comportamentales) {
    calificaciones[c.competenciaId] = 80;
  }

  const res = calcularValoracionAnual(estado.anexo5, {
    calificaciones,
    observacionesEvaluador: "",
    fechaNotificacion: "",
  });

  assert.equal(res.puntajeFuncional, 63);
  assert.equal(res.puntajeComportamental, 24);
  assert.equal(res.puntajeTotal, 87);
  assert.equal(res.escala, "Satisfactorio");
  assert.equal(res.completa, true);
});

test("respeta los bordes exactos de la escala oficial Decreto 1278", () => {
  assert.equal(determinarEscalaValoracion(59.99, true), "No satisfactorio");
  assert.equal(determinarEscalaValoracion(60, true), "Satisfactorio");
  assert.equal(determinarEscalaValoracion(89.99, true), "Satisfactorio");
  assert.equal(determinarEscalaValoracion(90, true), "Sobresaliente");
  assert.equal(determinarEscalaValoracion(100, true), "Sobresaliente");
  assert.equal(determinarEscalaValoracion(1, true), "No satisfactorio");
  assert.equal(determinarEscalaValoracion(0, false), null);
});

test("normaliza calificaciones fuera de rango o vacías", () => {
  assert.equal(normalizarCalificacion(""), null);
  assert.equal(normalizarCalificacion(null), null);
  assert.equal(normalizarCalificacion(undefined), null);
  assert.equal(normalizarCalificacion(0), 1);
  assert.equal(normalizarCalificacion(120), 100);
  assert.equal(normalizarCalificacion("89,5"), 89.5);
});

test("mapea valoración y plan de desarrollo a filas válidas de Supabase", () => {
  const estado = crearEstadoInicial();
  estado.anexo5.comportamentales = [
    { competenciaId: "comp-1", competenciaNombre: "Liderazgo", evidenciasPrevistas: "" },
    { competenciaId: "comp-2", competenciaNombre: "Trabajo en equipo", evidenciasPrevistas: "" },
    { competenciaId: "comp-3", competenciaNombre: "Iniciativa", evidenciasPrevistas: "" },
  ];
  const califs: Record<string, number> = {};
  for (const c of estado.anexo5.contribuciones) califs[c.competenciaId] = 95;
  for (const c of estado.anexo5.comportamentales) califs[c.competenciaId] = 92;

  const valRow = mapearLocalAValoracionNube(
    "11111111-1111-4111-8111-111111111111",
    {
      calificaciones: califs,
      observacionesEvaluador: "Excelente desempeño anual.",
      fechaNotificacion: "2026-11-30",
    },
    estado.anexo5
  );

  assert.equal(valRow.puntaje_funcional, 66.5);
  assert.equal(valRow.puntaje_comportamental, 27.6);
  assert.equal(valRow.escala, "Sobresaliente");
  assert.equal(valRow.fecha_notificacion, "2026-11-30");

  const planRows = mapearLocalAPlanDesarrolloNube(
    "11111111-1111-4111-8111-111111111111",
    [
      {
        id: "local-1",
        competenciaId: estado.anexo5.contribuciones[0].competenciaId,
        competenciaNombre: estado.anexo5.contribuciones[0].competenciaNombre,
        fortalezas: "Dominio disciplinar",
        oportunidadesMejoramiento: "Rúbricas digitales",
        accionesDesarrollo: "Diseñar banco de rúbricas en el primer periodo",
        fechaSeguimiento: "2027-03-15",
      },
    ]
  );

  assert.equal(planRows.length, 1);
  assert.equal(planRows[0].fecha_seguimiento, "2027-03-15");
});
