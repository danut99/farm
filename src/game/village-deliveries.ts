import { farmCycle, CROP_SALE_PRICE, CROPS, type CropId } from '../engine/farm-cycle';
import { WHEAT_COURSE } from '../engine/wheat-delivery';
import type { WorkshopSave } from './garage';
import { missionRoute } from './mission-route';
import { pickupArt, wheatSack } from './wheat-delivery-play';

export function villageDeliveries(root:HTMLElement,data:WorkshopSave,start:(practice?:boolean,crop?:CropId)=>void){
  const stock=farmCycle(data).stock;
  let crop:CropId=CROPS.find(c=>stock[c.id]>0)?.id??"wheat";
  const render=()=>{
  const wheat=stock[crop],cropName=CROPS.find(c=>c.id===crop)!.name;
  root.querySelector('.jobs-heading span')!.textContent='DIN FERMĂ ÎN SAT';
  root.querySelector('.jobs-heading h2')!.textContent='Livrări în sat';
  root.querySelector('.jobs-heading > b')!.textContent=`${data.coins} monede`;
  root.querySelector('.jobs-list')!.innerHTML='<button class="job-ticket" type="button" aria-current="true"><span class="job-client-initial">01</span><span class="job-ticket-text"><b>Recolta pentru moară</b><small>Hambar → moară · camionetă</small></span></button>';
  const detail=root.querySelector<HTMLElement>('.job-detail')!;
  detail.className='job-detail job-game farm-job-detail';
  detail.innerHTML=`<header class="job-game-head"><div class="job-mission-number">01</div><div><span class="job-from">PRIMA COMANDĂ A MORARULUI</span><h3>Recolta pentru moară</h3></div></header><div class="job-preview farm-contract-preview delivery-route-preview"></div><div class="farm-contract-scroll"><div class="farm-flow-steps"><span data-state="current">1 Încarcă la hambar</span><span>2 Traversează satul</span><span>3 Descarcă la moară</span></div><p>Mara îți împrumută camioneta pentru prima livrare în sat. Din hambar urmezi drumul dintre case, treci două intersecții cu semafor și urci Dealul Morii. La roșu, oprește la linia de stop și așteaptă verdele.</p><p><b>${wheat} saci de ${cropName.toLocaleLowerCase("ro")} în hambar</b> · până la 6 pe drum · ${CROP_SALE_PRICE[crop]} monede/sac livrat.</p><div class="delivery-truck-thumb"><svg viewBox="-140 -150 310 165" role="img" aria-label="Camioneta împrumutată">${pickupArt(0,[0,1,2].map(i=>wheatSack(-89+i*29,-61,0,crop)).join(''))}</svg><span>Camioneta Marei<br><small>Împrumutată · benă deschisă</small></span></div><button class="pill delivery-practice" type="button">Încearcă fără consum de recoltă</button><p class="farm-cycle-note">${wheat?'Plata se face la moară. Sacii livrați și cei pierduți se scad din cultura selectată.':'Adu recolta la hambar prin lucrările fermei sau încearcă gratuit traseul.'}</p></div><div class="farm-contract-launch"><button type="button" class="job-accept">Începe livrarea</button></div>`;
  detail.querySelector('.farm-flow-steps span:nth-child(2)')!.textContent='2 Protejează sacii';
  detail.querySelector('.farm-contract-scroll p')!.textContent='Mara îți împrumută camioneta pentru prima livrare în sat. Încarcă recolta din hambar și du-o morarului. Încetinește înainte de denivelări; poți recupera sacii căzuți oprind lângă ei și apăsând E.';
  detail.querySelector('.job-preview')!.append(missionRoute(WHEAT_COURSE));
  const label=document.createElement('label');label.className='delivery-crop-select';label.textContent='Ce duci la moar\u0103?';
  const select=document.createElement('select');select.setAttribute('aria-label','Cultura pentru livrare');
  for(const item of CROPS){const option=document.createElement('option');option.value=item.id;option.textContent=`${item.name} \u00b7 ${stock[item.id]} saci`;select.append(option);}
  select.value=crop;select.onchange=()=>{crop=select.value as CropId;render();};label.append(select);detail.querySelector('.farm-contract-scroll')!.prepend(label);
  const launch=detail.querySelector<HTMLButtonElement>('.job-accept')!;
  launch.disabled=wheat<1;launch.onclick=()=>start(false,crop);
  detail.querySelector<HTMLButtonElement>('.delivery-practice')!.onclick=()=>start(true,crop);
  };
  render();
}
