import { farmApproachGround, farmEntrance } from "./farm-approach";
/** The player drives the support tractor; the combine waits at the field edge. */
export class GrainShuttle {
 x=10;speed=0;attached=true;load=0;delivered=0;combineTank=3;auger=0;
 area:'road'|'field'='road';
 pipeOpen=false;
 facing:1|-1=1;
 phase:'couple'|'drive'|'loading'|'unloading'|'park'|'finished'='drive';
 constructor(readonly plot:'small'|'large'){}
 get total(){return this.plot==='small'?6:12;}
 get capacity(){return 3;}
 get entrance(){return farmEntrance(this.plot==='small'?0:3);}
 get combineX(){return this.plot==='small'?52:82;}
 get trailerX(){return this.x-3.5*this.facing;}
 // The combine stands on the upper lane; its extended outlet is above the trailer centre.
 get loadingX(){return this.combineX-3.55;}
 get aligned(){return this.area==='field'&&Math.abs(this.x-this.loadingX)<1.25;}
 get stopped(){return Math.abs(this.speed)<.15;}
 get depotX(){return 112;}
 get atDepot(){return this.area==='road'&&Math.abs(this.trailerX-this.depotX)<1;}
 get atWorkshop(){return this.area==='road'&&Math.abs(this.x-6)<1;}
 get canEnter(){return this.area==='road'&&this.phase==='drive'&&this.load<.001&&this.stopped&&Math.abs(this.x-this.entrance)<1.5;}
 get canExit(){return this.area==='field'&&this.phase==='drive'&&this.stopped&&(this.x<30||(this.load>0&&this.x>=this.combineX+6));}
 get canAct(){return this.stopped&&(this.phase==='couple'?Math.abs(this.x-6)<.55:this.phase==='park'?this.atWorkshop:this.phase==='drive'&&(this.canEnter||this.canExit||this.load>0&&this.atDepot||this.load<this.capacity-.001&&this.combineTank>.01&&this.aligned));}
 togglePipe(){if(this.area!=='field'||this.phase!=='drive'||Math.abs(this.x-this.loadingX)>8)return false;this.pipeOpen=!this.pipeOpen;return true;}
 turn(){if(this.area!=='road'||!this.stopped||this.phase==='loading'||this.phase==='unloading'||this.phase==='finished')return false;this.facing=this.facing===1?-1:1;return true;}
 action(){
  if(!this.canAct)return false;
  if(this.phase==='couple'){this.attached=true;this.phase='drive';}
  else if(this.phase==='park'){this.attached=false;this.phase='finished';}
  else if(this.canEnter){this.area='field';this.x=28;this.facing=1;}
  else if(this.canExit){const forward=this.x>=this.combineX+6;this.area='road';this.x=this.entrance+(forward?2:0);this.facing=1;this.pipeOpen=false;}
  else if(this.atDepot&&this.load>0)this.phase='unloading';
  else {this.pipeOpen=true;this.phase='loading';}
  return true;
 }
 ground(x:number){return this.area==='field'?0:farmApproachGround(x,this.plot==='small'?0:3);}
 step(dt:number,direction:number,brake=false){
  dt=Math.max(0,Math.min(.05,dt));
  if(this.phase==='finished'){this.speed=0;return;}
  this.auger=Math.max(0,Math.min(1,this.auger+(this.pipeOpen?1:-1)*dt*1.4));
  if(this.phase==='loading'){
   this.speed=0;
   if(this.auger===1){const amount=Math.min(dt,this.combineTank,this.capacity-this.load);this.combineTank-=amount;this.load+=amount;
    if(this.combineTank<.001||this.load>=this.capacity-.001){this.load=Math.min(this.capacity,this.load);this.phase='drive';}}
   return;
  }
  if(this.phase==='unloading'){
   this.speed=0;const amount=Math.min(dt*1.2,this.load);this.load-=amount;this.delivered+=amount;
   if(this.load<.001){this.load=0;this.delivered=Math.round(this.delivered);this.phase=this.delivered>=this.total?'park':'drive';}
   return;
  }
  const remaining=this.total-this.delivered-this.load;
  if(!this.aligned&&remaining>this.combineTank)this.combineTank=Math.min(3,remaining,this.combineTank+dt*.6);
  const target=brake?0:Math.sign(direction)*(this.load>0?6:8);
  this.speed+=Math.max(-dt*6,Math.min(dt*3,target-this.speed));
  this.x=Math.max(this.area==='field'?27:this.phase==='couple'?6:2,Math.min(this.area==='field'?this.combineX+8:this.load>0||this.delivered>0?122:this.entrance,this.x+this.speed*dt));
  if(this.area==='road'&&this.x===this.entrance)this.speed=0;
  if(this.area==='field'&&this.x===27)this.speed=0;
  if(this.phase==='couple'&&this.x===6)this.speed=0;
 }
}
