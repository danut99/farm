import { expect, it, vi, afterEach } from "vitest";
import { FarmMission } from "../src/engine/farm-mission";

it("turns the wide plough on the small plot", () => {
  const sim = new FarmMission(0, true, true, true, undefined, "t40", "t40");
  sim.attached = true;
  sim.fieldEntered = true;
  sim.raised = true;
  sim.facing = -1;
  expect(sim.needsPloughTurn).toBe(true);
  expect(sim.turnPlough()).toBe(true);
  expect(sim.needsPloughTurn).toBe(false);
  sim.raised = false;
  expect(sim.turnPlough()).toBe(false);
});
import { farmApproachGround, farmBridgeSpan } from "../src/engine/farm-approach";
import { fieldDepth } from "../src/game/farm-field-scene";
import { nextFarmActivity } from "../src/engine/farm-journey";
import { loadWorkshop } from "../src/game/garage";
afterEach(() => vi.unstubAllGlobals());

it("keeps coupling and the drive to the field before explicit entry into field work", () => {
  for (let index = 0; index < 6; index++) {
    const s = new FarmMission(index, false, true, true);
    expect(s.fieldEntered).toBe(false);
    expect(s.attached).toBe(false);
    expect(s.action()).toBe(false);
    expect(s.canTurn).toBe(true);
    expect(s.beginField()).toBe(false);
    s.x = s.plot.parkedPlough;
    s.speed = 0;
    expect(s.action()).toBe(true);
    expect(s.attached).toBe(true);
    expect(s.fieldEntered).toBe(false);
    expect(s.stage).toBe("drive");
    expect(s.gateOpen).toBe(true);
    s.x = 20;
    expect(s.canLower).toBe(false);
    expect(s.action()).toBe(false);
    for (let i = 0; i < 2400; i++) s.step(1 / 60, 1);
    expect(s.x).toBe(s.approachEntrance);
    expect(s.approachEntrance).toBe(index < 3 ? 60 : 78);
    expect(s.fieldEntered).toBe(false);
    expect(s.progress).toBe(0);
    expect(s.canBeginField).toBe(true);
    expect(s.beginField()).toBe(true);
    expect(s.fieldEntered).toBe(true);
    expect(s.attached).toBe(true);
    expect(s.gateOpen).toBe(true);
    expect(s.raised).toBe(true);
    expect(s.beginField()).toBe(false);
    expect(s.action()).toBe(true);
    expect(s.raised).toBe(false);
  }
});

it("stops at the parked implement until the player couples it", () => {
  for (const index of [0, 1]) {
    const s = new FarmMission(index, false, true, true);
    for (let i = 0; i < 300; i++) s.step(1 / 60, -1);
    expect(s.x).toBe(s.plot.parkedPlough);
    expect(s.speed).toBe(0);
    expect(s.attached).toBe(false);
    expect(s.canCouple).toBe(true);
    expect(s.action()).toBe(true);
    for (let i = 0; i < 90; i++) s.step(1 / 60, 1);
    expect(s.x).toBeGreaterThan(s.plot.parkedPlough + 1);
  }
});

it("uses continuous hills and lower pulling speed on uphill sections", () => {
  expect(farmApproachGround(10)).toBe(0);
  expect(farmApproachGround(17)).toBeLessThan(-1.4);
  expect(farmApproachGround(35)).toBeLessThan(-2.4);
  expect(farmApproachGround(60)).toBe(0);
  const road = new FarmMission(0, false, true, true);
  road.x = 6;
  road.action();
  let flat = 0,
    uphill = 0;
  let observed = false;
  for (let i = 0; i < 1800 && road.x < 38; i++) {
    road.step(1 / 60, 1);
    if (road.x > 9 && road.x < 11) flat = Math.max(flat, road.speed);
    if (road.x > 14 && road.x < 16) {
      uphill = road.speed;
      observed = true;
    }
  }
  expect(observed).toBe(true);
  expect(uphill).toBeLessThan(flat);
  expect(road.progress).toBe(0);
});

