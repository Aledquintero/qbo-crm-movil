import { supabase } from '../lib/supabase.js';

export async function listContacts() {
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando contactos: ${error.message}`);
  return data || [];
}

export async function createContact(payload) {
  const { data, error } = await supabase
    .from('contacts')
    .insert({
      name: payload.name.trim(),
      surname: payload.surname?.trim() || null,
      rut: payload.rut?.trim() || null,
      phone: payload.phone.trim(),
      email: payload.email?.trim() || null,
      company: payload.company?.trim() || null,
      address: payload.address?.trim() || null,
      city: payload.city?.trim() || null,
      notes: payload.notes?.trim() || null,
    })
    .select()
    .single();
  if (error) throw new Error(`No se pudo crear el contacto: ${error.message}`);
  return data;
}

export async function updateContact(id, payload) {
  const { data, error } = await supabase
    .from('contacts')
    .update({
      name: payload.name.trim(),
      surname: payload.surname?.trim() || null,
      rut: payload.rut?.trim() || null,
      phone: payload.phone.trim(),
      email: payload.email?.trim() || null,
      company: payload.company?.trim() || null,
      address: payload.address?.trim() || null,
      city: payload.city?.trim() || null,
      notes: payload.notes?.trim() || null,
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar el contacto: ${error.message}`);
  return data;
}

export async function deleteContact(id) {
  const { error } = await supabase.from('contacts').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      throw new Error('No se puede eliminar: este contacto tiene proyectos asociados.');
    }
    throw new Error(`No se pudo eliminar el contacto: ${error.message}`);
  }
}
