import { farmOwned } from "./farm-contracts";
import type { WorkshopSave } from "./workshop-save";

export type HayJob = "mower" | "rake" | "baler";
export type HayStage = "grass" | "cut" | "raked" | "baled";
export interface HaySave {
  stage: HayStage;
  bales: number;
  storedBales: number;
  cycles: number;
}
export const HAY_JOBS: { id: HayJob; title: string; description: string; reward: number }[] = [
  {
    id: "mower",
    title: "Cositul pajiștii",
    description: "Cuplă cositoarea și taie iarba de pe cele trei fâșii.",
    reward: 0,
  },
  { id: "rake", title: "Adunăm fânul", description: "Cuplă grebla și adună iarba tăiată în brazde.", reward: 0 },
  { id: "baler", title: "Primii baloți", description: "Cuplă balotiera și strânge brazdele în baloți.", reward: 0 },
];
export function cleanHay(raw: unknown): HaySave {
  const v = (raw && typeof raw === "object" ? raw : {}) as Partial<HaySave>;
  const count = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);
  return {
    stage: v.stage === "cut" || v.stage === "raked" || v.stage === "baled" ? v.stage : "grass",
    bales: count(v.bales),
    storedBales: count(v.storedBales),
    cycles: count(v.cycles),
  };
}
export function hayReady(save: WorkshopSave, job: HayJob) {
  if (!farmOwned(save, job)) return false;
  const stage = save.hay?.stage ?? "grass";
  return job === "mower"
    ? stage === "grass" || (stage === "baled" && !save.hay?.bales)
    : job === "rake"
      ? stage === "cut"
      : stage === "raked";
}
export function deliverHay(save: WorkshopSave, amount = save.hay?.bales ?? 0) {
  const hay = save.hay;
  if (hay?.stage !== "baled" || hay.bales < 1) return false;
  if (!Number.isInteger(amount) || amount < 1 || amount > hay.bales) return false;
  hay.storedBales = (hay.storedBales ?? 0) + amount;
  hay.bales -= amount;
  return true;
}
export function sellHayBales(save: WorkshopSave) {
  if (!save.hay || save.hay.storedBales < 3) return false;
  save.hay.storedBales -= 3;
  save.coins += 180;
  return true;
}
export function depositReplayBales(save: WorkshopSave, bales: number) {
  if (!Number.isInteger(bales) || bales < 1) return false;
  const hay = (save.hay ??= cleanHay(null));
  hay.storedBales = (hay.storedBales ?? 0) + bales;
  return true;
}
export function completeHay(save: WorkshopSave, job: HayJob, bales: number) {
  if (!hayReady(save, job) || !Number.isInteger(bales) || bales < 0 || (job === "baler" && bales !== 6)) return false;
  const hay = (save.hay ??= cleanHay(null));
  hay.stage = job === "mower" ? "cut" : job === "rake" ? "raked" : "baled";
  if (job === "baler") {
    hay.bales += bales;
    hay.cycles++;
  }
  return true;
}

/** Three passes across a meadow. Cells are changed only while the tool is down and moving. */
export class HayMission {
  readonly cells = Array.from({ length: 3 }, () => Array<boolean>(48).fill(false));
  readonly bales: { lane: number; cell: number }[] = [];
  lane = 0;
  x = 0;
  speed = 0;
  facing = 1;
  attached = false;
  lowered = false;
  finished = false;
  constructor(readonly job: HayJob) {}
  get progress() {
    return this.cells.flat().filter(Boolean).length / 144;
  }
  get canTurn() {
    return !this.finished;
  }
  get canFinish() {
    return this.progress === 1 && !this.lowered && Math.abs(this.speed) < 0.1;
  }
  action() {
    if (this.finished) return;
    if (!this.attached) {
      if (Math.abs(this.speed) < 0.1) this.attached = true;
      return;
    }
    if (this.canFinish) {
      this.finished = true;
      return;
    }
    this.lowered = !this.lowered;
  }
  turn() {
    if (!this.canTurn) return false;
    this.speed = 0;
    if (this.x < 1 || this.x > 47) {
      const next = this.cells.findIndex((row) => row.includes(false));
      if (next >= 0) this.lane = next;
    }
    this.facing = -this.facing;
    return true;
  }
  step(dt: number, direction: number, brake = false) {
    dt = Math.max(0, Math.min(0.05, dt));
    if (this.finished || !this.attached) {
      this.speed = 0;
      return;
    }
    const target = brake ? 0 : Math.sign(direction) * (this.lowered ? 4 : 7);
    this.speed += Math.max(-dt * 6, Math.min(dt * 6, target - this.speed));
    if (this.lowered && this.speed * this.facing < 0) {
      this.speed = 0;
      return;
    }
    const old = this.x;
    this.x = Math.max(0, Math.min(48, this.x + this.speed * dt));
    if (this.x === 0 || this.x === 48) this.speed = 0;
    if (!this.attached || !this.lowered || (this.x - old) * this.facing <= 0) return;
    const row = this.cells[this.lane];
    for (let i = 0; i < 48; i++) {
      const center = i + 0.5;
      if (center >= Math.min(old, this.x) && center <= Math.max(old, this.x)) row[i] = true;
    }
    if (this.job === "baler")
      for (let block = 0; block < 2; block++) {
        const slice = row.slice(block * 24, (block + 1) * 24);
        if (slice.every(Boolean) && !this.bales.some((b) => b.lane === this.lane && Math.floor(b.cell / 24) === block))
          this.bales.push({ lane: this.lane, cell: this.facing > 0 ? (block + 1) * 24 - 1 : block * 24 });
      }
  }
}
