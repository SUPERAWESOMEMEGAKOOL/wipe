import type { ReactNode } from "react";
import type { ArithRound, ArithVisual } from "@/lib/training/arithmetic-guide";

/** Okabe–Ito colours, as in the typing guide: blue the first part, orange the second, green the answer. */
export const PART_COLOUR = { blue: "#0072B2", orange: "#D55E00", green: "#009E73" } as const;
const { blue: BLUE, orange: ORANGE, green: GREEN } = PART_COLOUR;
const INK = "#111827";

const nextTen = (n: number) => Math.ceil(n / 10) * 10;

/** Base-ten blocks: a tall bar per ten, a small square per one. */
function Blocks({ n, x, y, tens, ones }: { n: number; x: number; y: number; tens: string; ones: string }) {
  const t = Math.floor(n / 10), o = n % 10;
  return (
    <>
      {Array.from({ length: t }, (_, i) => <rect key={`t${i}`} x={x + i * 14} y={y} width={10} height={70} rx={2} fill={tens} />)}
      {Array.from({ length: o }, (_, i) => (
        <rect key={`o${i}`} x={x + t * 14 + 6 + (i % 2) * 13} y={y + 59 - Math.floor(i / 2) * 13} width={10} height={10} rx={2} fill={ones} />
      ))}
    </>
  );
}

function BlocksPicture({ nums: [a, b], solved }: { nums: [number, number]; solved: number }) {
  const tens = Math.floor(a / 10) * 10 + Math.floor(b / 10) * 10, ones = (a % 10) + (b % 10);
  const label = (x: number, text: string, fill = INK) => <text x={x} y={140} fontSize={18} fill={fill}>{text}</text>;
  return (
    <svg viewBox="0 0 620 175">
      {solved === 0 ? (
        <>
          <Blocks n={a} x={40} y={40} tens={BLUE} ones={ORANGE} />{label(40, String(a))}
          <text x={300} y={85} fontSize={28} fill={INK}>+</text>
          <Blocks n={b} x={360} y={40} tens={BLUE} ones={ORANGE} />{label(360, String(b))}
        </>
      ) : (
        <>
          <Blocks n={tens} x={40} y={40} tens={BLUE} ones={ORANGE} />{label(40, `tens: ${tens}`, BLUE)}
          {solved >= 2 ? (
            <><Blocks n={ones} x={360} y={40} tens={ORANGE} ones={ORANGE} />{label(360, `ones: ${ones}`, ORANGE)}</>
          ) : (
            <>
              <Blocks n={a % 10} x={360} y={40} tens={ORANGE} ones={ORANGE} />
              <Blocks n={b % 10} x={430} y={40} tens={ORANGE} ones={ORANGE} />
              {label(360, `${a % 10} + ${b % 10}`, ORANGE)}
            </>
          )}
          {solved >= 3 && <text x={310} y={170} textAnchor="middle" fontSize={20} fontWeight={700} fill={GREEN}>= {a + b}</text>}
        </>
      )}
    </svg>
  );
}

interface Hop { from: number; to: number; colour: string; label: string; ghost: boolean }
interface Mark { v: number; colour?: string; bold?: boolean }

/** A number line with hops drawn as arcs; a hop not yet worked out is a faint dashed arc with no label. */
function NumberLine({ lo, hi, hops, marks, below }: { lo: number; hi: number; hops: Hop[]; marks: Mark[]; below?: ReactNode }) {
  const X = (v: number) => 30 + ((v - lo) / (hi - lo)) * 560;
  return (
    <svg viewBox="0 0 620 175">
      <line x1={20} y1={120} x2={600} y2={120} stroke="#9ca3af" strokeWidth={2} />
      {marks.map((m) => (
        <g key={m.v}>
          <line x1={X(m.v)} y1={112} x2={X(m.v)} y2={128} stroke={INK} strokeWidth={2} />
          <text x={X(m.v)} y={150} textAnchor="middle" fontSize={16} fontWeight={m.bold ? 700 : 500} fill={m.colour ?? INK}>{m.v}</text>
        </g>
      ))}
      {hops.map((h) => {
        const x1 = X(h.from), x2 = X(h.to), mid = (x1 + x2) / 2, up = Math.min(90, 30 + Math.abs(x2 - x1) / 4), tip = x2 > x1 ? -9 : 9;
        const faint = h.ghost ? { strokeDasharray: "5 6", opacity: 0.4 } : {};
        return (
          <g key={`${h.from}-${h.to}`}>
            <path d={`M${x1} 118 Q${mid} ${118 - up * 1.6} ${x2} 118`} stroke={h.colour} strokeWidth={3} fill="none" {...faint} />
            <polygon points={`${x2},118 ${x2 + tip},110 ${x2 + tip},124`} fill={h.colour} opacity={h.ghost ? 0.4 : 1} />
            {!h.ghost && <text x={mid} y={118 - up * 0.8 - 6} textAnchor="middle" fontSize={16} fontWeight={700} fill={h.colour}>{h.label}</text>}
          </g>
        );
      })}
      {below}
    </svg>
  );
}

function RoundUpPicture({ nums: [a, b], solved }: { nums: [number, number]; solved: number }) {
  const up = nextTen(b);
  return (
    <NumberLine
      lo={a - 5} hi={a + up + 8}
      hops={[
        { from: a, to: a + up, colour: BLUE, label: `+${up}`, ghost: solved < 1 },
        { from: a + up, to: a + b, colour: ORANGE, label: `−${up - b}`, ghost: solved < 2 },
      ]}
      marks={[{ v: a }, ...(solved >= 1 ? [{ v: a + up, colour: BLUE }] : []), ...(solved >= 2 ? [{ v: a + b, colour: GREEN, bold: true }] : [])]}
    />
  );
}

