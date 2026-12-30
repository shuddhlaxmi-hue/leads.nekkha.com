#!/usr/bin/env node
// Imports a nexa.market export JSON into MongoDB (leads_nekkha.nexamarket_members).
// Every metric arrives precomputed from NexaUsersExportService — this script
// only rebuilds the Member-shaped tree fields (ancestor_ids, root_id,
// directs_turnover_cents), embeds the order history, cross-tags against the
// `members` (nexamine) collection by email OR phone, and upserts meta.
//
// Usage: node scripts/import-nexa-users.mjs <export.json>

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const { MongoClient } = require('mongodb');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leads_nekkha';
const DATASET = 'nexamarket';

const cents = (v) => Math.round((Number(v) || 0) * 100);
const toDate = (v) => (v ? new Date(v) : null);
const normPhone = (v) => String(v ?? '').replace(/[^0-9]/g, '').replace(/^0+/, '');
const normEmail = (v) => (v ? String(v).trim().toLowerCase() : '');

export async function importNexaUsers(jsonPath, { uri = MONGODB_URI, tag = true } = {}) {
  const data = JSON.parse(readFileSync(jsonPath, 'utf8'));
  const { summary, users, orders } = data;

  // ---- orders grouped per user for the embedded history ----
  const ordersByUser = new Map();
  for (const o of orders ?? []) {
    if (!ordersByUser.has(o.user_id)) ordersByUser.set(o.user_id, []);
    ordersByUser.get(o.user_id).push({
      id: o.order_id,
      at: toDate(o.created_at),
      amount: o.amount,
      currency: o.currency,
      nexa: o.nexa_amount,
      status: o.status,
      paid: o.paid,
      payment_type: o.payment_type,
    });
  }

  // ---- Member-shaped docs (same fields the whole UI/filter layer expects) ----
  const docs = users.map((u) => ({
    _id: u.user_id,
    dataset: DATASET,
    name: u.name,
    name_lc: (u.name ?? '').toLowerCase(),
    username: u.username,
    email: u.email || null,
    mobile: u.phone ?? '',
    country: u.country ?? '',
    region: u.region ?? null,
    city: u.city ?? null,
    referral_code: u.referral_code,
    wallet_address: u.wallet_address,
    blocked: !!u.blocked,
    onboarded: !!u.onboarded,
    registered_at: toDate(u.joined_at),
    age_years: typeof u.age_years === 'number' ? u.age_years : null,
    activated_at: toDate(u.first_paid_order_at),
    parent_id: u.referred_by_id,
    depth: u.depth,
    // buying → Member money fields (INR is the market's primary currency;
    // USDT/NPR bought lives in the parallel *_usdt/_npr fields so display can
    // compose multi-currency amounts)
    investment_cents: cents(u.bought_inr),
    turnover_cents: cents(u.bought_inr + u.network_bought_inr),
    net_gain_cents: cents(u.network_bought_inr),
    turnover_usdt_cents: cents(u.bought_usdt + u.network_bought_usdt),
    turnover_npr_cents: cents(u.bought_npr + u.network_bought_npr),
    // tree counts
    direct_count: u.direct_referrals,
    network_size: u.network_size,
    subtree_depth: u.network_depth,
    direct_investors: u.direct_buyers,
    indirect_investors: u.network_buyers - u.direct_buyers,
    direct_investment_cents: cents(u.direct_bought_inr),
    indirect_investment_cents: cents(u.network_bought_inr - u.direct_bought_inr),
    network_investment_cents: cents(u.network_bought_inr),
    directs_turnover_cents: 0, // filled below (sum of children's cumulative turnover)
    direct_earners: 0,         // filled below (income > 0)
    network_earners: 0,        // filled below
    // ---------- nexa-specific extras (all *_cents are fiat; NEXA raw ints) ----------
    total_orders: u.total_orders,
    paid_orders: u.paid_orders,
    rejected_orders: u.rejected_orders,
    bought_inr_cents: cents(u.bought_inr),
    bought_npr_cents: cents(u.bought_npr),
    bought_usdt_cents: cents(u.bought_usdt),
    bought_usdc_cents: cents(u.bought_usdc),
    nexa_bought: u.nexa_bought,
    first_order_at: toDate(u.first_order_at),
    last_order_at: toDate(u.last_order_at),
    last_paid_order_at: toDate(u.last_paid_order_at),
    fiat_income_inr_cents: cents(u.fiat_income_inr),
    fiat_income_npr_cents: cents(u.fiat_income_npr),
    fiat_withdrawn_inr_cents: cents(u.fiat_withdrawn_inr),
    fiat_withdrawn_npr_cents: cents(u.fiat_withdrawn_npr),
    fiat_balance_inr_cents: cents(u.fiat_balance_inr),
    fiat_balance_npr_cents: cents(u.fiat_balance_npr),
    nexa_income_paid: u.nexa_income_paid,
    nexa_income_pending: u.nexa_income_pending,
    subscription_nexa: u.subscription_nexa,
    nexa_total: u.nexa_total,
    wd_requests: u.wd_requests,
    wd_requested_cents: cents(u.wd_requested_amount),
    wd_pending_count: u.wd_pending_count,
    wd_pending_cents: cents(u.wd_pending_amount),
    wd_released_cents: cents(u.wd_released_amount),
    wd_rejected_cents: cents(u.wd_rejected_amount),
    direct_paid_orders: u.direct_paid_orders,
    direct_inactive: u.direct_inactive,
    direct_bought_npr_cents: cents(u.direct_bought_npr),
    direct_bought_usdt_cents: cents(u.direct_bought_usdt),
    direct_nexa_bought: u.direct_nexa_bought,
    direct_fiat_income_inr_cents: cents(u.direct_fiat_income_inr),
    direct_nexa_income: u.direct_nexa_income,
    network_paid_orders: u.network_paid_orders,
    network_inactive: u.network_inactive,
    network_bought_npr_cents: cents(u.network_bought_npr),
    network_bought_usdt_cents: cents(u.network_bought_usdt),
    network_nexa_bought: u.network_nexa_bought,
    network_fiat_income_inr_cents: cents(u.network_fiat_income_inr),
    network_nexa_income: u.network_nexa_income,
    earns_no_buy: !!u.earns_no_buy,
    bought_no_referral: !!u.bought_no_referral,
    // Referral PowerUp (additive export fields — absent on pre-M6 exports)
    powerup_level: typeof u.powerup_level === 'number' ? u.powerup_level : 0,
    powerup_dro_count: u.powerup_dro_count ?? 0,
    powerup_nro_count: u.powerup_nro_count ?? 0,
    is_merchant: !!u.is_merchant,
    merchant_status: u.merchant_status ?? null,
    orders: ordersByUser.get(u.user_id) ?? [],
    in_nexamine: false, // recomputed below (and on every sync)
    synced_at: new Date(),
  }));

  // ---- rebuild ancestor_ids / root_id / earners / directs_turnover ----
  const byId = new Map(docs.map((d) => [d._id, d]));
  const children = new Map();
  for (const d of docs) {
    if (d.parent_id && byId.has(d.parent_id)) {
      if (!children.has(d.parent_id)) children.set(d.parent_id, []);
      children.get(d.parent_id).push(d);
    } else if (d.parent_id) {
      d.parent_id = null; // orphan — referrer outside the exported set
    }
  }
  const income = (d) =>
    d.fiat_income_inr_cents + d.fiat_income_npr_cents + d.nexa_income_paid + d.nexa_income_pending;
  const roots = docs.filter((d) => !d.parent_id);
  for (const root of roots) {
    const stack = [[root, false]];
    while (stack.length) {
      const [node, done] = stack.pop();
      const kids = children.get(node._id) ?? [];
      if (!done) {
        const parent = node.parent_id ? byId.get(node.parent_id) : null;
        node.depth = parent ? parent.depth + 1 : 0;
        node.root_id = root._id;
        node.ancestor_ids = parent ? [...parent.ancestor_ids, parent._id] : [];
        stack.push([node, true]);
        for (const k of kids) stack.push([k, false]);
      } else {
        let dirEarn = 0, netEarn = 0, dirTurn = 0, dirTurnU = 0, dirTurnN = 0;
        for (const k of kids) {
          if (income(k) > 0) dirEarn += 1;
          netEarn += (income(k) > 0 ? 1 : 0) + k.network_earners;
          // turnover is cumulative per node — only children are disjoint
          dirTurn += k.turnover_cents;
          dirTurnU += k.turnover_usdt_cents ?? 0;
          dirTurnN += k.turnover_npr_cents ?? 0;
        }
        node.direct_earners = dirEarn;
        node.network_earners = netEarn;
        node.directs_turnover_cents = dirTurn;
        node.directs_turnover_usdt_cents = dirTurnU;
        node.directs_turnover_npr_cents = dirTurnN;
      }
    }
  }

  const client = new MongoClient(uri);
  await client.connect();
  const db = client.db();
  const col = db.collection('nexamarket_members');
  await col.deleteMany({});
  if (docs.length) await col.insertMany(docs, { ordered: false });

  // ---- cross-tag: nexamarket_members.in_nexamine  AND  nexamine_members.in_nexamarket ----
  let tagged = 0;
  const membersCol = db.collection('nexamine_members');
  await membersCol.updateMany({ dataset: 'nexamine' }, { $set: { in_nexamarket: false } });
  if (tag) {
    const mine = await membersCol
      .find({ dataset: 'nexamine' })
      .project({ email: 1, mobile: 1 })
      .toArray();
    const emails = new Set(mine.map((m) => normEmail(m.email)).filter(Boolean));
    const phones = new Set(
      mine.flatMap((m) => {
        const p = normPhone(m.mobile);
        return p ? [p, p.slice(-10)] : [];
      })
    );
    const hitIds = docs
      .filter((d) => {
        const p = normPhone(d.mobile);
        const phoneHit = p ? phones.has(p) || phones.has(p.slice(-10)) : false;
        return (d.email && emails.has(normEmail(d.email))) || phoneHit;
      })
      .map((d) => d._id);
    tagged = hitIds.length;
    if (hitIds.length) {
      await col.updateMany({ _id: { $in: hitIds } }, { $set: { in_nexamine: true } });
      // tag nexamine members present in nexa.market — match back by the
      // same normalized email/phone sets built from nexa users
      const nEmails = new Set(docs.map((d) => normEmail(d.email)).filter(Boolean));
      const nPhones = new Set(
        docs.flatMap((d) => {
          const p = normPhone(d.mobile);
          return p ? [p, p.slice(-10)] : [];
        })
      );
      const mineIds = mine
        .filter((m) => {
          const p = normPhone(m.mobile);
          const phoneHit = p ? nPhones.has(p) || nPhones.has(p.slice(-10)) : false;
          return (m.email && nEmails.has(normEmail(m.email))) || phoneHit;
        })
        .map((m) => m._id);
      if (mineIds.length) {
        await membersCol.updateMany(
          { _id: { $in: mineIds } },
          { $set: { in_nexamarket: true } }
        );
      }
    }
  }

  await Promise.all([
    col.createIndex({ network_size: -1 }),
    col.createIndex({ direct_count: -1 }),
    col.createIndex({ subtree_depth: -1 }),
    col.createIndex({ investment_cents: -1 }),
    col.createIndex({ turnover_cents: -1 }),
    col.createIndex({ direct_investment_cents: -1 }),
    col.createIndex({ indirect_investment_cents: -1 }),
    col.createIndex({ network_investment_cents: -1 }),
    col.createIndex({ net_gain_cents: -1 }),
    col.createIndex({ network_earners: -1 }),
    col.createIndex({ direct_earners: -1 }),
    col.createIndex({ registered_at: 1 }),
    col.createIndex({ activated_at: 1 }),
    col.createIndex({ country: 1 }),
    col.createIndex({ mobile: 1 }),
    col.createIndex({ name_lc: 1 }),
    col.createIndex({ parent_id: 1 }),
    col.createIndex({ ancestor_ids: 1 }),
    col.createIndex({ in_nexamine: 1 }),
    col.createIndex({ nexa_bought: -1 }),
    col.createIndex({ nexa_total: -1 }),
    col.createIndex({ fiat_income_inr_cents: -1 }),
    col.createIndex({ nexa_income_paid: -1 }),
    col.createIndex({ paid_orders: -1 }),
  ]);

  await db.collection('meta').updateOne(
    { _id: `dataset:${DATASET}` },
    {
      $set: {
        label: 'NexaMarket',
        source_file: path.basename(jsonPath),
        generated_at: summary?.generated_at ? new Date(summary.generated_at) : null,
        imported_at: new Date(),
        member_count: docs.length,
      },
    },
    { upsert: true }
  );

  await client.close();
  return { users: docs.length, orders: orders?.length ?? 0, roots: roots.length, tagged };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const jsonPath = process.argv[2];
  if (!jsonPath) {
    console.error('usage: node scripts/import-nexa-users.mjs <export.json>');
    process.exit(1);
  }
  const r = await importNexaUsers(jsonPath);
  console.log(
    `imported ${r.users} nexa users (${r.orders} orders, ${r.roots} roots, ` +
      `${r.tagged} also in nexamine) -> mongodb (${DATASET})`
  );
}
