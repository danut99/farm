import { afterEach, describe, expect, it, vi } from "vitest";
import { Vec2 } from "planck";
import { cleanDamage, dentOutline, repairCost, type Dent } from "../src/engine/damage";
import { buildDoodle } from "../src/engine/doodle";
import { Sim } from "../src/engine/sim";
import { TEST_TRACK } from "../src/engine/missions";
import { STARTERS } from "../src/engine/starters";
import { repairCar } from "../src/game/economy";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";

const dent: Dent = { stroke: 0, x: 1, y: 0, nx: 0, ny: 1, depth: .2, radius: .5 };
afterEach(() => vi.unstubAllGlobals());

describe("persistent body dents", () => {
  it("deforms the impact area inward while preserving the original drawing", () => {
    const outline = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 1 }, { x: 0, y: 1 }];
    const before = structuredClone(outline);
    const bent = dentOutline(outline, [dent]);
    expect(bent.find(p => Math.abs(p.x - 1) < .04)!.y).toBeGreaterThan(.18);
    expect(bent[0]).toEqual(outline[0]);
    expect(outline).toEqual(before);
    expect(dentOutline(outline, [])).toEqual(before);
    expect(bent.every(p => Number.isFinite(p.x) && Number.isFinite(p.y))).toBe(true);
  });
  it("records a real hard chassis impact without changing collision fixtures", () => {
    const doodle = buildDoodle(STARTERS[0].strokes.filter(s => s === STARTERS[0].strokes[0]));
    const sim = new Sim(TEST_TRACK, doodle);
    const body = sim.parts.find(p => p.part.kind === "body")!.body;
    const fixtures = body.getFixtureList();
    const original = structuredClone(doodle.parts.map(p => p.outline));
    sim.t = 1;
    body.setPosition(Vec2(0, -4)); body.setLinearVelocity(Vec2(0, 12));
    for (let i = 0; i < 90; i++) sim.step(0);
    expect(sim.doodle.damage!.length).toBeGreaterThan(0);
    expect(body.getFixtureList()).toBe(fixtures);
    expect(doodle.parts.map(p => p.outline)).toEqual(original);
    const retry = new Sim(TEST_TRACK, doodle);
    expect(retry.doodle.damage!.length).toBeGreaterThan(0);
  });
  it("does not dent a parked car on spawn or from ordinary wheel contacts", () => {
    const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
    for (let i = 0; i < 180; i++) sim.step(0);
    expect(sim.doodle.damage).toEqual([]);
  });
  it("persists dents per car and only repairs when the payment succeeds", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) });
    const data = loadWorkshop();
    data.inventions = [{ id: "damaged", name: "Prima", strokes: STARTERS[0].strokes, history: {}, damage: [dent] },
      { id: "clean", name: "A doua", strokes: STARTERS[0].strokes, history: {}, damage: [] }];
    expect(saveWorkshop(data)).toBe(true);
    const restored = loadWorkshop();
    const car = restored.inventions[0];
    expect(car.damage).toEqual([dent]);
    expect(restored.inventions[1].damage).toEqual([]);
    expect(repairCar(restored, car)).toBe(false);
    expect(car.damage).toHaveLength(1);
    restored.coins = 100;
    const cost = repairCost(car.damage);
    expect(repairCar(restored, car)).toBe(true);
    expect(restored.coins).toBe(100 - cost);
    expect(car.damage).toEqual([]);
    expect(repairCar(restored, car)).toBe(false);
    saveWorkshop(restored);
    expect(loadWorkshop().inventions[0].damage).toEqual([]);
  });
  it("bounds malformed saves and caps deformation and repair costs", () => {
    expect(cleanDamage([null, { ...dent, depth: Infinity }, { ...dent, radius: -1 }])).toEqual([]);
    expect(cleanDamage(Array(100).fill({ ...dent, depth: 9 }))).toHaveLength(24);
    expect(repairCost(cleanDamage(Array(100).fill(dent)))).toBe(60);
    expect(repairCost([])).toBe(0);
  });
});

