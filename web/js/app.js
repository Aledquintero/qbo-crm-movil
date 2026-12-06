/* Qbo Modular CRM — router, estado y pantallas (misma UI que el prototipo original).
   Datos reales desde Supabase (supabase.js); iconografía original (icons.js / apps.js). */
const app = document.getElementById('app');

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (route().screen === 'settings') render();
});
window.addEventListener('appinstalled', () => { deferredPrompt = null; });

const SESSION_KEY = 'qboSessionV1';
function loadSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; } }

const state = {
  theme: 'dark',
  stack: [{ screen: 'home' }],
  sheet: null,
  sheetPick: null,
  speedOpen: false,
  appsOpen: false,
  session: null,
  dbLoaded: false,
  dbStages: [],
  loginError: '',
  loginBusy: false,
  citeOpen: 0,
  dismissedTasks: [],
  dueAt: {},
  deleteTarget: null,
  fichaKid: null,
  stageKid: null,
  quoteTarget: null,
  contactTarget: null,
  projectTarget: null,
  taskTarget: null,
  userTarget: null,
  createContactId: undefined,
  createProjectKid: undefined,
  createAssigneeId: undefined,
  newProjectClient: undefined,
  createDraft: {},
  projTab: 0,
  projStageFilter: 'all',
  projPop: null,
  fieldEdit: null,
  lightbox: null,
  animNext: true,
  notificationsOn: true,
  boardSignedFor: null,
  boardHtmlCache: {},
  quoteFile: null,
  busy: false,
};
state.session = loadSession();

function saveSession(s) {
  state.session = s;
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) { /* sin storage */ }
}
function role() { return state.session ? state.session.role : null; }
function can(action) {
  const r = role();
  if (!r) return false;
  switch (action) {
    case 'contacts.create': case 'contacts.edit': return r === 'admin' || r === 'ventas';
    case 'contacts.delete': return r === 'admin';
    case 'projects.create': case 'projects.edit': return r === 'admin' || r === 'ventas';
    case 'projects.delete': return r === 'admin';
    case 'commercial.view': case 'commercial.edit': return r === 'admin' || r === 'ventas';
    case 'stages.edit': case 'team.admin': return r === 'admin';
    default: return true; /* tareas, cambio de etapa, ficha, pizarra, fotos, diseño 3D */
  }
}
function meProfile() {
  if (state.session) return { name: state.session.name, email: state.session.username, role: state.session.role };
  return { name: 'Qbo Modular', email: '', role: '' };
}

const PREFS_KEY = 'qboPrefsV1';
function loadPrefs() { try { return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'); } catch (e) { return {}; } }
function savePrefs() { try { localStorage.setItem(PREFS_KEY, JSON.stringify({ theme: state.theme, notificationsOn: state.notificationsOn })); } catch (e) { /* sin storage */ } }
const __prefsInit = loadPrefs();
if (__prefsInit.theme === 'light' || __prefsInit.theme === 'dark') state.theme = __prefsInit.theme;
if (typeof __prefsInit.notificationsOn === 'boolean') state.notificationsOn = __prefsInit.notificationsOn;

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtMoney = (n) => fmtCLP(n);
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((Number(b) || 0) / 1024)) + ' KB');
const route = () => state.stack[state.stack.length - 1];

function go(screen, params = {}) {
  state.stack.push({ screen, ...params });
  state.sheet = null;
  state.sheetPick = null;
  state.speedOpen = false;
  state.appsOpen = false;
  state.projPop = null;
  state.animNext = true;
  render();
}
function back() {
  if (state.stack.length > 1) state.stack.pop();
  state.sheet = null;
  state.sheetPick = null;
  state.speedOpen = false;
  state.appsOpen = false;
  state.animNext = true;
  render();
}
function tab(name) {
  state.stack = [{ screen: name }];
  state.sheet = null;
  state.sheetPick = null;
  state.speedOpen = false;
  state.appsOpen = false;
  state.projPop = null;
  state.animNext = true;
  render();
}

/* ---------- cuenta atrás ---------- */
let countdownTimer = null;
function dueAtFor(t) {
  if (t.dueAt) return t.dueAt;
  const d = parseISODate(t.dueISO);
  return d ? d.getTime() : Date.now();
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

/* ---------- átomos ---------- */
function avatarTxt(txt, color, cls = '') {
  return `<span class="avatar ${cls}" style="background:${color}">${esc(txt)}</span>`;
}
function contactAvatar(c, cls = '') {
  if (!c) return avatarTxt('?', '#9AA1AC', cls);
  return avatarTxt(c.initials || initialsOf(c.name), c.color || '#7B68EE', cls);
}
const TEAM_COLORS = { admin: '#7B68EE', ventas: '#0091FF', produccion: '#00B871' };
function teamUser(id) { return TEAM.find((u) => u.id === id) || null; }
function teamAvatar(id, cls = '') {
  const u = teamUser(id);
  if (!u) return avatarTxt('?', '#9AA1AC', cls);
  return avatarTxt(initialsOf(u.name), TEAM_COLORS[u.role] || '#7B68EE', cls);
}
function statusPill(id, small) {
  const s = STATUSES.find((x) => x.id === id) || STATUSES[0];
  return `<span class="pill ${s.cls}" style="${small ? 'height:19px;font-size:9.5px;padding:0 6px' : ''}">${s.name}</span>`;
}
function statusLabel(id) {
  const s = STATUSES.find((x) => x.id === id) || STATUSES[0];
  return s.name.charAt(0) + s.name.slice(1).toLowerCase();
}
function statusColor(id) {
  const s = STATUSES.find((x) => x.id === id);
  return s ? s.color : '#87909E';
}
const PRIO = {
  urgente: { label: 'Urgente', color: '#E5484D' },
  alta: { label: 'Alta', color: '#F76808' },
  media: { label: 'Media', color: '#0091FF' },
  baja: { label: 'Baja', color: '#9AA1AC' },
};
function prioIcon(p) {
  const x = PRIO[p] || PRIO.media;
  return `<span class="meta-item" style="color:${x.color}">${icon('flag', 'sm')}${x.label}</span>`;
}
function findContact(id) { return CONTACTS.find((c) => c.id === id) || null; }
function findProject(kid, listId) {
  return PROJECTS.find((p) => p.id === kid || p.id === listId) || PROJECTS[0] || null;
}
function contactOfProject(proj) { return proj ? findContact(proj.clientId) : null; }
function stageSegs(proj) {
  if (!STAGES.length) return '';
  return `<div class="proj-card-segs" aria-hidden="true">${STAGES.map((s, i) => `<span class="proj-card-seg${i <= proj.stageIdx ? ' on' : ''}"${i <= proj.stageIdx ? ` style="--seg:${esc(proj.stageColor)}"` : ''}></span>`).join('')}</div>`;
}
function stageInline(proj) {
  return `<span class="stage-inline"><span class="stage-inline-dot" style="background:${esc(proj.stageColor || '#9AA1AC')}"></span>${esc(proj.stageName || '')}</span>`;
}
function approvedPill(proj) {
  return `<span class="pill gp-pill" style="background:color-mix(in srgb, ${esc(proj.stageColor || '#9AA1AC')} 16%, transparent);color:${esc(proj.stageColor || '#9AA1AC')}">${esc(proj.stageName || '')}</span>`;
}
function taskRow(t) {
  const done = t.status === 'completada';
  const proj = t.projectId ? findProject(t.projectId) : null;
  return `<div class="task-row" data-act="task" data-id="${t.id}">
    <button class="tcheck ${done ? 'done' : ''}" data-act="check" data-id="${t.id}" style="border-color:${done ? '' : statusColor(t.status)}" aria-label="${done ? 'Marcar pendiente' : 'Completar'} ${esc(t.name)}"></button>
    <div class="task-main">
      <div class="task-name ${done ? 'done' : ''}">${esc(t.name)}</div>
      <div class="task-meta">
        ${t.dueISO ? `<span class="meta-item ${t.dueCls || ''}">${icon('calendar', 'sm')}${esc(t.due)}</span>` : ''}
        ${prioIcon(t.priority)}
        ${proj ? `<span class="meta-item">${icon('folder', 'sm')}${esc(proj.name)}</span>` : ''}
      </div>
    </div>
    <div class="task-right">${t.assigneeId ? teamAvatar(t.assigneeId, 'sm') : ''}</div>
  </div>`;
}
function dueOrder(t) {
  if (t.status === 'completada') return 50;
  if (t.dueCls === 'overdue') return -1;
  if (!t.dueISO) return 100;
  return t.dueAt || parseISODate(t.dueISO)?.getTime() || 9999999999999;
}
function duePill(t) {
  if (t.status === 'completada') return ['Hecha', 'done'];
  if (t.dueCls === 'overdue') return ['Vencida', 'overdue'];
  return [t.due || 'Sin fecha', t.due === 'Hoy' ? 'today' : 'date'];
}
function spec(label, value) {
  return `<div class="spec-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
}

/* ---------- dock flotante: Inicio · Proyectos · Contactos · Complementos ---------- */
function kanbanGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="5" height="8" rx="1.5"/></svg>`;
}
function speedActions() {
  const list = [];
  if (can('contacts.create')) list.push({ id: 'contacto', label: 'Contacto', icon: 'person' });
  if (can('projects.create')) list.push({ id: 'proyecto', label: 'Proyecto', icon: 'folder' });
  list.push({ id: 'tarea', label: 'Tarea', icon: 'checklist' });
  return list;
}
function dockHTML(active) {
  const scr = (active && active !== '') ? active : route().screen;
  const cur = scr === 'home' ? 'home'
    : ['projects', 'project', 'ficha', 'design3d', 'task'].includes(scr) ? 'projects'
    : ['contacts', 'contact'].includes(scr) ? 'contacts' : '';
  const open = state.appsOpen;
  const actions = speedActions();
  const tabFor = (key) => ((cur === key) || (key === 'apps' && open) || (!cur && key === 'home')) ? 0 : -1;
  return `<div class="dock">
    <nav class="floatnav" aria-label="Navegación principal">
      <button class="fitem${cur === 'home' && !open ? ' selected' : ''}" data-act="tab:home" aria-label="Inicio" aria-current="${cur === 'home' ? 'page' : 'false'}" tabindex="${tabFor('home')}">${homeGlyph()}</button>
      <button class="fitem${cur === 'projects' && !open ? ' selected' : ''}" data-act="tab:projects" aria-label="Proyectos" aria-current="${cur === 'projects' ? 'page' : 'false'}" tabindex="${tabFor('projects')}">${hammerGlyph()}</button>
      <button class="fitem${cur === 'contacts' && !open ? ' selected' : ''}" data-act="tab:contacts" aria-label="Contactos" aria-current="${cur === 'contacts' ? 'page' : 'false'}" tabindex="${tabFor('contacts')}">${contactGlyph()}</button>
      <button class="fitem${open ? ' selected open' : ''}" data-act="apps" aria-label="Complementos" aria-expanded="${open}" tabindex="${tabFor('apps')}">${dockGridGlyph()}<span class="fchev">${icon(open ? 'chevronUp' : 'chevronDown', 'xs')}</span></button>
    </nav>
    <div class="speed-wrap">
      ${state.speedOpen ? `<div class="speed-actions" role="menu" aria-label="Crear">${actions.map((a, i) => `<button class="speed-act" style="--d:${actions.length - 1 - i}" role="menuitem" data-act="speed:${a.id}"><span class="speed-chip" aria-hidden="true">${a.label}</span><span class="speed-circ">${icon(a.icon)}</span></button>`).join('')}</div>` : ''}
      <button class="dock-plus${state.speedOpen ? ' open' : ''}" data-act="speed" aria-haspopup="menu" aria-expanded="${state.speedOpen}" aria-label="Crear">${iconTint('plus', 'currentColor', 24)}</button>
    </div>
  </div>`;
}

/* Panel de Complementos del dock (Tablero + Documentos + Ajustes) */
const APPS_PANEL = [
  { id: 'kanban', label: 'Tablero' },
  { id: 'docs', label: 'Documentos' },
];
function appsPanelHTML() {
  if (!state.appsOpen) return '';
  return `<div class="apps-scrim" data-act="closeApps"></div>
    <div class="apps-panel" role="dialog" aria-label="Complementos">
      <div class="apps-grid">
        ${APPS_PANEL.map((a, i) => `<button class="app-cell" style="--i:${i}" data-act="openApp:${a.id}">
          <span class="app-tile">${appIcon(a.id)}</span>
          <span class="app-label">${a.label}</span>
        </button>`).join('')}
      </div>
      <button class="apps-settings" data-act="openSettings">${icon('settings')}Ajustes</button>
    </div>`;
}

/* Expanding search: botón redondo que se abre en píldora */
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
  if (!input || !btn) return;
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

/* ---------- inicio ---------- */
function screenHome() {
  const upcoming = TASKS.filter((t) => !state.dismissedTasks.includes(t.id)).slice().sort((x, y) => dueOrder(x) - dueOrder(y));
  const unread = state.notificationsOn ? NOTIFICATIONS.filter((n) => !n.read) : [];
  const activeProjects = PROJECTS.filter((p) => p.active);
  const projRow = (t, i) => {
    const client = contactOfProject(t);
    const sub = [client ? client.name : '', t.stageName].filter(Boolean).join(' · ');
    const pill = can('commercial.view') && t.approvedTotal > 0
      ? `<span class="pill gp-pill done">${fmtMoney(t.approvedTotal)}</span>`
      : approvedPill(t);
    return `<button class="gp-row" style="--i:${i}" data-act="project" data-id="${t.id}">
      <span class="gp-ico" style="background:color-mix(in srgb, ${esc(t.color)} 16%, transparent);color:${esc(t.color)}">${iconTint('folder', 'currentColor', 18)}</span>
      <div class="gp-main"><span class="gp-name">${esc(t.name)}</span><span class="gp-sub">${esc(sub)}${t.delivery ? ' · ' + esc(fmtDateShort(t.delivery)) : ''}</span>${stageSegs(t)}</div>
      ${pill}
    </button>`;
  };
  return `<div class="screen anim-in" data-screen="home">
    <div class="scroll" style="padding-bottom:124px">
      ${(() => {
        const nx = upcoming.find((t) => t.status !== 'completada' && t.dueAt);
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
      ${unread.length ? `<div class="cite-track" id="citeTrack" role="region" aria-label="Notificaciones">
          ${unread.map((c) => `<div class="cite-slide" data-nid="${c.id}">
            <div class="cite-bigcard" data-nid="${c.id}" ${c.projectId ? `data-act="notifProject" data-id="${c.projectId}"` : ''}>
              <div class="cite-card-head">
                <span class="cite-tile" style="color:${c.color}">${iconTint(c.glyph, 'currentColor', 16)}</span>
                <div class="cite-card-titles"><div class="cite-title">${esc(c.title)}</div><div class="cite-meta">${esc(c.meta)}</div></div>
              </div>
              <p class="cite-quote">“${esc(c.message).replace(/\[\[(.+?)\]\]/g, '<mark>$1</mark>')}”</p>
            </div>
          </div>`).join('')}
        </div>` : ''}

      <div class="glass-panel action-panel">
        <div class="cite-card-head">
          <div class="cite-card-titles"><div class="gp-title">Próximas tareas</div><div class="next-sub">De tus proyectos · ${esc(WORKSPACE.name)}</div></div>
        </div>
        <div class="task-scroll next-timeline" id="nextTasks" style="margin-top:8px">
          ${upcoming.length ? upcoming.map((t) => {
            const proj = t.projectId ? findProject(t.projectId) : null;
            const overdue = t.dueCls === 'overdue';
            return `<div class="next-row${t.status === 'completada' ? ' done' : ''}" data-act="task" data-id="${t.id}">
              <button class="next-check${overdue ? ' overdue' : ''}${t.status === 'completada' ? ' done' : ''}" data-act="homeCheck" data-id="${t.id}" aria-pressed="${t.status === 'completada'}" aria-label="${t.status === 'completada' ? 'Marcar pendiente' : 'Completar'} ${esc(t.name)}">${t.status === 'completada' ? iconTint('check', 'currentColor', 12) : ''}</button>
              <div class="next-main">
                <div class="next-name">${esc(t.name)}</div>
                <div class="next-chips">
                  ${proj ? `<span class="next-sel"><button class="proj-chip-btn" data-act="projPop:${t.id}" data-id="${t.id}" aria-haspopup="true" aria-expanded="${state.projPop === t.id}" aria-label="Proyecto: ${esc(proj.name)} · ${esc(proj.stageName)}"><span class="proj-dots3" aria-hidden="true"><i></i><i></i><i></i></span></button></span>` : ''}
                  <span class="next-chip">${icon('calendar', 'xs')}${esc(overdue ? 'Vencida' : (t.dueISO ? t.due : 'Sin fecha'))}</span>
                </div>
              </div>
              <button class="next-x" data-act="dismissTask" data-id="${t.id}" aria-label="Quitar ${esc(t.name)}">${icon('close', 'xs')}</button>
            </div>`;
          }).join('') : '<div class="gp-empty">Nada por aquí<span>Todo hecho</span></div>'}
        </div>
        <div class="gp-foot"><span>${upcoming.filter((t) => t.status !== 'completada').length} abiertas</span></div>
      </div>

      <div class="glass-panel action-panel proj-home-panel" style="margin-top:14px">
        <div class="gp-title">Proyectos en curso</div>
        <div class="gp-rows home-rows" id="gpRows">
          ${activeProjects.length ? activeProjects.map(projRow).join('') : `<div class="gp-empty">Sin proyectos en curso<span>Crea el primero con el botón +</span></div>`}
        </div>
      </div>
    </div>
    ${dockHTML('home')}
  </div>`;
}

/* ---------- proyectos ---------- */
function screenProjects() {
  const tile = (color, inner) => `<span class="gp-ico" style="background:color-mix(in srgb, ${color} 16%, transparent);color:${color}">${inner}</span>`;
  const filtered = PROJECTS.filter((p) => state.projStageFilter === 'all' || p.stageId === state.projStageFilter);
  const actuales = filtered.filter((p) => p.active);
  const historicos = filtered.filter((p) => !p.active).slice().sort((a, b) => (parseISODate(b.fechaInstalacion)?.getTime() || 0) - (parseISODate(a.fechaInstalacion)?.getTime() || 0));
  return `<div class="screen anim-in" data-screen="projects">
    <div class="scroll" style="padding-top:12px;padding-bottom:124px">
      <div class="glass-panel action-panel proj-home-panel">
        <div class="gp-head">
          <div class="gp-title">Proyectos</div>
          <span class="grow"></span>
          ${xSearchHTML('projFilter', 'Buscar proyectos', 'Buscar proyectos…')}
          ${can('projects.create') ? `<button class="icon-btn" data-act="sheet:new-project" aria-label="Nuevo proyecto">${icon('plus')}</button>` : ''}
        </div>
        <div class="chips stage-chips" role="group" aria-label="Filtrar por etapa">
          <button class="chip${state.projStageFilter === 'all' ? ' active' : ''}" data-act="stageFilter:all">Todas</button>
          ${STAGES.map((s) => `<button class="chip${state.projStageFilter === s.id ? ' active' : ''}" data-act="stageFilter:${esc(s.id)}"><span style="width:8px;height:8px;border-radius:50%;background:${esc(s.color)};display:inline-block"></span>${esc(s.name)}</button>`).join('')}
        </div>
        <div id="activeRows">
          ${filtered.length ? (() => {
            const row = (t, i, kind) => {
              const client = contactOfProject(t);
              const info = `${t.name} ${client ? client.name : ''} ${t.stageName}`.toLowerCase();
              return `<button class="gp-row" style="--i:${i + 1}" data-act="project" data-id="${t.id}" data-kind="${kind}" data-longpress="project" data-search="${esc(info)}">
                ${tile(t.color, iconTint('folder', 'currentColor', 18))}
                <div class="gp-main"><span class="gp-name">${esc(t.name)}</span><span class="gp-sub">${esc(client ? client.name : '')} · ${esc(t.stageName)}${t.delivery ? ' · ' + esc(fmtDateShort(t.delivery)) : ''}</span>${stageSegs(t)}</div>
                ${can('commercial.view') && t.approvedTotal > 0 ? `<span class="pill gp-pill done">${fmtMoney(t.approvedTotal)}</span>` : approvedPill(t)}
              </button>`;
            };
            const group = (key, label, items, first) => items.length ? `<div class="proj-group" data-group="${key}">
              <div class="gp-sec" style="margin-top:${first ? '6px' : '18px'};text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">${label} <span class="dim">· ${items.length}</span></div>
              <div class="gp-rows home-rows">${items.map((t, i) => row(t, i, key)).join('')}</div>
            </div>` : '';
            return group('actuales', 'Proyectos actuales', actuales, true) + group('historicos', 'Históricos', historicos, !actuales.length);
          })() : '<div class="gp-empty">Sin proyectos<span>Prueba con otra etapa o crea el primero</span></div>'}
        </div>
        <div class="gp-foot"><span id="projCountL">${actuales.length} actuales · ${historicos.length} históricos · ${esc(WORKSPACE.name)}</span><span>${TASKS.length} tareas</span></div>
      </div>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- kanban ---------- */
function screenKanban() {
  return `<div class="screen anim-in" data-screen="kanban">
    <div class="topbar">
      <div class="title-md grow">Tablero</div>
      ${can('projects.create') ? `<button class="icon-btn" data-act="sheet:new-project" aria-label="Nuevo proyecto">${icon('plus')}</button>` : ''}
    </div>
    <div class="kanban-board" id="kanbanBoard">
      ${STAGES.map((s) => {
        const items = PROJECTS.filter((p) => p.stageId === s.id);
        return `<section class="kanban-col" data-stage="${esc(s.id)}" aria-label="${esc(s.name)}">
          <div class="kanban-head"><span class="kanban-dot" style="background:${esc(s.color)}"></span><span class="kanban-name">${esc(s.name)}</span><span class="kanban-count">${items.length}</span></div>
          ${items.length ? items.map((p) => {
            const client = contactOfProject(p);
            return `<div class="kanban-card" draggable="true" data-act="project" data-id="${p.id}" data-proj="${p.id}" tabindex="0" role="button" aria-label="Abrir proyecto ${esc(p.name)}">
              <div class="kanban-title">${esc(p.name)}</div>
              <div class="kanban-sub">${esc(client ? client.name : '')}</div>
              <div class="kanban-meta">
                ${p.delivery ? `<span class="meta-item">${icon('calendar', 'xs')}${esc(fmtDateShort(p.delivery))}</span>` : ''}
                ${can('commercial.view') && p.approvedTotal > 0 ? `<span class="meta-item">${icon('wallet', 'xs')}${fmtMoney(p.approvedTotal)}</span>` : ''}
                <span class="grow"></span>
                <button class="icon-btn sm" data-act="kanbanMove" data-id="${p.id}" aria-label="Mover ${esc(p.name)} de etapa">${icon('layers', 'sm')}</button>
              </div>
            </div>`;
          }).join('') : '<div class="kanban-empty">Sin proyectos</div>'}
        </section>`;
      }).join('')}
    </div>
    ${dockHTML('kanban')}
  </div>`;
}

/* ---------- documentos (todos los proyectos) ---------- */
function screenDocs() {
  const showCommercial = can('commercial.view');
  const contracts = [];
  const quotes = [];
  const designs = [];
  PROJECTS.forEach((p) => {
    (CONTRACTS_BY_PROJECT[p.id] || []).forEach((c) => contracts.push({ p, c }));
    if (showCommercial) (QUOTES_BY_PROJECT[p.id] || []).forEach((q) => quotes.push({ p, q }));
    (DESIGNS_BY_PROJECT[p.id] || []).forEach((d) => designs.push({ p, d }));
  });
  const secTitle = (t) => `<div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">${t}</div>`;
  const hasAny = contracts.length || quotes.length || designs.length;
  return `<div class="screen anim-in" data-screen="docs">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Documentos</div>
    </div>
    <div class="scroll" style="padding:6px 16px 124px">
      ${!hasAny ? '<div class="gp-empty">Sin documentos<span>Cuando subas contratos, cotizaciones o diseños 3D aparecerán aquí</span></div>' : ''}
      ${contracts.length ? `${secTitle('Contratos')}
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${contracts.map(({ p, c }) => `<div class="doc-row">
            ${c.url ? `<a class="file-main" href="${esc(c.url)}" target="_blank" rel="noopener"><span class="doc-tile">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(p.name)} · ${esc(c.filename)}${c.signedDate ? ' · ' + esc(fmtDateCL(c.signedDate)) : ''}</span></span></a>` : `<button class="file-main" data-act="openContract" data-id="${c.id}"><span class="doc-tile">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(p.name)} · ${esc(c.filename)}</span></span></button>`}
            ${icon('download', 'sm')}
          </div>`).join('')}
        </div>` : ''}
      ${quotes.length ? `${secTitle('Cotizaciones')}
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${quotes.map(({ p, q }) => `<button class="doc-row" data-act="openQuotePdf" data-id="${q.id}">
            <span class="doc-tile">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(q.numero || 'Cotización')} · ${esc(q.concepto)}</span><span class="doc-sub">${esc(p.name)}${q.filename ? ' · ' + esc(q.filename) : ''}</span></span>
            ${icon('download', 'sm')}
          </button>`).join('')}
        </div>` : ''}
      ${designs.length ? `${secTitle('Diseños 3D')}
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${designs.map(({ p, d }) => `<div class="doc-row">
            ${d.url ? `<a class="file-main" href="${esc(d.url)}" target="_blank" rel="noopener" download="${esc(d.filename)}"><span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(d.filename)}</span><span class="doc-sub">${esc(p.name)}</span></span></a>` : `<button class="file-main" data-act="openDesign" data-id="${d.id}"><span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(d.filename)}</span><span class="doc-sub">${esc(p.name)}</span></span></button>`}
            ${icon('download', 'sm')}
          </div>`).join('')}
        </div>` : ''}
    </div>
    ${dockHTML('')}
  </div>`;
}

