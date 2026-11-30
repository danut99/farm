import { afterEach, describe, expect, it, vi } from "vitest";
import { Vec2 } from "planck";
import { Sim } from "../src/engine/sim";
import { buildDoodle } from "../src/engine/doodle";
import { STARTERS } from "../src/engine/starters";
import { course } from "../src/engine/courses";
import { TEST_TRACK } from "../src/engine/missions";
import type { Suspension } from "../src/engine/setup";
import { cleanWheelDamage, wheelRepairCost, axleProtection } from "../src/engine/damage";
import { repairCar } from "../src/game/economy";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";

function drop(height: number, speed: number) {
  const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
  sim.t = 1;
  for (const body of new Set(sim.parts.map(p => p.body))) {
    const p = body.getPosition();
    body.setPosition(Vec2(p.x, p.y - height));
    body.setLinearVelocity(Vec2(0, speed));
  }
  for (let i = 0; i < 100; i++) sim.step(0);
  return sim;
}
afterEach(() => vi.unstubAllGlobals());

describe("breakable wheel axles", () => {
  it("keeps wheels attached through spawn, parking and normal test-track driving", () => {
    const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
    for (let i = 0; i < 180; i++) sim.step(0);
    expect(sim.doodle.wheelDamage).toEqual([]);
    while (sim.t < 35 && !sim.finished && !sim.fell) sim.step(1);
    expect(sim.finished).toBe(true);
    expect(sim.doodle.wheelDamage?.some(d => d.state === "detached")).toBe(false);
  });
  it("keeps axles tight after an ordinary landing", () => {
    const sim = drop(.1, 5);
    expect(sim.doodle.wheelDamage).toEqual([]);
    expect(sim.parts.filter(p => p.part.kind === "wheel").every(p => p.joint && !p.detached)).toBe(true);
  });
  it("breaks joints after hard direct wheel impacts and keeps free wheels in the world", () => {
    const sim = drop(4, 15);
    const broken = sim.parts.filter(p => p.detached);
    expect(broken.length).toBeGreaterThan(0);
    for (const wheel of broken) {
      expect(wheel.joint).toBeNull();
      expect(wheel.torque).toBe(0);
      expect(wheel.body.getType()).toBe("dynamic");
      expect(sim.doodle.wheelDamage).toContainEqual({ stroke: wheel.part.stroke, state: "detached" });
    }
    const retry = new Sim(TEST_TRACK, sim.doodle);
    for (const wheel of broken) expect(retry.parts.some(p => p.part.stroke === wheel.part.stroke)).toBe(false);
    expect(retry.parts.filter(p => p.part.kind === "wheel")).toHaveLength(2 - broken.length);
  });
  it("persists each car's axle damage and charges separately from body repairs", () => {
    const storage = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => storage.get(k) ?? null, setItem: (k: string, v: string) => storage.set(k, v) });
    const data = loadWorkshop();
    data.inventions = [{ id: "broken", name: "Prima", strokes: STARTERS[0].strokes, history: {}, wheelDamage: [{ stroke: 1, state: "detached" }, { stroke: 2, state: "loose" }] },
      { id: "intact", name: "A doua", strokes: STARTERS[0].strokes, history: {} }];
    expect(saveWorkshop(data)).toBe(true);
    const restored = loadWorkshop(), car = restored.inventions[0];
    expect(car.wheelDamage).toEqual(data.inventions[0].wheelDamage);
    expect(restored.inventions[1].wheelDamage).toBeUndefined();
    expect(wheelRepairCost(car.wheelDamage)).toBe(35);
    expect(repairCar(restored, car, "wheels")).toBe(false);
    expect(car.wheelDamage).toHaveLength(2);
    restored.coins = 100;
    expect(repairCar(restored, car, "body")).toBe(false);
    expect(repairCar(restored, car, "wheels")).toBe(true);
    expect(restored.coins).toBe(65);
    expect(new Sim(TEST_TRACK, { ...buildDoodle(car.strokes), wheelDamage: car.wheelDamage }).parts.filter(p => p.joint)).toHaveLength(2);
    expect(repairCar(restored, car, "wheels")).toBe(false);
    saveWorkshop(restored);
    expect(loadWorkshop().inventions[0].wheelDamage).toEqual([]);
  });
  it("sanitizes invalid and duplicate damage entries without losing a detached state", () => {
    expect(cleanWheelDamage([null, { stroke: -1, state: "loose" }, { stroke: 1, state: "bad" }, { stroke: 1, state: "detached" }, { stroke: 1, state: "loose" }])).toEqual([{ stroke: 1, state: "detached" }]);
  });
});

function repeatedLandings(suspension: Suspension, count: number) {
  const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes), {setup: {gearing: "balanced", suspension}});
  sim.t = 1;
  const bodies = [...new Set(sim.parts.map(p=>p.body))];
  const starts = bodies.map(b=>({x:b.getPosition().x,y:b.getPosition().y}));
  for(let hit=0;hit<count;hit++) {
    bodies.forEach((body,i)=>{
      body.setPosition(Vec2(starts[i].x,starts[i].y-.15)); body.setAngle(0);
      body.setLinearVelocity(Vec2(0,7.5)); body.setAngularVelocity(0);
    });
    for(let i=0;i<90;i++) sim.step(0);
  }
  return sim;
}
it("repeated hard landings loosen standard axles while off-road suspension absorbs them",()=>{
  expect(repeatedLandings("road",1).doodle.wheelDamage).toEqual([]);
  expect(repeatedLandings("road",4).doodle.wheelDamage?.some(w=>w.state === "loose")).toBe(true);
  expect(repeatedLandings("trail",4).doodle.wheelDamage).toEqual([]);
  expect(repeatedLandings("cargo",4).doodle.wheelDamage?.some(w=>w.state === "detached")).toBe(false);
});
it("accounts for impact direction, load and wheel size without giving engine upgrades armour",()=>{
  expect(axleProtection("trail",1,0,.5)).toBeGreaterThan(axleProtection("road",1,0,.5));
  expect(axleProtection("trail",0,0,.5)).toBe(axleProtection("road",0,0,.5));
  expect(axleProtection("cargo",1,.5,.5)).toBeGreaterThan(axleProtection("cargo",1,0,.5));
  expect(axleProtection("road",1,.5,.5)).toBeLessThan(axleProtection("road",1,0,.5));
  expect(axleProtection("road",1,0,.3)).toBeLessThan(axleProtection("road",1,0,.6));
});

it("a fast frontal collision with a large rock can break a wheel even with off-road suspension",()=>{
  const flat = course("axle-rock-test","Rock","",TEST_TRACK.theme,[20,30],b=>b.flat(35));
  const rock = {...flat, props:[{type:"rock" as const,x:7,y:.35,r:.9}]};
  const sim = new Sim(rock,buildDoodle(STARTERS[0].strokes),{setup:{gearing:"sport",suspension:"trail",engine:"v6"}});
  for(let i=0;i<60;i++) sim.step(0);
  for(const body of new Set(sim.parts.map(p=>p.body))) body.setLinearVelocity(Vec2(14,0));
  for(let i=0;i<150;i++) sim.step(1);
  expect(sim.doodle.wheelDamage?.some(w=>w.state === "detached")).toBe(true);
  expect(sim.incidents.lostWheels).toBeGreaterThan(0);
});
