import { describe, expect, it } from "vitest";
import { CHAPTER_ONE, chapterProgress, missionUnlocked } from "../src/engine/chapters";
import { MISSIONS } from "../src/engine/missions";

describe("chapter one progression", () => {
  it("connects six episodes and unlocks each after its predecessor", () => {
    expect(CHAPTER_ONE.episodes).toHaveLength(6);
    for (let i = 0; i < CHAPTER_ONE.episodes.length; i++) {
      const completed = MISSIONS.slice(0, i).map(m => m.course.id);
      expect(chapterProgress(completed)).toBe(i);
      expect(missionUnlocked(i, completed)).toBe(true);
      if (i + 1 < MISSIONS.length) expect(missionUnlocked(i + 1, completed)).toBe(false);
    }
  });
  it("preserves previously completed missions and ignores unrelated achievements", () => {
    const completed = [MISSIONS[3].course.id, "other-course"];
    expect(missionUnlocked(3, completed)).toBe(true);
    expect(missionUnlocked(4, completed)).toBe(true);
    expect(missionUnlocked(5, completed)).toBe(false);
    expect(chapterProgress(completed)).toBe(1);
    expect(chapterProgress(MISSIONS.map(m => m.course.id))).toBe(6);
  });
});
