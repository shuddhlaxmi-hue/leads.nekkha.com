import type { Member } from '@/lib/db';
import { getDownlineTree, type DownlineTree } from '@/lib/views';
import { fmtMoney } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import TreeChart, { type TreeDatum } from './TreeChart';

const MAX_DEPTH = 10;

// Build nested react-d3-tree datum from the BFS maps. Children beyond the
// per-parent cap / beyond level 10 become "more" pseudo-nodes that re-root
// the tree at that member when clicked.
function toDatum(node: Member, tree: DownlineTree, base: QueryParams, rel: number): TreeDatum {
  const kids = tree.byParent.get(node._id) ?? [];
  const total = tree.totals.get(node._id) ?? node.direct_count;
  const hidden = total - kids.length;
  const children: TreeDatum[] = kids.map((k) => toDatum(k, tree, base, rel + 1));
  if (hidden > 0 || (rel === MAX_DEPTH && node.direct_count > 0)) {
    children.push({
      name: 'more',
      attributes: {
        more: true,
        count: hidden || node.direct_count,
        // keep ms=dtree from base so the tree re-roots at this member
        href: hrefFor(base, { m: node._id, mp: undefined }),
      },
    });
  }
  return {
    name: node.name || node._id,
    attributes: {
      id: node._id,
      rel,
      directs: node.direct_count.toLocaleString('en-IN'),
      net: node.network_size.toLocaleString('en-IN'),
      inv: fmtMoney(node.investment_cents),
      turn: fmtMoney(node.turnover_cents),
      // click → member detail popup (ms cleared → General Overview)
      href: hrefFor(base, { m: node._id, ms: undefined, mp: undefined }),
    },
    children: children.length ? children : undefined,
  };
}

export async function TreeView({ m, base }: { m: Member; base: QueryParams }) {
  if (m.direct_count === 0) {
    return <div className="empty">No downline — is member ke neeche koi nahi hai.</div>;
  }
  const tree = await getDownlineTree(m, MAX_DEPTH);
  const data = toDatum(m, tree, base, 0);
  return (
    <div className="dtree">
      <div className="trhead">
        <span className="dim">Drag to pan · scroll to zoom · node click = member detail · "+N more" = us node ka tree kholta hai</span>
      </div>
      <TreeChart data={data} />
      {tree.truncated && (
        <div className="dim trnote">Showing first {tree.rendered.toLocaleString('en-IN')} nodes — kisi member pe click karke uska subtree dekho.</div>
      )}
    </div>
  );
}
