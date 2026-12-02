// Liga a galeria do site ao Supabase (tabela "midias" + bucket "galeria").
// Substitui o antigo armazenamento em localStorage, sem mexer no design.
(function () {
  'use strict';
  const BUCKET = 'galeria';
  const MAX_MB = 50;
  const THUMB_PADRAO = 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80';

  const ok = window.SUPABASE_URL && !/SEU-PROJETO/.test(window.SUPABASE_URL) &&
             window.SUPABASE_ANON_KEY && !/SUA_ANON/.test(window.SUPABASE_ANON_KEY);

  if (!ok || !window.supabase) {
    console.warn('[Supabase] não configurado: preencha js/supabase-config.js');
    window.handleAddNewMedia = async function (e) {
      e.preventDefault();
      showAdminFeedback('Supabase não configurado. Preencha js/supabase-config.js.', true);
    };
    return;
  }

  const sb = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  let logado = false;
  let linhas = [];
  const ids = new Map();       // uuid do banco -> id numérico usado pelo design
  let proximoId = 100000;

  // Remove restos do antigo armazenamento local (itens só visíveis no navegador de quem enviou)
  try { localStorage.removeItem('eeep_videos_praticas'); localStorage.removeItem('eeep_fotos_praticas'); } catch (e) {}

  // ---------- Utilidades ----------
  const esc = (s) => String(s == null ? '' : s).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const urlSegura = (u) => (/^\s*javascript:/i.test(u || '') ? '' : String(u || '').replace(/"/g, '%22'));
  const idAleatorio = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(16).slice(2));
  const idNumerico = (uuid) => { if (!ids.has(uuid)) ids.set(uuid, proximoId++); return ids.get(uuid); };

  function youtubeEmbed(link) {
    const m = String(link || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
    return m ? { embed: 'https://www.youtube.com/embed/' + m[1], id: m[1] } : null;
  }

  // ---------- Conversão linha do banco -> item do design ----------
  function paraItem(r) {
    const base = {
      id: idNumerico(r.id), dbId: r.id, caminho: r.caminho || null, isCustom: logado,
      area: r.area || 'eventos',
      title: esc(r.titulo || r.legenda || 'Sem título'),
      description: esc(r.descricao || '')
    };
    if (r.tipo === 'foto') return Object.assign(base, { imageUrl: urlSegura(r.url) });
    const yt = r.tipo === 'youtube' ? youtubeEmbed(r.url) : null;
    return Object.assign(base, {
      duration: r.tipo === 'youtube' ? 'YouTube' : 'Vídeo',
      thumbnail: yt ? `https://img.youtube.com/vi/${yt.id}/hqdefault.jpg` : THUMB_PADRAO,
      videoUrl: urlSegura(r.url),
      isNativeVideo: r.tipo === 'video'
    });
  }

  function aplicar() {
    const videos = linhas.filter(r => r.tipo !== 'foto').map(paraItem);
    const fotos = linhas.filter(r => r.tipo === 'foto').map(paraItem);
    VIDEOS_PRATICAS.splice(0, VIDEOS_PRATICAS.length, ...videos, ...DEFAULT_VIDEOS);
    FOTOS_PRATICAS.splice(0, FOTOS_PRATICAS.length, ...fotos, ...DEFAULT_FOTOS);
    renderGalleries();
    if (activeDedicatedArea) populateDedicatedView(activeDedicatedArea);
  }

  async function carregar() {
    const { data, error } = await sb.from('midias').select('*').order('criado_em', { ascending: false });
    if (error) { console.error('[Supabase] erro ao carregar:', error.message); return; }
    linhas = data || [];
    aplicar();
  }

  // ---------- Login (injetado no modal de administração) ----------
  const campo = 'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500';
  const form = document.getElementById('media-form');
  const painel = document.createElement('form');
  painel.id = 'sb-login';
  painel.className = 'p-6 space-y-4';
  painel.innerHTML = `
    <div>
      <h4 class="text-sm font-bold text-slate-900">Área restrita do professor</h4>
      <p class="text-xs text-slate-600 mt-1">Entre para enviar ou remover fotos e vídeos. Todos os visitantes podem ver a galeria.</p>
    </div>
    <div id="sb-login-msg" class="hidden p-3 rounded-xl text-xs font-semibold"></div>
    <input id="sb-email" type="email" required autocomplete="username" placeholder="E-mail" class="${campo}">
    <input id="sb-senha" type="password" required autocomplete="current-password" placeholder="Senha" class="${campo}">
    <button id="sb-entrar" type="submit" class="w-full px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all cursor-pointer">Entrar</button>`;
  form.parentNode.insertBefore(painel, form);

  const msgLogin = (t, erro) => {
    const b = document.getElementById('sb-login-msg');
    b.textContent = t;
    b.className = 'p-3 rounded-xl text-xs font-semibold ' + (erro ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200');
    b.classList.toggle('hidden', !t);
  };

  painel.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('sb-entrar');
    btn.disabled = true; msgLogin('');
    const { error } = await sb.auth.signInWithPassword({
      email: document.getElementById('sb-email').value.trim(),
      password: document.getElementById('sb-senha').value
    });
    btn.disabled = false;
    if (error) msgLogin('Não foi possível entrar: ' + error.message, true);
    else { document.getElementById('sb-senha').value = ''; }
  });

  function mostrarEstado() {
    painel.classList.toggle('hidden', logado);
    form.classList.toggle('hidden', !logado);
  }

  // "Limpar itens adicionados" vira "Sair da conta"
  const btnLimpar = document.querySelector('[onclick="clearCustomLocalStorage()"]');
  if (btnLimpar) { btnLimpar.textContent = 'Sair da conta'; btnLimpar.setAttribute('onclick', 'supabaseSair()'); }
  window.supabaseSair = async () => { await sb.auth.signOut(); closeAdminModal(); };

  const abrirOriginal = window.openAdminModal;
  window.openAdminModal = function (area) { abrirOriginal(area); mostrarEstado(); };

  sb.auth.onAuthStateChange((_ev, session) => { logado = !!session; mostrarEstado(); aplicar(); });
  sb.auth.getSession().then(({ data }) => { logado = !!data.session; mostrarEstado(); aplicar(); });

  // ---------- Envio ----------
  function reduzirImagem(file, max = 1600) {
    return new Promise((resolve) => {
      if (!file.type.startsWith('image/') || file.type === 'image/gif') return resolve(file);
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const esc_ = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * esc_); c.height = Math.round(img.height * esc_);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => resolve(b ? new File([b], 'foto.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }

  window.handleAddNewMedia = async function (event) {
    event.preventDefault();
    if (!logado) { mostrarEstado(); return; }
    const tipoForm = document.getElementById('admin-type').value;        // 'video' | 'foto'
    const area = document.getElementById('admin-area').value;
    const titulo = document.getElementById('admin-title').value.trim();
    const descricao = document.getElementById('admin-desc').value.trim();
    const btn = document.getElementById('admin-submit-btn');
    const rotulo = btn.textContent;

    let tipo, url, caminho = null;
    try {
      btn.disabled = true;
      if (mediaSourceMode === 'file') {
        let f = document.getElementById('admin-file-input').files[0];
        if (!f) throw new Error('Selecione uma foto ou vídeo do seu dispositivo.');
        if (f.size > MAX_MB * 1024 * 1024) throw new Error(`Arquivo maior que ${MAX_MB} MB. Para vídeos grandes, use o link do YouTube.`);
        if (tipoForm === 'foto' && !f.type.startsWith('image/')) throw new Error('O arquivo escolhido não é uma imagem.');
        if (tipoForm === 'video' && !f.type.startsWith('video/')) throw new Error('O arquivo escolhido não é um vídeo.');
        btn.textContent = 'Enviando...';
        if (tipoForm === 'foto') f = await reduzirImagem(f);
        const ext = (f.type === 'image/jpeg' ? 'jpg' : (f.name.split('.').pop() || 'bin')).toLowerCase();
        caminho = `${tipoForm === 'foto' ? 'fotos' : 'videos'}/${idAleatorio()}.${ext}`;
        const up = await sb.storage.from(BUCKET).upload(caminho, f, { contentType: f.type, cacheControl: '31536000' });
        if (up.error) throw new Error('Falha no envio: ' + up.error.message);
        url = sb.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
        tipo = tipoForm;
      } else {
        const link = document.getElementById('admin-media-url').value.trim();
        if (!link) throw new Error('Cole o link da foto ou do vídeo.');
        if (/^\s*javascript:/i.test(link)) throw new Error('Link inválido.');
        btn.textContent = 'Salvando...';
        if (tipoForm === 'foto') { tipo = 'foto'; url = link; }
        else {
          const yt = youtubeEmbed(link);
          if (yt) { tipo = 'youtube'; url = yt.embed; }
          else if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(link)) { tipo = 'video'; url = link; }
          else { tipo = 'youtube'; url = link; }   // outro link incorporável (iframe)
        }
      }
      const ins = await sb.from('midias').insert({ tipo, url, caminho, area, titulo, descricao, legenda: titulo });
      if (ins.error) {
        if (caminho) await sb.storage.from(BUCKET).remove([caminho]);
        throw new Error('Falha ao salvar: ' + ins.error.message);
      }
    } catch (err) {
      showAdminFeedback(err.message, true);
      btn.disabled = false; btn.textContent = rotulo;
      return;
    }
    btn.disabled = false; btn.textContent = rotulo;
    switchMainTab(tipoForm === 'foto' ? 'fotos' : 'videos');
    closeAdminModal();
    await carregar();
  };

  // ---------- Exclusão ----------
  window.deleteCustomItem = async function (type, id) {
    if (!logado) return;
    const item = (type === 'video' ? VIDEOS_PRATICAS : FOTOS_PRATICAS).find(i => i.id === id);
    if (!item || !item.dbId) return;
    if (!confirm('Remover este item da galeria?')) return;
    if (item.caminho) await sb.storage.from(BUCKET).remove([item.caminho]);
    const { error } = await sb.from('midias').delete().eq('id', item.dbId);
    if (error) { alert('Não foi possível remover: ' + error.message); return; }
    await carregar();
  };

  carregar();
})();
