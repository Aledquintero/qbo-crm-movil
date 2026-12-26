-- =============================================================================
-- CRM Qbo Modular — Esquema completo e idempotente (MVP)
-- =============================================================================

-- Extensiones necesarias
create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. Tablas principales
-- -----------------------------------------------------------------------------

-- 1. Usuarios internos (autenticación simple según decisión del MVP)
create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null, -- texto plano por decisión explícita para MVP interno (máx 3 usuarios)
  name text not null,
  role text not null check (role in ('admin', 'ventas', 'produccion')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Etapas dinámicas del pipeline
create table if not exists public.stages (
  id text primary key,
  name text not null,
  color text not null default '#7B68EE',
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- 3. Contactos (clientes)
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  surname text,
  rut text,
  phone text not null,
  email text,
  company text,
  address text,
  city text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Proyectos de mobiliario
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_id uuid not null references public.contacts(id) on delete restrict,
  stage_id text not null references public.stages(id) on delete restrict,
  priority text not null default 'media' check (priority in ('baja', 'media', 'alta', 'urgente')),
  address text,
  -- Ficha técnica
  tipo text,
  surface text,
  melaminas text[] not null default '{}',
  material_cubierta text,
  scope text,
  fecha_visita date,
  fecha_instalacion date,
  -- Pizarra (HTML sanitizado; imágenes referencian storage_path, no base64)
  board_html text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Cotizaciones (PDFs externos + metadatos financieros CLP)
create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  numero text not null,
  concepto text not null,
  fecha date not null default current_date,
  neto bigint not null check (neto >= 0),
  iva bigint generated always as (round(neto * 0.19)) stored,
  total bigint generated always as (neto + round(neto * 0.19)) stored,
  estado text not null default 'borrador' check (estado in ('borrador', 'enviada', 'aprobada', 'rechazada')),
  filename text,
  storage_path text,
  created_at timestamptz not null default now()
);

-- 6. Contratos (PDFs firmados externos)
create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  filename text not null,
  storage_path text not null,
  signed_date date,
  created_at timestamptz not null default now()
);

-- 7. Diseños 3D
create table if not exists public.designs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text,
  filename text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- 8. Fotos terminadas del proyecto
