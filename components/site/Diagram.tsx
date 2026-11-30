"use client";
import { motion } from "motion/react";

/**
 * Pipeline diagrams drawn as SVG: hairline nodes, mono labels, and a brass pulse that travels
 * along each wire so the direction of data is obvious at a glance.
 */

export interface DNode {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  title: string;
  sub?: string;
  tone?: "brass" | "jade" | "sindoor" | "plain";
}
export interface DEdge {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
}

const COLOR = { brass: "#d6ad62", jade: "#42d392", sindoor: "#ff5b3a", plain: "rgba(255,255,255,0.35)" };

function anchor(n: DNode, side: "l" | "r" | "t" | "b") {
  const w = n.w ?? 180;
  const h = n.h ?? 64;
  if (side === "l") return [n.x, n.y + h / 2];
  if (side === "r") return [n.x + w, n.y + h / 2];
  if (side === "t") return [n.x + w / 2, n.y];
  return [n.x + w / 2, n.y + h];
}

function path(a: DNode, b: DNode) {
  const aw = a.w ?? 180;
  const bw = b.w ?? 180;
  const horizontal = b.x >= a.x + aw - 10 || a.x >= b.x + bw - 10;
  if (horizontal) {
    const leftToRight = b.x > a.x;
    const [x1, y1] = anchor(a, leftToRight ? "r" : "l");
    const [x2, y2] = anchor(b, leftToRight ? "l" : "r");
    const mx = (x1 + x2) / 2;
    return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  }
  const down = b.y > a.y;
  const [x1, y1] = anchor(a, down ? "b" : "t");
  const [x2, y2] = anchor(b, down ? "t" : "b");
  const my = (y1 + y2) / 2;
  return `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`;
}

export function Diagram({ nodes, edges, width, height, label }: { nodes: DNode[]; edges: DEdge[]; width: number; height: number; label: string }) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full min-w-[760px]" role="img" aria-label={label}>
        <defs>
          <pattern id="dgrid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M24 0H0V24" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
          </pattern>
          <radialGradient id="pulse">
            <stop offset="0" stopColor="#f6e1ad" stopOpacity="1" />
            <stop offset="1" stopColor="#d6ad62" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width={width} height={height} fill="url(#dgrid)" />
        {edges.map((e, i) => {
          const a = byId.get(e.from)!;
          const b = byId.get(e.to)!;
          const d = path(a, b);
          return (
            <g key={i}>
              <motion.path
                d={d}
                fill="none"
                stroke="rgba(255,255,255,0.16)"
                strokeWidth={1.2}
                strokeDasharray={e.dashed ? "4 5" : undefined}
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, delay: 0.1 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
              />
              <circle r="3.2" fill="url(#pulse)">
                <animateMotion dur={`${2.6 + (i % 4) * 0.4}s`} repeatCount="indefinite" begin={`${(i * 0.37) % 2}s`} path={d} />
              </circle>
              {e.label && (() => {
                const [x1, y1] = anchor(a, "r");
                const [x2, y2] = anchor(b, "l");
                return (
                  <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 8} textAnchor="middle" className="fill-[#6e6b65] font-mono text-[10px] uppercase tracking-[0.12em]">
                    {e.label}
                  </text>
                );
              })()}
            </g>
          );
        })}
        {nodes.map((n, i) => {
          const w = n.w ?? 180;
          const h = n.h ?? 64;
          const c = COLOR[n.tone ?? "plain"];
          return (
            <motion.g
              key={n.id}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            >
              <rect x={n.x} y={n.y} width={w} height={h} rx={14} fill="#121115" stroke={n.tone && n.tone !== "plain" ? c : "rgba(255,255,255,0.1)"} strokeOpacity={n.tone && n.tone !== "plain" ? 0.55 : 1} />
              <rect x={n.x + 12} y={n.y + 14} width={3} height={h - 28} rx={1.5} fill={c} opacity={0.9} />
              <text x={n.x + 24} y={n.y + (n.sub ? h / 2 - 3 : h / 2 + 5)} className="fill-[#eceae4] text-[13.5px]" style={{ fontFamily: "var(--font-geist-sans)" }}>
                {n.title}
              </text>
              {n.sub && (
                <text x={n.x + 24} y={n.y + h / 2 + 15} className="fill-[#8a867e] font-mono text-[10.5px]">
                  {n.sub}
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}
