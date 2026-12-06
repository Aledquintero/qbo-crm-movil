# 02 · Especificación y Plan de Ejecución del MVP — CRM Qbo Modular

> **Documento ejecutable para agente de desarrollo.**
> Todas las decisiones de producto, arquitectura, datos, seguridad y despliegue aquí descritas fueron confirmadas explícitamente con el dueño del proyecto. **No asumir ni inventar requisitos fuera de este documento.**
>
> - **Contexto previo:** leer [01-project-inventory.md](./01-project-inventory.md) para entender el estado actual de `~/crm`.
> - **Directorio de trabajo:** `/home/aledquinteromz/crm`
> - **Objetivo:** llevar el prototipo actual a un **MVP funcional, limpio, persistente y desplegable en VM propia con HTTPS** para el equipo interno de **Qbo Modular (Chile)**.

---

## 1. Decisiones cerradas (inmutables)

| Área | Decisión confirmada |
| --- | --- |
| **Línea base** | Extraer como referencia funcional el **Kanban**, el **editor de etapas** y la **eliminación de mocks** desde `.recovery/sesion-clickup-2026-12-05.json.gz` antes de refactorizar. |
| **Base de datos** | **Proyecto/esquema Supabase nuevo y limpio** (no reutilizar ni migrar tablas ni datos de prueba del proyecto anterior `rwbsjjdtufmijvxztfgq`). Incluir seed de etapas estándar + usuario Admin inicial. |
| **País / Moneda / Impuestos** | **Chile**: pesos chilenos (`CLP`, formato `es-CL` sin decimales, ej. `$1.250.000`), **RUT**, **IVA 19 %**, prefijo telefónico **`+56`**. |
| **Branding y Assets** | Eliminar **todos** los assets extraídos del APK de ClickUp (`web/assets/icons/`, `web/assets/svg/`, fuentes no usadas). Reemplazar por **Lucide Icons** + fuente **Inter**. Rebrand 100 % a **Qbo Modular** (HTML, manifest, iconos PWA, textos, login). |
| **Stack Frontend** | **Vanilla JavaScript (ES Modules) + Vite**, usando `@supabase/supabase-js` y `lucide`. Conservar el diseño visual móvil y el sistema CSS (`app.css` + `DESIGN.md`). |
| **Roles y permisos** | 3 roles: **`admin`**, **`ventas`**, **`produccion`** (matriz exacta en §3). |
| **Autenticación (MVP interno)** | Login simple con **`username` + `password`** en tabla `app_users` (texto plano por decisión explícita del dueño para máx. 3 usuarios internos; sin Supabase Auth ni SMTP en MVP). Usar RPC `SECURITY DEFINER` para el login y documentar la deuda de seguridad para Fase 2 (§4.3). |
| **Módulos heredados** | **Eliminar por completo** módulos demo/heredados: `chats`, `search` (mock), `inbox`, `list`, `space`, `calendar`, botones demo del panel de Complementos, `receipt` (comprobante ficticio) y plan de pagos simulado 30/40/20/10. |
| **Cotizaciones y Contratos** | **Solo adjuntar PDFs externos** (generados fuera del CRM) subidos a Supabase Storage, registrando metadatos (concepto/número, monto neto, IVA 19 % automático, total, estado). **Pagos quedan para Fase 2**; en Comercial mostrar solo el **total de cotizaciones aprobadas**. |
| **Etapas del pipeline** | **100 % dinámicas desde la tabla `stages`** en toda la app (Kanban, filtros, tarjetas, barra de progreso). Eliminar el mapeo rígido a 5 etapas por substrings. Incluir **editor de etapas** (solo `admin`). |
| **Técnico y Notificaciones** | **Todo persiste en Supabase**: Ficha técnica en `projects`, Pizarra en `projects` (imágenes subidas a Storage, no base64), Fotos terminadas y Diseños 3D en Storage privado + tablas en BD, y **Notificaciones reales** en BD (`notifications`). |
| **Git y Despliegue** | Inicializar **Git** en `~/crm` (sin secretos ni `.recovery/`). Despliegue objetivo: **VM propia con HTTPS** (Caddy sirviendo `dist/` estático, reemplazando `tools/serve.py` y `cloudflared`). |

