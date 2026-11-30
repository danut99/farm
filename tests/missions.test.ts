import { describe, expect, it, vi, afterEach } from "vitest";
import { MISSIONS, TEST_TRACK } from "../src/engine/missions";
import { STARTERS } from "../src/engine/starters";
import { buildDoodle } from "../src/engine/doodle";
import { Sim } from "../src/engine/sim";
import { loadWorkshop, saveWorkshop, recordMission, type Invention } from "../src/game/garage";
import { payout, buyEngine, purchaseEngine, buySuspension, stage } from "../src/game/economy";
import { mechanics } from "../src/engine/setup";
import { FIRST_JOURNEY, ORIGINAL_FIRST_ROAD } from "../src/engine/first-journey";
import { SECOND_JOURNEY } from "../src/engine/second-journey";
import { courseTunnels, groundAt } from "../src/engine/courses";
import { chapterInput } from "./chapter-controls";

function run(index: number, starter = 0) {
  const setup = index === 5 ? { gearing: "sport" as const, suspension: "trail" as const, engine: "v6" as const } : index === 2 ? { gearing: "sport" as const, suspension: "road" as const } : index === 3 ? { gearing: "work" as const, suspension: "cargo" as const } : index === 4 ? { gearing: "balanced" as const, suspension: "trail" as const } : undefined;
  const sim = new Sim(MISSIONS[index].course, buildDoodle(STARTERS[starter].strokes), { setup });
  while (sim.t < 60 && !sim.finished && !sim.fell) {
    const x = sim.lead!.getPosition().x, speed = sim.lead!.getLinearVelocity().x;
    const target = starter === 1 ? 2.5 : 1;
    const input = index === 1 && x > 6 && x < 18 ? (speed > target + (starter === 1 ? 0.5 : 1) ? -1 : speed < target ? 1 : 0) : chapterInput(index, x, speed);
    sim.step(input);
  }
  return sim;
}

describe("workshop missions use real physics", () => {
  it("requires a controlled approach to the low tunnel instead of holding acceleration", () => {
    const fullThrottle = new Sim(SECOND_JOURNEY, buildDoodle(STARTERS[0].strokes));
    while (fullThrottle.t < 60 && !fullThrottle.finished && !fullThrottle.fell) fullThrottle.step(1);
    expect(fullThrottle.finished).toBe(false);
    expect(fullThrottle.distance()).toBeLessThan(20);
    expect(run(1).finished).toBe(true);
  });
  it("aligns both tunnel floors and ceilings with the actual second-mission road", () => {
    const sim = run(1, 0);
    for (const tunnel of courseTunnels(SECOND_JOURNEY)) {
      for (let x = tunnel.x; x <= tunnel.x + tunnel.w; x += 0.5) {
        expect(groundAt(SECOND_JOURNEY, x)).toBeCloseTo(tunnel.y ?? 0, 2);
      }
      expect(sim.finished).toBe(true);
    }
  });
  it("the new first journey has a safe start and all stock starters can reach the mill", () => {
    expect(FIRST_JOURNEY.finishX).toBeGreaterThan(100);
    expect(ORIGINAL_FIRST_ROAD.finishX).toBeLessThan(50);
    expect(FIRST_JOURNEY.id).not.toBe(ORIGINAL_FIRST_ROAD.id);
    expect(FIRST_JOURNEY.props.filter(p => p.type === "bridge")).toHaveLength(1);
    expect(FIRST_JOURNEY.props.filter(p => p.type === "rock").every(p => p.x > 50)).toBe(true);
    for (let i = 0; i < STARTERS.length; i++) expect(run(0, i).finished, STARTERS[i].name).toBe(true);
  });
  it("a compact buggy can finish all three orders", () => {
    for (let i = 0; i < 3; i++) expect(run(i).finished, MISSIONS[i].course.name).toBe(true);
  });
  it("the tunnel physically stops a tall tractor while allowing a compact build", () => {
    expect(SECOND_JOURNEY.finishX).toBeGreaterThan(120);
    expect(SECOND_JOURNEY.tunnels?.length).toBe(1);
    expect(SECOND_JOURNEY.tunnels?.[0].clearance).not.toBe(SECOND_JOURNEY.tunnel?.clearance);
    expect(SECOND_JOURNEY.props.some(p => p.type === "seesaw")).toBe(true);
    expect(SECOND_JOURNEY.props.some(p => p.type === "crate")).toBe(false);
    const rubble = SECOND_JOURNEY.props.filter(p => p.type === "rock" && p.r >= 0.34);
    expect(rubble.length).toBeGreaterThanOrEqual(3);
    for (const rock of rubble) {
      if (rock.type !== "rock") continue;
      expect(courseTunnels(SECOND_JOURNEY).some(t => rock.x + rock.r > t.x && rock.x - rock.r < t.x + t.w)).toBe(false);
    }
    const tall = run(1, 2);
    expect(tall.finished).toBe(false);
    expect(tall.distance()).toBeLessThan(30);
    expect(run(1, 0).finished).toBe(true);
    expect(run(1, 1).finished).toBe(true);
  });
  it("the practice lane can be driven independently of mission progress", () => {
    const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
    while (sim.t < 30 && !sim.finished && !sim.fell) sim.step(1);
    expect(sim.finished).toBe(true);
    expect(MISSIONS.some(m => m.course.id === TEST_TRACK.id)).toBe(false);
  });
  it("the later orders are achievable with the required equipment, including the express deadline", () => {
    for (let i = 3; i < 6; i++) {
      const sim = run(i);
      expect(sim.finished, MISSIONS[i].course.name).toBe(true);
      if (sim.course.deadline) expect(sim.finishT).toBeLessThanOrEqual(sim.course.deadline);
      if (sim.course.cargo) expect(sim.props.filter(p => p.kind === "crate")).toHaveLength(sim.course.cargo);
    }
  });
});

