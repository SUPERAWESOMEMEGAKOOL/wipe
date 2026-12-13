"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { AnchorName } from "./brain-mesh";
import type { BrainScene } from "./brain-scene";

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
  // Three a side on wide screens; rows of two on narrow ones.
  thinking: { cls: "left-[4%] top-[10%] md:left-[22%] md:top-[14%]", from: [40, 30] },
  reaction: { cls: "right-[4%] top-[10%] md:right-[22%] md:top-[14%]", from: [-40, 30] },
  memory: { cls: "left-[4%] top-[62%] md:left-[14%] md:top-[42%]", from: [50, 0] },
  arithmetic: { cls: "right-[4%] top-[62%] md:right-[14%] md:top-[42%]", from: [-50, 0] },
  language: { cls: "left-[4%] bottom-[4%] md:left-[22%] md:bottom-[12%]", from: [40, -30] },
  typing: { cls: "right-[4%] bottom-[4%] md:right-[22%] md:bottom-[12%]", from: [-40, -30] },
};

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

/** `fill`: how full the brain is (0–1), from the drills done today. */
export function BrainStage({ skills, fill = 0 }: { skills: SkillBox[]; fill?: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BrainScene | null>(null);
  const fillRef = useRef(fill);
  const boxes = useRef<Partial<Record<AnchorName, HTMLElement | null>>>({});
  const lines = useRef<Partial<Record<AnchorName, SVGLineElement | null>>>({});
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
              const line = lines.current[name], dot = dots.current[name], b = rects.current[name];
              if (!line || !dot || !b) continue;
              const a = anchors[name];
              const ax = a.x, ay = a.y;
              // End the line at the nearest point of the box's edge.
              const ex = Math.min(Math.max(ax, b.l), b.r);
              const ey = Math.min(Math.max(ay, b.t), b.b);
              line.setAttribute("x1", String(ax)); line.setAttribute("y1", String(ay));
              line.setAttribute("x2", String(ex)); line.setAttribute("y2", String(ey));
              dot.setAttribute("cx", String(ax)); dot.setAttribute("cy", String(ay));
              segments.current[name] = { ax, ay, ex, ey };
              // Fainter when that part of the brain has turned away.
              const o = a.front ? "1" : "0.35";
              line.style.opacity = o; dot.style.opacity = o;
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
        {skills.map((s, i) => (
          <g key={s.skill} className="text-gray-400">
            <line
              ref={(el) => { lines.current[s.skill] = el; }}
              pathLength={1}
              strokeDasharray="1"
              stroke="currentColor"
              strokeWidth={1}
              style={{
                strokeDashoffset: open ? 0 : 1,
                transition: `stroke-dashoffset 420ms cubic-bezier(.2,.7,.2,1) ${open ? i * 45 : 0}ms`,
                visibility: failed ? "hidden" : undefined,
              }}
            />
            <circle
              ref={(el) => { dots.current[s.skill] = el; }}
              r={3}
              fill="currentColor"
              className="transition-transform duration-300"
              style={{ transform: open ? "scale(1)" : "scale(0)", transformBox: "fill-box", transformOrigin: "center", visibility: failed ? "hidden" : undefined }}
            />
          </g>
        ))}
      </svg>

      {skills.map((s, i) => {
        const p = PLACE[s.skill];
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
            <div className="flex min-w-36 flex-col gap-1 rounded-md border border-gray-200 bg-white/90 p-3 shadow-sm backdrop-blur-sm">
              <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-gray-500">{s.label}</span>
              {s.drills.map((d) => (
                <Link
                  key={d.id}
                  href={`/drills/${d.id}`}
                  className="group flex items-center justify-between gap-4 rounded px-1 py-0.5 -mx-1 text-gray-900 hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gray-400"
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
