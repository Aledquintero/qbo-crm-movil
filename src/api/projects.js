import { supabase } from '../lib/supabase.js';
import { createNotification } from './notifications.js';

export async function listProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando proyectos: ${error.message}`);
  return data || [];
}

export async function createProject(payload) {
  const { data, error } = await supabase
    .from('projects')
    .insert({
      name: payload.name.trim(),
      contact_id: payload.contact_id,
      stage_id: payload.stage_id,
      priority: payload.priority || 'media',
      address: payload.address?.trim() || null,
      tipo: payload.tipo?.trim() || null,
      surface: payload.surface?.trim() || null,
      melaminas: Array.isArray(payload.melaminas) ? payload.melaminas : [],
      material_cubierta: payload.material_cubierta?.trim() || null,
      scope: payload.scope?.trim() || null,
      fecha_visita: payload.fecha_visita || null,
      fecha_instalacion: payload.fecha_instalacion || null,
    })
    .select()
    .single();
  if (error) throw new Error(`No se pudo crear el proyecto: ${error.message}`);
  return data;
}

export async function updateProject(id, fields) {
  const { data, error } = await supabase
    .from('projects')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar el proyecto: ${error.message}`);
  return data;
}

export async function changeProjectStage(project, newStage) {
  const { data, error } = await supabase
    .from('projects')
    .update({ stage_id: newStage.id })
    .eq('id', project.id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo cambiar de etapa: ${error.message}`);

  try {
    await createNotification({
      project_id: project.id,
      type: 'stage',
      title: `Cambio de etapa: ${project.name}`,
      message: `Movido a "${newStage.name}"`,
    });
  } catch (e) {
    console.warn('No se pudo registrar notificación de cambio de etapa:', e);
  }
  return data;
}

export async function deleteProject(id) {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(`No se pudo eliminar el proyecto: ${error.message}`);
}