it("orders the field from foreground to background and keeps bridge driving level with its deck", () => {
  for (const rows of [3, 5]) {
    expect(fieldDepth(600, 0, rows)).toBeCloseTo(570);
    expect(fieldDepth(600, rows, rows)).toBeCloseTo(360);
    for (let row = 0; row < rows; row++)
      expect(fieldDepth(600, row + 0.32, rows)).toBeGreaterThan(fieldDepth(600, row + 1, rows));
    for (let row = 0; row < rows - 1; row++)
      expect(fieldDepth(600, row + 0.32, rows)).toBeGreaterThan(fieldDepth(600, row + 1.32, rows));
  }
  for (const index of [0, 3]) {
    const bridge = farmBridgeSpan(index);
    for (let i = 0; i <= 10; i++)
      expect(farmApproachGround(bridge.start + ((bridge.end - bridge.start) * i) / 10, index)).toBe(0);
  }
});

it("keeps separate work on every strip and requires a raised, stopped implement at the headland to turn", () => {
  const s = new FarmMission(0, true, true);
  s.x = 44;
  s.soil[0] = true;
  expect(s.turnToStrip(1)).toBe(true);
  expect(s.facing).toBe(-1);
  s.x = s.plot.end + 3;
  s.speed = 2;
  expect(s.turnToStrip(1)).toBe(true);
  expect(s.speed).toBe(0);
  s.raised = false;
  expect(s.turnToStrip(1)).toBe(false);
  s.raised = true;
  expect(s.turnToStrip(1)).toBe(true);
  expect(s.facing).toBe(-1);
  expect(s.soil[0]).toBe(false);
  expect(s.strips[0][0]).toBe(true);
  expect(s.progress).toBeCloseTo(1 / (s.plot.cells * 3));
  expect(s.turnToStrip(0)).toBe(true);
  expect(s.soil[0]).toBe(true);
});

it("plays all six multi-strip activities with manual turns, services, tool lifting and hand-in", () => {
  for (let index = 0; index < 6; index++) {
    const s = new FarmMission(index, true, true);
    s.workGear = true;
    const visited = new Set<number>(),
      directions = new Set<number>();
    let frames = 0;
    for (; frames < 60000 && s.stage !== "finished"; frames++) {
      visited.add(s.strip);
      directions.add(s.facing);
      if (s.returning) {
        const braking = s.x - s.returnDockX <= (s.speed * s.speed) / 16 + 0.15;
        s.step(1 / 60, braking ? 0 : -1, braking);
        if (s.canUncouple) s.action();
        continue;
      }
      if (s.progress === 1) {
        if (!s.raised) s.action();
        s.step(1 / 60, 0, true);
        if (s.canFinish) s.action();
        continue;
      }
      if (s.stripProgress === 1) {
        if (!s.raised) s.action();
        if (!s.atHeadland) {
          s.step(1 / 60, s.facing);
          continue;
        }
        s.step(1 / 60, 0, true);
        if (s.canTurn) s.turnToStrip(s.strips.findIndex((row) => row.includes(false)));
        continue;
      }
      const event = s.pendingEvent;
      if (event && Math.abs(s.stoneFrontX - event.x) < 0.3) {
        s.step(1 / 60, 0, true);
        if (Math.abs(s.speed) < 0.2) {
          if (!s.raised) s.action();
          s.frontLoaderDown = true;
          if (s.canService) s.action();
        }
        continue;
      }
      if (s.needsPloughTurn) s.turnPlough();
      if (s.raised && s.canLower) s.action();
      if (s.requiresPower && !s.powered) s.togglePower();
      s.step(1 / 60, s.facing);
    }
    expect(s.stage, `job ${index}, strip ${s.strip}, x ${s.x}, progress ${s.progress}`).toBe("finished");
    expect(visited.size).toBe(index < 3 ? 3 : 5);
    expect(directions.size).toBe(2);
    expect(s.progress).toBe(1);
    expect(s.qualityBonus).toBe(50);
    expect(frames / 60).toBeGreaterThan(index < 3 ? 30 : 80);
  }
});

it("requires the reversible plough to be turned before working the opposite direction", () => {
  const s = new FarmMission(3, true, true);
  s.x = s.plot.end;
  s.raised = true;
  expect(s.turnToStrip(1)).toBe(true);
  expect(s.needsPloughTurn).toBe(true);
  expect(s.toggleLift()).toBe(false);
  expect(s.working).toBe(false);
  expect(s.turnPlough()).toBe(true);
  expect(s.needsPloughTurn).toBe(false);
  expect(s.toggleLift()).toBe(true);
  expect(s.working).toBe(true);
  expect(s.turnPlough()).toBe(false);
});

it("keeps all field activities free of stone obstacles", () => {
  for (const index of [0, 1, 2, 3, 4, 5]) expect(new FarmMission(index, false, true).events).toEqual([]);
});

