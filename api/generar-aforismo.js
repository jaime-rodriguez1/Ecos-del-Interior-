import { createClient } from '@supabase/supabase-js';
import { configurarCORS, validarOrigen, verificarTokenAdmin } from './_auth.js';

const SYSTEM_AFORISMO = `Eres un filósofo aforista que escribe para "Ecos del Interior".
Tu tarea es destilar la idea central de un texto filosófico en UN SOLO aforismo breve, lapidario y memorable en español.

REGLAS ESTRICTAS:
1. NO debe ser extenso: exactamente UNA sola oración de entre 8 y 16 palabras (entre 50 y 115 caracteres).
2. Debe seguir fielmente el estilo, ritmo, estructura y espíritu filosófico de los aforismos originales del sitio:
   - "La autoimagen dicta el juicio; una mente limpia no necesita condenar."
   - "El olvido forzado es el ancla que perpetúa el recuerdo."
   - "La rigidez defensiva es el termómetro de una identidad frágil."
   - "El dolor es el interruptor que apaga el piloto automático de la existencia."
   - "Toda transformación auténtica exige la muerte de la verdad anterior."
   - "En la semilla de todo deseo yace el miedo a su propia frustración."
   - "La insatisfacción es el fuego que quema lo viejo para crear algo nuevo."
3. Usa antítesis, contraste o metáfora precisa que capture la tesis exacta del eco recibido.
4. Devuelve ÚNICAMENTE la frase terminada en punto. Sin comillas, sin prefijos, sin explicaciones.`;

