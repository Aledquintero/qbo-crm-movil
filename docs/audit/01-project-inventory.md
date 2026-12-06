# 01 · Inventario del proyecto — CRM Qbo Modular

> Auditoría integral, etapa 1 (solo comprensión, sin propuestas).
> Fecha: 2026-12-06 · Alcance: `~/crm` + proyecto Supabase vinculado (solo lectura de conteos con la clave publicable).
> No se modificó ningún archivo del proyecto; este documento es el único archivo creado.

---

## 0. Resumen ejecutivo

| Aspecto | Estado real observado |
| --- | --- |
| Qué es | PWA móvil *vanilla* (HTML/CSS/JS sin build) que nació como **clon visual de ClickUp Mobile** y se reorientó a **CRM de proyectos de mobiliario a medida** para Qbo Modular. |
| Backend | No hay backend propio. El frontend habla directo con **Supabase** (PostgREST + Storage) usando la clave publicable. |
| Datos | Mezcla de **datos reales** (Supabase: contactos, proyectos, etapas, cotizaciones), **datos de prueba** de respaldo y **datos mock hardcodeados** (`data.js`). |
| Autenticación | **Inexistente.** La pantalla de login es decorativa. |
| Autorización | RLS en Supabase con políticas abiertas (`anon` puede leer/escribir varias tablas). |
| Tests | **Ninguno** en el repositorio. |
| Control de versiones | **No es un repositorio git.** |
| Exposición | Actualmente servido en `:8080` y **publicado en Internet** vía túnel Cloudflare (`PUBLIC_URL.txt`). |
| Hallazgo crítico de contexto | El código actual **no coincide** con el último estado descrito en el historial de desarrollo (faltan Kanban, editor de etapas y la eliminación de mocks). Ver §10. |

---

## 1. Estructura del repositorio

```
~/crm/                              (no es repo git; 1.872 archivos, ~54 MB)
├── README.md                       Descripción (todavía como "ClickUp UI clone")
├── DESIGN.md                       Guía visual: tokens, layout medido, animaciones, flujo pixelmatch
├── run.sh                          Arranca tools/serve.py en :8080
├── PUBLIC_URL.txt                  URL pública del túnel trycloudflare activo
├── .gitignore                      Ignora .supabase.local.json y .recovery/ (sin repo git que lo use)
├── .supabase.local.json            URL + clave publicable + **clave secreta** de Supabase (texto plano)
├── .opencode/skills/ui-stacks-components/SKILL.md   Sistema de componentes para agentes IA
├── .recovery/sesion-clickup-2026-12-05.json.gz      Export (37 MB) de la sesión de IA que construyó la app
├── supabase/
│   └── tasks-table.sql             DDL de `tasks` + políticas RLS abiertas (pendiente de ejecutar)
├── tools/
│   ├── serve.py                    Servidor estático con Cache-Control: no-store en textos
│   ├── run_tunnel.py               Lanza cloudflared y escribe PUBLIC_URL.txt
│   ├── seed_tasks.py               Siembra 5 tareas con la clave **secreta**
│   ├── shoot.py                    Capturas Playwright (362×686 @2x)
│   ├── compare.py                  Pixelmatch contra capturas de referencia
│   ├── recover_assets.py           Reconstruye web/assets desde el APK de ClickUp
│   └── __pycache__/                Artefacto compilado
└── web/                            ← la aplicación (raíz servida)
    ├── index.html                  Shell: #app + carga de 5 scripts + registro del SW
    ├── manifest.webmanifest        PWA (nombre "ClickUp — UI Clone")
    ├── sw.js                       Service Worker (cache `clickup-clone-v92`)
    ├── css/app.css                 2.600 líneas / 129 KB: design system claro/oscuro + print
    ├── js/icons.js                 353 l. Mapa semántico → atlas de iconos PNG
    ├── js/apps.js                  137 l. Iconos SVG de apps y glifos del dock
    ├── js/supabase.js              235 l. Cliente REST, carga y mapeo de datos
    ├── js/data.js                  241 l. Datos mock y constantes (estados, prioridades…)
    ├── js/app.js                   2.772 l. / 152 KB: estado, router, TODAS las pantallas y eventos
    └── assets/
        ├── fonts/  (5 TTF/OTF, ~16 MB; solo se usa Inter)
        ├── icons/  (1.681 PNG extraídos del APK de ClickUp)
        ├── svg/    (≈156 ilustraciones de ClickUp)
        └── pwa/    (iconos 180/192/512/maskable)
```

Observaciones estructurales:

