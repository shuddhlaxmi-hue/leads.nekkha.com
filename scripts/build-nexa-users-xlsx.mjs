#!/usr/bin/env node
// Builds nexamarket_users.xlsx from a nexa.market export JSON
// (produced by nexa.market scripts/export-nexa-users.ts or the
// /api/internal/nexa-users-export endpoint the 6h cron calls).
//
// Sheets:
//   Users   — one row per NexaMarket user (identity, tree, buying, income,
//             withdrawals, direct/network aggregates, segment flags)
//   Orders  — every order incl. rejected/unpaid (powers the popup history)
//   Summary — dataset totals
//
// Usage: node scripts/build-nexa-users-xlsx.mjs <export.json> [out.xlsx]

import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const USER_HEADERS = [
  ['user_id', 'User ID'],
  ['name', 'Name'],
  ['username', 'Username'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['country', 'Country'],
  ['region', 'Region'],
  ['city', 'City'],
  ['referral_code', 'Referral Code'],
  ['wallet_address', 'Wallet Address'],
  ['joined_at', 'Joined At'],
  ['age_years', 'Age'],
  ['blocked', 'Blocked'],
  ['onboarded', 'Onboarded'],
  ['referred_by_id', 'Referred By ID'],
  ['referred_by_name', 'Referred By Name'],
  ['depth', 'Depth'],
  ['direct_referrals', 'Direct Referrals'],
  ['network_size', 'Network Size'],
  ['network_depth', 'Network Depth'],
  ['total_orders', 'Total Orders'],
  ['paid_orders', 'Paid Orders'],
  ['rejected_orders', 'Rejected Orders'],
  ['bought_inr', 'Bought INR'],
  ['bought_npr', 'Bought NPR'],
  ['bought_usdt', 'Bought USDT'],
  ['bought_usdc', 'Bought USDC'],
  ['nexa_bought', 'NEXA Bought'],
  ['first_order_at', 'First Order At'],
  ['last_order_at', 'Last Order At'],
  ['first_paid_order_at', 'First Paid Order At'],
  ['last_paid_order_at', 'Last Paid Order At'],
  ['fiat_income_inr', 'Fiat Income INR'],
  ['fiat_income_npr', 'Fiat Income NPR'],
  ['fiat_withdrawn_inr', 'Fiat Withdrawn INR'],
  ['fiat_withdrawn_npr', 'Fiat Withdrawn NPR'],
  ['fiat_balance_inr', 'Fiat Balance INR'],
  ['fiat_balance_npr', 'Fiat Balance NPR'],
  ['nexa_income_paid', 'NEXA Income Paid'],
  ['nexa_income_pending', 'NEXA Income Pending'],
  ['subscription_nexa', 'Subscription NEXA'],
  ['nexa_total', 'NEXA Total'],
  ['wd_requests', 'WD Requests'],
  ['wd_requested_amount', 'WD Requested Amount'],
  ['wd_pending_count', 'WD Pending Count'],
  ['wd_pending_amount', 'WD Pending Amount'],
  ['wd_released_amount', 'WD Released Amount'],
  ['wd_rejected_amount', 'WD Rejected Amount'],
  ['direct_paid_orders', 'Direct Paid Orders'],
  ['direct_buyers', 'Direct Buyers'],
  ['direct_inactive', 'Direct Inactive'],
  ['direct_bought_inr', 'Direct Bought INR'],
  ['direct_bought_npr', 'Direct Bought NPR'],
  ['direct_bought_usdt', 'Direct Bought USDT'],
  ['direct_nexa_bought', 'Direct NEXA Bought'],
  ['direct_fiat_income_inr', 'Direct Fiat Income INR'],
  ['direct_nexa_income', 'Direct NEXA Income'],
  ['network_paid_orders', 'Network Paid Orders'],
  ['network_buyers', 'Network Buyers'],
  ['network_inactive', 'Network Inactive'],
  ['network_bought_inr', 'Network Bought INR'],
  ['network_bought_npr', 'Network Bought NPR'],
  ['network_bought_usdt', 'Network Bought USDT'],
  ['network_nexa_bought', 'Network NEXA Bought'],
  ['network_fiat_income_inr', 'Network Fiat Income INR'],
  ['network_nexa_income', 'Network NEXA Income'],
  ['earns_no_buy', 'Earns No Buy'],
  ['bought_no_referral', 'Bought No Referral'],
];

const bool = (v) => (v ? 1 : 0);

export function buildNexaUsersXlsx(data, outPath) {
  const { summary, users, orders } = data;

  const userRows = users.map((u) => {
  const row = {};
  for (const [key, label] of USER_HEADERS) {
    const v = u[key];
      row[label] = typeof v === 'boolean' ? bool(v) : v;
    }
    return row;
  });

  const orderRows = orders.map((o) => ({
  'Order ID': o.order_id,
  'User ID': o.user_id,
  'User Name': o.user_name,
  'Created At': o.created_at,
  'Amount': o.amount,
  'Currency': o.currency,
  'Amount Received': o.amount_received,
  'NEXA Amount': o.nexa_amount,
  'Status': o.status,
  'Paid': bool(o.paid),
  'Payment Type': o.payment_type,
    'Transaction ID': o.transaction_id,
    'Has Screenshot': bool(o.has_screenshot),
  }));

  const summaryRows = Object.entries(summary).map(([k, v]) => ({
    Metric: k,
    Value: v,
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(userRows), 'Users');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(orderRows), 'Orders');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summaryRows), 'Summary');
  XLSX.writeFile(wb, outPath);
  return { users: userRows.length, orders: orderRows.length, summary: summaryRows.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const inPath = process.argv[2];
  if (!inPath) {
    console.error('usage: node scripts/build-nexa-users-xlsx.mjs <export.json> [out.xlsx]');
    process.exit(1);
  }
  const outPath = process.argv[3] || path.join(ROOT, 'nexamarket_users.xlsx');
  const data = JSON.parse(readFileSync(inPath, 'utf8'));
  const r = buildNexaUsersXlsx(data, outPath);
  console.log(
    `Wrote ${outPath}: ${r.users} users (${USER_HEADERS.length} cols), ` +
      `${r.orders} orders, ${r.summary} summary rows`,
  );
}
