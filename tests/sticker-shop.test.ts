import { expect, it, vi } from "vitest";
import { buySticker, buyGlow, buyGlowEffect } from "../src/game/economy";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { canUseAppearance, DEFAULT_APPEARANCE, STICKERS, GLOWS, cleanAppearance } from "../src/engine/appearance";

it("requires payment even after all missions, charges once and allows owned vinyls", () => {
  const s = loadWorkshop();
  s.ownedStickers = [];
  s.completed = ["order-mill-journey-v1"];
  const item = STICKERS[0];
  const look = { ...DEFAULT_APPEARANCE, sticker: item.id };
  expect(canUseAppearance(look, s.completed, s.ownedStickers)).toBe(false);
  s.coins = item.price - 1;
  expect(buySticker(s, item.id)).toBe(false);
  expect(s.coins).toBe(item.price - 1);
  s.coins = item.price + 50;
  expect(buySticker(s, item.id)).toBe(true);
  expect(s.coins).toBe(50);
  expect(canUseAppearance(look, [], s.ownedStickers)).toBe(true);
  expect(buySticker(s, item.id)).toBe(false);
  expect(buySticker(s, "unknown")).toBe(false);
  expect(s.coins).toBe(50);
});

it("requires purchasing neon, rejects insufficient funds and duplicate purchases", () => {
  const s = loadWorkshop();
  s.ownedGlows = [];
  const glow = GLOWS[0];
  const look = { ...DEFAULT_APPEARANCE, glow: glow.color };
  expect(canUseAppearance(look, Array(10).fill("mission"), [], [])).toBe(false);
  s.coins = glow.price - 1;
  expect(buyGlow(s, glow.color)).toBe(false);
  expect(s.coins).toBe(glow.price - 1);
  s.coins = glow.price;
  expect(buyGlow(s, glow.color)).toBe(true);
  expect(s.coins).toBe(0);
  expect(canUseAppearance(look, [], [], s.ownedGlows)).toBe(true);
  expect(buyGlow(s, glow.color)).toBe(false);
  expect(buyGlow(s, "unknown")).toBe(false);
  expect(s.ownedGlows).toEqual([glow.color]);
});

it("purchases effects separately and preserves owned colors and effects on reload", () => {
  let stored: string | null = null;
  vi.stubGlobal("localStorage", {getItem: () => stored, setItem: (_key: string, value: string) => { stored = value; }});
  try {
    const s = loadWorkshop();
    const a = cleanAppearance({...DEFAULT_APPEARANCE, glow: GLOWS[0].color, glowSecondary: GLOWS[1].color, glowEffect: "dual"});
    s.coins = 1000;
    expect(buyGlowEffect(s, "unknown")).toBe(false);
    expect(buyGlowEffect(s, "steady")).toBe(false);
    expect(buyGlowEffect(s, "dual")).toBe(true);
    expect(s.coins).toBe(820);
    expect(buyGlowEffect(s, "dual")).toBe(false);
    expect(canUseAppearance(a, [], [], [], s.ownedGlowEffects)).toBe(false);
    buyGlow(s, GLOWS[0].color); buyGlow(s, GLOWS[1].color);
    expect(canUseAppearance(a, [], [], s.ownedGlows, [])).toBe(false);
    expect(canUseAppearance(a, [], [], s.ownedGlows, s.ownedGlowEffects)).toBe(true);
    s.inventions.push({id: "car", name: "Car", strokes: [], history: {}, appearance: a});
    expect(saveWorkshop(s)).toBe(true);
    const loaded = loadWorkshop();
    expect(loaded.ownedGlowEffects).toEqual(["dual"]);
    expect(loaded.inventions[0].appearance).toEqual(a);
    loaded.coins = 0;
    expect(buyGlowEffect(loaded, "wave")).toBe(false);
    expect(loaded.coins).toBe(0);
    expect(cleanAppearance({glowEffect: "invalid", glowSecondary: "red"})).toMatchObject({glowEffect: "steady", glowSecondary: ""});
  } finally { vi.unstubAllGlobals(); }
});
