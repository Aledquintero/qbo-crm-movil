/* Qbo Modular CRM — contenedores de datos REALES (sin mocks).
   Se cargan desde Supabase en supabase.js (loadCoreData). */
const WORKSPACE = { name: 'Qbo Modular', initials: 'Q', color: '#66B98B' };

const ROLE_LABEL = { admin: 'Administrador', ventas: 'Ventas', produccion: 'Producción' };
const CONTACT_COLORS = ['#7B68EE', '#00B871', '#0091FF', '#F76808', '#E5484D', '#C99A00'];

let CONTACTS = [];
let PROJECTS = [];
let CONTACT_PROJECTS = {};
let TASKS = [];
let STAGES = [];
let TEAM = [];
let NOTIFICATIONS = [];
let QUOTES_BY_PROJECT = {};
let CONTRACTS_BY_PROJECT = {};
let DESIGNS_BY_PROJECT = {};
let PHOTOS_BY_PROJECT = {};

const STATUSES = [
  { id: 'pendiente', name: 'PENDIENTE', cls: 'status-todo', color: '#87909E' },
  { id: 'en_curso', name: 'EN CURSO', cls: 'status-progress', color: '#0091FF' },
  { id: 'completada', name: 'COMPLETADA', cls: 'status-complete', color: '#00B871' },
];

const QUOTE_STATES = [
  { id: 'borrador', label: 'Borrador', cls: 'date' },
  { id: 'enviada', label: 'Enviada', cls: 'progress' },
  { id: 'aprobada', label: 'Aprobada', cls: 'done' },
  { id: 'rechazada', label: 'Rechazada', cls: 'overdue' },
];

const PRIORITIES = ['baja', 'media', 'alta', 'urgente'];
