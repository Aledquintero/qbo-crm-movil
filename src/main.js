import './styles/app.css';
import { store, setRenderer, setSession, savePrefs, loadAllData, loadProjectDetails } from './state/store.js';
import { currentRoute, go, tab, back, resetToHome } from './state/router.js';
import { getSignedUrl } from './lib/supabase.js';
import { calcIVA19, fmtCLP, isValidRUT, normalizePhoneCL } from './lib/format.js';
import { sanitizeHTML } from './lib/sanitize.js';
import { can } from './lib/permissions.js';

import { loginUser, upsertUser, toggleUserActive, listTeamMembers } from './api/auth.js';
import { createContact, updateContact, deleteContact } from './api/contacts.js';
import { createProject, updateProject, changeProjectStage, deleteProject } from './api/projects.js';
import { createStage, updateStage, reorderStages, deleteStage, listStages } from './api/stages.js';
import { createQuote, updateQuote, deleteQuote, listQuotes, createContract, deleteContract, listContracts } from './api/commercial.js';
import { uploadDesign, deleteDesign, listDesigns, uploadPhoto, deletePhoto, listPhotos, uploadBoardImage } from './api/media.js';
import { createTask, updateTask, deleteTask } from './api/tasks.js';
import { markNotificationRead } from './api/notifications.js';

import { toast } from './components/toast.js';
import { sheetHTML } from './components/sheets.js';
import { lightboxHTML } from './components/lightbox.js';

import { screenLogin } from './screens/login.js';
import { screenHome } from './screens/home.js';
import { screenProjects } from './screens/projects.js';
import { screenKanban } from './screens/kanban.js';
import { screenContacts } from './screens/contacts.js';
import { screenContactDetail } from './screens/contact-detail.js';
import { screenProjectDetail } from './screens/project-detail.js';
import { screenFicha } from './screens/ficha.js';
import { screenDesign3d } from './screens/design3d.js';
import { screenTaskDetail } from './screens/task-detail.js';
import { screenStages } from './screens/stages.js';
import { screenArchive } from './screens/archive.js';
import { screenSettings } from './screens/settings.js';

let loginError = '';
let pendingDeleteAction = null;
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

document.documentElement.setAttribute('data-theme', store.prefs.theme || 'dark');

const appEl = document.getElementById('app');

async function ensurePhotoUrls(projectId) {
  const photos = store.projectPhotos[projectId] || [];
  const missing = photos.filter((p) => p.storage_path && !store.signedUrls[p.storage_path]);
  if (!missing.length) return;
  await Promise.all(
    missing.map(async (p) => {
      try {
        store.signedUrls[p.storage_path] = await getSignedUrl(p.storage_path);
      } catch {
        // ignore individual broken image
      }
    })
  );
  render();
}

async function resolveBoardImages() {
  const imgs = document.querySelectorAll('#boardEditor img[data-storage-path]');
  for (const img of imgs) {
    const path = img.getAttribute('data-storage-path');
    if (!path) continue;
    if (!store.signedUrls[path]) {
      try {
        store.signedUrls[path] = await getSignedUrl(path);
      } catch {
        continue;
      }
    }
    if (store.signedUrls[path]) img.src = store.signedUrls[path];
  }
}

async function openProject(projectId) {
  store.projectTab = 'tecnico';
  go('project', { id: projectId });
  try {
    await loadProjectDetails(projectId);
    render();
    await ensurePhotoUrls(projectId);
  } catch (err) {
    toast(err.message, 'err');
  }
}

function render() {
  const route = currentRoute();
  let html = '';

  switch (route.screen) {
    case 'login':
      html = screenLogin(loginError);
      break;
    case 'home':
      html = screenHome();
      break;
    case 'projects':
      html = screenProjects();
      break;
    case 'kanban':
      html = screenKanban();
      break;
    case 'contacts':
      html = screenContacts();
      break;
    case 'contact':
      html = screenContactDetail(route.params);
      break;
    case 'project':
      html = screenProjectDetail(route.params);
      break;
    case 'ficha':
      html = screenFicha(route.params);
      break;
    case 'design3d':
      html = screenDesign3d(route.params);
      break;
    case 'task':
      html = screenTaskDetail(route.params);
      break;
    case 'stages':
      html = screenStages();
      break;
    case 'archive':
      html = screenArchive();
      break;
    case 'settings':
      html = screenSettings();
      break;
    default:
      html = screenHome();
  }

  appEl.innerHTML = html + sheetHTML() + lightboxHTML();
  afterRender(route);
}

