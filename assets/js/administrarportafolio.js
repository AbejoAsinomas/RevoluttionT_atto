/* ==== Revolution Tattoo – Administrar Tienda (Editar/Agregar) ==== */
(() => {
    'use strict';

    // ---------- Helpers ----------
    function esDateToISO(str) {
        const MES = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
        const m = (str || '').toLowerCase().match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})/i);
        if (!m) return '';
        const d = String(m[1]).padStart(2, '0');
        const mm = String(MES[m[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '')] || '').padStart(2, '0');
        const yy = m[3];
        return (mm ? `${yy}-${mm}-${d}` : '');
    }
    function ensureSelectValue(select, value) {
        if (!select || !value) return;
        const exists = Array.from(select.options).some(o => o.value.toLowerCase() === String(value).toLowerCase());
        if (!exists) { const opt = document.createElement('option'); opt.value = value; opt.textContent = value; select.appendChild(opt); }
        select.value = value;
    }
    function setDropPreview(dropSelector, imageUrl) {
        if (!imageUrl) return;
        const zone = document.querySelector(dropSelector);
        if (!zone) return;
        let img = zone.querySelector('img.rt-preview');
        if (!img) {
            img = document.createElement('img');
            img.className = 'rt-preview';
            img.alt = 'Vista previa';
            img.style.maxWidth = '100%';
            img.style.display = 'block';
            img.style.borderRadius = '12px';
            zone.appendChild(img);
        }
        img.src = imageUrl;
        const empty = zone.querySelector('.rt-empty');
        if (empty) empty.style.display = 'none';
    }
    function readFileAsDataURL(inputEl) {
        return new Promise(resolve => {
            const f = inputEl?.files?.[0];
            if (!f) return resolve(null);
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result);
            fr.onerror = () => resolve(null);
            fr.readAsDataURL(f);
        });
    }
    function wireDropzone(zone) {
        const input = zone.querySelector('input[type="file"]');
        const empty = zone.querySelector('.rt-empty');
        function setPreview(file) {
            if (!file || !file.type?.startsWith('image/')) return;
            const url = URL.createObjectURL(file);
            let img = zone.querySelector('img.rt-preview');
            if (!img) {
                img = document.createElement('img');
                img.className = 'rt-preview';
                img.alt = 'Vista previa';
                img.style.maxWidth = '100%';
                img.style.display = 'block';
                img.style.borderRadius = '12px';
                zone.appendChild(img);
            }
            img.src = url;
            if (empty) empty.style.display = 'none';
        }
        input?.addEventListener('change', e => setPreview(e.target.files?.[0]));
        ['dragenter', 'dragover'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = 'rgba(255,255,255,.45)'; }));
        ['dragleave', 'drop'].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = 'rgba(255,255,255,.18)'; }));
        zone.addEventListener('drop', e => setPreview(e.dataTransfer?.files?.[0]));
    }
    function toastOk(msg = 'Guardado ✓ Los cambios han sido aplicados.') {
        const toast = document.createElement('div');
        toast.style.position = 'fixed'; toast.style.right = '16px'; toast.style.bottom = '16px'; toast.style.zIndex = '3000';
        toast.style.padding = '12px 16px'; toast.style.borderRadius = '12px';
        toast.style.background = 'linear-gradient(135deg,#2aa56a,#1b6a46)'; toast.style.boxShadow = '0 12px 28px rgba(0,0,0,.38)'; toast.style.color = '#fff';
        toast.innerHTML = `<strong>${msg}</strong>`;
        document.body.appendChild(toast); setTimeout(() => toast.remove(), 2200);
    }

    // ---------- Contexto ----------
    const params = new URLSearchParams(location.search);
    const mode = params.get('mode') || 'add';
    const idQS = params.get('id') ?? localStorage.getItem('rt_edit_item_id');

    let data = null;
    try { const raw = localStorage.getItem('rt_edit_item'); if (raw) data = JSON.parse(raw); } catch { }
    if (!data && idQS && Array.isArray(window.galleryProducts)) {
        // fallback si existiera un array global
        data = window.galleryProducts.find(a => String(a.id) === String(idQS)) || null;
    }

    // ---------- UI: Dropzones ----------
    document.querySelectorAll('.rt-drop').forEach(wireDropzone);

    // ---------- Cargar datos si EDIT ----------
    if (mode === 'edit' && data) {
        document.getElementById('artworkId')?.setAttribute('value', data.id ?? '');
        const nombreEl = document.getElementById('nombre'); if (nombreEl) nombreEl.value = data.title || '';
        const descEl = document.getElementById('descripcion'); if (descEl) descEl.value = data.description || '';
        const catSel = document.getElementById('categoria');
        if (catSel) {
            const map = { 'orejas': 'Orejas', 'boca': 'Boca', 'facial': 'Facial', 'blackwork': 'Blackwork', 'realismo': 'Realismo', 'geométrico': 'Geométrico', 'geometrico': 'Geométrico', 'fine line': 'Fine line', 'tradicional': 'Tradicional', 'floral': 'Floral', 'gótico': 'Gótico', 'gotico': 'Gótico', 'oriental': 'Oriental' };
            const raw = (data.category || '').toString(); const normalized = map[raw.toLowerCase()] || data.category || '';
            ensureSelectValue(catSel, normalized);
        }
        const tagsEl = document.getElementById('etiquetas');
        if (tagsEl) tagsEl.value = Array.isArray(data.tags) ? data.tags.join(', ') : (data.tags || '');
        const fechaEl = document.getElementById('fecha');
        if (fechaEl) {
            const iso = /^\d{4}-\d{2}-\d{2}$/.test(data.date || '') ? data.date : esDateToISO(data.date);
            if (iso) fechaEl.value = iso;
        }
        const autorEl = document.getElementById('autor'); if (autorEl) autorEl.value = data.author || 'Revolution Tattoo';
        setDropPreview('#drop-1', data.imageFront || data.image || '');
        setDropPreview('#drop-2', data.imageBack || '');
    }

    // ---------- Botones ----------
    const form = document.querySelector('form[data-rt="ajax"]');
    const btnCancelar = document.getElementById('btnCancelar');
    const btnConfirmar = document.getElementById('btnConfirmar');

    btnCancelar?.addEventListener('click', (e) => {
        e.preventDefault();
        const salir = confirm('¿Deseas cancelar los cambios y volver?');
        if (!salir) return;
        localStorage.removeItem('rt_edit_item');
        localStorage.removeItem('rt_edit_item_id');
        if (history.length > 1) history.back();
        else location.href = 'administrarPortafolioListado.html';
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nombre = document.getElementById('nombre')?.value.trim();
        if (!nombre) return alert('El nombre es obligatorio.');

        const btn = btnConfirmar; const original = btn?.innerHTML;
        if (btn) { btn.disabled = true; btn.innerText = 'Guardando…'; }

        // imágenes nuevas (si se cargaron); sino reutiliza lo existente
        const newFront = await readFileAsDataURL(document.getElementById('imagen1'));
        const newBack = await readFileAsDataURL(document.getElementById('imagen2'));

        // Construye payload
        let id = Number(document.getElementById('artworkId')?.value);
        if (!id) id = window.rtStore?.nextId() || Date.now();

        const payload = {
            id,
            title: nombre,
            description: document.getElementById('descripcion')?.value || '',
            category: document.getElementById('categoria')?.value || '',
            tags: (document.getElementById('etiquetas')?.value || '')
                .split(',')
                .map(t => t.replace(/^#/, '').trim())
                .filter(Boolean),
            date: document.getElementById('fecha')?.value || '',
            author: document.getElementById('autor')?.value || 'Revolution Tattoo',
            imageFront: newFront ?? (data?.imageFront || data?.image || ''),
            imageBack: newBack ?? (data?.imageBack || '')
            // price: (agrega campo al form si lo usas)
        };

        try {
            window.rtStore?.upsert(payload);         // <— GUARDA LOCAL
            localStorage.setItem('rt_last_saved_item', JSON.stringify(payload)); // opcional, para debug
            localStorage.removeItem('rt_edit_item');  // limpia estado
            localStorage.removeItem('rt_edit_item_id');

            toastOk();
            setTimeout(() => location.href = 'administrarPortafolioListado.html', 900);
        } catch (err) {
            console.error(err);
            alert('Ocurrió un error al guardar.');
        } finally {
            if (btn) { btn.disabled = false; btn.innerHTML = original; }
        }
    });

})();
