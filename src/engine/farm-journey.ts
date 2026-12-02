import { FARM_CONTRACTS, farmOwned, farmToolId, farmUnlocked } from "./farm-contracts";
import { farmCycle, CROPS } from "./farm-cycle";
import type { WorkshopSave } from "./workshop-save";

export type FarmActivity = number | "small" | "large" | "delivery";
export function nextFarmActivity(save: WorkshopSave): { activity: FarmActivity; title: string; reason: string } {
  const crop = farmCycle(save);
  for (const plot of ["small", "large"] as const)
    if (crop[plot] === "ready")
      return {
        activity: plot,
        title: `Recoltează: ${CROPS.find((c) => c.id === crop.crops[plot])!.name}`,
        reason: "Combina este pregătită. Recoltează, descarcă în remorcă și trimite recolta în depozit.",
      };
  const plot = crop.deliveries > 0 || crop.grain > 0 || save.harvestCompleted?.includes("small") ? "large" : "small",
    base = plot === "small" ? 0 : 3;
  const stage = crop[plot];
  if (stage === "growing")
    return {
      activity: 0,
      title: "Cultura este în creștere",
      reason: `Mai sunt aproximativ ${Math.max(1, Math.ceil((crop.readyAt[plot] - Date.now()) / 60000))} minute. Poți face alte lucrări până când recolta este gata.`,
    };
  let activity = base + (stage === "ploughed" ? 1 : stage === "cultivated" ? 2 : 0);
  if (!farmUnlocked(save, activity))
    activity = FARM_CONTRACTS.findIndex((c, i) => farmUnlocked(save, i) && !save.completed.includes(c.id));
  if (activity < 0) activity = 0;
  const c = FARM_CONTRACTS[activity];
  const missing = [c.model, farmToolId(activity)].filter((id) => !farmOwned(save, id));
  return {
    activity,
    title: missing.length ? "Pregătește utilajul pentru următoarea lucrare" : c.title,
    reason: missing.length
      ? "Cumpără echipamentul indicat în fișa lucrării. Dacă nu ai bani, reia o lucrare încheiată; fiecare reluare este plătită."
      : `${c.tool === "plough" ? "Deschide solul cu plugul" : c.tool === "disc" ? "Mărunțește brazdele cu discul" : "Seamănă pe pământul pregătit"}. Lucrează parcela marcată, apoi ridică utilajul și încheie lucrarea.`,
  };
}
