import { SEGMENTS, RATIOS, SORTS, type QueryParams } from '@/lib/views';

export type { QueryParams };

// ---------- URL helpers ----------

export function hrefFor(base: QueryParams, patch: QueryParams): string {
  const merged: Record<string, string> = {};
  for (const [k, v] of Object.entries(base)) if (v) merged[k] = v;
  for (const [k, v] of Object.entries(patch)) {
    if (v == null || v === '') delete merged[k];
    else merged[k] = v;
  }
  return `/?${new URLSearchParams(merged).toString()}`;
}

// ---------- unified views ----------
// Single source of truth — quick tabs and the popup's "Segment" section
// render the SAME list. A view = optional segment + sort field + act filter.
export const VIEWS: { id: string; label: string; field?: string; seg?: string; act?: string; defDir?: 'asc' | 'desc' }[] = [
  { id: 'all', label: 'All' },
  { id: 'investors', label: 'Investors', field: 'inv', seg: 'investors' },
  { id: 'earners', label: 'Earners', field: 'turn', seg: 'earners' },
  { id: 'zero_earned', label: 'No Investment Yet Earned', field: 'turn', seg: 'zero_earned' },
  { id: 'zero_nothing', label: 'No Investment No Earn', field: 'joined', seg: 'zero_nothing', defDir: 'asc' },
  { id: 'earns_no_buy', label: 'Earns No Buy', field: 'nexainc', seg: 'earns_no_buy' },
  { id: 'bought_no_ref', label: 'Bought No Referral', field: 'inv', seg: 'bought_no_referral' },
  { id: 'cross', label: 'In Both Platforms', seg: 'cross' },
  { id: 'net_earners', label: 'Network Earners', field: 'earn_net' },
  { id: 'dir_earners', label: 'Direct Ref. Earners', field: 'earn_dir' },
  { id: 'net_size', label: 'Network Size', field: 'network' },
  { id: 'depth', label: 'Network Depth', field: 'depth' },
  { id: 'directs', label: 'Direct Referral', field: 'directs' },
  { id: 'net_inv', label: 'Network Investment', field: 'netinv' },
  { id: 'dir_inv', label: 'Direct Ref. Investment', field: 'dir_inv' },
  { id: 'joined', label: 'Joined', field: 'joined' },
  { id: 'activated', label: 'Activated', field: 'activated', act: 'yes' },
];

export type View = (typeof VIEWS)[number];

export const viewOn = (v: View, p: QueryParams) =>
  (p.seg ?? '') === (v.seg ?? '') &&
  (p.sort ?? 'network') === (v.field ?? 'network') &&
  (p.act ?? '') === (v.act ?? '');

export const viewPatch = (v: View, dir?: string): QueryParams => ({
  seg: v.seg, act: v.act, sort: v.field,
  dir: v.field ? (dir ?? v.defDir ?? 'desc') : undefined,
  page: '1',
});

// ---------- filter chips ----------

export const FILTER_KEYS = [
  'seg', 'ratio', 'sort', 'dir', 'top',
  'minInv', 'maxInv', 'minTurn', 'minNet', 'maxNet', 'minDir', 'minDirInv', 'minIndInv',
  'act', 'country', 'em', 'parent', 'upline', 'email',
  'jfrom', 'jto', 'afrom', 'ato',
];

// Fiat display currency per dataset — nexamine amounts are USD cents,
// nexamarket amounts are INR paise (both stored in the shared *_cents fields).
export const curSym = (dataset?: string) => (dataset === 'nexamarket' ? '₹' : '$');

export function filterLabel(k: string, v: string, cur = '$'): string {
  if (k === 'seg') return SEGMENTS.find((s) => s.id === v)?.label ?? v;
  if (k === 'ratio') return `Turnover ${RATIOS.find((r) => r.id === v)?.label ?? v}`;
  if (k === 'sort') return `Sort: ${SORTS[v]?.label ?? v}`;
  if (k === 'dir') return v === 'asc' ? 'Low→High' : 'High→Low';
  if (k === 'top') return 'Top 100';
  if (k === 'minInv') return `Inv ≥ ${cur}${v}`;
  if (k === 'maxInv') return `Inv ≤ ${cur}${v}`;
  if (k === 'minTurn') return `Turnover ≥ ${cur}${v}`;
  if (k === 'minNet') return `Network ≥ ${v}`;
  if (k === 'maxNet') return `Network ≤ ${v}`;
  if (k === 'minDir') return `Directs ≥ ${v}`;
  if (k === 'minDirInv') return `Dir inv ≥ ${cur}${v}`;
  if (k === 'minIndInv') return `Ind inv ≥ ${cur}${v}`;
  if (k === 'act') return v === 'yes' ? 'Activated' : 'Not activated';
  if (k === 'country') return v;
  if (k === 'em') return v === 'yes' ? 'Has email' : 'No email';
  if (k === 'parent') return `Upline: ${v}`;
  if (k === 'upline') return `In tree of: ${v}`;
  if (k === 'email') return `Email ~ ${v}`;
  if (k === 'jfrom') return `Joined ≥ ${v}`;
  if (k === 'jto') return `Joined ≤ ${v}`;
  if (k === 'afrom') return `Activated ≥ ${v}`;
  if (k === 'ato') return `Activated ≤ ${v}`;
  return `${k}: ${v}`;
}
