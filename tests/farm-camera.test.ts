import { expect, it } from "vitest";
import { farmFieldCamera, farmFollowCamera, farmRevealCamera, farmCenterCamera } from "../src/game/farm-camera";
import { farmBackgroundRoadY, farmLandscapeTrees } from "../src/game/farm-palette";

it("frames both desktop fields with enough room for the headlands", () => {
  for (const viewport of [1024, 1366, 1920])
    for (const end of [64, 100]) {
      const view = farmFieldCamera(viewport, 32, end, 32);
      expect(view.fits).toBe(true);
      expect(32 * 32 - view.camera).toBeGreaterThanOrEqual(399);
      expect(end * 32 - view.camera).toBeLessThanOrEqual(view.viewWidth - 399);
      expect(view.camera + view.viewWidth).toBeLessThanOrEqual(view.worldWidth);
    }
});

it("reveals a fast-moving rig and a turned implement in the same frame", () => {
  for (const [left, right] of [
    [1500, 1720],
    [400, 710],
  ]) {
    const camera = farmRevealCamera(900, left, right, 700, 4000, 20);
    expect(left - camera).toBeGreaterThanOrEqual(20);
    expect(right - camera).toBeLessThanOrEqual(680);
  }
  expect(farmRevealCamera(900, 1100, 1300, 700, 4000)).toBe(900);
});

it("keeps the rig in the center while travelling and reveals a new location immediately", () => {
  for (const center of [1000, 1300, 2400]) {
    const camera = farmCenterCamera(center, 700, 4000);
    expect(center - camera).toBe(350);
  }
  expect(farmCenterCamera(30, 700, 4000)).toBe(0);
});

it("keeps roadside tree roots away from the road and the farm driveway", () => {
  for (const width of [364, 1374, 2816])
    for (const edge of [250, 400, 700]) {
      const size = Math.min(1.05, edge / 330, width / 550);
      for (const tree of farmLandscapeTrees(width, edge, size)) {
        expect(farmBackgroundRoadY(tree.x, width, edge) - tree.y).toBeGreaterThanOrEqual(
          Math.max(7, size * 11) / 2 + 13.9,
        );
        expect(tree.x < width * 0.77 - 65 * size || tree.x > width * 0.77 + 165 * size).toBe(true);
      }
    }
});

it("keeps a readable mobile view and only pans after the tractor leaves the central area", () => {
  const view = farmFieldCamera(390, 32, 100, 32);
  expect(view.fits).toBe(false);
  expect(view.zoom).toBe(0.55);
  const camera = 900,
    center = camera + view.viewWidth * 0.5;
  expect(farmFollowCamera(camera, center, view.viewWidth, view.worldWidth)).toBe(camera);
  expect(farmFollowCamera(camera, camera + view.viewWidth * 0.9, view.viewWidth, view.worldWidth)).toBeGreaterThan(
    camera,
  );
  expect(farmFollowCamera(camera, camera + view.viewWidth * 0.1, view.viewWidth, view.worldWidth)).toBeLessThan(camera);
});
