import type { Member } from '@/lib/db';
import { fmtMoney, fmtPhone, fmtPhoneMasked, telHref, waHref } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import { PhoneIcon, WaIcon, MailIcon } from './icons';
import { Hint } from '../fields';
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

export function StatRow({ label, value, cls, hint }: { label: string; value: ReactNode; cls?: string; hint?: string }) {
  return (
    <div className="srow">
      <span className="l">{label}{hint ? <> <Hint text={hint} /></> : null}</span>
      <span className={`v ${cls ?? ''}`}>{value}</span>
    </div>
  );
}

// Plain-English meaning of every stat field — shown via the ? hint on its label.
export const FIELD_HINTS: Record<string, string> = {
  directs: 'Direct referrals — jinko is member ne khud personally refer kiya hai.',
  network_size: 'Member ke poore downline ka total size — directs + unke neeche sabhi levels ke members.',
  depth: 'Downline kitne levels deep jaati hai — is member ke neeche sabse lambi chain.',
  invested: 'Member ka apna investment — sirf own amount, downline ka nahi.',
  turnover: 'Poore network ka total business — member ka own + sabhi downline members ka combined turnover (already cumulative).',
  net_gain: 'Turnover − Investment — green matlab profit me hai, red matlab abhi minus me.',
  direct_inv: 'Sirf DIRECT referrals ki total investment — unke neeche ke levels counted nahi.',
  indirect_inv: 'Level 2 aur uske neeche ke members ki total investment — directs excluded.',
  network_inv: 'Poore downline ki total investment — direct + indirect sab mila ke.',
  directs_turnover: 'Har direct referral ke poore subtree ke turnovers ka sum — direct teams ka combined business.',
  own_bought: 'Member ne khud jitne ka buy kiya (paid orders) — INR, USDT, NPR alag lines me.',
  direct_bought: 'Sirf direct referrals ne total kitne ka buy kiya.',
  indirect_bought: 'Level 2 aur aage ke members ne total kitne ka buy kiya.',
  network_bought: 'Poore downline ne total kitne ka buy kiya — direct + indirect combined.',
  dir_investors: 'Kitne direct referrals ne kuch buy/invest kiya hai — · ke baad unki total buying.',
  ind_investors: 'Level 2 aur neeche kitne members ne buy/invest kiya hai — · ke baad unki total buying.',
  dir_earners: 'Kitne direct referrals ko income aa rahi hai.',
  net_earners: 'Poore network me kitne members ko income aa rahi hai.',
  powerup_level: 'Referral PowerUp level (0–5) — DRO/NRO qualified orders se auto-upgrade; kabhi downgrade nahi hota.',
  powerup_dro: 'Direct Route Orders — direct referrals + unke directs (2 levels) ke qualified paid orders.',
  powerup_nro: 'Network Route Orders — poore 10-level network ke qualified paid orders.',
  merchant_status: 'Fiat Merchant status — PENDING/APPROVED/HOLD/SUSPENDED; approved merchants community orders handle karte hain.',
  orders_total: 'Member ke saare orders — paid + rejected/unpaid mila ke.',
  orders_paid: 'Successfully paid orders — jinke against NEXA release hua.',
  orders_rejected: 'Rejected ya unpaid orders — payment confirm nahi hui.',
  dir_inactive: 'Direct referrals jinhone aaj tak ek bhi order nahi kiya.',
  net_inactive: 'Poore network me kitne members ne kabhi order nahi kiya.',
  nexa_bought: 'Paid orders se member ne kitne NEXA kharide.',
  nexa_income: 'Referral/distribution se mile NEXA — jo already paid out ho chuka.',
  nexa_income_pending: 'Referral NEXA jo abhi pending hai — payout baaki.',
  nexa_sub: 'Subscription ya reward se mile NEXA.',
  nexa_total: 'Total NEXA — bought + income + subscription sab mila ke.',
  net_nexa_bought: 'Poore downline ne combined kitne NEXA kharide.',
  net_nexa_income: 'Poore downline ko mili total NEXA income.',
  dir_nexa_income: 'Sirf direct referrals ko mili NEXA income.',
  fiat_earned: 'Member ki referral income INR me — total earned.',
  fiat_earned_npr: 'Referral income NPR me (Nepal side ke users ke liye).',
  fiat_withdrawn: 'Ab tak kitna INR successfully withdraw ho chuka hai.',
  fiat_balance: 'Available balance — ye amount abhi withdraw kiya ja sakta hai.',
  net_fiat_earned: 'Poore downline ki combined INR referral earnings.',
  dir_fiat_earned: 'Sirf direct referrals ki INR referral earnings.',
  wd_requests: 'Member ne total kitni withdrawal requests daali hain.',
  wd_pending_count: 'Kitni withdrawal requests abhi pending/under process hain.',
  wd_requested: 'Saari withdrawal requests ka combined amount (INR).',
  wd_pending: 'Pending requests ka amount — abhi release nahi hua.',
  wd_released: 'Successfully paid/released withdrawal amount.',
  wd_rejected: 'Rejected withdrawal requests ka amount.',
};

// "Maharashtra, India" — region + country (nexamarket only has region)
export function locText(m: Member): string {
  return [m.region, m.country].filter(Boolean).join(', ');
}

export function PhoneCell({ m }: { m: Member }) {
  return (
    <div className="phone">
      <a className="tel" href={telHref(m.country, m.mobile)} title={`Call ${fmtPhone(m.country, m.mobile)}`}>
        <PhoneIcon /> {fmtPhoneMasked(m.country, m.mobile)}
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
