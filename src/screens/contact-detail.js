import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { initials, telLinkCL, waLinkCL } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

export function screenContactDetail(params) {
  const role = store.session?.role;
  const contact = store.contacts.find((c) => c.id === params.id);
  if (!contact) {
    return `
      <div class="screen anim-in" data-screen="contact">
        <div class="topbar">
          <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
          <div class="title-md grow">Contacto</div>
        </div>
        <div class="empty-state">Contacto no encontrado</div>
      </div>
    `;
  }

  const projects = store.projects.filter((p) => p.contact_id === contact.id);
  const stageMap = new Map(store.stages.map((s) => [s.id, s]));

  return `
    <div class="screen anim-in" data-screen="contact">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Detalle de contacto</div>
        ${can(role, 'contacts:edit')
          ? `<button class="icon-btn" data-act="edit-contact:${esc(contact.id)}" aria-label="Editar contacto">${icon('edit')}</button>`
          : ''}
        ${can(role, 'contacts:delete')
          ? `<button class="icon-btn" data-act="ask-delete-contact:${esc(contact.id)}" aria-label="Eliminar contacto">${icon('trash')}</button>`
          : ''}
      </div>

      <div class="scroll has-dock" style="padding:12px 16px 24px">
        <div class="card" style="text-align:center;padding:20px 16px;margin-bottom:14px">
          <div class="avatar lg" style="margin:0 auto 10px;background:var(--purple-soft);color:var(--purple)">${esc(initials(contact.name, contact.surname))}</div>
          <div class="title-lg">${esc(`${contact.name} ${contact.surname || ''}`.trim())}</div>
          ${contact.company ? `<div style="font-size:13px;color:var(--text-2);margin-top:2px">${esc(contact.company)}</div>` : ''}
          ${contact.rut ? `<div style="font-size:12px;color:var(--text-3);margin-top:4px">RUT: ${esc(contact.rut)}</div>` : ''}

          <div style="display:flex;justify-content:center;gap:10px;margin-top:14px">
            <a class="btn-ghost" href="${esc(telLinkCL(contact.phone))}">${icon('phone', 'sm')} Llamar</a>
            <a class="btn-ghost" href="${esc(waLinkCL(contact.phone))}" target="_blank" rel="noopener">${icon('whatsapp', 'sm')} WhatsApp</a>
            <button class="btn-ghost" data-act="copy:${esc(contact.phone)}">${icon('copy', 'sm')} Copiar</button>
          </div>
        </div>

        <div class="list-group" style="margin-bottom:16px">
          <div class="list-row"><span class="muted">Teléfono</span><span class="grow" style="text-align:right">${esc(contact.phone)}</span></div>
          ${contact.email ? `<div class="list-row"><span class="muted">Email</span><span class="grow" style="text-align:right">${esc(contact.email)}</span></div>` : ''}
          ${contact.address ? `<div class="list-row"><span class="muted">Dirección</span><span class="grow" style="text-align:right">${esc(contact.address)}${contact.city ? `, ${esc(contact.city)}` : ''}</span></div>` : ''}
          ${contact.notes ? `<div class="list-row" style="flex-direction:column;align-items:flex-start;gap:4px"><span class="muted">Notas</span><span>${esc(contact.notes)}</span></div>` : ''}
        </div>

        <div class="sec-head" style="padding:0 0 8px">
          <span class="sec-title">Proyectos (${projects.length})</span>
          ${can(role, 'projects:create')
            ? `<button class="sec-link" data-act="new-project-for:${esc(contact.id)}">+ Nuevo proyecto</button>`
            : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${projects.length ? projects.map((p) => {
            const st = stageMap.get(p.stage_id);
            return `
              <button class="card" style="text-align:left;width:100%" data-act="go:project:${esc(p.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <strong>${esc(p.name)}</strong>
                  <span style="font-size:11px;color:${esc(st?.color || 'var(--text-2)')};font-weight:600">${esc(st?.name || 'Etapa')}</span>
                </div>
                ${p.address ? `<div style="font-size:12px;color:var(--text-2);margin-top:3px">${esc(p.address)}</div>` : ''}
              </button>
            `;
          }).join('') : '<div class="empty-state">Este contacto no tiene proyectos aún</div>'}
        </div>
      </div>
      ${dockHTML('contacts')}
    </div>
  `;
}
