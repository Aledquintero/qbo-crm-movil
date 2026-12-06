import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { calcIVA19, fmtCLP } from '../lib/format.js';
import { icon } from '../lib/icons.js';

export function sheetHTML() {
  if (!store.sheet) return '';
  const { type, data = {} } = store.sheet;
  let title = '';
  let body = '';

  if (type === 'contact-form') {
    const isEdit = Boolean(data.id);
    title = isEdit ? 'Editar contacto' : 'Nuevo contacto';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-contact" data-id="${esc(data.id || '')}">
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="cfName">Nombre *</label>
            <input class="text-input" id="cfName" name="name" required value="${esc(data.name || '')}" placeholder="Ej. Camila" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cfSurname">Apellido</label>
            <input class="text-input" id="cfSurname" name="surname" value="${esc(data.surname || '')}" placeholder="Ej. Rojas" />
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="cfPhone">Teléfono (+56) *</label>
            <input class="text-input" id="cfPhone" name="phone" required value="${esc(data.phone || '')}" placeholder="+56912345678" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cfRut">RUT</label>
            <input class="text-input" id="cfRut" name="rut" value="${esc(data.rut || '')}" placeholder="12.345.678-9" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-label" for="cfEmail">Email</label>
          <input class="text-input" id="cfEmail" name="email" type="email" value="${esc(data.email || '')}" placeholder="cliente@correo.cl" />
        </div>
        <div class="form-field">
          <label class="form-label" for="cfCompany">Empresa</label>
          <input class="text-input" id="cfCompany" name="company" value="${esc(data.company || '')}" placeholder="Opcional" />
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="cfAddress">Dirección</label>
            <input class="text-input" id="cfAddress" name="address" value="${esc(data.address || '')}" placeholder="Av. Providencia 1234" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cfCity">Comuna / Ciudad</label>
            <input class="text-input" id="cfCity" name="city" value="${esc(data.city || '')}" placeholder="Santiago" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-label" for="cfNotes">Notas</label>
          <textarea class="form-textarea" id="cfNotes" name="notes" rows="2" placeholder="Observaciones del cliente">${esc(data.notes || '')}</textarea>
        </div>
        <button type="submit" class="btn-primary full">${isEdit ? 'Guardar cambios' : 'Crear contacto'}</button>
      </form>
    `;
  } else if (type === 'project-form') {
    const isEdit = Boolean(data.id);
    title = isEdit ? 'Editar proyecto' : 'Nuevo proyecto';
    const selectedContact = data.contact_id || store.contacts[0]?.id || '';
    const selectedStage = data.stage_id || store.stages[0]?.id || '';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-project" data-id="${esc(data.id || '')}">
        <div class="form-field">
          <label class="form-label" for="pfName">Nombre del proyecto *</label>
          <input class="text-input" id="pfName" name="name" required value="${esc(data.name || '')}" placeholder="Ej. Cocina Integral Las Condes" />
        </div>
        <div class="form-field">
          <label class="form-label" for="pfContact">Cliente *</label>
          <select class="form-select" id="pfContact" name="contact_id" required>
            ${store.contacts.length
              ? store.contacts.map((c) => `<option value="${esc(c.id)}" ${c.id === selectedContact ? 'selected' : ''}>${esc(c.name)} ${esc(c.surname || '')}</option>`).join('')
              : '<option value="">Primero crea un contacto</option>'}
          </select>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="pfStage">Etapa *</label>
            <select class="form-select" id="pfStage" name="stage_id" required>
              ${store.stages.map((s) => `<option value="${esc(s.id)}" ${s.id === selectedStage ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="pfPriority">Prioridad</label>
            <select class="form-select" id="pfPriority" name="priority">
              ${['baja', 'media', 'alta', 'urgente'].map((p) => `<option value="${p}" ${(data.priority || 'media') === p ? 'selected' : ''}>${p.charAt(0).toUpperCase() + p.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-field">
          <label class="form-label" for="pfAddress">Dirección de obra</label>
          <input class="text-input" id="pfAddress" name="address" value="${esc(data.address || '')}" placeholder="Calle, número, comuna" />
        </div>
        <button type="submit" class="btn-primary full" ${!store.contacts.length ? 'disabled' : ''}>${isEdit ? 'Guardar proyecto' : 'Crear proyecto'}</button>
      </form>
    `;
  } else if (type === 'task-form') {
    const isEdit = Boolean(data.id);
    title = isEdit ? 'Editar tarea' : 'Nueva tarea';
    const dueVal = data.due_date ? String(data.due_date).slice(0, 16) : '';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-task" data-id="${esc(data.id || '')}">
        <div class="form-field">
          <label class="form-label" for="tfName">Nombre de la tarea *</label>
          <input class="text-input" id="tfName" name="name" required value="${esc(data.name || '')}" placeholder="Ej. Rectificar medidas en obra" />
        </div>
        <div class="form-field">
          <label class="form-label" for="tfProject">Proyecto asociado</label>
          <select class="form-select" id="tfProject" name="project_id">
            <option value="">Sin proyecto específico</option>
            ${store.projects.map((p) => `<option value="${esc(p.id)}" ${p.id === data.project_id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="tfAssignee">Responsable</label>
            <select class="form-select" id="tfAssignee" name="assignee_id">
              <option value="">Sin asignar</option>
              ${store.team.filter((u) => u.active).map((u) => `<option value="${esc(u.id)}" ${u.id === data.assignee_id ? 'selected' : ''}>${esc(u.name)} (${esc(u.role)})</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="tfPriority">Prioridad</label>
            <select class="form-select" id="tfPriority" name="priority">
              ${['baja', 'media', 'alta', 'urgente'].map((p) => `<option value="${p}" ${(data.priority || 'media') === p ? 'selected' : ''}>${p.charAt(0).toUpperCase() + p.slice(1)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="tfStatus">Estado</label>
            <select class="form-select" id="tfStatus" name="status">
              <option value="pendiente" ${(data.status || 'pendiente') === 'pendiente' ? 'selected' : ''}>Pendiente</option>
              <option value="en_curso" ${data.status === 'en_curso' ? 'selected' : ''}>En curso</option>
              <option value="completada" ${data.status === 'completada' ? 'selected' : ''}>Completada</option>
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="tfDue">Fecha límite</label>
            <input class="text-input" id="tfDue" name="due_date" type="datetime-local" value="${esc(dueVal)}" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-label" for="tfDesc">Descripción</label>
          <textarea class="form-textarea" id="tfDesc" name="description" rows="2" placeholder="Detalles de la tarea">${esc(data.description || '')}</textarea>
        </div>
        <button type="submit" class="btn-primary full">${isEdit ? 'Guardar cambios' : 'Crear tarea'}</button>
      </form>
    `;
  } else if (type === 'quote-form') {
    const isEdit = Boolean(data.id);
    title = isEdit ? 'Editar cotización' : 'Nueva cotización';
    const preview = calcIVA19(data.neto || 0);
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-quote" data-id="${esc(data.id || '')}" data-project-id="${esc(data.project_id)}">
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="qfNumero">Número *</label>
            <input class="text-input" id="qfNumero" name="numero" required value="${esc(data.numero || '')}" placeholder="COT-001" />
          </div>
          <div class="form-field">
            <label class="form-label" for="qfFecha">Fecha *</label>
            <input class="text-input" id="qfFecha" name="fecha" type="date" required value="${esc(data.fecha || new Date().toISOString().slice(0, 10))}" />
          </div>
        </div>
        <div class="form-field">
          <label class="form-label" for="qfConcepto">Concepto *</label>
          <input class="text-input" id="qfConcepto" name="concepto" required value="${esc(data.concepto || '')}" placeholder="Ej. Muebles cocina melamina roble" />
        </div>
        <div class="form-row-2">
          <div class="form-field">
            <label class="form-label" for="qfNeto">Monto Neto (CLP) *</label>
            <input class="text-input" id="qfNeto" name="neto" type="number" min="0" step="1" required value="${esc(data.neto ?? '')}" placeholder="1000000" />
          </div>
          <div class="form-field">
            <label class="form-label" for="qfEstado">Estado</label>
            <select class="form-select" id="qfEstado" name="estado">
              <option value="borrador" ${(data.estado || 'borrador') === 'borrador' ? 'selected' : ''}>Borrador</option>
              <option value="enviada" ${data.estado === 'enviada' ? 'selected' : ''}>Enviada</option>
              <option value="aprobada" ${data.estado === 'aprobada' ? 'selected' : ''}>Aprobada</option>
              <option value="rechazada" ${data.estado === 'rechazada' ? 'selected' : ''}>Rechazada</option>
            </select>
          </div>
        </div>
        <div id="qfPreview" class="muted" style="font-size:12px;margin-bottom:10px">
          IVA 19%: <strong>${fmtCLP(preview.iva)}</strong> · Total: <strong>${fmtCLP(preview.total)}</strong>
        </div>
        <div class="form-field">
          <label class="form-label" for="qfFile">PDF externo de cotización (máx. 10 MB)</label>
          <input class="text-input" id="qfFile" name="file" type="file" accept="application/pdf,.pdf" />
          ${data.filename ? `<div class="muted" style="font-size:11px;margin-top:4px">Actual: ${esc(data.filename)}</div>` : ''}
        </div>
        <button type="submit" class="btn-primary full">${isEdit ? 'Guardar cotización' : 'Guardar cotización'}</button>
      </form>
    `;
  } else if (type === 'contract-form') {
    title = 'Subir contrato PDF firmado';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-contract" data-project-id="${esc(data.project_id)}">
        <div class="form-field">
          <label class="form-label" for="ctfTitle">Título del contrato *</label>
          <input class="text-input" id="ctfTitle" name="title" required placeholder="Ej. Contrato Cocina Las Condes" />
        </div>
        <div class="form-field">
          <label class="form-label" for="ctfDate">Fecha de firma</label>
          <input class="text-input" id="ctfDate" name="signed_date" type="date" value="${new Date().toISOString().slice(0, 10)}" />
        </div>
        <div class="form-field">
          <label class="form-label" for="ctfFile">Archivo PDF firmado *</label>
          <input class="text-input" id="ctfFile" name="file" type="file" accept="application/pdf,.pdf" required />
        </div>
        <button type="submit" class="btn-primary full">Subir contrato</button>
      </form>
    `;
  } else if (type === 'design-form') {
    title = 'Subir diseño 3D';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-design" data-project-id="${esc(data.project_id)}">
        <div class="form-field">
          <label class="form-label" for="dfTitle">Título / versión</label>
          <input class="text-input" id="dfTitle" name="title" placeholder="Ej. Render Cocina v2" />
        </div>
        <div class="form-field">
          <label class="form-label" for="dfFile">Archivo (.skp, .pdf, .png, .jpg, .glb, .dwg...) *</label>
          <input class="text-input" id="dfFile" name="file" type="file" required />
        </div>
        <button type="submit" class="btn-primary full">Subir diseño 3D</button>
      </form>
    `;
  } else if (type === 'photo-form') {
    title = 'Subir foto terminada';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-photo" data-project-id="${esc(data.project_id)}">
        <div class="form-field">
          <label class="form-label" for="phCaption">Descripción (opcional)</label>
          <input class="text-input" id="phCaption" name="caption" placeholder="Ej. Isla instalada vista frontal" />
        </div>
        <div class="form-field">
          <label class="form-label" for="phFile">Imagen *</label>
          <input class="text-input" id="phFile" name="file" type="file" accept="image/*" required />
        </div>
        <button type="submit" class="btn-primary full">Comprimir y subir foto</button>
      </form>
    `;
  } else if (type === 'user-form') {
    const isEdit = Boolean(data.id);
    title = isEdit ? 'Editar usuario' : 'Nuevo usuario del equipo';
    body = `
      <form id="sheetForm" class="create-form" data-submit="save-user" data-id="${esc(data.id || '')}">
        <div class="form-field">
          <label class="form-label" for="ufName">Nombre completo *</label>
          <input class="text-input" id="ufName" name="name" required value="${esc(data.name || '')}" placeholder="Ej. Matías Soto" />
        </div>
        <div class="form-field">
          <label class="form-label" for="ufUsername">Usuario *</label>
          <input class="text-input" id="ufUsername" name="username" required value="${esc(data.username || '')}" placeholder="Ej. matias" />
        </div>
        <div class="form-field">
          <label class="form-label" for="ufPassword">${isEdit ? 'Nueva contraseña (dejar vacío para mantener)' : 'Contraseña *'}</label>
          <input class="text-input" id="ufPassword" name="password" type="password" ${isEdit ? '' : 'required'} placeholder="••••••••" />
        </div>
        <div class="form-field">
          <label class="form-label" for="ufRole">Rol *</label>
          <select class="form-select" id="ufRole" name="role" required>
            <option value="ventas" ${(data.role || 'ventas') === 'ventas' ? 'selected' : ''}>Ventas</option>
            <option value="produccion" ${data.role === 'produccion' ? 'selected' : ''}>Producción</option>
            <option value="admin" ${data.role === 'admin' ? 'selected' : ''}>Admin</option>
          </select>
        </div>
        <button type="submit" class="btn-primary full">${isEdit ? 'Guardar usuario' : 'Crear usuario'}</button>
      </form>
    `;
  } else if (type === 'confirm-delete') {
    title = data.title || 'Confirmar eliminación';
    body = `
      <div class="create-form">
        <p style="margin:0 0 16px;color:var(--text-2);font-size:14px">${esc(data.message || '¿Estás seguro? Esta acción no se puede deshacer.')}</p>
        <div class="form-row-2">
          <button type="button" class="btn-ghost" data-act="close-sheet">Cancelar</button>
          <button type="button" class="btn-primary" style="background:var(--red)" data-act="confirm-delete-ok">Eliminar</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="sheet-backdrop show" data-act="close-sheet"></div>
    <div class="sheet show" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-handle"></div>
      <div class="sheet-head">
        <div class="title-md grow">${esc(title)}</div>
        <button class="icon-btn sm" data-act="close-sheet" aria-label="Cerrar">${icon('close', 'sm')}</button>
      </div>
      <div class="sheet-body">${body}</div>
    </div>
  `;
}
