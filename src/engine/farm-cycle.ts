import type { WorkshopSave } from "./workshop-save";
export type CropStage = "empty" | "ploughed" | "cultivated" | "growing" | "ready";
export type CropId = "wheat" | "corn" | "sunflower";
export const CROPS: { id: CropId; name: string; price: number; growthMs: number; color: string }[] = [
  { id: "wheat", name: "Grâu", price: 0, growthMs: 0, color: "#d5ad48" },
  { id: "corn", name: "Porumb", price: 90, growthMs: 0, color: "#609a50" },
  // Keep the old save key so existing crops, seeds and stock remain available.
  { id: "sunflower", name: "Orz", price: 110, growthMs: 0, color: "#cba751" },
];
export interface FarmCycle {
  small: CropStage;
  large: CropStage;
  grain: number;
  stock: Record<CropId, number>;
  deliveries: number;
  seeds: Record<CropId, number>;
  crops: Record<"small" | "large", CropId>;
  readyAt: Record<"small" | "large", number>;
}
export function cleanFarmCycle(raw: unknown): FarmCycle {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<FarmCycle>;
  const stage = (v: unknown): CropStage =>
    v === "growing" || v === "ready" || v === "ploughed" || v === "cultivated" ? v : "empty";
  const crop = (v: unknown): CropId => (v === "corn" || v === "sunflower" ? v : "wheat");
  const amount = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  const grain = amount(s.grain);
  let remaining = grain;
  const stock = { wheat: 0, corn: 0, sunflower: 0 };
  for (const id of ["wheat", "corn", "sunflower"] as const) {
    stock[id] = Math.min(remaining, amount(s.stock?.[id]));
    remaining -= stock[id];
  }
  return {
    small: stage(s.small),
    large: stage(s.large),
    grain,
    stock,
    deliveries: amount(s.deliveries),
    seeds: s.seeds
      ? { wheat: amount(s.seeds.wheat), corn: amount(s.seeds.corn), sunflower: amount(s.seeds.sunflower) }
      : { wheat: 1, corn: 0, sunflower: 0 },
    crops: { small: crop(s.crops?.small), large: crop(s.crops?.large) },
    readyAt: { small: amount(s.readyAt?.small), large: amount(s.readyAt?.large) },
  };
}
export function farmCycle(s: WorkshopSave) {
  const c = (s.farmCycle ??= cleanFarmCycle(undefined));
  // Culturile semănate sunt gata de secerat imediat. Convertim și salvările
  // vechi aflate în creștere, ca nimeni să nu rămână blocat într-un cronometru.
  for (const plot of ["small", "large"] as const) if (c[plot] === "growing") c[plot] = "ready";
  return c;
}
export function hasFarmSeeds(s: WorkshopSave, plot: "small" | "large", crop: CropId) {
  return CROPS.some((item) => item.id === crop) && farmCycle(s).seeds[crop] >= (plot === "small" ? 1 : 2);
}
export function buySeeds(s: WorkshopSave, id: CropId) {
  const item = CROPS.find((c) => c.id === id);
  if (!item || s.coins < item.price) return false;
  s.coins -= item.price;
  farmCycle(s).seeds[id]++;
  return true;
}
export function advanceFarmCrop(
  s: WorkshopSave,
  work?: { plot: "small" | "large"; tool: "plough" | "disc" | "seeder"; crop?: CropId },
) {
  const c = farmCycle(s);
  for (const plot of ["small", "large"] as const) {
    if (c[plot] === "growing") continue;
    if (work?.plot === plot) {
      if (work.tool === "plough" && c[plot] === "empty") c[plot] = "ploughed";
      else if (work.tool === "disc" && c[plot] === "ploughed") c[plot] = "cultivated";
      else if (work.tool === "seeder" && c[plot] === "cultivated") {
        const crop = work.crop ?? "wheat";
        c.crops[plot] = crop;
        c.readyAt[plot] = Date.now();
        c[plot] = "ready";
      }
    }
  }
}
export function bankHarvest(s: WorkshopSave, plot: "small" | "large") {
  const c = farmCycle(s);
  if (c[plot] !== "ready") return false;
  const amount = plot === "small" ? 6 : 12;
  c.grain += amount;
  c.stock[c.crops[plot]] += amount;
  c[plot] = "empty";
  return true;
}
export function markFarmHarvest(s: WorkshopSave, plot: "small" | "large") {
  if (farmCycle(s)[plot] !== "ready" || s.harvestedPlots?.includes(plot)) return false;
  s.harvestedPlots = [...(s.harvestedPlots ?? []), plot];
  return true;
}
export function completeHarvestTransport(s: WorkshopSave, plot: "small" | "large") {
  if (!s.harvestedPlots?.includes(plot) || !bankHarvest(s, plot)) return false;
  s.harvestedPlots = s.harvestedPlots.filter((p) => p !== plot);
  s.harvestCompleted = [...new Set([...(s.harvestCompleted ?? []), plot])];
  return true;
}
/** Replay transports bring a new load without consuming the live plot. */
export function depositReplayHarvest(s: WorkshopSave, plot: "small" | "large", crop: CropId) {
  if (!CROPS.some((item) => item.id === crop)) return false;
  const c = farmCycle(s),
    amount = plot === "small" ? 6 : 12;
  c.grain += amount;
  c.stock[crop] += amount;
  return true;
}
export const GRAIN_PRICE = 45;
export const CROP_SALE_PRICE: Record<CropId, number> = { wheat: 45, corn: 65, sunflower: 85 };
export function sellFarmDelivery(s: WorkshopSave, loaded: number, delivered: number, crop?: CropId) {
  const c = farmCycle(s);
  if (
    !Number.isInteger(loaded) ||
    loaded < 1 ||
    loaded > 6 ||
    c.grain < loaded ||
    !Number.isInteger(delivered) ||
    delivered < 1 ||
    delivered > loaded
  )
    return false;
  if (crop) {
    if (!CROPS.some((item) => item.id === crop) || c.stock[crop] < loaded) return false;
    c.stock[crop] -= loaded;
  } else {
    let toRemove = loaded - Math.min(loaded, Math.max(0, c.grain - Object.values(c.stock).reduce((a, b) => a + b, 0)));
    for (const id of ["wheat", "corn", "sunflower"] as const) {
      const n = Math.min(toRemove, c.stock[id]);
      c.stock[id] -= n;
      toRemove -= n;
    }
  }
  c.grain -= loaded;
  c.deliveries++;
  s.coins += delivered * (crop ? CROP_SALE_PRICE[crop] : GRAIN_PRICE);
  advanceFarmCrop(s);
  return true;
}

