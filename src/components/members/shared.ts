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
export const VIEWS: { id: string; label: string; field?: string; seg?: string; act?: string; defDir?: 'asc' | 'desc'; hint?: string }[] = [
  { id: 'all', label: 'All', hint: 'Saare members — koi segment filter nahi, sab dikhenge.' },
  { id: 'investors', label: 'Investors', field: 'inv', seg: 'investors', hint: 'Sirf wo members jinhone khud kuch buy kiya hai (own investment > 0). Sabse zyada invest karne wale upar.' },
  { id: 'earners', label: 'Earners', field: 'turn', seg: 'earners', hint: 'Jinki total earnings (turnover) > 0 hai — unke network se unhe income aa rahi hai. Sabse zyada earn karne wale upar.' },
  { id: 'zero_earned', label: 'No Investment Yet Earned', field: 'turn', seg: 'zero_earned', hint: 'Khud ne kuch NAHI kharida, lekin network se earning AA RAHI hai — bina investment ke earners.' },
  { id: 'zero_nothing', label: 'No Investment No Earn', field: 'joined', seg: 'zero_nothing', defDir: 'asc', hint: 'Na khud kuch kharida, na koi earning — bilkul inactive members.' },
  { id: 'earns_no_buy', label: 'Earns No Buy', field: 'nexainc', seg: 'earns_no_buy', hint: 'Referral income aa rahi hai lekin khud ne kabhi koi order nahi mara — sirf kamai, zero kharch.' },
  { id: 'bought_no_ref', label: 'Bought No Referral', field: 'inv', seg: 'bought_no_referral', hint: 'Khud kharida hai lekin referral income nahi aa rahi — buyer hai, earner nahi.' },
  { id: 'powerup', label: 'PowerUp Earners', field: 'powerup', seg: 'powerup', hint: 'Referral PowerUp Level 1+ members — DRO/NRO qualified orders se level unlock kar chuke. Sabse high level upar.' },
  { id: 'merchants', label: 'Fiat Merchants', field: 'powerup', seg: 'merchants', hint: 'Approved fiat merchants — ye community ke INR orders handle karte hain aur fiat withdrawal duty samhalte hain.' },
  { id: 'cross', label: 'In Both Platforms', seg: 'cross', hint: 'Ye member doosri platform pe bhi hai — NexaMarket wala NexaMine me, ya NexaMine wala NexaMarket me. Email ya phone se matched.' },
  { id: 'net_earners', label: 'Network Earners', field: 'earn_net', hint: 'Sort by: member ke POORE network me kitne log earn kar rahe hain — jinki network sabse zyada kamati hai wo upar.' },
  { id: 'dir_earners', label: 'Direct Ref. Earners', field: 'earn_dir', hint: 'Sort by: member ke DIRECT referrals me kitne log earn kar rahe hain — jinki direct team sabse zyada kamati hai wo upar.' },
  { id: 'net_size', label: 'Network Size', field: 'network', hint: 'Sort by: poore downline me total members — sabse bada network upar.' },
  { id: 'depth', label: 'Network Depth', field: 'depth', hint: 'Sort by: downline kitne levels deep jaati hai — sabse gehri chain upar.' },
  { id: 'directs', label: 'Direct Referral', field: 'directs', hint: 'Sort by: direct referrals count — sabse zyada log jinko directly refer kiya wo upar.' },
  { id: 'net_inv', label: 'Network Investment', field: 'netinv', hint: 'Sort by: poore network ki TOTAL investment — sabse zyada network investment wale upar.' },
  { id: 'dir_inv', label: 'Direct Ref. Investment', field: 'dir_inv', hint: 'Sort by: sirf DIRECT referrals ki total investment — direct team ki buying sabse zyada jinki wo upar.' },
  { id: 'joined', label: 'Joined', field: 'joined', hint: 'Sort by join date — naye members pehle, arrow se purane bhi dekh sakte ho.' },
  { id: 'activated', label: 'Activated', field: 'activated', act: 'yes', hint: 'Sirf activated members — sort by activation date.' },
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
  'minAge', 'maxAge',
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
  if (k === 'minAge') return `Age ≥ ${v}`;
  if (k === 'maxAge') return `Age ≤ ${v}`;
  if (k === 'parent') return `Upline: ${v}`;
  if (k === 'upline') return `In tree of: ${v}`;
  if (k === 'email') return `Email ~ ${v}`;
  if (k === 'jfrom') return `Joined ≥ ${v}`;
  if (k === 'jto') return `Joined ≤ ${v}`;
  if (k === 'afrom') return `Activated ≥ ${v}`;
  if (k === 'ato') return `Activated ≤ ${v}`;
  return `${k}: ${v}`;
}
