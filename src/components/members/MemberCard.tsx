import type { Member } from '@/lib/db';
import { fmtMoney, fmtDate } from '@/lib/format';
import { hrefFor, curSym, type QueryParams } from './shared';
import { PhoneCell, moneyCls, cntCls, nexaCls, CrossTag, fiatText, FiatStack } from './bits';
import { MailIcon } from './icons';
import type { ReactNode } from 'react';

const fmtNexa = (n?: number) => (n ?? 0).toLocaleString('en-IN');

// Mobile card — collapsible stat groups, one group per row (<details> =
// no client JS needed). Nexamarket cards use bought/income labels, never
// nexamine's turnover/net-gain semantics.
export function MemberCard({ m, p }: { m: Member; p: QueryParams }) {
  const cell = (l: string, v: ReactNode, cls: string) => (
    <div className="mcc"><span>{l}</span><b className={cls}>{v}</b></div>
  );
  const grp = (title: string, kids: ReactNode) => (
    <details className="mgrp">
      <summary className="mgh">{title}</summary>
      <div className="mgrp-body">{kids}</div>
    </details>
  );
  const isNexa = m.dataset === 'nexamarket';
  const cur = curSym(m.dataset);
  const money = (...xs: (number | undefined)[]) =>
    xs.reduce<number>((a, b) => a + (b ?? 0), 0);
  return (
    <div className="mcard">
      <div className="mc-head">
        <a className="mlink" href={hrefFor(p, { m: m._id, ms: undefined, mp: undefined })}>
          <div className="nm">{m.name || '—'} <CrossTag m={m} /></div>
          <div className="uid">{m._id} · {m.country} · L{m.depth}</div>
        </a>
        <PhoneCell m={m} />
      </div>
      {m.email && (
        <a className="eml" href={`mailto:${m.email}`}><MailIcon />{m.email}</a>
      )}
      <div className="mc-stats">
        {grp('Network', <>
          {cell('Directs', m.direct_count.toLocaleString('en-IN'), cntCls(m.direct_count))}
          {cell('Network size', m.network_size.toLocaleString('en-IN'), cntCls(m.network_size))}
          {cell('Depth', String(m.subtree_depth), cntCls(m.subtree_depth))}
        </>)}
        {isNexa ? (
          grp('Bought', <>
            {cell('Own bought', <FiatStack dataset={m.dataset} inr={m.investment_cents} usdt={m.bought_usdt_cents} npr={m.bought_npr_cents} />,
              moneyCls(money(m.investment_cents, m.bought_usdt_cents, m.bought_npr_cents)))}
            {cell('Direct bought', <FiatStack dataset={m.dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} />,
              moneyCls(money(m.direct_investment_cents, m.direct_bought_usdt_cents, m.direct_bought_npr_cents)))}
            {cell('Indirect bought', <FiatStack dataset={m.dataset} inr={m.indirect_investment_cents}
                usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} />,
              moneyCls(money(m.indirect_investment_cents,
                (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0),
                (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0))))}
            {cell('Network bought', <FiatStack dataset={m.dataset} inr={m.network_investment_cents} usdt={m.network_bought_usdt_cents} npr={m.network_bought_npr_cents} />,
              moneyCls(money(m.network_investment_cents, m.network_bought_usdt_cents, m.network_bought_npr_cents)))}
          </>)
        ) : (
          <>
            {grp('Money', <>
              {cell('Invested', <FiatStack dataset={m.dataset} inr={m.investment_cents} usdt={m.bought_usdt_cents} npr={m.bought_npr_cents} />,
                moneyCls(money(m.investment_cents, m.bought_usdt_cents, m.bought_npr_cents)))}
              {cell('Turnover', <FiatStack dataset={m.dataset} inr={m.turnover_cents} usdt={m.turnover_usdt_cents} npr={m.turnover_npr_cents} />,
                moneyCls(money(m.turnover_cents, m.turnover_usdt_cents, m.turnover_npr_cents)))}
              {cell('Net gain', `${m.net_gain_cents >= 0 ? '+' : '−'}${fiatText(m.dataset, Math.abs(m.net_gain_cents), m.network_bought_usdt_cents, m.network_bought_npr_cents)}`,
                moneyCls(m.net_gain_cents))}
            </>)}
            {grp(`Downline ${cur}`, <>
              {cell('Direct inv.', <FiatStack dataset={m.dataset} inr={m.direct_investment_cents} usdt={m.direct_bought_usdt_cents} npr={m.direct_bought_npr_cents} />,
                moneyCls(money(m.direct_investment_cents, m.direct_bought_usdt_cents, m.direct_bought_npr_cents)))}
              {cell('Indirect inv.', <FiatStack dataset={m.dataset} inr={m.indirect_investment_cents}
                  usdt={(m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0)}
                  npr={(m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)} />,
                moneyCls(money(m.indirect_investment_cents,
                  (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0),
                  (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0))))}
              {cell('Network inv.', <FiatStack dataset={m.dataset} inr={m.network_investment_cents} usdt={m.network_bought_usdt_cents} npr={m.network_bought_npr_cents} />,
                moneyCls(money(m.network_investment_cents, m.network_bought_usdt_cents, m.network_bought_npr_cents)))}
              {cell('Directs turnover', <FiatStack dataset={m.dataset} inr={m.directs_turnover_cents} usdt={m.directs_turnover_usdt_cents} npr={m.directs_turnover_npr_cents} />,
                moneyCls(money(m.directs_turnover_cents, m.directs_turnover_usdt_cents, m.directs_turnover_npr_cents)))}
            </>)}
          </>
        )}
        {grp('Investors', <>
          {cell('Direct', m.direct_investors.toLocaleString('en-IN'), cntCls(m.direct_investors))}
          {cell('Indirect', m.indirect_investors.toLocaleString('en-IN'), cntCls(m.indirect_investors))}
        </>)}
        {grp('Earners', <>
          {cell('Direct', m.direct_earners.toLocaleString('en-IN'), cntCls(m.direct_earners))}
          {cell('Network', m.network_earners.toLocaleString('en-IN'), cntCls(m.network_earners))}
        </>)}
        {isNexa && grp('Orders', <>
          {cell('Paid', String(m.paid_orders ?? 0), cntCls(m.paid_orders ?? 0))}
          {cell('Rejected', String(m.rejected_orders ?? 0), cntCls(m.rejected_orders ?? 0))}
          {cell('Dir. inactive', String(m.direct_inactive ?? 0), cntCls(m.direct_inactive ?? 0))}
          {cell('Net. inactive', String(m.network_inactive ?? 0), cntCls(m.network_inactive ?? 0))}
        </>)}
        {isNexa && grp('NEXA', <>
          {cell('Bought', fmtNexa(m.nexa_bought), nexaCls(m.nexa_bought ?? 0))}
          {cell('Income', fmtNexa(m.nexa_income_paid), nexaCls(m.nexa_income_paid ?? 0))}
          {cell('Total', fmtNexa(m.nexa_total), nexaCls(m.nexa_total ?? 0))}
        </>)}
        {isNexa && grp('Fiat income', <>
          {cell('Earned ₹', `₹${fmtMoney(m.fiat_income_inr_cents ?? 0)}`, moneyCls(m.fiat_income_inr_cents ?? 0))}
          {cell('Balance ₹', `₹${fmtMoney(m.fiat_balance_inr_cents ?? 0)}`, moneyCls(m.fiat_balance_inr_cents ?? 0))}
          {cell('WD pending', `₹${fmtMoney(m.wd_pending_cents ?? 0)}`, moneyCls(m.wd_pending_cents ?? 0))}
        </>)}
      </div>
      <div className="mc-date">Joined <span className="dt">{fmtDate(m.registered_at)}</span> · Activated <span className="dt">{fmtDate(m.activated_at)}</span></div>
      <div className="mc-actions">
        <a className="mc-view" href={hrefFor(p, { m: m._id, ms: undefined, mp: undefined })}>View Detail →</a>
        <a className="mc-tree" href={hrefFor(p, { t: m._id })}>
          <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13"><path d="M22 11V3h-7v3H9V3H2v8h7V8h2v10h4v3h7v-8h-7v3h-2V8h2v3z"/></svg>
          Tree
        </a>
      </div>
    </div>
  );
}
