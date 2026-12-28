/* js/tv-90s-catalogo-autosync.js */

(function () {
  'use strict';

  /* =========================================================
     CONFIGURACIÓN GENERAL
     ========================================================= */

var DATA_URL = 'data.json?v=20261225-tv90s-catalogo-1';

var CHANNEL_NAMES = [
  'Telefe',
  'Canal 13',
  'Canal 9',
  'Canal 9/Azul TV',
  'Azul TV',
  'América',
  'ATC',
  'ATC/Canal 7',
  'Canal 7'
];

var START_YEAR = 1990;
var END_YEAR = 1999;

var PLACEHOLDER_IMAGE =
  'images/verticals/placeholder-280x420.svg';

var SELECTORS = {
  grid: '#tv90s-grid',

  telenovelasSlider: '#tv90s-telenovelas-slider',
  comediasSlider: '#tv90s-comedias-slider',
  juvenilesSlider: '#tv90s-juveniles-slider',
  dramasSlider: '#tv90s-dramas-slider',

  yearFilters: '[data-tv90s-year]',
  categoryFilters: '[data-tv90s-category]',
  channelFilters: '[data-tv90s-channel]',

  title: '#tv90s-catalogue-title',
  description: '#tv90s-catalogue-description',
  empty: '#tv90s-empty-state',

  filterCarousels: '.filter-carousel'
};

  var allProductions = [];
  var allAcquisitions = [];
  var activeYear = 'all';
  var activeCategory = 'all';
  var activeChannel = 'all';
  var initializedSliders = {};

function loadFiltersFromUrl() {
  var params =
    new URLSearchParams(
      window.location.search
    );

  var channel =
    params.get('channel');

  var year =
    params.get('year');

  var category =
    params.get('category');

  if (
    channel === 'america' ||
    channel === 'atc'
  ) {
    activeChannel = channel;
  }

  if (
    year &&
    Number(year) >= START_YEAR &&
    Number(year) <= END_YEAR
  ) {
    activeYear = year;
  }

  if (
    category === 'telenovela' ||
    category === 'comedia' ||
    category === 'drama' ||
    category === 'thriller' ||
    category === 'juvenil'
  ) {
    activeCategory = category;
  }
}
  /* =========================================================
     NORMALIZACIÓN Y SEGURIDAD
     ========================================================= */

  function normalizeText(value) {
    var text = value == null
      ? ''
      : String(value);

    if (typeof text.normalize === 'function') {
      text = text.normalize('NFD');
    }

    return text
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ñ/gi, 'n')
      .toLowerCase()
      .trim();
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }


  /* =========================================================
     CANALES
     ========================================================= */

  function getChannelValues(item) {
    var values = [];

    if (!item || typeof item !== 'object') {
      return values;
    }

    if (item.channel) {
      values.push(item.channel);
    }

    if (Array.isArray(item.channels)) {
      values = values.concat(item.channels);
    }

    if (Array.isArray(item.air_channels)) {
      values = values.concat(item.air_channels);
    }

    return values
      .filter(function (value) {
        return (
          value !== undefined &&
          value !== null &&
          String(value).trim() !== ''
        );
      })
      .map(function (value) {
        return String(value).trim();
      });
  }

  function belongsToTv90s(item) {
    var expectedChannels = CHANNEL_NAMES.map(normalizeText);

    return getChannelValues(item).some(function (channel) {
      return expectedChannels.indexOf(
        normalizeText(channel)
      ) !== -1;
    });
  }

  function belongsToSelectedChannel(item, selectedChannel) {
  if (
    !selectedChannel ||
    selectedChannel === 'all'
  ) {
    return true;
  }

  var channelAliases = {
    america: [
      'América',
      'America'
    ],

    atc: [
      'ATC',
      'ATC/Canal 7',
      'Canal 7'
    ]
  };

  var expectedValues =
    channelAliases[selectedChannel] ||
    [selectedChannel];

  var normalizedExpected =
    expectedValues.map(normalizeText);

  return getChannelValues(item).some(function (channel) {
    return normalizedExpected.indexOf(
      normalizeText(channel)
    ) !== -1;
  });
}


  /* =========================================================
     AÑOS Y FECHAS
     ========================================================= */

  function getYear(item) {
    var year = Number(item && item.year);

    return Number.isFinite(year)
      ? year
      : null;
  }

  function parseDate(value) {
    if (!value) {
      return null;
    }

    var text = String(value).trim();
    var parts;
    var date;

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      parts = text.split('-');

      date = new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
      );

      return Number.isNaN(date.getTime())
        ? null
        : date;
    }

    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)) {
      parts = text.split('/');

      date = new Date(
        Number(parts[2]),
        Number(parts[1]) - 1,
        Number(parts[0])
      );

      return Number.isNaN(date.getTime())
        ? null
        : date;
    }

    return null;
  }

  function getReleaseDate(item) {
    if (!item) {
      return null;
    }

    return parseDate(
      item.fecha_estreno ||
      item.release_date ||
      item.premiere_date
    );
  }

  function compareProductions(a, b) {
    var yearA = getYear(a) || 0;
    var yearB = getYear(b) || 0;

    if (yearA !== yearB) {
      return yearA - yearB;
    }

    var dateA = getReleaseDate(a);
    var dateB = getReleaseDate(b);

    if (
      dateA &&
      dateB &&
      dateA.getTime() !== dateB.getTime()
    ) {
      return dateA.getTime() - dateB.getTime();
    }

    if (dateA && !dateB) {
      return -1;
    }

    if (!dateA && dateB) {
      return 1;
    }

    return String(a.title || '').localeCompare(
      String(b.title || ''),
      'es',
      {
        sensitivity: 'base'
      }
    );
  }

  function isValidProduction(item) {
    var year = getYear(item);

    return Boolean(
      item &&
      item.id &&
      year !== null &&
      year >= START_YEAR &&
      year <= END_YEAR &&
      belongsToTv90s(item)
    );
  }
  /* =========================================================
     GÉNEROS Y CATEGORÍAS
     ========================================================= */

  function getSubtitle(item) {
    if (!item) {
      return '';
    }

    if (
      item.subtitle &&
      String(item.subtitle).trim() !== ''
    ) {
      return String(item.subtitle).trim();
    }

    if (Array.isArray(item.genre)) {
      return item.genre
        .filter(function (genre) {
          return (
            genre !== undefined &&
            genre !== null &&
            String(genre).trim() !== ''
          );
        })
        .map(function (genre) {
          return String(genre).trim();
        })
        .join(' · ');
    }

    if (
      item.genre &&
      String(item.genre).trim() !== ''
    ) {
      return String(item.genre).trim();
    }

    return '';
  }

  function getGenreText(item) {
    if (!item || !item.genre) {
      return '';
    }

    if (Array.isArray(item.genre)) {
      return normalizeText(
        item.genre
          .filter(Boolean)
          .join(' ')
      );
    }

    return normalizeText(item.genre);
  }

  function belongsToCategory(item, category) {
    if (
      !category ||
      category === 'all'
    ) {
      return true;
    }

    var genreText = getGenreText(item);

    if (!genreText) {
      return false;
    }

    var aliases = {
      telenovela: [
        'telenovela'
      ],

      comedia: [
        'comedia',
        'sitcom'
      ],

      drama: [
        'drama'
      ],

      thriller: [
        'thriller',
        'suspenso'
      ],

      juvenil: [
        'juvenil',
        'infanto juvenil',
        'infantojuvenil'
      ]
    };

    var values = aliases[category] || [category];

    return values.some(function (value) {
      return genreText.indexOf(
        normalizeText(value)
      ) !== -1;
    });
  }


  /* =========================================================
     IMÁGENES
     ========================================================= */

  function getPosterImage(item) {
    if (
      item &&
      item.image &&
      String(item.image).trim() !== ''
    ) {
      return String(item.image).trim();
    }

    return PLACEHOLDER_IMAGE;
  }

  function getHorizontalImage(item) {
    if (
      item &&
      item.horizontal_image &&
      String(item.horizontal_image).trim() !== ''
    ) {
      return String(item.horizontal_image).trim();
    }

    return null;
  }

  /* =========================================================
     TARJETAS
     ========================================================= */