/* ---------- editor de etapas (solo admin) ---------- */
function screenStages() {
  if (!can('stages.edit')) {
    return `<div class="screen anim-in" data-screen="stages">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Editor de etapas</div></div>
      <div class="scroll" style="padding:14px 16px 124px"><div class="gp-empty">Solo administradores<span>Esta sección es exclusiva del rol admin</span></div></div>
      ${dockHTML('settings')}
    </div>`;
  }
  return `<div class="screen anim-in" data-screen="stages">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Editor de etapas</div>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="stage-list">
        ${STAGES.map((s, i) => {
          const n = PROJECTS.filter((p) => p.stageId === s.id).length;
          return `<div class="stage-row">
            <label class="stage-color" style="--sc:${esc(s.color)}" aria-label="Color de ${esc(s.name)}"><input type="color" value="${esc(s.color)}" data-stage-color="${esc(s.id)}"></label>
            <input class="stage-name-input" value="${esc(s.name)}" data-stage-name="${esc(s.id)}" aria-label="Nombre de la etapa">
            <span class="tiny dim" style="flex:0 0 auto">${n} proy.</span>
            <button class="icon-btn sm" data-act="stageUp" data-id="${esc(s.id)}" aria-label="Subir etapa" ${i === 0 ? 'disabled' : ''}>${icon('chevronUp', 'sm')}</button>
            <button class="icon-btn sm" data-act="stageDown" data-id="${esc(s.id)}" aria-label="Bajar etapa" ${i === STAGES.length - 1 ? 'disabled' : ''}>${icon('chevronDown', 'sm')}</button>
            <button class="icon-btn sm" data-act="stageDelete" data-id="${esc(s.id)}" aria-label="Eliminar etapa">${icon('trash', 'sm')}</button>
          </div>`;
        }).join('')}
      </div>
      <div class="stage-add" style="margin-top:16px">
        <label class="stage-color" style="--sc:#7B68EE" aria-label="Color de la nueva etapa"><input type="color" id="newStageColor" value="#7B68EE"></label>
        <input class="text-input stage-new-input" id="newStageName" placeholder="Nombre de la nueva etapa" aria-label="Nombre de la nueva etapa">
        <button class="btn-primary stage-add-btn" data-act="addStage">Añadir</button>
      </div>
      <p class="small muted" style="margin-top:14px">El orden se guarda al subir o bajar etapas. Una etapa con proyectos no se puede eliminar: mueve primero esos proyectos (Kanban o ficha del proyecto).</p>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- contactos ---------- */
function screenContacts() {
  const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const monthOf = (c) => {
    const dates = (CONTACT_PROJECTS[c.id] || [])
      .map((pp) => (pp.fechaInstalacion ? parseISODate(pp.fechaInstalacion) : null))
      .filter(Boolean)
      .sort((a, b) => a - b);
    return dates.length
      ? { sort: dates[0].getFullYear() * 100 + (dates[0].getMonth() + 1), label: `${MES[dates[0].getMonth()]} ${dates[0].getFullYear()}` }
      : { sort: 99999, label: 'Sin fecha' };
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
          ${can('contacts.create') ? `<button class="icon-btn" data-act="sheet:new-contact" aria-label="Nuevo contacto">${icon('personAdd')}</button>` : ''}
        </div>
        <div class="gp-rows" id="contactList">
          ${ordered.map((g, gi) => `<div class="contact-group">
            <div class="gp-sec" style="${gi === 0 ? 'margin-top:6px' : 'margin-top:18px'}">${esc(g.label)}</div>
            ${g.items.map((c, i) => `<button class="gp-row" style="--i:${i}" data-act="contact" data-id="${c.id}" data-longpress="contact" data-search="${esc(`${c.name} ${c.company} ${c.phone} ${c.rut} ${c.email}`.toLowerCase())}">
              ${contactAvatar(c, 'gp-avatar')}
              <span class="gp-main"><span class="gp-name">${esc(c.name)}</span><span class="gp-sub">${esc(c.company || c.phone || 'Cliente')}</span></span>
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

/* ---------- ficha de contacto ---------- */
function screenContact(r) {
  const c = findContact(r.id) || CONTACTS[0];
  if (!c) return `<div class="screen anim-in" data-screen="contact"><div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin contacto<span>Vuelve a la lista de contactos</span></div></div>${dockHTML('contacts')}</div>`;
  const projects = CONTACT_PROJECTS[c.id] || [];
  const phoneLinks = c.phone ? `
        <div class="contact-actions">
          <a class="contact-act call" href="${telHref(c.phone)}" aria-label="Llamar a ${esc(c.name)}">${iconTint('phone', 'currentColor', 16)}Llamar</a>
          <a class="contact-act wa" href="${waHref(c.phone)}" target="_blank" rel="noopener" aria-label="Enviar WhatsApp a ${esc(c.name)}">${iconTint('chat', 'currentColor', 16)}WhatsApp</a>
        </div>` : '';
  const specRows = [
    c.rut ? spec('RUT', fmtRUT(c.rut)) : '',
    c.email ? spec('Correo', c.email) : '',
    c.company ? spec('Empresa', c.company) : '',
    (c.address || c.city) ? spec('Dirección', [c.address, c.city].filter(Boolean).join(', ')) : '',
    c.notes ? spec('Notas', c.notes) : '',
  ].filter(Boolean).join('');
  return `<div class="screen anim-in" data-screen="contact">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Contacto</div>
      ${can('contacts.edit') ? `<button class="icon-btn" data-act="editContact" data-id="${c.id}" aria-label="Editar contacto">${icon('edit')}</button>` : ''}
    </div>
    <div class="scroll" style="padding:6px 16px 124px">
      <div class="contact-head">
        ${contactAvatar(c, 'contact-big')}
        <div class="contact-name">${esc(c.name)}</div>
        ${c.phone ? `<button class="contact-phone" data-act="copyPhone" data-copy="${esc(normalizePhoneCL(c.phone))}" aria-label="Copiar número ${esc(c.phone)}">${iconTint('copy', 'currentColor', 12)}${esc(normalizePhoneCL(c.phone))}</button>` : ''}
        ${phoneLinks}
      </div>
      ${specRows ? `<div class="glass-panel" style="padding:6px 18px;margin-top:18px">${specRows}</div>` : ''}
      <div class="gp-sec" style="margin-top:20px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text);display:flex;align-items:center;gap:8px">Proyectos<span class="grow"></span>${can('projects.create') ? `<button class="icon-btn sm" data-act="newProjectFor" data-id="${c.id}" aria-label="Nuevo proyecto para ${esc(c.name)}">${icon('plus')}</button>` : ''}</div>
      <div class="proj-cards">
        ${projects.length ? projects.map((pp) => `<button class="proj-card" data-act="project" data-kid="${pp.id}" data-id="${pp.id}" data-longpress="project">
          <span class="proj-dot${pp.active ? ' on' : ''}" role="img" aria-label="${pp.active ? 'Proyecto activo' : 'Proyecto inactivo'}"></span>
          <span class="proj-card-name">${esc(pp.name)}</span>
          <span class="proj-card-addr">${icon('location', 'xs')}${esc(pp.address || 'Sin dirección')}</span>
          <span class="proj-card-budget"><span>${esc(pp.stageName)}</span>${can('commercial.view') ? `<strong>${fmtMoney(pp.approvedTotal)}</strong>` : ''}</span>
        </button>`).join('') : '<div class="gp-empty">Sin proyectos<span>Este contacto aún no tiene proyectos</span></div>'}
      </div>
    </div>
    ${dockHTML('contacts')}
  </div>`;
}

/* ---------- detalle de proyecto: Técnico · Pizarra · Comercial ---------- */
function lbList() {
  if (!state.lightbox) return [];
  const pid = state.lightbox.kid;
  if (state.lightbox.source === 'board-inline') {
    const ed = document.querySelector('#boardEdit');
    if (ed) return [...ed.querySelectorAll('img')].map((i) => i.src).filter((u) => u.startsWith('http'));
    const html = state.boardHtmlCache[pid] || (findProject(pid)?.boardHtml || '');
    return [...String(html).matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((u) => u.startsWith('http'));
  }
  return (PHOTOS_BY_PROJECT[pid] || []).map((p) => p.url).filter(Boolean);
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
      <img class="lightbox-img" src="${esc(list[idx])}" alt="Foto ${idx + 1} de ${list.length}">
      <button class="lightbox-nav prev" data-act="lbPrev" aria-label="Foto anterior"${idx === 0 ? ' disabled' : ''}>${icon('chevronLeft')}</button>
      <button class="lightbox-nav next" data-act="lbNext" aria-label="Foto siguiente"${idx === list.length - 1 ? ' disabled' : ''}>${icon('chevronRight')}</button>
    </div>
  </div>`;
}
function quoteStateMeta(id) {
  return QUOTE_STATES.find((s) => s.id === id) || QUOTE_STATES[0];
}
function screenProject(r) {
  const proj = findProject(r.kid, r.id);
  if (!proj) return `<div class="screen anim-in" data-screen="project"><div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin proyecto<span>Vuelve a Proyectos</span></div></div>${dockHTML('projects')}</div>`;
  const client = contactOfProject(proj) || CONTACTS[0];
  const key = proj.id;
  const showCommercial = can('commercial.view');
  const tabLabels = showCommercial ? ['Técnico', 'Pizarra', 'Comercial'] : ['Técnico', 'Pizarra'];
  const activeTab = Math.min(state.projTab || 0, tabLabels.length - 1);
  const boardRaw = state.boardHtmlCache[key] !== undefined ? state.boardHtmlCache[key]
    : (String(proj.boardHtml || '').includes('storage://') ? '' : (proj.boardHtml || ''));
  const boardHtml = sanitizeHTML(boardRaw);
  const photos = PHOTOS_BY_PROJECT[key] || [];
  const designs = DESIGNS_BY_PROJECT[key] || [];
  const quotes = QUOTES_BY_PROJECT[key] || [];
  const contracts = CONTRACTS_BY_PROJECT[key] || [];
  const hasFicha = !!((proj.surface && proj.surface !== '—') || (proj.melaminas && proj.melaminas.length) || proj.materialCubierta);
  const rowSpec = (label, value) => `<div class="spec-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
  const canEdit = can('projects.edit');
  const ieRow = (field, label, raw, display, type = 'text') => canEdit
    ? `<button class="spec-row spec-link" data-act="inlineEdit" data-field="${field}" data-type="${type}" data-label="${label}" data-kid="${key}" data-value="${esc(raw ?? '')}" aria-label="Editar ${label}: ${esc(display)}"><span>${label}</span><strong><span class="ie-val">${esc(display)}</span></strong></button>`
    : rowSpec(label, display);
  return `<div class="screen anim-in" data-screen="project">
    <div class="topbar proj-topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <nav class="proj-menu" aria-label="Secciones del proyecto">
        ${tabLabels.map((label, i) => `<button class="proj-tab${i === activeTab ? ' active' : ''}" data-projtab="${i}" role="tab" aria-selected="${i === activeTab}">${label}</button>`).join('')}
      </nav>
    </div>
    <div class="proj-progress${proj.active ? '' : ' paused'}">
      <div class="proj-progress-head">
        <span class="proj-progress-label">Estado actual</span>
        <button class="proj-stage-btn" data-act="openProjectStage" data-kid="${key}" aria-haspopup="listbox" aria-label="Cambiar etapa actual: ${esc(proj.stageName)}"><span class="stage-dot${proj.active ? ' on' : ''}" aria-hidden="true"></span>${esc(proj.stageName)}${icon('chevronDown', 'xs')}</button>
      </div>
      <div class="proj-segs" role="progressbar" aria-valuenow="${proj.stageIdx + 1}" aria-valuemin="1" aria-valuemax="${Math.max(STAGES.length, 1)}" aria-label="Etapa actual: ${esc(proj.stageName)}">${STAGES.map((s, i) => `<span class="proj-seg${i <= proj.stageIdx ? ' on' : ''}"${i <= proj.stageIdx ? ` style="--seg:${esc(proj.stageColor)}"` : ''}></span>`).join('')}</div>
    </div>
    <div class="proj-swipe" id="projSwipe">
      <section class="proj-page" aria-label="Detalles técnicos">
        <div class="glass-panel" style="padding:6px 18px">
          ${canEdit ? `<button class="spec-project spec-name-btn" data-act="inlineEdit" data-field="name" data-type="text" data-label="Nombre del proyecto" data-kid="${key}" data-value="${esc(proj.name)}" aria-label="Editar nombre del proyecto"><span class="ie-val">${esc(proj.name)}</span></button>` : `<div class="spec-project">${esc(proj.name)}</div>`}
          ${client ? `<button class="spec-row spec-link" data-act="contact" data-id="${client.id}" aria-label="Ir al contacto ${esc(client.name)}">
            <span>Cliente</span>
            <strong class="spec-client"><span class="client-ico" aria-hidden="true">${contactGlyph()}</span><span class="spec-client-name">${esc(client.name)}</span>${icon('chevronRight', 'xs')}</strong>
          </button>` : ''}
          ${(() => {
            const addr = proj.address || '';
            const mapsBtn = addr ? `<span class="gmap-badge spec-maps-btn" data-act="openMaps" data-q="${esc(addr)}" role="button" aria-label="Abrir dirección en Google Maps">${iconTint('location', 'currentColor', 11)}</span>` : '';
            return canEdit
              ? `<button class="spec-row spec-link" data-act="inlineEdit" data-field="address" data-type="text" data-label="Dirección" data-kid="${key}" data-value="${esc(addr)}" aria-label="Editar dirección: ${esc(addr || 'Sin dirección')}"><span>Dirección</span><strong class="spec-addr"><span class="ie-val">${esc(addr || 'Sin dirección')}</span>${mapsBtn}</strong></button>`
              : `<div class="spec-row"><span>Dirección</span><strong class="spec-addr">${esc(addr || 'Sin dirección')}${mapsBtn}</strong></div>`;
          })()}
          ${ieRow('fechaVisita', 'Fecha de visita', proj.fechaVisita || '', proj.fechaVisita ? fmtDateCL(proj.fechaVisita) : '—', 'date')}
          ${ieRow('fechaInstalacion', 'Fecha de instalación', proj.fechaInstalacion || '', proj.fechaInstalacion ? fmtDateCL(proj.fechaInstalacion) : '—', 'date')}
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Documentos</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          <button class="doc-row" data-act="ficha" data-kid="${key}" data-id="${key}">
            <span class="doc-tile">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Ficha técnica</span><span class="doc-sub">${hasFicha ? 'PDF · Planos y medidas' : 'Sin ficha · Añadir'}</span></span>
            ${icon('chevronRight', 'sm')}
          </button>
          <button class="doc-row" data-act="design3d" data-kid="${key}" data-id="${key}">
            <span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Diseño 3D</span><span class="doc-sub">${designs.length ? `${designs.length} archivo(s) · Renders` : 'Sin archivos · Subir'}</span></span>
            ${icon('chevronRight', 'sm')}
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Fotos terminadas</div>
        <div class="photo-strip">
          <button class="photo-tile photo-add" data-act="uploadPhotos" aria-label="Subir fotos terminadas">${icon('plus')}</button>
          ${photos.map((ph, i) => `<span class="photo-item"><button class="photo-open" data-act="openPhoto" data-idx="${i}" data-kid="${key}" aria-label="Ver foto ${i + 1} a pantalla completa">${ph.url ? `<img src="${esc(ph.url)}" alt="Foto terminada ${i + 1}">` : icon('image')}</button><span class="photo-del" data-act="delPhotoAsk" data-id="${ph.id}" data-kid="${key}" role="button" aria-label="Eliminar foto">${icon('close', 'xs')}</span></span>`).join('')}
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
      ${showCommercial ? `<section class="proj-page" aria-label="Comercial">
        <div class="glass-panel commercial-panel" style="padding:16px 18px">
          <div class="money-label">Total cotizaciones aprobadas</div>
          <div class="money-big">${fmtMoney(proj.approvedTotal)}</div>
          <div class="saldo-row"><span>Neto aprobado</span><strong>${fmtMoney(proj.approvedNeto)}</strong></div>
          ${rowSpec('IVA 19 %', fmtMoney(proj.approvedIva))}
          ${rowSpec('Total bruto', fmtMoney(proj.approvedTotal))}
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Cotizaciones</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${quotes.length ? quotes.map((q) => { const m = quoteStateMeta(q.estado); return `<button class="doc-row" data-act="editQuote" data-kid="${key}" data-qid="${q.id}">
            <span class="doc-tile">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(q.numero || 'Cotización')} · ${esc(q.concepto)}</span><span class="doc-sub">Neto ${fmtMoney(q.neto)} · IVA ${fmtMoney(q.iva)} · Total ${fmtMoney(q.total)}${q.fecha ? ' · ' + esc(fmtDateShort(q.fecha)) : ''}</span></span>
            <span class="pill gp-pill ${m.cls}">${m.label}</span>
            ${q.storagePath ? `<span class="icon-btn sm" data-act="openQuotePdf" data-id="${q.id}" role="button" aria-label="Abrir PDF de la cotización">${icon('download', 'sm')}</span>` : ''}
          </button>`; }).join('') : '<div class="doc-row" style="cursor:default"><span class="gp-main"><span class="doc-name">Sin cotizaciones</span><span class="doc-sub">Añade la primera cotización del proyecto</span></span></div>'}
          <button class="doc-row" data-act="addQuote" data-kid="${key}">
            <span class="doc-tile">${iconTint('plus', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Añadir cotización</span><span class="doc-sub">PDF externo · neto + IVA 19 %</span></span>
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Contratos</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${contracts.length ? contracts.map((ct) => `<div class="doc-row">
            ${ct.url ? `<a class="file-main" href="${esc(ct.url)}" target="_blank" rel="noopener"><span class="doc-tile">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(ct.title)}</span><span class="doc-sub">${esc(ct.filename)}${ct.signedDate ? ' · ' + esc(fmtDateCL(ct.signedDate)) : ''}</span></span></a>` : `<button class="file-main" data-act="openContract" data-id="${ct.id}"><span class="doc-tile">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(ct.title)}</span><span class="doc-sub">${esc(ct.filename)}</span></span></button>`}
            <span class="icon-btn sm" data-act="delContractAsk" data-id="${ct.id}" data-kid="${key}" role="button" aria-label="Eliminar contrato">${icon('trash', 'sm')}</span>
          </div>`).join('') : '<div class="doc-row" style="cursor:default"><span class="gp-main"><span class="doc-name">Sin contratos</span><span class="doc-sub">Sube el PDF firmado externo</span></span></div>'}
          <button class="doc-row" data-act="uploadContract">
            <span class="doc-tile">${iconTint('upload', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Subir contrato firmado</span><span class="doc-sub">PDF externo · se guarda en el proyecto</span></span>
          </button>
          <input type="file" id="contractInput" accept="application/pdf,.pdf" hidden>
        </div>
      </section>` : ''}
    </div>
    ${lightboxHTML()}
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- ficha técnica ---------- */
function screenFicha(r) {
  const proj = findProject(r.kid, r.id);
  if (!proj) return `<div class="screen anim-in" data-screen="ficha">${dockHTML('projects')}</div>`;
  const client = contactOfProject(proj) || CONTACTS[0];
  const hasFicha = !!((proj.surface && proj.surface !== '—') || (proj.melaminas && proj.melaminas.length) || proj.materialCubierta);
  const row = (label, value) => `<div class="ficha-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
  return `<div class="screen anim-in" data-screen="ficha">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Ficha técnica</div>
      <button class="icon-btn" data-act="editFicha" data-kid="${proj.id}" aria-label="${hasFicha ? 'Editar ficha técnica' : 'Añadir ficha técnica'}">${icon('edit')}</button>
      <button class="icon-btn" data-act="printDoc" aria-label="Descargar PDF">${icon('download')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="ficha-doc printable">
        <div class="ficha-brand">QBO MODULAR</div>
        <h1 class="ficha-title">${esc(proj.name)}</h1>
        <div class="ficha-rows">
          ${row('Cliente', client ? client.name : '—')}
          <div class="ficha-row"><span>Dirección</span><strong class="spec-addr">${esc(proj.address || '—')}${proj.address ? ` <span class="gmap-badge spec-maps-btn" data-act="openMaps" data-q="${esc(proj.address)}" role="button" aria-label="Abrir dirección en Google Maps">${iconTint('location', 'currentColor', 11)}</span>` : ''}</strong></div>
          ${row('Tipo', proj.tipo || '—')}
          ${row('Superficie', proj.surface || '—')}
          ${row('Melaminas', proj.melaminas?.length ? proj.melaminas.join(', ') : '—')}
          ${row('Material cubierta', proj.materialCubierta || '—')}
          ${row('Fecha de visita', proj.fechaVisita ? fmtDateCL(proj.fechaVisita) : '—')}
          ${row('Fecha de instalación', proj.fechaInstalacion ? fmtDateCL(proj.fechaInstalacion) : '—')}
          ${row('Etapa actual', proj.stageName || '—')}
        </div>
        <div class="ficha-sec">Alcance</div>
        ${proj.scope ? `<p class="ficha-p">${esc(proj.scope)}</p>` : `<ul class="ficha-list">
          <li>Fabricación e instalación de mobiliario a medida.</li>
          <li>Materiales: ${esc(proj.materials || '—')}.</li>
          <li>Entrega e instalación en sitio${proj.fechaInstalacion ? ', fecha de instalación ' + esc(fmtDateCL(proj.fechaInstalacion)) : ''}.</li>
        </ul>`}
      </div>
      ${hasFicha ? '' : `<button class="btn-primary" style="margin-top:14px" data-act="editFicha" data-kid="${proj.id}">Añadir ficha técnica</button>`}
      <button class="btn-primary" style="margin-top:${hasFicha ? 14 : 10}px" data-act="printDoc">Descargar PDF</button>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- diseño 3D ---------- */
function screenDesign3D(r) {
  const proj = findProject(r.kid, r.id);
  if (!proj) return `<div class="screen anim-in" data-screen="design3d">${dockHTML('projects')}</div>`;
  const files = DESIGNS_BY_PROJECT[proj.id] || [];
  return `<div class="screen anim-in" data-screen="design3d">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Diseño 3D</div>
      <button class="icon-btn" data-act="uploadDesign" aria-label="Subir archivo 3D">${icon('upload')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="gp-sec" style="text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Archivos del proyecto</div>
      ${files.length ? `<div class="glass-panel" style="padding:4px 16px;margin-top:10px">${files.map((f) => `<div class="doc-row">
        ${f.url ? `<a class="file-main" href="${esc(f.url)}" target="_blank" rel="noopener" download="${esc(f.filename)}"><span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(f.filename)}</span><span class="doc-sub">Toca para descargar</span></span></a>` : `<button class="file-main" data-act="openDesign" data-id="${f.id}"><span class="doc-tile">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(f.filename)}</span><span class="doc-sub">Toca para abrir</span></span></button>`}
        <span class="icon-btn sm" data-act="delDesignAsk" data-id="${f.id}" data-kid="${proj.id}" role="button" aria-label="Eliminar archivo">${icon('trash', 'sm')}</span>
      </div>`).join('')}</div>` : `<button class="doc-zone" data-act="uploadDesign" style="margin-top:10px">
        ${iconTint('upload', 'currentColor', 20)}
        <span>Subir archivo 3D</span><small>.skp · .glb · .zip · .pdf</small>
      </button>`}
      <input type="file" id="designInput" accept=".skp,.glb,.gltf,.zip,.pdf,.dae,.obj" multiple hidden>
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- tarea ---------- */
function screenTask(r) {
  const t = TASKS.find((x) => x.id === (r.id || state.taskId)) || null;
  if (!t) return `<div class="screen anim-in" data-screen="task"><div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin tarea<span>Vuelve a Inicio</span></div></div>${dockHTML('home')}</div>`;
  const proj = t.projectId ? findProject(t.projectId) : null;
  const assignee = t.assigneeId ? teamUser(t.assigneeId) : null;
  const done = t.status === 'completada';
  return `<div class="screen anim-in" data-screen="task">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis small bold muted">${esc(proj ? proj.name : 'Tarea')}</div>
      <button class="icon-btn" data-act="editTask" data-id="${t.id}" aria-label="Editar tarea">${icon('edit')}</button>
      <button class="icon-btn" data-act="deleteTaskAsk" data-id="${t.id}" aria-label="Eliminar tarea">${icon('trash')}</button>
    </div>
    <div class="scroll" style="padding-bottom:124px">
      <div class="task-head">
        <div class="row between">
          ${statusPill(t.status)}
          <div class="row" style="gap:6px">${assignee ? teamAvatar(t.assigneeId, 'sm') : ''}</div>
        </div>
        <div class="task-title">${esc(t.name)}</div>
      </div>
      <div class="field-row"><span class="field-ico">${icon('person')}</span><span class="field-label">Responsable</span>
        <span class="field-value">${assignee ? `${teamAvatar(t.assigneeId, 'xs')}<span class="muted small">${esc(assignee.name)}</span>` : '<span class="muted small">Sin asignar</span>'}</span></div>
      <div class="field-row"><span class="field-ico">${icon('calendar')}</span><span class="field-label">Vencimiento</span>
        <span class="field-value ${t.dueCls || ''}" style="${t.dueCls ? 'color:var(--red)' : ''}">${t.dueISO ? esc(fmtDateCL(t.dueISO)) : 'Sin fecha'}</span></div>
      <div class="field-row"><span class="field-ico">${icon('flag')}</span><span class="field-label">Prioridad</span>
        <span class="field-value">${PRIO[t.priority]?.label || t.priority}</span></div>
      <div class="field-row"><span class="field-ico">${icon('folder')}</span><span class="field-label">Proyecto</span>
        ${proj ? `<button class="field-value" data-act="project" data-id="${proj.id}" style="background:none;border:0;color:var(--purple);font-weight:650">${esc(proj.name)}</button>` : '<span class="field-value muted">Sin proyecto</span>'}</div>
      <div class="field-row"><span class="field-ico">${icon('checkCircle')}</span><span class="field-label">Estado</span>
        <span class="field-value">${statusLabel(t.status)}</span></div>

      <div class="divider" style="margin:14px 16px"></div>
      <div class="pad"><div class="eyebrow" style="margin-bottom:6px">Descripción</div></div>
      <div class="desc">${t.description ? String(t.description).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '<p class="muted">Sin descripción</p>'}</div>

      <div class="pad" style="padding-top:18px">
        <button class="btn-primary" data-act="toggleTaskStatus" data-id="${t.id}">${done ? 'Marcar pendiente' : 'Marcar completada'}</button>
      </div>
      <div style="height:10px"></div>
    </div>
    ${dockHTML('home')}
  </div>`;
}

/* ---------- notificaciones archivadas ---------- */
function screenArchive() {
  const archived = NOTIFICATIONS.filter((n) => n.read);
  return `<div class="screen anim-in" data-screen="archive">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Archivadas</div>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      ${archived.length ? `<div class="glass-panel" style="padding:4px 16px">
        ${archived.map((c) => `<div class="doc-row" style="cursor:default">
          <span class="doc-tile" style="color:${c.color}">${iconTint(c.glyph, 'currentColor', 18)}</span>
          <span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(c.message)} · ${esc(c.meta)}</span></span>
          <button class="icon-btn sm" data-act="restoreNotif" data-id="${c.id}" aria-label="Marcar como no leída">${icon('undo', 'sm')}</button>
        </div>`).join('')}
      </div>` : '<div class="gp-empty">Sin archivadas<span>Desliza una notificación hacia arriba o abajo para archivarla</span></div>'}
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- ajustes ---------- */
function screenSettings() {
  const prof = meProfile();
  const readCount = NOTIFICATIONS.filter((n) => n.read).length;
  return `<div class="screen anim-in" data-screen="settings">
    <div class="topbar"><div class="title-md grow">Ajustes</div>
    </div>
    <div class="scroll safe-nav">
      <div class="profile-card">
        ${avatarTxt(initialsOf(prof.name), TEAM_COLORS[prof.role] || '#7B68EE')}
        <div class="grow"><div class="title-sm">${esc(prof.name)}</div><div class="small muted">${esc(prof.email)} · ${esc(ROLE_LABEL[prof.role] || prof.role || '')}</div></div>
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
        ${readCount ? `<span class="s-val">${readCount}</span>` : ''}
        ${icon('chevronRight', 'sm')}
      </div>
      ${can('stages.edit') ? `<div class="set-row" data-act="openStages"><span class="s-ico">${icon('layers')}</span><span class="s-label">Editor de etapas</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${can('team.admin') ? `<div class="set-row" data-act="openTeam"><span class="s-ico">${icon('person')}</span><span class="s-label">Equipo</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${deferredPrompt ? `<div class="set-row" data-act="install"><span class="s-ico">${icon('download')}</span><span class="s-label">Instalar webapp</span><span class="s-val">Añadir a inicio</span></div>` : ''}
      <div class="set-row" data-act="logout"><span class="s-ico" style="color:var(--red)">${icon('logout')}</span><span class="s-label" style="color:var(--red)">Cerrar sesión</span></div>
      <div style="height:24px"></div>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- equipo (solo admin) ---------- */
function screenTeam() {
  if (!can('team.admin')) {
    return `<div class="screen anim-in" data-screen="team">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Equipo</div></div>
      <div class="scroll" style="padding:14px 16px 124px"><div class="gp-empty">Solo administradores<span>Esta sección es exclusiva del rol admin</span></div></div>
      ${dockHTML('settings')}
    </div>`;
  }
  return `<div class="screen anim-in" data-screen="team">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Equipo</div>
      <button class="icon-btn" data-act="addUser" aria-label="Nuevo usuario">${icon('personAdd')}</button>
    </div>
    <div class="scroll" style="padding:14px 16px 124px">
      <div class="glass-panel action-panel">
        <div class="gp-rows">
          ${TEAM.map((u) => `<div class="gp-row" style="cursor:default">
            ${avatarTxt(initialsOf(u.name), TEAM_COLORS[u.role] || '#7B68EE')}
            <span class="gp-main"><span class="gp-name">${esc(u.name)}</span><span class="gp-sub">${esc(u.username)} · ${esc(ROLE_LABEL[u.role] || u.role)}</span></span>
            <span class="pill gp-pill ${u.active ? 'done' : 'overdue'}">${u.active ? 'Activo' : 'Inactivo'}</span>
            <button class="icon-btn sm" data-act="editUser" data-id="${u.id}" aria-label="Editar usuario">${icon('edit', 'sm')}</button>
            <button class="chip" data-act="toggleUser" data-id="${u.id}">${u.active ? 'Desactivar' : 'Activar'}</button>
          </div>`).join('')}
        </div>
        <div class="gp-foot"><span>${TEAM.length} usuarios · ${esc(WORKSPACE.name)}</span></div>
      </div>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- login ---------- */
function screenLogin() {
  return `<div class="screen anim-in">
    <div class="scroll" style="display:flex;flex-direction:column;justify-content:center;padding:0 24px 40px">
      <div style="font-size:36px;line-height:1.05;font-weight:800;letter-spacing:-.02em;color:var(--text)">Qbo <span style="color:var(--purple)">Modular</span></div>
      <div class="small muted" style="margin-top:6px">CRM de proyectos de mobiliario a medida · Chile</div>
      <div class="title-lg" style="margin:34px 0 4px">Bienvenido de nuevo</div>
      <div class="small muted">Inicia sesión con tu usuario del equipo.</div>
      <div style="height:22px"></div>
      <input class="text-input" id="loginUser" placeholder="Usuario" autocomplete="username" autocapitalize="none">
      <div style="height:10px"></div>
      <input class="text-input" id="loginPass" type="password" placeholder="Contraseña" autocomplete="current-password">
      ${state.loginError ? `<div class="small" style="color:var(--red);margin-top:12px" role="alert">${esc(state.loginError)}</div>` : ''}
      <div style="height:16px"></div>
      <button class="btn-primary" data-act="doLogin" ${state.loginBusy ? 'disabled' : ''}>${state.loginBusy ? 'Ingresando…' : 'Continuar'}</button>
      <div class="tiny dim" style="text-align:center;margin-top:24px">Equipo interno · máx. 3 usuarios</div>
    </div>
  </div>`;
}

function screenLoading() {
  return `<div class="screen anim-in"><div class="scroll" style="display:flex;flex-direction:column;justify-content:center;padding:0 24px 40px"><div class="gp-empty">Cargando Qbo Modular<span>Un momento…</span></div></div></div>`;
}

function projPopHTML() {
  if (!state.projPop) return '';
  const t = TASKS.find((x) => x.id === state.projPop);
  const proj = t && t.projectId ? findProject(t.projectId) : null;
  if (!t || !proj) return '';
  const client = contactOfProject(proj);
  return `<div class="proj-pop" id="projPop" role="dialog" aria-label="Proyecto de la tarea">
    <div class="cite-card-head">
      <span class="cite-tile" style="color:${esc(proj.color)}">${iconTint('folder', 'currentColor', 16)}</span>
      <div class="cite-card-titles"><div class="cite-title">${esc(proj.name)}</div><div class="cite-meta">${esc(client ? client.name : '')} · ${esc(proj.stageName)}</div></div>
      <button class="icon-btn sm" data-act="closeProjPop" aria-label="Cerrar">${icon('close', 'sm')}</button>
    </div>
    <button class="btn-primary" style="margin-top:10px" data-act="projectFromPop" data-id="${proj.id}">Abrir proyecto</button>
  </div>`;
}

/* ---------- hojas inferiores (formularios) ---------- */
function openDelete(kind, payload) {
  state.deleteTarget = { kind, ...payload };
  state.sheetPick = null;
  state.sheet = 'confirm-delete';
  render();
}
function sheetHTML() {
  if (!state.sheet) return '';
  let title = '';
  let body = '';
  const draft = state.createDraft || {};
  const dv = (id, fallback = '') => esc(draft[id] !== undefined ? draft[id] : (fallback ?? ''));
  const fld = (ic, color, label, inner, area = false) => `<label class="field-row${area ? ' field-area' : ''}">
      <span class="field-ico" style="--fc:${color}">${icon(ic)}</span>
      <span class="field-main"><span class="field-label">${label}</span>${inner}</span>
    </label>`;
  const txt = (id, value, ph, type = 'text', extra = '') => `<input id="${id}" type="${type}" value="${esc(value ?? '')}" placeholder="${ph}" ${extra}>`;
  const sel = (id, options, current) => `<select id="${id}" class="field-select" aria-label="${id}">${options.map((o) => `<option value="${esc(o.value)}"${String(o.value) === String(current ?? '') ? ' selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`;

  if (state.sheetPick === 'contact') {
    title = 'Seleccionar contacto';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${CONTACTS.map((c) => `<button class="pick-row${state.createContactId === c.id ? ' selected' : ''}" data-act="pickContact" data-id="${c.id}">
          <span class="pick-av" style="background:${c.color}">${esc(c.initials)}</span>
          <span class="pick-main"><span class="pick-name">${esc(c.name)}</span><span class="pick-sub">${esc(c.phone || c.company || 'Cliente')}</span></span>
          ${state.createContactId === c.id ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`).join('')}
      </div>
    </div>`;
  } else if (state.sheetPick === 'project') {
    title = 'Seleccionar proyecto';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${PROJECTS.map((pp) => {
          const client = contactOfProject(pp);
          return `<button class="pick-row${state.createProjectKid === pp.id ? ' selected' : ''}" data-act="pickProject" data-id="${pp.id}">
          <span class="pick-tile">${icon('folder')}</span>
          <span class="pick-main"><span class="pick-name">${esc(pp.name)}</span><span class="pick-sub">${esc(client ? client.name : '')} · ${esc(pp.stageName)}</span></span>
          ${state.createProjectKid === pp.id ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`;
        }).join('')}
      </div>
    </div>`;
  } else if (state.sheetPick === 'assignee') {
    title = 'Seleccionar responsable';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        <button class="pick-row${!state.createAssigneeId ? ' selected' : ''}" data-act="pickAssignee" data-id="">
          <span class="pick-av" style="background:#9AA1AC">?</span>
          <span class="pick-main"><span class="pick-name">Sin asignar</span><span class="pick-sub">Cualquiera del equipo</span></span>
          ${!state.createAssigneeId ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>
        ${TEAM.filter((u) => u.active).map((u) => `<button class="pick-row${state.createAssigneeId === u.id ? ' selected' : ''}" data-act="pickAssignee" data-id="${u.id}">
          <span class="pick-av" style="background:${TEAM_COLORS[u.role] || '#7B68EE'}">${esc(initialsOf(u.name))}</span>
          <span class="pick-main"><span class="pick-name">${esc(u.name)}</span><span class="pick-sub">${esc(u.username)} · ${esc(ROLE_LABEL[u.role] || u.role)}</span></span>
          ${state.createAssigneeId === u.id ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`).join('')}
      </div>
    </div>`;
  } else if (state.sheet === 'contact-form') {
    const c = state.contactTarget ? findContact(state.contactTarget) : null;
    title = c ? 'Editar contacto' : 'Nuevo contacto';
    body = `<div class="create-form">
      ${fld('person', '#0091FF', 'Nombre', txt('ncName', dv('ncName', c?.firstName || splitName(c?.name).first), 'Nombre'))}
      ${fld('person', '#0091FF', 'Apellido', txt('ncSurname', dv('ncSurname', c?.surname || splitName(c?.name).last), 'Apellido'))}
      ${fld('doc', '#7B68EE', 'RUT', txt('ncRut', dv('ncRut', c?.rut || ''), '12.345.678-5'))}
      ${fld('phone', '#00B871', 'Teléfono', txt('ncPhone', dv('ncPhone', c?.phone || ''), '+56 9 1234 5678', 'tel', 'inputmode="tel"'))}
      ${fld('mail', '#0091FF', 'Correo', txt('ncEmail', dv('ncEmail', c?.email || ''), 'correo@ejemplo.cl', 'email', 'autocomplete="email"'))}
      ${fld('folder', '#F76808', 'Empresa', txt('ncCompany', dv('ncCompany', c?.company || ''), 'Empresa (opcional)'))}
      ${fld('pin', '#00B871', 'Dirección', txt('ncAddress', dv('ncAddress', c?.address || ''), 'Calle y número'))}
      ${fld('pin', '#00B871', 'Ciudad', txt('ncCity', dv('ncCity', c?.city || ''), 'Ciudad'))}
      ${fld('doc', '#7B68EE', 'Notas', `<textarea id="ncNotes" rows="2" placeholder="Notas del contacto">${esc(draft.ncNotes !== undefined ? draft.ncNotes : (c?.notes || ''))}</textarea>`, true)}
      <button class="btn-primary" data-act="saveContact">${c ? 'Guardar contacto' : 'Guardar contacto'}</button>
      ${c && can('contacts.delete') ? `<button class="sheet-row danger" data-act="deleteContactAsk" data-id="${c.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar contacto</span></button>` : ''}
    </div>`;
  } else if (state.sheet === 'project-form') {
    const p = state.projectTarget ? findProject(state.projectTarget) : null;
    const defClient = state.createContactId || state.newProjectClient || (route().screen === 'contact' ? route().id : route().screen === 'project' ? (findProject(route().kid, route().id)?.clientId) : (CONTACTS[0]?.id));
    const selClient = findContact(defClient);
    title = p ? 'Editar proyecto' : 'Nuevo proyecto';
    body = `<div class="create-form">
      ${fld('folder', '#F76808', 'Nombre del proyecto', txt('npName', dv('npName', p?.name || ''), 'Ej. Residencia Lomas — Cocina'))}
      ${fld('pin', '#00B871', 'Dirección', txt('npAddress', dv('npAddress', p?.address || ''), 'Calle y número, ciudad'))}
      <button class="field-row field-btn" data-act="openPick:contact" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Contacto asociado</span>
        <span class="field-val">${selClient ? esc(selClient.name) : 'Seleccionar contacto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      ${fld('flag', '#E5484D', 'Prioridad', sel('npPriority', PRIORITIES.map((x) => ({ value: x, label: PRIO[x].label })), draft.npPriority !== undefined ? draft.npPriority : (p?.priority || 'media')))}
      <button class="btn-primary" data-act="saveProject">${p ? 'Guardar proyecto' : 'Guardar proyecto'}</button>
      ${p && can('projects.delete') ? `<button class="sheet-row danger" data-act="deleteProjectAsk" data-id="${p.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar proyecto</span></button>` : ''}
    </div>`;
  } else if (state.sheet === 'task-form') {
    const t = state.taskTarget ? TASKS.find((x) => x.id === state.taskTarget) : null;
    const routeProj = route().screen === 'project' ? findProject(route().kid, route().id) : null;
    const selKid = state.createProjectKid || t?.projectId || (routeProj ? routeProj.id : (PROJECTS[0]?.id || ''));
    const selProj = PROJECTS.find((pp) => pp.id === selKid);
    const selAssignee = state.createAssigneeId !== undefined ? state.createAssigneeId : (t?.assigneeId || '');
    const selUser = selAssignee ? teamUser(selAssignee) : null;
    title = t ? 'Editar tarea' : 'Nueva tarea';
    body = `<div class="create-form">
      ${fld('checklist', '#7B68EE', 'Nombre de la tarea', txt('ntName', dv('ntName', t?.name || ''), 'Ej. Confirmar medidas en sitio'))}
      <button class="field-row field-btn" data-act="openPick:project" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#F76808">${icon('folder')}</span>
        <span class="field-main"><span class="field-label">Proyecto asociado (opcional)</span>
        <span class="field-val">${selProj ? esc(selProj.name) : 'Sin proyecto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      <button class="field-row field-btn" data-act="openPick:assignee" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Responsable</span>
        <span class="field-val">${selUser ? esc(selUser.name) : 'Sin asignar'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      ${fld('flag', '#E5484D', 'Prioridad', sel('ntPriority', PRIORITIES.map((x) => ({ value: x, label: PRIO[x].label })), draft.ntPriority !== undefined ? draft.ntPriority : (t?.priority || 'media')))}
      ${fld('calendar', '#E5484D', 'Fecha de vencimiento', txt('ntDue', dv('ntDue', t?.dueISO || ''), '', 'date'))}
      ${t ? fld('checkCircle', '#00B871', 'Estado', sel('ntStatus', STATUSES.map((s) => ({ value: s.id, label: statusLabel(s.id) })), draft.ntStatus !== undefined ? draft.ntStatus : t.status)) : ''}
      ${fld('doc', '#7B68EE', 'Descripción', `<textarea id="ntDesc" rows="3" placeholder="Describe la tarea…">${esc(draft.ntDesc !== undefined ? draft.ntDesc : (t?.description || ''))}</textarea>`, true)}
      <button class="btn-primary" data-act="saveTask">${t ? 'Guardar tarea' : 'Guardar tarea'}</button>
      ${t ? `<button class="sheet-row danger" data-act="deleteTaskAsk" data-id="${t.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar tarea</span></button>` : ''}
    </div>`;
  } else if (state.sheet === 'edit-ficha') {
    const fp = findProject(state.fichaKid || route().kid) || PROJECTS[0];
    if (!fp) { title = 'Ficha técnica'; body = '<div class="pad"><p class="small muted">Sin proyecto seleccionado.</p></div>'; }
    else {
      title = 'Ficha técnica';
      body = `<div class="create-form">
        ${fld('folder', '#7B68EE', 'Tipo', txt('efTipo', dv('efTipo', fp.tipo || ''), 'Ej. Cocina, clóset, oficina'))}
        ${fld('layers', '#00B871', 'Superficie', txt('efSurface', dv('efSurface', fp.surface || ''), 'Ej. 31 m²'))}
        ${fld('list', '#F76808', 'Melaminas (separadas por coma)', txt('efMelaminas', dv('efMelaminas', (fp.melaminas || []).join(', ')), 'Ej. Roble ahumado, Blanco'))}
        ${fld('box', '#0091FF', 'Material cubierta', txt('efCubierta', dv('efCubierta', fp.materialCubierta || ''), 'Ej. Cuarzo'))}
        ${fld('pin', '#00B871', 'Dirección', txt('efAddress', dv('efAddress', fp.address || ''), 'Calle y número, ciudad'))}
        ${fld('calendar', '#0091FF', 'Fecha de visita', txt('efVisita', dv('efVisita', fp.fechaVisita || ''), '', 'date'))}
        ${fld('calendar', '#E5484D', 'Fecha de instalación', txt('efInstalacion', dv('efInstalacion', fp.fechaInstalacion || ''), '', 'date'))}
        ${fld('doc', '#7B68EE', 'Alcance', `<textarea id="efScope" rows="3" placeholder="Describe brevemente el alcance de la ficha técnica">${esc(draft.efScope !== undefined ? draft.efScope : (fp.scope || ''))}</textarea>`, true)}
        <button class="btn-primary" data-act="saveFicha">Guardar ficha técnica</button>
      </div>`;
    }
  } else if (state.sheet === 'edit-quote') {
    const qt = state.quoteTarget || {};
    const existing = qt.qid ? (QUOTES_BY_PROJECT[qt.kid] || []).find((q) => q.id === qt.qid) : null;
    const netoVal = draft.eqNeto !== undefined ? draft.eqNeto : (existing ? existing.neto : '');
    const netoNum = parseInt(String(netoVal).replace(/[^0-9]/g, ''), 10) || 0;
    title = existing ? 'Editar cotización' : 'Nueva cotización';
    body = `<div class="create-form">
      ${fld('doc', '#0091FF', 'Número', txt('eqNumero', dv('eqNumero', existing?.numero || ''), 'Ej. COT-2026-001'))}
      ${fld('doc', '#0091FF', 'Concepto', txt('eqConcepto', dv('eqConcepto', existing?.concepto || ''), 'Ej. Cocina integral'))}
      ${fld('wallet', '#00B871', 'Monto neto (CLP)', txt('eqNeto', netoVal, '0', 'number', 'inputmode="numeric" min="0" step="1"'))}
      <div class="small muted" id="eqCalc" style="padding:2px 4px 6px">IVA 19 %: ${fmtMoney(calcIVA(netoNum))} · Total: ${fmtMoney(netoNum + calcIVA(netoNum))}</div>
      ${fld('check', '#F76808', 'Estado', sel('eqEstado', QUOTE_STATES.map((s) => ({ value: s.id, label: s.label })), draft.eqEstado !== undefined ? draft.eqEstado : (existing?.estado || 'borrador')))}
      ${fld('upload', '#7B68EE', existing?.filename ? `PDF actual: ${existing.filename} (sube otro para reemplazar)` : 'PDF de la cotización (opcional)', `<input id="eqFile" type="file" accept="application/pdf,.pdf">`)}
      <button class="btn-primary" data-act="saveQuoteEdit">${existing ? 'Guardar cotización' : 'Añadir cotización'}</button>
      ${existing ? `<button class="sheet-row danger" data-act="deleteQuoteAsk" data-id="${existing.id}" data-kid="${qt.kid}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar cotización</span></button>` : ''}
    </div>`;
  } else if (state.sheet === 'project-stage') {
    title = 'Etapa del proyecto';
    const pp = findProject(state.stageKid || route().kid);
    body = `<div class="create-form">
      <div class="stage-list">
        ${STAGES.map((s) => {
          const selected = pp && String(pp.stageId) === s.id;
          return `<button class="stage-row stage-pick${selected ? ' selected' : ''}" data-act="setProjectStage" data-id="${esc(s.id)}" data-kid="${pp ? pp.id : ''}">
          <span class="stage-color" style="--sc:${esc(s.color)}" aria-hidden="true"></span>
          <span class="stage-pick-name">${esc(s.name)}</span>
          ${selected ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`;
        }).join('')}
      </div>
    </div>`;
  } else if (state.sheet === 'user-form') {
    const u = state.userTarget ? TEAM.find((x) => x.id === state.userTarget) : null;
    title = u ? 'Editar usuario' : 'Nuevo usuario';
    body = `<div class="create-form">
      ${fld('person', '#0091FF', 'Nombre', txt('nuName', dv('nuName', u?.name || ''), 'Nombre del usuario'))}
      ${fld('person', '#7B68EE', 'Usuario', txt('nuUsername', dv('nuUsername', u?.username || ''), 'usuario', 'text', 'autocomplete="username" autocapitalize="none"'))}
      ${fld('lock', '#E5484D', u ? 'Contraseña (vacío = mantener)' : 'Contraseña', txt('nuPassword', '', u ? 'Dejar en blanco para mantener' : 'Contraseña inicial', 'password', 'autocomplete="new-password"'))}
      ${fld('flag', '#F76808', 'Rol', sel('nuRole', Object.entries(ROLE_LABEL).map(([v, l]) => ({ value: v, label: l })), draft.nuRole !== undefined ? draft.nuRole : (u?.role || 'ventas')))}
      <button class="btn-primary" data-act="saveUser">${u ? 'Guardar usuario' : 'Crear usuario'}</button>
    </div>`;
  } else if (state.sheet === 'confirm-field') {
    const fe = state.fieldEdit || {};
    title = 'Confirmar cambio';
    body = `<div style="padding:0 16px 8px">
      <div class="del-sub">${esc(fe.label || 'Campo')}:</div>
      <div class="del-name">${esc(displayFieldValue(fe.field, fe.oldVal))} → ${esc(displayFieldValue(fe.field, fe.newVal))}</div>
      <div class="del-actions">
        <button class="del-cancel" data-act="cancelFieldSave">Cancelar</button>
        <button class="btn-primary" data-act="confirmFieldSave">Guardar</button>
      </div>
    </div>`;
  } else if (state.sheet === 'confirm-delete') {
    const t = state.deleteTarget || {};
    const titles = { contact: 'Borrar contacto', project: 'Borrar proyecto', quote: 'Borrar cotización', contract: 'Borrar contrato', design: 'Borrar archivo 3D', photo: 'Borrar foto', stage: 'Borrar etapa', task: 'Borrar tarea' };
    title = titles[t.kind] || 'Confirmar eliminación';
    body = `<div style="padding:0 16px 8px">
      <div class="del-name">${esc(t.name || '')}</div>
      <div class="del-sub">Esta acción no se puede deshacer.</div>
      <div class="del-actions">
        <button class="del-cancel" data-act="cancelDelete">Cancelar</button>
        <button class="btn-primary del-confirm" data-act="confirmDelete">Borrar</button>
      </div>
    </div>`;
  }
  return `<div class="overlay show" data-act="closeSheet"></div>
    <div class="sheet show">
      <div class="handle"></div>
      <div class="sheet-title">${title}</div>
      <div class="sheet-body" id="sheetBody">${body}</div>
    </div>`;
}
function splitName(full) {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first: '', last: '' };
  if (parts.length === 1 && CONTACTS.some((c) => c.name === full)) {
    const c = CONTACTS.find((x) => x.name === full);
    return { first: c.firstName || parts[0], last: c.surname || '' };
  }
  return { first: parts[0], last: parts.slice(1).join(' ') };
}
function captureDraft() {
  const body = $('#sheetBody');
  if (!body) return;
  body.querySelectorAll('input[id], select[id], textarea[id]').forEach((el) => {
    if (el.type === 'file') return;
    state.createDraft[el.id] = el.value;
  });
}

/* ---------- render ---------- */
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast show';
  el.textContent = msg;
  el.style.bottom = `${104 + document.querySelectorAll('.toast.show').length * 46}px`;
  app.appendChild(el);
  setTimeout(() => el.classList.remove('show'), 1900);
  setTimeout(() => el.remove(), 2300);
}
function toastErr(msg) {
  const el = document.createElement('div');
  el.className = 'toast show err';
  el.textContent = msg;
  el.style.bottom = `${104 + document.querySelectorAll('.toast.show').length * 46}px`;
  app.appendChild(el);
  setTimeout(() => el.classList.remove('show'), 3200);
  setTimeout(() => el.remove(), 3600);
}

function render() {
  if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  document.documentElement.dataset.theme = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#17171B' : '#FFFFFF');
  if (!state.session && route().screen !== 'login') state.stack = [{ screen: 'login' }];
  if (state.session && route().screen === 'login' && state.dbLoaded) state.stack = [{ screen: 'home' }];
  const r = route();
  let html = '';
  if (state.session && !state.dbLoaded && r.screen !== 'login') {
    html = screenLoading();
  } else {
    switch (r.screen) {
      case 'home': html = screenHome(); break;
      case 'projects': html = screenProjects(); break;
      case 'kanban': html = screenKanban(); break;
      case 'docs': html = screenDocs(); break;
      case 'contacts': html = screenContacts(); break;
      case 'contact': html = screenContact(r); break;
      case 'project': html = screenProject(r); break;
      case 'design3d': html = screenDesign3D(r); break;
      case 'ficha': html = screenFicha(r); break;
      case 'task': html = screenTask(r); break;
      case 'archive': html = screenArchive(); break;
      case 'stages': html = screenStages(); break;
      case 'team': html = screenTeam(); break;
      case 'settings': html = screenSettings(); break;
      case 'login': html = screenLogin(); break;
      default: html = screenHome();
    }
  }
  const prevScroll = app.querySelector('.scroll')?.scrollTop || 0;
  const anim = state.animNext !== false;
  state.animNext = false;
  app.classList.toggle('static', !anim);
  app.innerHTML = html + projPopHTML() + appsPanelHTML() + sheetHTML() + lightboxHTML();
  afterRender();
  if (!anim) {
    const sc = app.querySelector('.scroll');
    if (sc && prevScroll) sc.scrollTop = prevScroll;
  }
}

async function archiveNotification(id) {
  const n = NOTIFICATIONS.find((x) => x.id === id);
  if (!n) return;
  try {
    await sbUpdate('notifications', id, { read: true });
  } catch (e) {
    try { await loadNotificationsOnly(); } catch (err) { /* sin red */ }
    render();
    toastErr('No se pudo archivar la notificación');
    return;
  }
  n.read = true;
  render();
}

function refreshStageIdx() {
  STAGES.forEach((s, i) => { s.idx = i; });
  PROJECTS.forEach((p) => {
    const st = STAGES.find((s) => s.id === p.stageId);
    if (st) { p.stageName = st.name; p.stageColor = st.color; p.color = st.color; p.stageIdx = STAGES.indexOf(st); p.active = p.stageId !== 'entregado'; }
  });
}

function afterRender() {
  /* Hoja inferior: arrastrar el asa hacia abajo la cierra */
  const sheetEl = $('.sheet');
  const handle = $('.sheet .handle');
  if (sheetEl && handle) {
    let dy = 0, dragging = false;
    handle.addEventListener('pointerdown', (e) => {
      dragging = true; dy = 0;
      sheetEl.style.animation = 'none';
      sheetEl.style.transition = 'none';
      try { handle.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
    });
    handle.addEventListener('pointermove', (e) => { if (dragging) sheetEl.style.transform = `translateY(${Math.max(0, e.clientY - (handle._y0 ?? e.clientY))}px)`; });
    handle.addEventListener('pointerdown', (e) => { handle._y0 = e.clientY; });
    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      const d = e.clientY - (handle._y0 || e.clientY);
      if (d > 90) { state.sheet = null; state.sheetPick = null; render(); }
      else { sheetEl.style.transition = ''; sheetEl.style.transform = ''; sheetEl.style.animation = ''; }
    };
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
  }

  /* Buscadores expandibles (proyectos / contactos) */
  document.querySelectorAll('.xsearch').forEach(bindXSearch);
  const projInput = $('#projFilter');
  if (projInput) {
    projInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      let visibleAll = 0, visAct = 0, visHist = 0;
      document.querySelectorAll('#activeRows .gp-row').forEach((el) => {
        const hit = !q || (el.dataset.search || '').includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) {
          visibleAll++;
          if (el.dataset.kind === 'historicos') visHist++; else visAct++;
        }
      });
      document.querySelectorAll('#activeRows .proj-group').forEach((g) => {
        const any = [...g.querySelectorAll('.gp-row')].some((r) => r.style.display !== 'none');
        g.style.display = any ? '' : 'none';
      });
      const foot = $('#projCountL');
      if (foot) foot.textContent = `${visAct} actuales · ${visHist} históricos · ${WORKSPACE.name}`;
      const wrap = projInput.closest('.xsearch');
      if (wrap && wrap._setCount) wrap._setCount(visibleAll);
    });
  }
  const contactInput = $('#contactSearch');
  if (contactInput) {
    contactInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      let visibleAll = 0;
      document.querySelectorAll('#contactList .gp-row').forEach((el) => {
        const hit = !q || (el.dataset.search || '').includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) visibleAll++;
      });
      document.querySelectorAll('#contactList .contact-group').forEach((g) => {
        const any = [...g.querySelectorAll('.gp-row')].some((r) => r.style.display !== 'none');
        g.style.display = any ? '' : 'none';
      });
      const empty = $('#contactEmpty');
      if (empty) empty.hidden = visibleAll > 0;
      const foot = $('#contactCountL');
      if (foot) foot.textContent = `${visibleAll} contactos · ${WORKSPACE.name}`;
      const wrap = contactInput.closest('.xsearch');
      if (wrap && wrap._setCount) wrap._setCount(visibleAll);
    });
  }

  /* Carrusel de notificaciones: horizontal desliza, vertical archiva (PATCH read=true) */
  document.querySelectorAll('.cite-bigcard').forEach((card) => {
    const trackEl = card.closest('.cite-track');
    let startX = 0, startY = 0, dy = 0, dx = 0, drag = false, mode = null, touchActive = false, startScroll = 0;
    const resetCard = () => {
      card.style.transition = 'transform .28s cubic-bezier(.34,1.35,.4,1), opacity .2s ease';
      card.style.transform = '';
      card.style.opacity = '';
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
      goToSlide(Math.round(trackEl.scrollLeft / slideStep()));
    };
    const onMove = (x, y) => {
      dx = x - startX; dy = y - startY;
      if (!mode) {
        if (Math.abs(dy) > 18 && Math.abs(dy) > Math.abs(dx) * 1.2) mode = 'archive';
        else if (Math.abs(dx) > 18) mode = 'carousel';
      }
      if (mode === 'archive') {
        const rot = Math.max(-2.5, Math.min(2.5, dy * 0.015));
        card.style.transform = `translateY(${dy}px) rotate(${rot}deg)`;
        card.style.opacity = String(Math.max(0.15, 1 - Math.max(0, Math.abs(dy) - 24) / 190));
      } else if (mode === 'carousel' && trackEl) {
        trackEl.style.scrollSnapType = 'none';
        trackEl.scrollLeft = startScroll - dx;
      }
    };
    const finish = (x, y) => {
      if (!drag) return;
      drag = false;
      if (typeof x === 'number') onMove(x, y);
      if (mode === 'archive' && Math.abs(dy) > 60) {
        card.classList.add('_archived-flag');
        const nid = card.dataset.nid;
        card.style.transition = 'transform .26s ease, opacity .26s ease';
        card.style.transform = `translateY(${dy < 0 ? -135 : 135}%)`;
        card.style.opacity = '0';
        setTimeout(() => archiveNotification(nid), 200);
      } else if (mode === 'carousel') {
        card.classList.add('_archived-flag');
        snapTrack();
      } else {
        resetCard();
      }
      mode = null; dy = 0; dx = 0;
    };
    card.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startX = e.clientX; startY = e.clientY; dy = 0; dx = 0; mode = null; drag = true;
      startScroll = trackEl ? trackEl.scrollLeft : 0;
      card.style.transition = 'none';
      try { card.setPointerCapture(e.pointerId); } catch (err) { /* eventos sintéticos */ }
    });
    card.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' && drag) onMove(e.clientX, e.clientY); });
    card.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') finish(e.clientX, e.clientY); });
    card.addEventListener('pointercancel', () => finish());
    card.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startX = t.clientX; startY = t.clientY; dy = 0; dx = 0; mode = null; drag = true; touchActive = true;
      startScroll = trackEl ? trackEl.scrollLeft : 0;
      card.style.transition = 'none';
    }, { passive: true });
    card.addEventListener('touchmove', (e) => {
      if (!touchActive || !drag) return;
      const t = e.touches && e.touches[0];
      if (!t) return;
      if (e.cancelable && Math.max(Math.abs(t.clientX - startX), Math.abs(t.clientY - startY)) > 8) e.preventDefault();
      onMove(t.clientX, t.clientY);
    }, { passive: false });
    const touchEnd = (e) => {
      if (!touchActive) return;
      touchActive = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (t) finish(t.clientX, t.clientY); else finish();
    };
    card.addEventListener('touchend', touchEnd);
    card.addEventListener('touchcancel', touchEnd);
  });

  /* Cuenta atrás de la próxima tarea */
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

  /* Pulsación larga: borrar (solo quien puede según su rol) */
  document.querySelectorAll('[data-longpress]').forEach((el) => {
    let timer = null;
    const clearT = () => { if (timer) { clearTimeout(timer); timer = null; } };
    el.addEventListener('pointerdown', () => {
      clearT();
      timer = setTimeout(() => {
        timer = null;
        el._lpFired = true;
        if (el.dataset.longpress === 'contact') {
          if (!can('contacts.delete')) return;
          const c = findContact(el.dataset.id);
          openDelete('contact', { id: el.dataset.id, name: c ? c.name : 'Contacto' });
        } else {
          if (!can('projects.delete')) return;
          const proj = findProject(el.dataset.kid || undefined, el.dataset.id);
          openDelete('project', { id: proj ? proj.id : el.dataset.id, name: proj ? proj.name : 'Proyecto' });
        }
      }, 450);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, clearT));
    el.addEventListener('click', (e) => {
      if (el._lpFired) { el._lpFired = false; e.stopPropagation(); e.preventDefault(); }
    }, true);
  });

  /* Pestañas del proyecto (deslizables) */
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
      const idx = Math.max(0, Math.min(tabs.length - 1, Math.round(swipe.scrollLeft / Math.max(swipe.clientWidth, 1))));
      if (idx !== (state.projTab || 0)) setTab(idx);
    }, { passive: true });
    setTab(Math.min(state.projTab || 0, tabs.length - 1));
    if (state.projTab) swipe.scrollLeft = state.projTab * swipe.clientWidth;
  }

  /* Kanban: drag & drop de escritorio (en móvil se mueve con el botón de la tarjeta) */
  const board = $('#kanbanBoard');
  if (board) {
    board.querySelectorAll('.kanban-card').forEach((card) => {
      card.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', card.dataset.proj || card.dataset.id);
        e.dataTransfer.effectAllowed = 'move';
      });
    });
    board.querySelectorAll('.kanban-col').forEach((col) => {
      col.addEventListener('dragover', (e) => { e.preventDefault(); col.classList.add('drag-over'); });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const pid = e.dataTransfer.getData('text/plain');
        if (pid) moveProjectToStage(pid, col.dataset.stage);
      });
    });
  }

  /* Pizarra del proyecto: edición + guardado en BD (con debounce) */
  const editor = $('#boardEdit');
  if (editor) {
    const proj = findProject(route().kid, route().id);
    const key = proj ? proj.id : null;
    const syncEmpty = () => editor.classList.toggle('is-empty', !editor.querySelector('img') && !editor.textContent.trim());
    syncEmpty();
    let saveTimer = null;
    const saveEditor = () => {
      syncEmpty();
      if (!proj) return;
      const html = sanitizeHTML(htmlWithStorageRefs(editor.innerHTML));
      state.boardHtmlCache[key] = html;
      proj.boardHtml = html;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(async () => {
        try { await sbUpdate('projects', key, { board_html: html }); }
        catch (err) { toastErr('No se pudo guardar la pizarra: ' + err.message); }
      }, 700);
    };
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
  }

  /* Lightbox: swipe */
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

  /* Firmar URLs del proyecto abierto (fotos, diseños, PDFs, imágenes de pizarra) */
  const scr = route().screen;
  if (scr === 'project' || scr === 'design3d') {
    const proj = findProject(route().kid, route().id);
    if (proj) {
      const skey = scr + ':' + proj.id;
      if (!state._signedKeys) state._signedKeys = new Set();
      const needBoard = state.boardHtmlCache[proj.id] === undefined && !!proj.boardHtml;
      if (!state._signedKeys.has(skey) || needBoard) {
        state._signedKeys.add(skey);
        (async () => {
          await ensureProjectSigned(proj.id);
          if (state.boardHtmlCache[proj.id] === undefined && proj.boardHtml) {
            state.boardHtmlCache[proj.id] = await boardHtmlWithSignedUrls(proj.boardHtml);
          }
          const now = route();
          if ((now.screen === 'project' || now.screen === 'design3d') && (now.kid === proj.id || now.id === proj.id)) render();
        })();
      }
    }
  }
  if (scr === 'docs') {
    if (!state._signedKeys) state._signedKeys = new Set();
    if (!state._signedKeys.has('docs')) {
      state._signedKeys.add('docs');
      (async () => {
        for (const p of PROJECTS) await ensureProjectSigned(p.id);
        if (route().screen === 'docs') render();
      })();
    }
  }

  const firstField = $('#npName') || $('#ncName') || $('#ntName') || $('#eqConcepto') || $('#nuName') || $('#newStageName');
  if (firstField) { try { firstField.focus({ preventScroll: true }); } catch (e) { firstField.focus(); } }
  const lu = $('#loginUser');
  if (lu && route().screen === 'login') { try { lu.focus({ preventScroll: true }); } catch (e) { lu.focus(); } }
}

/* ---------- helpers de búsqueda por id ---------- */
function quoteById(qid) {
  for (const [pid, list] of Object.entries(QUOTES_BY_PROJECT)) {
    const q = list.find((x) => x.id === qid);
    if (q) return { ...q, pid };
  }
  return null;
}
function contractById(cid) {
  for (const [pid, list] of Object.entries(CONTRACTS_BY_PROJECT)) {
    const c = list.find((x) => x.id === cid);
    if (c) return { ...c, pid };
  }
  return null;
}
function designById(did) {
  for (const [pid, list] of Object.entries(DESIGNS_BY_PROJECT)) {
    const d = list.find((x) => x.id === did);
    if (d) return { ...d, pid };
  }
  return null;
}
function photoById(phid) {
  for (const [pid, list] of Object.entries(PHOTOS_BY_PROJECT)) {
    const p = list.find((x) => x.id === phid);
    if (p) return { ...p, pid };
  }
  return null;
}
function currentProjectId() {
  const p = findProject(route().kid, route().id);
  return p ? p.id : null;
}

/* ---------- mover proyecto de etapa (Kanban / selector) ---------- */
async function moveProjectToStage(pid, stageId) {
  const proj = PROJECTS.find((p) => p.id === pid);
  const stage = STAGES.find((s) => s.id === stageId);
  if (!proj || !stage) { state.sheet = null; render(); return; }
  state.sheet = null;
  state.sheetPick = null;
  if (proj.stageId === stageId) { render(); return; }
  const oldName = proj.stageName;
  proj.stageId = stageId;
  proj.stageName = stage.name;
  proj.stageColor = stage.color;
  proj.color = stage.color;
  proj.stageIdx = STAGES.indexOf(stage);
  proj.active = stageId !== 'entregado';
  render();
  try {
    await sbUpdate('projects', pid, { stage_id: stageId });
    await createNotification(pid, 'stage', `Cambio de etapa: ${proj.name}`, `${oldName} → ${stage.name}`);
    toast('Etapa actualizada');
  } catch (e) {
    toastErr('No se pudo cambiar la etapa: ' + e.message);
    try { await loadCoreData(); } catch (err) { /* sin red */ }
    render();
  }
}

/* ---------- tareas ---------- */
async function toggleTaskDone(taskId) {
  const t = TASKS.find((x) => x.id === taskId);
  if (!t) return;
  const next = t.status === 'completada' ? 'pendiente' : 'completada';
  const todayIso = new Date().toISOString().slice(0, 10);
  try {
    await sbUpdate('tasks', taskId, { status: next });
  } catch (e) {
    toastErr('No se pudo actualizar la tarea: ' + e.message);
    return;
  }
  t.status = next;
  t.dueCls = next === 'completada' ? '' : (t.dueISO && t.dueISO < todayIso ? 'overdue' : '');
  render();
}

/* ---------- login ---------- */
async function doLogin() {
  const user = ($('#loginUser')?.value || '').trim();
  const pass = $('#loginPass')?.value || '';
  if (!user || !pass) {
    state.loginError = 'Ingresa tu usuario y contraseña.';
    render();
    return;
  }
  state.loginBusy = true;
  state.loginError = '';
  render();
  try {
    const rows = await rpc('login_user', { p_username: user, p_password: pass });
    if (!rows || !rows.length) {
      state.loginError = 'Usuario o contraseña incorrectos.';
      state.loginBusy = false;
      render();
      $('#loginUser')?.focus();
      return;
    }
    const sess = rows[0];
    saveSession({ id: String(sess.id), username: sess.username, name: sess.name, role: sess.role });
    state.dbLoaded = false;
    state._signedKeys = new Set();
    state.boardHtmlCache = {};
    state.dismissedTasks = [];
    await loadCoreData();
    state.stack = [{ screen: 'home' }];
    state.projTab = 0;
    state.loginBusy = false;
    state.animNext = true;
    render();
    toast(`Hola, ${sess.name.split(/\s+/)[0]}`);
  } catch (e) {
    console.warn('[login]', e.message);
    state.loginError = 'No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.';
    state.loginBusy = false;
    render();
  }
}
function doLogout() {
  saveSession(null);
  state.dbLoaded = false;
  state.stack = [{ screen: 'login' }];
  state.sheet = null;
  state.sheetPick = null;
  state.speedOpen = false;
  state.lightbox = null;
  state.loginError = '';
  state.animNext = true;
  render();
}

/* ---------- subida de archivos (delegado) ---------- */
async function handlePhotoFiles(files) {
  const pid = currentProjectId();
  if (!pid || !files.length) return;
  let saved = 0;
  for (const f of files) {
    try {
      if (!f.type.startsWith('image/')) { toastErr(`“${f.name}” no es una imagen`); continue; }
      const blob = await compressImage(f, 1600, 0.82);
      const path = `${pid}/photos/${newId()}_${safeFileName(f.name.replace(/\.[^.]+$/, '') + '.jpg')}`;
      await storageUpload(path, blob, 'image/jpeg');
      const row = await sbInsert('project_photos', { project_id: pid, caption: '', filename: f.name, storage_path: path });
      (PHOTOS_BY_PROJECT[pid] = PHOTOS_BY_PROJECT[pid] || []).push({ id: String(row.id), caption: '', filename: f.name, storagePath: path, url: await sbSignPath(path) });
      saved++;
    } catch (e) {
      toastErr(`No se pudo subir “${f.name}”: ` + e.message);
    }
  }
  if (saved) toast(saved === 1 ? 'Foto guardada' : `${saved} fotos guardadas`);
  render();
}
async function handleDesignFiles(files) {
  const pid = currentProjectId();
  if (!pid || !files.length) return;
  const allowed = /\.(skp|glb|gltf|zip|pdf|dae|obj)$/i;
  let saved = 0;
  for (const f of files) {
    try {
      if (!allowed.test(f.name)) { toastErr(`“${f.name}”: formato no permitido (.skp .glb .zip .pdf…)`); continue; }
      if (f.size > 10 * 1024 * 1024) { toastErr(`“${f.name}” supera los 10 MB`); continue; }
      const path = `${pid}/designs/${newId()}_${safeFileName(f.name)}`;
      await storageUpload(path, f, f.type || 'application/octet-stream');
      const row = await sbInsert('designs', { project_id: pid, title: f.name.replace(/\.[^.]+$/, ''), filename: f.name, storage_path: path });
      (DESIGNS_BY_PROJECT[pid] = DESIGNS_BY_PROJECT[pid] || []).push({ id: String(row.id), title: row.title || '', filename: f.name, storagePath: path, url: await sbSignPath(path) });
      saved++;
    } catch (e) {
      toastErr(`No se pudo subir “${f.name}”: ` + e.message);
    }
  }
  if (saved) toast('Archivo 3D guardado');
  render();
}
async function handleContractFiles(files) {
  const pid = currentProjectId();
  const f = files[0];
  if (!pid || !f) return;
  try {
    if (!(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) throw new Error('El contrato debe ser un PDF');
    if (f.size > 10 * 1024 * 1024) throw new Error('El PDF supera los 10 MB');
    const path = `${pid}/contracts/${newId()}_${safeFileName(f.name)}`;
    await storageUpload(path, f, 'application/pdf');
    const row = await sbInsert('contracts', {
      project_id: pid,
      title: f.name.replace(/\.pdf$/i, ''),
      filename: f.name,
      storage_path: path,
      signed_date: new Date().toISOString().slice(0, 10),
    });
    (CONTRACTS_BY_PROJECT[pid] = CONTRACTS_BY_PROJECT[pid] || []).push({ id: String(row.id), title: row.title, filename: f.name, storagePath: path, signedDate: row.signed_date, url: await sbSignPath(path) });
    toast('Contrato guardado');
  } catch (e) {
    toastErr(e.message);
  }
  render();
}
async function handleBoardFiles(files) {
  const editor = $('#boardEdit');
  const pid = currentProjectId();
  if (!editor || !pid || !files.length) return;
  for (const f of files) {
    try {
      if (!f.type.startsWith('image/')) { toastErr(`“${f.name}” no es una imagen`); continue; }
      const blob = await compressImage(f, 1200, 0.82);
      const path = `${pid}/board/${newId()}_${safeFileName(f.name.replace(/\.[^.]+$/, '') + '.jpg')}`;
      await storageUpload(path, blob, 'image/jpeg');
      const signed = await sbSignPath(path);
      const img = document.createElement('img');
      img.className = 'board-embed';
      img.src = signed || ('storage://' + path);
      img.alt = 'Imagen de la pizarra';
      const sel = window.getSelection();
      if (sel && sel.anchorNode && editor.contains(sel.anchorNode) && sel.rangeCount) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        range.insertNode(img);
        const p = document.createElement('p'); p.append(document.createElement('br'));
        img.after(p);
        const r = document.createRange(); r.selectNodeContents(p); r.collapse(true);
        sel.removeAllRanges(); sel.addRange(r);
      } else {
        editor.appendChild(img);
        const p = document.createElement('p'); p.append(document.createElement('br'));
        editor.appendChild(p);
      }
    } catch (e) {
      toastErr(`No se pudo subir “${f.name}”: ` + e.message);
    }
  }
  editor.dispatchEvent(new Event('input', { bubbles: true }));
}

document.addEventListener('change', async (e) => {
  const el = e.target;
  try {
    if (el.id === 'photoInput') { await handlePhotoFiles([...el.files]); el.value = ''; return; }
    if (el.id === 'designInput') { await handleDesignFiles([...el.files]); el.value = ''; return; }
    if (el.id === 'contractInput') { await handleContractFiles([...el.files]); el.value = ''; return; }
    if (el.id === 'boardImageInput') { await handleBoardFiles([...el.files]); el.value = ''; return; }
    if (el.dataset && el.dataset.stageColor) {
      const stageId = el.dataset.stageColor;
      const s = STAGES.find((x) => x.id === stageId);
      const prev = s ? s.color : null;
      if (s) s.color = el.value;
      const lbl = el.closest('.stage-color');
      if (lbl) lbl.style.setProperty('--sc', el.value);
      try { await sbUpdate('stages', stageId, { color: el.value }); toast('Color actualizado'); }
      catch (err) { if (s) s.color = prev; render(); toastErr('No se pudo guardar el color: ' + err.message); }
      return;
    }
    if (el.dataset && el.dataset.stageName) {
      const stageId = el.dataset.stageName;
      const s = STAGES.find((x) => x.id === stageId);
      const val = el.value.trim();
      if (!s || !val) { if (s) el.value = s.name; return; }
      const prev = s.name;
      s.name = val;
      refreshStageIdx();
      try { await sbUpdate('stages', stageId, { name: val }); toast('Etapa actualizada'); }
      catch (err) { s.name = prev; refreshStageIdx(); render(); toastErr('No se pudo guardar el nombre: ' + err.message); }
    }
  } catch (err) {
    toastErr(err.message || 'Ocurrió un error');
  }
});

document.addEventListener('input', (e) => {
  if (e.target.id === 'eqNeto') {
    const n = parseInt(e.target.value, 10) || 0;
    const c = $('#eqCalc');
    if (c) c.textContent = `IVA 19 %: ${fmtMoney(calcIVA(n))} · Total: ${fmtMoney(n + calcIVA(n))}`;
  }
});

/* ---------- formularios: guardar ---------- */
async function saveContactForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const first = val('#ncName');
  const phoneRaw = val('#ncPhone');
  if (!first || !phoneRaw) { toastErr('Completa nombre y teléfono'); return; }
  const body = {
    name: first,
    surname: val('#ncSurname') || null,
    rut: val('#ncRut') ? fmtRUT(val('#ncRut')) : null,
    phone: normalizePhoneCL(phoneRaw),
    email: val('#ncEmail') || null,
    company: val('#ncCompany') || null,
    address: val('#ncAddress') || null,
    city: val('#ncCity') || null,
    notes: val('#ncNotes') || null,
  };
  const wasEdit = !!state.contactTarget;
  if (wasEdit) {
    await sbUpdate('contacts', state.contactTarget, body);
    const c = findContact(state.contactTarget);
    if (c) Object.assign(c, { firstName: body.name, surname: body.surname || '', name: [body.name, body.surname].filter(Boolean).join(' '), rut: body.rut || '', phone: body.phone, email: body.email || '', company: body.company || '', role: body.company || 'Cliente', address: body.address || '', city: body.city || '', notes: body.notes || '', initials: initialsOf([body.name, body.surname].filter(Boolean).join(' ')) });
  } else {
    const row = await sbInsert('contacts', body);
    const full = [row.name, row.surname].filter(Boolean).join(' ');
    CONTACTS.push({
      id: String(row.id), name: full, firstName: row.name || '', surname: row.surname || '',
      rut: row.rut || '', phone: row.phone || '', email: row.email || '', company: row.company || '',
      role: row.company || 'Cliente', address: row.address || '', city: row.city || '', notes: row.notes || '',
      initials: initialsOf(full), color: CONTACT_COLORS[CONTACTS.length % CONTACT_COLORS.length],
    });
    CONTACT_PROJECTS[String(row.id)] = CONTACT_PROJECTS[String(row.id)] || [];
  }
  state.sheet = null; state.contactTarget = null; state.createDraft = {};
  if (wasEdit) { render(); }
  else tab('contacts');
  toast('Contacto guardado');
}

async function saveProjectForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#npName');
  if (!name) { toastErr('Escribe el nombre del proyecto'); return; }
  const address = val('#npAddress');
  const priority = $('#npPriority')?.value || 'media';
  const cid = state.createContactId || state.newProjectClient
    || (route().screen === 'contact' ? route().id : undefined)
    || (route().screen === 'project' ? findProject(route().kid, route().id)?.clientId : undefined)
    || CONTACTS[0]?.id;
  if (!cid) { toastErr('Asocia un contacto al proyecto'); return; }
  const wasEdit = !!state.projectTarget;
  if (wasEdit) {
    await sbUpdate('projects', state.projectTarget, { name, address: address || null, contact_id: cid, priority });
    const p = findProject(state.projectTarget);
    if (p) {
      if (p.clientId !== cid) {
        CONTACT_PROJECTS[p.clientId] = (CONTACT_PROJECTS[p.clientId] || []).filter((x) => x.id !== p.id);
        p.clientId = cid;
        (CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || []).unshift(p);
      }
      p.name = name; p.address = address; p.priority = priority;
    }
    state.sheet = null; state.projectTarget = null; state.createDraft = {};
    render();
    toast('Proyecto guardado');
  } else {
    const firstStage = STAGES[0];
    const row = await sbInsert('projects', { name, address: address || null, contact_id: cid, stage_id: firstStage ? firstStage.id : null, priority });
    const proj = {
      id: String(row.id), kid: String(row.id), name: row.name || name, clientId: String(row.contact_id || cid),
      stageId: String(row.stage_id || firstStage?.id || ''), stageName: firstStage?.name || '', stageColor: firstStage?.color || '#7B68EE',
      stageIdx: 0, priority: row.priority || priority, address: row.address || address, tipo: '', surface: '', melaminas: [],
      materialCubierta: '', materials: '—', scope: '', fechaVisita: null, fechaInstalacion: null, delivery: null,
      boardHtml: '', active: true, approvedNeto: 0, approvedIva: 0, approvedTotal: 0, color: firstStage?.color || '#7B68EE',
    };
    PROJECTS.unshift(proj);
    (CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || []).unshift(proj);
    state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.newProjectClient = undefined; state.createContactId = undefined;
    state.projTab = 0;
    go('project', { kid: proj.id, id: proj.id });
    toast('Proyecto creado');
  }
}

async function saveTaskForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#ntName');
  if (!name) { toastErr('Escribe el nombre de la tarea'); return; }
  const routeProj = route().screen === 'project' ? findProject(route().kid, route().id) : null;
  const wasEdit = !!state.taskTarget;
  const existing = wasEdit ? TASKS.find((x) => x.id === state.taskTarget) : null;
  const projectId = state.createProjectKid || existing?.projectId || (routeProj ? routeProj.id : null);
  const assigneeId = state.createAssigneeId !== undefined ? (state.createAssigneeId || null) : (existing?.assigneeId || null);
  const due = val('#ntDue');
  const body = {
    name,
    description: val('#ntDesc'),
    priority: $('#ntPriority')?.value || 'media',
    status: wasEdit ? ($('#ntStatus')?.value || existing.status) : 'pendiente',
    due_date: due ? due + 'T12:00:00' : null,
    project_id: projectId || null,
    assignee_id: assigneeId || null,
  };
  if (wasEdit) {
    const row = await sbUpdate('tasks', state.taskTarget, body);
    const mapped = mapTasks([row])[0];
    const i = TASKS.findIndex((x) => x.id === state.taskTarget);
    if (i >= 0 && mapped) TASKS[i] = mapped;
  } else {
    const row = await sbInsert('tasks', body);
    TASKS.unshift(mapTasks([row])[0]);
    state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.createProjectKid = undefined; state.createAssigneeId = undefined; state.taskTarget = null;
    go('task', { id: String(row.id) });
    toast('Tarea guardada');
    return;
  }
  state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.createProjectKid = undefined; state.createAssigneeId = undefined; state.taskTarget = null;
  render();
  toast('Tarea guardada');
}

async function saveFichaForm() {
  const proj = findProject(state.fichaKid || route().kid);
  if (!proj) { state.sheet = null; render(); return; }
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const melaminas = val('#efMelaminas').split(',').map((s) => s.trim()).filter(Boolean);
  const body = {
    tipo: val('#efTipo') || null,
    surface: val('#efSurface') || null,
    melaminas,
    material_cubierta: val('#efCubierta') || null,
    address: val('#efAddress') || null,
    fecha_visita: val('#efVisita') || null,
    fecha_instalacion: val('#efInstalacion') || null,
    scope: val('#efScope') || null,
  };
  await sbUpdate('projects', proj.id, body);
  Object.assign(proj, {
    tipo: body.tipo || '', surface: body.surface || '', melaminas,
    materialCubierta: body.material_cubierta || '',
    materials: [melaminas.join(', '), body.material_cubierta || ''].filter(Boolean).join(' · ') || '—',
    address: body.address || '', fechaVisita: body.fecha_visita, fechaInstalacion: body.fecha_instalacion,
    delivery: body.fecha_instalacion || body.fecha_visita, scope: body.scope || '',
  });
  state.sheet = null; state.fichaKid = null; state.createDraft = {};
  render();
  toast('Ficha técnica guardada');
}

async function saveQuoteForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const qt = state.quoteTarget || {};
  const pid = qt.kid;
  if (!pid) { toastErr('Abre un proyecto primero'); return; }
  const concepto = val('#eqConcepto');
  const neto = parseInt(String(val('#eqNeto')).replace(/[^0-9]/g, ''), 10);
  if (!concepto) { toastErr('Escribe el concepto de la cotización'); return; }
  if (isNaN(neto) || neto < 0) { toastErr('Escribe el monto neto en CLP'); return; }
  const estado = $('#eqEstado')?.value || 'borrador';
  const numero = val('#eqNumero') || `COT-${String(Date.now()).slice(-6)}`;
  const existing = qt.qid ? (QUOTES_BY_PROJECT[pid] || []).find((q) => q.id === qt.qid) : null;
  let storagePath = existing ? existing.storagePath : '';
  let filename = existing ? existing.filename : '';
  const file = $('#eqFile')?.files?.[0];
  if (file) {
    if (!(file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) throw new Error('La cotización debe ser un archivo PDF');
    if (file.size > 10 * 1024 * 1024) throw new Error('El PDF supera los 10 MB');
    storagePath = `${pid}/quotes/${newId()}_${safeFileName(file.name)}`;
    await storageUpload(storagePath, file, 'application/pdf');
    filename = file.name;
  }
  const body = { numero, concepto, neto, estado, filename: filename || null, storage_path: storagePath || null };
  let row;
  if (existing) {
    row = await sbUpdate('quotes', existing.id, body);
  } else {
    row = await sbInsert('quotes', { project_id: pid, fecha: new Date().toISOString().slice(0, 10), ...body });
  }
  const entry = {
    id: String(row.id), numero: row.numero || numero, concepto: row.concepto || concepto,
    fecha: row.fecha || null, neto: Number(row.neto ?? neto), iva: Number(row.iva ?? calcIVA(neto)),
    total: Number(row.total ?? (neto + calcIVA(neto))), estado: row.estado || estado,
    filename: row.filename || filename || '', storagePath: row.storage_path || storagePath || '', url: existing ? existing.url : null,
  };
  const list = (QUOTES_BY_PROJECT[pid] = QUOTES_BY_PROJECT[pid] || []);
  if (existing) {
    const i = list.findIndex((q) => q.id === existing.id);
    if (i >= 0) list[i] = entry;
  } else {
    list.unshift(entry);
  }
  reloadProjectApproved(pid);
  state.sheet = null; state.quoteTarget = null; state.createDraft = {};
  render();
  toast('Cotización guardada');
}

async function saveUserForm() {
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#nuName');
  const username = val('#nuUsername');
  const pass = $('#nuPassword')?.value || '';
  const roleVal = $('#nuRole')?.value || 'ventas';
  if (!name || !username) { toastErr('Completa nombre y usuario'); return; }
  if (!state.userTarget && !pass) { toastErr('Escribe la contraseña inicial'); return; }
  const existing = state.userTarget ? TEAM.find((u) => u.id === state.userTarget) : null;
  await rpc('admin_upsert_user', {
    p_admin_id: state.session.id,
    p_id: state.userTarget || null,
    p_username: username,
    p_password: pass || null,
    p_name: name,
    p_role: roleVal,
    p_active: existing ? existing.active : true,
  });
  TEAM = (await rpc('list_team_members', {})).map((u) => ({ id: String(u.id), username: u.username, name: u.name, role: u.role, active: u.active !== false }));
  state.sheet = null; state.userTarget = null; state.createDraft = {};
  render();
  toast('Usuario guardado');
}

/* ---------- edición en línea de campos del proyecto ---------- */
const FIELD_COLS = { name: 'name', address: 'address', fechaVisita: 'fecha_visita', fechaInstalacion: 'fecha_instalacion' };
function displayFieldValue(field, val) {
  if (!val) return '—';
  if (field === 'fechaVisita' || field === 'fechaInstalacion') return fmtDateCL(val);
  return val;
}
function startInlineEdit(el) {
  if (!el || el._editing) return;
  const field = el.dataset.field;
  if (!field || !FIELD_COLS[field]) return;
  const valEl = el.querySelector('.ie-val') || el.querySelector('strong');
  if (!valEl) return;
  el._editing = true;
  const orig = el.dataset.value || '';
  const prevHtml = valEl.innerHTML;
  const input = document.createElement('input');
  input.type = el.dataset.type === 'date' ? 'date' : 'text';
  input.className = 'ie-input';
  input.value = orig;
  input.setAttribute('aria-label', el.dataset.label || field);
  valEl.innerHTML = '';
  valEl.appendChild(input);
  try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
  if (input.select) { try { input.select(); } catch (e) { /* noop */ } }
  const finish = (save) => {
    if (!el._editing) return;
    el._editing = false;
    const val = input.value.trim();
    if (!save || val === orig) { valEl.innerHTML = prevHtml; return; }
    if (field === 'name' && !val) { valEl.innerHTML = prevHtml; toastErr('El nombre no puede quedar vacío'); return; }
    state.fieldEdit = { kid: el.dataset.kid, field, label: el.dataset.label || field, oldVal: orig, newVal: val };
    state.sheet = 'confirm-field';
    render();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); finish(true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
}
async function confirmFieldSaveAction() {
  const fe = state.fieldEdit;
  state.sheet = null;
  if (!fe) return;
  const proj = findProject(fe.kid);
  const dbVal = fe.field === 'name' ? fe.newVal : (fe.newVal || null);
  try {
    await sbUpdate('projects', fe.kid, { [FIELD_COLS[fe.field]]: dbVal });
  } catch (e) {
    state.fieldEdit = null;
    render();
    toastErr('No se pudo guardar el cambio: ' + e.message);
    return;
  }
  if (proj) {
    proj[fe.field] = fe.newVal;
    if (fe.field === 'fechaVisita' || fe.field === 'fechaInstalacion') proj.delivery = proj.fechaInstalacion || proj.fechaVisita;
  }
  state.fieldEdit = null;
  render();
  toast('Campo actualizado');
}

/* ---------- eliminación confirmada ---------- */
async function confirmDeleteConfirmed() {
  const t = state.deleteTarget;
  if (!t) return;
  const { kind, id } = t;
  if (kind === 'contact') {
    if (!can('contacts.delete')) throw new Error('Solo un administrador puede borrar contactos');
    if ((CONTACT_PROJECTS[id] || []).length) throw new Error('Este contacto tiene proyectos. Elimínalos primero.');
    await sbDelete('contacts', id);
    CONTACTS = CONTACTS.filter((c) => c.id !== id);
    delete CONTACT_PROJECTS[id];
    state.sheet = null; state.deleteTarget = null;
    if (route().screen === 'contact') tab('contacts'); else render();
    toast('Contacto eliminado');
    return;
  }
  if (kind === 'project') {
    if (!can('projects.delete')) throw new Error('Solo un administrador puede borrar proyectos');
    await sbDelete('projects', id);
    PROJECTS = PROJECTS.filter((p) => p.id !== id);
    for (const cid of Object.keys(CONTACT_PROJECTS)) CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid].filter((p) => p.id !== id);
    delete QUOTES_BY_PROJECT[id]; delete CONTRACTS_BY_PROJECT[id]; delete DESIGNS_BY_PROJECT[id]; delete PHOTOS_BY_PROJECT[id];
    try {
      for (const folder of ['quotes', 'contracts', 'designs', 'photos', 'board']) {
        const res = await fetch(`${SUPABASE_URL}/storage/v1/object/list/project-files`, {
          method: 'POST',
          headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix: `${id}/${folder}`, limit: 100 }),
        });
        if (res.ok) {
          const arr = await res.json();
          const prefixes = arr.map((o) => `${id}/${folder}/${o.name}`).filter((p) => !p.endsWith('/' + folder));
          if (prefixes.length) await storageRemove(prefixes);
        }
      }
    } catch (e) { /* limpieza de Storage opcional */ }
    state.sheet = null; state.deleteTarget = null;
    if (route().screen === 'project') back(); else render();
    toast('Proyecto eliminado');
    return;
  }
  if (kind === 'quote') {
    const found = quoteById(id);
    await sbDelete('quotes', id);
    if (found) {
      QUOTES_BY_PROJECT[found.pid] = (QUOTES_BY_PROJECT[found.pid] || []).filter((q) => q.id !== id);
      reloadProjectApproved(found.pid);
      if (found.storagePath) storageRemove(found.storagePath).catch(() => {});
    }
  } else if (kind === 'contract') {
    const found = contractById(id);
    await sbDelete('contracts', id);
    if (found) {
      CONTRACTS_BY_PROJECT[found.pid] = (CONTRACTS_BY_PROJECT[found.pid] || []).filter((c) => c.id !== id);
      if (found.storagePath) storageRemove(found.storagePath).catch(() => {});
    }
  } else if (kind === 'design') {
    const found = designById(id);
    await sbDelete('designs', id);
    if (found) {
      DESIGNS_BY_PROJECT[found.pid] = (DESIGNS_BY_PROJECT[found.pid] || []).filter((d) => d.id !== id);
      if (found.storagePath) storageRemove(found.storagePath).catch(() => {});
    }
  } else if (kind === 'photo') {
    const found = photoById(id);
    await sbDelete('project_photos', id);
    if (found) {
      PHOTOS_BY_PROJECT[found.pid] = (PHOTOS_BY_PROJECT[found.pid] || []).filter((p) => p.id !== id);
      if (found.storagePath) storageRemove(found.storagePath).catch(() => {});
    }
  } else if (kind === 'stage') {
    if (PROJECTS.some((p) => p.stageId === id)) throw new Error('Esta etapa tiene proyectos. Muévelos primero desde el Kanban.');
    await sbDelete('stages', id);
    STAGES = STAGES.filter((s) => s.id !== id);
    refreshStageIdx();
  } else if (kind === 'task') {
    await sbDelete('tasks', id);
    TASKS = TASKS.filter((x) => x.id !== id);
    state.sheet = null; state.deleteTarget = null;
    if (route().screen === 'task') back(); else render();
    toast('Tarea eliminada');
    return;
  }
  state.sheet = null; state.deleteTarget = null; state.sheetPick = null;
  render();
  toast('Eliminado');
}

/* ---------- acciones ---------- */
async function handleAct(act, el, id) {
  const paramsOf = (a) => a.slice(a.indexOf(':') + 1);
  if (act.startsWith('tab:')) { tab(paramsOf(act)); return; }
  if (act.startsWith('theme:')) { state.theme = paramsOf(act); savePrefs(); render(); return; }
  if (act.startsWith('toast:')) { toast(paramsOf(act)); return; }
  if (act.startsWith('stageFilter:')) { state.projStageFilter = paramsOf(act); render(); return; }
  if (act.startsWith('openApp:')) {
    const appId = paramsOf(act);
    state.appsOpen = false;
    if (appId === 'kanban') tab('kanban');
    else if (appId === 'docs') tab('docs');
    else render();
    return;
  }
  if (act.startsWith('speed:')) {
    const sid = paramsOf(act);
    state.speedOpen = false;
    state.sheetPick = null;
    state.createDraft = {};
    if (sid === 'tarea') {
      state.sheet = 'task-form';
      state.taskTarget = null;
      state.createAssigneeId = undefined;
      state.createProjectKid = route().screen === 'project' ? (findProject(route().kid, route().id)?.id) : undefined;
    } else if (sid === 'proyecto') {
      if (!can('projects.create')) { toastErr('Tu rol no puede crear proyectos'); return; }
      state.sheet = 'project-form';
      state.projectTarget = null;
      state.newProjectClient = route().screen === 'contact' ? route().id
        : route().screen === 'project' ? (findProject(route().kid, route().id)?.clientId) : undefined;
      state.createContactId = state.newProjectClient;
    } else if (sid === 'contacto') {
      if (!can('contacts.create')) { toastErr('Tu rol no puede crear contactos'); return; }
      state.sheet = 'contact-form';
      state.contactTarget = null;
    }
    render();
    return;
  }
  if (act.startsWith('openPick:')) {
    captureDraft();
    state.sheetPick = paramsOf(act);
    if (state.sheetPick === 'contact' && !state.createContactId) {
      state.createContactId = state.newProjectClient || (route().screen === 'contact' ? route().id
        : route().screen === 'project' ? (findProject(route().kid, route().id)?.clientId) : (CONTACTS[0]?.id));
    }
    if (state.sheetPick === 'project' && !state.createProjectKid) {
      const rp = route().screen === 'project' ? findProject(route().kid, route().id) : null;
      const existingTask = state.taskTarget ? TASKS.find((x) => x.id === state.taskTarget) : null;
      state.createProjectKid = existingTask?.projectId || (rp ? rp.id : (PROJECTS[0]?.id || undefined));
    }
    render();
    return;
  }

  switch (act) {
    case 'pickBack': state.sheetPick = null; render(); break;
    case 'pickContact': state.createContactId = id; state.newProjectClient = undefined; state.sheetPick = null; render(); break;
    case 'pickProject': state.createProjectKid = id; state.sheetPick = null; render(); break;
    case 'pickAssignee': state.createAssigneeId = id || ''; state.sheetPick = null; render(); break;
    case 'apps': state.appsOpen = !state.appsOpen; state.speedOpen = false; render(); break;
    case 'closeApps': state.appsOpen = false; render(); break;
    case 'openSettings': state.appsOpen = false; tab('settings'); break;
    case 'speed': state.speedOpen = !state.speedOpen; if (state.speedOpen) state._focusSpeed = true; state.appsOpen = false; render(); break;
    case 'closeSpeed': state.speedOpen = false; render(); break;
    case 'back': back(); break;
    case 'contact': go('contact', { id }); break;
    case 'project': state.projTab = 0; go('project', { kid: el.dataset.kid || id, id }); break;
    case 'notifProject': state.projTab = 0; go('project', { kid: id, id }); break;
    case 'projectFromPop': state.projPop = null; state.projTab = 0; go('project', { kid: id, id }); break;
    case 'ficha': go('ficha', { kid: el.dataset.kid || id, id }); break;
    case 'design3d': go('design3d', { kid: el.dataset.kid || id, id }); break;
    case 'task': go('task', { id }); break;
    case 'printDoc': window.print(); break;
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
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(num).then(done).catch(fallback);
      else fallback();
      break;
    }
    case 'homeCheck': case 'toggleTaskStatus': await toggleTaskDone(id); break;
    case 'dismissTask': {
      const row = el.closest('.next-row');
      const finish = () => { if (!state.dismissedTasks.includes(id)) state.dismissedTasks.push(id); render(); };
      if (row) { row.classList.add('leaving'); setTimeout(finish, 180); } else finish();
      break;
    }
    case 'closeProjPop': state.projPop = null; render(); break;
    case 'kanbanMove': state.stageKid = id; state.sheetPick = null; state.sheet = 'project-stage'; render(); break;
    case 'openProjectStage': state.stageKid = el.dataset.kid; state.sheetPick = null; state.sheet = 'project-stage'; render(); break;
    case 'inlineEdit': startInlineEdit(el); break;
    case 'openMaps': {
      const q = (el.dataset.q || '').trim();
      if (!q) { toastErr('Este proyecto no tiene dirección cargada'); break; }
      window.open('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q), '_blank', 'noopener');
      break;
    }
    case 'confirmFieldSave': await confirmFieldSaveAction(); break;
    case 'cancelFieldSave': state.fieldEdit = null; state.sheet = null; render(); break;
    case 'setProjectStage': await moveProjectToStage(el.dataset.kid || state.stageKid, id); state.stageKid = null; break;
    case 'editContact': state.contactTarget = id; state.createDraft = {}; state.sheetPick = null; state.sheet = 'contact-form'; render(); break;
    case 'sheet:new-contact': state.contactTarget = null; state.createDraft = {}; state.sheetPick = null; state.sheet = 'contact-form'; render(); break;
    case 'newProjectFor': state.newProjectClient = id; state.createContactId = id; state.projectTarget = null; state.createDraft = {}; state.sheetPick = null; state.sheet = 'project-form'; render(); break;
    case 'sheet:new-project': state.projectTarget = null; state.createDraft = {}; state.sheetPick = null; state.newProjectClient = undefined; state.createContactId = route().screen === 'contact' ? route().id : undefined; state.sheet = 'project-form'; render(); break;
    case 'editProject': state.projectTarget = id; state.createDraft = {}; state.sheetPick = null; { const p = findProject(id); state.createContactId = p ? p.clientId : undefined; } state.sheet = 'project-form'; render(); break;
    case 'sheet:new-task': state.taskTarget = null; state.createDraft = {}; state.sheetPick = null; state.createAssigneeId = undefined; state.createProjectKid = route().screen === 'project' ? (findProject(route().kid, route().id)?.id) : undefined; state.sheet = 'task-form'; render(); break;
    case 'editTask': {
      const t = TASKS.find((x) => x.id === id);
      state.taskTarget = id; state.createDraft = {}; state.sheetPick = null;
      state.createAssigneeId = t ? (t.assigneeId || '') : undefined;
      state.createProjectKid = t ? t.projectId : undefined;
      state.sheet = 'task-form';
      render();
      break;
    }
    case 'editFicha': state.fichaKid = el.dataset.kid; state.createDraft = {}; state.sheetPick = null; state.sheet = 'edit-ficha'; render(); break;
    case 'addQuote': state.quoteTarget = { kid: el.dataset.kid, qid: null }; state.createDraft = {}; state.sheetPick = null; state.sheet = 'edit-quote'; render(); break;
    case 'editQuote': state.quoteTarget = { kid: el.dataset.kid, qid: el.dataset.qid }; state.createDraft = {}; state.sheetPick = null; state.sheet = 'edit-quote'; render(); break;
    case 'openQuotePdf': {
      const q = quoteById(id);
      if (!q || !q.storagePath) { toastErr('Esta cotización no tiene PDF adjunto'); break; }
      await openSigned(q.storagePath);
      break;
    }
    case 'uploadContract': $('#contractInput')?.click(); break;
    case 'openContract': {
      const c = contractById(id);
      if (!c) break;
      const entry = (CONTRACTS_BY_PROJECT[c.pid] || []).find((x) => x.id === id);
      if (entry && !entry.url) entry.url = await sbSignPath(entry.storagePath);
      if (entry && entry.url) window.open(entry.url, '_blank', 'noopener');
      else if (entry?.storagePath) await openSigned(entry.storagePath);
      else toastErr('No se pudo abrir el contrato');
      break;
    }
    case 'openDesign': {
      const d = designById(id);
      if (!d) break;
      const entry = (DESIGNS_BY_PROJECT[d.pid] || []).find((x) => x.id === id);
      if (entry && !entry.url) entry.url = await sbSignPath(entry.storagePath);
      if (entry && entry.url) window.open(entry.url, '_blank', 'noopener');
      else if (entry?.storagePath) await openSigned(entry.storagePath);
      else toastErr('No se pudo abrir el archivo');
      break;
    }
    case 'uploadPhotos': $('#photoInput')?.click(); break;
    case 'uploadDesign': $('#designInput')?.click(); break;
    case 'openPhoto': state.lightbox = { kid: el.dataset.kid, idx: parseInt(el.dataset.idx, 10) || 0, source: 'photos' }; render(); break;
    case 'lbClose': state.lightbox = null; render(); break;
    case 'lbPrev': lbStep(-1); render(); break;
    case 'lbNext': lbStep(1); render(); break;
    case 'addStage': {
      const name = ($('#newStageName')?.value || '').trim();
      if (!name) { toastErr('Escribe el nombre de la nueva etapa'); break; }
      const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'etapa';
      let sid = slug; let n = 2;
      while (STAGES.some((s) => s.id === sid)) { sid = `${slug}-${n}`; n++; }
      const pos = STAGES.reduce((m, s) => Math.max(m, s.position || 0), 0) + 1;
      const color = $('#newStageColor')?.value || '#7B68EE';
      const row = await sbInsert('stages', { id: sid, name, color, position: pos });
      STAGES.push({ id: String(row.id), name: row.name, color: row.color, position: row.position });
      STAGES.sort((a, b) => a.position - b.position);
      refreshStageIdx();
      render();
      toast('Etapa creada');
      break;
    }
    case 'stageUp': case 'stageDown': {
      const idx = STAGES.findIndex((s) => s.id === id);
      const j = act === 'stageUp' ? idx - 1 : idx + 1;
      if (idx < 0 || j < 0 || j >= STAGES.length) break;
      const a = STAGES[idx], b = STAGES[j];
      const pa = a.position, pb = b.position;
      await sbUpdate('stages', a.id, { position: pb });
      await sbUpdate('stages', b.id, { position: pa });
      a.position = pb; b.position = pa;
      STAGES.sort((x, y) => x.position - y.position);
      refreshStageIdx();
      render();
      break;
    }
    case 'stageDelete': {
      const s = STAGES.find((x) => x.id === id);
      if (PROJECTS.some((p) => p.stageId === id)) { toastErr('Mueve primero los proyectos de esta etapa (Kanban o ficha del proyecto)'); break; }
      openDelete('stage', { id, name: s ? s.name : 'Etapa' });
      break;
    }
    case 'saveContact': await saveContactForm(); break;
    case 'saveProject': await saveProjectForm(); break;
    case 'saveTask': await saveTaskForm(); break;
    case 'saveFicha': await saveFichaForm(); break;
    case 'saveQuoteEdit': await saveQuoteForm(); break;
    case 'saveUser': await saveUserForm(); break;
    case 'addUser': state.userTarget = null; state.createDraft = {}; state.sheetPick = null; state.sheet = 'user-form'; render(); break;
    case 'editUser': state.userTarget = id; state.createDraft = {}; state.sheetPick = null; state.sheet = 'user-form'; render(); break;
    case 'toggleUser': {
      const u = TEAM.find((x) => x.id === id);
      if (!u) break;
      if (id === state.session?.id && u.active) { toastErr('No puedes desactivar tu propio usuario'); break; }
      await rpc('admin_toggle_user', { p_admin_id: state.session.id, p_user_id: id, p_active: !u.active });
      u.active = !u.active;
      render();
      toast(u.active ? 'Usuario activado' : 'Usuario desactivado');
      break;
    }
    case 'deleteContactAsk': { const c = findContact(id); openDelete('contact', { id, name: c ? c.name : 'Contacto' }); break; }
    case 'deleteProjectAsk': { const p = findProject(id); openDelete('project', { id: id || (p ? p.id : ''), name: p ? p.name : 'Proyecto' }); break; }
    case 'deleteQuoteAsk': { const q = quoteById(id); openDelete('quote', { id, name: q ? `${q.numero || 'Cotización'} · ${q.concepto}` : 'Cotización' }); break; }
    case 'delContractAsk': { const c = contractById(id); openDelete('contract', { id, name: c ? c.filename : 'Contrato' }); break; }
    case 'delDesignAsk': { const d = designById(id); openDelete('design', { id, name: d ? d.filename : 'Archivo 3D' }); break; }
    case 'delPhotoAsk': openDelete('photo', { id, name: 'esta foto terminada' }); break;
    case 'deleteTaskAsk': { const t = TASKS.find((x) => x.id === id); openDelete('task', { id, name: t ? t.name : 'Tarea' }); break; }
    case 'cancelDelete': state.sheet = null; state.deleteTarget = null; render(); break;
    case 'confirmDelete': await confirmDeleteConfirmed(); break;
    case 'closeSheet':
      state.sheet = null; state.sheetPick = null; state.createDraft = {};
      state.createContactId = undefined; state.createProjectKid = undefined; state.createAssigneeId = undefined;
      state.newProjectClient = undefined; state.contactTarget = null; state.projectTarget = null; state.taskTarget = null; state.userTarget = null;
      render();
      break;
    case 'doLogin': await doLogin(); break;
    case 'logout': doLogout(); break;
    case 'install': if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; render(); } break;
    case 'openArchive': go('archive'); break;
    case 'openStages': go('stages'); break;
    case 'openTeam': go('team'); break;
    case 'toggle:notifications': state.notificationsOn = !state.notificationsOn; savePrefs(); render(); break;
    case 'restoreNotif': {
      const n = NOTIFICATIONS.find((x) => x.id === id);
      if (!n) break;
      try { await sbUpdate('notifications', id, { read: false }); }
      catch (e) { toastErr('No se pudo restaurar la notificación'); break; }
      n.read = false;
      render();
      break;
    }
    default: break;
  }
}

app.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;
  const archivedCard = e.target.closest('.cite-bigcard._archived-flag');
  if (archivedCard) return;
  if (act.startsWith('projPop:')) {
    const tid = act.slice(8);
    state.projPop = state.projPop === tid ? null : tid;
    render();
    document.querySelector(`.proj-chip-btn[data-id="${tid}"]`)?.focus();
    return;
  }
  if (state.projPop && act !== 'closeProjPop' && act !== 'projectFromPop') state.projPop = null;
  try {
    await handleAct(act, el, id);
  } catch (err) {
    console.error(err);
    toastErr(err.message || 'Ocurrió un error');
  }
});

document.addEventListener('keydown', async (e) => {
  if (state.lightbox && (e.key === 'Escape' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    if (e.key === 'Escape') state.lightbox = null;
    else lbStep(e.key === 'ArrowRight' ? 1 : -1);
    render();
    return;
  }
  if (e.target.id === 'loginPass' && e.key === 'Enter') {
    e.preventDefault();
    await doLogin();
    return;
  }
  if (e.key === '/' && !e.target.closest?.('input, textarea, [contenteditable]')) {
    const xs = document.querySelector('.xsearch');
    if (xs) { e.preventDefault(); xs._open ? xs._open() : xs.querySelector('input')?.focus(); }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    const xsK = document.querySelector('.xsearch');
    if (xsK) { xsK._open ? xsK._open() : xsK.querySelector('input')?.focus(); }
    return;
  }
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
    else if (state.appsOpen) { state.appsOpen = false; render(); document.querySelector('[data-act="apps"]')?.focus(); }
    else if (state.sheet) { state.sheet = null; state.sheetPick = null; render(); }
    else if (state.stack.length > 1) back();
  }
});

(async () => {
  render();
  if (state.session) {
    let loadErr = null;
    try {
      await loadCoreData();
      const me = teamUser(state.session.id);
      if (me && !me.active) {
        saveSession(null);
        state.dbLoaded = false;
        state.stack = [{ screen: 'login' }];
        state.loginError = 'Tu usuario está desactivado. Contacta al administrador.';
      }
    } catch (e) {
      loadErr = e;
      console.warn('[supabase]', e.message);
    }
    render();
    if (loadErr) toastErr('No se pudieron cargar los datos. Revisa tu conexión.');
  }
})();

