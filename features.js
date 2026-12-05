 /* ============================================
   ECOS DEL INTERIOR — FEATURES UNIFICADAS (NAV + LECTOR)
   ============================================ */
(function () {
  'use strict';

  const App = window.EcosApp;
  if (!App) return;

  function getLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback)) return Array.isArray(parsed) ? parsed : fallback;
      if (fallback && typeof fallback === 'object') {
        return (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) ? parsed : fallback;
      }
      return parsed;
    } catch (e) {
      return fallback;
    }
  }
  function setLS(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  const style = document.createElement('style');
  style.textContent = `
    body.modo-zen header,body.modo-zen .hero,body.modo-zen .aforismos-panel,body.modo-zen .logos-trama-section,body.modo-zen .app-download-section,body.modo-zen footer,body.modo-zen .anuncios-banner{display:none!important}
    body.modo-zen .overlay.show{background:var(--bg);padding:0}
    body.modo-zen .modal{max-width:740px;max-height:100vh;border:none;box-shadow:none;background:transparent}
    body.modo-zen .reader-cover,body.modo-zen .comments-section,body.modo-zen .reader-stats,body.modo-zen .emoji-bar,body.modo-zen .ai-box{display:none!important}
    body.modo-zen .reader-body{padding:4rem 2rem}
    body.modo-zen .reader-content{font-size:1.18rem;line-height:2.05}

    .tts-controls{display:inline-flex;align-items:center;gap:.3rem;background:var(--bg-soft);border:1px solid var(--border);border-radius:40px;padding:.2rem .55rem}
    .tts-controls button{background:transparent;border:none;color:var(--text-dim);cursor:pointer;font-size:.8rem;padding:.2rem .45rem;border-radius:20px}
    .tts-controls button:hover,.tts-controls button.active{color:var(--accent);background:var(--accent-glow)}

    .emoji-bar{display:flex;gap:.45rem;flex-wrap:wrap;margin:1rem 0 1.4rem;padding:.7rem;background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm)}
    .emoji-btn{background:var(--surface);border:1px solid var(--border);color:var(--text-dim);padding:.35rem .75rem;border-radius:30px;font-size:.82rem;cursor:pointer;display:inline-flex;align-items:center;gap:.35rem}
    .emoji-btn.active{background:var(--accent-glow);border-color:var(--accent);color:var(--accent)}

    .ai-box{margin:1.3rem 0;padding:1.2rem;background:var(--bg-soft);border:1px solid rgba(201,162,39,.4);border-radius:var(--radius-sm);font-size:.94rem;line-height:1.7;position:relative;overflow:hidden}
    .ai-box-header{color:var(--accent);font-size:.78rem;letter-spacing:1.2px;text-transform:uppercase;font-weight:600;margin-bottom:.75rem;padding-bottom:.6rem;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between;gap:.6rem}
    .ai-box-status{display:inline-flex;align-items:center;gap:.45rem}
    .ai-ping-dot{width:7px;height:7px;border-radius:50%;background:var(--accent-soft);position:relative;display:inline-block;flex-shrink:0}
    .ai-ping-dot::after{content:'';position:absolute;inset:-3px;border-radius:50%;border:1.5px solid var(--accent-soft);animation:aiPing 1.5s cubic-bezier(0,0,.2,1) infinite}
    .ai-box-brand{font-family:var(--font-serif);font-style:italic;text-transform:none;letter-spacing:0;font-weight:400;font-size:.76rem;color:var(--text-faint)}
    .ai-box-body{white-space:pre-wrap;font-family:var(--font-serif)}
    .ai-fade-in{animation:aiFadeText .42s ease forwards}

    .ai-loader-wrap{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:1rem .5rem 1.2rem;white-space:normal}
    .ai-loader-field{position:relative;width:112px;height:112px;display:flex;align-items:center;justify-content:center;margin-bottom:.65rem}
    .astrolabe-svg{width:96px;height:96px;overflow:visible;filter:drop-shadow(0 0 12px rgba(201,162,39,.28))}
    .astrolabe-svg .ring-outer-cw{transform-origin:110px 110px;animation:aiSpinCW 18s linear infinite}
    .astrolabe-svg .ring-middle-ccw{transform-origin:110px 110px;animation:aiSpinCCW 11s linear infinite}
    .astrolabe-svg .ring-inner-cw{transform-origin:110px 110px;animation:aiSpinCW 7s linear infinite}
    .astrolabe-svg .aura-pulse{transform-origin:110px 110px;animation:aiBreatheAura 3.2s ease-in-out infinite}
    .astrolabe-svg .eye-pupil{transform-origin:110px 110px;animation:aiPupilFocus 4.5s ease-in-out infinite}
    .astrolabe-svg .radar-wave{transform-origin:110px 110px;animation:aiRadarExpand 3.6s cubic-bezier(.22,1,.36,1) infinite}
    .astrolabe-svg .radar-wave-delayed{transform-origin:110px 110px;animation:aiRadarExpand 3.6s cubic-bezier(.22,1,.36,1) 1.8s infinite}
    .ai-micro-particle{position:absolute;border-radius:50%;background:var(--accent-soft);pointer-events:none;animation:aiFloatUp linear infinite}
    .ai-loader-title{font-family:var(--font-serif);font-size:1rem;font-weight:400;color:var(--accent-soft);margin-bottom:.3rem;line-height:1.4;max-width:440px}
    .ai-loader-sub{font-family:var(--font-serif);font-style:italic;font-size:.84rem;color:var(--text-dim);line-height:1.5;max-width:420px}
    @keyframes aiSpinCW{to{transform:rotate(360deg)}}
    @keyframes aiSpinCCW{to{transform:rotate(-360deg)}}
    @keyframes aiBreatheAura{0%,100%{transform:scale(.9);opacity:.55}50%{transform:scale(1.12);opacity:.95}}
    @keyframes aiPupilFocus{0%,100%{transform:scale(1)}35%{transform:scale(1.18) translate(1.5px,-1px)}70%{transform:scale(.92) translate(-1.5px,1px)}}
    @keyframes aiRadarExpand{0%{transform:scale(.45);opacity:.55}100%{transform:scale(1.22);opacity:0}}
    @keyframes aiFloatUp{0%{transform:translateY(10px) scale(.6);opacity:0}25%{opacity:.85}75%{opacity:.6}100%{transform:translateY(-36px) scale(1.1);opacity:0}}
    @keyframes aiPing{0%{transform:scale(.8);opacity:.9}100%{transform:scale(2.2);opacity:0}}
    @keyframes aiFadeText{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}

    .anuncios-banner{max-width:1500px;margin:0 auto 1.2rem;padding:0 1.5rem}
    .anuncio-card{background:var(--surface);border:1px solid rgba(201,162,39,.45);border-radius:var(--radius-sm);padding:.85rem 1.2rem;margin-bottom:.6rem;display:flex;justify-content:space-between;align-items:center;gap:1rem}
    .anuncio-card h4{font-family:var(--font-serif);font-size:.98rem;font-weight:400;color:var(--accent)}
    .anuncio-card p{font-size:.84rem;color:var(--text-dim)}

    .ext-panel{padding:2rem;max-width:780px}
    .ext-panel h2{font-family:var(--font-serif);font-size:1.55rem;font-weight:400;margin-bottom:.4rem}
    .ext-panel h2 em{color:var(--accent);font-style:italic}
    .ext-panel .sub{color:var(--text-dim);font-size:.88rem;margin-bottom:1.3rem}
    .ext-item{background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm);padding:1rem;margin-bottom:.7rem;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:nowrap}
    .ext-item > :first-child{flex:1;min-width:0;overflow-wrap:break-word}
    .ext-item > button,.ext-item > .btn-ghost{flex-shrink:0;white-space:nowrap}
    .ext-item.ext-item-col{flex-direction:column;align-items:flex-start}
    .ext-item.ext-item-col > :first-child{flex:none;width:100%}
    .debate-meta-strip{display:flex;gap:.55rem;flex-wrap:wrap;margin-bottom:1rem;font-size:.78rem;color:var(--text-dim)}
    .debate-pill{background:var(--bg-soft);border:1px solid var(--border);border-radius:30px;padding:.28rem .75rem}
    .logro-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:.8rem;margin-top:1rem}
    .logro-card{background:var(--bg-soft);border:1px solid var(--border);border-radius:var(--radius-sm);padding:1rem;opacity:.45}
    .logro-card.unlocked{opacity:1;border-color:var(--accent)}
  `;
  document.head.appendChild(style);

  function aplicarModoPorHora() {
    if (localStorage.getItem('ecos_theme_manual') === 'true') return;
    const h = new Date().getHours();
    const tema = h >= 6 && h < 9 ? 'dawn' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
    document.documentElement.setAttribute('data-theme', tema);
    const tt = document.getElementById('themeToggle');
    if (tt) tt.textContent = ['day', 'dawn'].includes(tema) ? '☀️' : '🌙';
  }

  const LOGROS = [
    { id: 'primer_eco', icon: '📖', name: 'Primer Despertar', desc: 'Lee tu primer eco filosófico.' },
    { id: 'cinco_ecos', icon: '🕯️', name: 'Buscador Incansable', desc: 'Lee 5 ecos distintos.' },
    { id: 'comentario', icon: '💬', name: 'Voz en el Silencio', desc: 'Publica un comentario.' },
    { id: 'mapa', icon: '🕸️', name: 'Cartógrafo Interior', desc: 'Explora el Mapa Mental.' },
    { id: 'marcador', icon: '🔖', name: 'Coleccionista', desc: 'Guarda un eco en tu biblioteca.' },
    { id: 'ia', icon: '🏛️', name: 'Aprendiz de Sócrates', desc: 'Usa el análisis filosófico con IA.' }
  ];

  function unlock(id) {
    const list = getLS('ecos_logros', []);
    if (list.includes(id)) return;
    list.push(id);
    setLS('ecos_logros', list);
    const item = LOGROS.find(l => l.id === id);
    if (item) App.showToast(`🏆 Logro: ${item.name}`);
  }

  function actualizarRacha() {
    const hoy = new Date().toISOString().slice(0, 10);
    let r = getLS('ecos_racha', null);
    if (!r || typeof r !== 'object' || typeof r.dias !== 'number') {
      const prevNum = Number(localStorage.getItem('ecos_racha'));
      r = { dias: Number.isFinite(prevNum) && prevNum > 0 ? prevNum : 1, fecha: hoy };
      setLS('ecos_racha', r);
      return r.dias;
    }
    if (r.fecha !== hoy) {
      r.dias = (Number(r.dias) || 0) + 1;
      r.fecha = hoy;
      setLS('ecos_racha', r);
    }
    return r.dias;
  }

  let zen = false;
  function toggleZen() {
    zen = !zen;
    document.body.classList.toggle('modo-zen', zen);
    const b = document.getElementById('btnZen');
    if (b) b.textContent = zen ? '✕ Salir Zen' : '🧘 Modo Zen';
  }

  let ttsRate = 1;
  function toggleTTS() {
    if (!('speechSynthesis' in window)) { App.showToast('Navegador sin soporte de voz'); return; }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      const b = document.getElementById('btnTTS');
      if (b) b.textContent = '🔊 Escuchar';
      return;
    }
    const post = App.getCurrentPost();
    if (!post) return;
    const u = new SpeechSynthesisUtterance(`${post.title}. ${post.content}`);
    u.lang = 'es-ES';
    u.rate = ttsRate;
    u.onend = () => { const b = document.getElementById('btnTTS'); if (b) b.textContent = '🔊 Escuchar'; };
    window.speechSynthesis.speak(u);
    const b = document.getElementById('btnTTS');
    if (b) b.textContent = '⏹ Detener';
  }

  function descargarTarjeta() {
    const post = App.getCurrentPost();
    if (!post) return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1080;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0a0a0c'; ctx.fillRect(0, 0, 1080, 1080);
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 4; ctx.strokeRect(50, 50, 980, 980);
    ctx.fillStyle = '#c9a227'; ctx.font = 'bold 22px sans-serif'; ctx.fillText(post.tag.toUpperCase(), 100, 140);
    ctx.fillStyle = '#e8e6e1'; ctx.font = '44px Georgia, serif';
    const words = post.title.split(' ');
    let line = '', y = 220;
    words.forEach(w => {
      if (ctx.measureText(line + w).width > 860) { ctx.fillText(line, 100, y); line = w + ' '; y += 54; }
      else line += w + ' ';
    });
    ctx.fillText(line, 100, y);
    ctx.fillStyle = '#b5b0a6'; ctx.font = 'italic 28px Georgia, serif';
    const frag = post.content.slice(0, 280) + '…';
    let l2 = '', y2 = y + 100;
    frag.split(/\s+/).forEach(w => {
      if (ctx.measureText(l2 + w).width > 860) { ctx.fillText(l2, 100, y2); l2 = w + ' '; y2 += 42; }
      else l2 += w + ' ';
    });
    ctx.fillText(l2, 100, y2);
    ctx.fillStyle = '#c9a227'; ctx.font = '24px Georgia, serif';
    ctx.fillText(`— ${post.author} · Ecos del Interior`, 100, 970);
    const a = document.createElement('a');
    a.download = `${post.id}.png`; a.href = canvas.toDataURL('image/png'); a.click();
    App.showToast('🖼 Tarjeta descargada');
  }

  const REACCIONES = [
    { id: 'profundo', label: '🌌 Profundo' },
    { id: 'resuena', label: '🔔 Resuena' },
    { id: 'reflexivo', label: '🕯️ Reflexivo' },
    { id: 'conmovedor', label: '💧 Conmovedor' },
    { id: 'paz', label: '🌿 Paz' }
  ];

  function montarExtrasLector(post) {
    if (!post) return;
    unlock('primer_eco');
    if (getLS('ecos_vistos', []).length >= 5) unlock('cinco_ecos');

    const top = document.getElementById('readerExtraTop');
    const bottom = document.getElementById('readerExtraBottom');
    if (top) {
      const allR = getLS('ecos_mis_reacciones', {});
      const myR = Array.isArray(allR[post.id]) ? allR[post.id] : [];
      top.innerHTML = `<div class="emoji-bar">${REACCIONES.map(r => `<button class="emoji-btn ${myR.includes(r.id) ? 'active' : ''}" data-r="${r.id}">${r.label}</button>`).join('')}</div>`;
      top.querySelectorAll('.emoji-btn').forEach(b => {
        b.onclick = () => {
          const all = getLS('ecos_mis_reacciones', {});
          const cur = Array.isArray(all[post.id]) ? all[post.id] : [];
          all[post.id] = cur.includes(b.dataset.r) ? cur.filter(x => x !== b.dataset.r) : [...cur, b.dataset.r];
          setLS('ecos_mis_reacciones', all);
          montarExtrasLector(post);
        };
      });
    }
    if (bottom) bottom.innerHTML = `<div class="ai-box" id="aiResultBox" style="display:none"></div>`;

    const actions = document.getElementById('readerActions');
    if (!actions) return;
    actions.querySelectorAll('.ext-btn').forEach(e => e.remove());

    const guardados = getLS('ecos_marcadores', []);
    const seguidos = getLS('ecos_seguidos', []);
    const items = [
      { id: 'btnZen', text: zen ? '✕ Salir Zen' : '🧘 Modo Zen', fn: toggleZen },
      { id: 'btnSave', text: guardados.includes(post.id) ? '🔖 Guardado' : '🔖 Guardar', fn: () => {
        let g = getLS('ecos_marcadores', []);
        g = g.includes(post.id) ? g.filter(x => x !== post.id) : [...g, post.id];
        setLS('ecos_marcadores', g);
        unlock('marcador');
        montarExtrasLector(post);
        App.showToast(g.includes(post.id) ? '🔖 Guardado en biblioteca' : 'Quitado de biblioteca');
      }},
      { id: 'btnFollow', text: seguidos.includes(post.author) ? '✓ Siguiendo' : `+ Seguir a ${post.author}`, fn: () => {
        let s = getLS('ecos_seguidos', []);
        s = s.includes(post.author) ? s.filter(x => x !== post.author) : [...s, post.author];
        setLS('ecos_seguidos', s);
        montarExtrasLector(post);
      }},
      { id: 'btnPng', text: '🖼 Tarjeta', fn: descargarTarjeta },
      { id: 'btnJun', text: '🌒 Junguiano', fn: () => llamarIA('junguiano', post) },
      { id: 'btnCon', text: '⚡ Tensiones', fn: () => llamarIA('contradicciones', post) },
      { id: 'btnTrd', text: '🌐 Traducir', fn: () => llamarIA('traduccion', post) }
    ];

    const tts = document.createElement('span');
    tts.className = 'tts-controls ext-btn';
    tts.innerHTML = `<button id="btnTTS">🔊 Escuchar</button><button data-rt="0.85">0.85x</button><button data-rt="1" class="active">1x</button><button data-rt="1.25">1.25x</button>`;
    tts.querySelector('#btnTTS').onclick = toggleTTS;
    tts.querySelectorAll('[data-rt]').forEach(b => {
      b.onclick = () => {
        ttsRate = parseFloat(b.dataset.rt);
        tts.querySelectorAll('[data-rt]').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        if (window.speechSynthesis && window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
          toggleTTS();
        }
      };
    });
    actions.appendChild(tts);

    items.forEach(it => {
      const b = document.createElement('button');
      b.id = it.id; b.className = 'action-btn ext-btn'; b.textContent = it.text; b.onclick = it.fn;
      actions.appendChild(b);
    });
  }

  const TITULOS_IA = {
    oraculo: '🔮 Oráculo Filosófico',
    socratico: '🏛 Diálogo Socrático',
    junguiano: '🌒 Análisis Junguiano',
    debates: '🗣 Debates Filosóficos',
    contradicciones: '⚡ Tensiones y Paradojas',
    influencias: '🧭 Genealogía e Influencias',
    traduccion: '🌐 Traducción Literaria (EN)'
  };

  const LOADER_MODOS = {
    influencias: {
      badge: 'Analizando: Influencias',
      title: 'Rastreando corrientes, pensadores y ecos en la historia…',
      sub: 'Buscando los hilos invisibles que conectan esta reflexión con la tradición filosófica.'
    },
    socratico: {
      badge: 'Diálogo: Método Socrático',
      title: 'Afilando preguntas mayéuticas para examinar tus premisas…',
      sub: 'Toda certeza aparente esconde una pregunta aún no formulada.'
    },
    debates: {
      badge: 'Dialéctica: Debates Filosóficos',
      title: 'Analizando los temas en discusión entre todos los ecos…',
      sub: 'Confrontando tesis, matices y diálogos vivos en toda la obra.'
    },
    contradicciones: {
      badge: 'Fricción: Tensiones y Paradojas',
      title: 'Sondeando paradojas y puntos de fricción conceptual…',
      sub: 'Explorando las contradicciones fértiles que habitan en los ecos.'
    },
    oraculo: {
      badge: 'Consulta: Oráculo Filosófico',
      title: 'Consultando la memoria profunda del santuario…',
      sub: 'Tejiendo una respuesta serena desde todos los ecos publicados.'
    },
    junguiano: {
      badge: 'Psique: Lectura Junguiana',
      title: 'Descendiendo hacia los arquetipos y la Sombra…',
      sub: 'Observando los símbolos inconscientes que laten bajo las palabras.'
    },
    traduccion: {
      badge: 'Traducción Literaria',
      title: 'Transponiendo el eco a otra lengua sin perder su cadencia…',
      sub: 'Preservando el pulso filosófico y poético de cada frase.'
    }
  };

  let aiLoaderSeq = 0;
  function construirCargadorIA(modo) {
    aiLoaderSeq += 1;
    const uid = aiLoaderSeq;
    const meta = LOADER_MODOS[modo] || {
      badge: `Analizando: ${modo}`,
      title: 'Consultando la mente filosófica…',
      sub: 'Tejiendo relaciones entre las ideas de Ecos del Interior.'
    };
    const particulas = Array.from({ length: 10 }, (_, idx) => {
      const size = (1.4 + ((idx * 7) % 16) / 10).toFixed(1);
      const left = 16 + ((idx * 19) % 80);
      const top = 28 + ((idx * 23) % 62);
      const dur = (3.1 + ((idx * 13) % 24) / 10).toFixed(2);
      const delay = (((idx * 11) % 32) / 10).toFixed(2);
      return `<span class="ai-micro-particle" style="width:${size}px;height:${size}px;left:${left}px;top:${top}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
    }).join('');

    return `
      <div class="ai-box-header">
        <span class="ai-box-status">
          <span class="ai-ping-dot"></span>
          <span>✦ ${App.escapeHtml(meta.badge)}</span>
        </span>
        <span class="ai-box-brand">Ecos del Interior</span>
      </div>
      <div class="ai-box-body">
        <div class="ai-loader-wrap">
          <div class="ai-loader-field">
            ${particulas}
            <svg class="astrolabe-svg" viewBox="0 0 220 220" aria-hidden="true">
              <defs>
                <radialGradient id="coreAuraGrad_${uid}" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="#f3cf65" stop-opacity="0.45"/>
                  <stop offset="45%" stop-color="#c9a227" stop-opacity="0.16"/>
                  <stop offset="75%" stop-color="#8b6fc0" stop-opacity="0.08"/>
                  <stop offset="100%" stop-color="#0a0a0c" stop-opacity="0"/>
                </radialGradient>
                <linearGradient id="goldStrokeGrad_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#f3cf65"/>
                  <stop offset="50%" stop-color="#c9a227"/>
                  <stop offset="100%" stop-color="#8b6fc0"/>
                </linearGradient>
              </defs>
              <circle cx="110" cy="110" r="96" fill="url(#coreAuraGrad_${uid})" class="aura-pulse"/>
              <circle cx="110" cy="110" r="82" fill="none" stroke="#c9a227" stroke-width="1" class="radar-wave"/>
              <circle cx="110" cy="110" r="82" fill="none" stroke="#8b6fc0" stroke-width="1" class="radar-wave-delayed"/>
              <g class="ring-outer-cw">
                <circle cx="110" cy="110" r="92" fill="none" stroke="#c9a227" stroke-width="1.35" stroke-dasharray="7 6" opacity="0.85"/>
                <circle cx="110" cy="110" r="84" fill="none" stroke="var(--border)" stroke-width="1"/>
                <polygon points="110,12 114,20 106,20" fill="#e0b84a"/>
                <polygon points="110,208 114,200 106,200" fill="#e0b84a"/>
                <polygon points="12,110 20,106 20,114" fill="#e0b84a"/>
                <polygon points="208,110 200,106 200,114" fill="#e0b84a"/>
                <circle cx="175" cy="45" r="2.4" fill="#8b6fc0"/>
                <circle cx="175" cy="175" r="2.4" fill="#8b6fc0"/>
                <circle cx="45" cy="175" r="2.4" fill="#8b6fc0"/>
                <circle cx="45" cy="45" r="2.4" fill="#8b6fc0"/>
              </g>
              <g class="ring-middle-ccw">
                <polygon points="110,42 169,144 51,144" fill="none" stroke="#e0b84a" stroke-width="1.2" opacity="0.7"/>
                <polygon points="110,178 51,76 169,76" fill="none" stroke="#8b6fc0" stroke-width="1.2" opacity="0.78"/>
                <circle cx="110" cy="110" r="64" fill="none" stroke="url(#goldStrokeGrad_${uid})" stroke-width="1" stroke-dasharray="3 5" opacity="0.65"/>
              </g>
              <g class="ring-inner-cw">
                <circle cx="110" cy="110" r="42" fill="none" stroke="#c9a227" stroke-width="1.1" stroke-dasharray="14 6 2 6" opacity="0.75"/>
              </g>
              <g>
                <path d="M 74 110 Q 110 82 146 110 Q 110 138 74 110 Z" fill="var(--bg-soft, #121216)" stroke="#e0b84a" stroke-width="1.7"/>
                <circle cx="110" cy="110" r="14" fill="none" stroke="#c9a227" stroke-width="1.5"/>
                <circle cx="110" cy="110" r="10" fill="rgba(139,111,192,.25)" stroke="#8b6fc0" stroke-width="1"/>
                <g class="eye-pupil">
                  <circle cx="110" cy="110" r="5" fill="#f3cf65"/>
                  <circle cx="112.5" cy="107.5" r="1.6" fill="#ffffff"/>
                </g>
              </g>
            </svg>
          </div>
          <div class="ai-loader-title">${App.escapeHtml(meta.title)}</div>
          <div class="ai-loader-sub">${App.escapeHtml(meta.sub)}</div>
        </div>
      </div>`;
  }

  function construirCorpusEcos(lista, incluirComentarios = true, maxTotalChars = 12500) {
    if (!Array.isArray(lista) || lista.length === 0) return '';
    const perEcoMax = Math.max(150, Math.min(340, Math.floor(maxTotalChars / Math.max(1, lista.length)) - 90));
    let out = '';
    for (const p of lista) {
      const comments = incluirComentarios && Array.isArray(p.comments) && p.comments.length
        ? '\n  Comentarios (' + p.comments.length + '): ' + p.comments.slice(-4).map(c => `${c.author || 'Lector'}: "${String(c.text || '').slice(0, 120)}"`).join(' | ')
        : '';
      const bloque = `• ${p.title} [${p.tag || 'filosofía'} · por ${p.author || 'Anónimo'}]: ${(p.content || '').slice(0, perEcoMax)}${comments}\n\n`;
      if (out.length + bloque.length > maxTotalChars) break;
      out += bloque;
    }
    return out.trim();
  }

  function formatearResultadoIA(raw) {
    const text = String(raw || '').trim();
    if (!text) return 'Sin respuesta.';
    if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
      try {
        const obj = JSON.parse(text);
        if (Array.isArray(obj.preguntas)) {
          return obj.preguntas.map((q, i) => `${i + 1}. ${q}`).join('\n\n');
        }
        if (obj.arquetipo) {
          return `ARQUETIPO DOMINANTE\n${obj.arquetipo}\n\nLA SOMBRA PROYECTADA\n${obj.sombra || ''}\n\nCAMINO DE INTEGRACIÓN\n${obj.integracion || ''}`.trim();
        }
        if (Array.isArray(obj.contradicciones)) {
          return obj.contradicciones.length
            ? obj.contradicciones.map(c => `⚡ ${c.frase || ''}\n${c.explicacion || ''}`).join('\n\n')
            : 'No se detectaron contradicciones marcadas.';
        }
        if (obj.tema || obj.resumen) {
          return `${obj.tema ? `🗣 ${obj.tema}\n\n` : ''}${obj.resumen || ''}`.trim();
        }
      } catch (e) {}
    }
    return text;
  }

  function renderResultadoIA(box, tituloHtml, texto) {
    const header = box.querySelector('.ai-box-header');
    const body = box.querySelector('.ai-box-body');
    if (header) {
      header.innerHTML = `<span class="ai-box-status"><span>${tituloHtml}</span></span><span class="ai-box-brand">Ecos del Interior</span>`;
    }
    if (body) {
      body.textContent = texto;
      body.classList.remove('ai-fade-in');
      void body.offsetWidth;
      body.classList.add('ai-fade-in');
    }
  }

  function esUsuarioConIA() {
    const role = App.getRole();
    return role === 'admin' || role === 'writer';
  }

  async function obtenerTokenIA() {
    const role = App.getRole();
    if (role === 'admin') {
      return App.getAdminToken() || '';
    }
    if (role === 'writer' && App.supabase?.auth?.getSession) {
      try {
        const { data } = await App.supabase.auth.getSession();
        return data?.session?.access_token || '';
      } catch {}
    }
    return '';
  }

  function mostrarAvisoAccesoIA(titulo = 'Consultas a la IA') {
    abrirModalExt(`
      <h2>Acceso <em>restringido</em></h2>
      <p class="sub">${App.escapeHtml(titulo)} está disponible únicamente para <b>escritores registrados</b> o el <b>administrador</b>.</p>
      <p style="font-size:.9rem;color:var(--text-dim);line-height:1.65;margin-bottom:1.2rem">Inicia sesión con tu cuenta de escritor o crea una cuenta gratuita para consultar a la inteligencia artificial de Ecos del Interior.</p>
      <div class="composer-actions">
        <button type="button" class="btn-primary" id="btnIaGoAuth">Iniciar sesión / Crear cuenta</button>
        <button type="button" class="btn-ghost" onclick="window._closeExt()">Entendido</button>
      </div>`);
    const goAuth = document.getElementById('btnIaGoAuth');
    if (goAuth) {
      goAuth.onclick = () => {
        cerrarModalExt();
        if (typeof App.openAuthModal === 'function') App.openAuthModal('login');
      };
    }
  }

  async function llamarIA(modo, post, targetId = 'aiResultBox', opts = {}) {
    if (!esUsuarioConIA()) {
      mostrarAvisoAccesoIA(TITULOS_IA[modo] || 'Consultas a la IA');
      return;
    }
    unlock('ia');
    const box = document.getElementById(targetId);
    if (!box) return;
    const tituloModo = TITULOS_IA[modo] || `Análisis filosófico (${modo})`;
    box.style.display = 'block';
    box.innerHTML = construirCargadorIA(modo);
    try {
      const token = await obtenerTokenIA();
      if (!token) {
        renderResultadoIA(box, `✦ ${App.escapeHtml(tituloModo)} · Aviso`, 'Tu sesión ha expirado. Inicia sesión nuevamente como escritor o administrador para consultar a la IA.');
        return;
      }
      const todosLosEcos = App.getPosts();
      const ecosPayload = opts.omitirEcosContexto ? [] : todosLosEcos.slice(0, 30).map(p => ({
        titulo: p.title,
        categoria: p.tag,
        autor: p.author,
        resumen: (p.content || '').slice(0, 180),
        comentarios: (p.comments || []).slice(-3).map(c => `${c.author || 'Lector'}: ${String(c.text || '').slice(0, 90)}`)
      }));
      const resp = await fetch('/api/ai-features', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + token
        },
        body: JSON.stringify({
          mode: modo,
          modo,
          titulo: post.title || '',
          contenido: post.content || '',
          extra: opts.extra || '',
          ecos: ecosPayload
        })
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.error) {
        renderResultadoIA(box, `✦ ${App.escapeHtml(tituloModo)} · Aviso`, data.error || 'No se pudo completar el análisis.');
        return;
      }
      renderResultadoIA(box, `✦ ${App.escapeHtml(tituloModo)}`, formatearResultadoIA(data.resultado));
    } catch (e) {
      renderResultadoIA(box, `✦ ${App.escapeHtml(tituloModo)} · Error`, 'Error de conexión con IA.');
    }
  }

  let extModal = null;
  function abrirModalExt(html) {
    if (!extModal) {
      extModal = document.createElement('div');
      extModal.className = 'overlay';
      extModal.onclick = e => { if (e.target === extModal) cerrarModalExt(); };
      document.body.appendChild(extModal);
    }
    extModal.innerHTML = `<div class="modal ext-panel"><button class="modal-close" onclick="window._closeExt()">✕</button>${html}</div>`;
    extModal.classList.add('show');
  }
  function cerrarModalExt() { if (extModal) extModal.classList.remove('show'); }
  window._closeExt = cerrarModalExt;

  /* Modal genérico para herramientas de IA desde la barra superior */
  function abrirHerramientaIA({ tituloHtml, subtitulo, modo, btnTexto, permitirTodos = false }) {
    if (!esUsuarioConIA()) {
      mostrarAvisoAccesoIA(TITULOS_IA[modo] || 'Consultas a la IA');
      return;
    }
    const posts = App.getPosts();
    abrirModalExt(`
      <h2>${tituloHtml}</h2>
      <p class="sub">${subtitulo}</p>
      <div class="field">
        <label>Elige un eco para analizar</label>
        <select class="select" id="iaPostSelect">
          ${permitirTodos ? '<option value="__ALL__">✦ Obra completa (todos los ecos publicados)</option>' : ''}
          ${posts.map(p => `<option value="${App.escapeHtml(p.id)}">${App.escapeHtml(p.title)}</option>`).join('')}
        </select>
      </div>
      <button class="btn-primary" id="iaRunBtn">${btnTexto}</button>
      <div class="ai-box" id="iaModalBox" style="display:block">
        <div class="ai-box-header">✦ Resultado</div>
        <div class="ai-box-body">Iniciando análisis…</div>
      </div>`);

    const run = () => {
      const val = document.getElementById('iaPostSelect').value;
      if (val === '__ALL__') {
        const corpus = construirCorpusEcos(posts, true, 9000);
        llamarIA(modo, { title: 'Obra completa: Ecos del Interior', content: corpus }, 'iaModalBox', { omitirEcosContexto: true });
      } else {
        const chosen = posts.find(p => p.id === val);
        if (chosen) llamarIA(modo, chosen, 'iaModalBox');
      }
    };
    document.getElementById('iaRunBtn').onclick = run;
    run();
  }

  function abrirSocratico() {
    abrirHerramientaIA({
      tituloHtml: 'Diálogo <em>Socrático</em>',
      subtitulo: 'Cuestionamiento mayéutico y preguntas que desafían los supuestos de cada eco.',
      modo: 'socratico',
      btnTexto: '🏛 Generar preguntas socráticas'
    });
  }

  function abrirDebates() {
    if (!esUsuarioConIA()) {
      mostrarAvisoAccesoIA(TITULOS_IA.debates);
      return;
    }
    const posts = App.getPosts();
    const totalComentarios = posts.reduce((acc, p) => acc + (p.comments?.length || 0), 0);
    const totalAutores = new Set(posts.map(p => p.author || 'Anónimo')).size;
    const categorias = ['filosofía', 'psique', 'existencia', 'voluntad', 'conciencia'];

    abrirModalExt(`
      <h2><em>Debates</em> Filosóficos</h2>
      <p class="sub">Analiza los grandes temas en discusión, tesis opuestas y diálogos vivos a través de todos los ecos publicados y sus comentarios.</p>
      <div class="debate-meta-strip">
        <span class="debate-pill">📜 ${posts.length} ecos publicados</span>
        <span class="debate-pill">💬 ${totalComentarios} comentarios</span>
        <span class="debate-pill">✍️ ${totalAutores} ${totalAutores === 1 ? 'voz' : 'voces'}</span>
      </div>
      <div class="field">
        <label>Alcance del debate colectivo</label>
        <select class="select" id="debateScopeSelect">
          <option value="__ALL__">✦ Todos los ecos publicados (panorama completo)</option>
          ${categorias.map(c => {
            const count = posts.filter(p => p.tag === c).length;
            const label = c.charAt(0).toUpperCase() + c.slice(1);
            return `<option value="${c}">Todos los ecos de ${label} (${count})</option>`;
          }).join('')}
        </select>
      </div>
      <button class="btn-primary" id="debateRunBtn">🗣 Analizar debates en todos los ecos</button>
      <div class="ai-box" id="debateModalBox" style="display:block">
        <div class="ai-box-header">✦ Debates Filosóficos</div>
        <div class="ai-box-body">Iniciando análisis global de los ecos…</div>
      </div>`);

    const runDebate = () => {
      const scope = document.getElementById('debateScopeSelect').value;
      const seleccionados = scope === '__ALL__' ? posts : posts.filter(p => p.tag === scope);
      if (seleccionados.length === 0) {
        const box = document.getElementById('debateModalBox');
        if (box) box.querySelector('.ai-box-body').textContent = 'No hay ecos publicados en esta categoría todavía.';
        return;
      }
      const corpus = construirCorpusEcos(seleccionados, true, 9500);
      const tituloAnalisis = scope === '__ALL__'
        ? `Todos los ecos publicados (${seleccionados.length} ecos)`
        : `Todos los ecos de ${scope} (${seleccionados.length} ecos)`;
      llamarIA('debates', { title: tituloAnalisis, content: corpus }, 'debateModalBox', { omitirEcosContexto: true });
    };

    document.getElementById('debateRunBtn').onclick = runDebate;
    runDebate();
  }

  function abrirTensiones() {
    abrirHerramientaIA({
      tituloHtml: '<em>Tensiones</em> y Paradojas',
      subtitulo: 'Explora las contradicciones internas y puntos de fricción conceptual entre los ecos.',
      modo: 'contradicciones',
      btnTexto: '⚡ Detectar tensiones',
      permitirTodos: true
    });
  }

  function abrirInfluencias() {
    abrirHerramientaIA({
      tituloHtml: 'Genealogía e <em>Influencias</em> Filosóficas',
      subtitulo: 'La IA rastrea qué corrientes filosóficas, pensadores y figuras históricas resuenan detrás de los ecos.',
      modo: 'influencias',
      btnTexto: '🧭 Analizar influencias',
      permitirTodos: true
    });
  }

  function abrirMenciones() {
    const posts = App.getPosts();
    const aforismos = App.getAforismos();
    const mapaAutores = {};
    posts.forEach(p => {
      const a = p.author || 'Anónimo';
      if (!mapaAutores[a]) mapaAutores[a] = [];
      mapaAutores[a].push(p);
    });

    abrirModalExt(`
      <h2><em>Menciones</em> y Ecos Cruzados</h2>
      <p class="sub">Autores, citas fundacionales y vínculos entre reflexiones de la comunidad.</p>
      <div class="field">
        <input class="input" id="mencionFilter" placeholder="Filtrar menciones por autor, título o palabra clave…">
      </div>
      <div id="mencionesBody"></div>`);

    const renderMenciones = (q = '') => {
      const term = q.trim().toLowerCase();
      const body = document.getElementById('mencionesBody');
      if (!body) return;

      const autoresHtml = Object.entries(mapaAutores)
        .filter(([autor, list]) => !term || autor.toLowerCase().includes(term) || list.some(p => p.title.toLowerCase().includes(term)))
        .map(([autor, list]) => `
          <div class="ext-item ext-item-col">
            <div><b>✍️ ${App.escapeHtml(autor)}</b> · <span style="font-size:.8rem;color:var(--accent)">${list.length} ecos publicados</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:.4rem;margin-top:.5rem">
              ${list.map(p => `<button class="chip" onclick="window._closeExt();EcosApp.openReader('${App.escapeHtml(p.id)}')">${App.escapeHtml(p.title.split(':')[0])}</button>`).join('')}
            </div>
          </div>`).join('');

      const citasHtml = aforismos
        .filter(a => !term || a.text.toLowerCase().includes(term) || (a.sourceTitle || '').toLowerCase().includes(term))
        .slice(-8).reverse()
        .map(a => `
          <div class="ext-item ext-item-col">
            <div style="font-family:var(--font-serif);font-style:italic">“${App.escapeHtml(a.text)}”</div>
            <div style="font-size:.76rem;color:var(--text-faint);margin-top:.3rem">✦ Mención en: ${App.escapeHtml(a.sourceTitle || 'Ecos del Interior')}</div>
          </div>`).join('');

      body.innerHTML = `
        <h3 style="font-family:var(--font-serif);font-weight:400;margin:.8rem 0 .6rem">Voces y Autores</h3>
        ${autoresHtml || '<p style="color:var(--text-faint)">Sin coincidencias.</p>'}
        <h3 style="font-family:var(--font-serif);font-weight:400;margin:1.2rem 0 .6rem">Aforismos y Citas Destacadas</h3>
        ${citasHtml || '<p style="color:var(--text-faint)">Sin menciones.</p>'}`;
    };

    renderMenciones();
    document.getElementById('mencionFilter').oninput = e => renderMenciones(e.target.value);
  }

  function abrirOraculo() {
    if (!esUsuarioConIA()) {
      mostrarAvisoAccesoIA(TITULOS_IA.oraculo);
      return;
    }
    abrirModalExt(`
      <h2>Oráculo <em>Filosófico</em></h2>
      <p class="sub">Formula una pregunta existencial y la IA responderá desde los ecos publicados.</p>
      <div class="field"><textarea class="textarea" id="oraculoQ" placeholder="Escribe aquí tu inquietud filosófica…"></textarea></div>
      <button class="btn-primary" id="oraculoGo">Consultar al Oráculo</button>
      <div class="ai-box" id="oraculoBox" style="display:none"></div>`);
    document.getElementById('oraculoGo').onclick = () => {
      const q = document.getElementById('oraculoQ').value.trim();
      if (q) llamarIA('oraculo', { title: 'Consulta al Oráculo', content: q }, 'oraculoBox');
    };
  }

  function abrirBiblioteca() {
    const guardados = App.getPosts().filter(p => getLS('ecos_marcadores', []).includes(p.id));
    const logros = getLS('ecos_logros', []);
    abrirModalExt(`
      <h2>Tu <em>Biblioteca</em> & Logros</h2>
      <p class="sub">🔥 Racha: ${actualizarRacha()} días · 🏆 ${logros.length}/${LOGROS.length} logros</p>
      <h3 style="font-family:var(--font-serif);font-weight:400;margin-bottom:.7rem">Ecos guardados (${guardados.length})</h3>
      ${guardados.length === 0 ? '<p style="color:var(--text-faint);margin-bottom:1.2rem">Aún no has guardado ecos.</p>' :
        guardados.map(p => `<div class="ext-item"><span>${App.escapeHtml(p.title)}</span><button class="btn-ghost" onclick="window._closeExt();EcosApp.openReader('${App.escapeHtml(p.id)}')">Leer</button></div>`).join('')}
      <h3 style="font-family:var(--font-serif);font-weight:400;margin:1.2rem 0 .7rem">Insignias</h3>
      <div class="logro-grid">${LOGROS.map(l => `<div class="logro-card ${logros.includes(l.id) ? 'unlocked' : ''}"><div>${l.icon}</div><b>${l.name}</b><p style="font-size:.78rem;color:var(--text-dim)">${l.desc}</p></div>`).join('')}</div>`);
  }

  function abrirRanking() {
    const top = App.getPosts().slice().sort((a, b) => ((b.likes || 0) + (b.views || 0)) - ((a.likes || 0) + (a.views || 0))).slice(0, 8);
    abrirModalExt(`
      <h2>Salón de <em>Resonancia</em></h2>
      <p class="sub">Los ecos más leídos y valorados.</p>
      ${top.map((p, i) => `<div class="ext-item"><div><b>#${i + 1} ${App.escapeHtml(p.title)}</b><div style="font-size:.78rem;color:var(--text-faint)">${App.escapeHtml(p.author)} · ❤ ${p.likes || 0} · 👁 ${p.views || 0}</div></div><button class="btn-ghost" onclick="window._closeExt();EcosApp.openReader('${App.escapeHtml(p.id)}')">Abrir</button></div>`).join('')}`);
  }

  function abrirResumen() {
    const isAdmin = App.getRole() === 'admin';
    if (!isAdmin) {
      App.showToast('La sección de resumen es exclusiva para el administrador.');
      return;
    }
    abrirModalExt(`
      <h2>Resumen <em>Mensual</em></h2>
      <p class="sub">Síntesis de actividad y aforismo destacado del mes.</p>
      <div class="composer-actions" style="margin-bottom:1rem">
        <button class="btn-primary" id="btnPrevRes">Generar vista previa</button>
        ${isAdmin ? '<button class="btn-ghost" id="btnSendRes">📨 Enviar a suscriptores</button>' : ''}
      </div>
      <div id="resBox" style="max-height:400px;overflow:auto"></div>`);
    const buildPayload = () => {
      const all = App.getPosts(), afs = App.getAforismos();
      const now = new Date();
      const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      const destacados = all.slice().sort((a, b) => ((b.likes || 0) + (b.views || 0)) - ((a.likes || 0) + (a.views || 0))).slice(0, 3);
      return {
        mes: meses[now.getMonth()],
        anio: now.getFullYear(),
        totalEcos: all.length,
        totalComentarios: all.reduce((s, p) => s + (p.comments?.length || 0), 0),
        autoresActivos: new Set(all.map(p => p.author || 'Anónimo')).size,
        aforismoTop: afs.length ? afs[afs.length - 1].text : '',
        ecosDestacados: destacados
      };
    };
    document.getElementById('btnPrevRes').onclick = async () => {
      const box = document.getElementById('resBox');
      box.innerHTML = 'Generando…';
      const r = await fetch('/api/resumen-mensual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ accion: 'generar', datos: buildPayload() }) });
      const d = await r.json();
      box.innerHTML = d.html || 'Error';
    };
    const sendBtn = document.getElementById('btnSendRes');
    if (sendBtn) sendBtn.onclick = async () => {
      const r = await fetch('/api/resumen-mensual', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + App.getAdminToken() }, body: JSON.stringify({ accion: 'enviar', datos: buildPayload() }) });
      const d = await r.json();
      const enviadosCount = Array.isArray(d.enviados) ? d.enviados.filter(x => x.ok).length : (d.enviados || 0);
      App.showToast(r.ok ? `Enviado a ${enviadosCount} suscriptores` : (d.error || 'Error'));
    };
  }

  async function cargarAnuncios() {
    const mount = document.getElementById('anunciosMount');
    if (!mount || !App.supabase) return;
    try {
      let res = await App.supabase.from('announcements').select('*').eq('active', true).order('created_at', { ascending: false });
      if (res.error) {
        res = await App.supabase.from('announcements').select('*').order('created_at', { ascending: false });
      }
      const data = res.data;
      if (!data || data.length === 0) { mount.innerHTML = ''; return; }
      const isAdmin = App.getRole() === 'admin';
      mount.innerHTML = `<div class="anuncios-banner">${data.map(a => {
        const icon = a.priority === 'urgente' ? '🔔' : a.priority === 'destacado' ? '✦' : '📢';
        const texto = a.content ?? a.message ?? '';
        return `<div class="anuncio-card"><div><h4>${icon} ${App.escapeHtml(a.title || 'Anuncio')}</h4><p>${App.escapeHtml(texto)}</p></div>${isAdmin ? `<button class="btn-ghost" title="Eliminar anuncio" onclick="window._delAnuncio('${App.escapeHtml(a.id)}')">✕</button>` : ''}</div>`;
      }).join('')}</div>`;
    } catch (e) {
      console.warn('Error cargando anuncios:', e);
    }
  }
  window._delAnuncio = async id => {
    try {
      await App.adminAction('delete_announcement', { id });
      await cargarAnuncios();
      App.showToast('Anuncio eliminado');
    } catch (e) {
      App.showToast('Error al eliminar anuncio: ' + (e.message || 'error'));
    }
  };

  function abrirCrearAnuncio() {
    abrirModalExt(`
      <h2>Publicar <em>Anuncio</em></h2>
      <p class="sub">El anuncio aparecerá destacado en la parte superior para todos los lectores.</p>
      <form id="anuncioForm">
        <div class="field"><label>Título</label><input class="input" id="anTit" placeholder="Ej. Nueva reflexión colectiva…" maxlength="120" required></div>
        <div class="field"><label>Prioridad</label>
          <select class="select" id="anPri">
            <option value="normal">📢 Normal</option>
            <option value="destacado">✦ Destacado</option>
            <option value="urgente">🔔 Importante</option>
          </select>
        </div>
        <div class="field"><label>Mensaje</label><textarea class="textarea" id="anMsg" placeholder="Escribe el mensaje del anuncio…" maxlength="600" required></textarea></div>
        <div id="anErr" style="color:var(--danger);font-size:.84rem;min-height:1.2em;margin-bottom:.7rem"></div>
        <div class="composer-actions" style="margin-top:.5rem">
          <button type="submit" class="btn-primary" id="anGo">📢 Publicar anuncio</button>
          <button type="button" class="btn-ghost" onclick="window._closeExt()">Cancelar</button>
        </div>
      </form>`);
    document.getElementById('anuncioForm').onsubmit = async (ev) => {
      ev.preventDefault();
      const errEl = document.getElementById('anErr');
      const btn = document.getElementById('anGo');
      const title = document.getElementById('anTit').value.trim();
      const content = document.getElementById('anMsg').value.trim();
      const priority = document.getElementById('anPri').value || 'normal';
      errEl.textContent = '';
      if (!title || !content) {
        errEl.textContent = 'Por favor escribe un título y un mensaje.';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Publicando…';
      try {
        await App.adminAction('create_announcement', { title, content, priority });
        cerrarModalExt();
        await cargarAnuncios();
        App.showToast('📢 Anuncio publicado');
      } catch (e) {
        errEl.textContent = e.message || 'No se pudo publicar el anuncio.';
        App.showToast('Error: ' + (e.message || 'No se pudo publicar el anuncio'));
      } finally {
        btn.disabled = false;
        btn.textContent = '📢 Publicar anuncio';
      }
    };
  }

  /* Sonido ambiental suave tipo lluvia (Web Audio API, activo en toda la página) */
  let rainCtx = null;
  let rainMaster = null;
  let rainNodes = [];
  let rainBuffer = null;
  let rainPlaying = false;
  let rainStopTimer = null;

  function actualizarBtnLluvia() {
    const btn = document.getElementById('btnLluvia');
    if (!btn) return;
    btn.classList.toggle('active', rainPlaying);
    btn.textContent = rainPlaying ? '🌧 Lluvia · On' : '🌧 Lluvia';
    btn.title = rainPlaying ? 'Silenciar sonido ambiental de lluvia' : 'Activar sonido ambiental suave de lluvia';
  }

  function limpiarNodosLluvia(nodes) {
    nodes.forEach(n => {
      try { n.stop(); } catch {}
      try { n.disconnect(); } catch {}
    });
  }

  function detenerLluviaInmediato() {
    if (rainStopTimer) {
      clearTimeout(rainStopTimer);
      rainStopTimer = null;
    }
    const estabaSonando = rainPlaying || rainNodes.length > 0;
    rainPlaying = false;
    actualizarBtnLluvia();
    if (rainCtx && rainMaster) {
      try {
        const now = rainCtx.currentTime;
        rainMaster.gain.cancelScheduledValues(now);
        rainMaster.gain.setValueAtTime(0, now);
      } catch {}
    }
    if (rainNodes.length) {
      const nodesToStop = rainNodes.slice();
      rainNodes = [];
      limpiarNodosLluvia(nodesToStop);
    }
    if (estabaSonando && rainCtx && rainCtx.state === 'running') {
      try { rainCtx.suspend(); } catch {}
    }
  }

  function iniciarLluvia() {
    if (rainStopTimer) {
      clearTimeout(rainStopTimer);
      rainStopTimer = null;
    }
    if (rainNodes.length) {
      limpiarNodosLluvia(rainNodes.splice(0));
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      App.showToast('Tu navegador no soporta audio ambiental.');
      return;
    }
    try {
      if (!rainCtx) rainCtx = new AudioCtx();
      if (rainCtx.state === 'suspended') rainCtx.resume();
    } catch (e) {
      App.showToast('No se pudo activar el audio ambiental.');
      return;
    }

    // Buffer de ruido rosa suave de 6 segundos en bucle continuo (se genera una sola vez)
    const sampleRate = rainCtx.sampleRate;
    if (!rainBuffer || rainBuffer.sampleRate !== sampleRate) {
      const length = sampleRate * 6;
      rainBuffer = rainCtx.createBuffer(2, length, sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = rainBuffer.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
          b6 = white * 0.115926;
          data[i] = pink;
        }
        // Crossfade suave en los bordes para bucle sin saltos
        const fadeSamples = Math.floor(sampleRate * 0.3);
        for (let i = 0; i < fadeSamples; i++) {
          const t = i / fadeSamples;
          data[i] = data[i] * t + data[length - fadeSamples + i] * (1 - t);
        }
      }
    }
    const buffer = rainBuffer;

    const src = rainCtx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const hp = rainCtx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 130;

    const lp = rainCtx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 980;
    lp.Q.value = 0.5;

    // Modulación muy lenta y orgánica como lluvia suave cayendo
    const lfo = rainCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = rainCtx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    rainMaster = rainCtx.createGain();
    rainMaster.gain.setValueAtTime(0.0001, rainCtx.currentTime);
    rainMaster.gain.exponentialRampToValueAtTime(0.11, rainCtx.currentTime + 1.2);

    src.connect(hp);
    hp.connect(lp);
    lp.connect(rainMaster);
    rainMaster.connect(rainCtx.destination);

    src.start();
    lfo.start();
    rainNodes = [src, lfo];
    rainPlaying = true;
    actualizarBtnLluvia();
    App.showToast('🌧 Sonido ambiental activado');
  }

  function detenerLluvia() {
    rainPlaying = false;
    actualizarBtnLluvia();
    if (rainStopTimer) {
      clearTimeout(rainStopTimer);
      rainStopTimer = null;
    }
    if (rainCtx && rainMaster) {
      const now = rainCtx.currentTime;
      try {
        rainMaster.gain.cancelScheduledValues(now);
        rainMaster.gain.setValueAtTime(Math.max(rainMaster.gain.value, 0.0001), now);
        rainMaster.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
      } catch {}
      const nodesToStop = rainNodes.slice();
      rainNodes = [];
      rainStopTimer = setTimeout(() => {
        rainStopTimer = null;
        limpiarNodosLluvia(nodesToStop);
        if (!rainPlaying && rainCtx && rainCtx.state === 'running') {
          try { rainCtx.suspend(); } catch {}
        }
      }, 480);
    }
  }

  function toggleLluvia() {
    if (rainPlaying) detenerLluvia();
    else iniciarLluvia();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rainPlaying) detenerLluviaInmediato();
  });
  window.addEventListener('pagehide', detenerLluviaInmediato);
  window.addEventListener('beforeunload', detenerLluviaInmediato);
  document.addEventListener('freeze', detenerLluviaInmediato);

  function irADescargarApp() {
    const sec = document.getElementById('descargarApp');
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function montarNav() {
    const nav = document.getElementById('mainNav');
    const themeBtn = document.getElementById('themeToggle');
    if (!nav || !themeBtn) return;
    [
      { id: 'btnOraculo', text: '🔮 Oráculo', fn: abrirOraculo },
      { id: 'btnSocratico', text: '🏛 Socrático', fn: abrirSocratico },
      { id: 'btnDebates', text: '🗣 Debates', fn: abrirDebates },
      { id: 'btnTensiones', text: '⚡ Tensiones', fn: abrirTensiones },
      { id: 'btnInfluencias', text: '🧭 Influencias', fn: abrirInfluencias },
      { id: 'btnMenciones', text: '🔖 Menciones', fn: abrirMenciones },
      { id: 'btnBiblioteca', text: '📚 Biblioteca', fn: abrirBiblioteca },
      { id: 'btnRanking', text: '🏆 Ranking', fn: abrirRanking },
      { id: 'btnLluvia', text: '🌧 Lluvia', fn: toggleLluvia },
      { id: 'btnAppMovil', text: '📱 App', fn: irADescargarApp }
    ].forEach(b => {
      if (!document.getElementById(b.id)) {
        const el = document.createElement('button');
        el.id = b.id; el.className = 'view-btn'; el.textContent = b.text; el.onclick = b.fn;
        nav.insertBefore(el, themeBtn);
      }
    });
    actualizarBtnLluvia();
    const enAppNativa = /EcosDelInteriorApp/i.test(navigator.userAgent || '') ||
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    const appNavBtn = document.getElementById('btnAppMovil');
    if (appNavBtn) appNavBtn.style.display = enAppNativa ? 'none' : '';
    const isAdmin = App.getRole() === 'admin';
    let resBtn = document.getElementById('btnResumen');
    if (isAdmin && !resBtn) {
      resBtn = document.createElement('button');
      resBtn.id = 'btnResumen'; resBtn.className = 'view-btn'; resBtn.textContent = '📨 Resumen'; resBtn.onclick = abrirResumen;
      nav.insertBefore(resBtn, themeBtn);
    } else if (!isAdmin && resBtn) resBtn.remove();

    let anBtn = document.getElementById('btnAnunciar');
    if (isAdmin && !anBtn) {
      anBtn = document.createElement('button');
      anBtn.id = 'btnAnunciar'; anBtn.className = 'view-btn'; anBtn.textContent = '📢 Anunciar'; anBtn.onclick = abrirCrearAnuncio;
      nav.insertBefore(anBtn, themeBtn);
    } else if (!isAdmin && anBtn) anBtn.remove();
  }

  window.addEventListener('ecos:reader-opened', e => montarExtrasLector(e.detail));
  window.addEventListener('ecos:reader-actions-rendered', e => montarExtrasLector(e.detail));
  window.addEventListener('ecos:reader-closed', () => {
    if (zen) toggleZen();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  });
  window.addEventListener('ecos:comment-added', () => unlock('comentario'));
  window.addEventListener('ecos:map-opened', () => unlock('mapa'));
  window.addEventListener('ecos:role-changed', () => { montarNav(); cargarAnuncios(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarModalExt(); });

  aplicarModoPorHora();
  actualizarRacha();
  montarNav();
  cargarAnuncios();
  if (App.getCurrentPost()) montarExtrasLector(App.getCurrentPost());
})();