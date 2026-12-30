import { colFor, type DatasetId, type Member } from './db';
import type { Filter, Sort } from 'mongodb';

export const PAGE_SIZE = 50;

// ---- option lists shown inside the small filter popup ----

export const SEGMENTS = [
  { id: '', label: 'All members' },
  { id: 'investors', label: 'Investors only' },
  { id: 'earners', label: 'Earners (turnover > 0)' },
  { id: 'zero_earned', label: 'No Investment Yet Earned' },
  { id: 'zero_nothing', label: 'No Investment No Earn' },
  { id: 'earns_no_buy', label: 'Earns Without Buying' },
  { id: 'bought_no_referral', label: 'Bought Without Referral Income' },
  { id: 'cross', label: 'Also In Other Platform' },
  { id: 'powerup', label: 'PowerUp Level 1+' },
  { id: 'merchants', label: 'Fiat Merchants' },
] as const;

// Turnover vs own-investment ratios (all require investment > 0)
export const RATIOS = [
  { id: '', label: 'Any' },
  { id: 'ge80', label: '≥ 80% of investment' },
  { id: 'ge100', label: '≥ investment' },
  { id: 'under80', label: '< 80% of investment' },
] as const;

const RATIO_EXPR: Record<string, Filter<Member>> = {
  ge80: {
    investment_cents: { $gt: 0 },
    $expr: { $gte: ['$turnover_cents', { $multiply: ['$investment_cents', 0.8] }] },
  },
  ge100: {
    investment_cents: { $gt: 0 },
    $expr: { $gte: ['$turnover_cents', '$investment_cents'] },
  },
  under80: {
    investment_cents: { $gt: 0 },
    $expr: { $lt: ['$turnover_cents', { $multiply: ['$investment_cents', 0.8] }] },
  },
};

export const SORTS: Record<string, { label: string; field: string }> = {
  name: { label: 'Name', field: 'name_lc' },
  network: { label: 'Network size', field: 'network_size' },
  directs: { label: 'Direct referrals', field: 'direct_count' },
  dir_inv: { label: 'Direct investment', field: 'direct_investment_cents' },
  ind_inv: { label: 'Indirect investment', field: 'indirect_investment_cents' },
  inv: { label: 'Own investment', field: 'investment_cents' },
  turn: { label: 'Turnover', field: 'turnover_cents' },
  earn_dir: { label: 'Direct referral earners', field: 'direct_earners' },
  earn_net: { label: 'Network earners', field: 'network_earners' },
  netinv: { label: 'Network investment', field: 'network_investment_cents' },
  netgain: { label: 'Net gain (turnover - inv.)', field: 'net_gain_cents' },
  nexa: { label: 'NEXA bought', field: 'nexa_bought' },
  nexatot: { label: 'NEXA total', field: 'nexa_total' },
  nexainc: { label: 'NEXA income', field: 'nexa_income_paid' },
  fiatinc: { label: 'Fiat income (INR)', field: 'fiat_income_inr_cents' },
  depth: { label: 'Network depth', field: 'subtree_depth' },
  joined: { label: 'Joined date', field: 'registered_at' },
  activated: { label: 'Activation date', field: 'activated_at' },
  powerup: { label: 'PowerUp level', field: 'powerup_level' },
  dro: { label: 'DRO orders', field: 'powerup_dro_count' },
  nro: { label: 'NRO orders', field: 'powerup_nro_count' },
};

export type QueryParams = Record<string, string | undefined>;

function dollars(s?: string): number | null {
  const n = parseFloat(s ?? '');
  return Number.isFinite(n) ? Math.round(n * 100) : null;
}

function escRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// merge operator conditions onto a field without clobbering
function op(f: Filter<Member>, field: string, ops: Record<string, unknown>) {
  const r = f as Record<string, unknown>;
  const cur = r[field];
  r[field] = { ...(typeof cur === 'object' && cur !== null ? (cur as object) : {}), ...ops };
}

function toDate(s?: string): Date | null {
  return s && /^\d{4}-\d{2}-\d{2}/.test(s) ? new Date(s) : null;
}

