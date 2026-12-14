"use client";

import type { CSSProperties } from "react";
import { FINGERS, fingerById, fingerOf, KEY_ROWS, type FingerId } from "@/lib/training/keyboard";

/** Key size: full size on wide screens, shrinking to fit a phone. */
const KEY = "clamp(24px, 7.4vw, 48px)";
const ROW_INDENT = ["0px", `calc(${KEY} * 0.45)`, `calc(${KEY} * 1.05)`];

const mix = (colour: string, pct: number) => `color-mix(in srgb, ${colour} ${pct}%, white)`;

/**
 * A standard keyboard, each key tinted with its finger's colour. `target` glows (the key to type next);
 * `pressed` dips for a moment. Keys can be clicked or tapped (onKey), for screens without a keyboard.
 */
export function Keyboard({ target, pressed, hidden = false, onKey }: {
  target: string | null; pressed: string | null; hidden?: boolean; onKey: (key: string) => void;
}) {
  const style = (k: string, extra: CSSProperties = {}): CSSProperties => {
    const c = fingerById(fingerOf(k)!).colour;
    const isTarget = k === target, isPressed = k === pressed;
    return {
      height: KEY,
      background: isPressed ? c : isTarget ? mix(c, 35) : mix(c, 14),
      borderColor: isTarget || isPressed ? c : mix(c, 40),
      boxShadow: isTarget ? `0 0 0 3px ${mix(c, 45)}` : undefined,
      color: isPressed ? "#fff" : undefined,
      transform: isPressed ? "translateY(2px)" : undefined,
      ...extra,
    };
  };
  const key = (k: string, label: string, extra?: CSSProperties) => (
    <button
      key={k} type="button" tabIndex={-1} onClick={() => onKey(k)} style={style(k, extra)}
      aria-label={k === " " ? "Space" : k.toUpperCase()}
      className="relative grid place-items-center rounded-md border text-[clamp(11px,2.8vw,15px)] font-medium motion-safe:transition-[background,transform,box-shadow] motion-safe:duration-100"
    >
      {label}
      {(k === "f" || k === "j") && <span aria-hidden className="absolute bottom-[14%] h-0.5 w-3 rounded bg-current opacity-50" />}
    </button>
  );
  return (
    <div
      aria-hidden={hidden}
      className={`flex select-none flex-col items-center gap-1 sm:gap-1.5 motion-safe:transition-[opacity,filter] motion-safe:duration-300 ${hidden ? "pointer-events-none opacity-10 blur-[3px]" : ""}`}
    >
      {KEY_ROWS.map((row, r) => (
        <div key={r} className="flex gap-1 sm:gap-1.5" style={{ marginLeft: ROW_INDENT[r] }}>
          {row.map((k) => key(k, k.toUpperCase(), { width: KEY }))}
        </div>
      ))}
      <div className="flex">{key(" ", "space", { width: `calc(${KEY} * 6.6)` })}</div>
    </div>
  );
}

/** The finger names, each in its colour; `active` lights up. */
export function FingerChips({ active }: { active: FingerId | null }) {
  return (
    <div className="flex max-w-xl flex-wrap justify-center gap-1.5">
      {FINGERS.map((f) => {
        const on = f.id === active;
        return (
          <span
            key={f.id}
            style={{ borderColor: mix(f.colour, 45), background: on ? f.colour : mix(f.colour, 8), color: on ? "#fff" : undefined }}
            className={`rounded-full border px-2.5 py-1 text-xs motion-safe:transition-[background,transform] ${on ? "-translate-y-0.5" : ""}`}
          >
            {f.name}
          </span>
        );
      })}
    </div>
  );
}
