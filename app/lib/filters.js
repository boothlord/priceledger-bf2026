// URL hash state parsing, multi-facet filtering, sorting, and facet counting.

import { computeDealScore, computeDiscountPct, computeSavings } from './verdict.js';

export const DEFAULT_FILTERS = {
  q: '',
  category: 'all',
  store: 'all',
  minDiscount: 0,
  verdict: 'all',
  sort: 'score',
  view: 'all',
};

export function parseRouteState(hash) {
  const raw = (hash || '#/').replace(/^#/, '');
  const [pathPart, queryPart = ''] = raw.split('?');
  const path = pathPart || '/';
  const params = new URLSearchParams(queryPart);

  const dealMatch = path.match(/^\/deal\/([^/]+)$/);
  if (dealMatch) {
    return {
      route: 'detail',
      dealId: decodeURIComponent(dealMatch[1]),
      filters: { ...DEFAULT_FILTERS },
    };
  }
  if (path === '/saved') {
    return { route: 'saved', dealId: null, filters: { ...DEFAULT_FILTERS } };
  }
  const route = path === '/compare' ? 'compare' : 'board';
  const viewParam = params.get('view');
  return {
    route,
    dealId: null,
    filters: {
      q: params.get('q') ?? '',
      category: params.get('category') ?? 'all',
      store: params.get('store') ?? 'all',
      minDiscount: Number(params.get('minDiscount') ?? 0) || 0,
      verdict: params.get('verdict') ?? 'all',
      sort: params.get('sort') ?? 'score',
      view: viewParam ?? (route === 'compare' ? 'compare' : 'all'),
    },
  };
}

export function serializeFilterHash(route, filters) {
  const base = route === 'compare' ? '#/compare' : '#/';
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set('q', filters.q.trim());
  if (filters.category !== 'all') params.set('category', filters.category);
  if (filters.store !== 'all') params.set('store', filters.store);
  if (filters.minDiscount > 0) params.set('minDiscount', String(filters.minDiscount));
  if (filters.verdict !== 'all') params.set('verdict', filters.verdict);
  if (filters.sort !== 'score') params.set('sort', filters.sort);
  if (filters.view && filters.view !== 'all') params.set('view', filters.view);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

export function filterDeals(deals, filters) {
  const query = filters.q.trim().toLowerCase();
  const minDisc = Number(filters.minDiscount) || 0;

  return deals.filter((deal) => {
    if (filters.category !== 'all' && deal.category !== filters.category) return false;
    if (filters.store !== 'all' && deal.store !== filters.store) return false;
    if (filters.verdict !== 'all' && deal.verdict !== filters.verdict) return false;
    if (minDisc > 0 && computeDiscountPct(deal) < minDisc) return false;
    if (query) {
      const hay = `${deal.title} ${deal.store} ${deal.category} ${deal.verdictNote} ${deal.condition ?? ''} ${deal.code ?? ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function sortDeals(deals, sortKey) {
  const copy = [...deals];
  if (sortKey === 'audit') {
    const atl = copy
      .filter((d) => d.verdict === 'all-time-low')
      .sort((a, b) => computeDealScore(b) - computeDealScore(a));
    const strong = copy
      .filter((d) => d.verdict === 'strong')
      .sort((a, b) => computeDealScore(b) - computeDealScore(a));
    const weak = copy
      .filter((d) => d.verdict === 'inflated' || d.verdict === 'routine')
      .sort((a, b) => {
        const rankA = a.verdict === 'inflated' ? 0 : 1;
        const rankB = b.verdict === 'inflated' ? 0 : 1;
        return rankA - rankB || computeDiscountPct(a) - computeDiscountPct(b);
      });
    const out = [];
    const seen = new Set();
    const push = (item) => {
      if (item && !seen.has(item.id)) {
        seen.add(item.id);
        out.push(item);
      }
    };
    push(atl[0]);
    push(strong[0]);
    push(weak[0]);
    push(weak[1]);
    push(atl[1]);
    push(strong[1]);
    for (const d of copy) push(d);
    return out;
  }
  copy.sort((a, b) => {
    if (sortKey === 'discount') {
      return computeDiscountPct(b) - computeDiscountPct(a) || computeSavings(b) - computeSavings(a);
    }
    if (sortKey === 'savings') {
      return computeSavings(b) - computeSavings(a) || computeDiscountPct(b) - computeDiscountPct(a);
    }
    if (sortKey === 'price-asc') {
      return a.price - b.price || computeDiscountPct(b) - computeDiscountPct(a);
    }
    if (sortKey === 'checked') {
      return Date.parse(b.checked) - Date.parse(a.checked) || computeDealScore(b) - computeDealScore(a);
    }
    return computeDealScore(b) - computeDealScore(a) || computeDiscountPct(b) - computeDiscountPct(a);
  });
  return copy;
}

export function buildFacetCounts(deals) {
  const categories = new Map();
  const stores = new Map();
  const verdicts = new Map();
  for (const deal of deals) {
    categories.set(deal.category, (categories.get(deal.category) ?? 0) + 1);
    stores.set(deal.store, (stores.get(deal.store) ?? 0) + 1);
    verdicts.set(deal.verdict, (verdicts.get(deal.verdict) ?? 0) + 1);
  }
  return {
    categories: [...categories.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    stores: [...stores.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    verdicts,
  };
}
