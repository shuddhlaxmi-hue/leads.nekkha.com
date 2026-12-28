#!/usr/bin/env node
// NexaMarket → leads sync (the 6-hour cron job).
//
//   1. Fetches the export dataset — from the nexa.market internal API
//      (NEXAMARKET_EXPORT_URL + NEXAMARKET_EXPORT_KEY) or a local JSON file
//      (CLI arg / NEXAMARKET_EXPORT_FILE).
//   2. Keeps only `onboarded` users (incomplete signups carry no data) and
//      rebuilds nexamarket_users.xlsx (kept as the artifact the DB mirrors).
//   3. Imports everything into the `nexamarket_members` collection and cross-tags
//      both directions (in_nexamine / in_nexamarket) against `members`.
//
// Env:
//   NEXAMARKET_EXPORT_URL   e.g. https://nexa.market/api/internal/nexa-users-export
//   NEXAMARKET_EXPORT_KEY   shared secret → sent as `x-cron-secret` header
//   NEXAMARKET_EXPORT_FILE  skip HTTP, read this JSON file instead
//   MONGODB_URI             mongo connection (default local docker)
//
// Usage:
//   node scripts/sync-nexamarket.mjs [export.json]   # file mode
//   node scripts/sync-nexamarket.mjs                 # API mode (env required)

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildNexaUsersXlsx } from './build-nexa-users-xlsx.mjs';
import { importNexaUsers } from './import-nexa-users.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const JSON_PATH = path.join(ROOT, 'nexa_users_export.json');
const XLSX_PATH = path.join(ROOT, 'nexamarket_users.xlsx');

async function fetchDataset() {
  const file = process.argv[2] || process.env.NEXAMARKET_EXPORT_FILE;
  if (file) {
    console.log(`source: file ${file}`);
    return JSON.parse(readFileSync(file, 'utf8'));
  }
  const url = process.env.NEXAMARKET_EXPORT_URL;
  const key = process.env.NEXAMARKET_EXPORT_KEY;
  if (!url || !key) {
    throw new Error(
      'set NEXAMARKET_EXPORT_URL + NEXAMARKET_EXPORT_KEY, or pass a JSON file / NEXAMARKET_EXPORT_FILE'
    );
  }
  console.log(`source: ${url}`);
  const res = await fetch(url, {
    headers: { 'x-cron-secret': key, authorization: `Bearer ${key}`, accept: 'application/json' },
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`export API failed: HTTP ${res.status} ${await res.text()}`);
  return res.json();
}

// Only onboarded nexa.market users belong in the directory — the rest are
// incomplete signups with no orders, no tree position and no income.
function filterOnboarded(data) {
  const users = (data.users || []).filter((u) => u.onboarded === true);
  const keep = new Set(users.map((u) => u.user_id));
  const orders = (data.orders || []).filter((o) => keep.has(o.user_id));
  const r2 = (n) => Math.round(n * 100) / 100;
  const sum = (f) => users.reduce((a, u) => a + (u[f] || 0), 0);
  const cnt = (f) => users.filter((u) => u[f]).length;
  data.summary = {
    ...data.summary,
    total_users: users.length,
    total_buyers: users.filter((u) => u.paid_orders > 0).length,
    total_orders: orders.length,
    total_paid_orders: sum('paid_orders'),
    total_rejected_orders: sum('rejected_orders'),
    total_bought_inr: r2(sum('bought_inr')),
    total_bought_npr: r2(sum('bought_npr')),
    total_bought_usdt: r2(sum('bought_usdt')),
    total_nexa_bought: sum('nexa_bought'),
    total_nexa_income_paid: sum('nexa_income_paid'),
    total_fiat_income_inr: r2(sum('fiat_income_inr')),
    total_fiat_income_npr: r2(sum('fiat_income_npr')),
    total_fiat_withdrawn_inr: r2(sum('fiat_withdrawn_inr')),
    total_wd_requests: sum('wd_requests'),
    total_wd_pending_amount: r2(sum('wd_pending_amount')),
    users_earns_no_buy: cnt('earns_no_buy'),
    users_bought_no_referral: cnt('bought_no_referral'),
  };
  data.users = users;
  data.orders = orders;
  return data;
}

export async function syncNexaMarket() {
  const data = filterOnboarded(await fetchDataset());
  console.log(`onboarded only: ${data.users.length} users / ${data.orders.length} orders`);

  writeFileSync(JSON_PATH, JSON.stringify(data));
  const x = buildNexaUsersXlsx(data, XLSX_PATH);
  console.log(`xlsx: ${x.users} users, ${x.orders} orders`);

  const r = await importNexaUsers(JSON_PATH);
  console.log(
    `mongo: ${r.users} users (${r.orders} orders, ${r.roots} roots, ` +
      `${r.tagged} also in nexamine)`
  );
  return r;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  syncNexaMarket()
    .then(() => console.log('sync complete'))
    .catch((err) => {
      console.error(`sync failed: ${err.message}`);
      process.exit(1);
    });
}
