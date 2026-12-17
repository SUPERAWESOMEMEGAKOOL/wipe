"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import type { AnchorName } from "./brain-mesh";
import type { BrainScene } from "./brain-scene";
import { scribblePath } from "./scribble";

export interface SkillBox {
  skill: AnchorName;
  label: string;
  drills: { id: string; name: string }[];
}

/**
 * Where each box sits (narrow screens / wide screens), and the direction it slides out from (toward
 * the brain). Boxes keep still; only the lines move with the brain.
 */
const PLACE: Record<AnchorName, { cls: string; from: [number, number] }> = {
  // Wide screens: three on the right, two on the left sitting between them (a zig-zag).
  // Narrow screens: rows of two, then Language (the widest) alone in the middle at the bottom.
  reaction: { cls: "right-[4%] top-[10%] md:right-[22%] md:top-[14%]", from: [-40, 30] },
  memory: { cls: "left-[4%] top-[10%] md:left-[17%] md:top-[26%]", from: [40, 20] },
  arithmetic: { cls: "right-[4%] top-[62%] md:right-[14%] md:top-[42%]", from: [-50, 0] },
  language: { cls: "inset-x-0 mx-auto w-fit bottom-[4%] md:right-auto md:mx-0 md:left-[17%] md:bottom-[26%]", from: [40, -20] },
  typing: { cls: "left-[4%] top-[62%] md:left-auto md:top-auto md:right-[22%] md:bottom-[12%]", from: [-40, -30] },
};

/** The thought-bubble trail from the brain to each bubble: where each circle sits along the way (0–1) and its radius. */
const TRAIL = [
  { t: 0.2, r: 3.5 },
  { t: 0.45, r: 5.5 },
  { t: 0.72, r: 8.5 },
] as const;

/** The SVG filter that makes outlines wobble, like a hand-drawn line redrawn a few times a second. */
const SQUIGGLE = "wipe-squiggle";
const SQUIGGLE_SMALL = "wipe-squiggle-small";

/** A scribbled circle around a bubble's content, sized to it: a soft fill, then the pen line, with the wobble. */
function Bubble({ done, seed }: { done: boolean; seed: number }) {
  const box = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<[number, number]>([0, 0]);
  useEffect(() => {
    const el = box.current?.parentElement;
    if (!el) return;
    const measure = () => setSize([el.offsetWidth, el.offsetHeight]);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const [w, h] = size;
  // A little larger than the content, so the text sits well inside the round shape.
  const rx = w / 2 * 1.12 + 4, ry = h / 2 * 1.2 + 4;
  return (
    <svg ref={box} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
      {w > 0 && (
        <>
          <ellipse cx={w / 2} cy={h / 2} rx={rx} ry={ry} className={`transition-colors duration-300 ${done ? "fill-gray-100/90" : "fill-white/90"}`} />
          <path
            d={scribblePath(rx, ry, seed, w / 2, h / 2)}
            filter={`url(#${SQUIGGLE})`}
            fill="none"
            strokeWidth={1.25}
            strokeLinecap="round"
            className={`transition-colors duration-300 ${done ? "stroke-gray-300" : "stroke-gray-500"}`}
          />
        </>
      )}
    </svg>
  );
}

const REDUCED = "(prefers-reduced-motion: reduce)";
/** True when the user asks for less motion (then the outlines stay still). False on the server. */
function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const q = window.matchMedia(REDUCED);
      q.addEventListener("change", onChange);
      return () => q.removeEventListener("change", onChange);
    },
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** Hover area around the boxes and the lines (pixels), and how long to wait before closing. */
const BOX_MARGIN = 16;
const LINE_MARGIN = 28;
const CLOSE_DELAY_MS = 350;

function distanceToSegment(x: number, y: number, g: { ax: number; ay: number; ex: number; ey: number }) {
  const dx = g.ex - g.ax, dy = g.ey - g.ay;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - g.ax) * dx + (y - g.ay) * dy) / len));
  return Math.hypot(x - (g.ax + t * dx), y - (g.ay + t * dy));
}

/**
 * `fill`: how full the brain is (0–1), from the drills done today. `done`: the drills done today; a
 * skill whose drills are all done shows its bubble greyed out (it still opens).
 */
