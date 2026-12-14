"use client";

import { useEffect, useRef, useState } from "react";
import { chunks, keypadTile, tap, type GridTip, type Tile } from "@/lib/training/memory-guide";

/** The Chain test's speed: each tile lit for 500 ms, 250 ms apart. */
const SHOW_MS = 500;
const GAP_MS = 250;
/** Before each sequence, a moment to get ready; between groups of three, a longer pause. */
const READY_MS = 700;
const GROUP_PAUSE_MS = 550;
/** The shape stays drawn this long, then fades; numbers stay this long after the last tile. */
const SHAPE_MS = 1500;
const SHAPE_FADE_MS = 400;
const NUMBERS_MS = 600;
/** After a miss, "watch again" for this long; after a round, the ✓ holds this long. */
const MISS_MS = 1100;
const HOLD_MS = 900;

const INK = "#111827";
const GROUP_COLOURS = ["#0072B2", "#D55E00", "#CC79A7"];
const NUMBER_COLOUR = "#0072B2";

/** Tile centres in a 252 × 252 box (three 77-unit tiles, 10.5 apart). */
const centre = (t: Tile) => [(t % 3) * 87.3 + 38.7, Math.floor(t / 3) * 87.3 + 38.7];

type Phase = "watch" | "turn" | "miss" | "ok";

/**
 * Rounds of: watch the sequence (with the tip's helper), then repeat it by tapping the tiles or pressing
 * 1–9. A miss replays the same round. Calls onDone after the last round. Nothing is scored or saved.
 */
