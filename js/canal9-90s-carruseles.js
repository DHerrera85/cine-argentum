(() => {
    'use strict';

    const selectors = [
        '#canal9-90s-grid',
        '#channel-non-scripted .non-scripted-grid',
        '#canal9-ficciones-extranjeras .non-scripted-grid'
    ];

    function setup(track) {
        if (track.dataset.carouselReady) return;

        track.dataset.carouselReady = 'true';
        track.classList.add('canal9-carousel-track');

        const wrapper = document.createElement('div');
        wrapper.className = 'canal9-carousel-wrapper';

        track.before(wrapper);
        wrapper.append(track);

        function arrow(direction) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className =
                'canal9-carousel-arrow is-' + direction;

            button.setAttribute('aria-label',
                direction === 'prev' ? 'Anterior' : 'Siguiente'
            );

            wrapper.append(button);
            return button;
        }

        const prev = arrow('prev');
        const next = arrow('next');

        function update() {
            const max = track.scrollWidth - track.clientWidth;

            prev.disabled = max <= 2 || track.scrollLeft <= 2;
            next.disabled = max <= 2 || track.scrollLeft >= max - 2;

            const image = track.querySelector('img');

            if (image && image.clientHeight) {
                wrapper.style.setProperty(
                    '--arrow-center',
                    image.clientHeight / 2 + 'px'
                );
            }
        }

        function step() {
            const card = Array.from(track.children).find(
                item => !item.hidden && item.getClientRects().length
            );

            if (!card) return track.clientWidth;

            return card.getBoundingClientRect().width +
                (parseFloat(getComputedStyle(track).columnGap) || 0);
        }

        function move(direction) {
            track.scrollBy({
                left: direction * step(),
                behavior: 'smooth'
            });
        }

        prev.addEventListener('click', () => move(-1));
        next.addEventListener('click', () => move(1));

        let drag = null;
        let suppressClickUntil = 0;

        track.addEventListener('dragstart', event => {
            event.preventDefault();
        });

        track.addEventListener('pointerdown', event => {
            if (event.pointerType !== 'mouse' ||
                event.button !== 0 || !event.isPrimary) return;

            drag = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                left: track.scrollLeft,
                active: false
            };
        });

        window.addEventListener('pointermove', event => {
            if (!drag || event.pointerId !== drag.id) return;

            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;

            if (!drag.active) {
                if (Math.abs(dx) < 10 ||
                    Math.abs(dx) < Math.abs(dy) * 1.2) return;

                drag.active = true;
                track.classList.add('is-dragging');
                track.setPointerCapture(event.pointerId);
            }

            event.preventDefault();
            track.scrollLeft = drag.left - dx;
        }, { passive: false });

        function finish(event) {
            if (!drag || event.pointerId !== drag.id) return;

            const wasDragging = drag.active;
            const position = track.scrollLeft;

            drag = null;

            track.classList.remove('is-dragging');

            if (wasDragging) {
                suppressClickUntil = performance.now() + 400;

                const distance = step();

                if (distance > 0) {
                    track.scrollTo({
                        left: Math.round(position / distance) * distance,
                        behavior: 'smooth'
                    });
                }
            }

            update();
        }

        window.addEventListener('pointerup', finish);
        window.addEventListener('pointercancel', finish);

        track.addEventListener('click', event => {
            if (performance.now() < suppressClickUntil) {
                event.preventDefault();
                event.stopImmediatePropagation();
            }
        }, true);

        track.addEventListener('scroll', update, { passive: true });
        track.addEventListener('load', update, true);

        window.addEventListener('resize', update);

        new MutationObserver(() => {
            requestAnimationFrame(update);
        }).observe(track, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['hidden', 'style', 'class']
        });

        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(update).observe(track);
        }

        requestAnimationFrame(update);
    }

    function init() {
        selectors.forEach(selector => {
            const track = document.querySelector(selector);
            if (track) setup(track);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
