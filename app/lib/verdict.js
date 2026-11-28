// Pure pricing, discount verification, and cross-store comparison utilities.

export const VERDICT_META = {
  'all-time-low': {
    label: 'REAL DEAL · ALL-TIME LOW',
    shortLabel: 'REAL DEAL',
    rank: 4,
    tone: 'low',
    summary: 'Verified lowest price tracked',
  },
  strong: {
    label: 'GOOD · STRONG DEAL',
    shortLabel: 'GOOD DEAL',
    rank: 3,
    tone: 'strong',
    summary: 'Clear discount vs typical street price',
  },
  routine: {
    label: 'ROUTINE SALE',
    shortLabel: 'ROUTINE',
    rank: 2,
    tone: 'routine',
    summary: 'Matches frequent recurring sale price',
  },
  inflated: {
    label: 'WEAK: BARELY BELOW USUAL',
    shortLabel: 'WEAK: BARELY BELOW USUAL',
    rank: 1,
    tone: 'inflated',
    summary: 'Padded MSRP or barely below usual street price',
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
  const streetPct = Math.max(-10, computeStreetGapPct(deal));
  const base = meta.rank * 100;
  return Math.round(base + streetPct * 1.4 + pct * 0.6);
}

export function evaluateDeal(deal) {
  const savings = computeSavings(deal);
  const discountPct = computeDiscountPct(deal);
  const streetGapPct = computeStreetGapPct(deal);
  const meta = VERDICT_META[deal.verdict] ?? VERDICT_META.routine;
  const score = computeDealScore(deal);
  return {
    ...deal,
    savings,
    discountPct,
    streetGapPct,
    verdictMeta: meta,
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
  groups.sort((a, b) => (b.offers.length * 18 + b.spread) - (a.offers.length * 18 + a.spread) || b.spread - a.spread);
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
