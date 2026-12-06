# Qbo Modular CRM (Chile)

PWA móvil del CRM de proyectos de mobiliario a medida de **Qbo Modular**, construida sobre la
interfaz original del prototipo (`web/css/app.css`, pantallas, dock y la iconografía existente),
ahora con datos reales y persistentes en **Supabase** (proyecto nuevo y limpio). Sin mocks.

## Ejecutar localmente

```bash
python3 tools/serve.py 8080     # sirve web/ en http://localhost:8080
# o: npm run serve
```

Ingreso inicial: usuario `admin`, contraseña `qbo2026` (**cámbiala** en Ajustes → Equipo
tras el primer ingreso; ver `supabase/seed.sql`).

## Pruebas E2E (Playwright)

```bash
npm install                       # solo @playwright/test (dev)
npx playwright install --only-shell chromium
npm run test:e2e                  # levanta tools/serve.py en :8081 y corre tests/e2e/mvp.spec.js
```

La suite verifica login y roles, persistencia tras recarga (contacto, proyecto, ficha,
pizarra, foto, diseño 3D, cotización PDF con IVA 19 %, contrato, tarea), Kanban → notificación
→ archivar, editor de etapas y que `produccion` no ve la pestaña Comercial ni montos.
Los datos creados por la suite usan el marcador `qbo<random>` en los nombres: al terminar,
bórralos de Supabase (tablas + bucket) para dejar la base de producción limpia.

## Estructura

```
web/                    Frontend vanilla (HTML/CSS/JS, sin build) — lo que se sirve
  js/supabase.js        Cliente REST + Storage + carga/mapeo de datos reales
  js/data.js            Contenedores vacíos al inicio (se llenan desde Supabase)
  js/app.js             Router, sesión/roles, pantallas y formularios
  js/icons.js, apps.js  Iconografía original conservada
  js/vendor/purify.min.js  DOMPurify vendorizado (saneamiento de la pizarra)
supabase/
  schema.sql            Tablas, RPCs (login_user, equipo), RLS y bucket privado project-files
  seed.sql              7 etapas estándar + usuario admin inicial
tests/e2e/              Suite Playwright contra la app real
deploy/                 Caddyfile + guía para servir web/ con HTTPS en la VM
tools/serve.py          Servidor estático local (no-store en textos)
```

## Roles

| Capacidad | admin | ventas | produccion |
| --- | :---: | :---: | :---: |
| Ver inicio, proyectos, Kanban, tareas | ✓ | ✓ | ✓ |
| Contactos (crear/editar; borrar solo admin) | ✓ | ✓ | solo lectura |
| Datos básicos de proyecto; borrar solo admin | ✓ | ✓ | — |
| Cambiar etapa, ficha, pizarra, fotos, 3D, tareas | ✓ | ✓ | ✓ |
| Comercial: montos, cotizaciones y contratos PDF | ✓ | ✓ | **oculto en toda la UI** |
| Editor de etapas y gestión de equipo | ✓ | — | — |

## Notas de seguridad (MVP interno)

- Login simple `username + password` contra `app_users` vía RPC `SECURITY DEFINER`
  (texto plano por decisión del MVP para máx. 3 usuarios internos; deuda para Fase 2:
  migrar a Supabase Auth + RLS por `auth.uid()`).
- Las tablas operativas usan políticas RLS abiertas al rol `anon` para este MVP interno.
  La clave `secret`/`service_role` **nunca** va en el frontend ni en git.
- El bucket `project-files` es privado; los archivos se abren con URLs firmadas bajo demanda.
