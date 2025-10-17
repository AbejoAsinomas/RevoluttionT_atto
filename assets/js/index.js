// ../assets/js/index.js
(() => {
  'use strict';

  /* ====== PORTAFOLIO (sin cambios estructurales) ====== */
  const carouselEl = document.getElementById('carouselPortafolio');
  const fsBtn = document.getElementById('carouselFs');

  if (carouselEl) {
    carouselEl.querySelectorAll('.rt-blurframe').forEach(frame => {
      const img = frame.querySelector('img');
      if (img && img.src) frame.style.setProperty('--bg', `url("${img.src}")`);
    });
  }
  function enterFullscreen(target = carouselEl) {
    if (!target) return;
    if (target.requestFullscreen) return target.requestFullscreen();
    if (target.webkitRequestFullscreen) return target.webkitRequestFullscreen();
    if (target.msRequestFullscreen) return target.msRequestFullscreen();
  }
  function exitFullscreen() {
    if (document.exitFullscreen) return document.exitFullscreen();
    if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
    if (document.msExitFullscreen) return document.msExitFullscreen();
  }
  function isFullscreen(target = carouselEl) {
    const el = document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement;
    return el === target;
  }
  function updateFsIcon() {
    if (!fsBtn) return;
    const i = fsBtn.querySelector('i');
    if (!i) return;
    i.className = isFullscreen() ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen';
    fsBtn.setAttribute('aria-label', isFullscreen() ? 'Salir de pantalla completa' : 'Pantalla completa');
  }
  if (fsBtn && carouselEl) {
    fsBtn.addEventListener('click', async () => { try { isFullscreen() ? await exitFullscreen() : await enterFullscreen(); } catch (_) { } updateFsIcon(); });
    ['fullscreenchange', 'webkitfullscreenchange', 'msfullscreenchange'].forEach(ev => {
      document.addEventListener(ev, () => {
        updateFsIcon();
        const bsCarousel = bootstrap.Carousel.getOrCreateInstance(carouselEl);
        const onKey = (e) => { if (e.key === 'ArrowLeft') bsCarousel.prev(); if (e.key === 'ArrowRight') bsCarousel.next(); if (e.key === 'Escape' && isFullscreen()) exitFullscreen(); };
        if (isFullscreen()) { document.addEventListener('keydown', onKey); const off = () => { document.removeEventListener('keydown', onKey); document.removeEventListener(ev, off); }; document.addEventListener(ev, off, { once: true }); }
      });
    });
  }

  /* ====== TIENDA en INDEX: últimos 5 productos ====== */
  document.addEventListener('DOMContentLoaded', initIndexStore);

  async function initIndexStore() {
    const cont = document.querySelector('#tienda');
    const grid = document.getElementById('indexStoreGrid');
    if (!cont || !grid) return;

    grid.innerHTML = `<div class="col-12 text-white-50">Cargando productos…</div>`;

    try {
      const API_BASE = (window.RT_BASE || '').replace(/\/$/, '') + '/api';
      const url = `${API_BASE}/tienda/product_list_public.php?ts=${Date.now()}`;
      const r = await fetch(url, { credentials: 'same-origin' });
      const text = await r.text();
      if (text.trim().startsWith('<')) throw new Error('El endpoint devolvió HTML (404/500). Revisa la ruta BASE.');
      const j = JSON.parse(text);

      if (!j?.ok || !Array.isArray(j.items)) throw new Error(j?.error || 'Respuesta inválida');

      if (!j.items.length) { grid.innerHTML = `<div class="col-12 text-white-50">No hay productos.</div>`; return; }

      grid.innerHTML = j.items.map(p => cardProductoIndex(p)).join('');
      grid.querySelectorAll('.fade-in').forEach((el, i) => { el.style.animationDelay = (i * 40) + 'ms'; el.classList.add('fade-in-active'); });
    } catch (e) {
      console.warn('Index - catálogo público:', e);
      grid.innerHTML = `<div class="col-12 text-warning small">No se pudieron cargar los productos.</div>`;
    }
  }

  function cardProductoIndex(p) {
    const price = new Intl.NumberFormat('es-CO').format(p.price || 0);
    const img = normalizeAssetPath(p.imageFront || '../assets/img/Tienda/1.png');
    const title = escapeHtml(p.title || 'Producto');
    const category = escapeHtml(p.category || '');

    return `
      <div class="col-6 col-md-4 col-lg-3 fade-in"
           data-category="${(p.category || '').toLowerCase()}"
           data-tags="${(p.tags || []).join(' ').toLowerCase()}"
           data-price="${p.price || 0}">
        <div class="product glow-card p-2 h-100">
          <div class="rt-thumb">
            <img src="${img}" alt="${title}" loading="lazy" onerror="this.src='../assets/img/Tienda/1.png'">
          </div>
          <div class="product-body">
            <div class="product-title line-clamp-1">${title}</div>
            <div class="product-sub">${category || '&nbsp;'}</div>
            <div class="product-price">$${price}</div>
          </div>
        </div>
      </div>`;
  }

  function normalizeAssetPath(u) { if (!u) return ''; if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u; return `../${u.replace(/^\.?\/*/, '')}`; }
  function escapeHtml(s = '') { return s.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

  // Inyecta animación si faltara
  (function injectOnce(id, css) {
    if (document.getElementById(id)) return;
    const s = document.createElement('style'); s.id = id; s.textContent = css; document.head.appendChild(s);
  })('index-fade-css', `.fade-in{opacity:0;transform:translateY(6px)}.fade-in-active{animation:fadeInUp .28s ease-out forwards}@keyframes fadeInUp{to{opacity:1;transform:translateY(0)}}`);
})();
