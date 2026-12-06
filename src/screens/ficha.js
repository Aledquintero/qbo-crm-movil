import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';

export function screenFicha(params) {
  const project = store.projects.find((p) => p.id === params.id);
  if (!project) {
    return `<div class="screen"><div class="topbar"><button class="icon-btn" data-act="back">${icon('chevronLeft')}</button><div class="title-md grow">Ficha técnica</div></div><div class="empty-state">Proyecto no encontrado</div></div>`;
  }
  const contact = store.contacts.find((c) => c.id === project.contact_id);

  return `
    <div class="screen anim-in" data-screen="ficha">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Ficha técnica</div>
        <button class="icon-btn" data-act="print" aria-label="Imprimir ficha">${icon('printer')}</button>
      </div>

      <div class="scroll" style="padding:14px 16px 32px">
        <div class="card" style="margin-bottom:12px">
          <div style="font-weight:700;font-size:16px">${esc(project.name)}</div>
          <div style="font-size:12px;color:var(--text-2);margin-top:2px">Cliente: ${esc(contact ? `${contact.name} ${contact.surname || ''}`.trim() : '—')}</div>
        </div>

        <form id="fichaForm" class="create-form" data-submit="save-ficha" data-id="${esc(project.id)}">
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="ffTipo">Tipo de mobiliario</label>
              <input class="text-input" id="ffTipo" name="tipo" value="${esc(project.tipo || '')}" placeholder="Cocina, Closet, Baño..." />
            </div>
            <div class="form-field">
              <label class="form-label" for="ffSurface">Superficie / Medidas</label>
              <input class="text-input" id="ffSurface" name="surface" value="${esc(project.surface || '')}" placeholder="Ej. 14 m²" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="ffMelaminas">Melaminas (separadas por coma)</label>
            <input class="text-input" id="ffMelaminas" name="melaminas" value="${esc((project.melaminas || []).join(', '))}" placeholder="Roble Kendal, Blanco Polar" />
          </div>
          <div class="form-field">
            <label class="form-label" for="ffCubierta">Material de cubierta</label>
            <input class="text-input" id="ffCubierta" name="material_cubierta" value="${esc(project.material_cubierta || '')}" placeholder="Cuarzo Blanco Norte" />
          </div>
          <div class="form-field">
            <label class="form-label" for="ffAddress">Dirección de obra</label>
            <input class="text-input" id="ffAddress" name="address" value="${esc(project.address || '')}" />
          </div>
          <div class="form-row-2">
            <div class="form-field">
              <label class="form-label" for="ffVisita">Fecha visita técnica</label>
              <input class="text-input" id="ffVisita" name="fecha_visita" type="date" value="${esc(project.fecha_visita || '')}" />
            </div>
            <div class="form-field">
              <label class="form-label" for="ffInstalacion">Fecha instalación</label>
              <input class="text-input" id="ffInstalacion" name="fecha_instalacion" type="date" value="${esc(project.fecha_instalacion || '')}" />
            </div>
          </div>
          <div class="form-field">
            <label class="form-label" for="ffScope">Alcance / Especificaciones</label>
            <textarea class="form-textarea" id="ffScope" name="scope" rows="4" placeholder="Herrajes, zócalos, observaciones técnicas">${esc(project.scope || '')}</textarea>
          </div>
          <button type="submit" class="btn-primary full">Guardar ficha técnica</button>
        </form>
      </div>
    </div>
  `;
}
