/* ==== Revolution Tattoo – Admin shared JS ==== */
(() => {
    'use strict';

    /* ---------- Dropzones con previsualización ---------- */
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
                zone.appendChild(img);
            }
            img.src = url;
            if (empty) empty.style.display = 'none';
        }
        input?.addEventListener('change', e => setPreview(e.target.files?.[0]));

        // DnD
        ['dragenter', 'dragover'].forEach(ev =>
            zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = 'rgba(255,255,255,.45)'; })
        );
        ['dragleave', 'drop'].forEach(ev =>
            zone.addEventListener(ev, e => { e.preventDefault(); zone.style.borderColor = 'rgba(255,255,255,.18)'; })
        );
        zone.addEventListener('drop', e => setPreview(e.dataTransfer?.files?.[0]));
    }
    document.querySelectorAll('.rt-drop').forEach(wireDropzone);

    /* ---------- Botones básicos ---------- */
    document.querySelectorAll('[data-action="cancel"]').forEach(btn => {
        btn.addEventListener('click', () => {
            if (history.length > 1) history.back();
            else window.location.href = 'home.html';
        });
    });

    document.querySelectorAll('form[data-rt="ajax"]').forEach(form => {
        form.addEventListener('submit', e => {
            e.preventDefault();
            const btn = form.querySelector('button[type="submit"]');
            const original = btn?.innerHTML;
            if (btn) { btn.disabled = true; btn.innerText = 'Guardando…'; }
            setTimeout(() => {
                if (btn) { btn.disabled = false; btn.innerHTML = original; }
                const toast = document.createElement('div');
                toast.style.position = 'fixed';
                toast.style.right = '16px';
                toast.style.bottom = '16px';
                toast.style.zIndex = '3000';
                toast.style.padding = '12px 16px';
                toast.style.borderRadius = '12px';
                toast.style.background = 'linear-gradient(135deg,#2aa56a,#1b6a46)';
                toast.style.boxShadow = '0 12px 28px rgba(0,0,0,.38)';
                toast.innerHTML = '<strong>Guardado</strong> ✓ Los cambios han sido aplicados.';
                document.body.appendChild(toast);
                setTimeout(() => toast.remove(), 2200);
            }, 800);
        });
    });

    /* ---------- Listado con selección (portafolio/tienda) ---------- */
    function initSelector(root) {
        if (!root) return;
        let mode = 'idle';
        const btnDel = root.querySelector('[data-mode="delete"]');
        const btnEdit = root.querySelector('[data-mode="edit"]');
        const btnAdd = root.querySelector('[data-mode="add"]');
        const toolbarDefault = root.querySelector('.toolbar-default');
        const toolbarConfirm = root.querySelector('.toolbar-confirm');
        const confirmBtn = root.querySelector('[data-action="confirm"]');
        const exitBtns = root.querySelectorAll('[data-action="exit-mode"]');
        const cards = root.querySelectorAll('.rt-card, .rt-product');

        function setMode(m) {
            mode = m;
            root.dataset.mode = m;
            const selecting = (m === 'delete' || m === 'edit');
            toolbarDefault?.classList.toggle('d-none', selecting);
            toolbarConfirm?.classList.toggle('d-none', !selecting);
            cards.forEach(card => {
                const cb = card.querySelector('.rt-select input[type="checkbox"]');
                if (cb) { cb.checked = false; }
            });
        }

        btnDel?.addEventListener('click', () => setMode('delete'));
        btnEdit?.addEventListener('click', () => setMode('edit'));
        btnAdd?.addEventListener('click', () => {
            const href = root.dataset.addHref;
            if (href) window.location.href = href;
        });

        confirmBtn?.addEventListener('click', () => {
            const selected = [...root.querySelectorAll('.rt-select input:checked')];
            if (mode === 'edit') {
                if (selected.length !== 1) {
                    alert('Selecciona exactamente 1 elemento para editar.'); return;
                }
                const href = root.dataset.editHref;
                if (href) window.location.href = href;
            } else {
                alert(`${selected.length} elemento(s) listos para eliminar.`);
            }
            setMode('idle');
        });

        exitBtns.forEach(b => b.addEventListener('click', () => setMode('idle')));
        setMode('idle');
    }
    document.querySelectorAll('[data-rt="selector"]').forEach(initSelector);

    /* ---------- Logout global (fuera de initAgenda) ---------- */
    function wireLogout() {
        document.querySelectorAll('[data-action="logout"]').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                try {
                    sessionStorage.clear();
                    localStorage.removeItem('rt_edit_item');
                    localStorage.removeItem('rt_edit_item_id');
                } catch (_) { }

                // Overlay (usa tu clase CSS .logout-overlay si la tienes)
                const overlay = document.createElement('div');
                overlay.className = 'logout-overlay';
                overlay.textContent = 'Cerrando sesión…';
                document.body.appendChild(overlay);

                // Enviar cookies en el fetch (credentials)
                try {
                    await fetch('../api/login/auth_logout.php', {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Accept': 'application/json' }
                    });
                } catch (_) { }

                // Redirigir inmediatamente
                window.location.href = 'login.html';
            });
        });
    }
    wireLogout();

    /* ---------- Logout en todos los dispositivos ---------- */
    function wireLogoutAll() {
        document.querySelectorAll('[data-action="logout-all"]').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                e.stopPropagation();

                const overlay = document.createElement('div');
                overlay.className = 'logout-overlay';
                overlay.textContent = 'Cerrando sesión en todos los dispositivos…';
                document.body.appendChild(overlay);

                try {
                    await fetch('../api/login/auth_logout_all.php', {
                        method: 'POST',
                        credentials: 'include',
                        headers: { 'Accept': 'application/json' }
                    });
                } catch (_) { }

                window.location.href = 'login.html';
            });
        });
    }
    wireLogoutAll();


    /* ---------- Agenda (cruz y offcanvas) ---------- */
    function initAgenda() {
        const grid = document.querySelector('.rt-daygrid');
        if (!grid) return;
        const days = [...grid.querySelectorAll('.rt-day')];

        // barras cruz
        const crossX = document.createElement('div');
        const crossY = document.createElement('div');
        crossX.className = 'rt-crossX'; crossY.className = 'rt-crossY';
        grid.appendChild(crossX); grid.appendChild(crossY);

        function selectDay(el) {
            days.forEach(d => d.classList.remove('selected'));
            el.classList.add('selected');

            const r = el.getBoundingClientRect();
            const rg = grid.getBoundingClientRect();
            crossY.style.left = 0;
            crossY.style.right = 0;
            crossY.style.top = (r.top - rg.top + r.height / 2 - 18) + 'px';
            crossY.style.height = '36px';

            crossX.style.top = 0;
            crossX.style.bottom = 0;
            crossX.style.left = (r.left - rg.left + r.width / 2 - 18) + 'px';
            crossX.style.width = '36px';
        }

        days.forEach(d => d.addEventListener('click', () => selectDay(d)));
        if (days[11]) selectDay(days[11]); // marca un día por defecto

        // lista: abre detalle (si la página tiene offcanvas)
        document.querySelectorAll('[data-open="evt-detail"]').forEach(btn => {
            btn.addEventListener('click', () => {
                const off = document.getElementById('evtDetail');
                if (off) { new bootstrap.Offcanvas(off).show(); }
            });
        });

        // botón agregar
        const addBtn = document.getElementById('rtAddEvent');
        addBtn?.addEventListener('click', () => {
            const off = document.getElementById('evtForm');
            if (off) { new bootstrap.Offcanvas(off).show(); }
        });
    }
    initAgenda();
})();
