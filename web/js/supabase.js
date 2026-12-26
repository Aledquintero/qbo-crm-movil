/* Qbo Modular CRM -> Supabase (proyecto nuevo y limpio).
   Solo va la clave PUBLICABLE (anon, protegida por RLS). La secret nunca entra al frontend. */
const SUPABASE_URL = 'https://pvbxqqcdaawjtdplvuqx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2YnhxcWNkYWF3anRkcGx2dXF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NTk5ODgsImV4cCI6MjExMjEzNTk4OH0.Vk4WEVlqcrsCa1iFjWloIQWn4tMtR1sOCurGbcOfS4A';

async function sbRequest(path, opts = {}) {
  const timeoutMs = Number(opts.timeoutMs) || 0;
  const ctrl = timeoutMs > 0 && typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
  try {
    const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
      method: opts.method || 'GET',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        ...(opts.headers || {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    if (!res.ok) {
      let txt = '';
      try { txt = await res.text(); } catch (e) { /* sin cuerpo */ }
      let msg = txt;
      try { const j = JSON.parse(txt); msg = j.message || j.error || j.details || txt; } catch (e) { /* texto plano */ }
      throw new Error('Supabase ' + res.status + ': ' + String(msg).slice(0, 200));
    }
    if (res.status === 204) return null;
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function rpc(name, body = {}, opts = {}) {
  return sbRequest('rpc/' + name, { method: 'POST', body, ...opts });
}

const RET_ROW = { Prefer: 'return=representation' };
async function sbInsert(table, body) {
  const rows = await sbRequest(table, { method: 'POST', headers: RET_ROW, body });
  return Array.isArray(rows) ? (rows[0] || null) : rows;
}
async function sbInsertMany(table, rows) {
  if (!Array.isArray(rows) || !rows.length) return [];
  const res = await sbRequest(table, { method: 'POST', headers: RET_ROW, body: rows });
  return Array.isArray(res) ? res : (res ? [res] : []);
}
async function sbUpdate(table, id, body) {
  const rows = await sbRequest(`${table}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: RET_ROW, body });
  return Array.isArray(rows) ? (rows[0] || null) : rows;
}
async function sbDelete(table, id) {
  return sbRequest(`${table}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}

/* ---------- Storage (bucket privado project-files) ---------- */
function storageObjectUrl(path) {
  return SUPABASE_URL + '/storage/v1/object/project-files/' + String(path).split('/').map(encodeURIComponent).join('/');
}

async function sbSignPath(path) {
  if (!path) return null;
  try {
    const res = await fetch(SUPABASE_URL + '/storage/v1/object/sign/project-files/' + String(path).split('/').map(encodeURIComponent).join('/'), {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ expiresIn: 3600 }),
    });
    if (!res.ok) return null;
    const j = await res.json();
    const u = j.signedURL || j.signedUrl || '';
    if (u.startsWith('http')) return u;
    return SUPABASE_URL + (u.startsWith('/storage/') ? u : '/storage/v1' + u);
  } catch (e) {
    return null;
  }
}

async function storageUpload(path, blob, contentType) {
  const res = await fetch(storageObjectUrl(path), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': contentType || blob.type || 'application/octet-stream',
      'x-upsert': 'false',
    },
    body: blob,
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudo subir el archivo' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return path;
}

async function storageRemove(paths) {
  const list = (Array.isArray(paths) ? paths : [paths]).filter(Boolean);
  if (!list.length) return;
  const res = await fetch(SUPABASE_URL + '/storage/v1/object/project-files', {
    method: 'DELETE',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: list }),
  });
  if (!res.ok) throw new Error('No se pudo eliminar el archivo (' + res.status + ')');
}

async function openSigned(path) {
  const url = await sbSignPath(path);
  if (!url) throw new Error('No se pudo abrir el archivo');
  window.open(url, '_blank', 'noopener');
  return url;
}

/* Firma (bajo demanda) las URLs de fotos/diseños/contratos/cotizaciones de UN proyecto. */
async function ensureProjectSigned(projectId) {
  const groups = [PHOTOS_BY_PROJECT[projectId] || [], DESIGNS_BY_PROJECT[projectId] || [], CONTRACTS_BY_PROJECT[projectId] || [], QUOTES_BY_PROJECT[projectId] || []];
  const jobs = [];
  for (const g of groups) for (const e of g) {
    if (e.storagePath && !e.url) jobs.push(sbSignPath(e.storagePath).then((u) => { if (u) e.url = u; }));
  }
  await Promise.all(jobs);
}

/* ---------- Helpers de formato (Chile) ---------- */
const fmtCLP = (n) => new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 }).format(Number(n) || 0);
const calcIVA = (neto) => Math.round((Number(neto) || 0) * 0.19);

function fmtRUT(rut) {
  const clean = String(rut || '').replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return String(rut || '');
  const body = clean.slice(0, -1).replace(/^0+/, '') || '0';
  const dv = clean.slice(-1);
  return body.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '-' + dv;
}

