import { pickupWorkbench } from './pickup-workbench';
import { playWheatDelivery } from './wheat-delivery-play';
import { playGrainShuttle } from "./grain-shuttle-play";
import { ordersPanel } from "./orders";
import { customize } from "./customize";
import { farmWorkbench } from "./farm-workbench";
import { combineWorkbench } from "./combine-workbench";
import { playHayTransport } from "./hay-transport";
import { playBaleDelivery } from "./bale-delivery-play";
import { hayReady, type HayJob } from "../engine/hay";
import { playFarmMission } from "./farm-play";
import { type FarmCycleJob } from "./farm-cycle-play";
import { farmCycle, hasFarmSeeds, type CropId } from "../engine/farm-cycle";
import { FARM_CONTRACTS, FARM_EQUIPMENT, farmReady } from "../engine/farm-contracts";
import { developmentMissionAccess } from "../engine/chapters";
import type { Appearance } from "../engine/appearance";
import { repairCost, wheelRepairCost } from "../engine/damage";
import { partsTray } from "./parts-tray";
import { componentArt } from "./component-art";
import { farmHub, fleetPage } from "./farm-hub";
import { styledDoodle } from "./cosmetics";
import { paintDoodleOnPlatform } from "./art";
import { saveWorkshop, type Invention, type WorkshopSave } from "./garage";
import type { Engine, Setup, Suspension } from "../engine/setup";
import { mechanics } from "../engine/setup";

export class Workshop {
  private cleanupFarm: (() => void) | null = null;
  private farmOrdersSelected = true;
  private deliveryOrdersSelected = false;
  private elevatorMode: "mechanics" | "appearance" | "tractor" | "combine" | "pickup" = "tractor";
  constructor(private root: HTMLElement, private data: WorkshopSave, private nav: {
    edit(): void; fresh(): void; order(i: number): void; test(): void; trails(): void;
    load(v: Invention): void; copy(v: Invention): void; rename(v: Invention, name: string): boolean;
    remove(v: Invention): boolean;
    completeFarm(index:number, bonus?:number, crop?:CropId): boolean; buyFarm(id:string): boolean;
    completeHay(job:HayJob,bales:number):boolean;
    markHarvest(plot:"small"|"large"):boolean; deliverHay(amount:number):boolean; sellHayBales():boolean; replayHay(bales:number):boolean;
    harvestFarm(plot:"small"|"large"):boolean; replayHarvest(plot:"small"|"large",crop:CropId):boolean;
    deliverFarm(loaded:number,delivered:number,crop?:CropId):boolean;
    select(v: Invention): boolean;
    buyNitro(): boolean;
    buyGlowEffect(id: string): boolean;
    buyGlow(color: string): boolean;
    buySticker(id: string): boolean;
    appearance(v: Invention, a: Appearance): boolean;
    repair(v: Invention, kind?: "body" | "wheels"): boolean;
    buyEngine(kind: Engine): boolean; buySuspension(kind: Suspension): boolean; configure(setup: Setup): boolean;
  }) {}

