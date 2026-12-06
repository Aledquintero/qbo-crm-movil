import { supabase } from '../lib/supabase.js';

export async function listNotifications() {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw new Error(`Error cargando notificaciones: ${error.message}`);
  return data || [];
}

export async function createNotification({ project_id = null, type = 'info', title, message }) {
  const { data, error } = await supabase
    .from('notifications')
    .insert({ project_id, type, title, message, read: false })
    .select()
    .single();
  if (error) throw new Error(`No se pudo crear la notificación: ${error.message}`);
  return data;
}

export async function markNotificationRead(id, read = true) {
  const { data, error } = await supabase
    .from('notifications')
    .update({ read })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar la notificación: ${error.message}`);
  return data;
}