export class FarmHarvest {
  x = 16;
  speed = 0;
  lowered = false;
  tank = 0;
  stored = 0;
  finished = false;
  trailerX = 22;
  trailerWait = 0;
  unloading = false;
  augerOpen = 0;
  private trailerTarget = 22;
  cells: boolean[] = Array(96).fill(false);
  constructor(readonly plot: "small" | "large") {}
  get end() {
    return this.plot === "small" ? 64 : 100;
  }
  get cutterX() {
    return this.x + 98 / 16;
  }
  get capacity() {
    return this.plot === "small" ? 3 : 4;
  }
  get total() {
    return this.plot === "small" ? 6 : 12;
  }
  get progress() {
    return this.cells.filter(Boolean).length / this.cells.length;
  }
  get canUnload() {
    return (
      !this.trailerWait &&
      Math.abs(this.x - this.trailerX) < 1.5 &&
      Math.abs(this.speed) < 0.2 &&
      !this.lowered &&
      this.tank > 0.01
    );
  }
  callTrailer() {
    if (
      this.finished ||
      this.unloading ||
      this.trailerWait ||
      this.lowered ||
      Math.abs(this.speed) >= 0.2 ||
      this.tank <= 0.01 ||
      this.canUnload
    )
      return false;
    this.trailerTarget = this.x;
    this.trailerWait = 3;
    return true;
  }
  action() {
    if (this.finished || this.unloading) return;
    if (this.canUnload) {
      this.unloading = true;
    } else this.lowered = !this.lowered;
  }
  step(dt: number, direction: number, brake = false) {
    dt = Math.max(0, Math.min(0.05, dt));
    if (this.unloading) {
      this.speed = 0;
      this.augerOpen = Math.min(1, this.augerOpen + dt * 1.4);
      if (this.augerOpen === 1) {
        const amount = Math.min(this.tank, (dt * this.capacity) / 3);
        this.tank -= amount;
        this.stored += amount;
        if (this.tank < 0.0001) {
          this.tank = 0;
          this.unloading = false;
        }
      }
      return;
    }
    this.augerOpen = Math.max(0, this.augerOpen - dt * 1.4);
    if (this.progress === 1 && this.tank === 0 && this.augerOpen === 0) {
      this.finished = true;
      this.speed = 0;
      return;
    }
    if (this.trailerWait) {
      this.trailerWait = Math.max(0, this.trailerWait - dt);
      if (!this.trailerWait) this.trailerX = this.trailerTarget;
    }
    if (this.finished) {
      this.speed = 0;
      return;
    }
    const target = brake ? 0 : Math.sign(direction) * (this.lowered ? 4.2 : 9);
    this.speed += Math.max(-dt * 5, Math.min(dt * 5, target - this.speed));
    // Keep the combine at the headland when reversing for another pass.  The
    // old limit placed it far back in the yard, away from the parcel.
    const before = this.cutterX;
    this.x = Math.max(21, Math.min(this.end + 8, this.x + this.speed * dt));
    if (!this.lowered || this.speed <= 0 || this.tank >= this.capacity - 0.001) return;
    for (let i = 0; i < this.cells.length; i++) {
      const x = 32 + ((i + 0.5) * (this.end - 32)) / this.cells.length;
      const portion = this.total / this.cells.length;
      if (!this.cells[i] && x >= before && x <= this.cutterX && this.tank + portion <= this.capacity + 0.001) {
        this.cells[i] = true;
        this.tank += portion;
      }
    }
  }
}

