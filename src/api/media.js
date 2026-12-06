import {
  supabase,
  uploadProjectFile,
  removeStorageFile,
  compressImage,
} from '../lib/supabase.js';

export async function listDesigns(projectId) {
  const { data, error } = await supabase
    .from('designs')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando diseños 3D: ${error.message}`);
  return data || [];
}

export async function uploadDesign(projectId, title, file) {
  const fileMeta = await uploadProjectFile(projectId, 'designs', file, {
    maxBytes: 10 * 1024 * 1024,
    allowedExt: ['skp', 'pdf', 'png', 'jpg', 'jpeg', 'webp', 'dwg', 'dxf', 'glb', 'gltf', 'obj', 'zip'],
  });
  const { data, error } = await supabase
    .from('designs')
    .insert({
      project_id: projectId,
      title: title?.trim() || file.name,
      filename: fileMeta.filename,
      storage_path: fileMeta.storage_path,
    })
    .select()
    .single();
  if (error) {
    await removeStorageFile(fileMeta.storage_path).catch(() => {});
    throw new Error(`No se pudo registrar el diseño 3D: ${error.message}`);
  }
  return data;
}

export async function deleteDesign(design) {
  const { error } = await supabase.from('designs').delete().eq('id', design.id);
  if (error) throw new Error(`No se pudo eliminar el diseño: ${error.message}`);
  if (design.storage_path) {
    await removeStorageFile(design.storage_path).catch(() => {});
  }
}

export async function listPhotos(projectId) {
  const { data, error } = await supabase
    .from('project_photos')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando fotos: ${error.message}`);
  return data || [];
}

export async function uploadPhoto(projectId, caption, file) {
  const compressed = await compressImage(file, 1600, 0.82);
  const fileMeta = await uploadProjectFile(projectId, 'photos', compressed, {
    maxBytes: 5 * 1024 * 1024,
    allowedExt: ['jpg', 'jpeg', 'png', 'webp'],
  });
  const { data, error } = await supabase
    .from('project_photos')
    .insert({
      project_id: projectId,
      caption: caption?.trim() || null,
      filename: fileMeta.filename,
      storage_path: fileMeta.storage_path,
    })
    .select()
    .single();
  if (error) {
    await removeStorageFile(fileMeta.storage_path).catch(() => {});
    throw new Error(`No se pudo guardar la foto: ${error.message}`);
  }
  return data;
}

export async function deletePhoto(photo) {
  const { error } = await supabase.from('project_photos').delete().eq('id', photo.id);
  if (error) throw new Error(`No se pudo eliminar la foto: ${error.message}`);
  if (photo.storage_path) {
    await removeStorageFile(photo.storage_path).catch(() => {});
  }
}

export async function uploadBoardImage(projectId, file) {
  const compressed = await compressImage(file, 1600, 0.82);
  return uploadProjectFile(projectId, 'board', compressed, {
    maxBytes: 5 * 1024 * 1024,
    allowedExt: ['jpg', 'jpeg', 'png', 'webp'],
  });
}
