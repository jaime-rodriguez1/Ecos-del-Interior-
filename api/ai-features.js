import { createClient } from '@supabase/supabase-js';
import { configurarCORS, validarOrigen, verificarTokenAdmin } from './_auth.js';

async function verificarAccesoIA(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  if (verificarTokenAdmin(authHeader)) return true;

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return false;

  try {
    const token = authHeader.slice(7).trim();
    if (!token) return false;
    const adminDb = createClient(supabaseUrl, serviceKey);
    const { data, error } = await adminDb.auth.getUser(token);
    return !error && Boolean(data?.user?.id);
  } catch {
    return false;
  }
}

function formatearEcosContexto(ecos, limiteChars = 8000) {
  if (!Array.isArray(ecos) || ecos.length === 0) return '';
  let out = '';
  for (const e of ecos) {
    const titulo = String(e.titulo || e.title || 'Sin título').slice(0, 140);
    const cat = String(e.categoria || e.tag || '').slice(0, 40);
    const autor = String(e.autor || e.author || '').slice(0, 50);
    const resumen = String(e.resumen || e.content || '').slice(0, 260);
    const comentarios = Array.isArray(e.comentarios) && e.comentarios.length
      ? '\n  Comentarios: ' + e.comentarios.slice(0, 4).map(c => `"${String(c).slice(0, 120)}"`).join(' | ')
      : '';
    const bloque = `• [${cat || 'eco'}] ${titulo}${autor ? ` (${autor})` : ''}: ${resumen}${comentarios}\n`;
    if (out.length + bloque.length > limiteChars) break;
    out += bloque;
  }
  return out.trim();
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

  const autorizado = await verificarAccesoIA(request.headers.authorization || '');
  if (!autorizado) {
    return response.status(401).json({
      error: 'Las consultas a la IA están disponibles únicamente para escritores registrados o administradores.'
    });
  }

  const body = request.body || {};
  const mode = String(body.mode || body.modo || '').trim().toLowerCase();
  if (!mode) {
    return response.status(400).json({ error: 'Falta el modo' });
  }

  const tituloSeguro = String(body.titulo || '').slice(0, 220);
  const textoSeguro = String(body.contenido || '').slice(0, 14000);
  const extraSeguro = String(body.extra || '').slice(0, 1000);
  const ecosContexto = formatearEcosContexto(body.ecos, 9000);

  const prompts = {
    socratico: {
      system: 'Eres un filósofo socrático riguroso y profundo. Responde SIEMPRE en español claro y elegante, en texto legible (NUNCA devuelvas JSON ni bloques de código). A partir del eco que recibes, formula exactamente 3 preguntas socráticas numeradas (1., 2., 3.) que cuestionen los supuestos ocultos del texto, revelen sus paradojas y empujen al lector a pensar más hondo. Añade bajo cada pregunta una breve línea que explique qué supuesto pone a prueba.',
      user: `Título: ${tituloSeguro}\n\nTexto:\n${textoSeguro}\n\nFormula 3 preguntas socráticas profundas.`
    },
    junguiano: {
      system: 'Eres un analista junguiano erudito. Responde SIEMPRE en español en prosa clara y bien estructurada (NUNCA devuelvas JSON ni bloques de código). Usa exactamente estas tres secciones con títulos claros:\n\nARQUETIPO DOMINANTE\n(Identifica el arquetipo principal —El Sabio, El Huérfano, El Guerrero, El Mago, El Amante, El Bufón, El Gobernante, El Explorador o El Ermitaño— y explica por qué emerge en el texto.)\n\nLA SOMBRA PROYECTADA\n(Explica qué dimensión inconsciente, miedo o tensión reprimida se manifiesta.)\n\nCAMINO DE INTEGRACIÓN\n(Ofrece una reflexión concreta sobre cómo integrar esa sombra hacia la individuación.)',
      user: `Título: ${tituloSeguro}\n\nTexto:\n${textoSeguro}\n\nRealiza el análisis junguiano.`
    },
    oraculo: {
      system: 'Eres el Oráculo Filosófico de "Ecos del Interior". Respondes a inquietudes existenciales con sabiduría serena, profundidad filosófica y claridad poética, tejiendo ideas y resonancias de los ecos publicados en la comunidad cuando sean pertinentes. Máximo 220 palabras. Sin comillas envolventes ni prefijos artificiales. NUNCA devuelvas JSON.',
      user: `Pregunta del usuario:\n${textoSeguro}\n\n${ecosContexto ? `Ecos publicados en la comunidad para resonar:\n${ecosContexto}\n\n` : ''}${extraSeguro ? `Contexto adicional: ${extraSeguro}` : ''}`
    },
    contradicciones: {
      system: 'Eres un filósofo dialéctico especializado en detectar tensiones internas, paradojas y fricciones conceptuales. Responde SIEMPRE en español en texto legible y estructurado (NUNCA devuelvas JSON ni bloques de código). Identifica entre 3 y 4 tensiones o paradojas clave. Para cada una escribe:\n\n⚡ [Título breve de la tensión]\n• Fricción: (explica las dos ideas que chocan o se tensionan, citando los títulos de los ecos cuando haya varios).\n• Lectura filosófica: (qué revela esta contradicción fértil sobre el pensamiento de la obra).',
      user: `Enfoque: ${tituloSeguro}\n\nTexto principal:\n${textoSeguro}${ecosContexto ? `\n\nOtros ecos de la obra para contrastar:\n${ecosContexto}` : ''}\n\nDetecta las tensiones internas y paradojas más significativas.`
    },
    influencias: {
      system: 'Eres un historiador de la filosofía y la psicología profunda. Responde SIEMPRE en español en texto legible y bien estructurado (NUNCA devuelvas JSON ni bloques de código). Rastrea la genealogía intelectual detrás del texto o de la obra completa: identifica entre 3 y 5 corrientes filosóficas, pensadores o figuras históricas/psicológicas que resuenan en estas ideas (por ejemplo: Nietzsche, Schopenhauer, Jung, Freud, estoicismo, existencialismo, Spinoza, Kierkegaard, Dostoievski, fenomenología, etc., solo cuando genuinamente apliquen). Para cada influencia usa:\n\n🧭 [Pensador o Corriente]\n• Resonancia: (explica con precisión qué idea del eco o de los ecos dialoga con esta tradición y en qué se acerca o se distancia).',
      user: `Obra o eco a analizar: ${tituloSeguro}\n\nContenido:\n${textoSeguro}${ecosContexto && tituloSeguro !== 'Obra completa: Ecos del Interior' ? `\n\nPanorama de otros ecos del autor/comunidad:\n${ecosContexto}` : ''}\n\nAnaliza la genealogía e influencias filosóficas.`
    },
    debates: {
      system: 'Eres el moderador y analista dialéctico de "Ecos del Interior". Tu misión es analizar los GRANDES TEMAS EN DISCUSIÓN que atraviesan TODOS los ecos publicados (y los comentarios de los lectores si los hay), no limitarte a una sola reflexión aislada. Responde SIEMPRE en español en texto legible y bien estructurado (NUNCA devuelvas JSON ni bloques de código). Identifica los 3 a 5 ejes temáticos o debates centrales que están hablándose y confrontándose a lo largo de todos los ecos. Para cada debate usa esta estructura:\n\n🗣 DEBATE [N]: [Tema central en discusión]\n• Ecos que conversan: (menciona explícitamente 2 o más títulos de los ecos que abordan o tensionan este tema).\n• Posturas en juego: (explica las tesis, matices o contrapuntos que emergen entre los distintos ecos y sus comentarios).\n• Pregunta abierta: (formula una pregunta incisiva para continuar el debate en la comunidad).\n\nCierra con una breve "Síntesis del pulso actual" (2-3 líneas) que resuma sobre qué gira hoy la conversación colectiva de los ecos.',
      user: extraSeguro === 'eco_en_contexto'
        ? `Eco actual desde el que se abre el debate:\nTítulo: ${tituloSeguro}\nTexto: ${textoSeguro}\n\nTodos los demás ecos y discusiones de la comunidad:\n${ecosContexto || 'Sin ecos adicionales.'}\n\nAnaliza en qué debates colectivos de todos los ecos participa este texto y qué temas están en discusión a través de toda la obra.`
        : `Panorama de análisis: ${tituloSeguro}\n\nTodos los ecos y comentarios a analizar:\n${textoSeguro || ecosContexto}\n\nAnaliza los temas principales que se están discutiendo y hablando a través de todos estos ecos.`
    },
    traduccion: {
      system: 'You are a literary and philosophical translator. Translate the following Spanish philosophical reflection into natural, eloquent English, faithfully preserving its tone, nuance, and paragraph structure. Output ONLY the translated title followed by a blank line and the translated text. Never return JSON or commentary.',
      user: `Title: ${tituloSeguro}\n\nText:\n${textoSeguro}`
    }
  };

  const prompt = prompts[mode];
  if (!prompt) {
    return response.status(400).json({ error: 'Modo no soportado: ' + mode });
  }

  const proveedores = [
    {
      nombre: 'groq-120b',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: 'openai/gpt-oss-120b',
      tipo: 'openai',
      reasoningEffort: 'low'
    },
    {
      nombre: 'groq-20b',
      url: 'https://api.groq.com/openai/v1/chat/completions',
      key: process.env.GROQ_API_KEY,
      model: 'openai/gpt-oss-20b',
      tipo: 'openai',
      reasoningEffort: 'low'
    },
    {
      nombre: 'gemini-3.5-lite',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
      key: process.env.GEMINI_API_KEY,
      model: 'gemini-3.5-flash-lite',
      tipo: 'gemini'
    },
    {
      nombre: 'gemini-2.5-lite',
      url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent',
      key: process.env.GEMINI_API_KEY,
      model: 'gemini-2.5-flash-lite',
      tipo: 'gemini'
    },
    {
      nombre: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      key: process.env.OPENROUTER_API_KEY,
      model: 'openrouter/free',
      tipo: 'openai',
      extraHeaders: {
        'HTTP-Referer': 'https://ecosdelinterior.vercel.app',
        'X-Title': 'Ecos del Interior'
      }
    },
    {
      nombre: 'cohere',
      url: 'https://api.cohere.com/v2/chat',
      key: process.env.COHERE_API_KEY,
      model: 'command-a-03-2025',
      tipo: 'cohere-v2'
    }
  ];

  const activos = proveedores.filter(p => Boolean(p.key));
  if (activos.length === 0) {
    return response.status(503).json({
      error: 'No hay claves de API de IA configuradas en el servidor (GROQ_API_KEY, GEMINI_API_KEY, OPENROUTER_API_KEY o COHERE_API_KEY).'
    });
  }

  const errores = [];
  for (const p of activos) {
    try {
      const texto = await llamarProveedor(p, prompt);
      if (texto) {
        return response.status(200).json({ resultado: texto, proveedor: p.nombre, mode });
      }
      errores.push(`${p.nombre}: respuesta vacía`);
    } catch (e) {
      const msg = String(e?.message || 'error').slice(0, 90);
      console.warn(`Falló ${p.nombre}:`, msg);
      errores.push(`${p.nombre}: ${msg}`);
    }
  }

  return response.status(502).json({
    error: `Ningún proveedor de IA respondió correctamente. Intenta de nuevo en unos segundos. (${errores.slice(0, 3).join(' · ')})`
  });
}

