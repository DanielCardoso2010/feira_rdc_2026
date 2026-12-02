// QR Code do site: gerado automaticamente a partir do endereço da página.
// Se quiser fixar outro endereço, preencha SITE_URL (ex.: 'https://usuario.github.io/repositorio/').
(function () {
  'use strict';
  const SITE_URL = '';

  function enderecoDoSite() {
    if (SITE_URL) return SITE_URL;
    return location.origin + location.pathname.replace(/index\.html$/, '');
  }

  function desenhar(canvas, texto, tamanho) {
    const qr = qrcode(0, 'M');
    qr.addData(texto);
    qr.make();
    const n = qr.getModuleCount(), margem = 2;
    const modulo = Math.max(1, Math.floor(tamanho / (n + margem * 2)));
    const lado = modulo * (n + margem * 2);
    canvas.width = lado; canvas.height = lado;
    const c = canvas.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, lado, lado);
    c.fillStyle = '#0f172a';
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++)
        if (qr.isDark(y, x)) c.fillRect((x + margem) * modulo, (y + margem) * modulo, modulo, modulo);
  }

  const url = enderecoDoSite();
  const locais = location.protocol === 'file:' || /^(localhost|127\.|192\.168\.)/.test(location.hostname);

  const txt = document.getElementById('qr-url');
  if (txt) txt.textContent = locais ? 'Publique o site (GitHub Pages) para o QR Code funcionar nos celulares.' : url;

  try {
    const pequeno = document.getElementById('qr-footer-canvas');
    if (pequeno) desenhar(pequeno, url, 132);
  } catch (e) { console.error('[QR] erro:', e); }

  window.openQrModal = function () {
    const m = document.getElementById('qr-modal');
    if (!m) return;
    try { desenhar(document.getElementById('qr-modal-canvas'), url, 320); } catch (e) { console.error('[QR] erro:', e); }
    document.getElementById('qr-modal-url').textContent = url;
    m.classList.remove('hidden');
  };
  window.closeQrModal = function () {
    const m = document.getElementById('qr-modal');
    if (m) m.classList.add('hidden');
  };
  window.downloadQr = function () {
    const c = document.createElement('canvas');
    desenhar(c, url, 1024);
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'qrcode-feira-das-profissoes-2026.png';
    document.body.appendChild(a); a.click(); a.remove();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.closeQrModal(); });
})();
