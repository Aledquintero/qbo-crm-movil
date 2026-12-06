import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';
import { fmtDateCL } from '../lib/format.js';

export function screenDesign3d(params) {
  const project = store.projects.find((p) => p.id === params.id);
  const designs = store.projectDesigns[params.id] || [];

  return `
    <div class="screen anim-in" data-screen="design3d">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Diseños 3D</div>
        <button class="icon-btn" data-act="open-sheet:design-form:${esc(params.id)}" aria-label="Subir diseño 3D">${icon('upload')}</button>
      </div>

      <div class="scroll" style="padding:14px 16px 28px">
        ${project ? `<div class="muted" style="font-size:12px;margin-bottom:10px">Proyecto: <strong>${esc(project.name)}</strong></div>` : ''}
        <div style="display:flex;flex-direction:column;gap:8px">
          ${designs.length ? designs.map((d) => `
            <div class="card" style="display:flex;align-items:center;gap:10px;padding:12px">
              ${icon('box', 'sm')}
              <div class="grow" style="min-width:0">
                <div style="font-weight:600">${esc(d.title || d.filename)}</div>
                <div style="font-size:12px;color:var(--text-2)">${esc(d.filename)} · ${esc(fmtDateCL(d.created_at))}</div>
              </div>
              <button class="icon-btn sm" data-act="open-signed:${esc(d.storage_path)}" aria-label="Descargar">${icon('download', 'sm')}</button>
              <button class="icon-btn sm" data-act="delete-design:${esc(d.id)}:${esc(params.id)}" aria-label="Eliminar diseño">${icon('trash', 'sm')}</button>
            </div>
          `).join('') : '<div class="empty-state">No hay archivos 3D subidos. Usa el botón superior para subir uno.</div>'}
        </div>
      </div>
    </div>
  `;
}
