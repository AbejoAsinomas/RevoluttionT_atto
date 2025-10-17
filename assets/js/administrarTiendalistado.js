/* ==== Admin Tienda: LISTADO (API + DEBUG + Eventos robustos) ==== */
(() => {
    'use strict';

    const BASE = (window.RT_BASE || '').replace(/\/$/, '');
    const API = `${BASE}/api`;

    // ===== DEBUG =====
    const qs = new URLSearchParams(location.search);
    const DEBUG = qs.get('debug') === '1' || window.RT_DEBUG === true;

    const $ = (s, ctx = document) => ctx.querySelector(s);
    const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
    const log = (...a) => { if (DEBUG) console.log('[RT][Listado]', ...a); };
    const warn = (...a) => { console.warn('[RT][Listado]', ...a); };
    const err = (...a) => { console.error('[RT][Listado]', ...a); };

    // Debug panel
    let dbg = null;
    function mountDebugPanel() {
        if (!DEBUG) return;
        dbg = document.createElement('div');
        dbg.id = 'rtDebugListado';
        Object.assign(dbg.style, {
            position: 'fixed', bottom: '8px', left: '8px', zIndex: '2000',
            background: 'rgba(0,0,0,.75)', color: '#fff', font: '12px/1.3 monospace',
            padding: '10px 12px', borderRadius: '8px', maxWidth: '40vw'
        });
        dbg.innerHTML = '<b>DEBUG Listado</b><div id="rtDbgBody"></div>';
        document.body.appendChild(dbg);
    }
    function dbgSet(html) { if (DEBUG && dbg) $('#rtDbgBody', dbg).innerHTML = html; }

    // ===== DOM =====
    const grid = $('#gridProductos');
    const toastEl = $('#rtToast');
    const toast = toastEl ? new bootstrap.Toast(toastEl) : null;
    const showToast = (msg) => { if (!toast) return; const b = $('.toast-body', toastEl); if (b) b.textContent = msg; toast.show(); };

    const toolbarDefault = $('.toolbar-default');
    const toolbarConfirm = $('.toolbar-confirm');
    const btnAgregar = $('#btnAgregar');
    const btnEditar = $('#btnEditar');
    const btnEliminar = $('#btnEliminar');
    const btnCancelarSeleccion = $('#btnCancelarSeleccion');
    const btnConfirmarEliminar = $('#btnConfirmarEliminar');
    // añade clases de estilo
    btnCancelarSeleccion.classList.add('btn-bulk-cancel');
    btnConfirmarEliminar.classList.add('btn-bulk-confirm');

    if (!grid) warn('No se encontró #gridProductos');
    if (!btnAgregar || !btnEditar || !btnEliminar) warn('Faltan botones en toolbar-default');

    // ===== Data helpers =====
    function fmtPrice(n) { try { return new Intl.NumberFormat('es-CO').format(Number(n || 0)); } catch { return n || 0; } }
    function escHtml(s = '') { return s.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
    function resolveAsset(u) { if (!u) return ''; if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u; return `../${u.replace(/^\.?\/*/, '')}`; }

    let LAST_LIST = [];
    let LAST_ERROR = '';

    async function fetchProductos() {
        const url = `${API}/tienda/product_list.php?ts=${Date.now()}`;
        log('fetchProductos →', url);
        const r = await fetch(url, { credentials: 'include' });
        const t = await r.text();
        log('product_list.php (raw):', t.slice(0, 1200));
        if (t.trim().startsWith('<')) throw new Error('La API devolvió HTML (revisa errores en PHP).');
        let j; try { j = JSON.parse(t); } catch { throw new Error('Respuesta JSON inválida'); }
        const list = j?.items || j?.data || (Array.isArray(j) ? j : null);
        if (!Array.isArray(list)) throw new Error(j?.error || 'Respuesta inesperada de product_list.php');
        LAST_LIST = list;
        return list;
    }

    function card(p) {
        const imgF = resolveAsset(p.imageFront || p.image || '../assets/img/Tienda/1.png');
        const imgB = resolveAsset(p.imageBack || '');
        const title = escHtml(p.title || p.nombre || 'Sin título');
        const price = fmtPrice(p.price ?? p.precio);
        return `
    <div class="col-12 col-sm-6 col-lg-3 product-col" data-id="${p.id}">
      <div class="admin-card position-relative rounded-4 overflow-hidden h-100">
        <figure class="product-figure">
          <img class="img-front" src="${imgF}" alt="${title} - frente" onerror="this.src='../assets/img/Tienda/1.png'">
          <img class="img-back"  src="${imgB}" alt="${title} - reverso" aria-hidden="true">
        </figure>
        <div class="admin-info">
          <h6>${title}</h6>
          <small>$${price}</small>
        </div>
        <button class="select-pill" type="button" aria-label="Seleccionar"></button>
      </div>
    </div>`;
    }

    function render(list) {
        if (!grid) return;
        grid.innerHTML = list.map(card).join('');
        wireCards();
        setMode('default');
        log('render()', { count: list.length });
    }

    function wireCards() {
        // delegación por si el DOM cambia
        grid?.addEventListener('click', (ev) => {
            const pill = ev.target.closest('.select-pill');
            if (pill) {
                pill.classList.toggle('active');
                updateDebug();
                return;
            }
            const fig = ev.target.closest('.product-figure');
            if (fig && matchMedia('(pointer: coarse)').matches) {
                const f = fig.querySelector('.img-front');
                const b = fig.querySelector('.img-back');
                if (!f || !b) return;
                const showBack = getComputedStyle(b).opacity === '0';
                f.style.opacity = showBack ? '0' : '1';
                b.style.opacity = showBack ? '1' : '0';
                f.style.transform = showBack ? 'scale(1.02)' : 'scale(1)';
                b.style.transform = showBack ? 'scale(1)' : 'scale(1.02)';
            }
        }, { passive: true });
    }

    function setMode(mode) {
        const bulk = mode === 'delete';
        toolbarDefault?.classList.toggle('d-none', bulk);
        toolbarConfirm?.classList.toggle('d-none', !bulk);
        $$('.select-pill.active').forEach(p => p.classList.remove('active'));
        updateDebug();
    }

    function selectedIds() {
        return $$('.select-pill.active').map(p => p.closest('[data-id]')?.dataset.id).filter(Boolean);
    }

    // ===== Buttons =====
    function bindButtons() {
        if (btnAgregar) {
            btnAgregar.addEventListener('click', () => {
                const href = `${BASE}/html/administrarTienda.html?mode=add${DEBUG ? '&debug=1' : ''}`;
                log('NAV →', href);
                location.href = href;
            });
        }

        if (btnEditar) {
            btnEditar.addEventListener('click', () => {
                const ids = selectedIds();
                log('Editar → seleccion', ids);
                if (ids.length === 0) return showToast('Selecciona un producto para editar.');
                if (ids.length > 1) return showToast('Solo puedes editar uno a la vez.');
                const href = `${BASE}/html/administrarTienda.html?mode=edit&id=${encodeURIComponent(ids[0])}${DEBUG ? '&debug=1' : ''}`;
                log('NAV →', href);
                location.href = href;
            });
        }

        if (btnEliminar) {
            btnEliminar.addEventListener('click', () => setMode('delete'));
        }

        if (btnCancelarSeleccion) {
            btnCancelarSeleccion.addEventListener('click', () => setMode('default'));
        }

        if (btnConfirmarEliminar) {
            btnConfirmarEliminar.addEventListener('click', async () => {
                const ids = selectedIds();
                log('Eliminar → ids', ids);
                if (!ids.length) return showToast('No hay selección.');
                try {
                    const payload = JSON.stringify({ ids });
                    log('POST /product_delete.php →', payload);
                    const r = await fetch(`${API}/tienda/product_delete.php`, {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Content-Type': 'application/json' },
                        body: payload
                    });
                    const tt = await r.text();
                    log('product_delete.php (raw):', tt);
                    let j; try { j = JSON.parse(tt); } catch { throw new Error('Respuesta inválida al eliminar'); }
                    if (!j?.ok) throw new Error(j?.error || 'No se pudo ocultar.');
                    showToast(`Producto eliminado exitosamente.`);
                    render(await fetchProductos());
                } catch (e) {
                    LAST_ERROR = e?.message || String(e);
                    err(e);
                    showToast(LAST_ERROR);
                    updateDebug();
                } finally {
                    setMode('default');
                }
            });
        }
    }

    // ===== Debug info =====
    function updateDebug() {
        if (!DEBUG) return;
        const ids = selectedIds();
        const user = window.__RT_USER || window.RT_CURRENT_USER || null;
        dbgSet(`
      user: ${user ? (user.name || 'sin-nombre') : 'null'} | role: <b>${user?.role || user?.rol || '-'}</b><br/>
      items: ${LAST_LIST?.length ?? 0} | selected: [${ids.join(', ')}]<br/>
      lastError: ${LAST_ERROR || '(none)'}
    `);
    }

    // ===== Init =====
    document.addEventListener('DOMContentLoaded', async () => {
        mountDebugPanel();
        bindButtons();
        try {
            const list = await fetchProductos();
            render(list);
        } catch (e) {
            LAST_ERROR = e?.message || String(e);
            err(e);
            showToast('No se pudieron cargar los productos.');
            updateDebug();
        }
        $('#y')?.append(new Date().getFullYear());
        updateDebug();
        window.RT_TIENDA_LISTADO = { selectedIds, get items() { return LAST_LIST; } };
    });
})();
