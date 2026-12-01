import { createClient } from '@supabase/supabase-js';
import { configurarCORS, verificarTokenAdmin } from './_auth.js';

export default async function handler(request, response) {
  configurarCORS(request, response);
  if (request.method === 'OPTIONS') return response.status(200).end();
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Método no permitido' });
  }

  if (!verificarTokenAdmin(request.headers.authorization)) {
    return response.status(401).json({ error: 'Sesión de administrador inválida o expirada' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return response.status(500).json({ error: 'Faltan credenciales de Supabase en servidor' });
  }

  const adminDb = createClient(supabaseUrl, serviceKey);
  const { action, payload } = request.body || {};

  try {
    switch (action) {
      case 'upsert_post': {
        const { error } = await adminDb.from('posts').upsert({
          id: payload.id,
          author_name: payload.author_name || 'Administrador',
          tag: payload.tag,
          title: payload.title,
          content: payload.content,
          cover: payload.cover,
          updated_at: new Date().toISOString()
        });
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'delete_post': {
        const { error } = await adminDb.from('posts').delete().eq('id', payload.id);
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'delete_comment': {
        const { error } = await adminDb.from('comments').delete().eq('id', payload.id);
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'create_aforismo': {
        const { error } = await adminDb.from('aforismos').insert({
          text: payload.text,
          source_post_id: payload.source_post_id || null,
          source_title: payload.source_title || 'Ecos del Interior'
        });
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'delete_aforismo': {
        const { error } = await adminDb.from('aforismos').delete().eq('id', payload.id);
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'create_announcement': {
        const { error } = await adminDb.from('announcements').insert({
          title: payload.title,
          content: payload.content,
          priority: payload.priority || 'normal',
          active: true
        });
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      case 'delete_announcement': {
        const { error } = await adminDb.from('announcements').delete().eq('id', payload.id);
        if (error) throw error;
        return response.status(200).json({ ok: true });
      }

      default:
        return response.status(400).json({ error: 'Acción no soportada' });
    }
  } catch (err) {
    return response.status(500).json({ error: err.message || 'Error interno' });
  }
}
