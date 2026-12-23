import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  NOTA_SOPORTES_VINCULADOS,
  evaluarContribucion,
  resumirContribuciones,
} from "../src/lib/contribuciones";
import {
  translateAuthError,
  translateAuthException,
} from "../src/lib/auth-errores";
import { calcularCobertura } from "../src/lib/validaciones";
import { crearAnexo5Inicial } from "../src/lib/storage";
import type { EvidenciaAnexo2 } from "../src/lib/types";

describe("Estado estricto de una contribución del Anexo 5", () => {
  it("solo es completa con contribución, criterios y evidencias previstas", () => {
    const ev = evaluarContribucion({
      contribucion: "Diseñar guías interdisciplinares.",
      criterios: "1) Integra dos áreas",
      evidenciasPrevistas: "• Guía didáctica",
    });
    assert.equal(ev.estado, "completa");
    assert.equal(ev.completa, true);
    assert.deepEqual(ev.faltantes, []);
    assert.equal(ev.etiqueta, "Completa");
  });

  it("elegir solo una sugerencia que llena el texto de contribución NO la hace completa", () => {
    const ev = evaluarContribucion({
      contribucion: "Elaborar el plan anual de área alineado al PEI.",
      criterios: "",
      evidenciasPrevistas: "",
    });
    assert.equal(ev.estado, "incompleta");
    assert.equal(ev.completa, false);
    assert.deepEqual(ev.faltantes, ["criterios", "evidenciasPrevistas"]);
    assert.equal(
      ev.etiqueta,
      "Incompleta: falta criterios / evidencias previstas"
    );
  });

  it("indica exactamente qué campo falta cuando hay dos diligenciados", () => {
    assert.equal(
      evaluarContribucion({
        contribucion: "Texto",
        criterios: "Criterio",
        evidenciasPrevistas: "",
      }).etiqueta,
      "Incompleta: falta evidencias previstas"
    );
    assert.equal(
      evaluarContribucion({
        contribucion: "Texto",
        criterios: "",
        evidenciasPrevistas: "Evidencia",
      }).etiqueta,
      "Incompleta: falta criterios"
    );
    assert.equal(
      evaluarContribucion({
        contribucion: "",
        criterios: "Criterio",
        evidenciasPrevistas: "Evidencia",
      }).etiqueta,
      "Incompleta: falta contribución individual"
    );
  });

  it("los espacios en blanco no cuentan como diligenciados", () => {
    const ev = evaluarContribucion({
      contribucion: "Texto",
      criterios: "   \n ",
      evidenciasPrevistas: "\t",
    });
    assert.equal(ev.estado, "incompleta");
    assert.deepEqual(ev.faltantes, ["criterios", "evidenciasPrevistas"]);
  });

  it("está sin iniciar cuando los tres campos están vacíos", () => {
    const ev = evaluarContribucion({
      contribucion: "",
      criterios: "  ",
      evidenciasPrevistas: "",
    });
    assert.equal(ev.estado, "sin_iniciar");
    assert.equal(ev.etiqueta, "Sin iniciar");
    assert.equal(ev.faltantes.length, 3);
  });

  it("resume completas, incompletas y sin iniciar del Anexo 5 inicial", () => {
    const anexo = crearAnexo5Inicial();
    const inicial = resumirContribuciones(anexo.contribuciones);
    assert.equal(inicial.total, 8);
    assert.equal(inicial.completas, 0);
    assert.equal(inicial.sinIniciar, 8);

    anexo.contribuciones = anexo.contribuciones.map((c, i) => ({
      ...c,
      contribucion: `Contribución ${i + 1}`,
      criterios: i < 3 ? "Criterio" : "",
      evidenciasPrevistas: i < 3 ? "Evidencia" : "",
    }));
    const resumen = resumirContribuciones(anexo.contribuciones);
    assert.equal(resumen.completas, 3);
    assert.equal(resumen.incompletas, 5);
    assert.equal(resumen.sinIniciar, 0);
  });
});

describe("Redacción honesta del indicador de soportes vinculados", () => {
  it("la nota aclara que no implica suficiencia ni revisión del evaluador", () => {
    assert.match(NOTA_SOPORTES_VINCULADOS, /al menos una evidencia vinculada/);
    assert.match(NOTA_SOPORTES_VINCULADOS, /No significa que los soportes sean suficientes/);
    assert.match(NOTA_SOPORTES_VINCULADOS, /revisado o aprobado/);
  });

  it("el cálculo sigue contando competencias con al menos una evidencia vinculada", () => {
    const anexo5 = crearAnexo5Inicial();
    const primera = anexo5.contribuciones[0].competenciaId;
    const evidencias: EvidenciaAnexo2[] = [
      {
        id: "e1",
        numeroFolio: 1,
        fechaIncorporacion: "2026-03-01",
        tipo: "D",
        nombre: "Plan de área",
        descripcionOEnlace: "",
        competenciasSoportadas: [primera],
        firma: "",
        observaciones: "",
      },
      {
        id: "e2",
        numeroFolio: 2,
        fechaIncorporacion: "2026-03-02",
        tipo: "D",
        nombre: "Acta",
        descripcionOEnlace: "",
        competenciasSoportadas: [primera],
        firma: "",
        observaciones: "",
      },
    ];
    const cob = calcularCobertura(anexo5, evidencias);
    assert.equal(cob.funcionalesCubiertas, 1);
  });

  it("las pantallas ya no muestran 'Cobertura' ni '% cubierto' como etiqueta", () => {
    for (const archivo of [
      "src/app/page.tsx",
      "src/app/anexo-2/page.tsx",
      "src/lib/exportacion/excel.ts",
    ]) {
      const texto = fs.readFileSync(path.join(process.cwd(), archivo), "utf8");
      assert.doesNotMatch(texto, /Cobertura (de evidencias|Anexo 5)/, archivo);
      assert.doesNotMatch(texto, /% cubierto/, archivo);
      assert.match(texto, /soporte vinculado/i, archivo);
    }
  });
});

