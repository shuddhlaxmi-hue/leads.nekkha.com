#!/usr/bin/env node
// NexaMarket → leads sync (the 6-hour cron job).
//
//   1. Fetches the export dataset — from the nexa.market internal API
//      (NEXAMARKET_EXPORT_URL + NEXAMARKET_EXPORT_KEY) or a local JSON file
//      (CLI arg / NEXAMARKET_EXPORT_FILE).
//   2. Rebuilds nexamarket_users.xlsx (kept as the artifact the DB mirrors).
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

export async function syncNexaMarket() {
  const data = await fetchDataset();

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
