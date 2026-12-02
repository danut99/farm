import { afterEach, expect, it, vi } from "vitest";
import { buyFarmEquipment, farmReady, farmOwned } from "../src/engine/farm-contracts";
import { FarmMission } from "../src/engine/farm-mission";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { completeFarmContract } from "../src/game/economy";
import { bankHarvest, sellFarmDelivery, buySeeds } from "../src/engine/farm-cycle";
afterEach(() => vi.unstubAllGlobals());
it("requires separate purchases for the large tractor and implements", () => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  const data = loadWorkshop();
  const ids = ["t40", "wide-plough", "wide-disc", "wide-seeder"];
  for (const id of ids) expect(farmOwned(data, id)).toBe(false);
  expect(buyFarmEquipment(data, "t40")).toBe(false);
  data.coins = 1350;
  for (const id of ids) {
    expect(buyFarmEquipment(data, id)).toBe(true);
    expect(farmOwned(data, id)).toBe(true);
  }
  expect(data.coins).toBe(0);
});
it("starts with the agricultural fleet and earns only when selling a completed harvest", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  const data = loadWorkshop();
  data.coins = 0;
  for (const id of ["t18", "plough", "disc", "seeder", "combine", "trailer"])
    expect(farmOwned(data, id), id).toBe(true);
  for (const id of ["mower", "rake", "baler"]) expect(farmOwned(data, id), id).toBe(false);
  for (let cycle = 0; cycle < 7; cycle++) {
    if (!data.farmCycle?.seeds.wheat) expect(buySeeds(data, "wheat")).toBe(true);
    const before = data.coins;
    for (let i = 0; i < 3; i++) {
      expect(farmReady(data, i)).toBe(true);
      expect(completeFarmContract(data, i, 50)).toBe(true);
      expect(data.coins).toBe(before);
    }
    data.farmCycle!.readyAt.small = Date.now() - 1;
    expect(bankHarvest(data, "small")).toBe(true);
    expect(data.coins).toBe(before);
    expect(sellFarmDelivery(data, 6, 6, "wheat")).toBe(true);
    expect(data.coins).toBe(before + 270);
  }
  for (const id of ["mower", "rake", "baler"]) expect(buyFarmEquipment(data, id)).toBe(true);
  expect(data.coins).toBe(330);
  saveWorkshop(data);
  expect(loadWorkshop().farmEquipment).toEqual(data.farmEquipment);
});
it("requires previous field operations but no equipment purchase to start farming", () => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  const data = loadWorkshop();
  data.coins = 0;
  expect(completeFarmContract(data, 1)).toBe(false);
  expect(farmReady(data, 0)).toBe(true);
  expect(buyFarmEquipment(data, "disc")).toBe(false);
  expect(buyFarmEquipment(data, "mower")).toBe(false);
  expect(completeFarmContract(data, 0)).toBe(true);
  expect(farmReady(data, 1)).toBe(true);
  expect(data.coins).toBe(0);
});
it("all six field jobs are playable from coupling to parking with manual implements", () => {
  const advance = (s: FarmMission, d: number, done: () => boolean) => {
    for (let i = 0; i < 18000 && !done(); i++) {
      if (s.pendingEvent && Math.abs(s.contactX - s.pendingEvent.x) < 0.3 && s.gateOpen) {
        s.step(1 / 60, 0, true);
        if (Math.abs(s.speed) < 0.1) {
          if (!s.raised) s.action();
          else if (s.canService) {
            s.action();
            s.action();
          }
        }
      } else s.step(1 / 60, d);
    }
    expect(done(), `${s.contract.title}: ${s.stage}, ${s.x}`).toBe(true);
  };
  for (let index = 0; index < 6; index++) {
    const s = new FarmMission(index);
    advance(s, -1, () => s.x < 7);
    advance(s, 0, () => Math.abs(s.speed) < 0.1);
    expect(s.action()).toBe(true);
    advance(s, 1, () => s.canOpenGate);
    expect(s.action()).toBe(true);
    s.workGear = true;
    advance(s, 1, () => s.canLower);
    expect(s.action()).toBe(true);
    if (s.requiresPower) s.togglePower();
    advance(s, 1, () => s.stage === "lift");
    expect(s.progress).toBe(1);
    expect(s.raised).toBe(false);
    expect(s.action()).toBe(true);
    s.workGear = false;
    advance(s, 1, () => s.x > s.plot.parking - 2);
    advance(s, 0, () => s.stage === "finished");
  }
});
