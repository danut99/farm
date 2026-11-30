import { buildDoodle } from "../engine/doodle";
import { area, type Pt } from "../engine/geom";
import { cleanAppearance, type Appearance } from "../engine/appearance";
import { cleanDamage, cleanWheelDamage } from "../engine/damage";
import type { Invention } from "./garage";

export function styledDoodle(v: Invention) {
  const d = buildDoodle(v.strokes); d.nitro = v.setup?.nitro === true; d.utility = v.setup?.utility === true; d.appearance = cleanAppearance(v.appearance); d.damage = cleanDamage(v.damage); d.wheelDamage = cleanWheelDamage(v.wheelDamage); return d;
}
/** Original street-racing vinyls; normalized coordinates keep every preview crisp. */
export function stickerArt(ctx: CanvasRenderingContext2D, id: string) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  const palette: Record<string, [string, string]> = {
    mill: ["#ff4c25", "#ffe65b"], post: ["#bc65ff", "#ff63ca"],
    bridge: ["#36e5ff", "#d9ffff"], cargo: ["#f5ae35", "#fff5cf"],
    leaf: ["#7cff36", "#e4ff75"], bolt: ["#29dbff", "#f0ffff"],
  };
  const [color, highlight] = palette[id] ?? palette.bolt;
  const gradient = ctx.createLinearGradient(-.4, .35, .35, -.4);
  gradient.addColorStop(0, color); gradient.addColorStop(1, highlight);
  const shape = (path: string, fill: string | CanvasGradient = gradient, edge = true) => {
    const p = new Path2D(path);
    if (edge) {
      ctx.strokeStyle = "#f5f5eb"; ctx.lineWidth = .055; ctx.stroke(p);
      ctx.strokeStyle = "#111725"; ctx.lineWidth = .035; ctx.stroke(p);
    }
    ctx.fillStyle = fill; ctx.fill(p);
  };
  if (id === "mill") {
    // Swept flames with hot inner tongues and a long, pointed tail.
    shape("M -.46 .26 Q -.22 .17 -.4 -.12 Q -.12 .04 -.19 -.38 Q .05 -.23 .12 -.04 Q .21 -.16 .18 -.32 Q .44 -.16 .4 .07 Q .49 .13 .46 .27 Q .15 .44 -.46 .26 Z");
    shape("M -.28 .25 Q -.08 .2 -.1 -.05 Q .07 .06 .1 .18 Q .24 .1 .28 -.04 Q .38 .19 .29 .28 Z", "#fff4ae", false);
  } else if (id === "post") {
    // Interlocking tribal blades, open space between the sweeping hooks.
    shape("M -.47 .26 Q -.26 -.02 -.08 -.04 L -.3 -.32 Q .06 -.26 .17 -.05 L .46 -.3 L .26 .05 L .46 .15 Q .17 .13 .03 .38 L .04 .13 Q -.2 .07 -.47 .26 Z");
    shape("M -.42 -.17 L -.2 -.09 L -.29 .03 Z", "#ff63ca");
    shape("M .18 .32 L .34 .23 L .46 .28 L .23 .4 Z", "#bc65ff");
  } else if (id === "bridge") {
    // Three torn neon claw marks, each with a different silhouette.
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate((i - 1) * .24, (i - 1) * .045);
      shape("M -.05 -.4 L .17 -.46 L .01 -.08 L .06 -.1 L -.18 .39 L -.12 .07 L -.17 .11 Z");
      shape("M .02 -.31 L .07 -.33 L -.09 .17 Z", "#ffffff", false);
      ctx.restore();
    }
  } else if (id === "cargo") {
    // Black-and-gold race shield with a bold number and checkerboard crown.
    shape("M -.39 -.38 L .39 -.38 L .35 .14 L 0 .44 L -.35 .14 Z", "#151b29");
    shape("M -.33 -.31 L .33 -.31 L .3 .1 L 0 .35 L -.3 .1 Z");
    shape("M -.26 -.16 L .26 -.16 L .24 .08 L 0 .28 L -.24 .08 Z", "#151b29", false);
    for (let x = 0; x < 6; x++) for (let y = 0; y < 2; y++) {
      ctx.fillStyle = (x + y) % 2 ? "#17202c" : "#fff5cf";
      ctx.fillRect(-.27 + x * .09, -.3 + y * .065, .09, .065);
    }
    ctx.fillStyle = "#fff5cf"; ctx.font = "italic 900 .29px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("01", -.015, .035);
  } else if (id === "leaf") {
    // Coiled viper with a split jaw, fangs and a narrow, dark eye.
    shape("M -.38 .34 Q -.49 .06 -.21 -.08 Q -.04 -.17 -.19 -.31 L .06 -.43 L .37 -.26 L .44 -.04 L .2 -.09 L .09 .05 L .27 .13 Q .44 .39 .12 .43 Q -.1 .44 -.14 .25 Q -.18 .09 -.3 .2 Q -.35 .25 -.38 .34 Z");
    shape("M .02 -.3 L .27 -.23 L .09 -.17 Z", "#121d22", false);
    shape("M .21 -.085 L .27 -.07 L .18 .055 Z", "#ffffff", false);
    shape("M .12 .035 L .17 .06 L .1 .14 Z", "#ffffff", false);
    shape("M -.32 .33 Q -.2 .42 -.03 .32 L .16 .29 Q -.04 .36 -.08 .17 Q -.2 .02 -.32 .18 Z", "#18372c", false);
  } else if (id === "bolt") {
    // Electric bolt with magenta speed slashes.
    shape("M -.47 .12 L -.25 -.02 L -.11 -.02 L -.32 .12 Z", "#fb4fb8");
    shape("M -.42 .28 L -.21 .14 L -.1 .14 L -.26 .28 Z", "#bc65ff");
    shape("M .06 -.45 L -.26 .07 L -.035 .07 L -.12 .45 L .39 -.13 L .12 -.13 L .3 -.45 Z");
    shape("M .075 -.3 L -.14 .01 L .065 .01 L .015 .21 L .25 -.075 L .04 -.075 Z", "#ffffff", false);
  }
  ctx.restore();
}
export function bodyDecoration(ctx: CanvasRenderingContext2D, outline: Pt[], a?: Appearance) {
  if (!a?.sticker || outline.length < 3) return;
  const minX = Math.min(...outline.map(p => p.x)), maxX = Math.max(...outline.map(p => p.x));
  const minY = Math.min(...outline.map(p => p.y)), maxY = Math.max(...outline.map(p => p.y));
  ctx.save();ctx.beginPath();outline.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
  ctx.translate(minX+(maxX-minX)*a.x,minY+(maxY-minY)*a.y);ctx.rotate(a.angle*Math.PI/180);
  const size = Math.min(maxX-minX,maxY-minY)*a.size*2;ctx.scale(size,size);stickerArt(ctx,a.sticker);ctx.restore();
}
export function underglow(ctx: CanvasRenderingContext2D, minX: number, maxX: number, bottom: number, color?: string, appearance?: Appearance, time = 0, acceleration = 0) {
  if (!color) return;
  const effect = appearance?.glowEffect ?? "steady";
  const secondary = appearance?.glowSecondary || color;
  const power = Math.min(1, Math.abs(acceleration));
  const pulse = effect === "pulse" ? .55 + .45 * (.5 + .5 * Math.sin(time * (3 + power * 10))) : 1;
  ctx.save();
  ctx.translate((minX + maxX) / 2, bottom + .05);
  ctx.scale(Math.max(.3, (maxX - minX) * .65), .32 * (effect === "pulse" ? .85 + power * .5 : 1));
  ctx.globalAlpha *= pulse;
  const pool = (x: number, width: number, tint: string) => {
    ctx.save(); ctx.translate(x, 0); ctx.scale(width, 1);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, tint + "c0"); g.addColorStop(.45, tint + "65"); g.addColorStop(1, tint + "00");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  };
  if (effect === "dual") {
    pool(-.42, .63, color); pool(.42, .63, secondary);
  } else if (effect === "wave") {
    ctx.globalAlpha *= .35; pool(0, 1, color); ctx.globalAlpha /= .35;
    // A looping highlight travels from the rear to the front and fades at both ends.
    const phase = ((time * .55) % 1 + 1) % 1;
    ctx.globalAlpha *= Math.sin(phase * Math.PI);
    pool(-.8 + phase * 1.6, .45, color);
  } else pool(0, 1, color);
  ctx.restore();
}

