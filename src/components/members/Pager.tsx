import { hrefFor, type QueryParams } from './shared';

export function Pager({ p, page, pageCount, total, capped }: {
  p: QueryParams; page: number; pageCount: number; total: number; capped: boolean;
}) {
  if (pageCount <= 1) return null;
  const pages = Array.from({ length: pageCount }, (_, i) => i + 1)
    .filter((n) => n === 1 || n === pageCount || Math.abs(n - page) <= 2)
    .reduce<(number | '…')[]>((acc, n, i, arr) => {
      if (i > 0 && n - (arr[i - 1] as number) > 1) acc.push('…');
      acc.push(n);
      return acc;
    }, []);
  return (
    <div className="pager">
      {page > 1 && <a href={hrefFor(p, { page: String(page - 1) })}>← Prev</a>}
      {pages.map((n, i) =>
        n === '…' ? <span key={`e${i}`} className="dim">…</span>
        : n === page ? <span key={n} className="cur">{n}</span>
        : <a key={n} href={hrefFor(p, { page: String(n) })}>{n}</a>
      )}
      {page < pageCount && <a href={hrefFor(p, { page: String(page + 1) })}>Next →</a>}
      <span className="info">Page {page} of {pageCount}{capped ? ' · top 100 shown' : ''} · {total.toLocaleString('en-IN')} matches</span>
    </div>
  );
}
