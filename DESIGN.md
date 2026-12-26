# Guía de diseño — Clon ClickUp Mobile 3.x (webapp)

Guía visual y técnica del clon (CRM de proyectos mobiliarios de Qbo Modular), medida sobre dos capturas reales de la app
(724×1568 px = 362×784 a densidad 2×): **Inicio** y **Chats con el panel de
apps abierto**. Todo lo que sigue se puede reproducir con el flujo pixelmatch
del final.

> Estudio educativo de una app propia. Sin afiliación con ClickUp. No se
> redistribuye código propietario: se reutilizan fuentes e iconos extraídos
> del APK para fidelidad visual.

---

## 1. Dispositivo y área de comparación

| Concepto | Valor |
| --- | --- |
| Captura de referencia | 724×1568 px (JPEG) |
| Densidad | 2× → lienzo lógico 362×784 |
| Marco del clon en escritorio | `362×784` (`.device`), pantalla completa ≤520 px de ancho o ≤700 px de alto |
| Barra del sistema en la captura | 0–88 px (44 lógicos) — **no se replica** |
| Barra de temporizador en la captura | 88–196 px (54 lógicos) — **eliminada por petición expresa** |
| Área de app comparable | desde y=196 → 724×1372 px = 362×686 lógicos |
| Viewport de captura del clon | 362×686 con `deviceScaleFactor: 2` |

Consecuencia práctica: el clon **no dibuja barra de estado falsa** (ni reloj,
ni wifi). La app empieza en la cabecera y, si se instala como PWA, manda la
barra real del sistema operativo. Tampoco hay indicador inferior tipo iPhone.

---

## 2. Tokens de color

Tema oscuro por defecto (`<html data-theme="dark">`); el claro se activa en
**Yo → Apariencia**. Los tokens v3/v4 viven al final de `web/css/app.css` y se
aplican sobre la paleta base.

### 2.1 Superficies (oscuras, medidas en la captura)

| Token | Uso | Valor |
| --- | --- | --- |
| `--bg` | fondo de página / pantallas | `#111111` |
| `--home-top` | cabecera Inicio y contenedor Chats | `#1F1F1F` |
| `--search` | buscador, botón filtro, chips de búsqueda | `#2A2A2A` |
| `--card` / `--card-border` | tarjetas resumen 2 y 3 | `#1D1D1D` / `#242424` |
| `--dock` / `--dock-border` | dock y botón + | `#191919` / `#2A2A2A` |
| `--panel` / `--panel-border` | panel de apps | `#191919` / `#2A2A2A` |
| `--tile` | teselas del panel de apps | `#2B2B2B` |
| `--border` | divisores | `#242424` |
| `--chat-border` | divisores entre chats | `#1E1E1E` |
| `--chip-border` / `--chip-text` | chips Sin leer / MD / Canales | `#3A3A3A` / `#E6E6E6` |
| `--text` / `--sub` | texto principal / secundario atenuado | `#F2F2F2` / `#8A8A8A` |
| `--text-2` / `--text-3` | iconos inactivos / placeholders | `#9A9A9A` / `#6E6E6E` |

En claro: `--home-top:#F7F8FA`, `--search:#F2F3F5`, `--card:#FFFFFF`,
`--dock/#panel:#FFFFFF`, `--tile:#F2F3F5`, `--border:#E9EBEF`,
`--chip-border:#DDE0E5`, `--sub:#6B7280`.

### 2.2 Acentos

| Elemento | Valor |
| --- | --- |
| Degradado tarjeta «Hoy» | `linear-gradient(140deg,#5B4BC4,#3A3470 48%,#221F4E)` |
| Selección en el dock | halo radial difuminado `rgba(255,165,0,.42) → transparente` con blur 3 px, **sin borde ni fondo duro**; el icono pasa a `#FFB84D` (oscuro) / `--purple` (claro) |
| Verde Chats / online / no leído | `#00D084` (brillo) / `#00B871` (puntos) |
| Avatar workspace «Q» | degradado inline `#8EE0B0 → #3E9E6A`, «Q» blanca |
| Avatar usuario «QM» | `#5C5E68`, texto blanco (punto online verde solo en Chats) |
| Iconos recientes | lista `#E6E6E6` · rejilla verde `#4CAF50` · paneles `#9AA1AC` |

