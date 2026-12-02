import { afterEach, expect, it, vi } from "vitest";
import {
  FarmHarvest,
  FarmDelivery,
  advanceFarmCrop,
  bankHarvest,
  sellFarmDelivery,
  cleanFarmCycle,
  farmCycle,
  buySeeds,
  CROPS,
  markFarmHarvest,
  completeHarvestTransport,
  depositReplayHarvest,
  hasFarmSeeds,
} from "../src/engine/farm-cycle";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { farmUnlocked } from "../src/engine/farm-contracts";
import { completeFarmContract } from "../src/game/economy";
afterEach(() => vi.unstubAllGlobals());
it("cuts the crop at the header ahead of the wheels and leaves it standing while raised", () => {
  const h = new FarmHarvest("small");
  const first = 32 + (0.5 * (h.end - 32)) / h.cells.length;
  h.x = first - 98 / 16 - 0.05;
  h.speed = 1;
  h.step(0.05, 1);
  expect(h.cells[0]).toBe(false);
  h.x = first - 98 / 16 - 0.05;
  h.speed = 1;
  h.lowered = true;
  h.step(0.05, 1);
  expect(h.cells[0]).toBe(true);
  expect(h.x).toBeLessThan(32);
  expect(h.tank).toBeGreaterThan(0);
});
it("lets the player summon the trailer instead of repeating the return journey", () => {
  const h = new FarmHarvest("small");
  h.x = 52;
  h.tank = 3;
  h.lowered = true;
  expect(h.callTrailer()).toBe(false);
  h.lowered = false;
  expect(h.callTrailer()).toBe(true);
  expect(h.callTrailer()).toBe(false);
  expect(h.canUnload).toBe(false);
  for (let i = 0; i < 190; i++) h.step(1 / 60, 0, true);
  expect(h.trailerX).toBe(52);
  expect(h.canUnload).toBe(true);
  h.action();
  expect(h.unloading).toBe(true);
  expect(h.tank).toBe(3);
  for (let i = 0; i < 100; i++) h.step(1 / 60, 1);
  expect(h.speed).toBe(0);
  expect(h.x).toBe(52);
  expect(h.tank).toBeGreaterThan(0);
  expect(h.tank).toBeLessThan(3);
  expect(h.tank + h.stored).toBeCloseTo(3);
  for (let i = 0; i < 220; i++) h.step(1 / 60, 0, true);
  expect(h.stored).toBeCloseTo(3);
  expect(h.tank).toBe(0);
  expect(h.augerOpen).toBe(0);
});
function data() {
  vi.stubGlobal("localStorage", { getItem: () => null });
  return loadWorkshop();
}
it("is ready immediately and requires the full preparation cycle again after harvest", () => {
  const s = data();
  advanceFarmCrop(s, { plot: "small", tool: "seeder" });
  expect(s.farmCycle?.small).toBe("empty");
  for (const tool of ["plough", "disc", "seeder"] as const) advanceFarmCrop(s, { plot: "small", tool });
  expect(s.farmCycle?.small).toBe("ready");
  expect(farmCycle(s).small).toBe("ready");
  expect(bankHarvest(s, "small")).toBe(true);
  expect(s.farmCycle?.grain).toBe(6);
  expect(bankHarvest(s, "small")).toBe(false);
  advanceFarmCrop(s, { plot: "small", tool: "seeder" });
  expect(s.farmCycle?.small).toBe("empty");
  expect(sellFarmDelivery(s, 6, 4)).toBe(true);
  expect(s.coins).toBe(180);
  expect(s.farmCycle?.grain).toBe(0);
  expect(sellFarmDelivery(s, 6, 4)).toBe(false);
  expect(s.coins).toBe(180);
});
it("integrates crop growth with actual contract payments and unlocks expansion after the first sale", () => {
  const s = data();
  s.farmEquipment = ["disc", "seeder"];
  expect(completeFarmContract(s, 0)).toBe(true);
  expect(s.farmCycle?.small).toBe("ploughed");
  expect(completeFarmContract(s, 1)).toBe(true);
  expect(s.farmCycle?.small).toBe("cultivated");
  expect(completeFarmContract(s, 2)).toBe(true);
  expect(s.farmCycle?.small).toBe("ready");
  expect(farmUnlocked(s, 3)).toBe(false);
  expect(s.farmCycle?.small).toBe("ready");
  s.farmCycle!.readyAt.small = Date.now() - 1;
  expect(farmCycle(s).small).toBe("ready");
  expect(bankHarvest(s, "small")).toBe(true);
  expect(farmUnlocked(s, 3)).toBe(true);
  expect(sellFarmDelivery(s, 6, 6)).toBe(true);
  expect(farmUnlocked(s, 3)).toBe(true);
  const before = s.coins;
  expect(sellFarmDelivery(s, 6, 6)).toBe(false);
  expect(s.coins).toBe(before);
});
it("can harvest both fields with multiple trips to unload and manual header control", () => {
  for (const plot of ["small", "large"] as const) {
    const sim = new FarmHarvest(plot);
    let unloads = 0;
    for (let i = 0; i < 50000 && !sim.finished; i++) {
      if (sim.unloading || sim.augerOpen > 0) {
        sim.step(1 / 60, 0, true);
        continue;
      }
      if (sim.tank >= sim.capacity - 0.001 || sim.progress === 1) {
        if (sim.lowered) sim.action();
        if (sim.canUnload) {
          sim.action();
          unloads++;
          continue;
        }
        const direction = sim.x > 23 ? -1 : sim.x < 21 ? 1 : 0;
        sim.step(1 / 60, direction, direction === 0);
      } else {
        if (sim.cutterX >= 31.5 && !sim.lowered) sim.action();
        sim.step(1 / 60, 1);
      }
    }
    expect(sim.finished, plot).toBe(true);
    expect(sim.progress).toBe(1);
    expect(sim.stored).toBeCloseTo(sim.total);
    expect(unloads).toBeGreaterThan(1);
  }
});
it("careful driving preserves grain while full throttle loses cargo on all three routes", () => {
  for (let route = 0; route < 3; route++) {
    const careful = new FarmDelivery(6, route),
      full = new FarmDelivery(6, route);
    for (let i = 0; i < 30000 && !careful.finished; i++) {
      const ahead =
        (careful.x > 19 && careful.x < 43) ||
        (careful.x > 60 && careful.x < 81) ||
        (route > 0 && careful.x > 95 && careful.x < 115);
      const nearEnd = careful.x > careful.end - 7;
      const target = nearEnd ? Math.max(0, (careful.end - careful.x) * 0.6) : ahead ? 3 : 8;
      careful.step(1 / 60, careful.speed < target - 0.1 ? 1 : 0, careful.speed > target + 0.1);
      if (careful.x > careful.end - 0.15 && careful.speed < 0.2) {
        careful.x = careful.end;
        careful.step(1 / 60, 0, true);
      }
    }
    for (let i = 0; i < 30000 && !full.finished && full.remaining; i++) full.step(1 / 60, 1);
    expect(careful.finished, `route ${route}`).toBe(true);
    expect(careful.remaining).toBe(6);
    expect(full.remaining).toBeLessThan(6);
  }
});
it("persists inventory and does not lock out previously completed large-field contracts", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  });
  const s = loadWorkshop();
  s.farmCycle = { ...cleanFarmCycle(null), small: "ready", large: "cultivated", grain: 9, deliveries: 2 };
  saveWorkshop(s);
  expect(loadWorkshop().farmCycle).toEqual(s.farmCycle);
  expect(cleanFarmCycle({ grain: -10, deliveries: NaN, small: "broken" })).toEqual(cleanFarmCycle(null));
  s.completed = ["farm-large-plough-v1"];
  s.farmCycle = cleanFarmCycle(null);
  expect(farmUnlocked(s, 3)).toBe(true);
});
it("buys seeds, requires stock and makes the chosen crop ready", () => {
  const s = data();
  s.farmEquipment = ["disc", "seeder"];
  s.completed = ["farm-first-furrow-v1", "farm-orchard-disc-v1"];
  s.farmCycle = { ...cleanFarmCycle(null), small: "cultivated" };
  expect(completeFarmContract(s, 2, 0, "corn")).toBe(false);
  s.coins = CROPS.find((c) => c.id === "corn")!.price;
  expect(buySeeds(s, "corn")).toBe(true);
  expect(completeFarmContract(s, 2, 0, "corn")).toBe(true);
  expect(s.farmCycle.seeds.corn).toBe(0);
  expect(s.farmCycle.crops.small).toBe("corn");
  expect(s.farmCycle.small).toBe("ready");
});
it("keeps harvested crops waiting for tractor transport across reloads and banks them once", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  const s = loadWorkshop();
  s.farmCycle = { ...cleanFarmCycle(null), small: "ready" };
  expect(completeHarvestTransport(s, "small")).toBe(false);
  expect(markFarmHarvest(s, "small")).toBe(true);
  expect(markFarmHarvest(s, "small")).toBe(false);
  saveWorkshop(s);
  const resumed = loadWorkshop();
  expect(resumed.harvestedPlots).toEqual(["small"]);
  expect(resumed.farmCycle?.grain).toBe(0);
  expect(completeHarvestTransport(resumed, "small")).toBe(true);
  expect(resumed.farmCycle?.grain).toBe(6);
  expect(completeHarvestTransport(resumed, "small")).toBe(false);
});

