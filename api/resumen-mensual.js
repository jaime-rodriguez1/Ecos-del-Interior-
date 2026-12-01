 import { createClient } from '@supabase/supabase-js';
import { configurarCORS, verificarTokenAdmin, escaparHtml } from './_auth.js';

export default async function handler(request, response) {
  configurarCORS(request, response);
  if (request.method === 'OPTIONS') return response.status(200).end();
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Método no permitido' });
  }

  const { accion, datos } = request.body || {};

  if (accion === 'generar') {
    if (!datos) return response.status(400).json({ error: 'Faltan datos' });
    return response.status(200).json({ html: generarHTMLResumen(datos) });
  }

  if (accion === 'enviar') {
    if (!verificarTokenAdmin(request.headers.authorization)) {
      return response.status(401).json({ error: 'No autorizado para enviar correos' });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!apiKey || !supabaseUrl || !serviceKey) {
      return response.status(500).json({ error: 'Faltan variables de entorno en Vercel' });
    }
    if (!datos) return response.status(400).json({ error: 'Faltan datos' });

    const adminDb = createClient(supabaseUrl, serviceKey);
    const { data: perfiles, error: dbErr } = await adminDb
      .from('profiles')
      .select('email')
      .eq('receive_monthly_summary', true)
      .not('email', 'is', null);

    if (dbErr) {
      return response.status(500).json({ error: 'Error consultando suscriptores' });
    }

    const destinatarios = (perfiles || []).map(p => p.email).filter(Boolean);
    if (destinatarios.length === 0) {
      return response.status(400).json({ error: 'No hay suscriptores activos' });
    }

    const html = generarHTMLResumen(datos);
    const resultados = [];

    for (const email of destinatarios.slice(0, 50)) {
      try {
        const r = await fetch('[https://api.resend.com/emails](https://api.resend.com/emails)', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            from: 'Ecos del Interior <onboarding@resend.dev>',
            to: [email],
            subject: '✦ Ecos del Interior — Resumen del mes',
            html
          })
        });
        if (r.ok) {
          resultados.push({ email, ok: true });
        } else {
          const err = await r.text();
          resultados.push({ email, ok: false, error: err.slice(0, 200) });
        }
      } catch (e) {
        resultados.push({ email, ok: false, error: e.message });
      }
      await new Promise(r => setTimeout(r, 200));
    }

    return response.status(200).json({ enviados: resultados });
  }

  return response.status(400).json({ error: 'Acción no soportada' });
}

function generarHTMLResumen(datos) {
  const { mes, anio, ecosDestacados, totalEcos, totalComentarios, autoresActivos, debates, aforismoTop } = datos;

  let ecosHtml = '';
  (ecosDestacados || []).forEach((e, i) => {
    ecosHtml += `
      <div style="background:#17171c;border:1px solid #2a2a33;border-radius:12px;padding:16px 18px;margin-bottom:12px;">
        <div style="color:#c9a227;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:6px;">#${i + 1} · ${escaparHtml(e.tag)}</div>
        <div style="color:#e8e6e1;font-family:Georgia,serif;font-size:18px;margin-bottom:8px;">${escaparHtml(e.title)}</div>
        <div style="color:#9a968e;font-size:14px;line-height:1.6;">${escaparHtml((e.content || '').slice(0, 180))}…</div>
        <div style="color:#6b6760;font-size:12px;margin-top:8px;">— ${escaparHtml(e.author || 'Anónimo')} · 👁 ${Number(e.views) || 0} · ❤ ${Number(e.likes) || 0} · 💬 ${(e.comments || []).length}</div>
      </div>`;
  });

  let debatesHtml = '';
  if (debates && debates.length) {
    debatesHtml = '<h2 style="color:#c9a227;font-family:Georgia,serif;font-size:22px;margin:28px 0 12px;">🔥 Debates del mes</h2>';
    debates.forEach(d => {
      debatesHtml += `<div style="background:#1e1e25;border-left:3px solid #c9a227;padding:12px 16px;border-radius:6px;margin-bottom:10px;color:#e8e6e1;"><strong style="color:#c9a227;">${escaparHtml(d.tema)}</strong><br><span style="color:#9a968e;font-size:14px;">${escaparHtml(d.resumen || '')}</span></div>`;
    });
  }

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0a0a0c;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:32px 24px;">
  <div style="text-align:center;margin-bottom:32px;">
    <div style="display:inline-block;width:64px;height:64px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#e0b84a,#c9a22755%,#6b5410);line-height:64px;font-size:28px;color:#0a0a0c;">◉</div>
    <h1 style="color:#e8e6e1;font-family:Georgia,serif;font-size:28px;font-weight:400;margin:16px 0 8px;">Ecos <em style="color:#c9a227;">del</em> Interior</h1>
    <div style="color:#6b6760;font-size:14px;font-style:italic;">Resumen de ${escaparHtml(mes)} ${escaparHtml(anio)}</div>
  </div>

  <div style="background:#17171c;border:1px solid #2a2a33;border-radius:12px;padding:20px;margin-bottom:24px;text-align:center;">
    <div style="color:#c9a227;font-size:12px;letter-spacing:2px;text-transform:uppercase;margin-bottom:12px;">El mes en números</div>
    <div style="display:flex;justify-content:space-around;gap:12px;flex-wrap:wrap;">
      <div><div style="color:#e8e6e1;font-size:28px;font-family:Georgia,serif;">${Number(totalEcos) || 0}</div><div style="color:#6b6760;font-size:12px;">ecos</div></div>
      <div><div style="color:#e8e6e1;font-size:28px;font-family:Georgia,serif;">${Number(totalComentarios) || 0}</div><div style="color:#6b6760;font-size:12px;">comentarios</div></div>
      <div><div style="color:#e8e6e1;font-size:28px;font-family:Georgia,serif;">${Number(autoresActivos) || 0}</div><div style="color:#6b6760;font-size:12px;">voces activas</div></div>
    </div>
  </div>

  ${aforismoTop ? `<div style="background:linear-gradient(135deg,rgba(201,162,39,.15),rgba(201,162,39,.05));border:1px solid #c9a227;border-radius:12px;padding:20px;margin-bottom:24px;text-align:center;font-family:Georgia,serif;font-style:italic;color:#e8e6e1;font-size:16px;line-height:1.7;">"${escaparHtml(aforismoTop)}"</div>` : ''}

  <h2 style="color:#c9a227;font-family:Georgia,serif;font-size:22px;margin:28px 0 16px;">✦ Ecos destacados</h2>
  ${ecosHtml || '<p style="color:#9a968e;">Sin ecos este mes.</p>'}

  ${debatesHtml}

  <div style="text-align:center;margin-top:40px;padding-top:24px;border-top:1px solid #2a2a33;">
    <a href="[https://ecosdelinterior.vercel.app](https://ecosdelinterior.vercel.app)" style="display:inline-block;background:linear-gradient(135deg,#c9a227,#9d7d14);color:#0a0a0c;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px;">Volver a Ecos del Interior</a>
  </div>
</div>
</body></html>`;
}
