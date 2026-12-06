import DOMPurify from 'dompurify';

const ESC_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(val) {
  return String(val ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

export function sanitizeHTML(dirty) {
  return DOMPurify.sanitize(String(dirty || ''), {
    ALLOWED_TAGS: [
      'b', 'strong', 'i', 'em', 'u', 's', 'p', 'br',
      'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'blockquote',
      'code', 'pre', 'img', 'div', 'span',
    ],
    ALLOWED_ATTR: ['src', 'alt', 'data-storage-path', 'class'],
  });
}