function buildCard(item) {
  var itemId = String(item.id || '').trim();

  var itemTitle = String(
    item.title || 'Sin título'
  ).trim();

  var itemYear = getYear(item);

  var itemChannel = String(
    item.channel || ''
  ).trim();

  var genre = getSubtitle(item);
  var posterImage = getPosterImage(item);

  var href =
    'show.html?id=' +
    encodeURIComponent(itemId);

  var safeTitle = escapeHtml(itemTitle);

  var safeYear = escapeHtml(
    itemYear !== null ? itemYear : ''
  );

  var safeChannel = escapeHtml(itemChannel);
  var safeGenre = escapeHtml(genre);
  var safeImage = escapeHtml(posterImage);
  var safeHref = escapeHtml(href);

  var metaParts = [];

  if (safeYear) {
    metaParts.push(safeYear);
  }

  if (safeChannel) {
    metaParts.push(safeChannel);
  }

  var metaHtml = '';

  if (metaParts.length > 0) {
    metaHtml =
      '<span class="tv90s-card-meta">' +
        metaParts.join(' · ') +
      '</span>';
  }

  var genreHtml = '';

  if (safeGenre) {
    genreHtml =
      '<span class="tv90s-card-genre">' +
        safeGenre +
      '</span>';
  }

  return [
    '<article',
      ' class="tv90s-card"',
      ' data-production-id="', escapeHtml(itemId), '"',
      ' data-year="', safeYear, '"',
    '>',

      '<a',
        ' class="tv90s-card-link"',
        ' href="', safeHref, '"',
        ' aria-label="Ver ficha de ', safeTitle, '"',
      '>',

        '<div class="tv90s-card-image">',

          '<img',
            ' src="', safeImage, '"',
            ' alt="', safeTitle, '"',
            ' loading="lazy"',
          '>',

        '</div>',

        '<div class="tv90s-card-text">',

          '<strong class="tv90s-card-title">',
            safeTitle,
          '</strong>',

          metaHtml,
          genreHtml,

        '</div>',

      '</a>',

    '</article>'
  ].join('');
}
  /* =========================================================
     GALERÍAS HORIZONTALES POR GÉNERO
     ========================================================= */

