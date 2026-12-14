"use client";

import { useEffect, useRef, useState } from "react";
/* eslint-disable @next/next/no-img-element -- MaRs-IB images are small static files, shown as the Pattern test shows them. */
import { CORRECT_OPTION, imageUrl, type OptionId } from "@/lib/drills/pattern/pattern";
import {
  CLOCK_ITEMS, CLOCK_SECONDS, COLUMN_PUZZLES, FEATURES, NUDGE_AFTER_SECONDS, OPTION_ORDER, PICTURE_ITEMS, ROW_PUZZLES, RULE_OUT_ITEMS,
  pickFeature, type Feature,
} from "@/lib/training/thinking-guide";
import { useLater } from "./use-later";

const BLUE = "#0072B2", ORANGE = "#D55E00";
/** Each row (or column) is highlighted this long while sweeping, before the question. */
const SWEEP_MS = 1300;
/** After a puzzle is solved, it stays on screen this long before the next. */
const SOLVED_MS = 1100;
const SHOW_ANSWER_MS = 1800;

type Focus = { kind: "row" | "col"; n: number } | null;

/** A MaRs-IB puzzle; `focus` dims all but one row or column; `filled` drops the right option into the gap. */
function PatternMatrix({ item, focus, pulse = false, filled = false, onLook }: {
  item: number; focus: Focus; pulse?: boolean; filled?: boolean; onLook?: (fraction: { x: number; y: number }) => void;
}) {
  const band = focus && (focus.kind === "row"
    ? { left: "2%", width: "96%", top: `${focus.n * 33.33 + 1}%`, height: "31.5%" }
    : { top: "2%", height: "96%", left: `${focus.n * 33.33 + 1}%`, width: "31.5%" });
  return (
    <div
      className="relative aspect-square w-[min(300px,70vw)] overflow-hidden rounded-lg border border-gray-200 bg-white"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onLook?.({ x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
      }}
    >
      <img src={imageUrl(item, "M")} alt="Pattern puzzle" className="absolute inset-0 size-full" draggable={false} />
      <div className="absolute inset-0 grid grid-cols-3 grid-rows-3">
        {Array.from({ length: 9 }, (_, k) => {
          const dim = focus !== null && (focus.kind === "row" ? Math.floor(k / 3) !== focus.n : k % 3 !== focus.n);
          return (
            <div
              key={k}
              className={`relative motion-safe:transition-colors motion-safe:duration-300 ${dim ? "bg-white/80" : ""} ${k === 8 && !filled ? `rounded-[10px] outline-[2.5px] outline-offset-[-8px] outline-dashed outline-gray-400 ${pulse ? "motion-safe:animate-[gap-pulse_1.4s_ease-in-out_infinite]" : ""}` : ""}`}
            >
              {k === 8 && filled && (
                <img src={imageUrl(item, CORRECT_OPTION)} alt="" className="absolute inset-0 size-full motion-safe:animate-[drop_.35s_cubic-bezier(.2,.7,.2,1)]" />
              )}
            </div>
          );
        })}
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute rounded-[10px] border-[3px] motion-safe:transition-all motion-safe:duration-500"
        style={{ borderColor: BLUE, opacity: band ? 1 : 0, ...(band ?? {}) }}
      />
    </div>
  );
}

type OptionLook = "idle" | "out" | "right";

