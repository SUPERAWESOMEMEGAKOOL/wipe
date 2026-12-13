"use client";

import { useEffect, useRef } from "react";

/** One star per this many square pixels, at most MAX_STARS. */
const AREA_PER_STAR = 22_000;
const MAX_STARS = 70;
/** How long a blink lasts, and the quiet time between one star's blinks (milliseconds): each a new random pick. */
const BLINK_MS: [number, number] = [700, 2_800];
const GAP_MS: [number, number] = [2_500, 24_000];
/** Star radius (pixels): most are small, a few are much larger. */
const RADIUS: [number, number] = [1.4, 4.4];
/**
 * Shooting stars: the pause between two (milliseconds), how long one takes, how far it goes (a share
 * of the page's width) and its tail (pixels).
 */
const SHOOT_GAP_MS: [number, number] = [14_000, 32_000];
const SHOOT_MS: [number, number] = [1_200, 1_800];
const SHOOT_TRAVEL: [number, number] = [0.5, 0.85];
const SHOOT_TAIL: [number, number] = [170, 300];

interface Star { x: number; y: number; r: number; next: number; blinkMs: number; glow: number }
interface Shooter { x: number; y: number; dx: number; dy: number; start: number; ms: number; travel: number; tail: number }

const between = ([lo, hi]: [number, number]) => lo + Math.random() * (hi - lo);

/**
 * Grey stars toward the top of the page. Nothing shows between blinks: a star fades in with a faint
 * sparkle, fades out, and comes back later somewhere else. Now and then a shooting star crosses.
 * With reduced motion the stars are drawn once, faint and still, and nothing moves.
 */
export function Stars({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0, height = 0, stars: Star[] = [];
    let shooter: Shooter | null = null;
    let nextShoot = performance.now() + between(SHOOT_GAP_MS);
    /** A random spot toward the top: squaring bunches them up there; none in the bottom third. */
    const place = (s: Pick<Star, "x" | "y">) => { s.x = Math.random() * width; s.y = Math.random() ** 2 * height * 0.65; };

    const drawShooter = (now: number) => {
      if (!shooter && now >= nextShoot && width > 0) {
        // From near one side of the upper page, heading across it at a shallow, downward angle.
        const angle = (0.12 + Math.random() * 0.22) * (Math.random() < 0.5 ? 1 : -1);
        const dir = Math.sign(angle);
        shooter = {
          x: dir > 0 ? Math.random() * width * 0.25 : width * 0.75 + Math.random() * width * 0.25,
          y: Math.random() * height * 0.35,
          dx: dir * Math.cos(Math.abs(angle)), dy: Math.sin(Math.abs(angle)),
          start: now, ms: between(SHOOT_MS), travel: between(SHOOT_TRAVEL) * width, tail: between(SHOOT_TAIL),
        };
      }
      if (!shooter) return;
      const t = (now - shooter.start) / shooter.ms;
      if (t >= 1) { shooter = null; nextShoot = now + between(SHOOT_GAP_MS); return; }
      const ease = 1 - (1 - t) ** 2; // fast at first, slowing as it fades
      const hx = shooter.x + shooter.dx * shooter.travel * ease, hy = shooter.y + shooter.dy * shooter.travel * ease;
      const tail = shooter.tail * Math.min(1, t * 3); // the tail grows in quickly
      const tx = hx - shooter.dx * tail, ty = hy - shooter.dy * tail;
      const a = Math.sin(Math.PI * t) * 0.8;
      const grad = g.createLinearGradient(tx, ty, hx, hy);
      grad.addColorStop(0, "rgba(75, 85, 99, 0)");
      grad.addColorStop(1, `rgba(75, 85, 99, ${a})`);
      g.strokeStyle = grad;
      g.lineWidth = 1.6;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = `rgba(75, 85, 99, ${a})`;
      g.beginPath(); g.arc(hx, hy, 1.6, 0, Math.PI * 2); g.fill();
    };

    const draw = (now: number) => {
      g.clearRect(0, 0, width, height);
      for (const s of stars) {
        // 0 → 1 → 0 over a blink, eased so it swells and fades softly.
        const t = (now - s.next) / s.blinkMs;
        const blink = (!still && t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0) * s.glow;
        if (t >= 1) {
          // A new random pause, length, strength and place for the next blink, so no rhythm shows.
          s.next = now + between(GAP_MS);
          s.blinkMs = between(BLINK_MS);
          s.glow = 0.5 + Math.random() * 0.5;
          place(s);
        }
        // Still: a faint fixed star. Moving: only visible while it blinks.
        const alpha = still ? 0.3 : 0.85 * blink;
        if (alpha < 0.01) continue;
        g.fillStyle = `rgba(75, 85, 99, ${alpha})`;
        g.beginPath();
        g.arc(s.x, s.y, s.r * (1 + blink * 0.6), 0, Math.PI * 2);
        g.fill();
        if (blink > 0.05) {
          // A faint four-point sparkle while it shines.
          const arm = s.r * (2 + blink * 5);
          g.strokeStyle = `rgba(75, 85, 99, ${blink * 0.5})`;
          g.lineWidth = 0.75;
          g.beginPath();
          g.moveTo(s.x - arm, s.y); g.lineTo(s.x + arm, s.y);
          g.moveTo(s.x, s.y - arm); g.lineTo(s.x, s.y + arm);
          g.stroke();
        }
      }
      if (!still) drawShooter(now);
    };

    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = r.width; height = r.height;
      c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(MAX_STARS, Math.round((width * height) / AREA_PER_STAR));
      const now = performance.now();
      stars = Array.from({ length: count }, () => {
        const s = { x: 0, y: 0 };
        place(s);
        return {
          ...s,
          // Cubing skews toward small: many tiny stars, a few big ones.
          r: RADIUS[0] + Math.random() ** 3 * (RADIUS[1] - RADIUS[0]),
          // Spread the first blinks out, so they never all go at once.
          next: now + Math.random() * GAP_MS[1],
          blinkMs: between(BLINK_MS),
          glow: 0.5 + Math.random() * 0.5,
        };
      });
      draw(now);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    resize();
    if (still) return () => observer.disconnect();

    let frame = 0;
    const tick = (now: number) => { draw(now); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, []);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none ${className}`} />;
}
