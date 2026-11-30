import { drawFarmBarn, drawRoadWorkshop } from "./farm-buildings";
import { bodyDecoration, underglow, nitroBooster, nitroMount } from "./cosmetics";
import { dentOutline } from "../engine/damage";
// The world on screen: sky, hills, ground, toys, the machine, dust and confetti.

import type { Body } from "planck";
import { type Course, type Tunnel, courseTunnels, groundAt } from "../engine/courses";
import type { Sim, SimPart } from "../engine/sim";
import { COLORS, FONT, INK, PAPER, type PartLook, type PartPaths, drawPart, mix, partPaths, rng } from "./ink";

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

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  r: number;
}

interface Confetto {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  c: string;
  w: number;
}

interface PartDraw {
  version: number;
  outline: import("../engine/geom").Pt[];
  paths: PartPaths;
  look: PartLook;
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
  shake = 0;
  course!: Course;
  private scene!: Scene;
  private particles: Particle[] = [];
  private confetti: Confetto[] = [];
  private cache = new WeakMap<SimPart, PartDraw>();
  private squash = new Map<Body, { s: number; v: number }>();
  private time = 0;

  constructor(readonly canvas: HTMLCanvasElement, private presentation: {finishFlag?:boolean;distanceSigns?:boolean;sceneryExclusion?:{x:number;w:number}[]} = {}) {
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
    const clouds = Array.from({ length: 7 }, () => ({ x: r(), y: 0.06 + r() * 0.3, s: 0.6 + r() * 0.9, v: 0.004 + r() * 0.006 }));
    const stars = Array.from({ length: 70 }, () => ({ x: r(), y: r() * 0.75, r: 0.6 + r() * 1.8 }));
    const scenery: Scene["scenery"] = [];
    for (let x = -7; x < c.finishX + 26; x += 3.5 + r() * 6) {
      const y = groundAt(c, x);
      const y2 = groundAt(c, x + 0.5);
      const y0 = groundAt(c, x - 0.5);
      if (y === null || y2 === null || y0 === null) continue;
      if (Math.abs(y2 - y0) > 0.5 || Math.abs(x - c.finishX) < 2.5 || Math.abs(x) < 1.5) continue;
      if (c.landmarks?.some(m => m.type === "sign" && Math.abs(m.x - x) < 3.5)) continue;
      if (c.construction) continue;
      if(this.presentation.sceneryExclusion?.some(zone=>x>=zone.x&&x<=zone.x+zone.w))continue;
      scenery.push({ x, y, kind: Math.floor(r() * 3), s: 0.75 + r() * 0.7, tilt: (r() - 0.5) * 0.16 });
    }
    const signs: Scene["signs"] = [];
    for (let n = 20; this.presentation.distanceSigns!==false && n < c.finishX - 6; n += 20) {
      const y = groundAt(c, n);
      if (c.landmarks?.some(m => m.type === "sign" && Math.abs(m.x - n) < 3)) continue;
      if (y !== null && groundAt(c, n - 0.6) !== null && groundAt(c, n + 0.6) !== null) signs.push({ x: n, y, n });
    }
    this.scene = { fills, lines, tufts, specks, hills, clouds, stars, finishY: groundAt(c, c.finishX) ?? 0, scenery, signs };
    this.particles = [];
    this.confetti = [];
  }

