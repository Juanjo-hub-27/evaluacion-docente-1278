import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import manifest from "../src/app/manifest";
import capacitorConfig from "../capacitor.config";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  assert.ok(buf.length >= 24, `PNG demasiado corto: ${filePath}`);
  assert.deepEqual(
    buf.subarray(0, 8),
    PNG_SIGNATURE,
    `Firma PNG inválida en ${filePath}`
  );
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return { width, height };
}

test("Íconos PNG de la PWA existen con firma válida y dimensiones exactas", () => {
  const expected: Array<[string, number, number]> = [
    ["public/icons/icon-192.png", 192, 192],
    ["public/icons/icon-512.png", 512, 512],
    ["public/icons/icon-512-maskable.png", 512, 512],
    ["public/icons/apple-touch-icon.png", 180, 180],
  ];

  for (const [relPath, expW, expH] of expected) {
    const absPath = path.resolve(process.cwd(), relPath);
    assert.ok(fs.existsSync(absPath), `Falta el ícono ${relPath}`);
    const { width, height } = readPngDimensions(absPath);
    assert.equal(width, expW, `Ancho incorrecto en ${relPath}`);
    assert.equal(height, expH, `Alto incorrecto en ${relPath}`);
  }
});

test("Manifest PWA cumple configuración standalone e íconos 192 y 512", () => {
  const m = manifest();
  assert.equal(m.name, "Evaluación Docente 1278");
  assert.equal(m.short_name, "Eval 1278");
  assert.equal(m.start_url, "/");
  assert.equal(m.scope, "/");
  assert.equal(m.display, "standalone");
  assert.equal(m.theme_color, "#1e3a8a");
  assert.equal(m.background_color, "#f8fafc");
  assert.equal(m.lang, "es-CO");

  assert.ok(Array.isArray(m.icons) && m.icons.length >= 3);
  assert.ok(
    m.icons.some((icon) => icon.sizes === "192x192" && icon.src === "/icons/icon-192.png"),
    "Debe incluir ícono 192x192"
  );
  assert.ok(
    m.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "any"),
    "Debe incluir ícono 512x512 any"
  );
  assert.ok(
    m.icons.some((icon) => icon.sizes === "512x512" && icon.purpose === "maskable"),
    "Debe incluir ícono 512x512 maskable"
  );
});

test("Capacitor config apunta a producción HTTPS sin cleartext y con appId válido", () => {
  assert.equal(capacitorConfig.appId, "co.edu.evaluaciondocente1278.app");
  assert.equal(capacitorConfig.appName, "Evaluación Docente 1278");
  assert.equal(capacitorConfig.webDir, "capacitor-web");
  assert.equal(
    capacitorConfig.server?.url,
    "https://evaluacion-docente-1278.vercel.app"
  );
  assert.equal(capacitorConfig.server?.cleartext, false);
  assert.equal(capacitorConfig.android?.allowMixedContent, false);
});

test("Service worker y página offline existen y excluyen supabase.co", () => {
  const swPath = path.resolve(process.cwd(), "public/sw.js");
  const offlinePath = path.resolve(process.cwd(), "public/offline.html");
  assert.ok(fs.existsSync(swPath), "Falta public/sw.js");
  assert.ok(fs.existsSync(offlinePath), "Falta public/offline.html");

  const swContent = fs.readFileSync(swPath, "utf8");
  assert.ok(
    swContent.includes("supabase.co"),
    "public/sw.js debe excluir explícitamente supabase.co"
  );
  assert.ok(
    swContent.includes('request.method !== "GET"'),
    "public/sw.js debe ignorar métodos distintos de GET"
  );
});
