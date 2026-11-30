import { expect, it } from "vitest";
import { nitroMount } from "../src/game/cosmetics";

it("mounts on the sloping rear edge rather than the bounding-box corner", () => {
  const body = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 2, y: 2 }];
  expect(nitroMount([body])).toEqual({ x: 1.5, y: 1.5 });
  const translated = body.map(p => ({ x: p.x + 10, y: p.y - 7 }));
  expect(nitroMount([translated])).toEqual({ x: 11.5, y: -5.5 });
});
it("uses the main chassis instead of a tiny separate piece", () => {
  const main = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 }];
  const small = [{ x: -5, y: 0 }, { x: -4.9, y: 0 }, { x: -5, y: 0.1 }];
  expect(nitroMount([small, main])).toEqual({ x: 0, y: 1.5 });
  expect(nitroMount([])).toBeNull();
});