function buildHorizontalSlide(item) {
  var image = getHorizontalImage(item);

  var title = escapeHtml(
    item.title || ''
  );

  var href =
    'show.html?id=' +
    encodeURIComponent(item.id || '');

  return [
    '<li class="item-f">',

      '<a href="',
      escapeHtml(href),
      '">',

        '<div class="showcase-box">',

          '<img',
            ' src="',
            escapeHtml(image),
            '"',
            ' alt="',
            title,
            '"',
            ' loading="lazy"',
          '>',

        '</div>',

        '<div class="latest-b-text">',

          '<strong>',
            title,
          '</strong>',

          '<p></p>',

        '</div>',

      '</a>',

    '</li>'
  ].join('');
}


function renderHorizontalSlider(selector, items) {
  var slider = document.querySelector(selector);

  if (!slider) {
    return;
  }

  slider.innerHTML = items
    .map(buildHorizontalSlide)
    .join('');

  if (items.length === 0) {
    slider.classList.remove('cs-hidden');
    return;
  }

  if (
    !initializedSliders[selector] &&
    window.jQuery &&
    window.jQuery.fn &&
    window.jQuery.fn.lightSlider
  ) {
    window.jQuery(slider).lightSlider({
      item: 3,
      autoWidth: false,
      slideMove: 1,
      slideMargin: 20,
      loop: false,
      pager: false,
      controls: true,
      enableTouch: true,
      enableDrag: true,
      freeMove: false,

      responsive: [
        {
          breakpoint: 1100,
          settings: {
            item: 2,
            slideMove: 1,
            slideMargin: 14
          }
        },
        {
          breakpoint: 768,
          settings: {
            item: 1,
            slideMove: 1,
            slideMargin: 12
          }
        }
      ]
    });

    window.jQuery(slider)
      .removeClass('cs-hidden')
      .addClass('slider-ready');

    initializedSliders[selector] = true;

  } else {
    slider.classList.remove('cs-hidden');
  }
}

