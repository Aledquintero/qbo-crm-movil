// Datos de ejemplo modelados sobre la app móvil de ClickUp (UI 3.x)
const ME = { phone: '+52 55 2104 7781', name: 'Quim Moreno', initials: 'QM', email: 'quim@qbomodular.com', color: '#5C5E68' };

const WORKSPACE = { name: 'Qbo Modular', initials: 'Q', color: '#66B98B', plan: 'Business' };

const STATS = [
  { id: 'today', kind: 'today', title: 'Hoy', value: '0', sub: '4 vencidos', subTone: 'strong' },
  { id: 'replies', kind: 'replies', title: 'Respuestas', value: '0 nuevas', icon: 'reply' },
  { id: 'assigned', kind: 'assigned', title: 'Asignado', value: '0 comentarios', icon: 'personCheck' },
];

const RECENTS_HOME = [
  { id: 'proyectos', name: 'Proyectos Actuales', icon: 'list', color: '#E6E6E6' },
  { id: 'hoja', name: 'Hoja de Clientes', icon: 'grid', glyph: 'grid', color: '#4CAF50' },
  { id: 'cotizador', name: 'Cotizador QBO', icon: 'grid', glyph: 'grid', color: '#4CAF50' },
  { id: 'dash1', name: 'Dashboard', icon: 'dashboard', color: '#9AA1AC' },
  { id: 'dash2', name: 'Dashboard', icon: 'dashboard', color: '#9AA1AC' },
];

/* Panel de complementos (dock): sin apps de IA */
const APPS = [
  { id: 'docs', label: 'Documentos' },
  { id: 'dashboards', label: 'Paneles' },
  { id: 'forms', label: 'Formularios' },
  { id: 'planner', label: 'Planner' },
  { id: 'kanban', label: 'Kanban' },
];

/* Proyectos en curso (panel principal de Inicio): máx. 3 visibles, scroll */
const PROJECTS_PROGRESS = [
  { id: 'proyectos', name: 'Proyectos Actuales', sub: 'Qbo Modular', due: 'Hoy', status: 'progress', dueCls: '', color: '#E6E6E6', icon: 'list' },
  { id: 'cotizador', name: 'Cotizador QBO', sub: 'Presupuestos', due: 'Mañana', status: 'progress', dueCls: '', color: '#4CAF50', icon: 'grid', glyph: 'grid' },
  { id: 'hoja', name: 'Hoja de Clientes', sub: 'Clientes', due: '12 dic', status: 'todo', dueCls: '', color: '#4CAF50', icon: 'grid', glyph: 'grid' },
  { id: 'dash1', name: 'Dashboard', sub: 'Métricas', due: '10 dic', status: 'review', dueCls: '', color: '#0091FF', icon: 'dashboard' },
  { id: 'acme', name: 'Acme Corp', sub: 'Clientes', due: 'Ayer', status: 'progress', dueCls: 'overdue', color: '#0091FF', icon: 'list' },
  { id: 'mistareas', name: 'Mis tareas', sub: 'Personal', due: '2 dic', status: 'complete', dueCls: '', color: '#7B68EE', icon: 'checklist' },
];

/* Citations (UI Stacks): chips numerados de fuentes; se reutilizará para notificaciones */
let CITATIONS = [
  { index: 1, source: 'Almacén', title: 'Material listo para retiro', meta: 'hace 12 min', glyph: 'box', color: '#4CAF50', quote: 'El roble ahumado de Lomas ya está [[listo para retirar]] en bodega.' },
  { index: 2, source: 'Proveedor', title: 'Pedido enviado', meta: 'hace 1 h', glyph: 'send', color: '#0091FF', quote: 'Tu pedido de herrajes ya fue [[despachado]] por el proveedor.' },
  { index: 3, source: 'Maya Kim', title: 'Documento subido', meta: 'hace 2 h', glyph: 'doc', color: '#7B68EE', quote: 'Maya subió la [[ficha técnica v3]] al proyecto.' },
  { index: 4, source: 'Proyectos', title: 'Cambio de etapa', meta: 'Ayer', glyph: 'refresh', color: '#F76808', quote: 'Residencia Lomas pasó a [[Producción]].' },
  { index: 5, source: 'Pagos', title: 'Pago registrado', meta: 'Ayer', glyph: 'wallet', color: '#E5484D', quote: 'Se registró el [[anticipo del 30 %]] del presupuesto.' },
];

