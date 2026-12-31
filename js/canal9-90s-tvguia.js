(() => {
  'use strict';

  const root = document.getElementById('canal9-guia-90s');
  if (!root) return;

  const get = id => document.getElementById(id);

  const periodSelect = get('canal9-guide-period');
  const daySelect = get('canal9-guide-day');
  const timeInput = get('canal9-guide-time');
  const list = get('canal9-guide-list');
  const status = get('canal9-guide-status');
  const prev = get('canal9-guide-prev');
  const next = get('canal9-guide-next');
  const more = get('canal9-guide-more');


  const historicalLogos = {"libertad": "images/logos/canal9-1990-120x120.png", "canal9": "images/logos/Canal_9_Argentina_1995-1998.webp", "azul": "images/logos/azul-tv-logo-transparent.png"};

  let logo = historicalLogos.libertad;
  let channelName = 'Canal 9 Libertad';

  function updateHistoricalIdentity(period) {
    const year = Number(period.year);

    if (year >= 1999) {
      logo = historicalLogos.azul;
      channelName = 'Azul TV';
    } else if (year >= 1995) {
      logo = historicalLogos.canal9;
      channelName = 'Canal 9';
    } else {
      logo = historicalLogos.libertad;
      channelName = 'Canal 9 Libertad';
    }
  }


  const days = [
    ['lunes', 'Lun'],
    ['martes', 'Mar'],
    ['mi\u00e9rcoles', 'Mi\u00e9'],
    ['jueves', 'Jue'],
    ['viernes', 'Vie']
  ];

  let periods = [];
  let productions = new Map();
  let activeYear = 'all';

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function minutes(value) {
    const parts = String(value || '').split(':').map(Number);
    return parts[0] * 60 + parts[1];
  }

  function broadcastMinutes(value) {
    const time = minutes(value);
    return time < 360 ? time + 1440 : time;
  }

  function channelFor(period) {
    return period.channels.find(channel =>
      ['canal9', 'canal9azultv', 'azultv', 'azultelevision']
        .includes(String(channel.channel || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, ''))
    );
  }

  function titleFor(entry) {
    const item = productions.get(entry.production_id) || {};
    return entry.title || item.title || 'Programa sin titulo';
  }

  function imageFor(entry) {
    const item = productions.get(entry.production_id) || {};

    return [
      entry.image,
      item.horizontal_image,
      item.image
    ].find(path =>
      path && !/schedules-thumbnails/i.test(path)
    );
  }

  function createCard(entry) {
    const card = el('article', 'tvguia-card');
    const picture = el('div', 'tvguia-picture');

    const path = imageFor(entry);

    function fallback() {
      picture.replaceChildren();
      picture.classList.remove('tvguia-vertical-clean');

      const holder = el('div', 'tvguia-fallback');
      const image = el('img');
      image.src = logo;
      image.alt = channelName;
      holder.append(image);
      picture.append(holder);
    }

    if (path) {
      const image = el('img');
      image.src = path;
      image.alt = titleFor(entry);
      image.loading = 'lazy';

      if (/verticals|280x420/i.test(path)) {
        picture.classList.add('tvguia-vertical-clean');
      }

      image.addEventListener('error', fallback, { once: true });
      picture.append(image);
    } else {
      fallback();
    }

    const info = el('div', 'tvguia-info');

    const channelLogo = el('img', 'tvguia-logo');
    channelLogo.src = logo;
    channelLogo.alt = channelName;

    const details = el('div');

    details.append(
      el('div', 'tvguia-title', titleFor(entry)),
      el('span', 'tvguia-hours',
        entry.start + ' hs - ' + (entry.end || 'Sin dato'))
    );

    info.append(channelLogo, details);
    card.append(picture, info);

    card.dataset.start = entry.start;

    return card;
  }

  function updateArrows() {
    prev.disabled = list.scrollLeft <= 2;
    next.disabled =
      list.scrollLeft + list.clientWidth >= list.scrollWidth - 2;
  }

  function move(direction) {
    const card = list.querySelector('.tvguia-card');
    if (!card) return;

    const gap = parseFloat(getComputedStyle(list).gap) || 0;

    list.scrollBy({
      left: direction * (card.getBoundingClientRect().width + gap),
      behavior: 'smooth'
    });
  }

  function render() {
    list.replaceChildren();

    const period = periods.find(p => p.id === periodSelect.value);

    if (!period) {
      status.textContent =
        'No hay programacion registrada para el ano seleccionado.';
      more.hidden = true;
      updateArrows();
      return;
    }

    more.hidden = false;
    more.href = 'tv-90s.html?period=' +
      encodeURIComponent(period.id) + '#tv90s-tv-guia';

    updateHistoricalIdentity(period);
    const channel = channelFor(period);

    const entries = channel.entries.filter(entry =>
      Array.isArray(entry.days) &&
      entry.days.includes(daySelect.value) &&
      Number.isFinite(minutes(entry.start))
    ).sort((a, b) => broadcastMinutes(a.start) - broadcastMinutes(b.start));

    const now = broadcastMinutes(timeInput.value);

    let selected = entries.findIndex(entry => {
      const start = broadcastMinutes(entry.start);
      let end = entry.end ? broadcastMinutes(entry.end) : start + 30;

      if (end <= start) end += 1440;

      return now >= start && now < end;
    });

    if (selected < 0) {
      selected = entries.findIndex(entry =>
        broadcastMinutes(entry.start) >= now
      );
    }

    if (selected < 0) selected = entries.length - 1;

    entries.forEach((entry, index) => {
      const card = createCard(entry);

      if (index === selected) {
        card.classList.add('is-selected');
      }

      list.append(card);
    });

    status.textContent = entries.length
      ? channelName + ' \u00b7 ' + period.label +
        ' \u00b7 ' + daySelect.value +
        ' \u00b7 ' + entries.length + ' programas'
      : 'Sin programacion registrada para este dia.';

    requestAnimationFrame(() => {
      const card = list.children[selected];

      const first = list.firstElementChild;

      const position = card && first
        ? card.offsetLeft - first.offsetLeft
        : 0;

      list.scrollTo({
        left: position,
        behavior: 'instant'
      });

      updateArrows();
    });
  }

  /* canal990s-dynamic-guide-v1 */
  let initialGuide = true;

  function initializeGuideClock() {
    const parts = new Intl.DateTimeFormat('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      weekday: 'long',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).formatToParts(new Date());

    const values = Object.fromEntries(
      parts.map(part => [part.type, part.value])
    );

    timeInput.value = values.hour + ':' + values.minute;

    const weekday = values.weekday.normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').toLowerCase();

    const options = Array.from(daySelect.options);

    const matchingDay = options.find(option =>
      option.value.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .trim().toLowerCase() === weekday
    );

    if (matchingDay) {
      daySelect.value = matchingDay.value;
    } else if (options.length) {
      daySelect.value = options[0].value;
    }
  }

  function chooseInitialPeriod(visible) {
    let previous = '';

    try {
      previous = sessionStorage.getItem(
        'canal990s-last-guide-period'
      ) || '';
    } catch (error) {}

    const alternatives = visible.filter(
      period => period.id !== previous
    );

    const pool = alternatives.length ? alternatives : visible;
    const selected = pool[Math.floor(Math.random() * pool.length)];

    try {
      sessionStorage.setItem(
        'canal990s-last-guide-period', selected.id
      );
    } catch (error) {}

    return selected.id;
  }

  function updatePeriods() {
    const previous = periodSelect.value;

    const visible = periods.filter(period =>
      activeYear === 'all' ||
      Number(period.year) === Number(activeYear)
    );

    periodSelect.replaceChildren();

    visible.forEach(period => {
      const option = el('option', '', period.label);
      option.value = period.id;
      periodSelect.append(option);
    });

    if (initialGuide && visible.length) {
      periodSelect.value = chooseInitialPeriod(visible);
      initializeGuideClock();
      initialGuide = false;
    } else if (visible.some(period => period.id === previous)) {
      periodSelect.value = previous;
    }

    periodSelect.disabled = !visible.length;
    daySelect.disabled = !visible.length;
    timeInput.disabled = !visible.length;

    render();
  }

  function changeHour(direction) {
    const current = minutes(timeInput.value);
    const value = (current + direction * 60 + 1440) % 1440;

    timeInput.value =
      String(Math.floor(value / 60)).padStart(2, '0') +
      ':' + String(value % 60).padStart(2, '0');

    render();
  }

  days.forEach(([value, label]) => {
    const option = el('option', '', label);
    option.value = value;
    daySelect.append(option);
  });

  periodSelect.addEventListener('change', render);
  daySelect.addEventListener('change', render);
  timeInput.addEventListener('change', render);

  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));

  get('canal9-guide-hour-prev').addEventListener(
    'click', () => changeHour(-1)
  );

  get('canal9-guide-hour-next').addEventListener(
    'click', () => changeHour(1)
  );

  list.addEventListener('scroll', updateArrows, { passive: true });
  window.addEventListener('resize', updateArrows);

  document.addEventListener('click', event => {
    const button = event.target.closest('[data-canal9-year]');
    if (!button) return;

    activeYear = button.dataset.canal9Year;
    updatePeriods();
  });


  /* canal990s-guide-touch-v2 */

  let dragState = null;

  list.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    if (event.pointerType !== 'mouse') return;

    dragState = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      left: list.scrollLeft,
      dragging: false
    };
  });

  list.addEventListener('pointermove', event => {
    if (!dragState || event.pointerId !== dragState.id) return;

    const dx = event.clientX - dragState.x;
    const dy = event.clientY - dragState.y;

    if (!dragState.dragging) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        dragState = null;
        return;
      }

      if (Math.abs(dx) < 10 ||
          Math.abs(dx) < Math.abs(dy) * 1.2) return;

      dragState.dragging = true;
      list.classList.add('is-dragging');
      list.setPointerCapture(event.pointerId);
    }

    list.scrollLeft = dragState.left - dx;

    if (event.cancelable) event.preventDefault();
  }, { passive: false });

  function finishDrag(event) {
    if (!dragState || event.pointerId !== dragState.id) return;

    const state = dragState;
    dragState = null;

    list.classList.remove('is-dragging');

    if (state.dragging) {
      const card = list.querySelector('.tvguia-card');

      if (card) {
        const gap = parseFloat(getComputedStyle(list).gap) || 0;
        const step = card.getBoundingClientRect().width + gap;

        const dx = event.clientX - state.x;

        let position = Math.round(list.scrollLeft / step);

        if (event.type === 'pointerup' && Math.abs(dx) >= 40) {
          position = Math.round(state.left / step) +
            (dx < 0 ? 1 : -1);
        }

        list.scrollTo({
          left: Math.max(0, position * step),
          behavior: 'smooth'
        });
      }
    }

    if (list.hasPointerCapture(event.pointerId)) {
      list.releasePointerCapture(event.pointerId);
    }

    updateArrows();
  }

  list.addEventListener('pointerup', finishDrag);
  list.addEventListener('pointercancel', finishDrag);
  list.addEventListener('lostpointercapture', finishDrag);

  list.addEventListener('pointerleave', () => {
    if (dragState && !dragState.dragging) dragState = null;
  });

  list.addEventListener('dragstart', event => {
    event.preventDefault();
  });

  Promise.all([
    fetch('schedules.json').then(response => {
      if (!response.ok) throw new Error('schedules.json');
      return response.json();
    }),
    fetch('data.json').then(response => {
      if (!response.ok) throw new Error('data.json');
      return response.json();
    })
  ]).then(([scheduleData, productionData]) => {
    productions = new Map(
      productionData.items.map(item => [item.id, item])
    );

    periods = scheduleData.schedules.filter(period =>
      Number(period.year) >= 1990 &&
      Number(period.year) <= 1999 &&
      channelFor(period)
    ).sort((a, b) =>
      Number(a.year) - Number(b.year) ||
      Number(a.month) - Number(b.month)
    );

    const selectedYear = document.querySelector(
      '[data-canal9-year][aria-pressed="true"]'
    );

    if (selectedYear) {
      activeYear = selectedYear.dataset.canal9Year;
    }

    updatePeriods();
  }).catch(error => {
    status.textContent =
      'No se pudo cargar la programacion: ' + error.message;
  });
})();
