/* Qbo Modular CRM — contenedores de datos REALES (sin mocks).
   Se cargan desde Supabase en supabase.js (loadCoreData). */
const WORKSPACE = { name: 'Qbo Modular', initials: 'Q', color: '#66B98B' };

const ROLE_LABEL = { admin: 'Administrador', ventas: 'Ventas', produccion: 'Producción' };
const DEFAULT_PERMS = {
  admin: { commercial: true, projects_write: true, projects_delete: true, contacts_write: true, contacts_delete: true, stages_edit: true, team_admin: true },
  ventas: { commercial: true, projects_write: true, projects_delete: false, contacts_write: true, contacts_delete: false, stages_edit: false, team_admin: false },
  produccion: { commercial: false, projects_write: false, projects_delete: false, contacts_write: false, contacts_delete: false, stages_edit: false, team_admin: false },
};
const PERM_DEFS = [
  { key: 'commercial', label: 'Comercial y montos ($)', short: 'Comercial $', desc: 'Ver y editar cotizaciones, contratos y valores' },
  { key: 'projects_write', label: 'Crear y editar proyectos', short: 'Proyectos', desc: 'Nuevos proyectos y ficha técnica' },
  { key: 'projects_delete', label: 'Eliminar proyectos', short: 'Borrar proy.', desc: 'Borrar proyectos y sus archivos' },
  { key: 'contacts_write', label: 'Crear y editar contactos', short: 'Contactos', desc: 'Nuevos clientes y edición de datos' },
  { key: 'contacts_delete', label: 'Eliminar contactos', short: 'Borrar cont.', desc: 'Borrar fichas de clientes' },
  { key: 'stages_edit', label: 'Editar etapas', short: 'Etapas', desc: 'Configurar columnas del pipeline' },
  { key: 'team_admin', label: 'Administrar equipo', short: 'Equipo', desc: 'Gestionar usuarios, claves y permisos' },
];
const CONTACT_COLORS = ['#7B68EE', '#00B871', '#0091FF', '#F76808', '#E5484D', '#C99A00'];

let CONTACTS = [];
let PROJECTS = [];
let CONTACT_PROJECTS = {};
let TASKS = [];
let STAGES = [];
let WORKPACKAGES = {};
let TASKS_META = {};
let TEAM = [];
let ALL_TEAM_RAW = [];
let USER_CONFIG = { hiddenIds: [], perms: {} };
let NOTIFICATIONS = [];
let QUOTES_BY_PROJECT = {};
let CONTRACTS_BY_PROJECT = {};
let DESIGNS_BY_PROJECT = {};
let PHOTOS_BY_PROJECT = {};
let MATERIALS_CATALOG = { melaminas: [], cubiertas: [], accesorios: [] };
let FICHAS_BY_PROJECT = {};

