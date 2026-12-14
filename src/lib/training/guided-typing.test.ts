import { describe, expect, it } from "vitest";
import { FINGERS, fingerOf, KEY_ROWS } from "./keyboard";
import { nextKey, press, startTask, type TaskState } from "./guided-typing";
import { TYPING_STEPS } from "./typing-guide";

const typeAll = (s: TaskState, text: string) => [...text].reduce(press, s);

describe("keyboard", () => {
  it("gives each home key its own finger, and space to the thumbs", () => {
    expect(["a", "s", "d", "f", "j", "k", "l", ";"].map((k) => fingerOf(k))).toEqual(["lp", "lr", "lm", "li", "ri", "rm", "rr", "rp"]);
    expect(fingerOf(" ")).toBe("th");
  });
  it("covers every key on the three letter rows, with a finger that exists", () => {
    const ids = new Set<string | undefined>(FINGERS.map((f) => f.id));
    for (const k of KEY_ROWS.flat()) expect(ids.has(fingerOf(k))).toBe(true);
  });
});

describe("guided typing task", () => {
  it("moves through every round and finishes on the last one (not a round past the end)", () => {
    const s = typeAll(startTask(["asdf", "jkl;", "asdf jkl;"]), "asdfjkl;asdf jkl;");
    expect(s.done).toBe(true);
    expect(s.round).toBe(2);
    expect(s.index).toBe("asdf jkl;".length);
    expect(nextKey(s)).toBeNull();
  });

  it("ignores a wrong key without moving on", () => {
    const s = typeAll(startTask(["asdf"]), "ax");
    expect(s.index).toBe(1);
    expect(s.wrong).toEqual([]);
    expect(s.misses).toBe(1);
    expect(nextKey(s)).toBe("s");
  });

  it("with mustFix, keeps wrong keys until Backspace removes them", () => {
    let s = typeAll(startTask(["slow"], { mustFix: true }), "sx");
    expect(s.wrong).toEqual(["x"]);
    s = press(s, "l"); // still blocked: the wrong key must go first
    expect(s.wrong).toEqual(["x", "l"]);
    expect(s.index).toBe(1);
    s = press(press(s, "Backspace"), "Backspace");
    s = typeAll(s, "low");
    expect(s.done).toBe(true);
  });

  it("ignores keys after it is done", () => {
    const s = typeAll(startTask(["ab"]), "ab");
    expect(press(s, "c")).toBe(s);
  });
});

describe("typing guide steps", () => {
  it("has five steps, each with at least one round to type", () => {
    expect(TYPING_STEPS).toHaveLength(5);
    for (const step of TYPING_STEPS) {
      expect(step.rounds.length).toBeGreaterThan(0);
      for (const r of step.rounds) for (const ch of r) expect(fingerOf(ch)).toBeTruthy();
    }
  });
});
