 /* ============================================
   ECOS DEL INTERIOR — FEATURES COMPLETAS UNIFICADAS
   ============================================ */
(function () {
  'use strict';

  function getLS(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function setLS(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }
  function getLocalDateStr(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /* ============================================
     ESTILOS DE EXTENSIONES
     ============================================ */
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .search-sort-bar{display:flex;gap:.7rem;margin-bottom:1.2rem;flex-wrap:wrap;align-items:center}
    .search-box-wrap{position:relative;flex:1;min-width:220px}
    .search-box-wrap input{padding-left:2.3rem}
    .search-box-icon{position:absolute;left:.8rem;top:50%;transform:translateY(-50%);color:var(--text-faint);pointer-events:none;font-size:.9rem}
    .sort-select{width:auto;min-width:170px}

    body.modo-zen header,body.modo-zen .hero,body.modo-zen .aforismos-panel,body.modo-zen footer,body.modo-zen .anuncios-banner{display:none!important}
    body.modo-zen .overlay.show{background:var(--bg);padding:0}
    body.modo-zen .modal{max-width:740px;max-height:100vh;border:none;box-shadow:none;background:transparent}
    body.modo-zen .reader-cover,body.modo-zen .comments-section,body.modo-zen .reader-stats,body.modo-zen .emoji-bar,body.modo-zen .ai-box{display:none!important}
    body.modo-zen .reader-body{padding:4rem 2rem}
    body.modo-zen .reader-content{font-size:1.18rem;line-height:2.05}

    .tts-controls{display:inline-flex;align-items:center;gap:.35rem;background:var(--bg-soft);border:1px solid var(--border);border-radius:40px;padding:.25rem .6rem}
    .tts-controls button{background:transparent;border:none;color:var(--text-dim);cursor:pointer;font-size:.8rem;padding:.2rem .45rem;border-radius:20px}
    .tts-controls button:hover,.tts-controls button.active{color:var(--accent);background:var(--accent-glow)}

    .emoji-bar{display:flex;gap:.45rem;flex-wrap:wrap;margin:1rem 0 1.4rem;padding:.7rem;background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm)}
    .emoji-btn{background:var(--surface);border:1px solid var(--border);color:var(--text-dim);padding:.35rem .75rem;border-radius:30px;font-size:.82rem;cursor:pointer;display:inline-flex;align-items:center;gap:.35rem;transition:all .2s}
    .emoji-btn:hover{border-color:var(--accent);transform:translateY(-1px)}
    .emoji-btn.active{background:var(--accent-glow);border-color:var(--accent);color:var(--accent)}

    .ai-box{margin:1.3rem 0;padding:1.2rem;background:var(--bg-soft);border:1px solid rgba(201,162,39,.35);border-radius:var(--radius-sm);font-size:.94rem;line-height:1.7}
    .ai-box-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:.7rem;color:var(--accent);font-size:.8rem;letter-spacing:1px;text-transform:uppercase;font-weight:600}
    .ai-box-body{white-space:pre-wrap;color:var(--text);font-family:var(--font-serif)}

    .anuncios-banner{max-width:1500px;margin:1rem auto 0;padding:0 1.5rem}
    .anuncio-card{background:linear-gradient(135deg,var(--surface),var(--surface-2));border:1px solid rgba(201,162,39,.4);border-radius:var(--radius-sm);padding:.85rem 1.2rem;margin-bottom:.6rem;display:flex;justify-content:space-between;align-items:center;gap:1rem}
    .anuncio-card h4{font-family:var(--font-serif);font-size:.98rem;font-weight:400;color:var(--accent);margin-bottom:.2rem}
    .anuncio-card p{font-size:.84rem;color:var(--text-dim)}

    .ext-panel{padding:2rem;max-width:780px}
    .ext-panel h2{font-family:var(--font-serif);font-size:1.55rem;font-weight:400;margin-bottom:.4rem}
    .ext-panel h2 em{color:var(--accent);font-style:italic}
    .ext-panel .sub{color:var(--text-dim);font-size:.88rem;margin-bottom:1.4rem}
    .ext-tabs{display:flex;gap:.5rem;margin-bottom:1.2rem;flex-wrap:wrap}
    .ext-item{background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm);padding:1rem;margin-bottom:.7rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap}
    .ext-item-title{font-family:var(--font-serif);font-size:1.02rem;color:var(--text)}
    .ext-item-meta{font-size:.78rem;color:var(--text-faint)}
    .logro-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:.8rem;margin-top:1rem}
    .logro-card{background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm);padding:1rem;opacity:.45;transition:all .3s}
    .logro-card.unlocked{opacity:1;border-color:var(--accent);box-shadow:0 0 20px var(--accent-glow)}
    .logro-icon{font-size:1.6rem;margin-bottom:.4rem}
    .logro-name{font-weight:600;font-size:.9rem;color:var(--text)}
    .logro-desc{font-size:.78rem;color:var(--text-dim);margin-top:.2rem}
    .streak-pill{display:inline-flex;align-items:center;gap:.4rem;background:var(--accent-glow);border:1px solid var(--accent);color:var(--accent);padding:.35rem .85rem;border-radius:30px;font-size:.82rem;font-weight:600;margin-bottom:1rem}
  `;
  document.head.appendChild(styleEl);

  /* ============================================
     1. GAMIFICACIÓN: LOGROS Y RACHA DIARIA
     ============================================ */
  const LOGROS = [
    { id: 'primer_eco_leido', icon: '📖', name: 'Primer Despertar', desc: 'Lee tu primer eco filosófico.' },
    { id: 'cinco_ecos', icon: '🕯️', name: 'Buscador Incansable', desc: 'Lee al menos 5 ecos distintos.' },
    { id: 'primer_comentario', icon: '💬', name: 'Voz en el Silencio', desc: 'Publica un comentario en un eco.' },
    { id: 'explorador_mapa', icon: '🕸️', name: 'Cartógrafo Interior', desc: 'Explora el Mapa Mental de conceptos.' },
    { id: 'primer_marcador', icon: '🔖', name: 'Coleccionista de Ideas', desc: 'Guarda un eco en tu biblioteca.' },
    { id: 'consulta_ia', icon: '🏛️', name: 'Aprendiz de Sócrates', desc: 'Realiza un análisis filosófico con IA.' },
    { id: 'racha_3', icon: '🔥', name: 'Llama Constante', desc: 'Mantén una racha de lectura de 3 días.' },
    { id: 'publicar_eco', icon: '✍️', name: 'Pluma Filosófica', desc: 'Publica un eco original.' }
  ];

  function actualizarRacha() {
    const hoy = getLocalDateStr();
    const ayer = getLocalDateStr(new Date(Date.now() - 86400000));
    const data = getLS('ecos_racha', { dias: 0, ultimaFecha: '' });
    if (data.ultimaFecha === hoy) return data.dias;
    data.dias = data.ultimaFecha === ayer ? data.dias + 1 : 1;
    data.ultimaFecha = hoy;
    setLS('ecos_racha', data);
    if (data.dias >= 3) desbloquearLogro('racha_3');
    return data.dias;
  }

  function desbloquearLogro(id) {
    const desbloqueados = getLS('ecos_logros', []);
    if (desbloqueados.includes(id)) return;
    desbloqueados.push(id);
    setLS('ecos_logros', desbloqueados);
    const logro = LOGROS.find(l => l.id === id);
    if (logro && typeof showToast === 'function') showToast(`🏆 Logro desbloqueado: ${logro.name}`);
  }

  function registrarActividad(tipo) {
    actualizarRacha();
    if (tipo === 'lectura') {
      const vistos = getLS('ecos_vistos', []);
      if (vistos.length >= 1) desbloquearLogro('primer_eco_leido');
      if (vistos.length >= 5) desbloquearLogro('cinco_ecos');
    } else if (tipo === 'comentario') desbloquearLogro('primer_comentario');
    else if (tipo === 'mapa') desbloquearLogro('explorador_mapa');
    else if (tipo === 'marcador') desbloquearLogro('primer_marcador');
    else if (tipo === 'ia') desbloquearLogro('consulta_ia');
    else if (tipo === 'eco') desbloquearLogro('publicar_eco');
  }

  /* ============================================
     2. MODO ZEN, TTS CON VELOCIDAD Y TARJETA PNG
     ============================================ */
  let modoZenActivo = false;
  function toggleModoZen() {
    modoZenActivo = !modoZenActivo;
    document.body.classList.toggle('modo-zen', modoZenActivo);
    const btn = document.getElementById('btnModoZen');
    if (btn) btn.textContent = modoZenActivo ? '✕ Salir de Zen' : '🧘 Modo Zen';
    if (typeof showToast === 'function') showToast(modoZenActivo ? 'Modo Zen activado' : 'Modo Zen desactivado');
  }

  let ttsUtterance = null;
  let ttsRate = 1.0;
  function toggleTTS() {
    if (!('speechSynthesis' in window)) {
      if (typeof showToast === 'function') showToast('Tu navegador no soporta lectura en voz alta.');
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      ttsUtterance = null;
      const btn = document.getElementById('btnTTS');
      if (btn) btn.textContent = '🔊 Escuchar';
      return;
    }
    const post = typeof posts !== 'undefined' ? posts.find(p => p.id === currentPostId) : null;
    if (!post) return;
    ttsUtterance = new SpeechSynthesisUtterance(`${post.title}. Por ${post.author}. ${post.content}`);
    ttsUtterance.lang = 'es-ES';
    ttsUtterance.rate = ttsRate;
    ttsUtterance.onend = () => {
      const btn = document.getElementById('btnTTS');
      if (btn) btn.textContent = '🔊 Escuchar';
    };
    window.speechSynthesis.speak(ttsUtterance);
    const btn = document.getElementById('btnTTS');
    if (btn) btn.textContent = '⏹ Detener';
  }

  function setTTSRate(rate) {
    ttsRate = rate;
    document.querySelectorAll('.tts-rate-btn').forEach(b => b.classList.toggle('active', parseFloat(b.dataset.rate) === rate));
    if (window.speechSynthesis && window.speechSynthesis.speaking) {
      toggleTTS();
      setTimeout(toggleTTS, 80);
    }
  }

  function compartirImagen() {
    const post = typeof posts !== 'undefined' ? posts.find(p => p.id === currentPostId) : null;
    if (!post) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#0a0a0c');
    grad.addColorStop(1, '#1b1914');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(201,162,39,0.5)';
    ctx.lineWidth = 3;
    ctx.strokeRect(54, 54, 972, 972);

    ctx.fillStyle = '#c9a227';
    ctx.font = '600 22px sans-serif';
    ctx.fillText((post.tag || 'FILOSOFÍA').toUpperCase(), 110, 150);

    ctx.fillStyle = '#e8e6e1';
    ctx.font = '46px Georgia, serif';
    wrapText(ctx, post.title, 110, 235, 860, 58, 4);

    ctx.fillStyle = '#b5b0a6';
    ctx.font = 'italic 30px Georgia, serif';
    const excerpt = post.content.slice(0, 320) + (post.content.length > 320 ? '…' : '');
    wrapText(ctx, `"${excerpt}"`, 110, 520, 860, 44, 7);

    ctx.fillStyle = '#c9a227';
    ctx.font = '26px Georgia, serif';
    ctx.fillText(`— ${post.author}  ·  Ecos del Interior`, 110, 960);

    const link = document.createElement('a');
    link.download = `${post.id || 'eco'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    if (typeof showToast === 'function') showToast('🖼 Tarjeta descargada en PNG');
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(/\s+/);
    let line = '', lines = 0;
    for (let n = 0; n < words.length; n++) {
      const testLine = line + words[n] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && n > 0) {
        ctx.fillText(line.trim(), x, y);
        line = words[n] + ' ';
        y += lineHeight;
        lines++;
        if (lines >= maxLines - 1) {
          ctx.fillText(line.trim() + '…', x, y);
          return;
        }
      } else line = testLine;
    }
    ctx.fillText(line.trim(), x, y);
  }

  /* ============================================
     3. CICLOS HORARIOS AUTOMÁTICOS
     ============================================ */
  function aplicarModoPorHora() {
    if (localStorage.getItem('ecos_theme_manual') === 'true') return;
    const h = new Date().getHours();
    let tema = 'night';
    if (h >= 6 && h < 9) tema = 'dawn';
    else if (h >= 9 && h < 17) tema = 'day';
    else if (h >= 17 && h < 20) tema = 'dusk';
    document.documentElement.setAttribute('data-theme', tema);
    const tt = document.getElementById('themeToggle');
    if (tt) tt.textContent = ['day', 'dawn'].includes(tema) ? '☀️' : '🌙';
  }

  /* ============================================
     4. MARCADORES, SEGUIMIENTO, REACCIONES E IA
     ============================================ */
  const REACCIONES = [
    { id: 'profundo', emoji: '🌌', label: 'Profundo' },
    { id: 'resuena', emoji: '🔔', label: 'Resuena' },
    { id: 'reflexivo', emoji: '🕯️', label: 'Reflexivo' },
    { id: 'conmovedor', emoji: '💧', label: 'Conmovedor' },
    { id: 'paz', emoji: '🌿', label: 'Paz' }
  ];

  function toggleMarcador(postId) {
    let saved = getLS('ecos_marcadores', []);
    if (saved.includes(postId)) {
      saved = saved.filter(id => id !== postId);
      if (typeof showToast === 'function') showToast('Eliminado de tu biblioteca');
    } else {
      saved.push(postId);
      registrarActividad('marcador');
      if (typeof showToast === 'function') showToast('🔖 Guardado en tu biblioteca');
    }
    setLS('ecos_marcadores', saved);
    const post = posts.find(p => p.id === postId);
    if (post) renderExtendedReaderActions(post);
  }

  function toggleSeguir(author) {
    let seguidos = getLS('ecos_seguidos', []);
    if (seguidos.includes(author)) {
      seguidos = seguidos.filter(a => a !== author);
      if (typeof showToast === 'function') showToast(`Dejaste de seguir a ${author}`);
    } else {
      seguidos.push(author);
      if (typeof showToast === 'function') showToast(`Siguiendo a ${author} ✓`);
    }
    setLS('ecos_seguidos', seguidos);
    const post = posts.find(p => p.id === currentPostId);
    if (post) renderExtendedReaderActions(post);
  }

  function renderEmojiBar(post) {
    const container = document.getElementById('extEmojiBar');
    if (!container) return;
    const allReactions = getLS('ecos_reacciones', {});
    const myReactions = getLS('ecos_mis_reacciones', {});
    const postCounts = allReactions[post.id] || {};
    const mine = myReactions[post.id] || [];

    container.innerHTML = REACCIONES.map(r => {
      const active = mine.includes(r.id);
      const count = (postCounts[r.id] || 0) + (active ? 1 : 0);
      return `<button class="emoji-btn ${active ? 'active' : ''}" data-reaction="${r.id}">${r.emoji} ${r.label}${count > 0 ? ` <b>${count}</b>` : ''}</button>`;
    }).join('');

    container.querySelectorAll('.emoji-btn').forEach(btn => {
      btn.onclick = () => {
        const rid = btn.dataset.reaction;
        const myR = getLS('ecos_mis_reacciones', {});
        const list = myR[post.id] || [];
        myR[post.id] = list.includes(rid) ? list.filter(x => x !== rid) : [...list, rid];
        setLS('ecos_mis_reacciones', myR);
        renderEmojiBar(post);
      };
    });
  }

  async function consultarIA(modo, post, targetEl) {
    registrarActividad('ia');
    const titulos = {
      socratico: '🏛 Diálogo Socrático',
      junguiano: '🌒 Análisis Junguiano',
      contradicciones: '⚡ Tensiones y Paradojas',
      debates: '🗣 Tesis y Antítesis para Debate',
      traduccion: '🌐 Traducción Literaria (EN)',
      oraculo: '🔮 Respuesta del Oráculo'
    };
    targetEl.style.display = 'block';
    targetEl.innerHTML = `<div class="ai-box-header"><span>${titulos[modo] || '✦ Reflexión IA'}</span></div><div class="ai-box-body">Consultando a la mente filosófica…</div>`;

    try {
      const resp = await fetch('/api/ai-features', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modo,
          titulo: post.title || '',
          contenido: post.content || '',
          ecos: (typeof posts !== 'undefined' ? posts.slice(0, 12).map(p => ({ titulo: p.title, categoria: p.tag, resumen: p.content.slice(0, 180) })) : [])
        })
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Error en IA');
      const body = targetEl.querySelector('.ai-box-body');
      if (body) body.textContent = data.resultado || 'Sin respuesta.';
    } catch (e) {
      const body = targetEl.querySelector('.ai-box-body');
      if (body) body.textContent = 'No se pudo obtener respuesta en este momento: ' + e.message;
    }
  }

  function ensureReaderContainers() {
    const contentEl = document.getElementById('readerContent');
    if (!contentEl) return;
    if (!document.getElementById('extEmojiBar')) {
      const bar = document.createElement('div');
      bar.id = 'extEmojiBar';
      bar.className = 'emoji-bar';
      contentEl.parentNode.insertBefore(bar, contentEl);
    }
    if (!document.getElementById('extAiBox')) {
      const box = document.createElement('div');
      box.id = 'extAiBox';
      box.className = 'ai-box';
      box.style.display = 'none';
      contentEl.parentNode.insertBefore(box, contentEl.nextSibling);
    }
  }

  function renderExtendedReaderActions(post) {
    const actionsEl = document.getElementById('readerActions');
    if (!actionsEl || !post) return;
    actionsEl.querySelectorAll('.ext-reader-btn').forEach(el => el.remove());

    const guardados = getLS('ecos_marcadores', []);
    const seguidos = getLS('ecos_seguidos', []);
    const esGuardado = guardados.includes(post.id);
    const esSeguido = seguidos.includes(post.author);

    const extras = [
      { id: 'btnModoZen', label: modoZenActivo ? '✕ Salir de Zen' : '🧘 Modo Zen', onClick: toggleModoZen },
      { id: 'btnGuardarEco', label: esGuardado ? '🔖 Guardado' : '🔖 Guardar', onClick: () => toggleMarcador(post.id) },
      { id: 'btnSeguirAutor', label: esSeguido ? `✓ Siguiendo a ${post.author}` : `+ Seguir a ${post.author}`, onClick: () => toggleSeguir(post.author) },
      { id: 'btnTarjetaPng', label: '🖼 Tarjeta', onClick: compartirImagen },
      { id: 'btnSocratico', label: '🏛 Socrático', onClick: () => { ensureReaderContainers(); consultarIA('socratico', post, document.getElementById('extAiBox')); } },
      { id: 'btnJunguiano', label: '🌒 Junguiano', onClick: () => { ensureReaderContainers(); consultarIA('junguiano', post, document.getElementById('extAiBox')); } },
      { id: 'btnDebate', label: '🗣 Debate', onClick: () => { ensureReaderContainers(); consultarIA('debates', post, document.getElementById('extAiBox')); } },
      { id: 'btnContradicciones', label: '⚡ Tensiones', onClick: () => { ensureReaderContainers(); consultarIA('contradicciones', post, document.getElementById('extAiBox')); } },
      { id: 'btnTraducir', label: '🌐 EN', onClick: () => { ensureReaderContainers(); consultarIA('traduccion', post, document.getElementById('extAiBox')); } }
    ];

    const ttsWrap = document.createElement('span');
    ttsWrap.className = 'tts-controls ext-reader-btn';
    ttsWrap.innerHTML = `
      <button type="button" id="btnTTS">🔊 Escuchar</button>
      <button type="button" class="tts-rate-btn ${ttsRate === 0.85 ? 'active' : ''}" data-rate="0.85">0.85x</button>
      <button type="button" class="tts-rate-btn ${ttsRate === 1 ? 'active' : ''}" data-rate="1">1x</button>
      <button type="button" class="tts-rate-btn ${ttsRate === 1.25 ? 'active' : ''}" data-rate="1.25">1.25x</button>`;
    ttsWrap.querySelector('#btnTTS').onclick = toggleTTS;
    ttsWrap.querySelectorAll('.tts-rate-btn').forEach(b => { b.onclick = () => setTTSRate(parseFloat(b.dataset.rate)); });
    actionsEl.appendChild(ttsWrap);

    extras.forEach(item => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = item.id;
      btn.className = 'action-btn ext-reader-btn';
      btn.textContent = item.label;
      btn.onclick = item.onClick;
      actionsEl.appendChild(btn);
    });
  }

  /* ============================================
     5. ANUNCIOS EN SUPABASE
     ============================================ */
  let anuncios = [];
  async function cargarAnuncios() {
    if (typeof supabaseClient !== 'undefined' && supabaseClient) {
      try {
        const { data, error } = await supabaseClient.from('announcements').select('*').eq('active', true).order('created_at', { ascending: false });
        if (!error && data) anuncios = data;
      } catch (e) {}
    }
    renderAnuncios();
  }

  function renderAnuncios() {
    let banner = document.getElementById('anunciosBanner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'anunciosBanner';
      banner.className = 'anuncios-banner';
      const hero = document.querySelector('.hero');
      if (hero && hero.parentNode) hero.parentNode.insertBefore(banner, hero.nextSibling);
    }
    if (!anuncios || anuncios.length === 0) { banner.innerHTML = ''; return; }
    const isAdmin = typeof currentRole !== 'undefined' && currentRole === 'admin';
    banner.innerHTML = anuncios.map(a => `
      <div class="anuncio-card">
        <div><h4>📢 ${esc(a.title)}</h4><p>${esc(a.content)}</p></div>
        ${isAdmin ? `<button class="btn-ghost" data-del-anuncio="${esc(a.id)}">✕</button>` : ''}
      </div>`).join('');

    banner.querySelectorAll('[data-del-anuncio]').forEach(btn => {
      btn.onclick = async () => {
        try {
          await adminAction('delete_announcement', { id: btn.dataset.delAnuncio });
          await cargarAnuncios();
          if (typeof showToast === 'function') showToast('Anuncio eliminado');
        } catch (e) { if (typeof showToast === 'function') showToast('Error: ' + e.message); }
      };
    });
  }

  function abrirCrearAnuncio() {
    openExtModal(`
      <h2>Publicar <em>Anuncio</em></h2>
      <p class="sub">Visible para todos los visitantes en la portada.</p>
      <div class="field"><label>Título del anuncio</label><input class="input" id="anuncioTitle" maxlength="100"></div>
      <div class="field"><label>Mensaje</label><textarea class="textarea" id="anuncioContent" maxlength="500"></textarea></div>
      <div class="composer-actions">
        <button class="btn-primary" id="btnGuardarAnuncio">Publicar anuncio</button>
        <button class="btn-ghost" onclick="closeExtModal()">Cancelar</button>
      </div>`);
    document.getElementById('btnGuardarAnuncio').onclick = async () => {
      const title = document.getElementById('anuncioTitle').value.trim();
      const content = document.getElementById('anuncioContent').value.trim();
      if (!title || !content) return;
      try {
        await adminAction('create_announcement', { title, content, priority: 'normal' });
        closeExtModal();
        await cargarAnuncios();
        if (typeof showToast === 'function') showToast('📢 Anuncio publicado');
      } catch (e) { if (typeof showToast === 'function') showToast('Error: ' + e.message); }
    };
  }

  /* ============================================
     6. BIBLIOTECA, RANKING, INFLUENCIAS, ORÁCULO Y RESUMEN
     ============================================ */
  let extOverlay = null;
  function openExtModal(htmlContent) {
    if (!extOverlay) {
      extOverlay = document.createElement('div');
      extOverlay.className = 'overlay';
      extOverlay.id = 'extOverlay';
      extOverlay.onclick = e => { if (e.target === extOverlay) closeExtModal(); };
      document.body.appendChild(extOverlay);
    }
    extOverlay.innerHTML = `<div class="modal ext-panel"><button class="modal-close" aria-label="Cerrar" onclick="closeExtModal()">✕</button>${htmlContent}</div>`;
    extOverlay.classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  window.closeExtModal = function () {
    if (extOverlay) extOverlay.classList.remove('show');
    document.body.style.overflow = '';
  };

  function renderBiblioteca() {
    const racha = actualizarRacha();
    const guardadosIds = getLS('ecos_marcadores', []);
    const vistosIds = getLS('ecos_vistos', []);
    const desbloqueados = getLS('ecos_logros', []);
    const guardados = (typeof posts !== 'undefined' ? posts : []).filter(p => guardadosIds.includes(p.id));
    const historial = (typeof posts !== 'undefined' ? posts : []).filter(p => vistosIds.includes(p.id));

    openExtModal(`
      <h2>Tu <em>Biblioteca</em> & Logros</h2>
      <p class="sub">Ecos guardados, historial de lectura e insignias desbloqueadas.</p>
      <div class="streak-pill">🔥 Racha actual: ${racha} ${racha === 1 ? 'día' : 'días'} · 🏆 ${desbloqueados.length}/${LOGROS.length} logros</div>
      <div class="ext-tabs">
        <button class="chip active" id="tabGuardados">🔖 Guardados (${guardados.length})</button>
        <button class="chip" id="tabHistorial">📖 Leídos (${historial.length})</button>
        <button class="chip" id="tabLogros">🏆 Logros (${desbloqueados.length}/${LOGROS.length})</button>
      </div>
      <div id="bibBody"></div>`);

    const body = document.getElementById('bibBody');
    const showList = (arr, emptyMsg) => {
      if (arr.length === 0) { body.innerHTML = `<p style="color:var(--text-faint);font-style:italic">${emptyMsg}</p>`; return; }
      body.innerHTML = arr.map(p => `
        <div class="ext-item">
          <div><div class="ext-item-title">${esc(p.title)}</div><div class="ext-item-meta">${esc(p.author)} · ${esc(p.tag)} · ⏱ ${estimateReadingTime(p.content)}</div></div>
          <button class="btn-ghost" data-open-eco="${esc(p.id)}">Leer</button>
        </div>`).join('');
      body.querySelectorAll('[data-open-eco]').forEach(b => {
        b.onclick = () => { closeExtModal(); if (typeof openReader === 'function') openReader(b.dataset.openEco); };
      });
    };

    showList(guardados, 'Aún no has guardado ecos.');
    document.getElementById('tabGuardados').onclick = e => { setActiveTab(e.target); showList(guardados, 'Aún no has guardado ecos.'); };
    document.getElementById('tabHistorial').onclick = e => { setActiveTab(e.target); showList(historial, 'Aún no has leído ecos.'); };
    document.getElementById('tabLogros').onclick = e => {
      setActiveTab(e.target);
      body.innerHTML = `<div class="logro-grid">${LOGROS.map(l => {
        const ok = desbloqueados.includes(l.id);
        return `<div class="logro-card ${ok ? 'unlocked' : ''}"><div class="logro-icon">${l.icon}</div><div class="logro-name">${esc(l.name)}</div><div class="logro-desc">${esc(l.desc)}</div></div>`;
      }).join('')}</div>`;
    };
  }

  function setActiveTab(btn) {
    btn.parentNode.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
  }

  function renderRanking() {
    const allPosts = typeof posts !== 'undefined' ? posts.slice() : [];
    const topLikes = allPosts.slice().sort((a, b) => (b.likes || 0) - (a.likes || 0)).slice(0, 7);
    const topViews = allPosts.slice().sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 7);
    openExtModal(`
      <h2>Salón de <em>Resonancia</em></h2>
      <p class="sub">Los ecos que más profundamente han resonado en la comunidad.</p>
      <div class="ext-tabs">
        <button class="chip active" id="rkLikes">❤ Más gustados</button>
        <button class="chip" id="rkViews">👁 Más leídos</button>
      </div>
      <div id="rkBody"></div>`);

    const body = document.getElementById('rkBody');
    const drawRk = (arr, metric) => {
      body.innerHTML = arr.map((p, idx) => `
        <div class="ext-item">
          <div><div class="ext-item-title">#${idx + 1} · ${esc(p.title)}</div><div class="ext-item-meta">${esc(p.author)} · ${metric === 'likes' ? `❤ ${p.likes || 0} me gusta` : `👁 ${p.views || 0} lecturas`}</div></div>
          <button class="btn-ghost" data-open-eco="${esc(p.id)}">Abrir</button>
        </div>`).join('');
      body.querySelectorAll('[data-open-eco]').forEach(b => {
        b.onclick = () => { closeExtModal(); if (typeof openReader === 'function') openReader(b.dataset.openEco); };
      });
    };
    drawRk(topLikes, 'likes');
    document.getElementById('rkLikes').onclick = e => { setActiveTab(e.target); drawRk(topLikes, 'likes'); };
    document.getElementById('rkViews').onclick = e => { setActiveTab(e.target); drawRk(topViews, 'views'); };
  }

  function renderInfluencias() {
    const allPosts = typeof posts !== 'undefined' ? posts : [];
    const porAutor = {};
    allPosts.forEach(p => {
      const a = p.author || 'Anónimo';
      if (!porAutor[a]) porAutor[a] = { count: 0, tags: new Set(), likes: 0 };
      porAutor[a].count++;
      porAutor[a].tags.add(p.tag);
      porAutor[a].likes += (p.likes || 0);
    });
    const autores = Object.entries(porAutor).sort((a, b) => b[1].count - a[1].count);
    openExtModal(`
      <h2>Red de <em>Influencias</em></h2>
      <p class="sub">Autores, constelaciones temáticas y resonancia acumulada.</p>
      ${autores.map(([nombre, info]) => `
        <div class="ext-item">
          <div><div class="ext-item-title">✍️ ${esc(nombre)}</div><div class="ext-item-meta">${info.count} ecos · Categorías: ${esc([...info.tags].join(', '))} · ❤ ${info.likes}</div></div>
        </div>`).join('')}`);
  }

  function abrirOraculo() {
    openExtModal(`
      <h2>Oráculo <em>Filosófico</em></h2>
      <p class="sub">Plantea una inquietud existencial. La IA responderá tejiendo los pensamientos de Ecos del Interior.</p>
      <div class="field"><textarea class="textarea" id="oraculoPregunta" placeholder="¿Por qué tememos perder aquello que aún no poseemos?"></textarea></div>
      <button class="btn-primary" id="btnConsultarOraculo">Consultar al Oráculo</button>
      <div class="ai-box" id="oraculoRespuesta" style="display:none"></div>`);
    document.getElementById('btnConsultarOraculo').onclick = () => {
      const q = document.getElementById('oraculoPregunta').value.trim();
      if (!q) return;
      consultarIA('oraculo', { title: 'Consulta al Oráculo', content: q }, document.getElementById('oraculoRespuesta'));
    };
  }

  function calcularResumen() {
    const allPosts = typeof posts !== 'undefined' ? posts : [];
    const totalComentarios = allPosts.reduce((acc, p) => acc + (p.comments ? p.comments.length : 0), 0);
    const totalLikes = allPosts.reduce((acc, p) => acc + (p.likes || 0), 0);
    const topEcos = allPosts.slice().sort((a, b) => ((b.likes || 0) + (b.views || 0)) - ((a.likes || 0) + (a.views || 0))).slice(0, 3);
    const afDestacado = (typeof aforismos !== 'undefined' && aforismos.length > 0) ? aforismos[aforismos.length - 1].text : '';
    return {
      totalEcos: allPosts.length,
      totalAforismos: typeof aforismos !== 'undefined' ? aforismos.length : 0,
      totalComentarios,
      totalLikes,
      aforismoDestacado: afDestacado,
      topEcos: topEcos.map(p => ({ titulo: p.title, autor: p.author, likes: p.likes || 0, comentarios: p.comments ? p.comments.length : 0 }))
    };
  }

  function abrirResumenMensual() {
    const isAdmin = typeof currentRole !== 'undefined' && currentRole === 'admin';
    openExtModal(`
      <h2>Resumen <em>Mensual</em></h2>
      <p class="sub">Síntesis de actividad, aforismos destacados y lecturas más resonantes.</p>
      <div class="composer-actions" style="margin-bottom:1rem">
        <button class="btn-primary" id="btnPrevisualizarResumen">Generar vista previa</button>
        ${isAdmin ? '<button class="btn-ghost" id="btnEnviarResumen">📨 Enviar a suscriptores</button>' : ''}
      </div>
      <div id="resumenPreview" style="max-height:420px;overflow:auto;border:1px solid var(--border);border-radius:var(--radius-sm);padding:.5rem"></div>`);

    document.getElementById('btnPrevisualizarResumen').onclick = async () => {
      const box = document.getElementById('resumenPreview');
      box.innerHTML = '<p style="padding:1rem;color:var(--text-dim)">Generando resumen…</p>';
      try {
        const resp = await fetch('/api/resumen-mensual', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accion: 'generar', datos: calcularResumen() })
        });
        const data = await resp.json();
        box.innerHTML = data.html || '<p>No se pudo generar.</p>';
      } catch (e) { box.innerHTML = '<p style="padding:1rem;color:var(--danger)">Error al generar vista previa.</p>'; }
    };

    const btnEnviar = document.getElementById('btnEnviarResumen');
    if (btnEnviar) {
      btnEnviar.onclick = async () => {
        const token = typeof getAdminToken === 'function' ? getAdminToken() : null;
        if (!token) { if (typeof showToast === 'function') showToast('Requiere sesión de administrador'); return; }
        btnEnviar.disabled = true; btnEnviar.textContent = 'Enviando…';
        try {
          const resp = await fetch('/api/resumen-mensual', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ accion: 'enviar', datos: calcularResumen() })
          });
          const data = await resp.json();
          if (!resp.ok) throw new Error(data.error || 'Error enviando');
          if (typeof showToast === 'function') showToast(`📨 Enviado a ${data.enviados || 0} suscriptores`);
        } catch (e) { if (typeof showToast === 'function') showToast('Error: ' + e.message); }
        finally { btnEnviar.disabled = false; btnEnviar.textContent = '📨 Enviar a suscriptores'; }
      };
    }
  }

  /* ============================================
     7. MONTAJE DE UI Y SUSCRIPCIÓN A EVENTOS
     ============================================ */
  function mountUI() {
    const filtersBar = document.getElementById('filtersBar');
    if (filtersBar && !document.getElementById('searchBarExt')) {
      const bar = document.createElement('div');
      bar.id = 'searchBarExt';
      bar.className = 'search-sort-bar';
      bar.innerHTML = `
        <div class="search-box-wrap">
          <span class="search-box-icon">🔍</span>
          <input class="input" id="searchInputExt" placeholder="Buscar por título, concepto o autor…" maxlength="80">
        </div>
        <select class="select sort-select" id="sortSelectExt" aria-label="Ordenar ecos">
          <option value="recientes">Más recientes</option>
          <option value="antiguos">Más antiguos</option>
          <option value="leidos">Más leídos</option>
          <option value="gustados">Más gustados</option>
          <option value="comentados">Más comentados</option>
        </select>`;
      filtersBar.parentNode.insertBefore(bar, filtersBar);
      document.getElementById('searchInputExt').addEventListener('input', e => {
        if (typeof currentSearch !== 'undefined') window.currentSearch = e.target.value;
        currentSearch = e.target.value;
        if (typeof renderPosts === 'function') renderPosts();
      });
      document.getElementById('sortSelectExt').addEventListener('change', e => {
        currentSort = e.target.value;
        if (typeof renderPosts === 'function') renderPosts();
      });
    }

    const nav = document.getElementById('mainNav');
    if (nav && !document.getElementById('btnOraculo')) {
      const buttons = [
        { id: 'btnOraculo', label: '🔮 Oráculo', onClick: abrirOraculo },
        { id: 'btnBiblioteca', label: '📚 Biblioteca', onClick: renderBiblioteca },
        { id: 'btnRanking', label: '🏆 Ranking', onClick: renderRanking },
        { id: 'btnInfluencias', label: '🕸 Red', onClick: renderInfluencias },
        { id: 'btnResumen', label: '📨 Resumen', onClick: abrirResumenMensual }
      ];
      const themeBtn = document.getElementById('themeToggle');
      buttons.forEach(b => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = b.id;
        btn.className = 'view-btn';
        btn.textContent = b.label;
        btn.onclick = b.onClick;
        nav.insertBefore(btn, themeBtn);
      });
    }
    syncAdminNavButtons();
  }

  function syncAdminNavButtons() {
    const nav = document.getElementById('mainNav');
    if (!nav) return;
    const isAdmin = typeof currentRole !== 'undefined' && currentRole === 'admin';
    let btnAnuncio = document.getElementById('btnAnuncioAdmin');
    if (isAdmin && !btnAnuncio) {
      btnAnuncio = document.createElement('button');
      btnAnuncio.type = 'button';
      btnAnuncio.id = 'btnAnuncioAdmin';
      btnAnuncio.className = 'view-btn';
      btnAnuncio.textContent = '📢 Anunciar';
      btnAnuncio.onclick = abrirCrearAnuncio;
      const themeBtn = document.getElementById('themeToggle');
      nav.insertBefore(btnAnuncio, themeBtn);
    } else if (!isAdmin && btnAnuncio) btnAnuncio.remove();
  }

  window.addEventListener('ecos:reader-opened', e => {
    const post = e.detail;
    if (!post) return;
    registrarActividad('lectura');
    ensureReaderContainers();
    renderEmojiBar(post);
    renderExtendedReaderActions(post);
    const aiBox = document.getElementById('extAiBox');
    if (aiBox) { aiBox.style.display = 'none'; aiBox.innerHTML = ''; }
  });

  window.addEventListener('ecos:reader-actions-rendered', e => {
    if (e.detail) renderExtendedReaderActions(e.detail);
  });

  window.addEventListener('ecos:reader-closed', () => {
    if (modoZenActivo) toggleModoZen();
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) window.speechSynthesis.cancel();
  });

  window.addEventListener('ecos:role-changed', () => {
    syncAdminNavButtons();
    renderAnuncios();
  });

  window.ecosFeatures = { registrarActividad, abrirOraculo, renderBiblioteca, renderRanking, abrirResumenMensual };

  aplicarModoPorHora();
  actualizarRacha();
  mountUI();
  cargarAnuncios();
})();
