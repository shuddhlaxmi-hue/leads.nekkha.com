import type { Member } from '@/lib/db';
import { getDownlineTree, type DownlineTree } from '@/lib/views';
import { fmtMoney } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import { moneyCls, cntCls } from './bits';

const MAX_DEPTH = 10;

// One tree row + its children. <details> gives free client-side expand/collapse.
function TreeNode({ node, tree, base, rel }: {
  node: Member; tree: DownlineTree; base: QueryParams; rel: number;
}) {
  const kids = tree.byParent.get(node._id) ?? [];
  const total = tree.totals.get(node._id) ?? node.direct_count;
  const hidden = total - kids.length;
  const hasMoreLevels = rel === MAX_DEPTH && node.direct_count > 0;

  const row = (
    <div className="trrow">
      <a className="mlink" href={hrefFor(base, { m: node._id, ms: undefined, mp: undefined })}>
        <span className="nm">{node.name || '—'}</span>
        <span className="uid">{node._id} · L{rel}</span>
      </a>
      <span className={cntCls(node.direct_count)}>{node.direct_count}D</span>
      <span className={cntCls(node.network_size)}>{node.network_size.toLocaleString('en-IN')}N</span>
      <span className={moneyCls(node.investment_cents)}>${fmtMoney(node.investment_cents)}</span>
      <span className={moneyCls(node.turnover_cents)}>${fmtMoney(node.turnover_cents)}T</span>
    </div>
  );

  const more = (hidden > 0 || hasMoreLevels) && (
    <a className="trmore" href={hrefFor(base, { m: node._id, mp: undefined })}>
      {hasMoreLevels && !hidden ? `▸ open deeper tree →`
        : `… +${(hidden || node.direct_count).toLocaleString('en-IN')} more — open ${node.name || node._id}'s tree →`}
    </a>
  );

  if (!kids.length && !more) return <div className="trleaf">{row}</div>;
  return (
    <details className="trn" open={rel <= 2}>
      <summary>{row}</summary>
      <div className="trkids">
        {kids.map((k) => <TreeNode key={k._id} node={k} tree={tree} base={base} rel={rel + 1} />)}
        {more}
      </div>
    </details>
  );
}

export async function TreeView({ m, base }: { m: Member; base: QueryParams }) {
  const tree = await getDownlineTree(m, MAX_DEPTH);
  const top = tree.byParent.get(m._id) ?? [];
  if (!top.length) return <div className="empty">No downline — is member ke neeche koi nahi hai.</div>;
  return (
    <div className="dtree">
      <div className="trhead">
        <span className="dim">Directs</span>
        <span className="dim">Directs · Network · Invested · Turnover — sorted by network size, {MAX_DEPTH} levels deep</span>
      </div>
      {top.map((k) => <TreeNode key={k._id} node={k} tree={tree} base={base} rel={1} />)}
      {(tree.totals.get(m._id) ?? 0) > top.length && (
        <a className="trmore" href={hrefFor(base, { m: m._id, ms: 'directs', mp: undefined })}>
          … +{((tree.totals.get(m._id) ?? 0) - top.length).toLocaleString('en-IN')} more directs — full list →
        </a>
      )}
      {tree.truncated && (
        <div className="dim trnote">Showing first {tree.rendered.toLocaleString('en-IN')} nodes — kisi member pe drill karke uska subtree dekho.</div>
      )}
    </div>
  );
}