  show(tab = "home") {
    this.cleanupFarm?.(); this.cleanupFarm = null;
    delete this.root.dataset.farmPlaying;
    this.root.hidden = false;
    this.root.innerHTML = `
      <div class="workshop-wrap">
        <header class="workshop-head"><button class="hub-home-button" type="button">⌂ RIVET</button><span class="hub-active-car"></span><div class="workshop-progress"></div><button class="hub-sound" type="button" aria-label="Sunet pornit sau oprit">♫</button></header>
        <nav class="workshop-tabs" aria-label="Navigare"><button data-tab="home"><span>\u2302</span>Acas\u0103</button><button data-tab="orders"><span>\u25a4</span>Comenzi</button><button data-tab="garage"><span>\u25a3</span>Vehicule</button><button data-tab="parts"><span>\u2699</span>Atelier</button></nav>
        <div class="workshop-content"></div>
        <footer>Progresul fermei se păstrează în acest browser. <a href="./third-party/doodle-drive-license.txt" target="_blank" rel="noopener">Credite motor de joc</a></footer>
      </div>`;
    this.root.querySelector(".hub-active-car")!.textContent = "FERM\u0102 & SAT";
    this.root.querySelector(".workshop-progress")!.innerHTML = `<span class="hud-reputation" aria-label="Reputație">★ ${this.data.completed.length * 20}</span><span class="hud-money" aria-label="Monede">$ ${this.data.coins}</span>`;
    this.root.querySelector<HTMLButtonElement>(".hub-home-button")!.onclick = () => this.show();
    if(developmentMissionAccess){
      const tabs=this.root.querySelector<HTMLElement>(".workshop-tabs")!;
      tabs.classList.add("has-dev-unlock");
      const button=document.createElement("button");button.type="button";button.className="dev-unlock";button.textContent="DEV";button.title="Deblochează toate utilajele";
      button.onclick=()=>{const previous=this.data.farmEquipment;this.data.farmEquipment=[...new Set([...(previous??[]),...FARM_EQUIPMENT.map(item=>item.id)])];if(!saveWorkshop(this.data)){this.data.farmEquipment=previous;button.textContent="Eroare";return;}this.show(tab);const saved=this.root.querySelector<HTMLButtonElement>(".dev-unlock");if(saved)saved.textContent="✓";};
      tabs.append(button);
    }

    const sound = this.root.querySelector<HTMLButtonElement>(".hub-sound")!;
    const syncSound = () => { const muted = document.getElementById("mute")?.getAttribute("aria-pressed") === "true"; sound.textContent = muted ? "♪̸" : "♫"; sound.setAttribute("aria-pressed", String(muted)); };
    syncSound(); sound.onclick = () => { document.getElementById("mute")?.click(); syncSound(); };
    this.root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach(b => {
      b.setAttribute("aria-current", String(b.dataset.tab === tab));
      b.onclick = () => this.show(b.dataset.tab);
    });
    this.root.classList.toggle("garage-first-visit", false);
    this.root.classList.toggle("garage-home-page", tab === "home");
    this.root.dataset.screen = tab;
    this.root.dataset.elevatorMode = this.elevatorMode;
    const content = this.root.querySelector<HTMLElement>(".workshop-content")!;
    if (tab === "parts") {
      const modes = document.createElement("nav"); modes.className = "elevator-mode-switch"; modes.setAttribute("aria-label", "Activități la elevator");
      for (const [id, label] of [["tractor", "Tractor"], ["combine", "Combină"], ["pickup", "Camionet\u0103"]] as const) {
        const b = document.createElement("button"); b.textContent = label; b.setAttribute("aria-pressed", String(this.elevatorMode === id));
        b.onclick = () => { this.elevatorMode = id; this.show("parts"); }; modes.append(b);
      }
      content.before(modes);
    }
    if (tab === "orders") this.orders(content);
    else if (tab === "parts") {
      if (this.elevatorMode === "appearance") customize(content, this.data, this.nav.appearance, () => this.show("garage"), id => { const ok = this.nav.buySticker(id); this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins; return ok; }, color => { const ok = this.nav.buyGlow(color); this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins; return ok; }, id => { const ok = this.nav.buyGlowEffect(id); this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins; return ok; });
      else if (this.elevatorMode === "tractor") farmWorkbench(content, this.data, id => { const ok=this.nav.buyFarm(id); if(ok)this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins; return ok; });
      else if (this.elevatorMode === "combine") this.cleanupFarm=combineWorkbench(content);
      else if (this.elevatorMode === "pickup") pickupWorkbench(content,()=>this.startFarmCycle('delivery',true,true),this.data,()=>{this.root.querySelector('.hud-money')!.textContent='$ '+this.data.coins;});
      else this.parts(content);
      const modes=this.root.querySelector<HTMLElement>('.elevator-mode-switch');
      const showroom=content.querySelector<HTMLElement>('.farm-showroom, .combine-showroom, .pickup-showroom');
      if(modes && showroom) showroom.prepend(modes);
    }
    else if (tab === "garage") this.garage(content);
    else this.home(content);
    this.root.scrollTop = 0;
    this.root.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
  }

