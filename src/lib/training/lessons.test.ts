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
