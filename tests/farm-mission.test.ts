import { describe, expect, it } from "vitest";
import { FARM_PLOT, FarmMission, hardSoil } from "../src/engine/farm-mission";
import { completeFarmContract } from "../src/game/economy";
import { loadWorkshop } from "../src/game/garage";

it("stops a full baler until its bale is released", () => {
  const sim = new FarmMission(0, false, true, false, "baler");
  sim.raised = false;
  sim.powered = true;
  sim.x = sim.plot.start + sim.plot.contactOffset;
  for (let i = 0; i < 1000 && !sim.baleReady; i++) sim.step(0.05, 1);
  expect(sim.baleFill).toBe(1);
  const stoppedAt = sim.x;
  sim.step(0.05, 1);
  expect(sim.x).toBe(stoppedAt);
  expect(sim.releaseBale()).toBe(true);
  expect(sim.baleFill).toBe(0);
  expect(sim.releasedBales).toHaveLength(1);
  sim.step(0.05, 1);
  expect(sim.x).toBeGreaterThan(stoppedAt);
});

it("keeps the small implement and its passes with either tractor", () => {
  for (const index of [0, 1, 2]) {
    const regular = new FarmMission(index, false, true, true);
    const large = new FarmMission(index, false, true, true, undefined, "t40");
    expect(large.contract.model).toBe("t40");
    expect(large.contract.tool).toBe(regular.contract.tool);
    expect(large.plot).toEqual(regular.plot);
    expect(regular.strips).toHaveLength(3);
    expect(large.strips).toHaveLength(3);
    expect(large.strips[0]).toHaveLength(regular.strips[0].length);
    regular.strips[0].fill(true);
    large.strips[0].fill(true);
    expect(regular.progress).toBeCloseTo(1 / 3);
    expect(large.progress).toBeCloseTo(1 / 3);
    large.strips[1].fill(true);
    large.strips[2].fill(true);
    expect(large.progress).toBe(1);
  }
});

function advance(sim: FarmMission, input: number, until: () => boolean, seconds = 60) {
  for (let i = 0; i < seconds * 60 && !until(); i++) sim.step(1 / 60, input);
  expect(until()).toBe(true);
}
function couple() {
  const sim = new FarmMission();
  // Release early enough to brake the faster tractor at the hitch.
  advance(sim, -1, () => sim.x < 7);
  advance(sim, 0, () => Math.abs(sim.speed) < 0.1);
  expect(sim.canCouple).toBe(true);
  expect(sim.action()).toBe(true);
  advance(sim, 1, () => sim.canOpenGate);
  expect(sim.action()).toBe(true);
  sim.workGear = true;
  return sim;
}
describe("first farm mission", () => {
  it("skips repetitive coupling and gate setup when replaying a paid contract", () => {
    const sim = new FarmMission(0, true);
    expect(sim.attached).toBe(true);
    expect(sim.gateOpen).toBe(true);
    expect(sim.stage).toBe("drive");
    expect(sim.progress).toBe(0);
  });
  it("records field work without paying coins or duplicating completion", () => {
    const data = loadWorkshop();
    data.completed = [];
    data.coins = 12;
    expect(completeFarmContract(data)).toBe(true);
    expect(data.coins).toBe(12);
    expect(completeFarmContract(data)).toBe(true);
    expect(data.coins).toBe(12);
    expect(data.completed).toHaveLength(1);
  });
  it("requires a slow gear on compacted ground instead of counting a fast pass", () => {
    const sim = couple();
    sim.x = 40 + FARM_PLOT.contactOffset;
    sim.speed = 6;
    sim.workGear = false;
    sim.raised = false;
    sim.stage = "work";
    for (let i = 0; i < 180; i++) sim.step(1 / 60, 1);
    const width = (FARM_PLOT.end - FARM_PLOT.start) / sim.soil.length;
    expect(sim.soil.every((worked, i) => !hardSoil(FARM_PLOT.start + (i + 0.5) * width) || !worked)).toBe(true);
    expect(sim.progress).toBeGreaterThan(0);
  });
  it("requires physically aligning the tractor with the parked plough", () => {
    const sim = new FarmMission();
    expect(sim.action()).toBe(false);
    sim.x = FARM_PLOT.parkedPlough;
    sim.speed = 1;
    expect(sim.action()).toBe(false);
    sim.speed = 0;
    expect(sim.action()).toBe(true);
    expect(sim.attached).toBe(true);
    expect(sim.raised).toBe(true);
    expect(sim.stage).toBe("gate");
    expect(sim.action()).toBe(false);
  });
  it("plays the full journey and never automatically raises the plough", () => {
    const sim = couple();
    advance(sim, 1, () => sim.canLower);
    expect(sim.progress).toBe(0);
    expect(sim.action()).toBe(true);
    advance(sim, 1, () => sim.stage === "lift");
    expect(sim.progress).toBe(1);
    expect(sim.raised).toBe(false);
    expect(sim.speed).toBe(0);
    const x = sim.x;
    for (let i = 0; i < 300; i++) sim.step(1 / 60, 1);
    expect(sim.stage).toBe("lift");
    expect(sim.x).toBe(x);
    expect(sim.raised).toBe(false);
    expect(sim.action()).toBe(true);
    expect(sim.stage).toBe("park");
    expect(sim.raised).toBe(true);
    advance(sim, 1, () => sim.x > FARM_PLOT.parking - 0.2);
    advance(sim, 0, () => sim.stage === "finished");
  });
  it("leaves gaps when raised and allows returning to finish them without counting work twice", () => {
    const sim = couple();
    advance(sim, 1, () => sim.canLower);
    sim.action();
    advance(sim, 1, () => sim.progress > 0.2);
    sim.action();
    const worked = sim.progress;
    advance(sim, 1, () => sim.x > 50);
    expect(sim.progress).toBe(worked);
    advance(sim, -1, () => sim.x < 34.3);
    advance(sim, 0, () => Math.abs(sim.speed) < 0.1);
    sim.action();
    const before = sim.x;
    sim.step(1 / 60, -1);
    expect(sim.x).toBe(before);
    advance(sim, 1, () => sim.stage === "lift");
    expect(sim.progress).toBe(1);
  });
  it("does not work soil while parked, uncoupled or driving with a raised plough", () => {
    const sim = new FarmMission();
    for (let i = 0; i < 900; i++) sim.step(1 / 60, 1);
    expect(sim.x).toBe(FARM_PLOT.gate - 5.5);
    expect(sim.progress).toBe(0);
    const attached = couple();
    advance(attached, 1, () => attached.x > 68);
    expect(attached.progress).toBe(0);
  });
});
