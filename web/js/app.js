/* ClickUp mobile UI clone — router, estado y pantallas (ES) */
const app = document.getElementById('app');

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (route().screen === 'settings') render();
});
window.addEventListener('appinstalled', () => { deferredPrompt = null; });

const state = {
  theme: 'dark',
  stack: [{ screen: 'home' }],
  drawer: false,
  sheet: null,
  appsOpen: false,
  speedOpen: false,
  recentSearches: ['Onboarding', 'Cotizador', 'Presupuesto Q4'],
  taskFilter: 'all',
  taskQuery: '',
  citeOpen: 0,
  dismissedTasks: [],
  dueAt: {},
  deleteTarget: null,
  extraQuotes: {},
  dismissedNotifs: [],
  archivedNotifs: [],
  newProjectClient: undefined,
  sheetPick: null,
  createContactId: undefined,
  createProjectKid: undefined,
  createDraft: {},
  fichaKid: null,
  stageKid: null,
  quoteTarget: null,
  quoteLabels: {},
  quoteBasePill: {},
  dbLoaded: false,
  dbTasks: false,
  dbContracts: {},
  photos: {},
  designFiles: {},
  projPop: null,
  notes: {},
  boardImages: {},
  lightbox: null,
  animNext: true,
  chatFilter: 'all',
  listId: 'proyectos',
  taskId: 't1',
  inboxTab: 'entrada',
  search: '',
  showDone: true,
  notificationsOn: true,
};
const PREFS_KEY = 'qboPrefsV1';
function loadPrefs() { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch (e) { return {}; } }
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: state.theme, notificationsOn: state.notificationsOn, profile: state.profileOverride || null })); } catch (e) { /* sin storage */ } }
function meProfile() { return state.profileOverride || { name: ME.name, email: ME.email }; }
const __prefsInit = loadPrefs();
if (__prefsInit.theme === 'light' || __prefsInit.theme === 'dark') state.theme = __prefsInit.theme;
if (typeof __prefsInit.notificationsOn === 'boolean') state.notificationsOn = __prefsInit.notificationsOn;
state.profileOverride = (__prefsInit.profile && __prefsInit.profile.name) ? __prefsInit.profile : null;
const BOARD_KEY = 'qboBoardV1';
try { const __b = JSON.parse(localStorage.getItem(BOARD_KEY) || '{}'); if (__b.notes) state.notes = __b.notes; if (__b.images) state.boardImages = __b.images; } catch (e) { /* sin storage */ }
function saveBoard() { try { localStorage.setItem(BOARD_KEY, JSON.stringify({ notes: state.notes, images: state.boardImages })); } catch (e) { /* cuota */ } }

/* Permite abrir una pantalla concreta para las capturas/pixelmatch */
const __q = new URLSearchParams(location.search);
if (__q.get('screen')) {
  const entry = { screen: __q.get('screen') };
  if (__q.get('kid')) entry.kid = __q.get('kid');
  if (__q.get('id')) entry.id = __q.get('id');
  state.stack = [entry];
}
if (__q.get('apps') === '1') state.appsOpen = true;

const $ = (s, r = document) => r.querySelector(s);
const DUE_HOURS = { t1: -3, t2: 26, t4: 52, t5: 96, t3: 144, t6: 288 };
let countdownTimer = null;
function dueAtFor(t) {
  if (!(t.id in state.dueAt)) state.dueAt[t.id] = Date.now() + (DUE_HOURS[t.id] ?? 72) * 36e5;
  return state.dueAt[t.id];
}
function fmtRemaining(ms) {
  const abs = Math.abs(ms);
  if (ms >= 48 * 36e5) {
    const h = Math.floor(ms / 36e5);
    return `${Math.floor(h / 24)}d ${h % 24}h`;
  }
  const p2 = (n) => String(n).padStart(2, '0');
  return `${Math.floor(abs / 36e5)}:${p2(Math.floor(abs / 6e4) % 60)}:${p2(Math.floor(abs / 1e3) % 60)}`;
}
function dueZone(ms) { return ms < 0 ? 'zone-red' : ms < 48 * 36e5 ? 'zone-amber' : 'zone-green'; }
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtMoney = (n) => '$' + Number(n).toLocaleString('es-MX');
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const route = () => state.stack[state.stack.length - 1];

function go(screen, params = {}) {
  state.stack.push({ screen, ...params });
  state.drawer = false;
  state.sheet = null;
  state.appsOpen = false;
  state.speedOpen = false;
  state.animNext = true;
  render();
}
function back() {
  if (state.stack.length > 1) state.stack.pop();
  state.drawer = false;
  state.sheet = null;
  state.appsOpen = false;
  state.speedOpen = false;
  state.animNext = true;
  render();
}
function tab(name) {
  state.stack = [{ screen: name }];
  state.drawer = false;
  state.sheet = null;
  state.appsOpen = false;
  state.speedOpen = false;
  state.animNext = true;
  render();
}

/* ---------- átomos ---------- */
function avatar(key, cls = '') {
  const p = PEOPLE[key] || { initials: key, color: '#7B68EE' };
  return `<span class="avatar ${cls}" style="background:${p.color}">${p.initials}</span>`;
}
function avatarStack(keys) {
  return `<span class="avatar-stack">${keys.slice(0, 3).map((k) => avatar(k, 'sm')).join('')}</span>`;
}
function statusPill(id, small) {
  const s = STATUSES.find((x) => x.id === id) || STATUSES[0];
  return `<span class="pill ${s.cls}" style="${small ? 'height:19px;font-size:9.5px;padding:0 6px' : ''}">${s.name}</span>`;
}
function statusColor(id) {
  const s = STATUSES.find((x) => x.id === id);
  return s ? s.color : '#87909E';
}

const PRIO = {
  urgent: { label: 'Urgente', color: '#E5484D' },
  high: { label: 'Alta', color: '#F76808' },
  normal: { label: 'Normal', color: '#0091FF' },
  low: { label: 'Baja', color: '#9AA1AC' },
};
function prioIcon(p) {
  const x = PRIO[p] || PRIO.normal;
  return `<span class="meta-item" style="color:${x.color}">${icon('flag', 'sm')}${x.label}</span>`;
}
function taskRow(t) {
  const done = t.status === 'complete';
  return `<div class="task-row" data-act="task" data-id="${t.id}">
    <button class="tcheck ${done ? 'done' : ''}" data-act="check" data-id="${t.id}" style="border-color:${done ? '' : statusColor(t.status)}" aria-label="Completar"></button>
    <div class="task-main">
      <div class="task-name ${done ? 'done' : ''}">${esc(t.name)}</div>
      <div class="task-meta">
        ${t.due ? `<span class="meta-item ${t.dueCls || ''}">${icon('calendar', 'sm')}${esc(t.due)}</span>` : ''}
        ${prioIcon(t.priority)}
        ${t.subtasks ? `<span class="meta-item">${icon('subtask', 'sm')}${t.subtasksDone}/${t.subtasks}</span>` : ''}
        ${t.comments ? `<span class="meta-item">${icon('comment', 'sm')}${t.comments}</span>` : ''}
      </div>
    </div>
    <div class="task-right">${avatarStack(t.assignees)}</div>
  </div>`;
}

/* ---------- dock flotante: Inicio · Proyectos · Contactos · Complementos ---------- */
const SPEED_ACTIONS = [
  { id: 'contacto', label: 'Contacto', icon: 'person' },
  { id: 'proyecto', label: 'Proyecto', icon: 'folder' },
  { id: 'tarea', label: 'Tarea', icon: 'checklist' },
];
function dockHTML(active) {
  const scr = (active && active !== '') ? active : route().screen;
  const cur = scr === 'home' ? 'home'
    : ['projects', 'list', 'task', 'space'].includes(scr) ? 'projects'
    : ['contacts', 'chats'].includes(scr) ? 'contacts' : '';
  const open = state.appsOpen;
  const tabFor = (key) => ((cur === key) || (key === 'apps' && open) || (!cur && key === 'home')) ? 0 : -1;
  return `<div class="dock">
    <nav class="floatnav" aria-label="Navegación principal">
      <button class="fitem${cur === 'home' && !open ? ' selected' : ''}" data-act="tab:home" aria-label="Inicio" aria-current="${cur === 'home' ? 'page' : 'false'}" tabindex="${tabFor('home')}">${homeGlyph()}</button>
      <button class="fitem${cur === 'projects' && !open ? ' selected' : ''}" data-act="tab:projects" aria-label="Proyectos" aria-current="${cur === 'projects' ? 'page' : 'false'}" tabindex="${tabFor('projects')}">${hammerGlyph()}</button>
      <button class="fitem${cur === 'contacts' && !open ? ' selected' : ''}" data-act="tab:contacts" aria-label="Contactos" aria-current="${cur === 'contacts' ? 'page' : 'false'}" tabindex="${tabFor('contacts')}">${contactGlyph()}</button>
      <button class="fitem${open ? ' selected open' : ''}" data-act="apps" aria-label="Complementos" aria-expanded="${open}" tabindex="${tabFor('apps')}">${dockGridGlyph()}<span class="fchev">${icon(open ? 'chevronUp' : 'chevronDown', 'xs')}</span></button>
    </nav>
    <div class="speed-wrap">
      ${state.speedOpen ? `<div class="speed-actions" role="menu" aria-label="Crear">${SPEED_ACTIONS.map((a, i) => `<button class="speed-act" style="--d:${SPEED_ACTIONS.length - 1 - i}" role="menuitem" data-act="speed:${a.id}"><span class="speed-chip" aria-hidden="true">${a.label}</span><span class="speed-circ">${icon(a.icon)}</span></button>`).join('')}</div>` : ''}
      <button class="dock-plus${state.speedOpen ? ' open' : ''}" data-act="speed" aria-haspopup="menu" aria-expanded="${state.speedOpen}" aria-label="Crear">${iconTint('plus', 'currentColor', 24)}</button>
    </div>
  </div>`;
}

/* ---------- home ---------- */
function recentRow(r, i = 0) {
  const isDash = String(r.id).startsWith('dash');
  const glyph = r.glyph === 'grid'
    ? `<span class="grid-glyph" style="color:${r.color}">${gridGlyph()}</span>`
    : iconTint(r.icon, r.color, 21);
  return `<button class="recent-row" style="--i:${i}" data-act="${isDash ? 'toast:Panel' : 'list'}" data-id="${r.id}">
    <span class="rr-ico">${glyph}</span>
    <span class="rr-main"><span class="rr-name">${esc(r.name)}</span></span>
  </button>`;
}
function spaceRow(s) {
  return `<button class="recent-row" data-act="space" data-id="${s.id}">
    <span class="space-ico" style="width:26px;height:26px;border-radius:8px;background:${s.color};font-size:12px">${s.initials}</span>
    <span class="rr-main"><span class="rr-name">${esc(s.name)}</span><span class="rr-sub">${s.lists.length} listas</span></span>
  </button>`;
}

/* Expanding search (UI Stacks): botón redondo que se abre en píldora (side=end) */
function xSearchHTML(inputId, label, placeholder) {
  return `<div class="xsearch" data-xsearch>
    <div class="xs-field">
      <input id="${inputId}" placeholder="${placeholder}" autocomplete="off" aria-label="${label}" aria-keyshortcuts="Control+K">
      <span class="xs-count" aria-live="polite"></span>
      <kbd class="xs-kbd" aria-hidden="true">/</kbd>
      <button class="xs-clear clear-btn" type="button" aria-label="Limpiar y cerrar">${icon('close', 'sm')}</button>
    </div>
    <button class="xs-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="${label}">${icon('search', 'sm')}</button>
  </div>`;
}
function bindXSearch(wrap) {
  if (!wrap || wrap._bound) return;
  wrap._bound = true;
  const input = wrap.querySelector('input');
  const btn = wrap.querySelector('.xs-btn');
  const clear = wrap.querySelector('.xs-clear');
  const count = wrap.querySelector('.xs-count');
  const openIt = () => { wrap.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); input.focus(); };
  const closeIt = (doClear) => {
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    if (doClear && input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
    btn.focus();
  };
  wrap._open = openIt;
  wrap._close = closeIt;
  wrap._setCount = (n) => { count.textContent = input.value ? (n === 1 ? '1 resultado' : `${n} resultados`) : ''; };
  btn.addEventListener('click', () => { wrap.classList.contains('open') ? closeIt(false) : openIt(); });
  clear.addEventListener('click', () => closeIt(true));
  input.addEventListener('focus', () => wrap.classList.add('is-focus'));
  input.addEventListener('blur', () => setTimeout(() => wrap.classList.remove('is-focus'), 60));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeIt(true); }
  });
}

function dueOrder(t) {
  if (t.dueCls === 'overdue') return -1;
  if (t.due === 'Hoy') return 0;
  if (t.due === 'Mañana') return 1;
  const m = String(t.due || '').match(/\d+/);
  return 100 + (m ? parseInt(m[0], 10) : 999);
}
function dueGroup(t) {
  return t.due === 'Hoy' ? 'Hoy' : t.due === 'Mañana' ? 'Mañana' : 'Resto';
}
function duePill(t) {
  if (t.dueCls === 'overdue') return ['Vencida', 'overdue'];
  if (t.due === 'Hoy') return ['Hoy', 'today'];
  if (t.due === 'Mañana') return ['Mañana', 'progress'];
  return [t.due || 'Sin fecha', 'date'];
}

function spec(label, value) {
  return `<div class="spec-row"><span>${label}</span><strong>${value}</strong></div>`;
}
function taskPill(t) {
  if (t.status === 'complete') return ['Hecha', 'done'];
  if (t.dueCls === 'overdue') return ['Vencida', 'overdue'];
  if (t.due === 'Hoy') return ['Hoy', 'today'];
  const st = STATUSES.find((x) => x.id === t.status) || STATUSES[0];
  return [st.name.charAt(0) + st.name.slice(1).toLowerCase(), 'progress'];
}