function getHorizontalProductionsByCategories(
  productions,
  categories
) {
  if (!Array.isArray(productions)) {
    return [];
  }

  return productions.filter(function (item) {
    if (!getHorizontalImage(item)) {
      return false;
    }

    return categories.some(function (category) {
      return belongsToCategory(
        item,
        category
      );
    });
  });
}


function renderGenreSlider(config, productions) {
  if (
    !config ||
    !config.selector ||
    !Array.isArray(config.categories)
  ) {
    return;
  }

  var items =
    getHorizontalProductionsByCategories(
      productions,
      config.categories
    );

  renderHorizontalSlider(
    config.selector,
    items
  );

  updateGenreSectionVisibility(
    config.selector,
    items.length
  );
}

function updateGenreSectionVisibility(
  sliderSelector,
  itemCount
) {
  var slider =
    document.querySelector(sliderSelector);

  if (!slider) {
    return;
  }

  var section =
    slider.closest('.tv90s-genre-showcase');

  if (!section) {
    return;
  }

  section.hidden = itemCount === 0;
}

function renderAllHorizontalSliders(productions) {
  renderGenreSlider(
    {
      selector: SELECTORS.telenovelasSlider,
      categories: [
        'telenovela'
      ]
    },
    productions
  );

  renderGenreSlider(
    {
      selector: SELECTORS.comediasSlider,
      categories: [
        'comedia'
      ]
    },
    productions
  );

  renderGenreSlider(
    {
      selector: SELECTORS.juvenilesSlider,
      categories: [
        'juvenil'
      ]
    },
    productions
  );

  renderGenreSlider(
    {
      selector: SELECTORS.dramasSlider,
      categories: [
        'drama',
        'thriller'
      ]
    },
    productions
  );
}
  /* =========================================================
     FILTRADO
     ========================================================= */

function getVisibleProductions() {
  return allProductions.filter(function (item) {
    var matchesYear =
      activeYear === 'all' ||
      getYear(item) === Number(activeYear);

    var matchesCategory =
      belongsToCategory(
        item,
        activeCategory
      );

    var matchesChannel =
      belongsToSelectedChannel(
        item,
        activeChannel
      );

    return (
      matchesYear &&
      matchesCategory &&
      matchesChannel
    );
  });
}


  /* =========================================================
     RENDER DEL CATÁLOGO
     ========================================================= */

  function renderProductionCards(productions) {

    var gridElement = document.querySelector(
      SELECTORS.grid
    );

    if (!gridElement) {

      console.warn(
        'No se encontró ' +
        SELECTORS.grid
      );

      return;

    }

    gridElement.innerHTML = '';

    if (
      !Array.isArray(productions) ||
      productions.length === 0
    ) {
      return;
    }

    gridElement.innerHTML =

      productions
        .map(buildCard)
        .join('');

  }


function getCategoryLabel() {
  var labels = {
    all: '',
    telenovela: 'telenovelas',
    comedia: 'comedias',
    drama: 'dramas',
    thriller: 'thrillers',
    juvenil: 'ficciones juveniles'
  };

  return labels[activeCategory] || activeCategory;
}