export function buildFilter(dataset: DatasetId, p: QueryParams): Filter<Member> {
  const f: Filter<Member> = { dataset };

  const q = p.q?.trim();
  if (q) {
    const re = { $regex: escRe(q), $options: 'i' };
    f.$or = [{ name: re }, { _id: re }, { mobile: re }, { email: re }];
  }
  const seg = p.seg;
  // nexamarket bought amounts span INR + USDT + NPR — the shared money fields
  // are INR-only, so "bought" segments must OR across the currency fields
  const and = (cond: Record<string, unknown>) => {
    const r = f as Record<string, unknown>;
    r.$and = [...((r.$and as unknown[]) ?? []), cond];
  };
  const isNexa = dataset === 'nexamarket';
  const anyBought: Record<string, unknown> = {
    $or: [
      { investment_cents: { $gt: 0 } },
      { bought_usdt_cents: { $gt: 0 } },
      { bought_npr_cents: { $gt: 0 } },
    ],
  };
  const anyTurn: Record<string, unknown> = {
    $or: [
      { turnover_cents: { $gt: 0 } },
      { turnover_usdt_cents: { $gt: 0 } },
      { turnover_npr_cents: { $gt: 0 } },
    ],
  };
  const noBought: Record<string, unknown> = {
    investment_cents: 0,
    bought_usdt_cents: 0,
    bought_npr_cents: 0,
  };
  const noTurn: Record<string, unknown> = {
    turnover_cents: 0,
    turnover_usdt_cents: 0,
    turnover_npr_cents: 0,
  };
  if (seg === 'investors') isNexa ? and(anyBought) : op(f, 'investment_cents', { $gt: 0 });
  if (seg === 'earners') isNexa ? and(anyTurn) : op(f, 'turnover_cents', { $gt: 0 });
  if (seg === 'zero_earned') {
    if (isNexa) { and(noBought); and(anyTurn); }
    else { f.investment_cents = 0; op(f, 'turnover_cents', { $gt: 0 }); }
  }
  if (seg === 'zero_nothing') {
    if (isNexa) { and(noBought); and(noTurn); }
    else { f.investment_cents = 0; f.turnover_cents = 0; }
  }
  if (seg === 'earns_no_buy') (f as Record<string, unknown>).earns_no_buy = true;
  if (seg === 'bought_no_referral') (f as Record<string, unknown>).bought_no_referral = true;
  // present in BOTH datasets — the matching field flips per collection
  if (seg === 'powerup') op(f, 'powerup_level', { $gte: 1 });
  if (seg === 'merchants') (f as Record<string, unknown>).is_merchant = true;
  if (seg === 'cross') {
    (f as Record<string, unknown>)[dataset === 'nexamarket' ? 'in_nexamine' : 'in_nexamarket'] = true;
  }
  if (p.ratio && RATIO_EXPR[p.ratio]) {
    Object.assign(f, RATIO_EXPR[p.ratio]);
  }
  const minInv = dollars(p.minInv);
  if (minInv != null) op(f, 'investment_cents', { $gte: minInv });
  const maxInv = dollars(p.maxInv);
  if (maxInv != null) op(f, 'investment_cents', { $lte: maxInv });
  const minTurn = dollars(p.minTurn);
  if (minTurn != null) op(f, 'turnover_cents', { $gte: minTurn });
  const minNet = parseInt(p.minNet ?? '', 10);
  if (Number.isFinite(minNet)) op(f, 'network_size', { $gte: minNet });
  const maxNet = parseInt(p.maxNet ?? '', 10);
  if (Number.isFinite(maxNet)) op(f, 'network_size', { $lte: maxNet });
  const minDir = parseInt(p.minDir ?? '', 10);
  if (Number.isFinite(minDir)) op(f, 'direct_count', { $gte: minDir });
  const minDirInv = dollars(p.minDirInv);
  if (minDirInv != null) op(f, 'direct_investment_cents', { $gte: minDirInv });
  const minIndInv = dollars(p.minIndInv);
  if (minIndInv != null) op(f, 'indirect_investment_cents', { $gte: minIndInv });
  if (p.act === 'yes') f.activated_at = { $ne: null };
  if (p.act === 'no') f.activated_at = null;
  if (p.country) f.country = p.country;
  const minAge = parseInt(p.minAge ?? '', 10);
  if (Number.isFinite(minAge)) op(f, 'age_years', { $gte: minAge });
  const maxAge = parseInt(p.maxAge ?? '', 10);
  if (Number.isFinite(maxAge)) op(f, 'age_years', { $lte: maxAge });
  if (p.em === 'yes') f.email = { $ne: null };
  if (p.em === 'no') f.email = null;
  if (p.parent?.trim()) f.parent_id = p.parent.trim().toUpperCase();
  if (p.upline?.trim()) f.ancestor_ids = p.upline.trim().toUpperCase();
  if (p.email?.trim()) f.email = { $regex: escRe(p.email.trim()), $options: 'i' };
  const jf = toDate(p.jfrom);
  if (jf) op(f, 'registered_at', { $gte: jf });
  const jt = toDate(p.jto);
  if (jt) op(f, 'registered_at', { $lt: new Date(jt.getTime() + 86400000) });
  const af = toDate(p.afrom);
  if (af) op(f, 'activated_at', { $gte: af });
  const at = toDate(p.ato);
  if (at) op(f, 'activated_at', { $lt: new Date(at.getTime() + 86400000) });
  return f;
}

