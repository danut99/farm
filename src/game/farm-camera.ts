/** Fit the whole plot when it remains readable; small screens use one shared world camera. */
export function farmFieldCamera(viewportWidth: number, start: number, end: number, ppm: number) {
  const span = (end - start) * ppm + 800;
  const minimumZoom = viewportWidth < 720 ? 0.55 : 0.32;
  const zoom = Math.min(1, Math.max(minimumZoom, viewportWidth / span));
  const viewWidth = viewportWidth / zoom;
  const worldWidth = Math.max((end + 24) * ppm, end * ppm + viewWidth * 0.25);
  return {
    zoom,
    viewWidth,
    worldWidth,
    fits: viewWidth >= span - 0.01,
    camera: Math.max(0, ((start + end) * ppm) / 2 - viewWidth / 2),
  };
}

/** Leave the camera still while the tractor is inside the middle of the view. */
export function farmFollowCamera(camera: number, tractorX: number, viewWidth: number, worldWidth: number) {
  const left = camera + viewWidth * 0.24,
    right = camera + viewWidth * 0.76;
  const target =
    tractorX < left ? tractorX - viewWidth * 0.24 : tractorX > right ? tractorX - viewWidth * 0.76 : camera;
  return Math.max(0, Math.min(worldWidth - viewWidth, target));
}

/** Hard visibility boundary: reveal the whole rig immediately, including its implement. */
export function farmRevealCamera(
  camera: number,
  left: number,
  right: number,
  viewWidth: number,
  worldWidth: number,
  margin = 20,
) {
  const target =
    left < camera + margin ? left - margin : right > camera + viewWidth - margin ? right - viewWidth + margin : camera;
  return Math.max(0, Math.min(Math.max(0, worldWidth - viewWidth), target));
}

export function farmCenterCamera(center: number, viewWidth: number, worldWidth: number) {
  return Math.max(0, Math.min(Math.max(0, worldWidth - viewWidth), center - viewWidth / 2));
}
