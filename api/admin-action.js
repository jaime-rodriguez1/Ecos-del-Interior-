import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { configurarCORS, verificarTokenAdmin } from './_auth.js';

const ADMIN_SYSTEM_EMAIL = (process.env.ADMIN_EMAIL || 'admin@ecosdelinterior.vercel.app').trim().toLowerCase();
const FALLBACK_ADMIN_UUID = '00000000-0000-0000-0000-000000000001';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function asegurarPerfilAdmin(adminDb, userId, email) {
  if (!userId || !UUID_RE.test(userId)) return;
  const intentosPerfil = [
    { id: userId, email, display_name: 'Administrador', receive_monthly_summary: false },
    { id: userId, email, display_name: 'Administrador' },
    { id: userId, email },
    { id: userId }
  ];
  for (const perfil of intentosPerfil) {
    try {
      const { error } = await adminDb.from('profiles').upsert(perfil, { onConflict: 'id' });
      if (!error) return;
    } catch {}
  }
}

async function buscarUsuarioAdminEnAuth(adminDb) {
  let primerUsuarioId = null;
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await adminDb.auth.admin.listUsers({ page, perPage: 100 });
    if (error) break;
    const users = data?.users || [];
    if (!users.length) break;
    if (!primerUsuarioId) {
      const valid = users.find(u => u?.id && UUID_RE.test(u.id));
      if (valid) primerUsuarioId = valid.id;
    }
    const adminUser = users.find(u =>
      u?.id && UUID_RE.test(u.id) && (
        String(u.email || '').trim().toLowerCase() === ADMIN_SYSTEM_EMAIL ||
        u.app_metadata?.role === 'admin' ||
        u.user_metadata?.is_admin === true
      )
    );
    if (adminUser) {
      return { adminUserId: adminUser.id, adminEmail: adminUser.email || ADMIN_SYSTEM_EMAIL, primerUsuarioId };
    }
    if (users.length < 100) break;
  }
  return { adminUserId: null, adminEmail: ADMIN_SYSTEM_EMAIL, primerUsuarioId };
}

async function obtenerCandidatosAuthorIdAdmin(adminDb) {
  const candidatos = [];
  const agregar = id => {
    if (id && UUID_RE.test(id) && !candidatos.includes(id)) candidatos.push(id);
  };

  // 1. Priorizar ADMIN_USER_ID si fue definido explícitamente en variables de entorno
  const envAdminId = String(process.env.ADMIN_USER_ID || '').trim();
  if (UUID_RE.test(envAdminId)) {
    agregar(envAdminId);
  }

  // 2. Buscar cuenta dedicada del administrador en profiles (rápido)
  try {
    const { data: adminProfile } = await adminDb
      .from('profiles')
      .select('id')
      .eq('email', ADMIN_SYSTEM_EMAIL)
      .limit(1)
      .maybeSingle();
    if (adminProfile?.id && UUID_RE.test(adminProfile.id)) {
      agregar(adminProfile.id);
    }
  } catch {}

  // 3. Buscar o provisionar la cuenta interna de Administrador en Supabase Auth
  let primerUsuarioAuthId = null;
  if (candidatos.length === 0) {
    try {
      const { adminUserId, adminEmail, primerUsuarioId } = await buscarUsuarioAdminEnAuth(adminDb);
      primerUsuarioAuthId = primerUsuarioId;
      if (adminUserId) {
        await asegurarPerfilAdmin(adminDb, adminUserId, adminEmail);
        agregar(adminUserId);
      } else {
        const { data: created, error: createErr } = await adminDb.auth.admin.createUser({
          email: ADMIN_SYSTEM_EMAIL,
          password: 'Aa1!' + crypto.randomBytes(28).toString('hex'),
          email_confirm: true,
          user_metadata: {
            display_name: 'Administrador',
            receive_monthly_summary: false,
            is_admin: true
          },
          app_metadata: { role: 'admin' }
        });
        if (!createErr && created?.user?.id && UUID_RE.test(created.user.id)) {
          await asegurarPerfilAdmin(adminDb, created.user.id, ADMIN_SYSTEM_EMAIL);
          agregar(created.user.id);
        }
      }
    } catch {}
  }

  // 4. UUID determinista de administrador (válido si author_id no tiene FK)
  agregar(FALLBACK_ADMIN_UUID);

  // 5. Respaldo final si createUser falló y author_id tiene FK hacia auth.users/profiles
  if (primerUsuarioAuthId) {
    agregar(primerUsuarioAuthId);
  } else if (candidatos.length === 1) {
    try {
      const { data: anyProfile } = await adminDb
        .from('profiles')
        .select('id')
        .limit(1)
        .maybeSingle();
      if (anyProfile?.id) agregar(anyProfile.id);
    } catch {}
  }

  return candidatos;
}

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

      case 'rename_author': {
        const from = String(payload?.from || '').trim();
        const to = String(payload?.to || '').trim();
        if (!from || !to) {
          return response.status(400).json({ error: 'Faltan nombres de autor' });
        }
        const { error } = await adminDb
          .from('posts')
          .update({ author_name: to })
          .ilike('author_name', from);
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
        const title = String(payload?.title || '').trim();
        const content = String(payload?.content || '').trim();
        const priority = String(payload?.priority || 'normal').trim();
        if (!title || !content) {
          return response.status(400).json({ error: 'Título y mensaje son obligatorios' });
        }

        const uuid = crypto.randomUUID();
        const candidatosAuthorId = await obtenerCandidatosAuthorIdAdmin(adminDb);
        const construirIntentos = authorId => {
          const base = authorId ? { author_id: authorId } : {};
          const filas = [
            { ...base, title, content, priority, active: true },
            { ...base, id: uuid, title, content, priority, active: true }
          ];
          if (priority !== 'normal') {
            filas.push(
              { ...base, title, content, priority: 'normal', active: true },
              { ...base, id: uuid, title, content, priority: 'normal', active: true }
            );
          }
          filas.push(
            { ...base, title, content, active: true },
            { ...base, id: uuid, title, content, active: true },
            { ...base, title, content },
            { ...base, id: uuid, title, content },
            { ...base, title, message: content, active: true },
            { ...base, id: uuid, title, message: content, active: true }
          );
          return filas;
        };

        let primerError = null;
        let soloSinAuthorId = false;
        for (const authorId of [...candidatosAuthorId, null]) {
          if (soloSinAuthorId && authorId !== null) continue;
          let saltarCandidato = false;
          for (const fila of construirIntentos(authorId)) {
            const { data, error } = await adminDb.from('announcements').insert(fila).select().maybeSingle();
            if (!error) {
              return response.status(200).json({ ok: true, announcement: data || fila });
            }
            if (!primerError) primerError = error;
            const msg = String(error.message || '').toLowerCase();
            if (error.code === '23503' || msg.includes('foreign key')) {
              saltarCandidato = true;
              break;
            }
            if (authorId !== null && msg.includes('author_id') && (msg.includes('column') || msg.includes('schema cache'))) {
              soloSinAuthorId = true;
              saltarCandidato = true;
              break;
            }
            const esErrorEsquema =
              msg.includes('column') ||
              msg.includes('schema cache') ||
              msg.includes('not-null') ||
              msg.includes('null value') ||
              msg.includes('check constraint') ||
              msg.includes('invalid input syntax');
            if (!esErrorEsquema) throw error;
          }
          if (!saltarCandidato) break;
        }

        throw primerError || new Error('No se pudo publicar el anuncio');
      }

      case 'delete_announcement': {
        if (!payload?.id) {
          return response.status(400).json({ error: 'ID de anuncio requerido' });
        }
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