---

## 2. Alcance funcional exacto del MVP

### 2.1 Pantallas que EXISTEN en el MVP

1. **`login`**: formulario limpio de Qbo Modular (`username` + `password`), sin credenciales precargadas ni botones SSO falsos. Persiste sesión en `localStorage` (`qboSessionV1`) y valida contra Supabase al iniciar.
2. **`home` (Inicio)**:
   - Barra de cuenta atrás de la próxima tarea pendiente con fecha de vencimiento real (`due_date`).
   - Carrusel de **notificaciones reales** (`notifications` donde `read = false`), con swipe para archivar (`PATCH read = true`).
   - Sección **Próximas tareas** (desde tabla `tasks`, filtrable por pendiente/completada).
   - Sección **Proyectos en curso** (desde tabla `projects` + `stages`, con barra de progreso calculada por `position / total_stages`).
3. **`projects` (Proyectos)**: lista real de proyectos desde BD con buscador en tiempo real, filtro por etapa dinámica, acceso al proyecto y botón crear (según rol).
4. **`kanban` (Tablero Kanban)**: columnas dinámicas ordenadas por `stages.position` con color de cada etapa. Permite mover proyectos entre etapas (drag & drop y selector táctil/tap para móvil). Al cambiar etapa, actualiza `projects.stage_id` y crea una notificación real.
5. **`contacts` (Contactos)** y **`contact` (Detalle de contacto)**:
   - Lista con búsqueda, crear, **editar** y borrar contacto (nombre, apellido, RUT, teléfono `+56`, email, empresa/dirección, notas).
   - En detalle: botones reales de **Llamar** (`tel:+56...`), **WhatsApp** (`https://wa.me/56...`), copiar teléfono, listado de proyectos del cliente y botón crear proyecto.
6. **`project` (Detalle de proyecto)**:
   - Cabecera con nombre, cliente (link a contacto), selector de **etapa dinámica** y acciones (editar datos básicos / eliminar según rol).
   - Pestaña **Técnico**:
     - **Ficha técnica** (`ficha`): editable en BD (superficie, melaminas, material cubierta, dirección, fecha visita, fecha instalación, alcance/notas) e imprimible (`@media print`).
     - **Diseño 3D** (`design3d`): listado de archivos reales en `designs` + subida real a Storage (`project-files`) + descarga/apertura con URL firmada + borrado. (Eliminar el SVG fijo de prueba.)
     - **Fotos terminadas**: galería real desde `project_photos` + subida real con compresión en canvas (máx. 1600 px, JPEG 0.82) a Storage (`project-files`) + lightbox + borrado.
   - Pestaña **Pizarra**:
     - Editor de notas persistido en BD (`projects.board_html`), sanitizado con **DOMPurify** (reemplazar el regex frágil `sanitizeBoardHTML`).
     - Insertar imagen sube el archivo a Storage (`project-files/<project_id>/board/...`) e inserta una referencia manejada por URL firmada (o ruta `storage://...` resuelta al renderizar), **nunca base64** en `localStorage` ni en la columna SQL.
   - Pestaña **Comercial** *(OCULTA por completo para rol `produccion`)*:
     - **Resumen**: total neto, IVA 19 % y total bruto de **cotizaciones aprobadas** (sin pagos simulados ni saldo ficticio).
     - **Cotizaciones**: crear/editar/borrar cotización adjuntando **PDF externo** (opcional o requerido al subir) en Storage `project-files/<project_id>/quotes/...`, registrando: número/concepto, monto neto (CLP), IVA 19 % calculado automáticamente, total, fecha y estado (`borrador`, `enviada`, `aprobada`, `rechazada`). Al aprobar/cambiar cotizaciones, actualizar `projects.approved_total` (o calcular desde `quotes`).
     - **Contratos**: subir **PDF firmado externo** a Storage `project-files/<project_id>/contracts/...`, ver/descargar vía URL firmada y borrar.
