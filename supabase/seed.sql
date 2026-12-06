-- =============================================================================
-- CRM Qbo Modular — Datos iniciales (Seed idempotente)
-- =============================================================================

-- 1. Etapas estándar de Qbo Modular
insert into public.stages (id, name, color, position)
values
  ('lead', 'Lead / Cotización', '#6B7280', 1),
  ('visita', 'Visita técnica', '#3B82F6', 2),
  ('diseno', 'Diseño 3D', '#8B5CF6', 3),
  ('aprobado', 'Aprobado / Contrato', '#10B981', 4),
  ('produccion', 'Producción', '#F59E0B', 5),
  ('instalacion', 'Instalación', '#EC4899', 6),
  ('entregado', 'Entregado', '#22C55E', 7)
on conflict (id) do update set
  name = excluded.name,
  color = excluded.color,
  position = excluded.position;

-- 2. Usuario Admin inicial (cambiar contraseña desde Ajustes -> Equipo tras el primer ingreso)
insert into public.app_users (username, password, name, role, active)
values ('admin', 'qbo2026', 'Administrador', 'admin', true)
on conflict (username) do nothing;
