'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

// react-d3-tree touches window — never SSR it.
const Tree = dynamic(() => import('react-d3-tree'), { ssr: false });

const NODE_W = 190;
const NODE_H = 62;

export type TreeDatum = {
  name: string;
  attributes?: Record<string, string | number | boolean>;
  children?: TreeDatum[];
};

function NodeCard({ nodeDatum, onGo }: { nodeDatum: TreeDatum; onGo: (href?: string) => void }) {
  const a = (nodeDatum.attributes ?? {}) as Record<string, string | number | boolean>;
  const isMore = a.more === true;
  return (
    <g onClick={() => onGo(a.href as string)} style={{ cursor: 'pointer' }}>
      {isMore ? (
        <>
          <rect width={150} height={30} x={-75} y={-15} rx={15}
            fill="transparent" stroke="#4f9cf9" strokeDasharray="4 3" />
          <text x={0} y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill="#4f9cf9">
            +{a.count} more →
          </text>
        </>
      ) : (
        <>
          <rect width={NODE_W} height={NODE_H} x={-NODE_W / 2} y={-NODE_H / 2} rx={10}
            fill="#12161e" stroke={a.inv ? '#2ebd85' : '#232a38'} strokeWidth={a.inv ? 1.5 : 1} />
          <text x={0} y={-18} textAnchor="middle" fontSize={12.5} fontWeight={700} fill="#e8ecf2">
            {nodeDatum.name?.slice(0, 22)}
          </text>
          <text x={0} y={-3} textAnchor="middle" fontSize={9.5} fill="#8b94a5">
            {a.id} · L{a.rel}
          </text>
          <text x={-NODE_W / 2 + 10} y={16} fontSize={10} fontWeight={700} fill="#f0b90b">
            {a.directs}D · {a.net}N
          </text>
          <text x={NODE_W / 2 - 10} y={16} textAnchor="end" fontSize={10} fontWeight={700} fill="#2ebd85">
            ${a.inv}{a.turn && a.turn !== '0' ? ` / $${a.turn}T` : ''}
          </text>
        </>
      )}
    </g>
  );
}

export default function TreeChart({ data }: { data: TreeDatum }) {
  const router = useRouter();
  const wrap = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (!wrap.current) return;
    const ro = new ResizeObserver(([e]) => {
      setSize({ w: e.contentRect.width, h: e.contentRect.height });
    });
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrap} className="treechart" style={{ width: '100%', height: '68vh', minHeight: 420 }}>
      {size.w > 0 && (
        <Tree
          data={data}
          orientation="vertical"
          pathFunc="diagonal"
          translate={{ x: size.w / 2, y: 60 }}
          nodeSize={{ x: NODE_W + 26, y: NODE_H + 46 }}
          separation={{ siblings: 1, nonSiblings: 1.15 }}
          zoom={0.72}
          scaleExtent={{ min: 0.15, max: 1.6 }}
          collapsible={false}
          pathClassFunc={() => 'tlink'}
          renderCustomNodeElement={(rd3tProps) => (
            <NodeCard
              nodeDatum={rd3tProps.nodeDatum as unknown as TreeDatum}
              onGo={(href) => href && router.push(href)}
            />
          )}
        />
      )}
    </div>
  );
}
