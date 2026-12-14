(function () {
    'use strict';

    function parseDate(value) {
        var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value || '');
        if (!m) return 0;

        var d = new Date(+m[3], +m[2] - 1, +m[1]);

        if (d.getFullYear() !== +m[3] ||
            d.getMonth() !== +m[2] - 1 ||
            d.getDate() !== +m[1]) return 0;

        return d.getTime();
    }

    function normalize(value) {
        return String(value || '').normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim().toLowerCase();
    }

    function isDisneyMovie(item) {
        var type = normalize(item.type);

        if (type !== 'pelicula' && type !== 'movie') {
            return false;
        }

        var platforms = Array.isArray(item.platforms)
            ? item.platforms.slice() : [];

        platforms.push(item.channel, item.platform);

        return platforms.some(function (value) {
            return normalize(value) === 'disney+';
        });
    }

    function el(tag, cls, value) {
        var node = document.createElement(tag);

        if (cls) node.className = cls;
        if (value != null) node.textContent = value;

        return node;
    }

    function createLink(item) {
        var link = el('a');
        link.href = 'show.html?id=' +
            encodeURIComponent(item.id);
        return link;
    }

    function createImage(item) {
        var img = el('img');

        img.src = item.image ||
            'images/verticals/placeholder-280x420.svg';

        img.alt = item.title || '';
        img.loading = 'lazy';

        return img;
    }

    function indexCard(entry) {
        var item = entry.item;
        var li = el('li', 'item-dp');
        var link = createLink(item);
        var box = el('div', 'latest-box');
        var imageBox = el('div', 'latest-b-img');
        var info = el('div', 'latest-b-text');

        if (entry.upcoming) {
            imageBox.append(el(
                'span',
                'cartelera-status cartelera-status-upcoming',
                'PR\u00d3XIMAMENTE'
            ));
        }

        imageBox.append(createImage(item));

        info.append(
            el('strong', '', item.title),
            el('p', '', entry.date ||
                item.release_date || item.year || '')
        );

        box.append(imageBox, info);
        link.append(box);
        li.append(link);

        return li;
    }

    function catalogCard(entry) {
        var item = entry.item;
        var card = el('div', 'actor-movie-card');
        var link = createLink(item);
        var info = el('div', 'actor-movie-info');

        info.append(
            el('div', 'actor-movie-title', item.title),
            el('div', 'actor-movie-meta',
                [item.year, item.genre]
                    .filter(Boolean).join(' \u00b7 '))
        );

        if (entry.date) {
            info.append(el(
                'div',
                'actor-movie-meta',
                entry.date
            ));
        }

        link.append(createImage(item), info);
        card.append(link);

        return card;
    }

    function renderGrid(id, entries) {
        var grid = document.getElementById(id);
        if (!grid) return;

        grid.replaceChildren();

        entries.forEach(function (entry) {
            grid.append(catalogCard(entry));
        });

        var section = grid.closest('section');

        if (section) {
            section.hidden = entries.length === 0;
        }

        var count = document.getElementById(id + '-count');

        if (count) {
            count.textContent = entries.length +
                (entries.length === 1
                    ? ' pel\u00edcula'
                    : ' pel\u00edculas');
        }
    }

    function renderIndex(entries) {
        var list = document.getElementById(
            'indexDisneyMoviesList'
        );

        if (!list) return;

        list.replaceChildren();

        entries.forEach(function (entry) {
            list.append(indexCard(entry));
        });

        list.classList.remove('cs-hidden');

        if (window.jQuery &&
            window.jQuery.fn.lightSlider) {

            window.jQuery(list).lightSlider({
                item: 5,
                slideMove: 1,
                slideMargin: 16,
                loop: false,
                pager: false,
                controls: true,
                enableTouch: true,
                enableDrag: true,
                responsive: [
                    {
                        breakpoint: 1200,
                        settings: { item: 4 }
                    },
                    {
                        breakpoint: 860,
                        settings: { item: 3 }
                    },
                    {
                        breakpoint: 640,
                        settings: { item: 2 }
                    }
                ]
            });
        }
    }

    function render(items) {
        var today = new Date();
        today.setHours(0, 0, 0, 0);

        var entries = items
            .filter(isDisneyMovie)
            .map(function (item) {
                var date = (item.platform_release_dates ||
                    {})['Disney+'] || '';

                var ts = parseDate(date);

                return {
                    item: item,
                    date: date,
                    ts: ts,
                    sortTs: ts ||
                        parseDate(item.release_date) ||
                        new Date(+item.year || 1900, 0, 1)
                            .getTime(),
                    upcoming: ts > today.getTime()
                };
            });

        var upcoming = entries
            .filter(function (e) {
                return e.upcoming;
            })
            .sort(function (a, b) {
                return a.ts - b.ts;
            });

        var available = entries
            .filter(function (e) {
                return !e.upcoming;
            })
            .sort(function (a, b) {
                return b.sortTs - a.sortTs;
            });

        renderIndex(upcoming.concat(available));

        renderGrid(
            'disney-upcoming-movies-list',
            upcoming
        );

        renderGrid(
            'disney-available-movies-list',
            available
        );
    }

    function init() {
        fetch('data.json?v=20261214-disney-movies', {
            cache: 'no-store'
        })
        .then(function (response) {
            if (!response.ok) {
                throw new Error('data.json');
            }

            return response.json();
        })
        .then(function (data) {
            render(data.items || []);
        })
        .catch(function (error) {
            console.error('Disney+ movies:', error);

            var list = document.getElementById(
                'indexDisneyMoviesList'
            );

            if (list) {
                list.classList.remove('cs-hidden');
            }
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
