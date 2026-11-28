// Lazy-loaded cross-store comparison view.

import { formatUsd } from '../lib/verdict.js';
import { esc } from './board.js';

export function renderCrossStoreSection(groups, filters) {
  const query = filters.q.trim().toLowerCase();
  const minDisc = Number(filters.minDiscount) || 0;

  const matched = groups.filter((g) => {
    if (filters.category !== 'all' && g.category !== filters.category) return false;
    if (filters.store !== 'all' && !g.offers.some((o) => o.store === filters.store)) return false;
    if (filters.verdict !== 'all' && !g.offers.some((o) => o.verdict === filters.verdict)) return false;
    if (minDisc > 0 && !g.offers.some((o) => o.discountPct >= minDisc)) return false;
    if (query) {
      const hay = `${g.productName} ${g.category} ${g.offers.map((o) => o.store).join(' ')}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  if (!matched.length) {
    return `
      <section class="compare-panel" aria-label="Cross-store comparisons">
        <div class="state-box">
          <p class="state-title">No matched multi-store models under this filter</p>
          <p class="state-copy">Clear the active search or store filter to view all ${groups.length} cross-store comparisons.</p>
          <button type="button" class="btn-store" data-reset-filters>Reset filters</button>
        </div>
      </section>`;
  }

  const cards = matched
    .map((group) => {
      const spreadNote =
        group.spread > 0
          ? `Best: <strong>${formatUsd(group.lowestPrice)}</strong> at ${esc(group.bestStore)} · Saves ${formatUsd(group.spread)} vs highest`
          : `Lowest: <strong>${formatUsd(group.lowestPrice)}</strong> at ${esc(group.bestStore)} · Price-matched`;

      const offersHtml = group.offers
        .map(
          (o) => `
          <div class="cmp-offer ${o.isBest ? 'is-best' : ''}">
            <div class="cmp-offer-top">
              <strong>${esc(o.store)}</strong>
              ${o.isBest ? '<span class="best-tag">BEST</span>' : `<span class="delta-tag">+${formatUsd(o.deltaFromBest)}</span>`}
            </div>
            <div class="cmp-offer-price">
              <strong>${formatUsd(o.price)}</strong>
              <s>${formatUsd(o.was)}</s>
              <span>-${o.discountPct}%</span>
            </div>
            <div class="cmp-offer-links">
              <a href="#/deal/${encodeURIComponent(o.id)}">Audit</a>
              <a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">Open</a>
            </div>
          </div>`,
        )
        .join('');

      return `
        <article class="cmp-card">
          <div class="cmp-head">
            <span class="cmp-cat">${esc(group.category)}</span>
            <h3>${esc(group.productName)}</h3>
            <p class="cmp-sub">${spreadNote}</p>
          </div>
          <div class="cmp-offers">${offersHtml}</div>
        </article>`;
    })
    .join('');

  return `
    <section class="compare-panel" aria-label="Side-by-side store comparisons">
      <div class="compare-head">
        <h2>Matched models (${matched.length})</h2>
        <span>Identical SKUs verified across retailers</span>
      </div>
      <div class="compare-grid">${cards}</div>
    </section>`;
}