function getChannelLabel() {
  var labels = {
    all: '',
    america: 'América',
    atc: 'ATC / Canal 7'
  };

  return labels[activeChannel] || activeChannel;
}


function updateHeading(count) {
  var titleElement =
    document.querySelector(SELECTORS.title);

  var descriptionElement =
    document.querySelector(SELECTORS.description);

  var categoryLabel = getCategoryLabel();
  var channelLabel = getChannelLabel();

  var title = 'Todas las ficciones';

  if (
    activeYear !== 'all' &&
    activeCategory === 'all'
  ) {
    title =
      'Ficciones de ' +
      activeYear;

  } else if (
    activeYear === 'all' &&
    activeCategory !== 'all'
  ) {
    title =
      categoryLabel.charAt(0).toUpperCase() +
      categoryLabel.slice(1);

  } else if (
    activeYear !== 'all' &&
    activeCategory !== 'all'
  ) {
    title =
      categoryLabel.charAt(0).toUpperCase() +
      categoryLabel.slice(1) +
      ' de ' +
      activeYear;
  }

  if (activeChannel !== 'all') {
    title += ' · ' + channelLabel;
  }

  if (titleElement) {
    titleElement.textContent = title;
  }

  if (!descriptionElement) {
    return;
  }

  var productionText =
    count === 1
      ? 'producción'
      : 'producciones';

  var description =
    count +
    ' ' +
    productionText;

  if (
    activeYear === 'all' &&
    activeCategory === 'all' &&
    activeChannel === 'all'
  ) {
    description +=
      ' emitidas por los canales de aire argentinos entre ' +
      START_YEAR +
      ' y ' +
      END_YEAR +
      '.';

    descriptionElement.textContent = description;
    return;
  }

  description += ' encontradas';

  if (activeYear !== 'all') {
    description +=
      ' para ' +
      activeYear;
  }

  if (activeCategory !== 'all') {
    description +=
      ' en la categoría ' +
      categoryLabel;
  }

  if (activeChannel !== 'all') {
    description +=
      ' en ' +
      channelLabel;
  }

  description += '.';

  descriptionElement.textContent = description;
}


function updateEmptyState(count) {
  var emptyElement =
    document.querySelector(SELECTORS.empty);

  if (!emptyElement) {
    return;
  }

  emptyElement.hidden = count !== 0;
}


function updateActiveButtons() {
  document.querySelectorAll(
    SELECTORS.yearFilters
  ).forEach(function (button) {
    var value =
      button.getAttribute(
        'data-tv90s-year'
      ) || 'all';

    var active =
      value === activeYear;

    button.classList.toggle(
      'active',
      active
    );

    button.setAttribute(
      'aria-pressed',
      active ? 'true' : 'false'
    );
  });

  document.querySelectorAll(
    SELECTORS.categoryFilters
  ).forEach(function (button) {
    var value =
      button.getAttribute(
        'data-tv90s-category'
      ) || 'all';

    var active =
      value === activeCategory;

    button.classList.toggle(
      'active',
      active
    );

    button.setAttribute(
      'aria-pressed',
      active ? 'true' : 'false'
    );
  });

  document.querySelectorAll(
    SELECTORS.channelFilters
  ).forEach(function (button) {
    var value =
      button.getAttribute(
        'data-tv90s-channel'
      ) || 'all';

    var active =
      value === activeChannel;

    button.classList.toggle(
      'active',
      active
    );

    button.setAttribute(
      'aria-pressed',
      active ? 'true' : 'false'
    );
  });
}

function updateUrlFromFilters() {
  var params =
    new URLSearchParams();

  if (activeYear !== 'all') {
    params.set(
      'year',
      activeYear
    );
  }

  if (activeCategory !== 'all') {
    params.set(
      'category',
      activeCategory
    );
  }

  if (activeChannel !== 'all') {
    params.set(
      'channel',
      activeChannel
    );
  }

  var query =
    params.toString();

  var newUrl =
    window.location.pathname +
    (
      query
        ? '?' + query
        : ''
    );

  window.history.replaceState(
    null,
    '',
    newUrl
  );
}



