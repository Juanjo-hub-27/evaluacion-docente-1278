# Evaluación Anual de Desempeño Docente — Decreto 1278 (Colombia)

Aplicación web pública y de código abierto para apoyar a docentes y directivos docentes regidos por el **Decreto Ley 1278 de 2002** y la **Guía Metodológica 31 del Ministerio de Educación Nacional (MEN)** en la concertación anual y la sustentación documental de su evaluación de desempeño.

---

## ¿Qué incluye la aplicación (Fases 1 y 2)?

La aplicación funciona de inmediato **sin necesidad de registrarse** (guardado automático en `localStorage`) y además ofrece **cuentas de usuario, sincronización en la nube y carga privada de archivos de evidencias con Supabase**:

1. **Inicio (`/`)**: resumen normativo (Decreto 1278, Guía 31 y **Directiva Ministerial 26 de 2010** sobre calificación única anual) y tablero con el progreso del Anexo 5, el Anexo 2 y su cobertura cruzada (indicando si los datos provienen de la nube o del navegador local).
2. **Anexo 1 — Glosario de competencias (`/anexo-1`)**: catálogo digitalizado fielmente del documento oficial del MEN con buscador y filtros por tipo (Funcionales 70 % / Comportamentales 30 %), cargo (Docentes, Coordinadores, Rectores y directores rurales) y área de gestión, incluyendo definiciones y actuaciones intencionales oficiales.
3. **Anexo 5 — Resumen de competencias, contribuciones, criterios y evidencias (`/anexo-5`)**:
   - Datos del establecimiento (con código DANE), evaluado, evaluador, ciudad y fecha de concertación.
   - Ponderación de las áreas **Académica, Administrativa y Comunitaria** con validación en vivo de suma exacta al **70 %**.
   - Editor de las **8 contribuciones individuales** docentes con banco de sugerencias editables (incluye el ejemplo oficial de la Guía 31).
   - Selector de exactamente **3 de 7 competencias comportamentales**.
   - Selector de plantilla: **MEN vigente (1 columna de Evidencias)** por defecto o **Guía 31 histórica (2 columnas)**.
   - Guardado automático en la nube (con sesión activa) y en el navegador local, vista previa oficial lista para imprimir/guardar en PDF (`@media print`) y exportación en JSON.
4. **Anexo 2 — Carpeta y Tabla Resumen de Evidencias (`/anexo-2`)**:
   - Registro de evidencias documentales (`D`) y testimoniales (`T`) con **foliado automático consecutivo** (`1, 2, 3...`) al agregar, reordenar o eliminar.
   - **Adjunto real de archivos** (PDF, imágenes, documentos de Office o video corto hasta **20 MB**) en el bucket privado `evidencias` de Supabase Storage con enlaces firmados temporales (`Ver archivo`) cuando hay sesión activa.
   - Panel de **cobertura cruzada Anexo 5 ↔ Anexo 2** para verificar qué contribuciones y comportamentales ya cuentan con soporte.
   - Tabla fiel al formato oficial lista para imprimir/guardar en PDF y exportación en CSV compatible con Excel.
5. **Cuenta y sincronización en la nube (`/cuenta`)**:
   - Registro e inicio de sesión con correo y contraseña (Supabase Auth).
   - Migración en un clic de tus datos locales (`localStorage`) a la nube y descarga de copia desde la nube.
   - Aislamiento estricto por usuario con **Row Level Security (RLS)** en PostgreSQL y en Storage (`<auth.uid()>/...`).

---

## Ejecución local

Requisitos: **Node.js 20+** y **npm 10+**.

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Configurar Supabase para pruebas con nube
cp .env.example .env.local
# Edita .env.local con tus valores reales (nunca lo subas a Git)

# 3. Iniciar en modo desarrollo (http://localhost:3000)
npm run dev

# 4. Ejecutar pruebas unitarias
npm test

# 5. Verificar tipos y lint
npm run typecheck
npm run lint

