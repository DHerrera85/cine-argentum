/* js/channel-decade-autosync.js */

(function () {
  'use strict';

  /* =========================================================
     CONFIGURACIÓN GENERAL
     ========================================================= */

  var DATA_URL =
    'data.json?v=20260911-channel-decade-1';

  var pageElement =
    document.querySelector(
      '.channel-decade-page'
    );

  var CURRENT_YEAR =
    new Date().getFullYear();

  var configuredEndYear =
    pageElement
      ? String(
        pageElement.getAttribute(
          'data-end-year'
        ) || ''
      ).trim().toLowerCase()
      : '';

  var DYNAMIC_END_YEAR =
    configuredEndYear === 'dynamic';

  var CHANNEL_NAME =
    pageElement
      ? String(
        pageElement.getAttribute(
          'data-channel'
        ) || ''
      ).trim()
      : '';

  var START_YEAR =
    pageElement
      ? Number(
        pageElement.getAttribute(
          'data-start-year'
        )
      )
      : null;

  var END_YEAR =
    pageElement
      ? (
        DYNAMIC_END_YEAR
          ? CURRENT_YEAR
          : Number(configuredEndYear)
      )
      : null;

  var PLACEHOLDER_IMAGE =
    'images/verticals/placeholder-280x420.svg';

  var SELECTORS = {
    grid: '#channel-decade-grid',
    featured: '#channel-featured-slider',
    topRated: '#channel-top-rated-slider',
    recentProductions: '#telefe-recent-productions-slider',
    recentProductionsSection: '#telefe-recent-productions',
    recentProductionsEmpty: '#telefe-recent-productions-empty',
    yearContainer: '#channel-year-filters',
    yearFilters: '[data-channel-year]',
    genreFilters: '[data-channel-genre]',
    categoryFilters: '[data-channel-category]',
    sortFilters: '[data-channel-sort]',
    title: '#channel-catalogue-title',
    description: '#channel-catalogue-description',
    empty: '#channel-empty-state',
    filterCarousels: '.filter-carousel'
  };

  var sourceItems = [];
  var allProductions = [];
  var activeYear = 'all';
  var activeGenre = 'all';
  var activeCategory = 'all';
  var activeSort = 'rating-desc';


  /* =========================================================
     NORMALIZACIÓN DE TEXTO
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


  /* =========================================================
     PROTECCIÓN BÁSICA DE TEXTO HTML
     ========================================================= */

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }


  /* =========================================================
     OBTENER LOS CANALES DE UNA PRODUCCIÓN
     ========================================================= */

  function getChannelValues(item) {
    var values = [];

    if (!item || typeof item !== 'object') {
      return values;
    }

    /*
     * Formato simple:
     *
     * "channel": "Telefe"
     */
    if (item.channel) {
      values.push(item.channel);
    }

    /*
     * Formato múltiple:
     *
     * "channels": ["Telefe", "Canal 9"]
     */
    if (Array.isArray(item.channels)) {
      values = values.concat(item.channels);
    }

    /*
     * Formato utilizado por el catálogo general:
     *
     * "air_channels": ["Telefe"]
     */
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


  /* =========================================================
     COMPROBAR SI LA PRODUCCIÓN PERTENECE A TELEFE
     ========================================================= */

  function belongsToConfiguredChannel(item) {
    var expectedChannel =
      normalizeText(CHANNEL_NAME);

    return getChannelValues(item).some(
      function (channel) {
        return (
          normalizeText(channel) ===
          expectedChannel
        );
      }
    );
  }

  /* =========================================================
   COMPROBAR LA RELACIÓN EDITORIAL CON EL CANAL
   ========================================================= */

  function hasConfiguredChannelRole(item, role) {
    if (
      !item ||
      !Array.isArray(item.channel_relations)
    ) {
      return false;
    }

    var expectedChannel =
      normalizeText(CHANNEL_NAME);

    var expectedRole =
      normalizeText(role);

    return item.channel_relations.some(
      function (relation) {
        return Boolean(
          relation &&
          normalizeText(relation.channel) ===
          expectedChannel &&
          normalizeText(relation.role) ===
          expectedRole
        );
      }
    );
  }


  function isContarFiction(item) {
    var rows = item && item.unitarios_rows;

    if (!Array.isArray(rows)) {
      rows = rows ? [rows] : [];
    }

    return rows.some(function (row) {
      return normalizeText(row) === 'ficciones-contar';
    });
  }


  function isAcquisition(item) {
    return hasConfiguredChannelRole(
      item,
      'acquisition'
    );
  }


  /* =========================================================
     OBTENER EL AÑO
     ========================================================= */

  function getYear(item) {
    var broadcast = getConfiguredAirBroadcast(item);
    var rawYear = broadcast && broadcast.year;

    if (
      rawYear === undefined ||
      rawYear === null ||
      String(rawYear).trim() === ''
    ) {
      rawYear = item && item.year;
    }

    if (
      rawYear === undefined ||
      rawYear === null ||
      String(rawYear).trim() === ''
    ) {
      return null;
    }

    var year = Number(rawYear);

    return Number.isInteger(year) && year > 0
      ? year
      : null;
  }


  function isUpcomingProduction(item) {
    var timeline = window.CineArgentumTimeline;

    return Boolean(
      timeline &&
      typeof timeline.isUpcomingProduction === 'function' &&
      timeline.isUpcomingProduction(
        item,
        getYear(item)
      )
    );
  }


  /* =========================================================
     INTERPRETAR FECHAS
     ========================================================= */

  function parseDate(value) {
    if (!value) {
      return null;
    }

    var text = String(value).trim();
    var parts;
    var date;

    /*
     * Formato:
     *
     * 1998-11-16
     */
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

    /*
     * Formato:
     *
     * 16/11/1998
     */
    if (
      /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(text)
    ) {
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


  /* =========================================================
     OBTENER FECHA DE ESTRENO
     ========================================================= */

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

  /* =========================================================
     RATING
     ========================================================= */

  function getRating(item) {
    var broadcast = getConfiguredAirBroadcast(item);

    var value =
      broadcast &&
        Object.prototype.hasOwnProperty.call(broadcast, 'rating')
        ? broadcast.rating
        : item && item.rating;

    if (
      value === undefined ||
      value === null ||
      value === '' ||
      value === '-'
    ) {
      return null;
    }

    var rating = parseFloat(
      String(value).trim().replace(',', '.')
    );

    return Number.isFinite(rating)
      ? rating
      : null;
  }


  function formatRating(item) {

    var rating = getRating(item);

    if (rating === null) {
      return '-';
    }

    return String(rating).replace('.', ',');

  }

  /* =========================================================
     ORDENAR LAS PRODUCCIONES
     ========================================================= */

  function compareProductions(a, b) {
    var yearA = getYear(a) || 0;
    var yearB = getYear(b) || 0;

    /*
     * Primero se ordenan por año:
     *
     * 1990
     * 1991
     * 1992
     * ...
     * 1999
     */
    if (yearA !== yearB) {
      return yearA - yearB;
    }

    var dateA = getReleaseDate(a);
    var dateB = getReleaseDate(b);

    /*
     * Dentro del mismo año:
     * se ordenan por fecha de estreno.
     */
    if (
      dateA &&
      dateB &&
      dateA.getTime() !== dateB.getTime()
    ) {
      return (
        dateA.getTime() -
        dateB.getTime()
      );
    }

    /*
     * Las producciones que tienen fecha
     * aparecen antes que las que no la tienen.
     */
    if (dateA && !dateB) {
      return -1;
    }

    if (!dateA && dateB) {
      return 1;
    }

    /*
     * Si no existe fecha o ambas coinciden,
     * se utiliza el título.
     */
    return String(a.title || '')
      .localeCompare(
        String(b.title || ''),
        'es',
        {
          sensitivity: 'base'
        }
      );
  }

  function compareByDescendingYear(a, b) {

    var yearA = getYear(a) || 0;
    var yearB = getYear(b) || 0;

    if (yearA !== yearB) {
      return yearB - yearA;
    }

    var dateA = getReleaseDate(a);
    var dateB = getReleaseDate(b);

    if (
      dateA &&
      dateB &&
      dateA.getTime() !== dateB.getTime()
    ) {
      return dateB.getTime() - dateA.getTime();
    }

    if (dateA && !dateB) {
      return -1;
    }

    if (!dateA && dateB) {
      return 1;
    }

    return String(a.title || '')
      .localeCompare(
        String(b.title || ''),
        'es',
        {
          sensitivity: 'base'
        }
      );

  }


  function compareVisibleProductions(a, b) {

    if (activeSort === 'rating-desc') {

      var ratingA = getRating(a);
      var ratingB = getRating(b);

      if (
        ratingA === null &&
        ratingB !== null
      ) {
        return 1;
      }

      if (
        ratingA !== null &&
        ratingB === null
      ) {
        return -1;
      }

      if (
        ratingA !== null &&
        ratingB !== null &&
        ratingA !== ratingB
      ) {
        return ratingB - ratingA;
      }

      return compareByDescendingYear(a, b);

    }

    if (activeSort === 'year-desc') {
      return compareByDescendingYear(a, b);
    }

    return compareProductions(a, b);

  }


  /* =========================================================
     VALIDAR PRODUCCIÓN PARA TELEFE 90
     ========================================================= */

  function isValidProduction(item) {
    var year = getYear(item);

    var emittedOnly =
      pageElement &&
      pageElement.getAttribute('data-emitted-only') === 'true';

    var inProduction =
      normalizeText(item && item.status) === 'en produccion';

    return Boolean(
      item &&
      item.id &&
      year !== null &&
      year >= START_YEAR &&
      year <= END_YEAR &&
      belongsToConfiguredChannel(item) &&
      (!DYNAMIC_END_YEAR || !isUpcomingProduction(item)) &&
      (!emittedOnly || !inProduction)
    );
  }

  /* =========================================================
   OBTENER EL SUBTÍTULO DE LA PRODUCCIÓN
   ========================================================= */

  function getSubtitle(item) {
    if (!item) {
      return '';
    }

    /*
     * Si el registro ya tiene un subtítulo específico,
     * se utiliza sin modificarlo.
     */
    if (
      item.subtitle &&
      String(item.subtitle).trim() !== ''
    ) {
      return String(item.subtitle).trim();
    }

    /*
     * Si genre es un arreglo:
     *
     * "genre": ["Drama", "Romance"]
     *
     * se muestra:
     *
     * Drama · Romance
     */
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

    /*
     * Si genre es un texto simple:
     *
     * "genre": "Telenovela"
     */
    if (
      item.genre &&
      String(item.genre).trim() !== ''
    ) {
      return String(item.genre).trim();
    }

    return '';
  }

  /* =========================================================
     OBTENER EL GÉNERO NORMALIZADO
     ========================================================= */

  function getGenreText(item) {

    if (!item || !item.genre) {
      return '';
    }

    /*
     * genre puede venir como:
     *
     * "Comedia"
     *
     * o
     *
     * ["Comedia","Familiar"]
     */

    if (Array.isArray(item.genre)) {

      return normalizeText(

        item.genre
          .filter(Boolean)
          .join(' ')

      );

    }

    return normalizeText(item.genre);

  }


  /* =========================================================
     COMPROBAR SI UNA PRODUCCIÓN
     PERTENECE A UNA CATEGORÍA
     ========================================================= */

  function belongsToCategory(item, category) {

    if (category === 'ficciones-contar') {
      return isContarFiction(item);
    }

    if (
      !category ||
      category === 'all'
    ) {
      return true;
    }

    /*
     * Tira Diaria, Semanal y Webserie se clasifican
     * mediante tipo_emision, no mediante genre.
     */
    if (
      category === 'tira-diaria' ||
      category === 'semanal' ||
      category === 'webserie'
    ) {

      var emissionType = normalizeText(
        item && item.tipo_emision
      );

      if (!emissionType) {
        return false;
      }

      if (category === 'tira-diaria') {
        return (
          emissionType.indexOf('tira diaria') !== -1
        );
      }

      if (category === 'semanal') {
        return (
          emissionType.indexOf('semanal') !== -1
        );
      }

      return (
        emissionType.indexOf('webserie') !== -1 ||
        emissionType.indexOf('web serie') !== -1
      );

    }

    /*
 * No Emitidos se clasifica mediante la fila editorial
 * tiras_2010_rows. No se deduce por ausencia de fecha.
 */
    if (category === 'no-emitidos') {

      var editorialRows = [];

      ['tiras_2010_rows', 'tiras_2000_rows'].forEach(function (field) {
        var rows = item && item[field];

        if (Array.isArray(rows)) {
          editorialRows = editorialRows.concat(rows);
        } else if (rows) {
          editorialRows.push(rows);
        }
      });

      return editorialRows.some(function (row) {
        var normalizedRow = normalizeText(row)
          .replace(/-/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        return (
          normalizedRow === 'no emitidos' ||
          normalizedRow === 'no emitido'
        );
      });

    }

    /*
     * Verticales se clasifica mediante content_format.
     * orientation describe el formato del p?ster y no
     * debe utilizarse para este filtro.
     */
    if (category === 'vertical') {
      return (
        normalizeText(
          item && item.content_format
        ) === 'vertical'
      );
    }
    var genreText =
      getGenreText(item);

    if (!genreText) {
      return false;
    }

    /*
     * Alias permitidos
     */

    var aliases = {

      telenovela: [
        'telenovela'
      ],

      comedia: [
        'comedia'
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

    var values =
      aliases[category] ||
      [category];

    return values.some(function (value) {

      return (
        genreText.indexOf(
          normalizeText(value)
        ) !== -1
      );

    });

  }
  /* =========================================================
     OBTENER LA EMISIÓN DEL CANAL CONFIGURADO
     ========================================================= */

  function getConfiguredAirBroadcast(item) {
    if (
      !item ||
      !Array.isArray(item.air_broadcasts)
    ) {
      return null;
    }

    var expectedChannel =
      normalizeText(CHANNEL_NAME);

    return item.air_broadcasts.find(
      function (broadcast) {
        return Boolean(
          broadcast &&
          normalizeText(broadcast.channel) ===
          expectedChannel
        );
      }
    ) || null;
  }


  /* =========================================================
     OBTENER LA IMAGEN VERTICAL
     ========================================================= */

  function getPosterImage(item) {
    var configuredBroadcast =
      getConfiguredAirBroadcast(item);

    /*
     * Si existe una imagen específica para la emisión
     * del canal de la página, se utiliza esa variante.
     */
    if (
      configuredBroadcast &&
      configuredBroadcast.image &&
      String(configuredBroadcast.image).trim() !== ''
    ) {
      return String(
        configuredBroadcast.image
      ).trim();
    }

    /*
     * Si no existe una variante específica,
     * se conserva la imagen principal de la ficha.
     */
    if (
      item &&
      item.image &&
      String(item.image).trim() !== ''
    ) {
      return String(item.image).trim();
    }

    return PLACEHOLDER_IMAGE;
  }


  /* =========================================================
     OBTENER LA IMAGEN HORIZONTAL
     ========================================================= */

  function getHorizontalImage(item) {
    var configuredBroadcast =
      getConfiguredAirBroadcast(item);

    /*
     * Primero se busca la imagen horizontal
     * correspondiente al canal de la página.
     */
    if (
      configuredBroadcast &&
      configuredBroadcast.horizontal_image &&
      String(
        configuredBroadcast.horizontal_image
      ).trim() !== ''
    ) {
      return String(
        configuredBroadcast.horizontal_image
      ).trim();
    }

    /*
     * Como respaldo se utiliza la imagen horizontal
     * general de la producción.
     */
    if (
      item &&
      item.horizontal_image &&
      String(item.horizontal_image).trim() !== ''
    ) {
      return String(
        item.horizontal_image
      ).trim();
    }

    return null;
  }

  /* =========================================================
     OBTENER PRODUCCIONES DESTACADAS
     ========================================================= */

  function getFeaturedProductions() {

    return allProductions.filter(function (item) {

      return Boolean(
        getHorizontalImage(item) &&
        !belongsToCategory(item, 'no-emitidos') &&
        !isContarFiction(item) &&
          !isAcquisition(item)
      );

    });

  }

  /* =========================================================
   PRODUCCIONES DE TELEFE Y TELEFE STUDIOS 2020–2026
   ========================================================= */

  function getProductionCompanyText(item) {

    if (!item) {
      return '';
    }

    var values = [
      item.producer,
      item.productora,
      item.production_company,
      item.production_companies
    ];

    return values
      .reduce(function (result, value) {

        if (Array.isArray(value)) {
          return result.concat(value);
        }

        if (
          value !== undefined &&
          value !== null &&
          String(value).trim() !== ''
        ) {
          result.push(value);
        }

        return result;

      }, [])
      .map(function (value) {
        return String(value).trim();
      })
      .join(' · ');

  }


  function hasTelefeStudiosCredit(item) {

    return (
      normalizeText(
        getProductionCompanyText(item)
      ).indexOf('telefe studios') !== -1
    );

  }


  function hasRealPosterImage(item) {

    var configuredBroadcast =
      getConfiguredAirBroadcast(item);

    if (
      configuredBroadcast &&
      configuredBroadcast.image &&
      String(configuredBroadcast.image).trim() !== ''
    ) {
      return true;
    }

    return Boolean(
      item &&
      item.image &&
      String(item.image).trim() !== ''
    );

  }


  function getRecentTelefeProductions() {

    /*
     * Esta fila pertenece únicamente a telefe-10s.html.
     * En las demás páginas el selector no existe.
     */
    if (
      normalizeText(CHANNEL_NAME) !== 'telefe'
    ) {
      return [];
    }

    return sourceItems
      .filter(function (item) {

        var year = getYear(item);

        var isTelefeProduction = Boolean(
          belongsToConfiguredChannel(item) ||
          hasConfiguredChannelRole(
            item,
            'production'
          ) ||
          hasTelefeStudiosCredit(item)
        );

        return Boolean(
          item &&
          item.id &&
          year !== null &&
          year >= 2020 &&
          year <= CURRENT_YEAR &&
          hasRealPosterImage(item) &&
          isTelefeProduction &&
          !isUpcomingProduction(item) &&
          !isContarFiction(item) &&
          !isAcquisition(item)
        );

      })
      .sort(function (a, b) {

        var yearDifference =
          (getYear(b) || 0) -
          (getYear(a) || 0);

        if (yearDifference !== 0) {
          return yearDifference;
        }

        return String(a.title || '')
          .localeCompare(
            String(b.title || ''),
            'es',
            {
              sensitivity: 'base'
            }
          );

      });

  }


  function getRecentProductionBadge(item) {

    /*
     * Prioridad 1: producción identificada editorialmente
     * como no emitida.
     */
    if (
      belongsToCategory(
        item,
        'no-emitidos'
      )
    ) {
      return {
        label: 'No emitido',
        className: 'no-emitido'
      };
    }

    /*
     * Prioridad 2: producción anunciada o todavía
     * en etapa de producción.
     */
    var normalizedStatus =
      normalizeText(item && item.status);

    var releaseDate =
      getReleaseDate(item);

    var today =
      new Date();

    today.setHours(0, 0, 0, 0);

    if (
      normalizedStatus === 'en produccion' ||
      normalizedStatus === 'proximamente' ||
      (
        releaseDate &&
        releaseDate.getTime() > today.getTime()
      )
    ) {
      return {
        label: 'Pronto',
        className: 'pronto'
      };
    }

    /*
     * Prioridad 3: ficción producida en formato vertical.
     */
    if (
      normalizeText(
        item && item.content_format
      ) === 'vertical'
    ) {
      return {
        label: 'Vertical',
        className: 'vertical'
      };
    }

    /*
     * Prioridad 4: serie convencional.
     */
    var normalizedType =
      normalizeText(item && item.type);

    var normalizedEmissionType =
      normalizeText(
        item && item.tipo_emision
      );

    if (
      normalizedType === 'serie' ||
      normalizedType === 'series' ||
      normalizedEmissionType.indexOf('serie') !== -1 ||
      normalizedEmissionType.indexOf('tira diaria') !== -1 ||
      normalizedEmissionType.indexOf('semanal') !== -1
    ) {
      return {
        label: 'Serie',
        className: 'serie'
      };
    }

    return null;

  }


  function getRecentProductionType(item) {

    var type =
      normalizeText(item && item.type);

    if (
      type === 'pelicula' ||
      type === 'film'
    ) {
      return 'Película';
    }

    if (
      type === 'serie' ||
      type === 'series'
    ) {
      return 'Serie';
    }

    return getSubtitle(item);

  }


  function buildRecentProductionCard(item) {

    var itemId =
      String(item.id || '').trim();

    var title =
      String(
        item.title || 'Sin título'
      ).trim();

    var year =
      getYear(item);

    var badge =
      getRecentProductionBadge(item);

    var type =
      getRecentProductionType(item);

    var image =
      getPosterImage(item);

    var href =
      'show.html?id=' +
      encodeURIComponent(itemId);

    var metadata = [
      year !== null ? year : '',
      type
    ]
      .filter(function (value) {
        return Boolean(value);
      })
      .join(' · ');

    var badgeHtml = badge
      ? (
        '<span class="' +
        'telefe-recent-badge ' +
        'telefe-recent-badge--' +
        escapeHtml(badge.className) +
        '">' +
        escapeHtml(badge.label) +
        '</span>'
      )
      : '';

    return [
      '<li class="item-a">',

      '<a',
      ' class="telefe-recent-card"',
      ' href="', escapeHtml(href), '"',
      ' aria-label="Ver ficha de ', escapeHtml(title), '"',
      '>',

      '<div class="latest-box">',

      badgeHtml,

      '<div class="latest-b-img">',

      '<img',
      ' src="', escapeHtml(image), '"',
      ' alt="', escapeHtml(title), '"',
      ' loading="lazy"',
      '>',

      '</div>',

      '<div class="latest-b-text">',

      '<strong class="telefe-recent-title">',

      escapeHtml(title),

      '</strong>',

      '<p>',
      escapeHtml(metadata),
      '</p>',

      '</div>',

      '</div>',

      '</a>',

      '</li>'
    ].join('');

  }


  function renderRecentProductionsSlider() {

    var slider =
      document.querySelector(
        SELECTORS.recentProductions
      );

    var section =
      document.querySelector(
        SELECTORS.recentProductionsSection
      );

    var empty =
      document.querySelector(
        SELECTORS.recentProductionsEmpty
      );

    /*
     * Si la página no contiene esta fila,
     * no se ejecuta ninguna operación.
     */
    if (!slider) {
      return;
    }

    var items =
      getRecentTelefeProductions();

    slider.innerHTML =
      items.map(
        buildRecentProductionCard
      ).join('');

    if (empty) {
      empty.hidden = items.length > 0;
    }

    if (section) {
      section.hidden = false;
    }

    if (!items.length) {
      slider.classList.remove('cs-hidden');
      return;
    }

    if (
      window.jQuery &&
      window.jQuery.fn &&
      window.jQuery.fn.lightSlider
    ) {

      window.jQuery(slider).lightSlider({
        item: 5,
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
              item: 3,
              slideMove: 1,
              slideMargin: 14
            }
          },
          {
            breakpoint: 768,
            settings: {
              item: 2,
              slideMove: 1,
              slideMargin: 12
            }
          }
        ]
      });

      window.jQuery(slider)
        .removeClass('cs-hidden')
        .addClass('slider-ready');

      return;
    }

    /*
     * Respaldo si LightSlider no estuviera disponible.
     */
    slider.classList.remove('cs-hidden');

  }

  /* =========================================================
     CONSTRUIR UNA TARJETA
     ========================================================= */

  function buildCard(item) {
    var itemId = String(
      item.id || ''
    ).trim();

    var itemTitle = String(
      item.title || 'Sin título'
    ).trim();

    var itemYear = getYear(item);
    var subtitle = getSubtitle(item);
    var posterImage = getPosterImage(item);

    /*
     * El ID se codifica únicamente para utilizarlo
     * dentro de la URL.
     *
     * Ejemplo:
     *
     * show.html?id=T0041
     */
    var href =
      'show.html?id=' +
      encodeURIComponent(itemId);

    /*
     * Todos los textos visibles se protegen antes
     * de incorporarse al HTML.
     */
    var safeTitle = escapeHtml(itemTitle);
    var safeYear = escapeHtml(
      itemYear !== null ? itemYear : ''
    );

    var safeSubtitle = escapeHtml(subtitle);
    var safeRating = escapeHtml(
      formatRating(item)
    );
    var safeImage = escapeHtml(posterImage);
    var safeHref = escapeHtml(href);

    /*
     * El subtítulo solamente se incorpora
     * cuando existe un valor.
     */
    var subtitleHtml = '';

    if (safeSubtitle) {
      subtitleHtml =
        '<span class="telefe-card-subtitle">' +
        safeSubtitle +
        '</span>';
    }

    return [
      '<article',
      ' class="telefe-card"',
      ' data-production-id="', escapeHtml(itemId), '"',
      ' data-year="', safeYear, '"',
      '>',

      '<a',
      ' class="telefe-card-link"',
      ' href="', safeHref, '"',
      ' aria-label="Ver ficha de ', safeTitle, '"',
      '>',

      '<div class="telefe-card-image">',

      '<img',
      ' src="', safeImage, '"',
      ' alt="', safeTitle, '"',
      ' loading="lazy"',
      '>',

      '</div>',

      '<div class="telefe-card-text">',

      '<strong class="telefe-card-title">',
      safeTitle,
      '</strong>',

      '<span class="telefe-card-year">',
      safeYear,
      '</span>',

      subtitleHtml,
      '<span class="telefe-card-rating">',
      'Rating: ',
      safeRating,
      '</span>',

      '</div>',

      '</a>',

      '</article>'
    ].join('');
  }

  /* =========================================================
     GENERAR EL SLIDER SUPERIOR
     ========================================================= */

  function renderFeaturedSlider() {

    var slider =
      document.querySelector('#channel-featured-slider');

    if (!slider) {
      return;
    }

    var items = getFeaturedProductions();

    slider.innerHTML = items.map(function (item) {

      var image = getHorizontalImage(item);
      var title = escapeHtml(item.title || '');
      var href =
        'show.html?id=' +
        encodeURIComponent(item.id || '');

      return `
      <li class="item-f">
        <a href="${href}">
          <div class="showcase-box">
            <img
              src="${escapeHtml(image)}"
              alt="${title}"
              loading="lazy">
          </div>

          <div class="latest-b-text">
            <strong>${title}</strong>
            <p></p>
          </div>
        </a>
      </li>
    `;

    }).join('');

    if (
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
    }

  }

  /* =========================================================
   OBTENER LAS 10 PRODUCCIONES CON MÁS RATING
   ========================================================= */

  function getTopRatedProductions() {

    return allProductions
      .filter(function (item) {

        return Boolean(
          !isContarFiction(item) &&
          !isAcquisition(item) &&
          getRating(item) !== null
        );

      })
      .sort(function (a, b) {

        var ratingDifference =
          getRating(b) - getRating(a);

        if (ratingDifference !== 0) {
          return ratingDifference;
        }

        /*
         * En caso de empate, se mantiene primero
         * la producción más reciente.
         */
        return compareByDescendingYear(a, b);

      })
      .slice(0, 10);

  }


  /* =========================================================
     GENERAR UNA TARJETA DEL TOP 10
     ========================================================= */

  function buildTopRatedCard(item, index) {

    var itemId =
      String(item.id || '').trim();

    var itemTitle =
      String(item.title || 'Sin título').trim();

    var itemYear =
      getYear(item);

    var horizontalImage =
      getHorizontalImage(item);

    /*
     * La falta de imagen horizontal no interviene
     * en el ranking. Se utiliza el póster vertical
     * solamente como fallback visual provisional.
     */
    var displayImage =
      horizontalImage ||
      getPosterImage(item);

    var fallbackClass =
      horizontalImage
        ? ''
        : ' uses-poster-fallback';

    var href =
      'show.html?id=' +
      encodeURIComponent(itemId);

    var ranking =
      index + 1;

    var titleWithYear =
      itemTitle +
      (itemYear !== null
        ? ' (' + itemYear + ')'
        : '');

    return [
      '<li class="item-f">',

      '<a',
      ' href="', escapeHtml(href), '"',
      ' aria-label="Ver ficha de ',
      escapeHtml(itemTitle),
      '">',

      '<div',
      ' class="showcase-box',
      fallbackClass,
      '"',
      ' data-rank="',
      escapeHtml(ranking),
      '">',

      '<img',
      ' src="',
      escapeHtml(displayImage),
      '"',
      ' alt="',
      escapeHtml(itemTitle),
      '"',
      ' loading="lazy"',
      '>',

      '</div>',

      '<div class="latest-b-text">',

      '<strong>',
      escapeHtml(titleWithYear),
      '</strong>',

      '<p>',
      'Rating: ',
      escapeHtml(formatRating(item)),
      '</p>',

      '</div>',

      '</a>',

      '</li>'
    ].join('');

  }


  /* =========================================================
     GENERAR EL SLIDER DEL TOP 10
     ========================================================= */

  function renderTopRatedSlider() {

    var slider =
      document.querySelector(
        SELECTORS.topRated
      );

    if (!slider) {
      return;
    }

    var items =
      getTopRatedProductions();

    slider.innerHTML =
      items.map(function (item, index) {

        return buildTopRatedCard(
          item,
          index
        );

      }).join('');

    if (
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

    }

  }

  /* =========================================================
     FILTRAR POR AÑO Y CATEGORÍA
     ========================================================= */

  function getVisibleProductions() {

    return allProductions
      .filter(function (item) {

        var matchesYear =
          activeYear === 'all' ||
          getYear(item) === Number(activeYear);

        var matchesGenre =
          belongsToCategory(
            item,
            activeGenre
          );

        var matchesCategory =
          belongsToCategory(
            item,
            activeCategory
          );

        return (
          matchesYear &&
          matchesGenre &&
          matchesCategory
        );

      })
      .sort(compareVisibleProductions);

  }

  /* =========================================================
     GENERAR LAS TARJETAS DENTRO DE LA GRILLA
     ========================================================= */

  function renderProductionCards(productions) {
    var gridElement =
      document.querySelector(SELECTORS.grid);

    if (!gridElement) {
      console.warn(
        'Telefe 90s: no se encontró el contenedor ' +
        SELECTORS.grid
      );

      return;
    }

    /*
     * Se reemplaza el contenido anterior de la grilla.
     */
    gridElement.innerHTML = '';

    if (
      !Array.isArray(productions) ||
      productions.length === 0
    ) {
      return;
    }

    /*
     * Se construyen todas las tarjetas
     * y luego se insertan en una sola operación.
     */
    gridElement.innerHTML = productions
      .map(function (item) {
        return buildCard(item);
      })
      .join('');
  }

  /* =========================================================
   GENERAR LAS TARJETAS DE ADQUISICIONES
   ========================================================= */

  function renderAcquisitionCards(acquisitions) {

    var gridElement =
      document.querySelector(
        '#channel-acquisitions-grid'
      );

    if (!gridElement) {
      return;
    }

    gridElement.innerHTML = '';

    if (
      !Array.isArray(acquisitions) ||
      acquisitions.length === 0
    ) {
      return;
    }

    gridElement.innerHTML = acquisitions
      .map(function (item) {
        return buildCard(item);
      })
      .join('');

  }

  /* =========================================================
   ACTUALIZAR TÍTULO Y DESCRIPCIÓN
   ========================================================= */

  function updateHeading(count) {
    var titleElement =
      document.querySelector(SELECTORS.title);

    var descriptionElement =
      document.querySelector(
        SELECTORS.description
      );

    if (titleElement) {
      titleElement.textContent =
        activeYear === 'all'
          ? 'Todas las ficciones'
          : 'Ficciones de ' + activeYear;
    }

    if (descriptionElement) {

      if (activeYear === 'all') {

        descriptionElement.textContent =
          count +
          ' ' +
          (count === 1
            ? 'producción'
            : 'producciones') +
          ' emitidas por ' + CHANNEL_NAME + ' entre ' +
          START_YEAR +
          ' y ' +
          (
            DYNAMIC_END_YEAR
              ? 'la actualidad (' + CURRENT_YEAR + ')'
              : END_YEAR
          ) +
          '.';

      } else {

        descriptionElement.textContent =
          count +
          ' ' +
          (count === 1
            ? 'producción'
            : 'producciones') +
          ' emitidas durante ' +
          activeYear +
          '.';

      }

    }
  }


  /* =========================================================
     MOSTRAR / OCULTAR MENSAJE SIN RESULTADOS
     ========================================================= */

  function updateEmptyState(count) {

    var emptyElement =
      document.querySelector(
        SELECTORS.empty
      );

    if (!emptyElement) {
      return;
    }

    emptyElement.hidden =
      count !== 0;
  }

  /* =========================================================
      ACTUALIZAR LA SECCIÓN DE ADQUISICIONES
   ========================================================= */

  function updateAcquisitionsState(count) {

    var descriptionElement =
      document.querySelector(
        '#channel-acquisitions-description'
      );

    var emptyElement =
      document.querySelector(
        '#channel-acquisitions-empty-state'
      );

    if (descriptionElement) {

      descriptionElement.textContent =
        count +
        ' ' +
        (count === 1
          ? 'adquisición emitida'
          : 'adquisiciones emitidas') +
        ' por ' +
        CHANNEL_NAME +
        ' para los filtros seleccionados.';

    }

    if (emptyElement) {
      emptyElement.hidden =
        count !== 0;
    }

  }

  /* =========================================================
     MARCAR BOTÓN ACTIVO
     ========================================================= */

  function updateActiveButtons() {

    var yearButtons =
      document.querySelectorAll(
        SELECTORS.yearFilters
      );

    yearButtons.forEach(function (button) {

      var value =
        button.getAttribute(
          'data-channel-year'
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

    var genreButtons =
      document.querySelectorAll(
        SELECTORS.genreFilters
      );

    genreButtons.forEach(function (button) {

      var value =
        button.getAttribute(
          'data-channel-genre'
        ) || 'all';

      var active =
        value === activeGenre;

      button.classList.toggle(
        'active',
        active
      );

      button.setAttribute(
        'aria-pressed',
        active ? 'true' : 'false'
      );

    });

    var categoryButtons =
      document.querySelectorAll(
        SELECTORS.categoryFilters
      );

    categoryButtons.forEach(function (button) {

      var value =
        button.getAttribute(
          'data-channel-category'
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

    var sortButtons =
      document.querySelectorAll(
        SELECTORS.sortFilters
      );

    sortButtons.forEach(function (button) {

      var value =
        button.getAttribute(
          'data-channel-sort'
        ) || 'rating-desc';

      var active =
        value === activeSort;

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


  /* =========================================================
     RENDER GENERAL DEL CATÁLOGO
     ========================================================= */

  function renderCatalogue() {

    var visibleItems =
      getVisibleProductions();


    var productions =
      visibleItems.filter(function (item) {
        return (
          !isContarFiction(item) &&
          !isAcquisition(item) &&
          !belongsToCategory(item, 'no-emitidos')
        );
      });

    var noEmitidos =
      visibleItems.filter(function (item) {
        return (
          !isContarFiction(item) &&
          !isAcquisition(item) &&
          belongsToCategory(item, 'no-emitidos')
        );
      });

    var acquisitions =
      visibleItems.filter(function (item) {
        return !isContarFiction(item) && isAcquisition(item);
      });

    var contarFictions =
      visibleItems.filter(function (item) {
        return isContarFiction(item);
      });


    renderProductionCards(
      productions
    );


    var noEmitidosGrid =
      document.querySelector('#channel-no-emitidos-grid');

    if (noEmitidosGrid) {
      noEmitidosGrid.innerHTML =
        noEmitidos.map(function (item) {
          return buildCard(item);
        }).join('');
    }

    var noEmitidosSection =
      document.querySelector('#telefe-no-emitidos');

    if (noEmitidosSection) {
      noEmitidosSection.hidden = noEmitidos.length === 0;
    }


    var contarGrid =
      document.querySelector('#channel-contar-grid');

    if (contarGrid) {
      contarGrid.innerHTML =
        contarFictions.map(function (item) {
          return buildCard(item);
        }).join('');
    }

    var contarSection =
      document.querySelector('#telefe-contar');

    if (contarSection) {
      contarSection.hidden = contarFictions.length === 0;
    }


    renderAcquisitionCards(
      acquisitions
    );

    updateHeading(
      productions.length
    );

    updateEmptyState(
      productions.length
    );

    updateAcquisitionsState(
      acquisitions.length
    );

    var isContarSelected =
      activeCategory === 'ficciones-contar';

    var catalogueSection =
      document.querySelector('#telefe-catalogue');

    var acquisitionsSection =
      document.querySelector('#telefe-acquisitions');

    var contarDescription =
      document.querySelector('#channel-contar-description');

    if (catalogueSection) {
      catalogueSection.hidden = isContarSelected;
    }

    if (acquisitionsSection) {
      acquisitionsSection.hidden = isContarSelected;
    }

    if (contarSection) {
      contarSection.hidden =
        !isContarSelected && contarFictions.length === 0;
    }

    if (contarDescription) {
      contarDescription.textContent =
        contarFictions.length === 0
          ? 'No se encontraron ficciones de Contar para los filtros seleccionados.'
          : contarFictions.length +
            (contarFictions.length === 1
              ? ' ficción emitida por '
              : ' ficciones emitidas por ') +
            CHANNEL_NAME +
            ' e incorporadas al catálogo de Contar.';
    }

    updateActiveButtons();

  }

  /* =========================================================
   GENERAR LOS FILTROS DE AÑO DE LA DÉCADA
   ========================================================= */

  function renderYearFilters() {

    var container =
      document.querySelector(
        SELECTORS.yearContainer
      );

    if (
      !container ||
      !Number.isFinite(START_YEAR) ||
      !Number.isFinite(END_YEAR) ||
      START_YEAR > END_YEAR
    ) {
      return;
    }

    container.innerHTML = '';

    var filterValues = [
      {
        value: 'all',
        label: 'Todas'
      }
    ];

    for (
      var year = START_YEAR;
      year <= END_YEAR;
      year += 1
    ) {
      filterValues.push({
        value: String(year),
        label: String(year)
      });
    }

    filterValues.forEach(function (filter) {

      var button =
        document.createElement('button');

      var isActive =
        filter.value === activeYear;

      button.type = 'button';
      button.className =
        'year-button' +
        (isActive ? ' active' : '');

      button.setAttribute(
        'data-channel-year',
        filter.value
      );

      button.setAttribute(
        'aria-pressed',
        String(isActive)
      );

      button.textContent = filter.label;

      container.appendChild(button);

    });

  }


  /* =========================================================
     ASIGNAR EVENTOS A LOS FILTROS DE AÑO
     ========================================================= */

  function bindYearFilters() {

    var buttons =
      document.querySelectorAll(
        SELECTORS.yearFilters
      );

    buttons.forEach(function (button) {

      /*
       * Evitar registrar el mismo evento
       * más de una vez.
       */
      if (
        button.dataset.bound === '1'
      ) {
        return;
      }

      button.addEventListener(
        'click',
        function () {

          activeYear =
            button.getAttribute(
              'data-channel-year'
            ) || 'all';

          renderCatalogue();

        }
      );

      button.dataset.bound = '1';

    });

  }

  /* =========================================================
   ASIGNAR EVENTOS A LOS FILTROS DE GÉNERO
   ========================================================= */

  function bindGenreFilters() {

    var buttons =
      document.querySelectorAll(
        SELECTORS.genreFilters
      );

    buttons.forEach(function (button) {

      if (
        button.dataset.genreBound === '1'
      ) {
        return;
      }

      button.addEventListener(
        'click',
        function () {

          activeGenre =
            button.getAttribute(
              'data-channel-genre'
            ) || 'all';

          renderCatalogue();

        }
      );

      button.dataset.genreBound = '1';

    });

  }

  /* =========================================================
     ASIGNAR EVENTOS A LOS FILTROS DE CATEGORÍA
     ========================================================= */

  function bindCategoryFilters() {

    var buttons =
      document.querySelectorAll(
        SELECTORS.categoryFilters
      );

    buttons.forEach(function (button) {

      if (
        button.dataset.categoryBound === '1'
      ) {
        return;
      }

      button.addEventListener(
        'click',
        function () {

          activeCategory =
            button.getAttribute(
              'data-channel-category'
            ) || 'all';

          renderCatalogue();

        }
      );

      button.dataset.categoryBound = '1';

    });

  }

  /* =========================================================
   ASIGNAR EVENTOS A LOS BOTONES DE ORDEN
   ========================================================= */

  function bindSortFilters() {

    var buttons =
      document.querySelectorAll(
        SELECTORS.sortFilters
      );

    buttons.forEach(function (button) {

      if (
        button.dataset.sortBound === '1'
      ) {
        return;
      }

      button.addEventListener(
        'click',
        function () {

          activeSort =
            button.getAttribute(
              'data-channel-sort'
            ) || 'rating-desc';

          renderCatalogue();

        }
      );

      button.dataset.sortBound = '1';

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
     CAMBIAR EL FILTRO DESDE CÓDIGO
     ========================================================= */

  function setYearFilter(year) {

    if (
      year === undefined ||
      year === null ||
      year === ''
    ) {

      activeYear = 'all';

    } else {

      activeYear =
        String(year);

    }

    renderCatalogue();

  }
  /* =========================================================
     MOSTRAR ERROR DE CARGA
     ========================================================= */

  function renderLoadError() {
    var gridElement =
      document.querySelector(
        SELECTORS.grid
      );

    var descriptionElement =
      document.querySelector(
        SELECTORS.description
      );

    var emptyElement =
      document.querySelector(
        SELECTORS.empty
      );

    if (gridElement) {
      gridElement.innerHTML =
        '<p class="telefe-load-error">' +
        'No se pudo cargar el catálogo de Telefe.' +
        '</p>';
    }

    if (descriptionElement) {
      descriptionElement.textContent =
        'Revisá la ruta de data.json y la consola del navegador.';
    }

    if (emptyElement) {
      emptyElement.hidden = true;
    }
  }


  /* =========================================================
     CARGAR DATA.JSON
     ========================================================= */

  async function loadCatalogue() {
    try {
      var response = await fetch(
        DATA_URL,
        {
          cache: 'no-store'
        }
      );

      if (!response.ok) {
        throw new Error(
          'data.json respondió con estado ' +
          response.status
        );
      }

      var data =
        await response.json();

      var items =
        Array.isArray(
          data && data.items
        )
          ? data.items
          : [];

      /*
* Se conserva una copia de todas las entradas para las
* filas editoriales que también incluyen películas,
* plataformas y producciones de Telefe Studios.
*/
      sourceItems = items.slice();

      /*
       * Se seleccionan únicamente:
       *
       * - producciones con ID;
       * - canal Telefe;
       * - años 1990 a 1999.
       */
      allProductions = items
        .filter(function (item) {
          return isValidProduction(item);
        })
        .sort(compareProductions);

      /*
       * Una vez cargados los datos:
       *
       * - se conectan los botones;
       * - se genera la grilla;
       * - se actualizan título y contador.
       */
      bindYearFilters();
      bindCategoryFilters();

      renderRecentProductionsSlider();
      renderFeaturedSlider();

      renderTopRatedSlider();

      renderCatalogue();

    } catch (error) {
      console.error(
        'Telefe 90s: no se pudo cargar data.json',
        error
      );

      renderLoadError();
    }
  }


  /* =========================================================
     INICIALIZAR EL MÓDULO
     ========================================================= */

  function initChannelDecadeCatalogue() {

    renderYearFilters();

    bindYearFilters();

    bindGenreFilters();

    bindCategoryFilters();

    bindSortFilters();

    bindCarouselButtons();

    loadCatalogue();

  }


  /* =========================================================
     API PÚBLICA OPCIONAL
     ========================================================= */

  window.ChannelDecadeCatalogue = {
    render: renderCatalogue,
    setYear: setYearFilter,
    getItems: function () {
      return allProductions.slice();
    },
    getActiveYear: function () {
      return activeYear;
    }
  };


  /* =========================================================
     EJECUCIÓN AL CARGAR LA PÁGINA
     ========================================================= */

  if (
    document.readyState === 'loading'
  ) {
    document.addEventListener(
      'DOMContentLoaded',
      initChannelDecadeCatalogue
    );
  } else {
    initChannelDecadeCatalogue();
  }

})();