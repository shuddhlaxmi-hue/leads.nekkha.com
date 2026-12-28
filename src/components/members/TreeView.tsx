import type { DatasetId, Member } from '@/lib/db';
import { getMember, getDownlineTree, type DownlineTree } from '@/lib/views';
import { fmtPhoneMasked, telHref, waHref } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import { PhoneCell, fiatText, locText } from './bits';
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
        // keep `t` in base so the popup re-roots at this member
        href: hrefFor(base, { t: node._id }),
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
      inv: fiatText(node.dataset, node.investment_cents, node.bought_usdt_cents, node.bought_npr_cents),
      turn: fiatText(node.dataset, node.turnover_cents, node.turnover_usdt_cents, node.turnover_npr_cents),
      phone: node.mobile ? fmtPhoneMasked(node.country, node.mobile) : '',
      tel: node.mobile ? telHref(node.country, node.mobile) : '',
      wa: node.mobile ? waHref(node.country, node.mobile) : '',
      // card click → member detail popup (ms cleared → General Overview)
      href: hrefFor(base, { m: node._id, ms: undefined, mp: undefined }),
    },
    children: children.length ? children : undefined,
  };
}

// Full-screen standalone tree popup — opened via ?t=<member id> from the card
// Tree button or the modal Tree tab. Layers above the member modal; closing
// returns to whatever was underneath (modal or list).
export async function TreePopup({ p, dataset }: { p: QueryParams; dataset: DatasetId }) {
  const m = await getMember(dataset, p.t!);
  if (!m) return null;
  if (m.direct_count === 0) {
    return (
      <div className="overlay dark">
        <div className="tpop">
          <div className="tpop-head">
            <div>
              <div className="mtitle">{m.name || '—'} <span className="uid">{m._id}</span></div>
              <div className="msub">{locText(m)} · Level {m.depth}</div>
            </div>
            <a className="x big" href={hrefFor(p, { t: undefined })}>✕</a>
          </div>
          <div className="empty">No downline — is member ke neeche koi nahi hai.</div>
        </div>
      </div>
    );
  }
  const tree = await getDownlineTree(m, MAX_DEPTH);
  const data = toDatum(m, tree, { ...p }, 0);
  return (
    <div className="overlay dark">
      <div className="tpop">
        <div className="tpop-head">
          <div>
            <div className="mtitle">{m.name || '—'} <span className="uid">{m._id}</span></div>
            <div className="msub">
              {locText(m)} · Level {m.depth} · <span className="acc">{m.direct_count.toLocaleString('en-IN')} directs</span> · <span className="acc">{m.network_size.toLocaleString('en-IN')} network</span>
            </div>
            <div className="msub"><PhoneCell m={m} /></div>
          </div>
          <a className="x big" href={hrefFor(p, { t: undefined })}>✕</a>
        </div>
        <div className="trhead">
          <span className="dim">Drag to pan · scroll to zoom · node click = member detail · node ke edge pe +/− = subtree kholna/band karna · "+N more" = us node ka tree</span>
        </div>
        <TreeChart data={data} />
        {tree.truncated && (
          <div className="dim trnote">Showing first {tree.rendered.toLocaleString('en-IN')} nodes — kisi member pe click karke uska subtree dekho.</div>
        )}
      </div>
    </div>
  );
}
