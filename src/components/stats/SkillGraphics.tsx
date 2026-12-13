"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { DRILLS, maxLevel } from "@/lib/drills/registry";
import type { DrillId } from "@/lib/drills/types";
import { formatScore } from "@/components/drill/format";

/** Chart inks: one series in near-black, recessive greys for everything else. */
const INK = "#111827";
const WASH = "rgba(17, 24, 39, 0.08)";
const GRID = "#e5e7eb";
const REF = "#6b7280";

/** The element's width in pixels (so charts draw at their real size and text is never stretched). */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    setWidth(el.clientWidth);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Three round tick values covering [lo, hi]. */
function ticks(lo: number, hi: number): number[] {
  const raw = (hi - lo) / 2 || 1;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const start = Math.floor(lo / step) * step;
  return [start, start + step, start + 2 * step];
}

/**
 * Every standard-settings score, Day One first, as a line. Up is always better: for drills where a
 * lower score is better (reaction time) the axis is turned over. The Day One score is a dashed line.
 */
export function ProgressChart({ drillId, values }: { drillId: DrillId; values: number[] }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const up = DRILLS[drillId].higherIsBetter;
  const height = 132;
  const pad = { l: 40, r: 62, t: 12, b: 22 };

  if (values.length < 2) {
    return (
      <div ref={box} className="flex h-[132px] items-center justify-center rounded-md bg-gray-50 text-sm text-gray-500">
        Take a standard test to start your line.
      </div>
    );
  }

  const [t0, , t2] = ticks(Math.min(...values), Math.max(...values));
  const lo = Math.min(t0, ...values), hi = Math.max(t2, ...values);
  const plotW = Math.max(1, width - pad.l - pad.r), plotH = height - pad.t - pad.b;
  const x = (i: number) => pad.l + (i / (values.length - 1)) * plotW;
  const y = (v: number) => {
    const f = (v - lo) / (hi - lo || 1);
    return pad.t + (up ? 1 - f : f) * plotH;
  };
  const line = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const base = pad.t + plotH; // the wash always sits under the line
  const area = `${x(0)},${base} ${line} ${x(values.length - 1)},${base}`;
  const last = values.length - 1;
  const label = (i: number) => (i === 0 ? "Day One" : `Test ${i}`);

  return (
    <div ref={box} className="relative">
      {width > 0 && (
        <svg
          width={width} height={height} className="block touch-none"
          role="img" aria-label={`Standard tests, Day One first: ${values.map((v) => formatScore(drillId, v)).join(", ")}`}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const i = Math.round(((e.clientX - r.left - pad.l) / plotW) * last);
            setHover(Math.max(0, Math.min(last, i)));
          }}
          onPointerLeave={() => setHover(null)}
        >
          {ticks(lo, hi).filter((t) => t >= lo && t <= hi).map((t) => (
            <g key={t}>
              <line x1={pad.l} x2={pad.l + plotW} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} />
              <text x={pad.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-gray-500 text-[11px] tabular-nums">
                {/* Bare numbers: the unit is on the labelled end point. */}
                {Math.round(t).toLocaleString()}
              </text>
            </g>
          ))}
          <polygon points={area} fill={WASH} />
          {/* Day One reference: dashed, full width, named at its end. */}
          <line x1={pad.l} x2={pad.l + plotW} y1={y(values[0])} y2={y(values[0])} stroke={REF} strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={pad.l + plotW + 6} y={y(values[0])} dy="0.32em" className="fill-gray-500 text-[11px]">Day One</text>
          <polyline points={line} fill="none" stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + plotH} stroke={GRID} strokeWidth={1} />}
          {[hover ?? last].map((i) => (
            <circle key={i} cx={x(i)} cy={y(values[i])} r={4.5} fill={INK} stroke="white" strokeWidth={2} />
          ))}
          {/* The latest score, at the end of the line (only when the Day One label is out of the way). */}
          {Math.abs(y(values[last]) - y(values[0])) > 14 && (
            <text x={pad.l + plotW + 6} y={y(values[last])} dy="0.32em" className="fill-gray-900 text-[11px] font-semibold tabular-nums">
              {formatScore(drillId, values[last])}
            </text>
          )}
          <text x={pad.l} y={height - 4} className="fill-gray-500 text-[11px]">Day One</text>
          <text x={pad.l + plotW} y={height - 4} textAnchor="end" className="fill-gray-500 text-[11px]">{label(last)}</text>
        </svg>
      )}
      {hover !== null && width > 0 && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-md border border-gray-200 bg-white px-2 py-1 text-xs shadow-sm"
          style={{ left: x(hover), top: y(values[hover]) - 10 }}
        >
          <span className="text-gray-500">{label(hover)} · </span>
          <span className="font-semibold tabular-nums">{formatScore(drillId, values[hover])}</span>
        </div>
      )}
      {!up && <p className="mt-1 text-[11px] text-gray-500">Faster is higher on this chart.</p>}
    </div>
  );
}

/** Day One, now, best (and the last checkpoint) as bars from one baseline, each with its value at the tip. */
export function CompareBars({ drillId, rows }: { drillId: DrillId; rows: { label: string; value: number | null; strong?: boolean }[] }) {
  const shown = rows.filter((r): r is { label: string; value: number; strong?: boolean } => r.value !== null);
  if (shown.length === 0) return null;
  const max = Math.max(...shown.map((r) => r.value)) || 1;
  return (
    <div className="flex flex-col gap-2">
      {shown.map((r) => (
        <div key={r.label} className="grid grid-cols-[6.5rem_1fr] items-center gap-3 text-xs">
          <span className="text-gray-500">{r.label}</span>
          <div className="flex items-center gap-2">
            <div
              className={`h-2.5 rounded-r ${r.strong ? "bg-gray-900" : "bg-gray-300"}`}
              style={{ width: `calc((100% - 4.5rem) * ${r.value / max})`, minWidth: 4 }}
            />
            <span className={`tabular-nums ${r.strong ? "font-semibold text-gray-900" : "text-gray-600"}`}>{formatScore(drillId, r.value)}</span>
          </div>
        </div>
      ))}
      {!DRILLS[drillId].higherIsBetter && <p className="text-[11px] text-gray-500">Shorter bars are faster.</p>}
    </div>
  );
}

/** The training level as a row of steps, filled up to the current one. */
export function LevelMeter({ drillId, level }: { drillId: DrillId; level: number | null }) {
  const steps = maxLevel(drillId);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="text-gray-500">Training level</span>
        <span className="tabular-nums"><span className="font-semibold text-gray-900">{level ?? "—"}</span><span className="text-gray-500"> / {steps}</span></span>
      </div>
      <div className="flex gap-[2px]" role="img" aria-label={`Training level ${level ?? "not set"} of ${steps}`}>
        {Array.from({ length: steps }, (_, i) => (
          <span key={i} className={`h-2 flex-1 first:rounded-l last:rounded-r ${level !== null && i < level ? "bg-gray-900" : "bg-gray-200"}`} />
        ))}
      </div>
    </div>
  );
}
