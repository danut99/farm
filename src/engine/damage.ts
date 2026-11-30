import type { Suspension } from "./setup";
import type { Pt } from "./geom";

/** Visual damage in the original drawing's metre coordinates. Never changes fixtures. */
export interface Dent { stroke: number; x: number; y: number; nx: number; ny: number; depth: number; radius: number }
export interface WheelDamage { stroke: number; state: "loose" | "detached" }
export function cleanWheelDamage(value: unknown): WheelDamage[] {
  if (!Array.isArray(value)) return [];
  const result = new Map<number, WheelDamage>();
  for (const d of value) {
    if (!d || !Number.isInteger(d.stroke) || d.stroke < 0 || !["loose", "detached"].includes(d.state)) continue;
    if (result.get(d.stroke)?.state !== "detached") result.set(d.stroke, { stroke: d.stroke, state: d.state });
    if (result.size >= 64) break;
  }
  return [...result.values()];
}
export function wheelRepairCost(damage: readonly WheelDamage[] = []): number {
  return damage.reduce((sum, d) => sum + (d.state === "detached" ? 25 : 10), 0);
}
export function mountedWheelCount(doodle: { parts: { kind: string; stroke: number }[]; wheelDamage?: WheelDamage[] }): number {
  return doodle.parts.filter(p => p.kind === "wheel" && !doodle.wheelDamage?.some(d => d.stroke === p.stroke && d.state === "detached")).length;
}
export function cleanDamage(value: unknown): Dent[] {
  if (!Array.isArray(value)) return [];
  return value.filter((d): d is Dent => !!d && Number.isInteger(d.stroke) && d.stroke >= 0 &&
    [d.x, d.y, d.nx, d.ny, d.depth, d.radius].every(Number.isFinite) && d.depth > 0 && d.radius > 0)
    .slice(0, 24).map(d => {
      const length = Math.hypot(d.nx, d.ny) || 1;
      return { stroke: d.stroke, x: d.x, y: d.y, nx: d.nx / length, ny: d.ny / length,
        depth: Math.min(.3, d.depth), radius: Math.min(1, d.radius) };
    });
}
export function repairCost(damage: readonly Dent[] = []): number {
  return damage.length ? Math.min(60, 5 + Math.ceil(damage.reduce((sum, d) => sum + d.depth * 45, 0))) : 0;
}
export function dentOutline(outline: Pt[], dents: readonly Dent[], offset: Pt = { x: 0, y: 0 }): Pt[] {
  if (!dents.length || outline.length < 3) return outline;
  const result: Pt[] = [];
  const width = Math.max(...outline.map(p => p.x)) - Math.min(...outline.map(p => p.x));
  const height = Math.max(...outline.map(p => p.y)) - Math.min(...outline.map(p => p.y));
  const limit = Math.min(.32, Math.min(width, height) * .22);
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / .07));
    for (let j = 0; j < steps; j++) {
      const x = a.x + (b.x - a.x) * j / steps, y = a.y + (b.y - a.y) * j / steps;
      let dx = 0, dy = 0;
      for (const d of dents) {
        const r = Math.hypot(x + offset.x - d.x, y + offset.y - d.y) / d.radius;
        if (r >= 1) continue;
        const amount = d.depth * (1 - r * r) ** 2;
        dx += d.nx * amount; dy += d.ny * amount;
      }
      const scale = Math.min(1, limit / (Math.hypot(dx, dy) || 1));
      result.push({ x: x + dx * scale, y: y + dy * scale });
    }
  }
  return result;
}

/** Protection is strongest along suspension travel; frontal crashes still hurt. */
export function axleProtection(suspension: Suspension, vertical: number, loadRatio: number, radius: number) {
  const travel = Math.max(0, Math.min(1, vertical)) ** 4;
  const load = Math.max(0, Math.min(.6, loadRatio));
  const terrain = suspension === "trail" ? 1 + .45 * travel : suspension === "cargo" ? 1.12 + .18 * travel : 1;
  const loaded = suspension === "cargo" ? 1 + load * .35 : 1 / (1 + load * .25);
  const wheel = Math.max(.9, Math.min(1.1, radius / .5));
  return terrain * loaded * wheel;
}