function CountUpPicture({ nums: [a, b], solved }: { nums: [number, number]; solved: number }) {
  const ten = nextTen(b);
  return (
    <NumberLine
      lo={b - 4} hi={a + 4}
      hops={[
        { from: b, to: ten, colour: BLUE, label: `+${ten - b}`, ghost: solved < 1 },
        { from: ten, to: a, colour: ORANGE, label: `+${a - ten}`, ghost: solved < 2 },
      ]}
      marks={[{ v: b }, { v: ten }, { v: a }]}
      below={solved >= 3 && <text x={310} y={172} textAnchor="middle" fontSize={20} fontWeight={700} fill={GREEN}>{ten - b} + {a - ten} = {a - b}</text>}
    />
  );
}

/** a × b as a grid of squares: the tens part in blue, the ones part in orange, each filling in once worked out. */
function AreaPicture({ nums: [a, b], solved }: { nums: [number, number]; solved: number }) {
  const t = Math.floor(a / 10) * 10, o = a % 10;
  const U = Math.min(14, 520 / a), W1 = t * U, W2 = o * U, H = b * U, x0 = (620 - W1 - W2 - 8) / 2, y0 = 20;
  const cells = (x: number, cols: number, fill: string, on: boolean) =>
    Array.from({ length: cols * b }, (_, k) => (
      <rect key={`${x}-${k}`} x={x + Math.floor(k / b) * U + 1} y={y0 + (k % b) * U + 1} width={U - 2} height={U - 2} rx={2} fill={fill} opacity={on ? 0.9 : 0.15} className="motion-safe:transition-opacity motion-safe:duration-300" />
    ));
  return (
    <svg viewBox={`0 0 620 ${H + 70}`}>
      {cells(x0, t, BLUE, solved >= 1)}
      {cells(x0 + W1 + 8, o, ORANGE, solved >= 2)}
      <text x={x0 + W1 / 2} y={y0 + H + 24} textAnchor="middle" fontSize={16} fill={BLUE} fontWeight={600}>{t}</text>
      <text x={x0 + W1 + 8 + W2 / 2} y={y0 + H + 24} textAnchor="middle" fontSize={16} fill={ORANGE} fontWeight={600}>{o}</text>
      <text x={x0 - 12} y={y0 + H / 2 + 6} textAnchor="end" fontSize={16} fill={INK} fontWeight={600}>{b}</text>
      {solved >= 1 && <text x={x0 + W1 / 2} y={y0 + H / 2 + 7} textAnchor="middle" fontSize={20} fontWeight={700} fill="#fff">{t * b}</text>}
      {solved >= 2 && W2 > 30 && <text x={x0 + W1 + 8 + W2 / 2} y={y0 + H / 2 + 7} textAnchor="middle" fontSize={18} fontWeight={700} fill="#fff">{o * b}</text>}
      {solved >= 3 && <text x={310} y={y0 + H + 56} textAnchor="middle" fontSize={22} fontWeight={700} fill={GREEN}>= {a * b}</text>}
    </svg>
  );
}

/** The 12 × 12 times table: facts already answered in this tip stay lit; the current one is outlined. */
function TablesPicture({ nums: [p, q], factsDone }: { nums: [number, number]; factsDone: ReadonlySet<string> }) {
  const C = 22, G = 3, x0 = 160, y0 = 8;
  return (
    <svg viewBox={`0 0 620 ${12 * (C + G) + 30}`}>
      {Array.from({ length: 144 }, (_, k) => {
        const i = Math.floor(k / 12) + 1, j = (k % 12) + 1;
        const lit = factsDone.has(factKey(i, j)), current = i === p && j === q;
        return (
          <rect
            key={k} x={x0 + (j - 1) * (C + G)} y={y0 + (i - 1) * (C + G)} width={C} height={C} rx={3}
            fill={lit ? GREEN : current ? "#fff" : "#f3f4f6"} stroke={current ? INK : "none"} strokeWidth={2.5}
            className="motion-safe:transition-[fill] motion-safe:duration-300"
          />
        );
      })}
      {Array.from({ length: 12 }, (_, k) => (
        <g key={k} fontSize={11} fill="#6b7280">
          <text x={x0 + k * (C + G) + C / 2} y={y0 + 12 * (C + G) + 16} textAnchor="middle">{k + 1}</text>
          <text x={x0 - 8} y={y0 + k * (C + G) + C / 2 + 4} textAnchor="end">{k + 1}</text>
        </g>
      ))}
    </svg>
  );
}

/** A times-table fact, the same both ways round (7 × 8 and 8 × 7). */
export const factKey = (p: number, q: number) => `${Math.min(p, q)}x${Math.max(p, q)}`;

/** The picture for a tip's method, drawn for the current problem with `solved` of its steps worked out. */
export function ArithmeticVisual({ visual, round, solved, factsDone }: {
  visual: ArithVisual; round: ArithRound; solved: number; factsDone: ReadonlySet<string>;
}) {
  const props = { nums: round.nums, solved };
  switch (visual) {
    case "blocks": return <BlocksPicture {...props} />;
    case "round-up": return <RoundUpPicture {...props} />;
    case "count-up": return <CountUpPicture {...props} />;
    case "area": return <AreaPicture {...props} />;
    case "tables": return <TablesPicture nums={round.nums} factsDone={factsDone} />;
  }
}
