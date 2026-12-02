import { villageDeliveries } from "./village-deliveries";
import type { WorkshopSave } from "./garage";
import { farmMissionBoard } from "./farm-mission-board";
import type { FarmCycleJob } from "./farm-cycle-play";
import type { CropId } from "../engine/farm-cycle";
import type { HayJob } from "../engine/hay";

export function ordersPanel(
  root: HTMLElement,
  data: WorkshopSave,
  startFarm: (index: number, crop?: CropId, practice?: boolean, tractor?: "t18" | "t40", size?: "t18" | "t40") => void,
  initialFarm = true,
  buyFarm?: (id: string) => boolean,
  startCycle?: (
    job: FarmCycleJob,
    practice?: boolean,
    crop?: CropId,
    tractor?: "t18" | "t40",
    trailer?: "t18" | "t40",
  ) => void,
  startHay?: (job: HayJob, practice?: boolean) => void,
  haulHay?: (practice?: boolean) => void,
  initialDelivery = false,
  sellBales?: (practice?: boolean) => void,
) {
  let farmSelected = initialFarm && !initialDelivery;
  let deliverySelected = initialDelivery;
  root.innerHTML =
    '<section class="jobs-board"><nav class="chapter-tabs" aria-label="Lucrări"><button type="button" data-farm-orders>Lucrări la fermă</button><button type="button" data-delivery-orders>Livrări în sat</button></nav><header class="jobs-heading"><div><span></span><h2></h2></div><b></b></header><div class="jobs-layout"><nav class="jobs-list" aria-label="Alege o comandă"></nav><article class="job-detail"></article></div></section>';

  const render = () => {
    const board = root.querySelector<HTMLElement>(".jobs-board")!;
    board.dataset.region = deliverySelected ? "delivery" : "farm";
    root.querySelector<HTMLButtonElement>("[data-farm-orders]")!.setAttribute("aria-pressed", String(farmSelected));
    const deliveryButton = root.querySelector<HTMLButtonElement>("[data-delivery-orders]")!;
    deliveryButton.hidden = !startCycle;
    deliveryButton.setAttribute("aria-pressed", String(deliverySelected));
    root.querySelectorAll(".farm-shop-open,.farm-storage-open,.farm-shop").forEach((el) => el.remove());
    if (farmSelected) {
      farmMissionBoard(root, data, startFarm, buyFarm, startCycle, startHay, haulHay);
      return;
    }
    if (startCycle)
      villageDeliveries(root, data, (practice, crop) => startCycle("delivery", practice, crop), sellBales);
  };

  root.querySelector<HTMLButtonElement>("[data-farm-orders]")!.onclick = () => {
    farmSelected = true;
    deliverySelected = false;
    render();
  };
  root.querySelector<HTMLButtonElement>("[data-delivery-orders]")!.onclick = () => {
    farmSelected = false;
    deliverySelected = true;
    render();
  };
  render();
}