- **Toda la lógica de la app vive en un solo archivo** (`app.js`), con variables globales compartidas entre scripts (`state`, `TASKS`, `CONTACTS`, `CONTACT_PROJECTS`, `CITATIONS`, `fmtMoney`…). El orden de carga en `index.html` es un contrato implícito: `icons → apps → supabase → data → app`.
- Más del 95 % del peso del repo son **assets extraídos del APK de ClickUp** (fuentes, iconos, ilustraciones). Varias fuentes (SF Pro, Google Sans, Roboto Serif, Plus Jakarta) no se usan según `DESIGN.md`.
- No existe `package.json`, ni linters, ni bundler, ni CI, ni entornos (dev/prod).

---

## 2. Frameworks y tecnologías

| Capa | Tecnología | Notas |
| --- | --- | --- |
| UI | HTML + CSS + JavaScript ES2020+ *vanilla* | Render por *template strings* → `app.innerHTML`. Sin framework, sin módulos ES. |
| Estilos | CSS propio con *custom properties* | Tema `data-theme="dark"/"light"`; efecto *glass*; `@media print` para PDFs. |
| PWA | Web App Manifest + Service Worker | Network-first para HTML/JS/CSS, cache-first para assets; Supabase excluido del cache. |
| Datos | Supabase PostgREST (`fetch` directo) + Storage (URLs firmadas) | Sin `supabase-js`. |
| Persistencia local | `localStorage` | Preferencias, pizarra, overrides de ficha, snapshot de BD. |
| Herramientas | Python 3 (servidor, túnel, seeds), Playwright, Pillow, pixelmatch | Dependencias Python no declaradas (sin `requirements.txt`). |
| Exposición | `cloudflared` quick tunnel | URL efímera `*.trycloudflare.com`. |
| Diseño | Patrones de UI Stacks reimplementados en vanilla | Documentados en `DESIGN.md` y en la skill de `.opencode`. |

---

## 3. Arquitectura

### 3.1 Vista general

```mermaid
flowchart LR
  subgraph Cliente["Navegador / PWA instalada"]
    HTML["index.html"] --> ICONS["icons.js"]
    HTML --> APPS["apps.js"]
    HTML --> SB["supabase.js"]
    HTML --> DATA["data.js (mocks)"]
    HTML --> APP["app.js (estado + router + pantallas + eventos)"]
    APP --> LS[("localStorage")]
    SW["sw.js"] -.cache.-> HTML
  end
  subgraph Host["VM local"]
    SERVE["tools/serve.py :8080"]
    TUN["cloudflared"]
  end
  subgraph Supabase["Supabase (rwbsjjdtufmijvxztfgq)"]
    REST["PostgREST /rest/v1"]
    STO["Storage bucket project-files (privado)"]
  end
  Internet(("Internet")) --> TUN --> SERVE --> HTML
  SB -- "clave publicable (anon)" --> REST
  SB -- "URLs firmadas 1 h" --> STO
  SEED["tools/seed_tasks.py"] -- "clave SECRETA" --> REST
```

### 3.2 Frontend (app.js)

- **Estado global** único `state` (≈45 claves) mutado directamente; sin store ni reactividad. Cada cambio llama a `render()`.
- **Router en memoria**: pila `state.stack` con `go()`, `back()` y `tab()`. No usa URL/hash (no hay deep links ni botón atrás del navegador). Excepción: `?screen=&kid=&id=&apps=1` solo para capturas.
- **Render**: `render()` elige `screenX()` por `route().screen`, concatena overlays (panel de apps, popover, drawer, bottom sheet) y re-escribe todo `#app`. Extrae el dock con un parser de `<div>` por regex para colocarlo al final.
- **Eventos**: un único listener delegado de `click` sobre `#app` que despacha por `data-act="accion[:param]"` (~90 acciones en un `switch`/cadena de `if`). `afterRender()` re-engancha listeners específicos (buscadores, gestos de swipe, long-press, editor de pizarra, subida de archivos, contador regresivo).
- **Escritura de datos**: patrón *optimista* — se muta el array en memoria, se re-renderiza y se llama `persist()` *fire-and-forget*.

### 3.3 Capa de datos (supabase.js)

```mermaid
sequenceDiagram
  participant UI as app.js (arranque)
  participant L as loadCoreData()
  participant API as Supabase REST
  participant LS as localStorage
  UI->>L: await loadCoreData()
  L->>API: 9 GET en paralelo (contacts, projects, stages, quotes, contracts, designs, notifications, tasks, activities)
  alt red OK
    API-->>L: filas
    L->>LS: qboDbSnapshotV1 = raw
  else error de red / HTTP en contacts o projects
    L->>LS: lee qboDbSnapshotV1
  end
  L->>L: applyCoreData(raw)
  Note over L: si contacts vacío → return false → se queda con mocks de data.js
  L->>API: POST storage/sign por cada contrato y diseño (secuencial)
  L-->>UI: reemplaza CONTACTS, CONTACT_PROJECTS, TASKS, CITATIONS; state.dbLoaded = true
  UI->>UI: render()
```

