#!/usr/bin/env node
// Independent audit: recompute every derived metric from the xlsx and compare
// against what's stored in MongoDB. Uses a deliberately different method than
// import-xlsx.mjs (explicit descendant sets + per-field reconciliation).

import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const { MongoClient } = require('mongodb');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const XLSX_PATH = process.argv[2] || '/Users/apple/Downloads/members_report.xlsx';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leads_nekkha';
const DATASET = 'nexamine';

const wb = XLSX.readFile(XLSX_PATH);
const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: null, raw: true });
console.log(`xlsx rows: ${rows.length}`);

// ---- column inventory ----
console.log('columns:', Object.keys(rows[0] ?? {}).join(' | '));

const money = (v) => {
  if (v == null) return 0;
  const n = parseFloat(String(v).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

const src = new Map(); // id -> raw row
const issues = [];
let dupIds = 0;
for (const r of rows) {
  const id = String(r['User ID'] ?? '').trim();
  if (!id) { issues.push(`row missing User ID: ${JSON.stringify(r).slice(0, 120)}`); continue; }
  if (src.has(id)) dupIds++;
  src.set(id, r);
}
console.log(`unique ids: ${src.size}, duplicate rows: ${dupIds}`);

// ---- build tree independently ----
const parentOf = new Map();
const kidsOf = new Map();
let orphans = 0;
for (const [id, r] of src) {
  const p = r['Parent ID'] ? String(r['Parent ID']).trim() : null;
  if (p && src.has(p)) {
    parentOf.set(id, p);
    if (!kidsOf.has(p)) kidsOf.set(p, []);
    kidsOf.get(p).push(id);
  } else if (p) {
    orphans++;
    issues.push(`orphan: ${id} parent=${p}`);
  }
}
const roots = [...src.keys()].filter((id) => !parentOf.has(id));
console.log(`roots: ${roots.length} (${roots.join(', ')}), orphans: ${orphans}`);

// cycle check
for (const [id] of src) {
  const seen = new Set();
  let cur = id;
  while (parentOf.has(cur)) {
    cur = parentOf.get(cur);
    if (seen.has(cur)) { issues.push(`CYCLE at ${id}`); break; }
    seen.add(cur);
  }
}

// descendants via per-node Set collection (independent of import's DFS accumulators)
const desc = new Map(); // id -> Set of descendant ids
function descendants(id) {
  if (desc.has(id)) return desc.get(id);
  const out = new Set();
  for (const k of kidsOf.get(id) ?? []) {
    out.add(k);
    for (const d of descendants(k)) out.add(d);
  }
  desc.set(id, out);
  return out;
}

// expected metrics per member (computed independently)
const exp = new Map();
for (const [id, r] of src) {
  const kids = kidsOf.get(id) ?? [];
  const d = descendants(id);
  const directKids = new Set(kids);
  let dirInv = 0, dirInvC = 0, indInv = 0, indInvC = 0, netInvC = 0, dirTurnC = 0, dirEarn = 0, netEarn = 0;
  for (const k of kids) {
    const kr = src.get(k);
    const kInv = money(kr['Investment']), kTurn = money(kr['Total Turnover']);
    if (kInv > 0) { dirInv++; dirInvC += kInv; }
    if (kTurn > 0) dirEarn++;
    dirTurnC += kTurn;
  }
  for (const dId of d) {
    const dr = src.get(dId);
    const dInv = money(dr['Investment']), dTurn = money(dr['Total Turnover']);
    netInvC += dInv;
    if (dInv > 0 && !directKids.has(dId)) { indInv++; indInvC += dInv; }
    if (dTurn > 0 && !directKids.has(dId)) netEarn++;
  }
  netEarn += dirEarn; // direct earners counted once via the direct loop
  // depth + ancestors
  let depth = 0, cur = id; const anc = [];
  while (parentOf.has(cur)) { cur = parentOf.get(cur); anc.push(cur); depth++; }
  anc.reverse();
  const inv = money(r['Investment']), turn = money(r['Total Turnover']);
  exp.set(id, {
    depth, root_id: anc[0] ?? id, ancestor_ids: anc,
    direct_count: kids.length, network_size: d.size,
    direct_investors: dirInv, indirect_investors: indInv,
    direct_investment_cents: dirInvC, indirect_investment_cents: indInvC,
    network_investment_cents: netInvC, directs_turnover_cents: dirTurnC,
    direct_earners: dirEarn, network_earners: netEarn,
    investment_cents: inv, turnover_cents: turn, net_gain_cents: turn - inv,
  });
}

// ---- compare with DB ----
const client = new MongoClient(MONGODB_URI);
await client.connect();
const col = client.db().collection('nexamine_members');
const dbDocs = await col.find({ dataset: DATASET }).toArray();
console.log(`db docs: ${dbDocs.length}`);

let inDbNotXlsx = 0, inXlsxNotDb = 0;
const dbIds = new Set(dbDocs.map((d) => d._id));
for (const id of dbIds) if (!src.has(id)) { inDbNotXlsx++; if (inDbNotXlsx < 6) issues.push(`in DB, not xlsx: ${id}`); }
for (const id of src.keys()) if (!dbIds.has(id)) { inXlsxNotDb++; if (inXlsxNotDb < 6) issues.push(`in xlsx, not DB: ${id}`); }
console.log(`extra in DB: ${inDbNotXlsx}, missing in DB: ${inXlsxNotDb}`);

const FIELDS = [
  'depth', 'root_id', 'direct_count', 'network_size', 'subtree_depth',
  'direct_investors', 'indirect_investors',
  'direct_investment_cents', 'indirect_investment_cents', 'network_investment_cents',
  'directs_turnover_cents', 'direct_earners', 'network_earners',
  'investment_cents', 'turnover_cents', 'net_gain_cents',
];
const mism = new Map(FIELDS.map((f) => [f, 0]));
const samples = [];

// expected subtree_depth: longest chain below
function subDepth(id) {
  const kids = kidsOf.get(id) ?? [];
  return kids.length ? Math.max(...kids.map((k) => subDepth(k) + 1)) : 0;
}
for (const d of dbDocs) {
  const e = exp.get(d._id);
  if (!e) continue;
  const expected = { ...e, subtree_depth: subDepth(d._id) };
  for (const f of FIELDS) {
    if (f === 'root_id') continue;
    if (d[f] !== expected[f]) {
      mism.set(f, mism.get(f) + 1);
      if (samples.length < 15) samples.push(`${d._id} ${f}: db=${d[f]} exp=${expected[f]}`);
    }
  }
  if (d.root_id !== expected.root_id) { mism.set('root_id', mism.get('root_id') + 1); if (samples.length < 15) samples.push(`${d._id} root_id: db=${d.root_id} exp=${expected.root_id}`); }
  if (JSON.stringify(d.ancestor_ids) !== JSON.stringify(expected.ancestor_ids)) { mism.set('ancestor_ids', (mism.get('ancestor_ids') ?? 0) + 1); if (samples.length < 15) samples.push(`${d._id} ancestors: db=${JSON.stringify(d.ancestor_ids)} exp=${JSON.stringify(expected.ancestor_ids)}`); }
  if ((d.parent_id ?? null) !== (parentOf.get(d._id) ?? null)) { mism.set('parent_id', (mism.get('parent_id') ?? 0) + 1); if (samples.length < 15) samples.push(`${d._id} parent_id mismatch`); }
}

console.log('\n=== mismatches per field ===');
for (const [f, c] of mism) if (c) console.log(`${f}: ${c}`);
if ([...mism.values()].every((c) => c === 0)) console.log('ALL METRIC FIELDS MATCH ✓');
if (samples.length) { console.log('samples:'); samples.forEach((s) => console.log('  ' + s)); }

// ---- scalar field checks ----
let nameM = 0, mobileM = 0, emailM = 0, dateRegM = 0, dateActM = 0;
for (const d of dbDocs) {
  const r = src.get(d._id);
  if (!r) continue;
  if ((d.name ?? '') !== String(r['Name'] ?? '').trim()) nameM++;
  const rawMob = r['Mobile'] == null ? '' : (typeof r['Mobile'] === 'number' ? String(Math.round(r['Mobile'])) : String(r['Mobile']).replace(/[^0-9+]/g, ''));
  if (d.mobile !== rawMob) mobileM++;
  if ((d.email ?? null) !== (r['Email'] ? String(r['Email']).trim() : null)) emailM++;
  // dates: compare ISO date part if cell is a dd-mm-yyyy string
  const expReg = r['Registration Date'] ? String(r['Registration Date']) : null;
  const expAct = r['Activation Date'] ? String(r['Activation Date']) : null;
  if (expReg && d.registered_at && !String(expReg).startsWith(d.registered_at.toISOString().slice(8, 10) + '-' + d.registered_at.toISOString().slice(5, 7) + '-' + d.registered_at.toISOString().slice(0, 4))) dateRegM++;
}
console.log(`scalar mismatches — name:${nameM} mobile:${mobileM} email:${emailM} regDateFmt:${dateRegM}`);

// ---- totals ----
const totInv = [...exp.values()].reduce((s, e) => s + e.investment_cents, 0);
const investors = [...exp.values()].filter((e) => e.investment_cents > 0).length;
const earners = [...exp.values()].filter((e) => e.turnover_cents > 0).length;
const rootTurn = roots.reduce((s, id) => s + exp.get(id).turnover_cents, 0);
console.log(`\nexpected totals: members=${src.size} investors=${investors} earners=${earners} inv=$${(totInv / 100).toLocaleString()} rootTurnover=$${(rootTurn / 100).toLocaleString()}`);
console.log(`issues: ${issues.length}`);
issues.slice(0, 20).forEach((i) => console.log('  !', i));

await client.close();
