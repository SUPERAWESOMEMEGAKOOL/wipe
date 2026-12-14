import { describe, expect, it } from "vitest";
import { firstVsRest, onPress, onGreen, TRY_IDLE, type TryState } from "./reaction-guide";

describe("reaction try box", () => {
  it("press to start, wait on red, green, then the press time is the reaction", () => {
    let s: TryState = TRY_IDLE;
    s = onPress(s, 0).state;
    expect(s.kind).toBe("wait");
    s = onGreen(s, 2000);
    expect(s.kind).toBe("go");
    const r = onPress(s, 2230);
    expect(r.state).toEqual({ kind: "result", ms: 230 });
    expect(r.reaction).toBe(230);
  });

  it("a press on red is too soon, and the try repeats", () => {
    const r = onPress({ kind: "wait" }, 500);
    expect(r.state.kind).toBe("soon");
    expect(r.reaction).toBeNull();
  });

  it("a press under 100 ms after green is too fast to be a reaction, and the try repeats", () => {
    const r = onPress({ kind: "go", since: 1000 }, 1080);
    expect(r.state).toEqual({ kind: "soon", tooFast: true });
    expect(r.reaction).toBeNull();
  });

  it("green only comes while waiting", () => {
    expect(onGreen(TRY_IDLE, 10)).toBe(TRY_IDLE);
  });

  it("compares the first two tries with the rest (medians)", () => {
    expect(firstVsRest([400, 360, 250, 240, 260, 230, 250, 245])).toEqual({ first: 380, rest: 247.5 });
  });
});
