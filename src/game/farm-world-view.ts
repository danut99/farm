import { WorldView } from "./render";
import { FIRST_JOURNEY } from "../engine/first-journey";
import { farmApproachGround, farmBridgeSpan, farmEntrance } from "../engine/farm-approach";
import type { Course } from "../engine/courses";
import { INK, PAPER } from "./ink";

export function farmCourse(index: number, field = false): Course {
  const entrance = farmEntrance(index),
    bridge = farmBridgeSpan(index);
  const end = field ? (index < 3 ? 100 : 140) : entrance + 100;
  const points = Array.from({ length: Math.ceil((end + 50) * 4) + 1 }, (_, i) => {
    const x = -50 + i * 0.25;
    return { x, y: field ? 0 : farmApproachGround(x, index) };
  });
  return {
    id: `farm-world-${index}-${field ? "field" : "road"}`,
    name: "Ferma Marei",
    blurb: "",
    theme: { ...FIRST_JOURNEY.theme },
    gravity: 22,
    friction: 0.8,
    ground: field ? [points] : [points.filter((p) => p.x <= bridge.start), points.filter((p) => p.x >= bridge.end)],
    props: [],
    finishX: end,
    killY: 40,
    stars: [90, 180],
    farmLandscape: {
      entrance: field ? (index < 3 ? 64 : 100) : entrance,
      farmX: field ? (index < 3 ? 64 : 100) + 5 : entrance + 5,
      yard: !field && index < 3,
    },
    landmarks: field
      ? []
      : [
          { type: "workshop", x: 1 },
          { type: "creek", x: bridge.start, y: 0, w: bridge.end - bridge.start },
        ],
    weather: index === 4 ? { rain: 0.7, wind: 0.2 } : undefined,
  };
}

/** Uses the very same scenery, clouds, terrain strokes and camera coordinates as village courses. */
export class FarmWorldView {
  readonly view: WorldView;
  private field = false;
  private presentation = {
    finishFlag: false,
    distanceSigns: false,
    sceneryExclusion: [] as { x: number; w: number }[],
  };
  constructor(
    canvas: HTMLCanvasElement,
    private index: number,
  ) {
    this.presentation.sceneryExclusion = this.roadExclusion();
    this.view = new WorldView(canvas, this.presentation);
    this.view.setCourse(farmCourse(index));
  }
  private roadExclusion() {
    return [{ x: -50, w: farmEntrance(this.index) + 200 }];
  }
  resize() {
    this.view.resize();
  }
  draw(
    field: boolean,
    camera: number,
    viewWidth: number,
    zoom: number,
    ground: number,
    dt: number,
    elevation = 0,
    fieldBack = ground,
  ) {
    if (field !== this.field) {
      this.field = field;
      this.presentation.sceneryExclusion = field ? [{ x: -50, w: 250 }] : this.roadExclusion();
      this.view.setCourse(farmCourse(this.index, field));
    }
    // The wide parcel extends farther from the hill's centre. Raise its
    // backdrop enough to cover the upper passes at both ends of the field.
    if (this.view.course.farmLandscape)
      this.view.course.farmLandscape.rise = field ? (ground - fieldBack) / 32 + (this.index >= 3 ? 13 : 5) : 6.6;
    const v = this.view;
    v.ppm = 32 * zoom;
    v.cam.x = (camera + viewWidth / 2) / 32;
    v.cam.y = elevation / 32;
    v.anchor = (ground * zoom) / Math.max(1, v.h);
    v.draw(dt);
    if (field) return;
    const b = farmBridgeSpan(this.index),
      ctx = v.ctx,
      ox = v.w / 2 - v.cam.x * v.ppm,
      oy = v.h * v.anchor - elevation * zoom;
    ctx.setTransform(v.dpr * v.ppm, 0, 0, v.dpr * v.ppm, v.dpr * ox, v.dpr * oy);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.07;
    ctx.fillStyle = "#bf8c52";
    ctx.beginPath();
    ctx.rect(b.start - 0.2, -0.1, b.end - b.start + 0.4, 0.3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = 0.035;
    for (let x = b.start; x < b.end; x += 0.6) {
      ctx.beginPath();
      ctx.moveTo(x, -0.06);
      ctx.lineTo(x, 0.15);
      ctx.stroke();
    }
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.06;
    ctx.beginPath();
    ctx.moveTo(b.start, -0.8);
    ctx.lineTo(b.end, -0.8);
    for (let x = b.start; x <= b.end + 0.1; x += (b.end - b.start) / 5) {
      ctx.moveTo(x, -1);
      ctx.lineTo(x, 0);
    }
    ctx.stroke();
  }
}
