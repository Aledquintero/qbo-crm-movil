/* Qbo Modular CRM — router, estado y pantallas (misma UI que el prototipo original).
   Datos reales desde Supabase (supabase.js); iconografía original (icons.js / apps.js). */
const app = document.getElementById('app');

/* Bloqueo de viewport real en móviles (evita que Android/Chrome recorte el dock inferior tras teclado, rotación o volver de segundo plano) */
function syncViewportHeight() {
  const vv = window.visualViewport;
  const h = vv && vv.height ? Math.round(vv.height) : window.innerHeight;
  if (h > 200) document.documentElement.style.setProperty('--app-h', `${h}px`);
  if (window.scrollY !== 0 || window.scrollX !== 0) window.scrollTo(0, 0);
}
syncViewportHeight();
window.addEventListener('resize', syncViewportHeight, { passive: true });
window.addEventListener('orientationchange', () => setTimeout(syncViewportHeight, 120), { passive: true });
window.addEventListener('pageshow', () => setTimeout(syncViewportHeight, 60), { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(syncViewportHeight, 80); }, { passive: true });
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncViewportHeight, { passive: true });
  window.visualViewport.addEventListener('scroll', syncViewportHeight, { passive: true });
}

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
  theme: 'light',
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
  loginUserDraft: '',
  teamQuery: '',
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
  createAssigneeIds: undefined,
  createTaskStageId: undefined,
  createDependsOnId: undefined,
  newProjectClient: undefined,
  prereqTarget: null,
  wpStageId: null,
  wpItemTarget: null,
  homeTaskScope: 'all',
  projTasksView: 'active',
  fwPid: null,
  fwDraft: null,
  fwStep: 0,
  fwBreakdownOpen: false,
  fwEditBlock: null,
  fwMatPicker: null,
  fw3dOpen: true,
  fw3dFull: false,
  matTab: 'melaminas',
  matTarget: null,
  matDraftPhoto: null,
  fichaDocTarget: null,
  createDraft: {},
  projTab: 0,
  projListTab: 0,
  projStageFilter: 'all',
  projPop: null,
  fieldEdit: null,
  lightbox: null,
  animNext: false,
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
function userPerms() {
  if (!state.session) return null;
  const live = Array.isArray(TEAM) ? TEAM.find((u) => u.id === state.session.id) : null;
  if (live && live.perms) return live.perms;
  return normalizePerms(state.session.role, state.session.perms);
}
function can(action) {
  const p = userPerms();
  if (!p) return false;
  switch (action) {
    case 'contacts.create': case 'contacts.edit': return !!p.contacts_write;
    case 'contacts.delete': return !!p.contacts_delete;
    case 'projects.create': case 'projects.edit': return !!p.projects_write;
    case 'projects.delete': return !!p.projects_delete;
    case 'commercial.view': case 'commercial.edit': return !!p.commercial;
    case 'stages.edit': return !!p.stages_edit;
    case 'team.admin': return !!p.team_admin;
    case 'tasks.write': return !!(p.projects_write || p.team_admin);
    case 'tasks.delete': return !!(p.projects_write || p.team_admin);
    case 'tasks.history': return !!p.team_admin;
    case 'tasks.complete': return true;
    default: return true; /* tareas, cambio de etapa, ficha, pizarra, fotos, diseño 3D */
  }
}
function isAdminUser() {
  return !!(can('team.admin') || role() === 'admin');
}
function isAssignedToMe(t) {
  const uid = state.session?.id;
  return !!(uid && t && Array.isArray(t.assigneeIds) && t.assigneeIds.includes(String(uid)));
}
function visibleTasksForScope(list, scope = 'all') {
  const arr = Array.isArray(list) ? list : [];
  if (isAdminUser()) return scope === 'mine' ? arr.filter(isAssignedToMe) : arr;
  return arr.filter(isAssignedToMe);
}
function getBlockingPrereq(task) {
  if (!task || !task.dependsOnTaskId) return null;
  const dep = TASKS.find((x) => x.id === task.dependsOnTaskId);
  return dep && dep.status !== 'completada' ? dep : null;
}
function meProfile() {
  if (state.session) return { name: state.session.name, email: state.session.username, role: state.session.role };
  return { name: 'Qbo Modular', email: '', role: '' };
}

const PREFS_KEY = 'qboPrefsV2';
function loadPrefs() {
  try {
    const v2 = JSON.parse(localStorage.getItem(PREFS_KEY) || 'null');
    if (v2 && typeof v2 === 'object') return v2;
    const v1 = JSON.parse(localStorage.getItem('qboPrefsV1') || '{}');
    return { notificationsOn: typeof v1.notificationsOn === 'boolean' ? v1.notificationsOn : true };
  } catch (e) { return {}; }
}
function savePrefs() {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({
      theme: state.theme,
      polish: state.polish || 'pro',
      notificationsOn: state.notificationsOn,
      homeTaskScope: state.homeTaskScope === 'mine' ? 'mine' : 'all',
    }));
  } catch (e) { /* sin storage */ }
}
const __prefsInit = loadPrefs();
if (__prefsInit.theme === 'light' || __prefsInit.theme === 'dark') state.theme = __prefsInit.theme;
state.polish = (__prefsInit.polish === 'classic' || __prefsInit.polish === 'pro') ? __prefsInit.polish : 'pro';
state.homeTaskScope = (__prefsInit.homeTaskScope === 'mine' || __prefsInit.homeTaskScope === 'all') ? __prefsInit.homeTaskScope : 'all';
if (typeof __prefsInit.notificationsOn === 'boolean') state.notificationsOn = __prefsInit.notificationsOn;

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtMoney = (n) => fmtCLP(n);
const fmtMoneyCompact = (n) => {
  const v = Number(n) || 0;
  if (v >= 1e6) return '$' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace('.', ',') + 'M';
  if (v >= 1e3) return '$' + Math.round(v / 1e3) + 'k';
  return '$' + Math.round(v);
};
function fmtMoneyDisplayHTML(n) {
  const v = Number(n) || 0;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace('.', ',')}<em>M</em>`;
  if (v >= 1e3) return `$${Math.round(v / 1e3)}<em>k</em>`;
  return `$${Math.round(v)}`;
}
const fmtSize = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((Number(b) || 0) / 1024)) + ' KB');
const route = () => state.stack[state.stack.length - 1];

let histDepth = 0;
let suppressPop = 0;
let prevOverlayDepth = 0;
let inPopstate = false;
try { history.replaceState({ qbo: 1, d: 0, kind: 'base' }, ''); } catch (e) {}

function currentOverlayDepth() {
  let n = 0;
  if (state.appsOpen || state.speedOpen || state.projPop) n++;
  if (state.fw3dFull) n++;
  if (state.fwBreakdownOpen) n++;
  if (state.fwEditBlock) n++;
  if (state.fwMatPicker) n++;
  if (state.sheet) n++;
  if (state.sheetPick) n++;
  if (state.lightbox) n++;
  return n;
}
function histPush(kind = 'nav') {
  if (inPopstate) return;
  histDepth++;
  try { history.pushState({ qbo: 1, d: histDepth, kind }, ''); } catch (e) {}
}
function histReplace(kind = 'nav') {
  if (inPopstate) return;
  try { history.replaceState({ qbo: 1, d: histDepth, kind }, ''); } catch (e) {}
}
function histSilentPop(steps = 1) {
  if (inPopstate || steps <= 0 || histDepth <= 0) return;
  const n = Math.min(steps, histDepth);
  histDepth -= n;
  suppressPop++;
  try { history.go(-n); } catch (e) { suppressPop = Math.max(0, suppressPop - 1); }
}
function resetHistoryBase() {
  histDepth = 0;
  prevOverlayDepth = 0;
  try { history.replaceState({ qbo: 1, d: 0, kind: 'base' }, ''); } catch (e) {}
}

function go(screen, params = {}) {
  const hadOv = currentOverlayDepth();
  state.stack.push({ screen, ...params });
  state.sheet = null;
  state.sheetPick = null;
  state.fw3dFull = false;
  state.fwBreakdownOpen = false;
  state.fwEditBlock = null;
  state.fwMatPicker = null;
  state.speedOpen = false;
  state.appsOpen = false;
  state.projPop = null;
  state.lightbox = null;
  state.animNext = false;
  prevOverlayDepth = 0;
  if (hadOv > 0) {
    if (hadOv > 1) histSilentPop(hadOv - 1);
    histReplace('screen');
  } else {
    histPush('screen');
  }
  render();
}
function applyBackStep() {
  if (state.lightbox) { state.lightbox = null; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.sheetPick) { state.sheetPick = null; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.sheet) {
    state.sheet = null; state.createDraft = {};
    state.createContactId = undefined; state.createProjectKid = undefined; state.createAssigneeIds = undefined;
    state.createTaskStageId = undefined; state.createDependsOnId = undefined; state.prereqTarget = null; state.wpItemTarget = null;
    state.matTarget = null; state.matDraftPhoto = null;
    state.newProjectClient = undefined; state.contactTarget = null; state.projectTarget = null; state.taskTarget = null; state.userTarget = null;
    prevOverlayDepth = currentOverlayDepth();
    render();
    return true;
  }
  if (state.fwMatPicker) { state.fwMatPicker = null; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.fwEditBlock) { state.fwEditBlock = null; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.fwBreakdownOpen) { state.fwBreakdownOpen = false; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.fw3dFull) { state.fw3dFull = false; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.projPop) { state.projPop = null; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.appsOpen) { state.appsOpen = false; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (state.speedOpen) { state.speedOpen = false; prevOverlayDepth = currentOverlayDepth(); render(); return true; }
  if (route().screen === 'ficha-wizard' && state.fwDraft && state.fwStep > 0) {
    state.fwStepDir = 'prev';
    state.fwStep--;
    if (inPopstate) {
      histDepth++;
      try { history.pushState({ qbo: 1, d: histDepth, kind: 'fw' }, ''); } catch (e) {}
    }
    prevOverlayDepth = 0;
    render();
    return true;
  }
  if (state.stack.length > 1) {
    const leaving = state.stack.pop();
    if (leaving && leaving.screen === 'ficha-wizard') {
      state.fwDraft = null;
      state.fw3dFull = false;
      state.fwBreakdownOpen = false;
      state.fwEditBlock = null;
      state.fwMatPicker = null;
      if (window.Qbo3D) window.Qbo3D.pause();
    }
    state.animNext = false;
    prevOverlayDepth = 0;
    render();
    return true;
  }
  if (state.session && route().screen !== 'home') {
    state.stack = [{ screen: 'home' }];
    state.animNext = false;
    prevOverlayDepth = 0;
    render();
    return true;
  }
  return false;
}
function back() {
  const hadOv = currentOverlayDepth();
  if (state.stack.length > 1) {
    state.stack.pop();
    state.sheet = null;
    state.sheetPick = null;
    state.speedOpen = false;
    state.appsOpen = false;
    state.projPop = null;
    state.lightbox = null;
    state.animNext = false;
    prevOverlayDepth = 0;
    if (histDepth > 0) histSilentPop(1 + hadOv);
    render();
  }
}
function tab(name) {
  const prevDepth = histDepth;
  state.sheet = null;
  state.sheetPick = null;
  state.speedOpen = false;
  state.appsOpen = false;
  state.projPop = null;
  state.lightbox = null;
  prevOverlayDepth = 0;
  state.animNext = false;
  if (name === 'home') {
    state.stack = [{ screen: 'home' }];
    if (prevDepth > 0) histSilentPop(prevDepth);
  } else {
    state.stack = [{ screen: 'home' }, { screen: name }];
    if (prevDepth === 0) histPush('tab');
    else if (prevDepth === 1) histReplace('tab');
    else histSilentPop(prevDepth - 1);
  }
  render();
}
window.addEventListener('popstate', (e) => {
  if (suppressPop > 0) {
    suppressPop--;
    return;
  }
  inPopstate = true;
  histDepth = typeof e.state?.d === 'number' ? e.state.d : Math.max(0, histDepth - 1);
  applyBackStep();
  inPopstate = false;
});

/* ---------- cuenta atrás ---------- */
let countdownTimer = null;
function dueAtFor(t) {
  if (t.dueAt) return t.dueAt;
  const d = parseISODate(t.dueISO);
  return d ? d.getTime() : Date.now();
}
function fmtRemaining(ms) {
  const abs = Math.abs(ms);
  const p2 = (n) => String(n).padStart(2, '0');
  if (ms < 0) {
    if (abs >= 48 * 36e5) {
      const h = Math.floor(abs / 36e5);
      return `Vencida hace ${Math.floor(h / 24)}d ${h % 24}h`;
    }
    if (abs < 36e5) return `Vencida hace ${Math.max(1, Math.floor(abs / 6e4))} min`;
    return `Vencida · ${Math.floor(abs / 36e5)}:${p2(Math.floor(abs / 6e4) % 60)}:${p2(Math.floor(abs / 1e3) % 60)}`;
  }
  if (ms >= 48 * 36e5) {
    const h = Math.floor(ms / 36e5);
    return `En ${Math.floor(h / 24)}d ${h % 24}h`;
  }
  return `Vence en ${Math.floor(abs / 36e5)}:${p2(Math.floor(abs / 6e4) % 60)}:${p2(Math.floor(abs / 1e3) % 60)}`;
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
function teamAvatarsStack(ids, size = 'xs') {
  const list = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean);
  if (!list.length) return '';
  const shown = list.slice(0, 3);
  const extra = list.length - shown.length;
  return `<span class="av-stack">${shown.map((id) => teamAvatar(id, size)).join('')}${extra > 0 ? `<span class="av-more">+${extra}</span>` : ''}</span>`;
}
function assigneeNamesSummary(ids) {
  const list = (Array.isArray(ids) ? ids : []).map(String).filter(Boolean);
  if (!list.length) return 'Sin asignar';
  const names = list.map((id) => teamUser(id)?.name || '').filter(Boolean);
  return names.length ? names.join(', ') : 'Sin asignar';
}
function getStageWorkpackage(stageId) {
  if (!stageId || typeof WORKPACKAGES !== 'object' || !WORKPACKAGES) return [];
  return Array.isArray(WORKPACKAGES[stageId]) ? WORKPACKAGES[stageId] : [];
}
function missingWorkpackageItems(pid, stageId) {
  const items = getStageWorkpackage(stageId);
  if (!pid || !stageId || !items.length) return [];
  const existingKeys = new Set(
    TASKS.filter((t) => t.projectId === pid && t.templateKey).map((t) => t.templateKey)
  );
  return items.filter((it) => !existingKeys.has(`${stageId}:${it.id}`));
}
async function applyWorkpackageForStage(pid, stageId) {
  const missing = missingWorkpackageItems(pid, stageId);
  if (!missing.length) return 0;
  const tplKeyToTaskId = {};
  TASKS.filter((t) => t.projectId === pid && t.templateKey).forEach((t) => {
    tplKeyToTaskId[t.templateKey] = t.id;
  });
  const baseDate = new Date();
  const rows = missing.map((item) => {
    let due_date = null;
    if (item.offsetDays !== null && item.offsetDays !== '' && item.offsetDays !== undefined && Number.isFinite(Number(item.offsetDays))) {
      const dt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + Math.round(Number(item.offsetDays)), 12, 0, 0);
      const iso = localDateISO(dt);
      due_date = buildDueISO(iso, item.hasTime ? (item.defaultTime || '10:00') : '');
    }
    return {
      project_id: pid,
      assignee_id: null,
      name: item.name,
      description: '',
      status: 'pendiente',
      priority: 'media',
      due_date,
    };
  });
  const inserted = await sbInsertMany('tasks', rows);
  if (!inserted.length) return 0;
  const paired = [];
  for (let i = 0; i < Math.min(inserted.length, missing.length); i++) {
    const row = inserted[i];
    const item = missing[i];
    tplKeyToTaskId[`${stageId}:${item.id}`] = String(row.id);
    paired.push({ row, item });
  }
  const metaUpdates = {};
  for (const { row, item } of paired) {
    const rowId = String(row.id);
    metaUpdates[rowId] = {
      stageId,
      assigneeIds: [],
      dependsOnTaskId: item.dependsOn ? (tplKeyToTaskId[`${stageId}:${item.dependsOn}`] || null) : null,
      hasTime: !!item.hasTime,
      dueTime: (item.hasTime && row.due_date) ? (item.defaultTime || '10:00') : '',
      templateKey: `${stageId}:${item.id}`,
      completedAt: null,
      completedBy: null,
      completedByName: '',
    };
  }
  await patchTasksMeta(metaUpdates);
  const mapped = mapTasks(inserted, TASKS_META, PROJECTS);
  TASKS.push(...mapped);
  return mapped.length;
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
const SPARK_HEIGHTS = [36, 46, 42, 58, 52, 66, 60, 74, 68, 84, 78, 90, 86, 100];
function homeProjSparkHTML(proj) {
  const total = Math.max(STAGES.length, 1);
  const idx = Math.max(0, Number(proj.stageIdx) || 0);
  const nowIdx = Math.min(13, Math.max(0, Math.round(((idx + 1) / total) * 14) - 1));
  return `<div class="hp-spark" aria-hidden="true">${SPARK_HEIGHTS.map((h, i) => {
    const cls = i === nowIdx ? 'now' : (i < nowIdx ? 'done' : '');
    const barH = i > nowIdx ? Math.max(30, Math.round(h * 0.56)) : h;
    return `<i class="${cls}" style="height:${barH}%"></i>`;
  }).join('')}</div>`;
}
function arrowUpRightGlyph() {
  return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>`;
}
function stageSegs(proj) {
  if (!STAGES.length) return '';
  return `<div class="proj-card-segs" aria-hidden="true">${STAGES.map((s, i) => `<span class="proj-card-seg${i < proj.stageIdx ? ' on' : (i === proj.stageIdx ? ' now' : '')}"></span>`).join('')}</div>`;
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
    <button class="tcheck ${done ? 'done' : ''}" data-act="toggleTaskStatus" data-id="${t.id}" style="border-color:${done ? '' : statusColor(t.status)}" aria-label="${done ? 'Marcar pendiente' : 'Completar'} ${esc(t.name)}"></button>
    <div class="task-main">
      <div class="task-name ${done ? 'done' : ''}">${esc(t.name)}</div>
      <div class="task-meta">
        ${t.dueISO ? `<span class="meta-item ${t.dueCls || ''}">${icon('calendar', 'sm')}${esc(t.due)}</span>` : ''}
        ${proj ? `<span class="meta-item">${icon('folder', 'sm')}${esc(proj.name)}</span>` : ''}
      </div>
    </div>
    <div class="task-right">${teamAvatarsStack(t.assigneeIds, 'sm')}</div>
  </div>`;
}
function dueOrder(t) {
  if (t.status === 'completada') return 9e15 + (t.dueAt || 0);
  if (!t.dueISO) return 8e15;
  return t.dueAt || parseISODate(t.dueISO)?.getTime() || 8e15;
}
function duePill(t) {
  if (t.status === 'completada') return ['Hecha', 'done'];
  if (t.dueCls === 'overdue') return ['Vencida', 'overdue'];
  return [t.due || 'Sin fecha', t.due && t.due.startsWith('Hoy') ? 'today' : 'date'];
}
function spec(label, value) {
  return `<div class="spec-row"><span>${label}</span><strong>${esc(value)}</strong></div>`;
}

/* ---------- dock flotante: Inicio · Proyectos · Contactos · Complementos ---------- */
function googleMapsGlyph(size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" style="display:block;flex:0 0 auto">
    <path fill="#1A73E8" d="M12 2c-1.8 0-3.4.55-4.73 1.5l3.7 3.7a2.6 2.6 0 0 1 1.03-.2c1.44 0 2.6 1.16 2.6 2.6 0 .38-.08.73-.22 1.05l3.7 3.7C19.29 12.92 20 11.12 20 9.15 20 5.2 16.42 2 12 2z"/>
    <path fill="#EA4335" d="M7.27 3.5A7.96 7.96 0 0 0 4 9.15c0 1.48.41 2.86 1.12 4.05l5.85-5.85a2.6 2.6 0 0 0-1.57.01L7.27 3.5z"/>
    <path fill="#FBBC04" d="M5.12 13.2a13.7 13.7 0 0 0 2.62 3.35l4.38-4.38A2.6 2.6 0 0 1 9.4 9.6c0-.37.08-.72.22-1.03L5.12 13.2z"/>
    <path fill="#34A853" d="M18.08 14.35l-3.7-3.7a2.6 2.6 0 0 1-2.26 1.52l-4.38 4.38c1.6 1.72 3.28 3.6 3.73 5.13.11.39.53.44.73.17.64-.88 1.52-2.06 2.52-3.25 1.24-1.46 2.48-2.83 3.36-4.25z"/>
    <circle cx="12" cy="9.6" r="2.6" fill="#FFFFFF"/>
  </svg>`;
}
function kanbanGlyph() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="5" height="8" rx="1.5"/></svg>`;
}
function speedActions() {
  const list = [];
  if (can('contacts.create')) list.push({ id: 'contacto', label: 'Contacto', icon: 'person' });
  if (can('projects.create')) list.push({ id: 'proyecto', label: 'Proyecto', icon: 'folder' });
  if (can('tasks.write')) list.push({ id: 'tarea', label: 'Tarea', icon: 'checklist' });
  list.push({ id: 'ficha', label: 'Ficha técnica', icon: 'doc' });
  return list;
}
function dockHTML(active) {
  const scr = (active && active !== '') ? active : route().screen;
  const cur = scr === 'home' ? 'home'
    : ['projects', 'project', 'project-tasks', 'ficha', 'ficha-doc', 'design3d', 'task'].includes(scr) ? 'projects'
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
    ${actions.length ? `<div class="speed-wrap">
      ${state.speedOpen ? `<div class="speed-actions" role="menu" aria-label="Crear">${actions.map((a, i) => `<button class="speed-act" style="--d:${actions.length - 1 - i}" role="menuitem" data-act="speed:${a.id}"><span class="speed-chip" aria-hidden="true">${a.label}</span><span class="speed-circ">${icon(a.icon)}</span></button>`).join('')}</div>` : ''}
      <button class="dock-plus${state.speedOpen ? ' open' : ''}" data-act="speed" aria-haspopup="menu" aria-expanded="${state.speedOpen}" aria-label="Crear">${iconTint('plus', 'currentColor', 24)}</button>
    </div>` : ''}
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

function projWorkRow(t, i, extraAttrs = '') {
  const client = contactOfProject(t);
  return `<button class="gp-row proj-work-row" style="--i:${i}" data-act="project" data-id="${t.id}"${extraAttrs}>
    <div class="pw-head">
      <span class="pw-name">${esc(t.name)}</span>
      ${can('commercial.view') && t.approvedTotal > 0 ? `<span class="pw-money">${fmtMoney(t.approvedTotal)}</span>` : ''}
    </div>
    <div class="pw-meta">
      <span class="pw-stage"><i style="background:${esc(t.stageColor)}"></i>${esc(t.stageName)}</span>
      ${client ? `<span class="pw-sep">·</span><span class="pw-client">${esc(client.name)}</span>` : ''}
      ${t.delivery ? `<span class="pw-sep">·</span><span class="pw-date">${esc(fmtDateShort(t.delivery))}</span>` : ''}
    </div>
    ${stageSegs(t)}
  </button>`;
}

/* ---------- inicio ---------- */
function screenHome() {
  const scope = isAdminUser() ? (state.homeTaskScope === 'mine' ? 'mine' : 'all') : 'mine';
  const upcoming = visibleTasksForScope(TASKS, scope)
    .filter((t) => t.status !== 'completada' && !state.dismissedTasks.includes(t.id))
    .slice()
    .sort((x, y) => dueOrder(x) - dueOrder(y));
  const activeProjects = PROJECTS.filter((p) => p.active);
  return `<div class="screen anim-in" data-screen="home">
    <div class="scroll home-scroll" style="padding-bottom:124px">
      ${(() => {
        const nx = upcoming.find((t) => t.dueAt);
        if (!nx) return '';
        const ms = dueAtFor(nx) - Date.now();
        const zone = dueZone(ms);
        if (zone === 'zone-green') return '';
        return `<div class="due-wrap"><div class="due-bar ${zone}" data-task="${nx.id}">
          <button class="due-main" data-act="task" data-id="${nx.id}" aria-label="Abrir tarea ${esc(nx.name)}">
            <span class="due-clock" aria-hidden="true">${iconTint('timer', 'currentColor', 16)}</span>
            <span class="due-main-text"><span class="due-name">${esc(nx.name)}</span><span class="due-count" id="dueCount">${fmtRemaining(ms)}</span></span>
          </button>
          <button class="due-done" data-act="homeCheck" data-id="${nx.id}" aria-label="Marcar cumplida: ${esc(nx.name)}">${iconTint('check', 'currentColor', 13)}</button>
        </div></div>`;
      })()}

      <div class="sec-head">
        <h2>Tareas pendientes</h2>
        ${isAdminUser() ? `<div class="home-task-toggle" role="tablist" aria-label="Filtrar tareas">
          <button class="ht-btn${scope === 'mine' ? ' active' : ''}" data-act="homeTaskScope:mine" role="tab" aria-selected="${scope === 'mine'}">Mías</button>
          <button class="ht-btn${scope === 'all' ? ' active' : ''}" data-act="homeTaskScope:all" role="tab" aria-selected="${scope === 'all'}">Todas</button>
        </div>` : ''}
      </div>
      <div class="glass-panel action-panel tasks-home-panel">
        <div class="task-scroll next-timeline" id="nextTasks">
          ${upcoming.length ? upcoming.map((t, i) => {
            const proj = t.projectId ? findProject(t.projectId) : null;
            const blocking = getBlockingPrereq(t);
            const overdue = t.dueCls === 'overdue';
            const soon = !overdue && t.due && (t.due.startsWith('Hoy') || t.due.startsWith('Mañana'));
            return `<div class="next-row${blocking ? ' is-blocked' : ''}" style="--ti:${Math.min(i, 6)}" data-act="task" data-id="${t.id}">
              <button class="next-check${overdue ? ' overdue' : ''}${blocking ? ' is-blocked' : ''}" data-act="homeCheck" data-id="${t.id}" aria-pressed="false" aria-label="Completar ${esc(t.name)}"></button>
              <div class="next-main">
                <div class="next-name">${esc(t.name)}</div>
                ${blocking ? `<div class="next-prereq">${iconTint('lock', 'currentColor', 11)}<span>Requiere: ${esc(blocking.name)}</span></div>` : ''}
                <div class="next-chips">
                  ${proj ? `<span class="next-sel"><button class="proj-chip-btn" data-act="projPop:${t.id}" data-id="${t.id}" aria-haspopup="true" aria-expanded="${state.projPop === t.id}" aria-label="Proyecto: ${esc(proj.name)} · ${esc(proj.stageName)}"><span class="proj-chip-name">${esc(proj.name)}</span></button></span>` : '<span class="next-sel"></span>'}
                  <span class="next-chip${overdue ? ' is-overdue' : (soon ? ' is-soon' : '')}">${esc(overdue ? (t.hasTime && t.dueTime ? `Vencida · ${t.dueTime}` : 'Vencida') : (t.dueISO ? t.due : 'Sin fecha'))}</span>
                </div>
              </div>
            </div>`;
          }).join('') : `<div class="gp-empty">${scope === 'mine' ? 'Sin tareas asignadas' : 'Nada por aquí'}<span>Todo al día</span></div>`}
        </div>
        <div class="task-scroll-rail" id="taskScrollRail" aria-hidden="true"><span class="task-scroll-thumb" id="taskScrollThumb"></span></div>
      </div>

      <div class="sec-head">
        <h2>Proyectos en curso</h2>
      </div>
      ${activeProjects.length ? `
        <div class="home-proj-rail" id="gpRows">
          ${activeProjects.map((p, i) => {
            const client = contactOfProject(p);
            const leftFoot = can('commercial.view')
              ? (p.approvedTotal > 0 ? `<span class="hp-money">${fmtMoneyDisplayHTML(p.approvedTotal)}</span>` : `<span class="hp-unapproved">Sin aprobar</span>`)
              : `<span class="hp-prod-note">${esc(p.fechaInstalacion ? 'Instalación agendada' : (p.tipo || p.stageName))}</span>`;
            return `<button class="gp-row home-proj-card" style="--i:${i}" data-act="project" data-id="${p.id}">
              <span class="hp-top">
                <span class="hp-stage">${esc(p.stageName)}</span>
                <span class="hp-badge${i === 0 ? ' is-hot' : ''}">${arrowUpRightGlyph()}</span>
              </span>
              <span class="hp-titles">
                <span class="hp-name">${esc(p.name)}</span>
                <span class="hp-client">${esc(client ? client.name : (p.tipo || 'Sin cliente'))}</span>
              </span>
              ${homeProjSparkHTML(p)}
              <span class="hp-foot">
                ${leftFoot}
                <span class="hp-date">${esc(p.delivery ? fmtDateShort(p.delivery) : 'Sin fecha')}</span>
              </span>
            </button>`;
          }).join('')}
        </div>
        ${activeProjects.length > 1 ? `<div class="rail-dots" id="homeProjDots" aria-hidden="true">${activeProjects.map((_, i) => `<span${i === 0 ? ' class="active"' : ''}></span>`).join('')}</div>` : ''}
      ` : `<div class="glass-panel proj-home-panel"><div class="gp-empty">Sin proyectos en curso<span>Crea el primero con el botón +</span></div></div>`}
    </div>
    ${dockHTML('home')}
  </div>`;
}

/* ---------- proyectos ---------- */
function screenProjects() {
  const actuales = PROJECTS.filter((p) => p.active);
  const historicos = PROJECTS.filter((p) => !p.active).slice().sort((a, b) => (parseISODate(b.fechaInstalacion)?.getTime() || 0) - (parseISODate(a.fechaInstalacion)?.getTime() || 0));
  const activeTab = state.projListTab === 1 ? 1 : 0;
  const renderPane = (key, items, emptyTitle, emptySub) => {
    if (!items.length) {
      return `<div class="proj-page proj-list-page" data-group="${key}">
        <div class="glass-panel proj-list-panel"><div class="gp-empty">${emptyTitle}<span>${emptySub}</span></div></div>
      </div>`;
    }
    const rows = items.map((t, i) => {
      const client = contactOfProject(t);
      const info = `${t.name} ${client ? client.name : ''} ${t.stageName}`.toLowerCase();
      return projWorkRow(t, i + 1, ` data-kind="${key}" data-longpress="project" data-search="${esc(info)}"`);
    }).join('');
    return `<div class="proj-page proj-list-page" data-group="${key}">
      <div class="glass-panel proj-list-panel">
        <div class="gp-rows home-rows">${rows}</div>
      </div>
      <div class="list-meta-foot"><span>${items.length} ${key === 'actuales' ? (items.length === 1 ? 'proyecto actual' : 'proyectos actuales') : (items.length === 1 ? 'proyecto histórico' : 'proyectos históricos')}</span><span>${esc(WORKSPACE.name)}</span></div>
    </div>`;
  };
  return `<div class="screen anim-in" data-screen="projects">
    <div class="screen-bar proj-screen-bar">
      <div class="gp-title">Proyectos</div>
      <span class="grow"></span>
      ${xSearchHTML('projFilter', 'Buscar proyectos', 'Buscar proyectos…')}
      ${can('projects.create') ? `<button class="icon-btn" data-act="sheet:new-project" aria-label="Nuevo proyecto">${icon('plus')}</button>` : ''}
    </div>
    <div class="proj-tabs proj-list-tabs" role="tablist" aria-label="Filtrar proyectos">
      <span class="proj-list-indicator${activeTab === 1 ? ' is-hist' : ''}" id="projListIndicator" aria-hidden="true"></span>
      <button class="proj-tab${activeTab === 0 ? ' active' : ''}" role="tab" aria-selected="${activeTab === 0}" data-projlisttab="0">Actuales</button>
      <button class="proj-tab${activeTab === 1 ? ' active' : ''}" role="tab" aria-selected="${activeTab === 1}" data-projlisttab="1">Históricos</button>
    </div>
    <div class="proj-swipe proj-list-swipe" id="projListSwipe">
      ${renderPane('actuales', actuales, 'Sin proyectos actuales', 'Crea tu primer proyecto con el botón +')}
      ${renderPane('historicos', historicos, 'Sin proyectos históricos', 'Los proyectos cerrados o instalados aparecerán aquí')}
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
            ${c.url ? `<a class="file-main" href="${esc(c.url)}" target="_blank" rel="noopener"><span class="doc-tile doc-tile--contract">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(p.name)} · ${esc(c.filename)}${c.signedDate ? ' · ' + esc(fmtDateCL(c.signedDate)) : ''}</span></span></a>` : `<button class="file-main" data-act="openContract" data-id="${c.id}"><span class="doc-tile doc-tile--contract">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(c.title)}</span><span class="doc-sub">${esc(p.name)} · ${esc(c.filename)}</span></span></button>`}
            ${icon('download', 'sm')}
          </div>`).join('')}
        </div>` : ''}
      ${quotes.length ? `${secTitle('Cotizaciones')}
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${quotes.map(({ p, q }) => `<button class="doc-row" data-act="openQuotePdf" data-id="${q.id}">
            <span class="doc-tile doc-tile--quote">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(q.numero || 'Cotización')} · ${esc(q.concepto)}</span><span class="doc-sub">${esc(p.name)}${q.filename ? ' · ' + esc(q.filename) : ''}</span></span>
            ${icon('download', 'sm')}
          </button>`).join('')}
        </div>` : ''}
      ${designs.length ? `${secTitle('Diseños 3D')}
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${designs.map(({ p, d }) => `<div class="doc-row">
            ${d.url ? `<a class="file-main" href="${esc(d.url)}" target="_blank" rel="noopener" download="${esc(d.filename)}"><span class="doc-tile doc-tile--3d">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(d.filename)}</span><span class="doc-sub">${esc(p.name)}</span></span></a>` : `<button class="file-main" data-act="openDesign" data-id="${d.id}"><span class="doc-tile doc-tile--3d">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(d.filename)}</span><span class="doc-sub">${esc(p.name)}</span></span></button>`}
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
          const wpCount = getStageWorkpackage(s.id).length;
          return `<div class="stage-card">
            <div class="stage-row">
              <label class="stage-color" style="--sc:${esc(s.color)}" aria-label="Color de ${esc(s.name)}"><input type="color" value="${esc(s.color)}" data-stage-color="${esc(s.id)}"></label>
              <input class="stage-name-input" value="${esc(s.name)}" data-stage-name="${esc(s.id)}" aria-label="Nombre de la etapa">
              <span class="tiny dim" style="flex:0 0 auto">${n} proy.</span>
              <button class="icon-btn sm" data-act="stageUp" data-id="${esc(s.id)}" aria-label="Subir etapa" ${i === 0 ? 'disabled' : ''}>${icon('chevronUp', 'sm')}</button>
              <button class="icon-btn sm" data-act="stageDown" data-id="${esc(s.id)}" aria-label="Bajar etapa" ${i === STAGES.length - 1 ? 'disabled' : ''}>${icon('chevronDown', 'sm')}</button>
              <button class="icon-btn sm" data-act="stageDelete" data-id="${esc(s.id)}" aria-label="Eliminar etapa">${icon('trash', 'sm')}</button>
            </div>
            <button class="stage-wp-btn" data-act="openStageWp" data-id="${esc(s.id)}" aria-label="Editar workpackage de ${esc(s.name)}">
              <span class="stage-wp-lbl">${iconTint('checklist', 'currentColor', 14)}Workpackage · ${wpCount} ${wpCount === 1 ? 'tarea base' : 'tareas base'}</span>
              ${icon('chevronRight', 'xs')}
            </button>
          </div>`;
        }).join('')}
      </div>
      <div class="stage-add" style="margin-top:16px">
        <label class="stage-color" style="--sc:#7B68EE" aria-label="Color de la nueva etapa"><input type="color" id="newStageColor" value="#7B68EE"></label>
        <input class="text-input stage-new-input" id="newStageName" placeholder="Nombre de la nueva etapa" aria-label="Nombre de la nueva etapa">
        <button class="btn-primary stage-add-btn" data-act="addStage">Añadir</button>
      </div>
      <p class="small muted" style="margin-top:14px">El orden se guarda al subir o bajar etapas. Toca <strong>Workpackage</strong> en cualquier etapa para configurar las tareas base que se generan al entrar un proyecto.</p>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- editor de workpackage por etapa (solo admin) ---------- */