7. **`task` (Detalle de tarea)**: nombre, descripción real (texto plano escapado, sin HTML crudo), proyecto asociado, responsable (`app_users`), prioridad, fecha límite (`due_date`), estado (`pendiente` / `en_curso` / `completada`), editar y borrar. Sin subtareas/comentarios mock.
8. **`stages` (Editor de etapas — solo `admin`)**: crear etapa (nombre, color hex), editar nombre/color, reordenar (`position`), eliminar (bloquear eliminación si existen proyectos en esa etapa y pedir moverlos primero).
9. **`archive` (Notificaciones archivadas)**: listado real desde `notifications` (`read = true`), con opción de marcar como no leída.
10. **`settings` (Ajustes)**:
    - Perfil actual (nombre, username, rol en solo lectura), tema claro/oscuro, toggle de notificaciones locales, acceso a Archivadas, botón instalar PWA, botón **Cerrar sesión** real.
    - Sección **Equipo / Usuarios** *(solo `admin`)*: listar usuarios de `app_users`, crear usuario (`name`, `username`, `password`, `role`), cambiar rol, cambiar contraseña o activar/desactivar usuario.

### 2.2 Navegación (Dock inferior)

Mantener la ergonomía móvil del dock flotante, sin ítems muertos:
- **Inicio** (`home`)
- **Proyectos** (`projects`)
- **Kanban** (`kanban`) — *promovido al dock o accesible directamente sin popover lleno de toasts*
- **Contactos** (`contacts`)
- **Más / Ajustes** (`settings` — o menú compacto con: Ajustes, Editor de etapas [solo admin], Archivadas)
- **Botón `+` (Speed dial)**: Nuevo Contacto *(admin/ventas)*, Nuevo Proyecto *(admin/ventas)*, Nueva Tarea *(todos)*.

### 2.3 Lo que DEBE ELIMINARSE

- Pantallas y código de: `screenChats`, `screenSearch`, `screenInbox`, `screenList`, `screenSpace`, `screenCalendar`, `screenReceipt`, `screenContract` (generador ficticio), drawer lateral huérfano, sheets `more`/`create`/`apps`/`filter`/`new-quote` inalcanzables.
- Todo `web/js/data.js` con datos mock (`PROJECTS_PROGRESS`, `CHATS`, `SPACES`, `NOTIFICATIONS`, `COMMENTS`, `SUBTASKS`, `SEARCH_RESULTS`, `PEOPLE`, `SB_TEST_TASKS`, `SB_TEST_NOTIFICATIONS`).
- Carpeta `web/assets/icons/` (1.681 PNGs de ClickUp), `web/assets/svg/` (156 ilustraciones de ClickUp), y fuentes TTF/OTF no usadas (SF Pro, Google Sans, Roboto Serif, Plus Jakarta). Dejar solo **Inter** (woff2/ttf) e iconos PWA propios de Qbo Modular.
- Referencias a "ClickUp" en `index.html`, `manifest.webmanifest`, `sw.js`, `README.md`, `app.css` y pantalla de login.

---

## 3. Matriz de roles y permisos

| Capacidad | `admin` | `ventas` | `produccion` |
| --- | :---: | :---: | :---: |
| Ver Inicio, Proyectos, Kanban, Tareas | Sí | Sí | Sí |
| Ver / crear / editar Contactos | Sí | Sí | Solo lectura (nombre/teléfono/dirección del proyecto) |
| Borrar Contactos o Proyectos | Sí | No | No |
| Crear / editar datos básicos de Proyecto | Sí | Sí | No |
| Cambiar etapa de Proyecto (Kanban / detalle) | Sí | Sí | Sí |
| Ver / editar Ficha Técnica, Pizarra, Fotos, Diseño 3D | Sí | Sí | Sí |
| **Ver pestaña Comercial, precios, montos, Cotizaciones, Contratos** | **Sí** | **Sí** | **NO (oculto en toda la UI)** |
| Crear / editar / borrar Cotizaciones y Contratos PDF | Sí | Sí | No |
| Crear / editar / completar / borrar Tareas | Sí | Sí | Sí |
| Editor de etapas (`stages`) | **Sí** | No | No |
| Gestión de usuarios (`app_users`) | **Sí** | No | No |

