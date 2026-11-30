import type { Sim } from "../src/engine/sim";
/** Reference driver using only public task hints and physical bridge position. */
export function constructionInput(sim: Sim) {
  const x=sim.servicePosition, v=sim.lead!.getLinearVelocity().x;
  const stop=sim.course.serviceStops?.[sim.serviceIndex];
  let target=sim.course.finishX+6;
  if(stop) target=stop.x;
  for(const bridge of sim.course.liftBridges??[]) {
    const deck=sim.props.find(p=>p.kind==="liftBridge");
    if(x<bridge.x && sim.serviceIndex>bridge.unlockAfter && deck && deck.body.getPosition().y>bridge.y+.17)target=Math.min(target,bridge.x-5);
  }
  if(stop&&target===stop.x&&Math.abs(x-target)<Math.min(.5,stop.w/2)&&Math.abs(v)<.3)return 0;
  const desired=Math.max(-2.2,Math.min(2.8,(target-x)*1.1));
  return v>desired+.12?-1:v<desired-.12?1:0;
}