function collectAcquisitions(items) {
  var acquisitions = [];
  var seen = new Set();

  items.forEach(function (item) {

    if (!item || !item.id) return;

    var relations = Array.isArray(item.channel_relations)
      ? item.channel_relations : [];

    var broadcasts = Array.isArray(item.air_broadcasts)
      ? item.air_broadcasts : [];

    broadcasts.forEach(function (broadcast) {

      if (!broadcast || !broadcast.channel) return;

      var channel = normalizeText(broadcast.channel);
      var year = Number(broadcast.year);

      if (!Number.isInteger(year) ||
          year < START_YEAR || year > END_YEAR) return;

      var isAcquisition = relations.some(function (relation) {
        return relation &&
          normalizeText(relation.channel) === channel &&
          normalizeText(relation.role) === 'acquisition';
      });

      if (!isAcquisition) return;

      var key = [item.id, channel, year].join('|');

      if (seen.has(key)) return;

      var acquisition = Object.assign({}, item, {
        year: String(year),
        channel: broadcast.channel,
        channels: [],
        air_channels: [],
        image: broadcast.image || item.image,
        horizontal_image: broadcast.broadcast_poster ||
          item.horizontal_image,
        fecha_estreno: null,
        release_date: null,
        premiere_date: null
      });

      if (!belongsToTv90s(acquisition)) return;

      seen.add(key);
      acquisitions.push(acquisition);

    });

  });

  return acquisitions.sort(compareProductions);
}

function getVisibleAcquisitions() {

  if (activeChannel === 'all') return [];

  return allAcquisitions.filter(function (item) {

    if (!belongsToSelectedChannel(item, activeChannel)) {
      return false;
    }

    if (activeYear !== 'all' &&
        String(getYear(item)) !== String(activeYear)) {
      return false;
    }

    return belongsToCategory(item, activeCategory);

  });
}

function renderAcquisitions() {

  var section = document.querySelector(
    '#tv90s-acquisitions'
  );

  var grid = document.querySelector(
    '#tv90s-acquisitions-grid'
  );

  var title = document.querySelector(
    '#tv90s-acquisitions-title'
  );

  var description = document.querySelector(
    '#tv90s-acquisitions-description'
  );

  if (!section || !grid || !title || !description) return;

  var acquisitions = getVisibleAcquisitions();

  section.hidden = acquisitions.length === 0;

  grid.innerHTML = acquisitions.map(buildCard).join('');

  if (!acquisitions.length) return;

  var channelName = acquisitions[0].channel;

  title.textContent =
    'Adquisiciones emitidas por ' + channelName;

  description.textContent =
    acquisitions.length + ' ' +
    (acquisitions.length === 1
      ? 'adquisici\u00f3n emitida'
      : 'adquisiciones emitidas') +
    ' durante los a\u00f1os 90.';

}


var programs90sRenderKey = null;

