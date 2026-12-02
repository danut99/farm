import { afterEach, expect, it, vi } from "vitest";
import { loadWorkshop, saveWorkshop, WORKSHOP_SAVE_VERSION } from "../src/game/garage";
afterEach(() => vi.unstubAllGlobals());

function stubStorage(initial: Record<string, string> = {}) {
  const storage = new Map(Object.entries(initial));
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  });
  return storage;
}

it("stamps the workshop save with its version and reads it back", () => {
  const storage = stubStorage();
  const save = loadWorkshop();
  save.coins = 42;
  expect(saveWorkshop(save)).toBe(true);
  expect(JSON.parse(storage.get("rivet-island:workshop:v1")!).version).toBe(WORKSHOP_SAVE_VERSION);
  expect(loadWorkshop().coins).toBe(42);
});

it("never overwrites a workshop save written by a newer version", () => {
  const newer = JSON.stringify({ version: WORKSHOP_SAVE_VERSION + 1, inventions: [], coins: 999 });
  const storage = stubStorage({ "rivet-island:workshop:v1": newer });
  const save = loadWorkshop();
  expect(save.coins).toBe(0);
  expect(saveWorkshop(save)).toBe(false);
  expect(storage.get("rivet-island:workshop:v1")).toBe(newer);
});

it("migrates farm progress and removes saved drawings from legacy saves", () => {
  const storage = stubStorage({
    "rivet-island:workshop:v1": JSON.stringify({
      inventions: [{ id: "old-car", name: "Old car", strokes: [] }],
      selected: "old-car",
      completed: ["farm-orchard-disc-v1", "legacy-course"],
      farmEquipment: ["disc"],
      harvestCompleted: ["small"],
      coins: 75,
    }),
  });
  const save = loadWorkshop();
  expect(save).toMatchObject({
    completed: ["farm-orchard-disc-v1"],
    farmEquipment: ["disc"],
    harvestCompleted: ["small"],
    coins: 75,
  });
  expect("inventions" in save).toBe(false);
  expect(saveWorkshop(save)).toBe(true);
  const persisted = JSON.parse(storage.get("rivet-island:workshop:v1")!);
  expect(persisted.version).toBe(WORKSHOP_SAVE_VERSION);
  expect(persisted.inventions).toBeUndefined();
});
