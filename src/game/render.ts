import { drawFarmBarn, drawRoadWorkshop } from "./farm-buildings";
// The world on screen: sky, hills, farmland and weather.

import { type Course, type Tunnel, courseTunnels, groundAt } from "../engine/courses";
import { COLORS, FONT, INK, PAPER, mix, rng } from "./ink";

interface Scene {
  fills: Path2D[];
  lines: Path2D[][];
  tufts: Path2D;
  specks: Path2D;
  hills: { amp: number[]; freq: number[]; phase: number[] }[];
  clouds: { x: number; y: number; s: number; v: number }[];
  stars: { x: number; y: number; r: number }[];
  finishY: number;
  /** Trees, bushes and rocks standing along the course. */
  scenery: { x: number; y: number; kind: number; s: number; tilt: number }[];
  /** A signpost every 20 metres. */
  signs: { x: number; y: number; n: number }[];
}

export class WorldView {
  ctx: CanvasRenderingContext2D;
  w = 0;
  h = 0;
  dpr = 1;
  ppm = 50;
  cam = { x: 0, y: 0 };
  /** Where on screen the camera's y sits, as a share of the height. */
  anchor = 0.84;
  course!: Course;
  private scene!: Scene;
  private time = 0;

  constructor(
    readonly canvas: HTMLCanvasElement,
    private presentation: {
      finishFlag?: boolean;
      distanceSigns?: boolean;
      sceneryExclusion?: { x: number; w: number }[];
    } = {},
  ) {
    this.ctx = canvas.getContext("2d", { alpha: false })!;
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ppm = Math.max(24, Math.min(84, Math.sqrt(this.w * this.h) / 17));
  }

  setCourse(c: Course) {
    this.course = c;
    const r = rng(c.id.length * 7919 + c.finishX * 13);
    const fills: Path2D[] = [];
    const lines: Path2D[][] = [];
    const tufts = new Path2D();
    const specks = new Path2D();
    c.ground.forEach((piece, pi) => {
      const pts = piece.slice();
      // The course sits between two cliffs.
      if (pi === 0) pts.unshift({ x: pts[0].x - 80, y: pts[0].y });
      if (pi === c.ground.length - 1) pts.push({ x: pts[pts.length - 1].x + 80, y: pts[pts.length - 1].y });
      const fill = new Path2D();
      fill.moveTo(pts[0].x, pts[0].y);
      for (const p of pts) fill.lineTo(p.x, p.y);
      fill.lineTo(pts[pts.length - 1].x, 90);
      fill.lineTo(pts[0].x, 90);
      fill.closePath();
      fills.push(fill);
      const two: Path2D[] = [];
      for (let f = 0; f < 2; f++) {
        const line = new Path2D();
        pts.forEach((p, i) => {
          const jx = (r() - 0.5) * 0.03;
          const jy = (r() - 0.5) * 0.03;
          if (i === 0) line.moveTo(p.x + jx, p.y + jy);
          else line.lineTo(p.x + jx, p.y + jy);
        });
        two.push(line);
      }
      lines.push(two);
    });
    // Little marks on and under the surface.
    for (let x = -12; x < c.finishX + 14; x += 0.9 + r() * 1.6) {
      const y = groundAt(c, x);
      if (y === null) continue;
      if (r() < 0.6) {
        const hgt = 0.14 + r() * 0.14;
        tufts.moveTo(x - 0.09, y - hgt * 0.8);
        tufts.lineTo(x, y - 0.02);
        tufts.lineTo(x + 0.1, y - hgt);
      }
      for (let k = 0; k < 2; k++) {
        const sx = x + r() * 1.2;
        const sy = (groundAt(c, sx) ?? y) + 0.7 + r() * 5;
        const len = 0.12 + r() * 0.2;
        specks.moveTo(sx, sy);
        specks.lineTo(sx + len, sy + (r() - 0.5) * 0.06);
      }
    }
    const hills = [0, 1].map(() => ({
      amp: [0.5 + r() * 0.5, 0.2 + r() * 0.3, 0.1 + r() * 0.1],
      freq: [0.004 + r() * 0.004, 0.011 + r() * 0.008, 0.03 + r() * 0.02],
      phase: [r() * 6, r() * 6, r() * 6],
    }));
    const clouds = Array.from({ length: 7 }, () => ({
      x: r(),
      y: 0.06 + r() * 0.3,
      s: 0.6 + r() * 0.9,
      v: 0.004 + r() * 0.006,
    }));
    const stars = Array.from({ length: 70 }, () => ({ x: r(), y: r() * 0.75, r: 0.6 + r() * 1.8 }));
    const scenery: Scene["scenery"] = [];
    for (let x = -7; x < c.finishX + 26; x += 3.5 + r() * 6) {
      const y = groundAt(c, x);
      const y2 = groundAt(c, x + 0.5);
      const y0 = groundAt(c, x - 0.5);
      if (y === null || y2 === null || y0 === null) continue;
      if (Math.abs(y2 - y0) > 0.5 || Math.abs(x - c.finishX) < 2.5 || Math.abs(x) < 1.5) continue;
      if (c.landmarks?.some((m) => m.type === "sign" && Math.abs(m.x - x) < 3.5)) continue;
      if (this.presentation.sceneryExclusion?.some((zone) => x >= zone.x && x <= zone.x + zone.w)) continue;
      scenery.push({ x, y, kind: Math.floor(r() * 3), s: 0.75 + r() * 0.7, tilt: (r() - 0.5) * 0.16 });
    }
    const signs: Scene["signs"] = [];
    for (let n = 20; this.presentation.distanceSigns !== false && n < c.finishX - 6; n += 20) {
      const y = groundAt(c, n);
      if (c.landmarks?.some((m) => m.type === "sign" && Math.abs(m.x - n) < 3)) continue;
      if (y !== null && groundAt(c, n - 0.6) !== null && groundAt(c, n + 0.6) !== null) signs.push({ x: n, y, n });
    }
    this.scene = {
      fills,
      lines,
      tufts,
      specks,
      hills,
      clouds,
      stars,
      finishY: groundAt(c, c.finishX) ?? 0,
      scenery,
      signs,
    };
  }

