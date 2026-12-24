/* Cine Argentum - Flow annual rankings */
(function (root) {
  'use strict';

  const PLACEHOLDER =
    'images/verticals/placeholder-280x420.svg';

  const HORIZONTAL_PLACEHOLDER =
    'images/horizontals-320x180/placeholder-320x180.svg';

  function normalizeImage(value) {
    return typeof value === 'string' && value.trim()
      ? value.trim().replace(/ /g, '%20')
      : null;
  }

  function buildCatalogIndex(items) {
    return new Map(
      items.map(item => [item.id, item])
    );
  }

  function getReport(payload, year) {
    return payload.reports.find(
      report => Number(report.year) === Number(year)
    ) || null;
  }

  function getRanking(payload, year, category) {
    const report = getReport(payload, year);

    if (!report || !report.rankings) {
      return [];
    }

    const entries = report.rankings[category];

    return Array.isArray(entries)
      ? [...entries].sort((a, b) => a.rank - b.rank)
      : [];
  }

  function resolveImages(item, year) {

    if (!item) {
      return {
        poster: PLACEHOLDER,
        horizontal: HORIZONTAL_PLACEHOLDER,
        hasPoster: false,
        hasHorizontal: false
      };
    }

    let poster = normalizeImage(item.image);

    let horizontal = normalizeImage(
      item.horizontal_image
    );

    if (
      item.id === 'V168' &&
      Number(year) === 2025 &&
      Array.isArray(item.temporadas)
    ) {

      const season = item.temporadas.find(
        entry => entry &&
          Number(entry.numero || entry.season) === 1
      );

      if (season) {
        poster = normalizeImage(season.image) || poster;

        horizontal =
          normalizeImage(season.horizontal_image) ||
          horizontal;
      }
    }

    return {
      poster: poster || PLACEHOLDER,
      horizontal: horizontal || HORIZONTAL_PLACEHOLDER,
      hasPoster: Boolean(poster),
      hasHorizontal: Boolean(horizontal)
    };
  }

  function resolveEntry(entry, index, year) {

    const item = entry.item_id
      ? index.get(entry.item_id) || null
      : null;

    const images = resolveImages(item, year);

    return {
      rank: entry.rank,
      title: entry.title,
      itemId: item ? item.id : null,
      linked: Boolean(item),
      href: item
        ? 'show.html?id=' + encodeURIComponent(item.id)
        : null,
      poster: images.poster,
      horizontal: images.horizontal,
      hasPoster: images.hasPoster,
      hasHorizontal: images.hasHorizontal
    };
  }

  function buildRanking(payload, items, year, category) {

    const index = buildCatalogIndex(items);

    return getRanking(payload, year, category).map(
      entry => resolveEntry(entry, index, year)
    );
  }

  const api = Object.freeze({
    buildCatalogIndex,
    getReport,
    getRanking,
    resolveImages,
    resolveEntry,
    buildRanking
  });

  if (
    typeof module !== 'undefined' &&
    module.exports
  ) {
    module.exports = api;
  } else {
    root.FlowRankings = api;
  }

})(typeof globalThis !== 'undefined' ? globalThis : this);
