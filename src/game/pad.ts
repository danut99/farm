// The drawing pad. One canvas, one finger. Strokes are kept in metres so a
// doodle survives a resize or a reload, and every finished stroke is read
// straight away so the player sees what it became.

import { type Doodle, type Stroke, buildDoodle, emptyDoodle, partAt } from "../engine/doodle";
import { distToPath, pathLength, pointInRing, type Pt } from "../engine/geom";
import { joinStroke, nearestEnd, openStrokeEnds, type StrokeEnd } from "./stroke-links";
import { STARTERS } from "../engine/starters";
import { paintDoodle } from "./art";
import type { Sound } from "./audio";
import { FONT, INK, PAPER } from "./ink";

export class Pad {
  ctx: CanvasRenderingContext2D;
  strokes: Stroke[] = [];
  doodle: Doodle = emptyDoodle();
  color = 0;
  tool: "auto" | "body" | "wheel" | "erase" = "auto";
  /** Show the animated example until the first stroke. */
  hint = false;
  enabled = true;
  onChange: () => void = () => {};
  private w = 0;
  private h = 0;
  private dpr = 1;
  private ppm = 60;
  private live: Pt[] | null = null;
  private livePx = 0;
  private downAt = 0;
  private born = new Map<number, number>();
  private time = 0;
  private lastMove = 0;
  private past: Stroke[][] = [];
  private future: Stroke[][] = [];
  private erasing = false;
  private erased = false;
  private pointer: number | null = null;
  private pointerType = "mouse";
  private startEnd: StrokeEnd | null = null;
  private hoverEnd: StrokeEnd | null = null;

  private get linking() { return this.tool === "auto" || this.tool === "body"; }
  private get snapRadius() { return Math.min(.3, (this.pointerType === "mouse" ? 15 : 21) / this.ppm); }
  private endAt(point: Pt) {
    if (!this.linking) return null;
    return nearestEnd(point, openStrokeEnds(this.strokes, this.doodle).filter(end =>
      !(end.stroke === this.startEnd?.stroke && end.end === this.startEnd.end) &&
      (!this.live || this.strokes[end.stroke].color === (this.startEnd ? this.strokes[this.startEnd.stroke].color : this.color))), this.snapRadius);
  }

  get canUndo() { return this.past.length > 0; }
  get canRedo() { return this.future.length > 0; }

  private snapshot() {
    this.past.push(structuredClone(this.strokes));
    if (this.past.length > 50) this.past.shift();
    this.future = [];
  }

  constructor(
    readonly canvas: HTMLCanvasElement,
    private sound: Sound,
  ) {
    this.ctx = canvas.getContext("2d")!;
    canvas.addEventListener("pointerdown", (e) => this.down(e));
    canvas.addEventListener("pointermove", (e) => this.move(e));
    canvas.addEventListener("pointerup", (e) => this.up(e));
    canvas.addEventListener("pointercancel", e => { if (e.pointerId === this.pointer) this.cancel(); });
    canvas.addEventListener("lostpointercapture", () => { if (this.live) this.cancel(); });
    canvas.addEventListener("pointerleave", () => { this.hoverEnd = null; });
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ppm = Math.min(this.w / 5.6, this.h / 4.5);
  }

  private get baseY() {
    // On a tall pad the ground line moves up, so the drawing sits in the middle.
    return Math.min(this.h * 0.86, this.h / 2 + 2.1 * this.ppm);
  }

