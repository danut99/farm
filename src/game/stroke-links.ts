import type { Doodle, Stroke } from "../engine/doodle";
import type { Pt } from "../engine/geom";

export interface StrokeEnd { stroke: number; end: 0 | 1; point: Pt }

export function openStrokeEnds(strokes: Stroke[], doodle: Doodle): StrokeEnd[] {
  // Recognition may fill a nearly completed U before its last side is drawn.
  // Keep those genuinely open ends available; fitted wheels remain independent.
  const closed = new Set(doodle.parts.filter(p => {
    const pts = strokes[p.stroke]?.pts;
    return p.kind === "wheel" || (p.closed && pts && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) <= .25);
  }).map(p => p.stroke));
  return strokes.flatMap((s, stroke): StrokeEnd[] => s.force === "wheel" || closed.has(stroke) || s.pts.length < 2 ? [] : [
    { stroke, end: 0, point: s.pts[0] }, { stroke, end: 1, point: s.pts[s.pts.length - 1] },
  ]);
}

export function nearestEnd(point: Pt, ends: StrokeEnd[], radius: number): StrokeEnd | null {
  let found: StrokeEnd | null = null, best = radius;
  for (const end of ends) {
    const distance = Math.hypot(end.point.x - point.x, end.point.y - point.y);
    if (distance <= best) { best = distance; found = end; }
  }
  return found;
}

/** Keep the original stroke's identity and colour; each gesture is one undo entry. */
export function joinStroke(strokes: Stroke[], drawn: Stroke, start: StrokeEnd | null, finish: StrokeEnd | null): { strokes: Stroke[]; changed: number } {
  if (!start && !finish) return { strokes: [...strokes, drawn], changed: strokes.length };
  const anchor = start ?? finish!;
  const base = strokes[anchor.stroke];
  const basePoints = anchor.end === 1 ? base.pts : base.pts.slice().reverse();
  const added = start ? drawn.pts : drawn.pts.slice().reverse();
  let pts = [...basePoints, ...added.slice(1)];
  let other: Stroke | undefined;
  if (start && finish && start.stroke !== finish.stroke) {
    other = strokes[finish.stroke];
    const tail = finish.end === 0 ? other.pts : other.pts.slice().reverse();
    pts = [...pts, ...tail.slice(1)];
  }
  const merged: Stroke = { ...base, pts };
  if (drawn.force === "body" || other?.force === "body") merged.force = "body";
  const removed = other ? finish!.stroke : -1;
  return {
    strokes: strokes.map((s, i) => i === anchor.stroke ? merged : s).filter((_, i) => i !== removed),
    changed: anchor.stroke - (removed >= 0 && removed < anchor.stroke ? 1 : 0),
  };
}