  /** Move the camera towards a point. `snap` jumps there. */
  follow(x: number, y: number, anchor: number, dt: number, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 4.2);
    this.cam.x += (x - this.cam.x) * k;
    this.cam.y += (y - this.cam.y) * (snap ? 1 : 1 - Math.exp(-dt * 2.6));
    this.anchor += (anchor - this.anchor) * (snap ? 1 : 1 - Math.exp(-dt * 5));
  }

  draw(dt: number) {
    // Keep animation-frame indices valid even if a caller supplies a stale
    // first timestamp or an invalid delta.
    dt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    this.time += dt;
    const { ctx, w, h, dpr, ppm } = this;
    const c = this.course;
    const th = c.theme;
    const sc = this.scene;
    const boil = Math.floor(this.time * 7) % 2;
    const ox = w / 2 - this.cam.x * ppm;
    const oy = h * this.anchor - this.cam.y * ppm;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = th.sky;
    ctx.fillRect(0, 0, w, h);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const line = th.night ? "#0f0c2e" : INK;

    if (th.night) {
      ctx.fillStyle = PAPER;
      for (const s of sc.stars) {
        const px = (((s.x * w * 1.6 - this.cam.x * 2) % (w * 1.6)) + w * 1.6) % (w * 1.6);
        ctx.beginPath();
        ctx.arc(px, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bright illustrated sky, with layered hills and soft drifting clouds.
    const sunR = Math.min(w, h) * 0.105;
    const sunX = w * 0.79 - this.cam.x * 0.6;
    const sunY = h * 0.2 - this.cam.y * 0.3;
    ctx.fillStyle = th.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = line;
    ctx.lineWidth = 3;
    ctx.stroke();
    if (!th.night) {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6 + this.time * 0.06;
        ctx.moveTo(sunX + Math.cos(a) * sunR * 1.15, sunY + Math.sin(a) * sunR * 1.15);
        ctx.lineTo(sunX + Math.cos(a) * sunR * 1.3, sunY + Math.sin(a) * sunR * 1.3);
      }
      ctx.stroke();
    }
    sc.hills.forEach((hl, i) => {
      const par = 0.1 + i * 0.16;
      const base = h * (0.5 + i * 0.1) - this.cam.y * ppm * par * 0.5 + (this.anchor - 0.64) * h * 0.5;
      ctx.fillStyle = i === 0 ? mix(th.sky, th.far, 0.55) : th.far;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let px = 0; px <= w + 16; px += 16) {
        const x = px + this.cam.x * ppm * par;
        let y = 0;
        for (let k = 0; k < 3; k++) y += hl.amp[k] * Math.sin(x * hl.freq[k] + hl.phase[k]);
        ctx.lineTo(px, base - y * h * 0.11);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
    });
    for (const cl of sc.clouds) {
      const span = w + 400;
      const px = (((((cl.x + this.time * cl.v) * span - this.cam.x * 9) % span) + span) % span) - 200;
      const py = cl.y * h;
      const scale = cl.s * Math.min(1.2, w / 700);
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(-55, 12);
      ctx.bezierCurveTo(-80, -10, -40, -36, -19, -20);
      ctx.bezierCurveTo(-5, -62, 47, -48, 44, -15);
      ctx.bezierCurveTo(78, -26, 91, 15, 55, 18);
      ctx.closePath();
      ctx.fillStyle = th.night ? "rgba(255,255,255,0.12)" : "#fffdf6";
      ctx.fill();
      if (!th.night) {
        ctx.strokeStyle = line;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // The world, in metres.
    ctx.setTransform(dpr * ppm, 0, 0, dpr * ppm, dpr * ox, dpr * oy);
    const left = (0 - ox) / ppm - 2;
    const right = (w - ox) / ppm + 2;

    this.drawFarmLandscape(line, left, right);
    this.drawScenery(line, left, right);
    this.drawLandmarks(line, left, right);

    sc.fills.forEach((fill, i) => {
      ctx.fillStyle = th.ground;
      ctx.fill(fill);
      ctx.save();
      ctx.clip(fill);
      ctx.strokeStyle = "rgba(23,21,15,0.08)";
      ctx.lineWidth = 3.6;
      ctx.stroke(sc.lines[i][0]);
      ctx.strokeStyle = th.ground;
      ctx.lineWidth = 2.3;
      ctx.stroke(sc.lines[i][0]);
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 0.9;
      ctx.stroke(sc.lines[i][0]);
      ctx.strokeStyle = "rgba(23,21,15,0.2)";
      ctx.lineWidth = 0.045;
      ctx.stroke(sc.specks);
      ctx.restore();
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.11;
      ctx.stroke(sc.lines[i][boil]);
    });
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.05;
    ctx.stroke(sc.tufts);

    // Mud hugs the actual road profile, including hills and small depressions.
    for (const patch of c.mud ?? []) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.strokeStyle = "#71503c";
      ctx.lineWidth = 0.16;
      ctx.beginPath();
      let started = false;
      for (let x = patch.x; x <= patch.x + patch.w; x += 0.15) {
        const y = groundAt(c, x);
        if (y === null) {
          started = false;
          continue;
        }
        if (!started) ctx.moveTo(x, y + 0.04);
        else ctx.lineTo(x, y + 0.04);
        started = true;
      }
      ctx.stroke();
      ctx.strokeStyle = "#ba9062";
      ctx.lineWidth = 0.035;
      for (let x = patch.x + 0.3; x < patch.x + patch.w - 0.4; x += 0.8) {
        const y = groundAt(c, x);
        if (y === null) continue;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 0.35, y);
        ctx.stroke();
      }
      ctx.restore();
    }
    for (const tunnel of courseTunnels(c)) this.drawTunnelBack(tunnel, line);
    if (this.presentation.finishFlag !== false) this.drawFlag(line);
    for (const tunnel of courseTunnels(c)) this.drawTunnelFront(tunnel, line);

    this.drawWeather(ox, oy);
  }

  private drawWeather(ox: number, oy: number) {
    const weather = this.course.weather;
    if (!weather) return;
    const { ctx, w, h, dpr, ppm } = this;
    const sheltered = (x: number, y: number) =>
      courseTunnels(this.course).some((t) => {
        const wx = (x - ox) / ppm,
          wy = (y - oy) / ppm;
        return wx >= t.x - 0.7 && wx <= t.x + t.w + 0.7 && wy <= (t.y ?? 0);
      });
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = this.course.theme.night ? "rgba(198,220,238,0.45)" : "rgba(226,242,247,0.6)";
    ctx.lineWidth = 1.3;
    const count = Math.round(Math.min(240, (w * h) / 4500) * weather.rain);
    for (let i = 0; i < count; i++) {
      const x = ((((i * 137.51 + this.time * weather.wind * 95) % (w + 80)) + w + 80) % (w + 80)) - 40;
      const y = ((i * 83.17 + this.time * 440) % (h + 35)) - 20;
      if (sheltered(x, y) || sheltered(x + weather.wind * 9, y + 13)) continue;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + weather.wind * 9, y + 13);
      ctx.stroke();
    }
    // Wind-borne leaves make gusts legible without covering the vehicle.
    ctx.fillStyle = "#d6b76d";
    for (let i = 0; i < Math.round(Math.abs(weather.wind) * 12); i++) {
      const x = ((((i * 211 + this.time * weather.wind * 120) % (w + 50)) + w + 50) % (w + 50)) - 25;
      const y = h * (0.25 + ((i * 0.137) % 0.6)) + Math.sin(this.time * 2 + i) * 20;
      if (sheltered(x, y)) continue;
      ctx.beginPath();
      ctx.ellipse(x, y, 4, 1.8, this.time + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Trees, wildflowers, mushrooms and trail signs. */
  private drawFarmLandscape(line: string, left: number, right: number) {
    const farm = this.course.farmLandscape;
    if (!farm) return;
    const { ctx } = this,
      e = farm.entrance;
    if (right < e - 150 || left > e + 150) return;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    const rise = farm.rise ?? 6.6;
    const surface = (x: number) => -1 - (rise - 1) * Math.exp(-(((x - (e - 8)) / 65) ** 2));
    ctx.fillStyle = this.course.theme.ground;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.045;
    ctx.beginPath();
    ctx.moveTo(e - 150, 12);
    for (let x = e - 150; x <= e + 150; x += 0.8) ctx.lineTo(x, surface(x));
    ctx.lineTo(e + 150, 12);
    ctx.closePath();
    ctx.fill();
    const plot = (x: number, w: number, h: number, kind: number) => {
      ctx.beginPath();
      ctx.moveTo(x, surface(x) + 0.65);
      ctx.bezierCurveTo(
        x + w * 0.25,
        surface(x + w * 0.25) + 0.4,
        x + w * 0.65,
        surface(x + w * 0.65) + 0.45,
        x + w * 0.85,
        surface(x + w * 0.85) + 0.6,
      );
      ctx.lineTo(x + w, surface(x + w) + h + 0.8);
      ctx.quadraticCurveTo(x + w * 0.4, surface(x + w * 0.4) + h + 0.7, x - 0.45, surface(x) + h + 0.8);
      ctx.closePath();
      ctx.fillStyle =
        kind === 0
          ? "#a57b48"
          : kind === 1
            ? "#c2ad58"
            : kind === 2
              ? mix(this.course.theme.ground, INK, 0.18)
              : "#9d8256";
      ctx.fill();
      ctx.save();
      ctx.clip();
      if (kind === 0 || kind === 3) {
        ctx.strokeStyle = kind === 0 ? "#d0a66b" : "#c3a574";
        ctx.lineWidth = 0.04;
        for (let i = -1; i < 16; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * 0.8, surface(x) - 1);
          ctx.lineTo(x + i * 0.8 + 2.5, surface(x) + h + 2);
          ctx.stroke();
        }
      } else {
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 18; i++) {
            const px = x + i * 0.6,
              py = surface(px) + 0.7 + row * 0.28;
            ctx.strokeStyle = kind === 1 ? "#f0d47e" : "#93ce78";
            ctx.lineWidth = 0.035;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px, py - 0.2);
            ctx.moveTo(px, py - 0.08);
            ctx.lineTo(px - 0.08, py - 0.16);
            ctx.moveTo(px, py - 0.1);
            ctx.lineTo(px + 0.08, py - 0.21);
            ctx.stroke();
          }
      }
      ctx.restore();
    };
    plot(e - 30, 8, 0.7, 0);
    plot(e - 19, 10, 0.85, 1);
    plot(e + 10, 8, 0.8, 2);
    plot(e + 24, 12, 0.75, 3);
    for (const [x, size] of [
      [e - 35, 0.5],
      [e - 32, 0.65],
      [e - 21, 0.55],
      [e - 6, 0.5],
      [e + 20, 0.65],
      [e + 39, 0.5],
      [e + 43, 0.65],
    ]) {
      ctx.save();
      ctx.translate(x, surface(x) + 0.15);
      ctx.scale(size, size);
      ctx.lineWidth = 0.065;
      ctx.strokeStyle = line;
      ctx.fillStyle = "#a57448";
      ctx.fillRect(-0.09, -1.3, 0.18, 1.3);
      ctx.strokeRect(-0.09, -1.3, 0.18, 1.3);
      ctx.fillStyle = mix(this.course.theme.ground, "#17b884", 0.6);
      ctx.beginPath();
      ctx.moveTo(0, -2.6);
      ctx.lineTo(-0.75, -0.85);
      ctx.lineTo(0.75, -0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(farm.farmX, surface(farm.farmX) + 0.12);
    ctx.scale(0.44, 0.44);
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.09;
    drawFarmBarn(ctx, line);
    ctx.restore();
    ctx.restore();
  }

  private drawScenery(line: string, left: number, right: number) {
    const { ctx } = this;
    const th = this.course.theme;
    for (const item of this.scene.scenery) {
      if (item.x < left || item.x > right) continue;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.scale(item.s, item.s);
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.05;
      if (item.kind === 0) {
        ctx.fillStyle = "#ba7049";
        ctx.fillRect(-0.09, -1.7, 0.18, 1.7);
        ctx.fillStyle = th.night ? "#a49bda" : mix(th.ground, "#17b884", 0.6);
        ctx.beginPath();
        ctx.moveTo(0, -2.5);
        ctx.lineTo(-0.7, -0.7);
        ctx.lineTo(0.7, -0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (item.kind === 1) {
        ctx.strokeStyle = th.night ? "#a49bda" : "#15875e";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-0.12, -0.3, 0, -0.65);
        ctx.stroke();
        ctx.fillStyle = th.sun;
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 0.15, -0.65 + Math.sin(a) * 0.15, 0.11, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = PAPER;
        ctx.beginPath();
        ctx.arc(0, -0.65, 0.09, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = PAPER;
        ctx.fillRect(-0.07, -0.35, 0.14, 0.35);
        ctx.fillStyle = COLORS[th.night ? 4 : 0];
        ctx.beginPath();
        ctx.arc(0, -0.32, 0.32, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = PAPER;
        ctx.beginPath();
        ctx.arc(-0.1, -0.47, 0.04, 0, Math.PI * 2);
        ctx.arc(0.1, -0.44, 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.font = "600 0.23px " + FONT;
    ctx.textAlign = "center";
    for (const sign of this.scene.signs) {
      if (sign.x < left || sign.x > right) continue;
      ctx.fillStyle = "#ba7049";
      ctx.fillRect(sign.x - 0.035, sign.y - 0.9, 0.07, 0.9);
      ctx.fillStyle = PAPER;
      ctx.fillRect(sign.x - 0.35, sign.y - 1.1, 0.7, 0.35);
      ctx.fillStyle = INK;
      ctx.fillText(String(sign.n), sign.x, sign.y - 0.85);
    }
    // Warning boards mark actual physics obstacles, before the approach.
    ctx.font = "800 0.28px " + FONT;
    for (let i = 0; i < this.course.props.length; i++) {
      const p = this.course.props[i];
      if (p.type !== "rock" && p.type !== "log") continue;
      const prev = this.course.props[i - 1];
      if (prev && (prev.type === "rock" || prev.type === "log") && p.x - prev.x < 4) continue;
      const x = p.x - 2;
      const y = groundAt(this.course, x);
      if (y === null || x < left || x > right) continue;
      ctx.fillStyle = INK;
      ctx.fillRect(x - 0.025, y - 1.1, 0.05, 1.1);
      ctx.fillStyle = "#ffc928";
      ctx.beginPath();
      ctx.moveTo(x, y - 1.55);
      ctx.lineTo(x + 0.35, y - 0.95);
      ctx.lineTo(x - 0.35, y - 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.04;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText("!", x, y - 1.06);
    }
  }

  private drawLandmarks(line: string, left: number, right: number) {
    const { ctx } = this;
    for (const mark of this.course.landmarks ?? []) {
      if (mark.x < left - 7 || mark.x > right + 7) continue;
      ctx.save();
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.07;
      ctx.lineJoin = "round";
      if (mark.type === "creek") {
        const jump = this.course.jumps?.find((j) => Math.abs(j.x - mark.x) < 0.1);
        const surface = jump?.waterY ?? mark.y + 1.2;
        const water = ctx.createLinearGradient(0, surface, 0, surface + 4);
        water.addColorStop(0, "#5bb5c0");
        water.addColorStop(1, "#28586f");
        ctx.beginPath();
        ctx.moveTo(mark.x, surface);
        for (let x = mark.x; x <= mark.x + mark.w; x += 0.12)
          ctx.lineTo(x, surface + Math.sin(x * 3 - this.time * 3) * 0.055);
        ctx.lineTo(mark.x + mark.w, surface + 12);
        ctx.lineTo(mark.x, surface + 12);
        ctx.closePath();
        ctx.fillStyle = water;
        ctx.fill();
        ctx.strokeStyle = "#c4e9db";
        ctx.lineWidth = 0.035;
        for (let i = 0; i < 10; i++) {
          const x = mark.x + ((i * 0.73 + this.time * 0.8) % Math.max(0.5, mark.w - 0.7));
          const y = surface + 0.16 + (i % 3) * 0.23;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x + 0.2, y - 0.05, x + 0.5, y);
          ctx.stroke();
        }
        if (jump) {
          // Broken deck fragments stop at the real collision edges.
          for (const side of [-1, 1]) {
            const x = side < 0 ? jump.x : jump.x + jump.w;
            const y = groundAt(this.course, x + side * 0.05);
            if (y === null) continue;
            ctx.strokeStyle = line;
            ctx.fillStyle = "#b68152";
            ctx.lineWidth = 0.055;
            ctx.beginPath();
            ctx.moveTo(x, y + 0.05);
            ctx.lineTo(x + side * 1.3, y + 0.05);
            ctx.lineTo(x + side * 1.3, y + 0.28);
            ctx.lineTo(x + side * 0.12, y + 0.28);
            ctx.lineTo(x + side * 0.23, y + 0.13);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(x + side * 0.75, y);
            ctx.lineTo(x + side * 0.75, y - 0.8);
            ctx.stroke();
            ctx.strokeStyle = "#92744f";
            ctx.beginPath();
            ctx.moveTo(x + side * 1.3, y - 0.65);
            ctx.lineTo(x + side * 0.2, y - 0.48);
            ctx.stroke();
          }
        }
        ctx.restore();
        continue;
      }
      const y = groundAt(this.course, mark.x);
      if (y === null) {
        ctx.restore();
        continue;
      }
      ctx.translate(mark.x, y);
      if (mark.type === "site") {
        // Open steel frame, crane, material stacks and site cabin.
        ctx.fillStyle = "#71888c";
        ctx.fillRect(-3, -0.25, 7, 0.25);
        ctx.strokeStyle = "#71888c";
        ctx.lineWidth = 0.14;
        ctx.beginPath();
        for (let x = -2.5; x <= 3.5; x += 2) {
          ctx.moveTo(x, -0.25);
          ctx.lineTo(x, -4.5);
        }
        for (const y of [-2.3, -4.5]) {
          ctx.moveTo(-2.5, y);
          ctx.lineTo(3.5, y);
        }
        ctx.moveTo(-2.5, -0.25);
        ctx.lineTo(-0.5, -2.3);
        ctx.moveTo(-0.5, -2.3);
        ctx.lineTo(1.5, -4.5);
        ctx.stroke();
        ctx.strokeStyle = "#c68c22";
        ctx.lineWidth = 0.12;
        ctx.fillStyle = "#ffc345";
        ctx.fillRect(4.4, -7.4, 0.4, 7.4);
        ctx.strokeRect(4.4, -7.4, 0.4, 7.4);
        ctx.fillRect(1, -7.4, 9, 0.3);
        ctx.strokeRect(1, -7.4, 9, 0.3);
        ctx.beginPath();
        ctx.moveTo(4.6, -8);
        ctx.lineTo(1, -7.4);
        ctx.moveTo(4.6, -8);
        ctx.lineTo(9.7, -7.4);
        ctx.stroke();
        ctx.strokeStyle = line;
        ctx.lineWidth = 0.04;
        ctx.beginPath();
        ctx.moveTo(8.4, -7.1);
        ctx.lineTo(8.4, -3.8);
        ctx.arc(8.55, -3.8, 0.15, Math.PI, 0, true);
        ctx.stroke();
        ctx.fillStyle = "#e88959";
        for (let i = 0; i < 3; i++) {
          ctx.fillRect(-1 + i * 0.65, -0.6, 0.58, 0.32);
          ctx.strokeRect(-1 + i * 0.65, -0.6, 0.58, 0.32);
        }
      } else if (mark.type === "sign") {
        ctx.fillStyle = "#b67b49";
        ctx.fillRect(-0.06, -1.25, 0.12, 1.25);
        ctx.fillStyle = "#fff0ba";
        ctx.beginPath();
        ctx.moveTo(-1.05, -1.6);
        ctx.lineTo(0.85, -1.6);
        ctx.lineTo(1.15, -1.3);
        ctx.lineTo(0.85, -1);
        ctx.lineTo(-1.05, -1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = "800 0.21px " + FONT;
        ctx.textAlign = "center";
        ctx.fillText(mark.label, 0, -1.22);
      } else if (mark.type === "garden") {
        ctx.fillStyle = "#b17b50";
        ctx.fillRect(-2.2, -0.35, 4.4, 0.35);
        for (let i = 0; i < 7; i++) {
          const x = -1.9 + i * 0.6;
          ctx.strokeStyle = "#285d42";
          ctx.lineWidth = 0.055;
          ctx.beginPath();
          ctx.moveTo(x, -0.2);
          ctx.lineTo(x, -0.95);
          ctx.stroke();
          ctx.fillStyle = i % 2 ? "#ffd447" : "#ed795b";
          for (let j = 0; j < 5; j++) {
            const a = (j * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * 0.14, -1 + Math.sin(a) * 0.14, 0.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.fillStyle = "#f3dfb8";
        ctx.strokeStyle = line;
        ctx.fillRect(-1.4, -2.1, 2.8, 0.55);
        ctx.strokeRect(-1.4, -2.1, 2.8, 0.55);
        ctx.fillStyle = INK;
        ctx.font = "800 0.22px " + FONT;
        ctx.textAlign = "center";
        ctx.fillText("GRĂDINA ILINCĂI", 0, -1.74);
      } else if (mark.type === "post") {
        ctx.fillStyle = "#f3dfb8";
        ctx.fillRect(-1.7, -3.2, 3.4, 3.2);
        ctx.strokeRect(-1.7, -3.2, 3.4, 3.2);
        ctx.fillStyle = "#e76d50";
        ctx.beginPath();
        ctx.moveTo(-2, -3.2);
        ctx.lineTo(0, -4.3);
        ctx.lineTo(2, -3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffd447";
        ctx.fillRect(-1.3, -2.1, 0.8, 1);
        ctx.strokeRect(-1.3, -2.1, 0.8, 1);
        ctx.fillStyle = "#325e57";
        ctx.fillRect(0.3, -1.8, 1, 1.8);
        ctx.strokeRect(0.3, -1.8, 1, 1.8);
        ctx.fillStyle = INK;
        ctx.font = "800 0.34px " + FONT;
        ctx.textAlign = "center";
        ctx.fillText("POȘTA", 0, -2.65);
        ctx.fillStyle = "#ed795b";
        ctx.fillRect(-2.5, -1.3, 0.55, 0.7);
        ctx.strokeRect(-2.5, -1.3, 0.55, 0.7);
      } else if (mark.type === "workshop") {
        if (this.course.farmLandscape?.yard) {
          ctx.translate(0, -225 / 32);
          ctx.scale(0.85, 0.85);
        }
        drawRoadWorkshop(ctx, line);
      } else {
        ctx.fillStyle = "#fff0c9";
        ctx.beginPath();
        ctx.moveTo(-1.5, 0);
        ctx.lineTo(-1.1, -5.6);
        ctx.lineTo(1.1, -5.6);
        ctx.lineTo(1.5, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ed795b";
        ctx.beginPath();
        ctx.moveTo(-1.45, -5.6);
        ctx.lineTo(0, -6.7);
        ctx.lineTo(1.45, -5.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#b57b50";
        ctx.fillRect(-0.4, -1.3, 0.8, 1.3);
        ctx.strokeRect(-0.4, -1.3, 0.8, 1.3);
        ctx.fillStyle = "#93c9ca";
        ctx.fillRect(-0.28, -2.6, 0.56, 0.65);
        ctx.strokeRect(-0.28, -2.6, 0.56, 0.65);
        ctx.save();
        ctx.translate(0, -4.5);
        ctx.rotate(this.time * 0.3);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillStyle = "#d7e6cc";
          ctx.fillRect(0.12, -0.14, 2.15, 0.5);
          ctx.strokeRect(0.12, -0.14, 2.15, 0.5);
          ctx.lineWidth = 0.035;
          for (let k = 1; k < 5; k++) {
            ctx.beginPath();
            ctx.moveTo(k * 0.42, -0.14);
            ctx.lineTo(k * 0.42, 0.36);
            ctx.stroke();
          }
        }
        ctx.restore();
        ctx.fillStyle = "#e7b95a";
        ctx.beginPath();
        ctx.arc(0, -4.5, 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = INK;
        ctx.font = "800 0.25px " + FONT;
        ctx.textAlign = "center";
        ctx.fillText("MOARA MAREI", 0, -3.2);
      }
      ctx.restore();
    }
  }

  private drawTunnelBack(roof: Tunnel, line: string) {
    const { ctx } = this;
    const th = this.course.theme;
    const baseY = roof.y ?? 0;
    const top = baseY - roof.clearance;
    ctx.save();

    // Dark interior wall visible through the arch openings.
    ctx.fillStyle = mix(th.ground, "#17150f", 0.65);
    ctx.fillRect(roof.x, top, roof.w, roof.clearance);
    // Road strip & dashed markings inside the tunnel.
    ctx.fillStyle = mix(th.ground, "#17150f", 0.52);
    ctx.fillRect(roof.x, baseY, roof.w, 0.12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
    for (let x = roof.x + 1.2; x < roof.x + roof.w - 1.4; x += 2.2) {
      ctx.fillRect(x, baseY + 0.025, 1.0, 0.035);
    }

    // Hanging cables and electrical box on the back wall.
    ctx.strokeStyle = "rgba(23, 21, 15, 0.55)";
    ctx.lineWidth = 0.04;
    for (let x = roof.x + 1.5; x < roof.x + roof.w - 2.2; x += 3.2) {
      ctx.beginPath();
      ctx.moveTo(x, top + 0.25);
      ctx.quadraticCurveTo(x + 1.6, top + 0.72, x + 3.2, top + 0.25);
      ctx.stroke();
    }
    const bx = roof.x + roof.w * 0.62;
    ctx.fillStyle = mix(th.ground, "#17150f", 0.45);
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.045;
    ctx.fillRect(bx, top + 1.15, 0.38, 0.48);
    ctx.strokeRect(bx, top + 1.15, 0.38, 0.48);

    // Ceiling lamps with warm downward light cones.
    const lampCount = Math.max(2, Math.round(roof.w / 4));
    for (let i = 0; i < lampCount; i++) {
      const lx = roof.x + ((i + 0.5) * roof.w) / lampCount;
      const ly = top + 0.42;
      ctx.fillStyle = "rgba(255, 224, 130, 0.19)";
      ctx.beginPath();
      ctx.moveTo(lx - 0.18, ly);
      ctx.lineTo(lx + 0.18, ly);
      ctx.lineTo(lx + 1.25, baseY - 0.05);
      ctx.lineTo(lx - 1.25, baseY - 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255, 218, 105, 0.32)";
      ctx.beginPath();
      ctx.arc(lx, ly, 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd66b";
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.045;
      ctx.beginPath();
      ctx.arc(lx, ly, 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Grounded clearance sign before the left entrance arch.
    const sx = roof.x - 2.3;
    ctx.fillStyle = mix(th.ground, "#6b4d38", 0.5);
    ctx.fillRect(sx - 0.05, baseY - 1.5, 0.1, 1.5);
    ctx.fillStyle = PAPER;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.06;
    ctx.fillRect(sx - 0.95, baseY - 2.1, 1.9, 0.62);
    ctx.strokeRect(sx - 0.95, baseY - 2.1, 1.9, 0.62);
    ctx.font = "800 0.3px " + FONT;
    ctx.textAlign = "center";
    ctx.fillStyle = INK;
    ctx.fillText(roof.clearance.toFixed(2) + " m", sx, baseY - 1.69);
    ctx.restore();
  }

  /** Side cutaway: the visible ceiling is the exact underside of the collider.
   * Keep the driving corridor open so the vehicle stays visible throughout. */
  private drawTunnelFront(roof: Tunnel, line: string) {
    const { ctx } = this;
    const th = this.course.theme;
    const baseY = roof.y ?? 0;
    const top = baseY - roof.clearance;
    ctx.save();
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.06;
    ctx.lineJoin = "round";
    // Solid rock above the corridor; no foreground wall over the road.
    ctx.fillStyle = mix(th.ground, "#3a2818", 0.45);
    ctx.beginPath();
    ctx.moveTo(roof.x, top);
    ctx.lineTo(roof.x, top - 0.8);
    ctx.quadraticCurveTo(roof.x + roof.w * 0.25, top - 2.5, roof.x + roof.w * 0.5, top - 2.5);
    ctx.quadraticCurveTo(roof.x + roof.w * 0.75, top - 2.5, roof.x + roof.w, top - 0.8);
    ctx.lineTo(roof.x + roof.w, top);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Concrete ceiling has the same x span and bottom edge as the physics roof.
    ctx.fillStyle = mix(th.ground, PAPER, 0.5);
    ctx.fillRect(roof.x, top - 0.45, roof.w, 0.45);
    ctx.strokeRect(roof.x, top - 0.45, roof.w, 0.45);
    ctx.lineWidth = 0.035;
    for (let x = roof.x + 1; x < roof.x + roof.w; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x, top - 0.45);
      ctx.lineTo(x, top);
      ctx.stroke();
    }
    // Hazard markings stay above the opening rather than narrowing it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(roof.x, top - 0.22, roof.w, 0.2);
    ctx.clip();
    ctx.fillStyle = "#ffd447";
    ctx.fillRect(roof.x, top - 0.22, roof.w, 0.2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.12;
    for (let x = roof.x - 0.3; x < roof.x + roof.w + 0.3; x += 0.5) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + 0.22, top - 0.22);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  private drawFlag(line: string) {
    const { ctx } = this;
    const x = this.course.finishX;
    const y = this.scene.finishY;
    const top = y - 3.4;
    ctx.strokeStyle = line;
    ctx.lineWidth = 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, top);
    ctx.stroke();
    const cols = 6;
    const rows = 4;
    const cw = 0.34;
    const ch = 0.3;
    const wave = (i: number) => Math.sin(this.time * 5 - i * 0.9) * 0.07 * i * 0.5;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        ctx.fillStyle = (i + j) % 2 ? PAPER : INK;
        ctx.beginPath();
        ctx.moveTo(x + i * cw, top + j * ch + wave(i));
        ctx.lineTo(x + (i + 1) * cw, top + j * ch + wave(i + 1));
        ctx.lineTo(x + (i + 1) * cw, top + (j + 1) * ch + wave(i + 1));
        ctx.lineTo(x + i * cw, top + (j + 1) * ch + wave(i));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) ctx.lineTo(x + i * cw, top + wave(i));
    for (let i = cols; i >= 0; i--) ctx.lineTo(x + i * cw, top + rows * ch + wave(i));
    ctx.closePath();
    ctx.stroke();
  }

  reset() {
    this.time = 0;
  }
}
