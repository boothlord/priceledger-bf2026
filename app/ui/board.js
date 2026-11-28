// First-load UI module: header, summary strip, filters, deal cards, dense table, and states.

import { buildCrossStoreGroups, evaluateDeal, formatCheckedUtc, formatUsd } from '../lib/verdict.js';

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderHeader(state, savedCount, meta, theme = 'light') {
  const isBoard = state.route === 'board' && state.filters?.view !== 'compare';
  const isCompare = state.route === 'compare' || state.filters?.view === 'compare';
  const isSaved = state.route === 'saved';
  const dealCount = meta?.dealCount ?? 0;
  const storeCount = meta?.storeCount ?? 0;
  const checkedDate = meta?.checkedDateLabel ?? 'Nov 28, 2026';
  const darkActive = theme === 'dark';

  return `
    <div class="header-inner">
      <div class="header-top">
        <a class="brand" href="#/">
          <span class="brand-mark" aria-hidden="true">TC</span>
          <span class="brand-text">
            <strong>TagCheck</strong>
            <span>Verified Black Friday &amp; Cyber Monday 2026 Audit</span>
          </span>
        </a>
        <nav class="nav-links" aria-label="Primary sections">
          <a class="nav-link ${isBoard ? 'active' : ''}" ${isBoard ? 'aria-current="page"' : ''} href="#/">All Deals</a>
          <a class="nav-link ${isCompare ? 'active' : ''}" ${isCompare ? 'aria-current="page"' : ''} href="#/compare">Compare Stores</a>
          <a class="nav-link ${isSaved ? 'active' : ''}" ${isSaved ? 'aria-current="page"' : ''} href="#/saved">Saved <span class="count-pill">${savedCount}</span></a>
        </nav>
        <div class="header-actions">
          <span class="header-meta">${dealCount} deals · ${storeCount} stores · ${esc(checkedDate)}</span>
          <button id="theme-toggle" class="theme-btn" type="button" aria-pressed="${darkActive ? 'true' : 'false'}">${darkActive ? 'Light theme' : 'Dark theme'}</button>
        </div>
      </div>
    </div>`;
}

export function renderSummaryStrip(route, allDeals, filters, compareGroups) {
  const isCompare = route === 'compare';
  const evaluated = allDeals.map(evaluateDeal);
  const lows = evaluated.filter((d) => d.verdict === 'all-time-low').length;
  const inflated = evaluated.filter((d) => d.verdict === 'inflated').length;
  const stores = new Set(allDeals.map((d) => d.store)).size;
  const isTable = filters.layout === 'table';

  const heading = isCompare ? 'Cross-store price comparison' : 'Black Friday 2026 price audit';
  const subtitle = isCompare
    ? `${compareGroups.length} matched products checked side by side across ${stores} retailers`
    : 'Live store prices audited against 90-day street averages and multi-store quotes';

  return `
    <section class="summary-band" aria-label="Catalog audit summary">
      <div class="summary-main">
        <h1>${heading}</h1>
        <p>${subtitle}</p>
      </div>
      <dl class="summary-stats">
        <div class="stat-pill"><dt>Deals</dt><dd>${allDeals.length}</dd></div>
        <div class="stat-pill"><dt>Stores</dt><dd>${stores}</dd></div>
        <div class="stat-pill stat-low"><dt>Record lows</dt><dd>${lows}</dd></div>
        <div class="stat-pill"><dt>Matched</dt><dd>${compareGroups.length}</dd></div>
        <div class="stat-pill stat-warn"><dt>Inflated</dt><dd>${inflated}</dd></div>
      </dl>
      ${
        isCompare
          ? ''
          : `<div class="layout-toggle" role="group" aria-label="View density">
               <button type="button" class="density-btn ${!isTable ? 'active' : ''}" data-layout="cards" aria-pressed="${!isTable}">Cards</button>
               <button type="button" class="density-btn ${isTable ? 'active' : ''}" data-layout="table" aria-pressed="${isTable}">Table</button>
             </div>`
      }
    </section>`;
}

