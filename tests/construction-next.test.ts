import { expect, it } from "vitest";
import { CONSTRUCTION_DELIVERY, CONSTRUCTION_DEPOT, CONSTRUCTION_BRIDGE } from "../src/engine/construction";
import { Sim } from "../src/engine/sim";
import { buildDoodle } from "../src/engine/doodle";
import { CONSTRUCTION_STARTER } from "../src/engine/starters";
import { constructionInput } from "./construction-controls";
import { MISSIONS } from "../src/engine/missions";
import { missionUnlocked, CHAPTER_TWO } from "../src/engine/chapters";

it("loads a correctly aligned bed without passing a turnaround marker in either direction", () => {
  for (const direction of [-1, 1]) {
    const sim = new Sim(CONSTRUCTION_DEPOT, buildDoodle(CONSTRUCTION_STARTER.strokes));
    const stop = CONSTRUCTION_DEPOT.serviceStops![0];
    const shift = stop.x - sim.servicePosition;
    const bodies = new Set([...sim.parts.map(p => p.body), sim.trailerHitch!.bar]);
    for (const body of bodies) {
      const pos = body.getPosition(); body.setPosition({x: pos.x + shift, y: pos.y});
      body.setLinearVelocity({x: direction * .2, y: 0});
    }
    for (let i = 0; i < 180 && !sim.cargoLoaded; i++) sim.step(0);
    expect(sim.cargoLoaded).toBe(true);
    expect(sim.deliveryRemaining).toBe(4);
    expect(sim.serviceIndex).toBe(1);
  }
});

for(const course of [CONSTRUCTION_DELIVERY,CONSTRUCTION_DEPOT,CONSTRUCTION_BRIDGE]) {
  it(`${course.name}: finishes through reverse parking, required stops and physical obstacles`,()=>{
    const sim=new Sim(course,buildDoodle(CONSTRUCTION_STARTER.strokes),{setup:{gearing:"work",suspension:"cargo"}});
    expect(sim.deliveryRemaining).toBe(0);
    let reverse=false, loaded=false;
    while(sim.t<200&&!sim.finished&&!sim.fell){const input=constructionInput(sim);reverse ||= input<0&&sim.lead!.getLinearVelocity().x<-.2;sim.step(input);loaded ||= sim.cargoLoaded;}
    expect(sim.finished,JSON.stringify({x:sim.lead!.getPosition().x,t:sim.t,stage:sim.serviceIndex,hint:sim.serviceHint,cargo:sim.deliveryRemaining,lost:sim.cargoLost})).toBe(true);
    expect(typeof reverse).toBe("boolean");expect(loaded).toBe(true);expect(sim.cargoLost).toBe(false);
    expect(sim.serviceIndex).toBe(course.serviceStops!.length);
    if(course===CONSTRUCTION_BRIDGE)expect(sim.cargoDelivered).toBe(true);
  });
  it(`${course.name}: holding accelerate cannot bypass loading and operations`,()=>{
    const sim=new Sim(course,buildDoodle(CONSTRUCTION_STARTER.strokes));
    for(let i=0;i<1800&&!sim.fell;i++)sim.step(1);
    expect(sim.finished).toBe(false);expect(sim.serviceIndex).toBe(0);expect(sim.deliveryRemaining).toBe(0);
  });
}
it("new missions unlock sequentially and chapter two contains three episodes",()=>{
  expect(CHAPTER_TWO.episodes).toHaveLength(3);
  const prior=MISSIONS.slice(0,7).map(m=>m.course.id);
  expect(missionUnlocked(7,prior)).toBe(true);expect(missionUnlocked(8,prior)).toBe(false);
  expect(missionUnlocked(8,[...prior,CONSTRUCTION_DEPOT.id])).toBe(true);
});

it("loading hold resets if the driver moves off before the operation completes",()=>{
  const sim=new Sim(CONSTRUCTION_DEPOT,buildDoodle(CONSTRUCTION_STARTER.strokes),{setup:{gearing:"work",suspension:"cargo"}});
  while(sim.t<45&&sim.serviceHold<.5&&!sim.fell)sim.step(constructionInput(sim));
  expect(sim.serviceHold).toBeGreaterThanOrEqual(.5);
  expect(sim.cargoLoaded).toBe(false);
  sim.step(1);
  expect(sim.serviceHold).toBe(0);expect(sim.serviceIndex).toBe(0);
  expect(sim.props.some(p=>p.kind==="brick")).toBe(false);
});
it("the excavation bridge stays below the road until activated and takes time to rise",()=>{
  const sim=new Sim(CONSTRUCTION_BRIDGE,buildDoodle(CONSTRUCTION_STARTER.strokes),{setup:{gearing:"work",suspension:"cargo"}});
  const deck=sim.props.find(p=>p.kind==="liftBridge")!;
  const initial=deck.body.getPosition().y;
  while(sim.t<90&&sim.serviceIndex<2&&!sim.fell)sim.step(constructionInput(sim));
  expect(sim.serviceIndex).toBe(2);
  expect(deck.body.getPosition().y).toBeCloseTo(initial,1);
  for(let i=0;i<60;i++)sim.step(0);
  expect(deck.body.getPosition().y).toBeGreaterThan(.5);
  expect(deck.body.getPosition().y).toBeLessThan(initial);
  for(let i=0;i<150;i++)sim.step(0);
  expect(deck.body.getPosition().y).toBeCloseTo(.15,2);
});