/* Contactos de la pantalla Contactos */
let CONTACTS = [
  { id: 'quim', name: 'Quim Moreno', initials: 'QM', color: '#5C5E68', role: 'Tú · Qbo Modular', email: 'quim@qbomodular.com' },
  { id: 'maya', phone: '+52 55 6842 1190', name: 'Maya Kim', initials: 'MK', color: '#7B68EE', role: 'Diseño', email: 'maya@qbomodular.com' },
  { id: 'alex', phone: '+52 81 2204 8853', name: 'Alex Rivera', initials: 'AR', color: '#00B871', role: 'Ingeniería', email: 'alex@qbomodular.com' },
  { id: 'liam', phone: '+52 33 3612 9047', name: 'Liam Doyle', initials: 'LD', color: '#F76808', role: 'Ingeniería', email: 'liam@qbomodular.com' },
  { id: 'sofia', phone: '+52 55 9017 3342', name: 'Sofia Park', initials: 'SP', color: '#E5484D', role: 'Finanzas', email: 'sofia@qbomodular.com' },
  { id: 'noah', phone: '+52 81 1745 6028', name: 'Noah Brooks', initials: 'NB', color: '#C99A00', role: 'Infraestructura', email: 'noah@qbomodular.com' },
];

/* Proyectos por contacto (ficha de contacto): nombre, dirección, estado y presupuesto */
let CONTACT_PROJECTS = {
  quim: [
    { id: 'proyectos', kid: 'quim-lomas-sala', stage: 2, name: 'Residencia Lomas — Sala', surface: '38 m²', materials: 'Roble macizo · Sofá bouclé', delivery: '12 dic', address: 'Paseo de la Reforma 222, CDMX', active: true, budget: 1840000 },
    { id: 'cotizador', kid: 'quim-cotizador', stage: 0, name: 'Cotizador QBO — Mobiliario', surface: '120 m²', materials: 'Melamina · Acero inoxidable', delivery: '—', address: 'Av. Horacio 1240, Polanco', active: true, budget: 965000 },
  ],
  maya: [
    { id: 'proyectos', kid: 'maya-lomas-cocina', stage: 1, name: 'Residencia Lomas — Cocina', surface: '31 m²', materials: 'Roble ahumado · Cuarzo', delivery: '18 dic', address: 'Paseo de la Reforma 222, CDMX', active: true, budget: 1320000 },
    { id: 'hoja', kid: 'maya-showroom', stage: 3, name: 'Showroom Andares', surface: '210 m²', materials: 'MDF laqueado · Latón', delivery: '28 nov', address: 'Av. Patria 1891, Zapopan', active: true, budget: 2780000 },
    { id: 'dash1', kid: 'maya-korima', stage: 1, name: 'Oficinas Korima — Recepción', surface: '64 m²', materials: 'Encino · Cristal templado', delivery: '—', address: 'Blvd. Díaz Ordaz 777, Monterrey', active: false, budget: 745000 },
  ],
  alex: [
    { id: 'cotizador', kid: 'alex-planta', stage: 2, name: 'Planta Muebles Norte', surface: '480 m²', materials: 'Estructura metálica', delivery: '15 ene', address: 'Carretera a Laredo km 12, Apodaca', active: true, budget: 3210000 },
    { id: 'proyectos', kid: 'alex-sanpedro', stage: 0, name: 'Residencia San Pedro', surface: '92 m²', materials: 'Nogal americano · Piel', delivery: '—', address: 'Av. Vasconcelos 206, San Pedro', active: false, budget: 1580000 },
  ],
  liam: [
    { id: 'proyectos', kid: 'liam-hotel', stage: 2, name: 'Hotel Andares — Habitaciones', surface: '640 m²', materials: 'Roble · Bouclé arena', delivery: '30 ene', address: 'Av. Patria 1891, Zapopan', active: true, budget: 4950000 },
    { id: 'acme', kid: 'liam-clinica', stage: 1, name: 'Clínica Santa Fe', surface: '85 m²', materials: 'Acero inoxidable · Corian', delivery: '—', address: 'Av. Santa Fe 505, CDMX', active: false, budget: 2190000 },
  ],
  sofia: [
    { id: 'hoja', kid: 'sofia-korima', stage: 3, name: 'Oficinas Korima — Planta Alta', surface: '140 m²', materials: 'Encino · Cristal templado', delivery: '05 dic', address: 'Blvd. Díaz Ordaz 777, Monterrey', active: true, budget: 1675000 },
    { id: 'cotizador', kid: 'sofia-cotizador', stage: 0, name: 'Cotizador QBO — Línea 2027', surface: '96 m²', materials: 'Melamina · Acero inoxidable', delivery: '—', address: 'Av. Horacio 1240, Polanco', active: false, budget: 540000 },
  ],
  noah: [
    { id: 'dash1', kid: 'noah-planta-almacen', stage: 2, name: 'Planta Muebles Norte — Almacén', surface: '520 m²', materials: 'Estructura metálica', delivery: '22 ene', address: 'Carretera a Laredo km 12, Apodaca', active: true, budget: 2890000 },
    { id: 'proyectos', kid: 'noah-cumbres', stage: 4, name: 'Residencia Cumbres', surface: '57 m²', materials: 'Nogal · Lino lavado', delivery: '19 dic', address: 'Av. Leones 901, Monterrey', active: true, budget: 1120000 },
  ],
};

