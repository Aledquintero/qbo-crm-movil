import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { initials } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

export function screenContacts() {
  const role = store.session?.role;
  const q = (store.contactsQuery || '').toLowerCase().trim();

  const filtered = store.contacts.filter((c) => {
    if (!q) return true;
    const hay = `${c.name} ${c.surname || ''} ${c.phone || ''} ${c.rut || ''} ${c.company || ''}`.toLowerCase();
    return hay.includes(q);
  });

  const projCounts = new Map();
  for (const p of store.projects) {
    projCounts.set(p.contact_id, (projCounts.get(p.contact_id) || 0) + 1);
  }

  return `
    <div class="screen anim-in" data-screen="contacts">
      <div class="topbar">
        <div class="title-lg grow">Contactos</div>
        ${can(role, 'contacts:create')
          ? `<button class="icon-btn" data-act="open-sheet:contact-form" aria-label="Nuevo contacto">${icon('plus')}</button>`
          : ''}
      </div>

      <div style="padding:0 16px 10px">
        <input
          class="text-input"
          id="contactsSearch"
          type="search"
          placeholder="Buscar por nombre, RUT, teléfono..."
          value="${esc(store.contactsQuery || '')}"
        />
      </div>

      <div class="scroll has-dock" style="padding:4px 16px 24px">
        <div class="list-group">
          ${filtered.length ? filtered.map((c) => {
            const count = projCounts.get(c.id) || 0;
            return `
              <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left" data-act="go:contact:${esc(c.id)}">
                <div class="avatar" style="background:var(--purple-soft);color:var(--purple)">${esc(initials(c.name, c.surname))}</div>
                <div class="grow" style="min-width:0">
                  <div style="font-weight:600">${esc(`${c.name} ${c.surname || ''}`.trim())}</div>
                  <div style="font-size:12px;color:var(--text-2)">${esc(c.phone)}${c.rut ? ` · ${esc(c.rut)}` : ''}</div>
                </div>
                <span class="role-badge">${count} proy.</span>
              </button>
            `;
          }).join('') : '<div class="empty-state">No hay contactos registrados</div>'}
        </div>
      </div>
      ${dockHTML('contacts')}
    </div>
  `;
}
