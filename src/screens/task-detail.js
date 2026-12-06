import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';
import { fmtDateCL } from '../lib/format.js';

export function screenTaskDetail(params) {
  const task = store.tasks.find((t) => t.id === params.id);
  if (!task) {
    return `<div class="screen"><div class="topbar"><button class="icon-btn" data-act="back">${icon('chevronLeft')}</button><div class="title-md grow">Tarea</div></div><div class="empty-state">Tarea no encontrada</div></div>`;
  }

  const project = store.projects.find((p) => p.id === task.project_id);
  const assignee = store.team.find((u) => u.id === task.assignee_id);

  return `
    <div class="screen anim-in" data-screen="task">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Detalle de tarea</div>
        <button class="icon-btn" data-act="edit-task:${esc(task.id)}" aria-label="Editar tarea">${icon('edit')}</button>
        <button class="icon-btn" data-act="ask-delete-task:${esc(task.id)}" aria-label="Eliminar tarea">${icon('trash')}</button>
      </div>

      <div class="scroll" style="padding:14px 16px 28px">
        <div class="card" style="margin-bottom:14px">
          <div style="display:flex;align-items:flex-start;gap:10px">
            <button class="icon-btn sm" data-act="toggle-task:${esc(task.id)}" aria-label="Cambiar estado">
              ${icon(task.status === 'completada' ? 'checkCircle' : 'circle')}
            </button>
            <div class="grow">
              <div style="font-size:17px;font-weight:700">${esc(task.name)}</div>
              <div style="font-size:12px;color:var(--text-2);margin-top:4px">Estado: <strong>${esc(task.status)}</strong> · Prioridad: <strong>${esc(task.priority)}</strong></div>
            </div>
          </div>
        </div>

        <div class="list-group" style="margin-bottom:14px">
          <div class="list-row"><span class="muted">Proyecto</span><span class="grow" style="text-align:right">${esc(project?.name || 'General')}</span></div>
          <div class="list-row"><span class="muted">Responsable</span><span class="grow" style="text-align:right">${esc(assignee?.name || 'Sin asignar')}</span></div>
          <div class="list-row"><span class="muted">Fecha límite</span><span class="grow" style="text-align:right">${esc(task.due_date ? fmtDateCL(task.due_date) : 'Sin fecha')}</span></div>
        </div>

        <div class="card">
          <div style="font-size:12px;font-weight:600;color:var(--text-2);margin-bottom:6px">Descripción</div>
          <div style="font-size:14px;white-space:pre-wrap">${esc(task.description || 'Sin descripción')}</div>
        </div>
      </div>
    </div>
  `;
}