it("stores harvested crops separately and retains unclassified legacy harvests", () => {
  const memory = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => memory.set(key, value),
  });
  const s = loadWorkshop();
  s.farmCycle = cleanFarmCycle({ grain: 5, small: "ready", crops: { small: "corn" } });
  expect(s.farmCycle.stock).toEqual({ wheat: 0, corn: 0, sunflower: 0 });
  expect(bankHarvest(s, "small")).toBe(true);
  expect(s.farmCycle.grain).toBe(11);
  expect(s.farmCycle.stock.corn).toBe(6);
  s.farmCycle.large = "ready";
  s.farmCycle.crops.large = "sunflower";
  expect(bankHarvest(s, "large")).toBe(true);
  saveWorkshop(s);
  const saved = loadWorkshop().farmCycle!;
  expect(saved.grain).toBe(23);
  expect(saved.stock).toEqual({ wheat: 0, corn: 6, sunflower: 12 });
});

it("deposits a replayed transport while making a previously growing crop ready", () => {
  const s = loadWorkshop();
  s.farmCycle = cleanFarmCycle({ small: "growing", readyAt: { small: Date.now() + 60000 }, crops: { small: "corn" } });
  s.harvestedPlots = ["large"];
  expect(depositReplayHarvest(s, "small", "corn")).toBe(true);
  expect(s.farmCycle.grain).toBe(6);
  expect(s.farmCycle.stock.corn).toBe(6);
  expect(s.farmCycle.small).toBe("ready");
  expect(s.harvestedPlots).toEqual(["large"]);
});

