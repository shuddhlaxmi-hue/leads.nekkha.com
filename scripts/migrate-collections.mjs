#!/usr/bin/env node
// One-time, idempotent rename: `members` → `nexamine_members`,
// `nexa_users` → `nexamarket_members` (dedicated collections per dataset).
// Safe to re-run — skips when the source collection doesn't exist or the
// target already has data.
//
// Usage: node scripts/migrate-collections.mjs

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { MongoClient } = require('mongodb');

const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/leads_nekkha';

const RENAMES = [
  ['members', 'nexamine_members'],
  ['nexa_users', 'nexamarket_members'],
];

const client = new MongoClient(URI);
await client.connect();
const db = client.db();
const existing = new Set((await db.listCollections().toArray()).map((c) => c.name));

for (const [from, to] of RENAMES) {
  if (!existing.has(from)) {
    console.log(`skip: ${from} does not exist`);
    continue;
  }
  if (existing.has(to) && (await db.collection(to).estimatedDocumentCount()) > 0) {
    console.log(`skip: ${to} already exists with data`);
    continue;
  }
  if (existing.has(to)) await db.collection(to).drop();
  await db.renameCollection(from, to);
  console.log(`renamed: ${from} -> ${to}`);
}

await client.close();
