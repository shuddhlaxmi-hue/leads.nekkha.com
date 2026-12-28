import { DATASETS, getDataset, type DatasetId } from '@/lib/db';
import { runQuery, datasetStats, SORTS, PAGE_SIZE, type QueryParams } from '@/lib/views';
import { Suspense } from 'react';
import { NavInterceptor, TabsScroller } from '@/components/nav-client';
import { Hint } from '@/components/fields';
import { hrefFor, VIEWS, viewOn, viewPatch, FILTER_KEYS, filterLabel, curSym } from '@/components/members/shared';
import { fiatText } from '@/components/members/bits';
import { SearchIcon, FilterIcon } from '@/components/members/icons';
import { MainTable } from '@/components/members/MemberTable';
import { MemberCard } from '@/components/members/MemberCard';
import { Pager } from '@/components/members/Pager';
import { FilterPopup } from '@/components/members/FilterPopup';
import { MemberModal } from '@/components/members/MemberModal';
import { TreePopup } from '@/components/members/TreeView';
import { ResultsSkeleton } from '@/components/members/ResultsSkeleton';

export const dynamic = 'force-dynamic';

type SP = Promise<Record<string, string | string[] | undefined>>;

// ---------- results (inside Suspense — swaps with skeleton on client nav) ----------

async function Results({ p, dataset }: { p: QueryParams; dataset: DatasetId }) {
  const ds = DATASETS.find((d) => d.id === dataset)!;
  const [res, stats] = await Promise.all([runQuery(dataset, p), datasetStats(dataset)]);
  const sortLabel = p.sort ? SORTS[p.sort]?.label : 'Network size';

  return (
    <>
      <div className="result-meta">
        <span className="count">{res.effectiveTotal.toLocaleString('en-IN')} result{res.effectiveTotal === 1 ? '' : 's'}</span>
        <span className="dim">· sorted by {sortLabel}{res.capped ? ` · top 100 of ${res.total.toLocaleString('en-IN')}` : ''}</span>
      </div>

      {stats.members === 0 ? (
        <div className="empty">No data imported for {ds.label} yet.</div>
      ) : res.rows.length === 0 ? (
        <div className="empty">No members match these filters.</div>
      ) : (
        <>
          <div className="cards">
            {res.rows.map((m) => (
              <MemberCard key={m._id} m={m} p={p} />
            ))}
          </div>
          <MainTable rows={res.rows} p={p} start={(res.page - 1) * PAGE_SIZE} />
        </>
      )}

      <Pager p={p} page={res.page} pageCount={res.pageCount} total={res.total} capped={res.capped} />

      {p.f === '1' && <FilterPopup p={p} countries={res.countries} />}
      {p.m && <MemberModal p={p} dataset={dataset} />}
      {p.t && <TreePopup p={p} dataset={dataset} />}

      <div className="marquee"><div className="track">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="mqitem">
            <span className="mq-dim">{ds.label}</span>{' · '}
            <span className="acc">{stats.members.toLocaleString('en-IN')}</span> members{' · '}
            <span className="pos">{stats.investors.toLocaleString('en-IN')}</span> investors{' · '}
            <span className="dt">{res.countries.length}</span> countries{' · '}
            <span className="pos">{fiatText(dataset, stats.total_inv, stats.total_inv_usdt, stats.total_inv_npr)}</span> invested{' · '}
            <span className="acc">{fiatText(dataset, stats.total_turn, stats.total_turn_usdt, stats.total_turn_npr)}</span> turnover
          </span>
        ))}
      </div></div>
    </>
  );
}

// ---------- page (static chrome — never reloads on navigation) ----------

export default async function Page({ searchParams }: { searchParams: SP }) {
  const raw = await searchParams;
  const p: QueryParams = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === 'string') p[k] = v;

  const dataset = getDataset(p.tab);
  const activeFilters = FILTER_KEYS.filter((k) => p[k] && !(k === 'dir' && !p.sort));

  return (
    <main className="page">
      <header className="topbar">
        <nav className="tabs">
          {DATASETS.map((d) => (
            <a key={d.id} className={`tab ${d.id === dataset ? 'on' : ''}`}
               href={d.id === 'nexamine' ? '/' : `/?tab=${d.id}`}>
              {d.label}
            </a>
          ))}
        </nav>
      </header>

      <nav className="qtabs">
        {VIEWS.map((t) => {
          const on = viewOn(t, p);
          const dir = on && p.dir === 'asc' ? 'asc' : 'desc';
          const nextDir = on ? (dir === 'desc' ? 'asc' : 'desc') : (t.defDir ?? 'desc');
          return (
            <a key={t.id} className={`qtab ${on ? 'on' : ''}`}
               href={hrefFor(p, viewPatch(t, nextDir))}>
              {t.label} {on ? (dir === 'asc' ? '↑' : '↓') : '↓'}
              {t.hint && <Hint text={t.hint} />}
            </a>
          );
        })}
      </nav>

      <section className="filterbar">
        <form className="search-row" method="GET" action="/">
          {dataset !== 'nexamine' && <input type="hidden" name="tab" value={dataset} />}
          {Object.entries(p).map(([k, v]) =>
            v && !['q', 'tab', 'page', 'f', 'm', 'ms', 'mp'].includes(k) ? (
              <input key={k} type="hidden" name={k} value={v} />
            ) : null
          )}
          <input type="search" name="q" placeholder="Search name, ID, mobile, email…" defaultValue={p.q ?? ''} />
          <button className="btn ic" type="submit" aria-label="Search"><SearchIcon /></button>
        </form>
        <a className={`filterbtn ${activeFilters.length ? 'on' : ''}`} href={hrefFor(p, { f: '1' })} aria-label="Filters">
          <FilterIcon />
          {activeFilters.length > 0 && <em className="fcount">{activeFilters.length}</em>}
        </a>
      </section>

      {(activeFilters.length > 0 || p.q) && (
        <div className="activechips">
          {p.q && (
            <a className="achip" href={hrefFor(p, { q: undefined, page: '1' })}>“{p.q}” ✕</a>
          )}
          {activeFilters.map((k) => (
            <a key={k} className="achip" href={hrefFor(p, { [k]: undefined, page: '1' })}>
              {filterLabel(k, p[k]!, curSym(dataset))} ✕
            </a>
          ))}
        </div>
      )}

      <Suspense key={JSON.stringify(p)} fallback={<ResultsSkeleton />}>
        <Results p={p} dataset={dataset} />
      </Suspense>

      <NavInterceptor />
      <Suspense fallback={null}><TabsScroller /></Suspense>
      <a className="logout" href="/api/auth/logout">Sign out</a>
    </main>
  );
}
