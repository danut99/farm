import { afterEach, describe, expect, it, vi } from "vitest";
import { Vec2 } from "planck";
import { emptyIncidents, raceScore } from "../src/engine/race-score";
import { Sim } from "../src/engine/sim";
import { buildDoodle } from "../src/engine/doodle";
import { STARTERS } from "../src/engine/starters";
import { TEST_TRACK } from "../src/engine/missions";
import { course } from "../src/engine/courses";
import { payout } from "../src/game/economy";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { incidentNotice } from "../src/game/incident-notice";

describe("incident scoring and feedback", () => {
  it("does not score rotating uneven wheels as repeated crashes on a flat road", () => {
    const strokes = structuredClone(STARTERS[0].strokes);
    for (const index of [1, 2]) {
      const pts = strokes[index].pts;
      const cx = pts.reduce((n, p) => n + p.x, 0) / pts.length;
      const cy = pts.reduce((n, p) => n + p.y, 0) / pts.length;
      strokes[index].force = "wheel";
      strokes[index].pts = pts.map((p, i) => {
        const wobble = 1 + 0.12 * Math.sin(i / (pts.length - 1) * Math.PI * 6);
        return { x: cx + (p.x - cx) * wobble, y: cy + (p.y - cy) * wobble };
      });
    }
    const flat = course("flat-impact-regression", "Flat", "", TEST_TRACK.theme, [20, 30], b => b.flat(120));
    const sim = new Sim(flat, buildDoodle(strokes));
    for (let i = 0; i < 600; i++) sim.step(1);
    expect(sim.distance()).toBeGreaterThan(30);
    expect(sim.incidents.impacts).toBe(0);
    expect(sim.incidents.lostWheels).toBe(0);
  });
  afterEach(() => vi.unstubAllGlobals());
  it("rewards clean driving at the same time and never produces negative scores", () => {
    const clean = raceScore(TEST_TRACK, 20, emptyIncidents());
    const rough = raceScore(TEST_TRACK, 20, { impacts: 1, dents: 1, looseWheels: 1, lostWheels: 1 });
    expect(clean.total - rough.total).toBe(400);
    expect(raceScore(TEST_TRACK, 20, { impacts: 100, dents: 100, looseWheels: 2, lostWheels: 2 }).total).toBe(0);
  });
  it("ignores parking contacts, counts real crashes and starts each attempt at zero", () => {
    const parked = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
    for (let i = 0; i < 180; i++) parked.step(0);
    expect(parked.incidents).toEqual(emptyIncidents());
    const crash = new Sim(TEST_TRACK, buildDoodle([STARTERS[0].strokes[0]]));
    crash.t = 0.6; crash.lead!.setPosition(Vec2(0, -4)); crash.lead!.setLinearVelocity(Vec2(0, 12));
    for (let i = 0; i < 90; i++) crash.step(0);
    expect(crash.incidents.impacts).toBeGreaterThan(0);
    expect(crash.incidents.impacts).toBeLessThan(5);
    expect(crash.incidents.dents).toBeGreaterThan(0);
    const retry = new Sim(TEST_TRACK, crash.doodle);
    expect(retry.incidents).toEqual(emptyIncidents());
  });
  it("groups real damage notices and does not replay old incidents", () => {
    const after = { impacts: 1, dents: 1, looseWheels: 1, lostWheels: 1 };
    const notice = incidentNotice(emptyIncidents(), after);
    expect(notice.priority).toBe(3);
    expect(notice.text).toContain("roată");
    expect(notice.text).toContain("caroseria");
    expect(incidentNotice(after, after).text).toBe("");
  });
  it("pays for a cleaner score without a better time and saves the high score", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v) });
    const data = loadWorkshop();
    payout(data, "road", 2, 20, undefined, 1000);
    expect(payout(data, "road", 2, 21, undefined, 1200).recordBonus).toBe(50);
    saveWorkshop(data);
    const restored = loadWorkshop();
    expect(restored.missionRecords?.road).toEqual({ time: 20, stars: 2, score: 1200 });
    expect(payout(restored, "road", 2, 21, undefined, 1200).recordBonus).toBe(0);
  });
});
