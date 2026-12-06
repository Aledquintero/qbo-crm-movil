---
name: ui-stacks-components
description: Sistema de componentes del clon ClickUp/Qbo (patrones UI Stacks adaptados a vanilla): escala tipográfica de Expanding search, glass solo en el menú de navegación, acento naranja, anatomías de componentes y checklist de verificación. Usar siempre que se cree o modifique cualquier componente/pantalla.
---

# UI Stacks Components — sistema visual del proyecto

Patrones de https://uistacks.dev/components adaptados a esta webapp — CRM de proyectos mobiliarios (Qbo Modular)
(vanilla HTML/CSS/JS, sin build step). Los componentes **Free** se consultan
en su registry `https://uistacks.dev/r/<slug>.json`; los **Pro** solo se
adaptan desde su especificación pública (props/comportamiento), sin copiar
código. Nunca se migra a React/Tailwind solo para un componente.

## Tipografía (referencia: Expanding search, tamaño md)

| Rol | Tamaño / interlineado | Uso |
| --- | --- | --- |
| Micro | 12 px / 16 px | contadores, kbd, badges, subtítulos |
| sm | 13 px / 20 px | controles pequeños, chips |
| Base | **14 px / 20 px** | inputs, nombres de fila, botones |
| Título de panel | 16 px / 24 px, 800 | «Tareas», «Proyectos», «Contactos» |
| Título de pantalla | 20 px / 28 px, 800 | topbars |

- Una sola familia en todo el proyecto: **Inter** (variable 100–900). Conteos siempre `tabular-nums`.
- Nada de 14,5/15 px en filas: 14/20 es el estándar.

## Medidas de control

- Alturas: sm 32 · md **36** · táctil **44** (buscadores principales, dock).
- Icono glifo: 16 px en controles de 36; 20–22 px en táctiles de 44.
- Botón cerrar dentro de campo: 24 px (sm) / 28 px (md).
- Keycap `/`: alto 20, radio 8, texto 12/16 peso 500, hairline interior.
- Radios: píldoras/campos `999px` · paneles 16 · cards 12 · hojas/panel de apps 18 ·
  teselas 10–12 · filas 10 · kbd 8.
- Bordes: hairline 1 px `color-mix(in srgb, var(--text) 10%, transparent)`
  (token `--glass-border` en glass, `--border` en sólido).
- Gaps: 8 px dentro de controles, 10–12 px entre bloques de cabecera.

## Color y superficies

- Fondo oscuro `#111111` con degradado ambiental de escenario muy sutil tras el cristal (resplandor azul arriba a la izquierda, violeta abajo a la derecha, como las previews Glass); tarjetas `#1D1D1D`; campos `#2A2A2A`;
  texto `#F2F2F2`, atenuado `#8A8A8A`. Claro: equivalentes en `app.css`.
- **Acento global naranja `#FFA500`** (tokens `--purple*` renombrados de
  facto): selección del dock `#FFB84D` sobre oscuro, halo
  `rgba(255,165,0,.42)` difuminado **sin borde ni fondo duro**, badge,
  switches, foco y botón primario.
- **Glass sutil sobre fondo oscuro** (`--bg #111` opaco, sin ambiente):
  paneles y chrome usan UNA misma superficie para todo (la de las cards): fondo `--glass-strong`
  (oscuro `rgba(28,28,34,.42)`, claro .68), blur 14 px saturado, borde hairline
  `rgba(255,255,255,.11)` y brillo interior marcado; el dock conserva blur 18 px.
  Mantener pulsado 450 ms un contacto o proyecto abre su borrado con confirmación.
  **bordes hairline finos** `rgba(255,255,255,.08)` y brillo interior mínimo
  (`--glass-hi`). El menú de navegación (dock, +, speed dial) lleva el blur
  más fuerte (18 px). Nada de glass claro/ambiental que lave la UI.

## Movimiento

- Micro-interacciones: **200 ms** (color/sombra/escala), curvas
  `cubic-bezier(.22,1,.36,1)`.
- Entradas de pantalla/filas/tarjetas: 240–340 ms, **solo al navegar**
  (`state.animNext` → clase `.static` en `.app` anula el resto de renders).
- Hojas/drawer: keyframes al montar. `prefers-reduced-motion` lo anula todo.

## Inventario (componente → dónde vive)

