# Evaluación Anual de Desempeño Docente — Decreto 1278 (Colombia)

Aplicación web pública y de código abierto para apoyar a docentes y directivos docentes regidos por el **Decreto Ley 1278 de 2002** y la **Guía Metodológica 31 del Ministerio de Educación Nacional (MEN)** en la concertación anual y la sustentación documental de su evaluación de desempeño.

---

## ¿Qué incluye la Fase 1?

En esta primera fase la aplicación funciona de inmediato en el navegador (con guardado automático en `localStorage`, sin requerir credenciales externas) e incluye los **Anexos 1, 2 y 5** fieles a los formatos oficiales del MEN:

1. **Inicio (`/`)**: resumen normativo (Decreto 1278, Guía 31 y **Directiva Ministerial 26 de 2010** sobre calificación única anual) y tablero con el progreso local del Anexo 5, el Anexo 2 y su cobertura cruzada.
2. **Anexo 1 — Glosario de competencias (`/anexo-1`)**: catálogo digitalizado fielmente del documento oficial del MEN con buscador y filtros por tipo (Funcionales 70 % / Comportamentales 30 %), cargo (Docentes, Coordinadores, Rectores y directores rurales) y área de gestión, incluyendo definiciones y actuaciones intencionales oficiales.
3. **Anexo 5 — Resumen de competencias, contribuciones, criterios y evidencias (`/anexo-5`)**:
   - Datos del establecimiento (con código DANE), evaluado, evaluador, ciudad y fecha de concertación.
   - Ponderación de las áreas **Académica, Administrativa y Comunitaria** con validación en vivo de suma exacta al **70 %**.
   - Editor de las **8 contribuciones individuales** docentes con banco de sugerencias editables (incluye el ejemplo oficial de la Guía 31).
   - Selector de exactamente **3 de 7 competencias comportamentales**.
   - Selector de plantilla: **MEN vigente (1 columna de Evidencias)** por defecto o **Guía 31 histórica (2 columnas)**.
   - Vista previa oficial lista para imprimir/guardar en PDF (`@media print`) y exportación en JSON.
4. **Anexo 2 — Carpeta y Tabla Resumen de Evidencias (`/anexo-2`)**:
   - Registro de evidencias documentales (`D`) y testimoniales (`T`) con **foliado automático consecutivo** (`1, 2, 3...`) al agregar, reordenar o eliminar.
   - Panel de **cobertura cruzada Anexo 5 ↔ Anexo 2** para verificar qué contribuciones y comportamentales ya cuentan con soporte.
   - Tabla fiel al formato oficial lista para imprimir/guardar en PDF y exportación en CSV compatible con Excel.
5. **Esquema multiusuario en Supabase (`supabase/schema.sql`)**: modelo relacional completo con políticas **Row Level Security (RLS)** que aíslan los datos de cada docente y permiten al evaluador asignado consultar sus evaluados.

---

## Ejecución local

Requisitos: **Node.js 20+** y **npm 10+**.

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar en modo desarrollo (http://localhost:3000)
npm run dev

# 3. Ejecutar pruebas unitarias
npm test

# 4. Verificar tipos y lint
npm run typecheck
npm run lint

# 5. Compilar para producción
npm run build
```

---

## Estructura del proyecto

```text
.
├── docs/
│   └── plan-arquitectura.md        # Investigación normativa, arquitectura y plan por fases
├── src/
│   ├── app/
│   │   ├── page.tsx                # Inicio y tablero de avance
│   │   ├── anexo-1/page.tsx        # Glosario oficial de competencias (Anexo 1)
│   │   ├── anexo-5/page.tsx        # Concertación inicial y vista previa (Anexo 5)
│   │   └── anexo-2/page.tsx        # Carpeta de evidencias y tabla foliada (Anexo 2)
│   ├── components/
│   │   └── Navbar.tsx              # Navegación superior responsive
│   ├── data/
│   │   ├── anexo1-glosario.ts      # Anexo 1 extraído fielmente del archivo oficial del MEN
│   │   └── contribuciones-sugeridas.ts # Banco inicial editable (Verbo + Objeto + Calidad)
│   └── lib/
│       ├── types.ts                # Tipos TypeScript del dominio
│       ├── validaciones.ts         # Reglas del Decreto 1278, foliado, cobertura y CSV/JSON
│       └── storage.ts              # Persistencia local en navegador (Fase 1)
├── supabase/
│   └── schema.sql                  # Tablas PostgreSQL + políticas RLS multiusuario
├── tests/
│   └── validaciones.test.ts        # Pruebas unitarias de reglas de negocio
└── .env.example                    # Variables de entorno para Supabase
```

---

## Conectar Supabase para uso público multiusuario

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com).
2. Abre el **SQL Editor** de tu proyecto y ejecuta completo el archivo `supabase/schema.sql`.
3. Copia `.env.example` a `.env.local` y completa `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Publica el repositorio en **Vercel** (o tu proveedor de Next.js preferido) configurando esas mismas dos variables de entorno.

---

## Hoja de ruta

- **Fase 1 (actual):** Base Next.js + TypeScript + Tailwind CSS, Anexo 1 oficial, Anexo 5 interactivo e imprimible, Anexo 2 con foliado automático y cobertura, esquema Supabase con RLS y pruebas unitarias.
- **Fase 2:** Autenticación multiusuario con Supabase Auth y sincronización en la nube por docente y año escolar.
- **Fase 3:** Carga real de archivos de evidencias (PDF, fotos, actas) en Supabase Storage y exportación a `.docx` y `.pdf` desde servidor.
- **Fase 4:** Cierre anual completo: rol de evaluador/rector, calificación final opcional, Plan de Desarrollo Personal y Profesional, y descarga del expediente consolidado en ZIP/PDF.

Más detalles en [`docs/plan-arquitectura.md`](./docs/plan-arquitectura.md).
