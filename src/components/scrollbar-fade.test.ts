import { afterEach, describe, expect, it, vi } from "vitest";
import { attachScrollbarFade } from "./scrollbar-fade";

function fakes() {
  const handlers: Record<string, () => void> = {};
  const target = {
    addEventListener: (t: string, h: () => void) => { handlers[t] = h; },
    removeEventListener: (t: string) => { delete handlers[t]; },
  };
  const classes = new Set<string>();
  const root = { classList: { add: (c: string) => classes.add(c), remove: (c: string) => classes.delete(c) } };
  return { handlers, target, root, classes };
}

afterEach(() => vi.useRealTimers());

describe("attachScrollbarFade", () => {
  it("shows the scrollbar while scrolling and hides it a second after the last scroll", () => {
    vi.useFakeTimers();
    const f = fakes();
    attachScrollbarFade(f.target, f.root, 1000);
    expect(f.classes.has("scrolling")).toBe(false);
    f.handlers.scroll();
    expect(f.classes.has("scrolling")).toBe(true);
    vi.advanceTimersByTime(600);
    f.handlers.scroll();
    vi.advanceTimersByTime(600);
    expect(f.classes.has("scrolling")).toBe(true);
    vi.advanceTimersByTime(500);
    expect(f.classes.has("scrolling")).toBe(false);
  });
  it("cleans up its listener", () => {
    const f = fakes();
    const stop = attachScrollbarFade(f.target, f.root, 1000);
    stop();
    expect(f.handlers.scroll).toBeUndefined();
  });
});
