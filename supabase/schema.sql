-- ============================================================================
-- Esquema relacional multiusuario para la App de Evaluación Anual de Desempeño
-- Docente — Decreto Ley 1278 de 2002 (Colombia) / Guía Metodológica 31 (MEN)
-- Compatible con PostgreSQL en Supabase + Row Level Security (RLS) + Storage
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Establecimientos educativos (con código DANE)
create table if not exists public.establecimientos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  codigo_dane text not null unique,
  municipio text,
  departamento text,
  created_at timestamptz not null default now()
);

-- 2. Perfiles de usuario (enlazados a auth.users de Supabase)
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre_completo text not null,
  cedula text,
  rol text not null default 'docente' check (rol in ('docente', 'evaluador', 'admin')),
  establecimiento_id uuid references public.establecimientos (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Periodos anuales de evaluación (uno por docente y año escolar)
create table if not exists public.periodos_anuales (
  id uuid primary key default gen_random_uuid(),
  docente_id uuid not null references public.perfiles (id) on delete cascade,
  evaluador_id uuid references public.perfiles (id) on delete set null,
  establecimiento_id uuid references public.establecimientos (id) on delete set null,
  establecimiento_nombre text,
  codigo_dane text,
  nombre_evaluado text,
  cedula_evaluado text,
  nombre_evaluador text,
  cedula_evaluador text,
  anio_escolar integer not null check (anio_escolar between 2002 and 2100),
  ciudad text,
  fecha_concertacion date,
  estado text not null default 'concertacion'
    check (estado in ('concertacion', 'en_seguimiento', 'cerrado')),
  plantilla_anexo5 text not null default 'men-vigente-1-col'
    check (plantilla_anexo5 in ('men-vigente-1-col', 'guia-31-2-col')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (docente_id, anio_escolar)
);

-- 4. Ponderaciones por área de gestión (la suma por periodo debe ser 70 %)
create table if not exists public.ponderaciones_area (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_anuales (id) on delete cascade,
  area text not null check (area in ('Académica', 'Administrativa', 'Comunitaria')),
  porcentaje numeric(5,2) not null check (porcentaje >= 0 and porcentaje <= 70),
  unique (periodo_id, area)
);

-- 5. Contribuciones individuales concertadas (8 para docentes, una por competencia funcional)
create table if not exists public.contribuciones (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_anuales (id) on delete cascade,
  competencia_id text not null,
  area text not null check (area in ('Académica', 'Administrativa', 'Comunitaria')),
  texto text not null default '',
  criterios_texto text not null default '',
  evidencias_previstas_texto text not null default '',
  evidencias_segunda_valoracion_texto text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (periodo_id, competencia_id)
);

-- 6. Criterios de evaluación por contribución (recomendado 2 a 3 por contribución)
create table if not exists public.criterios (
  id uuid primary key default gen_random_uuid(),
  contribucion_id uuid not null references public.contribuciones (id) on delete cascade,
  orden integer not null default 1,
  descripcion text not null
);

-- 7. Evidencias previstas en la concertación (Anexo 5)
create table if not exists public.evidencias_previstas (
  id uuid primary key default gen_random_uuid(),
  contribucion_id uuid not null references public.contribuciones (id) on delete cascade,
  descripcion text not null,
  valoracion text not null default 'unica'
    check (valoracion in ('unica', 'primera', 'segunda'))
);

-- 8. Competencias comportamentales seleccionadas (3 de 7 por periodo)
create table if not exists public.comportamentales_seleccionadas (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_anuales (id) on delete cascade,
  competencia_id text not null,
  evidencias_previstas text not null default '',
  evidencias_segunda_valoracion text not null default '',
  unique (periodo_id, competencia_id)
);

-- 9. Carpeta de evidencias / Anexo 2 (Tabla resumen de evidencias)
create table if not exists public.evidencias (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_anuales (id) on delete cascade,
  numero_folio integer not null check (numero_folio > 0),
  fecha_incorporacion date not null,
  tipo text not null check (tipo in ('D', 'T')), -- D: Documental, T: Testimonial
  nombre text not null,
  descripcion_o_enlace text,
  archivo_storage_path text,
  archivo_nombre_original text,
  archivo_mime text,
  archivo_size_bytes bigint,
  competencias_soportadas text[] not null default '{}',
  firma text,
  observaciones text,
  created_at timestamptz not null default now(),
  unique (periodo_id, numero_folio)
);

-- 10. Valoraciones finales (calificación única anual — Directiva Ministerial 26 de 2010)
create table if not exists public.valoraciones_finales (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null unique references public.periodos_anuales (id) on delete cascade,
  puntaje_funcional numeric(5,2) check (puntaje_funcional between 0 and 70),
  puntaje_comportamental numeric(5,2) check (puntaje_comportamental between 0 and 30),
  puntaje_total numeric(5,2) generated always as (coalesce(puntaje_funcional, 0) + coalesce(puntaje_comportamental, 0)) stored,
  escala text check (escala in ('Sobresaliente', 'Satisfactorio', 'No satisfactorio')),
  observaciones_evaluador text,
  fecha_notificacion date,
  created_at timestamptz not null default now()
);

-- 11. Plan de Desarrollo Personal y Profesional (cierre anual)
create table if not exists public.planes_desarrollo (
  id uuid primary key default gen_random_uuid(),
  periodo_id uuid not null references public.periodos_anuales (id) on delete cascade,
  competencia_id text not null,
  fortalezas text,
  oportunidades_mejoramiento text,
  acciones_desarrollo text not null,
  fecha_seguimiento date,
  created_at timestamptz not null default now()
);

-- Índices útiles
create index if not exists idx_periodos_docente on public.periodos_anuales (docente_id);
create index if not exists idx_periodos_evaluador on public.periodos_anuales (evaluador_id);
create index if not exists idx_evidencias_periodo on public.evidencias (periodo_id, numero_folio);

-- ============================================================================
-- TRIGGER AUTOMÁTICO DE PERFIL AL REGISTRARSE EN AUTH.USERS
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre_completo, rol)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre_completo'), ''),
      split_part(coalesce(new.email, 'docente'), '@', 1),
      'Docente'
    ),
    'docente'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Cada docente controla exclusivamente sus propios periodos y evidencias.
