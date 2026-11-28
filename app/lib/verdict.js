// Pure pricing, discount verification, and cross-store comparison utilities.

export const VERDICT_META = {
  'all-time-low': {
    label: 'ALL-TIME LOW',
    shortLabel: 'ALL-TIME LOW',
    rank: 4,
    tone: 'low',
    summary: 'Matches verified lowest price tracked',
  },
  strong: {
    label: 'STRONG DEAL',
    shortLabel: 'STRONG DEAL',
    rank: 3,
    tone: 'strong',
    summary: 'Verified cut below 90d street average',
  },
  routine: {
    label: 'ROUTINE SALE',
    shortLabel: 'ROUTINE',
    rank: 2,
    tone: 'routine',
    summary: 'Matches frequent recurring sale price',
  },
  inflated: {
    label: 'INFLATED / SKIP',
    shortLabel: 'INFLATED',
    rank: 1,
    tone: 'inflated',
    summary: 'Padded MSRP or weak cut vs 90d street price',
  },
};

export function computeSavings(deal) {
  return Math.max(0, Number((deal.was - deal.price).toFixed(2)));
}

export function computeDiscountPct(deal) {
  if (!deal.was || deal.was <= 0) return 0;
  return Math.round(((deal.was - deal.price) / deal.was) * 100);
}

export function computeStreetGapPct(deal) {
  const typical = deal.typicalPrice > 0 ? deal.typicalPrice : deal.was;
  if (!typical) return 0;
  return Math.round(((typical - deal.price) / typical) * 100);
}

export function computeDealScore(deal) {
  const meta = VERDICT_META[deal.verdict] ?? VERDICT_META.routine;
  const pct = computeDiscountPct(deal);
  const savings = computeSavings(deal);
  const streetPct = Math.max(-10, computeStreetGapPct(deal));
  const multiStoreBonus = deal.compareGroup ? 16 : 0;
  const codeBonus = deal.code ? 10 : 0;
  const savingsBoost = Math.min(24, Math.round(Math.sqrt(savings) * 1.1));
  return Math.round(
    meta.rank * 100 + streetPct * 1.15 + pct * 0.45 + savingsBoost + multiStoreBonus + codeBonus,
  );
}

export function evaluateDeal(deal) {
  const savings = computeSavings(deal);
  const discountPct = computeDiscountPct(deal);
  const streetGapPct = computeStreetGapPct(deal);
  const verdictMeta = VERDICT_META[deal.verdict] ?? VERDICT_META.routine;
  const score = computeDealScore(deal);
  return {
    ...deal,
    savings,
    discountPct,
    streetGapPct,
    verdictMeta,
    score,
  };
}

export function buildCrossStoreGroups(deals) {
  const map = new Map();
  for (const raw of deals) {
    if (!raw.compareGroup) continue;
    const item = evaluateDeal(raw);
    const list = map.get(item.compareGroup) ?? [];
    list.push(item);
    map.set(item.compareGroup, list);
  }
  const groups = [];
  for (const [groupId, offers] of map.entries()) {
    if (offers.length < 2) continue;
    offers.sort((a, b) => a.price - b.price || b.discountPct - a.discountPct);
    const lowest = offers[0].price;
    const highest = offers[offers.length - 1].price;
    groups.push({
      groupId,
      productName: offers[0].compareTitle ?? offers[0].title,
      category: offers[0].category,
      bestDealId: offers[0].id,
      bestStore: offers[0].store,
      lowestPrice: lowest,
      highestPrice: highest,
      spread: Number((highest - lowest).toFixed(2)),
      offers: offers.map((o, idx) => ({
        ...o,
        isBest: o.price === lowest,
        deltaFromBest: Number((o.price - lowest).toFixed(2)),
        rank: idx + 1,
      })),
    });
  }
  groups.sort((a, b) => b.spread - a.spread || b.offers.length - a.offers.length);
  return groups;
}

export function formatUsd(amount) {
  const n = Number(amount);
  const hasCents = Math.round(n * 100) % 100 !== 0;
  return n.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: hasCents ? 2 : 0,
  });
}

export function formatCheckedUtc(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return (
    d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'UTC',
    }) + ' UTC'
  );
}
