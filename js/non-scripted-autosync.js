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

  function buildCard(item) {
    const card = document.createElement('article');

    card.className = 'non-scripted-card';
    card.dataset.productionId = item.id;
    card.dataset.year = item.year;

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
    card.append(image, text);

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

      items.forEach(function (item) {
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
        items.length + ' registros'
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

})();
