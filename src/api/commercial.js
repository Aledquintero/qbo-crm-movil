import { supabase, uploadProjectFile, removeStorageFile } from '../lib/supabase.js';

export async function listQuotes(projectId) {
  const { data, error } = await supabase
    .from('quotes')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando cotizaciones: ${error.message}`);
  return data || [];
}

export async function createQuote(projectId, payload, pdfFile = null) {
  let fileMeta = { filename: null, storage_path: null };
  if (pdfFile) {
    fileMeta = await uploadProjectFile(projectId, 'quotes', pdfFile, {
      maxBytes: 10 * 1024 * 1024,
      allowedExt: ['pdf'],
    });
  }
  const { data, error } = await supabase
    .from('quotes')
    .insert({
      project_id: projectId,
      numero: payload.numero.trim(),
      concepto: payload.concepto.trim(),
      fecha: payload.fecha || new Date().toISOString().slice(0, 10),
      neto: Math.max(0, Math.round(Number(payload.neto) || 0)),
      estado: payload.estado || 'borrador',
      filename: fileMeta.filename,
      storage_path: fileMeta.storage_path,
    })
    .select()
    .single();
  if (error) {
    if (fileMeta.storage_path) {
      await removeStorageFile(fileMeta.storage_path).catch(() => {});
    }
    throw new Error(`No se pudo guardar la cotización: ${error.message}`);
  }
  return data;
}

export async function updateQuote(id, projectId, payload, pdfFile = null) {
  const updates = {
    numero: payload.numero.trim(),
    concepto: payload.concepto.trim(),
    fecha: payload.fecha,
    neto: Math.max(0, Math.round(Number(payload.neto) || 0)),
    estado: payload.estado,
  };
  if (pdfFile) {
    const fileMeta = await uploadProjectFile(projectId, 'quotes', pdfFile, {
      maxBytes: 10 * 1024 * 1024,
      allowedExt: ['pdf'],
    });
    updates.filename = fileMeta.filename;
    updates.storage_path = fileMeta.storage_path;
  }
  const { data, error } = await supabase
    .from('quotes')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`No se pudo actualizar la cotización: ${error.message}`);
  return data;
}

export async function deleteQuote(quote) {
  const { error } = await supabase.from('quotes').delete().eq('id', quote.id);
  if (error) throw new Error(`No se pudo eliminar la cotización: ${error.message}`);
  if (quote.storage_path) {
    await removeStorageFile(quote.storage_path).catch(() => {});
  }
}

export async function listContracts(projectId) {
  const { data, error } = await supabase
    .from('contracts')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Error cargando contratos: ${error.message}`);
  return data || [];
}

export async function createContract(projectId, payload, pdfFile) {
  const fileMeta = await uploadProjectFile(projectId, 'contracts', pdfFile, {
    maxBytes: 10 * 1024 * 1024,
    allowedExt: ['pdf'],
  });
  const { data, error } = await supabase
    .from('contracts')
    .insert({
      project_id: projectId,
      title: payload.title.trim(),
      filename: fileMeta.filename,
      storage_path: fileMeta.storage_path,
      signed_date: payload.signed_date || null,
    })
    .select()
    .single();
  if (error) {
    await removeStorageFile(fileMeta.storage_path).catch(() => {});
    throw new Error(`No se pudo guardar el contrato: ${error.message}`);
  }
  return data;
}

export async function deleteContract(contract) {
  const { error } = await supabase.from('contracts').delete().eq('id', contract.id);
  if (error) throw new Error(`No se pudo eliminar el contrato: ${error.message}`);
  if (contract.storage_path) {
    await removeStorageFile(contract.storage_path).catch(() => {});
  }
}
