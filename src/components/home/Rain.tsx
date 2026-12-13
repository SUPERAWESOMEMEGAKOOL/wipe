"use client";

import { useEffect, useRef } from "react";

/** Drops per 100,000 square pixels: light rain, not a storm. */
const DENSITY = 9;
/** Slant (horizontal pixels per vertical pixel): a little wind from the left. */
const SLANT = 0.12;

interface Drop { x: number; y: number; len: number; speed: number; alpha: number }

/**
 * Grey rain falling behind the brain. Plain 2D canvas, about a hundred short strokes per frame.
 * Nothing is drawn when the user asks for reduced motion.
 */
export function Rain({ className = "" }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext("2d");
    if (!c || !g || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = 0, height = 0, drops: Drop[] = [];
    const drop = (y?: number): Drop => {
      const near = Math.random(); // nearer drops are longer, faster and darker
      return {
        x: Math.random() * (width + height * SLANT) - height * SLANT,
        y: y ?? Math.random() * height,
        len: 10 + near * 18,
        speed: 520 + near * 520,
        alpha: 0.14 + near * 0.22,
      };
    };
    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio, 2);
      width = r.width; height = r.height;
      c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round((width * height) / 100_000 * DENSITY);
      drops = Array.from({ length: count }, () => drop());
    };
    const observer = new ResizeObserver(resize);
    observer.observe(c);
    resize();

    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      g.clearRect(0, 0, width, height);
      g.lineWidth = 1;
      g.lineCap = "round";
      for (const d of drops) {
        d.y += d.speed * dt;
        d.x += d.speed * SLANT * dt;
        if (d.y - d.len > height) Object.assign(d, drop(-Math.random() * 40));
        g.strokeStyle = `rgba(107, 114, 128, ${d.alpha})`;
        g.beginPath();
        g.moveTo(d.x, d.y);
        g.lineTo(d.x - d.len * SLANT, d.y - d.len);
        g.stroke();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, []);

  return <canvas ref={canvas} aria-hidden className={`pointer-events-none ${className}`} />;
}
