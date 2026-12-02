import "./style.css";
import { buyFarmEquipment } from "./engine/farm-contracts";
import {
  markFarmHarvest,
  completeHarvestTransport,
  sellFarmDelivery,
  buySeeds,
  CROPS,
  type CropId,
} from "./engine/farm-cycle";
import { completeHay, deliverHay, sellHayBales, type HayJob } from "./engine/hay";
import { completeFarmContract } from "./game/economy";
import { loadWorkshop, saveWorkshop } from "./game/garage";
import { Workshop } from "./game/workshop";

const root = document.getElementById("workshop");
if (!(root instanceof HTMLElement)) throw new Error("Missing workshop root element");

const workshopData = loadWorkshop();

function transaction(change: () => boolean): boolean {
  const before = structuredClone(workshopData);
  if (change() && saveWorkshop(workshopData)) return true;
  Object.assign(workshopData, before);
  return false;
}

const workshop = new Workshop(root, workshopData, {
  completeFarm: (index, bonus, crop) => transaction(() => completeFarmContract(workshopData, index, bonus, crop)),
  buyFarm: (id) =>
    transaction(() =>
      id.startsWith("seed:") && CROPS.some((crop) => crop.id === id.slice(5))
        ? buySeeds(workshopData, id.slice(5) as CropId)
        : buyFarmEquipment(workshopData, id),
    ),
  completeHay: (job: HayJob, bales: number) => transaction(() => completeHay(workshopData, job, bales)),
  markHarvest: (plot) => transaction(() => markFarmHarvest(workshopData, plot)),
  deliverHay: (amount) => transaction(() => deliverHay(workshopData, amount)),
  sellHayBales: () => transaction(() => sellHayBales(workshopData)),
  harvestFarm: (plot) => transaction(() => completeHarvestTransport(workshopData, plot)),
  deliverFarm: (loaded, delivered, crop) => transaction(() => sellFarmDelivery(workshopData, loaded, delivered, crop)),
});

workshop.show();
