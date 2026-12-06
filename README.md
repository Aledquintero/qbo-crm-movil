# Qbo Modular CRM

PWA móvil-first para la gestión interna de proyectos de mobiliario a medida de **Qbo Modular (Chile)**.

## Stack

- **Frontend:** Vanilla JavaScript (ES Modules) + Vite
- **UI / Iconos:** CSS propio (`src/styles/app.css`) + `lucide` + fuente `Inter`
- **Backend / Datos:** Supabase (`@supabase/supabase-js`: PostgREST, RPCs, Storage privado `project-files`)
- **Seguridad HTML:** `dompurify`
- **Tests E2E:** Playwright

## Configuración

1. Crea `.env` a partir de `.env.example`:
   ```bash
   cp .env.example .env
   ```
2. Completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Ejecuta `supabase/schema.sql` y `supabase/seed.sql` en tu proyecto Supabase.
4. Instala dependencias:
   ```bash
   npm install
   ```

## Comandos

- `npm run dev` — servidor de desarrollo Vite
- `npm run build` — build de producción en `dist/`
- `npm run preview` — vista previa local de `dist/`
- `npm run test:e2e` — ejecuta la suite Playwright E2E (`tests/e2e/mvp.spec.js`)

## Despliegue

Consulta [deploy/README-deploy.md](./deploy/README-deploy.md) y [deploy/Caddyfile.example](./deploy/Caddyfile.example) para servir `dist/` con HTTPS automático mediante Caddy.
