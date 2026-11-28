// Pure HTML-escaped UI renderers for PriceLedger.

import {
  VERDICT_META,
  computeDiscountPct,
  computeSavings,
  evaluateDeal,
  formatCheckedUtc,
  formatUsd,
} from '../lib/verdict.js';

export function escapeHtml(val) {
  return String(val ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function categoryIconSvg(category) {
  const icons = {
    Audio: '<path d="M4 13a8 8 0 0 1 16 0v4a2 2 0 0 1-2 2h-1.5a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 16.5 12H18a6 6 0 0 0-12 0h1.5A1.5 1.5 0 0 1 9 13.5v4A1.5 1.5 0 0 1 7.5 19H6a2 2 0 0 1-2-2v-4Z"/>',
    'Laptops & Tablets': '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M2 19h20"/>',
    'TVs & Monitors': '<rect x="2.5" y="4.5" width="19" height="13" rx="1.8"/><path d="M8 20.5h8M12 17.5v3"/>',
    Gaming: '<rect x="2.5" y="7" width="19" height="10" rx="4"/><path d="M7.5 10v4M5.5 12h4M15.5 11h.01M17.5 13h.01"/>',
    'Smart Home': '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5Z"/>',
    Kitchen: '<path d="M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-7Z"/><path d="M8 6h8M4 10h16"/>',
    'Home & Vacuums': '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 4.5v2M12 17.5v2"/>',
    'Wearables & Toys': '<rect x="7" y="6" width="10" height="12" rx="2.5"/><path d="M9 6V3.5h6V6M9 18v2.5h6V18"/>',
  };
  const body = icons[category] ?? '<circle cx="12" cy="12" r="8"/>';
  return `<svg class="cat-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function renderVerdictBadge(verdict) {
  const meta = VERDICT_META[verdict] ?? VERDICT_META.routine;
  return `<span class="verdict-badge verdict-${escapeHtml(meta.tone)}">${escapeHtml(meta.shortLabel)}</span>`;
}

export function renderHeader(state, savedCount, meta, theme = 'light') {
  const { route, filters } = state;
  const isCompare = route === 'compare' || filters.view === 'compare';
  const isSaved = route === 'saved';
  const isBoard = route === 'board' && !isCompare;
  const metaLine = meta
    ? `${escapeHtml(meta.dealCount)} deals · ${escapeHtml(meta.storeCount)} stores · Audited ${escapeHtml(meta.checkedDateLabel)}`
    : 'Black Friday 2026 deal audit';

  return `
  <div class="header-inner">
    <a class="brand" href="#/">
      <span class="brand-mark" aria-hidden="true">BF26</span>
      <span class="brand-copy">
        <span class="brand-name">PriceLedger</span>
        <span class="brand-tag">Verified Black Friday &amp; Cyber Monday Audit</span>
      </span>
    </a>
    <nav class="main-nav" aria-label="Primary views">
      <a class="nav-pill ${isBoard ? 'is-active' : ''}" href="#/" ${isBoard ? 'aria-current="page"' : ''}>All Deals</a>
      <a class="nav-pill ${isCompare ? 'is-active' : ''}" href="#/compare" ${isCompare ? 'aria-current="page"' : ''}>Compare Stores</a>
      <a class="nav-pill ${isSaved ? 'is-active' : ''}" href="#/saved" ${isSaved ? 'aria-current="page"' : ''}>Saved <span class="nav-count">${savedCount}</span></a>
    </nav>
    <div class="header-actions">
      <span class="header-meta">${metaLine}</span>
      <button type="button" id="theme-toggle" class="theme-toggle" aria-pressed="${theme === 'dark' ? 'true' : 'false'}" aria-label="Switch color theme">
        ${theme === 'dark' ? 'Light theme' : 'Dark theme'}
      </button>
    </div>
  </div>`;
}

export function renderLedgerMasthead(route, allDeals, filteredDeals, compareGroups, meta) {
  const atlCount = allDeals.filter((d) => d.verdict === 'all-time-low').length;
  const skipCount = allDeals.filter((d) => d.verdict === 'inflated').length;
  const avgDiscount = filteredDeals.length
    ? Math.round(filteredDeals.reduce((acc, d) => acc + computeDiscountPct(d), 0) / filteredDeals.length)
    : 0;
  const dateLabel = meta?.checkedDateLabel ?? 'Nov 27-28, 2026';
  const isCompare = route === 'compare';
  const heading = isCompare ? 'Cross-store price comparison' : 'Black Friday 2026 price ledger';
  const lead = isCompare
    ? `Matched models checked side by side across retailers (${dateLabel}).`
    : `Live-checked store prices and 90-day street benchmarks audited ${dateLabel}.`;

  return `
  <section class="ledger-masthead" aria-label="Catalog audit overview">
    <div class="masthead-copy">
      <h1>${heading}</h1>
      <p class="masthead-lead">${lead}</p>
    </div>
    <div class="ledger-metrics">
      <div class="metric-item">
        <span class="metric-label">Verified deals</span>
        <strong class="metric-val">${allDeals.length}</strong>
        <span class="metric-sub">${escapeHtml(dateLabel)}</span>
      </div>
      <div class="metric-item">
        <span class="metric-label">Real deals</span>
        <strong class="metric-val">${atlCount}</strong>
        <span class="metric-sub">Verified lows</span>
      </div>
      <div class="metric-item">
        <span class="metric-label">Matched SKUs</span>
        <strong class="metric-val">${compareGroups.length}</strong>
        <span class="metric-sub">Multi-store</span>
      </div>
      <div class="metric-item">
        <span class="metric-label">Weak / flagged</span>
        <strong class="metric-val">${skipCount}</strong>
        <span class="metric-sub">Avg ${avgDiscount}% off</span>
      </div>
    </div>
  </section>`;
}

export function renderFilterBar(filters, facets, shownCount, totalCount) {
  const discounts = [
    { val: 0, label: 'Any % off' },
    { val: 20, label: '20%+ off' },
    { val: 30, label: '30%+ off' },
    { val: 40, label: '40%+ off' },
    { val: 50, label: '50%+ off' },
  ];
  const verdicts = [
    { val: 'all', label: 'All verdicts' },
    { val: 'all-time-low', label: 'Real Deal (All-Time Low)' },
    { val: 'strong', label: 'Good Deal (Strong)' },
    { val: 'routine', label: 'Routine Sale' },
    { val: 'inflated', label: 'Weak / Barely Below Usual' },
  ];
  const sorts = [
    { val: 'score', label: 'Best Deal Score' },
    { val: 'audit', label: 'Audit (Real + Weak)' },
    { val: 'discount', label: 'Biggest % Off' },
    { val: 'savings', label: 'Biggest $ Saved' },
    { val: 'price-asc', label: 'Lowest Price' },
    { val: 'checked', label: 'Recently Checked' },
  ];

  const catChips = [
    `<button type="button" class="chip ${filters.category === 'all' ? 'is-active' : ''}" data-cat="all" aria-pressed="${filters.category === 'all' ? 'true' : 'false'}">All (${totalCount})</button>`,
    ...facets.categories.map(([cat, count]) => {
      const active = filters.category === cat;
      return `<button type="button" class="chip ${active ? 'is-active' : ''}" data-cat="${escapeHtml(cat)}" aria-pressed="${active ? 'true' : 'false'}">${escapeHtml(cat)} (${count})</button>`;
    }),
  ].join('');

  const storeOpts = [
    `<option value="all">All stores (${facets.stores.length})</option>`,
    ...facets.stores.map(
      ([st, count]) =>
        `<option value="${escapeHtml(st)}" ${filters.store === st ? 'selected' : ''}>${escapeHtml(st)} (${count})</option>`,
    ),
  ].join('');

  const discountOpts = discounts
    .map((d) => `<option value="${d.val}" ${filters.minDiscount === d.val ? 'selected' : ''}>${d.label}</option>`)
    .join('');

  const verdictOpts = verdicts
    .map((v) => `<option value="${v.val}" ${filters.verdict === v.val ? 'selected' : ''}>${v.label}</option>`)
    .join('');

  const sortOpts = sorts
    .map((s) => `<option value="${s.val}" ${filters.sort === s.val ? 'selected' : ''}>${s.label}</option>`)
    .join('');

  const hasActive =
    filters.q.trim() !== '' ||
    filters.category !== 'all' ||
    filters.store !== 'all' ||
    filters.minDiscount > 0 ||
    filters.verdict !== 'all';

  return `
  <section class="filter-panel" aria-label="Search and filter deals">
    <div class="filter-top-row">
      <div class="search-wrap">
        <label class="select-label" for="search-input">Search</label>
        <div class="search-field">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
          </svg>
          <input id="search-input" type="search" value="${escapeHtml(filters.q)}" placeholder="Search AirPods, LG OLED, Dyson, Target...">
        </div>
      </div>
      <div class="select-grid">
        <div class="select-wrap">
          <label class="select-label" for="filter-store">Store</label>
          <select id="filter-store">${storeOpts}</select>
        </div>
        <div class="select-wrap">
          <label class="select-label" for="filter-discount">Discount</label>
          <select id="filter-discount">${discountOpts}</select>
        </div>
        <div class="select-wrap">
          <label class="select-label" for="filter-verdict">Signal</label>
          <select id="filter-verdict">${verdictOpts}</select>
        </div>
        <div class="select-wrap">
          <label class="select-label" for="filter-sort">Sort</label>
          <select id="filter-sort">${sortOpts}</select>
        </div>
      </div>
    </div>
    <div class="category-chips" role="group" aria-label="Category filter">
      ${catChips}
    </div>
    <div class="filter-status-bar">
      <span id="results-count" class="results-count">Showing <strong>${shownCount}</strong> of ${totalCount} verified deals</span>
      <div class="status-actions">
        ${hasActive ? '<button type="button" id="reset-filters" class="btn-ghost" data-reset-filters>Reset filters</button>' : ''}
      </div>
    </div>
  </section>`;
}

export function renderEmptyResults(queryText) {
  const title = queryText ? `No deals match "${escapeHtml(queryText)}"` : 'No verified deals match active filters';
  return `
  <div class="state-box" role="status">
    <p class="state-title">${title}</p>
    <p class="state-copy">Try a broader product keyword or reset filters to view all checked deals.</p>
    <button type="button" class="btn-ghost" data-reset-filters>Reset filters</button>
  </div>`;
}

export function renderErrorState(message) {
  return `
  <section class="state-box" role="alert">
    <h1>Unable to load deal catalog</h1>
    <p class="state-copy">${escapeHtml(message || 'An unexpected error occurred while reading the local catalog.')}</p>
    <button type="button" id="retry-catalog" class="btn-store">Retry loading deals</button>
  </section>`;
}

export function renderDealCard(rawDeal, isSaved, compareCount = 0) {
  const deal = evaluateDeal(rawDeal);
  const saveUsd = formatUsd(computeSavings(deal));
  const checkedLabel = formatCheckedUtc(deal.checked);
  const promoText = deal.code ? `Code: ${deal.code}` : '';

  return `
  <article class="deal-card tone-${escapeHtml(deal.verdictMeta.tone)}" data-id="${escapeHtml(deal.id)}">
    <div class="card-top">
      <span class="store-pill">${escapeHtml(deal.store)}</span>
      <div class="card-badges">
        ${compareCount > 1 ? `<span class="compare-pill">${compareCount} stores</span>` : ''}
        ${renderVerdictBadge(deal.verdict)}
      </div>
    </div>
    <div class="card-cat-row">
      <span class="cat-tag">${categoryIconSvg(deal.category)} ${escapeHtml(deal.category)}</span>
      <button type="button" class="save-btn ${isSaved ? 'is-saved' : ''}" data-save-id="${escapeHtml(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}" aria-label="${isSaved ? `Remove ${escapeHtml(deal.title)} from saved` : `Save ${escapeHtml(deal.title)}`}">
        ${isSaved ? 'Saved' : 'Save'}
      </button>
    </div>
    <h2 class="card-title">
      <a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a>
    </h2>
    <div class="price-row">
      <span class="price-now">${formatUsd(deal.price)}</span>
      <span class="price-was">Usual <s>${formatUsd(deal.was)}</s></span>
      <span class="discount-pill">-${deal.discountPct}% · Save ${saveUsd}</span>
    </div>
    <p class="verdict-note">${escapeHtml(deal.verdictNote)}</p>
    <div class="card-meta">
      <span class="meta-line"><strong>Checked:</strong> ${escapeHtml(checkedLabel)}</span>
      <span class="meta-line"><strong>Source:</strong> ${escapeHtml(deal.source)}</span>
      ${promoText ? `<span class="meta-promo">${escapeHtml(promoText)}</span>` : ''}
    </div>
    <div class="card-actions">
      <a class="btn-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Open at ${escapeHtml(deal.store)}</a>
      <a class="btn-audit" href="#/deal/${encodeURIComponent(deal.id)}">Price audit</a>
    </div>
  </article>`;
}

export function renderCrossStoreTable(groups, filters) {
  const filteredGroups = groups.filter((g) => {
    if (filters.category !== 'all' && g.category !== filters.category) return false;
    if (filters.store !== 'all' && !g.offers.some((o) => o.store === filters.store)) return false;
    if (filters.q.trim()) {
      const q = filters.q.trim().toLowerCase();
      if (!g.productName.toLowerCase().includes(q) && !g.offers.some((o) => o.store.toLowerCase().includes(q))) {
        return false;
      }
    }
    return true;
  });

  if (filteredGroups.length === 0) {
    return `<div class="state-box"><p class="state-title">No multi-store match fits these filters</p><p class="state-copy">Show all compared products or clear active category and store filters.</p><a class="btn-ghost" href="#/compare">Show all multi-store comparisons</a></div>`;
  }

  const rows = filteredGroups
    .map((g) => {
      const bestStores = g.offers.filter((o) => o.isBest).map((o) => o.store).join(' & ');
      const offerCells = g.offers
        .map(
          (o) => `
          <div class="cmp-offer ${o.isBest ? 'is-best' : ''}">
            <div class="cmp-offer-head">
              <strong>${escapeHtml(o.store)}</strong>
              ${o.isBest ? '<span class="best-tag">BEST PRICE</span>' : `<span class="diff-tag">+${formatUsd(o.deltaFromBest)}</span>`}
            </div>
            <div class="cmp-offer-price">
              <span class="cmp-now">${formatUsd(o.price)}</span>
              <span class="cmp-was"><s>${formatUsd(o.was)}</s> (-${o.discountPct}%)</span>
            </div>
            <div class="cmp-offer-checked">Checked ${escapeHtml(formatCheckedUtc(o.checked))}</div>
            <div class="cmp-offer-links">
              <a href="#/deal/${encodeURIComponent(o.id)}">Audit</a>
              <a href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Visit ${escapeHtml(o.store)}</a>
            </div>
          </div>`,
        )
        .join('');

      return `
      <div class="cmp-row">
        <div class="cmp-product">
          <span class="cat-tag">${categoryIconSvg(g.category)} ${escapeHtml(g.category)} · ${g.offers.length} stores</span>
          <h3><a href="#/deal/${encodeURIComponent(g.bestDealId)}">${escapeHtml(g.productName)}</a></h3>
          <div class="cmp-best-callout">Best at ${escapeHtml(bestStores)}${g.spread > 0 ? ` · Save ${formatUsd(g.spread)}` : ' · Price-matched'}</div>
          <p class="cmp-spread">Lowest: <strong>${formatUsd(g.lowestPrice)}</strong> vs high ${formatUsd(g.highestPrice)}</p>
        </div>
        <div class="cmp-offers">${offerCells}</div>
      </div>`;
    })
    .join('');

  return `
  <section class="compare-board" aria-label="Cross-store price comparison">
    <div class="section-head">
      <div>
        <h2>Matched models across stores (${filteredGroups.length})</h2>
        <p>Same SKU checked side by side across retailers, ranked by savings spread.</p>
      </div>
    </div>
    <div class="cmp-list">${rows}</div>
  </section>`;
}

export function renderPriceGauge(deal) {
  const high = Math.max(deal.was, deal.typicalPrice || deal.was, deal.price);
  const low = Math.min(deal.price, deal.typicalPrice || deal.price);
  const span = Math.max(1, high - low * 0.85);
  const pos = (v) => Math.max(2, Math.min(98, Math.round(((v - low * 0.85) / span) * 100)));

  return `
  <div class="price-gauge">
    <div class="gauge-labels">
      <span>Sale now: <strong>${formatUsd(deal.price)}</strong></span>
      <span>Typical 90d street: <strong>${formatUsd(deal.typicalPrice)}</strong></span>
      <span>Listed was/MSRP: <strong>${formatUsd(deal.was)}</strong></span>
    </div>
    <div class="gauge-track" aria-hidden="true">
      <div class="gauge-fill" style="left:${pos(deal.price)}%;width:${Math.max(4, pos(deal.typicalPrice) - pos(deal.price))}%"></div>
      <span class="gauge-pin pin-now" style="left:${pos(deal.price)}%"></span>
      <span class="gauge-pin pin-typ" style="left:${pos(deal.typicalPrice)}%"></span>
      <span class="gauge-pin pin-was" style="left:${pos(deal.was)}%"></span>
    </div>
  </div>`;
}

export function renderDealDetail(rawDeal, isSaved, group) {
  const deal = evaluateDeal(rawDeal);
  const saveUsd = formatUsd(deal.savings);

  const peerSection =
    group && group.offers.length > 1
      ? `
      <section class="detail-panel">
        <h2>Cross-store price check (${group.offers.length} retailers)</h2>
        <div class="detail-peers">
          ${group.offers
            .map(
              (o) => `
            <div class="peer-row ${o.id === deal.id ? 'is-current' : ''} ${o.isBest ? 'is-best' : ''}">
              <div>
                <strong>${escapeHtml(o.store)}</strong>
                ${o.isBest ? '<span class="best-tag">LOWEST</span>' : ''}
                ${o.id === deal.id ? '<span class="current-tag">VIEWING</span>' : ''}
                <div class="peer-sub">${escapeHtml(o.condition)} · Checked ${escapeHtml(formatCheckedUtc(o.checked))}</div>
              </div>
              <div class="peer-price">
                <strong>${formatUsd(o.price)}</strong>
                <span><s>${formatUsd(o.was)}</s> (-${o.discountPct}%)</span>
              </div>
              <div class="peer-actions">
                <a class="btn-audit" href="#/deal/${encodeURIComponent(o.id)}">Inspect</a>
                <a class="btn-store" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Open</a>
              </div>
            </div>`,
            )
            .join('')}
        </div>
      </section>`
      : '';

  return `
  <div class="detail-wrap">
    <div class="detail-crumb">
      <a class="btn-ghost" href="#/">Back to all deals</a>
      <button type="button" class="save-btn ${isSaved ? 'is-saved' : ''}" data-save-id="${escapeHtml(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}">
        ${isSaved ? 'Saved in watchlist' : 'Save to watchlist'}
      </button>
    </div>

    <section class="detail-hero tone-${escapeHtml(deal.verdictMeta.tone)}">
      <div class="detail-badges">
        <span class="store-pill">${escapeHtml(deal.store)}</span>
        <span class="cat-tag">${categoryIconSvg(deal.category)} ${escapeHtml(deal.category)}</span>
        ${renderVerdictBadge(deal.verdict)}
      </div>
      <h1>${escapeHtml(deal.title)}</h1>
      <div class="detail-price-box">
        <div class="detail-price-main">
          <span class="detail-now">${formatUsd(deal.price)}</span>
          <span class="detail-was">Usual/MSRP <s>${formatUsd(deal.was)}</s></span>
          <span class="discount-pill">-${deal.discountPct}% · Save ${saveUsd}</span>
        </div>
        <a class="btn-store btn-store-lg" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop at ${escapeHtml(deal.store)}</a>
      </div>
      ${renderPriceGauge(deal)}
      <div class="verdict-callout tone-${escapeHtml(deal.verdictMeta.tone)}">
        <strong>Deal reality audit: ${escapeHtml(deal.verdictMeta.label)}</strong>
        <p>${escapeHtml(deal.verdictNote)}</p>
      </div>
    </section>

    <div class="detail-grid">
      <section class="detail-panel">
        <h2>Verification provenance</h2>
        <dl class="audit-dl">
          <dt>Retailer</dt><dd>${escapeHtml(deal.store)}</dd>
          <dt>Checked at</dt><dd>${escapeHtml(formatCheckedUtc(deal.checked))}</dd>
          <dt>Verified source</dt><dd>${escapeHtml(deal.source)}</dd>
          <dt>Promo / terms</dt><dd>${escapeHtml(deal.code ? `Code ${deal.code} · ${deal.condition}` : deal.condition)}</dd>
          <dt>Typical 90d street</dt><dd>${formatUsd(deal.typicalPrice)} (${deal.streetGapPct >= 0 ? `${deal.streetGapPct}% cheaper today` : `${Math.abs(deal.streetGapPct)}% above street low`})</dd>
          <dt>Product link</dt><dd class="url-cell"><a href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(deal.url)}</a></dd>
        </dl>
      </section>
      ${peerSection}
    </div>
  </div>`;
}

export function renderSavedView(savedDeals, compareCountMap) {
  if (savedDeals.length === 0) {
    return `
    <section class="state-box">
      <h1>Saved watchlist is empty</h1>
      <p class="state-copy">Save any deal from the ledger to track it locally across sessions. Stored in this browser only.</p>
      <a class="btn-store" href="#/">Browse verified deals</a>
    </section>`;
  }
  return `
  <section>
    <div class="section-head">
      <div>
        <h1>Saved watchlist (${savedDeals.length} ${savedDeals.length === 1 ? 'deal' : 'deals'})</h1>
        <p>Stored locally in your browser. Open any listing to review price history or visit the retailer.</p>
      </div>
      <a class="btn-ghost" href="#/">Back to full board</a>
    </div>
    <div class="deals-grid">
      ${savedDeals.map((d) => renderDealCard(d, true, compareCountMap.get(d.compareGroup) ?? 0)).join('')}
    </div>
  </section>`;
}

export function renderFooter(meta) {
  return `
  <div class="footer-inner">
    <span><strong>PriceLedger</strong> · Independent Black Friday &amp; Cyber Monday 2026 deal audit. Zero runtime network calls; outbound store links only.</span>
    <span>${escapeHtml(meta ? meta.methodology : 'Local static snapshot.')}</span>
  </div>`;
}