it("requires the chosen seeds for either plot before sowing", () => {
  const s = loadWorkshop();
  s.farmCycle = cleanFarmCycle({ seeds: { wheat: 1, corn: 0, sunflower: 2 } });
  expect(hasFarmSeeds(s, "small", "corn")).toBe(false);
  expect(hasFarmSeeds(s, "small", "wheat")).toBe(true);
  expect(hasFarmSeeds(s, "large", "wheat")).toBe(false);
  expect(hasFarmSeeds(s, "large", "sunflower")).toBe(true);
});

it("repeats a real field cycle with the selected crop and stores it after transport", () => {
  const s = loadWorkshop();
  s.farmEquipment = ["disc", "seeder"];
  s.completed = ["farm-first-furrow-v1", "farm-orchard-disc-v1", "farm-orchard-seed-v1"];
  s.farmCycle = cleanFarmCycle({ seeds: { wheat: 0, corn: 2, sunflower: 0 } });
  for (let cycle = 1; cycle <= 2; cycle++) {
    expect(completeFarmContract(s, 0)).toBe(true);
    expect(completeFarmContract(s, 1)).toBe(true);
    expect(completeFarmContract(s, 2, 0, "corn")).toBe(true);
    expect(s.farmCycle.crops.small).toBe("corn");
    expect(s.farmCycle.seeds.corn).toBe(2 - cycle);
    s.farmCycle.readyAt.small = Date.now() - 1;
    expect(farmCycle(s).small).toBe("ready");
    expect(markFarmHarvest(s, "small")).toBe(true);
    expect(completeHarvestTransport(s, "small")).toBe(true);
    expect(s.farmCycle.small).toBe("empty");
    expect(s.farmCycle.stock.corn).toBe(6 * cycle);
  }
});
