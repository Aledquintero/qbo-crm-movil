/* Qbo Modular -> Supabase.
   Solo va la clave PUBLICABLE (anon, protegida por RLS). La secret nunca entra al frontend. */
const SUPABASE_URL = 'https://rwbsjjdtufmijvxztfgq.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_kGpGz7OH__Y9ULcUp2srHg_uaB8qVb9';

async function sbRequest(path, opts = {}) {
  const res = await fetch(SUPABASE_URL + '/rest/v1/' + path, {
    method: opts.method || 'GET',
    cache: 'no-store',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: 'Bearer ' + SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    let txt = '';
    try { txt = await res.text(); } catch (e) { /* sin cuerpo */ }
    throw new Error('Supabase ' + res.status + ': ' + txt.slice(0, 160));
  }
  if (res.status === 204) return null;
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

function persist(path, opts) {
  if (!state.dbLoaded) return;
  sbRequest(path, opts).catch((e) => console.warn('[supabase]', e.message));
}

async function sbSignPath(path) {
  if (!path) return null;
  try {
    const res = await fetch(
      SUPABASE_URL + '/storage/v1/object/sign/project-files/' + path.split('/').map(encodeURIComponent).join('/'),
      {
        method: 'POST',
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          Authorization: 'Bearer ' + SUPABASE_PUBLISHABLE_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: 3600 }),
      }
    );
    if (!res.ok) return null;
    const j = await res.json();
    const u = j.signedURL || j.signedUrl || '';
    return u.startsWith('http') ? u : SUPABASE_URL + u;
  } catch (e) {
    return null;
  }
}

const SB_MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function sbDueLabel(iso) {
  if (!iso) return '—';
  const parts = String(iso).slice(0, 10).split('-');
  if (parts.length !== 3) return String(iso).slice(0, 10);
  return `${parseInt(parts[2], 10)} ${SB_MESES[parseInt(parts[1], 10) - 1] || ''}`;
}
function sbStageIndex(id) {
  const s = String(id || '').toLowerCase();
  if (s.includes('instalaci')) return 3;
  if (s.includes('entrega')) return 4;
  if (s.includes('producci') || s.includes('compra')) return 2;
  if (s.includes('dise') || s.includes('cierre-de-venta') || s.includes('contrato')) return 1;
  return 0;
}

const SB_TEST_NOTIFICATIONS = [
  { id: 'NOTTEST1', message: 'Material de prueba listo para retiro en bodega (Cocina Ana).', meta: 'hace 12 min' },
  { id: 'NOTTEST2', message: 'Bruno aprobó el diseño del clóset de prueba.', meta: 'hace 1 h' },
  { id: 'NOTTEST3', message: 'Cotización de oficina enviada a Carla Prueba.', meta: 'hace 2 h' },
  { id: 'NOTTEST4', message: 'Pago de prueba registrado: anticipo de la cocina.', meta: 'Ayer' },
  { id: 'NOTTEST5', message: 'Visita de prueba agendada para mañana.', meta: 'Ayer' },
];
const SB_TEST_TASKS = [
  { id: 'TARTEST1', _actId: 'ACTTEST1', _projectKid: 'PRYTEST1', name: 'Confirmar medidas en sitio (cocina)', status: 'todo', priority: 'high', dueISO: '2026-12-05', due: '5 dic', projectId: 'PRYTEST1' },
  { id: 'TARTEST2', _actId: 'ACTTEST2', _projectKid: 'PRYTEST2', name: 'Enviar diseño del clóset', status: 'progress', priority: 'normal', dueISO: '2026-12-07', due: 'Mañana', projectId: 'PRYTEST2' },
  { id: 'TARTEST3', _actId: 'ACTTEST3', _projectKid: 'PRYTEST1', name: 'Comprar herrajes de prueba', status: 'todo', priority: 'normal', dueISO: '2026-12-10', due: '10 dic', projectId: 'PRYTEST1' },
  { id: 'TARTEST4', _actId: 'ACTTEST4', _projectKid: 'PRYTEST3', name: 'Agendar visita oficina', status: 'todo', priority: 'low', dueISO: '2026-12-15', due: '15 dic', projectId: 'PRYTEST3' },
  { id: 'TARTEST5', _actId: 'ACTTEST5', _projectKid: 'PRYTEST2', name: 'Revisar anticipo del clóset', status: 'complete', priority: 'normal', dueISO: '2026-12-06', due: 'Hoy', projectId: 'PRYTEST2' },
];

