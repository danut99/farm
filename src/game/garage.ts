import { FARM_CONTRACTS } from "../engine/farm-contracts";
import { cleanFarmCycle } from "../engine/farm-cycle";
import { cleanHay } from "../engine/hay";
import { PICKUP_STICKERS } from "./pickup-stickers";
import type { PickupOptions, WorkshopSave } from "../engine/workshop-save";

export type { WorkshopSave };
const KEY = "rivet-island:workshop:v1";
/** Bump when the stored shape changes. */
export const WORKSHOP_SAVE_VERSION = 2;

function migrateWorkshop(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const save = value as Record<string, unknown>;
  const version = typeof save.version === "number" && Number.isInteger(save.version) ? save.version : 1;
  return version > WORKSHOP_SAVE_VERSION ? null : save;
}

function clamp(value: unknown, min: number, max: number, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
}

function cleanPickup(value: unknown): PickupOptions {
  const pickup = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return {
    extended: pickup.extended === true,
    color: pickup.color === "blue" || pickup.color === "green" ? pickup.color : "coral",
    sticker: PICKUP_STICKERS.some((item) => item.id === pickup.sticker)
      ? (pickup.sticker as PickupOptions["sticker"])
      : "none",
    stickerX: clamp(pickup.stickerX, -95, 115, 33),
    stickerY: clamp(pickup.stickerY, -72, -30, -49),
    stickerAngle: clamp(pickup.stickerAngle, -180, 180, 0),
    stickerScale: clamp(pickup.stickerScale, 0.4, 1.3, 1),
  };
}

export function loadWorkshop(): WorkshopSave {
  const empty: WorkshopSave = {
    pickup: cleanPickup(null),
    harvestedPlots: [],
    harvestCompleted: [],
    hay: cleanHay(null),
    farmCycle: cleanFarmCycle(null),
    farmEquipment: [],
    completed: [],
    coins: 0,
  };
  try {
    const stored = migrateWorkshop(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    if (!stored) return empty;
    const contractIds = new Set<string>(FARM_CONTRACTS.map((contract) => contract.id));
    const plots = (value: unknown) =>
      Array.isArray(value)
        ? value.filter((plot): plot is "small" | "large" => plot === "small" || plot === "large")
        : [];
    return {
      pickup: cleanPickup(stored.pickup),
      harvestedPlots: plots(stored.harvestedPlots),
      harvestCompleted: plots(stored.harvestCompleted),
      hay: cleanHay(stored.hay),
      farmCycle: cleanFarmCycle(stored.farmCycle),
      farmEquipment: Array.isArray(stored.farmEquipment)
        ? stored.farmEquipment.filter((id): id is string => typeof id === "string")
        : [],
      completed: Array.isArray(stored.completed)
        ? stored.completed.filter((id): id is string => typeof id === "string" && contractIds.has(id))
        : [],
      coins:
        typeof stored.coins === "number" && Number.isFinite(stored.coins) ? Math.max(0, Math.floor(stored.coins)) : 0,
    };
  } catch {
    return empty;
  }
}

export function saveWorkshop(save: WorkshopSave): boolean {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "null") as { version?: unknown } | null;
    if (
      typeof stored?.version === "number" &&
      Number.isInteger(stored.version) &&
      stored.version > WORKSHOP_SAVE_VERSION
    )
      return false;
    localStorage.setItem(KEY, JSON.stringify({ ...save, version: WORKSHOP_SAVE_VERSION }));
    return true;
  } catch {
    return false;
  }
}
