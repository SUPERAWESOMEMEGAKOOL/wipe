import { describe, expect, it } from "vitest";
import { GUIDES, isSkill } from "./lessons";
import type { Skill } from "@/lib/drills/types";

const SKILLS: Skill[] = ["memory", "thinking", "language", "reaction", "arithmetic", "typing"];

describe("training guides", () => {
  it.each(SKILLS)("%s has a teaser and 3–5 complete lessons", (skill) => {
    const guide = GUIDES[skill];
    expect(guide.skill).toBe(skill);
    expect(guide.teaser.trim()).not.toBe("");
    expect(guide.lessons.length).toBeGreaterThanOrEqual(3);
    expect(guide.lessons.length).toBeLessThanOrEqual(5);
    for (const lesson of guide.lessons) {
      expect(lesson.title.trim()).not.toBe("");
      expect(lesson.body.length).toBeGreaterThan(0);
      for (const p of lesson.body) expect(p.trim()).not.toBe("");
    }
  });

  it("recognises only real skills", () => {
    expect(isSkill("typing")).toBe(true);
    expect(isSkill("foo")).toBe(false);
    expect(isSkill("toString")).toBe(false);
  });
});

describe("tips match how Wipe's tests work", () => {
  const text = (skill: Skill) => GUIDES[skill].lessons.flatMap((l) => [l.title, ...l.body, ...(l.example ?? [])]).join("\n");

  it("memory: Chain draws a new sequence each round, so no tip says it extends the last one", () => {
    expect(text("memory")).not.toMatch(/add one step to a shape you already know/i);
  });
  it("reaction: no tip asks for warm-ups the app has no way to do, and early presses are repeated, not lost", () => {
    expect(text("reaction")).not.toMatch(/warm-ups? before a standard test/i);
    expect(text("reaction")).not.toMatch(/lose you the try/i);
    expect(text("reaction")).toMatch(/repeated/i);
  });
  it("typing: no unsourced promise about how long it takes", () => {
    expect(text("typing")).not.toMatch(/for a week/i);
  });
  it("language: the cited study is about switching, so the tip says to switch often", () => {
    const lesson = GUIDES.language.lessons.find((l) => l.source?.startsWith("Troyer"));
    expect(lesson?.body.join(" ")).toMatch(/switch/i);
    expect(lesson?.body.join(" ")).not.toMatch(/animals, foods/i);
  });
});
