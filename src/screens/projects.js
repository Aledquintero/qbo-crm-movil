import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { fmtDateShortCL } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

export function screenProjects() {
  const role = store.session?.role;
  const q = (store.projectsQuery || '').toLowerCase().trim();
  const stageFilter = store.projectsStageFilter || 'all';

  const stageMap = new Map(store.stages.map((s) => [s.id, s]));
  const contactMap = new Map(store.contacts.map((c) => [c.id, c]));

  const filtered = store.projects.filter((p) => {
    if (stageFilter !== 'all' && p.stage_id !== stageFilter) return false;
    if (!q) return true;
    const c = contactMap.get(p.contact_id);
    const hay = `${p.name} ${p.address || ''} ${c?.name || ''} ${c?.surname || ''}`.toLowerCase();
    return hay.includes(q);
  });

  return `
    <div class="screen anim-in" data-screen="projects">
      <div class="topbar">
        <div class="title-lg grow">Proyectos</div>
        ${can(role, 'projects:create')
          ? `<button class="icon-btn" data-act="open-sheet:project-form" aria-label="Nuevo proyecto">${icon('plus')}</button>`
          : ''}
      </div>

      <div style="padding:0 16px 8px">
        <input
          class="text-input"
          id="projectsSearch"
          type="search"
          placeholder="Buscar proyecto o cliente..."
          value="${esc(store.projectsQuery || '')}"
        />
      </div>

      <div class="chip-row">
        <button class="chip ${stageFilter === 'all' ? 'active' : ''}" data-act="proj-stage-filter:all">Todas (${store.projects.length})</button>
        ${store.stages.map((s) => `
          <button class="chip ${stageFilter === s.id ? 'active' : ''}" data-act="proj-stage-filter:${esc(s.id)}">
            <span class="kanban-dot" style="background:${esc(s.color)}"></span>
            ${esc(s.name)}
          </button>
        `).join('')}
      </div>

      <div class="scroll has-dock" style="padding:4px 16px 24px">
        <div style="display:flex;flex-direction:column;gap:10px">
          ${filtered.length ? filtered.map((p) => {
            const st = stageMap.get(p.stage_id);
            const c = contactMap.get(p.contact_id);
            return `
              <button class="card" style="text-align:left;width:100%" data-act="go:project:${esc(p.id)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <strong style="font-size:15px">${esc(p.name)}</strong>
                  <span style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:600;color:${esc(st?.color || 'var(--text-2)')}">
                    <span class="kanban-dot" style="background:${esc(st?.color || '#7B68EE')}"></span>
                    ${esc(st?.name || 'Sin etapa')}
                  </span>
                </div>
                <div style="font-size:12px;color:var(--text-2);margin-top:4px">${esc(c ? `${c.name} ${c.surname || ''}`.trim() : '—')}${p.address ? ` · ${esc(p.address)}` : ''}</div>
                <div style="font-size:11px;color:var(--text-3);margin-top:6px;display:flex;gap:12px">
                  <span>Prioridad: ${esc(p.priority)}</span>
                  ${p.fecha_instalacion ? `<span>Instalación: ${esc(fmtDateShortCL(p.fecha_instalacion))}</span>` : ''}
                </div>
              </button>
            `;
          }).join('') : '<div class="empty-state">No hay proyectos que coincidan</div>'}
        </div>
      </div>
      ${dockHTML('projects')}
    </div>
  `;
}