export function renderFilterBar(filters, facets, totalFiltered, totalAll, isDesktop = true) {
  const hasActive = Boolean(
    filters.q.trim() ||
      filters.category !== 'all' ||
      filters.store !== 'all' ||
      filters.minDiscount > 0 ||
      filters.verdict !== 'all' ||
      filters.sort !== 'score' ||
      filters.layout === 'table',
  );

  const activeTags = [];
  if (filters.store !== 'all') activeTags.push(`Store: ${filters.store}`);
  if (filters.minDiscount > 0) activeTags.push(`${filters.minDiscount}%+ off`);
  if (filters.verdict !== 'all') activeTags.push(`Signal: ${filters.verdict}`);

  const storeOptions = facets.stores
    .map(([store, count]) => `<option value="${esc(store)}" ${filters.store === store ? 'selected' : ''}>${esc(store)} (${count})</option>`)
    .join('');

  const discountOptions = [
    [0, 'Any % off'],
    [20, '20%+ off'],
    [30, '30%+ off'],
    [40, '40%+ off'],
    [50, '50%+ off'],
  ]
    .map(([v, label]) => `<option value="${v}" ${Number(filters.minDiscount) === v ? 'selected' : ''}>${label}</option>`)
    .join('');

  const verdictOptions = [
    ['all', 'All verdicts'],
    ['all-time-low', 'All-Time Low'],
    ['strong', 'Strong Deal'],
    ['routine', 'Routine Sale'],
    ['inflated', 'Inflated / Skip'],
  ]
    .map(([v, label]) => `<option value="${v}" ${filters.verdict === v ? 'selected' : ''}>${label}</option>`)
    .join('');

  const sortOptions = [
    ['score', 'Best Deal Score'],
    ['discount', 'Biggest % Off'],
    ['savings', 'Most $ Saved'],
    ['price-asc', 'Lowest Price'],
    ['checked', 'Recently Audited'],
  ]
    .map(([v, label]) => `<option value="${v}" ${filters.sort === v ? 'selected' : ''}>${label}</option>`)
    .join('');

  const categoryChips = [
    `<button type="button" class="cat-chip ${filters.category === 'all' ? 'active' : ''}" data-cat="all" aria-pressed="${filters.category === 'all'}">All (${totalAll})</button>`,
    ...facets.categories.map(([cat, count]) => {
      const active = filters.category === cat;
      return `<button type="button" class="cat-chip ${active ? 'active' : ''}" data-cat="${esc(cat)}" aria-pressed="${active}">${esc(cat)} (${count})</button>`;
    }),
  ].join('');

  return `
    <section class="controls-panel" aria-label="Search and filter deals">
      <div class="controls-grid">
        <div class="field search-field">
          <label for="search-input">Search</label>
          <input id="search-input" type="search" value="${esc(filters.q)}" placeholder="Search Dyson, Sony XM5, Costco, Mac..." autocomplete="off">
        </div>
        <details id="filter-drawer" class="filter-drawer" ${isDesktop ? 'open' : ''}>
          <summary class="drawer-toggle">Filters${activeTags.length ? ` (${esc(activeTags.join(', '))})` : ' · Store, % Off, Signal, Sort'}</summary>
          <div class="selects-row">
            <div class="field">
              <label for="filter-store">Store</label>
              <select id="filter-store"><option value="all">All stores (${facets.stores.length})</option>${storeOptions}</select>
            </div>
            <div class="field">
              <label for="filter-discount">Discount</label>
              <select id="filter-discount">${discountOptions}</select>
            </div>
            <div class="field">
              <label for="filter-verdict">Signal</label>
              <select id="filter-verdict">${verdictOptions}</select>
            </div>
            <div class="field">
              <label for="filter-sort">Sort</label>
              <select id="filter-sort">${sortOptions}</select>
            </div>
          </div>
        </details>
      </div>
      <div class="chips-bar" role="group" aria-label="Filter by category">${categoryChips}</div>
      <div class="results-row">
        <p id="results-count" class="results-count">Showing <strong>${totalFiltered}</strong> of ${totalAll} verified deals${activeTags.length ? ` · <span class="active-filter-text">${esc(activeTags.join(' · '))}</span>` : ''}</p>
        ${hasActive ? '<button type="button" class="btn-reset" data-reset-filters>Reset filters</button>' : ''}
      </div>
    </section>`;
}

