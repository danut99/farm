import { farmParcelShape } from "./farm-field-scene";
import { tractorScene, farmToolArt, rearHitch, implementPlacement } from "./tractor-art";
import { FarmWorldView } from "./farm-world-view";
import { farmApproachGround } from "../engine/farm-approach";
import { farmYard } from "./farm-yard";
import { drawFarmBarn } from "./farm-buildings";

/** The tractor collects the finished bales at the meadow, then returns to the barn. */
export function playHayTransport(root:HTMLElement, bales:number, back:()=>void, save:()=>boolean, practice=false, delivery=false) {
  let x=12,speed=0,loaded=false,finished=false,paused=false,stopped=false,saved=false,attempted=false,last=performance.now(),frame=0,wheelTravel=0;
  let inField=false,entered=false,lane=0,facing=1,unloaded=false,attached=true;
  const barnStop=116;
  const baleSpots=Array.from({length:Math.min(bales,6)},(_,i)=>({x:40+(i%2)*16,row:Math.floor(i/2),collected:false}));
  if(delivery)entered=true;
  const count=()=>baleSpots.filter(b=>b.collected).length;
  const nearby=()=>baleSpots.find(b=>inField&&b.row===lane&&!b.collected&&Math.abs(x-b.x)<1.1);
  const keys=new Set<string>(),pointers=new Map<number,number>(),abort=new AbortController();
  const source=document.createElement("template");source.innerHTML=tractorScene(null,"#e76645",true,false,"t18");const tractor=source.content.querySelector(".farm-tractor-vector")!.outerHTML;
  const mount=implementPlacement("t18","trailer",false);
  root.innerHTML=`<section class="farm-play farm-cycle-play hay-transport"><header><button class="hay-haul-back" type="button">← Comenzi</button><h2>Baloți pentru hambar</h2><button class="hay-haul-pause" type="button">Pauză</button></header><div class="farm-task"><div><b role="status"></b><span></span></div><strong class="hay-haul-count"></strong></div><div class="farm-play-scene"><svg class="hay-haul-svg" role="img" aria-label="Drumul dintre pajiște și hambar"><g class="hay-haul-sky"></g><g class="hay-haul-world"></g></svg><div class="farm-play-overlay" hidden><div><h3></h3><p></p><button class="hay-haul-done" type="button">Înapoi la comenzi</button></div></div></div><footer><div class="farm-drive-buttons"><button data-drive="-1" type="button">◀<small>Stânga</small></button><button data-drive="1" type="button">▶<small>Dreapta</small></button></div><button class="hay-haul-action pill" type="button">Încarcă · E</button><button class="hay-haul-brake pill" type="button">Frână · Space</button><b class="hay-haul-speed"></b></footer></section>`;
  const host=root.querySelector<HTMLElement>(".farm-play")!,scene=host.querySelector<HTMLElement>(".farm-play-scene")!,svg=host.querySelector("svg")!,world=host.querySelector(".hay-haul-world")!,overlay=host.querySelector<HTMLElement>(".farm-play-overlay")!;
  if(delivery)host.querySelector('h2')!.textContent='Baloți pentru ferma vecină';
  const canvas=document.createElement("canvas");canvas.className="farm-native-world";scene.classList.add("farm-native-scene");scene.prepend(canvas);const nativeView=new FarmWorldView(canvas,0);
  if(delivery){host.classList.add('hay-village-delivery');nativeView.view.course.landmarks=nativeView.view.course.landmarks?.filter(item=>item.type!=='workshop');}
  host.querySelector(".hay-haul-sky")!.innerHTML="";
  let width=1000,height=600,zoom=1;
  const fit=()=>{nativeView.resize();zoom=scene.clientWidth<720?.95:Math.min(1.55,scene.clientWidth/1000);width=scene.clientWidth/zoom;height=scene.clientHeight/zoom;svg.setAttribute("viewBox",`0 0 ${width} ${height}`);};
  const resize=new ResizeObserver(fit);resize.observe(scene);fit();
  const action=(kind:'context'|'unload'|'couple'='context')=>{
    if(paused||finished||Math.abs(speed)>.2)return;
    if(delivery&&!loaded&&kind==='context'&&Math.abs(x-12)<1.5){
      const bale=baleSpots.find(b=>!b.collected);
      if(bale)bale.collected=true;
      loaded=count()===baleSpots.length;
      return;
    }
    const atUnload=!inField&&loaded&&!unloaded&&Math.abs(x-barnStop)<1.5;
    const atReturn=unloaded&&Math.abs(x-6)<1;
    if(kind==='unload'&&!atUnload||kind==='couple'&&!atReturn||kind==='context'&&(atUnload||atReturn))return;
    if(!inField&&!entered&&x>=57){inField=true;entered=true;x=29;speed=0;return;}
    if(inField){const bale=nearby();if(bale){bale.collected=true;loaded=count()===baleSpots.length;return;}
      if(loaded&&(x<34||x>62)){inField=false;x=60;facing=1;speed=0;return;}
      return;
    }
    if(loaded&&!unloaded&&Math.abs(x-barnStop)<1.5){unloaded=true;return;}
    if(unloaded&&Math.abs(x-6)<1){attached=false;finished=true;}
  };
  const turn=()=>{
    if(paused||finished||!inField||Math.abs(speed)>.2||!(x<34||x>62)||loaded)return;
    const next=[0,1,2].find(r=>baleSpots.some(b=>b.row===r&&!b.collected));
    if(next!==undefined){lane=next;facing=x>62?-1:1;}
  };
  const turnButton=document.createElement("button");turnButton.type="button";turnButton.className="hay-haul-turn pill";turnButton.textContent="Întoarce · T";turnButton.onclick=turn;
  host.querySelector(".hay-haul-brake")!.before(turnButton);
  const hint=document.createElement("div");hint.className="farm-interaction";hint.hidden=true;hint.innerHTML='<kbd>E</kbd><span></span>';scene.append(hint);
  const pause=()=>{paused=!paused;keys.clear();pointers.clear();host.querySelector(".hay-haul-pause")!.textContent=paused?"Continuă":"Pauză";};
  host.querySelector<HTMLButtonElement>(".hay-haul-back")!.onclick=back;host.querySelector<HTMLButtonElement>(".hay-haul-pause")!.onclick=pause;host.querySelector<HTMLButtonElement>(".hay-haul-action")!.onclick=()=>action(unloaded&&Math.abs(x-6)<1?"couple":!inField&&loaded&&!unloaded&&Math.abs(x-barnStop)<1.5?"unload":"context");
  host.querySelector<HTMLButtonElement>(".hay-haul-done")!.onclick=()=>{if(!saved&&finished)saved=save();if(saved)back();};
  host.querySelectorAll<HTMLButtonElement>("[data-drive]").forEach(b=>{b.onpointerdown=e=>{if(paused)return;b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,Number(b.dataset.drive));e.preventDefault();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{pointers.delete(e.pointerId);};});
  const brake=host.querySelector<HTMLButtonElement>(".hay-haul-brake")!;brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);keys.add("Space");};brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=()=>keys.delete("Space");
  window.addEventListener("keydown",e=>{if(!host.isConnected||!["ArrowLeft","ArrowRight","KeyA","KeyD","KeyE","KeyQ","KeyI","KeyT","Space","Escape"].includes(e.code))return;e.preventDefault();if(e.code==="KeyE"){if(!e.repeat)action("context");}else if(e.code==="KeyQ"){if(!e.repeat)action("couple");}else if(e.code==="KeyI"){if(!e.repeat)action("unload");}else if(e.code==="KeyT"){if(!e.repeat)turn();}else if(e.code==="Escape"){if(!e.repeat)pause();}else keys.add(e.code);},{signal:abort.signal});window.addEventListener("keyup",e=>keys.delete(e.code),{signal:abort.signal});window.addEventListener("blur",()=>{if(!paused)pause();},{signal:abort.signal});
  const loop=(now:number)=>{if(stopped||!host.isConnected)return;const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    const direction=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0)+[...pointers.values()].reduce((a,b)=>a+b,0);
    const before=x;
    if(!paused&&!finished){const target=keys.has("Space")||delivery&&!loaded?0:Math.sign(direction)*(loaded?5:8);speed+=Math.max(-dt*6,Math.min(dt*4,target-speed));x=Math.max(5,Math.min(inField?67:loaded?122:60,x+speed*dt));}
    const ppm=32,scale=.448,ground=height*.84,camera=x*ppm+90-width/2;
    const laneGround=ground-lane*35;
    let angle=0,vehicleY=inField?laneGround:ground;
    if(!inField){
      // Solve the two wheel contacts, rather than placing the chassis on a terrain tangent.
      for(let n=0;n<10;n++){
        const rearX=x*ppm+(111*Math.cos(angle)+69*Math.sin(angle))*scale;
        const frontX=x*ppm+(317*Math.cos(angle)+45*Math.sin(angle))*scale;
        const rearSoil=ground+farmApproachGround(rearX/ppm,0)*ppm;
        const frontSoil=ground+farmApproachGround(frontX/ppm,0)*ppm;
        const rearLocal=(111*Math.sin(angle)-69*Math.cos(angle)+69)*scale;
        const frontLocal=(317*Math.sin(angle)-45*Math.cos(angle)+45)*scale;
        vehicleY=rearSoil-rearLocal;
        angle-=((vehicleY+frontLocal)-frontSoil)/(206*scale);
      }
    }
    const slope=Math.tan(angle),elevation=inField?0:vehicleY-ground,y=vehicleY;
    wheelTravel+=(x-before)*ppm*(inField?facing:1)/scale;
    nativeView.draw(inField,camera,width,zoom,inField?ground+12:ground,paused?0:dt,elevation,ground-115);
    if(delivery&&!inField){
      const v=nativeView.view,ctx=v.ctx;
      const ox=v.w/2-v.cam.x*v.ppm,oy=v.h*v.anchor-elevation*zoom;
      ctx.setTransform(v.dpr*v.ppm,0,0,v.dpr*v.ppm,v.dpr*ox,v.dpr*oy);
      ctx.save();ctx.translate(11.5,farmApproachGround(11.5,0)-.12);drawFarmBarn(ctx);ctx.restore();
    }
    world.setAttribute("transform",`translate(${-camera} ${-elevation})`);
    const cargo=Array.from({length:unloaded?0:count()},(_,i)=>{
      const rowSize=Math.min(3,count()-Math.floor(i/3)*3);
      const bx=-209-(rowSize-1)*30+(i%3)*60-8,by=-37-Math.floor(i/3)*47;
      return `<g transform="translate(${bx} ${by})"><path d="M0-22h15q23 1 23 22T15 22H0Z" fill="#b99b51" stroke="#725f38" stroke-width="2.5"/><circle r="23" fill="#dfc373" stroke="#725f38" stroke-width="3"/><path d="M-14 0q0-15 14-15T14 0 0 14q-10 0-10-10T0-4" fill="none" stroke="#9e8244" stroke-width="2.5"/></g>`;
    }).join("");
    const parcelTop=inField?ground-115:ground-75,parcelFront=ground-5,parcel=farmParcelShape((inField?32:64)*ppm,(inField?32:24)*ppm,parcelTop,parcelFront);
    const field=`<defs><pattern id="haul-baled-grass" width="38" height="22" patternUnits="userSpaceOnUse"><rect width="38" height="22" fill="#8bb56c"/><path d="M4 12h7m12-6h7" stroke="#c7c788" stroke-width="2"/></pattern></defs><path d="${parcel}" fill="url(#haul-baled-grass)" stroke="#5c9258" stroke-width="1"/>`;
    const piles=(delivery?[]:baleSpots.filter(b=>!b.collected)).map(b=>{
      const bx=(inField?b.x:64+(b.x-32)*.7)*ppm,by=ground-4-b.row*35;
      return `<g class="hay-pickup-bale" data-bale-x="${b.x}" transform="translate(${bx} ${by})"><ellipse cy="1" rx="21" ry="4" fill="#47603c" opacity=".25"/><path d="M0-30h9q17 2 17 15T9 0H0Z" fill="#b99b51" stroke="#725f38" stroke-width="1.6"/><circle cy="-15" r="16" fill="#dfc373" stroke="#725f38" stroke-width="2"/><path d="M-9-15q0-10 9-10t9 10-9 9q-6 0-6-6t6-5" fill="none" stroke="#9e8244" stroke-width="1.6"/>${Math.abs(x-b.x)<1.1?'<path d="M-8-43h17" stroke="#fff1b4" stroke-width="3"/>':''}</g>`;
    }).join("");
    const tilt=Math.atan(slope)*180/Math.PI;
    const barnX=(barnStop-4)*ppm,barnY=ground-105;
    const barn=`<path d="M${barnX-125} ${ground}Q${barnX-112} ${barnY-3} ${barnX-60} ${barnY-7}Q${barnX} ${barnY-19} ${barnX+65} ${barnY-7}Q${barnX+105} ${barnY+40} ${barnX+150} ${ground}" fill="#1fb673" stroke="none"/><path d="M${barnX} ${barnY}Q${barnX+65} ${ground-50} ${barnX+115} ${ground+farmApproachGround(barnStop,0)*ppm}" stroke="#c6ad77" stroke-width="12" fill="none"/><g transform="translate(${barnX} ${barnY}) scale(.75)" stroke="#294638" stroke-width="2.5"><path d="M-55 0v-72h110V0Z" fill="#cb7952"/><path d="M-65-72l65-38 65 38Z" fill="#8e5140"/><path d="M-24 0v-43h48V0Z" fill="#627d5a"/><path d="M-22-41L22-2M22-41L-22-2" stroke="#e9ddb6" stroke-width="2"/><text y="-54" text-anchor="middle" fill="#fff1ca" stroke="none" font-size="11">HAMBAR</text></g>`;
    const stacked=unloaded?Array.from({length:baleSpots.length},(_,i)=>{
      const bx=barnX-95+(i%3)*25,by=barnY+8-Math.floor(i/3)*23;
      return `<g transform="translate(${bx} ${by})"><path d="M0-11h8q11 1 11 11T8 11H0Z" fill="#b99b51" stroke="#725f38" stroke-width="1.2"/><circle r="12" fill="#dfc373" stroke="#725f38" stroke-width="1.4"/><path d="M-7 0q0-8 7-8T7 0 0 7q-5 0-5-4T0-3" fill="none" stroke="#9e8244" stroke-width="1.2"/></g>`;
    }).join(""):"";
    const rig=`<g transform="translate(${x*ppm} ${y}) rotate(${tilt}) scale(${inField?facing*scale:scale} ${scale}) translate(-439 -404)" stroke="#203b35" stroke-width="3" stroke-linejoin="round">${rearHitch("t18",attached?"trailer":null,439,mount.y,340)}<g class="haul-trailer" transform="translate(439 ${mount.y})">${attached?farmToolArt("trailer","t18")+cargo:""}</g>${tractor}</g>`;
    const roadClip=Array.from({length:221},(_,i)=>{const tx=140-i;return `L${tx*ppm} ${ground+farmApproachGround(tx,0)*ppm-3}`;}).join('');
    const clippedBarn=`<defs><clipPath id="haul-barn-land"><path d="M-1920 ${ground-1200}H4480${roadClip}Z"/></clipPath></defs><g clip-path="url(#haul-barn-land)">${barn}${stacked}</g>`;
    const stopX=inField?undefined:unloaded?6:loaded?barnStop:entered?undefined:60;
    const stopZone=stopX===undefined?"":(()=>{const mx=stopX*ppm,my=ground+farmApproachGround(stopX,0)*ppm+4;return `<g><defs><pattern id="hay-stop-gray" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#d0d5cd"/><rect width="5" height="12" fill="#78877e"/></pattern></defs><path d="M${mx-45} ${my-5}h90l12 12h-114Z" fill="url(#hay-stop-gray)" stroke="#52675d" stroke-width="2"/><text x="${mx}" y="${my+19}" text-anchor="middle" font-size="10" font-weight="900" fill="#294c3c">TRACTOR</text></g>`;})();
    const homeBales=delivery?baleSpots.filter(b=>!b.collected).map((_,i)=>`<g transform="translate(${12*ppm-130+i*27} ${ground-65})"><circle r="13" fill="#dfc373" stroke="#725f38" stroke-width="2"/><path d="M-7 0a7 7 0 1 1 7 7a4 4 0 1 1 4-4" fill="none" stroke="#9e8244" stroke-width="2"/></g>`).join(''):'';
    const farmAnimals=delivery?`<g transform="translate(${barnX+100} ${barnY-8})" stroke="#503e2b" stroke-width="4" stroke-linecap="round"><path d="M-35 15v-45M15 15v-45M65 15v-45M115 15v-45M-35-22h150M-35-3h150" fill="none"/><g transform="translate(35 -32)" stroke="#293b31" stroke-width="2"><path d="M-27-13q-4-16 14-17h29q15 0 15 15v14h-7v13h-7V0H-13v12h-7V0h-7Z" fill="#fff9e8"/><path d="M-19-29q15-4 16 11l-9 5-10-5ZM8-29q14-3 17 10l-8 5-9-5Z" fill="#4b574e"/><path d="M25-25l11-6 10 5 1 16-9 5-11-7Z" fill="#fff9e8"/><path d="M35-9h12v7H35Z" fill="#d99e91"/><circle cx="40" cy="-20" r="1.5" fill="#293b31"/></g></g>`:'';
    world.innerHTML=(inField?"":(delivery?'':farmYard(ground,"trailer"))+(delivery?clippedBarn.replace('HAMBAR','FERMĂ')+farmAnimals+homeBales:clippedBarn))+field+stopZone+piles+rig;
    world.querySelectorAll<SVGGElement>(".farm-wheel-spin").forEach(wheel=>{const radius=Number(wheel.parentElement?.getAttribute("data-radius"))||69;wheel.style.animation="none";wheel.setAttribute("transform",`rotate(${wheelTravel/radius*180/Math.PI})`);});
    // The drawbar pivots while the trailer axle follows its own patch of ground.
    const trailer=world.querySelector<SVGGElement>(".haul-trailer")!;
    let theta=Math.atan(slope);const pivotY=y+(mount.y-404)*scale*Math.cos(theta);
    for(let n=0;n<(inField?0:8);n++){
      const axleX=x*ppm-207*scale*Math.cos(theta),soil=ground+farmApproachGround(axleX/ppm,0)*ppm;
      const error=pivotY+(-207*Math.sin(theta)+20*Math.cos(theta)+40)*scale-soil;
      theta=Math.max(-.7,Math.min(.7,theta-error/((-207*Math.cos(theta)-20*Math.sin(theta))*scale)));
    }
    trailer.setAttribute("transform",`translate(439 ${mount.y}) rotate(${theta*180/Math.PI-tilt})`);

    const near=!!nearby(),atBarn=!inField&&loaded&&!unloaded&&Math.abs(x-barnStop)<1.5,atWorkshop=unloaded&&Math.abs(x-6)<1;
    const atEntrance=!inField&&!entered&&x>=57,atEdge=inField&&(x<34||x>62);
    host.querySelector(".farm-task b")!.textContent=inField?`Colectare pe rândul ${lane+1}/3`:loaded?"Înapoi la hambar":"Mergi până la parcelă";
    host.querySelector(".farm-task span")!.textContent=inField?"Oprește lângă fiecare balot și apasă E. La capătul rândului, T pentru întoarcere.":loaded?"Urmează drumul înapoi și descarcă la hambar.":"Oprește lângă parcelă și apasă E pentru a începe colectarea.";
    const button=host.querySelector<HTMLButtonElement>(".hay-haul-action")!;
    button.disabled=(!near&&!atBarn&&!atWorkshop&&!atEntrance&&!(atEdge&&loaded))||Math.abs(speed)>.2||paused||finished;
    button.textContent=atWorkshop?"Decuplează remorca · Q":unloaded?"Înapoi la atelier":atEntrance?"Începe colectarea · E":atBarn?"Descarcă · I":near?"Colectează balotul · E":atEdge?loaded?"Ieși din parcelă · E":"Întoarce pe următorul rând · E":inField?"Apropie-te de un balot":loaded?"Spre hambar":"Spre parcelă";
    turnButton.hidden=!inField;turnButton.disabled=paused||!atEdge||Math.abs(speed)>.2||loaded;
    const stoppedNear=Math.abs(speed)<=.2;
    hint.hidden=paused||finished||!(near||atEntrance||atBarn||atWorkshop||atEdge);
    hint.querySelector("kbd")!.textContent=atWorkshop?"Q":atBarn?"I":atEdge&&!loaded&&!near?"T":"E";
    hint.querySelector("span")!.textContent=atWorkshop?"Decuplează remorca":near?stoppedNear?"Apasă E pentru colectare":"Oprește pentru colectare":atEntrance?"Începe colectarea":atBarn?"Descarcă baloții":loaded?"Ieși din parcelă":"Întoarce pe următorul rând";
    hint.style.left=`${Math.max(95,Math.min(scene.clientWidth-95,width/2*zoom))}px`;
    hint.style.top=`${Math.max(65,((inField?laneGround:ground)-170)*zoom)}px`;
    if(unloaded){host.querySelector(".farm-task b")!.textContent="Baloții sunt la hambar · revino la atelier";host.querySelector(".farm-task span")!.textContent="Întoarce-te cu remorca goală și oprește la atelier pentru decuplare.";}
    host.querySelector(".hay-haul-count")!.textContent=`${count()}/${baleSpots.length} baloți`;
    host.querySelector(".hay-haul-speed")!.textContent=`${Math.round(Math.abs(speed)*3.6)} km/h`;

    overlay.hidden=!finished;if(finished){if(!attempted){attempted=true;saved=save();}overlay.querySelector("h3")!.textContent=saved?"Baloții au ajuns la hambar!":"Salvarea nu a reușit";overlay.querySelector("p")!.textContent=saved?practice?"Probă finalizată. Depozitul rămâne neschimbat.":`${bales} baloți depozitați la hambar.`:"Apasă Înapoi la comenzi pentru a reîncerca salvarea.";}
    if(delivery){
      host.querySelector('.farm-task b')!.textContent=!loaded?'Încarcă baloții la hambar':unloaded?'Livrare făcută · revino la atelier':'Du baloții la ferma vecină';
      host.querySelector('.farm-task span')!.textContent=!loaded?'Apasă E pentru fiecare balot, apoi pornește spre fermă.':unloaded?'Întoarce-te și decuplează remorca.':'Oprește la fermă și apasă I pentru descărcare.';
      if(!loaded){button.disabled=paused||finished;button.textContent='Încarcă balot · E';hint.hidden=paused||finished;hint.querySelector('kbd')!.textContent='E';hint.querySelector('span')!.textContent='Încarcă balotul din hambar';}
      else if(!unloaded&&!atBarn)button.textContent='Spre ferma vecină';
      if(finished&&saved){overlay.querySelector('h3')!.textContent='Baloții au ajuns la ferma vecină!';overlay.querySelector('p')!.textContent=practice?'Probă finalizată, fără consum de baloți sau recompensă.':'Ai livrat 3 baloți și ai primit 180 monede.';}
    }
    frame=requestAnimationFrame(loop);
  };frame=requestAnimationFrame(loop);return()=>{stopped=true;cancelAnimationFrame(frame);abort.abort();resize.disconnect();keys.clear();pointers.clear();};
}