function phoneDigitsCL(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('56')) return d;
  if (d.startsWith('9')) return '56' + d;
  return '56' + d;
}
function normalizePhoneCL(raw) {
  const d = phoneDigitsCL(raw);
  return d ? '+' + d : String(raw || '').trim();
}
function telHref(raw) { return 'tel:' + normalizePhoneCL(raw); }
function waHref(raw) { const d = phoneDigitsCL(raw); return d ? 'https://wa.me/' + d : '#'; }

const SB_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function parseISODate(iso) {
  if (!iso) return null;
  const s = String(iso);
  const d = s.length === 10 ? new Date(s + 'T12:00:00') : new Date(s);
  return isNaN(d) ? null : d;
}
function fmtDateCL(iso) {
  const d = parseISODate(iso);
  if (!d) return '—';
  return `${d.getDate()} ${SB_MESES[d.getMonth()]} ${d.getFullYear()}`;
}
function fmtDateShort(iso) {
  const d = parseISODate(iso);
  if (!d) return '—';
  return `${d.getDate()} ${SB_MESES[d.getMonth()]}`;
}
function localDateISO(d = new Date()) {
  const dt = d instanceof Date ? d : new Date(d);
  if (isNaN(dt)) return '';
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}
function buildDueISO(dateStr, timeStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split('-').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  const [y, m, day] = parts;
  if (timeStr && /^\d{1,2}:\d{2}$/.test(String(timeStr).trim())) {
    const [hh, mm] = String(timeStr).trim().split(':').map((n) => parseInt(n, 10));
    return new Date(y, m - 1, day, hh, mm, 0).toISOString();
  }
  return new Date(y, m - 1, day, 12, 0, 0).toISOString();
}
function fmtDateTimeCL(iso) {
  const d = parseISODate(iso);
  if (!d) return '—';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${SB_MESES[d.getMonth()]} ${d.getFullYear()} · ${hh}:${mm}`;
}
function dueLabelFromISO(iso) {
  const d = parseISODate(iso);
  if (!d) return 'Sin fecha';
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const dd = new Date(d); dd.setHours(12, 0, 0, 0);
  const diff = Math.round((dd - today) / 864e5);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  return fmtDateShort(iso);
}
function relMeta(iso) {
  const d = parseISODate(iso);
  if (!d) return '';
  const mins = Math.floor((Date.now() - d.getTime()) / 6e4);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs} h`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Ayer';
  if (days < 7) return `hace ${days} días`;
  return fmtDateShort(iso);
}
function initialsOf(full) {
  return String(full || '?').trim().split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase() || '?';
}
function newId() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}
function safeFileName(name) {
  const clean = String(name || 'archivo')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'archivo';
}
async function compressImage(file, maxPx = 1600, quality = 0.82) {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    cv.getContext('2d').drawImage(bmp, 0, 0, w, h);
    return new Promise((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo comprimir la imagen'))), 'image/jpeg', quality));
  } catch (e) {
    return file;
  }
}

/* ---------- Sanitización de la pizarra (DOMPurify) ---------- */
function sanitizeHTML(html) {
  let raw = String(html || '');
  /* DOMPurify quitaría src="storage://…" (protocolo no permitido): se protege y se restaura. */
  const stash = [];
  raw = raw.replace(/storage:\/\/([^"'\s)]+)/g, (m, p) => { stash.push(p); return 'https://storage.invalid/' + (stash.length - 1); });
  const restore = (s) => s.replace(/https:\/\/storage\.invalid\/(\d+)/g, (m, i) => 'storage://' + stash[Number(i)]);
  if (window.DOMPurify) {
    return restore(window.DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'blockquote', 'div', 'span', 'img', 'a', 'input'],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'type', 'checked', 'disabled'],
      ALLOW_DATA_ATTR: false,
    }));
  }
  return restore(raw
    .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed)\b[^>]*\/?>/gi, '')
    .replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son\w+\s*=\s*'[^']*'/gi, '')
    .replace(/(src|href)\s*=\s*"\s*javascript:[^"]*"/gi, '$1="#"'));
}
/* En la BD las imágenes van como storage://<ruta>; al mostrar se firman. */
async function boardHtmlWithSignedUrls(html) {
  let out = String(html || '');
  const paths = [...new Set([...out.matchAll(/storage:\/\/([^"'\s)]+)/g)].map((m) => m[1]))];
  for (const p of paths) {
    const url = await sbSignPath(p);
    if (url) out = out.split('storage://' + p).join(url);
  }
  return out;
}
function htmlWithStorageRefs(html) {
  const wrap = document.createElement('div');
  wrap.innerHTML = String(html || '');
  wrap.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') || '';
    const marker = '/object/sign/project-files/';
    const i = src.indexOf(marker);
    if (i >= 0) {
      const p = decodeURIComponent(src.slice(i + marker.length).split('?')[0]);
      img.setAttribute('src', 'storage://' + p);
    }
  });
  return wrap.innerHTML;
}

/* ---------- Carga y mapeo de datos reales ---------- */
function mapNotifications(rows) {
  const glyphByType = { stage: 'refresh', quote: 'doc', contract: 'checklist', task: 'checkCircle', info: 'bell' };
  const colorByType = { stage: '#F76808', quote: '#0091FF', contract: '#00B871', task: '#7B68EE', info: '#0091FF' };
  return (rows || []).map((n) => ({
    id: String(n.id),
    projectId: n.project_id ? String(n.project_id) : null,
    type: n.type || 'info',
    title: n.title || 'Aviso',
    message: n.message || '',
    read: !!n.read,
    createdAt: n.created_at,
    meta: relMeta(n.created_at),
    glyph: glyphByType[n.type] || 'bell',
    color: colorByType[n.type] || '#0091FF',
    source: 'Qbo Modular',
  }));
}

function mapTasks(rows, metaMap = TASKS_META, projectsList = PROJECTS) {
  const todayLocal = localDateISO(new Date());
  const nowMs = Date.now();
  return (rows || []).map((t) => {
    const id = String(t.id);
    const meta = (metaMap && typeof metaMap === 'object' && metaMap[id]) ? metaMap[id] : null;
    const status = t.status === 'completada' ? 'completada' : 'pendiente';
    const projectId = t.project_id ? String(t.project_id) : null;
    let assigneeIds = [];
    if (meta && Array.isArray(meta.assigneeIds)) {
      assigneeIds = [...new Set(meta.assigneeIds.map(String).filter(Boolean))];
    } else if (t.assignee_id) {
      assigneeIds = [String(t.assignee_id)];
    }
    let stageId = null;
    if (meta && meta.stageId !== undefined) {
      stageId = meta.stageId ? String(meta.stageId) : null;
    } else if (projectId) {
      const p = (projectsList || []).find((x) => x.id === projectId);
      stageId = p?.stageId ? String(p.stageId) : null;
    }
    let dueISO = null;
    let hasTime = false;
    let dueTime = '';
    let dueAt = null;
    let due = 'Sin fecha';
    let dueCls = '';
    if (t.due_date) {
      const d = new Date(t.due_date);
      if (!isNaN(d)) {
        dueISO = localDateISO(d);
        hasTime = !!(meta && meta.hasTime);
        dueTime = hasTime
          ? (meta.dueTime && /^\d{1,2}:\d{2}$/.test(String(meta.dueTime))
            ? String(meta.dueTime)
            : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`)
          : '';
        dueAt = hasTime
          ? d.getTime()
          : new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).getTime();
        const dueBase = dueLabelFromISO(dueISO);
        due = hasTime && dueTime ? `${dueBase} · ${dueTime}` : dueBase;
        const isOverdue = status !== 'completada' && (hasTime ? dueAt < nowMs : dueISO < todayLocal);
        dueCls = isOverdue ? 'overdue' : '';
      }
    }
    return {
      id,
      projectId,
      stageId,
      assigneeId: assigneeIds[0] || null,
      assigneeIds,
      name: t.name || '',
      description: t.description || '',
      status,
      dueISO,
      hasTime,
      dueTime,
      dueAt,
      due,
      dueCls,
      dependsOnTaskId: meta?.dependsOnTaskId ? String(meta.dependsOnTaskId) : null,
      templateKey: meta?.templateKey ? String(meta.templateKey) : null,
      completedAt: meta?.completedAt || (status === 'completada' ? (t.updated_at || t.created_at || null) : null),
      completedBy: meta?.completedBy ? String(meta.completedBy) : null,
      completedByName: meta?.completedByName || '',
    };
  });
}

async function loadNotificationsOnly() {
  NOTIFICATIONS = mapNotifications(await sbRequest('notifications?select=*&order=created_at.desc&limit=100'));
  return NOTIFICATIONS;
}

async function createNotification(projectId, type, title, message) {
  try {
    const row = await sbInsert('notifications', { project_id: projectId || null, type: type || 'info', title, message });
    if (row) { NOTIFICATIONS = mapNotifications([row, ...NOTIFICATIONS.filter((n) => n.id !== String(row.id))]); return row; }
  } catch (e) { console.warn('[notifications]', e.message); }
  return null;
}

const USER_CFG_PATH = '_system/users-config.json';
const USER_CFG_CACHE_KEY = 'qboUserConfigV1';

function normalizePerms(role, custom) {
  const base = DEFAULT_PERMS[role] || DEFAULT_PERMS.produccion;
  const out = {};
  for (const def of PERM_DEFS) {
    out[def.key] = (custom && typeof custom === 'object' && typeof custom[def.key] === 'boolean')
      ? custom[def.key]
      : !!base[def.key];
  }
  return out;
}
function permsMatchPreset(perms, presetRole) {
  const base = DEFAULT_PERMS[presetRole];
  if (!base || !perms) return false;
  return PERM_DEFS.every((d) => !!perms[d.key] === !!base[d.key]);
}
function rolePresetOf(perms) {
  if (permsMatchPreset(perms, 'admin')) return 'admin';
  if (permsMatchPreset(perms, 'ventas')) return 'ventas';
  if (permsMatchPreset(perms, 'produccion')) return 'produccion';
  return 'custom';
}
function roleDisplayOf(u) {
  const p = u?.perms || normalizePerms(u?.role);
  const preset = rolePresetOf(p);
  return preset === 'custom' ? 'Personalizado' : (ROLE_LABEL[preset] || preset);
}
function dbRoleForPerms(perms) {
  if (perms && perms.team_admin) return 'admin';
  if (perms && (perms.commercial || perms.projects_write || perms.contacts_write)) return 'ventas';
  return 'produccion';
}
function sanitizeUserConfig(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { hiddenIds: [], perms: {} };
  }
  const hiddenIds = Array.isArray(raw.hiddenIds) ? [...new Set(raw.hiddenIds.map(String).filter(Boolean))] : [];
  const perms = (raw.perms && typeof raw.perms === 'object' && !Array.isArray(raw.perms)) ? { ...raw.perms } : {};
  return { hiddenIds, perms };
}
function readUserConfigCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(USER_CFG_CACHE_KEY) || 'null');
    return sanitizeUserConfig(raw);
  } catch (e) {
    return { hiddenIds: [], perms: {} };
  }
}
async function loadUserConfig() {
  try {
    const res = await fetch(storageObjectUrl(USER_CFG_PATH), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) {
        return { hiddenIds: [], perms: {} };
      }
      return readUserConfigCache();
    }
    const data = await res.json();
    const clean = sanitizeUserConfig(data);
    try { localStorage.setItem(USER_CFG_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
    return clean;
  } catch (e) {
    return readUserConfigCache();
  }
}
async function saveUserConfig(cfg) {
  const clean = sanitizeUserConfig(cfg);
  USER_CONFIG = clean;
  try { localStorage.setItem(USER_CFG_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
  const res = await fetch(storageObjectUrl(USER_CFG_PATH), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(clean),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudo guardar la configuración de usuarios' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return clean;
}
function mapTeamMembers(rows, cfg = USER_CONFIG) {
  const list = Array.isArray(rows) ? rows : [];
  ALL_TEAM_RAW = list;
  const hidden = new Set((cfg && Array.isArray(cfg.hiddenIds)) ? cfg.hiddenIds.map(String) : []);
  const permsMap = (cfg && cfg.perms && typeof cfg.perms === 'object') ? cfg.perms : {};
  return list
    .filter((u) => {
      const id = String(u.id);
      if (hidden.has(id)) return false;
      if (u.active === false && /^del_/i.test(String(u.username || ''))) return false;
      return true;
    })
    .map((u) => {
      const id = String(u.id);
      const perms = normalizePerms(u.role, permsMap[id]);
      return {
        id,
        username: u.username,
        name: u.name,
        role: u.role,
        active: u.active !== false,
        perms,
        roleLabel: roleDisplayOf({ role: u.role, perms }),
      };
    });
}

const WP_CFG_PATH = '_system/workpackages.json';
const WP_CACHE_KEY = 'qboWorkpackagesV1';
const TASKS_META_PATH = '_system/tasks-meta.json';
const TASKS_META_CACHE_KEY = 'qboTasksMetaV1';

function cloneDefaultWorkpackages() {
  const out = {};
  const src = (typeof DEFAULT_WORKPACKAGES === 'object' && DEFAULT_WORKPACKAGES) ? DEFAULT_WORKPACKAGES : {};
  for (const [stageId, items] of Object.entries(src)) {
    out[stageId] = Array.isArray(items) ? items.map((it) => ({ ...it })) : [];
  }
  return out;
}
function sanitizeWorkpackages(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return cloneDefaultWorkpackages();
  const out = {};
  for (const [stageId, list] of Object.entries(raw)) {
    if (!Array.isArray(list)) { out[stageId] = []; continue; }
    out[stageId] = list
      .filter((it) => it && typeof it === 'object' && String(it.name || '').trim())
      .map((it, idx) => {
        const off = (it.offsetDays === null || it.offsetDays === '' || it.offsetDays === undefined)
          ? null
          : Number(it.offsetDays);
        return {
          id: String(it.id || `wp_${stageId}_${idx + 1}`),
          name: String(it.name || '').trim(),
          offsetDays: (off !== null && Number.isFinite(off) && off >= 0) ? Math.round(off) : null,
          hasTime: !!it.hasTime,
          defaultTime: it.hasTime && /^\d{1,2}:\d{2}$/.test(String(it.defaultTime || '')) ? String(it.defaultTime) : (it.hasTime ? '10:00' : ''),
          dependsOn: it.dependsOn ? String(it.dependsOn) : null,
        };
      });
  }
  return out;
}
function readWorkpackagesCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(WP_CACHE_KEY) || 'null');
    return raw ? sanitizeWorkpackages(raw) : cloneDefaultWorkpackages();
  } catch (e) {
    return cloneDefaultWorkpackages();
  }
}
async function loadWorkpackages() {
  try {
    const res = await fetch(storageObjectUrl(WP_CFG_PATH), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) return cloneDefaultWorkpackages();
      return readWorkpackagesCache();
    }
    const data = await res.json();
    const clean = sanitizeWorkpackages(data);
    try { localStorage.setItem(WP_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
    return clean;
  } catch (e) {
    return readWorkpackagesCache();
  }
}
async function saveWorkpackages(wpMap) {
  const clean = sanitizeWorkpackages(wpMap);
  WORKPACKAGES = clean;
  try { localStorage.setItem(WP_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
  const res = await fetch(storageObjectUrl(WP_CFG_PATH), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(clean),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudo guardar la plantilla de workpackage' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return clean;
}

function sanitizeTasksMeta(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [taskId, entry] of Object.entries(raw)) {
    if (!taskId || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    out[String(taskId)] = {
      stageId: entry.stageId !== undefined ? (entry.stageId ? String(entry.stageId) : null) : undefined,
      assigneeIds: Array.isArray(entry.assigneeIds) ? [...new Set(entry.assigneeIds.map(String).filter(Boolean))] : undefined,
      dependsOnTaskId: entry.dependsOnTaskId ? String(entry.dependsOnTaskId) : null,
      hasTime: !!entry.hasTime,
      dueTime: entry.dueTime ? String(entry.dueTime) : '',
      completedAt: entry.completedAt ? String(entry.completedAt) : null,
      completedBy: entry.completedBy ? String(entry.completedBy) : null,
      completedByName: entry.completedByName ? String(entry.completedByName) : '',
      templateKey: entry.templateKey ? String(entry.templateKey) : null,
    };
  }
  return out;
}
function readTasksMetaCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(TASKS_META_CACHE_KEY) || 'null');
    return sanitizeTasksMeta(raw);
  } catch (e) {
    return {};
  }
}
async function loadTasksMeta() {
  try {
    const res = await fetch(storageObjectUrl(TASKS_META_PATH), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) return {};
      return readTasksMetaCache();
    }
    const data = await res.json();
    const clean = sanitizeTasksMeta(data);
    try { localStorage.setItem(TASKS_META_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
    return clean;
  } catch (e) {
    return readTasksMetaCache();
  }
}
async function saveTasksMeta(metaMap) {
  const clean = sanitizeTasksMeta(metaMap);
  TASKS_META = clean;
  try { localStorage.setItem(TASKS_META_CACHE_KEY, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
  const res = await fetch(storageObjectUrl(TASKS_META_PATH), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(clean),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudieron guardar los metadatos de tareas' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return clean;
}
async function patchTasksMeta(updates = {}, deleteIds = []) {
  let latest = null;
  try { latest = await loadTasksMeta(); } catch (e) { latest = null; }
  const merged = { ...(latest || TASKS_META || {}) };
  for (const [id, patch] of Object.entries(updates || {})) {
    if (!id || !patch || typeof patch !== 'object') continue;
    merged[String(id)] = { ...(merged[String(id)] || {}), ...patch };
  }
  for (const id of (Array.isArray(deleteIds) ? deleteIds : [])) {
    delete merged[String(id)];
  }
  return saveTasksMeta(merged);
}

const MAT_CFG_PATH = '_system/materials-catalog.json';
const MAT_CACHE_KEY = 'qboMaterialsV1';

function cloneDefaultMaterials() {
  const src = (typeof DEFAULT_MATERIALS === 'object' && DEFAULT_MATERIALS) ? DEFAULT_MATERIALS : { melaminas: [], cubiertas: [], accesorios: [] };
  return {
    melaminas: Array.isArray(src.melaminas) ? src.melaminas.map((m) => ({ ...m })) : [],
    cubiertas: Array.isArray(src.cubiertas) ? src.cubiertas.map((m) => ({ ...m })) : [],
    accesorios: Array.isArray(src.accesorios) ? src.accesorios.map((m) => ({ ...m })) : [],
  };
}
function sanitizeMaterialList(list, prefix) {
  if (!Array.isArray(list)) return [];
  const tiers = new Set(['estandar', 'especial', 'premium']);
  const scopes = new Set(['cocina', 'closet', 'ambos']);
  const closetIds = new Set(['cajon_closet', 'zapatero', 'barra_closet', 'pantalonero']);
  return list
    .filter((m) => m && typeof m === 'object' && String(m.name || '').trim())
    .map((m, idx) => {
      const id = String(m.id || `${prefix}_${idx + 1}`);
      const defScope = closetIds.has(id) ? 'closet' : 'cocina';
      return {
        id,
        name: String(m.name || '').trim(),
        tier: tiers.has(m.tier) ? m.tier : 'estandar',
        scope: scopes.has(m.scope) ? m.scope : defScope,
        color: /^#[0-9a-fA-F]{3,8}$/.test(String(m.color || '')) ? String(m.color) : '#D9D6CE',
        planchaPrice: Math.max(0, Math.round(Number(m.planchaPrice) || 0)),
        price: Math.max(0, Math.round(Number(m.price) || 0)),
        photoPath: m.photoPath ? String(m.photoPath) : '',
        url: m.url ? String(m.url) : null,
      };
    });
}
function sanitizeMaterialsCatalog(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return cloneDefaultMaterials();
  const mel = sanitizeMaterialList(raw.melaminas, 'mel');
  const cub = sanitizeMaterialList(raw.cubiertas, 'cub');
  const acc = sanitizeMaterialList(raw.accesorios, 'acc');
  const defs = cloneDefaultMaterials();
  return {
    melaminas: mel.length || Array.isArray(raw.melaminas) ? mel : defs.melaminas,
    cubiertas: cub.length || Array.isArray(raw.cubiertas) ? cub : defs.cubiertas,
    accesorios: acc.length || Array.isArray(raw.accesorios) ? acc : defs.accesorios,
  };
}
function readMaterialsCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(MAT_CACHE_KEY) || 'null');
    return raw ? sanitizeMaterialsCatalog(raw) : cloneDefaultMaterials();
  } catch (e) {
    return cloneDefaultMaterials();
  }
}
async function loadMaterialsCatalog() {
  try {
    const res = await fetch(storageObjectUrl(MAT_CFG_PATH), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) return cloneDefaultMaterials();
      return readMaterialsCache();
    }
    const data = await res.json();
    const clean = sanitizeMaterialsCatalog(data);
    const stripForStore = (list) => list.map(({ url, ...rest }) => (rest.photoPath ? rest : { ...rest, ...(url ? { url } : {}) }));
    try { localStorage.setItem(MAT_CACHE_KEY, JSON.stringify({
      melaminas: stripForStore(clean.melaminas),
      cubiertas: stripForStore(clean.cubiertas),
      accesorios: stripForStore(clean.accesorios),
    })); } catch (e) { /* sin storage */ }
    return clean;
  } catch (e) {
    return readMaterialsCache();
  }
}
async function saveMaterialsCatalog(cat) {
  const clean = sanitizeMaterialsCatalog(cat);
  const stripForStore = (list) => list.map(({ url, ...rest }) => (rest.photoPath ? rest : { ...rest, ...(url ? { url } : {}) }));
  // Preservar URLs firmadas en memoria al persistir solo paths (mantener assets estáticos)
  const stripped = {
    melaminas: stripForStore(clean.melaminas),
    cubiertas: stripForStore(clean.cubiertas),
    accesorios: stripForStore(clean.accesorios),
  };
  MATERIALS_CATALOG = clean;
  try { localStorage.setItem(MAT_CACHE_KEY, JSON.stringify(stripped)); } catch (e) { /* sin storage */ }
  const res = await fetch(storageObjectUrl(MAT_CFG_PATH), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(stripped),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudo guardar el catálogo de materiales' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return clean;
}
async function ensureMaterialPhotosSigned(cat = MATERIALS_CATALOG) {
  const jobs = [];
  for (const list of [cat?.melaminas || [], cat?.cubiertas || [], cat?.accesorios || []]) {
    for (const m of list) {
      if (m.photoPath && !m.url) {
        jobs.push(sbSignPath(m.photoPath).then((u) => { if (u) m.url = u; }));
      }
    }
  }
  if (jobs.length) await Promise.all(jobs);
}
async function uploadMaterialPhoto(file, matId) {
  const blob = await compressImage(file, 640, 0.80);
  const path = `_system/materials/${safeFileName(matId)}_${Date.now().toString(36)}.jpg`;
  await storageUpload(path, blob, 'image/jpeg');
  const url = await sbSignPath(path);
  return { photoPath: path, url: url || null };
}

function fichaStoragePath(pid) {
  return `_system/fichas/${safeFileName(pid)}.json`;
}
function readFichasCache(pid) {
  try {
    const raw = JSON.parse(localStorage.getItem(`qboFichasV1:${pid}`) || 'null');
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}
async function loadProjectFichas(pid) {
  if (!pid) return [];
  try {
    const res = await fetch(storageObjectUrl(fichaStoragePath(pid)), {
      method: 'GET',
      cache: 'no-store',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      },
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) {
        FICHAS_BY_PROJECT[pid] = [];
        return [];
      }
      const cached = readFichasCache(pid);
      FICHAS_BY_PROJECT[pid] = cached;
      return cached;
    }
    const data = await res.json();
    const list = Array.isArray(data) ? data : [];
    FICHAS_BY_PROJECT[pid] = list;
    try { localStorage.setItem(`qboFichasV1:${pid}`, JSON.stringify(list)); } catch (e) { /* sin storage */ }
    return list;
  } catch (e) {
    const cached = readFichasCache(pid);
    FICHAS_BY_PROJECT[pid] = cached;
    return cached;
  }
}
async function saveProjectFichas(pid, list) {
  const clean = Array.isArray(list) ? list : [];
  FICHAS_BY_PROJECT[pid] = clean;
  try { localStorage.setItem(`qboFichasV1:${pid}`, JSON.stringify(clean)); } catch (e) { /* sin storage */ }
  const res = await fetch(storageObjectUrl(fichaStoragePath(pid)), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(clean),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) { /* sin cuerpo */ }
    throw new Error('No se pudieron guardar las fichas técnicas' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return clean;
}

const TARIFF_CFG_PATH = '_system/ficha-tariff.json';
const TARIFF_CACHE_KEY = 'qboFichaTariffV1';
function readTariffCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(TARIFF_CACHE_KEY) || 'null');
    return raw && typeof raw === 'object' ? raw : null;
  } catch (e) { return null; }
}
async function loadFichaTariff() {
  try {
    const res = await fetch(storageObjectUrl(TARIFF_CFG_PATH), {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY },
    });
    if (!res.ok) return readTariffCache();
    const data = await res.json();
    if (data && typeof data === 'object') {
      try { localStorage.setItem(TARIFF_CACHE_KEY, JSON.stringify(data)); } catch (e) {}
      return data;
    }
    return readTariffCache();
  } catch (e) {
    return readTariffCache();
  }
}
async function saveFichaTariff(tariffObj) {
  try { localStorage.setItem(TARIFF_CACHE_KEY, JSON.stringify(tariffObj)); } catch (e) {}
  const res = await fetch(storageObjectUrl(TARIFF_CFG_PATH), {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: 'Bearer ' + SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
      'x-upsert': 'true',
    },
    body: JSON.stringify(tariffObj),
  });
  if (!res.ok) {
    let msg = '';
    try { const j = await res.json(); msg = j.message || j.error || ''; } catch (e) {}
    throw new Error('No se pudieron guardar los precios' + (msg ? ': ' + msg : ' (' + res.status + ')'));
  }
  return tariffObj;
}

async function loadCoreData() {
  const [stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team, userConfig, workpackages, tasksMeta, materials, tariffOverride] = await Promise.all([
    sbRequest('stages?select=*&order=position.asc'),
    sbRequest('contacts?select=*&order=created_at.asc&limit=500'),
    sbRequest('projects?select=*&order=created_at.asc&limit=500'),
    sbRequest('quotes?select=*&order=created_at.asc&limit=500').catch(() => []),
    sbRequest('contracts?select=*&order=created_at.asc&limit=500').catch(() => []),
    sbRequest('designs?select=*&order=created_at.asc&limit=500').catch(() => []),
    sbRequest('project_photos?select=*&order=created_at.asc&limit=500').catch(() => []),
    sbRequest('tasks?select=*&order=due_date.asc.nullslast&limit=500').catch(() => []),
    sbRequest('notifications?select=*&order=created_at.desc&limit=100').catch(() => []),
    rpc('list_team_members', {}).catch(() => []),
    loadUserConfig().catch(() => ({ hiddenIds: [], perms: {} })),
    loadWorkpackages().catch(() => cloneDefaultWorkpackages()),
    loadTasksMeta().catch(() => ({})),
    loadMaterialsCatalog().catch(() => cloneDefaultMaterials()),
    loadFichaTariff().catch(() => null),
  ]);
  const projIds = (projects || []).map((p) => String(p.id)).filter(Boolean);
  if (projIds.length) {
    await Promise.all(projIds.map((pid) => loadProjectFichas(pid).catch(() => [])));
  }
  return applyCoreData({ stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team, userConfig, workpackages, tasksMeta, materials, tariffOverride });
}

function applyCoreData({ stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team, userConfig, workpackages, tasksMeta, materials, tariffOverride }) {
  STAGES = (stages || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0)).map((s) => ({
    id: String(s.id), name: s.name || String(s.id), color: s.color || '#7B68EE', position: s.position || 0,
  }));
  WORKPACKAGES = sanitizeWorkpackages(workpackages !== undefined ? workpackages : WORKPACKAGES);
  if (tariffOverride && typeof applyTariffOverrides === 'function') applyTariffOverrides(tariffOverride);
  TASKS_META = sanitizeTasksMeta(tasksMeta !== undefined ? tasksMeta : TASKS_META);
  MATERIALS_CATALOG = sanitizeMaterialsCatalog(materials !== undefined ? materials : MATERIALS_CATALOG);
  const stageById = {};
  STAGES.forEach((s, i) => { stageById[s.id] = { ...s, idx: i }; });

  USER_CONFIG = sanitizeUserConfig(userConfig !== undefined ? userConfig : USER_CONFIG);
  TEAM = mapTeamMembers(team, USER_CONFIG);
  if (typeof state !== 'undefined' && state.session) {
    const me = TEAM.find((u) => u.id === state.session.id);
    if (me && me.active) {
      state.session = { ...state.session, name: me.name, username: me.username, role: me.role, perms: me.perms };
      if (typeof saveSession === 'function') saveSession(state.session);
    }
  }

  CONTACTS = (contacts || []).map((c, i) => {
    const full = [c.name, c.surname].filter(Boolean).join(' ') || String(c.id);
    return {
      id: String(c.id),
      name: full,
      firstName: c.name || '',
      surname: c.surname || '',
      rut: c.rut || '',
      phone: c.phone || '',
      email: c.email || '',
      company: c.company || '',
      role: c.company || 'Cliente',
      address: c.address || '',
      city: c.city || '',
      notes: c.notes || '',
      initials: initialsOf(full),
      color: CONTACT_COLORS[i % CONTACT_COLORS.length],
    };
  });

  QUOTES_BY_PROJECT = {};
  (quotes || []).forEach((q) => {
    const pid = String(q.project_id || '');
    if (!pid) return;
    (QUOTES_BY_PROJECT[pid] = QUOTES_BY_PROJECT[pid] || []).push({
      id: String(q.id), numero: q.numero || '', concepto: q.concepto || '',
      fecha: q.fecha || null, neto: Number(q.neto || 0), iva: Number(q.iva || 0), total: Number(q.total || 0),
      estado: q.estado || 'borrador', filename: q.filename || '', storagePath: q.storage_path || '', url: null,
    });
  });

  CONTRACTS_BY_PROJECT = {};
  (contracts || []).forEach((c) => {
    const pid = String(c.project_id || '');
    if (!pid) return;
    (CONTRACTS_BY_PROJECT[pid] = CONTRACTS_BY_PROJECT[pid] || []).push({
      id: String(c.id), title: c.title || c.filename || 'Contrato', filename: c.filename || '',
      storagePath: c.storage_path || '', signedDate: c.signed_date || null, url: null,
    });
  });

  DESIGNS_BY_PROJECT = {};
  (designs || []).forEach((d) => {
    const pid = String(d.project_id || '');
    if (!pid) return;
    (DESIGNS_BY_PROJECT[pid] = DESIGNS_BY_PROJECT[pid] || []).push({
      id: String(d.id), title: d.title || '', filename: d.filename || 'Diseño 3D', storagePath: d.storage_path || '', url: null,
    });
  });

  PHOTOS_BY_PROJECT = {};
  (photos || []).forEach((p) => {
    const pid = String(p.project_id || '');
    if (!pid) return;
    (PHOTOS_BY_PROJECT[pid] = PHOTOS_BY_PROJECT[pid] || []).push({
      id: String(p.id), caption: p.caption || '', filename: p.filename || '', storagePath: p.storage_path || '', url: null,
    });
  });

  PROJECTS = (projects || []).map((p) => {
    const st = stageById[String(p.stage_id || '')] || STAGES[0] || { id: '', name: 'Sin etapa', color: '#9AA1AC', idx: 0 };
    const pid = String(p.id);
    const qs = QUOTES_BY_PROJECT[pid] || [];
    const approved = qs.filter((q) => q.estado === 'aprobada');
    const melaminas = Array.isArray(p.melaminas) ? p.melaminas : [];
    return {
      id: pid, kid: pid,
      name: p.name || 'Proyecto',
      clientId: String(p.contact_id || ''),
      stageId: String(p.stage_id || st.id || ''),
      stageName: st.name, stageColor: st.color, stageIdx: st.idx || 0,
      priority: p.priority || 'media',
      address: p.address || '',
      tipo: p.tipo || '',
      surface: p.surface || '',
      melaminas,
      materialCubierta: p.material_cubierta || '',
      materials: [melaminas.join(', '), p.material_cubierta || ''].filter(Boolean).join(' · ') || '—',
      scope: p.scope || '',
      fechaVisita: p.fecha_visita || null,
      fechaInstalacion: p.fecha_instalacion || null,
      delivery: p.fecha_instalacion || p.fecha_visita || null,
      boardHtml: p.board_html || '',
      active: String(p.stage_id || '') !== 'entregado',
      approvedNeto: approved.reduce((a, q) => a + q.neto, 0),
      approvedIva: approved.reduce((a, q) => a + q.iva, 0),
      approvedTotal: approved.reduce((a, q) => a + q.total, 0),
      color: st.color || '#7B68EE',
    };
  });

  CONTACT_PROJECTS = {};
  CONTACTS.forEach((c) => { CONTACT_PROJECTS[c.id] = []; });
  PROJECTS.forEach((p) => {
    if (!CONTACT_PROJECTS[p.clientId]) CONTACT_PROJECTS[p.clientId] = [];
    CONTACT_PROJECTS[p.clientId].push(p);
  });

  TASKS = mapTasks(tasksRows, TASKS_META, PROJECTS);
  NOTIFICATIONS = mapNotifications(notifications);

  if (typeof state !== 'undefined') {
    state.dbLoaded = true;
    state.dbStages = STAGES;
  }
  return true;
}

function reloadProjectApproved(pid) {
  const proj = PROJECTS.find((p) => p.id === pid);
  if (!proj) return;
  const approved = (QUOTES_BY_PROJECT[pid] || []).filter((q) => q.estado === 'aprobada');
  proj.approvedNeto = approved.reduce((a, q) => a + q.neto, 0);
  proj.approvedIva = approved.reduce((a, q) => a + q.iva, 0);
  proj.approvedTotal = approved.reduce((a, q) => a + q.total, 0);
}
