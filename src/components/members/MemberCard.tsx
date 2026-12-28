import type { Member } from '@/lib/db';
import { fmtMoney, fmtDate } from '@/lib/format';
import { hrefFor, curSym, type QueryParams } from './shared';
import { PhoneCell, moneyCls, cntCls, nexaCls, CrossTag, fiatText } from './bits';
import { MailIcon } from './icons';

const fmtNexa = (n?: number) => (n ?? 0).toLocaleString('en-IN');

// Mobile card — two columns: LEFT counts/numbers, RIGHT earnings/money.
export function MemberCard({ m, p }: { m: Member; p: QueryParams }) {
  const cell = (l: string, v: string, cls: string) => (
    <div className="mcc"><span>{l}</span><b className={cls}>{v}</b></div>
  );
  const isNexa = m.dataset === 'nexamarket';
  const cur = curSym(m.dataset);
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
        <div className="mcol">
          <div className="mgrp">
            <div className="mgh">Network</div>
            {cell('Directs', m.direct_count.toLocaleString('en-IN'), cntCls(m.direct_count))}
            {cell('Network size', m.network_size.toLocaleString('en-IN'), cntCls(m.network_size))}
            {cell('Depth', String(m.subtree_depth), cntCls(m.subtree_depth))}
          </div>
          <div className="mgrp">
            <div className="mgh">Investors</div>
            {cell('Direct', m.direct_investors.toLocaleString('en-IN'), cntCls(m.direct_investors))}
            {cell('Indirect', m.indirect_investors.toLocaleString('en-IN'), cntCls(m.indirect_investors))}
          </div>
          <div className="mgrp">
            <div className="mgh">Earners</div>
            {cell('Direct', m.direct_earners.toLocaleString('en-IN'), cntCls(m.direct_earners))}
            {cell('Network', m.network_earners.toLocaleString('en-IN'), cntCls(m.network_earners))}
          </div>
          {isNexa && (
            <div className="mgrp">
              <div className="mgh">Orders</div>
              {cell('Paid', String(m.paid_orders ?? 0), cntCls(m.paid_orders ?? 0))}
              {cell('Rejected', String(m.rejected_orders ?? 0), cntCls(m.rejected_orders ?? 0))}
              {cell('Dir. inactive', String(m.direct_inactive ?? 0), cntCls(m.direct_inactive ?? 0))}
              {cell('Net. inactive', String(m.network_inactive ?? 0), cntCls(m.network_inactive ?? 0))}
            </div>
          )}
        </div>
        <div className="mcol">
          <div className="mgrp">
            <div className="mgh">Money</div>
            {cell('Invested', fiatText(m.dataset, m.investment_cents, m.bought_usdt_cents, m.bought_npr_cents),
              moneyCls(m.investment_cents + (m.bought_usdt_cents ?? 0) + (m.bought_npr_cents ?? 0)))}
            {cell('Turnover', fiatText(m.dataset, m.turnover_cents, m.turnover_usdt_cents, m.turnover_npr_cents),
              moneyCls(m.turnover_cents + (m.turnover_usdt_cents ?? 0) + (m.turnover_npr_cents ?? 0)))}
            {cell('Net gain', `${m.net_gain_cents >= 0 ? '+' : '−'}${fiatText(m.dataset, Math.abs(m.net_gain_cents), m.network_bought_usdt_cents, m.network_bought_npr_cents)}`,
              moneyCls(m.net_gain_cents))}
          </div>
          <div className="mgrp">
            <div className="mgh">Downline{isNexa ? '' : ` ${cur}`}</div>
            {cell('Direct inv.', fiatText(m.dataset, m.direct_investment_cents, m.direct_bought_usdt_cents, m.direct_bought_npr_cents),
              moneyCls(m.direct_investment_cents + (m.direct_bought_usdt_cents ?? 0) + (m.direct_bought_npr_cents ?? 0)))}
            {cell('Indirect inv.', fiatText(m.dataset, m.indirect_investment_cents,
                (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0),
                (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)),
              moneyCls(m.indirect_investment_cents + (m.network_bought_usdt_cents ?? 0) - (m.direct_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0) - (m.direct_bought_npr_cents ?? 0)))}
            {cell('Network inv.', fiatText(m.dataset, m.network_investment_cents, m.network_bought_usdt_cents, m.network_bought_npr_cents),
              moneyCls(m.network_investment_cents + (m.network_bought_usdt_cents ?? 0) + (m.network_bought_npr_cents ?? 0)))}
            {cell('Directs turnover', fiatText(m.dataset, m.directs_turnover_cents, m.directs_turnover_usdt_cents, m.directs_turnover_npr_cents),
              moneyCls(m.directs_turnover_cents + (m.directs_turnover_usdt_cents ?? 0) + (m.directs_turnover_npr_cents ?? 0)))}
          </div>
          {isNexa && (
            <>
              <div className="mgrp">
                <div className="mgh">NEXA</div>
                {cell('Bought', fmtNexa(m.nexa_bought), nexaCls(m.nexa_bought ?? 0))}
                {cell('Income', fmtNexa(m.nexa_income_paid), nexaCls(m.nexa_income_paid ?? 0))}
                {cell('Total', fmtNexa(m.nexa_total), nexaCls(m.nexa_total ?? 0))}
              </div>
              <div className="mgrp">
                <div className="mgh">Fiat Income</div>
                {cell('Earned ₹', `₹${fmtMoney(m.fiat_income_inr_cents ?? 0)}`, moneyCls(m.fiat_income_inr_cents ?? 0))}
                {cell('Balance ₹', `₹${fmtMoney(m.fiat_balance_inr_cents ?? 0)}`, moneyCls(m.fiat_balance_inr_cents ?? 0))}
                {cell('WD pending', `₹${fmtMoney(m.wd_pending_cents ?? 0)}`, moneyCls(m.wd_pending_cents ?? 0))}
              </div>
            </>
          )}
        </div>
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