> **Regla estricta para `produccion`:** ninguna tarjeta en Inicio, Proyectos, Kanban o Detalle de proyecto debe renderizar montos (`$`), cotizaciones ni la pestaña Comercial cuando `session.role === 'produccion'`.

---

## 4. Esquema de Base de Datos (Supabase nuevo y limpio)

Crear un archivo SQL idempotente en `supabase/schema.sql` y un archivo de datos iniciales en `supabase/seed.sql`.

### 4.1 Tablas principales (`supabase/schema.sql`)

```sql
-- Extensiones necesarias
create extension if not exists pgcrypto;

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
  id text primary key, -- slug ej. 'lead', 'visita', 'diseno', 'produccion', 'instalacion', 'entregado'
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

-- Índices recomendados
create index if not exists idx_projects_contact on public.projects(contact_id);
create index if not exists idx_projects_stage on public.projects(stage_id);
create index if not exists idx_quotes_project on public.quotes(project_id);
create index if not exists idx_tasks_project on public.tasks(project_id);
create index if not exists idx_tasks_due on public.tasks(due_date);
create index if not exists idx_notifications_read on public.notifications(read, created_at desc);
```

### 4.2 Storage Bucket (`project-files`)

Crear bucket privado `project-files` con políticas de lectura/escritura/borrado y convención estricta de rutas:
- Cotizaciones PDF: `<project_id>/quotes/<uuid>_<safe_filename>.pdf`
- Contratos PDF: `<project_id>/contracts/<uuid>_<safe_filename>.pdf`
- Diseños 3D: `<project_id>/designs/<uuid>_<safe_filename>`
- Fotos terminadas: `<project_id>/photos/<uuid>_<safe_filename>.jpg`
- Imágenes de pizarra: `<project_id>/board/<uuid>_<safe_filename>.jpg`

Validar en frontend antes de subir: tamaño máximo (10 MB para PDF/3D, 5 MB tras compresión para fotos) y MIME/extensión permitida.

### 4.3 Autenticación simple + RPC `login_user` y nota de seguridad

En `supabase/schema.sql`, proteger `app_users` para que el navegador no haga `SELECT * FROM app_users` con contraseñas innecesariamente, y exponer RPCs simples (`SECURITY DEFINER`):
- `login_user(p_username text, p_password text)` → retorna `{id, username, name, role}` si coincide y `active = true`, o vacío si falla.
- `list_team_members()` → retorna `{id, username, name, role, active, created_at}` (sin `password`) para asignación de tareas y pantalla de Equipo.
- `admin_upsert_user(...)` / `admin_toggle_user(...)` → usados solo desde la pantalla de Equipo (validando que `p_admin_id` corresponda a un `admin` activo en `app_users`).

> **Deuda de seguridad documentada (Fase 2):** Al no usar Supabase Auth (JWT) en el MVP, las tablas operativas (`contacts`, `projects`, `stages`, `quotes`, `contracts`, `designs`, `project_photos`, `tasks`, `notifications`) operan con políticas RLS abiertas al rol `anon` para el uso interno del equipo de 3 personas. **NUNCA** exponer la `service_role` / secret key en el frontend ni en Git. Si en Fase 2 se agregan clientes externos o crece el equipo, migrar a Supabase Auth + RLS basada en `auth.uid()` y `profiles.role`.

### 4.4 Seed inicial (`supabase/seed.sql`)

Insertar:
1. **Etapas estándar de Qbo Modular**:
   - `lead` ("Lead / Cotización", `#6B7280`, pos 1)
   - `visita` ("Visita técnica", `#3B82F6`, pos 2)
   - `diseno` ("Diseño 3D", `#8B5CF6`, pos 3)
   - `aprobado` ("Aprobado / Contrato", `#10B981`, pos 4)
   - `produccion` ("Producción", `#F59E0B`, pos 5)
   - `instalacion` ("Instalación", `#EC4899`, pos 6)
   - `entregado` ("Entregado", `#22C55E`, pos 7)
2. **Usuario Admin inicial**: `username: 'admin'`, `password: 'qbo2026'` (con instrucción visible al dueño para cambiarla desde Ajustes → Equipo tras el primer ingreso), `name: 'Administrador'`, `role: 'admin'`.

