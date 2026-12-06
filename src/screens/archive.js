import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';
import { fmtDateShortCL } from '../lib/format.js';

export function screenArchive() {
  const archived = store.notifications.filter((n) => n.read);

  return `
    <div class="screen anim-in" data-screen="archive">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Notificaciones archivadas</div>
      </div>

      <div class="scroll" style="padding:14px 16px 28px">
        <div style="display:flex;flex-direction:column;gap:8px">
          ${archived.length ? archived.map((n) => `
            <div class="card" style="display:flex;align-items:flex-start;gap:10px;padding:12px">
              <div class="grow">
                <div style="font-weight:600;font-size:13px">${esc(n.title)}</div>
                <div style="font-size:12px;color:var(--text-2);margin-top:2px">${esc(n.message)}</div>
                <div style="font-size:11px;color:var(--text-3);margin-top:4px">${esc(fmtDateShortCL(n.created_at))}</div>
              </div>
              <button class="btn-ghost" style="padding:4px 8px;font-size:11px" data-act="unarchive-notif:${esc(n.id)}">Restaurar</button>
            </div>
          `).join('') : '<div class="empty-state">No hay notificaciones archivadas</div>'}
        </div>
      </div>
    </div>
  `;
}
