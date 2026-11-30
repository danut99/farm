import { cargoTrailer } from "../src/engine/trailer";
import { missionReadiness } from "../src/engine/mission-readiness";
import { expect, it, vi } from "vitest";
import { CONSTRUCTION_DELIVERY, gateClearance } from "../src/engine/construction";
import { CHAPTER_ONE, CHAPTER_TWO, chapterForMission, chapterProgress, missionUnlocked } from "../src/engine/chapters";
import { MISSIONS } from "../src/engine/missions";
import { Sim } from "../src/engine/sim";
import { STARTERS, CONSTRUCTION_STARTER } from "../src/engine/starters";
import { buildDoodle } from "../src/engine/doodle";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { TEST_TRACK } from "../src/engine/missions";
import { course } from "../src/engine/courses";

it("allows the tractor and empty trailer to drive faster than 14 km/h", () => {
  const flat = course("towing-speed", "Flat", "", TEST_TRACK.theme, [20,30], b => b.flat(200));
  const sim = new Sim(flat, buildDoodle(CONSTRUCTION_STARTER.strokes), {setup:{gearing:"work",suspension:"cargo"}});
  let top = 0;
  for(let i=0;i<900;i++) { sim.step(1); top=Math.max(top,sim.lead!.getLinearVelocity().x*3.6); }
  expect(top).toBeGreaterThan(20);
  expect(sim.trailerHitch).not.toBeNull();
});

it("keeps the empty trailer hitched on ordinary missions and the practice track", () => {
  for (const course of [MISSIONS[0].course, MISSIONS[2].course, TEST_TRACK]) {
    expect(course.trailerCargo).toBeUndefined();
    const sim = new Sim(course, buildDoodle(CONSTRUCTION_STARTER.strokes));
    const hitch = sim.trailerHitch;
    expect(hitch, course.name).not.toBeNull();
    expect(sim.lead).toBe(hitch!.a);
    for (let i = 0; i < 240; i++) {
      sim.step(i % 80 < 50 ? 1 : -1);
      const a = hitch!.a.getWorldPoint(hitch!.localA), b = hitch!.b.getWorldPoint(hitch!.localB);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(hitch!.length, 1);
    }
    expect(sim.parts.filter(p => p.body !== sim.lead && p.part.kind === "wheel" && p.part.group === cargoTrailer(sim.doodle, false)!.group).every(p => p.torque === 0)).toBe(true);
  }
});

it("opens chapter two only after all village missions and keeps its progress separate", () => {
  expect(chapterForMission(6)).toBe(CHAPTER_TWO);
  expect(missionUnlocked(6, [MISSIONS[5].course.id])).toBe(false);
  const completed = MISSIONS.slice(0, 6).map(m => m.course.id);
  expect(missionUnlocked(6, completed)).toBe(true);
  expect(chapterProgress(completed, CHAPTER_ONE)).toBe(6);
  expect(chapterProgress(completed, CHAPTER_TWO)).toBe(0);
  expect(chapterProgress([...completed, CONSTRUCTION_DELIVERY.id], CHAPTER_TWO)).toBe(1);
});
it("delivers loose bricks in a drawn trailer without nitro", () => {
  const sim = new Sim({...CONSTRUCTION_DELIVERY, loadingAtStop: false, serviceStops: undefined, gates: CONSTRUCTION_DELIVERY.gates?.map(g => ({...g, unlockAfter: undefined}))}, buildDoodle(CONSTRUCTION_STARTER.strokes), {setup: {gearing: "work", suspension: "cargo"}});
  while (sim.t < 90 && !sim.finished && !sim.fell) {
    const x = sim.lead!.getPosition().x, v = sim.lead!.getLinearVelocity().x;
    const gate = sim.props.find(p => p.kind === "gate")!;
    const clearance = -1 - gate.body.getPosition().y - 1.5;
    const waiting = x > 43 && x < 47 && clearance < 5;
    const target = waiting ? 0 : x > 32 ? 3 : 5;
    sim.step(v > target + .3 ? -1 : v < target - .3 ? 1 : 0);
  }
  expect(sim.finished, `x=${sim.lead!.getPosition().x}, t=${sim.t}, lost=${sim.cargoLost}`).toBe(true);
  expect(sim.cargoLost).toBe(false);
  expect(sim.nitroRemaining).toBe(0);
  expect(sim.props.filter(p => p.kind === "brick")).toHaveLength(4);
});
it("conveyor pushes actual ground contacts backwards and the gate physically moves", () => {
  const course = {...CONSTRUCTION_DELIVERY, trailerCargo: 0, cargo: 0, cargoTiltLimit: undefined, conveyors: [{x: -5, y: 0, w: 18, speed: -2.2}]};
  const belt = new Sim(course, buildDoodle(STARTERS[0].strokes));
  const dry = new Sim({...course, conveyors: []}, buildDoodle(STARTERS[0].strokes));
  const initialGateY = belt.props.find(p => p.kind === "gate")!.body.getPosition().y;
  for (let i = 0; i < 150; i++) { belt.step(0); dry.step(0); }
  expect(belt.lead!.getPosition().x).toBeLessThan(dry.lead!.getPosition().x - .2);
  for (let i = 0; i < 300; i++) belt.step(0);
  expect(belt.props.find(p => p.kind === "gate")!.body.getPosition().y).toBeGreaterThan(initialGateY + 3);
  expect(gateClearance(0)).toBeCloseTo(5.5);
  expect(gateClearance(8)).toBeCloseTo(.12);
});
it("restores the chapter two selection after reload", () => {
  let value: string | null = null;
  vi.stubGlobal("localStorage", {getItem: () => value, setItem: (_key: string, v: string) => {value = v;}});
  try { const s = loadWorkshop(); s.activeOrder = 6; saveWorkshop(s); expect(loadWorkshop().activeOrder).toBe(6); }
  finally { vi.unstubAllGlobals(); }
});

