import { supabase } from '../lib/supabase.js';

export async function listStages() {
  const { data, error } = await supabase
    .from('stages')
    .select('*')
    .order('position', { ascending: true });
  if (error) throw new Error(`Error cargando etapas: ${error.message}`);
  return data || [];
}

export async function createStage({ name, color, position }) {
  const slugBase = String(name || 'etapa')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'etapa';
  const id = `${slugBase}_${Date.now().toString(36).slice(-4)}`;
  const { data, error } = await supabase
    .from('stages')
    .insert({ id, name: name.trim(), color: color || '#7B68EE', position })
    .select()
    .single();
  if (error) throw new Error(`No se pudo crear la etapa: ${error.message}`);
  return data;
}

export async function updateStage(id, fields) {
  const { data, error } = await supabase
    .from('stages')
    .update(fields)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar la etapa: ${error.message}`);
  return data;
}

export async function reorderStages(stages) {
  const results = await Promise.all(
    stages.map((s, idx) =>
      supabase.from('stages').update({ position: idx + 1 }).eq('id', s.id)
    )
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw new Error(`No se pudo reordenar etapas: ${failed.error.message}`);
}

export async function deleteStage(id) {
  const { count, error: cntErr } = await supabase
    .from('projects')
    .select('id', { count: 'exact', head: true })
    .eq('stage_id', id);
  if (cntErr) throw new Error(cntErr.message);
  if ((count || 0) > 0) {
    throw new Error(`Hay ${count} proyecto(s) en esta etapa. Muévelos antes de eliminarla.`);
  }
  const { error } = await supabase.from('stages').delete().eq('id', id);
  if (error) throw new Error(`No se pudo eliminar la etapa: ${error.message}`);
}