function screenHome() {
  const projects = PROJECTS_PROGRESS;
  const upcoming = TASKS.filter((t) => !state.dismissedTasks.includes(t.id)).sort((x, y) => dueOrder(x) - dueOrder(y));
  const cite = CITATIONS.find((c) => c.index === state.citeOpen) || null;
  return `<div class="screen anim-in" data-screen="home">
    <div class="scroll" style="padding-bottom:124px">
      ${(() => {
        const nx = upcoming.find((t) => t.status !== 'complete');
        if (!nx) return '';
        const ms = dueAtFor(nx) - Date.now();
        return `<div class="due-bar ${dueZone(ms)}" data-task="${nx.id}">
          <button class="due-main" data-act="task" data-id="${nx.id}" aria-label="Abrir tarea ${esc(nx.name)}">
            <span class="due-clock" aria-hidden="true">${iconTint('timer', 'currentColor', 20)}</span>
            <span class="due-main-text"><span class="due-name">${esc(nx.name)}</span><span class="due-count" id="dueCount">${fmtRemaining(ms)}</span></span>
          </button>
          <button class="due-done" data-act="homeCheck" data-id="${nx.id}" aria-label="Marcar cumplida: ${esc(nx.name)}">${iconTint('check', 'currentColor', 16)}</button>
        </div>`;
      })()}
      <div class="cite-track" id="citeTrack" role="region" aria-label="Fuentes citadas">
          ${(state.notificationsOn ? CITATIONS : []).filter((c) => !state.dismissedNotifs.includes(c.index)).map((c) => `<div class="cite-slide" data-nid="${c.index}">
            <div class="cite-bigcard" data-nid="${c.index}">
              <div class="cite-card-head">
                <span class="cite-tile" style="color:${c.color}">${iconTint(c.glyph, 'currentColor', 16)}</span>
                <div class="cite-card-titles"><div class="cite-title">${esc(c.title)}</div><div class="cite-meta">${esc(c.meta)}</div></div>
              </div>
              <p class="cite-quote">“${esc(c.quote).replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>')}”</p>
            </div>
          </div>`).join('')}
        </div>

            <div class="glass-panel action-panel">
        <div class="cite-card-head">
          <div class="cite-card-titles"><div class="gp-title">Próximas tareas</div><div class="next-sub">De tus listas · ${esc(WORKSPACE.name)}</div></div>
        </div>
        <div class="task-scroll next-timeline" id="nextTasks" style="margin-top:8px">
          ${upcoming.length ? upcoming.map((t) => {
            const projs = (t.projects || []).length ? (t.projects || []).map((pid) => PROJECTS_PROGRESS.find((pp) => pp.id === pid)).filter(Boolean) : [PROJECTS_PROGRESS[0]];
            return `<div class="next-row${t.status === 'complete' ? ' done' : ''}" data-act="task" data-id="${t.id}">
              <button class="next-check${t.dueCls === 'overdue' ? ' overdue' : ''}${t.status === 'complete' ? ' done' : ''}" data-act="homeCheck" data-id="${t.id}" aria-pressed="${t.status === 'complete'}" aria-label="${t.status === 'complete' ? 'Marcar pendiente' : 'Completar'} ${esc(t.name)}">${t.status === 'complete' ? iconTint('check', 'currentColor', 12) : ''}</button>
              <div class="next-main">
                <div class="next-name">${esc(t.name)}</div>
                <div class="next-chips">
                  <span class="next-sel"><button class="proj-chip-btn" data-act="projPop:${t.id}" data-id="${t.id}" aria-haspopup="true" aria-expanded="${state.projPop === t.id}" aria-label="Proyectos impactados: ${esc(projs.map((pp) => pp.name).join(', '))}"><span class="proj-dots3" aria-hidden="true"><i></i><i></i><i></i></span></button></span>
                  <span class="next-chip">${icon('calendar', 'xs')}${esc(t.dueCls === 'overdue' ? 'Vencida' : (t.due || 'Sin fecha'))}</span>
                </div>
              </div>
              <button class="next-x" data-act="dismissTask" data-id="${t.id}" aria-label="Quitar ${esc(t.name)}">${icon('close', 'xs')}</button>
            </div>`;
          }).join('') : '<div class="gp-empty">Nada por aquí<span>Todo hecho</span></div>'}
        </div>
        <div class="gp-foot"><span>${upcoming.filter((t) => t.status !== 'complete').length} abiertas</span></div>
      </div>

      <div class="glass-panel action-panel proj-home-panel" style="margin-top:14px">
        <div class="gp-title">Proyectos en curso</div>
        <div class="gp-rows home-rows" id="gpRows">
          ${projects.map((t, i) => {
            const [plabel, pcls] = taskPill(t);
            const inner = t.glyph === 'grid' ? `<span class="grid-glyph">${gridGlyph()}</span>` : iconTint(t.icon, 'currentColor', 18);
            return `<button class="gp-row" style="--i:${i}" data-act="project" data-id="${t.id}">
              <span class="gp-ico" style="background:color-mix(in srgb, ${t.color} 16%, transparent);color:${t.color}">${inner}</span>
              <span class="gp-main"><span class="gp-name">${esc(t.name)}</span><span class="gp-sub">${esc(t.sub)} · ${esc(t.due)}</span></span>
              <span class="pill gp-pill ${pcls}">${plabel}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
    </div>
    ${dockHTML('home')}
  </div>`;
}

/* ---------- proyectos ---------- */
function screenProjects() {
  const tile = (color, inner) => `<span class="gp-ico" style="background:color-mix(in srgb, ${color} 16%, transparent);color:${color}">${inner}</span>`;
  const projIcon = (r) => (r.glyph === 'grid' ? `<span class="grid-glyph">${gridGlyph()}</span>` : iconTint(r.icon, 'currentColor', 18));
  return `<div class="screen anim-in" data-screen="projects">
    <div class="scroll" style="padding-top:12px;padding-bottom:124px">
      <div class="glass-panel action-panel proj-home-panel">
        <div class="gp-head">
          <div class="gp-title">Proyectos activos</div>
          <span class="grow"></span>
          ${xSearchHTML('projFilter', 'Buscar proyectos', 'Buscar proyectos…')}
          <button class="icon-btn" data-act="sheet:create" aria-label="Nuevo proyecto">${icon('plus')}</button>
        </div>
        <div class="gp-rows home-rows" id="activeRows">
          ${PROJECTS_PROGRESS.map((t, i) => {
            const [plabel, pcls] = taskPill(t);
            return `<button class="gp-row" style="--i:${i + 1}" data-act="project" data-id="${t.id}" data-longpress="project" data-search="${esc(`${t.name} ${t.sub}`.toLowerCase())}">
              ${tile(t.color, projIcon(t))}
              <span class="gp-main"><span class="gp-name">${esc(t.name)}</span><span class="gp-sub">${esc(t.sub)} · ${esc(t.due)}</span></span>
              <span class="pill gp-pill ${pcls}">${plabel}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="gp-foot"><span id="projCountL">${PROJECTS_PROGRESS.length} proyectos · ${esc(WORKSPACE.name)}</span><span>${TASKS.length} tareas</span></div>
      </div>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- contactos ---------- */
function screenContacts() {
  /* Agrupación por MES (criterio provisional: entrega más temprana de sus proyectos;
     cambiar a fecha agendada cuando se decida). Sin fechas exactas. */
  const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const MES_NUM = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };
  const monthOf = (c) => {
    const dates = (CONTACT_PROJECTS[c.id] || [])
      .map((pp) => {
        const m = String(pp.delivery || '').toLowerCase().match(/(\d+)\s*([a-z]{3})/);
        if (!m || !MES_NUM[m[2]]) return null;
        const mo = MES_NUM[m[2]];
        return { sort: (mo <= 10 ? 2027 : 2026) * 100 + mo, label: `${MES[mo - 1]} ${mo <= 10 ? 2027 : 2026}` };
      })
      .filter(Boolean)
      .sort((a, b) => a.sort - b.sort);
    return dates.length ? dates[0] : { sort: 99999, label: 'Sin fecha' };
  };
  const groups = new Map();
  CONTACTS.forEach((c) => {
    const m = monthOf(c);
    if (!groups.has(m.label)) groups.set(m.label, { label: m.label, sort: m.sort, items: [] });
    groups.get(m.label).items.push(c);
  });
  const ordered = [...groups.values()].sort((a, b) => a.sort - b.sort);
  return `<div class="screen anim-in" data-screen="contacts">
    <div class="scroll" style="padding-top:12px;padding-bottom:124px;display:flex;flex-direction:column">
      <div class="glass-panel fill-panel">
        <div class="gp-head">
          <div class="gp-title">Contactos</div>
          <span class="grow"></span>
          ${xSearchHTML('contactSearch', 'Buscar contactos', 'Buscar contactos')}
          <button class="icon-btn" data-act="sheet:new-contact" aria-label="Nuevo contacto">${icon('personAdd')}</button>
        </div>
        <div class="gp-rows" id="contactList">
          ${ordered.map((g, gi) => `<div class="contact-group">
            <div class="gp-sec" style="${gi === 0 ? 'margin-top:6px' : 'margin-top:18px'}">${esc(g.label)}</div>
            ${g.items.map((c, i) => `<button class="gp-row" style="--i:${i}" data-act="contact" data-id="${c.id}" data-longpress="contact" data-search="${esc(`${c.name} ${c.role}`.toLowerCase())}">
              <span class="avatar gp-avatar" style="background:${c.color}">${c.initials}</span>
              <span class="gp-main"><span class="gp-name">${esc(c.name)}</span><span class="gp-sub">${esc(c.role)}</span></span>
              <span class="gp-chev">${icon('chevronRight', 'sm')}</span>
            </button>`).join('')}
          </div>`).join('')}
          <div class="gp-empty" id="contactEmpty" hidden>Nada por aquí<span>Prueba con otro nombre</span></div>
        </div>
        <div class="gp-foot"><span id="contactCountL">${CONTACTS.length} contactos · ${esc(WORKSPACE.name)}</span><span>${esc(WORKSPACE.name)}</span></div>
      </div>
    </div>
    ${dockHTML('contacts')}
  </div>`;
}

/* ---------- ficha de contacto: identidad mínima + cards grandes de proyectos ---------- */
function screenContact(r) {
  const c = CONTACTS.find((x) => x.id === r.id) || CONTACTS[1];
  const projects = CONTACT_PROJECTS[c.id] || [];
  return `<div class="screen anim-in" data-screen="contact">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Contacto</div>
      <button class="icon-btn" data-act="tab:chats" aria-label="Abrir chat">${icon('chat')}</button>
    </div>
    <div class="scroll" style="padding:6px 16px 124px">
      <div class="contact-head">
        <span class="avatar contact-big" style="background:${c.color}">${c.initials}</span>
        <div class="contact-name">${esc(c.name)}</div>
        <button class="contact-phone" data-act="copyPhone" data-copy="${esc(c.phone)}" aria-label="Copiar número ${esc(c.phone)}">${iconTint('copy', 'currentColor', 12)}${esc(c.phone)}</button>
        <div class="contact-actions">
          <a class="contact-act call" href="tel:${c.phone.replace(/\s/g, '')}" aria-label="Llamar a ${esc(c.name)}">${iconTint('phone', 'currentColor', 16)}Llamar</a>
          <a class="contact-act wa" href="https://wa.me/${c.phone.replace(/[^0-9]/g, '')}" target="_blank" rel="noopener" aria-label="Enviar WhatsApp a ${esc(c.name)}">${iconTint('chat', 'currentColor', 16)}WhatsApp</a>
        </div>
      </div>
      <div class="gp-sec" style="margin-top:20px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text);display:flex;align-items:center;gap:8px">Proyectos<span class="grow"></span><button class="icon-btn sm" data-act="newProjectFor" data-id="${c.id}" aria-label="Nuevo proyecto para ${esc(c.name)}">${icon('plus')}</button></div>
      <div class="proj-cards">
        ${projects.length ? projects.map((pp) => `<button class="proj-card" data-act="project" data-kid="${pp.kid}" data-id="${pp.id}" data-longpress="project">
          <span class="proj-dot${pp.active ? ' on' : ''}" role="img" aria-label="${pp.active ? 'Proyecto activo' : 'Proyecto inactivo'}"></span>
          <span class="proj-card-name">${esc(pp.name)}</span>
          <span class="proj-card-addr">${icon('location', 'xs')}${esc(pp.address)}</span>
          <span class="proj-card-budget"><span>Presupuesto</span><strong>${fmtMoney(pp.budget)}</strong></span>
        </button>`).join('') : '<div class="gp-empty">Sin proyectos<span>Este contacto aún no tiene proyectos</span></div>'}
      </div>
    </div>
    ${dockHTML('contacts')}
  </div>`;
}


/* ---------- detalle de proyecto: Técnico · Pizarra · Comercial (deslizable) ---------- */
function findProject(kid, listId) {
  const all = Object.entries(CONTACT_PROJECTS).flatMap(([clientId, arr]) => arr.map((pp) => ({ ...pp, clientId })));
  return all.find((pp) => pp.kid === kid) || all.find((pp) => pp.id === listId) || all[0];
}
function origProject(kid) {
  for (const arr of Object.values(CONTACT_PROJECTS)) {
    const hit = arr.find((pp) => pp.kid === kid);
    if (hit) return hit;
  }
  return null;
}
function approvedQuotes(proj, key) {
  return (state.extraQuotes[key] || [])
    .filter((q) => q.pill === 'Aceptada')
    .map((q) => ({ label: q.label, amount: q.amount || parseInt(String(q.sub).replace(/[^0-9]/g, ''), 10) || 0 }));
}
function lbList() {
  if (!state.lightbox) return [];
  if (state.lightbox.source === 'board-inline') {
    const html = state.notes[state.lightbox.kid] || '';
    return [...String(html).matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]);
  }
  return state.lightbox.source === 'board' ? (state.boardImages[state.lightbox.kid] || []) : (state.photos[state.lightbox.kid] || []);
}
function sanitizeBoardHTML(html) {
  return String(html || '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/(src|href)\s*=\s*"\s*javascript:[^"]*"/gi, '$1="#"');
}
function lbStep(dir) {
  if (!state.lightbox) return;
  const list = lbList();
  if (!list.length) { state.lightbox = null; return; }
  state.lightbox.idx = Math.max(0, Math.min(list.length - 1, (state.lightbox.idx || 0) + dir));
}
function lightboxHTML() {
  if (!state.lightbox) return '';
  const list = lbList();
  if (!list.length) return '';
  const idx = Math.max(0, Math.min(list.length - 1, state.lightbox.idx || 0));
  state.lightbox.idx = idx;
  return `<div class="lightbox" role="dialog" aria-label="Galería de fotos">
    <div class="lightbox-head">
      <button class="icon-btn" data-act="lbClose" aria-label="Cerrar galería">${icon('close')}</button>
      <span class="lightbox-count" aria-live="polite">${idx + 1} / ${list.length}</span>
      <span class="lightbox-spacer"></span>
    </div>
    <div class="lightbox-stage" id="lightboxStage">
      <img class="lightbox-img" src="${list[idx]}" alt="Foto ${idx + 1} de ${list.length}">
      <button class="lightbox-nav prev" data-act="lbPrev" aria-label="Foto anterior"${idx === 0 ? ' disabled' : ''}>${icon('chevronLeft')}</button>
      <button class="lightbox-nav next" data-act="lbNext" aria-label="Foto siguiente"${idx === list.length - 1 ? ' disabled' : ''}>${icon('chevronRight')}</button>
    </div>
  </div>`;
}
function boardPreviewHTML(text) {
  const lines = String(text || '').split('\n');
  let html = '';
  let inUl = false; let inOl = false; let inQuote = false;
  const closeBlocks = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
    if (inQuote) { html += '</blockquote>'; inQuote = false; }
  };
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) { closeBlocks(); continue; }
    let m;
    if ((m = line.match(/^#\s+(.*)$/))) { closeBlocks(); html += `<h1>${inline(m[1])}</h1>`; }
    else if ((m = line.match(/^##\s+(.*)$/))) { closeBlocks(); html += `<h2>${inline(m[1])}</h2>`; }
    else if ((m = line.match(/^>\s?(.*)$/))) { if (!inQuote) { closeBlocks(); html += '<blockquote>'; inQuote = true; } html += `<p>${inline(m[1])}</p>`; }
    else if ((m = line.match(/^- \[( |x|X)\]\s+(.*)$/))) { closeBlocks(); html += `<div class="board-check"><input type="checkbox" disabled${m[1].toLowerCase() === 'x' ? ' checked' : ''}><span>${inline(m[2])}</span></div>`; }
    else if ((m = line.match(/^[-*]\s+(.*)$/))) {
      if (inQuote) { html += '</blockquote>'; inQuote = false; }
      if (!inUl) { if (inOl) { html += '</ol>'; inOl = false; } html += '<ul>'; inUl = true; }
      html += `<li>${inline(m[1])}</li>`;
    } else if ((m = line.match(/^\d+\.\s+(.*)$/))) {
      if (inQuote) { html += '</blockquote>'; inQuote = false; }
      if (!inOl) { if (inUl) { html += '</ul>'; inUl = false; } html += '<ol>'; inOl = true; }
      html += `<li>${inline(m[1])}</li>`;
    } else { closeBlocks(); html += `<p>${inline(line)}</p>`; }
  }
  closeBlocks();
  return html || '<p class="board-preview-empty">Sin contenido todavía</p>';
}
function screenProject(r) {
  const proj = findProject(r.kid, r.id);
  const client = CONTACTS.find((c) => c.id === proj.clientId) || CONTACTS[1];
  const key = proj.kid || proj.id;
  const PROJ_STAGES = ['Cotización', 'Diseño 3D', 'Producción', 'Instalación', 'Cierre'];
  const stage = proj.stage ?? (proj.status === 'complete' ? 4 : proj.status === 'review' ? 3 : proj.status === 'progress' ? 2 : 1);
  const stageName = proj.stageName || PROJ_STAGES[stage];
  const noteVal = state.notes[key] || '# Notas del proyecto\n\nEscribe aquí como en una libreta: viñetas, fotos y dibujos vendrán después.\n\n- Primera idea\n- [ ] Revisar medidas con el cliente\n';
  const boardHtmlBase = /<(?:h1|h2|p|ul|ol|li|div|blockquote|img|b|strong|i|em)\b/i.test(noteVal) ? noteVal : boardPreviewHTML(noteVal);
  const legacyImgs = state.boardImages[key] || [];
  const boardHtml = boardHtmlBase + (legacyImgs.length && !/<img\b/i.test(boardHtmlBase) ? legacyImgs.map((src) => `<img class="board-embed" src="${src}" alt="Imagen de la pizarra">`).join('') : '');
  const spec = (label, value) => `<div class="spec-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
  const parts = [['Anticipo', .3], ['Producción', .4], ['Instalación', .2], ['Resto a entrega', .1]];
  const quotes = state.extraQuotes[key] || [];
  const contractApproved = approvedQuotes(proj, key);
  const contractTotal = contractApproved.reduce((a, q) => a + (q.amount || 0), 0);
  const hasFicha = !!((proj.surface && proj.surface !== '—') || (proj.materials && proj.materials !== '—'));
  const payments = parts.map(([label, pct], i) => ({ label, pct: Math.round(pct * 100), paid: i < stage, amount: Math.round((proj.budget || 0) * pct) }));
  const pagado = payments.filter((pay) => pay.paid).reduce((a, pay) => a + pay.amount, 0);
  const saldoPendiente = (proj.budget || 0) - pagado;
  return `<div class="screen anim-in" data-screen="project">
    <div class="topbar proj-topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <nav class="proj-menu" aria-label="Secciones del proyecto">
        ${['Técnico', 'Pizarra', 'Comercial'].map((label, i) => `<button class="proj-tab${i === 0 ? ' active' : ''}" data-projtab="${i}" role="tab" aria-selected="${i === 0}">${label}</button>`).join('')}
      </nav>
    </div>
    <div class="proj-progress${proj.active ? '' : ' paused'}">
      <div class="proj-progress-head">
        <span class="proj-progress-label">Estado actual</span>
        <button class="proj-stage-btn" data-act="openProjectStage" data-kid="${key}" aria-haspopup="listbox" aria-label="Cambiar etapa actual: ${esc(stageName)}"><span class="stage-dot${proj.active ? ' on' : ''}" aria-hidden="true"></span>${esc(stageName)}${icon('chevronDown', 'xs')}</button>
      </div>
      <div class="proj-segs" role="progressbar" aria-valuenow="${stage + 1}" aria-valuemin="1" aria-valuemax="5" aria-label="Etapa actual: ${stageName}">${PROJ_STAGES.map((_, i) => `<span class="proj-seg${i <= stage ? ' on' : ''}"></span>`).join('')}</div>
    </div>
    <div class="proj-swipe" id="projSwipe">
      <section class="proj-page" aria-label="Detalles técnicos">
        <div class="glass-panel" style="padding:6px 18px">
          <div class="spec-project">${esc(proj.name)}</div>
          <button class="spec-row spec-link" data-act="contact" data-id="${client.id}" aria-label="Ir al contacto ${esc(client.name)}">
            <span>Cliente</span>
            <strong class="spec-client"><span class="client-ico" aria-hidden="true">${contactGlyph()}</span><span class="spec-client-name">${esc(client.name)}</span>${icon('chevronRight', 'xs')}</strong>
          </button>
          <div class="spec-row"><span>Dirección</span><strong class="spec-addr"><span class="gmap-badge" aria-hidden="true">${iconTint('location', 'currentColor', 11)}</span>${esc(proj.address)}</strong></div>
          ${spec('Fecha de cierre', proj.delivery || '—')}
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Documentos</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          <button class="doc-row" data-act="ficha" data-kid="${key}" data-id="${proj.id}">
            <span class="doc-tile">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Ficha técnica</span><span class="doc-sub">${hasFicha ? 'PDF · Planos y medidas' : 'Sin ficha · Añadir'}</span></span>
            ${icon('chevronRight', 'sm')}
          </button>
          <button class="doc-row" data-act="design3d" data-kid="${key}" data-id="${proj.id}">
            <span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Diseño 3D</span><span class="doc-sub">Modelo · Renders</span></span>
            ${icon('chevronRight', 'sm')}
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Fotos terminadas</div>
        <div class="photo-strip">
          <button class="photo-tile photo-add" data-act="uploadPhotos" aria-label="Subir fotos terminadas">${icon('plus')}</button>
          ${(state.photos[key] || []).map((src, i) => `<span class="photo-item"><button class="photo-open" data-act="openPhoto" data-idx="${i}" data-kid="${key}" aria-label="Ver foto ${i + 1} a pantalla completa"><img src="${src}" alt="Foto terminada ${i + 1}"></button><button class="photo-del" data-act="delPhoto:${i}" data-id="${key}" aria-label="Eliminar foto">${icon('close', 'xs')}</button></span>`).join('')}
        </div>
        <input type="file" id="photoInput" accept="image/*" multiple hidden>
      </section>
      <section class="proj-page" aria-label="Pizarra">
        <div class="board-wrap">
          <div class="board-tools">
            <button class="board-tool" data-board="h1" aria-label="Título"><span class="bt-ic">H1</span>Título</button>
            <button class="board-tool" data-board="h2" aria-label="Subtítulo"><span class="bt-ic">H2</span>Subtítulo</button>
            <button class="board-tool" data-board="text" aria-label="Texto normal">${icon('doc', 'sm')}Texto</button>
            <button class="board-tool" data-board="bold" aria-label="Negrita"><b>B</b></button>
            <button class="board-tool" data-board="italic" aria-label="Cursiva"><i>I</i></button>
            <button class="board-tool" data-board="bullet" aria-label="Viñetas">${icon('list', 'sm')}Viñetas</button>
            <button class="board-tool" data-board="numbered" aria-label="Lista numerada">${icon('listOrdered', 'sm')}Numerada</button>
            <button class="board-tool" data-board="check" aria-label="Checklist">${icon('checklist', 'sm')}Tarea</button>
            <button class="board-tool" data-board="quote" aria-label="Cita">${icon('quote', 'sm')}Cita</button>
            <button class="board-tool" data-board="image" aria-label="Añadir imagen">${icon('image', 'sm')}Imagen</button>
          </div>
          <div class="board-edit" id="boardEdit" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Pizarra del proyecto" data-ph="Escribe… Usa los botones para títulos, viñetas, checklist e imágenes">${boardHtml}</div>
          <input type="file" id="boardImageInput" accept="image/*" multiple hidden>
        </div>
      </section>
      <section class="proj-page" aria-label="Detalles comerciales">
        <div class="glass-panel commercial-panel" style="padding:16px 18px">
          <div class="money-label">Presupuesto total</div>
          <div class="money-big">${fmtMoney(proj.budget || 0)}</div>
          <div class="saldo-row"><span>Saldo pendiente</span><strong>${fmtMoney(saldoPendiente)}</strong></div>
          ${parts.map(([label, pct]) => spec(label, fmtMoney(Math.round((proj.budget || 0) * pct)))).join('')}
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Cotizaciones</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${quotes.length ? quotes.map((q, qi) => `<button class="doc-row" data-act="editQuote" data-kid="${key}" data-idx="${qi}">
            <span class="doc-tile">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(q.label)}</span><span class="doc-sub">${esc(q.sub)}</span></span>
            <span class="pill gp-pill ${q.cls}">${q.pill}</span>
          </button>`).join('') : '<div class="doc-row" style="cursor:default"><span class="gp-main"><span class="doc-name">Sin cotizaciones</span><span class="doc-sub">Añade la primera cotización del proyecto</span></span></div>'}
          <button class="doc-row" data-act="addQuote" data-kid="${key}">
            <span class="doc-tile">${iconTint('plus', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Añadir cotización</span><span class="doc-sub">Nueva cotización del proyecto</span></span>
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Contrato</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          <button class="doc-row" data-act="contract" data-kid="${key}" data-id="${proj.id}">
            <span class="doc-tile">${iconTint('checklist', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Contrato del proyecto</span><span class="doc-sub">${contractTotal > 0 ? `Desde cotización aprobada · ${fmtMoney(contractTotal)}` : 'Se genera al aprobar una cotización'}</span></span>
            <span class="pill gp-pill ${contractTotal > 0 ? 'done' : 'today'}">${contractTotal > 0 ? 'Listo' : 'Pendiente'}</span>
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Comprobantes de pago</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${payments.map((pay, pi) => `<button class="doc-row" data-act="receipt" data-kid="${key}" data-idx="${pi}" data-id="${proj.id}">
            <span class="doc-tile">${iconTint('wallet', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(pay.label)}</span><span class="doc-sub">${pay.pct} % del presupuesto</span></span>
            <span class="pill gp-pill ${pay.paid ? 'done' : 'today'}">${pay.paid ? 'Pagado' : 'Pendiente'}</span>
          </button>`).join('')}
        </div>
      </section>
    </div>
    ${lightboxHTML()}
    ${dockHTML('projects')}
  </div>`;
}




/* ---------- ficha tecnica: documento legible en telefono, descargable en PDF ---------- */
function screenFicha(r) {
  const proj = findProject(r.kid, r.id);
  const client = CONTACTS.find((c) => c.id === proj.clientId) || CONTACTS[1];
  const STAGES = ['Cotización', 'Diseño 3D', 'Producción', 'Instalación', 'Cierre'];
  const stage = proj.stage ?? (proj.status === 'complete' ? 4 : proj.status === 'review' ? 3 : proj.status === 'progress' ? 2 : 1);
  const hasFicha = !!((proj.surface && proj.surface !== '—') || (proj.materials && proj.materials !== '—'));
  const row = (label, value) => `<div class="ficha-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
  return `<div class="screen anim-in" data-screen="ficha">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Ficha técnica</div>
      <button class="icon-btn" data-act="editFicha" data-kid="${proj.kid}" aria-label="${hasFicha ? 'Editar ficha técnica' : 'Añadir ficha técnica'}">${icon('edit')}</button>
      <button class="icon-btn" data-act="printDoc" aria-label="Descargar PDF">${icon('download')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="ficha-doc printable">
        <div class="ficha-brand">QBO MODULAR</div>
        <h1 class="ficha-title">${esc(proj.name)}</h1>
        <div class="ficha-rows">
          ${row('Cliente', client.name)}
          ${row('Dirección', proj.address)}
          ${row('Superficie', proj.surface || '—')}
          ${row('Materiales', proj.materials || '—')}
          ${row('Fecha de cierre', proj.delivery || '—')}
          ${row('Etapa actual', proj.stageName || STAGES[stage])}
        </div>
        <div class="ficha-sec">Alcance</div>
        ${proj.scope ? `<p class="ficha-p">${esc(proj.scope)}</p>` : `<ul class="ficha-list">
          <li>Fabricación e instalación de mobiliario a medida.</li>
          <li>Materiales: ${esc(proj.materials || '—')}.</li>
          <li>Entrega e instalación en sitio, fecha de cierre ${esc(proj.delivery || '—')}.</li>
        </ul>`}
      </div>
      ${hasFicha ? '' : `<button class="btn-primary" style="margin-top:14px" data-act="editFicha" data-kid="${proj.kid}">Añadir ficha técnica</button>`}
      <button class="btn-primary" style="margin-top:${hasFicha ? 14 : 10}px" data-act="printDoc">Descargar PDF</button>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- contrato: solo lectura, se genera desde las cotizaciones aprobadas ---------- */
function screenContract(r) {
  const proj = findProject(r.kid, r.id);
  const client = CONTACTS.find((c) => c.id === proj.clientId) || CONTACTS[1];
  const key = proj.kid || proj.id;
  const approved = approvedQuotes(proj, key);
  const dbContract = (state.dbContracts[key] || [])[0] || null;
  const total = approved.reduce((a, q) => a + (q.amount || 0), 0);
  const row = (l, v) => `<div class="ficha-row"><span>${l}</span><strong>${esc(v)}</strong></div>`;
  const todayLong = new Date().toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' });
  return `<div class="screen anim-in" data-screen="contract">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Contrato</div>
      <button class="icon-btn" data-act="printDoc" aria-label="Descargar PDF">${icon('download')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="ficha-doc printable">
        <div class="ficha-brand">QBO MODULAR</div>
        <h1 class="ficha-title">Contrato del proyecto</h1>
        ${approved.length ? `
        <div class="receipt-amount">${fmtMoney(total)}</div>
        <div class="ficha-rows">
          ${row('Cliente', client.name)}
          ${row('Proyecto', proj.name)}
          ${row('Dirección', proj.address)}
          ${approved.map((q) => row(q.label, fmtMoney(q.amount))).join('')}
          ${row('Fecha', todayLong)}
          ${row('Estado', 'Vigente')}${dbContract ? row('Archivo', dbContract.filename || 'Contrato') : ''}
        </div>
        <div class="contract-signs">
          <div class="contract-sign">${esc(client.name)}<br>Cliente</div>
          <div class="contract-sign">Qbo Modular<br>Proveedor</div>
        </div>` : `
        <p class="ficha-p">El contrato se genera automáticamente en cuanto una cotización del proyecto esté aprobada.</p>
        <div class="ficha-rows">
          ${row('Cliente', client.name)}
          ${row('Proyecto', proj.name)}
          ${row('Dirección', proj.address)}
          ${row('Estado', 'Pendiente de cotización aprobada')}
        </div>`}
      </div>
      ${dbContract && dbContract.url ? `<a class="btn-primary" style="margin-top:14px;display:flex;align-items:center;justify-content:center;text-decoration:none" href="${esc(dbContract.url)}" target="_blank" rel="noopener">Abrir contrato</a>` : ''}${approved.length ? '<button class="btn-primary" style="margin-top:14px" data-act="printDoc">Descargar PDF</button>' : ''}
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- comprobante de pago: recibo imprimible ---------- */
function screenReceipt(r) {
  const proj = findProject(r.kid, r.id);
  const client = CONTACTS.find((c) => c.id === proj.clientId) || CONTACTS[1];
  const parts = [['Anticipo', .3], ['Producción', .4], ['Instalación', .2], ['Resto a entrega', .1]];
  const idx = Math.max(0, Math.min(parts.length - 1, parseInt(r.idx, 10) || 0));
  const stage = proj.stage ?? 0;
  const [label, pct] = parts[idx];
  const amount = Math.round((proj.budget || 0) * pct);
  const paid = idx < stage;
  const row = (l, v) => `<div class="ficha-row"><span>${l}</span><strong>${esc(v)}</strong></div>`;
  return `<div class="screen anim-in" data-screen="receipt">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Comprobante</div>
      <button class="icon-btn" data-act="printDoc" aria-label="Descargar PDF">${icon('download')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="ficha-doc printable">
        <div class="ficha-brand">QBO MODULAR</div>
        <h1 class="ficha-title">Comprobante de pago</h1>
        <div class="receipt-amount">${fmtMoney(amount)}</div>
        <div class="ficha-rows">
          ${row('Concepto', label)}
          ${row('Proyecto', proj.name)}
          ${row('Cliente', client.name)}
          ${row('Estado', paid ? 'Pagado' : 'Pendiente')}
        </div>
      </div>
      <button class="btn-primary" style="margin-top:14px" data-act="printDoc">Descargar PDF</button>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- diseno 3D: vista previa (mockup) + archivo subido ---------- */
function screenDesign3D(r) {
  const proj = findProject(r.kid, r.id);
  const files = state.designFiles[proj.kid || proj.id] || [];
  return `<div class="screen anim-in" data-screen="design3d">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Diseño 3D</div>
      <button class="icon-btn" data-act="uploadDesign" aria-label="Subir archivo 3D">${icon('upload')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="design-stage" role="img" aria-label="Vista previa del modelo 3D (mockup)">
        <svg viewBox="0 0 320 220" class="design-svg" aria-hidden="true">
          <polygon points="45,178 275,178 240,200 80,200" fill="rgba(255,255,255,.03)" stroke="rgba(255,255,255,.20)"/>
          <polygon points="105,88 235,88 259,64 129,64" fill="rgba(255,165,0,.10)" stroke="rgba(255,165,0,.65)"/>
          <polygon points="235,88 259,64 259,146 235,170" fill="rgba(255,255,255,.02)" stroke="rgba(255,255,255,.35)"/>
          <rect x="105" y="88" width="130" height="82" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.5)"/>
          <line x1="148" y1="88" x2="148" y2="170" stroke="rgba(255,255,255,.28)"/>
          <line x1="192" y1="88" x2="192" y2="170" stroke="rgba(255,255,255,.28)"/>
          <line x1="128" y1="102" x2="142" y2="102" stroke="rgba(255,165,0,.8)" stroke-width="2" stroke-linecap="round"/>
          <line x1="170" y1="102" x2="184" y2="102" stroke="rgba(255,165,0,.8)" stroke-width="2" stroke-linecap="round"/>
          <line x1="212" y1="102" x2="226" y2="102" stroke="rgba(255,165,0,.8)" stroke-width="2" stroke-linecap="round"/>
          <line x1="105" y1="190" x2="235" y2="190" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 3"/>
          <text x="170" y="206" text-anchor="middle" font-size="10" fill="rgba(255,255,255,.45)">240 cm</text>
          <line x1="272" y1="64" x2="272" y2="146" stroke="rgba(255,255,255,.35)" stroke-dasharray="3 3"/>
          <text x="284" y="108" font-size="10" fill="rgba(255,255,255,.45)">90 cm</text>
        </svg>
        <span class="design-badge">Vista previa</span>
      </div>
      <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Archivo</div>
      ${files.length ? files.map((f) => `<a class="file-card" href="${f.dataUrl}" download="${esc(f.name)}">
        <span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span>
        <span class="gp-main"><span class="doc-name">${esc(f.name)}</span><span class="doc-sub">${f.size ? fmtSize(f.size) : 'Archivo del proyecto'} · Toca para descargar</span></span>
        ${icon('download', 'sm')}
      </a>`).join('') : `<button class="doc-zone" data-act="uploadDesign" style="margin-top:10px">
        ${iconTint('upload', 'currentColor', 20)}
        <span>Subir archivo 3D</span><small>.skp · .glb · .zip</small>
      </button>`}
      <input type="file" id="designInput" accept=".skp,.glb,.gltf,.zip,.pdf,.dae,.obj" multiple hidden>
    </div>
    ${dockHTML('projects')}
  </div>`;
}


/* ---------- notificaciones archivadas ---------- */
function screenArchive() {
  return `<div class="screen anim-in" data-screen="archive">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Archivadas</div>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      ${state.archivedNotifs.length ? `<div class="glass-panel" style="padding:4px 16px">
        ${state.archivedNotifs.map((c) => `<div class="doc-row" style="cursor:default">
          <span class="doc-tile" style="color:${c.color}">${iconTint(c.glyph, 'currentColor', 18)}</span>
          <span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(c.source)} · ${esc(c.meta)}</span></span>
          <button class="icon-btn sm" data-act="restoreNotif:${c.index}" aria-label="Restaurar notificación">${icon('undo', 'sm')}</button>
        </div>`).join('')}
      </div>` : '<div class="gp-empty">Sin archivadas<span>Desliza una notificación hacia arriba o abajo para archivarla</span></div>'}
    </div>
    ${dockHTML('')}
  </div>`;
}

/* ---------- chats ---------- */
function screenChats() {
  const filters = [['all', 'Sin leer'], ['dm', 'MD'], ['channels', 'Canales']];
  return `<div class="screen anim-in" data-screen="chats">
    <div class="chats-head">
      <div class="chats-titlebar">
        <div class="chats-title grow">Chats</div>
        <button class="icon-btn" data-act="toast:Nuevo chat" aria-label="Nuevo chat">${icon('personAdd')}</button>
        <button class="avatar me chats-me" data-act="tab:settings" style="background:${ME.color}" aria-label="Perfil">${ME.initials}<span class="online-dot"></span></button>
      </div>
      <div class="chats-search">
        ${icon('search')}
        <input id="chatSearch" placeholder="Buscar chats y personas" autocomplete="off">
      </div>
      <div class="chats-chips">
        ${filters.map(([id, label]) => `<button class="chip-outline ${state.chatFilter === id ? 'active' : ''}" data-act="chatFilter:${id}">${label}</button>`).join('')}
      </div>
    </div>
    <div class="scroll" style="padding-bottom:120px">
      <div class="chats-divider"></div>
      <div id="chatList">
        ${CHATS.map((c, i) => `<button class="chat-row" style="--i:${i}" data-act="toast:Abriendo chat con ${esc(c.name)}">
          <span class="avatar chat-avatar${i === 0 ? ' online' : ''}" style="background:${c.color}">${c.initials}${c.unread ? '<span class="unread-badge">' + c.unread + '</span>' : ''}</span>
          <span class="chat-name">${esc(c.name)}${c.suffix ? ` <span class="muted">${c.suffix}</span>` : ''}</span>
          <span class="chat-time">${c.time}</span>
        </button>`).join('')}
      </div>
    </div>
    ${dockHTML('chats')}
  </div>`;
}

/* ---------- panel de apps del dock ---------- */
function projPopHTML() {
  if (!state.projPop) return '';
  const t = TASKS.find((x) => x.id === state.projPop);
  if (!t) return '';
  const projs = (t.projects || []).length ? (t.projects || []).map((pid) => PROJECTS_PROGRESS.find((pp) => pp.id === pid)).filter(Boolean) : [PROJECTS_PROGRESS[0]];
  return `<div class="proj-pop" id="projPop" role="dialog" aria-label="Proyectos impactados" style="visibility:hidden">
    <div class="proj-pop-title">Impacta en</div>
    ${projs.map((pp) => `<div class="proj-pop-row"><i></i>${esc(pp.name)}</div>`).join('')}
  </div>`;
}
function positionProjPop() {
  const pop = $('#projPop');
  if (!pop) return;
  const chip = document.querySelector(`.proj-chip-btn[data-id="${state.projPop}"]`);
  if (!chip) { pop.remove(); return; }
  const appRect = app.getBoundingClientRect();
  const r = chip.getBoundingClientRect();
  const pw = pop.offsetWidth || 212, ph = pop.offsetHeight || 120;
  let left = r.left - appRect.left;
  left = Math.max(8, Math.min(left, appRect.width - pw - 8));
  let top = r.top - appRect.top - ph - 8;
  if (top < 8) top = r.bottom - appRect.top + 8;
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
  pop.style.visibility = 'visible';
}

function appsPanelHTML() {
  if (!state.appsOpen) return '';
  return `<div class="apps-scrim" data-act="closeApps"></div>
    <div class="apps-panel" role="dialog" aria-label="Complementos">
      <div class="apps-grid">
        ${APPS.map((a, i) => `<button class="app-cell" style="--i:${i}" data-act="openApp:${a.id}">
          <span class="app-tile">${appIcon(a.id)}</span>
          <span class="app-label">${a.label}</span>
        </button>`).join('')}
      </div>
      <button class="apps-settings" data-act="openSettings">${icon('settings')}Ajustes</button>
    </div>`;
}

/* ---------- entrada ---------- */
function screenInbox() {
  const tabs = [['entrada', 'Entrada'], ['notificaciones', 'Notificaciones'], ['hilos', 'Hilos']];
  return `<div class="screen anim-in">
    <div class="topbar">
      <div class="title-md grow">Entrada</div>
      <button class="icon-btn" data-act="toast:Todo marcado como leído" aria-label="Marcar todo leído">${icon('checkCircle')}</button>
      <button class="icon-btn" data-act="sheet:filter" aria-label="Filtrar">${icon('filter')}</button>
      <button class="icon-btn" data-act="sheet:more" aria-label="Más">${icon('more')}</button>
    </div>
    <div class="tabs">
      ${tabs.map(([id, label]) => `<button class="tab ${state.inboxTab === id ? 'active' : ''}" data-act="inboxTab:${id}">${label}${id === 'entrada' ? ' <span class="badge" style="vertical-align:1px">3</span>' : ''}</button>`).join('')}
    </div>
    <div class="scroll safe-nav">
      ${state.inboxTab === 'hilos'
        ? `<div class="empty"><div class="e-title">Sin hilos todavía</div><div class="e-sub">Los hilos de comentarios aparecerán aquí.</div></div>`
        : `${NOTIFICATIONS.map((n) => `<div class="notif ${n.unread ? 'unread' : ''}" data-act="task" data-id="t1">
            ${avatar(n.who, 'sm')}
            <div class="n-body">${n.text}<div class="n-time">${n.time}</div></div>
            ${n.unread ? '<span class="udot"></span>' : ''}
          </div>`).join('')}
          <div class="empty"><div class="e-title">Estás al día</div><div class="e-sub">La actividad nueva aparecerá aquí.</div></div>`}
    </div>
    ${dockHTML('inbox')}
  </div>`;
}

/* ---------- buscar ---------- */
function screenSearch() {
  return `<div class="screen anim-in">
    <div class="topbar"><div class="title-md grow">Buscar</div>
      <button class="icon-btn" data-act="sheet:filter" aria-label="Filtrar">${icon('filter')}</button>
    </div>
    <div class="searchwrap">
      <div class="searchbar" role="search">
        ${icon('search')}
        <input id="searchInput" role="combobox" aria-expanded="false" aria-controls="recentList" aria-activedescendant="" aria-keyshortcuts="Control+K" placeholder="Buscar tareas, documentos, personas…" value="${esc(state.search)}" autocomplete="off">
        <button class="clear-btn${state.search ? ' show' : ''}" data-act="clearSearch" aria-label="Limpiar búsqueda">${icon('close', 'sm')}</button>
        <button class="icon-btn" style="width:26px;height:26px" data-act="toast:Búsqueda por voz" aria-label="Voz">${icon('mic')}</button>
      </div>
      <div class="recent-pop" id="recentList" role="listbox" aria-label="Búsquedas recientes">
        <div class="recent-head">Recientes</div>
        ${state.recentSearches.map((term, i) => `<div class="recent-item" id="recent-${i}" role="option" aria-selected="false" data-q="${esc(term)}" data-act="searchq:${esc(term)}">${icon('history', 'sm')}<span class="recent-txt">${esc(term)}</span><button class="recent-x" data-act="recentRemove:${encodeURIComponent(term)}" aria-label="Eliminar ${esc(term)}">${icon('close', 'xs')}</button></div>`).join('')}
        ${state.recentSearches.length ? '' : '<div class="recent-empty">Sin búsquedas recientes</div>'}
      </div>
    </div>
    <div class="scroll safe-nav">
      <div class="section-h pad"><h3>Resultados</h3><span class="dim tiny" id="resultCount">${SEARCH_RESULTS.length} elementos</span></div>
      <div id="searchResults">
        ${SEARCH_RESULTS.map((r) => `<div class="result" data-act="task" data-id="t1">
          <span class="s-ico" style="width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--surface-2)">${icon(r.icon)}</span>
          <div class="r-main"><div class="r-name">${esc(r.name)}</div><div class="r-sub">${esc(r.sub)}</div></div>
          ${icon('chevronRight', 'sm')}
        </div>`).join('')}
      </div>
      <div class="section-h pad"><h3>Filtros</h3></div>
      <div class="chips pad">
        <button class="chip active">${icon('task')} Tareas</button>
        <button class="chip" data-act="toast:Filtrar documentos">${icon('doc')} Documentos</button>
        <button class="chip" data-act="toast:Filtrar comentarios">${icon('comment')} Comentarios</button>
        <button class="chip" data-act="toast:Filtrar personas">${icon('person')} Personas</button>
      </div>
    </div>
    ${dockHTML('search')}
  </div>`;
}

/* ---------- yo / ajustes ---------- */
function screenSettings() {
  return `<div class="screen anim-in">
    <div class="topbar"><div class="title-md grow">Yo</div>
    </div>
    <div class="scroll safe-nav">
      <div class="profile-card">
        <span class="avatar" style="background:${ME.color}">${esc(meProfile().name.split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase())}</span>
        <div class="grow"><div class="title-sm">${esc(meProfile().name)}</div><div class="small muted">${esc(meProfile().email)}</div></div>
        <button class="chip" data-act="editProfile">Editar</button>
      </div>

      <div class="section-h pad"><h3>Preferencias</h3></div>
      <div class="set-row">
        <span class="s-ico">${icon('moon')}</span><span class="s-label">Apariencia</span>
        <div class="segmented" style="width:132px">
          <button class="${state.theme === 'light' ? 'on' : ''}" data-act="theme:light">Claro</button>
          <button class="${state.theme === 'dark' ? 'on' : ''}" data-act="theme:dark">Oscuro</button>
        </div>
      </div>
      <div class="set-row" data-act="toggle:notifications">
        <span class="s-ico">${icon('bell')}</span><span class="s-label">Notificaciones</span>
        <span class="switch ${state.notificationsOn ? 'on' : ''}"></span>
      </div>
      <div class="set-row" data-act="openArchive">
        <span class="s-ico">${icon('archive')}</span><span class="s-label">Archivadas</span>
        ${state.archivedNotifs.length ? `<span class="s-val">${state.archivedNotifs.length}</span>` : ''}
      </div>

      ${deferredPrompt ? `<div class="set-row" data-act="install"><span class="s-ico">${icon('download')}</span><span class="s-label">Instalar webapp</span><span class="s-val">Añadir a inicio</span></div>` : ''}
      <div class="set-row" data-act="logout"><span class="s-ico" style="color:var(--red)">${icon('logout')}</span><span class="s-label" style="color:var(--red)">Cerrar sesión</span></div>
      <div style="height:24px"></div>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- lista ---------- */
function findList(id) {
  for (const s of SPACES) {
    const l = s.lists.find((x) => x.id === id);
    if (l) return { list: l, space: s };
  }
  return { list: { id, name: 'Proyectos Actuales', count: 8, color: '#7B68EE' }, space: SPACES[0] };
}

function screenList(r) {
  const { list, space } = findList(r.id || state.listId);
  const groups = STATUSES.map((s) => ({ s, tasks: TASKS.filter((t) => t.status === s.id) })).filter((g) => g.tasks.length && (state.showDone || g.s.id !== 'complete'));
  return `<div class="screen anim-in">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis" style="font-size:14px;font-weight:700">${esc(list.name)}</div>
      <button class="icon-btn" data-act="toast:Añadido a favoritos" aria-label="Favorito">${icon('star')}</button>
      <button class="icon-btn" data-act="sheet:more" aria-label="Más">${icon('more')}</button>
    </div>
    <div class="pad" style="padding-bottom:6px">
      <div class="breadcrumb">
        <span>${esc(space.name)}</span><span class="sep">/</span><span style="color:var(--text-2)">${esc(list.name)}</span>
      </div>
      <div class="row between" style="margin-top:6px">
        <div class="title-lg">${esc(list.name)}</div>
        <button class="icon-btn" data-act="toast:Añadir tarea" aria-label="Añadir tarea">${icon('plus')}</button>
      </div>
      <div class="row small muted" style="gap:6px;margin-top:2px">
        <span class="space-ico" style="width:18px;height:18px;border-radius:5px;font-size:9px;background:${list.color}">${esc(space.initials)}</span>
        ${TASKS.length} tareas · 3 abiertas
      </div>
    </div>
    <div class="list-toolbar">
      <button class="toolbar-btn" data-act="toast:Agrupar por estado">${icon('layers')} Estado</button>
      <button class="toolbar-btn" data-act="sheet:filter">${icon('filter')} Filtrar</button>
      <button class="toolbar-btn" data-act="toast:Ordenado por fecha de vencimiento">${icon('sort')} Ordenar</button>
      <button class="toolbar-btn" data-act="toggleDone">${icon('eye')} ${state.showDone ? 'Ocultar' : 'Mostrar'} cerradas</button>
      <span class="grow"></span>
      <button class="toolbar-btn" data-act="toast:Buscar en la lista" aria-label="Buscar">${icon('search')}</button>
    </div>
    <div class="scroll safe-nav" style="padding-bottom:100px">
      ${groups.map(({ s, tasks }) => `
        <div class="group-head">
          <span class="dot" style="width:8px;height:8px;border-radius:50%;background:${s.color}"></span>
          <span class="gname" style="color:${s.color}">${s.name}</span>
          <span class="count">${tasks.length}</span>
          <button class="icon-btn add" style="width:28px;height:28px" data-act="toast:Añadir tarea" aria-label="Añadir">${icon('plus')}</button>
        </div>
        ${tasks.map(taskRow).join('')}
      `).join('')}
      <div style="height:20px"></div>
    </div>
    <button class="fab" data-act="toast:Crear tarea" aria-label="Crear tarea">${icon('plus')}</button>
  </div>`;
}

/* ---------- tarea ---------- */
function screenTask(r) {
  const t = TASKS.find((x) => x.id === (r.id || state.taskId)) || TASKS[0];
  const doneSubs = SUBTASKS.filter((x) => x.done).length;
  return `<div class="screen anim-in">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis small bold muted">Proyectos Actuales</div>
      <button class="icon-btn" data-act="toast:Añadido a favoritos" aria-label="Favorito">${icon('star')}</button>
      <button class="icon-btn" data-act="sheet:more" aria-label="Más">${icon('more')}</button>
    </div>
    <div class="scroll" style="padding-bottom:78px">
      <div class="task-head">
        <div class="row between">
          ${statusPill(t.status)}
          <div class="row" style="gap:6px">${avatarStack(t.assignees)}</div>
        </div>
        <div class="task-title">${esc(t.name)}</div>
      </div>

      <div class="field-row"><span class="field-ico">${icon('person')}</span><span class="field-label">Responsables</span>
        <span class="field-value">${t.assignees.map((a) => avatar(a, 'xs')).join('')}<span class="muted small">${t.assignees.length} ${t.assignees.length === 1 ? 'asignado' : 'asignados'}</span></span>
        ${icon('chevronRight', 'sm')}</div>
      <div class="field-row"><span class="field-ico">${icon('calendar')}</span><span class="field-label">Vencimiento</span>
        <span class="field-value ${t.dueCls || ''}" style="${t.dueCls ? 'color:var(--red)' : ''}">${esc(t.due)}</span>
        ${icon('chevronRight', 'sm')}</div>
      <div class="field-row"><span class="field-ico">${icon('flag')}</span><span class="field-label">Prioridad</span>
        <span class="field-value">${PRIO[t.priority].label}</span>
        ${icon('chevronRight', 'sm')}</div>
      <div class="field-row"><span class="field-ico">${icon('tag')}</span><span class="field-label">Etiquetas</span>
        <span class="field-value">${t.tags.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</span></div>
      <div class="field-row"><span class="field-ico">${icon('clock')}</span><span class="field-label">Estimación</span>
        <span class="field-value muted">4 h</span></div>
      <div class="field-row"><span class="field-ico">${icon('eye')}</span><span class="field-label">Seguidores</span>
        <span class="field-value">${avatar('AR', 'xs')}${avatar('MK', 'xs')}</span></div>

      <div class="divider" style="margin:14px 16px"></div>
      <div class="pad"><div class="eyebrow" style="margin-bottom:6px">Descripción</div></div>
      <div class="desc">${t.description}
        <div class="checkitem"><span class="tcheck done"></span><span>Alinear las métricas de éxito</span></div>
        <div class="checkitem"><span class="tcheck"></span><span>Compartir el prototipo con el equipo de diseño</span></div>
      </div>

      <div class="divider" style="margin:10px 16px"></div>
      <div class="pad row between" style="padding-bottom:4px">
        <div class="eyebrow">Subtareas</div><span class="dim tiny">${doneSubs}/${SUBTASKS.length}</span>
      </div>
      <div class="pad" style="padding-bottom:8px">
        <div class="progressbar"><i style="width:${(doneSubs / SUBTASKS.length) * 100}%"></i></div>
      </div>
      ${SUBTASKS.map((st) => `<div class="subtask">
        <span class="tcheck ${st.done ? 'done' : ''}" style="width:17px;height:17px;flex:0 0 17px"></span>
        <span class="st-name ${st.done ? 'dim' : ''}" style="${st.done ? 'text-decoration:line-through' : ''}">${esc(st.name)}</span>
        ${avatar(st.assignee, 'xs')}
      </div>`).join('')}
      <button class="row" style="padding:10px 16px;gap:8px;color:var(--text-2)" data-act="toast:Añadir subtarea">
        ${icon('plus', 'sm')}<span class="small bold">Añadir subtarea</span>
      </button>

      <div class="divider" style="margin:10px 16px"></div>
      <div class="pad"><div class="eyebrow" style="margin-bottom:8px">Archivos</div></div>
      <div class="row" style="padding:0 16px 6px;gap:10px">
        <div style="flex:1;border:1px solid var(--border);border-radius:12px;padding:10px;display:flex;gap:9px;align-items:center">
          <span class="s-ico" style="background:var(--red-soft);color:var(--red)">${icon('pdf')}</span>
          <div style="min-width:0"><div class="small bold ellipsis">onboarding-spec.pdf</div><div class="tiny dim">248 KB</div></div>
        </div>
        <div style="flex:1;border:1px solid var(--border);border-radius:12px;padding:10px;display:flex;gap:9px;align-items:center">
          <span class="s-ico" style="background:var(--blue-soft);color:var(--blue)">${icon('image')}</span>
          <div style="min-width:0"><div class="small bold ellipsis">flujo-v3.png</div><div class="tiny dim">1,2 MB</div></div>
        </div>
      </div>

      <div class="divider" style="margin:14px 16px"></div>
      <div class="pad row between"><div class="eyebrow">Comentarios</div><span class="dim tiny">${COMMENTS.length}</span></div>
      ${COMMENTS.map((c) => `<div class="comment">
        ${avatar(c.who, 'sm')}
        <div class="bubble">
          <div><span class="who">${PEOPLE[c.who].name}</span><span class="when">${c.when}</span></div>
          <div class="body">${esc(c.text)}</div>
          <div class="acts"><span data-act="toast:Responder">Responder</span><span data-act="toast:Reacción añadida">👍 2</span><span data-act="toast:Más">•••</span></div>
        </div>
      </div>`).join('')}
      <div style="height:10px"></div>
    </div>
    <div class="comment-bar">
      ${avatar('QM', 'sm')}
      <input class="input" placeholder="Añadir un comentario…" data-act="toast:Comentario">
      <button class="icon-btn" data-act="toast:Adjuntar" aria-label="Adjuntar">${icon('attach')}</button>
      <button class="icon-btn" data-act="toast:Enviar" aria-label="Enviar">${icon('send')}</button>
    </div>
  </div>`;
}

/* ---------- espacio ---------- */
function screenSpace(r) {
  const s = SPACES.find((x) => x.id === r.id) || SPACES[0];
  return `<div class="screen anim-in">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis" style="font-size:14px;font-weight:700">${esc(s.name)}</div>
      <button class="icon-btn" data-act="toast:Ajustes del espacio" aria-label="Ajustes">${icon('settings')}</button>
      <button class="icon-btn" data-act="sheet:more" aria-label="Más">${icon('more')}</button>
    </div>
    <div class="scroll safe-nav">
      <div style="padding:10px 16px 16px">
        <span class="space-ico" style="width:54px;height:54px;border-radius:15px;font-size:22px;background:${s.color}">${s.initials}</span>
        <div class="title-lg" style="margin-top:10px">${esc(s.name)}</div>
        <div class="small muted">Todo en lo que trabaja el equipo de ${esc(s.name)}.</div>
        <div class="chips" style="margin-top:12px">
          <button class="chip active">${icon('list')} Lista</button>
          <button class="chip" data-act="toast:Vista de tablero">${icon('board')} Tablero</button>
          <button class="chip" data-act="calendar">${icon('calendar')} Calendario</button>
          <button class="chip" data-act="toast:Vista de panel">${icon('dashboard')} Panel</button>
        </div>
      </div>
      <div class="section-h pad"><h3>Listas</h3><button class="dim small" data-act="sheet:create">Nueva lista</button></div>
      ${s.lists.map((l) => `<div class="task-row" data-act="list" data-id="${l.id}">
        <span class="space-ico" style="width:30px;height:30px;border-radius:9px;background:${l.color}">${icon('list')}</span>
        <div class="task-main"><div class="task-name">${esc(l.name)}</div>
        <div class="task-meta"><span class="meta-item">${icon('checklist', 'sm')}${l.count} tareas</span></div></div>
        ${icon('chevronRight', 'sm')}
      </div>`).join('')}
      <div class="section-h pad"><h3>Miembros</h3></div>
      <div class="row" style="padding:0 16px 10px;gap:8px">
        ${Object.keys(PEOPLE).slice(0, 5).map((k) => avatar(k, '')).join('')}
      </div>
    </div>
    ${dockHTML('')}
  </div>`;
}

/* ---------- calendario ---------- */
function screenCalendar() {
  const days = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  const cells = [];
  for (let i = 0; i < 35; i++) {
    const d = i - 1;
    cells.push(d >= 1 && d <= 31 ? d : '');
  }
  const agenda = [
    { d: 'Hoy', items: [['t1', 'Diseñar el nuevo onboarding', '#0091FF'], ['t4', 'Revisar el presupuesto de marketing Q4', '#0091FF']] },
    { d: 'Mañana', items: [['t2', 'Corregir el cierre de sesión en Android 14', '#87909E']] },
    { d: '8 dic', items: [['t5', 'Publicar el modo oscuro en beta', '#F76808']] },
  ];
  return `<div class="screen anim-in">
    <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow title-md">Calendario</div>
      <button class="icon-btn" data-act="toast:Hoy" aria-label="Hoy">${icon('calendarCheck')}</button>
      <button class="icon-btn" data-act="sheet:create" aria-label="Crear">${icon('plus')}</button></div>
    <div class="scroll safe-nav">
      <div class="row between pad" style="padding-top:8px;padding-bottom:10px">
        <div class="title-md">Diciembre 2026</div>
        <div class="row" style="gap:2px">
          <button class="icon-btn" data-act="toast:Mes anterior" aria-label="Anterior">${icon('chevronLeft')}</button>
          <button class="icon-btn" data-act="toast:Mes siguiente" aria-label="Siguiente">${icon('chevronRight')}</button>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;padding:0 10px 10px">
        ${days.map((d) => `<div style="text-align:center;font-size:11px;font-weight:750;color:var(--text-3);padding:4px 0">${d}</div>`).join('')}
        ${cells.map((d) => `<button style="height:44px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:12.5px;font-weight:650;${d === 5 ? 'background:var(--purple);color:#fff' : ''}" data-act="toast:${d ? d + ' de diciembre' : ''}">
          ${d || ''}${[5, 6, 8, 10, 12, 18].includes(d) ? `<span style="width:4px;height:4px;border-radius:50%;background:${d === 5 ? '#fff' : 'var(--purple)'}"></span>` : ''}
        </button>`).join('')}
      </div>
      <div class="divider" style="margin:0 16px"></div>
      ${agenda.map((g) => `<div class="section-h pad" style="padding-top:14px"><h3>${g.d}</h3></div>
        ${g.items.map(([id, name, color]) => `<div class="task-row" data-act="task" data-id="${id}">
          <span style="width:3px;align-self:stretch;border-radius:2px;background:${color}"></span>
          <div class="task-main"><div class="task-name">${esc(name)}</div>
          <div class="task-meta"><span class="meta-item">${icon('clock', 'sm')}9:00</span></div></div>
        </div>`).join('')}`).join('')}
    </div>
    ${dockHTML('')}
  </div>`;
}

/* ---------- login ---------- */
function screenLogin() {
  return `<div class="screen anim-in">
    <div class="scroll" style="display:flex;flex-direction:column;justify-content:center;padding:0 24px 40px">
      <img class="wordmark" src="assets/svg/wordmark.svg" alt="ClickUp">
      <div class="title-lg" style="margin:28px 0 4px">Bienvenido de nuevo</div>
      <div class="small muted">Inicia sesión para continuar a tu espacio de trabajo.</div>
      <div style="height:22px"></div>
      <input class="text-input" placeholder="Correo de trabajo" value="quim@qbomodular.com" autocomplete="email">
      <div style="height:10px"></div>
      <input class="text-input" type="password" placeholder="Contraseña" value="clickupclone" autocomplete="current-password">
      <div style="height:16px"></div>
      <button class="btn-primary" data-act="tab:home">Continuar</button>
      <div class="or">o continúa con</div>
      <div style="display:flex;flex-direction:column;gap:9px">
        <button class="sso-btn" data-act="tab:home">${icon('google')} Continuar con Google</button>
        <button class="sso-btn" data-act="tab:home">${icon('microsoft')} Continuar con Microsoft</button>
        <button class="sso-btn" data-act="tab:home">${icon('apple')} Continuar con Apple</button>
      </div>
      <div class="small muted" style="text-align:center;margin-top:24px">¿No tienes cuenta? <b style="color:var(--purple)" data-act="toast:Registro">Regístrate</b></div>
      <div class="tiny dim" style="text-align:center;margin-top:16px">Clon de UI para estudio · sin afiliación con ClickUp</div>
    </div>
  </div>`;
}

/* ---------- overlays ---------- */
function drawerHTML() {
  const items = [
    ['home', 'home', 'Inicio'], ['projects', 'list', 'Proyectos'], ['contacts', 'people', 'Contactos'], ['inbox', 'inbox', 'Entrada', '3'],
  ];
  return `<div class="overlay ${state.drawer ? 'show' : ''}" data-act="closeDrawer"></div>
  <aside class="drawer ${state.drawer ? 'show' : ''}">
    <div class="drawer-head">
      <div class="row between">
        <div class="row" style="gap:10px;min-width:0">
          <span class="avatar sq" style="background:${WORKSPACE.color}">${WORKSPACE.initials}</span>
          <div style="min-width:0"><div class="bold ellipsis">${esc(WORKSPACE.name)}</div><div class="tiny dim">Plan ${WORKSPACE.plan}</div></div>
        </div>
        <button class="icon-btn" data-act="toast:Cambiar de espacio de trabajo" aria-label="Cambiar espacio">${icon('swap', 'sm')}</button>
      </div>
      <div class="row" style="gap:10px;margin-top:14px">
        <span class="avatar" style="background:${ME.color}">${esc(meProfile().name.split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase())}</span>
        <div class="grow" style="min-width:0"><div class="bold small ellipsis">${esc(ME.name)}</div><div class="tiny dim ellipsis">${esc(ME.email)}</div></div>
        <button class="icon-btn" data-act="tab:inbox" style="position:relative" aria-label="Notificaciones">${icon('bell', 'sm')}<span class="badge" style="position:absolute;top:0;right:0;min-width:14px;height:14px;font-size:9px;padding:0 3px">3</span></button>
      </div>
    </div>
    <div class="dnav">
      ${items.map(([id, ic, label, cnt]) => `<button class="ditem" data-act="tab:${id}">
        ${icon(ic)}<span>${label}</span>${cnt ? `<span class="cnt">${cnt}</span>` : ''}</button>`).join('')}
      <div class="divider" style="margin:10px 10px"></div>
      <button class="ditem" data-act="tab:settings">${icon('settings')}<span>Ajustes</span></button>
      <button class="ditem" data-act="toast:Centro de ayuda">${icon('help')}<span>Ayuda</span></button>
      <button class="ditem" style="color:var(--red)" data-act="logout">${icon('logout')}<span>Cerrar sesión</span></button>
    </div>
  </aside>`;
}

function openDelete(kind, payload) {
  state.deleteTarget = { kind, ...payload };
  state.sheet = 'confirm-delete';
  render();
}

function sheetHTML() {
  if (!state.sheet) return '';
  let title = '';
  let body = '';
  const allProjFlat = Object.entries(CONTACT_PROJECTS).flatMap(([cid, arr]) => arr.map((pp) => ({ ...pp, clientId: cid })));
  if (state.sheetPick === 'contact') {
    title = 'Seleccionar contacto';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${CONTACTS.map((c) => `<button class="pick-row${state.createContactId === c.id ? ' selected' : ''}" data-act="pickContact:${c.id}" data-id="${c.id}">
          <span class="pick-av" style="background:${c.color}">${esc(c.initials)}</span>
          <span class="pick-main"><span class="pick-name">${esc(c.name)}</span><span class="pick-sub">${esc(c.phone || c.role || 'Cliente')}</span></span>
          ${state.createContactId === c.id ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`).join('')}
      </div>
    </div>`;
  } else if (state.sheetPick === 'project') {
    title = 'Seleccionar proyecto';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${allProjFlat.map((pp) => {
          const client = CONTACTS.find((c) => c.id === pp.clientId);
          return `<button class="pick-row${state.createProjectKid === pp.kid ? ' selected' : ''}" data-act="pickProject:${pp.kid}" data-id="${pp.kid}">
          <span class="pick-tile">${icon('list')}</span>
          <span class="pick-main"><span class="pick-name">${esc(pp.name)}</span><span class="pick-sub">${esc(client ? client.name : '')} · ${esc(pp.address || '')}</span></span>
          ${state.createProjectKid === pp.kid ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`;
        }).join('')}
      </div>
    </div>`;
  } else if (state.sheet === 'create') {
    title = 'Crear';
    body = `<div class="create-grid">
      ${CREATE_ITEMS.map((c) => `<button class="create-item" data-act="toast:Nuevo ${c.name}">
        <span class="ci">${icon(c.icon)}</span>${c.name}</button>`).join('')}
    </div>`;
  } else if (state.sheet === 'new-project') {
    title = 'Proyecto';
    const defClient = state.createContactId || state.newProjectClient || (route().screen === 'contact' ? route().id : route().screen === 'project' ? (findProject(route().kid, route().id) || {}).clientId : CONTACTS[0].id);
    const selClient = CONTACTS.find((c) => c.id === defClient);
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#F76808">${icon('folder')}</span>
        <span class="field-main"><span class="field-label">Nombre del proyecto</span>
        <input id="npName" value="${esc(state.createDraft.projName || '')}" placeholder="Ej. Residencia Lomas — Cocina"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('pin')}</span>
        <span class="field-main"><span class="field-label">Dirección</span>
        <input id="npAddress" value="${esc(state.createDraft.projAddress || '')}" placeholder="Calle y número, ciudad"></span>
      </label>
      <button class="field-row field-btn" data-act="openPick:contact" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Contacto asociado</span>
        <span class="field-val">${selClient ? esc(selClient.name) : 'Seleccionar contacto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      <button class="btn-primary" data-act="saveProject">Guardar proyecto</button>
    </div>`;
  } else if (state.sheet === 'new-contact') {
    title = 'Contacto';
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Nombre</span>
        <input id="ncName" placeholder="Nombre del contacto"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('phone')}</span>
        <span class="field-main"><span class="field-label">Teléfono</span>
        <input id="ncPhone" type="tel" inputmode="tel" placeholder="+52 55 0000 0000"></span>
      </label>
      <button class="btn-primary" data-act="saveContact">Guardar contacto</button>
    </div>`;
  } else if (state.sheet === 'new-task') {
    title = 'Tarea';
    const routeProj = route().screen === 'project' ? findProject(route().kid, route().id) : null;
    const selKid = state.createProjectKid || (routeProj ? routeProj.kid : (allProjFlat[0] ? allProjFlat[0].kid : ''));
    const selProj = allProjFlat.find((pp) => pp.kid === selKid);
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#7B68EE">${icon('checklist')}</span>
        <span class="field-main"><span class="field-label">Nombre de la tarea</span>
        <input id="ntName" value="${esc(state.createDraft.taskName || '')}" placeholder="Ej. Confirmar medidas en sitio"></span>
      </label>
      <button class="field-row field-btn" data-act="openPick:project" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#F76808">${icon('folder')}</span>
        <span class="field-main"><span class="field-label">Proyecto asociado</span>
        <span class="field-val">${selProj ? esc(selProj.name) : 'Seleccionar proyecto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      <label class="field-row">
        <span class="field-ico" style="--fc:#E5484D">${icon('calendar')}</span>
        <span class="field-main"><span class="field-label">Fecha de vencimiento</span>
        <input id="ntDue" type="date" value="${esc(state.createDraft.taskDue || '')}"></span>
      </label>
      <button class="btn-primary" data-act="saveTask">Guardar tarea</button>
    </div>`;
  } else if (state.sheet === 'edit-ficha') {
    title = 'Ficha técnica';
    const fp = origProject(state.fichaKid) || allProjFlat[0];
    const fHas = fp && !!((fp.surface && fp.surface !== '—') || (fp.materials && fp.materials !== '—'));
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('pin')}</span>
        <span class="field-main"><span class="field-label">Superficie</span>
        <input id="efSurface" value="${esc(fp && fp.surface && fp.surface !== '—' ? fp.surface : '')}" placeholder="Ej. 31 m²"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#F76808">${icon('list')}</span>
        <span class="field-main"><span class="field-label">Materiales</span>
        <input id="efMaterials" value="${esc(fp && fp.materials && fp.materials !== '—' ? fp.materials : '')}" placeholder="Ej. Roble ahumado · Cuarzo"></span>
      </label>
      <label class="field-row field-area">
        <span class="field-ico" style="--fc:#7B68EE">${icon('doc')}</span>
        <span class="field-main"><span class="field-label">Alcance</span>
        <textarea id="efScope" rows="3" placeholder="Describe brevemente el alcance de la ficha técnica">${esc(fp ? (fp.scope || '') : '')}</textarea></span>
      </label>
      <button class="btn-primary" data-act="saveFicha">${fHas ? 'Guardar ficha técnica' : 'Añadir ficha técnica'}</button>
    </div>`;
  } else if (state.sheet === 'edit-quote') {
    const qt = state.quoteTarget || {};
    const qp = origProject(qt.kid) || allProjFlat[0];
    const qkey = qp ? qp.kid : qt.kid;
    const extraQ = qt.idx >= 0 ? (state.extraQuotes[qkey] || [])[qt.idx] : null;
    const qLabel = extraQ ? extraQ.label : '';
    const qAmount = extraQ ? (extraQ.amount || '') : '';
    const qPill = extraQ ? extraQ.pill : 'Borrador';
    title = qt.idx < 0 ? 'Nueva cotización' : 'Editar cotización';
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#0091FF">${icon('doc')}</span>
        <span class="field-main"><span class="field-label">Concepto</span>
        <input id="eqLabel" value="${esc(qLabel)}" placeholder="Ej. Cocina integral"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('wallet')}</span>
        <span class="field-main"><span class="field-label">Monto</span>
        <input id="eqAmount" type="number" inputmode="numeric" value="${esc(qAmount)}" placeholder="0"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#F76808">${icon('check')}</span>
        <span class="field-main"><span class="field-label">Estado</span>
        <select id="eqPill" class="field-select" aria-label="Estado de la cotización">${['Borrador', 'Enviada', 'Aceptada'].map((pp) => `<option value="${pp}"${pp === qPill ? ' selected' : ''}>${pp}</option>`).join('')}</select></span>
      </label>
      <button class="btn-primary" data-act="saveQuoteEdit">${qt.idx < 0 ? 'Añadir cotización' : 'Guardar cotización'}</button>
    </div>`;
  } else if (state.sheet === 'project-stage') {
    title = 'Etapa del proyecto';
    const pp = origProject(state.stageKid) || findProject(state.stageKid);
    const useDbStages = state.dbStages.length > 0;
    const stageList = useDbStages ? state.dbStages : [
      { id: '__0', name: 'Cotización', color: '#F59E0B' },
      { id: '__1', name: 'Diseño 3D', color: '#8B5CF6' },
      { id: '__2', name: 'Producción', color: '#94A3B8' },
      { id: '__3', name: 'Instalación', color: '#94A3B8' },
      { id: '__4', name: 'Cierre', color: '#E5484D' },
    ];
    body = `<div class="create-form">
      <div class="stage-list">
        ${stageList.map((s, i) => {
          const selected = useDbStages ? String(pp && pp.stageId || '') === s.id : (pp ? (pp.stage ?? 0) === i : false);
          return `<button class="stage-row stage-pick${selected ? ' selected' : ''}" data-act="setProjectStage" data-id="${esc(s.id)}" data-idx="${i}">
          <span class="stage-color" style="--sc:${esc(s.color)}" aria-hidden="true"></span>
          <span class="stage-pick-name">${esc(s.name)}</span>
          ${selected ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`;
        }).join('')}
      </div>
    </div>`;
  } else if (state.sheet === 'edit-profile') {
    title = 'Editar perfil';
    const prof = meProfile();
    body = `<div class="create-form">
      <label class="field-row">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Nombre</span>
        <input id="epName" value="${esc(prof.name)}" placeholder="Tu nombre"></span>
      </label>
      <label class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('mail')}</span>
        <span class="field-main"><span class="field-label">Correo</span>
        <input id="epEmail" type="email" inputmode="email" value="${esc(prof.email)}" placeholder="tu@correo.com"></span>
      </label>
      <button class="btn-primary" data-act="saveProfile">Guardar perfil</button>
    </div>`;
  } else if (state.sheet === 'new-quote') {
    title = 'Cotización';
    const allProj = Object.entries(CONTACT_PROJECTS).flatMap(([cid, arr]) => arr.map((pp) => ({ ...pp, clientId: cid })));
    const curKid = route().screen === 'project' ? (findProject(route().kid, route().id) || {}).kid : allProj[0].kid;
    body = `<div style="padding:0 16px 8px;display:flex;flex-direction:column;gap:10px">
      <select class="text-input" id="nqProject" aria-label="Proyecto">${allProj.map((pp) => `<option value="${pp.kid}"${pp.kid === curKid ? ' selected' : ''}>${esc(pp.name)}</option>`).join('')}</select>
      <input class="text-input" id="nqAmount" type="number" inputmode="numeric" placeholder="Monto (MXN)">
      <button class="btn-primary" data-act="saveQuote">Guardar cotización</button>
    </div>`;
  } else if (state.sheet === 'confirm-delete') {
    const t = state.deleteTarget || {};
    title = t.kind === 'contact' ? 'Borrar contacto' : 'Borrar proyecto';
    body = `<div style="padding:0 16px 8px">
      <div class="del-name">${esc(t.name || '')}</div>
      <div class="del-sub">Esta acción no se puede deshacer.</div>
      <div class="del-actions">
        <button class="del-cancel" data-act="cancelDelete">Cancelar</button>
        <button class="btn-primary del-confirm" data-act="confirmDelete">Borrar</button>
      </div>
    </div>`;
  } else if (state.sheet === 'more') {
    title = 'Acciones';
    body = `<div class="sheet-list">
      ${[['edit', 'Renombrar'], ['copy', 'Duplicar'], ['link', 'Copiar enlace'], ['move', 'Mover a lista'], ['share', 'Compartir'], ['archive', 'Archivar'], ['trash', 'Eliminar']]
        .map(([ic, label]) => `<button class="sheet-row ${label === 'Eliminar' ? 'danger' : ''}" data-act="toast:${label}">${icon(ic)}<span>${label}</span></button>`).join('')}
    </div>`;
  } else if (state.sheet === 'apps') {
    title = 'Apps';
    body = `<div class="sheet-list">
      ${[['checklist', 'Todo'], ['dashboard', 'Paneles'], ['doc', 'Documentos'], ['goal', 'Objetivos'], ['whiteboard', 'Pizarras'], ['form', 'Formularios'], ['calendar', 'Recordatorios'], ['chat', 'Chat']]
        .map(([ic, label]) => `<button class="sheet-row" data-act="toast:${label}">${icon(ic)}<span>${label}</span></button>`).join('')}
    </div>`;
  } else if (state.sheet === 'filter') {
    title = 'Filtrar';
    body = `<div style="padding:0 16px 10px">
      <div class="eyebrow" style="margin-bottom:8px">Estado</div>
      <div class="chips" style="flex-wrap:wrap">
        ${STATUSES.map((s) => `<button class="chip" data-act="toast:Filtrar ${s.name}"><span style="width:8px;height:8px;border-radius:50%;background:${s.color}"></span>${s.name}</button>`).join('')}
      </div>
      <div class="eyebrow" style="margin:16px 0 8px">Prioridad</div>
      <div class="chips" style="flex-wrap:wrap">
        ${Object.entries(PRIO).map(([k, p]) => `<button class="chip" data-act="toast:Filtrar ${p.label}">${icon('flag')}${p.label}</button>`).join('')}
      </div>
      <div class="row" style="gap:8px;margin-top:18px">
        <button class="chip grow" style="justify-content:center" data-act="closeSheet">Restablecer</button>
        <button class="chip active grow" style="justify-content:center" data-act="closeSheet">Aplicar</button>
      </div>
    </div>`;
  }
  return `<div class="overlay show" data-act="closeSheet"></div>
    <div class="sheet show">
      <div class="handle"></div>
      <div class="sheet-title">${title}</div>
      <div class="sheet-body">${body}</div>
    </div>`;
}

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast show';
  el.textContent = msg;
  el.style.bottom = `${104 + document.querySelectorAll('.toast.show').length * 46}px`;
  app.appendChild(el);
  setTimeout(() => el.classList.remove('show'), 1700);
  setTimeout(() => el.remove(), 2100);
}

/* ---------- render ---------- */
function render() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  document.documentElement.dataset.theme = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#1B1B1D' : '#FFFFFF');
  const r = route();
  let html = '';
  switch (r.screen) {
    case 'home': html = screenHome(); break;
    case 'projects': html = screenProjects(); break;
    case 'contacts': html = screenContacts(); break;
    case 'contact': html = screenContact(r); break;
    case 'project': html = screenProject(r); break;
    case 'design3d': html = screenDesign3D(r); break;
    case 'ficha': html = screenFicha(r); break;
    case 'receipt': html = screenReceipt(r); break;
    case 'contract': html = screenContract(r); break;
    case 'archive': html = screenArchive(); break;
    case 'chats': html = screenChats(); break;
    case 'inbox': html = screenInbox(); break;
    case 'search': html = screenSearch(); break;
    case 'settings': html = screenSettings(); break;
    case 'list': html = screenList(r); break;
    case 'task': html = screenTask(r); break;
    case 'space': html = screenSpace(r); break;
    case 'calendar': html = screenCalendar(); break;
    case 'login': html = screenLogin(); break;
    default: html = screenHome();
  }
  const prevScroll = app.querySelector('.scroll')?.scrollTop || 0;
  const prevTaskScroll = app.querySelector('.task-scroll')?.scrollTop || 0;
  let dockHtml = '';
  const dockStart = html.lastIndexOf('<div class="dock">');
  if (dockStart >= 0) {
    let depth = 0; let dockEnd = -1;
    const tagRe = /<\/?div\b[^>]*>/g; tagRe.lastIndex = dockStart;
    let tm;
    while ((tm = tagRe.exec(html))) {
      if (tm[0][1] === '/') { depth--; if (depth === 0) { dockEnd = tagRe.lastIndex; break; } }
      else if (!tm[0].endsWith('/>')) depth++;
    }
    if (dockEnd > dockStart) { dockHtml = html.slice(dockStart, dockEnd); html = html.slice(0, dockStart) + html.slice(dockEnd); }
  }
  app.innerHTML = html + (state.speedOpen ? '<div class="speed-scrim" data-act="closeSpeed"></div>' : '') + appsPanelHTML() + projPopHTML() + drawerHTML() + sheetHTML() + dockHtml;
  /* La animación de entrada solo suena al navegar; en el resto de renders
     (toggles, panel, temas) la pantalla queda estática vía .static en CSS. */
  const anim = state.animNext !== false;
  state.animNext = false;
  app.classList.toggle('static', !anim);
  afterRender();
  if (!anim) {
    const sc = app.querySelector('.scroll');
    if (sc && prevScroll) sc.scrollTop = prevScroll;
    const ts = app.querySelector('.task-scroll');
    if (ts && prevTaskScroll) ts.scrollTop = prevTaskScroll;
    positionProjPop();
  }
}

function pushRecent(q) {
  q = String(q).trim();
  if (!q) return;
  state.recentSearches = [q, ...state.recentSearches.filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5);
}
function submitSearch(q) {
  pushRecent(q);
  state.search = String(q).trim();
  state._popClosed = true;
  render();
}
function removeRecent(q) {
  state.recentSearches = state.recentSearches.filter((x) => x !== q);
  state._popClosed = true;
  render();
}

function afterRender() {
  /* Count-up de tarjetas (stat-card): solo en la entrada al navegar */
  if (!app.classList.contains('static')) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-count]').forEach((el) => {
      const target = parseInt(el.dataset.count, 10) || 0;
      if (reduce) { el.textContent = target; return; }
      const t0 = performance.now(), dur = 700;
      const tick = (t) => {
        const pr = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - pr, 3)));
        if (pr < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* Foco inicial del speed dial (acción más cercana al +) */
  if (state.speedOpen && state._focusSpeed) {
    state._focusSpeed = false;
    const b = document.querySelector('[data-act="speed:tarea"]');
    if (b) b.focus();
  }

  /* Hoja inferior: arrastrar el asa hacia abajo la cierra (bottom sheet) */
  const sheetEl = $('.sheet');
  const handle = $('.sheet .handle');
  if (sheetEl && handle) {
    let startY = 0, dy = 0, dragging = false;
    handle.addEventListener('pointerdown', (e) => {
      dragging = true; startY = e.clientY; dy = 0;
      sheetEl.style.animation = 'none';
      sheetEl.style.transition = 'none';
      handle.setPointerCapture(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      dy = Math.max(0, e.clientY - startY);
      sheetEl.style.transform = `translateY(${dy}px)`;
    });
    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (dy > 90) { state.sheet = null; render(); }
      else { sheetEl.style.transition = ''; sheetEl.style.transform = ''; sheetEl.style.animation = ''; }
      dy = 0;
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  }

  /* Buscador de Inicio (search input): limpiar, Enter → Buscar, Esc limpia */
  const homeInput = $('#homeSearch');
  if (homeInput) {
    homeInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      homeInput.closest('.searchbar')?.querySelector('.clear-btn')?.classList.toggle('show', !!e.target.value);
    });
    homeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const q = homeInput.value.trim();
        if (q) pushRecent(q);
        tab('search');
      } else if (e.key === 'Escape' && homeInput.value) {
        e.stopPropagation();
        homeInput.value = '';
        state.search = '';
        homeInput.closest('.searchbar')?.querySelector('.clear-btn')?.classList.remove('show');
      }
    });
  }

  /* Buscador (search input): recientes con teclado, limpiar, ⌘K */
  const input = $('#searchInput');
  if (input) {
    const wrap = input.closest('.searchwrap');
    const clearBtn = wrap?.querySelector('.clear-btn');
    const visibleItems = () => [...wrap.querySelectorAll('.recent-item')].filter((el) => el.style.display !== 'none');
    const setActive = (idx) => {
      const vis = visibleItems();
      vis.forEach((el, i) => {
        el.classList.toggle('active', i === idx);
        el.setAttribute('aria-selected', String(i === idx));
      });
      input.setAttribute('aria-activedescendant', idx >= 0 && vis[idx] ? vis[idx].id : '');
    };
    const activeIdx = () => visibleItems().findIndex((el) => el.classList.contains('active'));
    input.addEventListener('focus', () => {
      if (state._popClosed) { state._popClosed = false; return; }
      wrap.classList.add('open');
      input.setAttribute('aria-expanded', 'true');
      setActive(-1);
    });
    input.addEventListener('blur', () => setTimeout(() => {
      wrap.classList.remove('open');
      input.setAttribute('aria-expanded', 'false');
      setActive(-1);
    }, 140));
    input.addEventListener('input', (e) => {
      const raw = e.target.value;
      state.search = raw;
      const q = raw.toLowerCase().trim();
      clearBtn?.classList.toggle('show', !!raw);
      let n = 0;
      document.querySelectorAll('#searchResults .result').forEach((el) => {
        const hit = !q || el.textContent.toLowerCase().includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      const c = $('#resultCount');
      if (c) c.textContent = `${n} elementos`;
      wrap.querySelectorAll('.recent-item').forEach((el) => {
        el.style.display = !q || el.dataset.q.toLowerCase().includes(q) ? '' : 'none';
      });
      const head = wrap.querySelector('.recent-head');
      if (head) head.style.display = !q || state.recentSearches.some((x) => x.toLowerCase().includes(q)) ? '' : 'none';
      wrap.classList.add('open');
      setActive(-1);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        wrap.classList.add('open');
        input.setAttribute('aria-expanded', 'true');
        const vis = visibleItems();
        if (!vis.length) return;
        let i = activeIdx();
        i = e.key === 'ArrowDown' ? Math.min(vis.length - 1, i + 1) : (i <= 0 ? vis.length - 1 : i - 1);
        setActive(i);
      } else if (e.key === 'Enter') {
        const vis = visibleItems();
        const i = activeIdx();
        const q = (i >= 0 && vis[i] ? vis[i].dataset.q : input.value).trim();
        if (q) { e.preventDefault(); submitSearch(q); }
      } else if (e.key === 'Delete') {
        const vis = visibleItems();
        const i = activeIdx();
        if (i >= 0 && input.selectionStart === input.value.length) {
          e.preventDefault();
          removeRecent(vis[i].dataset.q);
        }
      } else if (e.key === 'Escape') {
        if (wrap.classList.contains('open')) {
          e.stopPropagation();
          wrap.classList.remove('open');
          input.setAttribute('aria-expanded', 'false');
          setActive(-1);
        } else if (input.value) {
          e.stopPropagation();
          input.value = '';
          state.search = '';
          clearBtn?.classList.remove('show');
          input.dispatchEvent(new Event('input'));
          wrap.classList.remove('open');
        } else {
          input.blur();
        }
      }
    });
    if (state.search || state._focusSearch) {
      state._focusSearch = false;
      input.focus();
    }
  }

  const taskInput = $('#taskFilter');
  if (taskInput) {
    taskInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      state.taskQuery = e.target.value;
      taskInput.closest('.gp-search')?.querySelector('.clear-btn')?.classList.toggle('show', !!e.target.value);
      let n = 0;
      document.querySelectorAll('#gpRows .gp-row').forEach((el) => {
        const hit = !q || el.dataset.search.includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      const foot = $('#gpCountL');
      if (foot) foot.textContent = `${n} proyectos · ${WORKSPACE.name}`;
    });
  }

  const chatInput = $('#chatSearch');
  if (chatInput) {
    chatInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('#chatList .chat-row').forEach((el) => {
        el.style.display = !q || el.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  }
  const contactInput = $('#contactSearch');
  if (contactInput) {
    contactInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      contactInput.closest('.xsearch')?.querySelector('.xs-clear')?.classList.toggle('show', !!e.target.value);
      let n = 0;
      document.querySelectorAll('#contactList .gp-row').forEach((el) => {
        const hit = !q || el.dataset.search.includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) n++;
      });
      document.querySelectorAll('#contactList .contact-group').forEach((g) => {
        g.style.display = [...g.querySelectorAll('.gp-row')].some((el) => el.style.display !== 'none') ? '' : 'none';
      });
      const empty = $('#contactEmpty');
      if (empty) empty.hidden = n > 0;
      const foot = $('#contactCountL');
      if (foot) foot.textContent = `${n} contactos · ${WORKSPACE.name}`;
      contactInput.closest('.xsearch')?._setCount(n);
    });
  }
  const projInput = $('#projFilter');
  if (projInput) {
    projInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      projInput.closest('.xsearch')?.querySelector('.xs-clear')?.classList.toggle('show', !!e.target.value);
      let visibleAll = 0;
      document.querySelectorAll('#activeRows .gp-row').forEach((el) => {
        const hit = !q || el.dataset.search.includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) visibleAll++;
      });
      const foot = $('#projCountL');
      if (foot) foot.textContent = `${visibleAll} proyectos · ${WORKSPACE.name}`;
      const wrap = projInput.closest('.xsearch');
      if (wrap && wrap._setCount) wrap._setCount(visibleAll);
    });
  }
  document.querySelectorAll('.xsearch').forEach(bindXSearch);
  document.querySelectorAll('.cite-bigcard').forEach((card) => {
    const trackEl = card.closest('.cite-track');
    let startY = 0, startX = 0, dy = 0, dx = 0, drag = false, mode = null;
    let startScroll = 0, startIdx = 0, lastT = 0, lastX = 0, lastY = 0, velX = 0, velY = 0, velPeakX = 0, velPeakY = 0, draggedFar = false, touchActive = false;
    const resetCard = () => {
      card.style.transition = 'transform .28s cubic-bezier(.34,1.35,.4,1), opacity .2s ease, box-shadow .2s ease';
      card.style.transform = '';
      card.style.opacity = '';
      card.style.boxShadow = '';
    };
    const slideStep = () => {
      if (!trackEl || trackEl.children.length < 2) return 290;
      const a = trackEl.children[0].offsetLeft, b = trackEl.children[1].offsetLeft;
      return b > a ? b - a : 290;
    };
    const goToSlide = (idx) => {
      if (!trackEl) return;
      const slides = [...trackEl.children];
      if (!slides.length) return;
      const target = Math.max(0, Math.min(slides.length - 1, idx));
      const tr = trackEl.getBoundingClientRect();
      const sr = slides[target].getBoundingClientRect();
      const padL = parseFloat(getComputedStyle(trackEl).paddingLeft) || 0;
      trackEl.scrollTo({ left: trackEl.scrollLeft + (sr.left - tr.left) - padL, behavior: 'smooth' });
    };
    const snapTrack = () => {
      if (!trackEl) return;
      trackEl.style.scrollSnapType = '';
      const flickX = Math.abs(velPeakX) > 0.45 && Math.abs(dx) > 24 && Math.sign(velPeakX) === Math.sign(dx);
      const idx = flickX ? startIdx + (dx < 0 ? 1 : -1) : Math.round(trackEl.scrollLeft / slideStep());
      goToSlide(idx);
    };
    const onMovePoint = (x, y, ts) => {
      dx = x - startX; dy = y - startY;
      const now = typeof ts === 'number' ? ts : performance.now();
      if (lastT && now > lastT) {
        if (y !== lastY) {
          velY = (y - lastY) / (now - lastT);
          if (Math.abs(velY) > Math.abs(velPeakY)) velPeakY = velY;
        }
        if (x !== lastX) {
          velX = (x - lastX) / (now - lastT);
          if (Math.abs(velX) > Math.abs(velPeakX)) velPeakX = velX;
        }
      }
      lastT = now; lastX = x; lastY = y;
      if (!mode) {
        const adx = Math.abs(dx), ady = Math.abs(dy);
        if (ady > 18 && ady > adx * 1.25) mode = 'archive';
        else if (adx > 18 && adx > ady * 0.85) mode = 'carousel';
      }
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) draggedFar = true;
      if (mode === 'archive') {
        const ady = Math.abs(dy);
        const rot = Math.max(-2.5, Math.min(2.5, dy * 0.015));
        const sc = 1 - Math.min(ady / 900, 0.035);
        card.style.transform = `translateY(${dy}px) rotate(${rot}deg) scale(${sc})`;
        card.style.opacity = String(Math.max(0.15, 1 - Math.max(0, ady - 24) / 190));
        card.style.boxShadow = ady > 10 ? '0 18px 44px rgba(0,0,0,.48)' : '';
      } else if (mode === 'carousel' && trackEl) {
        trackEl.style.scrollSnapType = 'none';
        trackEl.scrollLeft = startScroll - dx;
      }
    };
    const finish = (x, y, ts) => {
      if (!drag) return;
      drag = false;
      if (typeof x === 'number' && typeof y === 'number') onMovePoint(x, y, ts);
      const flick = Math.abs(dy) > 28 && Math.abs(velPeakY) > 0.4 && Math.sign(velPeakY) === Math.sign(dy);
      if (mode === 'archive' && (Math.abs(dy) > 45 || flick)) {
        const nid = parseInt(card.dataset.nid, 10);
        const fast = Math.abs(velPeakY) > 0.8;
        const slide = card.closest('.cite-slide');
        card.style.width = `${card.offsetWidth}px`;
        const restoreIdx = trackEl ? Math.round(trackEl.scrollLeft / slideStep()) : 0;
        card.style.transition = fast
          ? 'transform .18s cubic-bezier(.5,0,.9,.4), opacity .18s ease'
          : 'transform .26s cubic-bezier(.32,.72,.35,1), opacity .26s ease';
        card.style.transform = `translateY(${dy < 0 ? -135 : 135}%) rotate(${dy < 0 ? -3 : 3}deg) scale(.96)`;
        card.style.opacity = '0';
        if (slide) {
          slide.style.transition = 'flex-basis .26s ease, margin .26s ease, opacity .26s ease';
          slide.style.overflow = 'hidden';
          requestAnimationFrame(() => {
            slide.style.flexBasis = '0px';
            slide.style.marginRight = '-10px';
            slide.style.opacity = '0';
          });
        }
        setTimeout(() => {
          const c = CITATIONS.find((v) => v.index === nid);
          if (c && !state.dismissedNotifs.includes(nid)) {
            state.dismissedNotifs.push(nid);
            state.archivedNotifs.unshift(c);
            if (c._dbId) persist(`notifications?id=eq.${c._dbId}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { read: true } });
          }
          render();
          const nt = $('#citeTrack');
          if (nt) {
            const ns = [...nt.children];
            const t = ns[Math.min(restoreIdx, ns.length - 1)];
            if (t) {
              const a = t.getBoundingClientRect(), b = nt.getBoundingClientRect();
              const padL = parseFloat(getComputedStyle(nt).paddingLeft) || 0;
              nt.scrollLeft = Math.max(0, nt.scrollLeft + (a.left - b.left) - padL);
            }
          }
        }, fast ? 170 : 250);
      } else if (mode === 'carousel') {
        snapTrack();
      } else {
        resetCard();
      }
      mode = null; dy = 0; dx = 0; velX = 0; velY = 0; velPeakX = 0; velPeakY = 0;
    };
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startX = e.clientX; startY = e.clientY; lastX = e.clientX; lastY = e.clientY; lastT = e.timeStamp || performance.now(); velPeakX = 0; velPeakY = 0;
      dy = 0; dx = 0; velY = 0; mode = null; draggedFar = false; drag = true;
      startScroll = trackEl ? trackEl.scrollLeft : 0;
      startIdx = trackEl ? Math.round(trackEl.scrollLeft / slideStep()) : 0;
      card.style.transition = 'none';
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* eventos sinteticos */ }
    });
    card.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !drag) return;
      onMovePoint(e.clientX, e.clientY, e.timeStamp);
    });
    card.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') finish(e.clientX, e.clientY, e.timeStamp); });
    card.addEventListener('pointercancel', (e) => { if (e.pointerType !== 'touch') finish(e.clientX, e.clientY, e.timeStamp); });
    /* Touch real (Android/iOS): conducen los eventos tactiles; el preventDefault
       en touchmove quita el scroll nativo de la pagina y del carrusel */
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startX = t.clientX; startY = t.clientY; lastX = t.clientX; lastY = t.clientY;
      lastT = e.timeStamp || performance.now(); velPeakX = 0; velPeakY = 0;
      dy = 0; dx = 0; velX = 0; velY = 0; mode = null; draggedFar = false; drag = true; touchActive = true;
      startScroll = trackEl ? trackEl.scrollLeft : 0;
      startIdx = trackEl ? Math.round(trackEl.scrollLeft / slideStep()) : 0;
      card.style.transition = 'none';
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      if (!touchActive || !drag) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      if (e.cancelable && Math.max(Math.abs(t.clientX - startX), Math.abs(t.clientY - startY)) > 8) e.preventDefault();
      onMovePoint(t.clientX, t.clientY, e.timeStamp);
    }, { passive: false });
    const touchEnd = (e) => {
      if (!touchActive) return;
      touchActive = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (t) finish(t.clientX, t.clientY, e.timeStamp); else finish();
    };
    card.addEventListener('touchend', touchEnd);
    card.addEventListener('touchcancel', touchEnd);
    card.addEventListener('click', (e) => {
      if (draggedFar) { draggedFar = false; e.preventDefault(); e.stopPropagation(); }
    }, true);
  });
  const dueEl = $('#dueCount');
  if (dueEl) {
    const step = () => {
      const barEl = dueEl.closest('.due-bar');
      const t = TASKS.find((x) => x.id === barEl?.dataset.task);
      if (!t || !barEl.isConnected) return;
      const ms = dueAtFor(t) - Date.now();
      dueEl.textContent = fmtRemaining(ms);
      barEl.className = `due-bar ${dueZone(ms)}`;
    };
    step();
    countdownTimer = setInterval(step, 1000);
  }
  document.querySelectorAll('[data-longpress]').forEach((el) => {
    let timer = null;
    const clearT = () => { if (timer) { clearTimeout(timer); timer = null; } };
    el.addEventListener('pointerdown', () => {
      clearT();
      timer = setTimeout(() => {
        timer = null;
        el._lpFired = true;
        if (el.dataset.longpress === 'contact') {
          const c = CONTACTS.find((x) => x.id === el.dataset.id);
          openDelete('contact', { id: el.dataset.id, name: c ? c.name : 'Contacto' });
        } else {
          const proj = findProject(el.dataset.kid || undefined, el.dataset.id);
          openDelete('project', { kid: el.dataset.kid || undefined, id: el.dataset.id, name: proj ? proj.name : 'Proyecto' });
        }
      }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, clearT));
    el.addEventListener('click', (e) => {
      if (el._lpFired) { el._lpFired = false; e.stopPropagation(); e.preventDefault(); }
    }, true);
  });
  const swipe = $('#projSwipe');
  if (swipe) {
    const tabs = [...document.querySelectorAll('[data-projtab]')];
    const setTab = (idx) => {
      state.projTab = idx;
      tabs.forEach((tb, i) => { tb.classList.toggle('active', i === idx); tb.setAttribute('aria-selected', String(i === idx)); });
    };
    tabs.forEach((tb) => tb.addEventListener('click', () => {
      swipe.scrollTo({ left: parseInt(tb.dataset.projtab, 10) * swipe.clientWidth, behavior: 'smooth' });
    }));
    swipe.addEventListener('scroll', () => {
      const idx = Math.max(0, Math.min(2, Math.round(swipe.scrollLeft / swipe.clientWidth)));
      if (idx !== (state.projTab || 0)) setTab(idx);
    }, { passive: true });
    setTab(state.projTab || 0);
    if (state.projTab) swipe.scrollLeft = state.projTab * swipe.clientWidth;
  }
  const photoInput = $('#photoInput');
  if (photoInput) {
    photoInput.addEventListener('change', () => {
      const files = [...photoInput.files];
      if (!files.length) return;
      const k2 = route().kid || route().id;
      state.photos[k2] = state.photos[k2] || [];
      let pending = files.length;
      files.forEach((f) => {
        const rd = new FileReader();
        rd.onload = () => {
          state.photos[k2].push(String(rd.result));
          if (--pending === 0) render();
        };
        rd.readAsDataURL(f);
      });
      photoInput.value = '';
    });
  }
  const designInput = $('#designInput');
  if (designInput) {
    designInput.addEventListener('change', () => {
      const files = [...designInput.files];
      if (!files.length) return;
      const k3 = route().kid || route().id;
      state.designFiles[k3] = state.designFiles[k3] || [];
      let pending = files.length;
      files.forEach((f) => {
        const rd = new FileReader();
        rd.onload = () => {
          state.designFiles[k3].push({ name: f.name, size: f.size, dataUrl: String(rd.result) });
          if (--pending === 0) render();
        };
        rd.readAsDataURL(f);
      });
      designInput.value = '';
    });
  }
  const editor = $('#boardEdit');
  if (editor) {
    const key = route().kid || route().id;
    const syncEmpty = () => editor.classList.toggle('is-empty', !editor.querySelector('img') && !editor.textContent.trim());
    syncEmpty();
    const saveEditor = () => { state.notes[key] = sanitizeBoardHTML(editor.innerHTML); saveBoard(); syncEmpty(); };
    editor.addEventListener('input', saveEditor);
    editor.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.shiftKey) return;
      const checkEl = e.target.closest?.('.board-check');
      if (checkEl) {
        e.preventDefault();
        const div = document.createElement('div');
        div.className = 'board-check';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.contentEditable = 'false';
        div.append(cb, document.createElement('span'));
        checkEl.after(div);
        const r = document.createRange(); r.selectNodeContents(div.lastChild); r.collapse(true);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        saveEditor();
      }
    });
    editor.addEventListener('click', (e) => {
      const cb = e.target.closest('.board-check input[type="checkbox"]');
      if (cb) { setTimeout(() => { cb.toggleAttribute('checked', cb.checked); saveEditor(); }, 0); return; }
      const img = e.target.closest('img.board-embed');
      if (img) {
        const imgs = [...editor.querySelectorAll('img.board-embed')];
        state.lightbox = { kid: key, idx: imgs.indexOf(img), source: 'board-inline' };
        render();
      }
    });
    const currentBlock = () => {
      const sel = window.getSelection();
      if (!sel || !sel.anchorNode) return null;
      const n = sel.anchorNode.nodeType === 3 ? sel.anchorNode.parentElement : sel.anchorNode;
      return n && n.closest ? n.closest('.board-edit > *') : null;
    };
    const placeCaretEnd = (el) => {
      const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
      const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    };
    const exec = (cmd, val) => { editor.focus(); try { document.execCommand(cmd, false, val || null); } catch (err) { /* noop */ } };
    document.querySelectorAll('[data-board]').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => {
        const kind = btn.dataset.board;
        if (kind === 'image') { $('#boardImageInput')?.click(); return; }
        editor.focus();
        if (kind === 'bold' || kind === 'italic') {
          const sel = window.getSelection();
          if (sel && sel.isCollapsed) document.execCommand('insertHTML', false, kind === 'bold' ? '<b>texto</b>' : '<i>texto</i>');
          else exec(kind);
        } else if (kind === 'h1') exec('formatBlock', 'H1');
        else if (kind === 'h2') exec('formatBlock', 'H2');
        else if (kind === 'text') exec('formatBlock', 'P');
        else if (kind === 'quote') exec('formatBlock', 'BLOCKQUOTE');
        else if (kind === 'bullet') exec('insertUnorderedList');
        else if (kind === 'numbered') exec('insertOrderedList');
        else if (kind === 'check') {
          const block = currentBlock();
          if (block && block.classList && block.classList.contains('board-check')) {
            const p = document.createElement('p'); p.textContent = block.textContent || '';
            block.replaceWith(p); placeCaretEnd(p);
          } else if (block) {
            const div = document.createElement('div'); div.className = 'board-check';
            const cb = document.createElement('input'); cb.type = 'checkbox'; cb.contentEditable = 'false';
            const span = document.createElement('span'); span.textContent = block.textContent || '';
            div.append(cb, span); block.replaceWith(div); placeCaretEnd(span);
          } else {
            document.execCommand('insertHTML', false, '<div class="board-check"><input type="checkbox" contenteditable="false"><span>tarea</span></div>');
          }
        }
        saveEditor();
      });
    });
    const insertBoardImage = (src) => {
      editor.focus();
      const img = document.createElement('img');
      img.className = 'board-embed'; img.src = src; img.alt = 'Imagen de la pizarra';
      const sel = window.getSelection();
      if (sel && sel.anchorNode && editor.contains(sel.anchorNode) && sel.rangeCount) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(img);
        const p = document.createElement('p'); p.append(document.createElement('br'));
        img.after(p); placeCaretEnd(p);
      } else {
        editor.appendChild(img);
        const p = document.createElement('p'); p.append(document.createElement('br'));
        editor.appendChild(p); placeCaretEnd(p);
      }
      saveEditor();
    };
    const boardInput = $('#boardImageInput');
    if (boardInput) {
      boardInput.addEventListener('change', async () => {
        const files = [...boardInput.files];
        if (!files.length) return;
        for (const f of files) {
          try {
            const bmp = await createImageBitmap(f);
            const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
            const w = Math.max(1, Math.round(bmp.width * scale)); const h = Math.max(1, Math.round(bmp.height * scale));
            const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
            cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
            insertBoardImage(cv.toDataURL('image/jpeg', 0.82));
          } catch (e) { /* formato no legible */ }
        }
        boardInput.value = '';
      });
    }
  }
  const lbStage = $('#lightboxStage');
  if (lbStage) {
    let lbX = 0; let lbActive = false;
    lbStage.addEventListener('pointerdown', (e) => { lbX = e.clientX; lbActive = true; });
    lbStage.addEventListener('pointerup', (e) => {
      if (!lbActive) return; lbActive = false;
      const dx = e.clientX - lbX;
      if (Math.abs(dx) > 40) { lbStep(dx < 0 ? 1 : -1); render(); }
    });
    lbStage.addEventListener('pointercancel', () => { lbActive = false; });
  }
  const firstField = $('#npName') || $('#ncName') || $('#nqAmount');
  if (firstField) firstField.focus();
  const appSearch = $('#appSearch');
  if (appSearch) {
    appSearch.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      document.querySelectorAll('.app-cell').forEach((el) => {
        el.style.display = !q || el.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  }
}

/* ---------- eventos ---------- */
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;
  if (act.startsWith('projPop:')) {
    const tid = act.slice(8);
    state.projPop = state.projPop === tid ? null : tid;
    render();
    document.querySelector(`.proj-chip-btn[data-id="${tid}"]`)?.focus();
    return;
  }
  if (state.projPop) { state.projPop = null; $('#projPop')?.remove(); }
  if (act.startsWith('tab:')) { tab(act.slice(4)); return; }
  if (act.startsWith('theme:')) { state.theme = act.slice(6); savePrefs(); render(); return; }
  if (act.startsWith('toast:')) { toast(act.slice(6)); return; }
  if (act.startsWith('inboxTab:')) { state.inboxTab = act.slice(9); render(); return; }
  if (act.startsWith('searchq:')) { const q = act.slice(8); state.search = q; pushRecent(q); render(); return; }
  if (act.startsWith('recentRemove:')) { removeRecent(decodeURIComponent(act.slice(13))); return; }
  if (act.startsWith('speed:')) {
    const sid = act.slice(6);
    state.speedOpen = false;
    if (sid === 'tarea') {
      state.sheet = 'new-task'; state.sheetPick = null; state.createDraft = {};
      state.createProjectKid = route().screen === 'project' ? (findProject(route().kid, route().id) || {}).kid : undefined;
    }
    else if (sid === 'proyecto') {
      state.sheet = 'new-project'; state.sheetPick = null; state.createDraft = {};
      state.newProjectClient = route().screen === 'contact' ? route().id
        : route().screen === 'project' ? (findProject(route().kid, route().id) || {}).clientId : undefined;
      state.createContactId = state.newProjectClient;
    }
    else if (sid === 'contacto') { state.sheet = 'new-contact'; state.sheetPick = null; }
    render();
    return;
  }
  if (act.startsWith('openPick:')) {
    state.createDraft = {
      projName: $('#npName')?.value ?? state.createDraft.projName ?? '',
      projAddress: $('#npAddress')?.value ?? state.createDraft.projAddress ?? '',
      taskName: $('#ntName')?.value ?? state.createDraft.taskName ?? '',
      taskDue: $('#ntDue')?.value ?? state.createDraft.taskDue ?? '',
    };
    state.sheetPick = act.slice(9);
    if (state.sheetPick === 'contact' && !state.createContactId) {
      state.createContactId = state.newProjectClient || (route().screen === 'contact' ? route().id
        : route().screen === 'project' ? (findProject(route().kid, route().id) || {}).clientId : CONTACTS[0].id);
    }
    if (state.sheetPick === 'project' && !state.createProjectKid) {
      const rp = route().screen === 'project' ? findProject(route().kid, route().id) : null;
      const first = Object.values(CONTACT_PROJECTS).flat()[0];
      state.createProjectKid = rp ? rp.kid : (first ? first.kid : undefined);
    }
    render();
    return;
  }
  if (act === 'pickBack') { state.sheetPick = null; render(); return; }
  if (act.startsWith('pickContact:')) { state.createContactId = act.slice(12); state.newProjectClient = undefined; state.sheetPick = null; render(); return; }
  if (act.startsWith('pickProject:')) { state.createProjectKid = act.slice(12); state.sheetPick = null; render(); return; }
  if (act.startsWith('chatFilter:')) { state.chatFilter = act.slice(11); render(); return; }
  if (act.startsWith('taskFilter:')) { state.taskFilter = act.slice(11); render(); return; }
  if (act.startsWith('delPhoto:')) {
    const arr = state.photos[el.dataset.id] || [];
    arr.splice(parseInt(act.slice(9), 10), 1);
    render();
    return;
  }
  if (act.startsWith('restoreNotif:')) {
    const nid = parseInt(act.slice(13), 10);
    state.archivedNotifs = state.archivedNotifs.filter((c) => c.index !== nid);
    state.dismissedNotifs = state.dismissedNotifs.filter((x) => x !== nid);
    render();
    return;
  }
  if (act.startsWith('cite:')) {
    const n = parseInt(act.slice(5), 10);
    state.citeOpen = n;
    const track = $('#citeTrack');
    const slide = track?.children[n - 1];
    if (track && slide) track.scrollTo({ left: slide.offsetLeft - 2, behavior: 'smooth' });
    document.querySelectorAll('.cite-chip').forEach((ch) => {
      const on = ch.dataset.act === act;
      ch.classList.toggle('active', on);
      ch.setAttribute('aria-expanded', String(on));
    });
    return;
  }
  if (act.startsWith('openApp:')) {
    const appId = act.slice(8);
    state.appsOpen = false;
    if (appId === 'chats') tab('chats');
    else if (appId === 'spaces') go('space', { id: 'qbo' });
    else {
      const label = (APPS.find((a) => a.id === appId) || {}).label || 'app';
      toast(`Abriendo ${label}…`);
      render();
    }
    return;
  }
  switch (act) {
    case 'drawer': state.drawer = true; render(); break;
    case 'closeDrawer': state.drawer = false; render(); break;
    case 'apps':
      state.appsOpen = !state.appsOpen;
      state.speedOpen = false;
      render();
      break;
    case 'speed':
      state.speedOpen = !state.speedOpen;
      if (state.speedOpen) { state.appsOpen = false; state._focusSpeed = true; }
      render();
      break;
    case 'closeSpeed': state.speedOpen = false; render(); break;
    case 'citeClose': state.citeOpen = 0; render(); break;
    case 'cancelDelete':
      state.sheet = null;
      state.deleteTarget = null;
      render();
      break;
    case 'confirmDelete': {
      const t = state.deleteTarget;
      state.sheet = null;
      state.deleteTarget = null;
      if (t && t.kind === 'contact') {
        const i = CONTACTS.findIndex((c) => c.id === t.id);
        if (i >= 0) CONTACTS.splice(i, 1);
        delete CONTACT_PROJECTS[t.id];
        persist(`contacts?id=eq.${t.id}`, { method: 'DELETE' });
        if (route().screen === 'contact') tab('contacts'); else render();
        toast('Contacto eliminado');
      } else if (t) {
        let removedName = t.name;
        let removedKid = t.kid || null;
        for (const cid of Object.keys(CONTACT_PROJECTS)) {
          const arr = CONTACT_PROJECTS[cid];
          const idx = t.kid ? arr.findIndex((pp) => pp.kid === t.kid) : arr.findIndex((pp) => pp.id === t.id);
          if (idx >= 0) { removedName = arr[idx].name; removedKid = arr[idx].kid; arr.splice(idx, 1); break; }
        }
        if (removedKid) persist(`projects?id=eq.${removedKid}`, { method: 'DELETE' });
        const pi = PROJECTS_PROGRESS.findIndex((pp) => pp.name === removedName);
        if (pi >= 0) PROJECTS_PROGRESS.splice(pi, 1);
        if (route().screen === 'project') back(); else render();
        toast('Proyecto eliminado');
      }
      break;
    }
    case 'openPhoto': state.lightbox = { kid: el.dataset.kid, idx: parseInt(el.dataset.idx, 10) || 0, source: 'photos' }; render(); break;
    case 'openBoardPhoto': state.lightbox = { kid: el.dataset.kid, idx: parseInt(el.dataset.idx, 10) || 0, source: 'board' }; render(); break;
    case 'lbClose': state.lightbox = null; render(); break;
    case 'lbPrev': lbStep(-1); render(); break;
    case 'lbNext': lbStep(1); render(); break;
    case 'uploadBoardImage': $('#boardImageInput')?.click(); break;
    case 'uploadPhotos': $('#photoInput')?.click(); break;
    case 'uploadDesign': $('#designInput')?.click(); break;
    case 'copyPhone': {
      const num = el.dataset.copy || '';
      const done = () => toast('Número copiado');
      const fallback = () => {
        const ta = document.createElement('textarea');
        ta.value = num;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { /* sin portapapeles */ }
        ta.remove();
        done();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(num).then(done).catch(fallback);
      } else fallback();
      break;
    }
    case 'homeCheck': {
      const t = TASKS.find((x) => x.id === id);
      if (t) t.status = t.status === 'complete' ? 'todo' : 'complete';
      if (t && state.dbTasks) persist(`tasks?id=eq.${t.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: t.status } });
      else if (t && t._actId) persist(`activities?id=eq.${t._actId}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { type: 'tarea', body: JSON.stringify({ id: t.id, name: t.name, status: t.status, priority: t.priority || 'normal', dueISO: t.dueISO || '', due: t.due || '', projectId: t._projectKid || '' }) } });
      render();
      break;
    }
    case 'dismissTask': {
      const row = el.closest('.next-row');
      const finish = () => { if (!state.dismissedTasks.includes(id)) state.dismissedTasks.push(id); render(); };
      if (row) { row.classList.add('leaving'); setTimeout(finish, 180); } else finish();
      break;
    }
    case 'clearTaskFilter':
      state.taskQuery = '';
      render();
      $('#taskFilter')?.focus();
      break;
    case 'clearSearch': state.search = ''; state._focusSearch = true; render(); break;
    case 'clearHomeSearch':
      state.search = '';
      render();
      $('#homeSearch')?.focus();
      break;
    case 'closeApps': state.appsOpen = false; render(); break;
    case 'openSettings': state.appsOpen = false; tab('settings'); break;
    case 'openArchive': state.appsOpen = false; go('archive'); break;
    case 'back': back(); break;
    case 'contact': go('contact', { id }); break;
    case 'project': go('project', { kid: el.dataset.kid || undefined, id }); break;
    case 'design3d': go('design3d', { kid: el.dataset.kid || undefined, id }); break;
    case 'ficha': go('ficha', { kid: el.dataset.kid || undefined, id }); break;
    case 'contract': go('contract', { kid: el.dataset.kid || undefined, id }); break;
    case 'receipt': go('receipt', { kid: el.dataset.kid || undefined, id, idx: el.dataset.idx }); break;
    case 'printDoc': window.print(); break;
    case 'list': go('list', { id }); break;
    case 'task': go('task', { id }); break;
    case 'space': go('space', { id }); break;
    case 'calendar': go('calendar'); break;
    case 'sheet:create': state.sheet = 'create'; render(); break;
    case 'sheet:new-contact': state.sheet = 'new-contact'; state.sheetPick = null; render(); break;
    case 'sheet:new-project': state.sheet = 'new-project'; state.sheetPick = null; state.createDraft = {}; state.createContactId = state.newProjectClient; render(); break;
    case 'newProjectFor': state.newProjectClient = id; state.createContactId = id; state.sheet = 'new-project'; state.sheetPick = null; state.createDraft = {}; render(); break;
    case 'sheet:new-quote': state.sheet = 'new-quote'; render(); break;
    case 'saveProject': {
      const name = $('#npName')?.value.trim() || '';
      const address = $('#npAddress')?.value.trim() || '';
      const cid = state.createContactId || state.newProjectClient || (route().screen === 'contact' ? route().id : route().screen === 'project' ? (findProject(route().kid, route().id) || {}).clientId : CONTACTS[0].id);
      if (!name || !address) { toast('Completa nombre y dirección'); break; }
      const client = CONTACTS.find((c) => c.id === cid);
      if (!client) { toast('Asocia un contacto'); break; }
      const slugBase = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') || 'proyecto';
      const usedKids = new Set(Object.values(CONTACT_PROJECTS).flat().map((pp) => pp.kid));
      let kid = state.dbLoaded ? `PRY${Date.now().toString(36).toUpperCase()}` : slugBase; let kn = 2;
      while (usedKids.has(kid)) { kid = `${slugBase}-${kn}`; kn++; }
      CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || [];
      CONTACT_PROJECTS[cid].unshift({ kid, name, address, budget: 0, active: true, stage: 0, id: 'proyectos', surface: '—', materials: '—', delivery: '—' });
      PROJECTS_PROGRESS.unshift({ id: 'proyectos', name, sub: client.name, due: 'Hoy', status: 'todo', dueCls: '', color: '#7B68EE', icon: 'list' });
      persist('projects', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { id: kid, company: name, direccion: address, contact_id: cid, stage: 'lead', status: 'pending', priority: 'media', value: 0, rep: '', email: '', melaminas: [], anotaciones: '' } });
      state.sheet = null; state.sheetPick = null; state.createDraft = {};
      state.newProjectClient = undefined; state.createContactId = undefined;
      go('project', { kid });
      break;
    }
    case 'saveContact': {
      const name = $('#ncName')?.value.trim() || '';
      const phone = $('#ncPhone')?.value.trim() || '';
      if (!name || !phone) { toast('Completa nombre y teléfono'); break; }
      const palette = ['#7B68EE', '#00B871', '#0091FF', '#F76808', '#E5484D', '#C99A00'];
      const idNew = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
      const initials = name.split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase();
      const [firstName, ...restName] = name.split(/\s+/);
      const cidNew = state.dbLoaded ? `CON${Date.now().toString(36).toUpperCase()}` : idNew;
      CONTACTS.push({ id: cidNew, name, initials, color: palette[CONTACTS.length % palette.length], role: 'Cliente', email: '', phone });
      persist('contacts', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { id: cidNew, name: firstName, surname: restName.join(' ') || null, phone, email: '', company: null, title: null, status: 'active', address: '', city: '' } });
      state.sheet = null;
      tab('contacts');
      toast('Contacto guardado');
      break;
    }
    case 'editFicha': state.fichaKid = el.dataset.kid; state.sheet = 'edit-ficha'; render(); break;
    case 'addQuote': state.quoteTarget = { kid: el.dataset.kid, idx: -1 }; state.sheet = 'edit-quote'; render(); break;
    case 'editQuote': state.quoteTarget = { kid: el.dataset.kid, idx: parseInt(el.dataset.idx, 10) || 0 }; state.sheet = 'edit-quote'; render(); break;
    case 'saveQuote': {
      const kid = $('#nqProject')?.value || '';
      const amount = parseInt($('#nqAmount')?.value, 10) || 0;
      if (!amount) { toast('Escribe el monto'); break; }
      state.extraQuotes[kid] = state.extraQuotes[kid] || [];
      state.extraQuotes[kid].unshift({ label: 'Cotización nueva', sub: fmtMoney(amount), pill: 'Borrador', cls: 'date' });
      state.sheet = null;
      render();
      toast('Cotización creada');
      break;
    }
    case 'saveTask': {
      const name = $('#ntName')?.value.trim() || '';
      const dueIso = $('#ntDue')?.value || '';
      if (!name) { toast('Escribe el nombre de la tarea'); break; }
      if (!dueIso) { toast('Pon una fecha de vencimiento'); break; }
      const allProjNow = Object.entries(CONTACT_PROJECTS).flatMap(([cid, arr]) => arr.map((pp) => ({ ...pp, clientId: cid })));
      const routeProjNow = route().screen === 'project' ? findProject(route().kid, route().id) : null;
      const selKid = state.createProjectKid || (routeProjNow ? routeProjNow.kid : (allProjNow[0] ? allProjNow[0].kid : ''));
      const proj = allProjNow.find((pp) => pp.kid === selKid);
      if (!proj) { toast('Asocia un proyecto'); break; }
      const [yy, mm, dd] = dueIso.split('-').map(Number);
      const dt = new Date(yy, mm - 1, dd, 12);
      const today = new Date(); today.setHours(12, 0, 0, 0);
      const diffDays = Math.round((dt - today) / 864e5);
      const due = diffDays === 0 ? 'Hoy' : diffDays === 1 ? 'Mañana' : dt.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }).replace('.', '').replace('-', ' ');
      const id = `t-${Date.now().toString(36)}`;
      const newTask = { id, name, status: 'todo', priority: 'normal', assignees: [], due, dueISO: dueIso, dueCls: '', subtasks: 0, subtasksDone: 0, comments: 0, projects: [proj.id], tags: [], description: '<p></p>' };
      TASKS.unshift(newTask);
      if (state.dbTasks) persist('tasks', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { id, name, status: 'todo', priority: 'normal', due_date: dueIso, due_label: due, project_id: state.dbLoaded ? selKid : null, description: '', assignees: [] } });
      else if (state.dbLoaded) {
        const actId = `ACT${Date.now().toString(36).toUpperCase()}`;
        newTask._actId = actId;
        persist('activities', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { id: actId, contact_id: proj.clientId || null, project_id: selKid, type: 'tarea', body: JSON.stringify({ id, name, status: 'todo', priority: 'normal', dueISO: dueIso, due, projectId: selKid }) } });
      }
      state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.createProjectKid = undefined;
      go('task', { id });
      toast('Tarea guardada');
      break;
    }
    case 'saveFicha': {
      const orig = origProject(state.fichaKid || route().kid);
      if (!orig) { state.sheet = null; break; }
      orig.surface = $('#efSurface')?.value.trim() || '—';
      orig.materials = $('#efMaterials')?.value.trim() || '—';
      orig.scope = $('#efScope')?.value.trim() || '';
      try {
        const ovAll = JSON.parse(localStorage.getItem('qboFichaOverrides') || '{}');
        ovAll[orig.kid] = { surface: orig.surface, materials: orig.materials, scope: orig.scope };
        localStorage.setItem('qboFichaOverrides', JSON.stringify(ovAll));
      } catch (e) { /* sin storage local */ }
      state.sheet = null; state.fichaKid = null;
      render();
      toast('Ficha técnica guardada');
      break;
    }
    case 'saveQuoteEdit': {
      const qt = state.quoteTarget || {};
      const amount = parseInt($('#eqAmount')?.value, 10) || 0;
      const label = $('#eqLabel')?.value.trim() || 'Cotización';
      const pill = $('#eqPill')?.value || 'Borrador';
      const clsMap = { Borrador: 'date', Enviada: 'progress', Aceptada: 'done' };
      if (!amount) { toast('Escribe el monto'); break; }
      const neto = Math.round(amount / 1.19);
      const dbEstado = pill === 'Aceptada' ? 'aprobado' : 'pendiente';
      const extra = state.extraQuotes[qt.kid] || (state.extraQuotes[qt.kid] = []);
      if (qt.idx >= 0 && extra[qt.idx]) {
        const q = extra[qt.idx];
        extra[qt.idx] = { ...q, label, sub: fmtMoney(amount), pill, cls: clsMap[pill] || 'date', amount };
        if (q.dbId) persist(`quotes?id=eq.${q.dbId}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { total: amount, neto, iva: amount - neto, estado: dbEstado } });
      } else {
        const qid = `QUO${Date.now().toString(36).toUpperCase()}`;
        const numeroQ = String(Date.now()).slice(-7);
        extra.unshift({ label, sub: fmtMoney(amount), pill, cls: clsMap[pill] || 'date', amount, dbId: state.dbLoaded ? qid : undefined });
        if (state.dbLoaded) {
          const dnow = new Date();
          const fecha = `${String(dnow.getDate()).padStart(2, '0')}/${String(dnow.getMonth() + 1).padStart(2, '0')}/${dnow.getFullYear()}`;
          persist('quotes', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: { id: qid, project_id: qt.kid, numero: numeroQ, fecha, neto, iva: amount - neto, total: amount, estado: dbEstado, filename: `Presupuesto #${numeroQ}.pdf`, storage_path: `${qt.kid}/quotes/${qid}_Presupuesto #${numeroQ}.pdf` } });
        }
      }
      const orig = origProject(qt.kid);
      if (orig && state.dbLoaded) {
        orig.budget = extra.reduce((a, q) => a + (q.amount || 0), 0);
        persist(`projects?id=eq.${orig.kid}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { value: orig.budget } });
      }
      state.sheet = null; state.quoteTarget = null;
      render();
      toast('Cotización guardada');
      break;
    }
    case 'openProjectStage': state.stageKid = el.dataset.kid; state.sheet = 'project-stage'; render(); break;
    case 'setProjectStage': {
      const orig = origProject(state.stageKid || route().kid);
      if (!orig) { state.sheet = null; state.stageKid = null; break; }
      const sid = el.dataset.id || '';
      if (sid.startsWith('__')) {
        orig.stage = parseInt(sid.slice(2), 10) || 0;
        orig.stageId = '';
        orig.stageName = '';
      } else {
        const stg = state.dbStages.find((s) => s.id === sid);
        orig.stageId = sid;
        orig.stage = sbStageIndex(sid);
        orig.stageName = stg ? stg.name : '';
        persist(`projects?id=eq.${orig.kid}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { stage: sid } });
      }
      state.sheet = null; state.stageKid = null;
      render();
      toast('Etapa actualizada');
      break;
    }
    case 'editProfile': state.sheet = 'edit-profile'; render(); break;
    case 'saveProfile': {
      const name = $('#epName')?.value.trim() || '';
      const email = $('#epEmail')?.value.trim() || '';
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Escribe nombre y correo válido'); break; }
      state.profileOverride = { name, email };
      savePrefs();
      state.sheet = null;
      render();
      toast('Perfil guardado');
      break;
    }
    case 'sheet:more': state.sheet = 'more'; render(); break;
    case 'sheet:filter': state.sheet = 'filter'; render(); break;
    case 'sheet:apps': state.sheet = 'apps'; render(); break;
    case 'closeSheet': state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.createContactId = undefined; state.createProjectKid = undefined; state.newProjectClient = undefined; render(); break;
    case 'toggle:notifications': state.notificationsOn = !state.notificationsOn; savePrefs(); render(); break;
    case 'toggleDone': state.showDone = !state.showDone; render(); break;
    case 'logout': state.stack = [{ screen: 'login' }]; state.drawer = false; state.sheet = null; state.speedOpen = false; state.animNext = true; render(); break;
    case 'install':
      if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; render(); }
      break;
    case 'check': {
      const t = TASKS.find((x) => x.id === id);
      if (t) { t.status = t.status === 'complete' ? 'todo' : 'complete'; }
      if (t && state.dbTasks) persist(`tasks?id=eq.${t.id}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { status: t.status } });
      else if (t && t._actId) persist(`activities?id=eq.${t._actId}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { type: 'tarea', body: JSON.stringify({ id: t.id, name: t.name, status: t.status, priority: t.priority || 'normal', dueISO: t.dueISO || '', due: t.due || '', projectId: t._projectKid || '' }) } });
      render();
      break;
    }
    default: break;
  }
});