| Patrón UI Stacks | Implementación en el proyecto |
| --- | --- |
| Bottom tab bar | Dock Inicio·Proyectos·Contactos·Complementos (sin cabecera en Inicio; Ajustes dentro de Complementos): roving tabindex, ←/→/Home/End, `aria-current`, badge; selección = halo difuminado que sigue a la pantalla actual |
| Speed dial | Botón **+**: gira 45°, acciones solo-nombre Tarea/Proyecto/Contacto/Cotización con chip + círculo 40 px, stagger 30 ms, foco a la cercana, flechas, Esc/fuera cierra; cada una abre su formulario de creación |
| Search input (Free) | Buscadores: Ctrl/⌘+K, limpiar, recientes con ↑/↓/Enter/Delete/×, Esc en cascada, roles combobox/listbox |
| Expanding search (Free) | Buscadores de panel (cabecera, lado end): círculo 36 que crece a píldora, `/` enfoca, contador «N resultados» 12/16 tabular, ×/Esc limpia y pliega devolviendo el foco |
| Citation (Free) | Carrusel en Inicio (widget sobre Proyectos en curso (mismo padding/márgenes/tipografía/píldora que el widget de tareas, clase action-panel)): **solo la card grande** (12r, snap 88 % + peek), tesela de fuente 24r7, título 15/22 500, meta 13/20, cita 15/22 con `[[resaltado]]`; sin contenedor ni chips; datos en `CITATIONS` (reutilizable en notificaciones) |
| Panel con scroll | Listas largas en panel: `max-height` fijo (3 filas = 174 px), scroll interno oculto con fundido inferior |
| App switcher | Panel Complementos: rejilla 3×3 con buscador que filtra |
| Bottom sheet | Hojas Crear/Filtros/Acciones: asa de 22 px arrastrable (>90 px cierra) |
| Action items | Widget Próximas tareas en Inicio (timeline restaurada): checkbox cuadrado que alterna en sitio (completada rellena/tachada, segmento en acento), chip de proyectos impactados en neutro (popup con nombres), × descarta del widget, pie con abiertas |
| Cuenta atrás (arriba en Inicio) | Barra fina plana de esquina a esquina por urgencia (transparente sin fondo ≥2 días / amarillo <48 h / rojo suave vencida, sin glass) con la próxima tarea a vencer: contador cronómetro en vivo H:MM:SS, toque abre la tarea y «Cumplí» la completa |
| Kanban (Complementos) | Columnas horizontales glass por etapa (stages DB, punto de color + nombre + conteo); tarjetas minimalistas solo proyecto · contacto · fecha de cierre; toque abre el proyecto; botón editar abre menú de etapas (añadir, reordenar ↑↓, color y nombre, persiste en stages) |
| Stat card | Contadores con count-up solo al navegar |
| Project detail (menú superior deslizable) | Desde cards de contacto/home: menú superior minimalista (texto + subrayado) Técnico/Pizarra/Comercial con swipe tipo galería por scroll-snap; sin nombre en la topbar (va en Técnico) y barra de progreso por etapas segmentada en 5 bloquecitos (Cotización→Cierre) dentro de los márgenes, bajo el menú; Pizarra = página completa sin burbuja ni bordes, textarea markdown (B/H/viñeta/check) guardado por proyecto; ficha técnica y comprobantes como documento imprimible descargable en PDF (hoja legible en teléfono) |
| Toast stack | Avisos apilados hacia arriba |

## Anatomía de fila (gp-row)

Tesela 34×34 radio 10 (fondo `color-mix` del color al 16%) · nombre
14/20 peso 600, una línea con elipsis · subtítulo 12/16 atenuado ·
derecha: píldora de estado/conteo (21 px, texto 10 sin uppercase) o chevron ·
divisor hairline al 7%.

## Accesibilidad mínima (siempre)

- Botones de icono con `aria-label`; estado abierto con `aria-expanded`;
  destino actual con `aria-current="page"`; foco visible tras cerrar capas.
- Esc cierra capas en orden: speed dial → panel → hoja → drawer → atrás.
- Contraste: texto atenuado nunca por debajo de 12 px; acento naranja con
  texto oscuro en claro / `#FFB84D` en oscuro para texto pequeño.

## Prohibido

- Secciones/elementos de IA (Super Agents, Brain, Artefactos) y los retirados
  a petición: Favoritos, Espacios (home), Recientes, píldora Encontrar, Invitar.
- Glass fuerte o ambiental fuera del nav (solo sutil, fondo oscuro y hairlines finas); halos con borde duro en selección.
- Animaciones de entrada que se re-disparen en cada render.
- Escala tipográfica intermedia inventada (nada de 14,5/15 px en filas).

## Verificación tras cada componente

1. `node --check web/js/*.js` (Node en `~/.local/node22/bin`).
2. Playwright con `LD_LIBRARY_PATH=/tmp/opencode/chromedeps/...`:
   sin errores de consola ni 404; probar teclado (Tab/flechas/Esc/⌘K/`/`),
   abrir/cerrar capas y filtros en vivo.
3. Captura a 362×686 (`tools/shoot.py`) y revisión visual.
4. Subir caché en `web/sw.js`; actualizar `DESIGN.md` §6.x si cambia una medida.
   Los cambios deben verse al instante: SW red-primero para JS/CSS (`sw.js` v25+) y
   servidor `tools/serve.py` con `Cache-Control: no-store` en textos (nada de
   `http.server` a secas ni cache-first para código).
