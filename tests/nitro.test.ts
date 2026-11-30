import { expect, it } from "vitest";
import { Sim, STEP } from "../src/engine/sim";
import { buildDoodle } from "../src/engine/doodle";
import { STARTERS } from "../src/engine/starters";
import { DEFAULT_SETUP } from "../src/engine/setup";
import { buyNitro, NITRO_PRICE } from "../src/game/economy";
import { loadWorkshop } from "../src/game/garage";
import { TEST_TRACK } from "../src/engine/missions";
const make = () => new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes), {setup: {...DEFAULT_SETUP, nitro: true}});
it("boost increases forward progress and consumes only its limited reserve", () => {
  const normal = make(), boosted = make();
  for (let i = 0; i < 60; i++) { normal.step(1); boosted.step(1, true); }
  expect(boosted.lead!.getPosition().x).toBeGreaterThan(normal.lead!.getPosition().x);
  expect(boosted.nitroRemaining).toBeCloseTo(2);
  expect(boosted.nitroActive).toBe(true);
  boosted.step(1);
  expect(boosted.nitroActive).toBe(false);
  expect(boosted.nitroRemaining).toBeCloseTo(2);
  boosted.nitroRemaining = STEP / 2;
  boosted.step(1, true); boosted.step(1, true);
  expect(boosted.nitroRemaining).toBe(0);
  expect(boosted.nitroActive).toBe(false);
  expect(make().nitroRemaining).toBe(3);
});
it("does not consume nitro in reverse, at rest, or after the run ends", () => {
  const sim = make();
  sim.step(0, true); sim.step(-1, true);
  expect(sim.nitroRemaining).toBe(3);
  sim.finished = true; sim.step(1, true);
  expect(sim.nitroActive).toBe(false);
  expect(sim.nitroRemaining).toBe(3);
  sim.finished = false; sim.fell = true; sim.step(1, true);
  expect(sim.nitroActive).toBe(false);
  expect(sim.nitroRemaining).toBe(3);
});

it("nitro is unavailable by default and requires a single paid purchase", () => {
  const locked = new Sim(TEST_TRACK, buildDoodle(STARTERS[0].strokes));
  locked.step(1, true);
  expect(locked.nitroActive).toBe(false);
  expect(locked.nitroRemaining).toBe(0);
  const save = loadWorkshop(); save.coins = NITRO_PRICE - 1;
  expect(buyNitro(save)).toBe(false);
  expect(save.nitroOwned).not.toBe(true);
  save.coins = NITRO_PRICE + 20;
  expect(buyNitro(save)).toBe(true);
  expect(save.coins).toBe(20);
  expect(save.setup.nitro).not.toBe(true);
  expect(buyNitro(save)).toBe(false);
  expect(save.coins).toBe(20);
});
