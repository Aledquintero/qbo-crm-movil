import { supabase } from '../lib/supabase.js';

export async function listTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('due_date', { ascending: true, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando tareas: ${error.message}`);
  return data || [];
}

export async function createTask(payload) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      project_id: payload.project_id || null,
      assignee_id: payload.assignee_id || null,
      name: payload.name.trim(),
      description: payload.description?.trim() || '',
      status: payload.status || 'pendiente',
      priority: payload.priority || 'media',
      due_date: payload.due_date || null,
    })
    .select()
    .single();
  if (error) throw new Error(`No se pudo crear la tarea: ${error.message}`);
  return data;
}

export async function updateTask(id, fields) {
  const { data, error } = await supabase
    .from('tasks')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar la tarea: ${error.message}`);
  return data;
}

export async function deleteTask(id) {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw new Error(`No se pudo eliminar la tarea: ${error.message}`);
}
