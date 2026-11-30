import { afterEach, describe, expect, it, vi } from "vitest";
import { loadWorkshop, saveWorkshop } from "../src/game/garage";
import { payout } from "../src/game/economy";

describe("repeat mission payments", () => {
  afterEach(() => vi.unstubAllGlobals());
  function storage() {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => values.get(k) ?? null, setItem: (k: string, v: string) => values.set(k, v) });
  }
  it("pays every success, reserves reputation for first completion and pays one bonus for both improvements", () => {
    storage(); const s = loadWorkshop();
    expect(payout(s, "road", 1, 30)).toEqual({ amount: 170, reputation: 20, first: true, recordBonus: 0 });
    expect(payout(s, "road", 1, 31)).toEqual({ amount: 40, reputation: 0, first: false, recordBonus: 0 });
    expect(payout(s, "road", 2, 25)).toEqual({ amount: 100, reputation: 0, first: false, recordBonus: 50 });
    expect(payout(s, "road", 2, 25).recordBonus).toBe(0);
    expect(s.completed).toEqual(["road"]);
  });
  it("preserves independent best stars and time and never repays the same record after reload", () => {
    storage(); const s = loadWorkshop();
    payout(s, "road", 2, 20);
    expect(payout(s, "road", 3, 22).recordBonus).toBe(50);
    expect(s.missionRecords?.road).toEqual({ time: 20, stars: 3 });
    saveWorkshop(s);
    const restored = loadWorkshop();
    expect(payout(restored, "road", 3, 22).recordBonus).toBe(0);
    expect(payout(restored, "road", 2, 19).recordBonus).toBe(50);
    expect(restored.missionRecords?.road).toEqual({ time: 19, stars: 3 });
  });
  it("uses an existing player's record for migration and compares displayed hundredths", () => {
    storage(); const s = loadWorkshop(); s.completed = ["road"];
    expect(payout(s, "road", 3, 20, { time: 19, stars: 3 }).recordBonus).toBe(0);
    expect(payout(s, "road", 3, 18.999).recordBonus).toBe(0);
    expect(payout(s, "road", 3, 18.98).recordBonus).toBe(50);
  });
  it("keeps an unlimited earning path after all six first-completion rewards are spent", () => {
    storage(); const s = loadWorkshop(); s.completed = ["one", "two", "three", "four", "five", "six"]; s.coins = 0;
    for (let i = 0; i < 6; i++) payout(s, "one", 1, 30);
    expect(s.coins).toBe(240);
    expect(s.completed).toHaveLength(6);
  });
});
