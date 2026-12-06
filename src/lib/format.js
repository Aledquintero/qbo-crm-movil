const clpFormatter = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
});

export function fmtCLP(amount) {
  const n = Number(amount) || 0;
  return clpFormatter.format(Math.round(n));
}

export function calcIVA19(neto) {
  const n = Math.max(0, Math.round(Number(neto) || 0));
  const iva = Math.round(n * 0.19);
  return { neto: n, iva, total: n + iva };
}

export function fmtRUT(raw) {
  const clean = String(raw || '').replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 2) return clean;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  return `${body.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
}

export function isValidRUT(raw) {
  if (!raw || !String(raw).trim()) return true; // opcional si está vacío
  const clean = String(raw).replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 7 || clean.length > 9) return false;
  const body = clean.slice(0, -1);
  const dv = clean.slice(-1);
  let sum = 0;
  let mul = 2;
  for (let i = body.length - 1; i >= 0; i--) {
    sum += Number(body[i]) * mul;
    mul = mul === 7 ? 2 : mul + 1;
  }
  const rem = 11 - (sum % 11);
  const expected = rem === 11 ? '0' : rem === 10 ? 'K' : String(rem);
  return dv === expected;
}

export function normalizePhoneCL(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('56') && digits.length >= 11) return `+${digits}`;
  if (digits.length === 9 && digits.startsWith('9')) return `+56${digits}`;
  if (digits.length === 8) return `+569${digits}`;
  return `+${digits}`;
}

export function telLinkCL(raw) {
  const norm = normalizePhoneCL(raw);
  return norm ? `tel:${norm}` : '#';
}

export function waLinkCL(raw) {
  const norm = normalizePhoneCL(raw).replace(/\D/g, '');
  return norm ? `https://wa.me/${norm}` : '#';
}

export function fmtDateCL(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateShortCL(iso) {
  if (!iso) return '—';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

export function initials(name, surname = '') {
  const parts = `${name || ''} ${surname || ''}`.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'QB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
