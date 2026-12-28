# NEXA Leads — Member Intelligence

Single-page member analytics for referral-tree datasets (NEXA Mine data).

- **Next.js 16** (App Router, server-rendered) + **MongoDB**
- All tree metrics (network size, depth, direct/indirect investors, investment
  sums) are precomputed at import — the dataset is static
- All filters/sorts/searches are URL params — every view is a shareable link

## Commands

```bash
npm install        # deps
npm run import     # members_report.xlsx -> MongoDB (idempotent, rebuilds dataset)
npm run dev        # dev server
npm run build      # production build
```

## Environment

| Var | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/leads_nekkha` | Full URI incl. DB name |

## Production — https://leads.nekkha.com

Deployed on the company AWS EC2 (`ssh nekkha-aws`), PM2 app `leads` on
port **4800**, nginx + Let's Encrypt. MongoDB runs as docker container
`leads_nekkha_mongo` on the same EC2 (localhost-only).

```bash
npm run prod:deploy   # rsync to server + npm ci + build + pm2 restart
npm run connect       # ssh nekkha-aws
npm run pm2:logs      # tail prod logs (run on the server)
```

See `AGENTS.md` → Deployment for the data-sync (mongodump/restore) flow.

## Datasets (top tabs)

- **NexaMine Hacked Data** — imported from `members_report.xlsx`
- **NexaMarket** — placeholder; import another file by adding its dataset id
  to `DATASETS` in `src/lib/db.ts` and running a matching import

## Filters

Small popup (`Filters` button) with selectable combinations:

- **Preset combos** — big network + big direct/indirect investors, small
  network + big investors, turnover ≈ investment (≥80%), oldest first
- **Segments** — investors only, zero-inv + earned, zero-inv + nothing
- **Sort** — network, directs, direct/indirect investment, own investment,
  turnover, network investment, net gain, depth, joined, activation
- **Top 100** toggle, numeric ranges, activation, country
- Free-text search on name / ID / mobile / email

Click any member name → full-page detail: all stats, upline breadcrumb,
directs / full-network lists with drill-down and pagination.
