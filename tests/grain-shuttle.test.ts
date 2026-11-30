import {it,expect} from 'vitest';
import {GrainShuttle} from '../src/engine/grain-shuttle';
import {FarmMission} from '../src/engine/farm-mission';
it('finishes harvesting on the field for the tractor to collect',()=>{
 const s=new FarmMission(0,false,true,false,'harvest');s.strips.forEach(row=>row.fill(true));s.x=45;s.speed=0;s.raised=true;
 expect(s.canFinish).toBe(true);expect(s.action()).toBe(true);expect(s.stage).toBe('finished');expect(s.fieldEntered).toBe(true);expect(s.x).toBe(45);
});
it('starts coupled and requires stopped alignment for gradual transfer',()=>{
 const s=new GrainShuttle('small');expect(s.attached).toBe(true);expect(s.phase).toBe('drive');expect(s.action()).toBe(false);
 s.x=s.entrance;s.speed=0;expect(s.action()).toBe(true);expect(s.area).toBe('field');s.x=s.loadingX;s.speed=1;expect(s.canAct).toBe(false);s.speed=0;expect(s.aligned).toBe(true);expect(s.action()).toBe(true);
 for(let i=0;i<100;i++)s.step(1/60,1);expect(s.speed).toBe(0);expect(s.load).toBeGreaterThan(0);expect(s.load).toBeLessThan(3);expect(s.load+s.combineTank).toBeCloseTo(3);
});
it('finishes both transport contracts after multiple loads, depot trips and uncoupling',()=>{
 for(const plot of ['small','large'] as const){
 const s=new GrainShuttle(plot);let trips=0;
 for(let n=0;n<20000&&s.phase!=='park';n++){
  if(s.phase==='loading'||s.phase==='unloading'){s.step(.05,0,true);continue;}
  if(s.load>=s.capacity-.01){if(s.area==='field'){s.x=28;s.speed=0;expect(s.action()).toBe(true);}s.x=s.depotX+3.5;s.speed=0;expect(s.action()).toBe(true);trips++;}
  else {if(s.area==='road'){s.x=s.entrance;s.speed=0;expect(s.action()).toBe(true);}s.x=30;for(let i=0;i<120;i++)s.step(.05,0,true);s.x=s.loadingX;s.speed=0;expect(s.action()).toBe(true);}
 }
 expect(s.phase).toBe('park');expect(trips).toBe(s.total/3);expect(s.delivered).toBe(s.total);expect(s.load).toBe(0);
 s.x=s.depotX+3.5;s.speed=0;expect(s.action()).toBe(false);expect(s.phase).toBe('park');
 s.x=6;s.speed=1;expect(s.action()).toBe(false);s.speed=0;expect(s.action()).toBe(true);expect(s.attached).toBe(false);expect(s.phase).toBe('finished');
 }
});
it('leaves the field forward with a full trailer and can reach the barn',()=>{
 for(const plot of ['small','large'] as const){
  const s=new GrainShuttle(plot);s.x=s.entrance;s.action();s.x=s.loadingX;s.speed=0;expect(s.action()).toBe(true);
  for(let i=0;i<200&&s.phase==='loading';i++)s.step(.05,0,true);
  expect(s.load).toBeCloseTo(s.capacity,2);
  for(let i=0;i<300&&s.x<s.combineX+6;i++)s.step(.05,1);
  for(let i=0;i<30&&!s.stopped;i++)s.step(.05,0,true);
  expect(s.canExit).toBe(true);expect(s.action()).toBe(true);expect(s.area).toBe('road');expect(s.canEnter).toBe(false);
  for(let i=0;i<1000&&s.trailerX<s.depotX-.5;i++)s.step(.05,1);
  expect(s.trailerX).toBeGreaterThanOrEqual(s.depotX-.5);
 }
});

it('allows loading within the marked trailer stopping area when stopped',()=>{
 const s=new GrainShuttle('small');s.area='field';s.x=s.loadingX+1;s.speed=0;
 expect(s.aligned).toBe(true);expect(s.canAct).toBe(true);expect(s.action()).toBe(true);expect(s.phase).toBe('loading');
});

it('turns on the road after unloading and faces forward on entering the field',()=>{
 const s=new GrainShuttle('small');s.x=s.depotX+3.5;s.delivered=3;s.speed=1;expect(s.turn()).toBe(false);
 s.speed=0;expect(s.turn()).toBe(true);expect(s.facing).toBe(-1);expect(s.trailerX).toBe(s.x+3.5);
 for(let i=0;i<500&&s.x>s.entrance+10.5;i++)s.step(.05,-1);
 for(let i=0;i<100&&!s.stopped;i++)s.step(.05,0,true);
 expect(s.canEnter).toBe(true);expect(s.action()).toBe(true);expect(s.facing).toBe(1);
});



it('opens and closes the combine pipe independently before loading',()=>{
 const s=new GrainShuttle('small');s.area='field';s.x=s.loadingX;s.speed=0;
 expect(s.togglePipe()).toBe(true);for(let i=0;i<25;i++)s.step(.05,0);expect(s.auger).toBe(1);
 expect(s.togglePipe()).toBe(true);for(let i=0;i<25;i++)s.step(.05,0);expect(s.auger).toBe(0);
});
