import { pointInRing } from "./geom";
import { STICK, type Doodle } from "./doodle";

/** Find an open bed in either a separate drawn trailer or a utility chassis. */
export function cargoTrailer(d: Doodle, allowIntegrated = d.utility === true) {
  const solids = d.parts.filter(p => p.kind === "body" || p.kind === "stick");
  if (!solids.length) return null;
  const groups = [...new Set(solids.map(p => p.group))];
  const tractor = solids.reduce((a, b) => Math.max(...a.outline.map(p => p.x)) > Math.max(...b.outline.map(p => p.x)) ? a : b);
  for (const group of groups) {
    if (group === tractor.group && !allowIntegrated) continue;
    const members = solids.filter(p => p.group === group);
    if (!d.parts.some(p => p.kind === "wheel" && p.group === group && !d.wheelDamage?.some(w => w.stroke === p.stroke && w.state === "detached"))) continue;
    const points = members.flatMap(p => p.outline);
    const candidates: {minX: number; maxX: number; floor: number}[] = [];
    for (const part of members) {
      const bottom = Math.max(...part.outline.map(p => p.y));
      for (let i = 0; i < part.outline.length - (part.closed ? 0 : 1); i++) {
        const a = part.outline[i], b = part.outline[(i + 1) % part.outline.length];
        if (Math.abs(a.y - b.y) <= .18 && Math.abs(a.x - b.x) >= .75) {
          candidates.push({minX: Math.min(a.x,b.x), maxX: Math.max(a.x,b.x), floor: (a.y+b.y)/2 - (part.kind === "stick" ? STICK : 0)});
        }
      }
      // A hand-drawn floor can consist of several short, slightly uneven segments.
      if (part.kind === "stick") {
        const low = part.outline.filter(p => p.y >= bottom - .18);
        if (low.length >= 2) candidates.push({minX: Math.min(...low.map(p=>p.x)), maxX: Math.max(...low.map(p=>p.x)), floor: bottom - STICK - .04});
      }
    }
    for (const bed of candidates) {
      const {minX,maxX,floor} = bed;
      if (maxX-minX < .75) continue;
      const left = points.filter(p => p.x <= minX + .18 && p.x >= minX - .4);
      const right = points.filter(p => p.x >= maxX - .18 && p.x <= maxX + .4);
      if (!left.length || !right.length) continue;
      const rim = Math.max(Math.min(...left.map(p=>p.y)), Math.min(...right.map(p=>p.y)));
      if (floor-rim < .28) continue;
      const open = [.25,.5,.75].every(t => !members.some(p => p.kind === "body" && pointInRing({x:minX+(maxX-minX)*t,y:floor-.18}, p.outline)));
      if (open) return {...bed, rim, group, tractorGroup: tractor.group};
    }
  }
  return null;
}