  hide() { this.cleanupFarm?.(); this.cleanupFarm = null; this.root.hidden = true; }
  openOrder(index: number) {
    this.show("orders");
    this.farmOrdersSelected=false;
    ordersPanel(this.root.querySelector<HTMLElement>(".workshop-content")!, this.data, this.nav.order, index, () => this.startFarm());
  }

  private home(el: HTMLElement) {
    farmHub(el,this.data,{
      farm:()=>{this.farmOrdersSelected=true;this.deliveryOrdersSelected=false;this.show("orders");},
      village:()=>{this.deliveryOrdersSelected=true;this.show("orders");},
      fleet:()=>this.show("garage"),workshop:()=>this.show("parts"),
    });
  }

  private orders(el: HTMLElement) {
    ordersPanel(el, this.data, this.nav.order, undefined, (index,crop,practice,tractor,size) => this.startFarm(index,crop,practice,tractor,size), this.farmOrdersSelected, id=>{const ok=this.nav.buyFarm(id);if(ok)this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins;return ok;}, (job,practice,crop,tractor,trailer)=>this.startFarmCycle(job,practice,false,crop,tractor,trailer), (job,practice)=>this.startHay(job,practice),practice=>this.startHayTransport(practice),this.deliveryOrdersSelected,practice=>this.startBaleDelivery(practice));
  }

  private startBaleDelivery(practice=false) {
    if (!practice && (this.data.hay?.storedBales ?? 0) < 3) return;
    this.deliveryOrdersSelected=true; this.farmOrdersSelected=false; this.cleanupFarm?.(); this.root.dataset.farmPlaying="true";
    this.cleanupFarm=playBaleDelivery(this.root.querySelector<HTMLElement>(".workshop-content")!,()=>this.show("orders"),()=>practice||this.nav.sellHayBales(),practice,()=>this.data.hay?.storedBales??0);
  }

  private startHayTransport(practice=false) {
    const bales=practice?6:this.data.hay?.bales??0;if(!practice&&(this.data.hay?.stage!=="baled"||bales<1))return;
    this.deliveryOrdersSelected=false;this.farmOrdersSelected=true;this.cleanupFarm?.();this.root.dataset.farmPlaying="true";
    this.cleanupFarm=playHayTransport(this.root.querySelector<HTMLElement>(".workshop-content")!,bales,()=>{delete this.root.dataset.farmPlaying;this.show("orders");},amount=>{const ok=practice||this.nav.deliverHay(amount);if(ok)this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins;return ok;},practice);
  }

  private startHay(job:HayJob,practice=false) {
    if(!practice&&!hayReady(this.data,job))return;
    this.deliveryOrdersSelected=false;this.farmOrdersSelected=true;this.cleanupFarm?.();this.root.dataset.farmPlaying="true";
    
    this.cleanupFarm=playFarmMission(this.root.querySelector<HTMLElement>(".workshop-content")!,()=>{delete this.root.dataset.farmPlaying;this.show("orders");},"#e76645",()=>{
      const ok=practice||this.nav.completeHay(job,job==="baler"?6:0);if(ok)this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins;return ok;
    },false,0,"wheat",job,practice);
  }

