// JavaScript personalizado para la tienda de joyería
document.addEventListener('DOMContentLoaded', function() {
    
    // Inicializar funciones
    initNavigation();
    initProductAnimations();
    initScrollEffects();
    initHoverEffects();
    
    // Función para navegación
    function initNavigation() {
        const navLinks = document.querySelectorAll('.nav-link');
        
        navLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Remover clase activa de todos los enlaces
                navLinks.forEach(nl => nl.classList.remove('active'));
                
                // Agregar clase activa al enlace clickeado
                this.classList.add('active');
                
                // Cerrar el menú móvil si está abierto
                const navbarCollapse = document.querySelector('#navbarNav');
                if (navbarCollapse.classList.contains('show')) {
                    const bsCollapse = new bootstrap.Collapse(navbarCollapse);
                    bsCollapse.hide();
                }
                
                console.log('Navegando a:', this.textContent);
            });
        });
    }
    
    // Función para animaciones de productos
    function initProductAnimations() {
        const productCards = document.querySelectorAll('.product-card');
        
        // Configurar el observador de intersección
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry, index) => {
                if (entry.isIntersecting) {
                    // Agregar delay escalonado para efecto en cascada
                    setTimeout(() => {
                        entry.target.style.opacity = '1';
                        entry.target.style.transform = 'translateY(0)';
                        entry.target.classList.add('fade-in-up');
                    }, index * 100);
                }
            });
        }, observerOptions);
        
        // Aplicar estilos iniciales y observar cada tarjeta
        productCards.forEach(card => {
            card.style.opacity = '0';
            card.style.transform = 'translateY(30px)';
            card.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
            observer.observe(card);
        });
    }
    
    // Función para efectos de scroll
    function initScrollEffects() {
        let lastScrollTop = 0;
        const navbar = document.querySelector('.navbar-custom');
        
        window.addEventListener('scroll', function() {
            const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
            
            // Cambiar background del navbar
            if (scrollTop > 100) {
                navbar.style.backgroundColor = 'rgba(26, 26, 26, 0.95)';
                navbar.style.backdropFilter = 'blur(10px)';
                navbar.style.borderBottom = '1px solid rgba(212, 165, 116, 0.2)';
            } else {
                navbar.style.backgroundColor = 'transparent';
                navbar.style.backdropFilter = 'none';
                navbar.style.borderBottom = 'none';
            }
            
            // Efecto parallax sutil en el hero
            const heroSection = document.querySelector('.hero-section');
            if (heroSection && scrollTop < window.innerHeight) {
                heroSection.style.transform = `translateY(${scrollTop * 0.5}px)`;
            }
            
            lastScrollTop = scrollTop;
        });
        
        // Smooth scroll para toda la página
        document.documentElement.style.scrollBehavior = 'smooth';
    }
    
    // Función para efectos hover
    function initHoverEffects() {
        const productCards = document.querySelectorAll('.product-card');
        const categoryItems = document.querySelectorAll('.category-item');
        
        // Efectos hover para tarjetas de productos
        productCards.forEach(card => {
            card.addEventListener('mouseenter', function() {
                this.style.boxShadow = '0 15px 40px rgba(212, 165, 116, 0.3)';
                this.style.borderTop = '3px solid var(--primary-color)';
            });
            
            card.addEventListener('mouseleave', function() {
                this.style.boxShadow = 'none';
                this.style.borderTop = 'none';
            });
            
            // Efecto click
            card.addEventListener('click', function() {
                console.log('Producto seleccionado:', 
                    this.querySelector('.product-title').textContent);
                // Aquí podrías agregar lógica para mostrar detalles del producto
            });
        });
        
        // Efectos hover para categorías
        categoryItems.forEach(item => {
            item.addEventListener('mouseenter', function() {
                const icon = this.querySelector('.category-icon');
                icon.style.color = '#e6b583';
                this.style.transform = 'translateY(-5px)';
            });
            
            item.addEventListener('mouseleave', function() {
                const icon = this.querySelector('.category-icon');
                icon.style.color = 'var(--primary-color)';
                this.style.transform = 'translateY(0)';
            });
        });
    }
    
    // Función para manejar redimensionamiento de ventana
    window.addEventListener('resize', function() {
        // Reajustar alturas si es necesario
        debounce(function() {
            console.log('Ventana redimensionada');
        }, 250)();
    });
    
    // Utilidad: función debounce
    function debounce(func, wait, immediate) {
        let timeout;
        return function executedFunction() {
            const context = this;
            const args = arguments;
            const later = function() {
                timeout = null;
                if (!immediate) func.apply(context, args);
            };
            const callNow = immediate && !timeout;
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
            if (callNow) func.apply(context, args);
        };
    }
    
    // Función para loading inicial
    function showLoadingComplete() {
        document.body.classList.add('loaded');
        console.log('Página cargada completamente');
    }
    
    // Simular carga completa
    setTimeout(showLoadingComplete, 100);
});

// Funciones globales adicionales

// Función para filtrar productos (futura implementación)
function filterProducts(category) {
    console.log('Filtrando productos por:', category);
    // Implementar lógica de filtrado
}

// Función para búsqueda (futura implementación)
function searchProducts(searchTerm) {
    console.log('Buscando:', searchTerm);
    // Implementar lógica de búsqueda
}

// Función para añadir al carrito (futura implementación)
function addToCart(productId) {
    console.log('Añadido al carrito:', productId);
    // Implementar lógica del carrito
}

// Manejo de errores global
window.addEventListener('error', function(e) {
    console.error('Error detectado:', e.error);
});

// Prevenir comportamientos por defecto en desarrollo
document.addEventListener('dragstart', function(e) {
    if (e.target.tagName === 'IMG') {
        e.preventDefault();
    }
});

// Detectar si el usuario está en móvil
function isMobileDevice() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// Inicializar funciones específicas para móvil
if (isMobileDevice()) {
    document.body.classList.add('mobile-device');
    console.log('Dispositivo móvil detectado');
}