async function llamarProveedor(p, prompt) {
  let body, headers;

  if (p.tipo === 'openai') {
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${p.key}`,
      ...(p.extraHeaders || {})
    };
    const payload = {
      model: p.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user }
      ],
      max_tokens: 2000,
      temperature: 0.75
    };
    if (p.reasoningEffort) payload.reasoning_effort = p.reasoningEffort;
    body = JSON.stringify(payload);
  } else if (p.tipo === 'gemini') {
    headers = { 'Content-Type': 'application/json' };
    body = JSON.stringify({
      systemInstruction: { parts: [{ text: prompt.system }] },
      contents: [{ role: 'user', parts: [{ text: prompt.user }] }],
      generationConfig: { maxOutputTokens: 1600, temperature: 0.75 }
    });
  } else if (p.tipo === 'cohere-v2') {
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${p.key}`
    };
    body = JSON.stringify({
      model: p.model,
      messages: [
        { role: 'system', content: prompt.system },
        { role: 'user', content: prompt.user }
      ],
      max_tokens: 1600,
      temperature: 0.75
    });
  }

  const url = p.tipo === 'gemini' ? `${p.url}?key=${encodeURIComponent(p.key)}` : p.url;
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(7000)
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`HTTP ${resp.status}: ${errText.slice(0, 120)}`);
  }

  const data = await resp.json();
  let texto = '';
  if (p.tipo === 'openai') {
    texto = data.choices?.[0]?.message?.content || '';
  } else if (p.tipo === 'gemini') {
    const parts = data.candidates?.[0]?.content?.parts || [];
    texto = parts.filter(pt => !pt.thought && pt.text).map(pt => pt.text).join('').trim()
      || parts.map(pt => pt.text || '').join('').trim();
  } else if (p.tipo === 'cohere-v2') {
    const contentArr = data.message?.content;
    if (Array.isArray(contentArr)) {
      texto = contentArr.map(c => c.text || '').join('').trim();
    } else {
      texto = data.text || '';
    }
  }

  return texto.replace(/^```(?:json|markdown|md)?\s*/i, '').replace(/```$/i, '').trim();
}