---

## 5. Arquitectura objetivo del proyecto (Vite + Vanilla ES Modules)

```text
~/crm/
├── .env.example                 # VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY
├── .gitignore                   # Ignora node_modules, dist, .env*, .supabase.local.json, .recovery/
├── package.json                 # vite, @supabase/supabase-js, lucide, dompurify, playwright (dev)
├── vite.config.js               # Base estática + build limpio a dist/
├── deploy/
│   ├── Caddyfile.example        # Reverse proxy HTTPS automático para la VM
│   └── README-deploy.md         # Pasos exactos para levantar en VM propia
├── supabase/
│   ├── schema.sql               # DDL completo + índices + RPCs + RLS + Storage policies
│   └── seed.sql                 # Etapas iniciales + usuario admin inicial
├── public/
│   ├── manifest.webmanifest     # Branding Qbo Modular
│   ├── sw.js                    # Service Worker (nunca cachea Supabase; network-first app shell)
│   └── icons/                   # Iconos PWA propios de Qbo Modular (SVG/PNG 192, 512, maskable)
├── index.html                   # Entry de Vite (título "Qbo Modular CRM", lang="es-CL")
├── src/
│   ├── main.js                  # Arranque, registro SW, carga de sesión, router y eventos
│   ├── styles/
│   │   ├── tokens.css           # Colores claro/oscuro, tipografía Inter
│   │   └── app.css              # Estilos migrados de web/css/app.css (limpiados de clases muertas)
│   ├── lib/
│   │   ├── supabase.js          # createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) + helpers Storage
│   │   ├── format.js            # fmtCLP, fmtRUT, fmtPhoneCL (+56), fmtDateCL, calcIVA19
│   │   ├── sanitize.js          # esc() + sanitizeHTML() con DOMPurify
│   │   ├── icons.js             # Wrapper fino sobre `lucide` (cero PNGs de ClickUp)
│   │   └── permissions.js       # can(role, action) según matriz §3
│   ├── state/
│   │   ├── store.js             # Estado centralizado + caché offline (snapshot lectura)
│   │   └── router.js            # Navegación con soporte de history/hash + pila móvil
│   ├── api/
│   │   ├── auth.js              # login_user, list_team_members, admin_upsert_user
│   │   ├── contacts.js          # CRUD contacts
│   │   ├── projects.js          # CRUD projects + cambio de etapa + ficha + pizarra
│   │   ├── stages.js            # CRUD + reorden stages
│   │   ├── commercial.js        # CRUD quotes + contracts + subida PDF a Storage
│   │   ├── media.js             # CRUD project_photos + designs + imágenes pizarra en Storage
│   │   ├── tasks.js             # CRUD tasks
│   │   └── notifications.js     # Leer, crear, marcar leída/no leída
│   ├── components/
│   │   ├── dock.js              # Dock inferior + speed dial (respeta roles)
│   │   ├── sheets.js            # Bottom sheets de formularios (contacto, proyecto, tarea, cotización, etapa, usuario)
│   │   ├── lightbox.js          # Visor de fotos
│   │   └── toast.js             # Feedback de éxito y ERROR real (sin fallos silenciosos)
│   └── screens/
│       ├── login.js
│       ├── home.js
│       ├── projects.js
│       ├── kanban.js
│       ├── contacts.js
│       ├── contact-detail.js
│       ├── project-detail.js    # Pestañas Técnico / Pizarra / Comercial (esta última oculta para produccion)
│       ├── ficha.js
│       ├── design3d.js
│       ├── task-detail.js
│       ├── stages.js            # Solo admin
│       ├── archive.js
│       └── settings.js          # Incluye gestión de equipo para admin
└── tests/
    └── e2e/
        └── mvp.spec.js          # Suite Playwright contra la app real
```

### Reglas de ingeniería obligatorias

