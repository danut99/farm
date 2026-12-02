import { pickupWorkbench } from "./pickup-workbench";
import { playWheatDelivery } from "./wheat-delivery-play";
import { playGrainShuttle } from "./grain-shuttle-play";
import { ordersPanel } from "./orders";
import { farmWorkbench } from "./farm-workbench";
import { combineWorkbench } from "./combine-workbench";
import { playHayTransport } from "./hay-transport";
import { playBaleDelivery } from "./bale-delivery-play";
import { hayReady, type HayJob } from "../engine/hay";
import { playFarmMission } from "./farm-play";
import type { FarmCycleJob } from "./farm-cycle-play";
import { farmCycle, hasFarmSeeds, type CropId } from "../engine/farm-cycle";
import { FARM_CONTRACTS, FARM_EQUIPMENT, farmReady } from "../engine/farm-contracts";
import { farmHub, fleetPage } from "./farm-hub";
import { saveWorkshop, type WorkshopSave } from "./garage";

export class Workshop {
  private cleanupFarm: (() => void) | null = null;
  private farmOrdersSelected = true;
  private deliveryOrdersSelected = false;
  private elevatorMode: "tractor" | "combine" | "pickup" = "tractor";
  constructor(
    private root: HTMLElement,
    private data: WorkshopSave,
    private nav: {
      completeFarm(index: number, bonus?: number, crop?: CropId): boolean;
      buyFarm(id: string): boolean;
      completeHay(job: HayJob, bales: number): boolean;
      markHarvest(plot: "small" | "large"): boolean;
      deliverHay(amount: number): boolean;
      sellHayBales(): boolean;
      harvestFarm(plot: "small" | "large"): boolean;
      deliverFarm(loaded: number, delivered: number, crop?: CropId): boolean;
    },
  ) {}

  show(tab = "home") {
    this.cleanupFarm?.();
    this.cleanupFarm = null;
    delete this.root.dataset.farmPlaying;
    this.root.hidden = false;
    this.root.innerHTML = `
      <div class="workshop-wrap">
        <header class="workshop-head"><button class="hub-home-button" type="button">⌂ RIVET</button><span class="hub-active-car"></span><div class="workshop-progress"></div></header>
        <nav class="workshop-tabs" aria-label="Navigare"><button data-tab="home"><span>\u2302</span>Acas\u0103</button><button data-tab="orders"><span>\u25a4</span>Comenzi</button><button data-tab="garage"><span>\u25a3</span>Vehicule</button><button data-tab="parts"><span>\u2699</span>Atelier</button></nav>
        <div class="workshop-content"></div>
        <footer>Progresul fermei se păstrează în acest browser.</footer>
      </div>`;
    this.root.querySelector(".hub-active-car")!.textContent = "FERM\u0102 & SAT";
    this.root.querySelector(".workshop-progress")!.innerHTML =
      `<span class="hud-reputation" aria-label="Reputație">★ ${this.data.completed.length * 20}</span><span class="hud-money" aria-label="Monede">$ ${this.data.coins}</span>`;
    this.root.querySelector<HTMLButtonElement>(".hub-home-button")!.onclick = () => this.show();
    if (import.meta.env.DEV) {
      const tabs = this.root.querySelector<HTMLElement>(".workshop-tabs")!;
      tabs.classList.add("has-dev-unlock");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dev-unlock";
      button.textContent = "DEV";
      button.title = "Deblochează toate utilajele";
      button.onclick = () => {
        const previous = this.data.farmEquipment;
        this.data.farmEquipment = [...new Set([...(previous ?? []), ...FARM_EQUIPMENT.map((item) => item.id)])];
        if (!saveWorkshop(this.data)) {
          this.data.farmEquipment = previous;
          button.textContent = "Eroare";
          return;
        }
        this.show(tab);
        const saved = this.root.querySelector<HTMLButtonElement>(".dev-unlock");
        if (saved) saved.textContent = "✓";
      };
      tabs.append(button);
    }

    this.root.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((b) => {
      b.setAttribute("aria-current", String(b.dataset.tab === tab));
      b.onclick = () => this.show(b.dataset.tab);
    });
    this.root.classList.toggle("garage-first-visit", false);
    this.root.classList.toggle("garage-home-page", tab === "home");
    this.root.dataset.screen = tab;
    const content = this.root.querySelector<HTMLElement>(".workshop-content")!;
    if (tab === "parts") {
      const modes = document.createElement("nav");
      modes.className = "elevator-mode-switch";
      modes.setAttribute("aria-label", "Activități la elevator");
      for (const [id, label] of [
        ["tractor", "Tractor"],
        ["combine", "Combină"],
        ["pickup", "Camionet\u0103"],
      ] as const) {
        const b = document.createElement("button");
        b.textContent = label;
        b.setAttribute("aria-pressed", String(this.elevatorMode === id));
        b.onclick = () => {
          this.elevatorMode = id;
          this.show("parts");
        };
        modes.append(b);
      }
      content.before(modes);
    }
    if (tab === "orders") this.orders(content);
    else if (tab === "parts") {
      if (this.elevatorMode === "tractor")
        farmWorkbench(content, this.data, (id) => {
          const ok = this.nav.buyFarm(id);
          if (ok) this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
          return ok;
        });
      else if (this.elevatorMode === "combine") this.cleanupFarm = combineWorkbench(content);
      else if (this.elevatorMode === "pickup")
        pickupWorkbench(
          content,
          () => this.startFarmCycle("delivery", true, true),
          this.data,
          () => {
            this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
          },
        );
      const modes = this.root.querySelector<HTMLElement>(".elevator-mode-switch");
      const showroom = content.querySelector<HTMLElement>(".farm-showroom, .combine-showroom, .pickup-showroom");
      if (modes && showroom) showroom.prepend(modes);
    } else if (tab === "garage") this.garage(content);
    else this.home(content);
    this.root.scrollTop = 0;
    this.root.querySelector<HTMLButtonElement>(`[data-tab="${tab}"]`)?.focus({ preventScroll: true });
  }

