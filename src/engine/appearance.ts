export interface Appearance {
  sticker: string;
  glow: string;
  glowEffect?: string;
  glowSecondary?: string;
  x: number; y: number; size: number; angle: number;
}
export const DEFAULT_APPEARANCE: Appearance = { sticker: "", glow: "", x: 0.5, y: 0.65, size: 0.25, angle: 0 };
export const STICKERS = [
  { id: "mill", name: "Heatwave", price: 100 },
  { id: "post", name: "Night Fang", price: 140 },
  { id: "bridge", name: "Neon Claw", price: 160 },
  { id: "cargo", name: "Blacklist 01", price: 220 },
  { id: "leaf", name: "Venom", price: 200 },
  { id: "bolt", name: "Overdrive", price: 180 },
];
export const GLOWS = [
  { color: "#ffbf47", name: "Chihlimbar", price: 120 },
  { color: "#51d9d0", name: "Turcoaz", price: 160 },
  { color: "#ff80bd", name: "Roz", price: 180 },
  { color: "#ae92ff", name: "Violet", price: 220 },
];
export const GLOW_EFFECTS = [
  { id: "steady", name: "Fix", price: 0, description: "Lumina clasica, mereu aprinsa." },
  { id: "dual", name: "Neon dublu", price: 180, description: "Doua culori, fata si spate." },
  { id: "wave", name: "Unda de lumina", price: 240, description: "Lumina se deplaseaza de-a lungul inventiei." },
  { id: "pulse", name: "Puls de energie", price: 280, description: "Pulseaza mai intens cand accelerezi." },
];
export function cleanAppearance(value?: Partial<Appearance>): Appearance {
  const num = (v: unknown, def: number, min: number, max: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
  return {
    glowEffect: GLOW_EFFECTS.some(e => e.id === value?.glowEffect) ? value!.glowEffect : "steady",
    glowSecondary: GLOWS.some(g => g.color === value?.glowSecondary) ? value!.glowSecondary : "",
    sticker: STICKERS.some(s => s.id === value?.sticker) ? value!.sticker! : "",
    glow: GLOWS.some(g => g.color === value?.glow) ? value!.glow! : "",
    x: num(value?.x, .5, .1, .9), y: num(value?.y, .65, .1, .9), size: num(value?.size, .25, .12, .5), angle: num(value?.angle, 0, -180, 180),
  };
}
export function canUseAppearance(a: Appearance, _completed: string[], ownedStickers: string[] = [], ownedGlows: string[] = [], ownedGlowEffects: string[] = []) {
  const sticker = STICKERS.find(s => s.id === a.sticker);
  const glow = GLOWS.find(g => g.color === a.glow);
  return (!a.glowEffect || a.glowEffect === "steady" || ownedGlowEffects.includes(a.glowEffect)) && (!a.glowSecondary || ownedGlows.includes(a.glowSecondary)) && (!a.sticker || !!sticker && ownedStickers.includes(sticker.id)) && (!a.glow || !!glow && ownedGlows.includes(glow.color));
}