/** Find the real rear edge of the main chassis, rather than its bounding corner. */
export function nitroMount(outlines: Pt[][]): Pt | null {
  const outline = outlines.filter(p => p.length >= 3).sort((a, b) => area(b) - area(a))[0];
  if (!outline) return null;
  const top = Math.min(...outline.map(p => p.y)), bottom = Math.max(...outline.map(p => p.y));
  const y = top + (bottom - top) * 0.75;
  const crossings: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) crossings.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
  }
  return crossings.length ? { x: Math.min(...crossings), y } : null;
}

/** Compact rear-mounted booster with a mounting collar and rear-facing exhaust. */
export function nitroBooster(ctx: CanvasRenderingContext2D, x: number, y: number, color = "#51d9d0", active = false, time = 0) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = .035; ctx.lineJoin = "round";
  if (active) {
    const length = 1.05 + .22 * Math.sin(time * 73);
    const flame = ctx.createLinearGradient(-length, 0, 0, 0);
    flame.addColorStop(0, "#ff55d900"); flame.addColorStop(.45, color + "aa"); flame.addColorStop(1, "#eeffff");
    ctx.fillStyle = flame; ctx.beginPath(); ctx.moveTo(0, -.11);
    ctx.quadraticCurveTo(-length * .45, -.3, -length, 0);
    ctx.quadraticCurveTo(-length * .45, .3, 0, .11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.moveTo(0, -.065); ctx.lineTo(-length * .55, 0); ctx.lineTo(0, .065); ctx.fill();
  }
  // The right end overlaps the chassis; the nozzle projects behind it.
  ctx.strokeStyle = "#17150f"; ctx.lineWidth = .025;
  ctx.fillStyle = "#a7b5ab";
  ctx.fillRect(.17, -.19, .16, .38); ctx.strokeRect(.17, -.19, .16, .38);
  ctx.fillStyle = "#eef0d9";
  ctx.beginPath(); ctx.moveTo(-.06, -.1); ctx.lineTo(.04, -.15); ctx.lineTo(.24, -.15);
  ctx.lineTo(.24, .15); ctx.lineTo(.04, .15); ctx.lineTo(-.06, .1); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#354b4c"; ctx.fillRect(-.12, -.12, .09, .24); ctx.strokeRect(-.12, -.12, .09, .24);
  ctx.fillStyle = color; ctx.fillRect(-.1, -.075, .035, .15); ctx.fillRect(.04, -.11, .07, .22);
  ctx.fillStyle = "#17150f";
  for (const dy of [-.145, .145]) { ctx.beginPath(); ctx.arc(.25, dy, .022, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
