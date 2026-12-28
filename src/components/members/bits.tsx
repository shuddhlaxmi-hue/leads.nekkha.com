import type { Member } from '@/lib/db';
import { fmtMoney, fmtPhone, telHref, waHref } from '@/lib/format';
import { hrefFor, type QueryParams } from './shared';
import { PhoneIcon, WaIcon, MailIcon } from './icons';

// ---------- color helpers (convention: money→green, counts→yellow, 0→gray, neg→red) ----------
export const moneyCls = (n: number) => (n > 0 ? 'pos' : n < 0 ? 'neg' : 'dim');
export const cntCls = (n: number) => (n > 0 ? 'acc' : 'dim');

export function Count({ n }: { n: number }) {
  return n > 0
    ? <span className="acc">{n.toLocaleString('en-IN')}</span>
    : <span className="dim">0</span>;
}

export function Money({ cents, prefix = '$' }: { cents: number; prefix?: string }) {
  return cents > 0 ? <span className="pos">{prefix}{fmtMoney(cents)}</span> : <span className="dim">—</span>;
}

export function Stat({ label, value, cls }: { label: string; value: string; cls?: string }) {
  return (
    <div className="mstat">
      <div className={`v ${cls ?? ''}`}>{value}</div>
      <div className="l">{label}</div>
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
