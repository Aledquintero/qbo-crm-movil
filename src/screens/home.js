import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';
import { fmtDateShortCL } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

function countdownLabel(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  if (diff <= 0) return 'Vencida';
  const hrs = Math.floor(diff / 3600000);
  const days = Math.floor(hrs / 24);
  if (days >= 1) return `${days}d ${hrs % 24}h`;
  const mins = Math.floor((diff % 3600000) / 60000);
  return `${hrs}h ${mins}m`;
}

export function screenHome() {
  const unread = store.notifications.filter((n) => !n.read);
  const nextTask = store.tasks
    .filter((t) => t.status !== 'completada' && t.due_date)
    .sort((a, b) => new Date(a.due_date) - new Date(b.due_date))[0];

  const filter = store.homeTaskFilter || 'pendiente';
  const visibleTasks = store.tasks
    .filter((t) => (filter === 'completada' ? t.status === 'completada' : t.status !== 'completada'))
    .slice(0, 6);

  const totalStages = Math.max(1, store.stages.length);
  const stageMap = new Map(store.stages.map((s, idx) => [s.id, { ...s, idx: idx + 1 }]));
  const contactMap = new Map(store.contacts.map((c) => [c.id, c]));

  const activeProjects = store.projects.slice(0, 5);

  return `
    <div class="screen anim-in" data-screen="home">
      <div class="topbar">
        <div class="title-lg grow">Inicio</div>
        <button class="icon-btn" data-act="go:archive" aria-label="Notificaciones archivadas">
          ${icon('bell')}
        </button>
      </div>
      <div class="scroll has-dock">
        ${nextTask ? `
          <div class="card" style="margin:0 16px 12px;display:flex;align-items:center;gap:12px;cursor:pointer" data-act="go:task:${esc(nextTask.id)}">
            <div class="ic-wrap" style="color:var(--purple)">${icon('clock')}</div>
            <div class="grow" style="min-width:0">
              <div style="font-size:12px;color:var(--text-2)">Próximo vencimiento</div>
              <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(nextTask.name)}</div>
            </div>
            <span class="role-badge">${esc(countdownLabel(nextTask.due_date))}</span>
          </div>
        ` : ''}

        <div class="sec-head">
          <span class="sec-title">Notificaciones (${unread.length})</span>
          <button class="sec-link" data-act="go:archive">Archivadas</button>
        </div>
        ${unread.length ? `
          <div class="notif-carousel" style="display:flex;gap:10px;overflow-x:auto;padding:0 16px 12px;scrollbar-width:none">
            ${unread.slice(0, 10).map((n) => `
              <div class="card notif-card" data-notif-id="${esc(n.id)}" style="flex:0 0 260px;padding:12px;display:flex;flex-direction:column;gap:6px">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <strong style="font-size:13px">${esc(n.title)}</strong>
                  <button class="icon-btn xs" data-act="archive-notif:${esc(n.id)}" aria-label="Archivar notificación">${icon('check', 'xs')}</button>
                </div>
                <div style="font-size:12px;color:var(--text-2)">${esc(n.message)}</div>
                <div style="font-size:11px;color:var(--text-3)">${esc(fmtDateShortCL(n.created_at))}</div>
              </div>
            `).join('')}
          </div>
        ` : '<div class="empty-state" style="padding:10px 16px">Sin notificaciones nuevas</div>'}

        <div class="sec-head">
          <span class="sec-title">Próximas tareas</span>
          <div style="display:flex;gap:6px">
            <button class="chip ${filter === 'pendiente' ? 'active' : ''}" data-act="home-task-filter:pendiente">Pendientes</button>
            <button class="chip ${filter === 'completada' ? 'active' : ''}" data-act="home-task-filter:completada">Completadas</button>
          </div>
        </div>
        <div class="list-group" style="margin:0 16px 14px">
          ${visibleTasks.length ? visibleTasks.map((t) => {
            const proj = store.projects.find((p) => p.id === t.project_id);
            const done = t.status === 'completada';
            return `
              <div class="list-row" style="display:flex;align-items:center;gap:10px">
                <button class="icon-btn sm" data-act="toggle-task:${esc(t.id)}" aria-label="Cambiar estado de tarea">
                  ${icon(done ? 'checkCircle' : 'circle', 'sm')}
                </button>
                <div class="grow" style="min-width:0;cursor:pointer" data-act="go:task:${esc(t.id)}">
                  <div style="font-weight:500;${done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(t.name)}</div>
                  <div style="font-size:12px;color:var(--text-2)">${esc(proj?.name || 'General')}${t.due_date ? ` · ${esc(fmtDateShortCL(t.due_date))}` : ''}</div>
                </div>
              </div>
            `;
          }).join('') : '<div class="empty-state">No hay tareas en esta vista</div>'}
        </div>

        <div class="sec-head">
          <span class="sec-title">Proyectos en curso</span>
          <button class="sec-link" data-act="tab:projects">Ver todos</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;padding:0 16px 20px">
          ${activeProjects.length ? activeProjects.map((p) => {
            const st = stageMap.get(p.stage_id);
            const pct = st ? Math.round((st.idx / totalStages) * 100) : 0;
            const c = contactMap.get(p.contact_id);
            return `
              <button class="card" style="text-align:left;width:100%" data-act="go:project:${esc(p.id)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                  <strong style="font-size:14px">${esc(p.name)}</strong>
                  <span style="font-size:11px;color:${esc(st?.color || 'var(--text-2)')};font-weight:600">${esc(st?.name || 'Etapa')}</span>
                </div>
                <div style="font-size:12px;color:var(--text-2);margin:3px 0 8px">${esc(c ? `${c.name} ${c.surname || ''}`.trim() : 'Sin cliente')}</div>
                <div style="height:5px;background:var(--surface-2);border-radius:99px;overflow:hidden">
                  <div style="height:100%;width:${pct}%;background:${esc(st?.color || 'var(--purple)')};border-radius:99px"></div>
                </div>
              </button>
            `;
          }).join('') : '<div class="empty-state">Aún no hay proyectos creados</div>'}
        </div>
      </div>
      ${dockHTML('home')}
    </div>
  `;
}