describe("garage persistence", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("keeps drawings, names and the best time for each achievement after reload", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => values.get(k), setItem: (k: string, v: string) => values.set(k, v) });
    const v: Invention = { id: "test", name: "Bananomobil", strokes: structuredClone(STARTERS[1].strokes), history: {} };
    recordMission(v, "bridge", "A trecut podul.", 15);
    recordMission(v, "bridge", "A trecut podul.", 18);
    expect(saveWorkshop({ ...loadWorkshop(), inventions: [v], selected: v.id, completed: ["bridge"], activeOrder: 2 })).toBe(true);
    const loaded = loadWorkshop();
    expect(loaded.inventions[0]).toEqual(v);
    expect(loaded.inventions[0].history.bridge.time).toBe(15);
    expect(loaded.activeOrder).toBe(2);
    expect(loaded.completed).toEqual(["bridge"]);
  });
  it("recovers from unreadable storage and reports a failed save", () => {
    vi.stubGlobal("localStorage", { getItem: () => "broken json", setItem: () => { throw new Error("quota"); } });
    const s = loadWorkshop();
    expect(s.inventions).toEqual([]);
    expect(saveWorkshop(s)).toBe(false);
  });
  it("awards the first-completion bonus once and spends only on affordable shared parts", () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    const s = loadWorkshop();
    const first = payout(s, "road", 3);
    const repeat = payout(s, "road", 3);
    expect(first).toEqual({ amount: 190, reputation: 20, first: true, recordBonus: 0 });
    expect(repeat).toEqual({ amount: 60, reputation: 0, first: false, recordBonus: 0 });
    expect(s.completed).toEqual(["road"]);
    expect(buyEngine(s)).toBe(true);
    expect(s.coins).toBe(150);
    expect(buyEngine(s)).toBe(false);
    expect(s.engineLevel).toBe(1);
    payout(s, "tunnel", 1);
    expect(buySuspension(s, "trail")).toBe(true);
    expect(buySuspension(s, "trail")).toBe(false);
    expect(s.coins).toBe(200);
    payout(s, "tunnel", 1); expect(stage(s)).toBe(2);
    payout(s, "bridge", 1); payout(s, "cargo", 1); expect(stage(s)).toBe(3);
  });
  it("gear choices have a tradeoff and the selected suspension reaches the real wheel joints", () => {
    const work = mechanics(0, { gearing: "work", suspension: "cargo" });
    const sport = mechanics(0, { gearing: "sport", suspension: "trail" });
    expect(work.torque).toBeGreaterThan(sport.torque);
    expect(work.speed).toBeLessThan(sport.speed);
    const sim = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes), { engineLevel: 1, setup: { gearing: "work", suspension: "cargo" } });
    const base = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
    const wheel = sim.parts.find(p => p.joint)!;
    expect(wheel.joint!.getSpringFrequencyHz()).toBe(8);
    expect(wheel.torque).toBeGreaterThan(base.parts.find(p => p.joint)!.torque);
    expect(wheel.speed).toBeLessThan(base.parts.find(p => p.joint)!.speed);
  });
  it("buys engine types once and applies their different torque/speed behavior", () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    const s = loadWorkshop(); s.coins = 400;
    expect(purchaseEngine(s, "v8")).toBe(true);
    expect(s.coins).toBe(80);
    expect(purchaseEngine(s, "v8")).toBe(false);
    expect(purchaseEngine(s, "v6")).toBe(false);
    const v8 = mechanics(0, { ...s.setup, engine: "v8" });
    const v6 = mechanics(0, { ...s.setup, engine: "v6" });
    expect(v8.torque).toBeGreaterThan(v6.torque);
    expect(v8.speed).toBeLessThan(v6.speed);
  });
});
