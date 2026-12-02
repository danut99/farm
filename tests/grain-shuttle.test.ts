import { it, expect } from "vitest";
import { GrainShuttle } from "../src/engine/grain-shuttle";
import { FarmMission } from "../src/engine/farm-mission";
const enter = (s: GrainShuttle, fromDepot = false) => {
  s.x = s.entrance + (fromDepot ? 0.1 : -0.1);
  s.speed = fromDepot ? -2 : 2;
  s.step(0.05, fromDepot ? -1 : 1);
  expect(s.area).toBe("field");
};
const exit = (s: GrainShuttle) => {
  s.x = s.combineX + 5.9;
  s.speed = 2;
  s.step(0.05, 1);
  expect(s.area).toBe("road");
};
it("finishes harvesting on the field for the tractor to collect", () => {
  const s = new FarmMission(0, false, true, false, "harvest");
  s.strips.forEach((row) => row.fill(true));
  s.x = 45;
  s.speed = 0;
  s.raised = true;
  expect(s.canFinish).toBe(true);
  expect(s.action()).toBe(true);
  expect(s.stage).toBe("finished");
  expect(s.fieldEntered).toBe(true);
  expect(s.x).toBe(45);
});
it("starts coupled and requires stopped alignment for gradual transfer", () => {
  const s = new GrainShuttle("small");
  expect(s.attached).toBe(true);
  expect(s.phase).toBe("drive");
  expect(s.action()).toBe(false);
  enter(s);
  s.x = s.loadingX;
  s.speed = 1;
  expect(s.canAct).toBe(false);
  s.speed = 0;
  expect(s.aligned).toBe(true);
  expect(s.action()).toBe(true);
  for (let i = 0; i < 100; i++) s.step(1 / 60, 1);
  expect(s.speed).toBe(0);
  expect(s.load).toBeGreaterThan(0);
  expect(s.load).toBeLessThan(3);
  expect(s.load + s.combineTank).toBeCloseTo(s.total);
});
it("finishes both transport contracts after multiple loads, depot trips and uncoupling", () => {
  for (const plot of ["small", "large"] as const) {
    const s = new GrainShuttle(plot);
    let trips = 0;
    for (let n = 0; n < 20000 && s.phase !== "park"; n++) {
      if (s.phase === "loading" || s.phase === "unloading") {
        s.step(0.05, 0, true);
        continue;
      }
      if (s.load >= s.capacity - 0.01) {
        if (s.area === "field") exit(s);
        s.x = s.depotX + 3.5;
        s.speed = 0;
        expect(s.action()).toBe(true);
        trips++;
      } else {
        if (s.area === "road") {
          if (s.delivered) {
            s.facing = -1;
            enter(s, true);
            s.turn();
          } else enter(s);
        }
        s.x = 30;
        for (let i = 0; i < 120; i++) s.step(0.05, 0, true);
        s.x = s.loadingX;
        s.speed = 0;
        expect(s.action()).toBe(true);
      }
    }
    expect(s.phase).toBe("park");
    expect(trips).toBe(s.total / 3);
    expect(s.delivered).toBe(s.total);
    expect(s.load).toBe(0);
    s.x = s.depotX + 3.5;
    s.speed = 0;
    expect(s.action()).toBe(false);
    expect(s.phase).toBe("park");
    s.x = 6;
    s.speed = 1;
    expect(s.action()).toBe(false);
    s.speed = 0;
    expect(s.action()).toBe(true);
    expect(s.attached).toBe(false);
    expect(s.phase).toBe("finished");
  }
});
it("leaves the field forward with a full trailer and can reach the barn", () => {
  for (const plot of ["small", "large"] as const) {
    const s = new GrainShuttle(plot);
    enter(s);
    s.x = s.loadingX;
    s.speed = 0;
    expect(s.action()).toBe(true);
    for (let i = 0; i < 200 && s.phase === "loading"; i++) s.step(0.05, 0, true);
    expect(s.load).toBeCloseTo(s.capacity, 2);
    for (let i = 0; i < 300 && s.area === "field"; i++) s.step(0.05, 1);
    expect(s.area).toBe("road");
    expect(s.speed).toBeGreaterThan(0);
    for (let i = 0; i < 1000 && s.trailerX < s.depotX - 0.5; i++) s.step(0.05, 1);
    expect(s.trailerX).toBeGreaterThanOrEqual(s.depotX - 0.5);
  }
});

