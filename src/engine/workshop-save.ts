import type { FarmCycle } from "./farm-cycle";
import type { HaySave } from "./hay";

export type PickupSticker = "none" | "farm" | "wheat";
export type PickupOptions = {
  extended: boolean;
  color: "coral" | "blue" | "green";
  sticker: PickupSticker;
  stickerX?: number;
  stickerY?: number;
  stickerAngle?: number;
  stickerScale?: number;
};

export interface WorkshopSave {
  pickup?: PickupOptions;
  harvestedPlots?: ("small" | "large")[];
  harvestCompleted?: ("small" | "large")[];
  hay?: HaySave;
  farmCycle?: FarmCycle;
  farmEquipment?: string[];
  completed: string[];
  coins: number;
}
