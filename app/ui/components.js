// UI rendering components for PriceLedger. Every string is HTML-escaped before insertion.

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

export function renderHeader(state, savedCount, meta) {
  const { route, filters } = state;
  const isCompare = route === 'compare' || filters.view === 'compare';
  const isSaved = route === 'saved';
  const isBoard = route === 'board' && !isCompare;

  return `
  <div class="header-inner">
    <a class="brand" href="#/">
      <span class="brand-mark" aria-hidden="true">BF26</span>
      <span class="brand-copy">
        <strong class="brand-name">PriceLedger</strong>
        <span class="brand-tag">Verified Black Friday &amp; Cyber Monday Audit</span>
      </span>
    </a>
    <nav class="main-nav" aria-label="Primary views">
      <a class="nav-pill ${isBoard ? 'is-active' : ''}" href="#/">All Deals</a>
      <a class="nav-pill ${isCompare ? 'is-active' : ''}" href="#/compare">Compare Stores</a>
      <a class="nav-pill ${isSaved ? 'is-active' : ''}" href="#/saved">Saved <span class="nav-count">${savedCount}</span></a>
    </nav>
    <div class="header-meta">
      <span class="live-dot" aria-hidden="true"></span>
      <span>${escapeHtml(meta.dealCount)} checked · ${escapeHtml(meta.storeCount)} stores · ${escapeHtml(meta.checkedDateLabel)}</span>
    </div>
  </div>`;
}

