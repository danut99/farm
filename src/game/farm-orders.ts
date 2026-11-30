import { FARM_CONTRACTS, FARM_EQUIPMENT, farmOwned, farmReady, farmUnlocked, farmToolId } from "../engine/farm-contracts";
import type { WorkshopSave } from "./garage";
import { farmCycle, CROPS, type CropId } from "../engine/farm-cycle";
import type { FarmCycleJob } from "./farm-cycle-play";
import { farmVista } from "./farm-vista";
import { nextFarmActivity } from "../engine/farm-journey";
import { HAY_JOBS, hayReady, type HayJob } from "../engine/hay";

export function farmOrder(root:HTMLElement,data:WorkshopSave,start:(index:number,crop?:CropId)=>void,buy?:(id:string)=>boolean,startCycle?:(job:FarmCycleJob)=>void,startHay?:(job:HayJob)=>void){
 const suggested=nextFarmActivity(data);
 let active=typeof suggested.activity==="number"?suggested.activity:Math.max(0,FARM_CONTRACTS.findIndex(c=>!data.completed.includes(c.id)));
 let selectedCrop:CropId="wheat";
 let shopOpen=false;
 let refreshTimer:ReturnType<typeof setTimeout> | undefined;
 const render=()=>{
  clearTimeout(refreshTimer);
  const c=FARM_CONTRACTS[active],done=data.completed.includes(c.id),unlocked=farmUnlocked(data,active);
  root.querySelector(".jobs-heading span")!.textContent="COOPERATIVA MAREI";
  root.querySelector(".jobs-heading h2")!.textContent="Ferma și recolta ta";
  root.querySelector(".jobs-heading > b")!.textContent=`${data.coins} monede`;
  root.querySelector(".chapter-intro")?.remove();
  const list=root.querySelector(".jobs-list")!;list.replaceChildren();
  let hay=root.querySelector<HTMLElement>(".hay-orders");
  if(!hay){hay=document.createElement("details");hay.className="hay-orders";root.querySelector(".jobs-heading")!.after(hay);}
  const hayStage=data.hay?.stage??"grass", stageText=hayStage==="grass"?"Iarbă gata de cosit":hayStage==="cut"?"Iarbă cosită · urmează greblatul":hayStage==="raked"?"Fân în brazde · urmează balotatul":"Baloții sunt gata · poți începe din nou";
  hay.innerHTML=`<summary><b>🌿 Pajiștea de fân</b><span>${stageText}</span><small>Lucrări ▾</small></summary><div class="hay-order-content"><p>${stageText} · ${data.hay?.bales??0} baloți produși. Tractorul și utilajele sunt împrumutate.</p><div></div></div>`;
  for(const job of HAY_JOBS){const b=document.createElement("button");b.type="button";b.disabled=!hayReady(data,job.id)||!startHay;b.textContent=`${job.title} · ${job.reward} monede`;b.onclick=()=>startHay?.(job.id);hay.querySelector(".hay-order-content div")!.append(b);}
  const cycle=farmCycle(data);
  let shopButton=root.querySelector<HTMLButtonElement>(".farm-shop-open");
  if(!shopButton){ shopButton=document.createElement("button"); shopButton.type="button"; shopButton.className="farm-shop-open"; root.querySelector(".jobs-heading")!.append(shopButton); }
  shopButton.textContent="🌱 Magazin agricol"; shopButton.onclick=()=>{shopOpen=true;render();};
  root.querySelector(".farm-shop")?.remove();
  if(shopOpen){
    const shop=document.createElement("div"); shop.className="farm-shop"; shop.setAttribute("role","dialog"); shop.setAttribute("aria-label","Magazin agricol");
    shop.innerHTML='<div class="farm-shop-panel"><header><div><small>COOPERATIVA MAREI</small><h3>Magazin agricol</h3><p>Alege semințele pentru următoarea recoltă.</p></div><button type="button" class="farm-shop-close" aria-label="Închide">✕</button></header><div class="farm-shop-stock"></div><p class="farm-shop-message" role="status"></p></div>';
    root.append(shop); shop.querySelector<HTMLButtonElement>(".farm-shop-close")!.onclick=()=>{shopOpen=false;render();};
    for(const crop of CROPS){const card=document.createElement("article");card.className="farm-seed-card";card.innerHTML=`<span class="farm-seed-art" style="--seed-color:${crop.color}">${crop.id==="wheat"?"🌾":crop.id==="corn"?"🌽":"🌻"}</span><div><b>${crop.name}</b><small>În depozit: ${cycle.seeds[crop.id]} saci · Crește în ${crop.growthMs/60000} min</small></div><button type="button">${crop.price} monede · Cumpără</button>`;const button=card.querySelector<HTMLButtonElement>("button")!;button.disabled=!buy||data.coins<crop.price;button.onclick=()=>{if(buy?.(`seed:${crop.id}`))render();else shop.querySelector(".farm-shop-message")!.textContent="Cumpărarea nu a putut fi salvată.";};shop.querySelector(".farm-shop-stock")!.append(card);}
  }
  let summary=root.querySelector<HTMLElement>(".farm-cycle-summary");
  if(!summary){summary=document.createElement("details");summary.className="farm-cycle-summary";root.querySelector(".jobs-heading")!.after(summary);}
  const stage=(v:string)=>v==="ready"?"Grâu copt":v==="growing"?"Crește cât lucrezi":v==="ploughed"?"Urmează discul":v==="cultivated"?"Gata de semănat":"De pregătit";
  summary.innerHTML=`<summary><b>Recolta ta</b><span>Livada: ${stage(cycle.small)} · Depozit: ${cycle.grain} saci</span><small>Vezi activitățile ▾</small></summary><div class="farm-cycle-content"><p>Câmpul mare: ${stage(cycle.large)}. Lucrările de mai jos sunt plătite de cooperativă și pregătesc cultura ta.</p><div class="farm-cycle-buttons"></div></div>`;
  const next=nextFarmActivity(data);
  summary.querySelector("summary b")!.textContent="Următorul pas";
  summary.querySelector("summary span")!.textContent=next.title;
  summary.querySelector(".farm-cycle-content p")!.textContent=next.reason;
  (summary as HTMLDetailsElement).open=typeof next.activity!=="number";
  const growing=(['small','large'] as const).filter(plot=>cycle[plot]==="growing");
  if(growing.length) (summary as HTMLDetailsElement).open=true;
  if(growing.length){const p=document.createElement("p");p.className="farm-growing-status";p.textContent=growing.map(plot=>`${plot==="small"?"Livada":"Câmpul mare"}: ${CROPS.find(c=>c.id===cycle.crops[plot])!.name} · ${Math.max(1,Math.ceil((cycle.readyAt[plot]-Date.now())/60000))} min până la recoltă`).join(" · ");summary.querySelector(".farm-cycle-content")!.prepend(p);refreshTimer=setTimeout(()=>{if(root.isConnected && root.querySelector('.farm-cycle-summary')===summary)render();},10000);}
  for(const [job,label,enabled] of [["shuttle-small","Tractor + remorcă: recolta livezii",cycle.small==="ready"],["shuttle-large","Tractor + remorcă: recolta câmpului mare",cycle.large==="ready"],["small","Recoltează livada",cycle.small==="ready"],["large","Recoltează câmpul mare",cycle.large==="ready"]] as const){
   const b=document.createElement("button");b.className="pill small";b.type="button";b.textContent=label;b.disabled=!enabled||!startCycle;b.onclick=()=>startCycle?.(job);summary.querySelector(".farm-cycle-buttons")!.append(b);
  }
  FARM_CONTRACTS.forEach((job,i)=>{const b=document.createElement("button");b.type="button";b.className="job-ticket";b.setAttribute("aria-current",String(i===active));b.innerHTML=`<span class="job-client-initial">${i+1}</span><span class="job-ticket-text"><b>${job.title}</b><small>${job.model.toUpperCase()} · ${job.end-32} m de lucru</small></span><span class="job-ticket-status">${data.completed.includes(job.id)?"Încheiată":farmUnlocked(data,i)?"Disponibilă":"Blocată"}</span>`;b.onclick=()=>{active=i;render();};list.append(b);});
  const detail=root.querySelector<HTMLElement>(".job-detail")!;detail.className="job-detail job-game farm-job-detail";
  detail.innerHTML=`<header class="job-game-head"><div class="job-mission-number">${String(active+1).padStart(2,"0")}</div><div><span class="job-from">Mara · cooperativa livezii</span><h3>${c.title}</h3></div><span class="job-state">${done?"ÎNCHEIATĂ":unlocked?"DISPONIBILĂ":"BLOCATĂ"}</span></header><div class="job-preview farm-contract-preview"><svg viewBox="0 0 1000 430" aria-label="Parcela și împrejurimile fermei">${farmVista(active>=3?"large":"small")}</svg></div><div class="farm-contract-scroll"><p>${c.story}</p><div class="job-pay"><div><small>PRIMA REUȘITĂ</small><b>${c.first} monede</b></div><div><small>LA RELUARE</small><b>${c.replay} monede</b></div><div><small>LUCRU CURAT</small><b>+50</b></div></div><div class="farm-contract-equipment"></div><details class="farm-contract-help"><summary>Poveste, provocări și următoarea investiție</summary><p>${c.tool==="disc"?"Pietre printre brazde: ridică discul și îndepărtează obstacolul cu E.":c.tool==="seeder"?"Gestionează semințele și realimentează la sacii marcați.":"Alege viteza pe solul greu. Mersul prea rapid lasă porțiuni nelucrate."} Q schimbă treapta de lucru; tu decizi când încetinești.</p><p>Semințele și combustibilul sunt incluse. Repetă lucrările pentru bani; după semănat, o altă lucrare coace cultura ta. Combina este împrumutată gratuit.</p><p class="farm-savings-goal"></p></details><p class="farm-economy-status" role="status"></p></div><div class="farm-contract-launch"><button class="job-accept" type="button"></button></div>`;
  detail.querySelector(".farm-contract-preview svg")!.setAttribute("preserveAspectRatio","xMidYMid slice");
  const plot=active<3?"small":"large";
  if(cycle[plot]==="growing"||cycle[plot]==="ready"){
    const crop=CROPS.find(item=>item.id===cycle.crops[plot])!;
    const field=document.createElementNS("http://www.w3.org/2000/svg","svg");field.setAttribute("viewBox","0 0 1000 430");field.setAttribute("preserveAspectRatio","xMidYMid slice");field.classList.add("farm-crop-field");field.setAttribute("aria-hidden","true");
    const height=cycle[plot]==="ready"?1:.5;
    field.innerHTML=`<path d="M285 340 Q600 315 970 340 L1000 430 H200Z" fill="#94704b"/>`+Array.from({length:36},(_,i)=>{const x=300+(i%12)*56+(Math.floor(i/12)%2)*15,y=355+Math.floor(i/12)*25,h=(crop.id==="corn"?55:crop.id==="sunflower"?46:33)*height;return `<path d="M${x} ${y}v-${h}m0 ${h*.5}l-6 -7m6 2 7-8" fill="none" stroke="${crop.id==="wheat"?"#bb913b":"#5b8d42"}" stroke-width="3"/>${crop.id==="sunflower"?`<circle cx="${x}" cy="${y-h}" r="${6*height}" fill="#f6c843"/><circle cx="${x}" cy="${y-h}" r="${2.5*height}" fill="#69432d"/>`:crop.id==="corn"?`<ellipse cx="${x+2}" cy="${y-h*.55}" rx="3" ry="${6*height}" fill="#edc94e"/>`:""}`;}).join("");
    detail.querySelector(".farm-contract-preview")!.append(field);
    const badge=document.createElement("div");badge.className="farm-crop-preview";badge.style.setProperty("--crop-color",crop.color);
    badge.innerHTML=`<span>${crop.id==="wheat"?"🌾":crop.id==="corn"?"🌽":"🌻"} ${crop.name}</span><small>${cycle[plot]==="ready"?"Gata de recoltat":`Crește · ${Math.max(1,Math.ceil((cycle.readyAt[plot]-Date.now())/60000))} min`}</small>`;
    detail.querySelector(".farm-contract-preview")!.append(badge);
  }
  detail.querySelectorAll(".farm-contract-help p")[1]!.textContent="Cumpără semințe din magazin și alege cultura înainte de semănat. După semănat, cultura crește în timp; combina este împrumutată gratuit.";
  const activity=document.createElement("p");activity.className="farm-activity-objective";
  activity.textContent=`${active<3?3:5} brazde de ${c.end-32} m. Lucrează în ambele sensuri, ridică utilajul la capăt și întoarce cu T. La final, oprește și predă lucrarea cu E.`;
  detail.querySelector(".farm-contract-scroll > p")!.after(activity);
  const equipment=detail.querySelector(".farm-contract-equipment")!;
  const investment=FARM_EQUIPMENT.find(item=>!farmOwned(data,item.id));
  detail.querySelector(".farm-savings-goal")!.textContent=investment?`Următoarea investiție: ${investment.name}, ${investment.price} monede. Mai ai de strâns ${Math.max(0,investment.price-data.coins)}.`:"Ai toate echipamentele. Lucrările cooperativei rămân plătite.";
  for(const id of [c.model,farmToolId(active)]){const item=FARM_EQUIPMENT.find(i=>i.id===id)!;const b=document.createElement("button");b.className="pill small";b.type="button";b.textContent=farmOwned(data,id)?`✓ ${item.name}`:`Cumpără ${item.name} · ${item.price} monede`;b.disabled=farmOwned(data,id)||!unlocked||data.coins<item.price||!buy;b.onclick=()=>{if(buy?.(id))render();else detail.querySelector(".farm-economy-status")!.textContent="Cumpărarea nu a fost salvată.";};equipment.append(b);}
  const launch=detail.querySelector<HTMLButtonElement>(".job-accept")!;launch.disabled=!farmReady(data,active);launch.textContent=!unlocked?active===3&&data.completed.includes(FARM_CONTRACTS[2].id)?"Vinde prima recoltă pentru câmpul mare":"Încheie lucrarea anterioară":!farmReady(data,active)?"Cumpără echipamentele cerute":done?"Reia lucrarea plătită":"Începe lucrarea ▶";
  if(c.tool==="seeder"){
    const required=c.model==="t18"?1:2;
    const selector=document.createElement("label");selector.className="farm-seed-select";selector.innerHTML='<b>Ce semeni?</b><select aria-label="Alege semințele"></select><small></small>';
    const select=selector.querySelector<HTMLSelectElement>("select")!;
    for(const crop of CROPS){const option=document.createElement("option");option.value=crop.id;option.textContent=`${crop.name} · ${cycle.seeds[crop.id]} saci`;option.disabled=cycle.seeds[crop.id]<required;select.append(option);}
    if(cycle.seeds[selectedCrop]<required)selectedCrop=CROPS.find(crop=>cycle.seeds[crop.id]>=required)?.id??selectedCrop;
    select.value=selectedCrop; select.onchange=()=>{selectedCrop=select.value as CropId;render();};
    selector.querySelector("small")!.textContent=`Necesari: ${required} ${required===1?"sac":"saci"}. Semințele se consumă la încheierea lucrării.${cycle[plot]!=="cultivated"?" Lucrare repetată: cultura parcelei nu se schimbă până nu pregătești solul.":""}`;
    detail.querySelector(".farm-contract-launch")!.prepend(selector);
    if(cycle.seeds[selectedCrop]<required){launch.disabled=true;launch.textContent="Cumpără semințe din magazin";}
  }
  launch.onclick=()=>start(active,selectedCrop);
 };render();
}