1. **Cero fallos silenciosos:** toda escritura a Supabase espera confirmación (`await`) o revierte el estado optimista si falla, mostrando un toast de error claro al usuario.
2. **Cero XSS:** todo texto dinámico se escapa con `esc()`. La pizarra se sanitiza con `DOMPurify` (permitiendo solo etiquetas de formato seguras e `<img>` resueltas desde Storage).
3. **Formateo Chile:**
   - Moneda: `Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })`.
   - IVA: `19 %` (calculado también como columna generada en Postgres para garantizar consistencia).
   - Teléfonos: normalizar para `tel:` y `wa.me/56...`.
   - Fechas: almacenar siempre `date` / `timestamptz` ISO en BD y formatear a `es-CL` solo al renderizar (nunca guardar textos como `"Hoy"` o `"dd/mm/aaaa"` en BD).
4. **URLs firmadas eficientes:** generar URLs firmadas bajo demanda (al abrir un proyecto o descargar un PDF/imagen), **no** en el arranque global para todos los proyectos de la BD.

---

## 6. Plan de ejecución paso a paso (para el agente)

Ejecutar las fases **en orden estricto**, verificando cada fase antes de avanzar a la siguiente:

### Fase 0 — Higiene, Git y extracción de referencia
1. Detener/verificar que no queden secretos trackeables: crear `.gitignore` ignorando `node_modules/`, `dist/`, `.env`, `.env.*` (excepto `.env.example`), `.supabase.local.json`, `.recovery/`.
2. Inicializar repositorio Git (`git init`) y hacer un commit base limpio (sin secretos ni `.recovery/`).
3. Inspeccionar `.recovery/sesion-clickup-2026-12-05.json.gz` (solo lectura) para extraer el diseño/comportamiento exacto del **Kanban** y del **Editor de etapas** como referencia visual/UX.

### Fase 1 — Esquema Supabase y Storage
1. Escribir `supabase/schema.sql` y `supabase/seed.sql` según §4.
2. Solicitar al dueño (o usar las credenciales del **nuevo proyecto Supabase** que el dueño provea en `.env`) la ejecución de `schema.sql` y `seed.sql` y la creación del bucket privado `project-files`.
3. Verificar conectividad con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (confirmar que `stages` devuelve las 7 etapas y `login_user('admin', 'qbo2026')` funciona).

### Fase 2 — Scaffolding Vite + Rebrand + Limpieza de assets
1. Inicializar `package.json` con `vite`, `@supabase/supabase-js`, `lucide`, `dompurify` y `playwright` (devDependency).
2. Eliminar `web/assets/icons/`, `web/assets/svg/` y fuentes no usadas; conservar solo **Inter**.
3. Crear iconos PWA propios de **Qbo Modular** (SVG simple geométrico/modular + PNG 192/512) y actualizar `manifest.webmanifest`, `index.html` y `sw.js` (sin ninguna mención a ClickUp).
4. Migrar y depurar `app.css` a `src/styles/`, manteniendo el look & feel móvil oscuro/claro y `@media print`.

### Fase 3 — Núcleo: Auth simple, Roles, Router, API y Store
1. Implementar `src/lib/*` (`supabase.js`, `format.js`, `sanitize.js`, `icons.js`, `permissions.js`).
2. Implementar `src/api/*` para todas las tablas y Storage (subida con validación + URLs firmadas bajo demanda + compresión de imágenes).
3. Implementar `src/state/store.js` (con snapshot offline en `localStorage` solo como respaldo de lectura) y `src/state/router.js`.
4. Implementar `src/screens/login.js` y el guard de sesión: si no hay sesión válida, solo se puede ver `login`.

### Fase 4 — Pantallas del MVP (sin mocks)
1. **Inicio** (`home.js`): cuenta atrás de próxima tarea real, carrusel de notificaciones reales con swipe para archivar, próximas tareas, proyectos en curso con barra de progreso dinámica.
2. **Contactos** (`contacts.js`, `contact-detail.js`): CRUD completo (incluyendo **editar** contacto), validación de RUT/teléfono `+56`, acciones Llamar / WhatsApp / Copiar.
3. **Proyectos y Kanban** (`projects.js`, `kanban.js`, `stages.js`): lista filtrable por etapas dinámicas, tablero Kanban con cambio de etapa persistente (que genera notificación), y Editor de etapas exclusivo para `admin`.
4. **Detalle de Proyecto** (`project-detail.js`, `ficha.js`, `design3d.js`):
   - Pestaña **Técnico**: Ficha editable en BD + impresión; Diseño 3D con subida real a Storage; Fotos terminadas con subida real comprimida + lightbox + borrado.
   - Pestaña **Pizarra**: edición rica sanitizada con DOMPurify + subida de imágenes a Storage.
   - Pestaña **Comercial** *(oculta para `produccion`)*: Cotizaciones con subida de PDF externo + cálculo CLP/IVA 19 % + total aprobado; Contratos con subida de PDF firmado externo.
