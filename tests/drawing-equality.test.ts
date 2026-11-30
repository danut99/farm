import { describe, expect, it } from "vitest";
import { sameDrawing } from "../src/game/drawing-equality";
import { STARTERS } from "../src/engine/starters";

describe("unsaved drawing detection", () => {
  it("does not flag a saved car after draft coordinates have been rounded on reload", () => {
    const original = structuredClone(STARTERS[0].strokes);
    const restored = JSON.parse(JSON.stringify(original.map(s => ({
      pts: s.pts.map(p => ({ x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100 })), color: s.color, force: s.force,
    }))));
    expect(sameDrawing(restored, original)).toBe(true);
  });
  it("still detects moved points, changed shape types, added and removed strokes", () => {
    const original = structuredClone(STARTERS[0].strokes);
    const edited = structuredClone(original); edited[0].pts[0].x += 0.05;
    expect(sameDrawing(edited, original)).toBe(false);
    expect(sameDrawing([{ ...original[0], force: "wheel" }, ...original.slice(1)], original)).toBe(false);
    expect(sameDrawing(original.slice(1), original)).toBe(false);
  });
});