/** The four options in the puzzle's fixed shuffled order. `shake` (option, count) replays a little shake. */
function PatternOptions({ item, look, shake, disabled = false, onPick }: {
  item: number; look: (k: OptionId) => OptionLook; shake: { k: OptionId; n: number } | null; disabled?: boolean; onPick: (k: OptionId) => void;
}) {
  return (
    <div className="mt-3.5 grid w-[min(420px,90vw)] grid-cols-4 gap-2.5">
      {OPTION_ORDER[item].map((k, n) => {
        const l = look(k);
        return (
          <button
            key={shake?.k === k ? `${k}-${shake.n}` : k}
            type="button" disabled={disabled || l === "out"} onClick={() => onPick(k)}
            aria-label={`Option ${n + 1}${l === "out" ? ", crossed out" : ""}`}
            style={{ animationDelay: `${n * 60}ms` }}
            className={`relative aspect-square overflow-hidden rounded-[10px] bg-white p-0 motion-safe:animate-[drop_.3s_ease-out_backwards] ${l === "right" ? "border-[3px] border-[#009E73]" : "border-[1.5px] border-gray-200 hover:border-gray-400"} ${l === "out" ? "opacity-30" : ""} ${shake?.k === k ? "motion-safe:animate-[shake_.25s]" : ""} disabled:cursor-default`}
          >
            <img src={imageUrl(item, k)} alt="" className="block size-full" draggable={false} />
            {l === "out" && (
              <svg viewBox="0 0 10 10" className="absolute inset-0 size-full" aria-hidden>
                <path d="M1 1 9 9M9 1 1 9" stroke={ORANGE} strokeWidth={0.6} />
              </svg>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Frame({ round, total, status, children, done }: { round: number; total: number; status: string; children: React.ReactNode; done: boolean }) {
  return (
    <div className="flex w-full flex-col items-center">
      <p className="h-4 text-xs text-gray-500">{`Puzzle ${round + 1} of ${total}`}</p>
      <p aria-live="polite" className="mb-2.5 mt-1 min-h-7 text-lg font-semibold">{status}</p>
      {children}
      <p className="mt-2.5 h-6 font-semibold text-[#009E73]">{done ? "✓ Done" : ""}</p>
    </div>
  );
}

/** Tips 1–2: sweep the rows (or columns), then pick every feature that changes. */
export function FeatureTask({ kind, onDone }: { kind: "row" | "col"; onDone: () => void }) {
  const puzzles = kind === "row" ? ROW_PUZZLES : COLUMN_PUZZLES;
  const [round, setRound] = useState(0);
  const [focus, setFocus] = useState<Focus>({ kind, n: 0 });
  const [asking, setAsking] = useState(false);
  const [chosen, setChosen] = useState<Feature[]>([]);
  const [shake, setShake] = useState<{ f: Feature; n: number } | null>(null);
  const [solved, setSolved] = useState(false);
  const [done, setDone] = useState(false);
  const later = useLater();
  const p = puzzles[round];

  useEffect(() => {
    const a = setTimeout(() => setFocus({ kind, n: 1 }), SWEEP_MS);
    const b = setTimeout(() => { setFocus({ kind, n: 0 }); setAsking(true); }, SWEEP_MS * 2);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [round, kind]);

  function pick(f: Feature) {
    if (!asking || solved || chosen.includes(f)) return;
    const r = pickFeature(p.changes, chosen, f);
    if (r === "no") { setShake((s) => ({ f, n: (s?.n ?? 0) + 1 })); return; }
    setChosen([...chosen, f]);
    if (r === "more") return;
    setSolved(true);
    setFocus(null);
    later(() => {
      if (round + 1 < puzzles.length) {
        setRound(round + 1); setFocus({ kind, n: 0 }); setAsking(false); setChosen([]); setSolved(false);
      } else { setDone(true); onDone(); }
    }, SOLVED_MS);
  }

  const status = done ? "" : solved ? `✓ ${p.changes.join(" and ")}` : kind === "row" ? "What changes from left to right?" : "What changes from top to bottom?";
  return (
    <Frame round={round} total={puzzles.length} status={status} done={done}>
      <PatternMatrix
        item={p.item} focus={focus}
        onLook={({ x, y }) => { if (asking && !solved) setFocus({ kind, n: Math.min(2, Math.floor((kind === "row" ? y : x) * 3)) }); }}
      />
      <div className={`mt-3.5 flex max-w-[520px] flex-wrap justify-center gap-2 motion-safe:transition-opacity ${asking ? "" : "pointer-events-none opacity-0"}`}>
        {FEATURES.map((f) => (
          <button
            key={shake?.f === f ? `${f}-${shake.n}` : f} type="button" onClick={() => pick(f)}
            className={`rounded-full border px-3.5 py-2 transition-colors ${chosen.includes(f) ? "border-[#0072B2] bg-[#0072B2] text-white" : "border-gray-300 bg-white hover:border-gray-500"} ${shake?.f === f ? "motion-safe:animate-[shake_.25s]" : ""}`}
          >
            {f === "Nothing" ? "Nothing changes" : f}
          </button>
        ))}
      </div>
      <p className="mt-2 h-5 text-sm text-gray-500">{!solved && chosen.length > 0 ? "Yes, and one more thing changes" : ""}</p>
    </Frame>
  );
}

/** Tip 3: picture the missing tile, then find it among the options. */
export function PictureTask({ onDone }: { onDone: () => void }) {
  const [round, setRound] = useState(0);
  const [finding, setFinding] = useState(false);
  const [solved, setSolved] = useState(false);
  const [shake, setShake] = useState<{ k: OptionId; n: number } | null>(null);
  const [done, setDone] = useState(false);
  const later = useLater();
  const item = PICTURE_ITEMS[round];

  function pick(k: OptionId) {
    if (solved) return;
    if (k !== CORRECT_OPTION) { setShake((s) => ({ k, n: (s?.n ?? 0) + 1 })); return; }
    setSolved(true);
    later(() => {
      if (round + 1 < PICTURE_ITEMS.length) { setRound(round + 1); setFinding(false); setSolved(false); }
      else { setDone(true); onDone(); }
    }, SOLVED_MS);
  }

  return (
    <Frame round={round} total={PICTURE_ITEMS.length} status={done ? "" : solved ? "✓" : finding ? "Now find the one you pictured" : "Picture the missing tile in your head"} done={done}>
      <PatternMatrix item={item} focus={null} pulse={!finding} filled={solved} />
      <div className="flex min-h-28 flex-col items-center">
        {finding ? (
          <PatternOptions item={item} look={(k) => (solved && k === CORRECT_OPTION ? "right" : "idle")} shake={shake} disabled={solved} onPick={pick} />
        ) : (
          <button type="button" onClick={() => setFinding(true)} className="mt-4 rounded-md bg-gray-900 px-4 py-2.5 text-white hover:bg-gray-700">I&apos;ve pictured it</button>
        )}
      </div>
    </Frame>
  );
}

/** Tip 4: cross out every option that breaks a rule; the one left drops into the gap. */
export function RuleOutTask({ onDone }: { onDone: () => void }) {
  const [round, setRound] = useState(0);
  const [out, setOut] = useState<OptionId[]>([]);
  const [hint, setHint] = useState("");
  const [shake, setShake] = useState<{ k: OptionId; n: number } | null>(null);
  const [done, setDone] = useState(false);
  const later = useLater();
  const item = RULE_OUT_ITEMS[round];
  const solved = out.length === 3;

  function pick(k: OptionId) {
    if (solved || out.includes(k)) return;
    if (k === CORRECT_OPTION) { setShake((s) => ({ k, n: (s?.n ?? 0) + 1 })); setHint("That one fits every rule. Keep it."); return; }
    setHint("");
    const next = [...out, k];
    setOut(next);
    if (next.length === 3) {
      later(() => {
        if (round + 1 < RULE_OUT_ITEMS.length) { setRound(round + 1); setOut([]); }
        else { setDone(true); onDone(); }
      }, SOLVED_MS + 100);
    }
  }

  return (
    <Frame round={round} total={RULE_OUT_ITEMS.length} status={done ? "" : solved ? "✓ Only one was left" : "Cross out the ones that break a rule"} done={done}>
      <PatternMatrix item={item} focus={null} filled={solved} />
      <PatternOptions item={item} look={(k) => (out.includes(k) ? "out" : solved ? "right" : "idle")} shake={shake} onPick={pick} />
      <p className="mt-2 h-5 text-sm text-gray-500">{hint}</p>
    </Frame>
  );
}

/** Tip 5: the test's 30 seconds a puzzle; after 20, a nudge to rule out and pick. Then the answer shows. */
export function ClockTask({ onDone }: { onDone: () => void }) {
  const [round, setRound] = useState(0);
  const [left, setLeft] = useState(CLOCK_SECONDS);
  const [result, setResult] = useState<"right" | "wrong" | "time" | null>(null);
  const [done, setDone] = useState(false);
  const later = useLater();
  const item = CLOCK_ITEMS[round];
  const resultRef = useRef(result);
  useEffect(() => { resultRef.current = result; });

  function finish(r: "right" | "wrong" | "time") {
    if (resultRef.current) return;
    resultRef.current = r;
    setResult(r);
    later(() => {
      if (round + 1 < CLOCK_ITEMS.length) { setRound(round + 1); setLeft(CLOCK_SECONDS); setResult(null); }
      else { setDone(true); onDone(); }
    }, SHOW_ANSWER_MS);
  }
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });

  useEffect(() => {
    if (result) return;
    const t = setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000);
    return () => clearInterval(t);
  }, [round, result]);
  useEffect(() => { if (left === 0) finishRef.current("time"); }, [left]);

  const nudged = left <= CLOCK_SECONDS - NUDGE_AFTER_SECONDS;
  const colour = nudged ? ORANGE : BLUE;
  const C = 2 * Math.PI * 24;
  const status = done ? ""
    : result === "right" ? "✓"
      : result === "time" ? "Time's up. This was the one."
        : result === "wrong" ? "This was the one. A guess still beats a blank."
          : nudged ? "10 seconds left: rule out what you can and pick" : "30 seconds. Go.";

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative mb-1 size-14" aria-label={`${left} seconds left`}>
        <svg width="56" height="56" className="-rotate-90" aria-hidden>
          <circle cx="28" cy="28" r="24" stroke="#e5e7eb" strokeWidth="5" fill="none" />
          <circle
            cx="28" cy="28" r="24" stroke={colour} strokeWidth="5" fill="none" strokeDasharray={C} strokeDashoffset={C * (1 - left / CLOCK_SECONDS)}
            className="motion-safe:transition-[stroke-dashoffset,stroke] motion-safe:duration-1000 motion-safe:ease-linear"
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-bold tabular-nums" style={{ color: colour }}>{left}</span>
      </div>
      <Frame round={round} total={CLOCK_ITEMS.length} status={status} done={done}>
        <PatternMatrix item={item} focus={null} filled={result !== null} />
        <PatternOptions
          item={item} look={(k) => (result && k === CORRECT_OPTION ? "right" : "idle")} shake={null} disabled={result !== null}
          onPick={(k) => finish(k === CORRECT_OPTION ? "right" : "wrong")}
        />
      </Frame>
    </div>
  );
}