it("allows loading within the marked trailer stopping area when stopped", () => {
  const s = new GrainShuttle("small");
  s.area = "field";
  s.x = s.loadingX + 1;
  s.speed = 0;
  expect(s.aligned).toBe(true);
  expect(s.canAct).toBe(true);
  expect(s.action()).toBe(true);
  expect(s.phase).toBe("loading");
});

it("turns on the road after unloading and faces forward on entering the field", () => {
  const s = new GrainShuttle("small");
  s.x = s.depotX + 3.5;
  s.delivered = 3;
  s.speed = 1;
  expect(s.turn()).toBe(true);
  expect(s.speed).toBe(0);
  expect(s.facing).toBe(-1);
  expect(s.trailerX).toBe(s.x + 3.5);
  for (let i = 0; i < 1000 && s.area === "road"; i++) s.step(0.05, -1);
  expect(s.area).toBe("field");
  expect(s.facing).toBe(-1);
  expect(s.speed).toBeLessThan(0);
  expect(s.turn()).toBe(true);
  expect(s.facing).toBe(1);
});

it("opens and closes the combine pipe independently before loading", () => {
  const s = new GrainShuttle("small");
  s.area = "field";
  s.x = s.loadingX;
  s.speed = 0;
  expect(s.togglePipe()).toBe(true);
  for (let i = 0; i < 25; i++) s.step(0.05, 0);
  expect(s.auger).toBe(1);
  expect(s.togglePipe()).toBe(true);
  for (let i = 0; i < 25; i++) s.step(0.05, 0);
  expect(s.auger).toBe(0);
});

it("fills the large trailer and deposits a complete load", () => {
  const s = new GrainShuttle("large", "t40", "t40");
  enter(s);
  s.x = s.loadingX;
  s.speed = 0;
  expect(s.action()).toBe(true);
  for (let i = 0; i < 300 && s.phase === "loading"; i++) s.step(0.05, 0, true);
  expect(s.load).toBeCloseTo(6, 2);
  expect(s.phase).toBe("drive");
  exit(s);
  s.x = s.depotX + s.trailerOffset;
  s.speed = 0;
  expect(s.atDepot).toBe(true);
  expect(s.action()).toBe(true);
  for (let i = 0; i < 200 && s.phase === "unloading"; i++) s.step(0.05, 0, true);
  expect(s.delivered).toBe(6);
  expect(s.load).toBe(0);
});

it("preserves the remaining harvest in the combine for both plots and trailer sizes", () => {
  for (const plot of ["small", "large"] as const)
    for (const trailer of ["t18", "t40"] as const) {
      const s = new GrainShuttle(plot, "t18", trailer);
      const expectedTotal = plot === "small" ? 6 : 12,
        capacity = trailer === "t18" ? 3 : 6;
      expect(s.combineTank).toBe(expectedTotal);
      enter(s);
      s.x = s.loadingX;
      s.speed = 0;
      expect(s.action()).toBe(true);
      for (let i = 0; i < 300 && s.phase === "loading"; i++) s.step(0.05, 0, true);
      expect(s.load).toBeCloseTo(capacity);
      expect(s.combineTank).toBeCloseTo(expectedTotal - capacity);
      expect(s.combineTank + s.load + s.delivered).toBeCloseTo(expectedTotal);
      exit(s);
      s.x = s.depotX + s.trailerOffset;
      s.speed = 0;
      expect(s.action()).toBe(true);
      for (let i = 0; i < 300 && s.phase === "unloading"; i++) s.step(0.05, 0, true);
      expect(s.combineTank).toBeCloseTo(expectedTotal - capacity);
      expect(s.delivered).toBe(capacity);
      for (let i = 0; i < 100; i++) s.step(0.05, 0, true);
      expect(s.combineTank + s.load + s.delivered).toBeCloseTo(expectedTotal);
    }
});