  private startFarmCycle(job:FarmCycleJob,practice=false,fromPickup=false,deliveryCrop:CropId="wheat",tractor:"t18"|"t40"="t18",trailer:"t18"|"t40"="t18") {
    this.deliveryOrdersSelected=job==="delivery";
    if(job==="shuttle-small"||job==="shuttle-large"){
      const plot=job==="shuttle-small"?"small":"large";
      if(!practice&&(farmCycle(this.data)[plot]!=="ready"||!this.data.harvestedPlots?.includes(plot)))return;
      this.deliveryOrdersSelected=false;this.farmOrdersSelected=true;this.cleanupFarm?.();this.root.dataset.farmPlaying="true";
      const crop=farmCycle(this.data).crops[plot];
      this.cleanupFarm=playGrainShuttle(this.root.querySelector<HTMLElement>(".workshop-content")!,plot,()=>{delete this.root.dataset.farmPlaying;this.show("orders");},()=>practice||this.nav.harvestFarm(plot),practice,crop,tractor,trailer);
      return;
    }
    const cycle=farmCycle(this.data);
    if(!practice&&(job==="delivery"?cycle.stock[deliveryCrop]<1:cycle[job]!=="ready"||!!this.data.harvestedPlots?.includes(job)))return;
    this.deliveryOrdersSelected=false;this.farmOrdersSelected=true;this.cleanupFarm?.();this.root.dataset.farmPlaying="true";
    if(job!=="delivery") {
      
      this.cleanupFarm=playFarmMission(this.root.querySelector<HTMLElement>(".workshop-content")!,()=>{delete this.root.dataset.farmPlaying;this.show("orders");},"#e76645",()=>{const ok=practice||this.nav.markHarvest(job);return ok;},false,job==="small"?0:3,cycle.crops[job],"harvest",practice);
      return;
    }
    this.deliveryOrdersSelected=true;
    const capacity=this.data.pickup?.extended?6:3;
    const loaded=practice?capacity:Math.min(capacity,cycle.stock[deliveryCrop]);
    this.cleanupFarm=playWheatDelivery(this.root.querySelector<HTMLElement>(".workshop-content")!,loaded,
      ()=>{delete this.root.dataset.farmPlaying;this.show(fromPickup?"parts":"orders");},delivered=>{
        const ok=practice||this.nav.deliverFarm(loaded,delivered,deliveryCrop);
        if(ok)this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins;
        return ok;
      },practice,deliveryCrop,this.data.pickup);
  }

  private startFarm(index = 0, crop: CropId = "wheat", practice=false, tractor?: "t18"|"t40", size?: "t18"|"t40") {
    const contract=FARM_CONTRACTS[index];
    if(!contract||!practice&&contract.tool==="seeder"&&!hasFarmSeeds(this.data,index<3?"small":"large",crop))return;
    if(!practice){
      if(!farmReady(this.data,index,tractor,size))return;
      const stage=farmCycle(this.data)[index<3?"small":"large"];
      if(stage!==(contract.tool==="plough"?"empty":contract.tool==="disc"?"ploughed":"cultivated"))return;
    }
    this.deliveryOrdersSelected=false;this.farmOrdersSelected=true;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying="true";
    const paid=this.data.completed.includes(FARM_CONTRACTS[index].id);
    
    this.cleanupFarm=playFarmMission(this.root.querySelector<HTMLElement>(".workshop-content")!,()=>{delete this.root.dataset.farmPlaying;this.show("orders");},"#e76645",bonus=>{
      const ok=practice||this.nav.completeFarm(index,bonus,crop);
      if(ok){this.root.querySelector(".hud-money")!.textContent="$ "+this.data.coins;this.root.querySelector(".hud-reputation")!.textContent="★ "+this.data.completed.length*20;}
      return ok;
    },paid,index,crop,undefined,practice,tractor,size);
  }

