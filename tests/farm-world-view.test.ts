import { expect, it } from "vitest";
import { farmCourse } from "../src/game/farm-world-view";
import { FIRST_JOURNEY } from "../src/engine/first-journey";
import { groundAt } from "../src/engine/courses";
import { farmApproachGround, farmBridgeSpan } from "../src/engine/farm-approach";

it("uses the village course theme and the farm's driven terrain, including an open creek under the bridge", () => {
  for (const index of [0, 3]) {
    const road = farmCourse(index),
      bridge = farmBridgeSpan(index);
    expect(road.theme).toEqual(FIRST_JOURNEY.theme);
    expect(groundAt(road, (bridge.start + bridge.end) / 2)).toBe(null);
    for (const x of [6, 16, 27, 60, 90]) {
      if (x > bridge.start && x < bridge.end) continue;
      expect(groundAt(road, x)).toBeCloseTo(farmApproachGround(x, index), 3);
    }
    expect(road.landmarks?.some((m) => m.type === "creek")).toBe(true);
    expect(road.farmLandscape?.farmX).toBe((road.farmLandscape?.entrance ?? 0) + 5);
  }
});

it("keeps the field level and preserves the same renderer theme", () => {
  const field = farmCourse(3, true);
  expect(field.theme).toEqual(FIRST_JOURNEY.theme);
  for (const x of [24, 32, 70, 103]) expect(groundAt(field, x)).toBe(0);
});