document.addEventListener('scroll', () => positionProjPop(), true);
window.addEventListener('resize', () => positionProjPop());

document.addEventListener('keydown', (e) => {
  if (state.lightbox && (e.key === 'Escape' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    if (e.key === 'Escape') state.lightbox = null;
    else lbStep(e.key === 'ArrowRight' ? 1 : -1);
    render();
    return;
  }
  if (e.key === '/' && !e.target.closest?.('input, textarea, [contenteditable]')) {
    const f = $('#taskFilter') || $('#homeSearch');
    if (f) { e.preventDefault(); f.focus(); return; }
    const xs = document.querySelector('.xsearch');
    if (xs) { e.preventDefault(); xs._open ? xs._open() : xs.querySelector('input')?.focus(); return; }
    if (route().screen === 'home') { e.preventDefault(); state._focusSearch = true; tab('search'); }
  }
  /* ⌘K / Ctrl+K: enfoca el buscador desde cualquier pantalla (search input) */
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const hs = $('#homeSearch');
    if (hs) { hs.focus(); hs.select(); return; }
    const xsK = document.querySelector('.xsearch');
    if (xsK) { xsK._open ? xsK._open() : xsK.querySelector('input')?.focus(); return; }
    if (route().screen === 'search') { $('#searchInput')?.focus(); return; }
    state._focusSearch = true;
    tab('search');
    return;
  }
  /* Bottom tab bar: flechas/Home/End mueven el foco (roving tabindex) */
  const dockBtn = e.target.closest?.('.floatnav .fitem');
  if (dockBtn && ['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const items = [...document.querySelectorAll('.floatnav .fitem')];
    let i = items.indexOf(dockBtn);
    i = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
      : (i + (e.key === 'ArrowRight' ? 1 : -1) + items.length) % items.length;
    items.forEach((el, j) => { el.tabIndex = j === i ? 0 : -1; });
    items[i].focus();
    return;
  }
  /* Speed dial: flechas recorren las acciones */
  const speedBtn = e.target.closest?.('.speed-act');
  if (speedBtn && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
    e.preventDefault();
    const items = [...document.querySelectorAll('.speed-act')];
    let i = items.indexOf(speedBtn);
    i = (i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[i].focus();
    return;
  }
  if (e.key === 'Escape') {
    if (state.projPop) {
      const tid = state.projPop;
      state.projPop = null;
      render();
      document.querySelector(`.proj-chip-btn[data-id="${tid}"]`)?.focus();
    }
    else if (state.speedOpen) { state.speedOpen = false; render(); document.querySelector('.dock-plus')?.focus(); }
    else if (state.appsOpen) { state.appsOpen = false; render(); }
    else if (state.sheet) { state.sheet = null; render(); }
    else if (state.drawer) { state.drawer = false; render(); }
    else back();
  }
});
(async () => {
  try { await loadCoreData(); } catch (e) { console.warn('[supabase]', e.message); }
  render();
})();
