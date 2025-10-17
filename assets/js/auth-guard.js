// (async () => {
//     try {
//         const r = await fetch('../api/auth_me.php', { cache: 'no-store' });
//         const j = await r.json();
//         if (!j.ok) {
//             window.location.href = 'login.html';
//         } else {
//             // opcional: personaliza UI con j.user.nombre
//             document.querySelectorAll('[data-username]').forEach(n => n.textContent = j.user?.nombre || '');
//         }
//     } catch {
//         window.location.href = 'login.html';
//     }
// })();

// ==== Revolution Tattoo – Auth Guard (RBAC) ====
(() => {
    const API_ME = '../api/login/auth_me.php';
    const LOGIN = 'login.html';
    const HOME = 'home.html';

    // Páginas públicas (no requieren sesión)
    const PUBLIC = new Set([
        'login.html',
        'Index-usuario.html',
        'tienda-usuario.html',
        'Portafolio-usuario.html'
    ]);

    // Mapa de páginas -> roles permitidos
    const RBAC = {
        'home.html': ['Superadmin', 'Artista'],
        'administrarAgenda.html': ['Superadmin', 'Artista'],
        'administrarPortafolio.html': ['Superadmin', 'Artista'],
        'administrarPortafolioListado.html': ['Superadmin', 'Artista'],
        'administrarTienda.html': ['Superadmin', 'Artista'],
        'administrarTiendaListado.html': ['Superadmin', 'Artista'],
    };

    // Redirección segura (evita bucles/flicker)
    function safeRedirect(url) {
        try {
            const key = 'rt_last_redirect';
            const now = Date.now();
            const last = JSON.parse(sessionStorage.getItem(key) || '{}');
            if (last?.u === url && (now - (last?.t || 0)) < 1200) {
                return; // evita doble redirect a la misma URL en <1.2s
            }
            sessionStorage.setItem(key, JSON.stringify({ u: url, t: now }));
        } catch (_) { }
        window.location.replace(url);
    }

    // Permite override por página con window.RT_PAGE_GUARD = { auth: true/false, roles: [...] }
    function pageConfig() {
        const path = window.location.pathname;
        const file = path.split('/').pop() || 'index.html';
        const local = window.RT_PAGE_GUARD || null;

        let requiresAuth = !PUBLIC.has(file);
        let roles = RBAC[file] || null;

        if (local && typeof local === 'object') {
            if (typeof local.auth === 'boolean') requiresAuth = local.auth;
            if (Array.isArray(local.roles)) roles = local.roles;
        }
        return { file, requiresAuth, roles };
    }

    async function getMe() {
        try {
            const r = await fetch(API_ME, {
                credentials: 'include',
                headers: { 'Accept': 'application/json' }
            });
            if (!r.ok) return null;
            const j = await r.json();
            if (j && j.ok && j.user) return j.user;
            return null;
        } catch {
            return null;
        }
    }

    function hasRole(user, allowed) {
        if (!allowed || !allowed.length) return true;
        const role = (user?.role || '').trim();
        return allowed.includes(role);
    }

    function hideByRole(user) {
        document.querySelectorAll('[data-visible-for]').forEach(el => {
            const allowed = el.getAttribute('data-visible-for')
                ?.split(',')
                .map(s => s.trim())
                .filter(Boolean) || [];
            if (!hasRole(user, allowed)) {
                el.style.display = 'none';
            }
        });
    }

    (async () => {
        const { file, requiresAuth, roles } = pageConfig();
        const user = await getMe();

        // Si ya está logueado y visita login.html -> al HOME
        if (file === LOGIN && user) {
            safeRedirect(HOME);
            return;
        }

        // Si requiere auth y no hay user -> al login
        if (requiresAuth && !user) {
            safeRedirect(LOGIN);
            return;
        }

        // Si hay user pero el rol no está permitido -> a interfaz pública
        if (user && roles && !hasRole(user, roles)) {
            safeRedirect('Index-usuario.html');
            return;
        }

        // Guard ok: expone el usuario y oculta elementos por rol
        window.__RT_USER = user || null;
        hideByRole(user);
    })();
})();
