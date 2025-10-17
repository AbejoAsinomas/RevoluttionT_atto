/* ==== Revolution Tattoo – Local Store (localStorage) ==== */
(() => {
    const KEY = 'rt_products_v1';
    const api = {
        getAll() {
            try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
            catch { return []; }
        },
        setAll(list) {
            localStorage.setItem(KEY, JSON.stringify(list || []));
            return list || [];
        },
        getById(id) {
            const all = api.getAll();
            return all.find(p => String(p.id) === String(id)) || null;
        },
        upsert(item) {
            const all = api.getAll();
            const idx = all.findIndex(p => String(p.id) === String(item.id));
            if (idx >= 0) all[idx] = { ...all[idx], ...item };
            else all.push(item);
            api.setAll(all);
            return item;
        },
        removeByIds(ids = []) {
            const set = new Set(ids.map(String));
            const filtered = api.getAll().filter(p => !set.has(String(p.id)));
            api.setAll(filtered);
            return filtered.length;
        },
        nextId() {
            const all = api.getAll();
            if (!all.length) return 1;
            const max = Math.max(...all.map(p => Number(p.id) || 0));
            return max + 1;
        },
        seedIfEmpty(seed = []) {
            const all = api.getAll();
            if (!all.length && seed?.length) api.setAll(seed);
        }
    };

    // Exponer global
    window.rtStore = api;
})();