async function renderPrograms90s() {
  var section = document.querySelector('#tv90s-programas');
  var host = document.querySelector('#tv90s-programas-channels');

  if (!section || !host || !window.CineArgentumPrograms) return;

  var key = [activeChannel, activeYear, activeCategory].join('|');

  if (programs90sRenderKey === key) return;
  programs90sRenderKey = key;

  host.replaceChildren();
  section.hidden = true;

  // Las categorias actuales corresponden a ficciones.
  if (activeCategory !== 'all') return;

  var channels = {
    telefe: 'Telefe',
    canal13: 'Canal 13',
    canal9: 'Canal 9',
    america: 'Am\u00e9rica',
    atc: 'ATC'
  };

  var selected = activeChannel === 'all'
    ? Object.values(channels)
    : [channels[activeChannel.replace(/[\s-]/g, '')]];

  selected = selected.filter(Boolean);

  var start = activeYear === 'all' ? 1990 : Number(activeYear);
  var end = activeYear === 'all' ? 1999 : Number(activeYear);

  var template = "<section\n        class=\"telefe-section non-scripted-section\"\n        data-non-scripted\n        data-program-gallery=\"enabled\">\n\n        <h2 class=\"latest-heading\">PROGRAMAS</h2>\n\n        <p class=\"non-scripted-status\" aria-live=\"polite\">\n          Cargando programas...\n        </p>\n\n        <div class=\"non-scripted-grid\"></div>\n\n      </section>";

  var jobs = selected.map(async function (name) {
    var holder = document.createElement('div');
    holder.innerHTML = template;

    var child = holder.firstElementChild;
    child.dataset.channel = name;
    child.dataset.startYear = String(start);
    child.dataset.endYear = String(end);

    var heading = child.querySelector('h2');

    if (heading) {
      heading.textContent = activeChannel === 'all' ? name : '';
      heading.hidden = activeChannel !== 'all';
    }

    host.appendChild(child);

    await window.CineArgentumPrograms.loadSection(child);

    return !child.hidden &&
      child.querySelectorAll('.non-scripted-card').length > 0;
  });

  try {
    var results = await Promise.all(jobs);

    if (programs90sRenderKey === key) {
      section.hidden = !results.some(Boolean);
    }
  } catch (error) {
    console.error('PROGRAMAS TV 90s:', error);
  }
}


function renderCatalogue() {
  renderPrograms90s();
  renderAcquisitions();
  var productions =
    getVisibleProductions();

  renderProductionCards(
    productions
  );

  renderAllHorizontalSliders(
    productions
  );

  updateHeading(
    productions.length
  );

  updateEmptyState(
    productions.length
  );

  updateActiveButtons();

  updateHeading(
  productions.length
);

updateEmptyState(
  productions.length
);

updateActiveButtons();

updateUrlFromFilters();
}


  /* =========================================================
     EVENTOS DE FILTROS
     ========================================================= */

function bindYearFilters() {
  document.querySelectorAll(
    SELECTORS.yearFilters
  ).forEach(function (button) {
    if (button.dataset.bound === '1') {
      return;
    }

    button.addEventListener(
      'click',
      function () {
        activeYear =
          button.getAttribute(
            'data-tv90s-year'
          ) || 'all';

        renderCatalogue();
      }
    );

    button.dataset.bound = '1';
  });
}


function bindCategoryFilters() {
  document.querySelectorAll(
    SELECTORS.categoryFilters
  ).forEach(function (button) {
    if (button.dataset.bound === '1') {
      return;
    }

    button.addEventListener(
      'click',
      function () {
        activeCategory =
          button.getAttribute(
            'data-tv90s-category'
          ) || 'all';

        renderCatalogue();
      }
    );

    button.dataset.bound = '1';
  });
}


