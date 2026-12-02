import { buyFarmEquipment } from "../src/engine/farm-contracts";
import { expect, it, vi } from "vitest";
import { HayMission, completeHay, hayReady, cleanHay, deliverHay, depositReplayBales } from "../src/engine/hay";

it("deposits each bale trip independently without losing remaining bales", () => {
  const save = { hay: { stage: "baled", bales: 6, storedBales: 0, cycles: 1 } } as Parameters<typeof deliverHay>[0];
  expect(deliverHay(save, 3)).toBe(true);
  expect(save.hay?.bales).toBe(3);
  expect(save.hay?.storedBales).toBe(3);
  expect(deliverHay(save, 4)).toBe(false);
  expect(save.hay?.bales).toBe(3);
  expect(deliverHay(save, 3)).toBe(true);
  expect(save.hay?.bales).toBe(0);
  expect(save.hay?.storedBales).toBe(6);
});
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { FarmMission } from "../src/engine/farm-mission";

it("requires the three operations in order and persists the resulting bales", () => {
  const store = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
  const save = loadWorkshop();
  expect(hayReady(save, "mower")).toBe(false);
  expect(completeHay(save, "mower", 0)).toBe(false);
  save.coins = 1560;
  for (const id of ["mower", "rake", "baler"]) expect(buyFarmEquipment(save, id)).toBe(true);
  expect(hayReady(save, "mower")).toBe(true);
  expect(completeHay(save, "rake", 0)).toBe(false);
  expect(completeHay(save, "mower", 0)).toBe(true);
  expect(save.hay?.stage).toBe("cut");
  expect(completeHay(save, "baler", 6)).toBe(false);
  expect(completeHay(save, "rake", 0)).toBe(true);
  expect(completeHay(save, "baler", 5)).toBe(false);
  expect(completeHay(save, "baler", 6)).toBe(true);
  expect(save.hay).toEqual({ stage: "baled", bales: 6, storedBales: 0, cycles: 1 });
  expect(hayReady(save, "mower")).toBe(false);
  saveWorkshop(save);
  expect(loadWorkshop().hay).toEqual(save.hay);
  const coins = save.coins;
  expect(coins).toBe(0);
  expect(deliverHay(save)).toBe(true);
  expect(save.hay?.storedBales).toBe(6);
  expect(save.hay?.bales).toBe(0);
  saveWorkshop(save);
  expect(loadWorkshop().hay?.storedBales).toBe(6);
  expect(save.coins).toBe(coins);
  expect(deliverHay(save)).toBe(false);
  expect(hayReady(save, "mower")).toBe(true);
  expect(cleanHay({ stage: "bad", bales: -4 })).toEqual({ stage: "grass", bales: 0, storedBales: 0, cycles: 0 });
  vi.unstubAllGlobals();
});
it("creates bales only from worked ground and allows turning with the tool lowered", () => {
  const sim = new HayMission("baler");
  sim.step(0.05, 1);
  expect(sim.progress).toBe(0);
  sim.x = 0;
  sim.speed = 0;
  sim.action();
  for (let lane = 0; lane < 3; lane++) {
    sim.action();
    for (let i = 0; i < 4000 && !((sim.facing === 1 && sim.x === 48) || (sim.facing === -1 && sim.x === 0)); i++)
      sim.step(0.05, sim.facing);
    expect(sim.cells[lane].every(Boolean)).toBe(true);
    expect(sim.bales).toHaveLength((lane + 1) * 2);
    if (lane < 2) expect(sim.turn()).toBe(true);
    sim.action();
  }
  expect(sim.progress).toBe(1);
  expect(sim.canFinish).toBe(true);
  sim.action();
  expect(sim.finished).toBe(true);
});
it("uses the same field, approach and coverage controls for hay and harvesting", () => {
  for (const job of ["mower", "rake", "baler", "harvest"] as const) {
    const sim = new FarmMission(0, false, true, true, job);
    expect(sim.fieldEntered).toBe(false);
    expect(sim.attached).toBe(false);
    expect(sim.plot.start).toBe(32);
    expect(sim.strips).toHaveLength(3);
    expect(sim.events).toEqual([]);
    expect(sim.hardSoil(42)).toBe(false);
    sim.fieldEntered = true;
    sim.attached = true;
    sim.gateOpen = true;
    sim.x = 33;
    sim.raised = false;
    sim.togglePower();
    for (let i = 0; i < 70; i++) sim.step(0.05, 1);
    expect(sim.strips[0].some(Boolean), job).toBe(true);
  }
});

it("stores bales from replay without consuming the active meadow", () => {
  const save = loadWorkshop();
  save.hay = { stage: "cut", bales: 0, storedBales: 2, cycles: 1 };
  expect(depositReplayBales(save, 6)).toBe(true);
  expect(save.hay).toEqual({ stage: "cut", bales: 0, storedBales: 8, cycles: 1 });
  expect(depositReplayBales(save, 0)).toBe(false);
});