  private toPad(e: PointerEvent): Pt {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left - this.w / 2) / this.ppm, y: (e.clientY - r.top - this.baseY) / this.ppm };
  }

  private down(e: PointerEvent) {
    if (!this.enabled || this.live || (e.pointerType === "mouse" && e.button !== 0)) return;
    this.sound.wake();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic pointer has nothing to capture */
    }
    this.pointer = e.pointerId;
    this.pointerType = e.pointerType;
    this.startEnd = null;
    const point = this.toPad(e);
    this.startEnd = this.endAt(point);
    this.live = [{ ...(this.startEnd?.point ?? point) }];
    this.hoverEnd = this.startEnd;
    this.erasing = this.tool === "erase";
    this.erased = false;
    if (this.erasing) this.eraseAt(this.live[0]);
    this.livePx = 0;
    this.downAt = performance.now();
    this.hint = false;
    e.preventDefault();
  }

  private move(e: PointerEvent) {
    if (!this.live) {
      this.pointerType = e.pointerType;
      this.hoverEnd = this.enabled ? this.endAt(this.toPad(e)) : null;
      return;
    }
    if (e.pointerId !== this.pointer) return;
    const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [];
    for (const ev of events.length ? events : [e]) {
      const p = this.toPad(ev);
      const last = this.live[this.live.length - 1];
      const d = Math.hypot(p.x - last.x, p.y - last.y);
      if (this.erasing) {
        const steps = Math.max(1, Math.ceil(d * this.ppm / 6));
        for (let i = 1; i <= steps; i++) this.eraseAt({ x: last.x + (p.x - last.x) * i / steps, y: last.y + (p.y - last.y) * i / steps });
        this.live = [p];
        continue;
      }
      if (d * this.ppm < 1.5) continue;
      this.livePx += d * this.ppm;
      this.live.push(p);
    }
    if (this.erasing) return;
    this.hoverEnd = this.endAt(this.live[this.live.length - 1]);
    const now = performance.now();
    this.sound.pencil(Math.min(1, 0.3 + this.livePx / 600));
    this.lastMove = now;
  }

  private up(e: PointerEvent) {
    if (!this.live || e.pointerId !== this.pointer) return;
    if (this.erasing) {
      this.move(e);
      this.cancel();
      return;
    }
    this.move(e);
    const pts = this.live;
    const start = this.startEnd;
    let finish = this.endAt(pts[pts.length - 1]);
    // A new loop remains independent even when another line ends near it.
    const ownLoop = !start && this.linking && pathLength(pts) > .7 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) <= this.snapRadius;
    if (ownLoop) { pts[pts.length - 1] = { ...pts[0] }; finish = null; }
    else if (finish) pts[pts.length - 1] = { ...finish.point };
    this.cancel();
    if (this.livePx < 10 && performance.now() - this.downAt < 500) {
      if (!start) this.tap(this.toPad(e));
      return;
    }
    if (pts.length < 2 || this.livePx < 10) return;
    this.snapshot();
    const joined = joinStroke(this.strokes, { pts, color: this.color, ...(this.tool === "body" || this.tool === "wheel" ? { force: this.tool } : {}) }, start, finish);
    this.strokes = joined.strokes;
    this.born.clear();
    this.born.set(joined.changed, this.time);
    this.rebuild();
    this.sound.pop();
  }

  private cancel() {
    this.live = null;
    this.pointer = null;
    this.startEnd = null;
    this.hoverEnd = null;
    this.erasing = false;
    this.sound.pencil(0);
  }

  /** Erase whole strokes, including open lines, while keeping one undo per gesture. */
  private eraseAt(p: Pt) {
    const d = this.doodle;
    const q = { x: (p.x - d.origin.x) * d.scale, y: (p.y - d.origin.y) * d.scale };
    const radius = 12 / this.ppm;
    let stroke = -1;
    for (let i = d.parts.length - 1; i >= 0; i--) {
      const part = d.parts[i];
      if ((part.closed && pointInRing(q, part.outline)) || distToPath(q, part.outline, part.closed) <= radius * d.scale) {
        stroke = part.stroke; break;
      }
    }
    if (stroke < 0) {
      for (let i = this.strokes.length - 1; i >= 0; i--) {
        if (distToPath(p, this.strokes[i].pts, false) <= radius) { stroke = i; break; }
      }
    }
    if (stroke < 0) return;
    if (!this.erased) { this.snapshot(); this.erased = true; this.sound.undo(); }
    this.strokes.splice(stroke, 1);
    this.born.clear();
    this.rebuild();
  }

  /** A tap on a closed shape flips it between body and wheel. */
  private tap(p: Pt) {
    const d = this.doodle;
    const q = { x: (p.x - d.origin.x) * d.scale, y: (p.y - d.origin.y) * d.scale };
    const part = partAt(d, q);
    if (!part) return;
    const s = this.strokes[part.stroke];
    this.snapshot();
    s.force = part.kind === "wheel" ? "body" : "wheel";
    this.born.set(part.stroke, this.time);
    this.rebuild();
    this.sound.tick();
  }

  set(strokes: Stroke[]) {
    this.cancel();
    this.snapshot();
    this.strokes = strokes.map((s) => ({ ...s, pts: s.pts.slice() }));
    this.born.clear();
    this.strokes.forEach((_, i) => this.born.set(i, this.time + i * 0.06));
    this.hint = false;
    this.rebuild();
  }

  undo() {
    if (!this.canUndo) return;
    this.cancel();
    this.future.push(structuredClone(this.strokes));
    this.strokes = this.past.pop()!;
    this.born.clear();
    this.rebuild();
    this.sound.undo();
  }

  redo() {
    if (!this.canRedo) return;
    this.cancel();
    this.past.push(structuredClone(this.strokes));
    this.strokes = this.future.pop()!;
    this.born.clear();
    this.rebuild();
    this.sound.tick();
  }

  clear() {
    this.cancel();
    if (!this.strokes.length) return;
    this.snapshot();
    this.strokes = [];
    this.born.clear();
    this.rebuild();
    this.sound.undo();
  }

  private rebuild() {
    this.doodle = buildDoodle(this.strokes);
    this.onChange();
  }

  draw(dt: number) {
    this.time += dt;
    const { ctx, w, h, dpr, ppm } = this;
    if (this.live && performance.now() - this.lastMove > 90) this.sound.pencil(0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // The ground the machine will stand on.
    ctx.strokeStyle = "rgba(23,21,15,0.28)";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.setLineDash([2, 12]);
    ctx.beginPath();
    ctx.moveTo(18, this.baseY + 6);
    ctx.lineTo(w - 18, this.baseY + 6);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.setTransform(dpr * ppm, 0, 0, dpr * ppm, (dpr * w) / 2, dpr * this.baseY);

    if (!this.strokes.length && !this.live && this.hint) this.drawHint();

    const d = this.doodle;
    if (d.parts.length) {
      ctx.save();
      ctx.translate(d.origin.x, d.origin.y);
      ctx.scale(1 / d.scale, 1 / d.scale);
      paintDoodle(ctx, d, {
        boil: Math.floor(this.time * 6),
        spin: this.time * 2.4,
        pop: (i) => {
          const age = this.time - (this.born.get(i) ?? -9);
          if (age < 0) return 0.001;
          if (age > 0.3) return 1;
          const t = age / 0.3;
          return 1 + 0.16 * Math.sin(t * Math.PI) * (1 - t);
        },
      });
      ctx.restore();
    }

    if (this.live && !this.erasing && this.live.length > 1) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5 / ppm;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(this.live[0].x, this.live[0].y);
      for (const p of this.live) ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    if (this.enabled && this.linking) this.drawEnds();
  }

  private drawEnds() {
    const { ctx, ppm, dpr } = this;
    const ends = openStrokeEnds(this.strokes, this.doodle);
    const active = this.hoverEnd ?? this.startEnd;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.live && this.hoverEnd && this.livePx >= 10) {
      const last = this.live[this.live.length - 1];
      ctx.strokeStyle = "#218d78"; ctx.lineWidth = 2; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(this.w / 2 + last.x * ppm, this.baseY + last.y * ppm);
      ctx.lineTo(this.w / 2 + this.hoverEnd.point.x * ppm, this.baseY + this.hoverEnd.point.y * ppm); ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const end of ends) {
      const selected = end.stroke === active?.stroke && end.end === active.end;
      const x = this.w / 2 + end.point.x * ppm, y = this.baseY + end.point.y * ppm;
      ctx.beginPath(); ctx.arc(x, y, selected ? 7 : 4, 0, Math.PI * 2);
      ctx.fillStyle = selected ? "#ffd447" : "#b6e7d1";
      ctx.strokeStyle = "#215449"; ctx.lineWidth = selected ? 2.5 : 1.5; ctx.fill(); ctx.stroke();
      if (selected) {
        ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.strokeStyle = "#218d7877"; ctx.lineWidth = 2; ctx.stroke();
      }
    }
    if (active) {
      const label = this.live ? this.hoverEnd ? "Unește aici" : "Linie continuată" : "Continuă linia";
      ctx.font = `800 12px ${FONT}`;
      const width = ctx.measureText(label).width + 16;
      const x = Math.max(4, Math.min(this.w - width - 4, this.w / 2 + active.point.x * ppm - width / 2));
      const pointY = this.baseY + active.point.y * ppm;
      const y = pointY > 40 ? pointY - 36 : pointY + 17;
      ctx.fillStyle = "#215449"; ctx.beginPath(); ctx.roundRect(x, y, width, 23, 6); ctx.fill();
      ctx.fillStyle = "#fff8de"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
      ctx.fillText(label, x + 8, y + 11.5);
    }
    ctx.restore();
  }

  /** A ghost hand draws a body and two wheels, then starts again. */
  private drawHint() {
    const { ctx, ppm } = this;
    const strokes = STARTERS[0].strokes.slice(0, 3);
    const total = strokes.reduce((s, st) => s + st.pts.length, 0);
    const t = (this.time % 5) / 3.4;
    const upto = Math.min(1, t) * total;
    const fade = t > 1.25 ? Math.max(0, 1 - (t - 1.25) * 5) : 1;
    let seen = 0;
    let tip: Pt | null = null;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 5 / ppm;
    ctx.strokeStyle = `rgba(23,21,15,${0.3 * fade})`;
    const k = 0.78;
    for (const st of strokes) {
      const n = Math.max(0, Math.min(st.pts.length, Math.floor(upto - seen)));
      seen += st.pts.length;
      if (n < 2) continue;
      ctx.beginPath();
      for (let i = 0; i < n; i++) ctx.lineTo(st.pts[i].x * k, st.pts[i].y * k - 0.5);
      ctx.stroke();
      if (n < st.pts.length) tip = { x: st.pts[n - 1].x * k, y: st.pts[n - 1].y * k - 0.5 };
    }
    if (tip) {
      ctx.fillStyle = PAPER;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 3 / ppm;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 11 / ppm, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
