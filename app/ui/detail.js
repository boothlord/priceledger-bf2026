// Lazy-loaded deal detail audit and saved watchlist views.

import { evaluateDeal, formatCheckedUtc, formatUsd } from '../lib/verdict.js';
import { esc, renderDealCard } from './board.js';

export function renderDealDetail(rawDeal, isSaved, compareGroup) {
  const deal = evaluateDeal(rawDeal);
  const { verdictMeta } = deal;
  const pctRange = Math.max(1, deal.was - deal.price);
  const typicalPos = Math.min(92, Math.max(10, Math.round(((deal.typicalPrice - deal.price) / pctRange) * 100)));

  const crossRows =
    compareGroup && compareGroup.offers.length > 1
      ? `
        <section class="detail-box" aria-label="Cross-store price check">
          <h2>Cross-store check (${compareGroup.offers.length} retailers)</h2>
          <div class="detail-offers">
            ${compareGroup.offers
              .map(
                (o) => `
              <div class="detail-offer-row ${o.isBest ? 'is-best' : ''}">
                <div>
                  <strong>${esc(o.store)}</strong>
                  ${o.isBest ? '<span class="best-tag">LOWEST</span>' : ''}
                  ${o.id === deal.id ? '<span class="viewing-tag">VIEWING</span>' : ''}
                  <div class="row-sub">${esc(o.condition || 'Standard shipping')} · ${formatCheckedUtc(o.checked)}</div>
                </div>
                <div class="row-price">
                  <strong>${formatUsd(o.price)}</strong>
                  <span><s>${formatUsd(o.was)}</s> (-${o.discountPct}%)</span>
                </div>
                <div class="row-actions">
                  <a class="btn-audit btn-xs" href="#/deal/${encodeURIComponent(o.id)}">Inspect</a>
                  <a class="btn-store btn-xs" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">Open</a>
                </div>
              </div>`,
              )
              .join('')}
          </div>
        </section>`
      : '';

  return `
    <div class="detail-page">
      <div class="detail-topbar">
        <a class="btn-audit" href="#/">Back to all deals</a>
        <button type="button" class="save-btn ${isSaved ? 'saved' : ''}" data-save-id="${esc(deal.id)}" aria-pressed="${isSaved ? 'true' : 'false'}">${isSaved ? 'Saved to watchlist' : 'Save to watchlist'}</button>
      </div>
      <article class="detail-hero ${deal.verdict === 'inflated' ? 'is-inflated' : ''}">
        <div class="detail-badges">
          <span class="store-badge">${esc(deal.store)}</span>
          <span class="cat-label">${esc(deal.category)}</span>
          <span class="verdict-pill tone-${verdictMeta.tone}">${verdictMeta.label}</span>
        </div>
        <h1>${esc(deal.title)}</h1>
        <div class="detail-price-bar">
          <div>
            <strong class="detail-price-now">${formatUsd(deal.price)}</strong>
            <s class="detail-price-was">MSRP ${formatUsd(deal.was)}</s>
            <span class="discount-badge">-${deal.discountPct}% · Save ${formatUsd(deal.savings)}</span>
          </div>
          <a class="btn-store" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">Shop at ${esc(deal.store)}</a>
        </div>
        <div class="track-wrap" aria-label="Price vs 90-day street benchmark">
          <div class="track-labels">
            <span>Sale now: <strong>${formatUsd(deal.price)}</strong></span>
            <span>90d street avg: <strong>${formatUsd(deal.typicalPrice)}</strong></span>
            <span>Listed was: <strong>${formatUsd(deal.was)}</strong></span>
          </div>
          <div class="track-bar">
            <div class="track-fill" style="width:${typicalPos}%"></div>
            <span class="dot dot-now" title="Sale price"></span>
            <span class="dot dot-street" style="left:${typicalPos}%" title="90d street price"></span>
            <span class="dot dot-msrp" title="Listed MSRP"></span>
          </div>
        </div>
        <div class="detail-verdict tone-${verdictMeta.tone}">
          <strong>Audit verdict: ${verdictMeta.label}</strong>
          <p>${esc(deal.verdictNote)}</p>
        </div>
      </article>
      <div class="detail-cols">
        <section class="detail-box" aria-label="Verification provenance">
          <h2>Verification provenance</h2>
          <dl class="prov-list">
            <div><dt>Retailer</dt><dd>${esc(deal.store)}</dd></div>
            <div><dt>Checked UTC</dt><dd>${formatCheckedUtc(deal.checked)}</dd></div>
            <div><dt>Source</dt><dd>${esc(deal.source)}</dd></div>
            <div><dt>Terms / Code</dt><dd>${deal.code ? `Code ${esc(deal.code)} · ` : ''}${esc(deal.condition || 'None')}</dd></div>
            <div><dt>90d Street Gap</dt><dd>${formatUsd(deal.typicalPrice)} (${deal.streetGapPct >= 0 ? `${deal.streetGapPct}% cheaper today` : `${Math.abs(deal.streetGapPct)}% above low`})</dd></div>
            <div><dt>Direct Link</dt><dd><a class="ext-link" href="${esc(deal.url)}" target="_blank" rel="noopener noreferrer">${esc(deal.url)}</a></dd></div>
          </dl>
        </section>
        ${crossRows}
      </div>
    </div>`;
}

export function renderSavedView(savedDeals, compareCountMap) {
  if (!savedDeals.length) {
    return `
      <section class="summary-band">
        <div class="summary-main">
          <h1>Saved watchlist</h1>
          <p>Shortlist verified Black Friday deals locally in your browser.</p>
        </div>
      </section>
      <section class="state-box">
        <p class="state-title">No deals saved yet</p>
        <p class="state-copy">Use Save on any deal card to track price audits here.</p>
        <a class="btn-store" href="#/">Browse all verified deals</a>
      </section>`;
  }

  return `
    <section class="summary-band">
      <div class="summary-main">
        <h1>Saved watchlist (${savedDeals.length})</h1>
        <p>Stored locally in browser storage with live street-price audits.</p>
      </div>
    </section>
    <section aria-label="Saved deals">
      <div class="deals-grid">${savedDeals.map((d) => renderDealCard(d, true, compareCountMap.get(d.compareGroup) ?? 0)).join('')}</div>
    </section>`;
}
