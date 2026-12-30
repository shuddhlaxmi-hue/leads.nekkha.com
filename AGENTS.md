# AGENTS.md — leads.nekkha.com

> **Canonical agent file.** This is the ONLY agent policy file in this repo. All agents (Devin, Claude Code, Codex, Cursor, Windsurf) read this file. Never recreate `CLAUDE.md` or any other duplicate policy file.

Internal analytics dashboard for the NEXA Mine member tree. Read-only; data is a static import.

---

## Project Identity

**leads.nekkha.com** is a single-page Next.js app that renders the NEXA Mine referral tree (~26K members) from an imported xlsx. One route (`/`), everything driven by URL query params — no API routes, no auth, no client state beyond the URL. Deployed to Vercel.

---

## Communication Language

- Always talk to the user in Hinglish (Hindi + English mixed, written in Roman script), regardless of the language the request comes in. Code, comments, commit messages, and docs remain in English unless explicitly asked otherwise.
- The **Non-Negotiable Rules** and **Verification Checklist** apply to EVERY change.

### CompanySkills — Global Skill Repository

**GitHub**: `https://github.com/nekkha/CompanySkills` → clone once globally at `~/Documents/CompanySkills`, keep with `git pull`. All skills are global — never install per project. Browse `~/Documents/CompanySkills/INDEX.md`.

---

## Where to Look — Quick Index

| You're working on… | Read this first |
|---|---|
| Any UI change | `src/app/page.tsx` (chrome only) + the component under `src/components/members/` |
| Quick tabs / segments | `VIEWS` in `src/components/members/shared.ts` — ONE list drives tabs AND popup segment pills |
| Filters / query params | `src/lib/views.ts` → `buildWhere`, `SORTS`, `SEGMENTS`, `RATIOS` |
| Tree metrics / data model | `Member` type in `src/lib/db.ts` + `allowed-emails.txt            # LOGIN ALLOWLIST — one email per line; add a line,
                              #   commit+deploy → that Google account gets access
scripts/import-xlsx.mjs` (nexamine) / `scripts/import-nexa-users.mjs` (nexamarket) |
| NexaMarket extras (NEXA/fiat/orders) | optional fields on `Member` + `src/components/members/NexaExtras.tsx` |
| Cross-dataset badges | `CrossTag` in `bits.tsx` (`in_nexamine`/`in_nexamarket`, recomputed per sync) |
| Styling / theme | `src/app/globals.css` — Design Tokens + Component Class Map below |
| Phone / money / date formatting | `src/lib/format.ts` (DIAL map for country codes) |
| Client nav / skeleton UX | `src/components/nav-client.tsx` + `ResultsSkeleton` |
| Turnover math | **Business Logic → Turnover (never sum subtree turnovers)** below |
| What MUST be done before "done" | Non-Negotiable Rules + Verification Checklist below |

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16.5.3 App Router + React 19, TypeScript strict |
| Rendering | Server Components + `force-dynamic`; Suspense-keyed results area |
| DB | MongoDB via `mongodb` driver — local docker `zoom_mongo`, db `leads_nekkha`. **Two dedicated collections**: `nexamine_members` (static xlsx import) + `nexamarket_members` (6h API sync). Vercel = `MONGODB_URI` |
| Styling | Plain CSS in `globals.css` — no framework, no styled-components |
| Import | `allowed-emails.txt            # LOGIN ALLOWLIST — one email per line; add a line,
                              #   commit+deploy → that Google account gets access
scripts/import-xlsx.mjs` (xlsx → `nexamine_members`) · `scripts/sync-nexamarket.mjs` (nexa.market API → xlsx → `nexamarket_members`, every 6h via cron — **onboarded users only**) |
| Tests | **No test runner** — verification is curl + `tsc` + build (see Verification) |

---

## Commands

