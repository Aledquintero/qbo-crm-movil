# ClickUp Mobile — UI Clone (webapp)

A mobile UI clone of the ClickUp Android app, built as a dependency-free **webapp / PWA**
from assets extracted out of the shipped APK.

> Educational study of an app I own. Not affiliated with or endorsed by ClickUp.
> No ClickUp code is redistributed: the clone reuses public design assets (fonts, icons,
> illustrations) for visual fidelity. Don't ship this as your own product.

---

## Run it

```bash
./run.sh          # http://localhost:8080
# or
cd web && python3 -m http.server 8080
```

Open the URL. On a phone it runs full-screen; on desktop it renders inside a phone frame.
It is installable (PWA): Chrome/Edge → “Install app”, iOS Safari → “Add to Home Screen”.

La app arranca en **modo oscuro** y en **español**. Puedes cambiar el tema en
**Yo → Apariencia → Claro/Oscuro**.

### Recuperar los assets

Las fuentes, los 1.681 iconos y las ilustraciones salen del APK de ClickUp y viven en
`web/assets/`. Si esa carpeta se pierde (por ejemplo, si el proyecto estuvo en `/tmp`),
se reconstruye desde un APK (`.apk`) o bundle de APKPure/APKMirror (`.xapk`):

```bash
python3 tools/recover_assets.py /ruta/ClickUp.apk
```

El script corta los atlas `pop_icon`/`custom_icon` (`sheet_144.icons`), copia las fuentes
del paquete `clickup_ui4`, las ilustraciones SVG y genera los iconos PWA.

## What's inside

```
web/
├── index.html              # device shell (sin barra de estado falsa)
├── manifest.webmanifest    # PWA manifest
├── sw.js                   # offline cache
├── css/app.css             # design system (light + dark)
├── js/icons.js             # semantic map → real ClickUp icon atlas
├── js/apps.js              # SVG app icons + nav glyphs (not in the base APK)
├── js/data.js              # mock workspace, tasks, notifications, chats, apps
├── js/app.js               # router + all screens
└── assets/
    ├── fonts/              # Inter, SF Pro, Google Sans, Plus Jakarta, Roboto Serif
    ├── icons/              # 1,681 PNG icons sliced from the APK icon sheets
    ├── svg/                # 156 real ClickUp illustrations (logo, empty states…)
    └── pwa/                # app icons
```

## Screens implemented

The UI is in **Spanish**, dark by default (toggle in **Yo → Apariencia**). The bottom dock has a
custom 4-destination structure — **Inicio · Proyectos (hammer) · Contactos · Complementos
(4-square grid)** — with a diffused glow (no border) that follows the current screen. AI items
(Super Agents, Brain, Artefactos) and the Favoritos / Espacios / Recientes / «Encontrar» /
Invitar elements were removed at the owner's request. UI patterns from [UI Stacks](https://uistacks.dev/components) are adapted in vanilla: bottom tab bar (keyboard + badge), speed-dial **+**, search input (Ctrl+K + recents), expanding search in panels, app-switcher panel search, draggable bottom sheet and stat-card count-up. Glass is nav-only; type/control sizes follow the Expanding search spec, codified in the project skill `.opencode/skills/ui-stacks-components/SKILL.md`. See **[DESIGN.md](./DESIGN.md)** for
tokens, layout, animations and the pixelmatch workflow (`tools/shoot.py` + `tools/compare.py`).

