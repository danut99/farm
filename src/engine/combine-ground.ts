import { farmApproachGround } from "./farm-approach";

// Wheel centres in the farm scene's tractor-art coordinate system, relative to
// the vehicle pivot. Both tyres touch y=0 on level ground.
const REAR = { x: -19, y: -32.5, r: 32.5 },
  FRONT = { x: 158.5, y: -60, r: 60 };
const SCALE = 0.014;

/** Align both wheel bottoms to the road, including when the combine faces left. */
export function combineGroundPose(x: number, facing: number, course: number) {
  const side = facing < 0 ? -1 : 1;
  const sample = (angle: number, w: typeof REAR) => {
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const wx = x + (side * w.x * c - w.y * s) * SCALE;
    const cy = (side * w.x * s + w.y * c) * SCALE;
    return { x: wx, centerY: cy, ground: farmApproachGround(wx, course), radius: w.r * SCALE };
  };
  const error = (angle: number) => {
    const a = sample(angle, REAR),
      b = sample(angle, FRONT);
    return b.centerY - a.centerY - (b.ground - a.ground - b.radius + a.radius);
  };
  let angle = 0;
  for (let i = 0; i < 12; i++) {
    const e = error(angle),
      derivative = (error(angle + 0.0001) - e) / 0.0001;
    if (Math.abs(derivative) < 1e-7) break;
    angle = Math.max(-0.8, Math.min(0.8, angle - e / derivative));
    if (Math.abs(e) < 1e-7) break;
  }
  const rear = sample(angle, REAR);
  return { angle, y: rear.ground - rear.centerY - rear.radius, rear, front: sample(angle, FRONT) };
}
