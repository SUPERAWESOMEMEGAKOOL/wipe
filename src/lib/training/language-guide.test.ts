import { describe, expect, it } from "vitest";
import { BASELINE_LETTER } from "@/lib/drills/word-burst/word-burst";
import {
  addRoot, clusterKey, couldReach, LANGUAGE_TIPS, nextSwitch, ROOTS_EMPTY, SHORT_MAX, TREE_PREFIXES,
} from "./language-guide";

describe("language guide", () => {
  it("never uses the baseline letter", () => {
    for (const t of LANGUAGE_TIPS) expect(t.letter.toUpperCase()).not.toBe(BASELINE_LETTER);
  });

  it("the tree branches start with the tip's letter", () => {
    expect(TREE_PREFIXES.every((p) => p.startsWith("s") && p.length === 2)).toBe(true);
  });

  it("input can still reach a prefix while it is a start of it, or starts with it", () => {
    expect(couldReach("s", "sh")).toBe(true);
    expect(couldReach("sh", "sh")).toBe(true);
    expect(couldReach("ship", "sh")).toBe(true);
    expect(couldReach("st", "sh")).toBe(false);
    expect(couldReach("", "sh")).toBe(true);
  });

  it("clusters words by their first two letters", () => {
    expect(clusterKey("train")).toBe("tr");
    expect(clusterKey("Thin")).toBe("th");
  });

  it("suggests a switch to a group not used yet", () => {
    expect(nextSwitch([])).toBe("tr");
    expect(nextSwitch(["tr", "th"])).toBe("ta");
  });

  it("forms of one word count once", () => {
    let r = addRoot(ROOTS_EMPTY, "cat", "cat");
    expect(r.outcome).toBe("new");
    r = addRoot(r.roots, "cats", "cat");
    expect(r.outcome).toBe("form");
    expect(r.roots.get("cat")).toEqual(["cats"]);
    expect(addRoot(r.roots, "cat", "cat").outcome).toBe("used");
    expect(addRoot(r.roots, "cats", "cat").outcome).toBe("used");
    expect(r.roots.size).toBe(1);
  });

  it("short words are four letters or fewer", () => {
    expect(SHORT_MAX).toBe(4);
  });
});
