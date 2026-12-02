import { courseTunnels, groundAt, type Course } from "../engine/courses";

let routeObserver: ResizeObserver | undefined;

/** A route-selection diorama built from the playable course, rather than cover art. */
export function missionRoute(course: Course) {
  const el = document.createElement("div");
  el.className = "mission-route";
  const draw = () => {
    const height = Math.max(65, (760 * (el.clientHeight || 285)) / (el.clientWidth || 760));
    const actorScale = Math.max(0.55, Math.min(1, height / 185));
    const x = (metres: number) => 48 + (metres / course.finishX) * 664;
    const samples = Array.from({ length: 161 }, (_, i) => ({
      x: (course.finishX * i) / 160,
      y: groundAt(course, (course.finishX * i) / 160),
    }));
    const heights = samples.flatMap((p) => (p.y === null ? [] : [p.y]));
    const min = Math.min(...heights),
      max = Math.max(...heights);
    const scale = Math.min(9, (height * 0.22) / Math.max(1, max - min));
    const y = (elevation: number) => height * 0.72 + (elevation - (min + max) / 2) * scale;
    const surfaceY = (at: number) => y(groundAt(course, at) ?? max);
    let terrain = "",
      road = "",
      open = false;
    for (const p of samples) {
      if (p.y === null) {
        if (open) terrain += `L${x(p.x)} ${height}Z`;
        open = false;
        continue;
      }
      const point = `${x(p.x).toFixed(1)} ${y(p.y).toFixed(1)}`;
      if (!open) {
        terrain += `M${x(p.x)} ${height}L${point}`;
        road += `M${point}`;
        open = true;
      } else {
        terrain += `L${point}`;
        road += `L${point}`;
      }
    }
    if (open) terrain += `L712 ${height}Z`;
    let objects = "";
    for (const at of course.construction ? [] : [0.12, 0.34, 0.58, 0.82]) {
      const tx = x(course.finishX * at),
        ty = surfaceY(course.finishX * at);
      objects += `<g transform="translate(${tx} ${ty}) scale(${actorScale})"><path d="M0 0v-31" stroke="#95613e" stroke-width="7"/><path d="M0-80l-22 46h9l-18 22h62L13-34h9Z" fill="#40936b" stroke="#173b38" stroke-width="3"/></g>`;
    }
    for (const tunnel of courseTunnels(course)) {
      const left = x(tunnel.x),
        width = Math.max(42, (x(tunnel.x + tunnel.w) - left) / actorScale),
        top = surfaceY(tunnel.x) - 46 * actorScale;
      objects += `<g transform="translate(${left} ${top}) scale(${actorScale})"><path d="M-9 46V9Q-9-15 15-15H${width - 12}Q${width + 12}-15 ${width + 12} 9V46h-17V12Q${width - 5} 1 ${width - 16} 1H19Q8 1 8 12v34Z" fill="#a89cad" stroke="#213b39" stroke-width="3"/><path d="M1-5L12 5M${width - 1}-5l-11 10" stroke="#726a7b" stroke-width="3"/><rect x="${width / 2 - 24}" y="-35" width="48" height="21" rx="5" fill="#fff0ab" stroke="#213b39" stroke-width="2"/><text x="${width / 2}" y="-20" text-anchor="middle" fill="#213b39" font-size="12" font-weight="800">${tunnel.clearance.toFixed(2)} m</text></g>`;
    }
    for (const prop of course.props) {
      if (prop.type === "rock")
        objects += `<path d="M${x(prop.x) - 5} ${surfaceY(prop.x)}l-2-7 7-7 8 3 2 11Z" fill="#97a9a1" stroke="#213b39" stroke-width="2"/>`;
      if (prop.type === "bridge")
        objects += `<path d="M${x(prop.x)} ${surfaceY(prop.x)}L${x(prop.x + prop.w)} ${surfaceY(prop.x + prop.w)}" stroke="#875a3c" stroke-width="7"/>`;
    }
    if (course.construction) {
      for (const at of [0.08, 0.91]) {
        const cx = x(course.finishX * at),
          cy = surfaceY(course.finishX * at);
        objects += `<g transform="translate(${cx} ${cy}) scale(${actorScale})" stroke="#263c38" stroke-width="2"><path d="M0 0v-62h7V0M-20-62h78v7h-78Z" fill="#ffc345"/><path d="M45-55v29m-4 0h8" fill="none"/><rect x="12" y="-18" width="24" height="16" fill="#d76b45"/></g>`;
      }
      for (const belt of course.conveyors ?? []) {
        const bx = x(belt.x),
          by = y(belt.y),
          w = x(belt.x + belt.w) - bx;
        objects += `<rect x="${bx}" y="${by - 4}" width="${w}" height="8" fill="#34454b" stroke="#ffc345" stroke-width="2"/><path d="M${bx + w * 0.65} ${by - 10}h${belt.speed < 0 ? -12 : 12}" stroke="#263c38" stroke-width="3"/>`;
      }
      for (const bridge of course.liftBridges ?? [])
        objects += `<path d="M${x(bridge.x)} ${y(bridge.y)}H${x(bridge.x + bridge.w)}" stroke="#ffc345" stroke-width="8"/><path d="M${x(bridge.x)} ${y(bridge.y)}H${x(bridge.x + bridge.w)}" stroke="#263c38" stroke-width="2" stroke-dasharray="5 5"/>`;
      for (const [i, stop] of (course.serviceStops ?? []).entries()) {
        const sx = x(stop.x),
          sy = surfaceY(stop.x);
        objects += `<g transform="translate(${sx} ${sy}) scale(${actorScale})"><path d="M-16 0h32" stroke="#ffc345" stroke-width="8"/><circle cy="-18" r="12" fill="#fff4d2" stroke="#263c38" stroke-width="2"/><text y="-14" text-anchor="middle" font-family="sans-serif" font-size="12" font-weight="800" fill="#263c38">${i + 1}</text>${stop.reverse ? '<path d="M-9-38h18m-18 0 5-5m-5 5 5 5" fill="none" stroke="#263c38" stroke-width="2"/>' : ""}</g>`;
      }
    }
    const finish = surfaceY(course.finishX);
    const start = surfaceY(0);
    el.innerHTML = `<svg viewBox="0 0 760 ${height}" role="img" aria-label="Privire de ansamblu a traseului, de la start la sosire" preserveAspectRatio="none"><defs><pattern id="route-grid" width="38" height="38" patternUnits="userSpaceOnUse"><path d="M38 0H0V38" fill="none" stroke="#ffffff" stroke-opacity=".1"/></pattern></defs><rect width="760" height="${height}" fill="${course.theme.sky}"/><path transform="scale(1 ${height / 285})" d="M0 150Q110 10 240 115T470 100T760 130V285H0Z" fill="${course.theme.far}" opacity=".65"/><circle cx="657" cy="${height * 0.23}" r="${Math.min(24, height * 0.14)}" fill="#fff0af" stroke="#213b39" stroke-width="3"/><rect width="760" height="${height}" fill="url(#route-grid)"/><path d="${terrain}" fill="${course.theme.ground}"/><path d="${road}" fill="none" stroke="#213b39" stroke-width="9" stroke-linejoin="round"/><path d="${road}" fill="none" stroke="#f6e4ac" stroke-width="3" stroke-dasharray="6 8"/>${objects}<g transform="translate(48 ${start}) scale(${actorScale})"><path d="M-22-9v-17l15-3 9-11h20l12 12 13 4v15Z" fill="#ff6244" stroke="#213b39" stroke-width="3"/><path d="M4-34h13l7 9H-2Z" fill="#fff6dd" stroke="#213b39" stroke-width="2"/><circle cx="-9" cy="-8" r="8" fill="#213b39"/><circle cx="30" cy="-8" r="8" fill="#213b39"/><circle cx="-9" cy="-8" r="3" fill="#fff1b9"/><circle cx="30" cy="-8" r="3" fill="#fff1b9"/></g><g transform="translate(706 ${finish}) scale(${actorScale})"><path d="M0 0v-58" stroke="#213b39" stroke-width="4"/><path d="M0-58h27v22H0Z" fill="#fff9e5" stroke="#213b39" stroke-width="3"/><path d="M0-58h9v8H0Zm18 0h9v8h-9Zm-9 8h9v7H9ZM0-43h9v7H0Zm18 0h9v7h-9Z" fill="#213b39"/></g><g fill="#213b39" font-family="sans-serif" font-weight="800" font-size="11"><text x="28" y="${height - 12}">START</text><text x="672" y="${height - 12}">SOSIRE</text></g></svg>`;
  };
  draw();
  routeObserver?.disconnect();
  routeObserver = new ResizeObserver(draw);
  routeObserver.observe(el);
  return el;
}
