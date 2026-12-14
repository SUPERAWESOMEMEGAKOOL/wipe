"use client";

import { useEffect, useRef, useState } from "react";
import { median } from "@/lib/stats";
import { firstVsRest, onGreen, onPress, TRY_IDLE, WAIT_MAX_MS, WAIT_MIN_MS, type TryState } from "@/lib/training/reaction-guide";
import { useLater } from "./use-later";

const BOX_LOOK: Record<TryState["kind"], string> = {
  idle: "bg-gray-900", wait: "bg-[#c0392b]", go: "bg-[#1e8e4e]", result: "bg-gray-800", soon: "bg-gray-700",
};

/**
 * A small Snap in a box: press (Space, click or tap) to start; red for a random 1–4 s; green; press. A press on
 * red, or under 100 ms after green, is "too soon" and the try repeats. Calls onTry with each good reaction.
 */
function TryBox({ onTry, onWait, locked = false, idleHint = "Space, click or tap" }: {
  onTry: (ms: number) => void; onWait?: (ms: number) => void; locked?: boolean; idleHint?: string;
}) {
  const [state, setState] = useState<TryState>(TRY_IDLE);
  const stateRef = useRef(state);
  const green = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cb = useRef({ onTry, onWait, locked });
  useEffect(() => { cb.current = { onTry, onWait, locked }; });
  useEffect(() => () => clearTimeout(green.current), []);
  useEffect(() => { if (locked) clearTimeout(green.current); }, [locked]);

  const press = () => {
    if (cb.current.locked) return;
    const now = performance.now();
    const { state: next, reaction } = onPress(stateRef.current, now);
    clearTimeout(green.current);
    if (next.kind === "wait") {
      const wait = WAIT_MIN_MS + Math.random() * (WAIT_MAX_MS - WAIT_MIN_MS);
      cb.current.onWait?.(wait);
      green.current = setTimeout(() => { stateRef.current = onGreen(stateRef.current, performance.now()); setState(stateRef.current); }, wait);
    }
    stateRef.current = next;
    setState(next);
    if (reaction !== null) cb.current.onTry(reaction);
  };
  const pressRef = useRef(press);
  useEffect(() => { pressRef.current = press; });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      if (!e.repeat) pressRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [big, small] =
    state.kind === "idle" ? ["Press to start", idleHint]
      : state.kind === "wait" ? ["Wait for green…", ""]
        : state.kind === "go" ? ["Press!", ""]
          : state.kind === "result" ? [`${state.ms} ms`, locked ? "" : "Press for the next try"]
            : state.tooFast ? ["Too fast to be a reaction", "Under 100 ms. This try repeats."] : ["Too soon!", "This try repeats. Press to go again."];

  return (
    <div
      role="button" tabIndex={0} aria-live="polite"
      onPointerDown={(e) => { e.preventDefault(); press(); }}
      className={`grid h-52 w-[min(560px,88vw)] cursor-pointer touch-manipulation select-none place-items-center rounded-2xl text-white transition-colors duration-100 ${BOX_LOOK[state.kind]}`}
    >
      <div>
        <p className="text-[clamp(24px,6vw,34px)] font-bold tabular-nums">{big}</p>
        <p className="mt-1 h-5 text-sm opacity-85">{small}</p>
      </div>
    </div>
  );
}

const Status = ({ children }: { children: React.ReactNode }) => <p aria-live="polite" className="mb-2.5 min-h-7 text-[17px] font-semibold">{children}</p>;
const Done = ({ done }: { done: boolean }) => <p className="mt-2.5 h-6 font-semibold text-[#009E73]">{done ? "✓ Done" : ""}</p>;
const Chip = ({ ms, colour }: { ms: number; colour?: string }) => (
  <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[13px] tabular-nums motion-safe:animate-[drop_.3s_ease-out]" style={colour ? { border: `1.5px solid ${colour}` } : undefined}>{ms} ms</span>
);

const PARTS = [
  { name: "Hand in your lap", say: "Part 1: start each try with your hand in your lap.", colour: "#9ca3af" },
  { name: "Finger resting", say: "Part 2: now rest a finger on Space (or on the screen).", colour: "#0072B2" },
];
const TRIES_PER_PART = 3;