/* Conversaciones de la pantalla Chats */
const CHATS = [
  { id: 'c1', name: 'Qbo Modular', suffix: '– Tú', time: '18 jun', color: '#5C5E68', initials: 'Q', unread: 0, preview: 'Tú: ¿Revisamos el cotizador?' },
  { id: 'c2', name: 'Maya Kim', time: '17 jun', color: '#7B68EE', initials: 'MK', unread: 2, preview: 'Maya: Subí la primera versión del flujo.' },
  { id: 'c3', name: 'Alex Rivera', time: '16 jun', color: '#00B871', initials: 'AR', unread: 0, preview: 'Alex: Documentación de la API lista.' },
  { id: 'c4', name: 'Liam Doyle', time: '15 jun', color: '#F76808', initials: 'LD', unread: 1, preview: 'Liam: El fix de Android 14 ya está en beta.' },
  { id: 'c5', name: 'Sofia Park', time: '14 jun', color: '#E5484D', initials: 'SP', unread: 0, preview: 'Sofia: Presupuesto Q4 actualizado.' },
  { id: 'c6', name: 'Noah Brooks', time: '12 jun', color: '#FFC800', initials: 'NB', unread: 0, preview: 'Noah: Migración de facturación al nuevo clúster.' },
];

const SPACES = [
  {
    id: 'qbo', name: 'Qbo Modular', color: '#4CAF50', initials: 'Q',
    lists: [
      { id: 'proyectos', name: 'Proyectos Actuales', count: 12, color: '#4CAF50' },
      { id: 'hoja', name: 'Hoja de Clientes', count: 9, color: '#4CAF50' },
      { id: 'cotizador', name: 'Cotizador QBO', count: 6, color: '#0091FF' },
      { id: 'dash1', name: 'Dashboard', count: 4, color: '#9AA1AC' },
    ],
  },
  {
    id: 'personal', name: 'Personal', color: '#7B68EE', initials: 'P',
    lists: [
      { id: 'mistareas', name: 'Mis tareas', count: 7, color: '#7B68EE' },
      { id: 'ideas', name: 'Ideas', count: 3, color: '#F76808' },
    ],
  },
  {
    id: 'clientes', name: 'Clientes', color: '#0091FF', initials: 'C',
    lists: [
      { id: 'acme', name: 'Acme Corp', count: 5, color: '#0091FF' },
      { id: 'globex', name: 'Globex', count: 3, color: '#E5484D' },
    ],
  },
];

const FAVORITES = [
  { id: 'proyectos', name: 'Proyectos Actuales', sub: 'Qbo Modular', color: '#4CAF50', icon: 'list' },
  { id: 'cotizador', name: 'Cotizador QBO', sub: '6 tareas', color: '#0091FF', icon: 'list' },
  { id: 'mistareas', name: 'Mis tareas', sub: 'Personal', color: '#7B68EE', icon: 'checklist' },
];

