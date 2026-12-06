-- Qbo Modular · tabla de tareas (la unica que falta en el proyecto)
-- Pega esto en Supabase > SQL Editor > New query > Run.
-- La app detecta la tabla sola al cargar; sin ella, las tareas quedan locales/demo.

create table if not exists public.tasks (
  id          text primary key,
  name        text not null,
  status      text not null default 'todo',
  priority    text not null default 'normal',
  due_date    date,
  due_label   text not null default '',
  project_id  text references public.projects(id) on delete set null,
  description text not null default '',
  assignees   jsonb not null default '[]'::jsonb,
  subtasks    int not null default 0,
  subtasks_done int not null default 0,
  comments    int not null default 0,
  tags        jsonb not null default '[]'::jsonb,
  ord         int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.tasks enable row level security;

drop policy if exists "app_all_tasks" on public.tasks;
create policy "app_all_tasks" on public.tasks
  for all to anon, authenticated
  using (true) with check (true);

-- Si la app no puede GUARDAR (403), corre esto para dar escritura a la anon key
-- en las tablas del CRM. Solo lectura ya funciona con las politicas actuales.
do $$
declare t text;
begin
  foreach t in array array['contacts', 'projects', 'quotes', 'contracts', 'notifications', 'tasks']
  loop
    execute format('drop policy if exists "app_write_%I" on public.%I;', t, t);
    execute format(
      'create policy "app_write_%I" on public.%I for all to anon, authenticated using (true) with check (true);',
      t, t);
  end loop;
end $$;