- `sbRequest(path, opts)`: wrapper de `fetch` con `apikey` + `Bearer` de la clave publicable; lanza `Error('Supabase <status>: …')` si no es 2xx.
- `persist(path, opts)`: **solo escribe si `state.dbLoaded`**; los errores van a `console.warn` y **no se informan al usuario ni se revierte el estado**.
- `sbStageIndex(id)`: mapea los ids de etapa de BD (9 etapas) a 5 etapas visuales por coincidencia de substrings (`instalaci`, `entrega`, `producci`, `compra`, `dise`, `contrato`…).

### 3.4 Backend

No hay servidor de aplicación, funciones edge, ni lógica de negocio del lado servidor visible en el repo. Toda regla de negocio (saldos, % de pagos, IVA, contrato) se calcula en el cliente. Lo único "servidor" es `tools/serve.py` (estático).

---

## 4. Base de datos, modelos y relaciones

### 4.1 Fuentes de información

- Uso en el código (`supabase.js`, `app.js`, `tools/seed_tasks.py`, `supabase/tasks-table.sql`).
- Esquema OpenAPI registrado en la sesión de desarrollo exportada en `.recovery/` (no verificado de nuevo en esta auditoría).
- Conteos actuales verificados hoy con la clave publicable (HEAD con `count=exact`, sin leer contenido).

### 4.2 Tablas que usa la app

| Tabla | Columnas relevantes (usadas o conocidas) | Filas visibles con clave publicable (hoy) | Uso en la app |
| --- | --- | --- | --- |
| `contacts` | id (text), name, surname, company, title, phone, email, status, city, address, rut, last_contact, created_at | 3 | Leer, crear, borrar |
| `projects` | id, company (=nombre), contact_id, stage, status, priority, value, tipo, melaminas[], material_cubierta, direccion, anotaciones, rep, email, close_date, fecha_visita, fecha_instalacion, created_at | 6 | Leer, crear, borrar, cambiar etapa, actualizar `value` |
| `stages` | id (slug), name, color, position, deadline_days, kind | 9 | Solo lectura (selector de etapa) |
| `quotes` | id, project_id, numero, fecha (dd/mm/aaaa texto), neto, iva, total, estado (`aprobado`/`pendiente`), filename, storage_path | 6 | Leer, crear, editar |
| `contracts` | id, project_id, filename, storage_path, created_at | 0 | Lectura + URL firmada |
| `designs` | id, project_id, filename, storage_path, created_at | 0 | Lectura + URL firmada |
| `notifications` | id, message, project_id, read, created_at | **0 (RLS oculta las filas)** | Lectura; PATCH `read=true` al archivar |
| `activities` | id, contact_id, project_id, type, body (JSON en texto), created_at | **0 (RLS oculta las filas)** | Respaldo de tareas (`type='tarea'`) |
| `tasks` | (definida en `supabase/tasks-table.sql`) | **404 — la tabla no existe** | Leer, crear, PATCH estado |

### 4.3 Tablas existentes en Supabase no usadas por esta app

Según el esquema registrado en la sesión de desarrollo: `app_config`, `app_users` (id, nombre, username, **password**, rol, estado), `catalogos`, `customers`, `files`, `payment_receipts`, `payments`, `project_files`, `project_photos`, `role_permissions`, `rules`, `settings`, `team`, `user_preferences`. Parecen pertenecer a **otro sistema previo** que comparte la base. Hoy `app_users` devuelve **2 filas con la clave publicable** (no se leyó su contenido).

Bucket de Storage: `project-files` (privado). Convención de rutas: `<project_id>/{quotes|contracts|designs|...}/<id>_<filename>`.

### 4.4 Modelo relacional inferido

```mermaid
erDiagram
  CONTACTS ||--o{ PROJECTS : "contact_id"
  STAGES ||--o{ PROJECTS : "stage (slug)"
  PROJECTS ||--o{ QUOTES : "project_id"
  PROJECTS ||--o{ CONTRACTS : "project_id"
  PROJECTS ||--o{ DESIGNS : "project_id"
  PROJECTS ||--o{ NOTIFICATIONS : "project_id"
  PROJECTS ||--o{ TASKS : "project_id (FK on delete set null)"
  PROJECTS ||--o{ ACTIVITIES : "project_id"
  CONTACTS ||--o{ ACTIVITIES : "contact_id"
  PROJECTS ||--o{ PAYMENTS : "project_id (no usado)"
  PAYMENTS ||--o{ PAYMENT_RECEIPTS : "payment_id (no usado)"
  PROJECTS ||--o{ PROJECT_PHOTOS : "project_id (no usado)"
```

### 4.5 Modelo en memoria (frontend)

