import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { dockHTML } from '../components/dock.js';

export function screenSettings() {
  const user = store.session;
  const isAdmin = can(user?.role, 'users:manage');
  const isDark = (store.prefs.theme || 'dark') === 'dark';

  return `
    <div class="screen anim-in" data-screen="settings">
      <div class="topbar">
        <div class="title-lg grow">Ajustes</div>
      </div>

      <div class="scroll has-dock" style="padding:10px 16px 28px">
        <div class="card" style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div class="avatar" style="background:var(--purple-soft);color:var(--purple)">${esc((user?.name || 'U').slice(0, 2).toUpperCase())}</div>
          <div class="grow">
            <div style="font-weight:700">${esc(user?.name || 'Usuario')}</div>
            <div style="font-size:12px;color:var(--text-2)">@${esc(user?.username || '')}</div>
          </div>
          <span class="role-badge">${esc(user?.role || '')}</span>
        </div>

        <div class="list-group" style="margin-bottom:16px">
          <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%" data-act="toggle-theme">
            ${icon(isDark ? 'sun' : 'moon', 'sm')}
            <span class="grow" style="text-align:left">Tema: ${isDark ? 'Oscuro' : 'Claro'}</span>
            <span class="muted" style="font-size:12px">Cambiar</span>
          </button>
          <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%" data-act="toggle-notifs">
            ${icon(store.prefs.notificationsOn ? 'bell' : 'bellOff', 'sm')}
            <span class="grow" style="text-align:left">Notificaciones</span>
            <span class="muted" style="font-size:12px">${store.prefs.notificationsOn ? 'Activadas' : 'Silenciadas'}</span>
          </button>
          <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%" data-act="go:archive">
            ${icon('archive', 'sm')}
            <span class="grow" style="text-align:left">Notificaciones archivadas</span>
            ${icon('chevronRight', 'sm')}
          </button>
          ${can(user?.role, 'stages:manage') ? `
            <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%" data-act="go:stages">
              ${icon('layers', 'sm')}
              <span class="grow" style="text-align:left">Editor de etapas</span>
              ${icon('chevronRight', 'sm')}
            </button>
          ` : ''}
          <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%" data-act="install-pwa">
            ${icon('smartphone', 'sm')}
            <span class="grow" style="text-align:left">Instalar App (PWA)</span>
            ${icon('chevronRight', 'sm')}
          </button>
        </div>

        ${isAdmin ? `
          <div class="sec-head" style="padding:0 0 8px">
            <span class="sec-title">Equipo / Usuarios (${store.team.length})</span>
            <button class="sec-link" data-act="open-sheet:user-form">+ Nuevo usuario</button>
          </div>
          <div class="list-group" style="margin-bottom:16px">
            ${store.team.map((u) => `
              <div class="list-row" style="display:flex;align-items:center;gap:10px">
                <div class="grow" style="min-width:0">
                  <div style="font-weight:600;${!u.active ? 'opacity:.5;text-decoration:line-through' : ''}">${esc(u.name)}</div>
                  <div style="font-size:12px;color:var(--text-2)">@${esc(u.username)} · ${esc(u.role)}</div>
                </div>
                <button class="icon-btn sm" data-act="edit-user:${esc(u.id)}" aria-label="Editar usuario">${icon('edit', 'sm')}</button>
                ${u.id !== user.id ? `
                  <button class="btn-ghost" style="padding:4px 8px;font-size:11px" data-act="toggle-user:${esc(u.id)}:${u.active ? 'false' : 'true'}">
                    ${u.active ? 'Desactivar' : 'Activar'}
                  </button>
                ` : ''}
              </div>
            `).join('')}
          </div>
        ` : ''}

        <button class="btn-ghost full" style="color:var(--red);border-color:var(--red)" data-act="logout">
          ${icon('logout', 'sm')} Cerrar sesión
        </button>
      </div>
      ${dockHTML('settings')}
    </div>
  `;
}
