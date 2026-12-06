import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { fmtDateShortCL } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

export function screenKanban() {
  const role = store.session?.role;
  const contactMap = new Map(store.contacts.map((c) => [c.id, c]));

  const cols = store.stages.map((s) => ({
    ...s,
    items: store.projects.filter((p) => p.stage_id === s.id),
  }));

  return `
    <div class="screen anim-in" data-screen="kanban">
      <div class="topbar">
        <div class="title-lg grow">Kanban</div>
        ${can(role, 'stages:manage')
          ? `<button class="icon-btn" data-act="go:stages" aria-label="Editar etapas">${icon('edit')}</button>`
          : ''}
      </div>

      <div class="kanban-board" role="region" aria-label="Tablero Kanban de proyectos">
        ${cols.map((col) => `
          <section class="kanban-col" data-stage-id="${esc(col.id)}" aria-label="${esc(col.name)}: ${col.items.length} proyectos">
            <div class="kanban-head">
              <span class="kanban-dot" style="background:${esc(col.color)}" aria-hidden="true"></span>
              <span class="kanban-name">${esc(col.name)}</span>
              <span class="kanban-count">${col.items.length}</span>
            </div>
            ${col.items.length ? col.items.map((p) => {
              const c = contactMap.get(p.contact_id);
              const clientName = c ? `${c.name} ${c.surname || ''}`.trim() : '—';
              return `
                <div class="kanban-card" draggable="true" data-project-id="${esc(p.id)}">
                  <div style="cursor:pointer" data-act="go:project:${esc(p.id)}">
                    <span class="kanban-title">${esc(p.name)}</span>
                    <span class="kanban-sub">${esc(clientName)}</span>
                  </div>
                  <div class="kanban-meta">
                    <span style="display:inline-flex;align-items:center;gap:4px">
                      ${icon('calendar', 'xs')}
                      ${esc(p.fecha_instalacion ? fmtDateShortCL(p.fecha_instalacion) : 'Sin fecha')}
                    </span>
                    <select class="kanban-stage-select" data-move-project="${esc(p.id)}" aria-label="Mover ${esc(p.name)} de etapa">
                      ${store.stages.map((s) => `<option value="${esc(s.id)}" ${s.id === p.stage_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
                    </select>
                  </div>
                </div>
              `;
            }).join('') : '<div class="kanban-empty">Sin proyectos</div>'}
          </section>
        `).join('')}
      </div>
      ${dockHTML('kanban')}
    </div>
  `;
}
