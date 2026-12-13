"use client";

import { useEffect, useRef } from "react";

/** One star per this many square pixels, at most MAX_STARS. */
const AREA_PER_STAR = 22_000;
const MAX_STARS = 70;
/** How long a blink lasts, and the quiet time between one star's blinks (milliseconds). */
const BLINK_MS = 1600;
const GAP_MS: [number, number] = [6_000, 22_000];

interface Star { x: number; y: number; r: number; base: number; next: number }

/**
 * Small grey stars scattered toward the top of the page. Most of the time they sit still and dim;
 * now and then one brightens for a moment with a faint sparkle, then fades back.
 * With reduced motion they are drawn once and do not blink.
 */
export function Stars({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gap = () => GAP_MS[0] + Math.random() * (GAP_MS[1] - GAP_MS[0]);

    let width = 0, height = 0, stars: Star[] = [];
    const draw = (now: number) => {
      g.clearRect(0, 0, width, height);
      for (const s of stars) {
        // 0 → 1 → 0 over a blink, eased so it swells and fades softly.
        const t = (now - s.next) / BLINK_MS;
        const blink = !still && t > 0 && t < 1 ? Math.sin(Math.PI * t) ** 2 : 0;
        if (t >= 1) s.next = now + gap();
        const alpha = s.base + (0.85 - s.base) * blink;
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
    };

    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = r.width; height = r.height;
      c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(MAX_STARS, Math.round((width * height) / AREA_PER_STAR));
      const now = performance.now();
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        // Squaring bunches them toward the top; none in the bottom third.
        y: Math.random() ** 2 * height * 0.65,
        r: 0.7 + Math.random() * 0.9,
        base: 0.18 + Math.random() * 0.22,
        // Spread the first blinks out, so they never all go at once.
        next: now + Math.random() * GAP_MS[1],
      }));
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