export function MemoryGridTask({ tip, onDone }: { tip: GridTip; onDone: () => void }) {
  const [round, setRound] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>("watch");
  const [lit, setLit] = useState<{ tile: Tile; colour: string } | null>(null);
  const [tapped, setTapped] = useState<Tile | null>(null);
  const [shape, setShape] = useState<"off" | "draw" | "fade">("off");
  const [group, setGroup] = useState(-1);
  const [readout, setReadout] = useState<{ text: string; hidden: boolean }>({ text: "", hidden: false });
  const [done, setDone] = useState(false);
  const progress = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  const seq = tip.rounds[round];
  const groups = tip.helper === "chunks" ? chunks(seq) : [seq];

  // Play the sequence for this round (again after a miss).
  useEffect(() => {
    let alive = true;
    const sleep = (ms: number) => new Promise<void>((res, rej) => setTimeout(() => (alive ? res() : rej(new Error("stopped"))), ms));
    (async () => {
      setPhase("watch"); setShape("off"); setGroup(-1); setReadout({ text: "", hidden: false });
      await sleep(READY_MS);
      let text = "";
      for (let g = 0; g < groups.length; g++) {
        setGroup(g);
        const colour = tip.helper === "chunks" ? GROUP_COLOURS[g] : tip.helper === "numbers" ? NUMBER_COLOUR : INK;
        for (const t of groups[g]) {
          if (tip.helper === "numbers") { text += (text ? " " : "") + (t + 1); setReadout({ text, hidden: false }); }
          setLit({ tile: t, colour });
          await sleep(SHOW_MS);
          setLit(null);
          await sleep(GAP_MS);
        }
        if (tip.helper === "chunks") await sleep(GROUP_PAUSE_MS);
      }
      if (tip.helper === "shape") {
        setShape("draw"); await sleep(SHAPE_MS);
        setShape("fade"); await sleep(SHAPE_FADE_MS);
        setShape("off");
      }
      if (tip.helper === "numbers") { await sleep(NUMBERS_MS); setReadout({ text, hidden: true }); }
      progress.current = 0;
      setPhase("turn");
    })().catch(() => {});
    return () => { alive = false; setLit(null); };
    // groups is derived from round; replaying on attempt is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, attempt, tip]);

  function onTile(t: Tile) {
    if (phase !== "turn") return;
    setTapped(t);
    later(() => setTapped((x) => (x === t ? null : x)), 180);
    const result = tap(seq, progress.current, t);
    if (result === "next") { progress.current++; return; }
    if (result === "miss") {
      setPhase("miss");
      later(() => setAttempt((a) => a + 1), MISS_MS);
      return;
    }
    setPhase("ok");
    if (tip.helper === "numbers") setReadout((r) => ({ ...r, hidden: false }));
    later(() => {
      if (round + 1 < tip.rounds.length) setRound(round + 1);
      else { setDone(true); doneRef.current(); }
    }, HOLD_MS);
  }
  const onTileRef = useRef(onTile);
  useEffect(() => { onTileRef.current = onTile; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = keypadTile(e.key);
      if (t !== null) { e.preventDefault(); onTileRef.current(t); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const status = done ? "" : phase === "watch" ? (shape !== "off" ? "That's the shape" : "Watch…") : phase === "turn" ? "Your turn" : phase === "miss" ? "Not quite. Watch again." : "✓";
  const path = seq.map((t, n) => `${n ? "L" : "M"}${centre(t).join(" ")}`).join(" ");

  return (
    <div className="flex w-full flex-col items-center">
      <p className="h-4 text-xs text-gray-500">{`Round ${round + 1} of ${tip.rounds.length}`}</p>
      <p aria-live="polite" className="mb-2.5 mt-1.5 h-7 text-lg font-semibold">{status}</p>
      <div className="relative size-[min(252px,70vw)]">
        <div className="absolute inset-0 grid grid-cols-3 gap-[4%]">
          {Array.from({ length: 9 }, (_, t) => {
            const on = lit?.tile === t ? lit.colour : tapped === t ? INK : null;
            return (
              <button
                key={t} type="button" onClick={() => onTile(t)} disabled={phase !== "turn"}
                aria-label={`Tile ${t + 1}`}
                style={on ? { background: on, color: "#fff" } : undefined}
                className={`grid place-items-center rounded-[10px] bg-gray-200 text-2xl font-bold motion-safe:transition-[background,transform,color] motion-safe:duration-150 ${tip.helper === "numbers" ? "text-gray-400" : "text-transparent"} ${tapped === t ? "scale-95" : ""} ${phase === "turn" ? "cursor-pointer" : "cursor-default"}`}
              >
                {t + 1}
              </button>
            );
          })}
        </div>
        {shape !== "off" && (
          <svg viewBox="0 0 252 252" className="pointer-events-none absolute inset-0 overflow-visible" aria-hidden>
            <path
              d={path} pathLength={1} fill="none" stroke="#0072B2" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="1"
              className={`motion-safe:animate-[draw_1s_ease_forwards] transition-opacity duration-[400ms] ${shape === "fade" ? "opacity-0" : ""}`}
            />
          </svg>
        )}
      </div>
      {tip.helper === "chunks" && (
        <div className="mt-3.5 flex h-5 justify-center gap-3.5" aria-hidden>
          {groups.map((g, k) => (
            <span
              key={k} style={{ borderColor: GROUP_COLOURS[k] }}
              className={`flex gap-1 rounded-full border-[1.5px] px-1.5 py-[3px] transition-opacity ${k <= group && phase === "watch" ? "opacity-100" : "opacity-25"}`}
            >
              {g.map((_, j) => <i key={j} className="block size-2 rounded-full" style={{ background: GROUP_COLOURS[k] }} />)}
            </span>
          ))}
        </div>
      )}
      {tip.helper === "numbers" && (
        <p className={`mt-3.5 h-10 font-mono text-[28px] tracking-[0.25em] transition-opacity duration-300 ${readout.hidden ? "opacity-0" : ""}`}>{readout.text}</p>
      )}
      <p className="mt-3 h-6 font-semibold text-[#009E73]">{done ? "✓ Done" : ""}</p>
    </div>
  );
}
