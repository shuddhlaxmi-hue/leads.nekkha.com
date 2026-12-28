import type { Member } from '@/lib/db';
import { getDataset } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { hrefFor, curSym, type QueryParams } from './shared';
import { Count, Fiat, PhoneCell, MemberName, hasBought, FiatStack } from './bits';

export function SortTh({ k, label, p, num }: { k: string; label: string; p: QueryParams; num?: boolean }) {
  const active = p.sort === k;
  return (
    <th className={`${num ? 'num' : ''} ${active ? 'sorted' : ''}`}>
      <a href={hrefFor(p, { sort: k, dir: active && p.dir !== 'asc' ? 'asc' : 'desc', page: '1' })}>
        {label}{active ? (p.dir === 'asc' ? ' ↑' : ' ↓') : ''}
      </a>
    </th>
  );
}

export function MainTable({ rows, p, start }: { rows: Member[]; p: QueryParams; start: number }) {
  const cur = curSym(getDataset(p.tab));
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            <th className="num">#</th>
            <SortTh k="name" label="Member" p={p} />
            <th>Phone</th>
            <SortTh k="inv" label="Invested" p={p} num />
            <SortTh k="turn" label="Turnover" p={p} num />
            <SortTh k="directs" label="Directs" p={p} num />
            <SortTh k="dir_inv" label="Dir. Investors" p={p} num />
            <SortTh k="ind_inv" label="Ind. Investors" p={p} num />
            <SortTh k="earn_dir" label="Dir. Earners" p={p} num />
            <SortTh k="earn_net" label="Net. Earners" p={p} num />
            <SortTh k="network" label="Network" p={p} num />
            <SortTh k="netinv" label={`Net Inv.${getDataset(p.tab) === 'nexamarket' ? '' : ` ${cur}`}`} p={p} num />
            <SortTh k="depth" label="Depth" p={p} num />
            <SortTh k="joined" label="Joined" p={p} />
            <SortTh k="activated" label="Activated" p={p} />
          </tr>
        </thead>
        <tbody>
          {rows.map((m, i) => (
            <tr key={m._id}>
              <td className="num dim">{start + i + 1}</td>
              <td className="m-name"><MemberName m={m} p={p} /></td>
              <td><PhoneCell m={m} /></td>
              <td className="num">
                {hasBought(m)
                  ? <span className="badge inv"><FiatStack dataset={m.dataset} inr={m.investment_cents} usdt={m.bought_usdt_cents} npr={m.bought_npr_cents} /></span>
                  : <span className="badge noinv">0</span>}
              </td>
              <td className="num"><Fiat m={m} inr={m.turnover_cents} usdt={m.turnover_usdt_cents} npr={m.turnover_npr_cents} /></td>
              <td className="num"><Count n={m.direct_count} /></td>
              <td className="num">
                {m.direct_investors > 0
                  ? <><span className="acc">{m.direct_investors}</span> · <span className="pos"><FiatStack dataset={m.dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} /></span></>
                  : <span className="dim">—</span>}
              </td>
              <td className="num">
                {m.indirect_investors > 0
                  ? <><span className="acc">{m.indirect_investors}</span> · <span className="pos"><FiatStack dataset={m.dataset} inr={m.indirect_investment_cents}
                      usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                      npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} /></span></>
                  : <span className="dim">—</span>}
              </td>
              <td className="num"><Count n={m.direct_earners} /></td>
              <td className="num"><Count n={m.network_earners} /></td>
              <td className="num"><Count n={m.network_size} /></td>
              <td className="num"><Fiat m={m} inr={m.network_investment_cents} usdt={m.network_bought_usdt_cents} npr={m.network_bought_npr_cents} /></td>
              <td className="num"><Count n={m.subtree_depth} /></td>
              <td className="dt">{fmtDate(m.registered_at)}</td>
              <td className="dt">{fmtDate(m.activated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