const DEFAULT_MATERIALS = {
  melaminas: [
    { id: 'mel_blanco', name: 'Blanco Liso', tier: 'estandar', color: '#F5F5F3', planchaPrice: 32000, photoPath: '', url: null },
    { id: 'mel_blanco_brillo', name: 'Blanco Alto Brillo', tier: 'premium', color: '#FFFFFF', planchaPrice: 89000, photoPath: '', url: null },
    { id: 'mel_arena', name: 'Arena / Cashmere', tier: 'estandar', color: '#D8CFC2', planchaPrice: 44000, photoPath: '', url: null },
    { id: 'mel_gris_nube', name: 'Gris Nube Mate', tier: 'estandar', color: '#C5C7C9', planchaPrice: 42000, photoPath: '', url: null },
    { id: 'mel_roble_natural', name: 'Roble Natural', tier: 'especial', color: '#C29B6E', planchaPrice: 54000, photoPath: '', url: null },
    { id: 'mel_roble_ahumado', name: 'Roble Ahumado', tier: 'especial', color: '#7D634E', planchaPrice: 56000, photoPath: '', url: null },
    { id: 'mel_nogal', name: 'Nogal Terracota', tier: 'especial', color: '#6E4A35', planchaPrice: 58000, photoPath: '', url: null },
    { id: 'mel_fresno', name: 'Fresno Nórdico', tier: 'especial', color: '#D7C4A8', planchaPrice: 54000, photoPath: '', url: null },
    { id: 'mel_grafito', name: 'Grafito Mate', tier: 'especial', color: '#3F4247', planchaPrice: 52000, photoPath: '', url: null },
    { id: 'mel_negro_sm', name: 'Negro Supermate', tier: 'premium', color: '#1C1D20', planchaPrice: 78000, photoPath: '', url: null },
  ],
  cubiertas: [
    { id: 'cub_postformado', name: 'Postformado', tier: 'estandar', color: '#D9D6CE', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_madera', name: 'Madera Maciza / Finger', tier: 'especial', color: '#B48454', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_granito_negro', name: 'Granito Negro San Gabriel', tier: 'especial', color: '#27292C', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_cuarzo_blanco', name: 'Cuarzo Blanco Puro', tier: 'especial', color: '#F4F4F2', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_cuarzo_calacatta', name: 'Cuarzo Calacatta', tier: 'premium', color: '#ECEBE6', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_cuarzo_gris', name: 'Cuarzo Gris Hormigón', tier: 'especial', color: '#9DA0A4', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_silestone', name: 'Silestone', tier: 'premium', color: '#E2DFD9', planchaPrice: 0, photoPath: '', url: null },
    { id: 'cub_dekton', name: 'Dekton / Porcelánico', tier: 'premium', color: '#535458', planchaPrice: 0, photoPath: '', url: null },
  ],
  accesorios: [
    { id: 'lavaplatos', name: 'Lavaplatos', tier: 'estandar', scope: 'cocina', price: 135000, color: '#CBD0D6', photoPath: '', url: 'assets/ficha/lavaplatos.jpg' },
    { id: 'griferia', name: 'Grifería', tier: 'estandar', scope: 'cocina', price: 95000, color: '#2A2B2F', photoPath: '', url: 'assets/ficha/griferia.jpg' },
    { id: 'encimera', name: 'Encimera cocina', tier: 'especial', scope: 'cocina', price: 185000, color: '#1C1D20', photoPath: '', url: null },
    { id: 'especiero', name: 'Especiero extraíble', tier: 'estandar', scope: 'cocina', price: 78000, color: '#C29B6E', photoPath: '', url: 'assets/ficha/especiero.jpg' },
    { id: 'basurero', name: 'Basurero extraíble', tier: 'estandar', scope: 'cocina', price: 89000, color: '#45474D', photoPath: '', url: 'assets/ficha/basurero.jpg' },
    { id: 'esquinero', name: 'Esquinero mágico', tier: 'especial', scope: 'cocina', price: 185000, color: '#D0D3D8', photoPath: '', url: 'assets/ficha/esquinero.jpg' },
    { id: 'cubiertero', name: 'Cubiertero', tier: 'estandar', scope: 'cocina', price: 38000, color: '#C9A882', photoPath: '', url: 'assets/ficha/cubiertero.jpg' },
    { id: 'despensero', name: 'Despensero extraíble', tier: 'especial', scope: 'cocina', price: 245000, color: '#C29B6E', photoPath: '', url: 'assets/ficha/despensero.jpg' },
    { id: 'cajon_closet', name: 'Cajón interior clóset', tier: 'estandar', scope: 'closet', price: 34000, color: '#C9A882', photoPath: '', url: 'assets/ficha/closet.jpg' },
    { id: 'zapatero', name: 'Zapatero extraíble', tier: 'estandar', scope: 'closet', price: 58000, color: '#C29B6E', photoPath: '', url: 'assets/ficha/especiero.jpg' },
    { id: 'barra_closet', name: 'Barra colgador', tier: 'estandar', scope: 'closet', price: 18000, color: '#9DA0A4', photoPath: '', url: 'assets/ficha/griferia.jpg' },
    { id: 'pantalonero', name: 'Pantalonero extraíble', tier: 'especial', scope: 'closet', price: 52000, color: '#45474D', photoPath: '', url: 'assets/ficha/esquinero.jpg' },
  ],
};

const DEFAULT_WORKPACKAGES = {
  lead: [
    { id: 'wp_lead_1', name: 'Contactar cliente y levantar requerimiento', offsetDays: 1, hasTime: false, defaultTime: '', dependsOn: null },
    { id: 'wp_lead_2', name: 'Preparar y enviar cotización inicial', offsetDays: 3, hasTime: false, defaultTime: '', dependsOn: 'wp_lead_1' },
  ],
  visita: [
    { id: 'wp_visita_1', name: 'Agendar visita técnica con cliente', offsetDays: 1, hasTime: true, defaultTime: '10:00', dependsOn: null },
    { id: 'wp_visita_2', name: 'Rectificación de medidas en terreno', offsetDays: 3, hasTime: true, defaultTime: '10:00', dependsOn: 'wp_visita_1' },
    { id: 'wp_visita_3', name: 'Cargar fotos y ficha técnica', offsetDays: 4, hasTime: false, defaultTime: '', dependsOn: 'wp_visita_2' },
  ],
  diseno: [
    { id: 'wp_diseno_1', name: 'Modelar propuesta en SketchUp 3D', offsetDays: 3, hasTime: false, defaultTime: '', dependsOn: null },
    { id: 'wp_diseno_2', name: 'Enviar renders 3D para revisión', offsetDays: 4, hasTime: false, defaultTime: '', dependsOn: 'wp_diseno_1' },
    { id: 'wp_diseno_3', name: 'Cerrar ajustes y aprobación de diseño', offsetDays: 6, hasTime: false, defaultTime: '', dependsOn: 'wp_diseno_2' },
  ],
  aprobado: [
    { id: 'wp_aprobado_1', name: 'Enviar contrato y solicitar firma', offsetDays: 1, hasTime: false, defaultTime: '', dependsOn: null },
    { id: 'wp_aprobado_2', name: 'Confirmar pago de anticipo', offsetDays: 3, hasTime: false, defaultTime: '', dependsOn: 'wp_aprobado_1' },
    { id: 'wp_aprobado_3', name: 'Generar despiece y pedido de materiales', offsetDays: 4, hasTime: false, defaultTime: '', dependsOn: 'wp_aprobado_2' },
  ],
  produccion: [
    { id: 'wp_prod_1', name: 'Verificar recepción de tableros y herrajes', offsetDays: 2, hasTime: false, defaultTime: '', dependsOn: null },
    { id: 'wp_prod_2', name: 'Corte, enchape y mecanizado en taller', offsetDays: 5, hasTime: false, defaultTime: '', dependsOn: 'wp_prod_1' },
    { id: 'wp_prod_3', name: 'Armado y control de calidad', offsetDays: 8, hasTime: false, defaultTime: '', dependsOn: 'wp_prod_2' },
  ],
  instalacion: [
    { id: 'wp_inst_1', name: 'Coordinar fecha y horario de instalación', offsetDays: 1, hasTime: true, defaultTime: '09:30', dependsOn: null },
    { id: 'wp_inst_2', name: 'Despacho e instalación en obra', offsetDays: 3, hasTime: true, defaultTime: '09:30', dependsOn: 'wp_inst_1' },
    { id: 'wp_inst_3', name: 'Terminaciones y fotos finales', offsetDays: 4, hasTime: false, defaultTime: '', dependsOn: 'wp_inst_2' },
  ],
  entregado: [
    { id: 'wp_ent_1', name: 'Confirmar conformidad y saldo final', offsetDays: 2, hasTime: false, defaultTime: '', dependsOn: null },
  ],
};

const STATUSES = [
  { id: 'pendiente', name: 'PENDIENTE', cls: 'status-todo', color: '#87909E' },
  { id: 'completada', name: 'COMPLETADA', cls: 'status-complete', color: '#00B871' },
];

const QUOTE_STATES = [
  { id: 'borrador', label: 'Borrador', cls: 'date' },
  { id: 'enviada', label: 'Enviada', cls: 'progress' },
  { id: 'aprobada', label: 'Aprobada', cls: 'done' },
  { id: 'rechazada', label: 'Rechazada', cls: 'overdue' },
];

const PRIORITIES = ['baja', 'media', 'alta', 'urgente'];
