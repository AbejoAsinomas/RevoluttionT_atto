/* ==== Revolution Tattoo — Agenda (render robusto del calendario) ==== */
(() => {
    'use strict';

    // --- Config (API opcional; si falla, se muestran los días igual) ---
    const API_BASE = '../api';
    const CAL_START_MONDAY = true;

    // --- Estado ---
    const today = new Date();
    let viewY = today.getFullYear();
    let viewM = today.getMonth();           // 0..11
    let selectedISO = toISO(today);

    // --- Helpers fecha ---
    function toISO(d) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const da = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${da}`;
    }
    function daysInMonth(y, m) { return new Date(y, m + 1, 0).getDate(); } // bisiestos ok
    function firstWeekdayIndex(y, m) {
        // 0..6: lunes..domingo si CAL_START_MONDAY
        const dow = new Date(y, m, 1).getDay(); // 0 dom .. 6 sab
        return CAL_START_MONDAY ? (dow === 0 ? 6 : dow - 1) : dow;
    }
    function fmtMonthLabel(y, m) {
        const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
        return `${MES[m]} ${y}`;
    }
    const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };

    // --- DOM (con fallbacks a tus clases actuales) ---
    const grid = document.getElementById('calendarGrid') || document.querySelector('.rt-daygrid');
    const label = document.getElementById('currentLabel') || document.getElementById('monthLabel') ||
        document.querySelector('[data-month-label]');
    const selLabel = document.getElementById('selectedDateLabel') || document.querySelector('[data-side-date]');
    const list = document.getElementById('eventsList') || document.querySelector('.rt-events');

    const btnPrev = document.getElementById('prevMonth') || document.querySelector('[data-cal-prev]') || document.getElementById('btnPrev');
    const btnNext = document.getElementById('nextMonth') || document.querySelector('[data-cal-next]') || document.getElementById('btnNext');
    const btnToday = document.getElementById('todayBtn') || document.querySelector('[data-cal-today]') || document.getElementById('btnToday');

    if (!grid) { console.warn('agenda.js: no se encontró el contenedor del calendario (.rt-daygrid)'); return; }

    // --- API (segura: cae a []) ---
    async function apiList(y, m) {
        try {
            const r = await fetch(`${API_BASE}/agenda_list.php?year=${y}&month=${m + 1}`);
            if (!r.ok) throw new Error('HTTP ' + r.status);
            const j = await r.json();
            return j?.data || [];
        } catch (e) {
            // Sin backend aún → no bloquea el render
            console.info('agenda.js: API no disponible, continúo sin eventos.', e);
            return [];
        }
    }

    // --- Render del mes ---
    async function renderMonth() {
        label && (label.textContent = fmtMonthLabel(viewY, viewM));
        selLabel && (selLabel.textContent = selectedISO);

        // 1) Eventos del mes (opcional)
        const events = await apiList(viewY, viewM);
        const byDate = {};
        for (const e of events) (byDate[e.fecha] ||= []).push(e);

        // 2) Construir 42 celdas (6 filas)
        const start = firstWeekdayIndex(viewY, viewM);
        const dim = daysInMonth(viewY, viewM);
        const prevM = viewM === 0 ? 11 : viewM - 1;
        const prevY = viewM === 0 ? viewY - 1 : viewY;
        const nextM = viewM === 11 ? 0 : viewM + 1;
        const nextY = viewM === 11 ? viewY + 1 : viewY;
        const prevDim = daysInMonth(prevY, prevM);

        const cells = [];

        // Mes anterior
        for (let i = 0; i < start; i++) {
            const d = prevDim - start + 1 + i;
            const iso = `${prevY}-${String(prevM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push(cellTemplate(d, iso, false, byDate[iso]));
        }
        // Mes actual
        for (let d = 1; d <= dim; d++) {
            const iso = `${viewY}-${String(viewM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push(cellTemplate(d, iso, true, byDate[iso]));
        }
        // Mes siguiente (hasta 42)
        while (cells.length < 42) {
            const d = cells.length - (start + dim) + 1; // 1,2,3...
            const iso = `${nextY}-${String(nextM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            cells.push(cellTemplate(d, iso, false, byDate[iso]));
        }

        grid.innerHTML = cells.join('');

        // Click en día
        grid.querySelectorAll('.rt-day').forEach(day => {
            day.addEventListener('click', () => {
                selectedISO = day.dataset.date;
                selLabel && (selLabel.textContent = selectedISO);
                grid.querySelectorAll('.rt-day.selected').forEach(x => x.classList.remove('selected'));
                day.classList.add('selected');
                renderDayList(byDate[selectedISO] || []);
            });
        });

        // Lista lateral (si existe)
        renderDayList(byDate[selectedISO] || []);
    }

    function cellTemplate(num, iso, inMonth, evs) {
        const isToday = (iso === toISO(today));
        const isSelected = (iso === selectedISO);
        // Usa tus clases actuales: .rt-day y .rt-other (otros meses opacos)
        return `
      <div class="rt-day${inMonth ? '' : ' rt-other'}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}" data-date="${iso}">
        <div class="num">${num}</div>
        <div class="dots">
          ${(evs || []).slice(0, 4).map(e => `<span class="dot ${e.estado || ''}"></span>`).join('')}
        </div>
      </div>
    `;
    }

    function renderDayList(items) {
        if (!list) return;
        if (!items.length) {
            list.innerHTML = `<li class="list-group-item text-white-50">Sin eventos</li>`;
            return;
        }
        items.sort((a, b) => String(a.hora || '').localeCompare(String(b.hora || '')));
        list.innerHTML = items.map(ev => {
            const h = ev.hora ? ev.hora.slice(0, 5) : '—';
            const badge = ({ agendada: 'primary', confirmada: 'info', cancelada: 'danger', realizada: 'success', bloqueo: 'secondary' })[ev.estado] || 'light';
            return `
        <li class="list-group-item d-flex align-items-center justify-content-between">
          <div class="me-3">
            <div class="fw-semibold mb-1">${ev.titulo || ''}</div>
            <div class="small text-white-50">${h} · ${ev.servicio || '—'}</div>
          </div>
          <span class="badge text-bg-${badge}">${ev.estado || ''}</span>
        </li>`;
        }).join('');
    }

    

    // --- Navegación ---
    btnPrev?.addEventListener('click', () => {
        const d = new Date(viewY, viewM - 1, 1);
        viewY = d.getFullYear(); viewM = d.getMonth();
        renderMonth();
    });
    btnNext?.addEventListener('click', () => {
        const d = new Date(viewY, viewM + 1, 1);
        viewY = d.getFullYear(); viewM = d.getMonth();
        renderMonth();
    });
    btnToday?.addEventListener('click', () => {
        viewY = today.getFullYear(); viewM = today.getMonth();
        selectedISO = toISO(today);
        renderMonth();
    });

    // --- Init ---
    renderMonth();
})();