Sombras (oscuras): dock/píldora `0 12–14px 30–34px rgba(0,0,0,.5)`, panel
`--shadow-lg`, tarjeta Hoy `0 8px 22px rgba(60,50,140,.22)`.

---

## 3. Tipografía

- Fuente UI: **Inter en todo el proyecto** (`assets/fonts/InterVariable.ttf`,
  peso variable 100–900; alias `@font-face 'Inter'` + regla global para
  body/formularios/kbd). Nada de fuentes de sistema ni SF Pro.
- Título «Chats»: 26 px / 800, `letter-spacing:-.025em`.
- Nombre de workspace: 16 px / 800. Avatar Q 15 px/800, QM 12 px/700.
- Encabezados de pantalla (Proyectos, Contactos): 20 px / 800.
- Sin secciones Super Agents / Recientes / Favoritos / Espacios por petición expresa.
- Filas recientes 14,5 px / 500; nombre de chat 15 px / 650; sufijo «– Tú» en `--sub` 500.
- Tarjetas: título 11,5 px/650, valor «0» 22 px/800, subtítulo 10,5 px/600
  (10,5 para que «0 comentarios» no se trunque en la tercera tarjeta).
- Etiquetas del panel de apps: 10,5 px/600, una línea con elipsis
  («Bloc de notas» → «Bloc de not…», «Todas las tareas - Qbo Modular» igual).

---

## 4. Layout medido

### 4.1 Inicio (de arriba abajo)

1. **Sin cabecera en Inicio** (pedido expreso): la pantalla empieza en el carrusel
   de citas. El acceso a ajustes/perfil vive en el menú **Complementos**
   (botón «Ajustes» al pie del panel), no en una barra fija.
2. **Sin barra de búsqueda en Inicio** (pedido expreso): el buscador principal
   vive en la pantalla Buscar (Ctrl+K la abre y enfoca).
3. **Barra de cuenta atrás** (arriba de todo en Inicio, fina y plana de esquina a esquina, tintada por zona y sin glass): la tarea pendiente más próxima a vencer, con contador en vivo estilo cronómetro (H:MM:SS; días si faltan más de 48 h), color dinámico por urgencia (transparente sin fondo con 2 días o más (≥48 h, sin vence mañana) → amarillo si vence mañana (<48 h) → rojo suave tintado solo cuando ya venció), toque para abrir la tarea y botón «Cumplí» que la completa y pasa a la siguiente.
4. **Widget de citations** (panel glass fino propio, encima del de proyectos):
   carrusel horizontal de chips numerados (Citation); al tocar uno se abre su
   tarjeta de fuente dentro del widget. Datos en `CITATIONS`, reutilizables
   para notificaciones.
5. **Próximas tareas** (timeline tipo restore points, entre las citas y los proyectos): cabecera solo con título, filas con checkbox cuadrado sobre rail vertical segmentado (nodo naranja en vencidas; completadas rellenas, tachadas y con segmento en acento tras ellas), chip de proyectos impactados (teselas en neutro, sin colores; al pulsarlo, popup con los nombres) y fecha bajo el nombre — sin responsables —, × que quita del widget sin completar, pie «N abiertas». Las tareas viven siempre ligadas a un proyecto.
6. **Proyectos en curso** (panel glass minimizado a propósito): **solo título
   + proyectos**, sin buscador, sin pestañas y sin pie. Máximo **3 filas
   visibles** (174 px) con scroll interno y fundido inferior; tocar un
   proyecto abre su lista.
7. Sin píldora flotante: se eliminó «Encontrar» (el alta sigue en el **+** del dock).
   El buscador va 12 px más abajo que en la captura original (separación
   superior) y las tarjetas conservan el alto de 90 px de la referencia.

### 4.2 Chats

1. **Contenedor de cabecera** (`--home-top`, esquinas inferiores redondeadas
   24, sombra suave, padding inferior 18): barra de título `42` px
   («Chats» 26 px + person-add + QM con punto online) y buscador `43` px a
   ancho completo («Buscar chats y personas», filtra la lista al escribir).
2. **Chips** sobre el fondo de página: píldoras transparentes de `32` px,
   borde `--chip-border`, radio 999 — Sin leer · MD · Canales. La activa
   lleva borde y texto `--text` con fondo al 6 %.
