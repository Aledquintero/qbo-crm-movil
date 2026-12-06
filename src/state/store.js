import { listStages } from '../api/stages.js';
import { listContacts } from '../api/contacts.js';
import { listProjects } from '../api/projects.js';
import { listTasks } from '../api/tasks.js';
import { listNotifications } from '../api/notifications.js';
import { listTeamMembers } from '../api/auth.js';
import { listQuotes, listContracts } from '../api/commercial.js';
import { listDesigns, listPhotos } from '../api/media.js';
import { can } from '../lib/permissions.js';

const SESSION_KEY = 'qboSessionV1';
const PREFS_KEY = 'qboPrefsV1';
const SNAPSHOT_KEY = 'qboDbSnapshotV1';

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, val) {
  try {
    if (val === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignorar error de cuota
  }
}

export const store = {
  session: readJSON(SESSION_KEY, null),
  prefs: { theme: 'dark', notificationsOn: true, ...readJSON(PREFS_KEY, {}) },
  stages: [],
  contacts: [],
  projects: [],
  tasks: [],
  notifications: [],
  team: [],
  projectQuotes: {},
  projectContracts: {},
  projectDesigns: {},
  projectPhotos: {},
  signedUrls: {},

  // UI state
  projectTab: 'tecnico',
  homeTaskFilter: 'pendiente',
  projectsQuery: '',
  projectsStageFilter: 'all',
  contactsQuery: '',
  sheet: null,
  speedDial: false,
  lightbox: null,
  loading: false,
  dbError: null,
};

let renderFn = () => {};
export function setRenderer(fn) {
  renderFn = fn;
}
export function triggerRender() {
  renderFn();
}

export function setSession(user) {
  store.session = user;
  writeJSON(SESSION_KEY, user);
  if (!user) {
    store.stages = [];
    store.contacts = [];
    store.projects = [];
    store.tasks = [];
    store.notifications = [];
    store.team = [];
    store.projectQuotes = {};
    store.projectContracts = {};
    store.projectDesigns = {};
    store.projectPhotos = {};
    store.signedUrls = {};
    store.sheet = null;
    store.speedDial = false;
  }
}

export function savePrefs(partial) {
  store.prefs = { ...store.prefs, ...partial };
  writeJSON(PREFS_KEY, store.prefs);
  document.documentElement.setAttribute('data-theme', store.prefs.theme || 'dark');
}

export async function loadAllData() {
  if (!store.session) return;
  store.loading = true;
  store.dbError = null;
  try {
    const [stages, contacts, projects, tasks, notifications, team] = await Promise.all([
      listStages(),
      listContacts(),
      listProjects(),
      listTasks(),
      listNotifications(),
      listTeamMembers(),
    ]);
    store.stages = stages;
    store.contacts = contacts;
    store.projects = projects;
    store.tasks = tasks;
    store.notifications = notifications;
    store.team = team;
    writeJSON(SNAPSHOT_KEY, { stages, contacts, projects, tasks, notifications, team });
  } catch (err) {
    store.dbError = err.message;
    const snap = readJSON(SNAPSHOT_KEY, null);
    if (snap) {
      store.stages = snap.stages || [];
      store.contacts = snap.contacts || [];
      store.projects = snap.projects || [];
      store.tasks = snap.tasks || [];
      store.notifications = snap.notifications || [];
      store.team = snap.team || [];
    }
    throw err;
  } finally {
    store.loading = false;
  }
}

export async function loadProjectDetails(projectId) {
  const role = store.session?.role;
  const tasks = [
    listDesigns(projectId).then((d) => { store.projectDesigns[projectId] = d; }),
    listPhotos(projectId).then((p) => { store.projectPhotos[projectId] = p; }),
  ];
  if (can(role, 'commercial:view')) {
    tasks.push(
      listQuotes(projectId).then((q) => { store.projectQuotes[projectId] = q; }),
      listContracts(projectId).then((c) => { store.projectContracts[projectId] = c; })
    );
  }
  await Promise.all(tasks);
}
