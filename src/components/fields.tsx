'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

function useOutsideClose(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [ref, open, close]);
}

// ---------- hint bubble ----------

export function Hint({ text, example }: { text: string; example?: string }) {
  const [open, setOpen] = useState(false);
  // preventDefault matters: hints can sit inside <a> tabs or <label>s —
  // without it the click navigates the link / focuses the form control
  const stop = (e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation(); };
  return (
    <span className="hint">
      <span className="hint-i" aria-label="What is this?" onClick={(e) => { stop(e); setOpen(true); }}>?</span>
      {open && createPortal(
        <span className="hint-overlay" onClick={(e) => { stop(e); setOpen(false); }}>
          <span className="hint-box" onClick={stop}>
            <span className="hint-text">{text}</span>
            {example && <span className="hint-ex"><b>Example:</b> {example}</span>}
            <span className="hint-close">Tap anywhere to close</span>
          </span>
        </span>,
        document.body,
      )}
    </span>
  );
}

// ---------- collapse/expand all stat groups ----------

export function GrpToggle() {
  const [open, setOpen] = useState(true);
  return (
    <button
      type="button"
      className="grp-toggle"
      onClick={(e) => {
        const box = (e.currentTarget as HTMLElement).closest('.mc-stats, .nxrows, .mstats');
        const target = !open;
        box?.querySelectorAll('details.mgrp').forEach((d) => { (d as HTMLDetailsElement).open = target; });
        setOpen(target);
      }}
    >
      {open ? 'Collapse all ▴' : 'Expand all ▾'}
    </button>
  );
}

// ---------- custom select ----------

export function Select({ name, defaultValue, options }: {
  name: string;
  defaultValue?: string;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(defaultValue ?? '');
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClose(ref, open, () => setOpen(false));

  const current = options.find((o) => o.value === val) ?? options[0];
  const list = q ? options.filter((o) => o.label.toLowerCase().includes(q.toLowerCase())) : options;

  return (
    <div className="csel" ref={ref}>
      <input type="hidden" name={name} value={val} />
      <button type="button" className={`csel-btn${val ? ' on' : ''}`} onClick={() => setOpen((o) => !o)}>
        <span className="csel-val">{current?.label ?? 'Select…'}</span>
        <i className="csel-chev">▾</i>
      </button>
      {open && (
        <div className="csel-pop">
          {options.length > 10 && (
            <input className="csel-search" placeholder="Search…" autoFocus
                   value={q} onChange={(e) => setQ(e.target.value)} />
          )}
          <div className="csel-list">
            {list.map((o) => (
              <button key={o.value} type="button"
                className={`csel-opt${o.value === val ? ' on' : ''}`}
                onClick={() => { setVal(o.value); setOpen(false); setQ(''); }}>
                {o.value === val ? '✓ ' : ''}{o.label}
              </button>
            ))}
            {list.length === 0 && <div className="csel-none">No match</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ---------- custom date field ----------

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const WDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function DateField({ name, defaultValue }: { name: string; defaultValue?: string }) {
  const [open, setOpen] = useState(false);
  const [val, setVal] = useState(defaultValue ?? '');
  const init = val ? new Date(`${val}T00:00:00`) : new Date();
  const [view, setView] = useState({ y: init.getFullYear(), m: init.getMonth() });
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClose(ref, open, () => setOpen(false));

  const firstDay = new Date(view.y, view.m, 1).getDay();
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array<null>(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const shift = (d: number) =>
    setView((v) => {
      const dt = new Date(v.y, v.m + d, 1);
      return { y: dt.getFullYear(), m: dt.getMonth() };
    });

  const pick = (d: number) => {
    setVal(`${view.y}-${String(view.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    setOpen(false);
  };

  const display = val ? `${val.slice(8, 10)}/${val.slice(5, 7)}/${val.slice(0, 4)}` : 'dd/mm/yyyy';
  const selDay = val ? Number(val.slice(8, 10)) : -1;
  const inView = val && Number(val.slice(0, 4)) === view.y && Number(val.slice(5, 7)) === view.m + 1;

  return (
    <div className="csel" ref={ref}>
      <input type="hidden" name={name} value={val} />
      <button type="button" className={`csel-btn${val ? ' on' : ''}`} onClick={() => setOpen((o) => !o)}>
        <span className={`csel-val${val ? '' : ' dim'}`}>{display}</span>
        <i className="csel-chev">▾</i>
      </button>
      {open && (
        <div className="cal-overlay" onClick={() => setOpen(false)}>
          <div className="cal-box" onClick={(e) => e.stopPropagation()}>
            <div className="cal-head">
              <button type="button" onClick={() => shift(-1)}>‹</button>
              <b>{MONTHS[view.m]} {view.y}</b>
              <button type="button" onClick={() => shift(1)}>›</button>
            </div>
            <div className="cal-grid">
              {WDAYS.map((w, i) => <span key={i} className="cal-wd">{w}</span>)}
              {cells.map((d, i) =>
                d == null ? <span key={`x${i}`} /> : (
                  <button key={d} type="button"
                    className={`cal-day${inView && d === selDay ? ' on' : ''}`}
                    onClick={() => pick(d)}>{d}</button>
                )
              )}
            </div>
            <div className="cal-foot">
              <button type="button" onClick={() => { setVal(''); setOpen(false); }}>Clear</button>
              <button type="button" onClick={() => {
                const t = new Date();
                setVal(`${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`);
                setOpen(false);
              }}>Today</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
