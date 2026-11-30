import { HayMission, HAY_JOBS, type HayJob } from "../engine/hay";
import { tractorScene, farmToolArt, rearHitch, implementPlacement } from "./tractor-art";
import { farmVista } from "./farm-vista";

export function playHay(root:HTMLElement, job:HayJob, back:()=>void, save:(bales:number)=>boolean) {
  const sim=new HayMission(job), spec=HAY_JOBS.find(j=>j.id===job)!;
  const source=document.createElement("template");source.innerHTML=tractorScene(null,"#e76645",true,false,"t18");
  const tractor=source.content.querySelector(".farm-tractor-vector")!.outerHTML;
  const tool=farmToolArt(job,"t18");
  const abort=new AbortController(), keys=new Set<string>(), pointers=new Map<number,number>();
  let paused=false, stopped=false, saved=false, attempted=false, frame=0,last=performance.now();
  root.innerHTML=`<section class="farm-play hay-play"><header><button class="hay-back" type="button">← Comenzi</button><div><small>FERMA MAREI · PAJIȘTEA DE FÂN</small><h2>${spec.title}</h2></div><button class="hay-pause" type="button">Pauză</button></header><div class="farm-task"><div><b role="status"></b><span></span></div><div><strong class="hay-progress">0%</strong><progress max="1" value="0" aria-label="Progresul pajiștii"></progress></div></div><div class="hay-lanes" aria-label="Fâșiile pajiștii"></div><div class="farm-play-scene"><svg class="hay-scene" viewBox="0 0 1000 430" role="img" aria-label="Pajiștea de fân și tractorul"><g class="hay-world"></g></svg><div class="farm-interaction" hidden><kbd>E</kbd><span></span></div><div class="farm-play-overlay" hidden><div><small>PAJIȘTEA MAREI</small><h3>Lucrare încheiată!</h3><p class="hay-result"></p><button class="hay-done" type="button">Înapoi la comenzi</button></div></div></div><footer><div class="farm-drive-buttons"><button type="button" data-drive="-1">◀<small>Stânga</small></button><button type="button" data-drive="1">▶<small>Dreapta</small></button></div><button class="hay-action pill" type="button">Cuplare · E</button><button class="hay-turn pill" type="button">Întoarce · T</button><button class="hay-brake pill" type="button">Frână · Space</button><b class="hay-speed"></b></footer></section>`;
  const host=root.querySelector<HTMLElement>(".hay-play")!, world=host.querySelector<SVGGElement>(".hay-world")!, overlay=host.querySelector<HTMLElement>(".farm-play-overlay")!;
  host.querySelector<HTMLButtonElement>(".hay-done")!.textContent="Continuă misiunea";
  const act=()=>{if(!paused)sim.action();}, turn=()=>{if(!paused)sim.turn();};
  host.querySelector<HTMLButtonElement>(".hay-action")!.onclick=act;host.querySelector<HTMLButtonElement>(".hay-turn")!.onclick=turn;
  host.querySelector<HTMLButtonElement>(".hay-back")!.onclick=back;host.querySelector<HTMLButtonElement>(".hay-done")!.onclick=()=>{if(saved||!sim.finished)back();else if(save(sim.bales.length)){saved=true;back();}};
  const pause=()=>{paused=!paused;keys.clear();pointers.clear();host.querySelector(".hay-pause")!.textContent=paused?"Continuă":"Pauză";};host.querySelector<HTMLButtonElement>(".hay-pause")!.onclick=pause;
  host.querySelectorAll<HTMLButtonElement>("[data-drive]").forEach(b=>{b.onpointerdown=e=>{if(paused)return;b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,Number(b.dataset.drive));e.preventDefault();};b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{pointers.delete(e.pointerId);};});
  const brake=host.querySelector<HTMLButtonElement>(".hay-brake")!;brake.onpointerdown=e=>{brake.setPointerCapture(e.pointerId);keys.add("Space");};brake.onpointerup=brake.onpointercancel=brake.onlostpointercapture=()=>keys.delete("Space");
  window.addEventListener("keydown",e=>{if(!host.isConnected||!["ArrowLeft","ArrowRight","KeyA","KeyD","KeyE","KeyT","Space","Escape"].includes(e.code))return;e.preventDefault();if(e.repeat&&["KeyE","KeyT","Escape"].includes(e.code))return;if(e.code==="KeyE")act();else if(e.code==="KeyT")turn();else if(e.code==="Escape")pause();else keys.add(e.code);},{signal:abort.signal});
  window.addEventListener("keyup",e=>keys.delete(e.code),{signal:abort.signal});window.addEventListener("blur",()=>{keys.clear();pointers.clear();if(!paused)pause();},{signal:abort.signal});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&!paused)pause();},{signal:abort.signal});
  const rows=host.querySelector(".hay-lanes")!;
  for(let i=0;i<3;i++){const b=document.createElement("span");b.textContent=`Fâșia ${i+1}`;rows.append(b);}
  const loop=(now:number)=>{
    if(stopped||!host.isConnected)return;const dt=Math.min(.05,(now-last)/1000);last=now;
    const direction=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0)+[...pointers.values()].reduce((a,b)=>a+b,0);if(!paused)sim.step(dt,direction,keys.has("Space"));
    const base=170, width=660, cell=width/48, laneY=(i:number)=>255+i*44;
    let art=`${farmVista("small")}<rect x="150" y="235" width="700" height="158" rx="14" fill="#b7ce83" stroke="#547b4f" stroke-width="4"/>`;
    for(let lane=0;lane<3;lane++){
      const y=laneY(lane);art+=`<path d="M${base} ${y+10}H${base+width}" stroke="#91b66f" stroke-width="24"/>`;
      for(let i=0;i<48;i++){const x=base+i*cell,worked=sim.cells[lane][i];
        if(job==="mower"&&!worked) art+=`<path d="M${x+6} ${y+8}l-3-10m3 10 4-12" fill="none" stroke="#568c52" stroke-width="2"/>`;
        else if((job==="mower"&&worked)||(job==="rake"&&!worked))art+=`<path d="M${x+2} ${y+8}l8-3m-6 4 8-1" stroke="#e6d88b" stroke-width="2"/>`;
        else if((job==="rake"&&worked)||(job==="baler"&&!worked))art+=`<path d="M${x} ${y+8}q4-6 8-2t7 2" fill="none" stroke="#d2bb64" stroke-width="4"/>`;
        else art+=`<path d="M${x+2} ${y+9}h7" stroke="#b9bd7a" stroke-width="2"/>`;
      }
    }
    for(const bale of sim.bales){const x=base+(bale.cell+.5)*cell,y=laneY(bale.lane);art+=`<g transform="translate(${x} ${y})" stroke="#725f38" stroke-width="2"><circle r="9" fill="#e0bd68"/><path d="M-5 0q0-6 5-6t5 6-5 5q-4 0-4-4t4-3" fill="none" stroke="#a88a46"/></g>`;}
    const y=laneY(sim.lane)+10,x=base+sim.x*cell, placement=implementPlacement("t18",job,!sim.lowered);
    const hitch=sim.attached?rearHitch("t18",job,placement.x,placement.y,340):"";
    art+=`<g class="${Math.abs(sim.speed)>.1&&!paused?"farm-running":""}" transform="translate(${x} ${y}) scale(${sim.facing*.24} .24) translate(-550 -404)" stroke="#203b35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${hitch}${sim.attached?`<g transform="translate(${placement.x} ${placement.y})" class="farm-mounted-tool" data-working="${sim.lowered}" data-lifted="${!sim.lowered}" data-tool="${job}">${tool}</g>`:""}${tractor}</g>`;
    if(!sim.attached)art+=`<g transform="translate(${base-27} ${y-15}) scale(.16)" stroke="#203b35" stroke-width="4" stroke-linejoin="round">${tool}</g><text x="${base-55}" y="${y-45}" text-anchor="middle" fill="#264b35" font-size="13" font-weight="800">UTILAJ</text>`;
    world.innerHTML=art;
    host.querySelectorAll<HTMLElement>(".hay-lanes span").forEach((el,i)=>{el.className=i===sim.lane?"active":"";el.textContent=`Fâșia ${i+1} · ${Math.round(sim.cells[i].filter(Boolean).length/48*100)}%`;});
    const task=host.querySelector(".farm-task b")!,advice=host.querySelector(".farm-task span")!,action=host.querySelector<HTMLButtonElement>(".hay-action")!, turnButton=host.querySelector<HTMLButtonElement>(".hay-turn")!;
    task.textContent=!sim.attached?`Cuplează ${job==="mower"?"cositoarea":job==="rake"?"grebla":"balotiera"}`:sim.canFinish?"Ridică utilajul și încheie lucrarea":sim.progress===1?"Ridică utilajul și oprește":sim.canTurn?"Alege următoarea fâșie":sim.lowered?"Lucrează fâșia până la capăt":"Coboară utilajul unde dorești";
    advice.textContent=job==="baler"?`${sim.bales.length}/6 baloți · strânge toate brazdele`:`${spec.description} Ridică utilajul la capăt și întoarce.`;
    action.textContent=!sim.attached?"Cuplare · E":sim.canFinish?"Încheie · E":sim.lowered?"Ridică · E":"Coboară · E";turnButton.disabled=!sim.canTurn||paused;
    host.querySelector(".hay-progress")!.textContent=`${Math.round(sim.progress*100)}%`;host.querySelector<HTMLProgressElement>("progress")!.value=sim.progress;host.querySelector(".hay-speed")!.textContent=`${Math.round(Math.abs(sim.speed)*3.6)} km/h`;
    if(sim.finished&&!attempted){attempted=true;saved=save(sim.bales.length);}overlay.hidden=!sim.finished;if(sim.finished)host.querySelector(".hay-result")!.textContent=saved?`${job==="baler"?`${sim.bales.length} baloți au rămas pe pajiște. `:""}+${spec.reward} monede · următoarea lucrare te așteaptă la comenzi.`:"Salvarea nu a reușit. Apasă Înapoi la comenzi pentru a încerca din nou.";
    frame=requestAnimationFrame(loop);
  };
  frame=requestAnimationFrame(loop);return()=>{stopped=true;cancelAnimationFrame(frame);abort.abort();keys.clear();pointers.clear();};
}