function screenStageWorkpackage(r) {
  if (!can('stages.edit')) {
    return `<div class="screen anim-in" data-screen="stage-workpackage">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Workpackage</div></div>
      <div class="scroll" style="padding:14px 16px 124px"><div class="gp-empty">Solo administradores<span>Esta sección es exclusiva del rol admin</span></div></div>
      ${dockHTML('settings')}
    </div>`;
  }
  const stageId = r.id || state.wpStageId || STAGES[0]?.id;
  const stage = STAGES.find((s) => s.id === stageId);
  if (!stage) {
    return `<div class="screen anim-in" data-screen="stage-workpackage">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Workpackage</div></div>
      <div class="scroll" style="padding:14px 16px 124px"><div class="gp-empty">Etapa no encontrada<span>Vuelve al editor de etapas</span></div></div>
      ${dockHTML('settings')}
    </div>`;
  }
  const items = getStageWorkpackage(stage.id);
  const byId = {};
  items.forEach((it) => { byId[it.id] = it; });
  const hasDefaults = typeof DEFAULT_WORKPACKAGES === 'object' && Array.isArray(DEFAULT_WORKPACKAGES[stage.id]) && DEFAULT_WORKPACKAGES[stage.id].length > 0;
  return `<div class="screen anim-in" data-screen="stage-workpackage">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis">
        <div class="title-md ellipsis">Workpackage</div>
        <div class="tiny muted ellipsis"><span class="stage-inline-dot" style="background:${esc(stage.color)};display:inline-block;vertical-align:middle;margin-right:5px"></span>${esc(stage.name)}</div>
      </div>
      <button class="icon-btn" data-act="addWpItem" data-stage="${esc(stage.id)}" aria-label="Agregar tarea base">${icon('plus')}</button>
    </div>
    <div class="scroll" style="padding:10px 16px 124px">
      <p class="small muted" style="margin:0 0 12px">Estas tareas se crean automáticamente cuando un proyecto entra a <strong>${esc(stage.name)}</strong> (sin duplicar si regresa).</p>
      ${items.length ? `<div class="wp-tpl-list">
        ${items.map((it, i) => {
          const dep = it.dependsOn ? byId[it.dependsOn] : null;
          return `<div class="wp-tpl-card">
            <div class="wp-tpl-main">
              <div class="wp-tpl-head">
                <span class="wp-tpl-idx">${i + 1}</span>
                <span class="wp-tpl-name">${esc(it.name)}</span>
              </div>
              <div class="wp-tpl-chips">
                <span class="pt-chip">${it.offsetDays !== null && it.offsetDays !== undefined ? `+${it.offsetDays} ${it.offsetDays === 1 ? 'día' : 'días'}` : 'Sin fecha'}</span>
                ${it.hasTime ? `<span class="pt-chip">${iconTint('clock', 'currentColor', 11)}${esc(it.defaultTime || '10:00')}</span>` : ''}
                ${dep ? `<span class="pt-chip is-dep">${iconTint('lock', 'currentColor', 11)}Requiere: ${esc(dep.name)}</span>` : ''}
              </div>
            </div>
            <div class="wp-tpl-acts">
              <button class="icon-btn sm" data-act="wpItemUp" data-stage="${esc(stage.id)}" data-id="${esc(it.id)}" aria-label="Subir" ${i === 0 ? 'disabled' : ''}>${icon('chevronUp', 'sm')}</button>
              <button class="icon-btn sm" data-act="wpItemDown" data-stage="${esc(stage.id)}" data-id="${esc(it.id)}" aria-label="Bajar" ${i === items.length - 1 ? 'disabled' : ''}>${icon('chevronDown', 'sm')}</button>
              <button class="icon-btn sm" data-act="editWpItem" data-stage="${esc(stage.id)}" data-id="${esc(it.id)}" aria-label="Editar">${icon('edit', 'sm')}</button>
              <button class="icon-btn sm" data-act="deleteWpItem" data-stage="${esc(stage.id)}" data-id="${esc(it.id)}" aria-label="Eliminar">${icon('trash', 'sm')}</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div class="glass-panel"><div class="gp-empty">Sin tareas base<span>Agrega la primera tarea para esta etapa</span></div></div>`}
      <button class="btn-primary" style="margin-top:14px" data-act="addWpItem" data-stage="${esc(stage.id)}">Agregar tarea base</button>
      ${hasDefaults ? `<button class="del-cancel" style="width:100%;margin-top:8px" data-act="resetStageWp" data-stage="${esc(stage.id)}">Restaurar plantilla sugerida</button>` : ''}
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
    <div class="scroll" style="padding-bottom:124px;display:flex;flex-direction:column">
      <div class="screen-bar">
        <div class="gp-title">Contactos</div>
        <span class="grow"></span>
        ${xSearchHTML('contactSearch', 'Buscar contactos', 'Buscar contactos')}
        ${can('contacts.create') ? `<button class="icon-btn" data-act="sheet:new-contact" aria-label="Nuevo contacto">${icon('personAdd')}</button>` : ''}
      </div>
      <div id="contactList">
        ${ordered.map((g) => `<div class="contact-group">
          <div class="sec-head"><h2>${esc(g.label)}</h2><span>${g.items.length}</span></div>
          <div class="glass-panel contact-group-panel">
            ${g.items.map((c, i) => `<button class="gp-row" style="--i:${i}" data-act="contact" data-id="${c.id}" data-longpress="contact" data-search="${esc(`${c.name} ${c.company} ${c.phone} ${c.rut} ${c.email}`.toLowerCase())}">
              ${contactAvatar(c, 'gp-avatar')}
              <span class="gp-main"><span class="gp-name">${esc(c.name)}</span><span class="gp-sub">${esc(c.company || c.phone || 'Cliente')}</span></span>
              <span class="gp-chev">${icon('chevronRight', 'sm')}</span>
            </button>`).join('')}
          </div>
        </div>`).join('')}
        <div class="gp-empty" id="contactEmpty" hidden>Nada por aquí<span>Prueba con otro nombre</span></div>
      </div>
      <div class="list-meta-foot"><span id="contactCountL">${CONTACTS.length} contactos · ${esc(WORKSPACE.name)}</span><span>${esc(WORKSPACE.name)}</span></div>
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
  const fullAddr = [c.address, c.city].filter(Boolean).join(', ');
  const specRows = [
    c.rut ? spec('RUT', fmtRUT(c.rut)) : '',
    c.email ? spec('Correo', c.email) : '',
    fullAddr ? `<div class="spec-row"><span>Dirección</span><strong class="spec-addr">${esc(fullAddr)} <button class="gmap-badge spec-maps-btn" data-act="openMaps" data-q="${esc(fullAddr)}" aria-label="Abrir dirección en Google Maps">${googleMapsGlyph(16)}</button></strong></div>` : '',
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
      <div class="proj-segs" role="progressbar" aria-valuenow="${proj.stageIdx + 1}" aria-valuemin="1" aria-valuemax="${Math.max(STAGES.length, 1)}" aria-label="Etapa actual: ${esc(proj.stageName)}">${STAGES.map((s, i) => `<span class="proj-seg${i < proj.stageIdx ? ' on' : (i === proj.stageIdx ? ' now' : '')}"></span>`).join('')}</div>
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
            const mapsBtn = addr ? `<span class="gmap-badge spec-maps-btn" data-act="openMaps" data-q="${esc(addr)}" role="button" aria-label="Abrir dirección en Google Maps">${googleMapsGlyph(16)}</span>` : '';
            return canEdit
              ? `<button class="spec-row spec-link" data-act="inlineEdit" data-field="address" data-type="text" data-label="Dirección" data-kid="${key}" data-value="${esc(addr)}" aria-label="Editar dirección: ${esc(addr || 'Sin dirección')}"><span>Dirección</span><strong class="spec-addr"><span class="ie-val">${esc(addr || 'Sin dirección')}</span>${mapsBtn}</strong></button>`
              : `<div class="spec-row"><span>Dirección</span><strong class="spec-addr">${esc(addr || 'Sin dirección')}${mapsBtn}</strong></div>`;
          })()}
          ${ieRow('fechaVisita', 'Fecha de visita', proj.fechaVisita || '', proj.fechaVisita ? fmtDateCL(proj.fechaVisita) : '—', 'date')}
          ${ieRow('fechaInstalacion', 'Fecha de instalación', proj.fechaInstalacion || '', proj.fechaInstalacion ? fmtDateCL(proj.fechaInstalacion) : '—', 'date')}
        </div>
        ${(() => {
          const visPending = visibleTasksForScope(TASKS.filter((t) => t.projectId === proj.id && t.status !== 'completada'), 'all');
          const curPending = visPending.filter((t) => t.stageId === proj.stageId);
          const otherCount = visPending.length - curPending.length;
          const hasOverdue = visPending.some((t) => t.dueCls === 'overdue');
          const sub = visPending.length === 0
            ? 'Al día · sin tareas pendientes'
            : `${curPending.length} ${curPending.length === 1 ? 'pendiente' : 'pendientes'} en esta etapa${otherCount > 0 ? ` · ${otherCount} en otras` : ''}`;
          return `<div class="glass-panel wp-entry-card">
            <button class="doc-row" data-act="openProjectTasks" data-id="${proj.id}" data-kid="${key}" aria-label="Abrir tareas de ${esc(proj.name)}">
              <span class="doc-tile wp-entry-tile" style="color:${esc(proj.stageColor || '#7B68EE')}">${iconTint('checklist', 'currentColor', 18)}</span>
              <span class="gp-main">
                <span class="doc-name">Tareas · ${esc(proj.stageName)}</span>
                <span class="doc-sub">${esc(sub)}</span>
              </span>
              ${visPending.length > 0 ? `<span class="wp-count-pill${hasOverdue ? ' is-overdue' : ''}">${visPending.length}</span>` : ''}
              ${icon('chevronRight', 'sm')}
            </button>
          </div>`;
        })()}
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Documentos</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          <button class="doc-row" data-act="ficha" data-kid="${key}" data-id="${key}">
            <span class="doc-tile doc-tile--ficha">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Ficha técnica</span><span class="doc-sub">${(() => {
              const fl = FICHAS_BY_PROJECT[key] || [];
              if (fl.length) return `${fl.length} ${fl.length === 1 ? 'ficha' : 'fichas'} · ${esc(fl.slice(0, 2).map((x) => FW_TIPO_LABEL[x.tipo] || x.tipo).join(', '))}`;
              return hasFicha ? 'Datos generales · Añadir ambiente' : 'Sin fichas · Cotizar en terreno';
            })()}</span></span>
            ${icon('chevronRight', 'sm')}
          </button>
          <button class="doc-row" data-act="design3d" data-kid="${key}" data-id="${key}">
            <span class="doc-tile doc-tile--3d">${iconTint('box', 'currentColor', 18)}</span>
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
        <div class="glass-panel commercial-panel">
          <div class="money-label">Total cotizaciones aprobadas</div>
          <div class="money-big">${fmtMoney(proj.approvedTotal)}</div>
          <div class="money-grid">
            <div class="money-cell"><span>Neto aprobado</span><strong>${fmtMoney(proj.approvedNeto)}</strong></div>
            <div class="money-cell"><span>IVA 19 %</span><strong>${fmtMoney(proj.approvedIva)}</strong></div>
          </div>
          <div class="money-total-row"><span>Total bruto</span><strong>${fmtMoney(proj.approvedTotal)}</strong></div>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Cotizaciones</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${quotes.length ? quotes.map((q) => { const m = quoteStateMeta(q.estado); return `<button class="doc-row" data-act="editQuote" data-kid="${key}" data-qid="${q.id}">
            <span class="doc-tile doc-tile--quote">${iconTint('doc', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">${esc(q.numero || 'Cotización')} · ${esc(q.concepto)}</span><span class="doc-sub">Neto ${fmtMoney(q.neto)} · IVA ${fmtMoney(q.iva)} · Total ${fmtMoney(q.total)}${q.fecha ? ' · ' + esc(fmtDateShort(q.fecha)) : ''}</span></span>
            <span class="pill gp-pill ${m.cls}">${m.label}</span>
            ${q.storagePath ? `<span class="icon-btn sm" data-act="openQuotePdf" data-id="${q.id}" role="button" aria-label="Abrir PDF de la cotización">${icon('download', 'sm')}</span>` : ''}
          </button>`; }).join('') : '<div class="doc-row" style="cursor:default"><span class="gp-main"><span class="doc-name">Sin cotizaciones</span><span class="doc-sub">Añade la primera cotización del proyecto</span></span></div>'}
          <button class="doc-row doc-row--action" data-act="addQuote" data-kid="${key}">
            <span class="doc-tile doc-tile--action">${iconTint('plus', 'currentColor', 18)}</span>
            <span class="gp-main"><span class="doc-name">Añadir cotización</span><span class="doc-sub">PDF externo · neto + IVA 19 %</span></span>
          </button>
        </div>
        <div class="gp-sec" style="margin-top:18px;text-transform:none;letter-spacing:0;font-size:15px;font-weight:700;color:var(--text)">Contratos</div>
        <div class="glass-panel" style="padding:4px 16px;margin-top:8px">
          ${contracts.length ? contracts.map((ct) => `<div class="doc-row">
            ${ct.url ? `<a class="file-main" href="${esc(ct.url)}" target="_blank" rel="noopener"><span class="doc-tile doc-tile--contract">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(ct.title)}</span><span class="doc-sub">${esc(ct.filename)}${ct.signedDate ? ' · ' + esc(fmtDateCL(ct.signedDate)) : ''}</span></span></a>` : `<button class="file-main" data-act="openContract" data-id="${ct.id}"><span class="doc-tile doc-tile--contract">${iconTint('checklist', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(ct.title)}</span><span class="doc-sub">${esc(ct.filename)}</span></span></button>`}
            <span class="icon-btn sm" data-act="delContractAsk" data-id="${ct.id}" data-kid="${key}" role="button" aria-label="Eliminar contrato">${icon('trash', 'sm')}</span>
          </div>`).join('') : '<div class="doc-row" style="cursor:default"><span class="gp-main"><span class="doc-name">Sin contratos</span><span class="doc-sub">Sube el PDF firmado externo</span></span></div>'}
          <button class="doc-row doc-row--action" data-act="uploadContract">
            <span class="doc-tile doc-tile--action">${iconTint('upload', 'currentColor', 18)}</span>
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
          <div class="ficha-row"><span>Dirección</span><strong class="spec-addr">${esc(proj.address || '—')}${proj.address ? ` <span class="gmap-badge spec-maps-btn" data-act="openMaps" data-q="${esc(proj.address)}" role="button" aria-label="Abrir dirección en Google Maps">${googleMapsGlyph(16)}</span>` : ''}</strong></div>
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
        ${f.url ? `<a class="file-main" href="${esc(f.url)}" target="_blank" rel="noopener" download="${esc(f.filename)}"><span class="doc-tile doc-tile--3d">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(f.filename)}</span><span class="doc-sub">Toca para descargar</span></span></a>` : `<button class="file-main" data-act="openDesign" data-id="${f.id}"><span class="doc-tile doc-tile--3d">${iconTint('box', 'currentColor', 18)}</span><span class="gp-main"><span class="doc-name">${esc(f.filename)}</span><span class="doc-sub">Toca para abrir</span></span></button>`}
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

/* ---------- tareas del proyecto (workpackage por etapa) ---------- */
function projectTaskRowHTML(t) {
  const blocking = getBlockingPrereq(t);
  const overdue = t.dueCls === 'overdue';
  const soon = !overdue && t.due && (t.due.startsWith('Hoy') || t.due.startsWith('Mañana'));
  const hasAssignees = Array.isArray(t.assigneeIds) && t.assigneeIds.length > 0;
  return `<div class="pt-row${blocking ? ' is-blocked' : ''}" data-act="task" data-id="${t.id}">
    <button class="next-check${overdue ? ' overdue' : ''}${blocking ? ' is-blocked' : ''}" data-act="homeCheck" data-id="${t.id}" aria-pressed="false" aria-label="Completar ${esc(t.name)}"></button>
    <div class="pt-main">
      <div class="pt-name">${esc(t.name)}</div>
      ${blocking ? `<div class="pt-prereq-tag">${iconTint('lock', 'currentColor', 11)}<span>Requiere: ${esc(blocking.name)}</span></div>` : ''}
      <div class="pt-meta">
        <span class="next-chip${overdue ? ' is-overdue' : (soon ? ' is-soon' : '')}">${esc(overdue ? (t.hasTime && t.dueTime ? `Vencida · ${t.dueTime}` : 'Vencida') : (t.dueISO ? t.due : 'Sin fecha'))}</span>
        ${hasAssignees ? teamAvatarsStack(t.assigneeIds, 'xs') : '<span class="pt-unassigned">Sin asignar</span>'}
      </div>
    </div>
    ${icon('chevronRight', 'xs')}
  </div>`;
}
function screenProjectTasks(r) {
  const proj = findProject(r.kid, r.id);
  if (!proj) return `<div class="screen anim-in" data-screen="project-tasks"><div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin proyecto<span>Vuelve a Proyectos</span></div></div>${dockHTML('projects')}</div>`;
  const allVisible = visibleTasksForScope(TASKS.filter((t) => t.projectId === proj.id), 'all');
  const pending = allVisible.filter((t) => t.status !== 'completada').slice().sort((a, b) => dueOrder(a) - dueOrder(b));
  const showHistoryToggle = can('tasks.history');
  const completed = showHistoryToggle
    ? TASKS.filter((t) => t.projectId === proj.id && t.status === 'completada')
        .slice()
        .sort((a, b) => (parseISODate(b.completedAt)?.getTime() || 0) - (parseISODate(a.completedAt)?.getTime() || 0))
    : [];
  const viewMode = (showHistoryToggle && state.projTasksView === 'history') ? 'history' : 'active';
  const curTasks = pending.filter((t) => t.stageId === proj.stageId);
  const missingWp = can('stages.edit') ? missingWorkpackageItems(proj.id, proj.stageId) : [];
  const otherGroups = [];
  STAGES.forEach((st) => {
    if (st.id === proj.stageId) return;
    const list = pending.filter((t) => t.stageId === st.id);
    if (list.length) otherGroups.push({ id: st.id, name: st.name, color: st.color, list });
  });
  const ungrouped = pending.filter((t) => !t.stageId || (t.stageId !== proj.stageId && !STAGES.some((s) => s.id === t.stageId)));
  if (ungrouped.length) otherGroups.push({ id: '_none', name: 'Sin etapa específica', color: '#9AA1AC', list: ungrouped });

  return `<div class="screen anim-in" data-screen="project-tasks">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis">
        <div class="title-md ellipsis">Tareas</div>
        <div class="tiny muted ellipsis">${esc(proj.name)}</div>
      </div>
      ${showHistoryToggle ? `<button class="pt-hist-btn${viewMode === 'history' ? ' active' : ''}" data-act="toggleProjTasksView" aria-pressed="${viewMode === 'history'}">${iconTint(viewMode === 'history' ? 'checklist' : 'history', 'currentColor', 13)}<span>${viewMode === 'history' ? `Pendientes (${pending.length})` : `Historial (${completed.length})`}</span></button>` : ''}
      ${can('tasks.write') ? `<button class="icon-btn" data-act="newProjectTask" data-id="${proj.id}" aria-label="Nueva tarea">${icon('plus')}</button>` : ''}
    </div>
    <div class="scroll" style="padding:10px 16px 124px">
      ${viewMode === 'active' ? `
        <div class="pt-stage-head">
          <span class="stage-inline-dot" style="background:${esc(proj.stageColor || '#7B68EE')}"></span>
          <strong>${esc(proj.stageName)}</strong>
          <span class="pt-badge">Etapa actual</span>
          <span class="grow"></span>
          <span class="tiny muted">${curTasks.length}</span>
        </div>
        ${missingWp.length ? `<button class="pt-load-wp" data-act="applyStageWp" data-id="${proj.id}" data-stage="${esc(proj.stageId)}">${iconTint('checklist', 'currentColor', 14)}Cargar workpackage (+${missingWp.length})</button>` : ''}
        ${curTasks.length ? `<div class="glass-panel pt-list">${curTasks.map(projectTaskRowHTML).join('')}</div>`
          : `<div class="glass-panel pt-empty-box"><div class="gp-empty">Al día en ${esc(proj.stageName)}<span>${can('tasks.write') ? 'Toca + para agregar una tarea puntual' : 'No tienes tareas pendientes en esta etapa'}</span></div></div>`}
        ${otherGroups.length ? `<div class="pt-others">
          <div class="eyebrow" style="margin:18px 0 8px">Otras etapas</div>
          ${otherGroups.map((g) => `<details class="pt-stage-details">
            <summary>
              <span class="stage-inline-dot" style="background:${esc(g.color)}"></span>
              <span class="pt-sum-name">${esc(g.name)}</span>
              <span class="wp-count-pill">${g.list.length}</span>
              ${icon('chevronDown', 'xs')}
            </summary>
            <div class="pt-list pt-list-inner">${g.list.map(projectTaskRowHTML).join('')}</div>
          </details>`).join('')}
        </div>` : ''}
        ${completed.length ? `<div class="pt-done-divider" role="separator"><span>Tareas completadas</span></div>
        <div class="glass-panel pt-list pt-done-list">
          ${completed.map((t) => {
            const st = t.stageId ? STAGES.find((s) => s.id === t.stageId) : null;
            return `<div class="pt-hist-row">
              <span class="pt-hist-ic">${iconTint('checkCircle', '#00B871', 16)}</span>
              <div class="pt-main" data-act="task" data-id="${t.id}">
                <div class="pt-name done">${esc(t.name)}</div>
                <div class="pt-hist-sub">${st ? `<span class="pt-chip">${esc(st.name)}</span> ` : ''}${esc(fmtDateTimeCL(t.completedAt))}${t.completedByName ? ` · ${esc(t.completedByName)}` : ''}</div>
              </div>
              ${showHistoryToggle ? `<button class="pt-restore-btn" data-act="restoreTask" data-id="${t.id}" aria-label="Restaurar ${esc(t.name)}">${iconTint('undo', 'currentColor', 13)}<span>Restaurar</span></button>` : ''}
            </div>`;
          }).join('')}
        </div>` : ''}
      ` : `
        <div class="pt-stage-head">
          ${iconTint('history', 'currentColor', 14)}
          <strong>Historial de completadas</strong>
          <span class="grow"></span>
          <span class="tiny muted">${completed.length}</span>
        </div>
        ${completed.length ? `<div class="glass-panel pt-list">
          ${completed.map((t) => {
            const st = t.stageId ? STAGES.find((s) => s.id === t.stageId) : null;
            return `<div class="pt-hist-row">
              <span class="pt-hist-ic">${iconTint('checkCircle', '#00B871', 18)}</span>
              <div class="pt-main" data-act="task" data-id="${t.id}">
                <div class="pt-name done">${esc(t.name)}</div>
                <div class="pt-hist-sub">${st ? `<span class="pt-chip">${esc(st.name)}</span> ` : ''}Completada ${esc(fmtDateTimeCL(t.completedAt))}${t.completedByName ? ` · ${esc(t.completedByName)}` : ''}</div>
              </div>
              <button class="pt-restore-btn" data-act="restoreTask" data-id="${t.id}" aria-label="Restaurar ${esc(t.name)}">${iconTint('undo', 'currentColor', 13)}<span>Restaurar</span></button>
            </div>`;
          }).join('')}
        </div>` : `<div class="glass-panel pt-empty-box"><div class="gp-empty">Sin tareas completadas<span>Cuando alguien complete una tarea aparecerá aquí con fecha y hora</span></div></div>`}
      `}
    </div>
    ${dockHTML('projects')}
  </div>`;
}

/* ---------- tarea ---------- */
function screenTask(r) {
  const t = TASKS.find((x) => x.id === (r.id || state.taskId)) || null;
  if (!t) return `<div class="screen anim-in" data-screen="task"><div class="scroll" style="padding:24px 16px"><div class="gp-empty">Sin tarea<span>Vuelve a Inicio</span></div></div>${dockHTML('home')}</div>`;
  const proj = t.projectId ? findProject(t.projectId) : null;
  const st = t.stageId ? STAGES.find((s) => s.id === t.stageId) : null;
  const prereq = t.dependsOnTaskId ? TASKS.find((x) => x.id === t.dependsOnTaskId) : null;
  const done = t.status === 'completada';
  const canEdit = can('tasks.write');
  const canDel = can('tasks.delete');
  const canRestore = can('tasks.history');
  return `<div class="screen anim-in" data-screen="task">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="grow ellipsis small bold muted">${esc(proj ? proj.name : 'Tarea')}</div>
      ${canEdit ? `<button class="icon-btn" data-act="editTask" data-id="${t.id}" aria-label="Editar tarea">${icon('edit')}</button>` : ''}
      ${canDel ? `<button class="icon-btn" data-act="deleteTaskAsk" data-id="${t.id}" aria-label="Eliminar tarea">${icon('trash')}</button>` : ''}
    </div>
    <div class="scroll" style="padding-bottom:124px">
      <div class="task-head">
        <div class="row between">
          ${statusPill(t.status)}
          <div class="row" style="gap:6px">${teamAvatarsStack(t.assigneeIds, 'sm')}</div>
        </div>
        <div class="task-title">${esc(t.name)}</div>
      </div>
      <div class="field-row"><span class="field-ico" style="--fc:#38BDF8">${iconTint('people', 'currentColor', 18)}</span><span class="field-label">Responsables</span>
        <span class="field-value">${t.assigneeIds && t.assigneeIds.length ? `${teamAvatarsStack(t.assigneeIds, 'xs')}<span class="muted small ellipsis">${esc(assigneeNamesSummary(t.assigneeIds))}</span>` : '<span class="muted small">Sin asignar</span>'}</span></div>
      <div class="field-row"><span class="field-ico" style="--fc:${t.dueCls === 'overdue' ? '#F43F5E' : '#F59E0B'}">${iconTint('calendar', 'currentColor', 18)}</span><span class="field-label">Vencimiento</span>
        <span class="field-value ${t.dueCls || ''}" style="${t.dueCls ? 'color:var(--red)' : ''}">${t.dueISO ? esc(fmtDateCL(t.dueISO) + (t.hasTime && t.dueTime ? ` · ${t.dueTime}` : '')) : 'Sin fecha'}</span></div>
      <div class="field-row"><span class="field-ico" style="--fc:#FF9F1C">${iconTint('folder', 'currentColor', 18)}</span><span class="field-label">Proyecto</span>
        ${proj ? `<button class="field-value" data-act="project" data-id="${proj.id}" style="background:none;border:0;color:var(--purple);font-weight:650">${esc(proj.name)}</button>` : '<span class="field-value muted">Sin proyecto</span>'}</div>
      ${st ? `<div class="field-row"><span class="field-ico" style="--fc:${esc(st.color || '#7B68EE')}">${iconTint('layers', 'currentColor', 18)}</span><span class="field-label">Etapa</span>
        <span class="field-value"><span class="stage-inline"><span class="stage-inline-dot" style="background:${esc(st.color)}"></span>${esc(st.name)}</span></span></div>` : ''}
      ${prereq ? `<div class="field-row"><span class="field-ico" style="--fc:${prereq.status === 'completada' ? '#10B981' : '#F59E0B'}">${iconTint(prereq.status === 'completada' ? 'checkCircle' : 'lock', 'currentColor', 18)}</span><span class="field-label">Prerequisito</span>
        <button class="field-value" data-act="task" data-id="${prereq.id}" style="background:none;border:0;color:var(--text);font-weight:600;text-align:right"><span class="ellipsis">${esc(prereq.name)}</span> ${statusPill(prereq.status, true)}</button></div>` : ''}
      ${done ? `<div class="field-row"><span class="field-ico" style="--fc:#10B981">${iconTint('history', 'currentColor', 18)}</span><span class="field-label">Completada</span>
        <span class="field-value small muted">${esc(fmtDateTimeCL(t.completedAt))}${t.completedByName ? ` · ${esc(t.completedByName)}` : ''}</span></div>` : ''}

      <div class="divider" style="margin:14px 16px"></div>
      <div class="pad"><div class="eyebrow" style="margin-bottom:6px">Descripción</div></div>
      <div class="desc">${t.description ? String(t.description).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '<p class="muted">Sin descripción</p>'}</div>

      <div class="pad" style="padding-top:18px">
        ${!done ? `<button class="btn-primary" data-act="toggleTaskStatus" data-id="${t.id}">Marcar completada</button>`
          : (canRestore ? `<button class="btn-primary" data-act="restoreTask" data-id="${t.id}">Restaurar tarea</button>` : '')}
      </div>
      <div style="height:10px"></div>
    </div>
    ${dockHTML(proj ? 'projects' : 'home')}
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
        <div class="grow"><div class="title-sm">${esc(prof.name)}</div><div class="small muted">${esc(prof.email)} · ${esc(state.session ? roleDisplayOf({ role: prof.role, perms: userPerms() }) : '')}</div></div>
      </div>

      <div class="section-h pad"><h3>Preferencias</h3></div>
      <div class="set-row">
        <span class="s-ico">${icon('moon')}</span><span class="s-label">Apariencia</span>
        <div class="segmented" style="width:132px">
          <button class="${state.theme === 'light' ? 'on' : ''}" data-act="theme:light">Claro</button>
          <button class="${state.theme === 'dark' ? 'on' : ''}" data-act="theme:dark">Oscuro</button>
        </div>
      </div>
      <div class="set-row">
        <span class="s-ico">${icon('layers')}</span><span class="s-label">Estilo visual</span>
        <div class="segmented" style="width:132px">
          <button class="${state.polish === 'classic' ? 'on' : ''}" data-act="polish:classic">Clásico</button>
          <button class="${state.polish !== 'classic' ? 'on' : ''}" data-act="polish:pro">Pro</button>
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
      ${(can('projects.edit') || can('stages.edit') || can('team.admin')) ? `<div class="set-row" data-act="openMaterials"><span class="s-ico">${icon('image')}</span><span class="s-label">Catálogo de materiales</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${(can('commercial.edit') || can('team.admin')) ? `<div class="set-row" data-act="openTariffs"><span class="s-ico">${icon('sliders')}</span><span class="s-label">Precios y tarifas (ml)</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${can('stages.edit') ? `<div class="set-row" data-act="openStages"><span class="s-ico">${icon('layers')}</span><span class="s-label">Editor de etapas</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${can('team.admin') ? `<div class="set-row" data-act="openTeam"><span class="s-ico">${icon('person')}</span><span class="s-label">Equipo</span>${icon('chevronRight', 'sm')}</div>` : ''}
      ${deferredPrompt ? `<div class="set-row" data-act="install"><span class="s-ico">${icon('download')}</span><span class="s-label">Instalar webapp</span><span class="s-val">Añadir a inicio</span></div>` : ''}
      <div class="set-row" data-act="logout"><span class="s-ico" style="color:var(--red)">${icon('logout')}</span><span class="s-label" style="color:var(--red)">Cerrar sesión</span></div>
      <div style="height:24px"></div>
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- equipo: gestor de usuarios (solo admin) ---------- */
function screenTeam() {
  if (!can('team.admin')) {
    return `<div class="screen anim-in" data-screen="team">
      <div class="topbar"><button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button><div class="title-md grow">Equipo</div></div>
      <div class="scroll" style="padding:14px 16px 124px"><div class="gp-empty">Acceso restringido<span>Solo usuarios con permiso de administrar equipo</span></div></div>
      ${dockHTML('settings')}
    </div>`;
  }
  const activeCount = TEAM.filter((u) => u.active).length;
  const inactiveCount = TEAM.length - activeCount;
  const avatarColorFor = (u) => {
    const preset = rolePresetOf(u.perms);
    if (preset === 'custom') return '#E85A14';
    return TEAM_COLORS[preset] || '#52524C';
  };
  const permsTagsHTML = (u) => {
    const perms = normalizePerms(u.role, u.perms);
    const activeDefs = PERM_DEFS.filter((d) => perms[d.key]);
    if (activeDefs.length === PERM_DEFS.length) return '<span class="up-tag is-all">Acceso total</span>';
    if (!activeDefs.length) return '<span class="up-tag">Solo operación (sin $)</span>';
    return activeDefs.map((d) => `<span class="up-tag">${esc(d.short)}</span>`).join('');
  };
  return `<div class="screen anim-in" data-screen="team">
    <div class="topbar">
      <button class="icon-btn" data-act="back" aria-label="Atrás">${icon('chevronLeft')}</button>
      <div class="title-md grow">Equipo</div>
      <button class="icon-btn" data-act="addUser" aria-label="Nuevo usuario">${icon('plus')}</button>
    </div>
    <div class="scroll safe-nav team-scroll">
      <div class="team-summary">
        <div class="team-sum-text">
          <strong>${TEAM.length} ${TEAM.length === 1 ? 'usuario' : 'usuarios'}</strong>
          <span>${activeCount} ${activeCount === 1 ? 'activo' : 'activos'} · ${inactiveCount} ${inactiveCount === 1 ? 'inactivo' : 'inactivos'}</span>
        </div>
        <button class="team-new-btn" data-act="addUser">${iconTint('plus', 'currentColor', 14)}Nuevo</button>
      </div>
      ${TEAM.length ? `<div class="team-list">
        ${TEAM.map((u) => {
          const isSelf = u.id === state.session?.id;
          return `<article class="user-card${u.active ? '' : ' is-off'}">
            <div class="user-card-head">
              ${avatarTxt(initialsOf(u.name), avatarColorFor(u))}
              <div class="user-card-meta">
                <div class="user-card-name">${esc(u.name)}${isSelf ? '<span class="user-you">Tú</span>' : ''}</div>
                <div class="user-card-sub">@${esc(u.username)} · ${esc(roleDisplayOf(u))}</div>
              </div>
              <span class="user-status${u.active ? ' is-on' : ''}">${u.active ? 'Activo' : 'Inactivo'}</span>
            </div>
            <div class="user-perms-tags">${permsTagsHTML(u)}</div>
            <div class="user-card-acts">
              <button class="user-act-btn is-edit" data-act="editUser" data-id="${u.id}">${iconTint('edit', 'currentColor', 14)}Editar</button>
              ${!isSelf ? `<button class="user-act-btn" data-act="toggleUser" data-id="${u.id}">${u.active ? 'Desactivar' : 'Activar'}</button>
              <button class="user-act-del" data-act="deleteUserAsk" data-id="${u.id}" aria-label="Eliminar usuario ${esc(u.name)}">${iconTint('trash', 'currentColor', 15)}</button>` : ''}
            </div>
          </article>`;
        }).join('')}
      </div>` : `<div class="glass-panel"><div class="gp-empty">Sin usuarios<span>Crea el primero con el botón Nuevo</span></div></div>`}
    </div>
    ${dockHTML('settings')}
  </div>`;
}

/* ---------- login ---------- */
function screenLogin() {
  return `<div class="screen anim-in" data-screen="login">
    <div class="scroll login-scroll">
      <div class="login-brand">
        <div class="login-wordmark">Qbo <span>Modular</span></div>
        <div class="login-sub">CRM de proyectos de mobiliario a medida · Chile</div>
      </div>
      <div class="glass-panel login-card">
        <div class="login-heading">Bienvenido de nuevo</div>
        <div class="login-desc">Inicia sesión con tu usuario del equipo.</div>
        <div class="login-fields">
          <input class="text-input" id="loginUser" placeholder="Usuario" autocomplete="username" autocapitalize="none" value="${esc(state.loginUserDraft || '')}">
          <div class="pass-wrap">
            <input class="text-input" id="loginPass" type="password" placeholder="Contraseña" autocomplete="current-password">
            <button type="button" class="pass-eye" data-act="togglePassVis" data-target="loginPass" aria-label="Mostrar contraseña" aria-pressed="false">${icon('eye', 'sm')}</button>
          </div>
        </div>
        ${state.loginError ? `<div class="small login-error" role="alert">${esc(state.loginError)}</div>` : ''}
        <button class="btn-primary login-submit" data-act="doLogin" ${state.loginBusy ? 'disabled' : ''}>${state.loginBusy ? 'Ingresando…' : 'Continuar'}</button>
      </div>
      <div class="login-foot">Equipo interno · Qbo Modular</div>
    </div>
  </div>`;
}

function screenLoading() {
  if (state.polish === 'classic') {
    return `<div class="screen"><div class="scroll" style="display:flex;flex-direction:column;justify-content:center;padding:0 24px 40px"><div class="gp-empty">Cargando Qbo Modular<span>Un momento…</span></div></div></div>`;
  }
  return `<div class="screen skel-screen" aria-label="Cargando Qbo Modular">
    <div class="skel-bar"></div>
    <div class="skel-head"></div>
    <div class="skel-card skel-tasks"></div>
    <div class="skel-head short"></div>
    <div class="skel-row">
      <div class="skel-card skel-proj"></div>
      <div class="skel-card skel-proj side"></div>
    </div>
  </div>`;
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
    const allowNone = state.sheet === 'task-form';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${allowNone ? `<button class="pick-row${!state.createProjectKid ? ' selected' : ''}" data-act="pickProject" data-id="">
          <span class="pick-tile">${icon('checklist')}</span>
          <span class="pick-main"><span class="pick-name">Sin proyecto</span><span class="pick-sub">Tarea general del equipo</span></span>
          ${!state.createProjectKid ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>` : ''}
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
  } else if (state.sheetPick === 'ficha-client') {
    title = 'Seleccionar cliente';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${can('contacts.create') ? `<button class="pick-row" data-act="fichaPickNewClient">
          <span class="pick-tile" style="background:rgba(247,104,8,.12);color:#F76808">${icon('personAdd')}</span>
          <span class="pick-main"><span class="pick-name">Crear nuevo cliente</span><span class="pick-sub">Registrar datos desde aquí</span></span>
        </button>` : ''}
        ${CONTACTS.map((c) => {
          const cnt = PROJECTS.filter((pp) => String(pp.clientId) === String(c.id)).length;
          return `<button class="pick-row${!state.fichaNewClient && String(state.fichaClientId) === String(c.id) ? ' selected' : ''}" data-act="pickFichaClient" data-id="${c.id}">
          <span class="pick-av" style="background:${c.color}">${esc(c.initials)}</span>
          <span class="pick-main"><span class="pick-name">${esc(c.name)}</span><span class="pick-sub">${cnt ? `${cnt} proyecto${cnt === 1 ? '' : 's'}` : 'Sin proyectos · creará uno nuevo'}</span></span>
          ${!state.fichaNewClient && String(state.fichaClientId) === String(c.id) ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`;
        }).join('')}
      </div>
    </div>`;
  } else if (state.sheetPick === 'ficha-project') {
    title = 'Seleccionar proyecto';
    const cProjs = state.fichaClientId ? PROJECTS.filter((pp) => String(pp.clientId) === String(state.fichaClientId)) : [];
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        ${can('projects.create') ? `<button class="pick-row${state.fichaNewProject ? ' selected' : ''}" data-act="fichaPickNewProject">
          <span class="pick-tile" style="background:rgba(247,104,8,.12);color:#F76808">${icon('folderAdd')}</span>
          <span class="pick-main"><span class="pick-name">Crear nuevo proyecto</span><span class="pick-sub">Asignado a este cliente</span></span>
          ${state.fichaNewProject ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>` : ''}
        ${cProjs.map((pp) => `<button class="pick-row${!state.fichaNewProject && String(state.fichaProjectId) === String(pp.id) ? ' selected' : ''}" data-act="pickFichaProject" data-id="${pp.id}">
          <span class="pick-tile">${icon('folder')}</span>
          <span class="pick-main"><span class="pick-name">${esc(pp.name)}</span><span class="pick-sub">${esc(pp.stageName || '')}</span></span>
          ${!state.fichaNewProject && String(state.fichaProjectId) === String(pp.id) ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>`).join('')}
      </div>
    </div>`;
  } else if (state.sheetPick === 'assignees') {
    const selList = Array.isArray(state.createAssigneeIds) ? state.createAssigneeIds.map(String) : [];
    title = 'Seleccionar responsables';
    body = `<div class="pick-wrap">
      <button class="pick-back" data-act="pickBack">${icon('chevronLeft')}<span>Volver</span></button>
      <div class="pick-list">
        <button class="pick-row${selList.length === 0 ? ' selected' : ''}" data-act="clearAssigneePick">
          <span class="pick-av" style="background:#9AA1AC">?</span>
          <span class="pick-main"><span class="pick-name">Sin asignar</span><span class="pick-sub">Limpiar selección</span></span>
          ${selList.length === 0 ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
        </button>
        ${TEAM.filter((u) => u.active).map((u) => {
          const checked = selList.includes(u.id);
          return `<button class="pick-row${checked ? ' selected' : ''}" data-act="toggleAssigneePick" data-id="${u.id}">
            <span class="pick-av" style="background:${TEAM_COLORS[u.role] || '#7B68EE'}">${esc(initialsOf(u.name))}</span>
            <span class="pick-main"><span class="pick-name">${esc(u.name)}</span><span class="pick-sub">${esc(u.username)} · ${esc(ROLE_LABEL[u.role] || u.role)}</span></span>
            ${checked ? `<span class="pick-check">${iconTint('check', 'currentColor', 18)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      <div style="padding:10px 4px 0"><button class="btn-primary" data-act="pickBack">Listo${selList.length ? ` (${selList.length})` : ''}</button></div>
    </div>`;
  } else if (state.sheet === 'contact-form') {
    const c = state.contactTarget ? findContact(state.contactTarget) : null;
    const emailVal = dv('ncEmail', c?.email || '');
    title = c ? 'Editar contacto' : 'Nuevo contacto';
    body = `<div class="create-form">
      ${fld('person', '#0091FF', 'Nombre', txt('ncName', dv('ncName', c?.firstName || splitName(c?.name).first), 'Nombre'))}
      ${fld('person', '#0091FF', 'Apellido', txt('ncSurname', dv('ncSurname', c?.surname || splitName(c?.name).last), 'Apellido'))}
      ${fld('doc', '#7B68EE', 'RUT', txt('ncRut', dv('ncRut', c?.rut || ''), '12.345.678-5'))}
      ${fld('phone', '#00B871', 'Teléfono', txt('ncPhone', dv('ncPhone', c?.phone || ''), '+56 9 1234 5678', 'tel', 'inputmode="tel"'))}
      ${fld('pin', '#00B871', 'Dirección', txt('ncAddress', dv('ncAddress', c?.address || ''), 'Busca una dirección real…', 'text', 'data-addr-ac="1" data-addr-city="ncCity" autocomplete="off"'))}
      ${fld('pin', '#00B871', 'Ciudad', txt('ncCity', dv('ncCity', c?.city || ''), 'Ciudad'))}
      <details class="form-collapse"${emailVal ? ' open' : ''}>
        <summary><span>Correo <em class="opt-tag">(opcional)</em></span>${icon('chevronDown', 'xs')}</summary>
        <div class="form-collapse-body">
          ${fld('mail', '#0091FF', 'Correo', txt('ncEmail', emailVal, 'correo@ejemplo.cl', 'email', 'autocomplete="email"'))}
        </div>
      </details>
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
      ${fld('pin', '#00B871', 'Dirección', txt('npAddress', dv('npAddress', p?.address || ''), 'Busca una dirección real…', 'text', 'data-addr-ac="1" autocomplete="off"'))}
      <button class="field-row field-btn" data-act="openPick:contact" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
        <span class="field-main"><span class="field-label">Contacto asociado</span>
        <span class="field-val">${selClient ? esc(selClient.name) : 'Seleccionar contacto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      <button class="btn-primary" data-act="saveProject">${p ? 'Guardar proyecto' : 'Guardar proyecto'}</button>
      ${p && can('projects.delete') ? `<button class="sheet-row danger" data-act="deleteProjectAsk" data-id="${p.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar proyecto</span></button>` : ''}
    </div>`;
  } else if (state.sheet === 'ficha-form') {
    const newClient = !!state.fichaNewClient;
    const selClient = !newClient && state.fichaClientId ? findContact(state.fichaClientId) : null;
    const cProjs = (!newClient && state.fichaClientId) ? PROJECTS.filter((pp) => String(pp.clientId) === String(state.fichaClientId)) : [];
    const autoNewProj = newClient || (!!selClient && cProjs.length === 0);
    const needNewProj = autoNewProj || !!state.fichaNewProject;
    const selProj = (!needNewProj && state.fichaProjectId) ? cProjs.find((pp) => String(pp.id) === String(state.fichaProjectId)) || null : null;
    const canCreateClient = can('contacts.create');
    const canCreateProj = can('projects.create');
    title = 'Nueva ficha técnica';
    body = `<div class="create-form">
      ${!newClient ? `
        <button class="field-row field-btn" data-act="openPick:ficha-client" aria-haspopup="listbox">
          <span class="field-ico" style="--fc:#0091FF">${icon('person')}</span>
          <span class="field-main"><span class="field-label">Cliente</span>
          <span class="field-val">${selClient ? esc(selClient.name) : 'Seleccionar cliente'}</span></span>
          ${icon('chevronRight', 'sm')}
        </button>
        ${canCreateClient ? `<button type="button" class="sheet-inline-act" data-act="fichaToggleNewClient">+ Crear nuevo cliente</button>` : ''}
      ` : `
        <div class="sheet-inline-head">
          <span>Nuevo cliente</span>
          ${CONTACTS.length ? `<button type="button" class="sheet-inline-act" data-act="fichaToggleNewClient">Usar existente</button>` : ''}
        </div>
        ${fld('person', '#0091FF', 'Nombre', txt('nfClientName', dv('nfClientName', ''), 'Nombre'))}
        ${fld('person', '#0091FF', 'Apellido', txt('nfClientSurname', dv('nfClientSurname', ''), 'Apellido'))}
        ${fld('phone', '#00B871', 'Teléfono', txt('nfClientPhone', dv('nfClientPhone', ''), '+56 9 1234 5678', 'tel', 'inputmode="tel"'))}
      `}
      ${(selClient || newClient) ? (needNewProj ? `
        <div class="sheet-inline-head" style="margin-top:8px">
          <span>Nuevo proyecto</span>
          ${(!autoNewProj && cProjs.length > 0) ? `<button type="button" class="sheet-inline-act" data-act="fichaToggleNewProject">Usar existente</button>` : ''}
        </div>
        ${(!newClient && selClient && cProjs.length === 0) ? `<p class="sheet-inline-note">Este cliente no tiene proyectos. Se creará uno nuevo al continuar.</p>` : ''}
        ${fld('folder', '#F76808', 'Nombre del proyecto', txt('nfProjName', dv('nfProjName', ''), `Ej. Cocina — ${selClient ? selClient.firstName || selClient.name : 'Nuevo cliente'}`))}
        ${fld('pin', '#00B871', 'Dirección (opcional)', txt('nfProjAddress', dv('nfProjAddress', ''), 'Busca una dirección o deja vacío…', 'text', 'data-addr-ac="1" autocomplete="off"'))}
      ` : `
        <button class="field-row field-btn" data-act="openPick:ficha-project" aria-haspopup="listbox" style="margin-top:6px">
          <span class="field-ico" style="--fc:#F76808">${icon('folder')}</span>
          <span class="field-main"><span class="field-label">Proyecto</span>
          <span class="field-val">${selProj ? esc(selProj.name) : 'Seleccionar proyecto'}</span></span>
          ${icon('chevronRight', 'sm')}
        </button>
        ${canCreateProj ? `<button type="button" class="sheet-inline-act" data-act="fichaToggleNewProject">+ Crear nuevo proyecto</button>` : ''}
      `) : ''}
      <button class="btn-primary" style="margin-top:8px" data-act="startFichaFromSheet">Continuar a ficha técnica</button>
    </div>`;
  } else if (state.sheet === 'task-form') {
    const t = state.taskTarget ? TASKS.find((x) => x.id === state.taskTarget) : null;
    const routeProj = (route().screen === 'project' || route().screen === 'project-tasks') ? findProject(route().kid, route().id) : null;
    const selKid = state.createProjectKid !== undefined
      ? (state.createProjectKid || '')
      : (t ? (t.projectId || '') : (routeProj ? routeProj.id : ''));
    const selProj = selKid ? PROJECTS.find((pp) => pp.id === selKid) : null;
    const selAssignees = Array.isArray(state.createAssigneeIds)
      ? state.createAssigneeIds
      : (t ? (Array.isArray(t.assigneeIds) ? t.assigneeIds : []) : (isAdminUser() ? [] : (state.session ? [state.session.id] : [])));
    const selStage = draft.ntStage !== undefined
      ? draft.ntStage
      : (state.createTaskStageId !== undefined ? (state.createTaskStageId || '') : (t?.stageId || selProj?.stageId || ''));
    const selDep = draft.ntDependsOn !== undefined
      ? draft.ntDependsOn
      : (state.createDependsOnId !== undefined ? (state.createDependsOnId || '') : (t?.dependsOnTaskId || ''));
    const projTasks = selProj
      ? TASKS.filter((x) => x.projectId === selProj.id && x.id !== (t?.id || ''))
      : [];
    const dueDateVal = draft.ntDue !== undefined ? draft.ntDue : (t?.dueISO || '');
    const dueTimeVal = draft.ntDueTime !== undefined ? draft.ntDueTime : (t?.hasTime ? (t.dueTime || '') : '');
    title = t ? 'Editar tarea' : 'Nueva tarea';
    body = `<div class="create-form">
      ${fld('checklist', '#7B68EE', 'Nombre de la tarea', txt('ntName', dv('ntName', t?.name || ''), 'Ej. Confirmar medidas en sitio'))}
      <button class="field-row field-btn" data-act="openPick:project" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#F76808">${icon('folder')}</span>
        <span class="field-main"><span class="field-label">Proyecto asociado (opcional)</span>
        <span class="field-val">${selProj ? esc(selProj.name) : 'Sin proyecto'}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      ${selProj ? fld('layers', '#7B68EE', 'Etapa del proyecto', sel('ntStage', [{ value: '', label: 'Sin etapa específica' }, ...STAGES.map((s) => ({ value: s.id, label: s.name }))], selStage)) : ''}
      <button class="field-row field-btn" data-act="openPick:assignees" aria-haspopup="listbox">
        <span class="field-ico" style="--fc:#0091FF">${icon('people')}</span>
        <span class="field-main"><span class="field-label">Responsables</span>
        <span class="field-val">${esc(assigneeNamesSummary(selAssignees))}</span></span>
        ${icon('chevronRight', 'sm')}
      </button>
      ${selProj ? fld('lock', '#F59E0B', 'Prerequisito (opcional)', sel('ntDependsOn', [{ value: '', label: 'Ninguno' }, ...projTasks.map((x) => ({ value: x.id, label: `${x.name}${x.status === 'completada' ? ' (hecha)' : ''}` }))], selDep)) : ''}
      <div class="due-time-grid">
        ${fld('calendar', '#E5484D', 'Vencimiento', txt('ntDue', dueDateVal, '', 'date'))}
        ${fld('clock', '#0091FF', 'Hora (opcional)', txt('ntDueTime', dueTimeVal, '', 'time'))}
      </div>
      ${fld('doc', '#7B68EE', 'Descripción', `<textarea id="ntDesc" rows="3" placeholder="Describe la tarea…">${esc(draft.ntDesc !== undefined ? draft.ntDesc : (t?.description || ''))}</textarea>`, true)}
      <button class="btn-primary" data-act="saveTask">Guardar tarea</button>
      ${t && can('tasks.delete') ? `<button class="sheet-row danger" data-act="deleteTaskAsk" data-id="${t.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar tarea</span></button>` : ''}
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
        ${fld('pin', '#00B871', 'Dirección', txt('efAddress', dv('efAddress', fp.address || ''), 'Busca una dirección real…', 'text', 'data-addr-ac="1" autocomplete="off"'))}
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
    const isSelf = !!u && u.id === state.session?.id;
    const curPerms = u ? normalizePerms(u.role, u.perms) : { ...DEFAULT_PERMS.ventas };
    if (isSelf) curPerms.team_admin = true;
    const curPreset = rolePresetOf(curPerms);
    title = u ? 'Editar usuario' : 'Nuevo usuario';
    body = `<div class="create-form user-form">
      ${fld('person', '#0091FF', 'Nombre', txt('nuName', dv('nuName', u?.name || ''), 'Nombre completo'))}
      ${fld('person', '#7B68EE', 'Usuario', txt('nuUsername', dv('nuUsername', u?.username || ''), 'usuario', 'text', 'autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"'))}
      ${fld('lock', '#E5484D', u ? 'Nueva contraseña (vacío = mantener)' : 'Contraseña', `<div class="pass-wrap">${txt('nuPassword', '', u ? 'Dejar vacío para mantener' : 'Contraseña inicial', 'password', 'autocomplete="new-password"')}<button type="button" class="pass-eye" data-act="togglePassVis" data-target="nuPassword" aria-label="Mostrar contraseña" aria-pressed="false">${icon('eye', 'sm')}</button></div>`)}
      ${u && !isSelf ? `<label class="perm-row user-active-row">
        <span class="perm-meta"><span class="perm-title">Cuenta activa</span><span class="perm-desc">Si la desactivas no podrá iniciar sesión</span></span>
        <span class="perm-switch"><input type="checkbox" id="nuActive"${u.active ? ' checked' : ''}><span class="perm-track"></span></span>
      </label>` : ''}
      <div class="user-sec-block">
        <div class="user-sec-head"><span>Permisos</span><span class="user-sec-sub">Perfil rápido o ajuste manual</span></div>
        <div class="role-presets" role="group" aria-label="Perfiles rápidos">
          <button type="button" class="role-preset-btn${curPreset === 'admin' ? ' active' : ''}" data-act="userPreset:admin">Admin</button>
          <button type="button" class="role-preset-btn${curPreset === 'ventas' ? ' active' : ''}" data-act="userPreset:ventas">Ventas</button>
          <button type="button" class="role-preset-btn${curPreset === 'produccion' ? ' active' : ''}" data-act="userPreset:produccion">Producción</button>
        </div>
        <div class="perm-list">
          ${PERM_DEFS.map((def) => {
            const locked = isSelf && def.key === 'team_admin';
            return `<label class="perm-row${locked ? ' is-locked' : ''}">
              <span class="perm-meta">
                <span class="perm-title">${esc(def.label)}${locked ? ' <em>(tu cuenta)</em>' : ''}</span>
                <span class="perm-desc">${esc(def.desc)}</span>
              </span>
              <span class="perm-switch"><input type="checkbox" class="perm-chk" data-perm="${def.key}"${curPerms[def.key] ? ' checked' : ''}${locked ? ' disabled' : ''}><span class="perm-track"></span></span>
            </label>`;
          }).join('')}
        </div>
      </div>
      <button class="btn-primary" data-act="saveUser">${u ? 'Guardar cambios' : 'Crear usuario'}</button>
      ${u && !isSelf ? `<button class="sheet-row danger user-del-btn" data-act="deleteUserAsk" data-id="${u.id}" style="width:100%;text-align:left">${icon('trash')}<span>Eliminar usuario</span></button>` : ''}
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
    const titles = { contact: 'Borrar contacto', project: 'Borrar proyecto', quote: 'Borrar cotización', contract: 'Borrar contrato', design: 'Borrar archivo 3D', photo: 'Borrar foto', stage: 'Borrar etapa', task: 'Borrar tarea', user: 'Eliminar usuario', ficha: 'Eliminar ficha técnica', material: 'Eliminar material' };
    title = titles[t.kind] || 'Confirmar eliminación';
    body = `<div style="padding:0 16px 8px">
      <div class="del-name">${esc(t.name || '')}</div>
      <div class="del-sub">Esta acción no se puede deshacer.</div>
      <div class="del-actions">
        <button class="del-cancel" data-act="cancelDelete">Cancelar</button>
        <button class="btn-primary del-confirm" data-act="confirmDelete">Borrar</button>
      </div>
    </div>`;
  } else if (state.sheet === 'shared-files') {
    const files = state.pendingSharedFiles || [];
    const activeProjs = (PROJECTS || []).filter((p) => p && p.stage !== 'entregado' && p.stage !== 'cancelado');
    const projOpts = (activeProjs.length ? activeProjs : (PROJECTS || []));
    const fmtSize = (n) => n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round((n || 0) / 1024)) + ' KB';
    const hasImg = files.some((f) => (f.type || '').startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|heic)$/i.test(f.name || ''));
    const hasPdf = files.some((f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || ''));
    const has3d = files.some((f) => /\.(skp|glb|gltf|zip|dae|obj)$/i.test(f.name || ''));
    const defaultDest = has3d ? 'designs' : (hasPdf && !hasImg ? 'contracts' : 'photos');
    title = files.length === 1 ? 'Archivo compartido' : `${files.length} archivos compartidos`;
    body = `<div style="padding:0 16px 12px">
      <div style="margin-bottom:12px;border:1px solid var(--border);border-radius:10px;overflow:hidden">
        ${files.map((f) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-bottom:1px solid var(--border);gap:8px;font-size:13px">
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500">${esc(f.name || 'archivo')}</span>
          <span style="color:var(--text-3);font-size:12px;flex-shrink:0">${fmtSize(f.size)}</span>
        </div>`).join('')}
      </div>
      <div class="field">
        <label>Proyecto destino</label>
        <select id="sfProject">${projOpts.map((p) => `<option value="${esc(p.id)}">${esc(p.name || 'Proyecto')}</option>`).join('')}</select>
      </div>
      <div class="field">
        <label>Guardar en</label>
        <select id="sfDest">
          <option value="photos"${defaultDest === 'photos' ? ' selected' : ''}>Fotos del proyecto</option>
          <option value="designs"${defaultDest === 'designs' ? ' selected' : ''}>Diseños / 3D (SketchUp, PDF, etc.)</option>
          <option value="contracts"${defaultDest === 'contracts' ? ' selected' : ''}>Contratos (PDF)</option>
        </select>
      </div>
      <div class="del-actions" style="margin-top:14px">
        <button class="del-cancel" data-act="cancelSharedFiles">Cancelar</button>
        <button class="btn-primary" data-act="saveSharedFiles"${projOpts.length ? '' : ' disabled'}>Guardar en proyecto</button>
      </div>
    </div>`;
  } else if (state.sheet === 'confirm-prereq') {
    const pt = state.prereqTarget || {};
    title = 'Prerequisito pendiente';
    body = `<div style="padding:0 16px 12px">
      <div class="prereq-callout">
        ${iconTint('lock', '#F59E0B', 18)}
        <div>
          <div class="prereq-title">${esc(pt.taskName || 'Esta tarea')}</div>
          <div class="prereq-sub">Requiere completar antes: <strong>${esc(pt.prereqName || '')}</strong></div>
        </div>
      </div>
      ${pt.prereqId ? `<button class="del-cancel" style="width:100%;margin-top:10px" data-act="openPrereqTask" data-id="${esc(pt.prereqId)}">Ver prerequisito</button>` : ''}
      <div class="del-actions" style="margin-top:10px">
        <button class="del-cancel" data-act="cancelPrereq">Cancelar</button>
        <button class="btn-primary" data-act="confirmPrereqDone">Completar igual</button>
      </div>
    </div>`;
  } else if (state.sheet === 'wp-item-form') {
    const stageId = state.wpStageId || route().id || STAGES[0]?.id;
    const stage = STAGES.find((s) => s.id === stageId);
    const items = getStageWorkpackage(stageId);
    const existing = state.wpItemTarget ? items.find((x) => x.id === state.wpItemTarget) : null;
    const others = items.filter((x) => !existing || x.id !== existing.id);
    const hasTimeVal = draft.wpHasTime !== undefined ? !!draft.wpHasTime : !!(existing && existing.hasTime);
    title = existing ? 'Editar tarea base' : 'Nueva tarea base';
    body = `<div class="create-form">
      ${stage ? `<div class="small muted" style="padding:0 2px 6px">Etapa: <strong>${esc(stage.name)}</strong></div>` : ''}
      ${fld('checklist', '#7B68EE', 'Nombre de la tarea', txt('wpName', dv('wpName', existing?.name || ''), 'Ej. Confirmar corte de tableros'))}
      <div class="due-time-grid">
        ${fld('calendar', '#E5484D', 'Plazo sugerido (+días)', txt('wpOffsetDays', draft.wpOffsetDays !== undefined ? draft.wpOffsetDays : (existing && existing.offsetDays !== null && existing.offsetDays !== undefined ? String(existing.offsetDays) : ''), 'Sin fecha', 'number', 'min="0" step="1"'))}
        ${fld('clock', '#0091FF', 'Hora sugerida', txt('wpDefaultTime', dv('wpDefaultTime', existing?.defaultTime || '10:00'), '10:00', 'time'))}
      </div>
      <label class="perm-row user-active-row" style="margin-top:2px">
        <span class="perm-meta">
          <span class="perm-title">Incluir hora por defecto</span>
          <span class="perm-desc">Útil para visitas o instalaciones con horario</span>
        </span>
        <span class="perm-switch">
          <input type="checkbox" id="wpHasTime"${hasTimeVal ? ' checked' : ''}>
          <span class="perm-track"></span>
        </span>
      </label>
      ${fld('lock', '#F59E0B', 'Prerequisito en esta etapa', sel('wpDependsOn', [{ value: '', label: 'Ninguno' }, ...others.map((x) => ({ value: x.id, label: x.name }))], draft.wpDependsOn !== undefined ? draft.wpDependsOn : (existing?.dependsOn || '')))}
      <button class="btn-primary" data-act="saveWpItem">Guardar tarea base</button>
    </div>`;
  } else if (state.sheet === 'material-form') {
    const mt = state.matTarget || {};
    const catKey = mt.catKey || state.fwMatPicker?.catKey || state.matTab || 'melaminas';
    const isAcc = catKey === 'accesorios';
    const existing = mt.id ? (MATERIALS_CATALOG[catKey] || []).find((x) => x.id === mt.id) : null;
    const previewUrl = state.matDraftPhoto?.url || existing?.url || null;
    const curColor = draft.matColor !== undefined ? draft.matColor : (existing?.color || '#D9D6CE');
    const curPlancha = draft.matPlanchaPrice !== undefined ? draft.matPlanchaPrice : (existing?.planchaPrice || '');
    const curPrice = draft.matPrice !== undefined ? draft.matPrice : (existing?.price || '');
    title = existing
      ? (isAcc ? 'Editar accesorio' : 'Editar material')
      : (isAcc ? 'Nuevo accesorio' : (catKey === 'cubiertas' ? 'Nueva cubierta' : 'Nueva melamina'));
    body = `<div class="create-form">
      ${fld('layers', '#7B68EE', isAcc ? 'Nombre del accesorio' : 'Nombre del material', txt('matName', dv('matName', existing?.name || ''), isAcc ? 'Ej. Organizador de ollas' : 'Ej. Roble Catedral'))}
      ${isAcc ? `
        ${fld('tag', '#00B871', 'Precio unitario (CLP neto)', `<input type="number" class="f-in" id="matPrice" value="${esc(curPrice)}" placeholder="Ej. 85000" min="0" step="1000" inputmode="numeric">`)}
        ${fld('grid', '#7B68EE', 'Ambiente', sel('matScope', [
          { value: 'cocina', label: 'Cocina' },
          { value: 'closet', label: 'Clóset' },
          { value: 'ambos', label: 'Cocina y Clóset' },
        ], draft.matScope !== undefined ? draft.matScope : (existing?.scope || 'cocina')))}
      ` : `
        ${fld('sliders', '#F59E0B', 'Gama de precio', sel('matTier', [
          { value: 'estandar', label: 'Estándar' },
          { value: 'especial', label: 'Especial' },
          { value: 'premium', label: 'Premium' },
        ], draft.matTier !== undefined ? draft.matTier : (existing?.tier || 'estandar')))}
        ${fld('tag', '#00B871', 'Precio por plancha (CLP)', `<input type="number" class="f-in" id="matPlanchaPrice" value="${esc(curPlancha)}" placeholder="Ej. 54000" min="0" step="1000" inputmode="numeric">`)}
      `}
      <div class="field-row">
        <span class="field-ico" style="--fc:#0091FF">${icon('camera')}</span>
        <span class="field-main">
          <span class="field-label">Foto propia (opcional)</span>
          <div class="mat-photo-pick-row">
            ${previewUrl ? `<img src="${esc(previewUrl)}" class="mat-form-preview" alt="Muestra">` : `<span class="mat-form-swatch" style="background:${esc(curColor)}"></span>`}
            <input type="file" id="matPhotoInput" accept="image/*" class="mat-file-input">
          </div>
        </span>
      </div>
      ${!isAcc ? `<div class="field-row">
        <span class="field-ico" style="--fc:#00B871">${icon('image')}</span>
        <span class="field-main">
          <span class="field-label">Color referencial (si no hay foto)</span>
          <input type="color" id="matColor" value="${esc(curColor)}" style="height:34px;width:64px;border:0;background:transparent;padding:0">
        </span>
      </div>` : ''}
      <button class="btn-primary" data-act="matSave">${isAcc ? 'Guardar accesorio' : 'Guardar material'}</button>
    </div>`;
  }
  const topCls = state.sheet === 'material-form' ? ' is-top-sheet' : '';
  return `<div class="overlay show${topCls}" data-act="closeSheet"></div>
    <div class="sheet show${topCls}">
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
    if (el.type === 'checkbox') { state.createDraft[el.id] = !!el.checked; return; }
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
  document.documentElement.dataset.polish = state.polish || 'pro';
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#141413' : '#EDEDEB');
  if (!state.session && route().screen !== 'login') state.stack = [{ screen: 'login' }];
  if (state.session && route().screen === 'login' && state.dbLoaded) state.stack = [{ screen: 'home' }];
  if (!inPopstate) {
    const ov = currentOverlayDepth();
    if (ov > prevOverlayDepth) {
      for (let k = prevOverlayDepth; k < ov; k++) histPush('overlay');
    } else if (ov < prevOverlayDepth) {
      histSilentPop(prevOverlayDepth - ov);
    }
    prevOverlayDepth = ov;
  }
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
      case 'project-tasks': html = screenProjectTasks(r); break;
      case 'design3d': html = screenDesign3D(r); break;
      case 'ficha': html = screenFichaList(r); break;
      case 'ficha-wizard': html = screenFichaWizard(r); break;
      case 'ficha-doc': html = screenFichaDoc(r); break;
      case 'materials': html = screenMaterials(); break;
      case 'tariffs': html = screenTariffs(); break;
      case 'task': html = screenTask(r); break;
      case 'archive': html = screenArchive(); break;
      case 'stages': html = screenStages(); break;
      case 'stage-workpackage': html = screenStageWorkpackage(r); break;
      case 'team': html = screenTeam(); break;
      case 'settings': html = screenSettings(); break;
      case 'login': html = screenLogin(); break;
      default: html = screenHome();
    }
  }
  const prevScreen = app.dataset.curScreen || '';
  const prevScroll = prevScreen === r.screen ? (app.querySelector('.scroll')?.scrollTop || 0) : 0;
  app.dataset.curScreen = r.screen;
  const anim = state.animNext !== false;
  state.animNext = false;
  app.classList.toggle('static', !anim);
  app.innerHTML = html + projPopHTML() + appsPanelHTML() + fwOverlayHTML() + sheetHTML() + lightboxHTML();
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
  if (typeof bindFichaWizardInteractions === 'function') bindFichaWizardInteractions();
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
      document.querySelectorAll('#projListSwipe .gp-row').forEach((el) => {
        const hit = !q || (el.dataset.search || '').includes(q);
        el.style.display = hit ? '' : 'none';
        if (hit) {
          visibleAll++;
          if (el.dataset.kind === 'historicos') visHist++; else visAct++;
        }
      });
      const listSwipe = $('#projListSwipe');
      if (listSwipe && q) {
        const cur = state.projListTab === 1 ? 1 : 0;
        if (cur === 0 && visAct === 0 && visHist > 0) listSwipe.scrollTo({ left: listSwipe.clientWidth, behavior: 'smooth' });
        else if (cur === 1 && visHist === 0 && visAct > 0) listSwipe.scrollTo({ left: 0, behavior: 'smooth' });
      }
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
      const zone = dueZone(ms);
      const wrap = barEl.closest('.due-wrap');
      if (zone === 'zone-green') {
        if (wrap) wrap.style.display = 'none';
        return;
      }
      if (wrap) wrap.style.display = '';
      dueEl.textContent = fmtRemaining(ms);
      barEl.className = `due-bar ${zone}`;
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

  /* Scroll suave de tareas en Inicio (máx. 5 visibles + degradado + indicador mínimo + reveal) */
  if (window.__taskRevealIO) { window.__taskRevealIO.disconnect(); window.__taskRevealIO = null; }
  if (window.__taskScrollTimer) { clearTimeout(window.__taskScrollTimer); window.__taskScrollTimer = null; }
  const taskScroll = $('#nextTasks');
  const taskPanel = taskScroll?.closest('.tasks-home-panel');
  const taskRail = $('#taskScrollRail');
  const taskThumb = $('#taskScrollThumb');
  if (taskScroll && taskPanel) {
    const syncTaskFades = (fromScroll = false) => {
      const scrollable = taskScroll.scrollHeight > taskScroll.clientHeight + 4;
      taskPanel.classList.toggle('is-scrollable', scrollable);
      taskPanel.classList.toggle('has-top-fade', scrollable && taskScroll.scrollTop > 4);
      taskPanel.classList.toggle('has-bottom-fade', scrollable && taskScroll.scrollTop + taskScroll.clientHeight < taskScroll.scrollHeight - 4);
      if (scrollable && taskRail && taskThumb) {
        const railH = Math.max(taskRail.clientHeight, taskScroll.clientHeight - 24, 40);
        const ratio = taskScroll.clientHeight / Math.max(taskScroll.scrollHeight, 1);
        const thumbH = Math.max(22, Math.round(railH * ratio));
        const maxTop = Math.max(0, railH - thumbH);
        const progress = taskScroll.scrollTop / Math.max(1, taskScroll.scrollHeight - taskScroll.clientHeight);
        taskThumb.style.height = `${thumbH}px`;
        taskThumb.style.transform = `translateY(${Math.round(Math.max(0, Math.min(1, progress)) * maxTop)}px)`;
      }
      if (fromScroll && scrollable) {
        taskPanel.classList.add('is-scrolling');
        clearTimeout(window.__taskScrollTimer);
        window.__taskScrollTimer = setTimeout(() => taskPanel.classList.remove('is-scrolling'), 650);
      }
    };
    taskScroll.addEventListener('scroll', () => syncTaskFades(true), { passive: true });
    requestAnimationFrame(() => syncTaskFades(false));
    syncTaskFades(false);

    const rows = [...taskScroll.querySelectorAll('.next-row')];
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && typeof IntersectionObserver !== 'undefined' && rows.length > 5) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          const el = entry.target;
          if (entry.isIntersecting) {
            el.classList.remove('is-reveal-pending');
            el.classList.add('is-revealed');
          } else if (entry.rootBounds && entry.boundingClientRect.top > entry.rootBounds.bottom) {
            el.classList.add('is-reveal-pending');
            el.classList.remove('is-revealed');
          }
        });
      }, { root: taskScroll, threshold: 0.12 });
      rows.forEach((row, i) => {
        if (i >= 5) {
          row.classList.add('is-reveal-pending');
          io.observe(row);
        }
      });
      window.__taskRevealIO = io;
    }
  }

  /* Indicador de carrusel de proyectos en Inicio */
  const homeRail = $('#gpRows.home-proj-rail');
  const homeDots = document.querySelectorAll('#homeProjDots span');
  if (homeRail && homeDots.length > 1) {
    const syncDots = () => {
      const idx = Math.min(homeDots.length - 1, Math.max(0, Math.round(homeRail.scrollLeft / 274)));
      homeDots.forEach((d, i) => d.classList.toggle('active', i === idx));
    };
    homeRail.addEventListener('scroll', syncDots, { passive: true });
    syncDots();
  }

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

  /* Pestañas de lista de Proyectos (Actuales / Históricos deslizables) */
  const listSwipe = $('#projListSwipe');
  if (listSwipe) {
    const listTabs = [...document.querySelectorAll('[data-projlisttab]')];
    const ind = $('#projListIndicator');
    const setListTab = (idx) => {
      const v = idx === 1 ? 1 : 0;
      state.projListTab = v;
      listTabs.forEach((tb, i) => {
        tb.classList.toggle('active', i === v);
        tb.setAttribute('aria-selected', String(i === v));
      });
      if (ind) ind.classList.toggle('is-hist', v === 1);
    };
    listTabs.forEach((tb) => tb.addEventListener('click', () => {
      const idx = parseInt(tb.dataset.projlisttab, 10) === 1 ? 1 : 0;
      listSwipe.scrollTo({ left: idx * listSwipe.clientWidth, behavior: 'smooth' });
    }));
    listSwipe.addEventListener('scroll', () => {
      const w = Math.max(listSwipe.clientWidth, 1);
      const frac = Math.max(0, Math.min(1, listSwipe.scrollLeft / w));
      if (ind) ind.style.transform = `translateX(${frac * 100}%)`;
      const idx = Math.round(frac);
      if (idx !== (state.projListTab === 1 ? 1 : 0)) {
        state.projListTab = idx;
        listTabs.forEach((tb, i) => {
          tb.classList.toggle('active', i === idx);
          tb.setAttribute('aria-selected', String(i === idx));
        });
      }
    }, { passive: true });
    setListTab(state.projListTab === 1 ? 1 : 0);
    if (state.projListTab === 1) {
      listSwipe.scrollLeft = listSwipe.clientWidth;
      if (ind) ind.style.transform = 'translateX(100%)';
    }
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

  document.querySelectorAll('[data-addr-ac="1"]').forEach(bindAddressAutocomplete);

  /* Sin autofocus automático: el teclado móvil solo se abre cuando el usuario toca un campo */
}

/* ---------- Autocompletado de direcciones reales (OpenStreetMap / Chile) ---------- */
function extractHouseNumber(q) {
  const m = String(q || '').trim().match(/(?:\s+|#\s*)(\d+[a-zA-Z]?)(?:\s*,\s*.*)?$/);
  return m ? m[1] : '';
}

function stripHouseNumber(q) {
  return String(q || '').trim().replace(/(?:\s+|#\s*)\d+[a-zA-Z]?(?=\s*(?:,|$))/, '').replace(/\s{2,}/g, ' ').trim();
}

function formatNominatimAddress(item, includeCity = true, typedNum = '') {
  const a = item.address || {};
  const road = (a.road || a.pedestrian || a.residential || a.footway || item.name || '').trim();
  const num = a.house_number || typedNum || '';
  const street = [road, num].filter(Boolean).join(' ').trim();
  const city = a.city || a.town || a.village || a.municipality || a.suburb || a.county || '';
  const region = a.state || '';
  const primary = street || (item.display_name || '').split(',')[0].trim();
  const subParts = [];
  if (a.suburb && a.suburb !== city && a.suburb !== road) subParts.push(a.suburb);
  if (city) subParts.push(city);
  if (region && region !== city) subParts.push(region);
  const full = includeCity ? [primary, city].filter(Boolean).join(', ') : primary;
  return { primary, sub: subParts.join(', '), city, full };
}

function bindAddressAutocomplete(input) {
  if (!input || input._addrBound) return;
  input._addrBound = true;
  const host = input.closest('.field-row') || input.parentElement;
  if (!host) return;
  host.classList.add('addr-ac-host');
  const cityId = input.dataset.addrCity || '';
  const pop = document.createElement('div');
  pop.className = 'addr-sug';
  pop.setAttribute('role', 'listbox');
  pop.hidden = true;
  host.appendChild(pop);

  let timer = null;
  let ctrl = null;
  let picking = false;

  const hide = () => { pop.hidden = true; pop.innerHTML = ''; };
  const choose = (rec) => {
    picking = true;
    input.value = rec.full;
    if (cityId && rec.city) {
      const cityEl = document.getElementById(cityId);
      if (cityEl) cityEl.value = rec.city;
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
    hide();
    setTimeout(() => { picking = false; }, 120);
  };

  const fetchNominatim = async (query, signal) => {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=cl&limit=5&accept-language=es&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  };

  input.addEventListener('input', () => {
    const q = input.value.trim();
    clearTimeout(timer);
    if (ctrl) { ctrl.abort(); ctrl = null; }
    if (q.length < 3) { hide(); return; }
    timer = setTimeout(async () => {
      ctrl = new AbortController();
      const typedNum = extractHouseNumber(q);
      pop.innerHTML = '<div class="addr-sug-msg">Buscando dirección…</div>';
      pop.hidden = false;
      try {
        let rows = await fetchNominatim(q, ctrl.signal);
        /* En Chile muchas numeraciones no están mapeadas en OSM: reintenta solo por calle y conserva el número escrito */
        if (!rows.length && typedNum) {
          const streetOnly = stripHouseNumber(q);
          if (streetOnly.length >= 3 && streetOnly !== q) {
            rows = await fetchNominatim(streetOnly, ctrl.signal);
          }
        }
        if (!rows.length) {
          pop.innerHTML = '<div class="addr-sug-msg">Sin coincidencias — puedes dejar el texto</div>';
          return;
        }
        const seen = new Set();
        const recs = [];
        for (const r of rows) {
          const rec = formatNominatimAddress(r, !cityId, typedNum);
          const key = `${rec.primary}|${rec.sub}`.toLowerCase();
          if (seen.has(key)) continue;
          seen.add(key);
          recs.push(rec);
        }
        pop.innerHTML = recs.map((r, i) => `<button type="button" class="addr-sug-item" role="option" data-idx="${i}">
          <span class="addr-sug-main">${esc(r.primary)}</span>
          ${r.sub ? `<span class="addr-sug-sub">${esc(r.sub)}</span>` : ''}
        </button>`).join('');
        pop.querySelectorAll('.addr-sug-item').forEach((btn) => {
          const rec = recs[Number(btn.dataset.idx)];
          const onPick = (e) => { e.preventDefault(); e.stopPropagation(); choose(rec); };
          btn.addEventListener('pointerdown', onPick);
          btn.addEventListener('mousedown', onPick);
          btn.addEventListener('click', (e) => { e.preventDefault(); if (!picking) choose(rec); });
        });
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        pop.innerHTML = '<div class="addr-sug-msg">Sin conexión — puedes escribir la dirección</div>';
      }
    }, 320);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) { e.stopPropagation(); hide(); }
  });
  input.addEventListener('blur', () => {
    setTimeout(() => { if (!picking) hide(); }, 180);
  });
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
    let added = 0;
    try { added = await applyWorkpackageForStage(pid, stageId); } catch (wpErr) { console.warn('[wp]', wpErr.message); }
    render();
    toast(added > 0 ? `Etapa actualizada · +${added} ${added === 1 ? 'tarea' : 'tareas'} del workpackage` : 'Etapa actualizada');
  } catch (e) {
    toastErr('No se pudo cambiar la etapa: ' + e.message);
    try { await loadCoreData(); } catch (err) { /* sin red */ }
    render();
  }
}

/* ---------- tareas ---------- */
async function requestToggleTaskDone(taskId) {
  const t = TASKS.find((x) => x.id === taskId);
  if (!t) return;
  if (t.status !== 'completada') {
    const blocking = getBlockingPrereq(t);
    if (blocking) {
      state.prereqTarget = {
        taskId: t.id,
        taskName: t.name,
        prereqId: blocking.id,
        prereqName: blocking.name,
      };
      state.sheetPick = null;
      state.sheet = 'confirm-prereq';
      render();
      return;
    }
  }
  await toggleTaskDone(taskId);
}
async function toggleTaskDone(taskId, opts = {}) {
  const t = TASKS.find((x) => x.id === taskId);
  if (!t) return;
  const next = t.status === 'completada' ? 'pendiente' : 'completada';
  if (next === 'pendiente' && !can('tasks.history')) {
    toastErr('Solo el administrador puede restaurar tareas completadas');
    return;
  }
  const nowIso = new Date().toISOString();
  try {
    await sbUpdate('tasks', taskId, { status: next });
    const audit = next === 'completada'
      ? { completedAt: nowIso, completedBy: state.session?.id || null, completedByName: state.session?.name || '' }
      : { completedAt: null, completedBy: null, completedByName: '' };
    await patchTasksMeta({ [taskId]: audit }).catch((e) => console.warn('[tasks-meta]', e.message));
    t.status = next;
    t.completedAt = audit.completedAt;
    t.completedBy = audit.completedBy;
    t.completedByName = audit.completedByName;
  } catch (e) {
    toastErr('No se pudo actualizar la tarea: ' + e.message);
    return;
  }
  const todayLocal = localDateISO(new Date());
  t.dueCls = next === 'completada' ? '' : (t.dueISO && (t.hasTime ? (t.dueAt < Date.now()) : (t.dueISO < todayLocal)) ? 'overdue' : '');
  if (next === 'completada' && route().screen === 'task' && (route().id === taskId || state.taskId === taskId)) {
    back();
  } else {
    render();
  }
  if (opts.silent) return;
  toast(next === 'completada' ? 'Tarea completada y archivada' : 'Tarea restaurada');
}
async function restoreTask(taskId) {
  if (!can('tasks.history')) { toastErr('Solo el administrador puede restaurar tareas'); return; }
  const t = TASKS.find((x) => x.id === taskId);
  if (!t || t.status !== 'completada') return;
  await toggleTaskDone(taskId);
}

/* ---------- login ---------- */
async function doLogin() {
  if (state.loginBusy) return;
  const user = ($('#loginUser')?.value || '').trim();
  const pass = $('#loginPass')?.value || '';
  state.loginUserDraft = user;
  if (!user || !pass) {
    state.loginError = 'Ingresa tu usuario y contraseña.';
    render();
    return;
  }
  state.loginBusy = true;
  state.loginError = '';
  render();
  try {
    const rows = await rpc('login_user', { p_username: user, p_password: pass }, { timeoutMs: 15000 });
    if (!rows || !rows.length) {
      state.loginError = 'Usuario o contraseña incorrectos. Intenta de nuevo.';
      state.loginBusy = false;
      render();
      return;
    }
    const sess = rows[0];
    state.loginUserDraft = '';
    state.loginError = '';
    saveSession({ id: String(sess.id), username: sess.username, name: sess.name, role: sess.role, perms: normalizePerms(sess.role) });
    state.dbLoaded = false;
    state._signedKeys = new Set();
    state.boardHtmlCache = {};
    state.dismissedTasks = [];
    await loadCoreData();
    state.stack = [{ screen: 'home' }];
    state.projTab = 0;
    state.loginBusy = false;
    state.animNext = false;
    resetHistoryBase();
    render();
    if (!applyPendingSharedContact() && !applyPendingSharedFiles()) toast(`Hola, ${sess.name.split(/\s+/)[0]}`);
  } catch (e) {
    console.warn('[login]', e.message);
    state.loginError = e?.name === 'AbortError'
      ? 'La conexión tardó demasiado. Intenta de nuevo.'
      : 'No se pudo iniciar sesión. Revisa tu conexión e intenta de nuevo.';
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
  state.loginBusy = false;
  state.loginUserDraft = '';
  state.animNext = false;
  resetHistoryBase();
  render();
}

/* ---------- subida de archivos (delegado) ---------- */
async function handlePhotoFiles(files, explicitPid) {
  const pid = explicitPid || currentProjectId();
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
async function handleDesignFiles(files, explicitPid) {
  const pid = explicitPid || currentProjectId();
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
async function handleContractFiles(files, explicitPid) {
  const pid = explicitPid || currentProjectId();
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
    if (el.id === 'matBulkInput') { await handleMatBulkFiles([...el.files]); el.value = ''; return; }
    if (el.dataset && el.dataset.fwInput && state.fwDraft) {
      const path = el.dataset.fwInput;
      const val = el.type === 'number' ? fwNum(el.value, Number(el.min) || 0, Number(el.max) || 999, 0) : el.value;
      fwSetByPath(state.fwDraft, path, val);
      if (path === 'nombre') {
        const subEl = document.querySelector('.fw-topbar .tiny.muted');
        if (subEl) subEl.textContent = val || FW_TIPO_LABEL[state.fwDraft.tipo] || '';
      }
      const amtEl = document.querySelector('#fwPriceBar .fw-pb-amt');
      if (amtEl && can('commercial.view')) amtEl.textContent = fmtCLP(computeFichaEstimate(state.fwDraft).total);
      return;
    }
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
      return;
    }
    if (el.classList && el.classList.contains('perm-chk')) {
      const cur = {};
      document.querySelectorAll('.perm-chk').forEach((chk) => {
        if (chk.dataset.perm) cur[chk.dataset.perm] = !!chk.checked;
      });
      const preset = rolePresetOf(cur);
      document.querySelectorAll('.role-preset-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.act === `userPreset:${preset}`);
      });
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
  if (e.target.dataset && e.target.dataset.fwInput && state.fwDraft) {
    const path = e.target.dataset.fwInput;
    const val = e.target.type === 'number' ? (e.target.value === '' ? 0 : Number(e.target.value)) : e.target.value;
    if (e.target.type === 'number' && !Number.isFinite(val)) return;
    fwSetByPath(state.fwDraft, path, val);
    if (path === 'nombre') {
      const subEl = document.querySelector('.fw-topbar .tiny.muted');
      if (subEl) subEl.textContent = val || FW_TIPO_LABEL[state.fwDraft.tipo] || '';
    }
    const amtEl = document.querySelector('#fwPriceBar .fw-pb-amt');
    if (amtEl && can('commercial.view')) amtEl.textContent = fmtCLP(computeFichaEstimate(state.fwDraft).total);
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
    address: val('#ncAddress') || null,
    city: val('#ncCity') || null,
  };
  const wasEdit = !!state.contactTarget;
  if (wasEdit) {
    await sbUpdate('contacts', state.contactTarget, body);
    const c = findContact(state.contactTarget);
    if (c) Object.assign(c, { firstName: body.name, surname: body.surname || '', name: [body.name, body.surname].filter(Boolean).join(' '), rut: body.rut || '', phone: body.phone, email: body.email || '', address: body.address || '', city: body.city || '', initials: initialsOf([body.name, body.surname].filter(Boolean).join(' ')) });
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
  const cid = state.createContactId || state.newProjectClient
    || (route().screen === 'contact' ? route().id : undefined)
    || (route().screen === 'project' ? findProject(route().kid, route().id)?.clientId : undefined)
    || CONTACTS[0]?.id;
  if (!cid) { toastErr('Asocia un contacto al proyecto'); return; }
  const wasEdit = !!state.projectTarget;
  if (wasEdit) {
    await sbUpdate('projects', state.projectTarget, { name, address: address || null, contact_id: cid });
    const p = findProject(state.projectTarget);
    if (p) {
      if (p.clientId !== cid) {
        CONTACT_PROJECTS[p.clientId] = (CONTACT_PROJECTS[p.clientId] || []).filter((x) => x.id !== p.id);
        p.clientId = cid;
        (CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || []).unshift(p);
      }
      p.name = name; p.address = address;
    }
    state.sheet = null; state.projectTarget = null; state.createDraft = {};
    render();
    toast('Proyecto guardado');
  } else {
    const firstStage = STAGES[0];
    const row = await sbInsert('projects', { name, address: address || null, contact_id: cid, stage_id: firstStage ? firstStage.id : null, priority: 'media' });
    const proj = {
      id: String(row.id), kid: String(row.id), name: row.name || name, clientId: String(row.contact_id || cid),
      stageId: String(row.stage_id || firstStage?.id || ''), stageName: firstStage?.name || '', stageColor: firstStage?.color || '#7B68EE',
      stageIdx: 0, priority: row.priority || 'media', address: row.address || address, tipo: '', surface: '', melaminas: [],
      materialCubierta: '', materials: '—', scope: '', fechaVisita: null, fechaInstalacion: null, delivery: null,
      boardHtml: '', active: true, approvedNeto: 0, approvedIva: 0, approvedTotal: 0, color: firstStage?.color || '#7B68EE',
    };
    PROJECTS.unshift(proj);
    (CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || []).unshift(proj);
    let wpAdded = 0;
    if (firstStage && firstStage.id) {
      try { wpAdded = await applyWorkpackageForStage(proj.id, firstStage.id); } catch (wpErr) { console.warn('[wp]', wpErr.message); }
    }
    state.sheet = null; state.sheetPick = null; state.createDraft = {}; state.newProjectClient = undefined; state.createContactId = undefined;
    state.projTab = 0;
    go('project', { kid: proj.id, id: proj.id });
    toast(wpAdded > 0 ? `Proyecto creado · +${wpAdded} ${wpAdded === 1 ? 'tarea' : 'tareas'} base` : 'Proyecto creado');
  }
}

async function startFichaFromSheet() {
  const val = (id, key) => ($(id) ? $(id).value.trim() : String(state.createDraft?.[key] || '').trim());
  const isNewClient = !!state.fichaNewClient;
  let cid = isNewClient ? '' : String(state.fichaClientId || '');
  let clientObj = cid ? findContact(cid) : null;

  if (isNewClient) {
    if (!can('contacts.create')) { toastErr('Tu rol no puede crear clientes'); return; }
    const first = val('#nfClientName', 'nfClientName');
    const phoneRaw = val('#nfClientPhone', 'nfClientPhone');
    if (!first || !phoneRaw) { toastErr('Completa nombre y teléfono del cliente'); return; }
    const cBody = {
      name: first,
      surname: val('#nfClientSurname', 'nfClientSurname') || null,
      phone: normalizePhoneCL(phoneRaw),
    };
    const cRow = await sbInsert('contacts', cBody);
    const full = [cRow.name, cRow.surname].filter(Boolean).join(' ');
    clientObj = {
      id: String(cRow.id), name: full, firstName: cRow.name || '', surname: cRow.surname || '',
      rut: cRow.rut || '', phone: cRow.phone || '', email: cRow.email || '', company: cRow.company || '',
      role: cRow.company || 'Cliente', address: cRow.address || '', city: cRow.city || '', notes: cRow.notes || '',
      initials: initialsOf(full), color: CONTACT_COLORS[CONTACTS.length % CONTACT_COLORS.length],
    };
    CONTACTS.push(clientObj);
    CONTACT_PROJECTS[clientObj.id] = CONTACT_PROJECTS[clientObj.id] || [];
    cid = clientObj.id;
  } else if (!clientObj) {
    toastErr('Selecciona o crea un cliente');
    return;
  }

  const cProjs = PROJECTS.filter((pp) => String(pp.clientId) === String(cid));
  const autoNewProj = isNewClient || cProjs.length === 0;
  const needNewProj = autoNewProj || !!state.fichaNewProject;
  let proj = (!needNewProj && state.fichaProjectId) ? cProjs.find((pp) => String(pp.id) === String(state.fichaProjectId)) || null : null;

  if (!proj) {
    if (!can('projects.create')) { toastErr('Tu rol no puede crear proyectos'); return; }
    const projName = val('#nfProjName', 'nfProjName');
    if (!projName) { toastErr('Escribe el nombre del proyecto'); return; }
    const projAddr = val('#nfProjAddress', 'nfProjAddress') || clientObj.address || '';
    const firstStage = STAGES[0];
    const pRow = await sbInsert('projects', {
      name: projName,
      address: projAddr || null,
      contact_id: cid,
      stage_id: firstStage ? firstStage.id : null,
      priority: 'media',
    });
    proj = {
      id: String(pRow.id), kid: String(pRow.id), name: pRow.name || projName, clientId: String(pRow.contact_id || cid),
      stageId: String(pRow.stage_id || firstStage?.id || ''), stageName: firstStage?.name || '', stageColor: firstStage?.color || '#7B68EE',
      stageIdx: 0, priority: pRow.priority || 'media', address: pRow.address || projAddr, tipo: '', surface: '', melaminas: [],
      materialCubierta: '', materials: '—', scope: '', fechaVisita: null, fechaInstalacion: null, delivery: null,
      boardHtml: '', active: true, approvedNeto: 0, approvedIva: 0, approvedTotal: 0, color: firstStage?.color || '#7B68EE',
    };
    PROJECTS.unshift(proj);
    (CONTACT_PROJECTS[cid] = CONTACT_PROJECTS[cid] || []).unshift(proj);
    if (firstStage && firstStage.id) {
      try { await applyWorkpackageForStage(proj.id, firstStage.id); } catch (wpErr) { console.warn('[wp]', wpErr.message); }
    }
  }

  state.sheet = null;
  state.sheetPick = null;
  state.createDraft = {};
  state.fichaNewClient = false;
  state.fichaNewProject = false;
  state.fichaClientId = '';
  state.fichaProjectId = '';

  ensureMaterialPhotosSigned().catch(() => {});
  state.fwPid = proj.id;
  state.fwDraft = createDefaultFicha('cocina', proj);
  state.fwStep = 0;
  state.fwStepDir = '';
  state.fwBreakdownOpen = false;
  state.fwEditBlock = null;
  state.fwMatPicker = null;
  state.fwModAddRow = null;
  state.fwLaySel = null;
  state.fwLayTool = 'select';
  state.fwLayFull = false;
  state.fwLayCam = null;
  state.fwLayUndo = [];
  state.fwLayMulti = [];
  state.fwLayMultiMode = false;
  go('ficha-wizard', { kid: proj.id, id: state.fwDraft.id });
}

async function saveTaskForm() {
  if (!can('tasks.write')) { toastErr('Tu rol no puede editar tareas'); return; }
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#ntName');
  if (!name) { toastErr('Escribe el nombre de la tarea'); return; }
  const routeProj = (route().screen === 'project' || route().screen === 'project-tasks') ? findProject(route().kid, route().id) : null;
  const wasEdit = !!state.taskTarget;
  const existing = wasEdit ? TASKS.find((x) => x.id === state.taskTarget) : null;
  const projectId = state.createProjectKid !== undefined
    ? (state.createProjectKid || null)
    : (existing ? (existing.projectId || null) : (routeProj ? routeProj.id : null));
  const stageId = projectId
    ? ($('#ntStage') ? ($('#ntStage').value || null) : (state.createTaskStageId !== undefined ? (state.createTaskStageId || null) : (existing?.stageId || findProject(projectId)?.stageId || null)))
    : null;
  const dependsOnTaskId = projectId
    ? ($('#ntDependsOn') ? ($('#ntDependsOn').value || null) : (state.createDependsOnId !== undefined ? (state.createDependsOnId || null) : (existing?.dependsOnTaskId || null)))
    : null;
  const assigneeIds = Array.isArray(state.createAssigneeIds)
    ? [...new Set(state.createAssigneeIds.map(String).filter(Boolean))]
    : (existing ? (Array.isArray(existing.assigneeIds) ? existing.assigneeIds.slice() : []) : (isAdminUser() ? [] : (state.session ? [String(state.session.id)] : [])));
  const due = val('#ntDue');
  const dueTime = val('#ntDueTime');
  if (dueTime && !due) { toastErr('Selecciona una fecha para indicar la hora'); return; }
  const due_date = buildDueISO(due, dueTime);
  const body = {
    name,
    description: val('#ntDesc'),
    priority: 'media',
    status: wasEdit ? existing.status : 'pendiente',
    due_date,
    project_id: projectId || null,
    assignee_id: assigneeIds[0] || null,
  };
  let savedRow = null;
  if (wasEdit) {
    savedRow = await sbUpdate('tasks', state.taskTarget, body);
  } else {
    savedRow = await sbInsert('tasks', body);
  }
  const taskId = String(savedRow.id);
  const metaEntry = {
    stageId,
    assigneeIds,
    dependsOnTaskId: dependsOnTaskId && dependsOnTaskId !== taskId ? dependsOnTaskId : null,
    hasTime: !!dueTime,
    dueTime: dueTime || '',
    templateKey: existing?.templateKey || null,
    completedAt: existing?.completedAt || null,
    completedBy: existing?.completedBy || null,
    completedByName: existing?.completedByName || '',
  };
  await patchTasksMeta({ [taskId]: metaEntry }).catch((e) => console.warn('[tasks-meta]', e.message));
  const mapped = mapTasks([savedRow], { ...TASKS_META, [taskId]: metaEntry }, PROJECTS)[0];
  if (wasEdit) {
    const i = TASKS.findIndex((x) => x.id === state.taskTarget);
    if (i >= 0 && mapped) TASKS[i] = mapped;
  } else if (mapped) {
    TASKS.unshift(mapped);
  }
  state.sheet = null; state.sheetPick = null; state.createDraft = {};
  state.createProjectKid = undefined; state.createAssigneeIds = undefined;
  state.createTaskStageId = undefined; state.createDependsOnId = undefined;
  state.taskTarget = null;
  if (!wasEdit && route().screen !== 'project-tasks') {
    go('task', { id: taskId });
  } else {
    render();
  }
  toast('Tarea guardada');
}

async function saveWpItemForm() {
  if (!can('stages.edit')) { toastErr('Solo administradores'); return; }
  const stageId = state.wpStageId || route().id;
  if (!stageId) return;
  const val = (id) => ($(id) ? $(id).value.trim() : '');
  const name = val('#wpName');
  if (!name) { toastErr('Escribe el nombre de la tarea base'); return; }
  const offRaw = val('#wpOffsetDays');
  let offsetDays = null;
  if (offRaw !== '') {
    const n = parseInt(offRaw, 10);
    if (isNaN(n) || n < 0) { toastErr('El plazo en días debe ser 0 o mayor'); return; }
    offsetDays = n;
  }
  const hasTime = !!$('#wpHasTime')?.checked;
  const defaultTime = hasTime ? (val('#wpDefaultTime') || '10:00') : '';
  const dependsOn = val('#wpDependsOn') || null;
  const list = getStageWorkpackage(stageId).slice();
  if (state.wpItemTarget) {
    const idx = list.findIndex((x) => x.id === state.wpItemTarget);
    if (idx >= 0) {
      list[idx] = { ...list[idx], name, offsetDays, hasTime, defaultTime, dependsOn: dependsOn === list[idx].id ? null : dependsOn };
    }
  } else {
    const newItemId = `wp_${stageId}_${Date.now().toString(36)}`;
    list.push({ id: newItemId, name, offsetDays, hasTime, defaultTime, dependsOn });
  }
  const nextWp = { ...(WORKPACKAGES || {}), [stageId]: list };
  try {
    await saveWorkpackages(nextWp);
  } catch (e) {
    toastErr(e.message);
    return;
  }
  state.sheet = null; state.wpItemTarget = null; state.createDraft = {};
  render();
  toast('Workpackage guardado');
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
  const username = val('#nuUsername').toLowerCase();
  const pass = $('#nuPassword')?.value || '';
  if (!name || !username) { toastErr('Completa nombre y usuario'); return; }
  if (/\s/.test(username)) { toastErr('El usuario no puede tener espacios'); return; }
  if (!state.userTarget && !pass) { toastErr('Escribe la contraseña inicial'); return; }
  const isSelf = !!state.userTarget && state.userTarget === state.session?.id;
  const activeEl = $('#nuActive');
  const activeVal = (!state.userTarget || isSelf) ? true : (activeEl ? !!activeEl.checked : true);
  const perms = {};
  document.querySelectorAll('.perm-chk').forEach((chk) => {
    const k = chk.dataset.perm;
    if (k) perms[k] = !!chk.checked;
  });
  if (isSelf) perms.team_admin = true;
  const dbRole = dbRoleForPerms(perms);
  let rows;
  try {
    rows = await rpc('admin_upsert_user', {
      p_admin_id: state.session.id,
      p_id: state.userTarget || null,
      p_username: username,
      p_password: pass || null,
      p_name: name,
      p_role: dbRole,
      p_active: activeVal,
    });
  } catch (e) {
    const msg = String(e?.message || '');
    if (/23505|duplicate|unique/i.test(msg)) { toastErr('Ese usuario ya existe'); return; }
    throw e;
  }
  const savedRow = Array.isArray(rows) ? rows[0] : rows;
  const savedId = String(savedRow?.id || state.userTarget || '');
  if (!savedId) throw new Error('No se pudo obtener el ID del usuario guardado');
  const nextPermsMap = { ...(USER_CONFIG.perms || {}) };
  nextPermsMap[savedId] = perms;
  const nextHidden = (USER_CONFIG.hiddenIds || []).filter((hid) => String(hid) !== savedId);
  await saveUserConfig({ hiddenIds: nextHidden, perms: nextPermsMap });
  TEAM = mapTeamMembers(await rpc('list_team_members', {}), USER_CONFIG);
  if (savedId === state.session?.id) {
    saveSession({ ...state.session, name, username, role: dbRole, perms });
  }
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
  if (field === 'address') {
    input.setAttribute('autocomplete', 'off');
    bindAddressAutocomplete(input);
  }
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
  } else if (kind === 'user') {
    if (id === state.session?.id) throw new Error('No puedes eliminar tu propio usuario');
    const u = TEAM.find((x) => x.id === id);
    let hardDeleted = false;
    try {
      await rpc('admin_delete_user', { p_admin_id: state.session.id, p_user_id: id });
      hardDeleted = true;
    } catch (e) {
      const msg = String(e?.message || '');
      if (!/404|PGRST202|Could not find|not exist/i.test(msg)) throw e;
    }
    if (!hardDeleted) {
      await rpc('admin_upsert_user', {
        p_admin_id: state.session.id,
        p_id: id,
        p_username: `del_${Date.now().toString(36)}_${id.slice(0, 6)}`,
        p_password: newId() + newId(),
        p_name: u?.name || 'Eliminado',
        p_role: 'produccion',
        p_active: false,
      });
    }
    const nextCfg = {
      hiddenIds: [...new Set([...(USER_CONFIG.hiddenIds || []), id])],
      perms: { ...(USER_CONFIG.perms || {}) },
    };
    delete nextCfg.perms[id];
    await saveUserConfig(nextCfg);
    TEAM = TEAM.filter((x) => x.id !== id);
    state.sheet = null; state.deleteTarget = null; state.sheetPick = null; state.userTarget = null;
    render();
    toast('Usuario eliminado');
    return;
  } else if (kind === 'ficha') {
    const pid = state.deleteTarget?.pid;
    if (pid) {
      const next = (FICHAS_BY_PROJECT[pid] || []).filter((x) => x.id !== id);
      await saveProjectFichas(pid, next);
    }
    state.sheet = null; state.deleteTarget = null;
    if (route().screen === 'ficha-doc') back(); else render();
    toast('Ficha eliminada');
    return;
  } else if (kind === 'material') {
    const catKey = state.deleteTarget?.catKey || state.matTab || 'melaminas';
    const nextList = (MATERIALS_CATALOG[catKey] || []).filter((x) => x.id !== id);
    await saveMaterialsCatalog({ ...MATERIALS_CATALOG, [catKey]: nextList });
    state.sheet = null; state.deleteTarget = null;
    render();
    toast('Material eliminado');
    return;
  } else if (kind === 'task') {
    await sbDelete('tasks', id);
    const depUpdates = {};
    TASKS.forEach((x) => {
      if (x.dependsOnTaskId === id) {
        x.dependsOnTaskId = null;
        depUpdates[x.id] = { dependsOnTaskId: null };
      }
    });
    patchTasksMeta(depUpdates, [id]).catch(() => {});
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
  if ((act.startsWith('fw') || act.startsWith('mat') || act === 'openMaterials' || act === 'openTariffs' || act === 'saveTariffs' || act === 'resetTariffs') && typeof handleFichaWizardAct === 'function') {
    const handled = await handleFichaWizardAct(act, el, id);
    if (handled) return;
  }
  const paramsOf = (a) => a.slice(a.indexOf(':') + 1);
  if (act.startsWith('tab:')) { tab(paramsOf(act)); return; }
  if (act.startsWith('theme:')) { state.theme = paramsOf(act); savePrefs(); render(); return; }
  if (act.startsWith('polish:')) { state.polish = paramsOf(act) === 'classic' ? 'classic' : 'pro'; savePrefs(); render(); return; }
  if (act.startsWith('homeTaskScope:')) { state.homeTaskScope = paramsOf(act) === 'mine' ? 'mine' : 'all'; savePrefs(); render(); return; }
  if (act.startsWith('toast:')) { toast(paramsOf(act)); return; }
  if (act.startsWith('stageFilter:')) { state.projStageFilter = paramsOf(act); render(); return; }
  if (act.startsWith('userPreset:')) {
    const preset = paramsOf(act);
    const base = DEFAULT_PERMS[preset];
    if (!base) return;
    document.querySelectorAll('.perm-chk').forEach((chk) => {
      const k = chk.dataset.perm;
      if (chk.disabled && k === 'team_admin') { chk.checked = true; return; }
      chk.checked = !!base[k];
    });
    document.querySelectorAll('.role-preset-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.act === `userPreset:${preset}`);
    });
    return;
  }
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
      if (!can('tasks.write')) { toastErr('Tu rol no puede crear tareas'); return; }
      const rp = (route().screen === 'project' || route().screen === 'project-tasks') ? findProject(route().kid, route().id) : null;
      state.sheet = 'task-form';
      state.taskTarget = null;
      state.createAssigneeIds = isAdminUser() ? [] : (state.session ? [String(state.session.id)] : []);
      state.createProjectKid = rp ? rp.id : '';
      state.createTaskStageId = rp ? rp.stageId : '';
      state.createDependsOnId = '';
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
    } else if (sid === 'ficha') {
      const rp = (route().screen === 'project' || route().screen === 'project-tasks' || route().screen === 'ficha' || route().screen === 'ficha-doc')
        ? findProject(route().kid, route().id) : null;
      const rc = route().screen === 'contact' ? route().id : (rp ? rp.clientId : '');
      state.fichaClientId = rc ? String(rc) : '';
      state.fichaNewClient = !CONTACTS.length && can('contacts.create');
      const cProjs = rc ? PROJECTS.filter((pp) => String(pp.clientId) === String(rc)) : [];
      state.fichaProjectId = rp ? String(rp.id) : (cProjs[0]?.id ? String(cProjs[0].id) : '');
      state.fichaNewProject = !state.fichaProjectId && can('projects.create');
      state.sheet = 'ficha-form';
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
    if (state.sheetPick === 'project' && state.createProjectKid === undefined) {
      const rp = (route().screen === 'project' || route().screen === 'project-tasks') ? findProject(route().kid, route().id) : null;
      const existingTask = state.taskTarget ? TASKS.find((x) => x.id === state.taskTarget) : null;
      state.createProjectKid = existingTask ? (existingTask.projectId || '') : (rp ? rp.id : '');
    }
    if (state.sheetPick === 'assignees' && !Array.isArray(state.createAssigneeIds)) {
      const existingTask = state.taskTarget ? TASKS.find((x) => x.id === state.taskTarget) : null;
      state.createAssigneeIds = existingTask ? (existingTask.assigneeIds || []).slice() : [];
    }
    render();
    return;
  }

  switch (act) {
    case 'pickBack': state.sheetPick = null; render(); break;
    case 'pickContact': state.createContactId = id; state.newProjectClient = undefined; state.sheetPick = null; render(); break;
    case 'pickFichaClient': {
      state.fichaClientId = String(id || '');
      state.fichaNewClient = false;
      const cProjs = PROJECTS.filter((pp) => String(pp.clientId) === String(state.fichaClientId));
      if (cProjs.length > 0) {
        state.fichaProjectId = String(cProjs[0].id);
        state.fichaNewProject = false;
      } else {
        state.fichaProjectId = '';
        state.fichaNewProject = true;
      }
      state.sheetPick = null;
      render();
      break;
    }
    case 'pickFichaProject':
      state.fichaProjectId = String(id || '');
      state.fichaNewProject = false;
      state.sheetPick = null;
      render();
      break;
    case 'fichaPickNewClient':
      captureDraft();
      state.fichaNewClient = true;
      state.fichaClientId = '';
      state.fichaProjectId = '';
      state.fichaNewProject = true;
      state.sheetPick = null;
      render();
      break;
    case 'fichaPickNewProject':
      captureDraft();
      state.fichaNewProject = true;
      state.fichaProjectId = '';
      state.sheetPick = null;
      render();
      break;
    case 'fichaToggleNewClient':
      captureDraft();
      state.fichaNewClient = !state.fichaNewClient;
      if (state.fichaNewClient) {
        state.fichaNewProject = true;
        state.fichaProjectId = '';
      } else {
        if (!state.fichaClientId && CONTACTS[0]?.id) state.fichaClientId = String(CONTACTS[0].id);
        const cProjs = state.fichaClientId ? PROJECTS.filter((pp) => String(pp.clientId) === String(state.fichaClientId)) : [];
        state.fichaProjectId = cProjs[0]?.id ? String(cProjs[0].id) : '';
        state.fichaNewProject = cProjs.length === 0;
      }
      render();
      break;
    case 'fichaToggleNewProject':
      captureDraft();
      state.fichaNewProject = !state.fichaNewProject;
      if (!state.fichaNewProject && !state.fichaProjectId && state.fichaClientId) {
        const cProjs = PROJECTS.filter((pp) => String(pp.clientId) === String(state.fichaClientId));
        if (cProjs[0]?.id) state.fichaProjectId = String(cProjs[0].id);
      }
      render();
      break;
    case 'startFichaFromSheet':
      await startFichaFromSheet();
      break;
    case 'pickProject': {
      state.createProjectKid = id || '';
      const pp = id ? PROJECTS.find((x) => x.id === id) : null;
      state.createTaskStageId = pp ? pp.stageId : '';
      state.createDependsOnId = '';
      if (state.createDraft) {
        delete state.createDraft.ntStage;
        delete state.createDraft.ntDependsOn;
      }
      state.sheetPick = null;
      render();
      break;
    }
    case 'clearAssigneePick':
      state.createAssigneeIds = [];
      render();
      break;
    case 'toggleAssigneePick': {
      const cur = Array.isArray(state.createAssigneeIds) ? state.createAssigneeIds.map(String) : [];
      const sid = String(id || '');
      if (sid) {
        state.createAssigneeIds = cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid];
      }
      render();
      break;
    }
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
    case 'homeCheck': case 'toggleTaskStatus': await requestToggleTaskDone(id); break;
    case 'restoreTask': await restoreTask(id); break;
    case 'cancelPrereq': state.prereqTarget = null; state.sheet = null; render(); break;
    case 'openPrereqTask': state.prereqTarget = null; state.sheet = null; if (id) go('task', { id }); else render(); break;
    case 'confirmPrereqDone': {
      const tid = state.prereqTarget?.taskId;
      state.prereqTarget = null;
      state.sheet = null;
      if (tid) await toggleTaskDone(tid);
      else render();
      break;
    }
    case 'openProjectTasks':
      state.projTasksView = 'active';
      go('project-tasks', { kid: el.dataset.kid || id, id });
      break;
    case 'toggleProjTasksView':
      if (!can('tasks.history')) break;
      state.projTasksView = state.projTasksView === 'history' ? 'active' : 'history';
      render();
      break;
    case 'newProjectTask': {
      if (!can('tasks.write')) { toastErr('Tu rol no puede crear tareas'); break; }
      const proj = findProject(id);
      state.taskTarget = null; state.createDraft = {}; state.sheetPick = null;
      state.createProjectKid = proj ? proj.id : '';
      state.createTaskStageId = proj ? proj.stageId : '';
      state.createDependsOnId = '';
      state.createAssigneeIds = isAdminUser() ? [] : (state.session ? [String(state.session.id)] : []);
      state.sheet = 'task-form';
      render();
      break;
    }
    case 'applyStageWp': {
      if (!can('stages.edit')) break;
      const stageId = el.dataset.stage || '';
      if (!id || !stageId) break;
      try {
        const added = await applyWorkpackageForStage(id, stageId);
        render();
        toast(added > 0 ? `+${added} ${added === 1 ? 'tarea agregada' : 'tareas agregadas'} del workpackage` : 'El workpackage ya estaba cargado');
      } catch (e) {
        toastErr('No se pudo cargar el workpackage: ' + e.message);
      }
      break;
    }
    case 'openStageWp':
      state.wpStageId = id;
      go('stage-workpackage', { id });
      break;
    case 'addWpItem':
      if (!can('stages.edit')) break;
      state.wpStageId = el.dataset.stage || route().id;
      state.wpItemTarget = null;
      state.createDraft = {};
      state.sheetPick = null;
      state.sheet = 'wp-item-form';
      render();
      break;
    case 'editWpItem':
      if (!can('stages.edit')) break;
      state.wpStageId = el.dataset.stage || route().id;
      state.wpItemTarget = id;
      state.createDraft = {};
      state.sheetPick = null;
      state.sheet = 'wp-item-form';
      render();
      break;
    case 'deleteWpItem': {
      if (!can('stages.edit')) break;
      const stageId = el.dataset.stage || route().id;
      const list = getStageWorkpackage(stageId).filter((x) => x.id !== id).map((x) => (x.dependsOn === id ? { ...x, dependsOn: null } : x));
      try {
        await saveWorkpackages({ ...(WORKPACKAGES || {}), [stageId]: list });
        render();
        toast('Tarea base eliminada');
      } catch (e) {
        toastErr(e.message);
      }
      break;
    }
    case 'wpItemUp': case 'wpItemDown': {
      if (!can('stages.edit')) break;
      const stageId = el.dataset.stage || route().id;
      const list = getStageWorkpackage(stageId).slice();
      const idx = list.findIndex((x) => x.id === id);
      const j = act === 'wpItemUp' ? idx - 1 : idx + 1;
      if (idx < 0 || j < 0 || j >= list.length) break;
      const tmp = list[idx]; list[idx] = list[j]; list[j] = tmp;
      try {
        await saveWorkpackages({ ...(WORKPACKAGES || {}), [stageId]: list });
        render();
      } catch (e) {
        toastErr(e.message);
      }
      break;
    }
    case 'resetStageWp': {
      if (!can('stages.edit')) break;
      const stageId = el.dataset.stage || route().id;
      const def = (typeof DEFAULT_WORKPACKAGES === 'object' && Array.isArray(DEFAULT_WORKPACKAGES[stageId]))
        ? DEFAULT_WORKPACKAGES[stageId].map((x) => ({ ...x }))
        : [];
      try {
        await saveWorkpackages({ ...(WORKPACKAGES || {}), [stageId]: def });
        render();
        toast('Plantilla sugerida restaurada');
      } catch (e) {
        toastErr(e.message);
      }
      break;
    }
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
    case 'sheet:new-task': {
      if (!can('tasks.write')) { toastErr('Tu rol no puede crear tareas'); break; }
      const rp = (route().screen === 'project' || route().screen === 'project-tasks') ? findProject(route().kid, route().id) : null;
      state.taskTarget = null; state.createDraft = {}; state.sheetPick = null;
      state.createAssigneeIds = isAdminUser() ? [] : (state.session ? [String(state.session.id)] : []);
      state.createProjectKid = rp ? rp.id : '';
      state.createTaskStageId = rp ? rp.stageId : '';
      state.createDependsOnId = '';
      state.sheet = 'task-form';
      render();
      break;
    }
    case 'editTask': {
      if (!can('tasks.write')) { toastErr('Tu rol no puede editar tareas'); break; }
      const t = TASKS.find((x) => x.id === id);
      state.taskTarget = id; state.createDraft = {}; state.sheetPick = null;
      state.createAssigneeIds = t ? (Array.isArray(t.assigneeIds) ? t.assigneeIds.slice() : []) : [];
      state.createProjectKid = t ? (t.projectId || '') : '';
      state.createTaskStageId = t ? (t.stageId || '') : '';
      state.createDependsOnId = t ? (t.dependsOnTaskId || '') : '';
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
    case 'saveWpItem': await saveWpItemForm(); break;
    case 'saveFicha': await saveFichaForm(); break;
    case 'saveQuoteEdit': await saveQuoteForm(); break;
    case 'saveUser': await saveUserForm(); break;
    case 'addUser': state.userTarget = null; state.createDraft = {}; state.sheetPick = null; state.sheet = 'user-form'; render(); break;
    case 'editUser': state.userTarget = id; state.createDraft = {}; state.sheetPick = null; state.sheet = 'user-form'; render(); break;
    case 'deleteUserAsk': {
      const u = TEAM.find((x) => x.id === id);
      if (!u) break;
      if (id === state.session?.id) { toastErr('No puedes eliminar tu propio usuario'); break; }
      openDelete('user', { id, name: `${u.name} (@${u.username})` });
      break;
    }
    case 'togglePassVis': {
      const targetId = el.dataset.target;
      const inp = targetId ? document.getElementById(targetId) : null;
      if (!inp) break;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      el.innerHTML = icon(show ? 'eyeOff' : 'eye', 'sm');
      el.setAttribute('aria-label', show ? 'Ocultar contraseña' : 'Mostrar contraseña');
      el.setAttribute('aria-pressed', String(show));
      break;
    }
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
      state.createContactId = undefined; state.createProjectKid = undefined; state.createAssigneeIds = undefined;
      state.createTaskStageId = undefined; state.createDependsOnId = undefined; state.prereqTarget = null; state.wpItemTarget = null;
      state.newProjectClient = undefined; state.contactTarget = null; state.projectTarget = null; state.taskTarget = null; state.userTarget = null;
      render();
      break;
    case 'doLogin': await doLogin(); break;
    case 'cancelSharedFiles':
      state.pendingSharedFiles = null;
      state.sheet = null;
      render();
      break;
    case 'saveSharedFiles': {
      const pid = $('#sfProject')?.value;
      const dest = $('#sfDest')?.value || 'photos';
      const files = (state.pendingSharedFiles || []).slice();
      if (!pid || !files.length) break;
      state.sheet = null;
      state.pendingSharedFiles = null;
      render();
      if (dest === 'photos') await handlePhotoFiles(files, pid);
      else if (dest === 'designs') await handleDesignFiles(files, pid);
      else if (dest === 'contracts') {
        for (const f of files) await handleContractFiles([f], pid);
      }
      if (currentProjectId() !== pid) {
        go('project', { id: pid });
      }
      break;
    }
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
  if (e.target.id === 'loginUser' && e.key === 'Enter') {
    e.preventDefault();
    const passEl = $('#loginPass');
    if (passEl && !passEl.value) passEl.focus();
    else await doLogin();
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

/* ---------- Web Share Target: importar contacto desde .vcf (vCard) ---------- */
const SHARE_CACHE_NAME = 'qbo-share-v1';
const SHARE_CACHE_KEY = './__shared_vcard';
const PENDING_CONTACT_KEY = 'qboPendingContactV1';

function decodeQuotedPrintableUTF8(str) {
  const cleaned = String(str || '').replace(/=\r?\n/g, '');
  const bytes = [];
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(cleaned.slice(i + 1, i + 3))) {
      bytes.push(parseInt(cleaned.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(cleaned.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  } catch (e) {
    return cleaned;
  }
}

function unescapeVCard(val) {
  return String(val || '')
    .replace(/\\n/gi, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseVCard(raw) {
  if (!raw || !/BEGIN:VCARD/i.test(raw)) return null;
  /* Unfold folded lines (RFC 2426 / 6350) */
  const text = String(raw).replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '');
  const lines = text.split('\n');
  let fn = '', given = '', family = '', company = '', title = '', address = '', city = '';
  const phones = [];
  const emails = [];
  const notes = [];
  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx < 0) continue;
    const head = line.slice(0, idx);
    let val = line.slice(idx + 1);
    const parts = head.split(';');
    const prop = parts[0].replace(/^[^.]+\./, '').toUpperCase();
    const params = parts.slice(1).join(';').toUpperCase();
    if (/QUOTED-PRINTABLE/.test(params)) {
      val = decodeQuotedPrintableUTF8(val);
    }
    if (prop === 'FN') {
      fn = unescapeVCard(val);
    } else if (prop === 'N') {
      const comps = val.split(';').map(unescapeVCard);
      if (comps[0]) family = comps[0];
      if (comps[1]) given = comps[1];
    } else if (prop === 'TEL') {
      const ph = unescapeVCard(val).replace(/^tel:/i, '').trim();
      if (ph) {
        const score = /PREF/.test(params) ? 0 : (/CELL|MOBILE|IPHONE|WHATSAPP/.test(params) ? 1 : 2);
        phones.push({ ph, score });
      }
    } else if (prop === 'EMAIL') {
      const em = unescapeVCard(val).replace(/^mailto:/i, '').trim();
      if (em) {
        const score = /PREF/.test(params) ? 0 : 1;
        emails.push({ em, score });
      }
    } else if (prop === 'ORG') {
      const org = val.split(';').map(unescapeVCard).filter(Boolean);
      if (org[0] && !company) company = org[0];
    } else if (prop === 'TITLE') {
      const t = unescapeVCard(val);
      if (t) title = t;
    } else if (prop === 'ADR') {
      const comps = val.split(';').map(unescapeVCard);
      const street = [comps[2], comps[1]].filter(Boolean).join(', ');
      if (street && !address) address = street;
      if (comps[3] && !city) city = comps[3];
    } else if (prop === 'NOTE') {
      const n = unescapeVCard(val);
      if (n) notes.push(n);
    }
  }
  phones.sort((a, b) => a.score - b.score);
  emails.sort((a, b) => a.score - b.score);
  if (!given && fn) {
    const sp = splitName(fn);
    given = sp.first;
    if (!family) family = sp.last;
  }
  const extraPhones = phones.slice(1).map((x) => `Tel. alt.: ${x.ph}`);
  const allNotes = [
    ...(title ? [`Cargo: ${title}`] : []),
    ...extraPhones,
    ...notes,
  ].join('\n');
  const draft = {};
  if (given) draft.ncName = given;
  if (family) draft.ncSurname = family;
  if (phones[0]) draft.ncPhone = phones[0].ph;
  if (emails[0]) draft.ncEmail = emails[0].em;
  if (company) draft.ncCompany = company;
  if (address) draft.ncAddress = address;
  if (city) draft.ncCity = city;
  if (allNotes) draft.ncNotes = allNotes;
  return Object.keys(draft).length ? draft : null;
}

function parseSharedTextFallback(title, text) {
  const combined = [title, text].filter(Boolean).join(' ').trim();
  if (!combined) return null;
  const draft = {};
  const phMatch = combined.match(/(?:\+?\d[\d\s\-()]{6,}\d)/);
  if (phMatch) draft.ncPhone = phMatch[0].trim();
  const mailMatch = combined.match(/[^\s@]+@[^\s@]+\.[^\s@]+/);
  if (mailMatch) draft.ncEmail = mailMatch[0].trim();
  let rem = combined;
  if (phMatch) rem = rem.replace(phMatch[0], '');
  if (mailMatch) rem = rem.replace(mailMatch[0], '');
  rem = rem.replace(/\s{2,}/g, ' ').trim();
  if (rem) {
    const sp = splitName(rem);
    if (sp.first) draft.ncName = sp.first;
    if (sp.last) draft.ncSurname = sp.last;
  }
  return Object.keys(draft).length ? draft : null;
}

function savePendingSharedContact(draft) {
  try { localStorage.setItem(PENDING_CONTACT_KEY, JSON.stringify(draft)); } catch (e) {}
}

function applyPendingSharedContact() {
  let raw = null;
  try { raw = localStorage.getItem(PENDING_CONTACT_KEY); } catch (e) {}
  if (!raw) return false;
  try { localStorage.removeItem(PENDING_CONTACT_KEY); } catch (e) {}
  if (!can('contacts.create')) {
    toastErr('Tu rol no tiene permiso para crear contactos');
    return true;
  }
  let draft = null;
  try { draft = JSON.parse(raw); } catch (e) {}
  if (!draft || typeof draft !== 'object' || !Object.keys(draft).length) return false;
  state.contactTarget = null;
  state.createDraft = draft;
  state.sheetPick = null;
  state.appsOpen = false;
  state.speedOpen = false;
  state.sheet = 'contact-form';
  render();
  toast('Contacto importado — revisa y guarda');
  return true;
}

async function consumePendingSharedContact() {
  const params = new URLSearchParams(location.search);
  const shared = params.get('shared');
  if (!shared) return false;
  try { history.replaceState({ qbo: 1, d: 0, kind: 'base' }, '', location.pathname + location.hash); } catch (e) {}
  if (shared === 'err') {
    toastErr('No se pudo leer el archivo .vcf compartido');
    return false;
  }
  if (!('caches' in window)) return false;
  try {
    const cache = await caches.open(SHARE_CACHE_NAME);
    const res = await cache.match(SHARE_CACHE_KEY);
    if (!res) return false;
    await cache.delete(SHARE_CACHE_KEY);
    const payload = await res.json();
    const draft = parseVCard(payload?.vcardText) || parseSharedTextFallback(payload?.title, payload?.text);
    if (!draft) {
      toastErr('El archivo compartido no contiene datos de contacto');
      return false;
    }
    savePendingSharedContact(draft);
    if (state.session) return applyPendingSharedContact();
    toast('Inicia sesión para guardar el contacto importado');
    return true;
  } catch (e) {
    console.warn('[share_target]', e.message);
    toastErr('Error al importar el contacto');
    return false;
  }
}

const SHARE_FILES_META_KEY = './__shared_files_meta';

function applyPendingSharedFiles() {
  if (!state.session || !state.pendingSharedFiles || !state.pendingSharedFiles.length) return false;
  state.sheet = 'shared-files';
  render();
  return true;
}

async function consumePendingSharedFiles() {
  const params = new URLSearchParams(location.search);
  const shared = params.get('shared');
  if (shared !== 'files') return false;
  try { history.replaceState({ qbo: 1, d: 0, kind: 'base' }, '', location.pathname + location.hash); } catch (e) {}
  if (!('caches' in window)) return false;
  try {
    const cache = await caches.open(SHARE_CACHE_NAME);
    const metaRes = await cache.match(SHARE_FILES_META_KEY);
    if (!metaRes) return false;
    const meta = await metaRes.json();
    await cache.delete(SHARE_FILES_META_KEY);
    const loaded = [];
    for (const item of (meta?.files || [])) {
      const fRes = await cache.match(item.key);
      if (!fRes) continue;
      const blob = await fRes.blob();
      await cache.delete(item.key);
      loaded.push(new File([blob], item.name || 'archivo', { type: item.type || blob.type || 'application/octet-stream' }));
    }
    if (!loaded.length) {
      toastErr('No se encontraron archivos compartidos');
      return false;
    }
    state.pendingSharedFiles = loaded;
    if (state.session) return applyPendingSharedFiles();
    toast('Inicia sesión para guardar los archivos compartidos');
    return true;
  } catch (e) {
    console.warn('[share_target_files]', e.message);
    toastErr('Error al importar los archivos compartidos');
    return false;
  }
}

(async () => {
  render();
  if (state.session) {
    let loadErr = null;
    try {
      await loadCoreData();
      if (TEAM.length > 0) {
        const me = teamUser(state.session.id);
        if (!me || !me.active) {
          saveSession(null);
          state.dbLoaded = false;
          state.stack = [{ screen: 'login' }];
          resetHistoryBase();
          state.loginError = !me ? 'Tu usuario fue eliminado. Contacta al administrador.' : 'Tu usuario está desactivado. Contacta al administrador.';
        } else {
          saveSession({ ...state.session, name: me.name, username: me.username, role: me.role, perms: me.perms });
        }
      }
    } catch (e) {
      loadErr = e;
      console.warn('[supabase]', e.message);
    }
    render();
    if (loadErr) toastErr('No se pudieron cargar los datos. Revisa tu conexión.');
  }
  const importedFiles = await consumePendingSharedFiles();
  const imported = importedFiles ? false : await consumePendingSharedContact();
  if (!importedFiles && !imported && state.session) {
    if (!applyPendingSharedContact()) applyPendingSharedFiles();
  }
})();