async function loadCoreData() {
  let raw;
  try {
    const [contacts, projects, stages, quotes, contracts, designs, notifications, tasksRows, actRows] = await Promise.all([
      sbRequest('contacts?select=*&order=created_at.asc&limit=500'),
      sbRequest('projects?select=*&order=created_at.asc&limit=500'),
      sbRequest('stages?select=*&order=position.asc').catch(() => []),
      sbRequest('quotes?select=*&order=created_at.asc&limit=500').catch(() => []),
      sbRequest('contracts?select=*&order=created_at.asc&limit=200').catch(() => []),
      sbRequest('designs?select=*&order=created_at.asc&limit=200').catch(() => []),
      sbRequest('notifications?select=*&order=created_at.desc&limit=50').catch(() => []),
      sbRequest('tasks?select=*&order=ord.asc&limit=500').catch(() => null),
      sbRequest('activities?select=*&type=eq.tarea&order=created_at.asc&limit=200').catch(() => []),
    ]);
    raw = { contacts, projects, stages, quotes, contracts, designs, notifications, tasksRows, actRows };
    try { localStorage.setItem('qboDbSnapshotV1', JSON.stringify(raw)); } catch (e) { /* cuota */ }
  } catch (e) {
    try { raw = JSON.parse(localStorage.getItem('qboDbSnapshotV1') || 'null'); } catch (err) { raw = null; }
    if (!raw) throw e;
  }
  return applyCoreData(raw);
}
async function applyCoreData({ contacts, projects, stages, quotes, contracts, designs, notifications, tasksRows, actRows }) {
  if (!contacts || !contacts.length) return false;

  const stageNameById = {};
  (stages || []).forEach((s) => { stageNameById[String(s.id)] = s.name; });
  state.dbStages = (stages || []).map((s) => ({ id: String(s.id), name: s.name, color: s.color || '#9AA1AC' }));
  const palette = ['#7B68EE', '#00B871', '#0091FF', '#F76808', '#E5484D', '#C99A00'];

  CONTACTS = contacts.map((c, i) => {
    const full = [c.name, c.surname].filter(Boolean).join(' ') || String(c.id);
    return {
      id: String(c.id), name: full, phone: c.phone || '', email: c.email || '',
      role: c.title || c.company || 'Cliente', company: c.company || '', title: c.title || '',
      surname: c.surname || '', status: c.status || '', city: c.city || '', address: c.address || '',
      rut: c.rut || '', last_contact: c.last_contact || '',
      initials: full.split(/\s+/).map((w) => w.charAt(0)).join('').slice(0, 2).toUpperCase(),
      color: palette[i % palette.length],
    };
  });

  const byContact = {};
  CONTACTS.forEach((c) => { byContact[c.id] = []; });
  (projects || []).forEach((p) => {
    const cid = String(p.contact_id || '');
    const owner = byContact[cid] ? cid : (CONTACTS[0] ? CONTACTS[0].id : cid);
    if (!owner) return;
    const mats = [p.tipo, Array.isArray(p.melaminas) ? p.melaminas.join(', ') : p.melaminas, p.material_cubierta]
      .filter((x) => x && String(x).trim())
      .join(' · ');
    byContact[owner].push({
      id: 'proyectos', kid: String(p.id),
      name: p.company || p.tipo || String(p.id),
      address: p.direccion || '', budget: Number(p.value || 0),
      stage: sbStageIndex(p.stage), stageName: stageNameById[String(p.stage)] || '', stageId: String(p.stage || ''),
      status: p.status || '',
      active: !['lost', 'cancelled', 'closed', 'perdido'].includes(String(p.status || '').toLowerCase()),
      surface: '—', materials: mats || '—', scope: p.anotaciones || '',
      delivery: sbDueLabel(p.close_date), closeDate: p.close_date || '', rep: p.rep || '', tipo: p.tipo || '',
      visit: p.fecha_visita || '', install: p.fecha_instalacion || '',
    });
  });
  CONTACT_PROJECTS = byContact;

  state.extraQuotes = {};
  (quotes || []).forEach((q) => {
    const pid = String(q.project_id || '');
    if (!pid) return;
    const aprobado = q.estado === 'aprobado';
    (state.extraQuotes[pid] = state.extraQuotes[pid] || []).push({
      label: q.numero ? `Presupuesto #${q.numero}` : (q.filename || 'Cotización'),
      sub: fmtMoney(Number(q.total || 0)),
      pill: aprobado ? 'Aceptada' : 'Borrador',
      cls: aprobado ? 'done' : 'date',
      amount: Number(q.total || 0), dbId: String(q.id),
    });
  });

  state.dbContracts = {};
  for (const c of contracts || []) {
    const pid = String(c.project_id || '');
    if (!pid || !c.storage_path) continue;
    const url = await sbSignPath(c.storage_path);
    (state.dbContracts[pid] = state.dbContracts[pid] || []).push({ id: String(c.id), filename: c.filename || 'Contrato', url });
  }
  for (const d of designs || []) {
    const pid = String(d.project_id || '');
    if (!pid || !d.storage_path) continue;
    const url = await sbSignPath(d.storage_path);
    if (!url) continue;
    state.designFiles[pid] = state.designFiles[pid] || [];
    state.designFiles[pid].push({ name: d.filename || 'Diseño 3D', size: 0, dataUrl: url });
  }

  CITATIONS = (notifications && notifications.length ? notifications : SB_TEST_NOTIFICATIONS).map((n, i) => ({
    index: i + 1, source: 'CRM', title: 'Aviso del proyecto', glyph: 'doc', color: '#0091FF',
    meta: n.created_at ? sbDueLabel(n.created_at) : (n.meta || ''),
    quote: n.message || '', _dbId: String(n.id),
  }));

  state.dbTasks = Array.isArray(tasksRows);
  if (tasksRows && tasksRows.length) {
    const todayIso = new Date().toISOString().slice(0, 10);
    TASKS = tasksRows.map((t) => ({
      id: String(t.id), _projectKid: t.project_id || '', name: t.name, status: t.status || 'todo', priority: t.priority || 'normal',
      assignees: Array.isArray(t.assignees) ? t.assignees : [],
      due: t.due_label || sbDueLabel(t.due_date),
      dueISO: t.due_date ? String(t.due_date).slice(0, 10) : undefined,
      dueCls: t.due_date && String(t.due_date).slice(0, 10) < todayIso ? 'overdue' : '',
      subtasks: t.subtasks || 0, subtasksDone: t.subtasks_done || 0, comments: t.comments || 0,
      projects: t.project_id ? ['proyectos'] : [],
      tags: Array.isArray(t.tags) ? t.tags : [],
      description: t.description || '<p></p>',
    }));
    TASKS.forEach((t) => { if (t.dueISO) state.dueAt[t.id] = new Date(t.dueISO + 'T12:00:00').getTime(); });
  } else {
    const actList = (actRows || []).map((a) => {
      try { return { ...JSON.parse(a.body || '{}'), _actId: String(a.id), _projectKid: a.project_id || '' }; } catch (e) { return null; }
    }).filter((o) => o && o.name);
    const src = actList.length ? actList : SB_TEST_TASKS;
    const todayIso2 = new Date().toISOString().slice(0, 10);
    TASKS = src.map((o) => ({
      id: String(o.id), _actId: o._actId || '', _projectKid: o._projectKid || o.projectId || '',
      name: o.name, status: o.status || 'todo', priority: o.priority || 'normal', assignees: [],
      due: o.due || '', dueISO: o.dueISO || undefined,
      dueCls: o.dueISO && o.dueISO < todayIso2 ? 'overdue' : '',
      subtasks: 0, subtasksDone: 0, comments: 0,
      projects: (o.projectId || o._projectKid) ? ['proyectos'] : [], tags: [], description: o.description || '<p></p>',
    }));
    TASKS.forEach((t) => { if (t.dueISO) state.dueAt[t.id] = new Date(t.dueISO + 'T12:00:00').getTime(); });
  }

  try {
    const ov = JSON.parse(localStorage.getItem('qboFichaOverrides') || '{}');
    Object.values(CONTACT_PROJECTS).flat().forEach((pp) => {
      const o = ov[pp.kid];
      if (o) {
        if (o.surface) pp.surface = o.surface;
        if (o.materials) pp.materials = o.materials;
        if ('scope' in o) pp.scope = o.scope;
      }
    });
  } catch (e) { /* sin storage local */ }

  state.dbLoaded = true;
  return true;
}
