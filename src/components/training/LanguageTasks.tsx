"use client";

import { useEffect, useRef, useState } from "react";
import { IDLE_DELAY, MIN_WORD_LENGTH, loadWordData, normaliseWord, whileTyping, type WordData } from "@/lib/drills/word-burst/word-burst";
import {
  addRoot, CLUSTER_GOAL, clusterKey, couldReach, nextSwitch, ROOT_GOAL, ROOTS_EMPTY, SHORT_GOAL, SHORT_MAX, STUCK_MS,
  TREE_PREFIXES, type Roots,
} from "@/lib/training/language-guide";
import { useLater } from "./use-later";

const BLUE = "#0072B2", ORANGE = "#D55E00", GREEN = "#009E73";
const GROUP_COLOURS = [BLUE, ORANGE, "#CC79A7", GREEN, "#E69F00", "#56B4E9"];

const Done = ({ done }: { done: boolean }) => <p className="mt-2.5 h-6 font-semibold text-[#009E73]">{done ? "✓ Done" : ""}</p>;
const Status = ({ children }: { children: React.ReactNode }) => <p className="mb-2.5 min-h-7 text-[17px] font-semibold">{children}</p>;

/** "shake": refused (the box gives a small shake). The box clears either way. */
type WordReply = "shake" | void;

/**
 * A word box that works like Word Burst: a real word that fits the tip is sent by itself (at once, or after a
 * short pause if it might grow). Nothing turns red while typing; anything else is marked wrong only when the
 * user sends it with Space or Enter, with a short reason under the box.
 */
function WordEntry({ data, fits = () => true, rule, onWord, placeholder, disabled = false }: {
  data: WordData;
  /** The tip's own rule (e.g. starts with "sh"); words that break it aren't sent by themselves. */
  fits?: (w: string) => boolean;
  /** The rule in words, shown when a sent word breaks it (e.g. "Start it with sh"). */
  rule?: string;
  onWord: (word: string, base: string) => WordReply;
  placeholder: string;
  disabled?: boolean;
}) {
  const [value, setValue] = useState("");
  const [shake, setShake] = useState(false);
  const [why, setWhy] = useState("");
  const idle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const onWordRef = useRef(onWord);
  useEffect(() => { onWordRef.current = onWord; });
  useEffect(() => { if (!disabled) ref.current?.focus(); }, [disabled]);
  useEffect(() => () => { if (idle.current) clearTimeout(idle.current); }, []);

  const letter = data.sorted[0]?.[0] ?? "";
  const baseOf = (w: string) => data.forms.get(w) ?? w;
  const wrong = (reason: string) => { setWhy(reason); setShake(true); };
  const send = (w: string) => {
    if (idle.current) clearTimeout(idle.current);
    setValue("");
    setWhy("");
    if (onWordRef.current(w, baseOf(w)) === "shake") setShake(true);
  };
  /** Space or Enter: send what is typed, and say why if it doesn't count. */
  const sendTyped = (w: string) => {
    if (!w) return;
    if (idle.current) clearTimeout(idle.current);
    setValue("");
    if (!w.startsWith(letter)) return wrong(`${w} — doesn't start with ${letter.toUpperCase()}`);
    if (w.length < MIN_WORD_LENGTH) return wrong(`${w} — too short`);
    if (!data.set.has(w)) return wrong(`${w} — not a word we know`);
    if (!fits(w)) return wrong(`${w} — ${rule ?? "doesn't fit this tip"}`);
    send(w);
  };

  return (
    <div className="flex flex-col items-center">
      <input
        ref={ref}
        onAnimationEnd={() => setShake(false)}
        value={value}
        disabled={disabled}
        aria-label="Type a word"
        aria-describedby="word-why"
        autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false}
        enterKeyHint="send"
        placeholder={placeholder}
        onKeyDown={(e) => {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          sendTyped(value);
        }}
        onChange={(e) => {
          if (idle.current) clearTimeout(idle.current);
          const raw = normaliseWord(e.target.value);
          const w = raw.replace(/[^a-z]/g, "");
          // A space typed (phones often don't report Space as a key) sends the word, like Space or Enter.
          if (/\s/.test(e.target.value)) return sendTyped(w);
          setValue(w);
          setWhy("");
          if (!fits(w)) return;
          const action = whileTyping(w, data.sorted, baseOf);
          if (action === "send") send(w);
          else if (action === "wait") idle.current = setTimeout(() => send(w), IDLE_DELAY.start);
        }}
        className={`w-[min(320px,80vw)] rounded-t-md border-b-[3px] border-gray-900 bg-gray-50 px-3 py-2 text-center text-2xl font-semibold outline-none disabled:opacity-60 ${shake ? "motion-safe:animate-[shake_.25s]" : ""}`}
      />
      <p id="word-why" aria-live="polite" className="mt-1 min-h-5 text-sm font-semibold text-[#D55E00]">{why}</p>
    </div>
  );
}

