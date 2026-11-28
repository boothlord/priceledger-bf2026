// Lean entry router: keeps deals, compare, and detail bundles off the initial load.

import {
  buildFacetCounts,
  filterDeals,
  parseRouteState,
  serializeFilterHash,
  sortDeals,
} from './lib/filters.js';
import { buildCrossStoreGroups } from './lib/verdict.js';
import {
  renderDealCard,
  renderDealsTable,
  renderEmptyResults,
  renderErrorState,
  renderFilterBar,
  renderFooter,
  renderHeader,
  renderSummaryStrip,
} from './ui/board.js';

const WATCHLIST_STORE = 'tagcheck-saved';
const THEME_STORE = 'tagcheck-theme';
const headerEl = document.getElementById('site-header');
const appEl = document.getElementById('app');
const footerEl = document.getElementById('site-footer');

let catalogCache = null;
let listenersBound = false;
let currentSavedIds = readSavedIds();
let currentRoute = 'board';

function readTheme() {
  try {
    return localStorage.getItem(THEME_STORE) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyTheme(theme) {
  const mode = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(THEME_STORE, mode);
  } catch {
    // Ignore storage quota errors in restricted modes
  }
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', mode === 'dark' ? 'true' : 'false');
    btn.textContent = mode === 'dark' ? 'Light theme' : 'Dark theme';
  }
  return mode;
}

function readSavedIds() {
  try {
    const raw = localStorage.getItem(WATCHLIST_STORE);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeSavedIds(set) {
  try {
    localStorage.setItem(WATCHLIST_STORE, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

async function getCatalog() {
  if (!catalogCache) {
    const mod = await import('./data/deals.js');
    const stores = new Set(mod.DEALS.map((d) => d.store));
    const compareGroups = buildCrossStoreGroups(mod.DEALS);
    catalogCache = {
      meta: {
        ...mod.CATALOG_META,
        dealCount: mod.DEALS.length,
        storeCount: stores.size,
      },
      deals: mod.DEALS,
      facets: buildFacetCounts(mod.DEALS),
      compareGroups,
      compareCountMap: new Map(compareGroups.map((g) => [g.groupId, g.offers.length])),
      compareByGroup: new Map(compareGroups.map((g) => [g.groupId, g])),
    };
  }
  return catalogCache;
}

function updateLiveResults(catalog, state, savedIds, qValue) {
  const next = { ...state.filters, q: qValue };
  const shown = sortDeals(filterDeals(catalog.deals, next), next.sort);
  const host = document.getElementById('deals-region');
  const countEl = document.getElementById('results-count');
  if (host) {
    if (!shown.length) {
      host.innerHTML = renderEmptyResults(qValue.trim());
    } else if (next.layout === 'table') {
      host.innerHTML = renderDealsTable(shown, savedIds, catalog.compareCountMap);
    } else {
      host.innerHTML = `<div id="deals-grid" class="deals-grid">${shown
        .map((d) => renderDealCard(d, savedIds.has(d.id), catalog.compareCountMap.get(d.compareGroup) ?? 0))
        .join('')}</div>`;
    }
  }
  if (countEl) {
    countEl.innerHTML = `Showing <strong>${shown.length}</strong> of ${catalog.deals.length} verified deals`;
  }
  history.replaceState(null, '', serializeFilterHash(state.route, next));
}

function pushFilters(route, next) {
  const targetHash = serializeFilterHash(route, next);
  if (location.hash === targetHash) {
    render();
  } else {
    location.hash = targetHash;
  }
}

function bindBoardControls(state, catalog, savedIds) {
  const { route, filters } = state;
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      updateLiveResults(catalog, state, savedIds, searchInput.value);
    });
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && searchInput.value) {
        event.preventDefault();
        searchInput.value = '';
        updateLiveResults(catalog, state, savedIds, '');
      }
    });
  }

  const bindSelect = (id, field, isNumber = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      pushFilters(route, { ...filters, [field]: isNumber ? Number(el.value) : el.value });
    });
  };

  bindSelect('filter-store', 'store');
  bindSelect('filter-discount', 'minDiscount', true);
  bindSelect('filter-verdict', 'verdict');
  bindSelect('filter-sort', 'sort');

  for (const btn of appEl.querySelectorAll('[data-cat]')) {
    btn.addEventListener('click', () => {
      pushFilters(route, { ...filters, category: btn.getAttribute('data-cat') || 'all' });
    });
  }

  for (const btn of appEl.querySelectorAll('[data-layout]')) {
    btn.addEventListener('click', () => {
      const nextLayout = btn.getAttribute('data-layout') === 'table' ? 'table' : 'cards';
      pushFilters(route, { ...filters, layout: nextLayout });
    });
  }
}