| Screen | What it shows |
| --- | --- |
| Inicio | Workspace, buscador+filtro (con separación superior), tarjetas Hoy/Respuestas/Asignado, «Todas las tareas» y proyectos; dock Inicio·Proyectos·Contactos·Complementos |
| Proyectos | Panel glass con buscador (`/`): todas las tareas, proyectos y listas por espacio, con píldoras de conteo y pie con totales |
| Contactos | Panel glass con buscador (`/`): personas con rol (tocar abre Chats) |
| Barra lateral | Perfil, selector de workspace, Inicio/Proyectos/Contactos/Entrada, Ajustes |
| Entrada | Pestañas Entrada / Notificaciones / Hilos, no leídos, estados vacíos |
| Lista | Breadcrumb, grupos por estado (Por hacer, En curso, En revisión, Completada), filas de tarea |
| Detalle de tarea | Estado, responsables, vencimiento, prioridad, etiquetas, estimación, seguidores, descripción, checklist, subtareas, archivos, comentarios y compositor |
| Espacio | Cabecera del espacio, selector de vistas, listas, miembros |
| Calendario | Rejilla mensual + agenda |
| Buscar | Búsquedas recientes, filtrado en vivo, filtros por tipo |
| Yo / Ajustes | Perfil, tema claro/oscuro, notificaciones, workspace, soporte, cerrar sesión |
| Login | Wordmark, correo/contraseña, SSO Google / Microsoft / Apple |
| Hoja “Crear” | Tarea, Documento, Lista, Carpeta, Objetivo, Panel, Recordatorio, Pizarra, Formulario, Chat |
| Complementos (dock) | Rejilla 3×3 sin IA: Documentos, Clips, Paneles, Formularios, Espacios, Bloc de notas, Planner, Chats, Pizarras |
| Chats | Cabecera con buscador, chips Sin leer/MD/Canales y lista de conversaciones |
| Hoja “Acciones” | Renombrar, Duplicar, Copiar enlace, Mover, Compartir, Archivar, Eliminar |

Everything is interactive: bottom dock, back stack, drawer, bottom sheets,
task completion toggles, live search, theme switching and PWA install.
Entrance animations only play on navigation (not on every render).

## What was extracted from the APK

Target: `co.mangotechnologies.clickup` (ClickUp), versionName `7.6.2`, versionCode `56982`,
Flutter release build (`Singular` build, git `ac1e99ab`).

- **Tech stack:** Flutter (Dart AOT) + Android host. Internal Flutter packages visible in
  `flutter_assets`: `clickup_ui4`, `core_ui`, `max`, `legacy_package`, `whiteboard`,
  `syncfusion_flutter_calendar`, `liquid_glass_renderer`, `ai_drive`, …
- **Fonts:** InterVariable, SanFranciscoPro, GoogleSans, PlusJakartaSans, RobotoSerif.
- **Icons:** `pop_icon/sheet_{24,48,72,96,144}.icons` are concatenated PNG atlases
  (1,056 + 625 icons). Sliced into `web/assets/icons`.
- **Illustrations:** 156 SVGs (logo, wordmark, empty states, file types…).
- **Brand colors:** `#8930FD`, `#49CCF9`, `#FF02F0`, `#FFC800`; UI purple `#7B68EE`,
  blue `#0091FF`, green `#00B871`, red `#E5484D`, orange `#F76808`.

### Important limitation

The supplied `ClickUp.apk` is a **base split** of an Android App Bundle: the manifest
declares `com.android.vending.splits.required=true` and the archive has **no `lib/` folder**,
so `libapp.so` (the Dart AOT snapshot) is missing. That means:

- The APK cannot run on its own (the native split is missing).
- All UI strings and screen/route definitions live inside `libapp.so`, so they could **not**
  be extracted. The screen copy and information architecture here were reconstructed from
  the design assets and ClickUp's public mobile UI, not lifted from the binary.

If you provide the full split set (`.apks`/`.xapk`, or `adb pull` of every `pm path` split,
including `lib/arm64-v8a/libapp.so`), the clone can be refined with the real route list,
labels and screen inventory.

## Next steps

- Add the remaining views: Board, Gantt, Timeline, Docs editor, Whiteboard, Dashboards.
- Persist state (localStorage) for theme, favorites and task completion.
- Optional: a Flutter port that reuses the same fonts/icon atlas.
