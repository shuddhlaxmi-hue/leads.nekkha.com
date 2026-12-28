import type { DatasetId } from '@/lib/db';
import { getMember, getAncestors, getDownline, PAGE_SIZE } from '@/lib/views';
import { fmtDate } from '@/lib/format';
import { hrefFor, curSym, type QueryParams } from './shared';
import { StatRow, Count, Fiat, PhoneCell, moneyCls, cntCls, CrossTag, fiatText, hasBought, FiatStack, FIELD_HINTS, locText } from './bits';
import { GrpToggle } from '../fields';
import { MailIcon } from './icons';
import { MemberCard } from './MemberCard';
import { NexaOrdersHistory, NexaStats } from './NexaExtras';

// Full-page member popup — header + breadcrumb stay fixed; tabs:
// General Overview (stat grid), Direct Referral, Full Network (paginated lists),
// Orders (nexamarket only — full order history incl. rejected/unpaid).
export async function MemberModal({ p, dataset }: { p: QueryParams; dataset: DatasetId }) {
  const m = await getMember(dataset, p.m!);
  if (!m) return null;
  const isNexa = dataset === 'nexamarket';
  const cur = curSym(dataset);
  const tab = p.ms === 'directs' || p.ms === 'tree' || (isNexa && p.ms === 'orders') ? p.ms : 'ov';
  const mp = Math.max(1, parseInt(p.mp ?? '1', 10) || 1);
  const ancestors = await getAncestors(dataset, m.ancestor_ids ?? []);
  const downline = tab === 'ov' || tab === 'orders' ? null
    : await getDownline(m, tab, mp, { network_size: -1, investment_cents: -1 });
  const base = { ...p, m: m._id };

  return (
    <div className="overlay dark">
      <div className="mmodal">
        <div className="mhead">
          <div>
            <div className="mtitle">{m.name || '—'} <CrossTag m={m} /> <span className="uid">{m._id}</span></div>
            <div className="msub">
              {locText(m)} · Level {m.depth} · Joined <span className="dt">{fmtDate(m.registered_at)}</span> · Activated <span className="dt">{fmtDate(m.activated_at)}</span>
            </div>
            <div className="msub"><PhoneCell m={m} /></div>
            {m.email && <a className="eml" href={`mailto:${m.email}`}><MailIcon />{m.email}</a>}
          </div>
          <a className="x big" href={hrefFor(p, { m: undefined, ms: undefined, mp: undefined })}>✕</a>
        </div>

        {ancestors.length > 0 && (
          <div className="crumb">
            {ancestors.map((a) => (
              <span key={a._id}>
                <a href={hrefFor(base, { m: a._id, mp: undefined })}>{a.name}</a>
                <span className="dim"> › </span>
              </span>
            ))}
            <span className="cur">{m.name}</span>
          </div>
        )}

        <div className="mtabs">
          <a className={`mtab ${tab === 'ov' ? 'on' : ''}`} href={hrefFor(base, { ms: undefined, mp: undefined })}>
            General Overview
          </a>
          <a className={`mtab ${tab === 'directs' ? 'on' : ''}`} href={hrefFor(base, { ms: 'directs', mp: undefined })}>
            Direct Referral ({m.direct_count.toLocaleString('en-IN')})
          </a>
          <a className={`mtab ${tab === 'tree' ? 'on' : ''}`} href={hrefFor(base, { ms: 'tree', mp: undefined })}>
            Full Network ({m.network_size.toLocaleString('en-IN')})
          </a>
          {isNexa && (
            <a className={`mtab ${tab === 'orders' ? 'on' : ''}`} href={hrefFor(base, { ms: 'orders', mp: undefined })}>
              Orders ({(m.orders?.length ?? 0).toLocaleString('en-IN')})
            </a>
          )}
          <a className="mtab" href={hrefFor(base, { t: m._id })}>
            Tree ⌄
          </a>
        </div>

        {(m.earns_no_buy || m.bought_no_referral) && tab === 'ov' && (
          <div className="activechips" style={{ marginTop: 8 }}>
            {m.earns_no_buy && <span className="achip">Earns Without Buying</span>}
            {m.bought_no_referral && <span className="achip">Bought Without Referral Income</span>}
          </div>
        )}

        {tab === 'ov' ? (
          <div className="nxrows mtop">
            <div className="grp-row"><GrpToggle /></div>
            <details className="mgrp" open>
              <summary className="mgh">Network</summary>
              <div className="mgrp-body">
                <StatRow label="Directs" value={m.direct_count.toLocaleString('en-IN')} cls={cntCls(m.direct_count)}  hint={FIELD_HINTS['directs']}/>
                <StatRow label="Network size" value={m.network_size.toLocaleString('en-IN')} cls={cntCls(m.network_size)}  hint={FIELD_HINTS['network_size']}/>
                <StatRow label="Depth" value={String(m.subtree_depth)} cls={cntCls(m.subtree_depth)}  hint={FIELD_HINTS['depth']}/>
              </div>
            </details>
            <details className="mgrp" open>
              <summary className="mgh">Investors</summary>
              <div className="mgrp-body">
                <StatRow label="Direct" value={isNexa && m.direct_investors > 0
                  ? <>{m.direct_investors.toLocaleString('en-IN')} · <FiatStack dataset={dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} /></>
                  : m.direct_investors.toLocaleString('en-IN')} cls={cntCls(m.direct_investors)}  hint={FIELD_HINTS['dir_investors']}/>
                <StatRow label="Indirect" value={isNexa && m.indirect_investors > 0
                  ? <>{m.indirect_investors.toLocaleString('en-IN')} · <FiatStack dataset={dataset} inr={m.indirect_investment_cents}
                      usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                      npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} /></>
                  : m.indirect_investors.toLocaleString('en-IN')} cls={cntCls(m.indirect_investors)}  hint={FIELD_HINTS['ind_investors']}/>
              </div>
            </details>
            <details className="mgrp" open>
              <summary className="mgh">Earners</summary>
              <div className="mgrp-body">
                <StatRow label="Direct" value={m.direct_earners.toLocaleString('en-IN')} cls={cntCls(m.direct_earners)}  hint={FIELD_HINTS['dir_earners']}/>
                <StatRow label="Network" value={m.network_earners.toLocaleString('en-IN')} cls={cntCls(m.network_earners)}  hint={FIELD_HINTS['net_earners']}/>
              </div>
            </details>
            {isNexa ? (
              <details className="mgrp" open>
                <summary className="mgh">Bought</summary>
                <div className="mgrp-body">
                  <StatRow label="Own bought" value={<FiatStack dataset={dataset} inr={m.investment_cents} usdt={m.bought_usdt_cents} npr={m.bought_npr_cents} />}
                    cls={moneyCls(m.investment_cents + (m.bought_usdt_cents ?? 0) + (m.bought_npr_cents ?? 0))}  hint={FIELD_HINTS['own_bought']}/>
                  <StatRow label="Direct bought" value={<FiatStack dataset={dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} />}
                    cls={moneyCls(m.direct_investment_cents + (m.direct_bought_usdt_cents ?? 0) + (m.direct_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['direct_bought']}/>
                  <StatRow label="Indirect bought" value={<FiatStack dataset={dataset} inr={m.indirect_investment_cents}
                      usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                      npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} />}
                    cls={moneyCls(m.indirect_investment_cents + (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['indirect_bought']}/>
                  <StatRow label="Network bought" value={<FiatStack dataset={dataset} inr={m.network_investment_cents} usdt={m.network_bought_usdt_cents} npr={m.network_bought_npr_cents} />}
                    cls={moneyCls(m.network_investment_cents + (m.network_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['network_bought']}/>
                </div>
              </details>
            ) : (
              <>
                <details className="mgrp" open>
                  <summary className="mgh">Money</summary>
                  <div className="mgrp-body">
                    <StatRow label="Invested" value={<FiatStack dataset={dataset} inr={m.investment_cents} usdt={m.bought_usdt_cents} npr={m.bought_npr_cents} />}
                      cls={moneyCls(m.investment_cents + (m.bought_usdt_cents ?? 0) + (m.bought_npr_cents ?? 0))}  hint={FIELD_HINTS['invested']}/>
                    <StatRow label="Turnover" value={<FiatStack dataset={dataset} inr={m.turnover_cents} usdt={m.turnover_usdt_cents} npr={m.turnover_npr_cents} />}
                      cls={moneyCls(m.turnover_cents + (m.turnover_usdt_cents ?? 0) + (m.turnover_npr_cents ?? 0))}  hint={FIELD_HINTS['turnover']}/>
                    <StatRow label="Net gain" value={`${m.net_gain_cents >= 0 ? '+' : '−'}${fiatText(dataset, Math.abs(m.net_gain_cents), m.network_bought_usdt_cents, m.network_bought_npr_cents)}`}
                      cls={moneyCls(m.net_gain_cents)}  hint={FIELD_HINTS['net_gain']}/>
                  </div>
                </details>
                <details className="mgrp" open>
                  <summary className="mgh">Downline {cur}</summary>
                  <div className="mgrp-body">
                    <StatRow label="Direct inv." value={<FiatStack dataset={dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} />}
                      cls={moneyCls(m.direct_investment_cents + (m.direct_bought_usdt_cents ?? 0) + (m.direct_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['direct_inv']}/>
                    <StatRow label="Indirect inv." value={<FiatStack dataset={dataset} inr={m.indirect_investment_cents}
                        usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                        npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} />}
                      cls={moneyCls(m.indirect_investment_cents + (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['indirect_inv']}/>
                    <StatRow label="Network inv." value={<FiatStack dataset={dataset} inr={m.network_investment_cents} usdt={m.network_bought_usdt_cents} npr={m.network_bought_npr_cents} />}
                      cls={moneyCls(m.network_investment_cents + (m.network_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0))}  hint={FIELD_HINTS['network_inv']}/>
                    <StatRow label="Directs turnover" value={<FiatStack dataset={dataset} inr={m.directs_turnover_cents} usdt={m.directs_turnover_usdt_cents} npr={m.directs_turnover_npr_cents} />}
                      cls={moneyCls(m.directs_turnover_cents + (m.directs_turnover_usdt_cents ?? 0) + (m.directs_turnover_npr_cents ?? 0))}  hint={FIELD_HINTS['directs_turnover']}/>
                  </div>
                </details>
              </>
            )}
            {isNexa && <NexaStats m={m} />}
          </div>
        ) : tab === 'orders' ? (
          <NexaOrdersHistory m={m} />
        ) : (
          <>
            {downline!.rows.length === 0 ? (
              <div className="empty">No {tab === 'directs' ? 'direct referrals' : 'network members'}.</div>
            ) : (
              <>
                <div className="cards">
                  {downline!.rows.map((d) => <MemberCard key={d._id} m={d} p={base} />)}
                </div>
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th className="num">#</th><th>Member</th><th>Phone</th>
                        <th className="num">Invested</th><th className="num">Turnover</th>
                        <th className="num">Directs</th><th className="num">Network</th>
                        <th className="num">Net Inv.{isNexa ? '' : ` ${cur}`}</th><th className="num">Depth</th>
                        {tab === 'tree' && <th className="num">Level</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {downline!.rows.map((d, i) => (
                        <tr key={d._id}>
                          <td className="num dim">{(downline!.page - 1) * PAGE_SIZE + i + 1}</td>
                          <td className="m-name">
                            <a className="mlink" href={hrefFor(base, { m: d._id, mp: undefined })}>
                              <div className="nm">{d.name || '—'}</div>
                              <div className="uid">{d._id}</div>
                            </a>
                          </td>
                          <td><PhoneCell m={d} /></td>
                          <td className="num">{hasBought(d) ? <span className="badge inv"><FiatStack dataset={d.dataset} inr={d.investment_cents} usdt={d.bought_usdt_cents} npr={d.bought_npr_cents} /></span> : <span className="badge noinv">0</span>}</td>
                          <td className="num"><Fiat m={d} inr={d.turnover_cents} usdt={d.turnover_usdt_cents} npr={d.turnover_npr_cents} /></td>
                          <td className="num"><Count n={d.direct_count} /></td>
                          <td className="num"><Count n={d.network_size} /></td>
                          <td className="num"><Fiat m={d} inr={d.network_investment_cents} usdt={d.network_bought_usdt_cents} npr={d.network_bought_npr_cents} /></td>
                          <td className="num"><Count n={d.subtree_depth} /></td>
                          {tab === 'tree' && <td className="num dim">L{d.depth - m.depth}</td>}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {downline!.pageCount > 1 && (
              <div className="pager">
                {downline!.page > 1 && <a href={hrefFor(base, { mp: String(downline!.page - 1) })}>← Prev</a>}
                <span className="cur">{downline!.page} / {downline!.pageCount}</span>
                {downline!.page < downline!.pageCount && <a href={hrefFor(base, { mp: String(downline!.page + 1) })}>Next →</a>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
