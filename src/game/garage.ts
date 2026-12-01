import { MISSIONS } from "../engine/missions";
import type { Stroke } from "../engine/doodle";
import { cleanFarmCycle, type FarmCycle } from "../engine/farm-cycle";
import { cleanHay, type HaySave } from "../engine/hay";
import { STICKERS, GLOWS, GLOW_EFFECTS, type Appearance } from "../engine/appearance";
import { cleanDamage, cleanWheelDamage, type Dent, type WheelDamage } from "../engine/damage";
import { DEFAULT_SETUP, ENGINES, type Engine, type Setup, type Suspension } from "../engine/setup";
import { PICKUP_STICKERS } from './pickup-stickers';
import type { PickupOptions } from './wheat-delivery-play';

export interface Invention {
  wheelDamage?: WheelDamage[];
  damage?: Dent[];
  appearance?: Appearance;
  id: string;
  name: string;
  strokes: Stroke[];
  history: Record<string, { text: string; time: number }>;
  setup?: Setup;
}
export interface WorkshopSave {
  pickup?: PickupOptions;
  harvestedPlots?: ("small" | "large")[];
  harvestCompleted?: ("small" | "large")[];
  hay?: HaySave;
  farmCycle?: FarmCycle;
  farmEquipment?: string[];
  missionRecords?: Record<string, { time: number; stars: number; score?: number }>;
  inventions: Invention[];
  selected: string | null;
  completed: string[];
  activeOrder: number;
  coins: number;
  nitroOwned?: boolean;
  ownedStickers?: string[];
  ownedGlows?: string[];
  ownedGlowEffects?: string[];
  engineLevel: number;
  suspensions: Suspension[];
  setup: Setup;
  engines?: Engine[];
}
const KEY = "rivet-island:workshop:v1";
const clampPickup=(value:unknown,min:number,max:number,fallback:number)=>typeof value==='number'&&Number.isFinite(value)?Math.max(min,Math.min(max,value)):fallback;
export function loadWorkshop(): WorkshopSave {
  const empty: WorkshopSave = { inventions: [], selected: null, completed: [], activeOrder: 0, coins: 0, engineLevel: 0, suspensions: ["road"], setup: { ...DEFAULT_SETUP } };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!s || !Array.isArray(s.inventions)) return empty;
    return {
      pickup: {extended:s.pickup?.extended===true,color:s.pickup?.color==='blue'||s.pickup?.color==='green'?s.pickup.color:'coral',sticker:PICKUP_STICKERS.some(item=>item.id===s.pickup?.sticker)?s.pickup.sticker:'none',stickerX:clampPickup(s.pickup?.stickerX,-95,115,33),stickerY:clampPickup(s.pickup?.stickerY,-72,-30,-49),stickerAngle:clampPickup(s.pickup?.stickerAngle,-180,180,0),stickerScale:clampPickup(s.pickup?.stickerScale,.4,1.3,1)},
      harvestedPlots: Array.isArray(s.harvestedPlots) ? s.harvestedPlots.filter((p:unknown) => p === "small" || p === "large") : [],
      harvestCompleted: Array.isArray(s.harvestCompleted) ? s.harvestCompleted.filter((p:unknown) => p === "small" || p === "large") : [],
      hay: cleanHay(s.hay),
      farmCycle: cleanFarmCycle(s.farmCycle),
      farmEquipment: Array.isArray(s.farmEquipment) ? s.farmEquipment.filter((id: unknown) => typeof id === "string") : [],
      missionRecords: Object.fromEntries(Object.entries(s.missionRecords ?? {}).filter(([, value]) => {
        const record = value as { time?: number; stars?: number } | null;
        return record && Number.isFinite(record.time) && record.time! > 0 && Number.isInteger(record.stars) && record.stars! >= 0 && record.stars! <= 3;
      })) as NonNullable<WorkshopSave["missionRecords"]>,
      inventions: s.inventions.filter((v: Invention) => typeof v.id === "string" && typeof v.name === "string" && Array.isArray(v.strokes)).map((v: Invention) => ({ ...v, setup: v.setup ? {...v.setup, nitro: s.nitroOwned === true && v.setup.nitro === true} : undefined, appearance: v.appearance ? { ...v.appearance, glowEffect: Array.isArray(s.ownedGlowEffects) && s.ownedGlowEffects.includes(v.appearance.glowEffect) ? v.appearance.glowEffect : "steady", glowSecondary: Array.isArray(s.ownedGlows) && s.ownedGlows.includes(v.appearance.glowSecondary) ? v.appearance.glowSecondary : "", glow: Array.isArray(s.ownedGlows) && s.ownedGlows.includes(v.appearance.glow) ? v.appearance.glow : "", sticker: Array.isArray(s.ownedStickers) && s.ownedStickers.includes(v.appearance.sticker) ? v.appearance.sticker : "" } : undefined, ...(v.damage !== undefined ? { damage: cleanDamage(v.damage) } : {}), ...(v.wheelDamage !== undefined ? { wheelDamage: cleanWheelDamage(v.wheelDamage) } : {}), history: v.history && typeof v.history === "object" ? v.history : {} })),
      ownedGlowEffects: Array.isArray(s.ownedGlowEffects) ? GLOW_EFFECTS.filter(item => item.id !== "steady" && s.ownedGlowEffects.includes(item.id)).map(item => item.id) : [],
      ownedGlows: Array.isArray(s.ownedGlows) ? GLOWS.filter(item => s.ownedGlows.includes(item.color)).map(item => item.color) : [],
      ownedStickers: Array.isArray(s.ownedStickers) ? STICKERS.filter(item => s.ownedStickers.includes(item.id)).map(item => item.id) : [],
      nitroOwned: s.nitroOwned === true,
      selected: typeof s.selected === "string" ? s.selected : null,
      completed: Array.isArray(s.completed) ? s.completed.filter((x: unknown) => typeof x === "string") : [],
      activeOrder: Number.isInteger(s.activeOrder) ? Math.max(0, Math.min(MISSIONS.length - 1, s.activeOrder)) : 0,
      coins: Number.isFinite(s.coins) ? Math.max(0, Math.floor(s.coins)) : 0,
      engineLevel: Number.isInteger(s.engineLevel) ? Math.max(0, Math.min(3, s.engineLevel)) : 0,
      engines: ["i3", ...(Array.isArray(s.engines) ? s.engines.filter((e: string) => e !== "i3" && e in ENGINES) : [])],
      suspensions: ["road", ...(Array.isArray(s.suspensions) ? s.suspensions.filter((x: string) => x === "trail" || x === "cargo") : [])],
      setup: {
        utility: s.setup?.utility === true,
        nitro: s.nitroOwned === true && s.setup?.nitro === true,
        engine: s.engines?.includes(s.setup?.engine) && s.setup.engine in ENGINES ? s.setup.engine : "i3",
        gearing: ["balanced", "work", "sport"].includes(s.setup?.gearing) ? s.setup.gearing : "balanced",
        suspension: ["trail", "cargo"].includes(s.setup?.suspension) && s.suspensions?.includes(s.setup.suspension) ? s.setup.suspension : "road",
      },
    };
  } catch { return empty; }
}
export function saveWorkshop(s: WorkshopSave): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; }
  catch { return false; }
}

export function recordMission(v: Invention, id: string, text: string, time: number) {
  const old = v.history[id];
  if (!old || time < old.time) v.history[id] = { text, time };
}
