"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Check,
  ClipboardCheck,
  Copy,
  Search,
  Sparkles,
} from "lucide-react";
import {
  COMPETENCIAS_COMPORTAMENTALES,
  COMPETENCIAS_FUNCIONALES,
  METADATOS_ANEXO_1,
  obtenerNombreOficialAnexo5,
} from "@/data/anexo1-glosario";
import type { AreaGestion, CargoGlosario } from "@/lib/types";

const CARGOS: { value: CargoGlosario; label: string }[] = [
  { value: "docente", label: "Docentes (8 competencias)" },
  { value: "coordinador", label: "Coordinadores (8 competencias)" },
  { value: "rector", label: "Rectores y directores rurales (8 competencias)" },
];

const AREAS: ("Todas" | AreaGestion)[] = [
  "Todas",
  "Directiva",
  "Académica",
  "Administrativa",
  "Comunitaria",
];

export default function Anexo1Page() {
  const [busqueda, setBusqueda] = useState("");
  const [tipo, setTipo] = useState<"todas" | "funcional" | "comportamental">(
    "todas"
  );
  const [cargo, setCargo] = useState<CargoGlosario>("docente");
  const [area, setArea] = useState<"Todas" | AreaGestion>("Todas");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const termino = busqueda.trim().toLowerCase();

  const funcionalesFiltradas = useMemo(() => {
    if (tipo === "comportamental") return [];
    return COMPETENCIAS_FUNCIONALES.filter((c) => {
      if (c.cargo !== cargo) return false;
      if (area !== "Todas" && c.area !== area) return false;
      if (!termino) return true;
      return (
        c.nombre.toLowerCase().includes(termino) ||
        (c.nombreAnexo5?.toLowerCase().includes(termino) ?? false) ||
        c.definicion.toLowerCase().includes(termino) ||
        c.area.toLowerCase().includes(termino) ||
        c.actuacionesIntencionales.some((a) =>
          a.toLowerCase().includes(termino)
        )
      );
    });
  }, [tipo, cargo, area, termino]);

  const comportamentalesFiltradas = useMemo(() => {
    if (tipo === "funcional") return [];
    return COMPETENCIAS_COMPORTAMENTALES.filter((c) => {
      if (!termino) return true;
      return (
        c.nombre.toLowerCase().includes(termino) ||
        c.definicion.toLowerCase().includes(termino) ||
        c.actuacionesIntencionales.some((a) =>
          a.toLowerCase().includes(termino)
        )
      );
    });
  }, [tipo, termino]);

  async function copiarCompetencia(
    id: string,
    titulo: string,
    definicion: string,
    actuaciones: string[]
  ) {
    const texto = [
      titulo,
      `Definición: ${definicion}`,
      "Actuaciones intencionales:",
      ...actuaciones.map((a) => `- ${a}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      setCopiadoId(id);
      setTimeout(() => setCopiadoId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard no disponible
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            <BookOpen className="h-3.5 w-3.5" />
            Fuente oficial MEN · Guía 31
          </span>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {METADATOS_ANEXO_1.titulo}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Definiciones y actuaciones intencionales oficiales para el proceso de
            evaluación anual de desempeño laboral ({METADATOS_ANEXO_1.norma}).
          </p>
        </div>
        <Link
          href="/anexo-5"
          className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-blue-800 sm:self-auto"
        >
          <ClipboardCheck className="h-4 w-4" />
          Ir al Anexo 5
        </Link>
      </div>

      {/* Filtros */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="buscar-glosario"
              className="block text-xs font-medium text-slate-600"
            >
              Buscar competencia, definición o actuación intencional
            </label>
            <div className="relative mt-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="buscar-glosario"
                type="search"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Ej: currículo, evaluación formativa, liderazgo..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filtro-tipo"
              className="block text-xs font-medium text-slate-600"
            >
              Tipo de competencia
            </label>
            <select
              id="filtro-tipo"
              value={tipo}
              onChange={(e) =>
                setTipo(
                  e.target.value as "todas" | "funcional" | "comportamental"
                )
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="todas">Todas (Funcionales + Comportamentales)</option>
              <option value="funcional">Funcionales (70 %)</option>
              <option value="comportamental">Comportamentales (30 %)</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="filtro-cargo"
              className="block text-xs font-medium text-slate-600"
            >
              Cargo (Funcionales)
            </label>
            <select
              id="filtro-cargo"
              value={cargo}
              disabled={tipo === "comportamental"}
              onChange={(e) => {
                const nuevoCargo = e.target.value as CargoGlosario;
                setCargo(nuevoCargo);
                if (nuevoCargo === "docente" && area === "Directiva") {
                  setArea("Todas");
                }
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              {CARGOS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label
              htmlFor="filtro-area"
              className="block text-xs font-medium text-slate-600"
            >
              Área de gestión
            </label>
            <select
              id="filtro-area"
              value={area}
              disabled={tipo === "comportamental"}
              onChange={(e) =>
                setArea(e.target.value as "Todas" | AreaGestion)
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              {AREAS.filter((a) => !(cargo === "docente" && a === "Directiva")).map(
                (a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                )
              )}
            </select>
          </div>
        </div>
      </section>

      {/* Competencias Funcionales */}
      {tipo !== "comportamental" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Competencias funcionales (70 %) —{" "}
                {CARGOS.find((c) => c.value === cargo)?.label}
              </h2>
              <p className="text-xs text-slate-500">
                Mostrando {funcionalesFiltradas.length} competencia(s)
              </p>
            </div>
          </div>

          {funcionalesFiltradas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No se encontraron competencias funcionales con ese criterio de búsqueda.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {funcionalesFiltradas.map((comp) => {
                const nombreVisible = obtenerNombreOficialAnexo5(comp);
                return (
                  <article
                    key={comp.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                          Gestión {comp.area}
                        </span>
                        <span className="text-xs font-medium text-slate-400">
                          Funcional · 70 %
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-slate-900">
                        {comp.nombre}
                        {comp.nombreAnexo5 && comp.nombreAnexo5 !== comp.nombre && (
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            (En Anexo 5: {comp.nombreAnexo5})
                          </span>
                        )}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-700">
                        {comp.definicion}
                      </p>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Actuaciones intencionales ({comp.actuacionesIntencionales.length})
                        </p>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                          {comp.actuacionesIntencionales.map((act, idx) => (
                            <li key={idx}>{act}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() =>
                          copiarCompetencia(
                            comp.id,
                            nombreVisible,
                            comp.definicion,
                            comp.actuacionesIntencionales
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        {copiadoId === comp.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Copiar texto oficial
                          </>
                        )}
                      </button>

                      {comp.cargo === "docente" && (
                        <Link
                          href={`/anexo-5#${comp.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Usar en concertación (Anexo 5)
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Competencias Comportamentales */}
      {tipo !== "funcional" && (
        <section className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Competencias comportamentales (30 %) — Comunes a docentes y directivos
            </h2>
            <p className="text-xs text-slate-500">
              En la concertación inicial se seleccionan exactamente 3 de estas 7 competencias. Mostrando {comportamentalesFiltradas.length}.
            </p>
          </div>

          {comportamentalesFiltradas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
              No se encontraron competencias comportamentales con ese criterio de búsqueda.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {comportamentalesFiltradas.map((comp) => (
                <article
                  key={comp.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-full bg-purple-50 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                        Comportamental
                      </span>
                      <span className="text-xs font-medium text-slate-400">
                        30 % (elegir 3 de 7)
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900">
                      {comp.nombre}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {comp.definicion}
                    </p>
                    <div className="mt-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Actuaciones intencionales ({comp.actuacionesIntencionales.length})
                      </p>
                      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                        {comp.actuacionesIntencionales.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        copiarCompetencia(
                          comp.id,
                          comp.nombre,
                          comp.definicion,
                          comp.actuacionesIntencionales
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {copiadoId === comp.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copiar texto oficial
                        </>
                      )}
                    </button>
                    <Link
                      href="/anexo-5#comportamentales"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-700 hover:bg-purple-100"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Seleccionar en Anexo 5
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
