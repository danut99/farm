import { FARM_CONTRACTS, farmReady } from "../engine/farm-contracts";
import { advanceFarmCrop, farmCycle, type CropId } from "../engine/farm-cycle";
import type { WorkshopSave } from "../engine/workshop-save";

export function completeFarmContract(
  save: WorkshopSave,
  index = 0,
  _qualityBonus = 0,
  crop: CropId = "wheat",
): boolean {
  if (!farmReady(save, index)) return false;
  const contract = FARM_CONTRACTS[index];
  const firstCompletion = !save.completed.includes(contract.id);
  if (contract.tool === "seeder") {
    const cycle = farmCycle(save);
    const amount = contract.model === "t18" ? 1 : 2;
    if (cycle.seeds[crop] < amount) return false;
    cycle.seeds[crop] -= amount;
  }
  if (firstCompletion) save.completed.push(contract.id);
  advanceFarmCrop(save, { plot: contract.model === "t18" ? "small" : "large", tool: contract.tool, crop });
  return true;
}