3. **Divisor** 1 px a 10 px sobre la lista.
4. **Filas de chat** `46` px: avatar 34 (iniciales, punto online verde en
   el borde inferior derecho, insignia de no leídos arriba a la derecha),
   nombre + «– Tú» atenuado, hora a la derecha («18 jun»). La primera fila
   es la visible en la captura; las siguientes quedan tras el panel.

### 4.3 Dock flotante (ambas pantallas)

- Contenedor: `left:17; right:24; bottom:27`, hueco 12, **z-index 130 (encima de todo**: hojas, drawer y toasts; el nav nunca queda tapado).
- Píldora: alto 53, radio 26,5, fondo `--dock` con blur 20, borde `--dock-border`.
- Botón **+** (54×54, speed dial de UI Stacks): al tocarlo gira 45° a × y despliega
  hacia arriba Cotización / Contacto / Proyecto / Tarea — solo nombres, sin verbos —
  (chip de etiqueta + círculo de 40 px en filas de 44 px, entrada escalonada de 30 ms
  desde el +); cada acción abre su formulario de creación. Esc, toque fuera o elegir
  cierra; las flechas recorren las acciones y el foco va a la más cercana (Tarea).
  Contactos lleva badge con los no leídos de chats (`aria-label` «Contactos, 3 nuevos»).
  Teclado tipo bottom tab bar: un solo Tab en la barra (roving tabindex) y
  ←/→/Home/End mueven el foco entre destinos.
- Estructura fija de 4 destinos, en este orden:
  1. **Inicio** — casita de trazo (`homeGlyph`, estilo Lucide 1.8 px).
  2. **Proyectos** — martillo de trazo (`hammerGlyph`).
  3. **Contactos** — personas de trazo (`contactGlyph`).
  4. **Complementos** — rejilla de 4 cuadrados de trazo (`dockGridGlyph`); abre el panel §4.4.
  Los cuatro comparten la misma familia de línea fina acorde al diseño glass
  (sin rellenos); el destino activo se tiñe de naranja claro sobre el halo difuminado.
- **Selección difuminada sin borde**: el destino actual lleva un halo radial
  naranja desenfocado detrás del icono (sin fondo circular duro, sin borde) y
  el icono en tono naranja claro. El halo **sigue a la pantalla actual**
  (Inicio→casita, Proyectos→martillo en lista/tarea/espacio, Contactos→personas
  en contactos/chats). Con el panel de Complementos abierto, el halo pasa a
  Complementos (único halo visible) y su chev pasa de abajo a arriba.
- Pantallas **Proyectos** (dividido en «Proyectos activos» con scroll independiente a 3 visibles y «Todos los proyectos» histórico) y **Contactos** con el mismo panel glass de Inicio
  (§4.1): cabecera con título + acción, buscador con `/` y limpiar, filas con
  tesela/avatar, píldora o chevron a la derecha y pie con totales
  («10 elementos · Qbo Modular / 49 tareas», «6 contactos · Qbo Modular»).
  Proyectos filtra en vivo y agrupa en «Listas»; Contactos filtra personas y
  al tocar uno abre su ficha minimalista (avatar, nombre y teléfono copiable (botones Llamar/WhatsApp)) con cards grandes de sus proyectos; desde el detalle de un proyecto, la fila Cliente (icono de persona + nombre punteado) lleva a su ficha: nombre, dirección, punto de estado arriba a la derecha (verde si activo) y presupuesto. El atajo `/` enfoca el buscador del panel visible.

### 4.4 Panel de apps (popover del ítem 4)

- Posición: `right:90; bottom:76` (anclado al borde derecho de la píldora
  del dock), `247` de ancho y alto auto (3 filas), radio 18, fondo `--panel`, borde `--panel-border`.
  Incluye buscador superior (app switcher) que filtra las apps al escribir.
- Rejilla 3 columnas, hueco 8, padding 12/16/40. Tesela 60×55 radio 14 fondo
  `--tile`, icono 38, etiqueta 10,5 a 6 px debajo. 9 apps en este orden (sin IA: fuera Brain y Artefactos; sin tesela seleccionada):
  Documentos, Clips, Paneles, Formularios, Espacios, Bloc de notas, Planner,
  Chats, Pizarras.
- Se cierra tocando fuera (capa transparente), con Escape o al abrir una app.
  Abrir «Chats» cambia de pantalla; «Espacios» abre el espacio; el resto
  muestra aviso «Abriendo …».