  hide() {
    this.cleanupFarm?.();
    this.cleanupFarm = null;
    this.root.hidden = true;
  }
  private home(el: HTMLElement) {
    farmHub(el, this.data, {
      farm: () => {
        this.farmOrdersSelected = true;
        this.deliveryOrdersSelected = false;
        this.show("orders");
      },
      village: () => {
        this.deliveryOrdersSelected = true;
        this.show("orders");
      },
      fleet: () => this.show("garage"),
      workshop: () => this.show("parts"),
    });
  }

  private orders(el: HTMLElement) {
    ordersPanel(
      el,
      this.data,
      (index, crop, practice, tractor, size) => this.startFarm(index, crop, practice, tractor, size),
      this.farmOrdersSelected,
      (id) => {
        const ok = this.nav.buyFarm(id);
        if (ok) this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
        return ok;
      },
      (job, practice, crop, tractor, trailer) => this.startFarmCycle(job, practice, false, crop, tractor, trailer),
      (job, practice) => this.startHay(job, practice),
      (practice) => this.startHayTransport(practice),
      this.deliveryOrdersSelected,
      (practice) => this.startBaleDelivery(practice),
    );
  }

  private startBaleDelivery(practice = false) {
    if (!practice && (this.data.hay?.storedBales ?? 0) < 3) return;
    this.deliveryOrdersSelected = true;
    this.farmOrdersSelected = false;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying = "true";
    this.cleanupFarm = playBaleDelivery(
      this.root.querySelector<HTMLElement>(".workshop-content")!,
      () => this.show("orders"),
      () => practice || this.nav.sellHayBales(),
      practice,
      () => this.data.hay?.storedBales ?? 0,
    );
  }

  private startHayTransport(practice = false) {
    const bales = practice ? 6 : (this.data.hay?.bales ?? 0);
    if (!practice && (this.data.hay?.stage !== "baled" || bales < 1)) return;
    this.deliveryOrdersSelected = false;
    this.farmOrdersSelected = true;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying = "true";
    this.cleanupFarm = playHayTransport(
      this.root.querySelector<HTMLElement>(".workshop-content")!,
      bales,
      () => {
        delete this.root.dataset.farmPlaying;
        this.show("orders");
      },
      (amount) => {
        const ok = practice || this.nav.deliverHay(amount);
        if (ok) this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
        return ok;
      },
      practice,
    );
  }

  private startHay(job: HayJob, practice = false) {
    if (!practice && !hayReady(this.data, job)) return;
    this.deliveryOrdersSelected = false;
    this.farmOrdersSelected = true;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying = "true";

    this.cleanupFarm = playFarmMission(
      this.root.querySelector<HTMLElement>(".workshop-content")!,
      () => {
        delete this.root.dataset.farmPlaying;
        this.show("orders");
      },
      "#e76645",
      () => {
        const ok = practice || this.nav.completeHay(job, job === "baler" ? 6 : 0);
        if (ok) this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
        return ok;
      },
      false,
      0,
      "wheat",
      job,
      practice,
    );
  }

