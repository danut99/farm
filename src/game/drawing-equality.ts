import type { Stroke } from "../engine/doodle";

/** Compare at the same precision used by draft storage, not JSON property order. */
export function sameDrawing(a: Stroke[], b: Stroke[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((stroke, i) => {
    const other = b[i];
    return stroke.color === other.color && stroke.force === other.force &&
      stroke.pts.length === other.pts.length && stroke.pts.every((p, j) =>
        Math.round(p.x * 100) === Math.round(other.pts[j].x * 100) &&
        Math.round(p.y * 100) === Math.round(other.pts[j].y * 100));
  });
}
