import { describe, expect, it, vi, afterEach } from "vitest";
import { MISSIONS } from "../src/engine/missions";
import { STARTERS } from "../src/engine/starters";
import { buildDoodle } from "../src/engine/doodle";
import { missionReadiness } from "../src/engine/mission-readiness";
import { type Setup } from "../src/engine/setup";
import { Sim } from "../src/engine/sim";
import { loadWorkshop } from "../src/game/garage";
import { payout, buySuspension, purchaseEngine } from "../src/game/economy";
import { chapterInput } from "./chapter-controls";

describe("chapter weather and equipment", () => {
  it("off-road suspension survives linked hills while careful driving reduces damage", () => {
    const sim = new Sim(MISSIONS[5].course, buggy(), { setup: { engine: "v6", gearing: "sport", suspension: "trail" } });
    while (sim.t < 60 && !sim.finished && !sim.fell) {
      const x = sim.lead!.getPosition().x, speed = sim.lead!.getLinearVelocity().x;
      sim.step(x > 148 && x < 179 ? 1 : chapterInput(5, x, speed));
    }
    const careful = new Sim(MISSIONS[5].course, buggy(), {setup: {engine: "v6", gearing: "sport", suspension: "trail"}});
    while(careful.t < 60 && !careful.finished && !careful.fell) careful.step(chapterInput(5,careful.lead!.getPosition().x,careful.lead!.getLinearVelocity().x));
    expect(sim.finished).toBe(true);
    expect(careful.finished).toBe(true);
    expect(sim.incidents.impacts + sim.incidents.dents).toBeGreaterThan(careful.incidents.impacts + careful.incidents.dents);
    expect(sim.doodle.wheelDamage?.some(w=>w.state === "detached")).toBe(false);
  });
  it("fails a slow creek jump while controlled landings do not add incidents", () => {
    const course = MISSIONS[2].course;
    const run = (mode: "slow" | "full" | "controlled") => {
      const sim = new Sim(course, buggy(), { setup: { gearing: "sport", suspension: "road" } });
      while (sim.t < 75 && !sim.finished && !sim.fell) {
        const x = sim.lead!.getPosition().x, v = sim.lead!.getLinearVelocity().x;
        const slow = mode === "slow" && x > 27 && x < 44;
        const landing = mode === "controlled" && x > 44 && x < 54;
        sim.step(slow ? (v > 4 ? -1 : v < 3 ? 1 : 0) : landing ? (v > 3 ? -1 : v < 2 ? 1 : 0) : 1);
      }
      return sim;
    };
    expect(run("slow").fell).toBe(true);
    const fast = run("full"), careful = run("controlled");
    expect(fast.finished).toBe(true);
    expect(careful.finished).toBe(true);
    expect(fast.incidents.impacts + fast.incidents.dents).toBeGreaterThanOrEqual(careful.incidents.impacts + careful.incidents.dents);
    for (const patch of course.mud ?? []) expect(course.props.some(p => p.type === "rock" && p.x >= patch.x && p.x <= patch.x + patch.w)).toBe(true);
  });
  it("continues from the previous destination and lengthens the later journeys", () => {
    const starts = ["workshop", "mill", "post", "garden", "mill", "garden"];
    MISSIONS.slice(0, 6).forEach((m, i) => expect(m.course.landmarks?.some(l => l.type === starts[i] && l.x < 0)).toBe(true));
    for (let i = 2; i < 6; i++) expect(MISSIONS[i].course.finishX).toBeGreaterThan(MISSIONS[i - 1].course.finishX);
    expect(MISSIONS[5].course.finishX).toBeGreaterThan(200);
    expect(MISSIONS[4].course.props.some(p => p.type === "log" && p.r >= 0.3)).toBe(true);
  });
  it("mud creates lower-grip contacts and physically slows a rolling car", () => {
    const course = MISSIONS[0].course;
    const wet = new Sim({ ...course, weather: undefined, mud: [{ x: -8, w: 20, grip: 0.25, drag: 1 }] }, buggy());
    const dry = new Sim({ ...course, weather: undefined, mud: [] }, buggy());
    for (let i = 0; i < 90; i++) { wet.step(1); dry.step(1); }
    expect(wet.distance()).toBeLessThan(dry.distance());
    let muddyContact = false;
    for (const p of wet.parts) {
      for (let edge = p.body.getContactList(); edge; edge = edge.next ?? null) {
        if (edge.contact.isTouching() && Math.abs(edge.contact.getFriction() - 0.25) < 0.001) muddyContact = true;
      }
    }
    expect(muddyContact).toBe(true);
  });
  afterEach(() => vi.unstubAllGlobals());
  const buggy = () => buildDoodle(STARTERS[0].strokes);
  it("requires appropriate equipment and accepts affordable alternatives to new engines", () => {
    expect(missionReadiness(MISSIONS[3].course, buggy())).toHaveLength(2);
    expect(missionReadiness(MISSIONS[3].course, buggy(), { gearing: "work", suspension: "cargo" })).toEqual([]);
    expect(missionReadiness(MISSIONS[3].course, buggy(), { gearing: "balanced", suspension: "cargo", engine: "v8" })).toEqual([]);
    expect(missionReadiness(MISSIONS[4].course, buggy())).toHaveLength(1);
    expect(missionReadiness(MISSIONS[4].course, buggy(), { gearing: "balanced", suspension: "trail" })).toEqual([]);
    expect(missionReadiness(MISSIONS[5].course, buggy())).toHaveLength(2);
    expect(missionReadiness(MISSIONS[5].course, buggy(), { gearing: "sport", suspension: "trail", engine: "v6" })).toEqual([]);
    expect(missionReadiness(MISSIONS[5].course, buggy(), { gearing: "balanced", suspension: "trail", engine: "v6" })).toHaveLength(1);
    expect(missionReadiness(MISSIONS[1].course, buildDoodle(STARTERS[2].strokes)).some(s => s.includes("tunel"))).toBe(true);
  });
  it("can fund required parts using minimum first-completion rewards", () => {
    vi.stubGlobal("localStorage", { getItem: () => null });
    const save = loadWorkshop();
    for (let i = 0; i < 3; i++) payout(save, MISSIONS[i].course.id, 1);
    expect(buySuspension(save, "cargo")).toBe(true);
    payout(save, MISSIONS[3].course.id, 1);
    expect(buySuspension(save, "trail")).toBe(true);
    payout(save, MISSIONS[4].course.id, 1);
    expect(purchaseEngine(save, "v6")).toBe(true);
    expect(save.coins).toBeGreaterThanOrEqual(0);
  });
  it("finishes the later maps with the required setups and meets the night deadline", () => {
    const setups: Setup[] = [{ gearing: "sport", suspension: "road" }, { gearing: "work", suspension: "cargo" }, { gearing: "balanced", suspension: "trail" }, { gearing: "sport", suspension: "trail", engine: "v6" }];
    for (let index = 2; index < 6; index++) {
      const course = MISSIONS[index].course, setup = setups[index - 2];
      expect(missionReadiness(course, buggy(), setup)).toEqual([]);
      const sim = new Sim(course, buggy(), { setup });
      while (sim.t < 70 && !sim.finished && !sim.fell) {
        const x = sim.lead!.getPosition().x, v = sim.lead!.getLinearVelocity().x;
        sim.step(chapterInput(index, x, v));
      }
      expect(sim.finished, course.name).toBe(true);
      if (course.deadline) expect(sim.finishT).toBeLessThanOrEqual(course.deadline);
      if (index >= 3) {
        const full = new Sim(course, buggy(), { setup });
        while (full.t < 70 && !full.finished && !full.fell) full.step(1);
        expect(full.finished, `${course.name}: holding acceleration should not finish`).toBe(false);
        if (index === 3) expect(full.cargoLost).toBe(true);
      }
    }
  });
  it("applies wind in the open and shelters vehicles in a tunnel", () => {
    const c = MISSIONS[1].course;
    const windy = new Sim({ ...c, weather: { rain: 0.5, wind: -1 } }, buggy());
    const calm = new Sim({ ...c, weather: undefined }, buggy());
    windy.step(0); calm.step(0);
    expect(windy.lead!.getLinearVelocity().x).toBeLessThan(calm.lead!.getLinearVelocity().x);
    const protectedWind = new Sim({ ...c, tunnel: { x: -8, w: 18, clearance: 6 }, tunnels: [], weather: { rain: 0.5, wind: -1 } }, buggy());
    const protectedCalm = new Sim({ ...c, tunnel: { x: -8, w: 18, clearance: 6 }, tunnels: [], weather: undefined }, buggy());
    protectedWind.step(0); protectedCalm.step(0);
    expect(protectedWind.lead!.getLinearVelocity().x).toBeCloseTo(protectedCalm.lead!.getLinearVelocity().x, 6);
    expect(MISSIONS[5].course.theme.night).toBe(true);
    expect(MISSIONS[4].course.friction).toBeLessThan(MISSIONS[0].course.friction);
  });
});