| Global | Forma | Origen |
| --- | --- | --- |
| `CONTACTS[]` | `{id, name, phone, email, role, initials, color, …}` | BD o mock |
| `CONTACT_PROJECTS{contactId: Project[]}` | `{kid (=id BD), id:'proyectos' (fijo), name, address, budget, stage(0-4), stageId, stageName, active, surface, materials, scope, delivery…}` | BD o mock |
| `TASKS[]` | `{id, name, status, priority, due (texto), dueISO, dueCls, projects:['proyectos'], assignees, tags, description(HTML)…}` | `tasks` → `activities` → `SB_TEST_TASKS` → mock |
| `CITATIONS[]` | Notificaciones del carrusel de Inicio | `notifications` → `SB_TEST_NOTIFICATIONS` → mock |
| `state.extraQuotes{kid: Quote[]}` | `{label, sub, pill, cls, amount, dbId}` | `quotes` |
| `state.dbContracts`, `state.designFiles`, `state.photos`, `state.notes`, `state.boardImages` | por `kid` | BD (firmado) / memoria / localStorage |
| `PROJECTS_PROGRESS`, `SPACES`, `CHATS`, `NOTIFICATIONS`, `COMMENTS`, `SUBTASKS`, `SEARCH_RESULTS`, `PEOPLE` | constantes | **Siempre mock** |

Observaciones de modelo:

- Hay **dos identificadores de proyecto**: `kid` (id real) e `id` (siempre `'proyectos'` para datos de BD, heredado de las "listas" de ClickUp). Muchos `find` usan `kid || id`, con *fallback* silencioso al primer proyecto.
- Proyectos sin `contact_id` válido se **asignan en silencio al primer contacto**.
- Fechas mezcladas: `date` ISO, texto `dd/mm/aaaa` (`quotes.fecha`) y etiquetas legibles (`due_label` "Hoy", "5 dic") **persistidas en BD**.
- Montos: `fmtMoney` usa `es-MX`; teléfonos de ejemplo +52; pero el cálculo de IVA usa **19 %** (Chile) y contactos tienen `rut`. País/moneda de operación no definidos.
- IDs generados en cliente (`CON`/`PRY`/`QUO`/`ACT` + `Date.now()` base36; tareas `t-…`).

---

## 5. Autenticación y permisos

| Elemento | Realidad |
| --- | --- |
| Login (`screenLogin`) | Formulario precargado (`quim@qbomodular.com` / `clickupclone`); "Continuar" y SSO Google/Microsoft/Apple solo navegan a Inicio. No hay validación. |
| Sesión | No existe. "Cerrar sesión" solo muestra la pantalla de login; al recargar se vuelve a Inicio. |
| Identidad del usuario | Constante `ME` en `data.js` + override editable en `localStorage` (`qboPrefsV1.profile`). |
| Roles | Ninguno en la app. (Existen `app_users`, `role_permissions` en BD de otro sistema.) |
| Supabase Auth | No se usa. Todas las peticiones van como rol `anon`. |
| RLS | Activa, pero con políticas `using (true) with check (true)` para `anon` en tablas del CRM (según la sesión de desarrollo, POST/DELETE anónimos devuelven 201/204). `tasks-table.sql` amplía esto a `contacts, projects, quotes, contracts, notifications, tasks`. |
| Claves | Publicable embebida en `web/js/supabase.js` (esperable). **Secreta** en `.supabase.local.json`, usada por `tools/seed_tasks.py`, y también presente en texto plano dentro de `.recovery/…json.gz`. |

Consecuencia observada: cualquiera con la URL pública puede leer y modificar los datos del CRM, y la tabla `app_users` (con columna `password`) es legible con la clave publicable.

---

## 6. Integraciones y servicios externos

| Servicio | Cómo se usa | Estado |
| --- | --- | --- |
| Supabase PostgREST | CRUD directo desde el navegador | Activo |
| Supabase Storage | Solo **lectura** vía URLs firmadas (1 h) de contratos y diseños | Activo (bucket vacío). **No hay subida**. |
| WhatsApp | Enlace `https://wa.me/<dígitos>` en la ficha de contacto | Activo (enlace) |
| Teléfono | Enlace `tel:` | Activo (enlace) |
| Portapapeles | Copiar número | Activo |
| Impresión del navegador | `window.print()` + `@media print` para ficha, contrato y comprobante ("Descargar PDF") | Activo |
| Google Maps | Solo un icono decorativo junto a la dirección | **No implementado** |
| Cloudflare Tunnel | Exposición pública de la VM | Activo, URL efímera |
| SketchUp / cotizador externo | Mencionados en el historial como futuro | No implementado |
| Email, pagos, push | — | No existen |

---

## 7. Pantallas, módulos y componentes

### 7.1 Mapa de navegación

