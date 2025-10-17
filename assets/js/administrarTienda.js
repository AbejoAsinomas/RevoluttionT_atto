/* ==== Admin Tienda: FORM (API + DEBUG + Dropzones + FX) ==== */
(() => {
    'use strict';

    const BASE = (window.RT_BASE || '').replace(/\/$/, '');
    const API = `${BASE}/api`;

    // ===== DEBUG =====
    const qs = new URLSearchParams(location.search);
    const DEBUG = qs.get('debug') === '1' || window.RT_DEBUG === true;
    const log = (...a) => { if (DEBUG) console.log('[RT][Form]', ...a); };
    const err = (...a) => console.error('[RT][Form]', ...a);

    const $ = (s, ctx = document) => ctx.querySelector(s);
    const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

    // ===== Toast consistente y con control de tiempo =====
    const toastEl = $('#rtToast');
    const toast = toastEl ? bootstrap.Toast.getOrCreateInstance(toastEl, { autohide: false }) : null;
    function showToast(message, type = 'success', duration = 5000) {
        if (!toastEl) { alert(message); return; }
        toastEl.classList.remove('toast-success', 'toast-warn', 'toast-error');
        toastEl.classList.add(type === 'success' ? 'toast-success' : type === 'warn' ? 'toast-warn' : 'toast-error');
        const body = toastEl.querySelector('.toast-body');
        if (body) body.textContent = message;
        toast.show();
        clearTimeout(toastEl._hideTimer);
        toastEl._hideTimer = setTimeout(() => toast.hide(), duration);
    }

    // ===== Micro-animación de botones =====
    function pulseOnce(btn) {
        if (!btn) return;
        btn.classList.add('btn-anim', 'is-clicking');
        setTimeout(() => btn.classList.remove('is-clicking'), 450);
    }

    // ===== Utilidades =====
    function ensureSelectValue(select, value) {
        if (!select || !value) return;
        const exists = Array.from(select.options).some(o => (o.value || o.textContent).toLowerCase() === String(value).toLowerCase());
        if (!exists) {
            const opt = document.createElement('option');
            opt.value = value; opt.textContent = value;
            select.appendChild(opt);
        }
        select.value = value;
    }

    function setDropPreview(sel, url) {
        if (!url) return;
        const zone = document.querySelector(sel); if (!zone) return;
        let img = zone.querySelector('img.rt-preview');
        if (!img) {
            img = document.createElement('img');
            img.className = 'rt-preview';
            img.style.maxWidth = '100%';
            img.style.display = 'block';
            img.style.borderRadius = '12px';
            zone.appendChild(img);
        }
        img.src = url;
        const empty = zone.querySelector('.rt-empty');
        if (empty) empty.style.display = 'none';
        zone.classList.remove('rt-drop--compact'); // expandir cuando hay imagen
    }

    function resolveAsset(u) {
        if (!u) return '';
        if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u;
        return `../${u.replace(/^\.?\/*/, '')}`;
    }

    // Drag&drop inputs (delegación)
    document.addEventListener('change', (e) => {
        const input = e.target.closest('.rt-drop input[type="file"]');
        if (!input) return;
        const zone = input.closest('.rt-drop'); if (!zone) return;
        const f = input.files?.[0]; if (!f) return;
        const url = URL.createObjectURL(f);
        setDropPreview('#' + zone.id, url);
    });

    // ===== Modo / parámetros =====
    const q = new URLSearchParams(location.search);
    const mode = (q.get('mode') || 'add').toLowerCase();
    const id = q.get('id');

    // ===== API =====
    async function fetchProducto(id) {
        const url = `${API}/tienda/product_get.php?id=${encodeURIComponent(id)}&ts=${Date.now()}`;
        log('GET item:', url);
        const r = await fetch(url, { credentials: 'include' });
        const t = await r.text();
        log('product_get.php (raw):', t.slice(0, 1000));
        if (t.trim().startsWith('<')) throw new Error('La API devolvió HTML (revisa PHP).');
        const j = JSON.parse(t);
        if (!j?.ok || !j.item) throw new Error(j?.error || 'No se pudo obtener el producto');
        return j.item;
    }

    async function upsertProducto(formEl) {
        const fd = new FormData(formEl);

        // normalizar etiqueta
        const etq = (fd.get('etiqueta') || '').toString().split(',').map(s => s.trim()).filter(Boolean).join(', ');
        fd.set('etiqueta', etq);

        // 💡 asegurar que category viaje siempre (select o texto)
        const catSel = $('#categoria');
        if (catSel && !fd.get('category')) fd.set('category', catSel.value || '');

        log('POST upsert fd keys:', Array.from(fd.keys()));
        const r = await fetch(`${API}/tienda/product_upsert.php`, {
            method: 'POST', body: fd, credentials: 'include'
        });
        const t = await r.text();
        log('product_upsert.php (raw):', t.slice(0, 1200));
        if (t.trim().startsWith('<')) throw new Error('La API devolvió HTML (revisa PHP).');
        const j = JSON.parse(t);
        if (!j?.ok) throw new Error(j?.error || 'No se pudo guardar');
        return j;
    }

    // ===== Form filling =====
    function fillForm(p) {
        $('#artworkId').value = p.id || '';
        $('#nombre').value = p.title || '';
        $('#descripcion').value = p.description || '';

        // categoría: garantiza coincidencia y crea opción si no existe
        ensureSelectValue($('#categoria'), p.category || '');

        const tags = Array.isArray(p.tags) ? p.tags.join(', ') : (p.etiqueta || '');
        $('#etiquetas').value = tags;

        const dateVal = (p.createdAt || '').substring(0, 10);
        if (dateVal) $('#fecha').value = dateVal;

        $('#precio').value = Number(p.price || 0);

        setDropPreview('#drop-1', resolveAsset(p.imageFront || p.image || ''));
        setDropPreview('#drop-2', resolveAsset(p.imageBack || ''));
    }

    // ===== Submit =====
    document.addEventListener('submit', async (e) => {
        const form = e.target?.closest('#formProducto');
        if (!form) return;
        e.preventDefault();

        const btn = $('#btnConfirmar');
        const original = btn?.innerHTML;
        try {
            pulseOnce(btn);
            if (btn) { btn.disabled = true; btn.innerHTML = 'Guardando…'; }
            await upsertProducto(form);

            const okMsg = (mode === 'edit')
                ? '✅ Artículo actualizado exitosamente.'
                : '✅ Artículo agregado exitosamente.';
            showToast(okMsg, 'success', 4000);

            const href = `${BASE}/html/administrarTiendaListado.html?saved=1${DEBUG ? '&debug=1' : ''}`;
            log('NAV →', href);
            setTimeout(() => location.href = href, 650);
        } catch (e2) {
            err(e2);
            showToast(e2.message || 'Error al guardar.', 'error', 6000);
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = original; }
        }
    });

    // ===== Cancelar (link ya existente) =====
    document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href="administrarTiendaListado.html"]');
        if (!a) return;
        e.preventDefault();
        pulseOnce(a);
        showToast('⛔ Operación cancelada. No se guardaron cambios.', 'warn', 3500);
        const href = `${BASE}/html/administrarTiendaListado.html${DEBUG ? '?debug=1' : ''}`;
        setTimeout(() => location.href = href, 650);
    });

    // ===== Init =====
    document.addEventListener('DOMContentLoaded', async () => {
        // “Agregar”: dropzones compactas; “Editar”: a tamaño normal
        if (mode === 'add') $$('.rt-drop').forEach(z => z.classList.add('rt-drop--compact'));
        if (mode === 'edit') $$('.rt-drop').forEach(z => z.classList.remove('rt-drop--compact'));

        // estética/animación botones
        $('#btnConfirmar')?.classList.add('btn-anim');
        document.querySelector('a[href="administrarTiendaListado.html"]')?.classList.add('btn-anim');

        // Cargar datos si es edición
        if (mode === 'edit' && id) {
            try {
                const p = await fetchProducto(id);
                fillForm(p);
                log('Edit loaded item:', p);
            } catch (e) {
                err(e);
                showToast(e.message || 'No se pudo cargar el producto', 'error', 6000);
            }
        }
    });
})();
