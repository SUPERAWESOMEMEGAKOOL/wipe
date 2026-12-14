"use client";

import { useState } from "react";
import { GRID, INK, useWidth } from "./SkillGraphics";

const fmt = (n: number) => n.toLocaleString("en-US");
const date = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });

/** Every day's score (best three skills, out of 3,000) as bars, oldest on the left. */
export function DailyScoreChart({ days }: { days: { day: string; total: number; skills: number }[] }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 150;
  const pad = { l: 44, r: 8, t: 10, b: 22 };

  if (days.length === 0) {
    return (
      <div ref={box} className="flex h-[150px] items-center justify-center rounded-md bg-gray-50 text-sm text-gray-500">
        Play three skills in a day to get your first score.
      </div>
    );
  }

  const plotW = Math.max(1, width - pad.l - pad.r), plotH = height - pad.t - pad.b;
  const slot = plotW / days.length;
  const barW = Math.max(2, Math.min(28, slot * 0.7));
  const x = (i: number) => pad.l + slot * i + (slot - barW) / 2;
  const y = (v: number) => pad.t + (1 - v / 3000) * plotH;
  const shown = hover ?? days.length - 1;

  return (
    <div ref={box} className="relative">
      {width > 0 && (
        <svg
          width={width} height={height} className="block touch-none" role="img"
          aria-label={`Daily scores out of 3,000: ${days.map((d) => `${date(d.day)} ${fmt(d.total)}`).join(", ")}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover(Math.max(0, Math.min(days.length - 1, Math.floor((e.clientX - r.left - pad.l) / slot))));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {[0, 1000, 2000, 3000].map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={pad.l + plotW} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-gray-500 text-[11px] tabular-nums">{fmt(t)}</text>
            </g>
          ))}
          {days.map((d, i) => (
            // A day with fewer than three skills is a lighter bar: its score is still filling up.
            <rect key={d.day} x={x(i)} y={y(d.total)} width={barW} height={Math.max(0, y(0) - y(d.total))} rx={2}
              fill={INK} opacity={d.skills >= 3 ? (i === shown ? 1 : 0.75) : 0.3} />
          ))}
          <text x={pad.l} y={height - 4} className="fill-gray-500 text-[11px]">{date(days[0].day)}</text>
          {days.length > 1 && <text x={pad.l + plotW} y={height - 4} textAnchor="end" className="fill-gray-500 text-[11px]">{date(days[days.length - 1].day)}</text>}
        </svg>
      )}
      {width > 0 && (
        <p className="mt-1 text-sm">
          <span className="text-gray-500">{date(days[shown].day)} · </span>
          <span className="font-semibold tabular-nums">{fmt(days[shown].total)}</span>
          <span className="text-gray-500"> / 3,000{days[shown].skills < 3 ? ` · ${days[shown].skills} of 3 skills` : ""}</span>
        </p>
      )}
    </div>
  );
}