```mermaid
flowchart TD
  DOCK["Dock: Inicio · Proyectos · Contactos · Complementos · +"]
  DOCK --> HOME["home"]
  DOCK --> PROJS["projects"]
  DOCK --> CONTS["contacts"]
  DOCK --> APPSP["Panel Complementos"]
  DOCK --> SPEED["+ Speed dial: Contacto / Proyecto / Tarea"]
  HOME --> TASK["task (detalle demo)"]
  HOME --> PROJ["project"]
  PROJS --> PROJ
  CONTS --> CONT["contact"]
  CONT --> PROJ
  CONT --> CHATS["chats (mock)"]
  PROJ --> FICHA["ficha"]
  PROJ --> D3D["design3d"]
  PROJ --> CONTR["contract"]
  PROJ --> REC["receipt"]
  PROJ --> CONT
  APPSP --> SETT["settings"]
  SETT --> ARCH["archive"]
  SETT --> LOGIN["login (decorativo)"]
  KEY["Ctrl+K o /"] --> SEARCH["search (mock)"]
  ORPHAN["Solo por ?screen= (sin acceso en UI)"] -.-> LIST["list"]
  ORPHAN -.-> SPACE["space"]
  ORPHAN -.-> CAL["calendar"]
  ORPHAN -.-> INBOX["inbox"]
```

### 7.2 Inventario de pantallas (19 rutas en `render()`)

| Ruta | Función | Fuente de datos | Estado real |
| --- | --- | --- | --- |
| `home` | Barra de cuenta atrás, carrusel de notificaciones (swipe para archivar), "Próximas tareas", "Proyectos en curso" | TASKS/CITATIONS (BD o prueba) + **`PROJECTS_PROGRESS` mock** | Parcial: el panel de proyectos es siempre mock y al tocarlo abre el primer proyecto. |
| `projects` | Lista de "Proyectos activos" con buscador | **`PROJECTS_PROGRESS` mock** | No refleja la BD. |
| `contacts` | Contactos agrupados por mes (heurística sobre fecha de cierre, años 2026/2027 fijos) | CONTACTS (BD) | Funcional; criterio de agrupación provisional. |
| `contact` | Avatar, teléfono copiable, Llamar/WhatsApp, tarjetas de proyectos, + proyecto | BD | Funcional (sin edición). |
| `project` | Barra de etapas; pestañas deslizables Técnico / Pizarra / Comercial | BD + localStorage + memoria | Parcial (ver §8). |
| `ficha` | Ficha técnica imprimible + editar | BD + override en localStorage | Parcial: la edición no llega a BD. |
| `design3d` | Vista previa SVG fija + lista de archivos | `designs` (firmado) + memoria | Subida solo en memoria. |
| `contract` | Contrato generado desde cotizaciones aprobadas + enlace a archivo | quotes + contracts | Documento "virtual"; fecha = hoy. |
| `receipt` | Comprobante de pago imprimible | Calculado | Ficticio (pagado = índice < etapa). |
| `archive` | Notificaciones archivadas en la sesión | memoria | No persiste. |
| `settings` | Perfil, tema, notificaciones, archivadas, instalar PWA, cerrar sesión | localStorage | Funcional localmente. |
| `chats` | Lista de chats con filtros | **mock `CHATS`** | Demo; abrir chat = toast. |
| `search` | Buscador con recientes y resultados | **mock `SEARCH_RESULTS`** | Demo; no busca datos reales. |
| `task` | Detalle de tarea (campos, subtareas, archivos, comentarios) | Nombre/estado reales; resto **mock** | Demo. |
| `inbox`, `list`, `space`, `calendar` | Heredadas del clon | mock | Inalcanzables desde la UI. |
| `login` | Login falso | — | Decorativo. |

### 7.3 Overlays / hojas inferiores (`sheetHTML`)

`new-contact`, `new-project`, `new-task` (con *picker* de contacto/proyecto), `edit-ficha`, `edit-quote`, `project-stage`, `edit-profile`, `confirm-delete` (long-press 450 ms en contacto/proyecto), `create`, `more`, `apps`, `filter` (estos cuatro solo muestran *toasts*), `new-quote` (inalcanzable). Además: drawer lateral (sin botón que lo abra), panel de Complementos (Documentos, Paneles, Formularios, Planner, Kanban → todos solo *toast* "Abriendo…"), popover "Impacta en", lightbox de fotos.

### 7.4 Componentes reutilizables (funciones)

`dockHTML`, `xSearchHTML/bindXSearch` (expanding search), `taskRow`, `avatar/avatarStack`, `statusPill`, `prioIcon`, `spec`, `lightboxHTML`, `boardPreviewHTML` (markdown→HTML), `sanitizeBoardHTML`, `toast`. Sistema visual documentado en `DESIGN.md` y `.opencode/skills/ui-stacks-components/SKILL.md`.

---

## 8. Funcionalidades y su estado real

Leyenda: ✅ persiste en Supabase · 🟡 solo local (memoria/localStorage) o parcial · 🔴 simulado/decorativo · ⛔ ausente

