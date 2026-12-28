'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

// react-d3-tree touches window — never SSR it.
const Tree = dynamic(() => import('react-d3-tree'), { ssr: false });

const NODE_W = 216;
const NODE_H = 92;

export type TreeDatum = {
  name: string;
  attributes?: Record<string, string | number | boolean>;
  children?: TreeDatum[];
};

const PhoneSvg = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" /></svg>
);
const WaSvg = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
);

function NodeCard({
  nodeDatum, hasKids, isCollapsed, onGo, onToggle,
}: {
  nodeDatum: TreeDatum;
  hasKids: boolean;
  isCollapsed: boolean;
  onGo: (href?: string) => void;
  onToggle: () => void;
}) {
  const a = (nodeDatum.attributes ?? {}) as Record<string, string | number | boolean>;
  if (a.more === true) {
    return (
      <g onClick={() => onGo(a.href as string)} style={{ cursor: 'pointer' }}>
        <rect width={150} height={32} x={-75} y={-16} rx={16}
          fill="transparent" stroke="#4f9cf9" strokeDasharray="4 3" />
        <text x={0} y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#4f9cf9">
          +{a.count} more →
        </text>
      </g>
    );
  }
  return (
    <g>
      <foreignObject width={NODE_W} height={NODE_H} x={-NODE_W / 2} y={-NODE_H / 2}>
        <div
          className={`tnode ${a.inv && a.inv !== '0' ? 'inv' : ''}`}
          onClick={() => onGo(a.href as string)}
        >
          <div className="tn-name">{String(nodeDatum.name ?? '').slice(0, 24)}</div>
          <div className="tn-sub">{a.id} · L{String(a.rel)}</div>
          <div className="tn-stats">
            <b className="acc">{a.directs}D · {a.net}N</b>
            <b className="pos">{a.inv}{a.turn && a.turn !== '0' ? ` / ${a.turn}T` : ''}</b>
          </div>
          <div className="tn-phone">
            {a.tel ? (
              <a className="tn-tel" href={a.tel as string}
                 onClick={(e) => e.stopPropagation()} title="Call">
                <PhoneSvg /> {a.phone}
              </a>
            ) : <span className="tn-tel dim">—</span>}
            {a.wa ? (
              <a className="tn-wa" href={a.wa as string} target="_blank" rel="noreferrer"
                 onClick={(e) => e.stopPropagation()} title="WhatsApp">
                <WaSvg />
              </a>
            ) : null}
          </div>
        </div>
      </foreignObject>
      {hasKids && (
        <g
          transform={`translate(${NODE_W / 2 + 14}, 0)`}
          style={{ cursor: 'pointer' }}
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
        >
          <circle r={10} fill="#161b26" stroke="#f0b90b" strokeWidth={1.5} />
          <text textAnchor="middle" dy={4} fontSize={13} fontWeight={800} fill="#f0b90b">
            {isCollapsed ? '+' : '−'}
          </text>
        </g>
      )}
    </g>
  );
}

// collapse set of every parent at rel >= minRel (rel attr: 0 = root)
function collapsedBelow(root: TreeDatum, minRel: number): Set<string> {
  const s = new Set<string>();
  const walk = (n: TreeDatum) => {
    const id = n.attributes?.id as string | undefined;
    if (id && n.children?.length && Number(n.attributes?.rel ?? 0) >= minRel) s.add(id);
    n.children?.forEach(walk);
  };
  walk(root);
  return s;
}

function pruneCollapsed(n: TreeDatum, collapsed: Set<string>): TreeDatum {
  const id = n.attributes?.id as string | undefined;
  const hidden = !!id && collapsed.has(id);
  return { ...n, children: hidden ? undefined : n.children?.map((c) => pruneCollapsed(c, collapsed)) };
}

export default function TreeChart({ data }: { data: TreeDatum }) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // start collapsed below level 1 — root + directs visible, +/− to dig deeper
  const [collapsed, setCollapsed] = useState<Set<string>>(() => collapsedBelow(data, 1));
  useEffect(() => setCollapsed(collapsedBelow(data, 1)), [data]);

  const { pruned, parents } = useMemo(() => {
    const parents = new Set<string>();
    const mark = (n: TreeDatum) => {
      const id = n.attributes?.id as string | undefined;
      if (id && n.children?.length) parents.add(id);
      n.children?.forEach(mark);
    };
    mark(data);
    return { pruned: pruneCollapsed(data, collapsed), parents };
  }, [data, collapsed]);

  const rootId = data.attributes?.id as string | undefined;

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => {
      setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className="treechart" style={{ width: '100%', flex: 1, minHeight: 400 }}>
      <div className="tctrl">
        <button className="tbtn" type="button" onClick={() => setCollapsed(new Set())}>
          Expand all
        </button>
        <button
          className="tbtn" type="button"
          onClick={() => setCollapsed(new Set([...parents].filter((id) => id !== rootId)))}
        >
          Collapse all
        </button>
      </div>
      {size.w > 0 && (
        <Tree
          data={pruned}
          orientation="horizontal"
          pathFunc="diagonal"
          translate={{ x: 140, y: size.h / 2 }}
          nodeSize={{ x: NODE_W + 74, y: NODE_H + 26 }}
          separation={{ siblings: 1, nonSiblings: 1.05 }}
          zoom={0.8}
          scaleExtent={{ min: 0.12, max: 1.6 }}
          collapsible={false}
          pathClassFunc={() => 'tlink'}
          renderCustomNodeElement={(rd3tProps) => {
            const nd = rd3tProps.nodeDatum as unknown as TreeDatum;
            const id = nd.attributes?.id as string | undefined;
            return (
              <NodeCard
                nodeDatum={nd}
                hasKids={!!id && parents.has(id)}
                isCollapsed={!!id && collapsed.has(id)}
                onGo={(href) => href && router.push(href)}
                onToggle={() =>
                  setCollapsed((s) => {
                    const next = new Set(s);
                    if (id) {
                      if (next.has(id)) next.delete(id);
                      else next.add(id);
                    }
                    return next;
                  })
                }
              />
            );
          }}
        />
      )}
    </div>
  );
}