  /** A puff where something landed or a wheel dug in. */
  puff(x: number, y: number, n: number, speed: number) {
    for (let i = 0; i < n && this.particles.length < 160; i++) {
      const a = -Math.PI * Math.random();
      const v = speed * (0.3 + Math.random());
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v * 0.6,
        life: 0,
        max: 0.35 + Math.random() * 0.4,
        r: 0.07 + Math.random() * 0.12,
      });
    }
  }

  impact(body: Body | null, power: number) {
    this.shake = Math.min(0.28, this.shake + power * 0.012);
    if (!body) return;
    const sq = this.squash.get(body) ?? { s: 0, v: 0 };
    sq.v += Math.min(2.4, power * 0.22);
    this.squash.set(body, sq);
  }

  party() {
    for (let i = 0; i < 110; i++) {
      this.confetti.push({
        x: this.w * (0.2 + Math.random() * 0.6),
        y: this.h * 0.35,
        vx: (Math.random() - 0.5) * 900,
        vy: -300 - Math.random() * 700,
        a: Math.random() * 6,
        va: (Math.random() - 0.5) * 14,
        c: [...COLORS, PAPER, INK][i % 7],
        w: 7 + Math.random() * 9,
      });
    }
  }

  /** Move the camera towards a point. `snap` jumps there. */
  follow(x: number, y: number, anchor: number, dt: number, snap = false) {
    const k = snap ? 1 : 1 - Math.exp(-dt * 4.2);
    this.cam.x += (x - this.cam.x) * k;
    this.cam.y += (y - this.cam.y) * (snap ? 1 : 1 - Math.exp(-dt * 2.6));
    this.anchor += (anchor - this.anchor) * (snap ? 1 : 1 - Math.exp(-dt * 5));
  }

  draw(sim: Sim | null, dt: number) {
    // Keep animation-frame indices valid even if a caller supplies a stale
    // first timestamp or an invalid delta.
    dt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    this.time += dt;
    const { ctx, w, h, dpr, ppm } = this;
    const c = this.course;
    const th = c.theme;
    const sc = this.scene;
    const boil = Math.floor(this.time * 7) % 2;
    this.shake *= Math.exp(-dt * 9);
    const sx = (Math.random() - 0.5) * this.shake * ppm;
    const sy = (Math.random() - 0.5) * this.shake * ppm;
    const ox = w / 2 - this.cam.x * ppm + sx;
    const oy = h * this.anchor - this.cam.y * ppm + sy;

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
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 3; ctx.stroke();
    if (!th.night) {
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6 + this.time * 0.06;
        ctx.moveTo(sunX + Math.cos(a) * sunR * 1.15, sunY + Math.sin(a) * sunR * 1.15);
        ctx.lineTo(sunX + Math.cos(a) * sunR * 1.3, sunY + Math.sin(a) * sunR * 1.3);
      }
      ctx.stroke();
    }
    sc.hills.forEach((hl, i) => {
      const par = 0.1 + i * 0.16;
      const base = h * (0.5 + i * 0.1) - this.cam.y * ppm * par * 0.5 + (this.anchor - 0.64) * h * 0.5;
      ctx.fillStyle = i === 0 ? mix(th.sky, th.far, 0.55) : th.far;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let px = 0; px <= w + 16; px += 16) {
        const x = px + this.cam.x * ppm * par;
        let y = 0;
        for (let k = 0; k < 3; k++) y += hl.amp[k] * Math.sin(x * hl.freq[k] + hl.phase[k]);
        ctx.lineTo(px, base - y * h * 0.11);
      }
      ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
    });
    for (const cl of sc.clouds) {
      const span = w + 400;
      const px = ((((cl.x + this.time * cl.v) * span - this.cam.x * 9) % span) + span) % span - 200;
      const py = cl.y * h;
      const scale = cl.s * Math.min(1.2, w / 700);
      ctx.save(); ctx.translate(px, py); ctx.scale(scale, scale);
      ctx.beginPath();
      ctx.moveTo(-55, 12); ctx.bezierCurveTo(-80, -10, -40, -36, -19, -20);
      ctx.bezierCurveTo(-5, -62, 47, -48, 44, -15);
      ctx.bezierCurveTo(78, -26, 91, 15, 55, 18); ctx.closePath();
      ctx.fillStyle = th.night ? "rgba(255,255,255,0.12)" : "#fffdf6";
      ctx.fill();
      if (!th.night) { ctx.strokeStyle = line; ctx.lineWidth = 2.5; ctx.stroke(); }
      ctx.restore();
    }

    // The world, in metres.
    ctx.setTransform(dpr * ppm, 0, 0, dpr * ppm, dpr * ox, dpr * oy);
    const left = (0 - ox) / ppm - 2;
    const right = (w - ox) / ppm + 2;

    // Seesaw stands sit behind the ground line.
    if (sim) {
      for (const p of sim.props) {
        if (p.kind !== "seesaw" || !p.pivot) continue;
        ctx.fillStyle = PAPER;
        ctx.strokeStyle = line;
        ctx.lineWidth = 0.08;
        ctx.beginPath();
        ctx.moveTo(p.pivot.x, p.pivot.y - 0.05);
        ctx.lineTo(p.pivot.x - 0.7, p.pivot.y + 9);
        ctx.lineTo(p.pivot.x + 0.7, p.pivot.y + 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    if (c.construction) {
      ctx.save(); ctx.strokeStyle = "#809499"; ctx.lineWidth = .035;
      for (let x = -7; x < c.finishX + 7; x += 2.5) {
        if (x < left - 3 || x > right + 3) continue;
        const y0 = groundAt(c, x), y1 = groundAt(c, x + 2.5);
        if (y0 === null || y1 === null) continue;
        ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y0 - 1.5);
        ctx.lineTo(x + 2.5, y1 - 1.5); ctx.lineTo(x + 2.5, y1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y0 - .3); ctx.lineTo(x + 2.5, y1 - .3); ctx.stroke();
        for (let i = 1; i < 5; i++) {
          const px = x + i * .5, py = groundAt(c, px) ?? y0;
          ctx.beginPath(); ctx.moveTo(px, py - .3); ctx.lineTo(px, py - 1.5); ctx.stroke();
        }
      }
      ctx.restore();
    }
    this.drawFarmLandscape(line,left,right);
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
      ctx.save(); ctx.lineCap = "round";
      ctx.strokeStyle = "#71503c"; ctx.lineWidth = 0.16;
      ctx.beginPath();
      let started = false;
      for (let x = patch.x; x <= patch.x + patch.w; x += 0.15) {
        const y = groundAt(c, x);
        if (y === null) { started = false; continue; }
        if (!started) ctx.moveTo(x, y + 0.04); else ctx.lineTo(x, y + 0.04);
        started = true;
      }
      ctx.stroke(); ctx.strokeStyle = "#ba9062"; ctx.lineWidth = 0.035;
      for (let x = patch.x + 0.3; x < patch.x + patch.w - 0.4; x += 0.8) {
        const y = groundAt(c, x); if (y === null) continue;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.35, y); ctx.stroke();
      }
      ctx.restore();
    }
    for (const tunnel of courseTunnels(c)) this.drawTunnelBack(tunnel, line);
    if(this.presentation.finishFlag!==false)this.drawFlag(line);
    if (c.construction) this.drawConstruction(sim, left, right);

    if (sim) {
      for (const p of sim.props) {
        if (p.kind === "gate") continue;
        const pos = p.body.getPosition();
        if (pos.x < left - 8 || pos.x > right + 8) continue;
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(p.body.getAngle());
        if(p.kind==="liftBridge") {
          ctx.fillStyle="#617c86";ctx.strokeStyle=INK;ctx.lineWidth=.05;
          ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.strokeRect(-p.w/2,-p.h/2,p.w,p.h);
          ctx.strokeStyle="#ffd447";ctx.lineWidth=.06;
          for(let x=-p.w/2+.1;x<p.w/2;x+=.5){ctx.beginPath();ctx.moveTo(x,-p.h/2);ctx.lineTo(x+.2,p.h/2);ctx.stroke();}
          ctx.restore();continue;
        }
        if (p.kind === "log" || p.kind === "rock") {
          const r = p.w / 2;
          if (p.kind === "rock") {
            // Faceted stone, kept close to the circular collision silhouette.
            const random = rng(Math.round(pos.x * 997 + pos.y * 131));
            const count = 7;
            const vertices = Array.from({ length: count }, (_, i) => {
              const a = -Math.PI / 2 + i * Math.PI * 2 / count;
              const radius = r * (0.92 + random() * 0.08);
              return { x: Math.cos(a) * radius, y: Math.sin(a) * radius };
            });
            ctx.beginPath();
            vertices.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y));
            ctx.closePath();
            ctx.fillStyle = th.night ? "#9693b0" : "#919b9d"; ctx.fill();
            ctx.save(); ctx.clip();
            const face = (indices: number[], color: string) => {
              ctx.beginPath(); ctx.moveTo(-r * 0.12, -r * 0.14);
              for (const i of indices) ctx.lineTo(vertices[i].x, vertices[i].y);
              ctx.closePath(); ctx.fillStyle = color; ctx.fill();
            };
            face([4, 5, 6, 0], th.night ? "#b9b4cf" : "#c2ccca");
            face([1, 2, 3, 4], th.night ? "#686780" : "#626f76");
            // Fractures and mineral chips vary per stone, inside its real silhouette.
            ctx.strokeStyle = "#455052"; ctx.lineWidth = r * 0.035;
            ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 0.65); ctx.lineTo(-r * 0.08, -r * 0.2);
            ctx.lineTo(r * 0.16, r * 0.08); ctx.lineTo(r * 0.05, r * 0.5);
            ctx.moveTo(-r * 0.08, -r * 0.2); ctx.lineTo(-r * 0.43, -r * 0.08); ctx.stroke();
            for (let i = 0; i < 7; i++) {
              const x = (random() - 0.5) * r * 1.5, y = (random() - 0.5) * r * 1.4;
              ctx.fillStyle = i % 2 ? "#d4d6bc" : "#586459";
              ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.12, y - r * 0.05); ctx.lineTo(x + r * 0.08, y + r * 0.07); ctx.closePath(); ctx.fill();
            }
            const muddy = c.mud?.some(m => pos.x >= m.x && pos.x <= m.x + m.w);
            if (muddy) {
              ctx.fillStyle = "#77543f";
              ctx.beginPath(); ctx.ellipse(0, r * 0.7, r, r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.strokeStyle = "#e5e9db"; ctx.lineWidth = r * 0.08;
            ctx.beginPath(); ctx.moveTo(vertices[6].x * 0.8, vertices[6].y * 0.8); ctx.lineTo(vertices[0].x * 0.8, vertices[0].y * 0.8); ctx.stroke();
            ctx.restore();
            ctx.strokeStyle = line; ctx.lineWidth = Math.min(0.035, r * 0.14);
            ctx.beginPath(); vertices.forEach((v, i) => i ? ctx.lineTo(v.x, v.y) : ctx.moveTo(v.x, v.y)); ctx.closePath(); ctx.stroke();
            ctx.restore(); continue;
          }
          ctx.fillStyle = p.kind === "log" ? "#f4b860" : mix(th.ground, PAPER, 0.55);
          ctx.strokeStyle = line; ctx.lineWidth = 0.045;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (p.kind === "log") {
            ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.85, 0); ctx.stroke();
          }
          ctx.restore(); continue;
        }
        ctx.fillStyle = p.kind === "brick" ? "#d76b45" : p.kind === "crate" ? PAPER : "#f4b860";
        ctx.strokeStyle = line;
        ctx.lineWidth = 0.07;
        ctx.beginPath();
        ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.fill();
        ctx.stroke();
        if (p.kind === "brick") {
          ctx.fillStyle = "#f4ac7b"; ctx.fillRect(-p.w / 2 + .025, -p.h / 2 + .025, p.w - .05, .09);
          ctx.fillStyle = "#a9472f"; ctx.fillRect(p.w / 2 - .09, -p.h / 2 + .12, .065, p.h - .15);
          ctx.strokeStyle = "#f4ac7b"; ctx.lineWidth = .025;
          ctx.beginPath(); ctx.moveTo(-p.w * .35, -p.h * .22); ctx.lineTo(p.w * .32, -p.h * .22); ctx.stroke();
          ctx.fillStyle = "#7d3b2d";
          ctx.fillRect(-p.w * .3, -.025, .055, .05); ctx.fillRect(p.w * .1, -.025, .055, .05);
        }
        if (p.kind === "crate") {
          ctx.lineWidth = 0.045;
          ctx.beginPath();
          ctx.moveTo(-p.w / 2, -p.h / 2);
          ctx.lineTo(p.w / 2, p.h / 2);
          ctx.moveTo(p.w / 2, -p.h / 2);
          ctx.lineTo(-p.w / 2, p.h / 2);
          ctx.stroke();
        }
        ctx.restore();
      }
      this.drawDoodle(sim, dt, boil);
      if (sim.trailerHitch) {
        const hitch = sim.trailerHitch;
        const pos = hitch.bar.getPosition();
        ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(hitch.bar.getAngle());
        ctx.lineJoin = "round"; ctx.fillStyle = "#a7bcc2"; ctx.strokeStyle = "#253c42"; ctx.lineWidth = .035;
        ctx.fillRect(-hitch.length / 2 - .05, -.065, hitch.length + .1, .13);
        ctx.strokeRect(-hitch.length / 2 - .05, -.065, hitch.length + .1, .13);
        for (const x of [-hitch.length / 2, hitch.length / 2]) {
          ctx.fillStyle = "#ffc345"; ctx.beginPath(); ctx.arc(x, 0, .09, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#253c42"; ctx.beginPath(); ctx.arc(x, 0, .025, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }
    for (const tunnel of courseTunnels(c)) this.drawTunnelFront(tunnel, line);

    // Dust.
    const g = c.gravity;
    this.particles = this.particles.filter((p) => (p.life += dt) < p.max);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += g * 0.12 * dt;
      p.vx *= 1 - dt * 2;
      const k = 1 - p.life / p.max;
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = line;
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + k), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    this.drawWeather(ox, oy);

    // Confetti, in screen pixels.
    if (this.confetti.length) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.confetti = this.confetti.filter((f) => f.y < h + 40);
      for (const f of this.confetti) {
        f.vy += 1500 * dt;
        f.vx *= 1 - dt * 1.2;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.a += f.va * dt;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.a);
        ctx.fillStyle = f.c;
        ctx.fillRect(-f.w / 2, -f.w / 4, f.w, f.w / 2);
        ctx.restore();
      }
    }
  }

  private drawWeather(ox: number, oy: number) {
    const weather = this.course.weather;
    if (!weather) return;
    const { ctx, w, h, dpr, ppm } = this;
    const sheltered = (x: number, y: number) => courseTunnels(this.course).some(t => {
      const wx = (x - ox) / ppm, wy = (y - oy) / ppm;
      return wx >= t.x - 0.7 && wx <= t.x + t.w + 0.7 && wy <= (t.y ?? 0);
    });
    ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = this.course.theme.night ? "rgba(198,220,238,0.45)" : "rgba(226,242,247,0.6)";
    ctx.lineWidth = 1.3;
    const count = Math.round(Math.min(240, w * h / 4500) * weather.rain);
    for (let i = 0; i < count; i++) {
      const x = ((i * 137.51 + this.time * weather.wind * 95) % (w + 80) + w + 80) % (w + 80) - 40;
      const y = (i * 83.17 + this.time * 440) % (h + 35) - 20;
      if (sheltered(x, y) || sheltered(x + weather.wind * 9, y + 13)) continue;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + weather.wind * 9, y + 13); ctx.stroke();
    }
    // Wind-borne leaves make gusts legible without covering the vehicle.
    ctx.fillStyle = "#d6b76d";
    for (let i = 0; i < Math.round(Math.abs(weather.wind) * 12); i++) {
      const x = ((i * 211 + this.time * weather.wind * 120) % (w + 50) + w + 50) % (w + 50) - 25;
      const y = h * (0.25 + (i * 0.137) % 0.6) + Math.sin(this.time * 2 + i) * 20;
      if (sheltered(x, y)) continue;
      ctx.beginPath(); ctx.ellipse(x, y, 4, 1.8, this.time + i, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** Trees, wildflowers, mushrooms and trail signs. */
  private drawFarmLandscape(line:string,left:number,right:number){
    const farm=this.course.farmLandscape;if(!farm)return;
    const {ctx}=this,e=farm.entrance;
    if(right<e-150||left>e+150)return;
    ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
    const rise=farm.rise??6.6;
    const surface=(x:number)=>-1-(rise-1)*Math.exp(-(((x-(e-8))/65)**2));
    ctx.fillStyle=this.course.theme.ground;ctx.strokeStyle=line;ctx.lineWidth=.045;
    ctx.beginPath();ctx.moveTo(e-150,12);
    for(let x=e-150;x<=e+150;x+=.8)ctx.lineTo(x,surface(x));
    ctx.lineTo(e+150,12);ctx.closePath();ctx.fill();
    const plot=(x:number,w:number,h:number,kind:number)=>{
      ctx.beginPath();ctx.moveTo(x,surface(x)+.65);
      ctx.bezierCurveTo(x+w*.25,surface(x+w*.25)+.4,x+w*.65,surface(x+w*.65)+.45,x+w*.85,surface(x+w*.85)+.6);
      ctx.lineTo(x+w,surface(x+w)+h+.8);ctx.quadraticCurveTo(x+w*.4,surface(x+w*.4)+h+.7,x-.45,surface(x)+h+.8);ctx.closePath();
      ctx.fillStyle=kind===0?"#a57b48":kind===1?"#c2ad58":kind===2?mix(this.course.theme.ground,INK,.18):"#9d8256";ctx.fill();
      ctx.save();ctx.clip();
      if(kind===0||kind===3){ctx.strokeStyle=kind===0?"#d0a66b":"#c3a574";ctx.lineWidth=.04;for(let i=-1;i<16;i++){ctx.beginPath();ctx.moveTo(x+i*.8,surface(x)-1);ctx.lineTo(x+i*.8+2.5,surface(x)+h+2);ctx.stroke();}}
      else{for(let row=0;row<3;row++)for(let i=0;i<18;i++){const px=x+i*.6,py=surface(px)+.7+row*.28;ctx.strokeStyle=kind===1?"#f0d47e":"#93ce78";ctx.lineWidth=.035;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px,py-.2);ctx.moveTo(px,py-.08);ctx.lineTo(px-.08,py-.16);ctx.moveTo(px,py-.1);ctx.lineTo(px+.08,py-.21);ctx.stroke();}}
      ctx.restore();
    };
    plot(e-30,8,.7,0);plot(e-19,10,.85,1);plot(e+10,8,.8,2);plot(e+24,12,.75,3);
    for(const [x,size] of [[e-35,.5],[e-32,.65],[e-21,.55],[e-6,.5],[e+20,.65],[e+39,.5],[e+43,.65]]){
      ctx.save();ctx.translate(x,surface(x)+.15);ctx.scale(size,size);ctx.lineWidth=.065;ctx.strokeStyle=line;ctx.fillStyle="#a57448";ctx.fillRect(-.09,-1.3,.18,1.3);ctx.strokeRect(-.09,-1.3,.18,1.3);
      ctx.fillStyle=mix(this.course.theme.ground,"#17b884",.6);ctx.beginPath();ctx.moveTo(0,-2.6);ctx.lineTo(-.75,-.85);ctx.lineTo(.75,-.85);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    ctx.save();ctx.translate(farm.farmX,surface(farm.farmX)+.12);ctx.scale(.44,.44);ctx.strokeStyle=line;ctx.lineWidth=.09;
    drawFarmBarn(ctx,line);
    ctx.restore();ctx.restore();
  }

  private drawScenery(line: string, left: number, right: number) {
    const { ctx } = this;
    const th = this.course.theme;
    for (const item of this.scene.scenery) {
      if (item.x < left || item.x > right) continue;
      ctx.save(); ctx.translate(item.x, item.y); ctx.scale(item.s, item.s);
      ctx.strokeStyle = line; ctx.lineWidth = 0.05;
      if (item.kind === 0) {
        ctx.fillStyle = "#ba7049"; ctx.fillRect(-0.09, -1.7, 0.18, 1.7);
        ctx.fillStyle = th.night ? "#a49bda" : mix(th.ground, "#17b884", 0.6);
        ctx.beginPath(); ctx.moveTo(0, -2.5); ctx.lineTo(-0.7, -0.7); ctx.lineTo(0.7, -0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (item.kind === 1) {
        ctx.strokeStyle = th.night ? "#a49bda" : "#15875e";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-0.12, -0.3, 0, -0.65); ctx.stroke();
        ctx.fillStyle = th.sun;
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 2 / 5;
          ctx.beginPath(); ctx.arc(Math.cos(a) * 0.15, -0.65 + Math.sin(a) * 0.15, 0.11, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(0, -0.65, 0.09, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = PAPER; ctx.fillRect(-0.07, -0.35, 0.14, 0.35);
        ctx.fillStyle = COLORS[th.night ? 4 : 0];
        ctx.beginPath(); ctx.arc(0, -0.32, 0.32, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = PAPER; ctx.beginPath(); ctx.arc(-0.1, -0.47, 0.04, 0, Math.PI * 2); ctx.arc(0.1, -0.44, 0.05, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    ctx.font = '600 0.23px ' + FONT; ctx.textAlign = "center";
    for (const sign of this.scene.signs) {
      if (sign.x < left || sign.x > right) continue;
      ctx.fillStyle = "#ba7049"; ctx.fillRect(sign.x - 0.035, sign.y - 0.9, 0.07, 0.9);
      ctx.fillStyle = PAPER; ctx.fillRect(sign.x - 0.35, sign.y - 1.1, 0.7, 0.35);
      ctx.fillStyle = INK; ctx.fillText(String(sign.n), sign.x, sign.y - 0.85);
    }
    // Warning boards mark actual physics obstacles, before the approach.
    ctx.font = '800 0.28px ' + FONT;
    for (let i = 0; i < this.course.props.length; i++) {
      const p = this.course.props[i];
      if (p.type !== "rock" && p.type !== "log") continue;
      const prev = this.course.props[i - 1];
      if (prev && (prev.type === "rock" || prev.type === "log") && p.x - prev.x < 4) continue;
      const x = p.x - 2;
      const y = groundAt(this.course, x);
      if (y === null || x < left || x > right) continue;
      ctx.fillStyle = INK; ctx.fillRect(x - 0.025, y - 1.1, 0.05, 1.1);
      ctx.fillStyle = "#ffc928";
      ctx.beginPath(); ctx.moveTo(x, y - 1.55); ctx.lineTo(x + 0.35, y - 0.95); ctx.lineTo(x - 0.35, y - 0.95); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 0.04; ctx.stroke();
      ctx.fillStyle = INK; ctx.fillText("!", x, y - 1.06);
    }
  }

  private drawConstruction(sim: Sim | null, left: number, right: number) {
    const {ctx} = this;
    ctx.save(); ctx.lineWidth = .045; ctx.strokeStyle = INK;
    for (let x = 3; x < this.course.finishX; x += 7) {
      if (x < left - 3 || x > right + 3) continue;
      const y = groundAt(this.course, x) ?? 0;
      ctx.fillStyle = "#ff8c3b"; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .22, y - .65); ctx.lineTo(x + .44, y); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fff5d8"; ctx.fillRect(x + .12, y - .32, .2, .09);
    }
    for(const [i,stop] of (this.course.serviceStops??[]).entries()) {
      if(stop.x<left-7 || stop.x>right+7)continue;
      const y=groundAt(this.course,stop.x)??0;
      const done=(sim?.serviceIndex??0)>i, active=(sim?.serviceIndex??0)===i;
      ctx.fillStyle=done?"#54bc90":active?"#ffd447":"#879c9d";
      ctx.fillRect(stop.x-stop.w/2,y-.025,stop.w,.08);
      ctx.strokeStyle=done?"#2d765b":"#263c38";ctx.lineWidth=.05;
      for(const x of [stop.x-stop.w/2,stop.x+stop.w/2]) {
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-1);ctx.stroke();
      }
      ctx.fillStyle="#fff4d2";ctx.fillRect(stop.x-2,y-3.7,4,.85);ctx.strokeRect(stop.x-2,y-3.7,4,.85);
      ctx.font='800 .25px '+FONT;ctx.textAlign="center";ctx.fillStyle=INK;
      ctx.fillText(done?"OPERATIUNE INCHEIATA":stop.label,stop.x,y-3.32);
      ctx.font='700 .18px '+FONT;ctx.fillText(stop.kind === "switch" ? "CABINA AICI - OPRESTE" : "CENTRUL BENEI AICI - OPRESTE",stop.x,y-2.6);
      if(active&&sim) {
        ctx.fillStyle="#263c38";ctx.fillRect(stop.x-1.5,y-2.35,3,.13);
        ctx.fillStyle="#5de69b";ctx.fillRect(stop.x-1.5,y-2.35,3*Math.min(1,sim.serviceHold/stop.hold),.13);
      }
      if(stop.kind==="load"||stop.kind==="unload") {
        const sx=stop.x-4;
        ctx.fillStyle="#cc704d";ctx.strokeStyle=INK;
        for(let j=0;j<6;j++) {const x=sx+(j%2)*.48,yy=y-.27-Math.floor(j/2)*.27;ctx.fillRect(x,yy,.44,.24);ctx.strokeRect(x,yy,.44,.24);}
        ctx.strokeStyle="#ce9e37";ctx.lineWidth=.1;
        ctx.beginPath();ctx.moveTo(stop.x-3,y);ctx.lineTo(stop.x-3,y-5);ctx.lineTo(stop.x+.8,y-5);ctx.stroke();
        ctx.strokeStyle=INK;ctx.lineWidth=.035;
        ctx.beginPath();ctx.moveTo(stop.x-.5,y-5);ctx.lineTo(stop.x-.5,y-4);ctx.stroke();
      }
    }
    for(const bridge of this.course.liftBridges??[]) {
      if(bridge.x>right+3||bridge.x+bridge.w<left-3)continue;
      ctx.fillStyle="#46525b";ctx.fillRect(bridge.x,bridge.y+.5,bridge.w,7);
      ctx.strokeStyle="#718791";ctx.lineWidth=.13;
      for(const x of [bridge.x+.3,bridge.x+bridge.w-.3]) {ctx.beginPath();ctx.moveTo(x,bridge.y+.3);ctx.lineTo(x,bridge.y+6);ctx.stroke();}
      const ready=(sim?.serviceIndex??0)>bridge.unlockAfter;
      const deck=sim?.props.find(p=>p.kind==="liftBridge"&&Math.abs(p.body.getPosition().x-(bridge.x+bridge.w/2))<.2);
      const raised=!!deck&&deck.body.getPosition().y<=bridge.y+.17;
      ctx.fillStyle=raised?"#58c792":"#ff8054";ctx.font='800 .27px '+FONT;ctx.textAlign="center";
      ctx.fillText(raised?"POD DESCHIS - TRAVERSEAZA":ready?"PODUL SE RIDICA - ASTEAPTA":"EXCAVATIE - ACTIVEAZA PODUL",bridge.x+bridge.w/2,bridge.y-1.5);
    }
    for (const belt of this.course.conveyors ?? []) {
      if (belt.x > right || belt.x + belt.w < left) continue;
      ctx.fillStyle = "#34454b"; ctx.strokeStyle = INK;
      ctx.fillRect(belt.x, belt.y - .04, belt.w, .32); ctx.strokeRect(belt.x, belt.y - .04, belt.w, .32);
      for (let x = belt.x + .3; x < belt.x + belt.w; x += .6) {
        ctx.fillStyle = "#879a9f"; ctx.beginPath(); ctx.arc(x, belt.y + .15, .085, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save(); ctx.beginPath(); ctx.rect(belt.x, belt.y - .08, belt.w, .2); ctx.clip();
      ctx.strokeStyle = "#ffd044"; ctx.lineWidth = .065;
      const t = sim?.t ?? this.time;
      const travel = belt.speed * (t + (belt.pulse ?? 0) * (1 - Math.cos(t * 1.7)) / 1.7);
      const offset = ((travel % 1.2) + 1.2) % 1.2;
      for (let x = belt.x - 1.2 + offset; x < belt.x + belt.w + 1.2; x += 1.2) {
        ctx.beginPath(); ctx.moveTo(x + .25, belt.y - .04); ctx.lineTo(x, belt.y + .02); ctx.lineTo(x + .25, belt.y + .08); ctx.stroke();
      }
      ctx.restore();
    }
    for (const gate of this.course.gates ?? []) {
      if (gate.x < left - 4 || gate.x > right + 4) continue;
      const panel = sim?.props.find(p => p.kind === "gate" && Math.abs(p.body.getPosition().x - gate.x) < .1);
      const bottom = panel ? panel.body.getPosition().y + 1.5 : gate.y - 5.5;
      const open = gate.y - bottom > 4.5;
      ctx.fillStyle = "#6c858a"; ctx.fillRect(gate.x - .55, gate.y - 8.7, .12, 8.7); ctx.fillRect(gate.x + .43, gate.y - 8.7, .12, 8.7);
      ctx.fillStyle = "#ffcb45"; ctx.strokeStyle = INK; ctx.lineWidth = .045;
      ctx.fillRect(gate.x - .3, bottom - 3, .6, 3); ctx.strokeRect(gate.x - .3, bottom - 3, .6, 3);
      for (let y = bottom - 2.9; y < bottom; y += .4) { ctx.beginPath(); ctx.moveTo(gate.x - .3, y); ctx.lineTo(gate.x + .3, y + .2); ctx.stroke(); }
      ctx.fillStyle = "#263c38"; ctx.fillRect(gate.x - 2.5, gate.y - 3.4, .55, 1.1);
      for (const [dy, on, color] of [[0, !open, "#ff654d"], [.5, open, "#5de69b"]] as const) {
        ctx.fillStyle = on ? color : "#526265"; ctx.beginPath(); ctx.arc(gate.x - 2.225, gate.y - 3.12 + dy, .16, 0, Math.PI * 2); ctx.fill();
      }
      ctx.font = '800 .22px ' + FONT; ctx.textAlign = "center"; ctx.fillStyle = INK;
      ctx.fillText(open ? "TRECI" : "ASTEAPTA", gate.x - 2.2, gate.y - 3.6);
    }
    ctx.restore();
  }

  private drawLandmarks(line: string, left: number, right: number) {
    const { ctx } = this;
    for (const mark of this.course.landmarks ?? []) {
      if (mark.x < left - 7 || mark.x > right + 7) continue;
      ctx.save();
      ctx.strokeStyle = line; ctx.lineWidth = 0.07; ctx.lineJoin = "round";
      if (mark.type === "creek") {
        const jump = this.course.jumps?.find(j => Math.abs(j.x - mark.x) < 0.1);
        const surface = jump?.waterY ?? mark.y + 1.2;
        const water = ctx.createLinearGradient(0, surface, 0, surface + 4);
        water.addColorStop(0, "#5bb5c0"); water.addColorStop(1, "#28586f");
        ctx.beginPath(); ctx.moveTo(mark.x, surface);
        for (let x = mark.x; x <= mark.x + mark.w; x += 0.12) ctx.lineTo(x, surface + Math.sin(x * 3 - this.time * 3) * 0.055);
        ctx.lineTo(mark.x + mark.w, surface + 12); ctx.lineTo(mark.x, surface + 12); ctx.closePath();
        ctx.fillStyle = water; ctx.fill();
        ctx.strokeStyle = "#c4e9db"; ctx.lineWidth = 0.035;
        for (let i = 0; i < 10; i++) {
          const x = mark.x + ((i * 0.73 + this.time * 0.8) % Math.max(0.5, mark.w - 0.7));
          const y = surface + 0.16 + i % 3 * 0.23;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 0.2, y - 0.05, x + 0.5, y); ctx.stroke();
        }
        if (jump) {
          // Broken deck fragments stop at the real collision edges.
          for (const side of [-1, 1]) {
            const x = side < 0 ? jump.x : jump.x + jump.w;
            const y = groundAt(this.course, x + side * 0.05);
            if (y === null) continue;
            ctx.strokeStyle = line; ctx.fillStyle = "#b68152"; ctx.lineWidth = 0.055;
            ctx.beginPath(); ctx.moveTo(x, y + 0.05); ctx.lineTo(x + side * 1.3, y + 0.05);
            ctx.lineTo(x + side * 1.3, y + 0.28); ctx.lineTo(x + side * 0.12, y + 0.28);
            ctx.lineTo(x + side * 0.23, y + 0.13); ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(x + side * 0.75, y); ctx.lineTo(x + side * 0.75, y - 0.8); ctx.stroke();
            ctx.strokeStyle = "#92744f";
            ctx.beginPath(); ctx.moveTo(x + side * 1.3, y - 0.65); ctx.lineTo(x + side * 0.2, y - 0.48); ctx.stroke();
          }
        }
        ctx.restore(); continue;
      }
      const y = groundAt(this.course, mark.x);
      if (y === null) { ctx.restore(); continue; }
      ctx.translate(mark.x, y);
      if (mark.type === "site") {
        // Open steel frame, crane, material stacks and site cabin.
        ctx.fillStyle = "#71888c"; ctx.fillRect(-3, -.25, 7, .25);
        ctx.strokeStyle = "#71888c"; ctx.lineWidth = .14;
        ctx.beginPath();
        for (let x = -2.5; x <= 3.5; x += 2) { ctx.moveTo(x, -.25); ctx.lineTo(x, -4.5); }
        for (const y of [-2.3, -4.5]) { ctx.moveTo(-2.5, y); ctx.lineTo(3.5, y); }
        ctx.moveTo(-2.5, -.25); ctx.lineTo(-.5, -2.3); ctx.moveTo(-.5, -2.3); ctx.lineTo(1.5, -4.5); ctx.stroke();
        ctx.strokeStyle = "#c68c22"; ctx.lineWidth = .12; ctx.fillStyle = "#ffc345";
        ctx.fillRect(4.4, -7.4, .4, 7.4); ctx.strokeRect(4.4, -7.4, .4, 7.4);
        ctx.fillRect(1, -7.4, 9, .3); ctx.strokeRect(1, -7.4, 9, .3);
        ctx.beginPath(); ctx.moveTo(4.6, -8); ctx.lineTo(1, -7.4); ctx.moveTo(4.6, -8); ctx.lineTo(9.7, -7.4); ctx.stroke();
        ctx.strokeStyle = line; ctx.lineWidth = .04;
        ctx.beginPath(); ctx.moveTo(8.4, -7.1); ctx.lineTo(8.4, -3.8); ctx.arc(8.55, -3.8, .15, Math.PI, 0, true); ctx.stroke();
        ctx.fillStyle = "#e88959";
        for (let i = 0; i < 3; i++) { ctx.fillRect(-1 + i * .65, -.6, .58, .32); ctx.strokeRect(-1 + i * .65, -.6, .58, .32); }
      } else if (mark.type === "sign") {
        ctx.fillStyle = "#b67b49"; ctx.fillRect(-0.06, -1.25, 0.12, 1.25);
        ctx.fillStyle = "#fff0ba";
        ctx.beginPath(); ctx.moveTo(-1.05, -1.6); ctx.lineTo(0.85, -1.6); ctx.lineTo(1.15, -1.3); ctx.lineTo(0.85, -1); ctx.lineTo(-1.05, -1); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.font = '800 0.21px ' + FONT; ctx.textAlign = "center"; ctx.fillText(mark.label, 0, -1.22);
      } else if (mark.type === "garden") {
        ctx.fillStyle = "#b17b50";
        ctx.fillRect(-2.2, -0.35, 4.4, 0.35);
        for (let i = 0; i < 7; i++) {
          const x = -1.9 + i * 0.6;
          ctx.strokeStyle = "#285d42"; ctx.lineWidth = 0.055;
          ctx.beginPath(); ctx.moveTo(x, -0.2); ctx.lineTo(x, -0.95); ctx.stroke();
          ctx.fillStyle = i % 2 ? "#ffd447" : "#ed795b";
          for (let j = 0; j < 5; j++) { const a = j * Math.PI * 2 / 5; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 0.14, -1 + Math.sin(a) * 0.14, 0.1, 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.fillStyle = "#f3dfb8"; ctx.strokeStyle = line;
        ctx.fillRect(-1.4, -2.1, 2.8, 0.55); ctx.strokeRect(-1.4, -2.1, 2.8, 0.55);
        ctx.fillStyle = INK; ctx.font = '800 0.22px ' + FONT; ctx.textAlign = "center"; ctx.fillText("GRĂDINA ILINCĂI", 0, -1.74);
      } else if (mark.type === "post") {
        ctx.fillStyle = "#f3dfb8"; ctx.fillRect(-1.7, -3.2, 3.4, 3.2); ctx.strokeRect(-1.7, -3.2, 3.4, 3.2);
        ctx.fillStyle = "#e76d50"; ctx.beginPath(); ctx.moveTo(-2, -3.2); ctx.lineTo(0, -4.3); ctx.lineTo(2, -3.2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ffd447"; ctx.fillRect(-1.3, -2.1, 0.8, 1); ctx.strokeRect(-1.3, -2.1, 0.8, 1);
        ctx.fillStyle = "#325e57"; ctx.fillRect(0.3, -1.8, 1, 1.8); ctx.strokeRect(0.3, -1.8, 1, 1.8);
        ctx.fillStyle = INK; ctx.font = '800 0.34px ' + FONT; ctx.textAlign = "center"; ctx.fillText("POȘTA", 0, -2.65);
        ctx.fillStyle = "#ed795b"; ctx.fillRect(-2.5, -1.3, 0.55, 0.7); ctx.strokeRect(-2.5, -1.3, 0.55, 0.7);
      } else if (mark.type === "workshop") {
        if(this.course.farmLandscape?.yard){ctx.translate(0,-225/32);ctx.scale(.85,.85);}
        drawRoadWorkshop(ctx,line);
      } else {
        ctx.fillStyle = "#fff0c9";
        ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.lineTo(-1.1, -5.6); ctx.lineTo(1.1, -5.6); ctx.lineTo(1.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ed795b";
        ctx.beginPath(); ctx.moveTo(-1.45, -5.6); ctx.lineTo(0, -6.7); ctx.lineTo(1.45, -5.6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#b57b50"; ctx.fillRect(-0.4, -1.3, 0.8, 1.3); ctx.strokeRect(-0.4, -1.3, 0.8, 1.3);
        ctx.fillStyle = "#93c9ca"; ctx.fillRect(-0.28, -2.6, 0.56, 0.65); ctx.strokeRect(-0.28, -2.6, 0.56, 0.65);
        ctx.save(); ctx.translate(0, -4.5); ctx.rotate(this.time * 0.3);
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2); ctx.fillStyle = "#d7e6cc"; ctx.fillRect(0.12, -0.14, 2.15, 0.5); ctx.strokeRect(0.12, -0.14, 2.15, 0.5);
          ctx.lineWidth = 0.035;
          for (let k = 1; k < 5; k++) { ctx.beginPath(); ctx.moveTo(k * 0.42, -0.14); ctx.lineTo(k * 0.42, 0.36); ctx.stroke(); }
        }
        ctx.restore(); ctx.fillStyle = "#e7b95a"; ctx.beginPath(); ctx.arc(0, -4.5, 0.16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = INK; ctx.font = '800 0.25px ' + FONT; ctx.textAlign = "center"; ctx.fillText("MOARA MAREI", 0, -3.2);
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
      ctx.beginPath(); ctx.arc(lx, ly, 0.36, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd66b";
      ctx.strokeStyle = line; ctx.lineWidth = 0.045;
      ctx.beginPath(); ctx.arc(lx, ly, 0.13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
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
    ctx.font = '800 0.3px ' + FONT;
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
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // Concrete ceiling has the same x span and bottom edge as the physics roof.
    ctx.fillStyle = mix(th.ground, PAPER, 0.5);
    ctx.fillRect(roof.x, top - 0.45, roof.w, 0.45);
    ctx.strokeRect(roof.x, top - 0.45, roof.w, 0.45);
    ctx.lineWidth = 0.035;
    for (let x = roof.x + 1; x < roof.x + roof.w; x += 1) {
      ctx.beginPath(); ctx.moveTo(x, top - 0.45); ctx.lineTo(x, top); ctx.stroke();
    }
    // Hazard markings stay above the opening rather than narrowing it.
    ctx.save();
    ctx.beginPath(); ctx.rect(roof.x, top - 0.22, roof.w, 0.2); ctx.clip();
    ctx.fillStyle = "#ffd447"; ctx.fillRect(roof.x, top - 0.22, roof.w, 0.2);
    ctx.strokeStyle = INK; ctx.lineWidth = 0.12;
    for (let x = roof.x - 0.3; x < roof.x + roof.w + 0.3; x += 0.5) {
      ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + 0.22, top - 0.22); ctx.stroke();
    }
    ctx.restore(); ctx.restore();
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

  private drawDoodle(sim: Sim, dt: number, boil: number) {
    const { ctx } = this;
    for (const sq of this.squash.values()) {
      // A quick damped spring: hit, squash, recover.
      sq.v += (-sq.s * 260 - sq.v * 16) * dt;
      sq.s += sq.v * dt;
    }
    const order = (p: SimPart) => (p.part.kind === "wheel" ? 2 : p.part.kind === "deco" ? 1 : 0);
    const parts = sim.parts.slice().sort((a, b) => order(a) - order(b));
    if (sim.doodle.appearance?.glow && sim.lead) {
      const positions = sim.parts.filter(p => !p.detached).flatMap(p => p.local.map(v => p.body.getWorldPoint(v)));
      if (positions.length) underglow(ctx, Math.min(...positions.map(p => p.x)), Math.max(...positions.map(p => p.x)), Math.max(...positions.map(p => p.y)), sim.doodle.appearance.glow, sim.doodle.appearance, sim.t, sim.driveInput);
    }
    for (const pass of [0, 1] as const) {
      for (const sp of parts) {
        let d = this.cache.get(sp);
        if (!d || d.version !== sim.damageVersion) {
          const wheel = sp.part.kind === "wheel";
          const outline = sp.part.kind === "body" ? dentOutline(sp.local, sim.doodle.damage?.filter(d => d.stroke === sp.part.stroke) ?? [], {
            x: sp.part.outline[0].x - sp.local[0].x, y: sp.part.outline[0].y - sp.local[0].y,
          }) : sp.local;
          d = {
            version: sim.damageVersion,
            outline,
            paths: partPaths(outline, sp.part.closed, sp.part.stroke + 1),
            look: {
              kind: sp.part.kind,
              color: sp.part.color,
              closed: sp.part.closed,
              radius: sp.part.circle ? sp.part.circle.r : sp.part.radius,
              cx: wheel ? 0 : 0,
              cy: 0,
            },
          };
          this.cache.set(sp, d);
        }
        const pos = sp.body.getPosition();
        const s = Math.max(-0.16, Math.min(0.16, this.squash.get(sp.body)?.s ?? 0));
        ctx.save();
        ctx.translate(pos.x, pos.y);
        if (s) ctx.scale(1 + s * 0.7, 1 - s);
        ctx.rotate(sp.body.getAngle());
        if (sp.part.kind === "wheel" && !sp.detached && sim.doodle.wheelDamage?.some(w => w.stroke === sp.part.stroke && w.state === "loose")) {
          const wobble = Math.sin(sim.t * 22 + sp.part.stroke) * .055;
          ctx.scale(1 + wobble, 1 - wobble * .6);
        }
        if (sp.part.kind === "deco" && sim.doodle.damage?.length) {
          const bodies = parts.filter(p => p.body === sp.body && p.part.kind === "body");
          if (bodies.length) {
            const clip = new Path2D();
            for (const body of bodies) {
              const drawing = this.cache.get(body);
              if (drawing) clip.addPath(drawing.paths.frames[boil]);
            }
            ctx.clip(clip);
          }
        }
        drawPart(ctx, d.look, d.paths.frames[boil], pass);
        if (pass === 1 && sp.part.kind === "body") bodyDecoration(ctx, d.outline, sim.doodle.appearance);
        ctx.restore();
      }
    }
    if (sim.lead && sim.tuning.setup?.nitro) {
      const mount = nitroMount(parts.filter(p => p.body === sim.lead && p.part.kind === "body").map(p => p.local));
      if (mount) {
        const position = sim.lead.getPosition();
        ctx.save(); ctx.translate(position.x, position.y); ctx.rotate(sim.lead.getAngle());
        nitroBooster(ctx, mount.x - .2, mount.y, sim.doodle.appearance?.glow || "#51d9d0", sim.nitroActive, sim.t);
        ctx.restore();
      }
    }
  }

  /** Dust from wheels that are pushing against the ground. */
  wheelDust(sim: Sim, input: number) {
    if (!input) return;
    for (const sp of sim.parts) {
      if (sp.part.kind !== "wheel" || !sp.grounded || sp.detached) continue;
      const r = sp.part.circle ? sp.part.circle.r : sp.part.radius;
      const slip = Math.abs(sp.body.getAngularVelocity()) * r;
      if (slip > 2 && Math.random() < Math.min(0.5, slip * 0.035)) {
        const p = sp.body.getPosition();
        this.puff(p.x - input * r * 0.6, p.y + r * 0.9, 1, 1.6);
        const last = this.particles[this.particles.length - 1];
        if (last) last.vx = -input * (1 + Math.random() * 2);
      }
    }
  }

  reset() {
    this.particles = [];
    this.confetti = [];
    this.squash.clear();
    this.shake = 0;
  }
}