export function renderSummaryRibbon(allDeals, filteredDeals, compareGroups) {
  const atlCount = allDeals.filter((d) => d.verdict === 'all-time-low').length;
  const skipCount = allDeals.filter((d) => d.verdict === 'inflated').length;
  const avgDiscount = filteredDeals.length
    ? Math.round(filteredDeals.reduce((acc, d) => acc + computeDiscountPct(d), 0) / filteredDeals.length)
    : 0;

  return `
  <section class="summary-ribbon" aria-label="Catalog audit overview">
    <div class="stat-tile">
      <span class="stat-kicker">Verified Live Deals</span>
      <strong class="stat-val">${allDeals.length}</strong>
      <span class="stat-sub">Checked Nov 27, 2026</span>
    </div>
    <div class="stat-tile stat-accent">
      <span class="stat-kicker">All-Time Lows</span>
      <strong class="stat-val">${atlCount}</strong>
      <span class="stat-sub">Beat prior 2026 prices</span>
    </div>
    <div class="stat-tile">
      <span class="stat-kicker">Multi-Store Matches</span>
      <strong class="stat-val">${compareGroups.length}</strong>
      <span class="stat-sub">Same SKU compared</span>
    </div>
    <div class="stat-tile stat-warn">
      <span class="stat-kicker">Inflated / Skip Flags</span>
      <strong class="stat-val">${skipCount}</strong>
      <span class="stat-sub">Avg ${avgDiscount}% off shown</span>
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
    { val: 'all-time-low', label: 'All-Time Low' },
    { val: 'strong', label: 'Strong Deal' },
    { val: 'routine', label: 'Routine Sale' },
    { val: 'inflated', label: 'Inflated / Skip' },
  ];
  const sorts = [
    { val: 'score', label: 'Best Deal Score' },
    { val: 'discount', label: 'Biggest % Off' },
    { val: 'savings', label: 'Biggest $ Saved' },
    { val: 'price-asc', label: 'Lowest Price' },
    { val: 'checked', label: 'Recently Checked' },
  ];

  const catChips = [
    `<button type="button" class="chip ${filters.category === 'all' ? 'is-active' : ''}" data-cat="all">All (${totalCount})</button>`,
    ...facets.categories.map(
      ([cat, count]) =>
        `<button type="button" class="chip ${filters.category === cat ? 'is-active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)} (${count})</button>`,
    ),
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
      <label class="search-field">
        <span class="sr-only">Search deals</span>
        <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>
        </svg>
        <input id="search-input" type="search" value="${escapeHtml(filters.q)}" placeholder="Search AirPods, LG OLED, Dyson, Target, coupon...">
      </label>
      <div class="select-grid">
        <label class="select-wrap">
          <span class="select-label">Store</span>
          <select id="filter-store">${storeOpts}</select>
        </label>
        <label class="select-wrap">
          <span class="select-label">Discount</span>
          <select id="filter-discount">${discountOpts}</select>
        </label>
        <label class="select-wrap">
          <span class="select-label">Signal</span>
          <select id="filter-verdict">${verdictOpts}</select>
        </label>
        <label class="select-wrap">
          <span class="select-label">Sort</span>
          <select id="filter-sort">${sortOpts}</select>
        </label>
      </div>
    </div>
    <div class="category-chips" role="group" aria-label="Category filter">
      ${catChips}
    </div>
    <div class="filter-status-bar">
      <span id="results-count" class="results-count">Showing <strong>${shownCount}</strong> of ${totalCount} verified deals</span>
      <div class="status-actions">
        ${hasActive ? '<button type="button" id="reset-filters" class="btn-ghost">Reset filters</button>' : ''}
      </div>
    </div>
  </section>`;
}

export function renderDealCard(rawDeal, isSaved, compareCount = 0) {
  const deal = evaluateDeal(rawDeal);
  const saveUsd = formatUsd(computeSavings(deal));
  const checkedLabel = formatCheckedUtc(deal.checked);
  const promoText = deal.code ? `Code: ${deal.code}` : deal.condition;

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
      <button type="button" class="save-btn ${isSaved ? 'is-saved' : ''}" data-save-id="${escapeHtml(deal.id)}" aria-label="${isSaved ? 'Remove from saved' : 'Save deal'}">
        ${isSaved ? '★ Saved' : '☆ Save'}
      </button>
    </div>
    <h2 class="card-title">
      <a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a>
    </h2>
    <div class="price-row">
      <span class="price-now">${formatUsd(deal.price)}</span>
      <span class="price-was"><s>${formatUsd(deal.was)}</s></span>
      <span class="discount-pill">-${deal.discountPct}% · Save ${saveUsd}</span>
    </div>
    <p class="verdict-note">${escapeHtml(deal.verdictNote)}</p>
    <div class="card-meta">
      <span class="meta-line"><strong>Checked:</strong> ${escapeHtml(checkedLabel)}</span>
      <span class="meta-line"><strong>Source:</strong> ${escapeHtml(deal.source)}</span>
      ${promoText ? `<span class="meta-promo">${escapeHtml(promoText)}</span>` : ''}
    </div>
    <div class="card-actions">
      <a class="btn-store" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Open at ${escapeHtml(deal.store)} ↗</a>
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
    return `<div class="empty-box">No cross-store product matches the current filters. <a href="#/compare">Show all multi-store comparisons</a>.</div>`;
  }

  const rows = filteredGroups
    .map((g) => {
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
            <div class="cmp-offer-links">
              <a href="#/deal/${encodeURIComponent(o.id)}">Audit</a>
              <a href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Visit ${escapeHtml(o.store)} ↗</a>
            </div>
          </div>`,
        )
        .join('');

      return `
      <div class="cmp-row">
        <div class="cmp-product">
          <span class="cat-tag">${categoryIconSvg(g.category)} ${escapeHtml(g.category)}</span>
          <h3><a href="#/deal/${encodeURIComponent(g.bestDealId)}">${escapeHtml(g.productName)}</a></h3>
          <p class="cmp-spread">Lowest: <strong>${formatUsd(g.lowestPrice)}</strong> at ${escapeHtml(g.bestStore)} ${g.spread > 0 ? `· Saves ${formatUsd(g.spread)} vs highest retailer` : '· Price-matched across stores'}</p>
        </div>
        <div class="cmp-offers">${offerCells}</div>
      </div>`;
    })
    .join('');

  return `
  <section class="compare-board" aria-label="Cross-store price comparison">
    <div class="section-head">
      <div>
        <h2>Cross-Store Price Comparison (${filteredGroups.length} Matched Products)</h2>
        <p>Same model checked side-by-side across retailers on Nov 27, 2026 so you never overpay.</p>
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
        <h2>Cross-Store Price Check (${group.offers.length} Retailers)</h2>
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
                <a class="btn-store" href="${escapeHtml(o.url)}" target="_blank" rel="noopener noreferrer">Open ↗</a>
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
      <a class="btn-ghost" href="#/">← Back to all deals</a>
      <button type="button" class="save-btn ${isSaved ? 'is-saved' : ''}" data-save-id="${escapeHtml(deal.id)}">
        ${isSaved ? '★ Saved in Watchlist' : '☆ Save to Watchlist'}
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
        <a class="btn-store btn-store-lg" href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">Shop at ${escapeHtml(deal.store)} ↗</a>
      </div>
      ${renderPriceGauge(deal)}
      <div class="verdict-callout tone-${escapeHtml(deal.verdictMeta.tone)}">
        <strong>Deal Reality Audit: ${escapeHtml(deal.verdictMeta.label)}</strong>
        <p>${escapeHtml(deal.verdictNote)}</p>
      </div>
    </section>

    <div class="detail-grid">
      <section class="detail-panel">
        <h2>Verification Provenance</h2>
        <dl class="audit-dl">
          <dt>Retailer</dt><dd>${escapeHtml(deal.store)}</dd>
          <dt>Checked At</dt><dd>${escapeHtml(formatCheckedUtc(deal.checked))}</dd>
          <dt>Verified Source</dt><dd>${escapeHtml(deal.source)}</dd>
          <dt>Promo / Terms</dt><dd>${escapeHtml(deal.code ? `Code ${deal.code} · ${deal.condition}` : deal.condition)}</dd>
          <dt>Typical 90d Street</dt><dd>${formatUsd(deal.typicalPrice)} (${deal.streetGapPct >= 0 ? `${deal.streetGapPct}% cheaper today` : `${Math.abs(deal.streetGapPct)}% above street low`})</dd>
          <dt>Product Link</dt><dd class="url-cell"><a href="${escapeHtml(deal.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(deal.url)}</a></dd>
        </dl>
      </section>
      ${peerSection}
    </div>
  </div>`;
}

export function renderSavedView(savedDeals, compareCountMap) {
  if (savedDeals.length === 0) {
    return `
    <section class="empty-box">
      <h2>Your Saved Watchlist is Empty</h2>
      <p>Star any verified Black Friday deal on the board to track it locally across sessions (stored in browser storage, zero tracking).</p>
      <a class="btn-store" href="#/">Browse Verified Deals</a>
    </section>`;
  }
  return `
  <section>
    <div class="section-head">
      <div>
        <h2>Saved Watchlist (${savedDeals.length} Deals)</h2>
        <p>Stored locally in your browser. Click any card to inspect price history or open the store link.</p>
      </div>
      <a class="btn-ghost" href="#/">← Back to full board</a>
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
    <span>${escapeHtml(meta.methodology)}</span>
  </div>`;
}
