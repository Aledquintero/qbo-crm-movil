import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { can } from '../lib/permissions.js';
import { icon } from '../lib/icons.js';

export function screenStages() {
  if (!can(store.session?.role, 'stages:manage')) {
    return `<div class="screen"><div class="topbar"><button class="icon-btn" data-act="back">${icon('chevronLeft')}</button><div class="title-md grow">Etapas</div></div><div class="empty-state">Solo administradores pueden editar etapas.</div></div>`;
  }

  return `
    <div class="screen anim-in" data-screen="stages">
      <div class="topbar">
        <button class="icon-btn" data-act="back" aria-label="Volver">${icon('chevronLeft')}</button>
        <div class="title-md grow">Editor de etapas</div>
      </div>

      <div class="scroll" style="padding:14px 16px 28px">
        <div class="stage-list">
          ${store.stages.map((s, i) => `
            <div class="stage-row">
              <label class="stage-color" style="--sc:${esc(s.color)}" aria-label="Color de ${esc(s.name)}">
                <input type="color" class="stage-color-input" data-stage-color="${esc(s.id)}" value="${esc(s.color)}" />
              </label>
              <input class="stage-name-input" data-stage-name="${esc(s.id)}" value="${esc(s.name)}" aria-label="Nombre de etapa" />
              <button class="icon-btn sm" data-act="stage-up:${esc(s.id)}" ${i === 0 ? 'disabled' : ''} aria-label="Subir">${icon('chevronUp', 'sm')}</button>
              <button class="icon-btn sm" data-act="stage-down:${esc(s.id)}" ${i === store.stages.length - 1 ? 'disabled' : ''} aria-label="Bajar">${icon('chevronDown', 'sm')}</button>
              <button class="icon-btn sm" data-act="stage-delete:${esc(s.id)}" aria-label="Eliminar">${icon('trash', 'sm')}</button>
            </div>
          `).join('')}
        </div>

        <form class="stage-add" data-submit="add-stage">
          <label class="stage-color" style="--sc:#FFA500" aria-label="Color nueva etapa">
            <input type="color" class="stage-color-input" id="newStageColor" name="color" value="#FFA500" />
          </label>
          <input class="text-input stage-new-input" id="newStageName" name="name" required placeholder="Nombre de la nueva etapa" />
          <button type="submit" class="btn-primary stage-add-btn">Añadir</button>
        </form>
      </div>
    </div>
  `;
}
