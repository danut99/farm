import { villageDeliveries } from './village-deliveries';
import { missionRoute } from "./mission-route";
import { courseTunnels } from "../engine/courses";
import { styledDoodle } from "./cosmetics";
import { MISSIONS } from "../engine/missions";
import { CHAPTERS, chapterForMission, chapterProgress, missionUnlocked } from "../engine/chapters";
import type { WorkshopSave } from "./garage";
import { missionReadiness } from "../engine/mission-readiness";
import { farmMissionBoard } from "./farm-mission-board";
import type { FarmCycleJob } from "./farm-cycle-play";
import type { CropId } from "../engine/farm-cycle";
import type { HayJob } from "../engine/hay";

export function ordersPanel(root: HTMLElement, data: WorkshopSave, accept: (index: number) => void, initial = data.activeOrder, startFarm?: (index:number, crop?:CropId, practice?:boolean, tractor?:"t18"|"t40", size?:"t18"|"t40") => void, initialFarm = true, buyFarm?: (id:string)=>boolean, startCycle?:(job:FarmCycleJob,practice?:boolean,crop?:CropId,tractor?:"t18"|"t40",trailer?:"t18"|"t40")=>void, startHay?:(job:HayJob,practice?:boolean)=>void, haulHay?:(practice?:boolean)=>void, initialDelivery = false, sellBales?:(practice?:boolean)=>void) {
  let farmSelected = initialFarm && !initialDelivery;
  let deliverySelected = initialDelivery;
  let active = Math.max(0, Math.min(MISSIONS.length - 1, initial));
  root.innerHTML = '<section class="jobs-board"><header class="jobs-heading"><div><span>LUCRĂRI DIN CARTIER</span><h2>Panoul cu comenzi</h2></div><b></b></header><div class="jobs-layout"><nav class="jobs-list" aria-label="Alege o comandă"></nav><article class="job-detail"></article></div></section>';
  let chapter = chapterForMission(active);
  const chapterTabs = document.createElement("nav"); chapterTabs.className = "chapter-tabs"; chapterTabs.setAttribute("aria-label", "Capitole");
  root.querySelector(".jobs-heading")!.before(chapterTabs);
  const intro = document.createElement("p"); intro.className = "chapter-intro";
  root.querySelector(".jobs-heading")!.after(intro);
  const locked = (i: number) => !missionUnlocked(i, data.completed);
  const render = () => {
    root.querySelector<HTMLElement>(".jobs-board")!.dataset.region = deliverySelected ? "delivery" : farmSelected ? "farm" : "village";
    root.querySelectorAll('.farm-shop-open,.farm-storage-open,.farm-shop').forEach(el=>el.remove());
    if(!intro.isConnected)root.querySelector('.jobs-heading')!.after(intro);
    intro.hidden=farmSelected||deliverySelected;
    chapter = chapterForMission(active);
    chapterTabs.innerHTML = "";
    for (const item of CHAPTERS) {
      const b = document.createElement("button"); b.type = "button"; b.textContent = `Capitolul ${item.number}`;
      b.setAttribute("aria-pressed", String(!farmSelected && !deliverySelected && chapter === item));
      b.onclick = () => { farmSelected = false; deliverySelected = false; active = item.start; render(); };
      chapterTabs.append(b);
    }
    if(startCycle){
      const delivery=document.createElement('button');delivery.type='button';delivery.dataset.deliveryOrders='';delivery.textContent='Livr\u0103ri \u00een sat';delivery.setAttribute('aria-pressed',String(deliverySelected));
      delivery.onclick=()=>{farmSelected=false;deliverySelected=true;render();};chapterTabs.prepend(delivery);
    }
    if (startFarm) {
      const b=document.createElement("button");b.type="button";b.dataset.farmOrders="";b.textContent="Lucr\u0103ri la ferm\u0103";b.setAttribute("aria-pressed",String(farmSelected));
      b.onclick=()=>{farmSelected=true;deliverySelected=false;render();};chapterTabs.prepend(b);
      if(farmSelected){farmMissionBoard(root,data,startFarm,buyFarm,startCycle,startHay,haulHay);return;}
    }
    root.querySelector(".farm-cycle-summary")?.remove();
    root.querySelector(".hay-orders")?.remove();
    root.querySelector(".farm-shop-open")?.remove();
    root.querySelector(".farm-storage-open")?.remove();
    root.querySelector(".farm-shop")?.remove();
    if(deliverySelected&&startCycle){villageDeliveries(root,data,(practice,crop)=>startCycle('delivery',practice,crop),sellBales);return;}
    const count = chapterProgress(data.completed, chapter);
    root.querySelector(".jobs-heading span")!.textContent = `CAPITOLUL ${chapter.number} - ${chapter.episodes.length} ${chapter.episodes.length === 1 ? "MISIUNE DISPONIBILA" : "MISIUNI"}`;
    root.querySelector(".jobs-heading h2")!.textContent = chapter.title;
    root.querySelector(".jobs-heading > b")!.textContent = `${count}/${chapter.episodes.length} incheiate`;
    intro.textContent = count === chapter.episodes.length ? chapter.ending : chapter.intro;

    const list = root.querySelector(".jobs-list")!; list.innerHTML = "";
    MISSIONS.forEach((m, i) => {
      if (i < chapter.start || i >= chapter.start + chapter.episodes.length) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "job-ticket"; b.setAttribute("aria-current", String(i === active));
      b.innerHTML = '<span class="job-client-initial"></span><span class="job-ticket-text"><b></b><small></small></span><span class="job-ticket-status"></span>';
      b.querySelector(".job-client-initial")!.textContent = String(i - chapter.start + 1).padStart(2, "0");
      (b.querySelector(".job-client-initial") as HTMLElement).style.background = m.course.theme.sky;
      b.querySelector("b")!.textContent = m.course.name;
      b.querySelector("small")!.textContent = chapter.episodes[i - chapter.start].title;
      b.querySelector(".job-ticket-status")!.textContent = locked(i) ? "Blocată" : data.completed.includes(m.course.id) ? "Rezolvată" : "Disponibilă";
      b.onclick = () => { active = i; render(); }; list.append(b);
    });
    const m = MISSIONS[active], c = m.course;
    const complete = data.completed.includes(c.id), blocked = locked(active);
    const detail = root.querySelector<HTMLElement>(".job-detail")!;
    detail.className = "job-detail job-game";
    detail.innerHTML = '<header class="job-game-head"><div class="job-mission-number"></div><div><span class="job-from"></span><h3></h3></div><span class="job-state"></span></header><div class="job-preview"><div class="job-map-label">TRASEUL MISIUNII</div></div><div class="job-brief"><div class="job-fact-chips"></div><div class="job-goal"><span class="job-goal-icon" aria-hidden="true">↗</span><div><small>OBIECTIVUL TĂU</small><p class="job-request"></p></div></div><div class="job-reward-strip"><span class="job-coin" aria-hidden="true">$</span><div><small>RECOMPENSĂ</small><b></b></div><span class="job-bonus"></span></div><div class="job-launch"><div class="job-car-check"></div><button class="job-more" type="button">Poveste și sfaturi ↗</button><button class="job-accept" type="button"></button></div></div>';
    // Keep the primary action outside the scrollable briefing so it cannot be clipped.
    detail.append(detail.querySelector(".job-launch")!);
    detail.querySelector(".job-preview")!.append(missionRoute(c));
    detail.querySelector(".job-mission-number")!.textContent = String(active - chapter.start + 1).padStart(2, "0");
    detail.querySelector(".job-state")!.textContent = blocked ? "BLOCATĂ" : complete ? "✓ ÎNCHEIATĂ" : "DE EXPLORAT";
    detail.dataset.status = blocked ? "locked" : complete ? "complete" : "available";
    detail.querySelector(".job-from")!.textContent = m.client;
    detail.querySelector("h3")!.textContent = c.name;
    detail.querySelector(".job-request")!.textContent = m.objective;
    const tunnels = courseTunnels(c);
    const clearance = tunnels.length ? Math.min(...tunnels.map(t => t.clearance)) : Infinity;
    const facts = [`${Math.round(c.finishX)} m`, c.deadline ? `Maximum ${c.deadline} s` : "Fără grabă"];
    if (tunnels.length) facts.push(`${tunnels.length} ${tunnels.length === 1 ? "tunel" : "tunele"} · ${clearance.toFixed(2)} m`);
    if (c.trailerCargo) facts.push(`Bena sau remorca - ${c.trailerCargo} caramizi libere`);
    if (c.cargo) facts.push(`${c.cargo} lăzi`);
    if (c.cargoTiltLimit) facts.push("Încărcătură fragilă");
    if (c.jumps?.length) facts.push(`Pod rupt · ${c.jumps[0].w} m`);
    if(c.serviceStops?.length) facts.push(`${c.serviceStops.length} opriri obligatorii`);
    if(c.liftBridges?.length) facts.push("Pod de activat");
    if(c.loadingAtStop) facts.push("Incarcare prin marsarier");
    if (c.conveyors?.length) facts.push("Banda transportoare inversa");
    if (c.gates?.length) facts.push("Poarta automata cu semafor");
    if (c.theme.night) facts.push("Noapte");
    if (c.weather && c.weather.rain > 0.3) facts.push("Ploaie · drum ud");
    if (c.weather && Math.abs(c.weather.wind) > 0.3) facts.push("Rafale");
    const challenge = facts[2] ?? (c.props.some(p => p.type === "bridge") ? "Pod și denivelări" : "Drum cu obstacole");
    for (const [label, value] of [["DISTANȚĂ", facts[0]], ["TIMP", facts[1]], ["PE TRASEU", challenge]]) {
      const chip = document.createElement("span");
      const small = document.createElement("small"); small.textContent = label;
      const strong = document.createElement("b"); strong.textContent = value;
      chip.append(small, strong); detail.querySelector(".job-fact-chips")!.append(chip);
    }
    detail.querySelector(".job-reward-strip b")!.textContent = complete ? "40–60 monede" : "170–190 monede";
    detail.querySelector(".job-bonus")!.textContent = complete ? "+50 bonus de record" : "+20 reputație";
    const tip = detail.querySelector<HTMLElement>(".job-car-check")!;
    const selected = data.inventions.find(v => v.id === data.selected) ?? data.inventions[0];
    let check = selected ? `Mașina ta · ${selected.name}` : "Mașină de împrumut disponibilă gratuit";
    const issues = selected ? missionReadiness(c, styledDoodle(selected), selected.setup, data.engineLevel) : [];
    tip.classList.toggle("needs-redesign", issues.length > 0);
    if (issues.length) check += " · Necesită pregătire la Elevator";
    tip.textContent = check;
    detail.querySelector<HTMLButtonElement>(".job-more")!.onclick = () => {
      const dialog = document.createElement("dialog"); dialog.className = "job-help-dialog";
      dialog.innerHTML = '<h3></h3><p class="job-help-story"></p><b>Pe traseu</b><p class="job-help-facts"></p><b>Când reușești</b><p class="job-help-success"></p><b>Ce să pregătești</b><p class="job-help-prep"></p><p class="job-help-pay"></p><small>Testarea și redesenarea sunt gratuite. La eșec nu pierzi monede.</small><button class="pill" type="button">Am înțeles</button>';
      dialog.querySelector(".job-help-story")!.textContent = chapter.episodes[active - chapter.start].story;
      dialog.querySelector(".job-help-facts")!.textContent = facts.join(" · ");
      dialog.querySelector("h3")!.textContent = c.name;
      dialog.querySelector(".job-help-success")!.textContent = m.success;
      dialog.querySelector(".job-help-prep")!.textContent = m.preparation + (issues.length ? " " + issues.join(" ") : "");
      dialog.querySelector(".job-help-pay")!.textContent = "Prima reușită: 160 monede + 10 pentru fiecare stea și 20 reputație. Reluare: 30 monede + 10 pentru fiecare stea. Un record de timp, stele sau scor aduce încă 50 monede, o singură dată pe cursă. Scor: 1000 puncte pentru finalizare, până la 500 pentru timp; −40 pentru lovitură puternică, −60 pentru deformare, −100 pentru roată slăbită și −200 pentru roată desprinsă. Avariile de dinaintea cursei nu se penalizează din nou.";
      dialog.querySelector("button")!.onclick = () => dialog.close();
      dialog.addEventListener("close", () => dialog.remove()); root.append(dialog); dialog.showModal();
    };
    const button = detail.querySelector<HTMLButtonElement>(".job-accept")!;
    button.disabled = blocked;
    button.textContent = blocked ? (active === 6 ? "Încheie capitolul 1" : `Încheie mai întâi misiunea ${active - chapter.start}`) : complete ? "Reia misiunea →" : "Pregătește plecarea →";
    button.onclick = () => accept(active);
  };
  render();
}
