import { store } from '../state/store.js';
import { esc, sanitizeHTML } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';
import { fmtCLP, fmtDateCL } from '../lib/format.js';
import { dockHTML } from '../components/dock.js';

export function screenProjectDetail(params) {
  const role = store.session?.role;
  const project = store.projects.find((p) => p.id === params.id);
  if (!project) {
    return `
      <div class="screen anim-in" data-screen="project">
        <div class="topbar">
          <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
          <div class="title-md grow">Proyecto</div>
        </div>
        <div class="empty-state">Proyecto no encontrado</div>
      </div>
    `;
  }

  const contact = store.contacts.find((c) => c.id === project.contact_id);
  const canCommercial = can(role, 'commercial:view');
  let activeTab = store.projectTab || 'tecnico';
  if (activeTab === 'comercial' && !canCommercial) {
    activeTab = 'tecnico';
  }

  const photos = store.projectPhotos[project.id] || [];
  const designs = store.projectDesigns[project.id] || [];
  const quotes = canCommercial ? (store.projectQuotes[project.id] || []) : [];
  const contracts = canCommercial ? (store.projectContracts[project.id] || []) : [];

  const approvedQuotes = quotes.filter((q) => q.estado === 'aprobada');
  const sumNeto = approvedQuotes.reduce((acc, q) => acc + Number(q.neto || 0), 0);
  const sumIva = approvedQuotes.reduce((acc, q) => acc + Number(q.iva || 0), 0);
  const sumTotal = approvedQuotes.reduce((acc, q) => acc + Number(q.total || 0), 0);

  let tabContent = '';
  if (activeTab === 'tecnico') {
    tabContent = `
      <div class="list-group" style="margin-bottom:14px">
        <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left" data-act="go:ficha:${esc(project.id)}">
          ${icon('file', 'sm')}
          <div class="grow">
            <div style="font-weight:600">Ficha técnica</div>
            <div style="font-size:12px;color:var(--text-2)">${esc(project.tipo || 'Sin tipo')} · ${esc(project.surface || 'Sin superficie')}</div>
          </div>
          ${icon('chevronRight', 'sm')}
        </button>
        <button class="list-row" style="display:flex;align-items:center;gap:12px;width:100%;text-align:left" data-act="go:design3d:${esc(project.id)}">
          ${icon('box', 'sm')}
          <div class="grow">
            <div style="font-weight:600">Diseños 3D</div>
            <div style="font-size:12px;color:var(--text-2)">${designs.length} archivo(s)</div>
          </div>
          ${icon('chevronRight', 'sm')}
        </button>
      </div>

      <div class="sec-head" style="padding:0 0 8px">
        <span class="sec-title">Fotos terminadas (${photos.length})</span>
        <button class="sec-link" data-act="open-sheet:photo-form:${esc(project.id)}">+ Subir foto</button>
      </div>
      ${photos.length ? `
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
          ${photos.map((ph) => {
            const url = store.signedUrls[ph.storage_path] || '';
            return `
              <div class="card" style="padding:4px;position:relative;overflow:hidden">
                ${url
                  ? `<img src="${esc(url)}" alt="${esc(ph.caption || ph.filename)}" style="width:100%;height:92px;object-fit:cover;border-radius:10px;cursor:pointer" data-act="open-lightbox:${esc(ph.storage_path)}" data-caption="${esc(ph.caption || ph.filename)}" />`
                  : `<div style="height:92px;display:flex;align-items:center;justify-content:center;font-size:11px;color:var(--text-3)">Cargando...</div>`}
                <button class="icon-btn xs" style="position:absolute;top:6px;right:6px;background:rgba(0,0,0,.65);color:#fff;border-radius:99px" data-act="delete-photo:${esc(ph.id)}:${esc(project.id)}" aria-label="Eliminar foto">${icon('trash', 'xs')}</button>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<div class="empty-state">Sin fotos terminadas aún</div>'}
    `;
  } else if (activeTab === 'pizarra') {
    const safeBoard = sanitizeHTML(project.board_html || '');
    tabContent = `
      <div class="card" style="padding:12px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
          <span style="font-size:12px;font-weight:600;color:var(--text-2)">Notas de obra y pizarra</span>
          <div style="display:flex;gap:8px">
            <label class="btn-ghost" style="padding:5px 10px;font-size:12px;cursor:pointer">
              ${icon('image', 'xs')} Imagen
              <input type="file" id="boardImgInput" data-project-id="${esc(project.id)}" accept="image/*" hidden />
            </label>
            <button class="btn-primary" style="padding:5px 12px;font-size:12px" data-act="save-board:${esc(project.id)}">Guardar</button>
          </div>
        </div>
        <div
          id="boardEditor"
          contenteditable="true"
          style="min-height:200px;padding:10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--border);outline:none;font-size:14px;line-height:1.5"
        >${safeBoard}</div>
      </div>
    `;
  } else if (activeTab === 'comercial' && canCommercial) {
    tabContent = `
      <div class="card" style="margin-bottom:14px">
        <div style="font-size:12px;color:var(--text-2);margin-bottom:6px">Resumen cotizaciones aprobadas</div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:3px"><span>Neto</span><span>${fmtCLP(sumNeto)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:6px"><span>IVA (19%)</span><span>${fmtCLP(sumIva)}</span></div>
        <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:700;padding-top:6px;border-top:1px solid var(--border)"><span>Total aprobado</span><span style="color:var(--green)">${fmtCLP(sumTotal)}</span></div>
      </div>

      <div class="sec-head" style="padding:0 0 8px">
        <span class="sec-title">Cotizaciones (${quotes.length})</span>
        ${can(role, 'commercial:edit')
          ? `<button class="sec-link" data-act="open-sheet:quote-form:${esc(project.id)}">+ Nueva cotización</button>`
          : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:16px">
        ${quotes.length ? quotes.map((q) => `
          <div class="card" style="padding:12px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <strong>${esc(q.numero)} · ${esc(q.concepto)}</strong>
                <div style="font-size:12px;color:var(--text-2);margin-top:2px">${esc(fmtDateCL(q.fecha))} · Estado: <strong>${esc(q.estado)}</strong></div>
              </div>
              <strong style="font-size:14px">${fmtCLP(q.total)}</strong>
            </div>
            <div style="font-size:11px;color:var(--text-3);margin-top:4px">Neto ${fmtCLP(q.neto)} + IVA ${fmtCLP(q.iva)}</div>
            <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">
              ${q.storage_path ? `<button class="btn-ghost" style="padding:4px 10px;font-size:12px" data-act="open-signed:${esc(q.storage_path)}">${icon('download', 'xs')} Ver PDF</button>` : ''}
              ${can(role, 'commercial:edit') ? `
                <button class="btn-ghost" style="padding:4px 10px;font-size:12px" data-act="edit-quote:${esc(q.id)}:${esc(project.id)}">Editar</button>
                <button class="btn-ghost" style="padding:4px 10px;font-size:12px;color:var(--red)" data-act="delete-quote:${esc(q.id)}:${esc(project.id)}">Eliminar</button>
              ` : ''}
            </div>
          </div>
        `).join('') : '<div class="empty-state">Sin cotizaciones registradas</div>'}
      </div>

      <div class="sec-head" style="padding:0 0 8px">
        <span class="sec-title">Contratos firmados (${contracts.length})</span>
        ${can(role, 'commercial:edit')
          ? `<button class="sec-link" data-act="open-sheet:contract-form:${esc(project.id)}">+ Subir contrato</button>`
          : ''}
      </div>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${contracts.length ? contracts.map((c) => `
          <div class="card" style="padding:12px;display:flex;align-items:center;gap:10px">
            ${icon('file', 'sm')}
            <div class="grow" style="min-width:0">
              <div style="font-weight:600">${esc(c.title)}</div>
              <div style="font-size:12px;color:var(--text-2)">${esc(c.filename)}${c.signed_date ? ` · ${esc(fmtDateCL(c.signed_date))}` : ''}</div>
            </div>
            <button class="icon-btn sm" data-act="open-signed:${esc(c.storage_path)}" aria-label="Abrir PDF">${icon('download', 'sm')}</button>
            ${can(role, 'commercial:edit') ? `<button class="icon-btn sm" data-act="delete-contract:${esc(c.id)}:${esc(project.id)}" aria-label="Eliminar contrato">${icon('trash', 'sm')}</button>` : ''}
          </div>
        `).join('') : '<div class="empty-state">Sin contratos subidos</div>'}
      </div>
    `;
  }

  return `
    <div class="screen anim-in" data-screen="project">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(project.name)}</div>
        ${can(role, 'projects:edit')
          ? `<button class="icon-btn" data-act="edit-project:${esc(project.id)}" aria-label="Editar proyecto">${icon('edit')}</button>`
          : ''}
        ${can(role, 'projects:delete')
          ? `<button class="icon-btn" data-act="ask-delete-project:${esc(project.id)}" aria-label="Eliminar proyecto">${icon('trash')}</button>`
          : ''}
      </div>

      <div style="padding:0 16px 10px;display:flex;align-items:center;justify-content:space-between;gap:10px">
        ${contact
          ? `<button class="sec-link" data-act="go:contact:${esc(contact.id)}">${esc(`${contact.name} ${contact.surname || ''}`.trim())}</button>`
          : '<span class="muted">—</span>'}
        <select class="kanban-stage-select" data-move-project="${esc(project.id)}" aria-label="Etapa del proyecto">
          ${store.stages.map((s) => `<option value="${esc(s.id)}" ${s.id === project.stage_id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        </select>
      </div>

      <div style="display:flex;gap:8px;padding:0 16px 10px;border-bottom:1px solid var(--border)">
        <button class="chip ${activeTab === 'tecnico' ? 'active' : ''}" data-act="proj-tab:tecnico">Técnico</button>
        <button class="chip ${activeTab === 'pizarra' ? 'active' : ''}" data-act="proj-tab:pizarra">Pizarra</button>
        ${canCommercial ? `<button class="chip ${activeTab === 'comercial' ? 'active' : ''}" data-act="proj-tab:comercial">Comercial</button>` : ''}
      </div>

      <div class="scroll has-dock" style="padding:14px 16px 24px">
        ${tabContent}
      </div>
      ${dockHTML('projects')}
    </div>
  `;
}
