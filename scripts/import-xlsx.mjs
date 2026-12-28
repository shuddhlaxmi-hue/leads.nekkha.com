#!/usr/bin/env node
// Imports members_report.xlsx into MongoDB (leads_nekkha.members).
// Precomputes every referral-tree metric — the dataset is static, so the
// web app only runs simple filter/sort queries at request time.

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const { MongoClient } = require('mongodb');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const XLSX_PATH = path.join(ROOT, 'members_report.xlsx');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leads_nekkha';
const DATASET = 'nexamine';

function parseMoneyToCents(v) {
  if (v == null) return 0;
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

// "08-10-2025 14:43:07" -> Date stored as UTC wall-time so fmtDate (toISOString)
// renders the literal xlsx date on any server timezone.
function parseDate(v) {
  if (v == null || v === '') return null;
  const s = String(v).trim();
  const m = s.match(/^(\d{2})-(\d{2})-(\d{4})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return null;
  const [, dd, mm, yyyy, hh = '00', mi = '00', ss = '00'] = m;
  return new Date(Date.UTC(+yyyy, +mm - 1, +dd, +hh, +mi, +ss));
}

function normMobile(v) {
  if (v == null) return '';
  if (typeof v === 'number') return String(Math.round(v));
  return String(v).replace(/[^0-9+]/g, '');
}

const wb = XLSX.readFile(XLSX_PATH);
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { defval: null, raw: true });
console.log(`xlsx rows: ${rows.length}`);

const members = rows.map((r) => ({
  _id: String(r['User ID'] ?? '').trim(),
  dataset: DATASET,
  name: String(r['Name'] ?? '').trim(),
  name_lc: String(r['Name'] ?? '').trim().toLowerCase(),
  country: String(r['Country'] ?? '').trim(),
  mobile: normMobile(r['Mobile']),
  email: r['Email'] ? String(r['Email']).trim() : null,
  registered_at: parseDate(r['Registration Date']),
  activated_at: parseDate(r['Activation Date']),
  investment_cents: parseMoneyToCents(r['Investment']),
  turnover_cents: parseMoneyToCents(r['Total Turnover']),
  parent_id: r['Parent ID'] ? String(r['Parent ID']).trim() : null,
}));

const byId = new Map(members.map((m) => [m._id, m]));
const children = new Map();
for (const m of members) {
  if (m.parent_id && byId.has(m.parent_id)) {
    if (!children.has(m.parent_id)) children.set(m.parent_id, []);
    children.get(m.parent_id).push(m);
  } else if (m.parent_id) {
    console.warn(`orphan (parent ${m.parent_id} not found): ${m._id}`);
    m.parent_id = null;
  }
}

const roots = members.filter((m) => !m.parent_id);
for (const root of roots) {
  const stack = [[root, false]];
  while (stack.length) {
    const [node, done] = stack.pop();
    const kids = children.get(node._id) ?? [];
    if (!done) {
      const parent = node.parent_id ? byId.get(node.parent_id) : null;
      node.depth = parent ? (parent.depth ?? 0) + 1 : 0;
      node.root_id = root._id;
      node.ancestor_ids = parent ? [...parent.ancestor_ids, parent._id] : [];
      stack.push([node, true]);
      for (const k of kids) stack.push([k, false]);
    } else {
      let size = 0, maxSub = 0;
      let dirInv = 0, dirInvCents = 0, indInv = 0, indInvCents = 0;
      let netInvCents = 0, dirTurnCents = 0;
      let dirEarn = 0, netEarn = 0;
      for (const k of kids) {
        size += 1 + k.network_size;
        maxSub = Math.max(maxSub, k.subtree_depth + 1);
        if (k.investment_cents > 0) {
          dirInv += 1;
          dirInvCents += k.investment_cents;
        }
        if (k.turnover_cents > 0) dirEarn += 1;
        netEarn += (k.turnover_cents > 0 ? 1 : 0) + k.network_earners;
        indInv += k.direct_investors + k.indirect_investors;
        indInvCents += k.direct_investment_cents + k.indirect_investment_cents;
        netInvCents += k.investment_cents + k.network_investment_cents;
        // turnovers must NOT be summed down the tree — each member's turnover
        // already includes their whole subtree. Only direct children are
        // disjoint, so their sum is the true "network turnover below me".
        dirTurnCents += k.turnover_cents;
      }
      node.direct_count = kids.length;
      node.network_size = size;
      node.subtree_depth = maxSub;
      node.direct_investors = dirInv;
      node.indirect_investors = indInv;
      node.direct_investment_cents = dirInvCents;
      node.indirect_investment_cents = indInvCents;
      node.network_investment_cents = netInvCents;
      node.directs_turnover_cents = dirTurnCents;
      node.direct_earners = dirEarn;
      node.network_earners = netEarn;
      node.net_gain_cents = node.turnover_cents - node.investment_cents;
    }
  }
}

const client = new MongoClient(MONGODB_URI);
await client.connect();
const col = client.db().collection('nexamine_members');
await col.deleteMany({ dataset: DATASET });
await col.insertMany(members, { ordered: false });

await Promise.all([
  col.createIndex({ dataset: 1, network_size: -1 }),
  col.createIndex({ dataset: 1, direct_count: -1 }),
  col.createIndex({ dataset: 1, subtree_depth: -1 }),
  col.createIndex({ dataset: 1, investment_cents: -1 }),
  col.createIndex({ dataset: 1, turnover_cents: -1 }),
  col.createIndex({ dataset: 1, direct_investment_cents: -1 }),
  col.createIndex({ dataset: 1, indirect_investment_cents: -1 }),
  col.createIndex({ dataset: 1, network_investment_cents: -1 }),
  col.createIndex({ dataset: 1, net_gain_cents: -1 }),
  col.createIndex({ dataset: 1, network_earners: -1 }),
  col.createIndex({ dataset: 1, direct_earners: -1 }),
  col.createIndex({ dataset: 1, registered_at: 1 }),
  col.createIndex({ dataset: 1, country: 1 }),
  col.createIndex({ dataset: 1, mobile: 1 }),
  col.createIndex({ dataset: 1, name_lc: 1 }),
  col.createIndex({ parent_id: 1 }),
  col.createIndex({ ancestor_ids: 1 }),
]);

await client.db().collection('meta').updateOne(
  { _id: `dataset:${DATASET}` },
  {
    $set: {
      label: 'NEXA Mine Hacked Data',
      source_file: 'members_report.xlsx',
      imported_at: new Date(),
      member_count: members.length,
    },
  },
  { upsert: true }
);

await client.close();
console.log(`imported ${members.length} members -> mongodb (${DATASET}), ${roots.length} roots`);
