let timer = null;

export function toast(message, type = 'info') {
  const host = document.getElementById('device') || document.body;
  let el = document.getElementById('qbo-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'qbo-toast';
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    host.appendChild(el);
  }
  el.textContent = String(message || '');
  el.className = `toast show ${type === 'err' ? 'err' : type === 'ok' ? 'ok' : ''}`;
  clearTimeout(timer);
  timer = setTimeout(() => {
    el.classList.remove('show');
  }, type === 'err' ? 4200 : 2600);
}