export class FarmDelivery {
  x = 0;
  speed = 0;
  lost = 0;
  finished = false;
  private spillClock = 0;
  private weatherClock = 0;
  /** Small mission beats turn the trip into more than holding the accelerator. */
  lightsOn = false;
  strapsChecked = false;
  constructor(
    readonly loaded: number,
    readonly route = 0,
  ) {}
  get end() {
    return [95, 125, 155][this.route] ?? 95;
  }
  get remaining() {
    return this.loaded - this.lost;
  }
  get rough() {
    return (
      (this.x > 24 && this.x < 41) || (this.x > 65 && this.x < 79) || (this.route > 0 && this.x > 100 && this.x < 113)
    );
  }
  get atShelter() {
    return this.x > 51 && this.x < 57 && Math.abs(this.speed) < 0.25;
  }
  get gust() {
    const exposed =
      (this.x > 17 && this.x < 29) || (this.x > 42 && this.x < 66) || (this.route > 0 && this.x > 88 && this.x < 118);
    return exposed ? Math.max(0, Math.sin(this.weatherClock * 3.2 + this.x * 0.34)) : 0;
  }
  action() {
    if (!this.lightsOn && this.x < 5 && Math.abs(this.speed) < 0.25) {
      this.lightsOn = true;
      return true;
    }
    if (!this.strapsChecked && this.atShelter) {
      this.strapsChecked = true;
      return true;
    }
    return false;
  }
  ground(x: number) {
    return x > 24 && x < 41
      ? -0.7 * Math.sin(((x - 24) / 17) * Math.PI * 3)
      : x > 65 && x < 79
        ? -1.3 * Math.sin(((x - 65) / 14) * Math.PI)
        : 0;
  }
  step(dt: number, direction: number, brake = false) {
    dt = Math.max(0, Math.min(0.05, dt));
    if (this.finished || !this.remaining) {
      this.speed = 0;
      return;
    }
    this.weatherClock += dt;
    // A crosswind steals a little momentum and makes the exposed road feel alive,
    // without turning a careful delivery into a random failure.
    const windDrag = this.gust * 1.15;
    const target = brake ? 0 : Math.sign(direction) * Math.max(3.8, 8 - windDrag);
    this.speed += Math.max(-dt * 6, Math.min(dt * 3, target - this.speed));
    this.x = Math.max(0, Math.min(this.end + 3, this.x + this.speed * dt));
    const windRisk = this.gust > 0.78 && Math.abs(this.speed) > 4.1;
    this.spillClock =
      (this.rough && Math.abs(this.speed) > 4.5) || windRisk ? this.spillClock + dt : Math.max(0, this.spillClock - dt);
    if (this.spillClock >= 0.7) {
      this.lost++;
      this.spillClock = 0;
    }
    if (this.x >= this.end - 1.5 && Math.abs(this.speed) < 0.2) this.finished = true;
  }
}