export function buildSort(p: QueryParams): Sort {
  if (p.sort && SORTS[p.sort]) {
    return { [SORTS[p.sort].field]: p.dir === 'asc' ? 1 : -1 };
  }
  if (p.ratio) return { net_gain_cents: -1 };
  return { network_size: -1, registered_at: 1 };
}

export async function runQuery(dataset: DatasetId, p: QueryParams) {
  const col = colFor(dataset);
  const filter = buildFilter(dataset, p);
  const sort = buildSort(p);
  const cap = p.top === '1' ? 100 : Number.MAX_SAFE_INTEGER;
  const page = Math.max(1, parseInt(p.page ?? '1', 10) || 1);

  const [total, countries] = await Promise.all([
    col.countDocuments(filter),
    col
      .aggregate<{ _id: string; c: number }>([
        { $match: { dataset } },
        { $group: { _id: '$country', c: { $sum: 1 } } },
        { $sort: { c: -1 } },
      ])
      .toArray(),
  ]);

  const effectiveTotal = Math.min(total, cap);
  const pageCount = Math.max(1, Math.ceil(effectiveTotal / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const rows = (await col
    .find(filter)
    .sort(sort)
    .skip((safePage - 1) * PAGE_SIZE)
    .limit(Math.min(PAGE_SIZE, cap))
    .toArray()) as unknown as Member[];

  return { rows, total, effectiveTotal, page: safePage, pageCount, capped: total > cap, countries };
}

export async function datasetStats(dataset: DatasetId) {
  const col = colFor(dataset);
  // turnover is per-member cumulative over their subtree — summing everyone
  // double-counts. Only root turnovers are non-overlapping totals.
  const [r] = await col
    .aggregate<{
      members: number;
      investors: number;
      total_inv: number;
      total_inv_usdt: number;
      total_inv_npr: number;
      root_turn: number;
      root_turn_usdt: number;
      root_turn_npr: number;
    }>([
      { $match: { dataset } },
      {
        $group: {
          _id: null,
          members: { $sum: 1 },
          investors: {
            $sum: {
              $cond: [
                {
                  $or: [
                    { $gt: ['$investment_cents', 0] },
                    { $gt: ['$bought_usdt_cents', 0] },
                    { $gt: ['$bought_npr_cents', 0] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          total_inv: { $sum: '$investment_cents' },
          total_inv_usdt: { $sum: '$bought_usdt_cents' },
          total_inv_npr: { $sum: '$bought_npr_cents' },
          root_turn: {
            $sum: { $cond: [{ $eq: ['$parent_id', null] }, '$turnover_cents', 0] },
          },
          root_turn_usdt: {
            $sum: { $cond: [{ $eq: ['$parent_id', null] }, '$turnover_usdt_cents', 0] },
          },
          root_turn_npr: {
            $sum: { $cond: [{ $eq: ['$parent_id', null] }, '$turnover_npr_cents', 0] },
          },
        },
      },
    ])
    .toArray();
  if (!r) return { members: 0, investors: 0, total_inv: 0, total_inv_usdt: 0, total_inv_npr: 0, total_turn: 0, total_turn_usdt: 0, total_turn_npr: 0 };
  return {
    members: r.members,
    investors: r.investors,
    total_inv: r.total_inv,
    total_inv_usdt: r.total_inv_usdt,
    total_inv_npr: r.total_inv_npr,
    total_turn: r.root_turn,
    total_turn_usdt: r.root_turn_usdt,
    total_turn_npr: r.root_turn_npr,
  };
}

export async function getMember(dataset: DatasetId, id: string) {
  return (await colFor(dataset).findOne({ _id: id, dataset })) as Member | null;
}

export async function getAncestors(dataset: DatasetId, ids: string[]) {
  if (!ids.length) return [] as Member[];
  const docs = (await colFor(dataset)
    .find({ _id: { $in: ids }, dataset })
    .project({ name: 1 })
    .toArray()) as unknown as Member[];
  const map = new Map(docs.map((d) => [d._id, d]));
  return ids.map((id) => map.get(id)).filter(Boolean) as unknown as Member[];
}

export async function getDownline(
  member: Member,
  mode: 'directs' | 'tree',
  page: number,
  sort: Sort
) {
  const col = colFor(member.dataset as DatasetId);
  const filter: Filter<Member> =
    mode === 'directs' ? { parent_id: member._id } : { ancestor_ids: member._id };
  const total = await col.countDocuments(filter);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const rows = (await col
    .find(filter)
    .sort(sort)
    .skip((safePage - 1) * PAGE_SIZE)
    .limit(PAGE_SIZE)
    .toArray()) as unknown as Member[];
  return { rows, total, page: safePage, pageCount };
}

// ---------- downline tree (hierarchical, BFS by levels) ----------
// Fetches children level-by-level (`parent_id $in` — indexed) up to maxDepth
// relative levels. Renders at most perParent children per node (sorted by
// network_size desc) and stops expanding once `budget` nodes are collected.
export type DownlineTree = {
  byParent: Map<string, Member[]>;   // rendered children per parent id
  totals: Map<string, number>;       // true child count per parent id
  rendered: number;
  truncated: boolean;
};

export async function getDownlineTree(
  member: Member,
  maxDepth = 10,
  perParent = 15,
  budget = 400
): Promise<DownlineTree> {
  const col = colFor(member.dataset as DatasetId);
  const byParent = new Map<string, Member[]>();
  const totals = new Map<string, number>();
  let frontier = [member._id];
  let rendered = 0;
  let truncated = false;

  for (let level = 1; level <= maxDepth && frontier.length && rendered < budget; level++) {
    const rows = (await col
      .find({ dataset: member.dataset, parent_id: { $in: frontier } })
      .toArray()) as unknown as Member[];
    const grouped = new Map<string, Member[]>();
    for (const r of rows) {
      const pid = r.parent_id!;
      if (!grouped.has(pid)) grouped.set(pid, []);
      grouped.get(pid)!.push(r);
    }
    const next: string[] = [];
    for (const pid of frontier) {
      const kids = (grouped.get(pid) ?? []).sort((a, b) => b.network_size - a.network_size);
      totals.set(pid, kids.length);
      const room = budget - rendered;
      const shown = kids.slice(0, Math.min(perParent, room));
      byParent.set(pid, shown);
      rendered += shown.length;
      if (shown.length < kids.length) truncated = true;
      for (const k of shown) next.push(k._id);
    }
    frontier = next;
  }
  return { byParent, totals, rendered, truncated };
}
