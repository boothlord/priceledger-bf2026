// PriceLedger entry module: loads the deal catalog dynamically via literal import('./data/deals.js')
// so the initial bundle stays minimal while supporting offline filtering, sorting, comparison, and watchlist.

import {
  DEFAULT_FILTERS,
  buildFacetCounts,
  filterDeals,
  parseRouteState,
  serializeFilterHash,
  sortDeals,
} from './lib/filters.js';
import { buildCrossStoreGroups } from './lib/verdict.js';
import {
  renderDealCard,
  renderDealDetail,
  renderFilterBar,
  renderFooter,
  renderHeader,
  renderSavedView,
  renderSummaryRibbon,
  renderCrossStoreTable,
} from './ui/components.js';

const WATCHLIST_STORE = 'priceledger-saved';
const headerEl = document.getElementById('site-header');
const appEl = document.getElementById('app');
const footerEl = document.getElementById('site-footer');

let catalogCache = null;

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
    const compareCountMap = new Map(compareGroups.map((g) => [g.groupId, g.offers.length]));
    const compareByGroup = new Map(compareGroups.map((g) => [g.groupId, g]));
    catalogCache = {
      meta: {
        ...mod.CATALOG_META,
        dealCount: mod.DEALS.length,
        storeCount: stores.size,
      },
      deals: mod.DEALS,
      facets: buildFacetCounts(mod.DEALS),
      compareGroups,
      compareCountMap,
      compareByGroup,
    };
  }
  return catalogCache;
}

function bindBoardControls(state, catalog, savedIds) {
  const { route, filters } = state;
  const pushFilters = (next) => {
    const targetHash = serializeFilterHash(route, next);
    if (location.hash === targetHash) {
      render();
    } else {
      location.hash = targetHash;
    }
  };

  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const next = { ...filters, q: searchInput.value };
      const shown = sortDeals(filterDeals(catalog.deals, next), next.sort);
      const grid = document.getElementById('deals-grid');
      const countEl = document.getElementById('results-count');
      if (grid) {
        grid.innerHTML = shown.length
          ? shown.map((d) => renderDealCard(d, savedIds.has(d.id), catalog.compareCountMap.get(d.compareGroup) ?? 0)).join('')
          : '<div class="empty-box">No verified deals match your search. Clear filters to view all deals.</div>';
      }
      if (countEl) {
        countEl.innerHTML = `Showing <strong>${shown.length}</strong> of ${catalog.deals.length} verified deals`;
      }
      history.replaceState(null, '', serializeFilterHash(route, next));
    });
  }

  const bindSelect = (id, field, isNumber = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', () => {
      pushFilters({ ...filters, [field]: isNumber ? Number(el.value) : el.value });
    });
  };

  bindSelect('filter-store', 'store');
  bindSelect('filter-discount', 'minDiscount', true);
  bindSelect('filter-verdict', 'verdict');
  bindSelect('filter-sort', 'sort');

  for (const btn of appEl.querySelectorAll('[data-cat]')) {
    btn.addEventListener('click', () => {
      pushFilters({ ...filters, category: btn.getAttribute('data-cat') || 'all' });
    });
  }

  const resetBtn = document.getElementById('reset-filters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      location.hash = route === 'compare' ? '#/compare' : '#/';
    });
  }
}

function bindSaveButtons(savedIds) {
  appEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-save-id]');
    if (!btn) return;
    const id = btn.getAttribute('data-save-id');
    if (!id) return;
    if (savedIds.has(id)) {
      savedIds.delete(id);
    } else {
      savedIds.add(id);
    }
    writeSavedIds(savedIds);
    render();
  });
}

let saveListenerBound = false;
let currentSavedIds = readSavedIds();

async function render() {
  window.__shotReady = false;
  const catalog = await getCatalog();
  currentSavedIds = readSavedIds();
  const state = parseRouteState(location.hash);

  headerEl.innerHTML = renderHeader(state, currentSavedIds.size, catalog.meta);
  footerEl.innerHTML = renderFooter(catalog.meta);

  if (state.route === 'detail') {
    const deal = catalog.deals.find((d) => d.id === state.dealId);
    if (!deal) {
      document.title = 'Deal Not Found · PriceLedger';
      appEl.innerHTML = '<section class="empty-box"><h2>Deal Not Found</h2><p>This listing ID does not exist in the verified catalog.</p><a class="btn-store" href="#/">Return to all deals</a></section>';
    } else {
      document.title = `${deal.title} (${deal.store}) · PriceLedger`;
      const group = deal.compareGroup ? catalog.compareByGroup.get(deal.compareGroup) : null;
      appEl.innerHTML = renderDealDetail(deal, currentSavedIds.has(deal.id), group);
    }
  } else if (state.route === 'saved') {
    document.title = 'Saved Watchlist · PriceLedger';
    const savedList = catalog.deals.filter((d) => currentSavedIds.has(d.id));
    appEl.innerHTML = renderSavedView(savedList, catalog.compareCountMap);
  } else {
    const filtered = sortDeals(filterDeals(catalog.deals, state.filters), state.filters.sort);
    const showCompare = state.route === 'compare' || state.filters.view === 'compare';
    document.title = showCompare
      ? 'Compare Stores · PriceLedger Black Friday 2026'
      : 'PriceLedger · Black Friday 2026 Verified Deal Finder';

    const ribbonHtml = renderSummaryRibbon(catalog.deals, filtered, catalog.compareGroups);
    const filterHtml = renderFilterBar(state.filters, catalog.facets, filtered.length, catalog.deals.length);
    const compareHtml = showCompare ? renderCrossStoreTable(catalog.compareGroups, state.filters) : '';
    const cardsHtml = filtered.length
      ? filtered
          .map((d) =>
            renderDealCard(d, currentSavedIds.has(d.id), catalog.compareCountMap.get(d.compareGroup) ?? 0),
          )
          .join('')
      : '<div class="empty-box">No verified deals match those filters. <a href="#/">Clear filters</a>.</div>';

    appEl.innerHTML = `
      ${ribbonHtml}
      ${filterHtml}
      ${compareHtml}
      <section aria-label="Verified Black Friday deal cards">
        <div id="deals-grid" class="deals-grid">${cardsHtml}</div>
      </section>`;

    bindBoardControls(state, catalog, currentSavedIds);
  }

  if (!saveListenerBound) {
    bindSaveButtons(currentSavedIds);
    saveListenerBound = true;
  }

  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener('hashchange', render);
render();
