import { store } from '../state/store.js';
import { esc } from '../lib/sanitize.js';
import { icon } from '../lib/icons.js';

export function lightboxHTML() {
  if (!store.lightbox) return '';
  const { url, caption } = store.lightbox;
  return `
    <div class="lightbox show" data-act="close-lightbox" role="dialog" aria-modal="true" aria-label="Visor de imagen">
      <button class="icon-btn lightbox-close" data-act="close-lightbox" aria-label="Cerrar">${icon('close')}</button>
      <img src="${esc(url)}" alt="${esc(caption || 'Foto del proyecto')}" />
      ${caption ? `<div class="lightbox-cap">${esc(caption)}</div>` : ''}
    </div>
  `;
}