| Dominio | Funcionalidad | Estado | Detalle |
| --- | --- | --- | --- |
| Contactos | Listar | ✅ | Límite 500, sin paginación. |
| | Crear (nombre + teléfono) | ✅ | Sin validación de formato; id generado en cliente. |
| | Borrar (long-press) | ✅ | Borra en BD; proyectos asociados: comportamiento depende de FK (desconocido). |
| | Editar | ⛔ | |
| Proyectos | Listar por contacto | ✅ | |
| | Lista global / Inicio | 🔴 | Usa `PROJECTS_PROGRESS` mock. |
| | Crear (nombre, dirección, contacto) | ✅ | Etapa `lead`, estado `pending`. |
| | Borrar | ✅ | También borra por **nombre** del mock `PROJECTS_PROGRESS`. |
| | Cambiar etapa | ✅ / 🟡 | Persiste si hay etapas de BD; con etapas locales `__0…__4` solo en memoria. |
| | Editar datos básicos | ⛔ | |
| | Editor de etapas (crear/ordenar/color) | ⛔ | Existía según el historial; no está en el código actual. |
| | Kanban | ⛔ | Ícono presente; pantalla ausente. |
| Ficha técnica | Ver / imprimir | ✅ lectura | |
| | Editar superficie/materiales/alcance | 🟡 | `localStorage.qboFichaOverrides`; no va a BD. |
| Pizarra | Editor rico (contenteditable + execCommand) con imágenes incrustadas | 🟡 | `localStorage.qboBoardV1`; imágenes base64 (riesgo de cuota). |
| Fotos terminadas | Subir / ver / borrar | 🟡 | Solo memoria: se pierden al recargar. Tabla `project_photos` no usada. |
| Diseño 3D | Ver archivos de BD / subir | ✅ lectura / 🟡 subida | Vista previa es un SVG fijo. |
| Cotizaciones | Crear / editar (concepto, monto, estado) | ✅ parcial | El concepto **no se guarda** (no hay columna); estado `Enviada` se guarda como `pendiente`; IVA 19 % calculado en cliente; `storage_path` apunta a un PDF que no existe. Recalcula `projects.value` como suma de **todas** las cotizaciones. |
| Contrato | Vista generada desde cotizaciones aprobadas | 🔴 | Documento derivado; no se crea registro. |
| Pagos | Plan 30/40/20/10 y saldo pendiente | 🔴 | Derivado de la etapa visual; tabla `payments` sin uso. |
| Tareas | Listar / completar / crear | 🟡 | `tasks` no existe y `activities` no es legible → se muestran 5 tareas de prueba **hardcodeadas**; lo creado no sobrevive a la recarga. |
| | Detalle, subtareas, comentarios, responsables | 🔴 | Mock. |
| | Cuenta atrás de vencimiento | 🟡 | Usa `dueISO`; sin fecha inventa "+72 h" desde ahora. |
| Notificaciones | Carrusel + archivar por swipe | 🟡 | Sin lectura real (RLS) → 5 de prueba; archivado no persiste; el cargador no filtra `read`. |
| Ajustes | Tema, notificaciones on/off, perfil | 🟡 | localStorage. |
| PWA | Instalable + offline | ✅ | Snapshot de BD para abrir sin red. Nombre/branding aún "ClickUp". |
| Búsqueda global | | 🔴 | Resultados fijos. |
| Chats / Entrada / Calendario / Espacios / Listas | | 🔴 | Herencia del clon. |
| Auth / multiusuario | | ⛔ | |

---

## 9. Tests, manejo de errores y validaciones

### 9.1 Tests

- **No hay tests** (unitarios, integración ni E2E) ni configuración para ellos.
- `tools/shoot.py` toma capturas y registra errores de consola/HTTP ≥ 400, y `tools/compare.py` hace pixelmatch: son herramientas de **fidelidad visual**, no de comportamiento.
- Según el historial, la QA previa se hizo con scripts en `/tmp` que no quedaron en el repo.

### 9.2 Manejo de errores

| Punto | Comportamiento |
| --- | --- |
| Carga inicial | `try/catch` global; si falla y no hay snapshot → `console.warn` y la app sigue con **mocks sin avisar** al usuario. |
| Tablas opcionales | `.catch(() => [])` silencioso. |
| Escrituras (`persist`) | Fire-and-forget; error solo en consola; **sin rollback** ni reintento ni feedback. La UI muestra "guardado" aunque falle. |
| `localStorage` | Bloques `try/catch` vacíos (cuota/privado). |
| Firmado de URLs | Devuelve `null` en error; se hace **secuencialmente** por archivo durante el arranque. |
| Lectura de archivos | `catch` vacío en imágenes no legibles. |
| Estado no inicializado | `state.dbStages` no está en el estado inicial; si `applyCoreData` no se ejecuta completo, abrir el selector de etapa lanzaría `TypeError` (`undefined.length`). |