| Task | Command |
|---|---|
| Dev (hot reload) | `npx next dev` → auto-picks **:3002** (3000 permanently busy) |
| Prod build | `npm run build` |
| Prod serve (local) | `npx next start -p 3001` — **`npm start` crashes** (defaults to :3000, EADDRINUSE) |
| Typecheck | `npx tsc --noEmit` — must be zero errors |
| Import data (nexamine) | `node allowed-emails.txt            # LOGIN ALLOWLIST — one email per line; add a line,
                              #   commit+deploy → that Google account gets access
scripts/import-xlsx.mjs <file.xlsx>` |
| Sync nexamarket | `npm run sync:nexa` (`node --env-file-if-exists=.env scripts/sync-nexamarket.mjs [export.json]`) — API mode needs `NEXAMARKET_EXPORT_URL` + `NEXAMARKET_EXPORT_KEY` (auto-loaded from `.env` when present); file mode takes a JSON arg. Rebuilds `nexamarket_users.xlsx` + re-imports + cross-tags |
| **Prod cron (6h)** | crontab on EC2 (`ubuntu`): `7 */6 * * * /home/ubuntu/.nvm/versions/node/v20.20.2/bin/node --env-file=/home/ubuntu/leads.nekkha.com/.env /home/ubuntu/leads.nekkha.com/scripts/sync-nexamarket.mjs >> /home/ubuntu/logs/nexa-sync.log 2>&1` — absolute paths only, cron has no nvm PATH; env vars live in server `.env` |
| Build xlsx only | `node scripts/build-nexa-users-xlsx.mjs <export.json> [out.xlsx]` |
| Regenerate PWA icons | `node scripts/generate-pwa-icons.js` (sharp → public/icons/*) |
| Collection rename | `node scripts/migrate-collections.mjs` — idempotent `members`→`nexamine_members`, `nexa_users`→`nexamarket_members` (run once on prod) |
| **Audit DB vs xlsx** | `node scripts/audit-db.mjs` — independently recomputes every metric; must print `ALL METRIC FIELDS MATCH` + 0 issues |
| Health check | `curl -s localhost:3001` |

**Always restart local prod after a build**: `pkill -f 'next start'; nohup npx next start -p 3001 &`. Expect ~30s downtime during rebuild — warn the user or use dev :3002 for iteration.

---

## Deployment & DB Sync — Command Reference

**Production: https://leads.nekkha.com** — AWS EC2 (`ssh nekkha-aws`, 13.207.64.144), code at `~/leads.nekkha.com` (git clone of `git@github.com:shuddhlaxmi-hue/leads.nekkha.com.git`), PM2 app `leads` on **port 4800** (yatra=4600, eduturbo=4700, nekkha=4100, zoom=4200), nginx site `/etc/nginx/sites-available/leads.nekkha.com`, Let's Encrypt cert (auto-renews).

| Task | Command |
|---|---|
| Deploy to prod | `npm run prod:deploy` — `git push` → server `git pull && npm ci && build && pm2 restart` (server `.env` is gitignored — survives pulls) |
| SSH to server | `npm run connect` |
| PM2 logs | `npm run pm2:logs` (runs ON the server via ssh or locally on server) |
| Prod DB | Docker `leads_nekkha_mongo` on EC2, bound to `127.0.0.1:27017` only (no auth, not exposed). Volume `leads_nekkha_mongo_data`. |
| DB sync to prod | `docker exec zoom_mongo mongodump --db leads_nekkha --archive=/tmp/d.archive` → `docker cp` out → `scp` → `docker cp` into `leads_nekkha_mongo` → `mongorestore --archive --drop` |
| Server `.env` | `MONGODB_URI=mongodb://127.0.0.1:27017/leads_nekkha` (rsync excludes `.env` — server keeps its own) |
| Auth env | `AUTH_SECRET` (session JWT signing) · `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (shared OAuth client with nexa.market) · `APP_ORIGIN=https://leads.nekkha.com` (OAuth redirect base — the URI must be allowed in the Google console) |

SSH to `nekkha-aws` is intermittently flaky — retry the command if it times out.

---

## Repo Layout

```
src/
  app/
    page.tsx            # Route + page chrome only (~145 lines): topbar, quick tabs,
                        #   search/filter bar, chips, Suspense<Results>, marquee.
                        #   ALL presentational components live elsewhere.
    globals.css         # Entire theme — see Design Tokens below
    layout.tsx          # Metadata only ("NEXA Mine — Member Intelligence")
    loading.tsx         # Hard-refresh skeleton
    login/page.tsx      # Public Google sign-in page (dark theme, ?e= error banner)
    api/auth/login/route.ts    # GET — start Google OAuth (state cookie + ?next passthrough)
    api/auth/callback/route.ts # GET — code exchange + tokeninfo verify + allowlist check
    api/auth/logout/route.ts   # GET — clear session cookie
  proxy.ts            # Next 16 middleware — whole-site Google-login gate
  lib/
    auth.ts             # allowlist (allowed-emails.txt, 60s re-read), jose session
                        #   JWT sign/verify, cookie config, appOrigin
    db.ts               # Mongo client, DATASETS registry, Member type,
                        #   nexamineCol/nexamarketCol, colFor(dataset)
    views.ts            # Query model: QueryParams, SEGMENTS, RATIOS, SORTS, buildWhere,
                        #   runQuery, datasetStats, getMember/getAncestors/getDownline
    format.ts           # fmtMoney/fmtDate/fmtPhone, DIAL map (country→code), tel/wa hrefs
  components/
    fields.tsx          # CLIENT ('use client'): Select (custom dropdown + search),
                        #   DateField (calendar popup), Hint (centered info popup)
    nav-client.tsx      # CLIENT: NavInterceptor (all internal links/GET forms →
                        #   router.push) + TabsScroller (active tab → scrollIntoView)
    PwaRegister.tsx     # CLIENT: registers /sw.js on load (prod only)
    InstallPrompt.tsx   # CLIENT: beforeinstallprompt → install banner
    members/
      shared.ts         # hrefFor, VIEWS (single source for tabs+segments), viewOn,
                        #   viewPatch, FILTER_KEYS, filterLabel
      icons.tsx         # Phone/Wa/Mail/Search/Filter inline SVGs (currentColor)
      bits.tsx          # Count, Money, Stat, PhoneCell, MemberName, moneyCls/cntCls
      MemberTable.tsx   # SortTh + MainTable (desktop table)
      MemberCard.tsx    # Mobile card (2-col stats: left=counts, right=money)
      Pager.tsx         # Floating pill pagination
      FilterPopup.tsx   # FSec accordion + F field wrapper + full-page filter form
      MemberModal.tsx   # member popup (Overview / Direct Referral / Full Network
                        #   [+ Orders for nexamarket: ms=orders])
      NexaExtras.tsx    # nexamarket-only popup blocks: NexaStats groups +
                        #   NexaOrdersHistory (paid + rejected/unpaid orders)
      TreeView.tsx        # TreePopup — full-screen ?t=<id> overlay, builds react-d3-tree datum
      TreeChart.tsx       # CLIENT: react-d3-tree chart (dynamic ssr:false), foreignObject node cards
      ResultsSkeleton.tsx  # Shimmer fallback inside the Suspense boundary
public/
  manifest.json         # PWA manifest (icons under public/icons/, standalone)
  sw.js                 # hand-written service worker (app-shell + runtime caches,
                        #   offline fallback; never caches /api, /_next, RSC payloads)
  offline.html          # offline fallback page for navigations
  icons/                # PWA PNGs — icon-192/512 + maskable-192/512 ("LEAD" glyph)
  apple-touch-icon.png  # iOS home-screen icon
allowed-emails.txt            # LOGIN ALLOWLIST — one email per line; add a line,
                              #   commit+deploy → that Google account gets access
scripts/import-xlsx.mjs       # nexamine importer — ancestor_ids + subtree aggregates
scripts/import-nexa-users.mjs # nexamarket importer — Member-shaped docs + embedded
                              #   orders[] + cross-tagging both directions
scripts/build-nexa-users-xlsx.mjs # export JSON → nexamarket_users.xlsx (Users/Orders/Summary)
scripts/sync-nexamarket.mjs   # the 6h cron entry: API/file → xlsx → Mongo → tags
scripts/migrate-collections.mjs # one-time idempotent collection renames
```

**Rule:** `page.tsx` stays thin — new UI goes into `src/components/members/`, never inline back into the page.

---

## The Big Picture

Two dataset pipelines, one UI layer:

- **nexamine** — static xlsx → `import-xlsx.mjs` builds the tree and **precomputes every subtree aggregate** → `nexamine_members`.
- **nexamarket** — every 6h: `sync-nexamarket.mjs` calls `GET /api/internal/nexa-users-export` on nexa.market (CRON_SECRET auth) → rebuilds `nexamarket_users.xlsx` → `import-nexa-users.mjs` writes Member-shaped docs (+nexa extras + embedded `orders[]` history) to `nexamarket_members` and **cross-tags both collections** (`in_nexamine`/`in_nexamarket`, matched by normalized email OR phone — full or last-10-digit).

`colFor(dataset)` picks the collection → `views.ts` translates URL params into one filter/sort/paginate query → server components render table (desktop) or cards (mobile). Member modal drills down via `ancestor_ids` (breadcrumb) and `parent_id`/`ancestor_ids` (lists); nexamarket adds an `ms=orders` tab rendering the embedded order history (paid + rejected/unpaid). `age_years` (nexamarket) comes from the export's `User.dateOfBirth` → `minAge`/`maxAge` range filter in the popup's More filters section.

### URL params (entire app state — every URL is shareable)

`tab` dataset · `q` search · `seg` segment · `sort`+`dir`+`top` · `minInv/maxInv/minTurn/minNet/maxNet/minDir/minDirInv/minIndInv` ranges · `minAge/maxAge` member age (nexamarket only — from `User.dateOfBirth` via export) · `ratio` · `act` · `country` · `em`/`email` · `parent` (direct children of ID) · `upline` (any-level subtree of ID) · `jfrom/jto/afrom/ato` date ranges · `page` · `f=1` filter popup open · `m`/`ms`/`mp` modal member/tab/page (`ms=orders` is nexamarket-only) · `t` standalone full-screen tree popup (layers above the modal — `t` + `m` can coexist). Extra `seg` values: `earns_no_buy`, `bought_no_referral`, `cross` (present in both platforms — field flips per dataset).

---

## Business Logic — Core Rules

### Turnover — NEVER sum subtree turnovers (critical, was a real bug)

Each member's `turnover_cents` is **already cumulative over their whole subtree**. Summing descendants' turnovers double-counts every level — this produced a fake $596,810 total once. Correct rules:

- "Network turnover" of a member = their own `turnover_cents`. Never aggregate.
- Disjoint safe metric = `directs_turnover_cents` (sum of direct children's turnovers — their subtrees don't overlap).
- Dataset total turnover = sum of **roots'** turnovers only (≈ $34,790 for nexamine: BKJ $34,440 + Amit babu $350). NOT a column sum.
- `network_investment_cents` is safe to display — real investments are disjoint across members.

### Metric semantics

- `investment_cents` — member's own investment. `turnover_cents` — cumulative business below (incl. self share).
- `net_gain_cents` = turnover − investment (can be negative → render red `.neg`).
- `direct_investors`/`indirect_investors` — counts of downline members with investment > 0, direct vs deeper.
- `direct_earners`/`network_earners` — downline members with turnover > 0.
- `parent_id` = direct upline; `ancestor_ids` = full upline chain (drill-down + "in network of" filter).
- `depth` = level from root; `subtree_depth` = max levels below the member.
- **Dates stored as UTC wall-time** — `Date.UTC(...)` of the xlsx's `dd-mm-yyyy` fields. `fmtDate` renders via `toISOString()` and the date filters parse `YYYY-MM-DD` as UTC — all three must stay UTC-consistent. Parsing into local time once shifted ~1,045 rows a day back.

### Metric semantics — nexamarket mapping

`investment_cents` = own bought **INR** (per-currency fields keep NPR/USDT/USDC); `turnover_cents` = own + network INR bought (still cumulative — never sum); `activated_at` = first paid order date; "earners" = members with referral income > 0 (fiat + NEXA); "investors" = buyers. All nexa_* fields are raw NEXA integers; all *_cents fields are fiat cents; `₹` prefix for INR, `NPR`/`USDT` spelled out. PowerUp extras: `powerup_level` (0–5), `powerup_dro_count`/`powerup_nro_count` (qualified-order counts), `is_merchant`/`merchant_status` — additive export fields, default 0/false on pre-powerup exports; `seg=powerup` (L1+) and `seg=merchants` segments.

### Known-good numbers (sanity check after any data/query change)

**nexamine:** 26,287 members · 459 investors · 214 earners · 62 countries · $63,220 invested · $34,790 turnover · 156 no-email · BKJ (`BHQ2PD`): 23 directs, 20,157 network, 209 net earners · Oct-2025 joins 5,938.

**Auth gate (2026-12-29):** whole site sits behind `src/proxy.ts` — every path except `/login`, `/api/auth/*`, `/_next/*`, favicons/manifest redirects to `/login` without a valid session. Login = Google OAuth on the shared nexa.market client → callback verifies `id_token` via Google tokeninfo + checks `allowed-emails.txt` → sets a 30-day jose HS256 httpOnly cookie (`leads_session`). Removing an email from the list locks the account out within 60s (file re-read) even with a live cookie. The 6h sync cron hits Mongo directly (no HTTP) so it is unaffected.

**nexamarket** (2026-12-28 sync): 1,865 users · 1,109 buyers · 6,357 orders (3,552 paid / 2,805 rejected) · ₹27.87L INR bought · 41.76B NEXA bought · 38 earns-no-buy · 854 bought-no-referral · 422 also in nexamine / 396 nexamine members in market.

---

## Design Tokens (theme)

All styling in `globals.css`. Dark theme:

| Token | Color | Usage |
|---|---|---|
| `--bg` | `#0b0e13` | page background (`theme-color` meta matches) |
| `--panel`/`--panel2` | `#12161d` / `#171c26` | cards, table header, popups |
| `--line` | `#232a36` | borders, dividers |
| `--txt` / `--dim` | `#e8eaf0` / `#8a94a6` | primary / muted text |
| `--acc` | `#f2c14e` (yellow) | **counts**: directs, network, depth, earners, investors counts; active states |
| `--pos` | `#3ecf8e` (green) | **money**: invested, turnover, inv. $, positive net gain |
| `--neg` | `#e5534b` (red) | negative net gain |
| `--dt` | `#6ea8fe` (blue) | **dates**, links, email, tel icon |
| `.dim` | gray | any zero value — 0 counts and $0 always gray |
| `--wa` | `#25d366` | WhatsApp icon |

**Color convention (user-specified, apply everywhere):** money→green, counts/sizes→yellow, dates→blue, zero→gray, negative→red. Helpers: `moneyCls()`/`cntCls()`/`Count`/`Money`/`Stat` in `bits.tsx` — use them, don't hand-write colors.

### Component class map

`.topbar>.tabs` dataset tabs (no page title — user removed it) · `.qtabs>.qtab` quick view tabs (scrollable, `.on` accent) · `.filterbar` search + `.filterbtn` funnel w/ `.fcount` badge · `.achip` removable filter chips · `.tablewrap>table` desktop table (`.num` right-align, `.sorted` col, `.badge.inv/.noinv`) · `.cards>.mcard` mobile cards — `.mc-stats` = two `.mcol` columns (**left=counts, right=money** — hard split, never `count · $` merged cells), cells grouped into `.mgrp` blocks with `.mgh` headings (Network / Investors / Earners | Money / Downline $) · `.mstats` modal stat grid (same 2-col split) · `.pager` slim full-width fixed bar (above marquee, `.info` hidden on mobile) · `.marquee` fixed bottom stats strip (dataset totals, NOT filtered — 6× duplicated `.mqitem` for CSS loop) · `.overlay.dark` full-page overlay → `.fpop` filter popup (720px, sticky `.fpop-actions`) / `.mmodal` member modal · `.fsec` accordion section (`.on`+`.fbadge` when non-default) · `.fgrid` 2-col field grid, `.span2` full width · `.sel`/`.datef` custom dropdown/date field · `.hint-pop` centered hint popup (big text + dashed `.ex` example block) · `.mtabs` modal tabs · `.crumb` upline breadcrumb · `.skl` skeleton shimmer · `.mcol` explicit two-column stat split.

### Layout conventions (user-specified — do not regress)

- **Mobile-first card view** under `720px`: `.tablewrap{display:none}` scoped so `.mmodal .tablewrap` still shows (a global hide once broke modal tables).
- Stats split: **left column = counts, right column = money**. Count and amount are separate cells — never `144 · $20,080`.
- Pager floats above marquee (12px gap); page bottom padding `110px`.
- Header has NO title — just dataset tabs, tight padding.
- Marquee shows FIXED dataset totals regardless of filters.
- Hints are centered popups with big text + an Example block — every filter field gets `hint` + `example`.
- Labels spelled out: "No Investment Yet Earned", "No Investment No Earn" (never abbreviated).
- Segments === quick tabs: both render `VIEWS` — add a view in ONE place (`shared.ts`), never fork the lists.

---

## Code Conventions

- **All state in URL params** — `hrefFor(base, patch)` merges params; `''`/`undefined` removes a key. Navigation is ordinary `<a href>` + GET forms; `NavInterceptor` converts them to `router.push` client-side so chrome persists.
- **Server-first** — only `fields.tsx` and `nav-client.tsx` are client components. Everything in `members/` is a server component (Modal is `async`).
- **Money in integer cents** — `*_cents` fields; format via `fmtMoney`. Never floats.
- **`@/` path alias**, TypeScript strict — `npx tsc --noEmit` must pass clean.
- **Search form must re-emit active filters** as hidden inputs (else searching silently resets filters).
- Phones render via `fmtPhone`/`telHref`/`waHref` with the `DIAL` country→code map; 10-digit unknown-country numbers get the `+91` fallback.
- Compact code, no comments unless asked. No `any`. No secrets/`.env` commits.

---

## Documentation Policy

- Update this file in the same session when conventions, structure, params, or numbers change.
- `README.md` covers setup + `MONGODB_URI`; keep it in sync with commands/env changes.
- This project has no `docs/` tree or release-notes requirement — keep it proportional; if a `docs/` folder is introduced later, adopt the company standard (`docs/chat-history/YYYY-MM-DD-vN.md` + `INDEX.md`, spec-first, `docs/reviews/`).

---

## Non-Negotiable Rules

1. **`npx tsc --noEmit` → zero errors AND `npm run build` → clean** before claiming done.
2. **Never sum `turnover_cents` down a tree** — see Business Logic. Root-only sums for totals.
3. **VIEWS is one list** — quick tabs and popup segments must not diverge.
4. **Color convention** — money green / counts yellow / dates blue / zero gray / negative red, via the `bits.tsx` helpers.
5. **No page reloads** — all navigation through `hrefFor` links/GET forms (NavInterceptor handles them); never `<button onClick=router.push>` when a link works.
6. **Prod is :3001** — always `next start -p 3001`, never `npm start`.
7. `page.tsx` stays thin — components go in `src/components/members/`.
8. Never commit `.env` or dataset files (xlsx/csv are gitignored).

---

## Verification Checklist (run before marking ANY task done)

- [ ] `npx tsc --noEmit` → zero errors; `npm run build` → clean.
- [ ] `curl -s localhost:3001` → 200 after prod restart (`next start -p 3001`).
- [ ] Spot-check a filtered URL end-to-end, e.g. `/?seg=investors&sort=inv&dir=desc` → 459 results; `/?m=BHQ2PD&ms=directs` → modal with 23 rows; `/?f=1` → popup.
- [ ] If metrics/query changed: compare against Known-good numbers above.
- [ ] If a URL param changed: verify `FILTER_KEYS` + `filterLabel` + the search form's hidden inputs cover it.
- [ ] Mobile sanity: card view under 720px; modal lists render (cards, not hidden tables).
- [ ] No test runner exists — verification is manual + curl. If tests are ever added, update this file.
- [ ] `git status` clean of scratch files; README/AGENTS updated if commands/env/structure changed.

---

## Environment Variables

| Var | Where | Purpose |
|---|---|---|
| `MONGODB_URI` | `.env` (gitignored) / Vercel env | Mongo connection string. Local default falls back to `mongodb://localhost:27017` (docker `zoom_mongo`) |
| `NEXAMARKET_EXPORT_URL` | `.env` / server `.env` | nexa.market internal export endpoint for the 6h sync |
| `NEXAMARKET_EXPORT_KEY` | `.env` / server `.env` | shared secret — equals nexa.market's `CRON_SECRET`; sent as `x-cron-secret` + Bearer |
| `NEXAMARKET_EXPORT_FILE` | optional | skip HTTP — sync from a local export JSON |

---

## Git Workflow

- Direct commits on `main` are fine — no PR flow for this repo. No `-i` flags, no config changes, no force-push.
- Commit message: short, "why" focused; do not commit `.env`, `*.xlsx`, `members.db` (all gitignored).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