describe("Traducción al español de errores de Supabase Auth", () => {
  it("credenciales inválidas", () => {
    assert.match(
      translateAuthError("Invalid login credentials"),
      /Correo o contraseña incorrectos/
    );
  });

  it("correo sin confirmar", () => {
    assert.match(
      translateAuthError("Email not confirmed"),
      /aún no ha sido confirmado.*spam/s
    );
  });

  it("usuario ya registrado", () => {
    assert.match(
      translateAuthError("User already registered"),
      /Ya existe una cuenta con este correo/
    );
    assert.match(
      translateAuthError("A user with this email address has already been registered"),
      /Ya existe una cuenta con este correo/
    );
  });

  it("contraseña demasiado corta conserva el mínimo indicado", () => {
    assert.equal(
      translateAuthError("Password should be at least 6 characters."),
      "La contraseña debe tener al menos 6 caracteres."
    );
    assert.equal(
      translateAuthError("Password should be at least 8 characters"),
      "La contraseña debe tener al menos 8 caracteres."
    );
  });

  it("correo con formato inválido", () => {
    assert.match(
      translateAuthError("Unable to validate email address: invalid format"),
      /correo electrónico no es válido/
    );
  });

  it("límite de intentos", () => {
    assert.match(
      translateAuthError("Email rate limit exceeded"),
      /demasiados intentos seguidos/
    );
    assert.match(
      translateAuthError("Request rate limit reached", "over_email_send_rate_limit"),
      /demasiados intentos seguidos/
    );
    assert.match(
      translateAuthError("Too many requests"),
      /demasiados intentos seguidos/
    );
  });

  it("errores de red", () => {
    assert.match(translateAuthError("Failed to fetch"), /conexión a internet/);
    assert.match(
      translateAuthException(new TypeError("Failed to fetch")),
      /conexión a internet/
    );
  });

  it("usa el código de error de Supabase cuando el mensaje no es claro", () => {
    assert.match(
      translateAuthError("", "invalid_credentials"),
      /Correo o contraseña incorrectos/
    );
  });

  it("devuelve un respaldo amigable en español ante otro mensaje técnico en inglés", () => {
    const res = translateAuthError("Unexpected failureXYZ from upstream");
    assert.doesNotMatch(res, /Unexpected failureXYZ/);
    assert.match(res, /No pudimos completar/);
  });

  it("conserva los mensajes propios que ya están en español", () => {
    assert.equal(
      translateAuthException(new Error("No se pudo consultar el estado de la nube.")),
      "No se pudo consultar el estado de la nube."
    );
  });
});

describe("Accesibilidad: etiquetas de formularios asociadas", () => {
  function listarTsx(dir: string): string[] {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
      const ruta = path.join(dir, d.name);
      if (d.isDirectory()) return listarTsx(ruta);
      return d.name.endsWith(".tsx") ? [ruta] : [];
    });
  }

  it("todas las etiquetas <label> tienen htmlFor o envuelven su control", () => {
    const archivos = listarTsx(path.join(process.cwd(), "src"));
    const sueltas: string[] = [];
    let total = 0;
    for (const archivo of archivos) {
      const s = fs.readFileSync(archivo, "utf8");
      const re = /<label\b([^>]*)>/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(s))) {
        total += 1;
        if (/htmlFor=/.test(m[1])) continue;
        const fin = s.indexOf("</label>", m.index);
        const interior = s.slice(m.index + m[0].length, fin);
        if (/<(input|textarea|select)\b/.test(interior)) continue;
        sueltas.push(`${path.relative(process.cwd(), archivo)}: ${m[0]}`);
      }
    }
    assert.ok(total > 30, `Se esperaban etiquetas en los formularios (hay ${total})`);
    assert.deepEqual(sueltas, []);
  });

  it("cada htmlFor apunta a un id existente en el mismo archivo", () => {
    const archivos = listarTsx(path.join(process.cwd(), "src"));
    const huerfanos: string[] = [];
    for (const archivo of archivos) {
      const s = fs.readFileSync(archivo, "utf8");
      const re = /htmlFor=(?:"([^"]+)"|\{`([^`]+)`\})/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(s))) {
        const id = m[1] ?? m[2];
        const destino = m[1] ? `id="${id}"` : "id={`" + id + "`}";
        if (!s.includes(destino)) {
          huerfanos.push(`${path.relative(process.cwd(), archivo)} -> ${id}`);
        }
      }
    }
    assert.deepEqual(huerfanos, []);
  });
});
