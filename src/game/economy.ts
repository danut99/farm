import { STICKERS, GLOWS, GLOW_EFFECTS } from "../engine/appearance";
import type { WorkshopSave } from "./garage";
import { FARM_CONTRACTS, farmReady } from "../engine/farm-contracts";
import { advanceFarmCrop, farmCycle, type CropId } from "../engine/farm-cycle";
export function completeFarmContract(s: WorkshopSave, index = 0, _qualityBonus = 0, crop: CropId = "wheat"): boolean {
  if (!farmReady(s,index)) return false;
  const c=FARM_CONTRACTS[index], first=!s.completed.includes(c.id);
  if(c.tool === "seeder") { const cycle = farmCycle(s); const amount = c.model === "t18" ? 1 : 2; if (!cycle.seeds[crop] || cycle.seeds[crop] < amount) return false; cycle.seeds[crop] -= amount; }
  if(first)s.completed.push(c.id);
  // Field work creates crop progress; only mill deliveries pay.
  advanceFarmCrop(s, {plot:c.model==="t18"?"small":"large",tool:c.tool,crop});
  return true;
}
import type { Suspension } from "../engine/setup";
import { ENGINES, type Engine } from "../engine/setup";
import { repairCost, wheelRepairCost } from "../engine/damage";
import type { Invention } from "./garage";

export function repairCar(s: WorkshopSave, car: Invention, kind: "body" | "wheels" = "body"): boolean {
  const cost = kind === "wheels" ? wheelRepairCost(car.wheelDamage) : repairCost(car.damage);
  if (!s.inventions.includes(car) || !cost || s.coins < cost) return false;
  s.coins -= cost;
  if (kind === "wheels") car.wheelDamage = [];
  else car.damage = [];
  return true;
}

export const ENGINE_PRICES = [100, 220, 400];
export const SUSPENSION_PRICES = { road: 0, trail: 120, cargo: 160 };
export function stage(s: WorkshopSave) { return s.completed.length >= 4 ? 3 : s.completed.length >= 2 ? 2 : 1; }
export const REPLAY_BASE = 30;
export const PERSONAL_RECORD_BONUS = 50;
export function payout(s: WorkshopSave, id: string, stars: number, time?: number, legacyBest?: { time: number; stars: number; score?: number }, score?: number) {
  const first = !s.completed.includes(id);
  const earnedStars = Number.isFinite(stars) ? Math.max(0, Math.min(3, Math.floor(stars))) : 0;
  const previous = s.missionRecords?.[id] ?? legacyBest;
  const validTime = time !== undefined && Number.isFinite(time) && time > 0;
  const validScore = score !== undefined && Number.isFinite(score) && score >= 0;
  const improved = previous && validTime && (Math.round(time * 100) < Math.round(previous.time * 100) || earnedStars > previous.stars || (validScore && previous.score !== undefined && score > previous.score));
  const recordBonus = !first && improved ? PERSONAL_RECORD_BONUS : 0;
  const amount = (first ? 160 : REPLAY_BASE) + earnedStars * 10 + recordBonus;
  s.coins += amount;
  advanceFarmCrop(s);
  if (first) s.completed.push(id);
  if (validTime) {
    s.missionRecords ??= {};
    s.missionRecords[id] = { time: Math.min(time, previous?.time ?? Infinity), stars: Math.max(earnedStars, previous?.stars ?? 0), ...(validScore ? { score: Math.max(score, previous?.score ?? 0) } : previous?.score !== undefined ? { score: previous.score } : {}) };
  }
  return { amount, reputation: first ? 20 : 0, first, recordBonus };
}
export function buyEngine(s: WorkshopSave): boolean {
  const price = ENGINE_PRICES[s.engineLevel];
  if (price === undefined || s.coins < price) return false;
  s.coins -= price; s.engineLevel++; return true;
}
export function purchaseEngine(s: WorkshopSave, kind: Engine): boolean {
  const owned = s.engines ?? ["i3"];
  if (owned.includes(kind) || s.coins < ENGINES[kind].price) return false;
  s.coins -= ENGINES[kind].price; s.engines = [...owned, kind]; return true;
}
export function buySuspension(s: WorkshopSave, kind: Suspension): boolean {
  if (s.suspensions.includes(kind) || s.coins < SUSPENSION_PRICES[kind]) return false;
  s.coins -= SUSPENSION_PRICES[kind]; s.suspensions.push(kind); return true;
}

export function buySticker(s: WorkshopSave, id: string): boolean {
  const sticker = STICKERS.find(item => item.id === id);
  if (!sticker || s.ownedStickers?.includes(id) || s.coins < sticker.price) return false;
  s.coins -= sticker.price;
  s.ownedStickers = [...(s.ownedStickers ?? []), id];
  return true;
}

export function buyGlow(s: WorkshopSave, color: string): boolean {
  const glow = GLOWS.find(item => item.color === color);
  if (!glow || s.ownedGlows?.includes(color) || s.coins < glow.price) return false;
  s.coins -= glow.price;
  s.ownedGlows = [...(s.ownedGlows ?? []), color];
  return true;
}

export function buyGlowEffect(s: WorkshopSave, id: string): boolean {
  const effect = GLOW_EFFECTS.find(item => item.id === id);
  if (!effect || !effect.price || s.ownedGlowEffects?.includes(id) || s.coins < effect.price) return false;
  s.coins -= effect.price;
  s.ownedGlowEffects = [...(s.ownedGlowEffects ?? []), id];
  return true;
}

export const NITRO_PRICE = 250;
export function buyNitro(s: WorkshopSave): boolean {
  if (s.nitroOwned || s.coins < NITRO_PRICE) return false;
  s.coins -= NITRO_PRICE;
  s.nitroOwned = true;
  return true;
}
