(() => {
    'use strict';

    const section = document.getElementById('telefe-non-scripted');
    if (!section) return;

    const grid = section.querySelector('.non-scripted-grid');
    if (!grid) return;

    const toolbar = document.createElement('div');
    toolbar.id = 'telefe-program-filters';
    toolbar.setAttribute('aria-label', 'Filtrar programas por genero');

    const wrapper = grid.closest('.telefe-row-wrapper') || grid;
    wrapper.before(toolbar);

    /* telefe90s-program-years-v1 */
    const yearToolbar = document.createElement('div');
    yearToolbar.id = 'telefe-program-years';
    yearToolbar.setAttribute(
        'aria-label', 'Filtrar programas por anio'
    );

    toolbar.before(yearToolbar);


    const empty = document.createElement('p');
    empty.id = 'telefe-program-empty';
    empty.textContent = 'No hay programas para esta seleccion.';
    empty.hidden = true;
    wrapper.after(empty);

    const normalize = value => String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');

    const minutes = value => {
        const parts = String(value || '').split(':').map(Number);
        if (parts.length !== 2 || parts.some(n => !Number.isFinite(n))) {
            return null;
        }
        const time = parts[0] * 60 + parts[1];
        return time < 360 ? time + 1440 : time;
    };

    let activeGenre = 'all';
    let programs = new Map();
    let periods = [];
    let productions = new Map();
    let ready = false;
    let scheduled = false;

    const cards = () => Array.from(grid.children)
        .filter(card => card.classList.contains('non-scripted-card'));

    const getGlobalYear = () => {
        const selected = document.querySelector(
            '[data-telefe-year][aria-pressed="true"]'
        );

        return selected ? selected.dataset.telefeYear : 'all';
    };

    let activeProgramYear = getGlobalYear();

    const getYear = () => activeProgramYear;

    function renderYearFilters() {
        const options = [
            'all',
            ...Array.from({ length: 10 }, (_, i) => String(1990 + i))
        ];

        yearToolbar.replaceChildren();

        options.forEach(value => {
            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'telefe-program-filter';
            button.dataset.programYear = value;
            button.textContent = value === 'all' ? 'Todos' : value;

            button.setAttribute(
                'aria-pressed',
                String(value === activeProgramYear)
            );

            button.addEventListener('click', () => {
                activeProgramYear = value;

                yearToolbar.querySelectorAll('button').forEach(item => {
                    item.setAttribute(
                        'aria-pressed',
                        String(item.dataset.programYear === value)
                    );
                });

                refresh();
            });

            yearToolbar.appendChild(button);
        });
    }

    const getProgram = card =>
        programs.get(card.dataset.productionId) || {};

    const getTitle = card =>
        getProgram(card).title ||
        card.querySelector('strong')?.textContent || '';

    const getGenre = card =>
        getProgram(card).genre || '';

    function getTimes(year) {
        const times = new Map();

        periods.forEach(period => {
            if (Number(period.year) < 1990 ||
                Number(period.year) > 1999) return;

            if (year !== 'all' &&
                Number(period.year) !== Number(year)) return;

            const channel = (period.channels || []).find(
                item => normalize(item.channel) === 'telefe'
            );

            if (!channel) return;

            (channel.entries || []).forEach(entry => {
                const production = productions.get(entry.production_id);
                const title = normalize(
                    entry.title || production?.title
                );

                const time = minutes(entry.start);

                if (!title || time === null) return;

                if (!times.has(title)) times.set(title, []);
                times.get(title).push(time);
            });
        });

        return times;
    }

    function representativeTime(values) {
        if (!values || !values.length) return null;

        const sorted = [...values].sort((a, b) => a - b);
        return sorted[Math.floor((sorted.length - 1) / 2)];
    }

    function renderFilters() {
        const genres = [...new Set(
            cards().map(getGenre).filter(Boolean)
        )].sort((a, b) => a.localeCompare(b, 'es'));

        const options = [
            ['all', 'Todos'],
            ...genres.map(genre => [normalize(genre), genre])
        ];

        toolbar.replaceChildren();

        options.forEach(([value, label]) => {
            const button = document.createElement('button');

            button.type = 'button';
            button.className = 'telefe-program-filter';
            button.textContent = label;
            button.dataset.genre = value;
            button.setAttribute(
                'aria-pressed',
                String(value === activeGenre)
            );

            button.addEventListener('click', () => {
                activeGenre = value;

                toolbar.querySelectorAll('button').forEach(item => {
                    item.setAttribute(
                        'aria-pressed',
                        String(item.dataset.genre === activeGenre)
                    );
                });

                refresh();
            });

            toolbar.appendChild(button);
        });
    }

    /* telefe90s-random-programs-v1 */
    const randomPriority = new Map();

    function prioritizePrograms(ordered) {
        ordered.forEach(card => {
            const key = normalize(getTitle(card));

            if (!randomPriority.has(key)) {
                randomPriority.set(key, Math.random());
            }
        });

        const eligible = ordered.filter(card =>
            normalize(getTitle(card)) !== 'videomatch'
        );

        const featured = [...eligible].sort((a, b) =>
            randomPriority.get(normalize(getTitle(a))) -
            randomPriority.get(normalize(getTitle(b)))
        ).slice(0, 2);

        return [
            ...featured,
            ...ordered.filter(card => !featured.includes(card))
        ];
    }

    function refresh() {
        if (!ready) return;

        const year = getYear();
        const times = getTimes(year);
        const allTimes = year === 'all' ? times : getTimes('all');

        const current = cards();

        const timeFor = card => {
            const title = normalize(getTitle(card));

            return representativeTime(times.get(title)) ??
                representativeTime(allTimes.get(title)) ??
                Infinity;
        };

        const ordered = [...current].sort((a, b) => {
            const aVideo = normalize(getTitle(a)) === 'videomatch';
            const bVideo = normalize(getTitle(b)) === 'videomatch';

            if (aVideo !== bVideo) return aVideo ? 1 : -1;

            return (timeFor(a) - timeFor(b)) ||
                (Number(a.dataset.year) - Number(b.dataset.year)) ||
                getTitle(a).localeCompare(getTitle(b), 'es');
        });

        observer.disconnect();

        let visible = 0;

        ordered.forEach(card => {
            const start = Number(card.dataset.year);
            const end = Number(card.dataset.endYear) || start;

            const yearMatch = year === 'all' ||
                (Number(year) >= start && Number(year) <= end);

            const genreMatch = activeGenre === 'all' ||
                normalize(getGenre(card)) === activeGenre;

            card.hidden = !(yearMatch && genreMatch);

            if (!card.hidden) visible++;
        });

        /* telefe90s-program-filter-fix-v2 */
        const visibleCards = ordered.filter(card => !card.hidden);
        const hiddenCards = ordered.filter(card => card.hidden);

        const finalOrder = [
            ...prioritizePrograms(visibleCards),
            ...hiddenCards
        ];

        if (finalOrder.some((card, index) => card !== current[index])) {
            finalOrder.forEach(card => grid.appendChild(card));
        }

        empty.hidden = visible > 0 || ordered.length === 0;

        grid.scrollLeft = 0;

        observer.observe(grid, { childList: true });

        window.dispatchEvent(new Event('resize'));
    }

    function scheduleRefresh() {
        if (!ready || scheduled) return;

        scheduled = true;

        requestAnimationFrame(() => {
            scheduled = false;
            renderYearFilters();
            renderFilters();
            refresh();
        });
    }

    const observer = new MutationObserver(scheduleRefresh);
    observer.observe(grid, { childList: true });

    document.addEventListener('click', event => {
        if (event.target.closest('[data-telefe-year]')) {
            requestAnimationFrame(() => {
                activeProgramYear = getGlobalYear();
                scheduleRefresh();
            });
        }
    });

    Promise.all([
        fetch('non-scripted.json').then(r => r.json()),
        fetch('schedules.json').then(r => r.json()),
        fetch('data.json').then(r => r.json())
    ]).then(([catalogue, schedules, data]) => {
        programs = new Map(
            catalogue.items.map(item => [item.id, item])
        );

        productions = new Map(
            data.items.map(item => [item.id, item])
        );

        periods = schedules.schedules;
        ready = true;

        scheduleRefresh();

    }).catch(error => {
        console.error('Telefe programas:', error);
    });
})();