export function BrainStage({ skills, fill = 0, done = [] }: { skills: SkillBox[]; fill?: number; done?: readonly string[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BrainScene | null>(null);
  const fillRef = useRef(fill);
  const boxes = useRef<Partial<Record<AnchorName, HTMLElement | null>>>({});
  const trails = useRef<Partial<Record<AnchorName, (SVGGElement | null)[]>>>({});
  const groups = useRef<Partial<Record<AnchorName, SVGGElement | null>>>({});
  const still = useReducedMotion();
  const dots = useRef<Partial<Record<AnchorName, SVGCircleElement | null>>>({});
  /** Each box's place on the stage, measured when the stage changes size (never per frame). */
  const rects = useRef<Partial<Record<AnchorName, { l: number; t: number; r: number; b: number }>>>({});
  /** Where each line was last drawn (stage pixels), for the hover area. */
  const segments = useRef<Partial<Record<AnchorName, { ax: number; ay: number; ex: number; ey: number }>>>({});
  const closeTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [overBrain, setOverBrain] = useState(false);
  const shown = open || failed;

  // Start the 3D scene. three.js loads separately, so the page itself shows at once.
  useEffect(() => {
    let live = true;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./brain-scene").then(({ createBrainScene }) => {
      if (!live || !canvas.current) return;
      try {
        scene.current = createBrainScene(canvas.current, {
          reducedMotion,
          // The canvas fills the stage, so its pixels are stage pixels.
          onFrame: (anchors) => {
            for (const name of Object.keys(anchors) as AnchorName[]) {
              const trail = trails.current[name], dot = dots.current[name], group = groups.current[name], b = rects.current[name];
              if (!trail || !dot || !group || !b) continue;
              const a = anchors[name];
              const ax = a.x, ay = a.y;
              // End the line at the nearest point of the box's edge.
              const ex = Math.min(Math.max(ax, b.l), b.r);
              const ey = Math.min(Math.max(ay, b.t), b.b);
              TRAIL.forEach(({ t }, k) => {
                const c = trail[k];
                if (!c) return;
                c.setAttribute("transform", `translate(${ax + (ex - ax) * t} ${ay + (ey - ay) * t})`);
              });
              dot.setAttribute("cx", String(ax)); dot.setAttribute("cy", String(ay));
              segments.current[name] = { ax, ay, ex, ey };
              // Fainter when that part of the brain has turned away.
              const o = a.front ? "1" : "0.35";
              group.style.opacity = o;
            }
          },
        });
        scene.current.setFill(fillRef.current);
        setReady(true);
      } catch {
        setFailed(true); // no WebGL: show the boxes without the brain
      }
    }, () => live && setFailed(true));
    return () => {
      live = false;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  // Box positions ignore the slide-out animation (offset* leave out transforms), so they are final positions.
  useEffect(() => {
    const measure = () => {
      for (const [name, el] of Object.entries(boxes.current) as [AnchorName, HTMLElement | null][]) {
        if (el) rects.current[name] = { l: el.offsetLeft, t: el.offsetTop, r: el.offsetLeft + el.offsetWidth, b: el.offsetTop + el.offsetHeight };
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stage.current) observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => { scene.current?.setFocused(open); }, [open]);
  useEffect(() => { fillRef.current = fill; scene.current?.setFill(fill); }, [fill]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const hitsBrain = (e: { clientX: number; clientY: number }) => {
    const c = canvas.current?.getBoundingClientRect();
    return Boolean(c && scene.current?.hits(e.clientX - c.left, e.clientY - c.top));
  };
  const show = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = undefined;
    setOpen(true);
  };
  /** Close after a short pause, so the cursor can cross the gap between the brain and a box. */
  const hideSoon = () => {
    if (closeTimer.current !== undefined) return;
    closeTimer.current = window.setTimeout(() => { closeTimer.current = undefined; setOpen(false); }, CLOSE_DELAY_MS);
  };
  /** While the skills show, the hover area is the brain, the boxes and a narrow band along each line. */
  const inHoverArea = (e: { clientX: number; clientY: number }) => {
    const s = stage.current?.getBoundingClientRect();
    if (!s) return false;
    const x = e.clientX - s.left, y = e.clientY - s.top;
    for (const name of Object.keys(rects.current) as AnchorName[]) {
      const b = rects.current[name]!;
      if (x >= b.l - BOX_MARGIN && x <= b.r + BOX_MARGIN && y >= b.t - BOX_MARGIN && y <= b.b + BOX_MARGIN) return true;
      const g = segments.current[name];
      if (g && distanceToSegment(x, y, g) <= LINE_MARGIN) return true;
    }
    return false;
  };

  return (
    <div
      ref={stage}
      className="relative h-full w-full select-none overflow-hidden"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const hit = hitsBrain(e);
        setOverBrain(hit);
        if (hit || (open && inHoverArea(e))) show();
        else if (open) hideSoon();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setOverBrain(false);
        hideSoon();
      }}
      onPointerUp={(e) => {
        // Touch has no hover: tap the brain to show or hide the skills, tap elsewhere to hide them.
        if (e.pointerType === "mouse" || (e.target as HTMLElement).closest("a")) return;
        if (hitsBrain(e)) setOpen((o) => !o);
        else setOpen(false);
      }}
      style={{ cursor: overBrain ? "pointer" : undefined }}
    >
      <canvas
        ref={canvas}
        aria-hidden
        className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
      />

      {/* For keyboard and screen-reader users: the same as hovering the brain. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={shown}
        className="sr-only focus:not-sr-only focus:absolute focus:left-1/2 focus:top-1/2 focus:-translate-x-1/2 focus:-translate-y-1/2 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        {shown ? "Hide skills" : "Show skills"}
      </button>

      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          {/* Noise that shifts each outline by a few pixels; a new seed a few times a second makes it wobble. */}
          {[
            { id: SQUIGGLE, scale: 3.5, pad: 10 },
            // The small trail circles: a gentler wobble, and a wider margin so it is not cut off.
            { id: SQUIGGLE_SMALL, scale: 1.8, pad: 60 },
          ].map((f) => (
            <filter key={f.id} id={f.id} x={`-${f.pad}%`} y={`-${f.pad}%`} width={`${100 + 2 * f.pad}%`} height={`${100 + 2 * f.pad}%`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={2} seed={1} result="noise">
                {!still && <animate attributeName="seed" values="1;2;3;4;5;6" dur="0.75s" calcMode="discrete" repeatCount="indefinite" />}
              </feTurbulence>
              <feDisplacementMap in="SourceGraphic" in2="noise" scale={f.scale} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          ))}
        </defs>
        {skills.map((s, i) => {
          const finished = s.drills.every((d) => done.includes(d.id));
          return (
            <g
              key={s.skill}
              ref={(el) => { groups.current[s.skill] = el; }}
              className={finished ? "text-gray-300" : "text-gray-500"}
              style={{ visibility: failed ? "hidden" : undefined }}
            >
              <circle
                ref={(el) => { dots.current[s.skill] = el; }}
                r={2}
                fill="currentColor"
                className="transition-transform duration-300"
                style={{ transform: open ? "scale(1)" : "scale(0)", transformBox: "fill-box", transformOrigin: "center" }}
              />
              {TRAIL.map(({ r }, k) => (
                // The group is moved every frame; the shapes inside only grow in and out.
                <g key={k} ref={(el) => { (trails.current[s.skill] ??= [])[k] = el; }}>
                  <g
                    style={{
                      transform: open ? "scale(1)" : "scale(0)",
                      transformBox: "fill-box",
                      transformOrigin: "center",
                      // The circles pop out one after another, from the brain toward the bubble.
                      transition: `transform 260ms cubic-bezier(.2,.7,.2,1.4) ${open ? i * 45 + k * 70 : 0}ms`,
                    }}
                  >
                    <circle r={r} className={finished ? "fill-gray-100" : "fill-white"} />
                    <path
                      d={scribblePath(r, r, i * 101 + k * 13 + 3)}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.1}
                      strokeLinecap="round"
                      filter={`url(#${SQUIGGLE_SMALL})`}
                    />
                  </g>
                </g>
              ))}
            </g>
          );
        })}
      </svg>

      {skills.map((s, i) => {
        const p = PLACE[s.skill];
        const finished = s.drills.every((d) => done.includes(d.id));
        const style: CSSProperties = {
          opacity: shown ? 1 : 0,
          translate: shown ? "0 0" : `${p.from[0]}px ${p.from[1]}px`,
          scale: shown ? "1" : "0.94",
          transition: `opacity 260ms ease-out, translate 420ms cubic-bezier(.2,.7,.2,1), scale 420ms cubic-bezier(.2,.7,.2,1)`,
          transitionDelay: shown ? `${120 + i * 45}ms` : "0ms",
        };
        return (
          <div
            key={s.skill}
            ref={(el) => { boxes.current[s.skill] = el; }}
            className={`absolute ${p.cls} ${shown ? "" : "pointer-events-none"}`}
            style={style}
            inert={!shown}
            onPointerEnter={show}
          >
            {/* A very slow, very small drift, each bubble on its own timing (none with reduced motion). */}
            <div
              className={`group relative flex min-w-36 flex-col gap-1 px-6 py-4 transition-colors duration-300 motion-safe:animate-[wipe-drift_var(--drift-ms)_ease-in-out_infinite] ${finished ? "text-gray-400" : "text-gray-900"}`}
              style={{ "--drift-ms": `${17 + ((i * 7) % 9)}s`, animationDelay: `-${i * 3.1}s`, animationDirection: i % 2 ? "reverse" : "normal" } as CSSProperties}
            >
              <Bubble done={finished} seed={i * 101 + 7} />
              <span className={`relative text-[11px] font-medium uppercase tracking-[0.14em] ${finished ? "text-gray-400" : "text-gray-500"}`}>
                {s.label}
                {finished && <span className="sr-only"> (done today)</span>}
              </span>
              {s.drills.map((d) => (
                <Link
                  key={d.id}
                  href={`/drills/${d.id}`}
                  // With one drill, the link's invisible ::after covers the whole circle, so a click anywhere in it opens the drill.
                  className={`flex items-center justify-between gap-4 rounded px-1 py-0.5 -mx-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400 ${s.drills.length === 1 ? "after:absolute after:-inset-x-5 after:-inset-y-4 after:rounded-[50%] after:content-['']" : "relative"} ${finished ? "text-gray-400" : "text-gray-900"}`}
                >
                  <span>{d.name}</span>
                  <span aria-hidden className="text-gray-400 transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                </Link>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
