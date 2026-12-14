"use client";

import { useEffect, useRef, useState } from "react";
import { PALACE, type PalaceItem } from "@/lib/training/memory-guide";

/** Each object is shown in its room with its story for this long. */
const PLACE_MS = 2200;
const START_MS = 600;
const SWITCH_MS = 900;
const NEXT_ROOM_MS = 350;

/** Simple drawn objects (the same on every device, unlike emoji). 48 × 48. */
export function PalaceIcon({ item, size = 40 }: { item: PalaceItem; size?: number }) {
  const s = { width: size, height: size };
  switch (item) {
    case "apple":
      return (
        <svg viewBox="0 0 48 48" style={s} aria-hidden>
          <path d="M24 14c-4-4-14-3-14 9 0 10 7 19 14 15 7 4 14-5 14-15 0-12-10-13-14-9z" fill="#D55E00" />
          <path d="M24 14c0-4 2-7 5-8" stroke="#6b4f2a" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M26 10c4-3 8-2 9 0-3 2-6 2-9 0z" fill="#009E73" />
        </svg>
      );
    case "key":
      return (
        <svg viewBox="0 0 48 48" style={s} aria-hidden>
          <circle cx="15" cy="24" r="8" fill="none" stroke="#E69F00" strokeWidth="4" />
          <path d="M23 24h19M36 24v6M41 24v5" stroke="#E69F00" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case "umbrella":
      return (
        <svg viewBox="0 0 48 48" style={s} aria-hidden>
          <path d="M6 24a18 18 0 0 1 36 0c-3-3-6-3-9 0-3-3-6-3-9 0-3-3-6-3-9 0-3-3-6-3-9 0z" fill="#0072B2" />
          <path d="M24 24v14a4 4 0 0 1-8 0" stroke="#111827" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 48 48" style={s} aria-hidden>
          <path d="M8 12c6-2 11-1 16 2v24c-5-3-10-4-16-2z" fill="#CC79A7" />
          <path d="M40 12c-6-2-11-1-16 2v24c5-3 10-4 16-2z" fill="#b5578d" />
        </svg>
      );
    case "candle":
      return (
        <svg viewBox="0 0 48 48" style={s} aria-hidden>
          <rect x="18" y="20" width="12" height="22" rx="2" fill="#f3f4f6" stroke="#9ca3af" strokeWidth="2" />
          <path d="M24 6c4 5 5 8 0 12-5-4-4-7 0-12z" fill="#E69F00" />
          <path d="M24 18v2" stroke="#111827" strokeWidth="2" />
        </svg>
      );
  }
}

/** The floor plan: rooms along a route (front door → hall → kitchen → living room → bedroom). */
const ROOMS = [
  { x: 20, y: 120, w: 110, h: 90 }, { x: 140, y: 120, w: 110, h: 90 }, { x: 260, y: 20, w: 150, h: 90 },
  { x: 260, y: 120, w: 150, h: 90 }, { x: 420, y: 120, w: 140, h: 90 },
];
const ROUTE = "M75 165 L195 165 L335 165 L335 65 L335 165 L490 165";

type Phase = { kind: "start" } | { kind: "place"; room: number } | { kind: "switch" } | { kind: "recall"; room: number } | { kind: "done" };

/**
 * A memory palace: one object is left in each room along a route, with a short story; then the objects
 * hide and the user walks the route again, picking what was in each room. A wrong pick just shakes.
 */
export function MemoryPalace({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>({ kind: "start" });
  const [shaking, setShaking] = useState<{ item: number; n: number } | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });

  // Placing: one room after another, then the switch to recall.
  useEffect(() => {
    const ms = phase.kind === "start" ? START_MS : phase.kind === "place" ? PLACE_MS : phase.kind === "switch" ? SWITCH_MS : null;
    if (ms === null) return;
    const t = setTimeout(() => setPhase((p) => {
      if (p.kind === "start") return { kind: "place", room: 0 };
      if (p.kind === "place") return p.room + 1 < ROOMS.length ? { kind: "place", room: p.room + 1 } : { kind: "switch" };
      return { kind: "recall", room: 0 };
    }), ms);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => { if (phase.kind === "done") doneRef.current(); }, [phase.kind]);

  const [pause, setPause] = useState(false);
  function pick(item: number) {
    if (phase.kind !== "recall" || pause) return;
    if (item !== phase.room) { setShaking((s) => ({ item, n: (s?.n ?? 0) + 1 })); return; }
    setPause(true);
    setTimeout(() => {
      setPause(false);
      setPhase(phase.room + 1 < ROOMS.length ? { kind: "recall", room: phase.room + 1 } : { kind: "done" });
    }, NEXT_ROOM_MS);
  }

  // Which objects show in the plan: while placing, those placed so far; while recalling, those found.
  const shown = (k: number) =>
    phase.kind === "place" ? k <= phase.room
      : phase.kind === "recall" ? k < phase.room || (pause && k === phase.room)
        : phase.kind === "done";
  const current = phase.kind === "place" || phase.kind === "recall" ? phase.room : -1;
  const status =
    phase.kind === "start" || phase.kind === "place" ? "Watch: one thing in each room"
      : phase.kind === "switch" ? "Now walk the route again"
        : phase.kind === "recall" ? `What's in the ${PALACE.rooms[phase.room].toLowerCase()}?`
          : "You walked the whole route";

  return (
    <div className="flex w-full flex-col items-center">
      <p aria-live="polite" className="mb-2 h-7 text-lg font-semibold">{status}</p>
      <svg viewBox="0 0 580 230" className="h-auto w-full max-w-[620px]">
        <path d={ROUTE} stroke="#d1d5db" strokeWidth={3} strokeDasharray="6 7" fill="none" />
        {ROOMS.map((r, k) => (
          <g key={k}>
            <rect
              x={r.x} y={r.y} width={r.w} height={r.h} rx={10} strokeWidth={2}
              fill={k === current ? "#eff6ff" : "#f9fafb"} stroke={k === current ? "#0072B2" : "#d1d5db"}
              className="motion-safe:transition-colors motion-safe:duration-300"
            />
            <text x={r.x + 10} y={r.y + 20} fontSize={12} fill="#6b7280">{PALACE.rooms[k]}</text>
            <g
              transform={`translate(${r.x + r.w / 2 - 22} ${r.y + r.h / 2 - 16})`}
              className={`motion-safe:transition-[opacity,translate] motion-safe:duration-500 ${shown(k) ? "opacity-100" : "-translate-y-4 opacity-0"}`}
            >
              <PalaceIcon item={PALACE.items[k].id} size={44} />
            </g>
          </g>
        ))}
      </svg>
      <p className="mt-2.5 min-h-12 max-w-[32em] text-gray-700">{phase.kind === "place" ? PALACE.items[phase.room].story : ""}</p>
      <div className="mt-2 flex min-h-16 flex-wrap justify-center gap-2.5">
        {(phase.kind === "recall" || phase.kind === "done") && PALACE.choiceOrder.map((k) => {
          const used = phase.kind === "done" || k < (phase.kind === "recall" ? phase.room : 0) || (pause && phase.kind === "recall" && k === phase.room);
          return (
            <button
              key={shaking?.item === k ? `${k}-${shaking.n}` : k} type="button" disabled={used} onClick={() => pick(k)}
              aria-label={PALACE.items[k].id}
              className={`grid size-15 place-items-center rounded-xl border border-gray-200 bg-white transition-opacity hover:border-gray-400 disabled:cursor-default disabled:opacity-25 ${shaking?.item === k ? "motion-safe:animate-[shake_.25s]" : ""}`}
            >
              <PalaceIcon item={PALACE.items[k].id} size={36} />
            </button>
          );
        })}
      </div>
      <p className="mt-3 h-6 font-semibold text-[#009E73]">{phase.kind === "done" ? "✓ Done" : ""}</p>
    </div>
  );
}