create table if not exists public.project_photos (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  caption text,
  filename text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- 9. Tareas
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete set null,
  assignee_id uuid references public.app_users(id) on delete set null,
  name text not null,
  description text not null default '',
  status text not null default 'pendiente' check (status in ('pendiente', 'en_curso', 'completada')),
  priority text not null default 'media' check (priority in ('baja', 'media', 'alta', 'urgente')),
  due_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 10. Notificaciones reales
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  message text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. Índices recomendados
-- -----------------------------------------------------------------------------
create index if not exists idx_projects_contact on public.projects(contact_id);
create index if not exists idx_projects_stage on public.projects(stage_id);
create index if not exists idx_quotes_project on public.quotes(project_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_tasks_due on public.tasks(due_date);
create index if not exists idx_notifications_read on public.notifications(read, created_at desc);

-- Trigger automático de updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_contacts_updated_at on public.contacts;
create trigger trg_contacts_updated_at
  before update on public.contacts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. RPCs de Autenticación y Gestión de Equipo (SECURITY DEFINER)
-- -----------------------------------------------------------------------------

create or replace function public.login_user(p_username text, p_password text)
returns table (
  id uuid,
  username text,
  name text,
  role text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select u.id, u.username, u.name, u.role
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password = p_password
    and u.active = true
  limit 1;
end;
$$;

create or replace function public.list_team_members()
returns table (
  id uuid,
  username text,
  name text,
  role text,
  active boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select u.id, u.username, u.name, u.role, u.active, u.created_at
  from public.app_users u
  order by u.created_at asc;
end;
$$;

create or replace function public.admin_upsert_user(
  p_admin_id uuid,
  p_id uuid default null,
  p_username text default null,
  p_password text default null,
  p_name text default null,
  p_role text default 'ventas',
  p_active boolean default true
)
returns table (
  id uuid,
  username text,
  name text,
  role text,
  active boolean,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_admin boolean;
  v_target_id uuid;
begin
  select exists(
    select 1 from public.app_users a
    where a.id = p_admin_id and a.role = 'admin' and a.active = true
  ) into v_is_admin;

  if not v_is_admin then
    raise exception 'Permiso denegado: se requiere rol admin activo';
  end if;

  if p_id is null then
    if coalesce(trim(p_username), '') = '' or coalesce(p_password, '') = '' or coalesce(trim(p_name), '') = '' then
      raise exception 'Username, contraseña y nombre son obligatorios';
    end if;

    insert into public.app_users (username, password, name, role, active)
    values (lower(trim(p_username)), p_password, trim(p_name), p_role, coalesce(p_active, true))
    returning app_users.id into v_target_id;
  else
    update public.app_users u
    set
      username = coalesce(nullif(lower(trim(p_username)), ''), u.username),
      password = case when coalesce(p_password, '') <> '' then p_password else u.password end,
      name = coalesce(nullif(trim(p_name), ''), u.name),
      role = coalesce(nullif(p_role, ''), u.role),
      active = coalesce(p_active, u.active)
    where u.id = p_id
    returning u.id into v_target_id;

    if v_target_id is null then
      raise exception 'Usuario no encontrado';
    end if;
  end if;

  return query
  select u.id, u.username, u.name, u.role, u.active, u.created_at
  from public.app_users u
  where u.id = v_target_id;
end;
$$;

create or replace function public.admin_toggle_user(
  p_admin_id uuid,
  p_user_id uuid,
  p_active boolean
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_admin boolean;
begin
  select exists(
    select 1 from public.app_users a
    where a.id = p_admin_id and a.role = 'admin' and a.active = true
  ) into v_is_admin;

  if not v_is_admin then
    raise exception 'Permiso denegado: se requiere rol admin activo';
  end if;

  if p_admin_id = p_user_id and p_active = false then
    raise exception 'No puedes desactivar tu propio usuario admin activo';
  end if;

  update public.app_users set active = p_active where id = p_user_id;
  return found;
end;
$$;

create or replace function public.admin_delete_user(
  p_admin_id uuid,
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_admin boolean;
begin
  select exists(
    select 1 from public.app_users a
    where a.id = p_admin_id and a.role = 'admin' and a.active = true
  ) into v_is_admin;

  if not v_is_admin then
    raise exception 'Permiso denegado: se requiere rol admin activo';
  end if;

  if p_admin_id = p_user_id then
    raise exception 'No puedes eliminar tu propio usuario admin activo';
  end if;

  delete from public.app_users where id = p_user_id;
  return found;
end;
$$;

revoke all on function public.login_user(text, text) from public;
grant execute on function public.login_user(text, text) to anon, authenticated;

revoke all on function public.list_team_members() from public;
grant execute on function public.list_team_members() to anon, authenticated;

revoke all on function public.admin_upsert_user(uuid, uuid, text, text, text, text, boolean) from public;
grant execute on function public.admin_upsert_user(uuid, uuid, text, text, text, text, boolean) to anon, authenticated;

revoke all on function public.admin_toggle_user(uuid, uuid, boolean) from public;
grant execute on function public.admin_toggle_user(uuid, uuid, boolean) to anon, authenticated;

revoke all on function public.admin_delete_user(uuid, uuid) from public;
grant execute on function public.admin_delete_user(uuid, uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Row Level Security (RLS)
-- -----------------------------------------------------------------------------

-- Proteger app_users: sin acceso directo SELECT/INSERT/UPDATE/DELETE desde anon
alter table public.app_users enable row level security;
drop policy if exists "app_users_no_direct_access" on public.app_users;
create policy "app_users_no_direct_access" on public.app_users
  for all to anon, authenticated using (false) with check (false);

-- Tablas operativas: políticas abiertas al rol anon para MVP interno (deuda Fase 2 documentada)
do $$
declare
  t text;
begin
  foreach t in array array[
    'stages', 'contacts', 'projects', 'quotes', 'contracts',
    'designs', 'project_photos', 'tasks', 'notifications'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_mvp_anon_all', t);
    execute format(
      'create policy %I on public.%I for all to anon, authenticated using (true) with check (true)',
      t || '_mvp_anon_all', t
    );
  end loop;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. Storage Bucket privado: project-files
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do update set public = false;

drop policy if exists "project_files_select_mvp" on storage.objects;
create policy "project_files_select_mvp" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'project-files');

drop policy if exists "project_files_insert_mvp" on storage.objects;
create policy "project_files_insert_mvp" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'project-files');

drop policy if exists "project_files_update_mvp" on storage.objects;
create policy "project_files_update_mvp" on storage.objects
  for update to anon, authenticated
  using (bucket_id = 'project-files')
  with check (bucket_id = 'project-files');

drop policy if exists "project_files_delete_mvp" on storage.objects;
create policy "project_files_delete_mvp" on storage.objects
  for delete to anon, authenticated
  using (bucket_id = 'project-files');