/** Loads one letter's words, then shows the task. */
function WithWords({ letter, children }: { letter: string; children: (data: WordData) => React.ReactNode }) {
  const [data, setData] = useState<WordData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    loadWordData(letter).then((d) => { if (live) setData(d); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [letter]);
  if (failed) return <p className="text-gray-600">Couldn&apos;t load the word list. Check your connection and reload.</p>;
  if (!data) return <p className="text-gray-500">Loading words…</p>;
  return <>{children(data)}</>;
}

/** Tip 1: S in the middle, a branch per second letter. Fill them one at a time. */
export function TreeTask({ onDone }: { onDone: () => void }) {
  return <WithWords letter="s">{(data) => <Tree data={data} onDone={onDone} />}</WithWords>;
}

function Tree({ data, onDone }: { data: WordData; onDone: () => void }) {
  const [found, setFound] = useState<string[]>([]);
  const k = found.length, done = k === TREE_PREFIXES.length, prefix = TREE_PREFIXES[Math.min(k, TREE_PREFIXES.length - 1)];
  const cx = 300, cy = 130;
  const pos = TREE_PREFIXES.map((_, j) => {
    const a = Math.PI * (1.05 + j * 0.225);
    return [cx + Math.cos(a) * 190, cy + Math.sin(a) * 105 + 25] as const;
  });
  return (
    <>
      <Status>{done ? "Five words in seconds, one branch at a time" : `A word starting with ${prefix}…`}</Status>
      <svg viewBox="0 0 600 250" className="w-[min(600px,92vw)] overflow-visible" aria-hidden>
        <circle cx={cx} cy={cy} r={30} fill="#111827" />
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize={28} fontWeight={700} fill="#fff">S</text>
        {TREE_PREFIXES.map((p, j) => {
          const [x, y] = pos[j];
          const col = j < k ? GREEN : j === k ? BLUE : null;
          return (
            <g key={p}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={col ?? "#e5e7eb"} strokeWidth={3} className="transition-[stroke] duration-300" />
              <circle cx={x} cy={y} r={24} fill="#fff" stroke={col ?? "#d1d5db"} strokeWidth={2} className="transition-[stroke] duration-300" />
              <text x={x} y={y + 6} textAnchor="middle" fontSize={17} fontWeight={700} fill={col ?? "#9ca3af"}>{p}–</text>
              {found[j] && (
                <text x={x} y={y - 32} textAnchor="middle" fontSize={16} fontWeight={600} fill={GREEN} className="motion-safe:animate-[drop_.35s_ease-out]">{found[j]}</text>
              )}
            </g>
          );
        })}
      </svg>
      <WordEntry
        data={data}
        disabled={done}
        placeholder={`${prefix}…`}
        fits={(w) => couldReach(w, prefix)}
        rule={`start it with ${prefix}`}
        onWord={(w) => {
          if (!w.startsWith(prefix) || done) return "shake";
          const next = [...found, w];
          setFound(next);
          if (next.length === TREE_PREFIXES.length) onDone();
        }}
      />
      <Done done={done} />
    </>
  );
}

/** Tip 2: words gather in groups by their first two letters; after a pause, a nudge to switch. */
export function ClusterTask({ onDone }: { onDone: () => void }) {
  return <WithWords letter="t">{(data) => <Clusters data={data} onDone={onDone} />}</WithWords>;
}

function Clusters({ data, onDone }: { data: WordData; onDone: () => void }) {
  const [groups, setGroups] = useState<[string, string[]][]>([]);
  const [bases, setBases] = useState<string[]>([]);
  const [last, setLast] = useState(() => performance.now());
  const [now, setNow] = useState(last);
  const [note, setNote] = useState("");
  const later = useLater();
  const count = bases.length, done = count >= CLUSTER_GOAL;

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(t);
  }, [done]);

  const stuck = Math.min(1, (now - last) / STUCK_MS);
  const used = groups.map(([g]) => g);
  const tip = note || (!done && stuck >= 1 ? `Stuck? Switch: try ${nextSwitch(used)}…` : "");

  return (
    <>
      <Status>{done ? `${CLUSTER_GOAL} words in ${groups.length} groups. Each switch opened up new words.` : `Letter T. Type ${CLUSTER_GOAL} words. When you get stuck, switch.`}</Status>
      <WordEntry
        data={data}
        disabled={done}
        placeholder="t…"
        onWord={(w, base) => {
          if (bases.includes(base)) {
            setNote("Already used");
            later(() => setNote(""), 900);
            return "shake";
          }
          const key = clusterKey(w);
          setGroups((gs) => gs.some(([g]) => g === key) ? gs.map(([g, ws]) => [g, g === key ? [...ws, w] : ws]) : [...gs, [key, [w]]]);
          const next = [...bases, base];
          setBases(next);
          setNote("");
          setLast(performance.now());
          if (next.length >= CLUSTER_GOAL) onDone();
        }}
      />
      <div className="mt-2 h-1.5 w-[min(320px,80vw)] overflow-hidden rounded bg-gray-100" aria-hidden>
        <i className="block h-full transition-[width] duration-100 ease-linear" style={{ width: `${done ? 0 : stuck * 100}%`, background: stuck >= 1 ? ORANGE : "#9ca3af" }} />
      </div>
      <p className="mt-1 min-h-6 text-[15px] font-bold text-[#D55E00]" aria-live="polite">{tip}</p>
      <div className="mt-3 flex min-h-32 w-[min(640px,92vw)] flex-wrap content-start justify-center gap-3">
        {groups.map(([g, ws], j) => {
          const c = GROUP_COLOURS[j % GROUP_COLOURS.length];
          return (
            <div key={g} className="min-w-28 rounded-2xl border-2 px-3 pb-2.5 pt-2 motion-safe:animate-[drop_.35s_ease-out]" style={{ borderColor: c }}>
              <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color: c }}>{g}–</div>
              <div className="mt-1.5 flex flex-wrap justify-center gap-1.5">
                {ws.map((w) => (
                  <span key={w} className="rounded-full px-2.5 py-0.5 text-[15px] motion-safe:animate-[drop_.3s_ease-out]" style={{ background: `color-mix(in srgb, ${c} 14%, white)` }}>{w}</span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <Done done={done} />
    </>
  );
}

/** One word with the forms typed after it. A form joins its word and scores no new point. */
function RootBubbles({ roots, bumped }: { roots: Roots; bumped: { base: string; n: number } | null }) {
  return (
    <div className="mt-3 flex min-h-28 w-[min(640px,92vw)] flex-wrap justify-center gap-3">
      {[...roots].map(([base, forms]) => (
        <div
          key={bumped?.base === base ? `${base}-${bumped.n}` : base}
          className={`relative min-w-28 rounded-2xl border-2 border-[#0072B2] px-3.5 py-2.5 ${bumped?.base === base ? "motion-safe:animate-[shake_.3s]" : "motion-safe:animate-[drop_.35s_ease-out]"}`}
        >
          <b className="text-lg">{base}</b>
          <div className="min-h-[18px] text-[13px] text-gray-500">{forms.join(", ")}</div>
          <span className="absolute -right-2.5 -top-2.5 rounded-full bg-[#009E73] px-1.5 py-0.5 text-xs font-bold text-white">+1</span>
        </div>
      ))}
    </div>
  );
}

/** Tip 3: a short demo (cat, cats, catted: one word), then four different words. */
export function RootsTask({ onDone }: { onDone: () => void }) {
  return <WithWords letter="c">{(data) => <RootsInner data={data} onDone={onDone} />}</WithWords>;
}

const DEMO: [word: string, base: string][] = [["cat", "cat"], ["cats", "cat"], ["catted", "cat"]];

function RootsInner({ data, onDone }: { data: WordData; onDone: () => void }) {
  const later = useLater();
  const [demo, setDemo] = useState(true);
  const [roots, setRoots] = useState<Roots>(ROOTS_EMPTY);
  const [bumped, setBumped] = useState<{ base: string; n: number } | null>(null);
  const [hint, setHint] = useState("");

  useEffect(() => {
    let r = ROOTS_EMPTY;
    DEMO.forEach(([w, base], j) => later(() => {
      r = addRoot(r, w, base).roots;
      setRoots(r);
      if (j > 0) { setHint(`${w} → still ${base}`); setBumped({ base, n: j }); }
    }, 500 + j * 1100));
    later(() => { setRoots(ROOTS_EMPTY); setBumped(null); setHint(""); setDemo(false); }, 500 + DEMO.length * 1100 + 600);
  }, [later]);

  const n = roots.size, done = !demo && n >= ROOT_GOAL;
  return (
    <>
      <Status>{demo ? "Watch: forms of one word count once" : done ? `${ROOT_GOAL} different words, ${ROOT_GOAL} points` : `Your turn: letter C. Find ${ROOT_GOAL} different words.`}</Status>
      <WordEntry
        data={data}
        disabled={demo || done}
        placeholder="c…"
        onWord={(w, base) => {
          const r = addRoot(roots, w, base);
          if (r.outcome === "used") return "shake";
          setRoots(r.roots);
          if (r.outcome === "form") {
            setBumped({ base, n: Date.now() });
            setHint(`${w} is a form of ${base}: no new point. Try a new word.`);
            return;
          }
          setHint(base !== w ? `${w} counts as ${base}` : "");
          if (r.roots.size >= ROOT_GOAL) onDone();
        }}
      />
      <p className="mt-1.5 min-h-5 text-sm text-gray-500" aria-live="polite">{hint}</p>
      <RootBubbles roots={roots} bumped={bumped} />
      <Done done={done} />
    </>
  );
}

/** Tip 4: mud and marshmallow race at the same typing speed; both score +1. Then five short words. */
export function ShortTask({ onDone }: { onDone: () => void }) {
  return <WithWords letter="m">{(data) => <Shorts data={data} onDone={onDone} />}</WithWords>;
}

const RACE = [{ word: "mud", s: 0.6 }, { word: "marshmallow", s: 2.2 }];

function Shorts({ data, onDone }: { data: WordData; onDone: () => void }) {
  const later = useLater();
  const [run, setRun] = useState(false);
  const [scored, setScored] = useState(0);
  const [yourTurn, setYourTurn] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [bases, setBases] = useState<string[]>([]);
  useEffect(() => {
    later(() => setRun(true), 300);
    later(() => setScored(1), 950);
    later(() => setScored(2), 2550);
    later(() => setYourTurn(true), 2900);
  }, [later]);
  const done = words.length >= SHORT_GOAL;
  const startsM = (w: string) => "m".startsWith(w) || w.startsWith("m");

  return (
    <>
      <Status>{done ? "Five quick points. Don't skip the easy ones." : yourTurn ? `Your turn: letter M. ${SHORT_GOAL} words of ${SHORT_MAX} letters or fewer.` : "Same point, less typing"}</Status>
      <div className="mb-3.5 flex w-[min(560px,90vw)] flex-col gap-2.5" aria-hidden>
        {RACE.map((r, j) => (
          <div key={r.word} className="grid grid-cols-[110px_1fr_40px] items-center gap-2.5 text-left text-[15px]">
            <span>{r.word}</span>
            <div className="h-3.5 overflow-hidden rounded-md bg-gray-100">
              <i
                className="block h-full bg-[#0072B2] ease-linear"
                style={{ width: run ? `${(r.word.length / RACE[1].word.length) * 100}%` : 0, transition: `width ${r.s}s linear` }}
              />
            </div>
            <span className={`font-bold text-[#009E73] transition-opacity duration-300 ${scored > j ? "opacity-100" : "opacity-0"}`}>+1</span>
          </div>
        ))}
      </div>
      <WordEntry
        data={data}
        disabled={!yourTurn || done}
        placeholder="m…"
        fits={(w) => w.length <= SHORT_MAX && startsM(w)}
        rule={`${SHORT_MAX} letters or fewer`}
        onWord={(w, base) => {
          if (bases.includes(base)) return "shake";
          setBases([...bases, base]);
          const next = [...words, w];
          setWords(next);
          if (next.length >= SHORT_GOAL) onDone();
        }}
      />
      <div className="mt-3 flex min-h-10 flex-wrap justify-center gap-2">
        {words.map((w) => (
          <span key={w} className="rounded-full border-[1.5px] border-[#009E73] bg-emerald-50 px-3 py-1 font-semibold motion-safe:animate-[drop_.3s_ease-out]">
            {w}<small className="ml-1.5 text-[#009E73]">+1</small>
          </span>
        ))}
      </div>
      <Done done={done} />
    </>
  );
}
