import { expect, it } from "vitest";
import { FarmMission } from "../src/engine/farm-mission";

it("retains the direction of each harvested section when revisiting from the other side", () => {
  const sim = new FarmMission(0, false, true, false, "harvest");
  sim.x = sim.plot.start + 3;
  sim.raised = false;
  sim.powered = true;
  for (let i = 0; i < 100; i++) sim.step(0.05, 1);
  const first = sim.harvestDirections[0].indexOf(1);
  expect(first).toBeGreaterThanOrEqual(0);
  sim.raised = true;
  sim.x = sim.plot.end + 2;
  sim.speed = 0;
  expect(sim.turnToStrip(0)).toBe(true);
  expect(sim.facing).toBe(-1);
  sim.x = sim.plot.start + 8;
  sim.speed = 0;
  sim.raised = false;
  for (let i = 0; i < 100; i++) sim.step(0.05, -1);
  expect(sim.harvestDirections[0][first]).toBe(1);
  expect(sim.harvestDirections[0].some((v) => v === -1)).toBe(true);
});
