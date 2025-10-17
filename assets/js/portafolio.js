// ../assets/js/portafolio.js
(() => {
    'use strict';

    // ======= Datos de las imágenes de la galería (para el modal) =======
    const galleryArtworks = [
        { id: 0, image: '../assets/img/Portafolio (1).jpeg', title: 'Alas de Águila Realistas', description: 'Un diseño majestuoso que representa libertad y poder. Cada pluma está detalladamente trabajada para crear un efecto tridimensional impresionante.', category: 'Realismo', tags: ['Águila', 'Alas', 'Realismo'], date: '15 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 1, image: '../assets/img/Portafolio (1).jpg', title: 'Manga Completa Tradicional', description: 'Una obra de arte completa que cubre todo el brazo con elementos tradicionales japoneses, fusionando cultura y técnica moderna.', category: 'Tradicional', tags: ['Manga', 'Japonés', 'Tradicional'], date: '12 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 2, image: '../assets/img/Portafolio (2).jpg', title: 'Calavera Artística Detallada', description: 'Una interpretación única del clásico diseño de calavera, incorporando elementos góticos y sombras profundas.', category: 'Gótico', tags: ['Calavera', 'Gótico', 'Sombras'], date: '10 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 3, image: '../assets/img/Portafolio (3).jpg', title: 'Diseño Floral en Pierna', description: 'Elegantes flores que siguen la anatomía natural de la pierna, creando un flujo orgánico y femenino.', category: 'Floral', tags: ['Flores', 'Pierna', 'Femenino'], date: '08 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 4, image: '../assets/img/Portafolio (4).jpg', title: 'Diseño Floral Ornamental', description: 'Un patrón floral complejo con elementos ornamentales que crean una composición equilibrada y armoniosa.', category: 'Ornamental', tags: ['Floral', 'Ornamental', 'Patrón'], date: '05 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 5, image: '../assets/img/Portafolio (5).jpg', title: 'Dragón Completo en Espalda', description: 'Una pieza épica que cubre toda la espalda, representando un dragón en toda su majestuosidad y poder.', category: 'Oriental', tags: ['Dragón', 'Espalda', 'Oriental'], date: '02 de diciembre de 2024', author: 'Revolution Tattoo' },
        { id: 6, image: '../assets/img/Portafolio (6).jpg', title: 'Arte Geométrico Moderno', description: 'Líneas precisas y formas geométricas que crean un diseño contemporáneo y minimalista con gran impacto visual.', category: 'Geométrico', tags: ['Geométrico', 'Moderno', 'Minimalista'], date: '30 de noviembre de 2024', author: 'Revolution Tattoo' },
        { id: 7, image: '../assets/img/Portafolio (7).jpg', title: 'Arte Tradicional Clásico', description: 'Un diseño que honra las raíces del tatuaje tradicional con colores vibrantes y líneas sólidas características.', category: 'Tradicional', tags: ['Clásico', 'Tradicional', 'Colores'], date: '28 de noviembre de 2024', author: 'Revolution Tattoo' },
        { id: 8, image: '../assets/img/Portafolio (8).jpg', title: 'Arte Tradicional Clásico', description: 'Un diseño que honra las raíces del tatuaje tradicional con colores vibrantes y líneas sólidas características.', category: 'Tradicional', tags: ['Clásico', 'Tradicional', 'Colores'], date: '28 de noviembre de 2024', author: 'Revolution Tattoo' },
        { id: 9, image: '../assets/img/Portafolio (9).jpg', title: 'Arte Tradicional Clásico', description: 'Un diseño que honra las raíces del tatuaje tradicional con colores vibrantes y líneas sólidas características.', category: 'Tradicional', tags: ['Clásico', 'Tradicional', 'Colores'], date: '28 de noviembre de 2024', author: 'Revolution Tattoo' },
        { id: 10, image: '../assets/img/Portafolio (10).jpg', title: 'Arte Tradicional Clásico', description: 'Un diseño que honra las raíces del tatuaje tradicional con colores vibrantes y líneas sólidas características.', category: 'Tradicional', tags: ['Clásico', 'Tradicional', 'Colores'], date: '28 de noviembre de 2024', author: 'Revolution Tattoo' },
        { id: 11, image: '../assets/img/Portafolio (11).jpg', title: 'Arte Tradicional Clásico', description: 'Un diseño que honra las raíces del tatuaje tradicional con colores vibrantes y líneas sólidas características.', category: 'Tradicional', tags: ['Clásico', 'Tradicional', 'Colores'], date: '28 de noviembre de 2024', author: 'Revolution Tattoo' },
    ];

    // ======= Footer con año =======
    const ySpan = document.getElementById('y');
    if (ySpan) ySpan.textContent = new Date().getFullYear();

    // ======= Menú hamburguesa =======
    const menuToggle = document.getElementById('menuToggle');
    const sideMenu = document.getElementById('sideMenu');
    const overlay = document.getElementById('menuOverlay');

    function openMenu() {
        menuToggle.classList.add('active');
        sideMenu.classList.add('active');
        document.body.classList.add('menu-open'); // <- activa overlay por CSS
    }

    function closeMenu() {
        menuToggle.classList.remove('active');
        sideMenu.classList.remove('active');
        document.body.classList.remove('menu-open');
    }

    if (menuToggle && sideMenu) {
        menuToggle.addEventListener('click', () => {
            sideMenu.classList.contains('active') ? closeMenu() : openMenu();
        });

        // Cerrar al pulsar overlay
        overlay?.addEventListener('click', closeMenu);

        // Cerrar al hacer click en un link del menú
        sideMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

        // Cerrar con ESC
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape' && sideMenu.classList.contains('active')) closeMenu();
        });
    }


    // ======= Modal-carrusel (desde miniaturas) =======
    const thumbs = Array.from(document.querySelectorAll('.thumb-btn'));
    let currentModalImageIndex = 0;

    const modalEl = document.getElementById('artModal');
    const modalImg = document.getElementById('modalImage');
    const titleEl = document.querySelector('.modal-artwork-title');
    const descEl = document.querySelector('.modal-artwork-description');
    const catEl = document.querySelector('.modal-category');
    const tagsEl = document.querySelector('.modal-tags');
    const dateEl = document.querySelector('.modal-date');
    const authorEl = document.querySelector('.modal-author');

    const modalPrev = document.getElementById('modalPrev');
    const modalNext = document.getElementById('modalNext');

    const bsModal = modalEl ? new bootstrap.Modal(modalEl) : null;

    function renderModal() {
        const a = galleryArtworks[currentModalImageIndex];
        if (!a || !modalImg) return;
        modalImg.src = a.image; modalImg.alt = a.title;
        if (titleEl) titleEl.textContent = a.title;
        if (descEl) descEl.textContent = a.description;
        if (catEl) catEl.textContent = a.category;
        if (dateEl) dateEl.textContent = a.date;
        if (authorEl) authorEl.textContent = a.author;
        if (tagsEl) tagsEl.innerHTML = a.tags.map(t => `<span class="badge bg-danger me-2">${t}</span>`).join('');
    }

    if (bsModal) {
        thumbs.forEach((btn, idx) => {
            btn.addEventListener('click', () => {
                currentModalImageIndex = Math.min(idx, galleryArtworks.length - 1);
                renderModal(); bsModal.show();
            });
        });
    }

    function previousModalImage() { currentModalImageIndex = (currentModalImageIndex - 1 + galleryArtworks.length) % galleryArtworks.length; renderModal(); }
    function nextModalImage() { currentModalImageIndex = (currentModalImageIndex + 1) % galleryArtworks.length; renderModal(); }
    if (modalPrev) modalPrev.addEventListener('click', previousModalImage);
    if (modalNext) modalNext.addEventListener('click', nextModalImage);

    if (modalEl) {
        modalEl.addEventListener('shown.bs.modal', () => {
            const onKey = (e) => { if (e.key === 'ArrowLeft') previousModalImage(); if (e.key === 'ArrowRight') nextModalImage(); };
            document.addEventListener('keydown', onKey);
            modalEl.addEventListener('hidden.bs.modal', () => document.removeEventListener('keydown', onKey), { once: true });
        });
        // Swipe móvil en la imagen del modal
        (function enableSwipe() {
            if (!modalImg) return;
            let x0 = null;
            modalImg.addEventListener('touchstart', e => x0 = e.touches[0].clientX, { passive: true });
            modalImg.addEventListener('touchend', e => {
                if (x0 === null) return;
                const dx = e.changedTouches[0].clientX - x0;
                if (Math.abs(dx) > 40) (dx < 0 ? nextModalImage() : previousModalImage());
                x0 = null;
            }, { passive: true });
        })();
    }

    // ======= Carrusel: blur dinámico + pantalla completa =======
    const carouselEl = document.getElementById('carouselPortafolio');
    const fsBtnCarousel = document.getElementById('carouselFs');
    const bsCarousel = carouselEl ? bootstrap.Carousel.getOrCreateInstance(carouselEl) : null;

    // Para cada slide, pon la MISMA imagen como fondo del ::before
    document.querySelectorAll('#carouselPortafolio .rt-blurframe').forEach(frame => {
        const img = frame.querySelector('img');
        if (img && img.src) {
            frame.style.setProperty('--bg', `url("${img.src}")`);
        }
    });


    // Fullscreen helpers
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
    function updateFsIconCarousel() {
        if (!fsBtnCarousel) return;
        const i = fsBtnCarousel.querySelector('i'); if (!i) return;
        i.className = isFullscreen() ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen';
        fsBtnCarousel.setAttribute('aria-label', isFullscreen() ? 'Salir de pantalla completa' : 'Pantalla completa');
    }

    // Teclado cuando el carrusel está en pantalla completa
    let onCarouselKeys = null;
    function attachCarouselKeys() {
        if (!bsCarousel || onCarouselKeys) return;
        onCarouselKeys = (e) => {
            if (e.key === 'ArrowLeft') bsCarousel.prev();
            if (e.key === 'ArrowRight') bsCarousel.next();
            if (e.key === 'Escape' && isFullscreen()) exitFullscreen();
        };
        document.addEventListener('keydown', onCarouselKeys);
    }
    function detachCarouselKeys() {
        if (!onCarouselKeys) return;
        document.removeEventListener('keydown', onCarouselKeys);
        onCarouselKeys = null;
    }

    if (fsBtnCarousel && carouselEl) {
        fsBtnCarousel.addEventListener('click', async () => {
            try {
                if (isFullscreen()) await exitFullscreen(); else await enterFullscreen();
            } catch (_) { }
            updateFsIconCarousel();
        });

        // Escuchar cambios de fullscreen
        ['fullscreenchange', 'webkitfullscreenchange', 'msfullscreenchange'].forEach(ev => {
            document.addEventListener(ev, () => {
                updateFsIconCarousel();
                if (isFullscreen()) attachCarouselKeys(); else detachCarouselKeys();
            });
        });
    }
})();
