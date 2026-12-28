import type { Member } from '@/lib/db';
import { fmtMoney, fmtPhone, telHref, waHref } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import { PhoneIcon, WaIcon, MailIcon } from './icons';
import type { ReactNode } from 'react';

// ---------- color helpers (convention: money→green, counts→yellow, 0→gray, neg→red) ----------
export const moneyCls = (n: number) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'dim');
export const cntCls = (n: number) => (n > 0 ? 'acc' : 'dim');
export const nexaCls = (n: number) => (n > 0 ? 'nexa' : 'dim');

export function Count({ n }: { n: number }) {
  return n > 0
    ? <span className="acc">{n.toLocaleString('en-IN')}</span>
    : <span className="dim">0</span>;
}

export function Money({ cents, prefix = '$' }: { cents: number; prefix?: string }) {
  return cents > 0 ? <span className="pos">{prefix}{fmtMoney(cents)}</span> : <span className="dim">—</span>;
}

// NexaMarket bought amounts span INR + USDT + NPR — the shared *_cents fields
// carry INR only, so composed display joins the non-zero currency parts:
// "₹1,100 + 120 USDT (+ NPR 500)". Nexamine docs keep the plain $ amount.
export function fiatParts(dataset: string, inrCents: number, usdtCents = 0, nprCents = 0): string[] {
  if (dataset !== 'nexamarket') return inrCents > 0 ? [`$${fmtMoney(inrCents)}`] : [];
  const parts: string[] = [];
  if (inrCents > 0) parts.push(`₹${fmtMoney(inrCents)}`);
  if (usdtCents > 0) parts.push(`${fmtMoney(usdtCents)} USDT`);
  if (nprCents > 0) parts.push(`NPR ${fmtMoney(nprCents)}`);
  return parts;
}

export function fiatText(dataset: string, inrCents: number, usdtCents = 0, nprCents = 0): string {
  const parts = fiatParts(dataset, inrCents, usdtCents, nprCents);
  return parts.length ? parts.join(' + ') : '0';
}

// Stacked multi-currency value — one currency per line (₹ over USDT over NPR)
// so long combined amounts never clip or wrap inside cells.
export function FiatStack({ dataset, inr, usdt = 0, npr = 0, zero = '0' }: {
  dataset: string; inr: number; usdt?: number; npr?: number; zero?: string;
}) {
  const parts = fiatParts(dataset, inr, usdt, npr);
  if (!parts.length) return <>{zero}</>;
  return <span className="fstack">{parts.map((t) => <span key={t} className="fl">{t}</span>)}</span>;
}

export function Fiat({ m, inr, usdt = 0, npr = 0 }: { m: Member; inr: number; usdt?: number; npr?: number }) {
  const parts = fiatParts(m.dataset, inr, usdt, npr);
  if (!parts.length) return <span className="dim">—</span>;
  return <span className="pos"><FiatStack dataset={m.dataset} inr={inr} usdt={usdt} npr={npr} /></span>;
}

// true if the member bought in ANY currency (a USDT-only buyer has
// investment_cents = 0 and must not render as "0 invested")
export const hasBought = (m: Member) =>
  m.investment_cents > 0 || (m.bought_usdt_cents ?? 0) > 0 || (m.bought_npr_cents ?? 0) > 0;

export function Stat({ label, value, cls }: { label: string; value: string; cls?: string }) {
  return (
    <div className="mstat">
      <div className={`v ${cls ?? ''}`}>{value}</div>
      <div className="l">{label}</div>
    </div>
  );
}

export function StatRow({ label, value, cls }: { label: string; value: ReactNode; cls?: string }) {
  return (
    <div className="srow">
      <span className="l">{label}</span>
      <span className={`v ${cls ?? ''}`}>{value}</span>
    </div>
  );
}

export function PhoneCell({ m }: { m: Member }) {
  return (
    <div className="phone">
      <a className="tel" href={telHref(m.country, m.mobile)} title={`Call ${fmtPhone(m.country, m.mobile)}`}>
        <PhoneIcon /> {fmtPhone(m.country, m.mobile)}
      </a>
      <a className="ic wa" href={waHref(m.country, m.mobile)} target="_blank" rel="noreferrer" title="WhatsApp"><WaIcon /></a>
      {m.email ? (
        <a className="ic mail" href={`mailto:${m.email}`} title={m.email}><MailIcon /></a>
      ) : null}
    </div>
  );
}

// Cross-dataset tag — a nexamine member found in nexa.market gets a
// "NexaMarket" chip; a nexamarket user present in the hacked data gets
// "NexaMine". Recomputed on every sync (email OR normalized phone).
export function CrossTag({ m }: { m: Member }) {
  if (m.in_nexamarket) return <span className="badge mkt" title="Exists in NexaMarket">NexaMarket</span>;
  if (m.in_nexamine) return <span className="badge mine" title="Exists in NexaMine data">NexaMine</span>;
  return null;
}

export function MemberName({ m, p }: { m: Member; p: QueryParams }) {
  return (
    <a className="mlink" href={hrefFor(p, { m: m._id, ms: undefined, mp: undefined })}>
      <div className="nm">{m.name || '—'} <CrossTag m={m} /></div>
      <div className="uid">{m._id} · L{m.depth}</div>
    </a>
  );
}