it("hands in each orchard activity and finishes only after returning and uncoupling its implement", () => {
  for (const index of [0, 1, 2]) {
    const s = new FarmMission(index, false, true, true);
    s.attached = true;
    s.fieldEntered = true;
    s.strips.forEach((row) => row.fill(true));
    s.speed = 0;
    s.raised = true;
    expect(s.canFinish).toBe(true);
    expect(s.action()).toBe(true);
    expect(s.returning).toBe(true);
    expect(s.fieldEntered).toBe(false);
    expect(s.facing).toBe(-1);
    expect(s.stage).not.toBe("finished");
    expect(s.qualityBonus).toBe(0);
    expect(s.canBeginField).toBe(false);
    expect(s.action()).toBe(false);
    expect(s.raised).toBe(true);
    s.step(0.05, -1);
    expect(s.x).toBeLessThan(s.approachEntrance);
    s.x = s.returnDockX;
    s.speed = -2;
    expect(s.canUncouple).toBe(false);
    s.speed = 0;
    expect(s.canUncouple).toBe(true);
    expect(s.action()).toBe(true);
    expect(s.attached).toBe(false);
    expect(s.stage).toBe("finished");
    expect(s.qualityBonus).toBe(50);
  }
  const disc = new FarmMission(1, false, true, true);
  expect(disc.plot.parkedPlough).toBe(10);
  expect(disc.attached).toBe(false);
  disc.x = 6;
  expect(disc.canCouple).toBe(false);
  disc.x = 10;
  expect(disc.action()).toBe(true);
  expect(disc.attached).toBe(true);
});

it("recommends the next actual activity from crop and delivery progress", () => {
  vi.stubGlobal("localStorage", { getItem: () => null });
  const s = loadWorkshop();
  expect(nextFarmActivity(s).activity).toBe(0);
  s.farmCycle = { ...farmCycle(s), small: "growing", readyAt: { small: Date.now() + 60000, large: 0 } };
  expect(nextFarmActivity(s).activity).toBe("small");
  s.farmCycle.small = "ready";
  expect(nextFarmActivity(s).activity).toBe("small");
  s.farmCycle.grain = 6;
  expect(nextFarmActivity(s).activity).not.toBe("delivery");
});
import { farmCycle } from "../src/engine/farm-cycle";

it("can lift, turn and lower inside an unfinished strip without losing work", () => {
  const s = new FarmMission(0, true, true);
  s.x = 45;
  s.soil[12] = true;
  s.raised = false;
  s.speed = 0;
  expect(s.canTurn).toBe(false);
  expect(s.action()).toBe(true);
  expect(s.raised).toBe(true);
  expect(s.turnToStrip(0)).toBe(true);
  expect(s.facing).toBe(-1);
  expect(s.soil[12]).toBe(true);
  expect(s.action()).toBe(true);
  expect(s.raised).toBe(false);
  s.x = s.plot.start - 8;
  expect(s.action()).toBe(true);
  expect(s.action()).toBe(true);
  expect(s.raised).toBe(false);
});

it("powered implements only work when lowered and switched on", () => {
  for (const job of ["harvest", "mower", "rake", "baler"] as const) {
    const s = new FarmMission(0, true, true, false, job);
    s.x = 40;
    s.raised = false;
    s.speed = 1;
    for (let i = 0; i < 30; i++) s.step(0.05, 1);
    expect(s.progress).toBe(0);
    expect(s.togglePower()).toBe(true);
    for (let i = 0; i < 30; i++) s.step(0.05, 1);
    expect(s.progress).toBeGreaterThan(0);
    const completed = s.progress;
    s.togglePower();
    for (let i = 0; i < 30; i++) s.step(0.05, 1);
    expect(s.progress).toBe(completed);
  }
});

it("a seeder needs power but a lowered plough does not", () => {
  const drill = new FarmMission(2, true, true);
  drill.x = 40;
  drill.toggleLift();
  for (let i = 0; i < 30; i++) drill.step(0.05, 1);
  expect(drill.progress).toBe(0);
  drill.togglePower();
  for (let i = 0; i < 30; i++) drill.step(0.05, 1);
  expect(drill.progress).toBeGreaterThan(0);
  const plough = new FarmMission(0, true, true);
  plough.x = 40;
  plough.toggleLift();
  expect(plough.togglePower()).toBe(false);
  for (let i = 0; i < 30; i++) plough.step(0.05, 1);
  expect(plough.progress).toBeGreaterThan(0);
});
