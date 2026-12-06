import { supabase } from '../lib/supabase.js';

export async function loginUser(username, password) {
  const { data, error } = await supabase.rpc('login_user', {
    p_username: String(username || '').trim(),
    p_password: String(password || ''),
  });
  if (error) throw new Error(`Error al iniciar sesión: ${error.message}`);
  if (!data || !data.length) return null;
  return data[0];
}

export async function listTeamMembers() {
  const { data, error } = await supabase.rpc('list_team_members');
  if (error) throw new Error(`No se pudo cargar el equipo: ${error.message}`);
  return data || [];
}

export async function upsertUser(adminId, { id = null, username, password = '', name, role, active = true }) {
  const { data, error } = await supabase.rpc('admin_upsert_user', {
    p_admin_id: adminId,
    p_id: id,
    p_username: username || null,
    p_password: password || null,
    p_name: name || null,
    p_role: role || 'ventas',
    p_active: active,
  });
  if (error) throw new Error(error.message);
  return data?.[0] || null;
}

export async function toggleUserActive(adminId, userId, active) {
  const { data, error } = await supabase.rpc('admin_toggle_user', {
    p_admin_id: adminId,
    p_user_id: userId,
    p_active: active,
  });
  if (error) throw new Error(error.message);
  return data;
}