it("requires a drawn trailer and keeps bricks loose rather than welded to the vehicle", () => {
  expect(missionReadiness(CONSTRUCTION_DELIVERY, buildDoodle(STARTERS[0].strokes)).some(s => s.includes("remorca"))).toBe(true);
  const d = buildDoodle(CONSTRUCTION_STARTER.strokes);
  expect(cargoTrailer(d)).not.toBeNull();
  expect(missionReadiness(CONSTRUCTION_DELIVERY, d)).toEqual([]);
  const sim = new Sim({...CONSTRUCTION_DELIVERY, loadingAtStop: false, serviceStops: undefined}, d);
  const brick = sim.props.find(p => p.kind === "brick")!;
  expect(brick.body.getJointList()).toBeNull();
  expect(sim.trailerHitch).not.toBeNull();
  brick.body.setPosition({x: 15, y: .5});
  sim.step(0);
  expect(sim.cargoLost).toBe(true);
  expect(sim.fell).toBe(true);
  expect(sim.deliveryRemaining).toBe(3);
});

it("a rigid drawbar maintains separation under repeated hard braking", () => {
  const sim = new Sim({...CONSTRUCTION_DELIVERY, props: [], gates: [], conveyors: []}, buildDoodle(CONSTRUCTION_STARTER.strokes), {setup: {gearing: "work", suspension: "cargo"}});
  const hitch = sim.trailerHitch!;
  for (let i = 0; i < 480; i++) {
    sim.step(i % 120 < 70 ? 1 : -1);
    const a = hitch.a.getWorldPoint(hitch.localA), b = hitch.b.getWorldPoint(hitch.localB);
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(hitch.length, 1);
    expect(a.x - b.x).toBeGreaterThan(hitch.length * .65);
    expect(Math.abs(hitch.a.getAngle() - hitch.b.getAngle())).toBeLessThan(.37);
  }
});
it("large construction blocks are visible above the bed and can be thrown out by an impact", () => {
  const sim = new Sim({...CONSTRUCTION_DELIVERY, loadingAtStop: false, serviceStops: undefined}, buildDoodle(CONSTRUCTION_STARTER.strokes));
  const bricks = sim.props.filter(p => p.kind === "brick");
  expect(bricks.every(p => p.w >= .7 && p.h >= .5)).toBe(true);
  for (let i = 0; i < 60; i++) sim.step(0);
  const brick = bricks[3];
  brick.body.applyLinearImpulse({x: -brick.body.getMass()*8, y: -brick.body.getMass()*6}, brick.body.getWorldCenter(), true);
  for (let i = 0; i < 180 && !sim.cargoLost; i++) sim.step(0);
  expect(sim.cargoLost).toBe(true);
  expect(sim.deliveryRemaining).toBeLessThan(4);
});

it("recognizes a hand-drawn open U trailer with automatically detected wheels", () => {
  const strokes = structuredClone(CONSTRUCTION_STARTER.strokes);
  strokes[1] = {pts: [{x:-3,y:-1.65},{x:-3,y:-.72},{x:-.1,y:-.74},{x:-.1,y:-1.65}],color:3};
  delete strokes[4].force; delete strokes[5].force;
  const d = buildDoodle(strokes);
  expect(d.parts.filter(p=>p.kind === "wheel")).toHaveLength(4);
  const bed = cargoTrailer(d);
  expect(bed).not.toBeNull();
  expect(bed!.group).not.toBe(bed!.tractorGroup);
  const sim = new Sim({...CONSTRUCTION_DELIVERY, loadingAtStop: false, serviceStops: undefined}, d);
  expect(sim.fell).toBe(false);
  expect(sim.trailerHitch).not.toBeNull();
  for (let i=0;i<120;i++) sim.step(0);
  expect(sim.deliveryRemaining).toBe(4);
});
it("utility mode accepts an integrated cargo bed without adding a trailer hitch", () => {
  const strokes = structuredClone(CONSTRUCTION_STARTER.strokes);
  strokes.push({pts:[{x:-.14,y:-.74},{x:.45,y:-.74}],color:0});
  const d = buildDoodle(strokes);
  expect(d.groups).toBe(1);
  expect(cargoTrailer(d)).toBeNull();
  d.utility = true;
  const bed = cargoTrailer(d)!;
  expect(bed).not.toBeNull();
  expect(bed.group).toBe(bed.tractorGroup);
  expect(missionReadiness(CONSTRUCTION_DELIVERY,d,{gearing:"work",suspension:"cargo",utility:true})).toEqual([]);
  const sim = new Sim({...CONSTRUCTION_DELIVERY, loadingAtStop: false, serviceStops: undefined},d,{setup:{gearing:"work",suspension:"cargo",utility:true}});
  expect(sim.trailerHitch).toBeNull();
  for(let i=0;i<120;i++) sim.step(0);
  expect(sim.deliveryRemaining).toBe(4);
  expect(sim.cargoLost).toBe(false);
});