### 9.3 Validaciones

| Formulario | Validación existente |
| --- | --- |
| Contacto | Nombre y teléfono no vacíos. Sin formato, sin duplicados. |
| Proyecto | Nombre, dirección y contacto requeridos. |
| Tarea | Nombre y fecha requeridos; proyecto requerido. |
| Cotización | Monto ≠ 0 (`parseInt`; acepta negativos). |
| Perfil | Nombre + regex simple de email. |
| Ficha | Ninguna. |

### 9.4 Seguridad del render (observaciones)

- La mayoría de textos pasan por `esc()`, pero hay inserciones **sin escapar** de datos potencialmente controlables desde BD: `t.description` (HTML crudo en detalle de tarea), `c.phone` dentro de `href="tel:…"`, iniciales/colores en avatares.
- La pizarra se sanea con regex (`sanitizeBoardHTML`), enfoque frágil frente a HTML arbitrario.
- Combinado con la escritura anónima abierta (§5), la BD es un vector de inyección hacia todos los clientes.

---

## 10. Hallazgo de contexto: divergencia entre código e historial

El archivo `.recovery/sesion-clickup-2026-12-05.json.gz` es la exportación de la sesión de IA (138 mensajes del usuario) que construyó la app. Su cierre describe un estado **posterior** al código actual:

| Según el historial | Código actual |
| --- | --- |
| Pantalla **Kanban** funcional en Complementos | Ausente (solo icono + toast). |
| **Editor de etapas** (añadir, reordenar, color, nombre) | Ausente. |
| Mocks `CONTACTS`, `TASKS`, `CITATIONS`, `PROJECTS_PROGRESS` vaciados; panel "Proyectos en curso" derivado de BD | Todos los mocks presentes; panel mock. |
| Tarjetas de proyectos en Inicio con barra de progreso por etapa | No presentes. |

El README menciona que los assets se reconstruyen si el proyecto "estuvo en `/tmp`", y las fechas de los archivos (6-dic 12:37–12:49) sugieren una **restauración** a partir de una versión intermedia. No hay git para confirmar cuál es la versión canónica.

---

## 11. Mapa del sistema (cómo se relaciona todo)

```mermaid
flowchart TB
  subgraph Dominio["Dominio de negocio (Qbo Modular)"]
    C["Contacto = Cliente"] -->|1..n| P["Proyecto de mobiliario"]
    P --> E["Etapa (pipeline 9 etapas BD / 5 visuales)"]
    P --> T["Tareas (siempre ligadas a proyecto)"]
    P --> TEC["Técnico: ficha, diseño 3D, fotos"]
    P --> PIZ["Pizarra (notas libres)"]
    P --> COM["Comercial: cotizaciones → contrato → pagos"]
    N["Notificaciones (material listo, pagos...)"] -.-> P
  end
  subgraph Persistencia
    BD[("Supabase: contacts, projects, stages, quotes, contracts, designs")]
    BDX[("Supabase sin acceso efectivo: tasks (no existe), activities, notifications")]
    LOC[("localStorage: pizarra, ficha, prefs, snapshot")]
    MEM[("Memoria volátil: fotos, subidas 3D, archivadas")]
    MOCK[("data.js: PROJECTS_PROGRESS, CHATS, SPACES, comentarios...")]
  end
  C --- BD
  P --- BD
  E --- BD
  COM --- BD
  T --- BDX
  N --- BDX
  PIZ --- LOC
  TEC --- LOC
  TEC --- MEM
  T -.fallback.- MOCK
```

Relaciones clave entre archivos:

- `supabase.js` **reescribe globals definidos en `data.js`** (`CONTACTS`, `CONTACT_PROJECTS`, `TASKS`, `CITATIONS`) y lee `state` y `fmtMoney` definidos en `app.js` (dependencia circular resuelta solo por orden de ejecución: `applyCoreData` corre después de que `app.js` ya cargó).
- `app.js` depende de `icon()/iconTint()` (`icons.js`) y de glifos/`appIcon()` (`apps.js`).
- `sw.js` precachea la lista de archivos; el *cache busting* depende de `?v=26` en `index.html` y del nombre `clickup-clone-v92`.
- `tools/*` dependen de `.supabase.local.json` (seed) o de que `serve.py` esté en `:8080` (shoot, túnel).

---

## 12. Áreas no comprendidas e información a investigar