---

## 5. Iconografía

- **Atlas real del APK** (`js/icons.js` → `icon()` / `iconTint()`): hojas
  `pop_icon` segmentadas en `assets/icons/` (1681 PNG). Índices clave usados
  aquí: search 798, calendar 121, reply 330, **personCheck 677**,
  **dashboard 149** (barras en cuadrado; el 369 es un gráfico de líneas y no
  coincide), list 420, checklist3 318, home 620, chev-down 165,
  **chev-up 170** (el 171 del atlas es doble chev abajo), personAdd 19.
- **SVG propios** (`js/apps.js`): los iconos de colores de las 9 apps de Complementos
  y los glifos de navegación (casa sonriente, **martillo**, rejilla 2×2 verde,
  sliders de filtro). Sin iconos de IA (Brain/Artefactos eliminados). Motivo: el APK es
  un *base split* sin `libapp.so`; los iconos de color de las apps no viajan
  en el atlas monocromo, así que se reconstruyen con paleta y forma de la
  captura. Es la desviación visual principal aceptada.
- Los SVG de color **no** llevan el filtro de inversión del modo oscuro que sí
  llevan las `<img>` del atlas (`iconTint` tiñe con alfa; `icon()` invierte).

---

## 6. Animaciones

Curva habitual: `cubic-bezier(.2,.8,.2,1)`; panel: `(.2,.9,.2,1)` (muelle).

| Elemento | Animación |
| --- | --- |
| Cambio de pantalla | `screenIn` .26 s `cubic-bezier(.22,1,.36,1)`: fundido + subida 8 px (sin escala) |
| Tarjetas resumen | `cardIn` .4 s, entrada escalonada 20/60/100 ms |
| Filas (proyectos, chats, contactos) | `rowIn` .24 s solo fundido, escalonado por `--i` (18 ms) |
| Panel de complementos | `panelIn` .26 s desde el ítem del dock (`transform-origin:100% 100%`, subida 12 px + escala .97) |
| Hojas y drawer | `sheetIn`/`drawerIn` .28–.3 s por keyframes al montar (antes la clase `.show` llegaba puesta y no había transición) |
| Estabilidad | las animaciones de entrada **solo suenan al navegar** (`state.animNext` + clase `.static` en `.app`); toggles, temas y paneles ya no re-disparan pantalla/tarjetas/filas en cada render |
| Apps del panel | `appPop` .26 s (fundido + subida 6 px) escalonado 14 ms por celda |
| Dock | sin animación de entrada (estable; antes se re-disparaba en cada render) |
| Resplandor del destino activo | halo estático difuminado con transición de opacidad .25 s (sin pulso infinito) |
| Pulsaciones | escala .92–.97 en botones, filas y teselas (`:active`) |

Con `prefers-reduced-motion: reduce` todo se anula (duraciones ≈0).

### 6.1 Componentes UI Stacks adaptados

> **Glass sutil sobre fondo oscuro** en paneles y chrome: translúcidos tenues al
> 3–4 % con blur 12–16, bordes hairline finos (`rgba(255,255,255,.08)`) que se funden con el fondo oscuro y brillo
> interior mínimo; el menú de navegación conserva el blur más fuerte (18).
> Escala tipográfica de referencia: la de
> Expanding search (md 14/20, glifo 16, cerrar 28; kbd/contador 12/16).
> Sistema completo en la skill del proyecto `.opencode/skills/ui-stacks-components/SKILL.md`.

