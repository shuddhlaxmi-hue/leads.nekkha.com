import type { Member } from '@/lib/db';
import { fmtMoney, fmtDate } from '@/lib/format';
import { StatRow, moneyCls, cntCls, nexaCls, FIELD_HINTS } from './bits';

const nexa = (n?: number) => (n ?? 0).toLocaleString('en-IN');
const inr = (c?: number) => `₹${fmtMoney(c ?? 0)}`;

// Extra stat groups for the nexamarket dataset — rendered as fragments so the
// caller's .nxrows grid lays them out alongside the base groups.
export function NexaStats({ m }: { m: Member }) {
  return (
    <>
      <details className="mgrp" open>
        <summary className="mgh">Orders</summary>
        <div className="mgrp-body">
          <StatRow label="Total" value={String(m.total_orders ?? 0)} cls={cntCls(m.total_orders ?? 0)}  hint={FIELD_HINTS['orders_total']}/>
          <StatRow label="Paid" value={String(m.paid_orders ?? 0)} cls={cntCls(m.paid_orders ?? 0)}  hint={FIELD_HINTS['orders_paid']}/>
          <StatRow label="Rejected / Unpaid" value={String(m.rejected_orders ?? 0)} cls={cntCls(m.rejected_orders ?? 0)}  hint={FIELD_HINTS['orders_rejected']}/>
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">Inactive (No Orders)</summary>
        <div className="mgrp-body">
          <StatRow label="Direct" value={String(m.direct_inactive ?? 0)} cls={cntCls(m.direct_inactive ?? 0)}  hint={FIELD_HINTS['dir_inactive']}/>
          <StatRow label="Network" value={String(m.network_inactive ?? 0)} cls={cntCls(m.network_inactive ?? 0)}  hint={FIELD_HINTS['net_inactive']}/>
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">NEXA</summary>
        <div className="mgrp-body">
          <StatRow label="Bought" value={nexa(m.nexa_bought)} cls={nexaCls(m.nexa_bought ?? 0)}  hint={FIELD_HINTS['nexa_bought']}/>
          <StatRow label="Income (paid)" value={nexa(m.nexa_income_paid)} cls={nexaCls(m.nexa_income_paid ?? 0)}  hint={FIELD_HINTS['nexa_income']}/>
          <StatRow label="Income (pending)" value={nexa(m.nexa_income_pending)} cls={nexaCls(m.nexa_income_pending ?? 0)}  hint={FIELD_HINTS['nexa_income_pending']}/>
          <StatRow label="Subscription" value={nexa(m.subscription_nexa)} cls={nexaCls(m.subscription_nexa ?? 0)}  hint={FIELD_HINTS['nexa_sub']}/>
          <StatRow label="Total" value={nexa(m.nexa_total)} cls={nexaCls(m.nexa_total ?? 0)}  hint={FIELD_HINTS['nexa_total']}/>
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">NEXA — Network</summary>
        <div className="mgrp-body">
          <StatRow label="Network bought" value={nexa(m.network_nexa_bought)} cls={nexaCls(m.network_nexa_bought ?? 0)}  hint={FIELD_HINTS['net_nexa_bought']}/>
          <StatRow label="Network income" value={nexa(m.network_nexa_income)} cls={nexaCls(m.network_nexa_income ?? 0)}  hint={FIELD_HINTS['net_nexa_income']}/>
          <StatRow label="Direct income" value={nexa(m.direct_nexa_income)} cls={nexaCls(m.direct_nexa_income ?? 0)}  hint={FIELD_HINTS['dir_nexa_income']}/>
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">Fiat Income</summary>
        <div className="mgrp-body">
          <StatRow label="Earned INR" value={inr(m.fiat_income_inr_cents)} cls={moneyCls(m.fiat_income_inr_cents ?? 0)}  hint={FIELD_HINTS['fiat_earned']}/>
          <StatRow label="Earned NPR" value={`NPR ${fmtMoney(m.fiat_income_npr_cents ?? 0)}`} cls={moneyCls(m.fiat_income_npr_cents ?? 0)}  hint={FIELD_HINTS['fiat_earned_npr']}/>
          <StatRow label="Withdrawn" value={inr(m.fiat_withdrawn_inr_cents)} cls={moneyCls(m.fiat_withdrawn_inr_cents ?? 0)}  hint={FIELD_HINTS['fiat_withdrawn']}/>
          <StatRow label="Balance" value={inr(m.fiat_balance_inr_cents)} cls={moneyCls(m.fiat_balance_inr_cents ?? 0)}  hint={FIELD_HINTS['fiat_balance']}/>
          <StatRow label="Network earned" value={inr(m.network_fiat_income_inr_cents)} cls={moneyCls(m.network_fiat_income_inr_cents ?? 0)}  hint={FIELD_HINTS['net_fiat_earned']}/>
          <StatRow label="Direct earned" value={inr(m.direct_fiat_income_inr_cents)} cls={moneyCls(m.direct_fiat_income_inr_cents ?? 0)}  hint={FIELD_HINTS['dir_fiat_earned']}/>
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">PowerUp</summary>
        <div className="mgrp-body">
          <StatRow label="Level" value={`L${m.powerup_level ?? 0}${m.is_merchant ? ' 🏪' : ''}`} cls={cntCls(m.powerup_level ?? 0)}  hint={FIELD_HINTS['powerup_level']}/>
          <StatRow label="DRO orders" value={String(m.powerup_dro_count ?? 0)} cls={cntCls(m.powerup_dro_count ?? 0)}  hint={FIELD_HINTS['powerup_dro']}/>
          <StatRow label="NRO orders" value={String(m.powerup_nro_count ?? 0)} cls={cntCls(m.powerup_nro_count ?? 0)}  hint={FIELD_HINTS['powerup_nro']}/>
          {m.is_merchant ? (
            <StatRow label="Merchant" value={m.merchant_status ?? '—'} cls={m.merchant_status === 'APPROVED' ? 'pos' : 'neg'}  hint={FIELD_HINTS['merchant_status']}/>
          ) : null}
        </div>
      </details>
      <details className="mgrp" open>
        <summary className="mgh">Withdrawals</summary>
        <div className="mgrp-body">
          <StatRow label="Requests" value={String(m.wd_requests ?? 0)} cls={cntCls(m.wd_requests ?? 0)}  hint={FIELD_HINTS['wd_requests']}/>
          <StatRow label="Pending" value={String(m.wd_pending_count ?? 0)} cls={cntCls(m.wd_pending_count ?? 0)}  hint={FIELD_HINTS['wd_pending_count']}/>
          <StatRow label="Requested" value={inr(m.wd_requested_cents)} cls={moneyCls(m.wd_requested_cents ?? 0)}  hint={FIELD_HINTS['wd_requested']}/>
          <StatRow label="Pending" value={inr(m.wd_pending_cents)} cls={moneyCls(m.wd_pending_cents ?? 0)}  hint={FIELD_HINTS['wd_pending']}/>
          <StatRow label="Released" value={inr(m.wd_released_cents)} cls={moneyCls(m.wd_released_cents ?? 0)}  hint={FIELD_HINTS['wd_released']}/>
          <StatRow label="Rejected" value={inr(m.wd_rejected_cents)} cls={moneyCls(m.wd_rejected_cents ?? 0)}  hint={FIELD_HINTS['wd_rejected']}/>
        </div>
      </details>
    </>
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
