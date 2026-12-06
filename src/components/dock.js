import { store } from '../state/store.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';

export function dockHTML(active = 'home') {
  const role = store.session?.role;
  const items = [
    { id: 'home', label: 'Inicio', ic: 'home' },
    { id: 'projects', label: 'Proyectos', ic: 'projects' },
    { id: 'kanban', label: 'Kanban', ic: 'kanban' },
    { id: 'contacts', label: 'Contactos', ic: 'contacts' },
    { id: 'settings', label: 'Ajustes', ic: 'settings' },
  ];

  const canContact = can(role, 'contacts:create');
  const canProject = can(role, 'projects:create');
  const canTask = can(role, 'tasks:manage');

  const speedMenu = store.speedDial
    ? `<div class="speed-backdrop" data-act="toggle-speed"></div>
       <div class="speed-menu" role="menu" aria-label="Crear nuevo">
         ${canContact ? `<button class="speed-item" data-act="open-sheet:contact-form">${icon('contacts', 'sm')}<span>Nuevo Contacto</span></button>` : ''}
         ${canProject ? `<button class="speed-item" data-act="open-sheet:project-form">${icon('projects', 'sm')}<span>Nuevo Proyecto</span></button>` : ''}
         ${canTask ? `<button class="speed-item" data-act="open-sheet:task-form">${icon('checkCircle', 'sm')}<span>Nueva Tarea</span></button>` : ''}
       </div>`
    : '';

  return `
    ${speedMenu}
    <div class="dock-wrap">
      <nav class="dock" aria-label="Navegación principal">
        ${items
          .map(
            (it) => `<button class="dock-btn ${active === it.id ? 'active' : ''}" data-act="tab:${it.id}" aria-label="${it.label}">
              ${icon(it.ic)}
              <span>${it.label}</span>
            </button>`
          )
          .join('')}
      </nav>
      <button class="fab ${store.speedDial ? 'open' : ''}" data-act="toggle-speed" aria-label="Crear nuevo">
        ${icon('plus')}
      </button>
    </div>
  `;
}
