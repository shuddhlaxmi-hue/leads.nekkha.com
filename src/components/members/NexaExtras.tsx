import type { Member } from '@/lib/db';
import { fmtMoney, fmtDate } from '@/lib/format';
import { StatRow, moneyCls, cntCls, nexaCls } from './bits';

const nexa = (n?: number) => (n ?? 0).toLocaleString('en-IN');
const inr = (c?: number) => `₹${fmtMoney(c ?? 0)}`;

// Extra stat groups for the nexamarket dataset — shown inside the member
// popup's Overview tab as full-width label/value rows (.nxrows grid).
export function NexaStats({ m }: { m: Member }) {
  return (
    <div className="nxrows">
      <div className="nxgrp">
        <div className="mgh">Orders</div>
        <div className="nxpanel">
          <StatRow label="Total" value={String(m.total_orders ?? 0)} cls={cntCls(m.total_orders ?? 0)} />
          <StatRow label="Paid" value={String(m.paid_orders ?? 0)} cls={cntCls(m.paid_orders ?? 0)} />
          <StatRow label="Rejected / Unpaid" value={String(m.rejected_orders ?? 0)} cls={cntCls(m.rejected_orders ?? 0)} />
        </div>
      </div>
      <div className="nxgrp">
        <div className="mgh">Inactive (No Orders)</div>
        <div className="nxpanel">
          <StatRow label="Direct" value={String(m.direct_inactive ?? 0)} cls={cntCls(m.direct_inactive ?? 0)} />
          <StatRow label="Network" value={String(m.network_inactive ?? 0)} cls={cntCls(m.network_inactive ?? 0)} />
        </div>
      </div>
      <div className="nxgrp">
        <div className="mgh">NEXA</div>
        <div className="nxpanel">
          <StatRow label="Bought" value={nexa(m.nexa_bought)} cls={nexaCls(m.nexa_bought ?? 0)} />
          <StatRow label="Income (paid)" value={nexa(m.nexa_income_paid)} cls={nexaCls(m.nexa_income_paid ?? 0)} />
          <StatRow label="Income (pending)" value={nexa(m.nexa_income_pending)} cls={nexaCls(m.nexa_income_pending ?? 0)} />
          <StatRow label="Subscription" value={nexa(m.subscription_nexa)} cls={nexaCls(m.subscription_nexa ?? 0)} />
          <StatRow label="Total" value={nexa(m.nexa_total)} cls={nexaCls(m.nexa_total ?? 0)} />
        </div>
      </div>
      <div className="nxgrp">
        <div className="mgh">NEXA — Network</div>
        <div className="nxpanel">
          <StatRow label="Network bought" value={nexa(m.network_nexa_bought)} cls={nexaCls(m.network_nexa_bought ?? 0)} />
          <StatRow label="Network income" value={nexa(m.network_nexa_income)} cls={nexaCls(m.network_nexa_income ?? 0)} />
          <StatRow label="Direct income" value={nexa(m.direct_nexa_income)} cls={nexaCls(m.direct_nexa_income ?? 0)} />
        </div>
      </div>
      <div className="nxgrp">
        <div className="mgh">Fiat Income</div>
        <div className="nxpanel">
          <StatRow label="Earned INR" value={inr(m.fiat_income_inr_cents)} cls={moneyCls(m.fiat_income_inr_cents ?? 0)} />
          <StatRow label="Earned NPR" value={`NPR ${fmtMoney(m.fiat_income_npr_cents ?? 0)}`} cls={moneyCls(m.fiat_income_npr_cents ?? 0)} />
          <StatRow label="Withdrawn" value={inr(m.fiat_withdrawn_inr_cents)} cls={moneyCls(m.fiat_withdrawn_inr_cents ?? 0)} />
          <StatRow label="Balance" value={inr(m.fiat_balance_inr_cents)} cls={moneyCls(m.fiat_balance_inr_cents ?? 0)} />
          <StatRow label="Network earned" value={inr(m.network_fiat_income_inr_cents)} cls={moneyCls(m.network_fiat_income_inr_cents ?? 0)} />
          <StatRow label="Direct earned" value={inr(m.direct_fiat_income_inr_cents)} cls={moneyCls(m.direct_fiat_income_inr_cents ?? 0)} />
        </div>
      </div>
      <div className="nxgrp">
        <div className="mgh">Withdrawals</div>
        <div className="nxpanel">
          <StatRow label="Requests" value={String(m.wd_requests ?? 0)} cls={cntCls(m.wd_requests ?? 0)} />
          <StatRow label="Pending" value={String(m.wd_pending_count ?? 0)} cls={cntCls(m.wd_pending_count ?? 0)} />
          <StatRow label="Requested" value={inr(m.wd_requested_cents)} cls={moneyCls(m.wd_requested_cents ?? 0)} />
          <StatRow label="Pending" value={inr(m.wd_pending_cents)} cls={moneyCls(m.wd_pending_cents ?? 0)} />
          <StatRow label="Released" value={inr(m.wd_released_cents)} cls={moneyCls(m.wd_released_cents ?? 0)} />
          <StatRow label="Rejected" value={inr(m.wd_rejected_cents)} cls={moneyCls(m.wd_rejected_cents ?? 0)} />
        </div>
      </div>
    </div>
  );
}

// Full order history of a nexamarket user — includes rejected/unpaid orders
// (red badge) vs paid ones (green badge).
export function NexaOrdersHistory({ m }: { m: Member }) {
  const orders = m.orders ?? [];
  if (!orders.length) return <div className="empty">No orders yet.</div>;
  return (
    <div className="ords">
      {orders.map((o) => (
        <div className="ord" key={o.id}>
          <div className="ord-top">
            <span className={`badge ${o.paid ? 'inv' : 'noinv'}`}>
              {o.paid ? 'PAID' : 'REJECTED/UNPAID'}
            </span>
            <span className="dim">{o.payment_type}</span>
          </div>
          <div className="ord-main">
            <b className={o.paid ? 'pos' : 'neg'}>
              {o.amount.toLocaleString('en-IN')} {o.currency}
            </b>
            <span className="nexa">{o.nexa.toLocaleString('en-IN')} NEXA</span>
          </div>
          <div className="ord-sub">
            <span className="dt">{fmtDate(o.at)}</span>
            <span className="dim"> · {o.status}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