/** Tip 1: three tries from the lap, three with a finger resting; then the two medians side by side. */
export function ReadyTask({ onDone }: { onDone: () => void }) {
  const [times, setTimes] = useState<number[][]>([[], []]);
  const [part, setPart] = useState(0);
  const [pausing, setPausing] = useState(false);
  const [grown, setGrown] = useState(false);
  const later = useLater();
  const done = times[1].length === TRIES_PER_PART;

  function onTry(ms: number) {
    const next = times.map((t, k) => (k === part ? [...t, ms] : t));
    setTimes(next);
    if (next[part].length < TRIES_PER_PART) return;
    if (part === 0) { setPausing(true); later(() => { setPart(1); setPausing(false); }, 900); return; }
    later(() => setGrown(true), 50);
    onDone();
  }

  const m = times.map((t) => median(t) ?? 0);
  const hi = Math.max(...m, 1);
  return (
    <div className="flex w-full flex-col items-center">
      <Status>{done ? (m[1] < m[0] ? `Resting your finger was ${Math.round(m[0] - m[1])} ms faster` : "Compare your two medians") : PARTS[part].say}</Status>
      <TryBox key={part} onTry={onTry} locked={pausing || done} idleHint={part === 1 ? "Finger resting" : "Hand in your lap"} />
      <div className="mt-3 flex min-h-8 flex-wrap justify-center gap-2">
        {!done && times[part].map((ms, k) => <Chip key={k} ms={ms} colour={PARTS[part].colour} />)}
      </div>
      {done && (
        <div className="mt-2 flex h-40 items-end justify-center gap-7">
          {PARTS.map((p, k) => (
            <div key={p.name} className="flex w-24 flex-col items-center gap-1.5 text-[13px] text-gray-600">
              <b className="text-lg tabular-nums text-gray-900">{Math.round(m[k])} ms</b>
              <i className="block w-full rounded-t-md motion-safe:transition-[height] motion-safe:duration-700" style={{ background: p.colour, height: grown ? Math.round((100 * m[k]) / hi) : 0 }} />
              {p.name}
            </div>
          ))}
        </div>
      )}
      <Done done={done} />
    </div>
  );
}

const GUESS_TRIES = 5;

/** Tip 2: five tries; a strip marks each random wait, so it is plain that no two are the same. */
export function GuessTask({ onDone }: { onDone: () => void }) {
  const [waits, setWaits] = useState<number[]>([]);
  const [times, setTimes] = useState<number[]>([]);
  const done = times.length === GUESS_TRIES;
  return (
    <div className="flex w-full flex-col items-center">
      <Status>{done ? "No two waits were the same. Only the green tells you when." : `${GUESS_TRIES} tries. Watch how different the waits are.`}</Status>
      <TryBox locked={done} onWait={(w) => setWaits((ws) => [...ws, w])} onTry={(ms) => { const t = [...times, ms]; setTimes(t); if (t.length === GUESS_TRIES) onDone(); }} />
      <div className="relative mt-3 h-7 w-[min(560px,88vw)] border-t-2 border-gray-200" aria-hidden>
        {[1, 2, 3, 4].map((s) => <span key={s} className="absolute top-2 -translate-x-1/2 text-[11px] text-gray-500" style={{ left: `${((s - 1) / 3) * 100}%` }}>{s} s</span>)}
        {waits.map((w, k) => (
          <i key={k} className="absolute -top-[7px] block size-3 -translate-x-1/2 rounded-full bg-[#c0392b] motion-safe:animate-[drop_.3s_ease-out]" style={{ left: `${((w - WAIT_MIN_MS) / (WAIT_MAX_MS - WAIT_MIN_MS)) * 100}%` }} />
        ))}
      </div>
      <div className="mt-1 flex min-h-8 flex-wrap justify-center gap-2">{times.map((ms, k) => <Chip key={k} ms={ms} />)}</div>
      <Done done={done} />
    </div>
  );
}

const WARM_TRIES = 8;

/** Tip 3: eight tries drawn as bars (the first two in orange); then the first two against the rest. */
export function FirstTriesTask({ onDone }: { onDone: () => void }) {
  const [times, setTimes] = useState<number[]>([]);
  const done = times.length === WARM_TRIES;
  const hi = Math.max(...times, 400);
  const { first, rest } = firstVsRest(times);
  return (
    <div className="flex w-full flex-col items-center">
      <Status>
        {!done ? `${WARM_TRIES} quick tries. Watch your bars build up.`
          : first > rest ? `Your first two were ${Math.round(first - rest)} ms slower than the rest`
            : "Your first two were as quick as the rest. A warm start."}
      </Status>
      <TryBox locked={done} onTry={(ms) => { const t = [...times, ms]; setTimes(t); if (t.length === WARM_TRIES) onDone(); }} />
      <div className="mt-6 flex h-36 items-end gap-1.5" aria-label="Your tries">
        {times.map((ms, k) => (
          <div
            key={k} className="relative w-[34px] rounded-t-[5px] motion-safe:transition-[height] motion-safe:duration-500"
            style={{ height: Math.round((120 * ms) / hi), background: k < 2 ? "#D55E00" : "#0072B2" }}
          >
            <span className="absolute -top-[18px] left-1/2 -translate-x-1/2 text-[11px] tabular-nums text-gray-600">{ms}</span>
          </div>
        ))}
      </div>
      <Done done={done} />
    </div>
  );
}