function bindGlobalListeners() {
  headerEl.addEventListener('click', (event) => {
    const toggleBtn = event.target.closest('#theme-toggle');
    if (!toggleBtn) return;
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });

  appEl.addEventListener('click', (event) => {
    const saveBtn = event.target.closest('[data-save-id]');
    if (saveBtn) {
      const id = saveBtn.getAttribute('data-save-id');
      if (!id) return;
      if (currentSavedIds.has(id)) {
        currentSavedIds.delete(id);
      } else {
        currentSavedIds.add(id);
      }
      writeSavedIds(currentSavedIds);
      render();
      return;
    }

    if (event.target.closest('[data-reset-filters]')) {
      const target = currentRoute === 'compare' ? '#/compare' : '#/';
      if (location.hash === target || (!location.hash && target === '#/')) {
        render();
      } else {
        location.hash = target;
      }
      return;
    }

    if (event.target.closest('#retry-catalog')) {
      catalogCache = null;
      render();
    }
  });
}

async function render() {
  window.__shotReady = false;
  const theme = applyTheme(readTheme());
  currentSavedIds = readSavedIds();
  const state = parseRouteState(location.hash);
  currentRoute = state.route;

  try {
    const catalog = await getCatalog();
    headerEl.innerHTML = renderHeader(state, currentSavedIds.size, catalog.meta, theme);
    footerEl.innerHTML = renderFooter(catalog.meta);

    if (state.route === 'detail' || state.route === 'saved') {
      const { renderDealDetail, renderSavedView } = await import('./ui/detail.js');
      if (state.route === 'saved') {
        document.title = 'Saved Watchlist · TagCheck';
        const savedList = catalog.deals.filter((d) => currentSavedIds.has(d.id));
        appEl.innerHTML = renderSavedView(savedList, catalog.compareCountMap);
      } else {
        const deal = catalog.deals.find((d) => d.id === state.dealId);
        if (!deal) {
          document.title = 'Deal Not Found · TagCheck';
          appEl.innerHTML =
            '<section class="state-box"><h1>Deal not found</h1><p class="state-copy">This listing ID is not in the verified catalog.</p><a class="btn-store" href="#/">Return to all deals</a></section>';
        } else {
          document.title = `${deal.title} (${deal.store}) · TagCheck`;
          const group = deal.compareGroup ? catalog.compareByGroup.get(deal.compareGroup) : null;
          appEl.innerHTML = renderDealDetail(deal, currentSavedIds.has(deal.id), group);
        }
      }
    } else {
      const filtered = sortDeals(filterDeals(catalog.deals, state.filters), state.filters.sort);
      const showCompare = state.route === 'compare' || state.filters.view === 'compare';
      const displayRoute = showCompare ? 'compare' : 'board';
      const isDesktop = !window.matchMedia('(max-width: 640px)').matches;
      document.title = showCompare
        ? 'Compare Stores · TagCheck Black Friday 2026'
        : 'TagCheck · Black Friday 2026 Verified Deal Finder';

      let compareHtml = '';
      if (showCompare) {
        const { renderCrossStoreSection } = await import('./ui/compare.js');
        compareHtml = renderCrossStoreSection(catalog.compareGroups, state.filters);
      }

      const summaryHtml = renderSummaryStrip(displayRoute, catalog.deals, state.filters, catalog.compareGroups);
      const filterHtml = renderFilterBar(state.filters, catalog.facets, filtered.length, catalog.deals.length, isDesktop);

      let resultsHtml;
      if (!filtered.length) {
        resultsHtml = renderEmptyResults(state.filters.q.trim());
      } else if (state.filters.layout === 'table' && !showCompare) {
        resultsHtml = renderDealsTable(filtered, currentSavedIds, catalog.compareCountMap);
      } else {
        resultsHtml = `<div id="deals-grid" class="deals-grid">${filtered
          .map((d) => renderDealCard(d, currentSavedIds.has(d.id), catalog.compareCountMap.get(d.compareGroup) ?? 0))
          .join('')}</div>`;
      }

      appEl.innerHTML = `
        ${summaryHtml}
        ${filterHtml}
        ${compareHtml}
        <section id="deals-region" aria-label="Verified Black Friday deals">${resultsHtml}</section>`;

      bindBoardControls(state, catalog, currentSavedIds);
    }
  } catch (err) {
    document.title = 'Load Error · TagCheck';
    headerEl.innerHTML = renderHeader(state, currentSavedIds.size, null, theme);
    footerEl.innerHTML = renderFooter(null);
    appEl.innerHTML = renderErrorState(err?.message);
  }

  if (!listenersBound) {
    bindGlobalListeners();
    listenersBound = true;
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