-- El evaluador asignado a un periodo puede leer los datos de sus evaluados.
-- ============================================================================

alter table public.establecimientos enable row level security;
alter table public.perfiles enable row level security;
alter table public.periodos_anuales enable row level security;
alter table public.ponderaciones_area enable row level security;
alter table public.contribuciones enable row level security;
alter table public.criterios enable row level security;
alter table public.evidencias_previstas enable row level security;
alter table public.comportamentales_seleccionadas enable row level security;
alter table public.evidencias enable row level security;
alter table public.valoraciones_finales enable row level security;
alter table public.planes_desarrollo enable row level security;

-- Helper para verificar pertenencia a un periodo
create or replace function public.es_propietario_o_evaluador(p_periodo_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.periodos_anuales pa
    where pa.id = p_periodo_id
      and (pa.docente_id = (select auth.uid()) or pa.evaluador_id = (select auth.uid()))
  );
$$;

create or replace function public.es_propietario_periodo(p_periodo_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.periodos_anuales pa
    where pa.id = p_periodo_id
      and pa.docente_id = (select auth.uid())
  );
$$;

-- Establecimientos: lectura e inserción para usuarios autenticados
create policy "establecimientos_select_auth"
  on public.establecimientos for select
  to authenticated using (true);

create policy "establecimientos_insert_auth"
  on public.establecimientos for insert
  to authenticated with check (true);

-- Perfiles: cada usuario ve y edita su propio perfil
create policy "perfiles_select_own"
  on public.perfiles for select
  to authenticated using (id = (select auth.uid()));

create policy "perfiles_update_own"
  on public.perfiles for update
  to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "perfiles_insert_own"
  on public.perfiles for insert
  to authenticated with check (id = (select auth.uid()));

