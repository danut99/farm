import { expect, it } from "vitest";
import { FarmMission } from "../src/engine/farm-mission";

it("orchard disc work passes the former stone without a service stop",()=>{
 const s=new FarmMission(1);s.attached=true;s.gateOpen=true;s.stage="work";s.raised=false;s.x=46+s.plot.contactOffset;s.speed=1;
 for(let i=0;i<180;i++)s.step(1/60,1);
 expect(s.events).toEqual([]);expect(s.contactX).toBeGreaterThan(48);expect(s.raised).toBe(false);
});
it("large disc work requires lifting and clearing the stone before continuing",()=>{
 const s=new FarmMission(4);s.attached=true;s.gateOpen=true;s.stage="work";s.raised=false;s.x=46+s.plot.contactOffset;s.speed=1;
 for(let i=0;i<180;i++)s.step(1/60,1);
 expect(s.contactX).toBeCloseTo(47);expect(s.eventsDone.size).toBe(0);expect(s.canService).toBe(false);
 expect(s.action()).toBe(true);expect(s.raised).toBe(true);expect(s.canService).toBe(true);
 s.action();expect(s.eventsDone.size).toBe(1);s.action();expect(s.raised).toBe(false);
 for(let i=0;i<180;i++)s.step(1/60,1);expect(s.contactX).toBeGreaterThan(48);
});
it("the seeder has supply stops and a quality goal that is optional",()=>{
 const s=new FarmMission(5);expect(s.events.map(e=>e.kind)).toEqual(["refill","refill"]);
 s.attached=true;s.gateOpen=true;s.stage="work";s.raised=false;s.x=40+s.plot.contactOffset;s.speed=2.25;s.togglePower();
 for(let i=0;i<30;i++)s.step(1/60,1);
 expect(s.mistakes.size).toBeGreaterThan(0);s.stage="finished";expect(s.qualityBonus).toBe(0);
 const clean=new FarmMission(5);clean.stage="finished";expect(clean.qualityBonus).toBe(50);
});
