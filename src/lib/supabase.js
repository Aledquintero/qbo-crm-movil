import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env');
}

export const supabase = createClient(url || '', anonKey || '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

export const STORAGE_BUCKET = 'project-files';

export function sanitizeFilename(name) {
  return String(name || 'archivo')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80) || 'archivo';
}

export async function compressImage(file, maxDim = 1600, quality = 0.82) {
  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo comprimir la imagen'))),
      'image/jpeg',
      quality
    );
  });
  const base = sanitizeFilename(file.name.replace(/\.[^.]+$/, ''));
  return new File([blob], `${base}.jpg`, { type: 'image/jpeg' });
}

export async function uploadProjectFile(projectId, folder, file, { maxBytes = 10 * 1024 * 1024, allowedExt = null } = {}) {
  if (!file) throw new Error('Selecciona un archivo');
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (allowedExt && !allowedExt.includes(ext)) {
    throw new Error(`Formato no permitido (.${ext}). Permitidos: ${allowedExt.join(', ')}`);
  }
  if (file.size > maxBytes) {
    const mb = (maxBytes / (1024 * 1024)).toFixed(0);
    throw new Error(`El archivo supera el límite de ${mb} MB`);
  }

  const safeName = sanitizeFilename(file.name);
  const path = `${projectId}/${folder}/${crypto.randomUUID()}_${safeName}`;
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type || undefined });

  if (error) throw new Error(`Error al subir archivo: ${error.message}`);
  return { storage_path: path, filename: file.name };
}

export async function getSignedUrl(storagePath, expiresIn = 3600) {
  if (!storagePath) return null;
  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .createSignedUrl(storagePath, expiresIn);
  if (error) throw new Error(`No se pudo obtener enlace firmado: ${error.message}`);
  return data.signedUrl;
}

export async function removeStorageFile(storagePath) {
  if (!storagePath) return;
  const { error } = await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
  if (error) throw new Error(`No se pudo eliminar el archivo: ${error.message}`);
}