const STATUSES = [
  { id: 'todo', name: 'POR HACER', cls: 'status-todo', color: '#87909E' },
  { id: 'progress', name: 'EN CURSO', cls: 'status-progress', color: '#0091FF' },
  { id: 'review', name: 'EN REVISIÓN', cls: 'status-review', color: '#F76808' },
  { id: 'complete', name: 'COMPLETADA', cls: 'status-complete', color: '#00B871' },
];

const PEOPLE = {
  QM: { name: 'Quim Moreno', initials: 'QM', color: '#7C8CF8' },
  AR: { name: 'Alex Rivera', initials: 'AR', color: '#7B68EE' },
  MK: { name: 'Maya Kim', initials: 'MK', color: '#00B871' },
  LD: { name: 'Liam Doyle', initials: 'LD', color: '#F76808' },
  SP: { name: 'Sofia Park', initials: 'SP', color: '#E5484D' },
  NB: { name: 'Noah Brooks', initials: 'NB', color: '#FFC800' },
};

let TASKS = [
  {
    id: 't1', name: 'Diseñar el nuevo onboarding', status: 'progress', priority: 'high',
    assignees: ['QM', 'MK'], due: 'Hoy', dueCls: 'overdue', subtasks: 3, subtasksDone: 1, comments: 5, projects: ['proyectos', 'cotizador'],
    tags: ['Diseño', 'Q4'],
    description: `<p>Necesitamos un onboarding renovado que lleve al usuario a su primera tarea en menos de 60 segundos.</p>
      <p><b>Objetivos</b></p>
      <ul><li>Reducir el abandono en el paso 2</li><li>Preparar los textos de ayuda antes</li><li>Mantenerlo en 4 pantallas</li></ul>`,
  },
  {
    id: 't2', name: 'Corregir el cierre de sesión en Android 14', status: 'todo', priority: 'urgent',
    assignees: ['LD'], due: 'Mañana', dueCls: '', subtasks: 0, subtasksDone: 0, comments: 8,
    tags: ['Bug', 'Móvil'],
    description: `<p>La app se cierra al abrir el teclado en la pantalla de SSO. El stack apunta al controlador de entrada.</p>`,
  },
  {
    id: 't3', name: 'Actualizar la documentación de la API v3', status: 'todo', priority: 'normal',
    assignees: ['AR'], due: '12 dic', dueCls: '', subtasks: 4, subtasksDone: 2, comments: 2,
    tags: ['Docs'],
    description: `<p>Documentar los nuevos endpoints y deprecar la v2. Incluir ejemplos curl y el flujo de autenticación.</p>`,
  },
  {
    id: 't4', name: 'Revisar el presupuesto de marketing Q4', status: 'progress', priority: 'high',
    assignees: ['SP'], due: '8 dic', dueCls: '', subtasks: 2, subtasksDone: 0, comments: 3,
    tags: ['Finanzas'],
    description: `<p>Comparar lo planificado con el gasto real y marcar los canales que se pasan del presupuesto.</p>`,
  },
  {
    id: 't5', name: 'Publicar el modo oscuro en beta', status: 'review', priority: 'normal',
    assignees: ['QM'], due: '10 dic', dueCls: '', subtasks: 5, subtasksDone: 4, comments: 6, projects: ['proyectos', 'dash1'],
    tags: ['Móvil', 'Release'],
    description: `<p>El modo oscuro está completo. Falta una pasada de contraste y el interruptor de ajustes.</p>`,
  },
  {
    id: 't6', name: 'Migrar el servicio de facturación al nuevo clúster', status: 'todo', priority: 'low',
    assignees: ['NB'], due: '18 dic', dueCls: '', subtasks: 3, subtasksDone: 0, comments: 1,
    tags: ['Infra'],
    description: `<p>Mover el servicio de facturación al nuevo clúster de Kubernetes sin tiempo de inactividad.</p>`,
  },
  {
    id: 't7', name: 'Escribir el artículo de lanzamiento', status: 'complete', priority: 'normal',
    assignees: ['MK'], due: '2 dic', dueCls: '', subtasks: 0, subtasksDone: 0, comments: 4,
    tags: ['Marketing'],
    description: `<p>Publicado. Compartir también en LinkedIn y en la newsletter.</p>`,
  },
  {
    id: 't8', name: 'Arreglar los tests de integración inestables', status: 'complete', priority: 'low',
    assignees: ['AR', 'LD'], due: '29 nov', dueCls: '', subtasks: 0, subtasksDone: 0, comments: 2,
    tags: ['Ingeniería'],
    description: `<p>Los tests fallaban por un fixture compartido. Se separaron por worker.</p>`,
  },
];