| # | Pregunta abierta | Por qué importa | Cómo resolverla |
| --- | --- | --- | --- |
| 1 | ¿Cuál es la versión canónica del código: la actual o la descrita al final del historial (con Kanban y editor de etapas)? | Define la línea base de la auditoría. | Confirmación del dueño; buscar otras copias/backup; extraer del historial los `write/edit` finales de `app.js`. |
| 2 | Esquema real completo: tipos, FKs, `ON DELETE`, índices, triggers, defaults de `contacts`/`projects`. | Borrados en cascada, integridad. | Acceso de lectura al SQL Editor o `pg_dump --schema-only`. |
| 3 | Políticas RLS exactas por tabla (incluidas `app_users`, `settings`, `notifications`, `activities`). | Exposición actual de datos. | Revisar `pg_policies` en el panel de Supabase. |
| 4 | ¿Qué es el "otro sistema" que usa `app_users`, `team`, `customers`, `catalogos`, `payments`…? ¿Sigue en uso? | Riesgo de romper otra app y de compartir una base sin aislamiento. | Preguntar al dueño. |
| 5 | ¿`supabase/tasks-table.sql` se va a ejecutar tal cual? | Hoy las tareas no persisten. | Decisión del dueño. |
| 6 | País, moneda e impuestos (MX vs CL: `es-MX`, +52, RUT, IVA 19 %). | Cálculos y formatos de documentos comerciales. | Preguntar al dueño. |
| 7 | Reglas de negocio reales: plan de pagos 30/40/20/10, cómo se registra un pago, cuándo nace un contrato, qué es "Saldo pendiente". | Hoy son cálculos inventados. | Entrevista con el dueño / documentos actuales de la empresa. |
| 8 | Usuarios del MVP: ¿un solo usuario, equipo, roles? ¿Acceso de clientes finales? | Define auth y permisos. | Preguntar al dueño. |
| 9 | Alcance del MVP: ¿qué pantallas heredadas (Chats, Buscar, Calendario, Complementos) entran? | Mucho código demo alcanzable. | Definición de producto. |
| 10 | Mapeo de las 9 etapas de BD a las 5 visuales y a los % de pago. | `sbStageIndex` usa substrings frágiles. | Lista oficial de etapas del negocio. |
| 11 | Situación legal/licencia del uso de fuentes, iconos e ilustraciones extraídos del APK de ClickUp y del nombre "ClickUp" en manifest/título/login. | Bloqueante para un lanzamiento público. | Revisión legal / decisión de reemplazo. |
| 12 | Hosting objetivo y dominio (hoy: VM + túnel efímero). | Disponibilidad, HTTPS estable, despliegue. | Preguntar al dueño. |
| 13 | Volumen de datos esperado (límites de 500/200/50 filas en las consultas). | Paginación y rendimiento. | Preguntar al dueño. |
| 14 | Contenido de `catalogos` (10 filas) y su relación con melaminas/materiales/cotizador. | Posible fuente para ficha técnica y cotizador. | Lectura con permiso del dueño. |
| 15 | Comportamiento en dispositivos reales (iOS Safari, Android) de gestos, `execCommand`, impresión a PDF. | El historial reporta problemas recurrentes de gestos. | Pruebas manuales en dispositivos. |
| 16 | ¿Las claves expuestas (secreta en archivo local y en el export de la sesión, que también se compartió por chat) siguen vigentes? | Seguridad. | Revisar en el panel de Supabase. |

---

## Anexo A · Claves de `localStorage`

| Clave | Contenido |
| --- | --- |
| `qboPrefsV1` | `{theme, notificationsOn, profile}` |
| `qboBoardV1` | `{notes: {kid: html}, images: {kid: [dataURL]}}` |
| `qboFichaOverrides` | `{kid: {surface, materials, scope}}` |
| `qboDbSnapshotV1` | Respuesta cruda de las 9 consultas de arranque |

## Anexo B · Escrituras a Supabase desde el frontend

| Acción UI | Petición |
| --- | --- |
| Guardar contacto | `POST contacts` |
| Borrar contacto | `DELETE contacts?id=eq.X` |
| Guardar proyecto | `POST projects` (stage `lead`, status `pending`, priority `media`) |
| Borrar proyecto | `DELETE projects?id=eq.X` |
| Cambiar etapa (BD) | `PATCH projects {stage}` |
| Guardar cotización | `POST/PATCH quotes` + `PATCH projects {value}` |
| Guardar tarea | `POST tasks` o, si no existe, `POST activities (type=tarea)` |
| Completar tarea | `PATCH tasks {status}` o `PATCH activities {body}` |
| Archivar notificación | `PATCH notifications {read:true}` |

## Anexo C · Método de esta auditoría

- Lectura completa de `app.js`, `supabase.js`, `data.js`, `index.html`, `sw.js`, `manifest`, SQL y herramientas; lectura parcial de `DESIGN.md`, la skill, `icons.js`, `apps.js`.
- Análisis del export de la sesión de desarrollo (mensajes del usuario y resultados registrados de esquema/QA).
- Verificación de procesos activos (`serve.py` y `cloudflared` en ejecución).
- Conteo de filas por tabla con la clave publicable (peticiones `HEAD`, sin leer contenido, sin escrituras).
- No se ejecutaron la app en navegador ni pruebas E2E en esta etapa.