export function renderDealCard(rawDeal, isSaved, compareCount = 0) {
  const deal = evaluateDeal(rawDeal);
  const { verdictMeta } = deal;
  const isInflated = deal.verdict === 'inflated';
  const comparePill =
    compareCount > 1
      ? `<a class="compare-badge" href="#/compare?q=${encodeURIComponent(deal.compareTitle ?? deal.title)}">${compareCount} stores</a>`
      : '';

  return `
    <article class="deal-card ${isInflated ? 'is-inflated' : ''}" data-deal-id="${esc(deal.id)}">
      <div class="card-top">
        <div class="store-line">
          <span class="store-badge">${esc(deal.store)}</span>
          ${comparePill}
        </div>
        <span class="verdict-pill tone-${verdictMeta.tone}">${verdictMeta.shortLabel}</span>
      </div>
      <div class="card-head">
        <h2 class="deal-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${esc(deal.title)}</a></h2>
        <button type="button" class="save-btn ${isSaved ? 'saved' : ''}" data-save-id="${esc(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}">${isSaved ? 'Saved' : 'Save'}</button>
      </div>
      <div class="price-row">
        <strong class="price-now">${formatUsd(deal.price)}</strong>
        <s class="price-was">${formatUsd(deal.was)}</s>
        <span class="discount-badge">-${deal.discountPct}% · Save ${formatUsd(deal.savings)}</span>
        <span class="street-tag">90d street ${formatUsd(deal.typicalPrice)}</span>
      </div>
      <p class="verdict-note">${esc(deal.verdictNote)}</p>
      <div class="meta-block">
        ${deal.code ? `<span class="code-chip">Code ${esc(deal.code)}</span>` : ''}
        <span class="condition-text">${esc(deal.condition || deal.category)}</span>
      </div>
      <div class="provenance-line">
        <span>Checked ${formatCheckedUtc(deal.checked)}</span>
        <span>${esc(deal.source)}</span>
      </div>
      <div class="card-actions">
        <a class="btn-store" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">Open at ${esc(deal.store)}</a>
        <a class="btn-audit" href="#/deal/${encodeURIComponent(deal.id)}">Audit</a>
      </div>
    </article>`;
}

export function renderDealsTable(deals, savedIds, compareCountMap) {
  const rows = deals
    .map((raw) => {
      const d = evaluateDeal(raw);
      const saved = savedIds.has(d.id);
      const count = compareCountMap.get(d.compareGroup) ?? 0;
      return `
        <tr class="${d.verdict === 'inflated' ? 'row-inflated' : ''}">
          <td>
            <a class="tbl-title" href="#/deal/${encodeURIComponent(d.id)}">${esc(d.title)}</a>
            <div class="tbl-sub">${esc(d.category)} · ${esc(d.source)} · ${formatCheckedUtc(d.checked)}</div>
          </td>
          <td><strong>${esc(d.store)}</strong>${count > 1 ? ` <span class="tbl-multi">${count} stores</span>` : ''}</td>
          <td class="num"><strong>${formatUsd(d.price)}</strong></td>
          <td class="num"><s>${formatUsd(d.was)}</s></td>
          <td class="num"><strong>-${d.discountPct}%</strong></td>
          <td class="num">${formatUsd(d.typicalPrice)}</td>
          <td><span class="verdict-pill tone-${d.verdictMeta.tone}">${d.verdictMeta.shortLabel}</span></td>
          <td class="tbl-actions">
            <a class="btn-store btn-xs" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">Buy</a>
            <button type="button" class="save-btn btn-xs ${saved ? 'saved' : ''}" data-save-id="${esc(d.id)}" aria-pressed="${saved ? 'true' : 'false'}">${saved ? 'Saved' : 'Save'}</button>
          </td>
        </tr>`;
    })
    .join('');

  return `
    <div class="table-wrap">
      <table class="deals-table">
        <thead>
          <tr>
            <th>Product &amp; Audit Provenance</th>
            <th>Store</th>
            <th class="num">Sale</th>
            <th class="num">Was</th>
            <th class="num">Cut</th>
            <th class="num">90d St.</th>
            <th>Signal</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

export function renderEmptyResults(query) {
  const note = query ? `No deals matched "${esc(query)}".` : 'No verified deals match the selected filters.';
  return `
    <div class="state-box">
      <p class="state-title">No matching deals</p>
      <p class="state-copy">${note}</p>
      <button type="button" class="btn-store" data-reset-filters>Reset filters</button>
    </div>`;
}

export function renderErrorState(message) {
  return `
    <section class="state-box" role="alert">
      <h1>Unable to load verified catalog</h1>
      <p class="state-copy">${esc(message || 'The local deal dataset failed to load.')}</p>
      <button id="retry-catalog" type="button" class="btn-store">Retry loading</button>
    </section>`;
}

export function renderFooter(meta) {
  const method = meta?.methodology ?? 'Every price and store URL was verified Nov 27 to Nov 28, 2026 UTC.';
  return `
    <div class="footer-inner">
      <p><strong>TagCheck</strong> · ${esc(method)}</p>
      <p>Direct product links open retailer sites; no third-party tracker requests.</p>
    </div>`;
}

export { buildCrossStoreGroups };