const NOTIFICATIONS = [
  { id: 'n1', unread: true, who: 'MK', text: '<b>Maya Kim</b> te asignó <b>Diseñar el nuevo onboarding</b>', time: 'hace 2 min' },
  { id: 'n2', unread: true, who: 'AR', text: '<b>Alex Rivera</b> te mencionó en <b>Actualizar la documentación de la API v3</b>', time: 'hace 18 min' },
  { id: 'n3', unread: true, who: 'LD', text: '<b>Liam Doyle</b> comentó en <b>Corregir el cierre de sesión en Android 14</b>', time: 'hace 1 h' },
  { id: 'n4', unread: false, who: 'SP', text: '<b>Sofia Park</b> cambió el estado de <b>Revisar el presupuesto de marketing Q4</b> a En curso', time: 'hace 3 h' },
  { id: 'n5', unread: false, who: 'NB', text: '<b>Noah Brooks</b> completó <b>Arreglar los tests de integración inestables</b>', time: 'Ayer' },
  { id: 'n6', unread: false, who: 'QM', text: '<b>Quim Moreno</b> creó <b>Publicar el modo oscuro en beta</b>', time: 'Ayer' },
  { id: 'n7', unread: false, who: 'MK', text: '<b>Maya Kim</b> adjuntó un archivo a <b>Escribir el artículo de lanzamiento</b>', time: 'hace 2 d' },
];

const COMMENTS = [
  { who: 'MK', text: 'Subí la primera versión del flujo. Todavía faltan los textos de la segunda pantalla.', when: 'hace 1 h' },
  { who: 'QM', text: 'Se ve muy bien. Ajustemos el espaciado de la segunda pantalla y probemos con 5 usuarios.', when: 'hace 45 min' },
  { who: 'LD', text: '¿Podemos reutilizar el indicador de progreso que ya existe?', when: 'hace 20 min' },
];

const SUBTASKS = [
  { name: 'Auditar las pantallas actuales del onboarding', done: true, assignee: 'MK' },
  { name: 'Wireframe del nuevo flujo de 4 pasos', done: false, assignee: 'QM' },
  { name: 'Prototipo del paso de sugerencias', done: false, assignee: 'MK' },
];

const RECENTS = ['t1', 't2', 't5', 't4'];

const SEARCH_SUGGESTIONS = ['Onboarding', 'Presupuesto Q4', 'Cotizador', 'API v3'];
const SEARCH_RESULTS = [
  { icon: 'task', name: 'Diseñar el nuevo onboarding', sub: 'Tarea · Proyectos Actuales' },
  { icon: 'doc', name: 'Principios de onboarding', sub: 'Documento · Qbo Modular' },
  { icon: 'list', name: 'Rediseño del onboarding', sub: 'Lista · Qbo Modular' },
  { icon: 'comment', name: 'Hilo de feedback del onboarding', sub: 'Comentario · Sprint 24' },
];

const CREATE_ITEMS = [
  { icon: 'task', name: 'Tarea' },
  { icon: 'doc', name: 'Documento' },
  { icon: 'list', name: 'Lista' },
  { icon: 'folder', name: 'Carpeta' },
  { icon: 'goal', name: 'Objetivo' },
  { icon: 'dashboard', name: 'Panel' },
  { icon: 'calendar', name: 'Recordatorio' },
  { icon: 'whiteboard', name: 'Pizarra' },
  { icon: 'form', name: 'Formulario' },
  { icon: 'chat', name: 'Chat' },
];