  private startFarmCycle(
    job: FarmCycleJob,
    practice = false,
    fromPickup = false,
    deliveryCrop: CropId = "wheat",
    tractor: "t18" | "t40" = "t18",
    trailer: "t18" | "t40" = "t18",
  ) {
    this.deliveryOrdersSelected = job === "delivery";
    if (job === "shuttle-small" || job === "shuttle-large") {
      const plot = job === "shuttle-small" ? "small" : "large";
      if (!practice && (farmCycle(this.data)[plot] !== "ready" || !this.data.harvestedPlots?.includes(plot))) return;
      this.deliveryOrdersSelected = false;
      this.farmOrdersSelected = true;
      this.cleanupFarm?.();
      this.root.dataset.farmPlaying = "true";
      const crop = farmCycle(this.data).crops[plot];
      this.cleanupFarm = playGrainShuttle(
        this.root.querySelector<HTMLElement>(".workshop-content")!,
        plot,
        () => {
          delete this.root.dataset.farmPlaying;
          this.show("orders");
        },
        () => practice || this.nav.harvestFarm(plot),
        practice,
        crop,
        tractor,
        trailer,
      );
      return;
    }
    const cycle = farmCycle(this.data);
    if (
      !practice &&
      (job === "delivery"
        ? cycle.stock[deliveryCrop] < 1
        : cycle[job] !== "ready" || !!this.data.harvestedPlots?.includes(job))
    )
      return;
    this.deliveryOrdersSelected = false;
    this.farmOrdersSelected = true;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying = "true";
    if (job !== "delivery") {
      this.cleanupFarm = playFarmMission(
        this.root.querySelector<HTMLElement>(".workshop-content")!,
        () => {
          delete this.root.dataset.farmPlaying;
          this.show("orders");
        },
        "#e76645",
        () => {
          const ok = practice || this.nav.markHarvest(job);
          return ok;
        },
        false,
        job === "small" ? 0 : 3,
        cycle.crops[job],
        "harvest",
        practice,
      );
      return;
    }
    this.deliveryOrdersSelected = true;
    const capacity = this.data.pickup?.extended ? 6 : 3;
    const loaded = practice ? capacity : Math.min(capacity, cycle.stock[deliveryCrop]);
    this.cleanupFarm = playWheatDelivery(
      this.root.querySelector<HTMLElement>(".workshop-content")!,
      loaded,
      () => {
        delete this.root.dataset.farmPlaying;
        this.show(fromPickup ? "parts" : "orders");
      },
      (delivered) => {
        const ok = practice || this.nav.deliverFarm(loaded, delivered, deliveryCrop);
        if (ok) this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
        return ok;
      },
      practice,
      deliveryCrop,
      this.data.pickup,
    );
  }

  private startFarm(
    index = 0,
    crop: CropId = "wheat",
    practice = false,
    tractor?: "t18" | "t40",
    size?: "t18" | "t40",
  ) {
    const contract = FARM_CONTRACTS[index];
    if (
      !contract ||
      (!practice && contract.tool === "seeder" && !hasFarmSeeds(this.data, index < 3 ? "small" : "large", crop))
    )
      return;
    if (!practice) {
      if (!farmReady(this.data, index, tractor, size)) return;
      const stage = farmCycle(this.data)[index < 3 ? "small" : "large"];
      if (stage !== (contract.tool === "plough" ? "empty" : contract.tool === "disc" ? "ploughed" : "cultivated"))
        return;
    }
    this.deliveryOrdersSelected = false;
    this.farmOrdersSelected = true;
    this.cleanupFarm?.();
    this.root.dataset.farmPlaying = "true";
    const paid = this.data.completed.includes(FARM_CONTRACTS[index].id);

    this.cleanupFarm = playFarmMission(
      this.root.querySelector<HTMLElement>(".workshop-content")!,
      () => {
        delete this.root.dataset.farmPlaying;
        this.show("orders");
      },
      "#e76645",
      (bonus) => {
        const ok = practice || this.nav.completeFarm(index, bonus, crop);
        if (ok) {
          this.root.querySelector(".hud-money")!.textContent = "$ " + this.data.coins;
          this.root.querySelector(".hud-reputation")!.textContent = "★ " + this.data.completed.length * 20;
        }
        return ok;
      },
      paid,
      index,
      crop,
      undefined,
      practice,
      tractor,
      size,
    );
  }

  private garage(el: HTMLElement) {
    fleetPage(
      el,
      (id) => {
        this.elevatorMode = id === "t40" ? "tractor" : id;
        this.show("parts");
        if (id === "t40" || id === "tractor")
          this.root.querySelector<HTMLButtonElement>(`[data-tractor-model="${id === "t40" ? "t40" : "t18"}"]`)?.click();
      },
      this.data,
    );
  }
}
