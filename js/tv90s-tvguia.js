(function () {
  'use strict';

  const root = document.getElementById('tv90s-tv-guia');
  if (!root) return;

  const daySelect = document.getElementById('tvguia-day');
  const timeInput = document.getElementById('tvguia-time');
  const list = document.getElementById('tvguia-list');
  const periodSelect = document.getElementById('tvguia-period');
  let currentPeriod = null;

  const prevHour = document.getElementById('tvguia-prev-hour');
  const nextHour = document.getElementById('tvguia-next-hour');

  /* tvguia-smart-navigation-v1 */
  let navigationChannels = [];

  function availableStarts(channels, day) {
    const starts = new Set();

    channels.forEach(channel => {
      channel.entries.forEach(entry => {
        if (
          !Array.isArray(entry.days) ||
          !entry.days.includes(day) ||
          !entry.start
        ) return;

        const value = minutes(entry.start);

        if (
          Number.isFinite(value) &&
          value >= 0 &&
          value < 1440
        ) {
          starts.add(value);
        }
      });
    });

    return Array.from(starts).sort((a, b) => a - b);
  }

  function changeHour(delta) {
    if (!navigationChannels.length) return;

    const current = minutes(timeInput.value);
    if (!Number.isFinite(current)) return;

    const starts = availableStarts(
      navigationChannels,
      daySelect.value
    );

    const next = delta > 0
      ? starts.find(value => value > current)
      : starts.slice().reverse().find(value => value < current);

    if (next === undefined) return;

    const hour = String(Math.floor(next / 60)).padStart(2, '0');
    const minute = String(next % 60).padStart(2, '0');

    timeInput.value = hour + ':' + minute;

    timeInput.dispatchEvent(
      new Event('change', { bubbles: true })
    );
  }

  prevHour.addEventListener('click', () => changeHour(-1));
  nextHour.addEventListener('click', () => changeHour(1));

  const status = document.getElementById('tvguia-status');

  const scrollPrev = document.getElementById('tvguia-scroll-prev');
  const scrollNext = document.getElementById('tvguia-scroll-next');

  function updateScrollArrows() {
    const max = Math.max(0, list.scrollWidth - list.clientWidth);
    scrollPrev.disabled = list.scrollLeft <= 2;
    scrollNext.disabled = list.scrollLeft >= max - 2;
  }

  function scrollCards(direction) {
    const card = list.querySelector('.tvguia-card');
    if (!card) return;

    const gap = parseFloat(getComputedStyle(list).gap) || 0;
    const distance = card.getBoundingClientRect().width + gap;

    list.scrollBy({
      left: direction * distance,
      behavior: 'smooth'
    });
  }

  scrollPrev.addEventListener('click', () => scrollCards(-1));
  scrollNext.addEventListener('click', () => scrollCards(1));
  list.addEventListener('scroll', updateScrollArrows, { passive: true });
  window.addEventListener('resize', updateScrollArrows);

  const scrollObserver = new MutationObserver(() => {
    list.scrollLeft = 0;
    requestAnimationFrame(updateScrollArrows);
  });
  scrollObserver.observe(list, { childList: true });


  const days = [
    ['lunes', 'Lunes'], ['martes', 'Martes'],
    ['mi\u00e9rcoles', 'Mi\u00e9rcoles'],
    ['jueves', 'Jueves'], ['viernes', 'Viernes']
  ];

  const logosByPeriod = {
    'schedule-1992-07': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal-13-logo-1992-variante.webp',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-te-ve-logo-1992.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1993-02': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1993-11': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-2-1993-logo.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1993-05': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1994-06': {
      'Telefe': 'Telefe_1990_2.webp',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1994-10': {
      'Telefe': 'Telefe_1990_2.webp',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'canal9-1990-120x120.png',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1995-05': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1995-10': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1996-04': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1996-08': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp'
    },
    'schedule-1997-05': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1997-12': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-2-1993-logo.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1998-04': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-canal-2-1999.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1998-11': {
      'Telefe': 'telefe-1990-120x120.png',
      'Canal 13': 'canal13-1990-120x120.png',
      'Canal 9': 'Canal_9_Argentina_1995-1998.webp',
      'América': 'america-canal-2-1999.webp',
      'ATC': 'ATC_logo_120x120_transparente.png'
    },
    'schedule-1999-04': {
      'Telefe': 'telefe-1999-logo.webp',
      'Canal 13': 'canal13-1990-120x120.png',
      'Azul TV': 'azul-tv-logo-transparent.png',
      'América': 'america-1990-120x120px.png'
    }
  };



  let productionTitles = new Map();
  let productionImages = new Map();
  let productionFallbackImages = new Map();

  function minutes(value) {
    const parts = value.split(':').map(Number);
    return parts[0] * 60 + parts[1];
  }

  function titleFor(entry) {
    return entry.title || productionTitles.get(entry.production_id) || '';
  }

  function active(entry, now) {
    let start = minutes(entry.start);
    let end = entry.end ? minutes(entry.end) : start + 30;
    if (end <= start) end += 1440;
    return (now >= start && now < end) ||
      (now + 1440 >= start && now + 1440 < end);
  }

  function el(tag, cls, value) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (value !== undefined) n.textContent = value;
    return n;
  }


  function nextStart(channel, day, now) {
    const starts = channel.entries
      .filter(entry =>
        Array.isArray(entry.days) &&
        entry.days.includes(day)
      )
      .map(entry => minutes(entry.start))
      .filter(value => Number.isFinite(value))
      .sort((a, b) => a - b);

    const upcoming = starts.find(value => value > now);

    if (upcoming === undefined) return null;

    const hour = String(Math.floor(upcoming / 60)).padStart(2, '0');
    const minute = String(upcoming % 60).padStart(2, '0');

    return hour + ':' + minute;
  }

  function render(channels) {
    list.replaceChildren();
    const day = daySelect.value;
    const now = minutes(timeInput.value);

    /* tvguia-fiction-priority-1992-07-v1 */
    const cards = channels.map(channel => ({
      channel,
      entry: channel.entries.find(e =>
        Array.isArray(e.days) &&
        e.days.includes(day) && active(e, now)
      )
    }));

    if (currentPeriod.id === 'schedule-1992-07') {
      const visibleLimit = 3;

      const isFiction = item =>
        item.entry && item.entry.type === 'production';

      for (let i = visibleLimit; i < cards.length; i++) {
        if (!isFiction(cards[i])) continue;

        let target = -1;

        for (let j = visibleLimit - 1; j >= 0; j--) {
          if (!isFiction(cards[j])) {
            target = j;
            break;
          }
        }

        if (target === -1) break;

        const fiction = cards.splice(i, 1)[0];
        cards.splice(target, 0, fiction);
      }
    }

    /* tvguia-fiction-priority-1999-04-v1 */
    if (currentPeriod.id === 'schedule-1999-04') {
      const visibleLimit = 3;

      const fictionIds = new Set([
        'T0035', 'T0023', 'T0036', 'T0042',
        'T0095', 'T0139', 'T0118', 'T0135', 'V148',
        'T0089', 'T0091', 'T0090', 'T0146'
      ]);

      const isFiction = item =>
        item.entry && (
          item.entry.type === 'production' ||
          fictionIds.has(item.entry.production_id)
        );

      for (let i = visibleLimit; i < cards.length; i++) {
        if (!isFiction(cards[i])) continue;

        let target = -1;

        for (let j = visibleLimit - 1; j >= 0; j--) {
          if (!isFiction(cards[j])) {
            target = j;
            break;
          }
        }

        if (target === -1) break;

        [cards[target], cards[i]] = [cards[i], cards[target]];
      }
    }

    /* tvguia-fiction-priority-1993-02-v1 */
    if (currentPeriod.id === 'schedule-1993-02') {
      const weekdays = [
        'lunes', 'martes', 'mi\u00e9rcoles',
        'jueves', 'viernes'
      ];

      const selectedSlot =
        (now >= 18 * 60 && now < 19 * 60) ||
        (now >= 20 * 60 && now < 21 * 60);

      if (weekdays.includes(day) && selectedSlot) {
        const channelOrder = [
          'Telefe',
          'Canal 9',
          'Am\u00e9rica',
          'Canal 13'
        ];

        const rank = item => {
          const index = channelOrder.indexOf(
            item.channel.channel
          );
          return index === -1 ? channelOrder.length : index;
        };

        cards.sort((a, b) => rank(a) - rank(b));
      }
    }


    /* tvguia-fiction-priority-1994-v1 */
    if (
      currentPeriod.id === 'schedule-1994-06' ||
      currentPeriod.id === 'schedule-1994-10'
    ) {
      const june = currentPeriod.id === 'schedule-1994-06';

      const weekdays = [
        'lunes', 'martes', 'mi\u00e9rcoles',
        'jueves', 'viernes'
      ];

      const T = 'Telefe';
      const C13 = 'Canal 13';
      const C9 = 'Canal 9';
      const A = 'Am\u00e9rica';

      let channelOrder = null;

      if (weekdays.includes(day)) {

        // 18:00 - 19:00
        if (now >= 18 * 60 && now < 19 * 60) {
          channelOrder = june
            ? [C13, T, C9, A]
            : [C13, C9, T, A];
        }

        // 19:00 - 20:00
        else if (now >= 19 * 60 && now < 20 * 60) {
          channelOrder = [C13, T, C9, A];
        }

        // 21:00 - 22:00
        else if (now >= 21 * 60 && now < 22 * 60) {

          if (day === 'lunes') {
            channelOrder = june
              ? [C9, T, C13, A]
              : [T, C9, C13, A];
          }

          else if (day === 'martes') {
            channelOrder = june
              ? [C9, C13, T, A]
              : [C13, C9, T, A];
          }

          else if (day === 'mi\u00e9rcoles') {
            channelOrder = [T, C9, A, C13];
          }

          else if (day === 'jueves' || day === 'viernes') {
            channelOrder = [T, C13, C9, A];
          }
        }

        // Martes 22:00 - 23:00
        else if (
          day === 'martes' &&
          now >= 22 * 60 &&
          now < 23 * 60
        ) {
          channelOrder = [C9, C13, A, T];
        }

        // Martes 23:00 - 23:30
        else if (
          day === 'martes' &&
          now >= 23 * 60 &&
          now < 23 * 60 + 30
        ) {
          channelOrder = [C13, C9, A, T];
        }
      }

      if (channelOrder) {
        const rank = item => {
          const index = channelOrder.indexOf(
            item.channel.channel
          );

          return index === -1
            ? channelOrder.length
            : index;
        };

        cards.sort((a, b) => rank(a) - rank(b));
      }
    }


    /* tvguia-fiction-priority-1995-10-v1 */
    if (currentPeriod.id === 'schedule-1995-10') {
      const weekdays = [
        'lunes', 'martes', 'mi\u00e9rcoles',
        'jueves', 'viernes'
      ];

      const afternoon =
        weekdays.includes(day) &&
        now >= 17 * 60 && now < 18 * 60;

      const tuesdayNight =
        day === 'martes' &&
        now >= 21 * 60 && now < 22 * 60;

      if (afternoon || tuesdayNight) {
        const channelOrder = [
          'Canal 9', 'Canal 13', 'Telefe', 'Am\u00e9rica'
        ];

        const rank = item => {
          const index = channelOrder.indexOf(item.channel.channel);
          return index === -1 ? channelOrder.length : index;
        };

        cards.sort((a, b) => rank(a) - rank(b));
      }
    }


    /* tvguia-fiction-priority-1993-11-v1 */
    if (currentPeriod.id === 'schedule-1993-11') {

      const T = 'Telefe';
      const C = 'Canal 13';
      const N = 'Canal 9';
      const A = 'ATC';
      const M = 'Am\u00e9rica';

      const weekdays = [
        'lunes', 'martes', 'mi\u00e9rcoles',
        'jueves', 'viernes'
      ];

      const slot = (start, end) =>
        now >= start * 60 && now < end * 60;

      let channelOrder = null;

      // Programacion diaria
      if (weekdays.includes(day)) {

        if (slot(13, 14)) {
          channelOrder = [N, C, T];
        } else if (slot(15, 16)) {
          channelOrder = [C, N, T];
        } else if (slot(16, 17)) {
          channelOrder = [N, C, T];
        } else if (slot(17, 18)) {
          channelOrder = [C, T, N];
        } else if (slot(18, 19)) {
          channelOrder = [C, N, T];
        }
      }

      // Lunes
      if (day === 'lunes') {
        if (slot(21, 22)) {
          channelOrder = [T, N, A, C];
        } else if (slot(22, 23)) {
          channelOrder = [N, A, T, C];
        }
      }

      // Martes
      if (day === 'martes') {
        if (slot(21, 22)) {
          channelOrder = [C, N, T];
        }
      }

      // Miercoles
      if (day === 'mi\u00e9rcoles') {
        if (slot(22, 23)) {
          channelOrder = [C, T, N];
        } else if (slot(23, 24)) {
          channelOrder = [M];
        }
      }

      // Jueves
      if (day === 'jueves') {
        if (slot(21, 22)) {
          channelOrder = [C, N, T];
        } else if (slot(22, 23)) {
          channelOrder = [M, N, T, C];
        }
      }

      // Viernes
      if (day === 'viernes') {
        if (slot(22, 23)) {
          channelOrder = [T, N, M, C, A];
        } else if (slot(23, 24)) {
          channelOrder = [A, N, M, T, C];
        }
      }

      if (channelOrder) {
        const rank = item => {
          const index = channelOrder.indexOf(
            item.channel.channel
          );

          return index === -1
            ? channelOrder.length
            : index;
        };

        cards.sort((a, b) => rank(a) - rank(b));
      }
    }


    /* tvguia-fiction-priority-1993-05-v2 */
    if (currentPeriod.id === 'schedule-1993-05') {

      const priority = [
        'apasionada',
        'primer amor',
        'el arbol azul',
        'jugate conmigo'
      ];

      const rank = item => {
        if (!item.entry) return -1;

        const title = titleFor(item.entry)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .trim();

        return priority.indexOf(title);
      };

      const ranks = cards.map(rank);

      if (priority.every((_, index) => ranks.includes(index))) {
        cards.sort((a, b) => {
          const ra = rank(a);
          const rb = rank(b);

          return (ra < 0 ? priority.length : ra) -
                 (rb < 0 ? priority.length : rb);
        });
      }
    }



    /* tvguia-new-series-priority-1993-05-v1 */
    if (currentPeriod.id === 'schedule-1993-05') {
      const targetId =
        day === 'viernes' &&
        now >= 21 * 60 && now < 22 * 60
          ? 'V386'
          : day === 'mi\u00e9rcoles' &&
            now >= 22 * 60 && now < 23 * 60
            ? 'V387'
            : null;

      if (targetId) {
        const index = cards.findIndex(card =>
          card.entry &&
          card.entry.production_id === targetId
        );

        if (index > 0) {
          const [card] = cards.splice(index, 1);
          cards.unshift(card);
        }
      }
    }

    /* tvguia-fiction-priority-1997-05-v1 */
    if (currentPeriod.id === 'schedule-1997-05') {

      const weekdays = [
        'lunes', 'martes', 'mi\u00e9rcoles',
        'jueves', 'viernes'
      ];

      if (weekdays.includes(day)) {

        let order = [];

        // 14hs: Como Pan Caliente, Adivina Adivinador
        if (now >= 14 * 60 && now < 15 * 60) {
          order = ['Canal 13', 'Telefe'];
        }

        // 15hs: De Corazon, La Ninera / Loco por Ti
        else if (now >= 15 * 60 && now < 16 * 60) {
          order = ['Canal 13', 'Telefe'];
        }

        // 16hs: Causa Comun, Hablemos Claro, Luz Clarita
        else if (now >= 16 * 60 && now < 17 * 60) {
          order = ['Canal 13', 'Canal 9', 'Telefe'];
        }

        // 17hs: Cebollitas, De la Nuca
        else if (now >= 17 * 60 && now < 18 * 60) {
          order = ['Telefe', 'Canal 9'];
        }

        // 18hs: Chiquititas, 90-60-90, Gente que Busca Gente
        else if (now >= 18 * 60 && now < 19 * 60) {
          order = ['Telefe', 'Canal 9', 'Am\u00e9rica'];
        }

        // 19hs: Hombre de Mar, Herederos, Telefe Noticias
        else if (now >= 19 * 60 && now < 20 * 60) {
          order = ['Canal 13', 'Canal 9', 'Telefe'];
        }

        // Martes, miercoles y jueves a las 21hs
        else if (
          now >= 21 * 60 && now < 22 * 60 &&
          ['martes', 'mi\u00e9rcoles', 'jueves'].includes(day)
        ) {
          order = ['Telefe', 'Canal 13', 'Canal 9'];
        }

        function rank1997(card) {

          const index = order.indexOf(card.channel.channel);

          if (index !== -1) {
            return index;
          }

          const entry = card.entry || {};

          const hasFictionImage =
            entry.production_id &&
            (
              entry.image ||
              productionImages.get(entry.production_id) ||
              productionFallbackImages.get(entry.production_id)
            );

          return hasFictionImage ? 100 : 101;
        }

        cards.sort(
          (a, b) => rank1997(a) - rank1997(b)
        );
      }
    }


    /* tvguia-fiction-priority-1997-12-v1 */
    if (currentPeriod.id === 'schedule-1997-12') {
      function rankDecember1997(card) {
        const entry = card.entry || {};

        const hasImage =
          entry.image ||
          productionImages.get(entry.production_id) ||
          productionFallbackImages.get(entry.production_id);

        if (entry.production_id && hasImage) return 0;
        if (entry.production_id) return 1;
        if (hasImage) return 2;
        return 3;
      }

      cards.sort(
        (a, b) => rankDecember1997(a) - rankDecember1997(b)
      );
    }

    /* tvguia-fiction-priority-1998-04-v1 */
    if (currentPeriod.id === 'schedule-1998-04') {
      const rank199804 = (card) => {
        const entry = card.entry;
        const id = entry.production_id;
        const image = entry.image ||
          productionImages.get(id) ||
          productionFallbackImages.get(id);

        if (id && image) return 0;
        if (id) return 1;
        if (image) return 2;
        return 3;
      };

      cards.sort((a, b) => rank199804(a) - rank199804(b));
    }


    /* tvguia-fiction-priority-1996-04-v1 */
    if (currentPeriod.id === 'schedule-1996-04') {
      const priority = [
        'la nena',
        'montana rusa otra vuelta',
        'telefe noticias',
        'el periscopio'
      ];

      const rank = item => {
        if (!item.entry) return -1;

        const title = titleFor(item.entry)
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[,]/g, '')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();

        return priority.indexOf(title);
      };

      const ranks = cards.map(rank);

      if (priority.every((_, index) => ranks.includes(index))) {
        cards.sort((a, b) => {
          const ra = rank(a);
          const rb = rank(b);

          return (ra < 0 ? priority.length : ra)
               - (rb < 0 ? priority.length : rb);
        });
      }
    }

    /* tvguia-fiction-priority-1998-11-v1 */
    if (currentPeriod.id === 'schedule-1998-11') {
      const rank199811 = (card) => {
        const entry = card.entry;
        const id = entry.production_id;
        const image = entry.image ||
          productionImages.get(id) ||
          productionFallbackImages.get(id);

        if (id && image) return 0;
        if (id) return 1;
        if (image) return 2;
        return 3;
      };

      cards.sort((a, b) => rank199811(a) - rank199811(b));
    }

    cards.forEach(({ channel, entry }) => {

      const card = el('article', 'tvguia-card');
      const picture = el('div', 'tvguia-picture');
      const periodLogos = logosByPeriod[currentPeriod.id] || {};
      const logoName = periodLogos[channel.channel];
      const logoPath = logoName
        ? 'images/logos/' + logoName : '';

      const validImage = value =>
        value && !/schedules-thumbnails/i.test(value);

      const directImage = entry && entry.image;
      const catalogImage = entry &&
        productionImages.get(entry.production_id);
      const fallbackImage = entry &&
        productionFallbackImages.get(entry.production_id);

      const imagePath =
        [directImage, catalogImage, fallbackImage]
          .find(validImage);

      if (imagePath) {
        if (/verticals|280x420/i.test(imagePath)) {
          picture.classList.add('tvguia-vertical-clean');
        }
        const img = el('img');
        img.src = imagePath;
        img.alt = titleFor(entry);
        img.loading = 'lazy';
        picture.append(img);
      } else {
        const fallback = el('div', 'tvguia-fallback');
        if (logoPath) {
          const img = el('img');
          img.src = logoPath;
          img.alt = channel.channel;
          fallback.append(img);
        }
        picture.append(fallback);
      }

      card.append(picture);
      const info = el('div', 'tvguia-info');

      if (logoPath) {
        const logo = el('img', 'tvguia-logo');
        logo.src = logoPath;
        logo.alt = channel.channel;
        info.append(logo);
      }

      const details = el('div');
      details.append(el('div', 'tvguia-title',
        entry
          ? titleFor(entry)
          : (() => {
            const start = nextStart(channel, day, now);
            return start
              ? 'La programaci\u00f3n empieza a las ' + start + ' hs'
              : 'Sin programaci\u00f3n registrada';
          })()
      ));

      if (entry) {
        details.append(el('span', 'tvguia-hours',
          entry.start + ' hs - ' + entry.end + ' hs'
        ));
      }

      info.append(details);
      card.append(info);
      list.append(card);
    });

    status.textContent =
      '\u0050rogramaci\u00f3n de ' + currentPeriod.label + ' \u00b7 ' +
      days.find(d => d[0] === day)[1] +
      ' \u00b7 ' + timeInput.value + ' hs';
  }

  const shortDays = {
    'lunes': 'Lun',
    'martes': 'Mar',
    'mi\u00e9rcoles': 'Mi\u00e9',
    'jueves': 'Jue',
    'viernes': 'Vie'
  };

  days.forEach(([value, label]) => {
    const option = el('option', '', shortDays[value] || label);
    option.value = value;
    daySelect.append(option);
  });

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Argentina/Buenos_Aires',
    weekday: 'long', hour: '2-digit', minute: '2-digit',
    hourCycle: 'h23'
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(new Date())
      .filter(p => p.type !== 'literal')
      .map(p => [p.type, p.value])
  );
  const weekday = {
    monday: 'lunes', tuesday: 'martes',
    wednesday: 'mi\u00e9rcoles', thursday: 'jueves',
    friday: 'viernes'
  };
  daySelect.value = weekday[parts.weekday.toLowerCase()] || 'lunes';
  timeInput.value = parts.hour + ':' + parts.minute;

  Promise.all([
    fetch('schedules.json').then(r => {
      if (!r.ok) throw new Error('No se pudo cargar schedules.json');
      return r.json();
    }),
    fetch('data.json', { cache: 'no-cache' }).then(r => {
      if (!r.ok) throw new Error('No se pudo cargar data.json');
      return r.json();
    })
  ]).then(([scheduleData, productionData]) => {
    productionTitles = new Map(
      productionData.items.map(item => [item.id, item.title])
    );
    productionImages = new Map(
      productionData.items
        .filter(item => item.horizontal_image)
        .map(item => [item.id, item.horizontal_image])
    );

    productionFallbackImages = new Map(
      productionData.items
        .filter(item => item.image)
        .map(item => [item.id, item.image])
    );
    const periods = scheduleData.schedules.filter(period =>
    period.year >= 1990 && period.year <= 1999
  );
    periodSelect.replaceChildren();

    periods.forEach(period => {
      const option = el('option', '', period.label);
      option.value = period.id;
      periodSelect.append(option);
    });

    function selectPeriod() {
      currentPeriod = periods.find(
        period => period.id === periodSelect.value
      );

      if (!currentPeriod) return;

      navigationChannels = currentPeriod.channels.filter(channel =>
        Array.isArray(channel.entries) &&
        channel.entries.length > 0
      );

      render(navigationChannels);
    }

    const requestedPeriod = new URLSearchParams(
      window.location.search
    ).get('period');

    periodSelect.value = periods.some(
      period => period.id === requestedPeriod
    )
      ? requestedPeriod
      : 'schedule-1992-07';

    periodSelect.addEventListener('change', selectPeriod);
    daySelect.addEventListener('change', selectPeriod);
    timeInput.addEventListener('change', selectPeriod);

    selectPeriod();
  }).catch(error => {
    status.textContent = error.message;
  });
})();
