/* Qbo Modular CRM -> Supabase (proyecto nuevo y limpio).
   Solo va la clave PUBLICABLE (anon, protegida por RLS). La secret nunca entra al frontend. */
const SUPABASE_URL = 'https://pvbxqqcdaawjtdplvuqx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB2YnhxcWNkYWF3anRkcGx2dXF4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY1NTk5ODgsImV4cCI6MjExMjEzNTk4OH0.Vk4WEVlqcrsCa1iFjWloIQWn4tMtR1sOCurGbcOfS4A';

async function sbRequest(path, opts = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    method: opts.method || 'GET',
    cache: 'no-store',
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
}

function rpc(name, body = {}) {
  return sbRequest('rpc/' + name, { method: 'POST', body });
}

const RET_ROW = { Prefer: 'return=representation' };
async function sbInsert(table, body) {
  const rows = await sbRequest(table, { method: 'POST', headers: RET_ROW, body });
  return Array.isArray(rows) ? (rows[0] || null) : rows;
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

function mapTasks(rows) {
  const todayIso = new Date().toISOString().slice(0, 10);
  return (rows || []).map((t) => {
    const dueISO = t.due_date ? String(t.due_date).slice(0, 10) : null;
    return {
      id: String(t.id),
      projectId: t.project_id ? String(t.project_id) : null,
      assigneeId: t.assignee_id ? String(t.assignee_id) : null,
      name: t.name || '',
      description: t.description || '',
      status: t.status || 'pendiente',
      priority: t.priority || 'media',
      dueISO,
      dueAt: t.due_date ? new Date(t.due_date).getTime() : null,
      due: dueLabelFromISO(dueISO),
      dueCls: dueISO && dueISO < todayIso && t.status !== 'completada' ? 'overdue' : '',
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

async function loadCoreData() {
  const [stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team] = await Promise.all([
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
  ]);
  return applyCoreData({ stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team });
}

function applyCoreData({ stages, contacts, projects, quotes, contracts, designs, photos, tasksRows, notifications, team }) {
  STAGES = (stages || []).slice().sort((a, b) => (a.position || 0) - (b.position || 0)).map((s) => ({
    id: String(s.id), name: s.name || String(s.id), color: s.color || '#7B68EE', position: s.position || 0,
  }));
  const stageById = {};
  STAGES.forEach((s, i) => { stageById[s.id] = { ...s, idx: i }; });

  TEAM = (team || []).map((u) => ({ id: String(u.id), username: u.username, name: u.name, role: u.role, active: u.active !== false }));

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

  TASKS = mapTasks(tasksRows);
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
