/* Non-Scripted - Catalogo reutilizable */

(function () {
  'use strict';

  function normalize(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  function normalizeChannel(value) {
    const channel = normalize(value);

    const aliases = {
      'azul tv': 'canal 9',
      'azul television': 'canal 9',
      'canal9': 'canal 9',
      'canal13': 'canal 13'
    };

    return aliases[channel] || channel;
  }

  function formatYears(item) {
    if (item.end_year &&
        Number(item.end_year) > Number(item.year)) {
      return item.year + '\u2013' + item.end_year;
    }

    return String(item.year);
  }



  /* non-scripted-gallery-v2 */

  function groupPrograms(items, section) {

    if (section.dataset.programGallery !== 'enabled') {
      return items;
    }

    const definitions = {
      'telefe:jugate conmigo': {
        type: 'seasons',
        year: '1991',
        end_year: '1994'
      },
      'telefe:utilisima': {
        type: 'branding'
      },
      'canal 13:360 todo para ver': {
        type: 'branding'
      },
      'canal 13:causa comun': {
        type: 'branding'
      },
      'canal 9:almorzando con mirtha legrand': {
        type: 'branding'
      },
      'canal 9:indiscreciones': {
        type: 'branding'
      },
      'canal 9:yo me quiero casar, \u00bfy usted?': {
        type: 'branding'
      },
      'canal 9:utilisima': {
        type: 'branding'
      },
      'america:yo me quiero casar, \u00bfy usted?': {
        type: 'branding'
      }
    };

    const groups = new Map();

    items.forEach(function (item) {

      const programKey =
        normalizeChannel(item.channel) +
        ':' +
        normalize(item.title);

      const definition = definitions[programKey];

      const key = definition
        ? 'program:' + programKey
        : 'record:' + item.id;

      if (!groups.has(key)) {
        groups.set(key, {
          definition: definition,
          entries: []
        });
      }

      groups.get(key).entries.push(item);
    });

    return Array.from(groups.values()).map(function (group) {

      const entries = group.entries.slice().sort(
        function (a, b) {
          return Number(a.year) - Number(b.year);
        }
      );

      const first = entries[0];
      const definition = group.definition;

      if (!definition) {
        return first;
      }

      const seenImages = new Set();

      const gallery = entries
        .filter(function (entry) {

          if (seenImages.has(entry.horizontal_image)) {
            return false;
          }

          seenImages.add(entry.horizontal_image);
          return true;

        })
        .map(function (entry) {
          return {
            id: entry.id,
            image: entry.horizontal_image,
            label: formatYears(entry)
          };
        });

      const firstYear = Math.min(
        ...entries.map(function (entry) {
          return Number(entry.year);
        })
      );

      const lastYear = Math.max(
        ...entries.map(function (entry) {
          return Number(entry.end_year || entry.year);
        })
      );

      return Object.assign({}, first, {
        year: definition.year || String(firstYear),
        end_year: definition.end_year || String(lastYear),
        gallery_type: definition.type,
        gallery: gallery,
        grouped_ids: entries.map(function (entry) {
          return entry.id;
        })
      });
    });
  }

  function buildGallery(item, image) {

    const slides = item.gallery || [];

    if (slides.length < 2) {
      return image;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'non-scripted-gallery';
    wrapper.setAttribute('role', 'group');
    wrapper.setAttribute(
      'aria-label',
      'Galeria de ' + item.title
    );

    const previous = document.createElement('button');
    const next = document.createElement('button');
    const counter = document.createElement('span');

    previous.type = 'button';
    next.type = 'button';

    previous.className =
      'non-scripted-gallery-arrow is-previous';

    next.className =
      'non-scripted-gallery-arrow is-next';

    previous.textContent = '\u2039';
    next.textContent = '\u203a';

    previous.setAttribute(
      'aria-label',
      'Imagen anterior'
    );

    next.setAttribute(
      'aria-label',
      'Imagen siguiente'
    );

    counter.className = 'non-scripted-gallery-counter';
    counter.setAttribute('aria-live', 'polite');

    let index = 0;
    let touchStartX = null;
    let touchStartY = null;

    function render() {

      const slide = slides[index];

      image.src = slide.image;
      image.alt = item.title + ' (' + slide.label + ')';

      counter.textContent =
        (index + 1) + '/' + slides.length +
        ' \u00b7 ' + slide.label;
    }

    function move(direction) {

      index =
        (index + direction + slides.length) %
        slides.length;

      render();
    }

    previous.addEventListener('click', function () {
      move(-1);
    });

    next.addEventListener('click', function () {
      move(1);
    });

    wrapper.addEventListener('keydown', function (event) {

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        move(-1);
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        move(1);
      }
    });

    image.draggable = false;

    image.addEventListener('touchstart', function (event) {

      if (event.touches.length !== 1) {
        touchStartX = null;
        touchStartY = null;
        return;
      }

      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;

    }, { passive: true });

    image.addEventListener('touchend', function (event) {

      if (touchStartX === null) {
        return;
      }

      const touch = event.changedTouches[0];

      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;

      touchStartX = null;
      touchStartY = null;

      if (
        Math.abs(dx) >= 40 &&
        Math.abs(dx) > Math.abs(dy) * 1.3
      ) {
        move(dx < 0 ? 1 : -1);
      }

    }, { passive: true });

    image.addEventListener('touchcancel', function () {
      touchStartX = null;
      touchStartY = null;
    });

    wrapper.append(image, previous, next, counter);

    render();

    return wrapper;
  }

  function buildCard(item) {
    const card = document.createElement('article');

    card.className = 'non-scripted-card';
    card.dataset.productionId = item.id;
    card.dataset.year = item.year;
    card.dataset.endYear = item.end_year || item.year;

    const image = document.createElement('img');

    image.src = item.horizontal_image;
    image.alt = item.title + ' (' + formatYears(item) + ')';
    image.loading = 'lazy';
    image.width = 1024;
    image.height = 576;

    const text = document.createElement('div');

    text.className = 'non-scripted-card-text';

    const title = document.createElement('strong');
    title.textContent = item.title;

    const year = document.createElement('span');
    year.textContent = formatYears(item);

    const genre = document.createElement('span');
    genre.textContent = item.genre;

    text.append(title, year, genre);
    card.append(buildGallery(item, image), text);

    return card;
  }

  async function loadSection(section) {
    const grid = section.querySelector('.non-scripted-grid');
    const status = section.querySelector('.non-scripted-status');

    const channel = normalizeChannel(section.dataset.channel);
    const startYear = Number(section.dataset.startYear);
    const endYear = Number(section.dataset.endYear);

    try {
      const response = await fetch('non-scripted.json', {
        cache: 'no-store'
      });

      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }

      const data = await response.json();

      if (!Array.isArray(data.items)) {
        throw new Error('Estructura JSON incorrecta');
      }

      const items = data.items
        .filter(function (item) {
          const year = Number(item.year);
          const lastYear = Number(item.end_year || item.year);

          return item.id &&
            item.horizontal_image &&
            normalizeChannel(item.channel) === channel &&
            year <= endYear &&
            lastYear >= startYear;
        })
        .sort(function (a, b) {
          return Number(a.year) - Number(b.year) ||
            a.title.localeCompare(b.title, 'es');
        });

      grid.replaceChildren();

      const programs = groupPrograms(items, section);

      programs.sort(function (a, b) {
        return Number(a.year) - Number(b.year) ||
          a.title.localeCompare(b.title, 'es');
      });

      programs.forEach(function (item) {
        grid.appendChild(buildCard(item));
      });

      status.hidden = items.length > 0;
      section.hidden = items.length === 0;

      if (!items.length) {
        status.textContent = 'No hay programas disponibles.';
      }

      console.info(
        'Non-Scripted:',
        section.dataset.channel,
        programs.length + ' programas / ' + items.length + ' registros'
      );

    } catch (error) {
      section.hidden = false;
      status.hidden = false;
      status.textContent =
        'No se pudo cargar el catalogo Non-Scripted.';

      console.error('Non-Scripted:', error);
    }
  }

  function init() {
    document
      .querySelectorAll('[data-non-scripted]')
      .forEach(loadSection);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }


  window.CineArgentumPrograms = {
    loadSection: loadSection
  };

})();
