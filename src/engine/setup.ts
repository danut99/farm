export type Suspension = "road" | "trail" | "cargo";
export type Gearing = "balanced" | "work" | "sport";
export type Engine = "i3" | "i4" | "v6" | "v8";
export const ENGINES: Record<Engine, { name: string; torque: number; speed: number; price: number; description: string }> = {
  i3: { name: "I3 · 3 cilindri în linie", torque: 1, speed: 1, price: 0, description: "Motorul de început. Echilibrat pentru primele comenzi." },
  i4: { name: "I4 · 4 cilindri în linie", torque: 1.18, speed: 0.96, price: 140, description: "Mai multă forță la deal, cu puțin mai puțină viteză." },
  v6: { name: "V6 · 6 cilindri", torque: 0.94, speed: 1.22, price: 220, description: "Reglat pentru viteză. Mai rapid pe drept, mai puțină forță la urcare." },
  v8: { name: "V8 · 8 cilindri", torque: 1.4, speed: 0.85, price: 320, description: "Reglat pentru sarcini grele. Mult cuplu, viteză de lucru mai mică." },
};
export interface Setup { utility?: boolean; nitro?: boolean; gearing: Gearing; suspension: Suspension; engine?: Engine }
export const DEFAULT_SETUP: Setup = { gearing: "balanced", suspension: "road" };
export function mechanics(level = 0, setup: Setup = DEFAULT_SETUP) {
  const gear = setup.gearing === "work" ? { torque: 1.25, speed: 0.82 } : setup.gearing === "sport" ? { torque: 0.88, speed: 1.18 } : { torque: 1, speed: 1 };
  const engine = ENGINES[setup.engine ?? "i3"];
  return {
    torque: (1 + Math.min(3, Math.max(0, level)) * 0.15) * gear.torque * engine.torque,
    speed: gear.speed * engine.speed,
    hz: setup.suspension === "trail" ? 4.5 : setup.suspension === "cargo" ? 8 : 6,
    damping: setup.suspension === "trail" ? 0.65 : setup.suspension === "cargo" ? 0.95 : 0.75,
  };
}
