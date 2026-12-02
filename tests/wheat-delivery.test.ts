import { expect, it } from "vitest";
import { WheatDelivery } from "../src/engine/wheat-delivery";
import { cleanFarmCycle, sellFarmDelivery } from "../src/engine/farm-cycle";
import { loadWorkshop } from "../src/game/garage";
function loaded() {
  const s = new WheatDelivery();
  s.action();
  for (let i = 0; i < 200; i++) s.step(1 / 60, 0);
  return s;
}
it("loads at the barn before driving and unloads only stopped at the mill", () => {
  const s = new WheatDelivery();
  s.step(0.1, 1);
  expect(s.x).toBe(8);
  expect(s.bags).toHaveLength(0);
  s.action();
  s.step(0.1, 1);
  expect(s.bags).toHaveLength(0);
  const d = loaded();
  expect(d.onboard).toBe(3);
  d.action();
  expect(d.phase).toBe("drive");
  d.x = 140;
  d.speed = 2;
  d.action();
  expect(d.phase).toBe("drive");
  d.speed = 0;
  d.action();
  expect(d.phase).toBe("unload");
  for (let i = 0; i < 160; i++) d.step(1 / 60, 1);
  expect(d.phase).toBe("finished");
  expect(d.x).toBe(140);
});
it("keeps all sacks with careful driving, but full throttle loses cargo", () => {
  const careful = loaded(),
    reckless = loaded();
  for (let i = 0; i < 6000 && careful.x < 138; i++) careful.step(1 / 60, careful.speed < 3.5 ? 1 : 0);
  for (let i = 0; i < 3000 && reckless.x < 138; i++) reckless.step(1 / 60, 1);
  expect(careful.x).toBeGreaterThan(137);
  expect(careful.onboard).toBe(3);
  expect(reckless.onboard).toBeLessThan(3);
});
it("recovers fallen sacks only while stopped nearby", () => {
  const s = loaded();
  s.bags[0].droppedX = 40;
  s.x = 40;
  s.speed = 2;
  s.action();
  expect(s.onboard).toBe(2);
  s.speed = 0;
  s.action();
  expect(s.onboard).toBe(3);
  expect(s.bags[0].bounce).toBe(0);
});
it("sells wheat only and leaves other crops intact", () => {
  const s = loadWorkshop();
  s.farmCycle = cleanFarmCycle({ grain: 12, stock: { wheat: 6, corn: 4, sunflower: 2 } });
  const coins = s.coins;
  expect(sellFarmDelivery(s, 6, 4, "wheat")).toBe(true);
  expect(s.coins).toBe(coins + 180);
  expect(s.farmCycle.stock).toEqual({ wheat: 0, corn: 4, sunflower: 2 });
  expect(s.farmCycle.grain).toBe(6);
  expect(sellFarmDelivery(s, 1, 1, "wheat")).toBe(false);
});

it("accepts all three crops at the mill without selling a different stock", () => {
  for (const crop of ["wheat", "corn", "sunflower"] as const) {
    const s = loadWorkshop();
    s.farmCycle = cleanFarmCycle({ grain: 18, stock: { wheat: 6, corn: 6, sunflower: 6 } });
    const coins = s.coins;
    expect(sellFarmDelivery(s, 6, 5, crop)).toBe(true);
    expect(s.farmCycle.stock[crop]).toBe(0);
    for (const other of ["wheat", "corn", "sunflower"] as const)
      if (other !== crop) expect(s.farmCycle.stock[other]).toBe(6);
    expect(s.farmCycle.grain).toBe(12);
    expect(s.coins).toBe(coins + 5 * { wheat: 45, corn: 65, sunflower: 85 }[crop]);
  }
});
