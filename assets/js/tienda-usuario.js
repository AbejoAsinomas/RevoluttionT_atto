// Tienda usuario: igual al diseño requerido, pero cargando productos desde la API
(() => {
    'use strict';
    const $ = (s, ctx = document) => ctx.querySelector(s);
    const $$ = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));

    /* ---------- NAVBAR FX ---------- */
    const navbar = $('.navbar-custom');
    const onScroll = () => {
        const y = window.scrollY || document.documentElement.scrollTop;
        if (y > 80) {
            navbar.style.backgroundColor = 'rgba(14,14,14,.9)';
            navbar.style.backdropFilter = 'blur(8px)';
            navbar.style.borderBottomColor = 'rgba(255,255,255,.08)';
        } else {
            navbar.style.backgroundColor = 'transparent';
            navbar.style.backdropFilter = 'none';
            navbar.style.borderBottomColor = 'transparent';
        }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    /* ---------- HAMBURGUESA + SIDE MENU ---------- */
    const menuBtn = $('#menuToggle');
    const sideMenu = $('#sideMenu');
    const overlay = $('#menuOverlay');

    const openMenu = () => {
        if (!menuBtn || !sideMenu) return;
        menuBtn.classList.add('active');
        sideMenu.classList.add('active');
        if (overlay) overlay.hidden = false;
        document.body.classList.add('menu-open');
        menuBtn.setAttribute('aria-expanded', 'true');
        sideMenu.setAttribute('aria-hidden', 'false');
    };
    const closeMenu = () => {
        if (!menuBtn || !sideMenu) return;
        menuBtn.classList.remove('active');
        sideMenu.classList.remove('active');
        if (overlay) overlay.hidden = true;
        document.body.classList.remove('menu-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        sideMenu.setAttribute('aria-hidden', 'true');
    };
    const toggleMenu = () => sideMenu?.classList.contains('active') ? closeMenu() : openMenu();
    menuBtn?.addEventListener('click', toggleMenu);
    overlay?.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sideMenu?.classList.contains('active')) closeMenu(); });

    /* ---------- ELEMENTOS UI ---------- */
    const grid = $('.products-grid');
    const pager = $('#pager');
    const emptyState = $('#emptyState');
    const filterPills = $$('.filter-pill');
    const catCards = $$('.cat-card');
    const searchInput = $('#search');
    const clearBtn = $('#clearSearch');
    const sortBySel = $('#sortBy');
    const pageSizeSel = $('#pageSize');

    /* ---------- ESTADO ---------- */
    let currentFilter = 'all';
    let currentQuery = '';
    let sortBy = sortBySel ? sortBySel.value : 'name-asc';
    let pageSize = pageSizeSel ? (parseInt(pageSizeSel.value, 10) || 12) : 12;
    let currentPage = 1;

    // Catálogo en memoria (llenado desde la API)
    let catalog = [];

    const normalize = (s = '') => s.toString().toLowerCase()
        .normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();

    /* ---------- CARGA DESDE API ---------- */
    (async function loadCatalog() {
        if (!grid) return;
        grid.innerHTML = `<div class="col-12 text-white-50">Cargando productos…</div>`;
        try {
            const API_BASE = (window.RT_BASE || '').replace(/\/$/, '') + '/api';
            const url = `${API_BASE}/tienda/product_list_public.php?all=1&ts=${Date.now()}`;
            const r = await fetch(url, { credentials: 'same-origin' });
            const text = await r.text();
            if (text.trim().startsWith('<')) throw new Error('Endpoint devolvió HTML (404/500). Revisa RT_BASE y la ruta de /api.');
            const j = JSON.parse(text);
            if (!j?.ok || !Array.isArray(j.items)) throw new Error(j?.error || 'Respuesta inválida');

            catalog = j.items;
            renderCardsFromCatalog(catalog);
            initObserversAndFlip();
            applyAll(); // filtros/orden/paginación
        } catch (err) {
            console.warn('Tienda - no se pudieron cargar productos:', err);
            grid.innerHTML = `<div class="col-12 text-warning small">No se pudieron cargar los productos.</div>`;
        }
    })();

    // Dibuja tarjetas siguiendo TU diseño (producto-card)
    function renderCardsFromCatalog(items) {
        if (!grid) return;
        const money = new Intl.NumberFormat('es-CO');

        grid.innerHTML = items.map(p => {
            const title = escapeHtml(p.title || 'Producto');
            const catText = escapeHtml(p.category || ''); // visible
            const priceN = Number(p.price || 0);
            const price = money.format(priceN);
            const imgF = normAsset(p.imageFront || '../assets/img/Tienda/1.png');
            const imgB = normAsset(p.imageBack || '');

            // NOTA: para que las píldoras "Orejas / Boca / Facial / Lengua" funcionen,
            // el backend debería suministrar una etiqueta/campo consistente. Si no existe,
            // dejamos data-category vacío y esas píldoras actuarán como "Todo".
            const dataCategory = (p.tags || []).map(t => normalize(t)).join(' '); // usa tags si vienen

            return `
        <div class="col-12 col-sm-6 col-lg-3 product-col"
             data-category="${dataCategory}"
             data-tags="${dataCategory}"
             data-price="${priceN}">
          <article class="card product-card h-100">
            <figure class="product-figure">
              <img class="product-img front" src="${imgF}" alt="${title}"
                   ${imgB ? `data-img-back="${imgB}"` : ''} onerror="this.src='../assets/img/Tienda/1.png'">
              ${imgB ? `<img class="product-img back" src="${imgB}" alt="${title} (vista 2)" aria-hidden="true">` : ''}
            </figure>
            <div class="card-body position-relative">
              <h5 class="product-title mb-1">${title}</h5>
              <div class="product-subtitle">${catText || '&nbsp;'}</div>
              <div class="product-price">$${price}</div>
            </div>
          </article>
        </div>`;
        }).join('');
    }

    function initObserversAndFlip() {
        const io = new IntersectionObserver((entries) => {
            entries.forEach((e, i) => {
                if (e.isIntersecting) {
                    setTimeout(() => e.target.classList.add('fade-in-up'), i * 60);
                    io.unobserve(e.target);
                }
            });
        }, { threshold: .12, rootMargin: '0px 0px -8% 0px' });

        $$('.product-col', grid).forEach(c => io.observe(c));

        // Precarga y flip táctil
        $$('.product-img.front', grid).forEach(front => {
            const back = front.dataset.imgBack || front.getAttribute('data-img-back');
            if (back) { const img = new Image(); img.src = back; }
        });
        $$('.product-card', grid).forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const r = card.getBoundingClientRect();
                card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
                card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
            }, { passive: true });

            if (!window.matchMedia('(hover: hover)').matches) {
                let flipped = false;
                card.addEventListener('click', () => {
                    flipped = !flipped;
                    const front = card.querySelector('.product-img.front');
                    const back = card.querySelector('.product-img.back');
                    if (front && back) {
                        front.style.opacity = flipped ? '0' : '1';
                        back.style.opacity = flipped ? '1' : '0';
                    }
                });
            }
        });
    }

    /* ---------- FILTRAR / ORDEN / PAGINAR (idéntico a tu UX) ---------- */
    const getAllCols = () => $$('.product-col', grid || document);

    function matchesFilter(el) {
        if (currentFilter === 'all') return true;
        const cats = (el.dataset.category || '').split(/\s+/);
        return cats.includes(currentFilter);
    }
    function matchesSearch(el) {
        if (!currentQuery) return true;
        const title = el.querySelector('.product-title')?.textContent || '';
        const tags = el.dataset.tags || '';
        return normalize(`${title} ${tags}`).includes(currentQuery);
    }
    function getName(el) { return normalize(el.querySelector('.product-title')?.textContent || ''); }
    function getPrice(el) { const n = Number(el.dataset.price || 0); return Number.isFinite(n) ? n : 0; }

    function sortList(list) {
        const [key, dir] = (sortBy || 'name-asc').split('-');
        const sign = dir === 'asc' ? 1 : -1;
        return list.sort((a, b) => {
            if (key === 'price') return (getPrice(a) - getPrice(b)) * sign;
            if (getName(a) < getName(b)) return -1 * sign;
            if (getName(a) > getName(b)) return 1 * sign;
            return 0;
        });
    }

    function slicePage(list) {
        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / pageSize));
        if (currentPage > totalPages) currentPage = totalPages;

        const start = (currentPage - 1) * pageSize;
        const end = start + pageSize;
        const pageItems = list.slice(start, end);

        renderPager(totalPages);
        return pageItems;
    }

    function renderPager(totalPages) {
        if (!pager) return;
        pager.innerHTML = '';
        const makeItem = (label, page, disabled = false, active = false) => {
            const li = document.createElement('li');
            li.className = `page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}`;
            const a = document.createElement('a');
            a.className = 'page-link';
            a.href = '#productos';
            a.textContent = label;
            a.addEventListener('click', (e) => {
                e.preventDefault();
                if (disabled) return;
                currentPage = page;
                applyAll(false); // no reset page
            });
            li.appendChild(a);
            return li;
        };

        if (totalPages <= 1) { pager.classList.add('invisible'); return; }
        pager.classList.remove('invisible');

        pager.appendChild(makeItem('«', Math.max(1, currentPage - 1), currentPage === 1));
        const windowSize = 7;
        let start = Math.max(1, currentPage - Math.floor(windowSize / 2));
        let end = Math.min(totalPages, start + windowSize - 1);
        if (end - start + 1 < windowSize) start = Math.max(1, end - windowSize + 1);
        for (let i = start; i <= end; i++) pager.appendChild(makeItem(String(i), i, false, i === currentPage));
        pager.appendChild(makeItem('»', Math.min(totalPages, currentPage + 1), currentPage === totalPages));
    }

    function applyAll(resetPage = true) {
        const items = getAllCols();
        if (!items.length) return;

        if (resetPage) currentPage = 1;

        const filtered = items.filter(el => matchesFilter(el) && matchesSearch(el));
        emptyState?.classList.toggle('d-none', filtered.length !== 0);

        const ordered = sortList(filtered);
        ordered.forEach(node => grid?.appendChild(node));

        const pageItems = slicePage(ordered);

        items.forEach(el => el.classList.add('d-none'));
        pageItems.forEach(el => el.classList.remove('d-none'));

        clearBtn?.classList.toggle('d-none', currentQuery.length === 0);
    }

    /* ---------- EVENTOS ---------- */
    filterPills.forEach(btn => {
        btn.addEventListener('click', () => {
            filterPills.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter || 'all';
            applyAll();
            document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    catCards.forEach(card => {
        card.addEventListener('click', () => {
            const f = card.dataset.filter || 'all';
            currentFilter = f;
            filterPills.forEach(b => b.classList.toggle('active', (b.dataset.filter || 'all') === f));
            applyAll();
            document.getElementById('productos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });
    searchInput?.addEventListener('input', () => { currentQuery = normalize(searchInput.value); applyAll(); });
    clearBtn?.addEventListener('click', () => {
        if (!searchInput) return;
        searchInput.value = ''; currentQuery = ''; applyAll(); searchInput.focus();
    });
    sortBySel?.addEventListener('change', () => { sortBy = sortBySel.value; applyAll(false); });
    pageSizeSel?.addEventListener('change', () => { pageSize = parseInt(pageSizeSel.value, 10) || 12; applyAll(); });

    /* ---------- UTILS ---------- */
    function normAsset(u) {
        if (!u) return '';
        if (/^https?:\/\//i.test(u) || u.startsWith('/')) return u;
        return `../${u.replace(/^\.?\/*/, '')}`;
    }
    function escapeHtml(s = '') { return s.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }

})();