-- Periodos anuales: docente CRUD propio; evaluador asignado lectura
create policy "periodos_select_docente_o_evaluador"
  on public.periodos_anuales for select
  to authenticated using (docente_id = (select auth.uid()) or evaluador_id = (select auth.uid()));

create policy "periodos_insert_docente"
  on public.periodos_anuales for insert
  to authenticated with check (docente_id = (select auth.uid()));

create policy "periodos_update_docente"
  on public.periodos_anuales for update
  to authenticated using (docente_id = (select auth.uid())) with check (docente_id = (select auth.uid()));

create policy "periodos_delete_docente"
  on public.periodos_anuales for delete
  to authenticated using (docente_id = (select auth.uid()));

-- Ponderaciones de área
create policy "ponderaciones_select"
  on public.ponderaciones_area for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "ponderaciones_write_docente"
  on public.ponderaciones_area for all
  to authenticated
  using (public.es_propietario_periodo(periodo_id))
  with check (public.es_propietario_periodo(periodo_id));

-- Contribuciones
create policy "contribuciones_select"
  on public.contribuciones for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "contribuciones_write_docente"
  on public.contribuciones for all
  to authenticated
  using (public.es_propietario_periodo(periodo_id))
  with check (public.es_propietario_periodo(periodo_id));

-- Criterios
create policy "criterios_select"
  on public.criterios for select
  to authenticated using (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_o_evaluador(c.periodo_id)
    )
  );

create policy "criterios_write_docente"
  on public.criterios for all
  to authenticated
  using (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_periodo(c.periodo_id)
    )
  )
  with check (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_periodo(c.periodo_id)
    )
  );

-- Evidencias previstas
create policy "evidencias_previstas_select"
  on public.evidencias_previstas for select
  to authenticated using (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_o_evaluador(c.periodo_id)
    )
  );

create policy "evidencias_previstas_write_docente"
  on public.evidencias_previstas for all
  to authenticated
  using (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_periodo(c.periodo_id)
    )
  )
  with check (
    exists (
      select 1 from public.contribuciones c
      where c.id = contribucion_id
        and public.es_propietario_periodo(c.periodo_id)
    )
  );

-- Comportamentales seleccionadas
create policy "comportamentales_select"
  on public.comportamentales_seleccionadas for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "comportamentales_write_docente"
  on public.comportamentales_seleccionadas for all
  to authenticated
  using (public.es_propietario_periodo(periodo_id))
  with check (public.es_propietario_periodo(periodo_id));

-- Evidencias (Anexo 2)
create policy "evidencias_select"
  on public.evidencias for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "evidencias_write_docente"
  on public.evidencias for all
  to authenticated
  using (public.es_propietario_periodo(periodo_id))
  with check (public.es_propietario_periodo(periodo_id));

-- Valoraciones finales (lectura docente y evaluador; escritura evaluador asignado)
create policy "valoraciones_select"
  on public.valoraciones_finales for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "valoraciones_write_evaluador"
  on public.valoraciones_finales for all
  to authenticated
  using (
    exists (
      select 1 from public.periodos_anuales pa
      where pa.id = periodo_id and pa.evaluador_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.periodos_anuales pa
      where pa.id = periodo_id and pa.evaluador_id = (select auth.uid())
    )
  );

-- Planes de desarrollo
create policy "planes_desarrollo_select"
  on public.planes_desarrollo for select
  to authenticated using (public.es_propietario_o_evaluador(periodo_id));

create policy "planes_desarrollo_write_docente_o_evaluador"
  on public.planes_desarrollo for all
  to authenticated
  using (public.es_propietario_o_evaluador(periodo_id))
  with check (public.es_propietario_o_evaluador(periodo_id));

-- ============================================================================
-- STORAGE PRIVADO: BUCKET DE EVIDENCIAS (máx. 20 MB por archivo)
-- Cada usuario solo puede leer, subir, actualizar y borrar dentro de <auth.uid()>/...
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit)
values ('evidencias', 'evidencias', false, 20971520)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit;

create policy "evidencias_storage_select_own"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "evidencias_storage_insert_own"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "evidencias_storage_update_own"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "evidencias_storage_delete_own"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'evidencias'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