# 6. Compilar para producción (funciona con o sin variables de Supabase)
npm run build
```

---

## Estructura del proyecto

```text
.
├── docs/
│   └── plan-arquitectura.md            # Investigación normativa, arquitectura y plan por fases
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Inicio y tablero de avance (local / nube)
│   │   ├── cuenta/page.tsx             # Registro, inicio de sesión y sincronización en la nube
│   │   ├── anexo-1/page.tsx            # Glosario oficial de competencias (Anexo 1)
│   │   ├── anexo-5/page.tsx            # Concertación inicial y vista previa (Anexo 5)
│   │   └── anexo-2/page.tsx            # Carpeta de evidencias, archivos y tabla foliada (Anexo 2)
│   ├── components/
│   │   ├── AuthProvider.tsx            # Contexto ligero de sesión Supabase Auth
│   │   ├── CloudSyncBanner.tsx         # Indicador de estado local / nube y guardado manual
│   │   └── Navbar.tsx                  # Navegación superior con indicador Cuenta / Nube
│   ├── data/
│   │   ├── anexo1-glosario.ts          # Anexo 1 extraído fielmente del archivo oficial del MEN
│   │   └── contribuciones-sugeridas.ts # Banco inicial editable (Verbo + Objeto + Calidad)
│   └── lib/
│       ├── supabase/
│       │   ├── client.ts               # Cliente Supabase con fallback seguro a modo local
│       │   ├── storage-paths.ts        # Sanitización, rutas <userId>/<periodoId>/..., validación 20 MB y mapeo DB
│       │   └── cloud-sync.ts           # Sincronización de Anexo 5, Anexo 2 y bucket privado evidencias
│       ├── types.ts                    # Tipos TypeScript del dominio
│       ├── validaciones.ts             # Reglas del Decreto 1278, foliado, cobertura y CSV/JSON
│       └── storage.ts                  # Persistencia local en navegador (localStorage)
├── supabase/
│   └── schema.sql                      # Tablas PostgreSQL, trigger de perfiles, RLS y bucket Storage
├── tests/
│   ├── validaciones.test.ts            # Pruebas unitarias de reglas de negocio
│   └── supabase-helpers.test.ts        # Pruebas de rutas Storage, límite 20 MB y mapeo nube/local
└── .env.example                        # Plantilla de variables de entorno para Supabase
```

---

## Despliegue en Vercel + Supabase

1. Crea un proyecto gratuito en [supabase.com](https://supabase.com) y ejecuta completo `supabase/schema.sql` en el **SQL Editor** (crea las 11 tablas, el trigger `on_auth_user_created`, las políticas RLS y el bucket privado `evidencias` de 20 MB).
2. En **Vercel → Settings → Environment Variables**, agrega las siguientes variables públicas (para *Production*, *Preview* y *Development*):
   - `NEXT_PUBLIC_SUPABASE_URL`: URL de tu proyecto Supabase (`https://<ref>.supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: clave pública (*Publishable key*) de Supabase. *(También se soporta `NEXT_PUBLIC_SUPABASE_ANON_KEY` como respaldo de compatibilidad.)*
3. Ejecuta un nuevo despliegue (**Redeploy**) en Vercel. A partir de ese momento cualquier docente podrá crear su cuenta en `/cuenta`, sincronizar sus Anexos 5 y 2 y adjuntar archivos privados de evidencias.

---

## Hoja de ruta

- **Fase 1 (completada):** Base Next.js + TypeScript + Tailwind CSS, Anexo 1 oficial, Anexo 5 interactivo e imprimible, Anexo 2 con foliado automático y cobertura, esquema Supabase con RLS y pruebas unitarias.
- **Fase 2 (actual):** Autenticación multiusuario con Supabase Auth, sincronización en la nube de Anexos 5 y 2, migración de datos locales y carga privada de archivos de evidencias (hasta 20 MB) con enlaces firmados temporales.
- **Fase 3 (implementada):** Módulo `/valoracion` con calificación única anual (Directiva Ministerial 26 de 2010: 70 % funcionales + 30 % comportamentales y escala oficial), Plan de Desarrollo Personal y Profesional con sincronización en Supabase (`valoraciones_finales` y `planes_desarrollo`), y exportación descargable real a **Word (`.docx`)** y **Excel (`.xlsx`)** para Anexo 5, Anexo 2 y Valoración Final.
- **Fase 4:** Cierre anual completo: rol de evaluador/rector, calificación final opcional, Plan de Desarrollo Personal y Profesional, y descarga del expediente consolidado.

Más detalles en [`docs/plan-arquitectura.md`](./docs/plan-arquitectura.md).

---

## Versión Android (PWA + APK)

La aplicación funciona también en teléfonos y tabletas **Android** conectada a la misma base de datos en la nube (Supabase), con todos los módulos activos (Anexos 1, 2 y 5, Valoración y cierre, carga de evidencias y exportación a Word/Excel).

### Opción 1: Instalar como PWA desde Chrome (más rápida)
1. Abre [https://evaluacion-docente-1278.vercel.app](https://evaluacion-docente-1278.vercel.app) en **Google Chrome** en tu celular Android.
2. Toca el menú **⋮** (esquina superior derecha) y selecciona **«Instalar aplicación»** (o entra a la sección **Cuenta / Nube** y pulsa **«Instalar en Android»** si aparece el botón).
3. Se agregará el ícono **Eval 1278** en tu pantalla de inicio y se abrirá a pantalla completa como una app nativa.

### Opción 2: Descargar e instalar el archivo `.apk` (Capacitor)
Cada actualización en `main` compila automáticamente el instalador Android mediante GitHub Actions:
1. Ve a la pestaña **Actions** del repositorio → flujo **Build Android APK**.
2. Abre la ejecución más reciente en verde y descarga el archivo comprimido **`evaluacion-docente-1278-apk`** en la sección *Artifacts*.
3. Descomprime el archivo `evaluacion-docente-1278.apk` en tu celular Android y ábrelo para instalarlo (Android pedirá habilitar *«Instalar aplicaciones desconocidas»* para tu navegador o gestor de archivos la primera vez).

### Sincronización local de Capacitor (desarrollo)
```bash
npm run cap:sync
```