Patrones de [uistacks.dev/components](https://uistacks.dev/components) reimplementados
en vanilla (sin React ni build step; los componentes Pro se adaptan desde su
especificación pública, sin copiar su código):

| Componente UI Stacks | Dónde | Adaptación |
| --- | --- | --- |
| Bottom tab bar | Dock §4.3 | 4 destinos, badge, `aria-current`, roving tabindex + flechas/Home/End; el «soft pill» se mantiene como halo difuminado sin borde pedido expresamente |
| Speed dial | Botón **+** | 3 acciones con chip + círculo, giro a ×, stagger 30 ms, foco y flechas, Esc/fuera cierra |
| Search input (Free) | Inicio y Buscar | Campo real de 44 px, **Ctrl/⌘+K** enfoca desde cualquier pantalla, botón limpiar, recientes (máx. 5) con ↑/↓/Enter/Delete/×, Esc cierra→limpia→sale; `role=combobox/listbox` |
| App switcher | Panel Complementos §4.4 | Rejilla de teselas con buscador que filtra al escribir |
| Bottom sheet | Hojas (Crear/Filtros/Acciones) | Asa grande arrastrable: arrastrar abajo >90 px cierra; si no, vuelve con muelle |
| Stat card | Tarjetas de Inicio | El número cuenta (0→4 en «vencidos», solo al navegar) |
| Toast (stack) | Avisos | Varios toasts se apilan hacia arriba sin taparse |

---

## 7. Flujo pixelmatch

```bash
# 1) Servidor (puerto 8080, carpeta web/)
cd web && python3 -m http.server 8080        # o ./run.sh desde la raíz

# 2) Capturas a 362×686 @2x (área de app de las referencias)
export LD_LIBRARY_PATH=/tmp/opencode/chromedeps/root/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
python3 tools/shoot.py
#   → /tmp/opencode/shots/home.png | chats.png | home-apps.png
#   (desactiva animaciones solo para la captura; ?screen=chats&apps=1 abre Chats+panel)

# 3) Comparación (recorta estado+temporizador: y=196; umbral 0.12)
python3 tools/compare.py /tmp/opencode/refs/ref-1.jpg shots/home.png  shots/home-diff.png 196
python3 tools/compare.py /tmp/opencode/refs/ref-0.jpg shots/chats.png shots/chats-diff.png 196
```

`compare.py` genera una hoja triple (referencia | clon | diff) y devuelve el
% de píxeles distintos. Estado tras la última iteración:

| Pantalla | Píxeles distintos |
| --- | --- |
| Inicio (rediseño actual vs captura original) | **7,89 %** |
| Chats + complementos (rediseño actual vs captura original) | **11,35 %** |

> Tras la limpieza/rediseño pedido por el usuario (dock nuevo, secciones
> eliminadas, panel de 9 apps), la comparación contra las capturas originales
> ya no es el objetivo: los valores de arriba son solo referencia histórica.
> Antes de ese rediseño se llegó a 7,54 % / 10,43 %.

El resto es esperable: iconos de app reconstruidos en SVG, filas de chat
2–6 de ejemplo tras el panel, JPEG frente a PNG y diferencias de fuente.
Las posiciones (cabeceras, tarjetas, filas, píldora, dock) están medidas
a ≤3 px a 2×.

Parámetros útiles para capturar cualquier pantalla:
`?screen=home|chats|inbox|search|settings|list|task|space|calendar|login`,
`&apps=1` (panel abierto), `&spaces=1`, `&recents=0`.

---

## 8. Desviaciones intencionales

1. **Sin barra de estado falsa**: nada de reloj/wifi simulados sobre la app.
2. **Sin temporizador**: se eliminó la barra y su función (pedido expreso);
   la guía de layout de Inicio empieza en la cabecera.
3. **Iconos de apps recreados** en SVG (ver §5).
4. **Chats 2–6 y textos fuera de captura**: reconstruidos de forma plausible;
   la primera fila («Qbo Modular – Tú», «18 jun») sí sigue la captura.
5. **Estructura propia del dock** (Inicio · Proyectos · Contactos · Complementos)
   y secciones eliminadas por petición expresa: Super Agents, Favoritos,
   Espacios, Recientes, píldora «Encontrar», botón Invitar y apps de IA
   (Brain, Artefactos). El alta de contenido sigue en el botón + del dock.

## 9. Archivos

```
web/index.html          shell (sin statusbar ni home-indicator) + scripts
web/css/app.css         sistema de diseño; secciones v3/v4 al final (tokens §2–6)
web/js/icons.js         mapa semántico → atlas pop_icon
web/js/apps.js          SVG de apps y glifos propios
web/js/data.js          workspace, estadísticas, recientes, apps, chats
web/js/app.js           router, pantallas, dock, panel, hojas, drawer
web/manifest.webmanifest · web/sw.js   PWA (caché clickup-clone-v8)
tools/shoot.py · tools/compare.py      capturas y pixelmatch (§7)
```

Accesibilidad: botones de icono con `aria-label`, panel con `role="dialog"`,
foco visible heredado de la base, texto ≥10,5 px y movimiento reducido (§6).

---

## 10. Rediseño visual v95/v96 — Swiss Pixel Match + Dark Frosted Glass (Qbo Modular)

Sistema visual vigente en `web/css/app.css` (caché `qbo-crm-v35`, preferencias `qboPrefsV2`) adaptado íntegramente a la paleta muestreada de la referencia suiza/editorial y a toda la app.

- **Mobile-first real:** en teléfonos (`≤600px`), `.device` ocupa `100%` × `100dvh` sin borde ni `border-radius`; el marco de escritorio (`390×844`, radio `38px`) solo se aplica en `@media (min-width:601px) and (min-height:701px)`. Margen lateral uniforme `--gutter: 24px` en todas las pantallas.
- **Paleta Swiss Pixel Match (relación tonal plana):**
  - Claro (default): `--bg:#EDEDEB` (canvas pálido), `--surface:#E2E2DF` (cards/contenedores un tono más oscuro, sin bordes ni sombras), `--surface-sub:#CFCFCA` (círculos neutros), `--border:#D5D5D0` (divisores internos), `--bar-off:#D3D3CE`, `--text:#0D0E0E`, `--sub:#70706C`, `--text-3:#9A9A95`, acento único `--accent:#E85A14`.
  - Oscuro (cohesivo, activable desde Ajustes): `--bg:#141413`, `--surface:#1F1F1D`, `--surface-sub:#30302C`, `--border:#2C2C29`, `--bar-off:#30302C`, `--text:#F2F2EF`, `--sub:#8E8E88`, `--accent:#E85A14`.
- **Radios ajustados:** `8px` (`--r-card`) en cards, inputs, botones y contenedores; `6px` (`--r-icon`) en badge de reloj, chips, tiles de documentos y pills; `999px` en botones circulares, checks e isla flotante.
- **Tipografía:** `Inter` (`InterVariable.ttf`) para UI general y `GoogleSans` (`GoogleSans.ttf`, cacheada en runtime por `sw.js`, no precargada en `CORE`) para títulos de proyecto, encabezados de pantalla, montos y cifras clave (`tabular-nums`).
- **Inicio de 3 bloques (sin KPI strip ni carrusel de notificaciones ni contadores/fracciones):**
  1. **Barra superior de vencimiento (`.due-bar`):** card `#E2E2DF` (`8px`) con icono cuadrado `#E85A14` (`6px`, negro en ámbar, neutro en calma), título, texto en español (`Vencida hace …` / `Vence en …` / `En …`) y check rápido circular `#CFCFCA`.
  2. **Tareas pendientes (máx. 5 visibles + scroll animado):** una sola card `#E2E2DF` (`8px`) con `#nextTasks` limitado a `max-height: 316px`, `scroll-snap-type: y proximity`, degradados superior/inferior dinámicos (`.has-top-fade` / `.has-bottom-fade`), entrada escalonada (`taskRowIn`), reveal suave con `IntersectionObserver` para tareas 6+, y `dueOrder()` cronológico con completadas siempre al final.
  3. **Proyectos en curso (`.home-proj-rail`):** rail horizontal `scroll-snap` de cards `#E2E2DF` (`264px`) con etapa + círculo de flecha (`#E85A14` en el primero, `#CFCFCA` en los demás), título en `GoogleSans`, cliente, mini gráfico suizo de 14 barras (negro + naranja + `#D3D3CE`), y pie con monto (`$` oculto para `produccion`) y fecha. Indicador de puntos `#homeProjDots` sincronizado al scroll.
- **Navegación atrás nativa (`History API` + `popstate`):** sincronización automática de overlays (`lightbox` → `sheetPick` → `sheet` → `projPop` → `appsOpen` → `speedOpen`), pantallas internas y pestañas (las pestañas secundarias siempre apilan sobre `home` para que el gesto/botón atrás del teléfono vuelva a Inicio en vez de cerrar la app).
- **Dock flotante y menús en dark frosted glass (inspirado en Floe):** píldora compacta de `52px` (`rgba(18,20,24,.72)` → `rgba(10,11,14,.80)` con `blur(26px) saturate(185%)`, borde fino `rgba(255,255,255,.15)` y highlight interno), iconos nítidos, indicador `.fchev .ic` invertido para legibilidad en ambos temas, botón `+` de `52×52px` en `#E85A14`, y panel `Complementos` / `speed-dial` en el mismo cristal oscuro translúcido.

