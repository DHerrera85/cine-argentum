/* Cine Argentum - Flow portal controller */
(function () {
  'use strict';

  const VERSION = '20261224-1';

  const POSTER_PLACEHOLDER =
    'images/verticals/placeholder-280x420.svg';

  const HORIZONTAL_PLACEHOLDER =
    'images/horizontals-320x180/placeholder-320x180.svg';

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'series', label: 'Series' },
    { value: 'movies', label: 'Pel\u00edculas' }
  ];

  const state = {
    items: [],
    rankings: null,
    year: null,
    category: 'general',
    catalogYear: 'all',
    catalogGenre: 'all'
  };

  const $ = id => document.getElementById(id);

  function createElement(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }

    return node;
  }

  async function fetchJSON(path) {

    const response = await fetch(
      path + '?v=' + VERSION,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      throw new Error(
        path + ': HTTP ' + response.status
      );
    }

    return response.json();
  }

  function normalize(value) {

    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  function hasFlowAvailability(item) {

    const values = [
      item.channel,
      item.platform,
      ...(Array.isArray(item.platforms)
        ? item.platforms : []),
      ...(Array.isArray(item.channels)
        ? item.channels : [])
    ];

    return values.some(
      value => normalize(value).includes('flow')
    );
  }

  function isMovie(item) {
    return normalize(item.type) === 'pelicula';
  }

  function getFlowItems() {

    return state.items.filter(
      hasFlowAvailability
    );
  }

  function createCard(entry, options = {}) {

    const horizontal = Boolean(options.horizontal);

    const card = createElement(
      entry.href ? 'a' : 'article',
      'flow-card'
    );

    if (entry.href) {
      card.href = entry.href;
    }

    const media = createElement(
      'div',
      'flow-media'
    );

    if (entry.rank != null) {

      media.dataset.rank = String(entry.rank);

      card.setAttribute(
        'aria-label',
        'Puesto ' + entry.rank + ': ' + entry.title
      );
    }

    const usePoster = horizontal &&
      !entry.hasHorizontal &&
      entry.hasPoster;

    if (usePoster) {
      media.classList.add('uses-poster-fallback');
    }

    const placeholder = horizontal
      ? HORIZONTAL_PLACEHOLDER
      : POSTER_PLACEHOLDER;

    const image = createElement('img');

    image.src = horizontal
      ? (
          entry.hasHorizontal
            ? entry.horizontal
            : usePoster
              ? entry.poster
              : placeholder
        )
      : entry.poster || placeholder;

    image.alt = entry.title;
    image.loading = 'lazy';
    image.decoding = 'async';

    function showMissingArtwork() {

      const fallback = createElement(
        'div',
        'flow-artwork-fallback',
        entry.title
      );

      media.replaceChildren(fallback);
    }

    const hasArtwork = horizontal
      ? entry.hasHorizontal || entry.hasPoster
      : entry.hasPoster;

    if (hasArtwork) {

      media.appendChild(image);

      image.addEventListener(
        'error',
        showMissingArtwork,
        { once: true }
      );

    } else {

      showMissingArtwork();
    }

    const info = createElement(
      'div',
      'flow-card-info'
    );

    info.appendChild(
      createElement(
        'span',
        'flow-card-title',
        entry.title
      )
    );

    if (entry.meta) {

      info.appendChild(
        createElement(
          'p',
          'flow-card-meta',
          entry.meta
        )
      );
    }

    card.append(media, info);

    return card;
  }

  function renderTrack(id, entries, horizontal) {

    const container = $(id);

    container.replaceChildren();

    if (!entries.length) {

      container.appendChild(
        createElement(
          'li',
          'flow-empty',
          'No hay producciones registradas.'
        )
      );

      return;
    }

    const fragment = document.createDocumentFragment();

    entries.forEach(entry => {

      const li = createElement('li');

      li.appendChild(
        createCard(entry, { horizontal })
      );

      fragment.appendChild(li);
    });

    container.appendChild(fragment);
    container.scrollLeft = 0;
  }

  function renderButtons(
    containerId,
    options,
    active,
    onSelect
  ) {

    const container = $(containerId);

    container.replaceChildren();

    options.forEach(option => {

      const button = createElement(
        'button',
        '',
        option.label
      );

      button.type = 'button';

      const selected = option.value === active;

      button.classList.toggle(
        'active',
        selected
      );

      button.setAttribute(
        'aria-pressed',
        String(selected)
      );

      button.addEventListener('click', () => {

        onSelect(option.value);

        const replacement = Array.from(
          container.querySelectorAll('button')
        ).find(
          node => node.textContent === option.label
        );

        if (replacement) {
          replacement.focus();
        }
      });

      container.appendChild(button);
    });
  }

  function renderRankingSource(report) {

    const container = $('flow-ranking-source');

    container.replaceChildren();

    if (!report) {
      return;
    }

    container.append(
      document.createTextNode(
        'Fuente: ' + report.source +
        ' | Informe anual ' + report.year + ' | '
      )
    );

    try {

      const url = new URL(report.source_url);

      if (
        url.protocol === 'https:' &&
        url.hostname === 'television.com.ar'
      ) {

        const link = createElement(
          'a',
          '',
          'Consultar informe'
        );

        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';

        container.appendChild(link);
      }

    } catch (error) {
      console.warn('Fuente Flow no valida', error);
    }
  }

  function renderRankings() {

    const years = state.rankings.reports
      .map(report => Number(report.year))
      .sort((a, b) => b - a);

    renderButtons(
      'flow-ranking-years',
      years.map(year => ({
        value: year,
        label: String(year)
      })),
      state.year,
      year => {
        state.year = year;
        renderRankings();
      }
    );

    renderButtons(
      'flow-ranking-categories',
      categories,
      state.category,
      category => {
        state.category = category;
        renderRankings();
      }
    );

    const entries = FlowRankings.buildRanking(
      state.rankings,
      state.items,
      state.year,
      state.category
    );

    renderTrack(
      'flow-ranking-list',
      entries,
      true
    );

    renderRankingSource(
      FlowRankings.getReport(
        state.rankings,
        state.year
      )
    );
  }


  // FLOW CATALOG AND FILTERS

  function getFlowSeries() {

    return getFlowItems().filter(
      item => !isMovie(item)
    );
  }

  function getCatalogYear(item) {

    const year = Number(
      item.release_year || item.year
    );

    return Number.isInteger(year) &&
      year >= 1900 && year <= 2100
      ? year
      : null;
  }

  function getGenreValues(item) {

    const values = Array.isArray(item.genre)
      ? item.genre
      : [item.genre];

    return values
      .filter(Boolean)
      .map(value => String(value).trim())
      .filter(Boolean);
  }

  function compareCatalogItems(a, b) {

    const yearDifference =
      (getCatalogYear(b) || 0) -
      (getCatalogYear(a) || 0);

    if (yearDifference !== 0) {
      return yearDifference;
    }

    return String(a.title || '').localeCompare(
      String(b.title || ''),
      'es',
      { sensitivity: 'base' }
    );
  }

  function itemToEntry(item, options = {}) {

    const year = getCatalogYear(item);

    const images = FlowRankings.resolveImages(
      item,
      year
    );

    const genres = getGenreValues(item);

    const metadata = [
      year,
      genres.join(' / ')
    ].filter(Boolean);

    if (options.extra) {
      metadata.push(options.extra);
    }

    return {
      itemId: item.id,
      title: item.title || 'Sin t\u00edtulo',
      href: 'show.html?id=' +
        encodeURIComponent(item.id),
      poster: images.poster,
      horizontal: images.horizontal,
      hasPoster: images.hasPoster,
      hasHorizontal: images.hasHorizontal,
      meta: metadata.join(' \u00b7 ')
    };
  }

  function renderGrid(id, entries) {

    const container = $(id);

    container.replaceChildren();

    if (!entries.length) {

      container.appendChild(
        createElement(
          'p',
          'flow-empty',
          'No hay resultados para estos filtros.'
        )
      );

      return;
    }

    const fragment =
      document.createDocumentFragment();

    entries.forEach(entry => {

      fragment.appendChild(
        createCard(entry)
      );

    });

    container.appendChild(fragment);
  }

  function getFilteredSeries(series) {

    return series.filter(item => {

      const yearMatches =
        state.catalogYear === 'all' ||
        String(getCatalogYear(item)) ===
          state.catalogYear;

      const genreMatches =
        state.catalogGenre === 'all' ||
        getGenreValues(item).some(
          genre => normalize(genre) ===
            state.catalogGenre
        );

      return yearMatches && genreMatches;

    }).sort(compareCatalogItems);
  }

  function renderCatalog() {

    const series = getFlowSeries();

    const years = Array.from(
      new Set(
        series.map(getCatalogYear)
          .filter(Boolean)
      )
    ).sort((a, b) => b - a);

    const genreMap = new Map();

    series.forEach(item => {

      getGenreValues(item).forEach(genre => {

        const key = normalize(genre);

        if (!genreMap.has(key)) {
          genreMap.set(key, genre);
        }

      });

    });

    const genreOptions = Array.from(
      genreMap.entries()
    ).map(([value, label]) => ({
      value,
      label
    })).sort(
      (a, b) => a.label.localeCompare(
        b.label,
        'es'
      )
    );

    renderButtons(
      'flow-year-filters',
      [
        { value: 'all', label: 'Todos' },
        ...years.map(year => ({
          value: String(year),
          label: String(year)
        }))
      ],
      state.catalogYear,
      year => {

        state.catalogYear = year;

        renderCatalog();
      }
    );

    renderButtons(
      'flow-genre-filters',
      [
        { value: 'all', label: 'Todos' },
        ...genreOptions
      ],
      state.catalogGenre,
      genre => {

        state.catalogGenre = genre;

        renderCatalog();
      }
    );

    const filtered = getFilteredSeries(series);

    $('flow-catalog-count').textContent =
      filtered.length + ' de ' +
      series.length + ' series registradas';

    renderGrid(
      'actorMoviesList',
      filtered.map(item => itemToEntry(item))
    );
  }

  function renderFeatured() {

    const entries = getFlowSeries()
      .sort(compareCatalogItems)
      .map(item => itemToEntry(item))
      .filter(entry => entry.hasHorizontal)
      .slice(0, 12);

    $('flow-featured').hidden =
      entries.length === 0;

    renderTrack(
      'flow-featured-list',
      entries,
      true
    );
  }

  function setupCarouselNavigation(id) {

    const track = $(id);

    if (!track || track.dataset.navigationReady) {
      return;
    }

    track.dataset.navigationReady = 'true';


    // FLOW POINTER DRAG

    let activePointer = null;
    let startX = 0;
    let startScroll = 0;
    let dragging = false;
    let suppressClick = false;

    track.addEventListener('dragstart', event => {
      event.preventDefault();
    });

    track.addEventListener('pointerdown', event => {

      if (
        event.pointerType !== 'mouse' ||
        event.button !== 0 ||
        track.scrollWidth <= track.clientWidth + 2
      ) {
        return;
      }

      activePointer = event.pointerId;
      startX = event.clientX;
      startScroll = track.scrollLeft;
      dragging = false;
      suppressClick = false;

    });

    window.addEventListener('pointermove', event => {

      if (event.pointerId !== activePointer) {
        return;
      }

      const distance = event.clientX - startX;

      if (!dragging && Math.abs(distance) > 5) {

        dragging = true;

        track.classList.add('is-dragging');

        track.setPointerCapture(event.pointerId);
      }

      if (!dragging) {
        return;
      }

      event.preventDefault();

      track.scrollLeft = startScroll - distance;

    }, { passive: false });

    function finishPointerDrag(event) {

      if (event.pointerId !== activePointer) {
        return;
      }

      suppressClick = dragging;

      activePointer = null;
      dragging = false;

      track.classList.remove('is-dragging');

      if (track.hasPointerCapture(event.pointerId)) {
        track.releasePointerCapture(event.pointerId);
      }

      if (suppressClick) {
        window.setTimeout(() => {
          suppressClick = false;
        }, 150);
      }
    }

    window.addEventListener(
      'pointerup',
      finishPointerDrag
    );

    window.addEventListener(
      'pointercancel',
      finishPointerDrag
    );

    track.addEventListener('click', event => {

      if (!suppressClick) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      suppressClick = false;

    }, true);

    // FLOW WHEEL NAVIGATION

    track.addEventListener('wheel', event => {

      if (event.ctrlKey || event.defaultPrevented) {
        return;
      }

      // Preserve native horizontal trackpad gestures.
      if (
        Math.abs(event.deltaX) >=
        Math.abs(event.deltaY)
      ) {
        return;
      }

      const maxScroll = Math.max(
        0,
        track.scrollWidth - track.clientWidth
      );

      if (maxScroll <= 2) {
        return;
      }

      const multiplier = event.deltaMode === 1
        ? 16
        : event.deltaMode === 2
          ? track.clientWidth
          : 1;

      const delta = event.deltaY * multiplier;

      const atStart = track.scrollLeft <= 2;
      const atEnd = track.scrollLeft >= maxScroll - 2;

      if (
        (delta < 0 && atStart) ||
        (delta > 0 && atEnd)
      ) {
        return;
      }

      event.preventDefault();

      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      track.scrollBy({
        left: Math.max(
          -track.scrollLeft,
          Math.min(
            maxScroll - track.scrollLeft,
            delta
          )
        ),
        behavior: reducedMotion ? 'auto' : 'smooth'
      });

    }, { passive: false });


    const controls = createElement(
      'div',
      'flow-carousel-controls'
    );

    const previous = createElement(
      'button',
      'flow-carousel-arrow',
      '\u2039'
    );

    const next = createElement(
      'button',
      'flow-carousel-arrow',
      '\u203a'
    );

    previous.type = 'button';
    next.type = 'button';

    previous.setAttribute(
      'aria-label',
      'Desplazar hacia la izquierda'
    );

    next.setAttribute(
      'aria-label',
      'Desplazar hacia la derecha'
    );

    previous.setAttribute('aria-controls', id);
    next.setAttribute('aria-controls', id);

    function move(direction) {

      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      const first = track.children[0];
      const second = track.children[1];

      if (!first) {
        return;
      }

      const step = second
        ? Math.abs(
            second.offsetLeft - first.offsetLeft
          )
        : first.getBoundingClientRect().width;

      track.scrollBy({
        left: direction * step,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    }

    previous.addEventListener(
      'click',
      () => move(-1)
    );

    next.addEventListener(
      'click',
      () => move(1)
    );

    function updateControls() {

      const maxScroll = Math.max(
        0,
        track.scrollWidth - track.clientWidth
      );

      controls.hidden = maxScroll <= 2;

      previous.disabled =
        track.scrollLeft <= 2;

      next.disabled =
        track.scrollLeft >= maxScroll - 2;
    }

    track.addEventListener(
      'scroll',
      updateControls,
      { passive: true }
    );

    controls.append(previous, next);

    track.before(controls);

    if (typeof ResizeObserver !== 'undefined') {

      const observer = new ResizeObserver(
        updateControls
      );

      observer.observe(track);
    }

    const observer = new MutationObserver(
      updateControls
    );

    observer.observe(track, {
      childList: true
    });

    window.addEventListener(
      'resize',
      updateControls
    );

    updateControls();
  }


  // FLOW ADDITIONAL SECTIONS

  const AIR_CHANNELS = [
    {
      label: 'TEC TV',
      aliases: ['tec tv', 'tectv']
    },
    {
      label: 'Telefe',
      aliases: ['telefe']
    },
    {
      label: 'Canal 13',
      aliases: ['canal 13', 'el trece', 'eltrece']
    },
    {
      label: 'Canal 9',
      aliases: ['canal 9', 'elnueve', 'el nueve']
    },
    {
      label: 'TV P\u00fablica',
      aliases: [
        'tv publica',
        'television publica'
      ]
    },
    {
      label: 'Am\u00e9rica',
      aliases: [
        'america',
        'america tv',
        'america television'
      ]
    },
    {
      label: 'Canal 10 de C\u00f3rdoba',
      aliases: [
        'canal 10',
        'canal 10 cordoba',
        'canal 10 de cordoba'
      ]
    },
    {
      label: 'Encuentro',
      aliases: ['encuentro', 'canal encuentro']
    }
  ];

  const CABLE_CHANNELS = [
    {
      label: 'TNT',
      aliases: ['tnt']
    },
    {
      label: 'Paramount Channel',
      aliases: ['paramount channel']
    },
    {
      label: 'Space',
      aliases: ['space']
    },
    {
      label: 'HBO',
      aliases: ['hbo']
    },
    {
      label: 'AXN',
      aliases: ['axn']
    }
  ];

  function parseReleaseDate(value) {

    if (typeof value !== 'string') {
      return null;
    }

    const text = value.trim();

    let year;
    let month;
    let day;

    let match = text.match(
      /^(\d{4})-(\d{2})-(\d{2})$/
    );

    if (match) {

      year = Number(match[1]);
      month = Number(match[2]);
      day = Number(match[3]);

    } else {

      match = text.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
      );

      if (!match) {
        return null;
      }

      day = Number(match[1]);
      month = Number(match[2]);
      year = Number(match[3]);
    }

    const date = new Date(
      Date.UTC(year, month - 1, day)
    );

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  }

  function getUpcomingRelease(
    record,
    now = new Date()
  ) {

    const today = new Date(
      Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      )
    );

    const dates = [
      record.release_date,
      record.fecha_estreno,
      record.premiere_date
    ].map(parseReleaseDate)
      .filter(Boolean)
      .sort((a, b) => a - b);

    const explicitYear = Number(
      record.release_year
    );

    if (
      Number.isInteger(explicitYear) &&
      explicitYear > today.getUTCFullYear() &&
      !dates.some(
        date => date.getUTCFullYear() ===
          explicitYear
      )
    ) {

      return {
        year: explicitYear,
        timestamp: Date.UTC(explicitYear, 0, 1),
        label: String(explicitYear)
      };
    }

    if (dates.length) {

      const date = dates[0];

      if (date <= today) {
        return null;
      }

      return {
        year: date.getUTCFullYear(),
        timestamp: date.getTime(),
        label: new Intl.DateTimeFormat(
          'es-AR',
          {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            timeZone: 'UTC'
          }
        ).format(date)
      };
    }

    const year = Number(
      record.release_year || record.year
    );

    if (
      Number.isInteger(year) &&
      year > today.getUTCFullYear() &&
      year <= 2100
    ) {

      return {
        year,
        timestamp: Date.UTC(year, 0, 1),
        label: String(year)
      };
    }

    return null;
  }

  function buildUpcomingEntries(
    series,
    now = new Date()
  ) {

    const entries = [];

    series.forEach(item => {

      const release = getUpcomingRelease(
        item,
        now
      );

      if (release) {

        const entry = itemToEntry(item);

        entry.meta = 'Estreno: ' + release.label;
        entry.releaseTimestamp = release.timestamp;

        entries.push(entry);
      }

      const seasons = Array.isArray(
        item.temporadas
      ) ? item.temporadas : [];

      seasons.forEach(season => {

        const seasonRelease = getUpcomingRelease(
          season,
          now
        );

        if (!seasonRelease) {
          return;
        }

        const number = Number(
          season.numero || season.season
        );

        if (
          !Number.isInteger(number) ||
          number < 1
        ) {
          return;
        }

        if (number === 1 && release) {
          return;
        }

        const entry = itemToEntry(item);

        const poster =
          typeof season.image === 'string'
            ? season.image.trim()
            : '';

        const horizontal =
          typeof season.horizontal_image === 'string'
            ? season.horizontal_image.trim()
            : '';

        entry.title =
          item.title + ' - Temporada ' + number;

        entry.poster = poster
          ? poster.replace(/ /g, '%20')
          : POSTER_PLACEHOLDER;

        entry.horizontal = horizontal
          ? horizontal.replace(/ /g, '%20')
          : HORIZONTAL_PLACEHOLDER;

        entry.hasPoster = Boolean(poster);
        entry.hasHorizontal = Boolean(horizontal);

        entry.meta =
          'Estreno: ' + seasonRelease.label;

        entry.releaseTimestamp =
          seasonRelease.timestamp;

        entries.push(entry);
      });
    });

    return entries.sort(
      (a, b) =>
        a.releaseTimestamp - b.releaseTimestamp ||
        a.title.localeCompare(b.title, 'es')
    );
  }


  // FLOW BROADCAST CLASSIFICATION V2

  function getBroadcastChannels(
    item,
    definitions,
    now = new Date()
  ) {

    const values = [];

    const isAir = definitions === AIR_CHANNELS;

    const channelField = isAir
      ? 'air_channels'
      : 'cable_channels';

    const broadcastField = isAir
      ? 'air_broadcasts'
      : 'cable_broadcasts';

    const today = new Date(
      Date.UTC(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      )
    );

    function collect(value) {

      if (typeof value === 'string') {

        values.push(
          ...value.split(/[;,|/]/)
        );

      } else if (Array.isArray(value)) {

        value.forEach(collect);

      } else if (
        value && typeof value === 'object'
      ) {

        const premiere = parseReleaseDate(
          value.premiere_date ||
          value.release_date
        );

        if (premiere && premiere > today) {
          return;
        }

        const year = Number(
          value.release_year || value.year
        );

        if (
          !premiere &&
          Number.isInteger(year) &&
          year > today.getUTCFullYear()
        ) {
          return;
        }

        [
          value.channel,
          value.channels,
          value.canal,
          value.network
        ].forEach(collect);
      }
    }

    // A future production is not a past broadcast.

    if (getUpcomingRelease(item, now)) {
      return [];
    }

    // Explicit fields from the Cine Argentum schema.

    [
      item[channelField],
      item[broadcastField]
    ].forEach(collect);

    // Compatibility with older catalog entries.

    [
      item.channel,
      item.channels
    ].forEach(collect);

    // Season-level broadcast information.

    if (Array.isArray(item.temporadas)) {

      item.temporadas.forEach(season => {

        if (getUpcomingRelease(season, now)) {
          return;
        }

        [
          season[channelField],
          season[broadcastField],
          season.channel,
          season.channels
        ].forEach(collect);

      });
    }

    return Array.from(
      new Set(
        values.map(normalize)
          .filter(Boolean)
      )
    );
  }

  function matchBroadcastChannels(
    item,
    definitions,
    now = new Date()
  ) {

    const channels = getBroadcastChannels(
      item,
      definitions,
      now
    );

    return definitions.filter(definition =>

      definition.aliases.some(
        alias => channels.includes(
          normalize(alias)
        )
      )

    ).map(definition => definition.label);
  }

  function buildBroadcastEntries(
    series,
    definitions
  ) {

    return series
      .map(item => ({

        item,

        channels: matchBroadcastChannels(
          item,
          definitions
        )

      }))
      .filter(record => record.channels.length)
      .sort(
        (a, b) =>
          compareCatalogItems(a.item, b.item)
      )
      .map(record => itemToEntry(
        record.item,
        {
          extra: record.channels.join(' / ')
        }
      ));
  }

  function renderUpcoming() {

    const entries = buildUpcomingEntries(
      getFlowSeries()
    );

    $('flow-upcoming').hidden =
      entries.length === 0;

    $('flow-upcoming-count').textContent =
      entries.length +
      ' pr\u00f3ximos estrenos registrados';

    renderTrack(
      'flow-upcoming-list',
      entries,
      false
    );

    setupCarouselNavigation(
      'flow-upcoming-list'
    );
  }

  function renderBroadcasts() {

    const series = getFlowSeries();

    const air = buildBroadcastEntries(
      series,
      AIR_CHANNELS
    );

    const cable = buildBroadcastEntries(
      series,
      CABLE_CHANNELS
    );

    $('flow-air-broadcasts').hidden =
      air.length === 0;

    $('flow-cable-broadcasts').hidden =
      cable.length === 0;

    $('flow-air-count').textContent =
      air.length +
      ' producciones con emisiones registradas';

    $('flow-cable-count').textContent =
      cable.length +
      ' producciones con emisiones registradas';

    renderTrack(
      'flow-air-list',
      air,
      false
    );

    setupCarouselNavigation(
      'flow-air-list'
    );

    renderTrack(
      'flow-cable-list',
      cable,
      false
    );

    setupCarouselNavigation(
      'flow-cable-list'
    );
  }

  function getFlowMovies() {

    return getFlowItems()
      .filter(isMovie)
      .sort(compareCatalogItems);
  }

  function renderMovies() {

    const movies = getFlowMovies();

    $('flow-movies').hidden =
      movies.length === 0;

    $('flow-movies-count').textContent =
      movies.length +
      ' pel\u00edculas vinculadas a Flow';

    renderGrid(
      'flow-movies-list',
      movies.map(item => itemToEntry(item))
    );
  }

  async function init() {

    try {

      const [catalog, rankings] = await Promise.all([
        fetchJSON('data.json'),
        fetchJSON('flow-rankings.json')
      ]);

      if (!Array.isArray(catalog.items)) {
        throw new Error('Catalogo invalido');
      }

      if (
        !Array.isArray(rankings.reports) ||
        !rankings.reports.length
      ) {
        throw new Error('Rankings invalidos');
      }

      state.items = catalog.items;
      state.rankings = rankings;

      state.year = Math.max(
        ...rankings.reports.map(
          report => Number(report.year)
        )
      );

      const flowItems = getFlowItems();

      $('actor-movie-count').textContent =
        flowItems.length +
        ' producciones vinculadas a Flow';

      renderRankings();
      renderCatalog();
      renderFeatured();
      renderUpcoming();
      renderBroadcasts();
      renderMovies();
      setupCarouselNavigation(
        'flow-ranking-list'
      );

      setupCarouselNavigation(
        'flow-featured-list'
      );

      console.info(
        'Flow: rankings cargados correctamente'
      );

      console.info(
        'Flow: producciones registradas',
        flowItems.length
      );

    } catch (error) {

      console.error('Flow:', error);

      $('actor-movie-count').textContent =
        'No se pudo cargar el catalogo';

      const message = $('flow-load-error');

      message.hidden = false;

      message.textContent =
        'No se pudieron cargar los datos de Flow.';

    }
  }

  document.addEventListener(
    'DOMContentLoaded',
    init
  );

})();