function afterRender(route) {
  const pSearch = document.getElementById('projectsSearch');
  if (pSearch) {
    pSearch.addEventListener('input', (e) => {
      store.projectsQuery = e.target.value;
      render();
      const el = document.getElementById('projectsSearch');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  const cSearch = document.getElementById('contactsSearch');
  if (cSearch) {
    cSearch.addEventListener('input', (e) => {
      store.contactsQuery = e.target.value;
      render();
      const el = document.getElementById('contactsSearch');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
  }

  const qfNeto = document.getElementById('qfNeto');
  if (qfNeto) {
    qfNeto.addEventListener('input', () => {
      const prev = document.getElementById('qfPreview');
      if (!prev) return;
      const calc = calcIVA19(qfNeto.value);
      prev.innerHTML = `IVA 19%: <strong>${fmtCLP(calc.iva)}</strong> · Total: <strong>${fmtCLP(calc.total)}</strong>`;
    });
  }

  if (route.screen === 'project' && store.projectTab === 'pizarra') {
    resolveBoardImages();
    const imgInput = document.getElementById('boardImgInput');
    if (imgInput) {
      imgInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const pid = imgInput.dataset.projectId;
        try {
          toast('Subiendo imagen...', 'info');
          const { storage_path, filename } = await uploadBoardImage(pid, file);
          const url = await getSignedUrl(storage_path);
          store.signedUrls[storage_path] = url;
          const editor = document.getElementById('boardEditor');
          if (editor) {
            const img = document.createElement('img');
            img.src = url;
            img.alt = filename;
            img.setAttribute('data-storage-path', storage_path);
            img.style.maxWidth = '100%';
            img.style.borderRadius = '8px';
            img.style.marginTop = '8px';
            editor.appendChild(img);
          }
          toast('Imagen agregada. Pulsa Guardar para persistir.', 'ok');
        } catch (err) {
          toast(err.message, 'err');
        }
      });
    }
  }

  if (route.screen === 'kanban') {
    let draggedId = null;
    appEl.querySelectorAll('.kanban-card[draggable="true"]').forEach((card) => {
      card.addEventListener('dragstart', () => {
        draggedId = card.dataset.projectId;
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
      });
    });
    appEl.querySelectorAll('.kanban-col').forEach((col) => {
      col.addEventListener('dragover', (e) => {
        e.preventDefault();
        col.classList.add('drag-over');
      });
      col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
      col.addEventListener('drop', async (e) => {
        e.preventDefault();
        col.classList.remove('drag-over');
        const stageId = col.dataset.stageId;
        if (!draggedId || !stageId) return;
        await handleMoveProjectStage(draggedId, stageId);
      });
    });
  }
}

async function handleMoveProjectStage(projectId, newStageId) {
  const proj = store.projects.find((p) => p.id === projectId);
  const st = store.stages.find((s) => s.id === newStageId);
  if (!proj || !st || proj.stage_id === newStageId) return;
  try {
    const updated = await changeProjectStage(proj, st);
    store.projects = store.projects.map((p) => (p.id === proj.id ? updated : p));
    toast(`Movido a ${st.name}`, 'ok');
    render();
  } catch (err) {
    toast(err.message, 'err');
    render();
  }
}

appEl.addEventListener('change', async (e) => {
  const moveSel = e.target.closest('select[data-move-project]');
  if (moveSel) {
    await handleMoveProjectStage(moveSel.dataset.moveProject, moveSel.value);
    return;
  }

  const stageColor = e.target.closest('input[data-stage-color]');
  if (stageColor) {
    const id = stageColor.dataset.stageColor;
    try {
      const updated = await updateStage(id, { color: stageColor.value });
      store.stages = store.stages.map((s) => (s.id === id ? updated : s));
      toast('Color actualizado', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  const stageName = e.target.closest('input[data-stage-name]');
  if (stageName) {
    const id = stageName.dataset.stageName;
    const val = stageName.value.trim();
    if (!val) {
      toast('El nombre no puede estar vacío', 'err');
      render();
      return;
    }
    try {
      const updated = await updateStage(id, { name: val });
      store.stages = store.stages.map((s) => (s.id === id ? updated : s));
      toast('Etapa actualizada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
  }
});

appEl.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const role = store.session?.role;

  if (act === 'back') return back();
  if (act === 'print') return window.print();
  if (act === 'toggle-speed') {
    store.speedDial = !store.speedDial;
    return render();
  }
  if (act === 'close-sheet') {
    store.sheet = null;
    pendingDeleteAction = null;
    return render();
  }
  if (act === 'close-lightbox') {
    store.lightbox = null;
    return render();
  }
  if (act.startsWith('open-lightbox:')) {
    const path = act.slice('open-lightbox:'.length);
    const url = store.signedUrls[path];
    if (url) {
      store.lightbox = { url, caption: el.dataset.caption || '' };
      render();
    }
    return;
  }

  if (act.startsWith('tab:')) {
    return tab(act.slice(4));
  }

  if (act.startsWith('go:')) {
    const [, screen, id] = act.split(':');
    if (screen === 'project') return openProject(id);
    return go(screen, id ? { id } : {});
  }

  if (act.startsWith('home-task-filter:')) {
    store.homeTaskFilter = act.split(':')[1];
    return render();
  }

  if (act.startsWith('proj-stage-filter:')) {
    store.projectsStageFilter = act.split(':')[1];
    return render();
  }

  if (act.startsWith('proj-tab:')) {
    const nextTab = act.split(':')[1];
    if (nextTab === 'comercial' && !can(role, 'commercial:view')) return;
    store.projectTab = nextTab;
    return render();
  }

  if (act.startsWith('open-sheet:')) {
    const [, type, id] = act.split(':');
    store.speedDial = false;
    store.sheet = { type, data: id ? { project_id: id } : {} };
    return render();
  }

  if (act.startsWith('new-project-for:')) {
    const contact_id = act.split(':')[1];
    store.sheet = { type: 'project-form', data: { contact_id } };
    return render();
  }

  if (act.startsWith('edit-contact:')) {
    const id = act.split(':')[1];
    const c = store.contacts.find((x) => x.id === id);
    if (c) {
      store.sheet = { type: 'contact-form', data: c };
      render();
    }
    return;
  }

  if (act.startsWith('edit-project:')) {
    const id = act.split(':')[1];
    const p = store.projects.find((x) => x.id === id);
    if (p) {
      store.sheet = { type: 'project-form', data: p };
      render();
    }
    return;
  }

  if (act.startsWith('edit-task:')) {
    const id = act.split(':')[1];
    const t = store.tasks.find((x) => x.id === id);
    if (t) {
      store.sheet = { type: 'task-form', data: t };
      render();
    }
    return;
  }

  if (act.startsWith('edit-quote:')) {
    const [, qid, pid] = act.split(':');
    const q = (store.projectQuotes[pid] || []).find((x) => x.id === qid);
    if (q) {
      store.sheet = { type: 'quote-form', data: q };
      render();
    }
    return;
  }

  if (act.startsWith('edit-user:')) {
    const uid = act.split(':')[1];
    const u = store.team.find((x) => x.id === uid);
    if (u) {
      store.sheet = { type: 'user-form', data: u };
      render();
    }
    return;
  }

  if (act.startsWith('copy:')) {
    const val = act.slice(5);
    try {
      await navigator.clipboard.writeText(val);
      toast('Copiado al portapapeles', 'ok');
    } catch {
      toast('No se pudo copiar', 'err');
    }
    return;
  }

  if (act.startsWith('toggle-task:')) {
    const id = act.split(':')[1];
    const t = store.tasks.find((x) => x.id === id);
    if (!t) return;
    const nextStatus = t.status === 'completada' ? 'pendiente' : 'completada';
    try {
      const updated = await updateTask(id, { status: nextStatus });
      store.tasks = store.tasks.map((x) => (x.id === id ? updated : x));
      toast(nextStatus === 'completada' ? 'Tarea completada' : 'Tarea reabierta', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('archive-notif:')) {
    const id = act.split(':')[1];
    try {
      const updated = await markNotificationRead(id, true);
      store.notifications = store.notifications.map((n) => (n.id === id ? updated : n));
      toast('Notificación archivada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('unarchive-notif:')) {
    const id = act.split(':')[1];
    try {
      const updated = await markNotificationRead(id, false);
      store.notifications = store.notifications.map((n) => (n.id === id ? updated : n));
      toast('Notificación restaurada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('save-board:')) {
    const pid = act.split(':')[1];
    const editor = document.getElementById('boardEditor');
    if (!editor) return;
    // Strip transient signed src URLs before storing; keep data-storage-path
    const clone = editor.cloneNode(true);
    clone.querySelectorAll('img[data-storage-path]').forEach((img) => {
      img.removeAttribute('src');
    });
    const cleanHtml = sanitizeHTML(clone.innerHTML);
    try {
      const updated = await updateProject(pid, { board_html: cleanHtml });
      store.projects = store.projects.map((p) => (p.id === pid ? updated : p));
      toast('Pizarra guardada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('open-signed:')) {
    const path = act.slice('open-signed:'.length);
    try {
      const url = await getSignedUrl(path);
      window.open(url, '_blank', 'noopener');
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('delete-quote:')) {
    const [, qid, pid] = act.split(':');
    const q = (store.projectQuotes[pid] || []).find((x) => x.id === qid);
    if (!q) return;
    try {
      await deleteQuote(q);
      store.projectQuotes[pid] = await listQuotes(pid);
      toast('Cotización eliminada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('delete-contract:')) {
    const [, cid, pid] = act.split(':');
    const c = (store.projectContracts[pid] || []).find((x) => x.id === cid);
    if (!c) return;
    try {
      await deleteContract(c);
      store.projectContracts[pid] = await listContracts(pid);
      toast('Contrato eliminado', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('delete-design:')) {
    const [, did, pid] = act.split(':');
    const d = (store.projectDesigns[pid] || []).find((x) => x.id === did);
    if (!d) return;
    try {
      await deleteDesign(d);
      store.projectDesigns[pid] = await listDesigns(pid);
      toast('Diseño eliminado', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('delete-photo:')) {
    const [, phid, pid] = act.split(':');
    const ph = (store.projectPhotos[pid] || []).find((x) => x.id === phid);
    if (!ph) return;
    try {
      await deletePhoto(ph);
      store.projectPhotos[pid] = await listPhotos(pid);
      toast('Foto eliminada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('stage-up:') || act.startsWith('stage-down:')) {
    const [dir, sid] = act.split(':');
    const idx = store.stages.findIndex((s) => s.id === sid);
    const swap = dir === 'stage-up' ? idx - 1 : idx + 1;
    if (idx < 0 || swap < 0 || swap >= store.stages.length) return;
    const next = [...store.stages];
    [next[idx], next[swap]] = [next[swap], next[idx]];
    try {
      await reorderStages(next);
      store.stages = await listStages();
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('stage-delete:')) {
    const sid = act.split(':')[1];
    try {
      await deleteStage(sid);
      store.stages = await listStages();
      toast('Etapa eliminada', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('toggle-user:')) {
    const [, uid, activeStr] = act.split(':');
    try {
      await toggleUserActive(store.session.id, uid, activeStr === 'true');
      store.team = await listTeamMembers();
      toast('Estado de usuario actualizado', 'ok');
      render();
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }

  if (act.startsWith('ask-delete-contact:')) {
    const cid = act.split(':')[1];
    pendingDeleteAction = async () => {
      await deleteContact(cid);
      store.contacts = store.contacts.filter((c) => c.id !== cid);
      toast('Contacto eliminado', 'ok');
      back();
    };
    store.sheet = { type: 'confirm-delete', data: { title: 'Eliminar contacto', message: '¿Eliminar este contacto? Si tiene proyectos asociados deberás eliminarlos primero.' } };
    return render();
  }

  if (act.startsWith('ask-delete-project:')) {
    const pid = act.split(':')[1];
    pendingDeleteAction = async () => {
      await deleteProject(pid);
      store.projects = store.projects.filter((p) => p.id !== pid);
      toast('Proyecto eliminado', 'ok');
      back();
    };
    store.sheet = { type: 'confirm-delete', data: { title: 'Eliminar proyecto', message: '¿Eliminar este proyecto y todos sus datos asociados?' } };
    return render();
  }

  if (act.startsWith('ask-delete-task:')) {
    const tid = act.split(':')[1];
    pendingDeleteAction = async () => {
      await deleteTask(tid);
      store.tasks = store.tasks.filter((t) => t.id !== tid);
      toast('Tarea eliminada', 'ok');
      back();
    };
    store.sheet = { type: 'confirm-delete', data: { title: 'Eliminar tarea', message: '¿Eliminar esta tarea?' } };
    return render();
  }

  if (act === 'confirm-delete-ok') {
    if (!pendingDeleteAction) return;
    const fn = pendingDeleteAction;
    pendingDeleteAction = null;
    store.sheet = null;
    try {
      await fn();
    } catch (err) {
      toast(err.message, 'err');
      render();
    }
    return;
  }

  if (act === 'toggle-theme') {
    savePrefs({ theme: (store.prefs.theme || 'dark') === 'dark' ? 'light' : 'dark' });
    return render();
  }

  if (act === 'toggle-notifs') {
    savePrefs({ notificationsOn: !store.prefs.notificationsOn });
    return render();
  }

  if (act === 'install-pwa') {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt = null;
    } else {
      toast('Usa el menú de tu navegador → "Agregar a pantalla de inicio"', 'info');
    }
    return;
  }

  if (act === 'logout') {
    setSession(null);
    loginError = '';
    resetToHome();
  }
});

appEl.addEventListener('submit', async (e) => {
  const form = e.target.closest('form[data-submit]');
  if (!form) return;
  e.preventDefault();
  const action = form.dataset.submit;
  const fd = new FormData(form);

  try {
    if (action === 'login') {
      loginError = '';
      const user = await loginUser(fd.get('username'), fd.get('password'));
      if (!user) {
        loginError = 'Usuario o contraseña incorrectos, o cuenta desactivada.';
        return render();
      }
      setSession(user);
      await loadAllData();
      resetToHome();
      toast(`Bienvenido, ${user.name}`, 'ok');
      return;
    }

    if (action === 'save-contact') {
      const rut = String(fd.get('rut') || '').trim();
      if (rut && !isValidRUT(rut)) {
        throw new Error('El RUT ingresado no es válido.');
      }
      const payload = {
        name: String(fd.get('name') || ''),
        surname: String(fd.get('surname') || ''),
        rut,
        phone: normalizePhoneCL(fd.get('phone')),
        email: String(fd.get('email') || ''),
        company: String(fd.get('company') || ''),
        address: String(fd.get('address') || ''),
        city: String(fd.get('city') || ''),
        notes: String(fd.get('notes') || ''),
      };
      const id = form.dataset.id;
      if (id) {
        const updated = await updateContact(id, payload);
        store.contacts = store.contacts.map((c) => (c.id === id ? updated : c));
        toast('Contacto actualizado', 'ok');
      } else {
        const created = await createContact(payload);
        store.contacts = [created, ...store.contacts];
        toast('Contacto creado', 'ok');
      }
      store.sheet = null;
      return render();
    }

    if (action === 'save-project') {
      const payload = {
        name: String(fd.get('name') || ''),
        contact_id: String(fd.get('contact_id') || ''),
        stage_id: String(fd.get('stage_id') || ''),
        priority: String(fd.get('priority') || 'media'),
        address: String(fd.get('address') || ''),
      };
      const id = form.dataset.id;
      if (id) {
        const updated = await updateProject(id, payload);
        store.projects = store.projects.map((p) => (p.id === id ? updated : p));
        toast('Proyecto actualizado', 'ok');
      } else {
        const created = await createProject(payload);
        store.projects = [created, ...store.projects];
        toast('Proyecto creado', 'ok');
      }
      store.sheet = null;
      return render();
    }

    if (action === 'save-ficha') {
      const id = form.dataset.id;
      const melaminas = String(fd.get('melaminas') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const updated = await updateProject(id, {
        tipo: String(fd.get('tipo') || '').trim() || null,
        surface: String(fd.get('surface') || '').trim() || null,
        melaminas,
        material_cubierta: String(fd.get('material_cubierta') || '').trim() || null,
        address: String(fd.get('address') || '').trim() || null,
        fecha_visita: fd.get('fecha_visita') || null,
        fecha_instalacion: fd.get('fecha_instalacion') || null,
        scope: String(fd.get('scope') || '').trim() || null,
      });
      store.projects = store.projects.map((p) => (p.id === id ? updated : p));
      toast('Ficha técnica guardada', 'ok');
      return render();
    }

    if (action === 'save-task') {
      const dueRaw = String(fd.get('due_date') || '').trim();
      const payload = {
        name: String(fd.get('name') || ''),
        project_id: fd.get('project_id') || null,
        assignee_id: fd.get('assignee_id') || null,
        priority: String(fd.get('priority') || 'media'),
        status: String(fd.get('status') || 'pendiente'),
        due_date: dueRaw ? new Date(dueRaw).toISOString() : null,
        description: String(fd.get('description') || ''),
      };
      const id = form.dataset.id;
      if (id) {
        const updated = await updateTask(id, payload);
        store.tasks = store.tasks.map((t) => (t.id === id ? updated : t));
        toast('Tarea actualizada', 'ok');
      } else {
        const created = await createTask(payload);
        store.tasks = [created, ...store.tasks];
        toast('Tarea creada', 'ok');
      }
      store.sheet = null;
      return render();
    }

    if (action === 'save-quote') {
      const pid = form.dataset.projectId;
      const id = form.dataset.id;
      const file = form.querySelector('#qfFile')?.files?.[0] || null;
      const payload = {
        numero: String(fd.get('numero') || ''),
        concepto: String(fd.get('concepto') || ''),
        fecha: String(fd.get('fecha') || ''),
        neto: Number(fd.get('neto') || 0),
        estado: String(fd.get('estado') || 'borrador'),
      };
      if (id) {
        await updateQuote(id, pid, payload, file);
      } else {
        await createQuote(pid, payload, file);
      }
      store.projectQuotes[pid] = await listQuotes(pid);
      store.sheet = null;
      toast('Cotización guardada', 'ok');
      return render();
    }

    if (action === 'save-contract') {
      const pid = form.dataset.projectId;
      const file = form.querySelector('#ctfFile')?.files?.[0];
      await createContract(
        pid,
        { title: String(fd.get('title') || ''), signed_date: fd.get('signed_date') || null },
        file
      );
      store.projectContracts[pid] = await listContracts(pid);
      store.sheet = null;
      toast('Contrato subido', 'ok');
      return render();
    }

    if (action === 'save-design') {
      const pid = form.dataset.projectId;
      const file = form.querySelector('#dfFile')?.files?.[0];
      await uploadDesign(pid, String(fd.get('title') || ''), file);
      store.projectDesigns[pid] = await listDesigns(pid);
      store.sheet = null;
      toast('Diseño 3D subido', 'ok');
      return render();
    }

    if (action === 'save-photo') {
      const pid = form.dataset.projectId;
      const file = form.querySelector('#phFile')?.files?.[0];
      toast('Comprimiendo y subiendo foto...', 'info');
      await uploadPhoto(pid, String(fd.get('caption') || ''), file);
      store.projectPhotos[pid] = await listPhotos(pid);
      store.sheet = null;
      toast('Foto subida', 'ok');
      render();
      await ensurePhotoUrls(pid);
      return;
    }

    if (action === 'add-stage') {
      const name = String(fd.get('name') || '').trim();
      const color = String(fd.get('color') || '#FFA500');
      if (!name) return;
      await createStage({ name, color, position: store.stages.length + 1 });
      store.stages = await listStages();
      toast('Etapa agregada', 'ok');
      return render();
    }

    if (action === 'save-user') {
      const id = form.dataset.id || null;
      await upsertUser(store.session.id, {
        id,
        name: String(fd.get('name') || ''),
        username: String(fd.get('username') || ''),
        password: String(fd.get('password') || ''),
        role: String(fd.get('role') || 'ventas'),
      });
      store.team = await listTeamMembers();
      store.sheet = null;
      toast('Usuario guardado', 'ok');
      return render();
    }
  } catch (err) {
    toast(err.message, 'err');
  }
});

setRenderer(render);

(async function init() {
  render();
  if (store.session) {
    try {
      await loadAllData();
      render();
    } catch (err) {
      toast(`Modo offline/error de red: ${err.message}`, 'err');
      render();
    }
  }
})();