5. **Tareas y Notificaciones** (`task-detail.js`, `archive.js`): CRUD completo de tareas en BD con asignación a miembro del equipo y notificaciones archivadas reales.
6. **Ajustes y Equipo** (`settings.js`): perfil, tema, PWA, cerrar sesión y CRUD de usuarios internos para `admin`.

### Fase 5 — Despliegue en VM propia con HTTPS
1. Crear `deploy/Caddyfile.example` y `deploy/README-deploy.md` con instrucciones claras para:
   - Compilar `npm run build` → `dist/`.
   - Servir `dist/` con Caddy en HTTPS automático (con `try_files {path} /index.html` y cabeceras `Cache-Control: no-store` para `index.html` y `sw.js`).
   - Retirar `tools/serve.py` y el túnel `cloudflared`.
2. Actualizar `README.md` reflejando la nueva arquitectura, comandos (`npm run dev`, `npm run build`, `npm run test:e2e`) y configuración de `.env`.

### Fase 6 — Verificación automatizada (Playwright E2E)
Escribir y ejecutar `tests/e2e/mvp.spec.js` antes de dar el trabajo por terminado.

---

## 7. Criterios de aceptación (Definition of Done)

El otro modelo **no puede dar por finalizado el MVP** hasta que TODOS estos puntos pasen con evidencia:

- [ ] **Build limpio:** `npm run build` termina con código 0 y sin errores de módulos.
- [ ] **Cero rastros de ClickUp ni mocks:** `grep -ri "clickup" index.html public/ src/` devuelve 0 resultados; no existen datos mock hardcodeados en `src/`.
- [ ] **Assets limpios:** el repo ya no contiene los 1.681 PNGs ni 156 SVGs del APK de ClickUp; toda la iconografía renderiza vía Lucide.
- [ ] **Login y roles verificados (Playwright):**
  - Login fallido muestra error claro; login exitoso con `admin`, `ventas` y `produccion` carga la app.
  - Con rol `produccion`: la pestaña Comercial, montos `$`, cotizaciones, contratos, Editor de etapas y Gestión de equipo **no existen en el DOM**.
  - Con rol `ventas`: puede crear contactos, proyectos y cotizaciones PDF, pero no accede a Editor de etapas ni Gestión de equipo ni puede borrar proyectos.
  - Con rol `admin`: accede a todo, incluyendo crear/reordenar etapas y crear/desactivar usuarios.
- [ ] **Persistencia real tras recarga (`page.reload()`):**
  - Crear y editar un contacto → persiste tras recargar.
  - Crear un proyecto y moverlo de etapa en Kanban → persiste tras recargar y genera una notificación real.
  - Editar Ficha técnica y Pizarra → persiste en BD tras recargar (incluso limpiando `localStorage` de caché).
  - Subir una foto terminada, un archivo 3D, un PDF de cotización (verificando neto + IVA 19 % = total en CLP) y un PDF de contrato → todos suben a Storage y se abren tras recargar.
  - Crear y completar una tarea → persiste tras recargar.
  - Archivar una notificación → desaparece de Inicio y aparece en Archivadas tras recargar.
- [ ] **Cero errores en ejecución:** 0 errores de consola (`console.error`), 0 `pageerror`, 0 respuestas HTTP ≥ 400 durante todo el recorrido E2E.
- [ ] **Seguridad básica de repo:** `git status` y `git log` no contienen `.env`, `.supabase.local.json`, claves secretas ni `.recovery/`.
