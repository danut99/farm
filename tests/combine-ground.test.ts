import { describe, expect, it } from "vitest";
import { combineGroundPose } from "../src/engine/combine-ground";
import { FarmMission } from "../src/engine/farm-mission";

describe("combine wheel alignment", () => {
  it("keeps both tyres on the road on hills and bridges in either direction", () => {
    for (const course of [0, 3])
      for (const facing of [-1, 1])
        for (let x = 5; x < 78; x += 0.4) {
          const pose = combineGroundPose(x, facing, course);
          expect(
            Math.abs(pose.y + pose.rear.centerY + pose.rear.radius - pose.rear.ground),
            `rear at ${x}`,
          ).toBeLessThan(0.001);
          expect(
            Math.abs(pose.y + pose.front.centerY + pose.front.radius - pose.front.ground),
            `front at ${x}, course ${course}, direction ${facing}`,
          ).toBeLessThan(0.015);
        }
  });
});

it("starts behind the parked header and couples by approaching forward", () => {
  for (const index of [0, 3]) {
    const sim = new FarmMission(index, false, true, true, "harvest");
    expect(sim.x).toBeLessThan(sim.plot.parkedPlough - 1);
    expect(sim.canCouple).toBe(false);
    for (let i = 0; i < 200 && !sim.canCouple; i++) sim.step(0.05, 1);
    expect(sim.canCouple).toBe(true);
    expect(sim.action()).toBe(true);
    expect(sim.attached).toBe(true);
  }
});