  private parts(el: HTMLElement) {
    el.innerHTML = '<div class="parts-tray"></div>';
    const scene = document.createElement("div"); scene.className = "reference-tuning-scene";
    scene.innerHTML = '<div class="tuning-heading"><b>Elevatorul de reglaje</b><span>Mașina ta. Piesele potrivite. Încă o încercare.</span></div><div class="service-bay"><img src="./service-bay.svg" alt="Elevator hidraulic cu două coloane, brațe de susținere, scule și dulap de lucru"/><div class="tuning-vehicle"></div><div class="mounted-part-preview" aria-live="polite"></div></div><div class="tuning-real-stats"></div>';
    el.prepend(scene);
    const selected = this.data.inventions.find(v => v.id === this.data.selected) ?? this.data.inventions[0];
    if (selected) {
      const cv = document.createElement("canvas"); cv.width = 1000; cv.height = 500;
      cv.setAttribute("aria-label", selected.name + " pe elevator");
      paintDoodleOnPlatform(cv.getContext("2d")!, styledDoodle(selected), 500, 300, 310, 155);
      scene.querySelector(".tuning-vehicle")!.append(cv);
    }
    else {
      const empty = document.createElement("button"); empty.className = "empty-lift-action"; empty.textContent = "Adu o mașină din garaj";
      empty.onclick = () => this.show("garage");
      scene.querySelector(".service-bay")!.append(empty);
    }
    const stats = () => {
      const m = mechanics(this.data.engineLevel, this.data.setup);
      scene.querySelector(".tuning-real-stats")!.textContent = `Cuplu ${Math.round(m.torque * 100)}% · Viteză roți ${Math.round(m.speed * 100)}% · Suspensie ${m.hz} Hz`;
    }; stats();
    const preview = () => {
      const host = scene.querySelector<HTMLElement>(".mounted-part-preview")!;
      host.hidden = !selected;
      if (!selected) return;
      const setup = this.data.setup;
      const suspension = { road: "Stradă", trail: "Off-road", cargo: "Ranforsată" }[setup.suspension];
      const gearing = { balanced: "Standard", work: "Raport scurt", sport: "Raport lung" }[setup.gearing];
      host.innerHTML = "";
      for (const [kind, label] of [
        [setup.engine ?? "i3", `Motor · ${(setup.engine ?? "i3").toUpperCase()}`],
        [setup.suspension, `Suspensie · ${suspension}`],
        [setup.gearing, `Transmisie · ${gearing}`],
      ]) {
        const item = document.createElement("div"); item.className = "mounted-part-item";
        item.innerHTML = componentArt(kind) + '<span></span>';
        item.querySelector("span")!.textContent = label;
        host.append(item);
      }
    };
    const refresh = () => {
      stats();
      preview();
      this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
    };
    preview();
    partsTray(el.querySelector<HTMLElement>(".parts-tray")!, this.data, this.nav, refresh);
    if (selected) {
      const cost = repairCost(selected.damage);
      const repair = document.createElement("div"); repair.className = "car-repair";
      const label = document.createElement("span");
      label.textContent = cost ? `Caroserie îndoită · ${selected.damage!.length} lovituri` : "Caroserie în stare bună";
      const button = document.createElement("button"); button.className = "pill small";
      button.textContent = cost ? `Repară · ${cost} monede` : "Fără reparații necesare";
      button.disabled = !cost || this.data.coins < cost;
      if (cost && this.data.coins < cost) label.textContent += ` · Mai ai nevoie de ${cost - this.data.coins} monede`;
      button.onclick = () => {
        if (this.nav.repair(selected)) this.show("parts");
        else { label.textContent = "Reparația nu a fost salvată. Încearcă din nou."; button.disabled = true; }
      };
      repair.append(label, button); scene.append(repair);
      const wheelCost = wheelRepairCost(selected.wheelDamage);
      if (wheelCost) {
        const row = document.createElement("div"); row.className = "car-repair wheel-repair";
        const description = document.createElement("span");
        const missing = selected.wheelDamage!.filter(w => w.state === "detached").length;
        const loose = selected.wheelDamage!.length - missing;
        description.textContent = [missing ? `${missing} ${missing === 1 ? "roată desprinsă" : "roți desprinse"}` : "", loose ? `${loose} ${loose === 1 ? "prindere slăbită" : "prinderi slăbite"}` : ""].filter(Boolean).join(" · ");
        const fix = document.createElement("button"); fix.className = "pill small";
        fix.textContent = `Repară roțile · ${wheelCost} monede`;
        fix.disabled = this.data.coins < wheelCost;
        if (fix.disabled) description.textContent += ` · Lipsesc ${wheelCost - this.data.coins} monede`;
        fix.onclick = () => {
          if (this.nav.repair(selected, "wheels")) this.show("parts");
          else description.textContent = "Reparația nu a fost salvată. Încearcă din nou.";
        };
        row.append(description, fix); scene.append(row);
      }
    }
  }

  private garage(el:HTMLElement){
    fleetPage(el,id=>{this.elevatorMode=id==='t40'?'tractor':id;this.show("parts");if(id==='t40'||id==='tractor')this.root.querySelector<HTMLButtonElement>(`[data-tractor-model="${id==='t40'?'t40':'t18'}"]`)?.click();},this.data);
  }
}
