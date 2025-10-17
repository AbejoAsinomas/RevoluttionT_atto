(() => {
    'use strict';

    // ======= Datos de las imágenes de la galería (para Editar) =======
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

    // Año footer
    document.getElementById('y')?.append(new Date().getFullYear());

    // Píldoras de selección
    const pills = Array.from(document.querySelectorAll('.select-pill'));
    const btnAgregar = document.getElementById('btnAgregar');
    const btnEditar = document.getElementById('btnEditar');
    const btnEliminar = document.getElementById('btnEliminar');

    function selectedPills() { return pills.filter(p => p.classList.contains('active')); }
    function selectedCount() { return selectedPills().length; }

    // Busca el objeto en el arreglo por ID (fallback: datos mínimos del DOM)
    function getSelectedArtwork(pill) {
        const card = pill.closest('.admin-card');
        const id = card?.dataset.id ?? null;
        const byId = galleryArtworks.find(a => String(a.id) === String(id));
        if (byId) return byId;
        const img = card?.querySelector('img');
        return {
            id,
            image: img?.getAttribute('src') ?? '',
            title: img?.alt ?? 'Sin título',
            description: '',
            category: card?.dataset.category ?? '',
            tags: [],
            date: '',
            author: 'Revolution Tattoo'
        };
    }

    function updateEditButton() {
        const n = selectedCount();
        btnEditar.textContent = n > 0 ? `Editar (${n})` : 'Editar';
        btnEditar.classList.toggle('btn-danger', n > 0);
        btnEditar.classList.toggle('btn-light', n === 0);
    }

    pills.forEach(p => p.addEventListener('click', () => { p.classList.toggle('active'); updateEditButton(); }));

    // AGREGAR → formulario vacío
    btnAgregar?.addEventListener('click', () => {
        localStorage.removeItem('rt_edit_item');
        localStorage.removeItem('rt_edit_item_id');
        window.location.href = 'administrarPortafolio.html?mode=add';
    });

    // EDITAR → 1 seleccionado: guarda objeto completo + id, navega con querystring
    btnEditar?.addEventListener('click', () => {
        const picked = selectedPills();
        if (picked.length === 0) { alert('Selecciona una imagen para editar.'); return; }
        if (picked.length > 1) { alert('Solo puedes editar un elemento a la vez.'); return; }

        const data = getSelectedArtwork(picked[0]);
        if (!data?.id) { alert('No se encontró el id del elemento.'); return; }

        localStorage.setItem('rt_edit_item', JSON.stringify(data));
        localStorage.setItem('rt_edit_item_id', String(data.id));

        const q = new URLSearchParams({ mode: 'edit', id: data.id });
        window.location.href = `administrarPortafolio.html?${q.toString()}`;
    });

    // ELIMINAR (demo)
    btnEliminar?.addEventListener('click', () => {
        const picked = selectedPills();
        if (!picked.length) return alert('Selecciona al menos una imagen para eliminar.');
        if (!confirm(`¿Seguro que deseas eliminar ${picked.length} imagen(es)?`)) return;
        picked.forEach(p => p.closest('.col-12, .col-sm-6, .col-lg-3')?.remove());
        alert(`${picked.length} imagen(es) eliminadas.`);
    });

    // Cerrar banner
    document.querySelector('.admin-close')?.addEventListener('click', () => {
        window.history.length > 1 ? history.back() : location.href = 'Index-usuario.html';
    });
})();