function bindChannelFilters() {
  document.querySelectorAll(
    SELECTORS.channelFilters
  ).forEach(function (button) {
    if (button.dataset.bound === '1') {
      return;
    }

    button.addEventListener(
      'click',
      function () {
        var selectedChannel =
          button.getAttribute(
            'data-tv90s-channel'
          ) || 'all';

        activeChannel =
          activeChannel === selectedChannel
            ? 'all'
            : selectedChannel;

        renderCatalogue();
      }
    );

    button.dataset.bound = '1';
  });
}

  /* =========================================================
     CARRUSEL DE FILTROS (MÓVIL)
     ========================================================= */

  function updateCarouselArrows(
    scrollArea,
    previousButton,
    nextButton
  ) {

    if (!scrollArea) {
      return;
    }

    var tolerance = 3;

    var maxScrollLeft =
      scrollArea.scrollWidth -
      scrollArea.clientWidth;

    var isAtStart =
      scrollArea.scrollLeft <= tolerance;

    var isAtEnd =
      scrollArea.scrollLeft >=
      maxScrollLeft - tolerance;

    var hasOverflow =
      maxScrollLeft > tolerance;

    if (previousButton) {
      previousButton.disabled =
        !hasOverflow || isAtStart;
    }

    if (nextButton) {
      nextButton.disabled =
        !hasOverflow || isAtEnd;
    }

  }


  function scrollFilterCarousel(
    scrollArea,
    direction
  ) {

    if (!scrollArea) {
      return;
    }

    var distance =
      Math.max(
        180,
        Math.round(
          scrollArea.clientWidth * 0.65
        )
      );

    scrollArea.scrollBy({
      left: direction * distance,
      behavior: 'smooth'
    });

  }


  function bindCarouselButtons() {

    document.querySelectorAll(
      SELECTORS.filterCarousels
    ).forEach(function (carousel) {

      var scrollArea =
        carousel.querySelector(
          '.filter-scroll'
        );

      var previousButton =
        carousel.querySelector(
          '.filter-arrow-prev'
        );

      var nextButton =
        carousel.querySelector(
          '.filter-arrow-next'
        );

      if (!scrollArea) {
        return;
      }

      function refreshArrows() {

        updateCarouselArrows(
          scrollArea,
          previousButton,
          nextButton
        );

      }

      if (
        previousButton &&
        previousButton.dataset.bound !== '1'
      ) {

        previousButton.addEventListener(
          'click',
          function () {

            scrollFilterCarousel(
              scrollArea,
              -1
            );

          }
        );

        previousButton.dataset.bound = '1';

      }

      if (
        nextButton &&
        nextButton.dataset.bound !== '1'
      ) {

        nextButton.addEventListener(
          'click',
          function () {

            scrollFilterCarousel(
              scrollArea,
              1
            );

          }
        );

        nextButton.dataset.bound = '1';

      }

      if (
        scrollArea.dataset.arrowBound !== '1'
      ) {

        scrollArea.addEventListener(
          'scroll',
          refreshArrows,
          {
            passive: true
          }
        );

        scrollArea.dataset.arrowBound = '1';

      }

      refreshArrows();

      window.requestAnimationFrame(
        refreshArrows
      );

      window.addEventListener(
        'resize',
        refreshArrows
      );

    });

  }


  /* =========================================================
     CARGA DEL JSON
     ========================================================= */

  function loadCatalogue() {

    fetch(DATA_URL, {

      cache: 'no-cache'

    })

    .then(function (response) {

      if (!response.ok) {

        throw new Error(
          'No fue posible cargar data.json'
        );

      }

      return response.json();

    })

.then(function (data) {

  var items = [];

  if (Array.isArray(data)) {

    items = data;

  } else if (
    data &&
    Array.isArray(data.items)
  ) {

    items = data.items;

  } else {

    throw new Error(
      'Formato inválido de data.json: no se encontró el array "items".'
    );

  }

  allAcquisitions = collectAcquisitions(items);

  allProductions = items
    .filter(isValidProduction)
    .sort(compareProductions);

  console.log(
    'Catálogo TV 90s: ' +
    allProductions.length +
    ' producciones cargadas.'
  );

renderCatalogue();

})

    .catch(function (error) {

      console.error(error);

      var grid =
        document.querySelector(
          SELECTORS.grid
        );

      if (grid) {

        grid.innerHTML =
          '<p class="catalog-error">' +
          'No fue posible cargar el catálogo completo de TV de los años 90.' +
          '</p>';

      }

    });

  }


/* =========================================================
   INICIALIZACIÓN
   ========================================================= */

function initTv90sCatalogue() {
  loadFiltersFromUrl();

  bindYearFilters();
  bindCategoryFilters();
  bindChannelFilters();
  bindCarouselButtons();

  loadCatalogue();
}

if (document.readyState === 'loading') {

  document.addEventListener(
    'DOMContentLoaded',
    initTv90sCatalogue
  );

} else {

  initTv90sCatalogue();

}

})();