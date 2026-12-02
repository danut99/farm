import { FARM_PALETTE as P } from "./farm-palette";

/** Row zero is the foreground pass; each subsequent pass lies farther up the field. */
export function fieldDepth(height: number, lane: number, rows: number, back = 0.6, front = 0.95) {
  const depth = Math.max(0, Math.min(1, (rows - lane) / rows));
  return height * (back + (front - back) * depth ** 1.15);
}

export function farmParcelShape(x: number, width: number, back: number, front: number) {
  const depth = front - back;
  return `M${x - 12} ${front - 5}C${x + width * 0.1} ${front - depth * 0.38} ${x + width * 0.22} ${back + 22} ${x + width * 0.28} ${back + 4}C${x + width * 0.5} ${back - 10} ${x + width * 0.75} ${back + 13} ${x + width * 0.96} ${back + 2}Q${x + width * 0.98} ${back + depth * 0.4} ${x + width + 12} ${front - 3}C${x + width * 0.7} ${front + 9} ${x + width * 0.3} ${front - 8} ${x - 12} ${front - 5}Z`;
}

export function farmFieldProjection(x: number, width: number, back: number, front: number, y: number) {
  const depth = Math.max(0, Math.min(1, (y - back) / (front - back)));
  const left = x + width * 0.28 * (1 - depth),
    right = x + width * (1 - 0.04 * (1 - depth));
  const scale = (right - left) / width;
  return { scale, offset: left - x * scale };
}

export function farmGrassPattern() {
  return `<pattern id="soil-meadow" width="87" height="42" patternUnits="userSpaceOnUse"><rect width="87" height="42" fill="${P.grass}"/><path d="M12 30q-1-8-6-10m6 10 5-12m35-5-3-7m3 7 4-9m18 27-3-6m3 6 3-8" stroke="${P.grassShade}" stroke-width="1.5" fill="none" opacity=".6"/><path d="M31 35h5m-17-26h3m51 12h4" stroke="${P.grassLight}" stroke-width="1.5"/></pattern>`;
}