function limpiarAforismo(texto) {
  let t = String(texto || '')
    .replace(/^(aforismo\s*:\s*|frase\s*:\s*|—\s*|-\s*)/i, '')
    .replace(/^["'«»“”\s]+|["'«»“”\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!t) return '';

  // Si devolvió varias líneas o varias oraciones largas, quedarnos con la primera oración completa
  const primeraLinea = t.split(/\r?\n/)[0].trim();
  t = primeraLinea.replace(/^["'«»“”\s]+|["'«»“”\s]+$/g, '').trim();

  if (t.length > 135) {
    const matchOracion = t.match(/^[^.!?]{25,130}[.!?]/);
    if (matchOracion) {
      t = matchOracion[0].trim();
    } else {
      const corte = t.slice(0, 128);
      const ultimoEspacio = corte.lastIndexOf(' ');
      t = (ultimoEspacio > 50 ? corte.slice(0, ultimoEspacio) : corte).replace(/[,;:\s]+$/, '') + '.';
    }
  }

  if (t && !/[.!?…]$/.test(t)) t += '.';
  return t;
}

async function intentarGuardarEnDB(request, { text, postId, titulo }) {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const authHeader = request.headers.authorization || '';
  if (!supabaseUrl || !serviceKey || !authHeader.startsWith('Bearer ')) return false;

  const adminDb = createClient(supabaseUrl, serviceKey);
  let autorizado = verificarTokenAdmin(authHeader);

  if (!autorizado) {
    try {
      const token = authHeader.slice(7).trim();
      const { data: userData, error: userErr } = await adminDb.auth.getUser(token);
      if (!userErr && userData?.user) {
        if (postId) {
          const { data: postRow } = await adminDb
            .from('posts')
            .select('author_id')
            .eq('id', postId)
            .maybeSingle();
          if (postRow && postRow.author_id === userData.user.id) {
            autorizado = true;
          }
        } else {
          autorizado = true;
        }
      }
    } catch {
      autorizado = false;
    }
  }

  if (!autorizado) return false;

  const { error } = await adminDb.from('aforismos').insert({
    text,
    source_post_id: postId || null,
    source_title: String(titulo || 'Ecos del Interior').slice(0, 200)
  });

  if (error) {
    console.warn('Error guardando aforismo en Supabase:', error.message);
    return false;
  }
  return true;
}

export default async function handler(request, response) {
  configurarCORS(request, response);
  if (request.method === 'OPTIONS') return response.status(200).end();
  if (request.method !== 'POST') {
    return response.status(405).json({ error: 'Método no permitido' });
  }
  if (!validarOrigen(request)) {
    return response.status(403).json({ error: 'Origen no autorizado' });
  }

  const { titulo, contenido, postId, guardar } = request.body || {};
  if (!titulo || !contenido) {
    return response.status(400).json({ error: 'Faltan título o contenido' });
  }

  const prompt = `Título del eco: ${String(titulo).slice(0, 200)}\n\nTexto del eco:\n${String(contenido).slice(0, 6000)}\n\nEscribe un único aforismo breve (1 sola oración, 8 a 16 palabras, máximo 115 caracteres) fiel al estilo de los ejemplos y a la idea central de este eco.`;

  const proveedores = [
    {
      nombre: 'groq',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: 'llama-3.3-70b-versatile',
      tipo: 'openai'
    },
    {
      nombre: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_API_KEY,
      model: 'nvidia/nemotron-30b',
      tipo: 'openai',
      extraHeaders: {
        'HTTP-Referer': 'https://ecosdelinterior.vercel.app',
        'X-Title': 'Ecos del Interior'
      }
    },
    {
      nombre: 'gemini',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      key: process.env.GEMINI_API_KEY,
      model: 'gemini-2.0-flash',
      tipo: 'gemini'
    },
    {
      nombre: 'cohere',
      url: 'https://api.cohere.com/v1/chat',
      key: process.env.COHERE_API_KEY,
      model: 'command-r-plus-08-2024',
      tipo: 'cohere'
    },
    {
      nombre: 'huggingface',
      url: 'https://router.huggingface.co/hf-inference/models/meta-llama/Llama-3.2-3B-Instruct',
      key: process.env.HUGGINGFACE_API_KEY,
      model: 'meta-llama/Llama-3.2-3B-Instruct',
      tipo: 'huggingface'
    }
  ];

  for (const p of proveedores) {
    if (!p.key) continue;
    try {
      const aforismo = await llamarProveedor(p, prompt);
      if (aforismo) {
        let guardado = false;
        if (guardar) {
          guardado = await intentarGuardarEnDB(request, { text: aforismo, postId, titulo });
        }
        return response.status(200).json({ aforismo, proveedor: p.nombre, guardado });
      }
    } catch (error) {
      console.warn(`Falló ${p.nombre}:`, error.message);
    }
  }

  return response.status(502).json({ error: 'No se pudo generar el aforismo' });
}

async function llamarProveedor(p, prompt) {
  let body, headers;

  if (p.tipo === 'openai') {
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${p.key}`,
      ...(p.extraHeaders || {})
    };
    body = JSON.stringify({
      model: p.model,
      messages: [
        { role: 'system', content: SYSTEM_AFORISMO },
        { role: 'user', content: prompt }
      ],
      max_tokens: 90,
      temperature: 0.75
    });
  } else if (p.tipo === 'gemini') {
    headers = { 'Content-Type': 'application/json' };
    body = JSON.stringify({
      contents: [{ parts: [{ text: SYSTEM_AFORISMO + '\n\n' + prompt }] }]
    });
  } else if (p.tipo === 'cohere') {
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${p.key}`
    };
    body = JSON.stringify({
      model: p.model,
      message: SYSTEM_AFORISMO + '\n\n' + prompt,
      max_tokens: 90,
      temperature: 0.75
    });
  } else if (p.tipo === 'huggingface') {
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${p.key}`
    };
    body = JSON.stringify({
      inputs: SYSTEM_AFORISMO + '\n\n' + prompt,
      parameters: { max_new_tokens: 90, temperature: 0.75 }
    });
  }

  const url = p.tipo === 'gemini' ? `${p.url}?key=${p.key}` : p.url;
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(6000)
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`Status ${resp.status}: ${errText.slice(0, 200)}`);
  }

  const data = await resp.json();
  let texto = '';
  if (p.tipo === 'openai') texto = data.choices?.[0]?.message?.content || '';
  else if (p.tipo === 'gemini') texto = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  else if (p.tipo === 'cohere') texto = data.text || '';
  else if (p.tipo === 'huggingface') texto = Array.isArray(data) ? (data[0]?.generated_text || '') : (data.generated_text || '');

  return limpiarAforismo(texto);
}
