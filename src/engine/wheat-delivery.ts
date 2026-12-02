import type { Course } from "./courses";
import { FIRST_JOURNEY } from "./first-journey";

export function deliveryGround(x: number): number {
  let y = 0;
  for (const [start, end, height] of [
    [22, 36, 2.4],
    [40, 49, 1.15],
    [65, 90, 4.5],
    [96, 101, 0.55],
    [103, 109, 0.8],
    [113, 125, 1.8],
  ]) {
    if (x > start && x < end) y -= height * Math.sin((Math.PI * (x - start)) / (end - start)) ** 2;
  }
  return y;
}
export const WHEAT_COURSE: Course = {
  id: "wheat-to-mill",
  name: "Grâul pentru moară",
  blurb: "Din hambarul Marei, peste pârâu, până la moară.",
  theme: { ...FIRST_JOURNEY.theme, sky: "#252c4c", far: "#3c4268", ground: "#4a786b", sun: "#fff0b9", night: true },
  gravity: 22,
  friction: 0.8,
  weather: { rain: 0.65, wind: -0.55, gust: 0.3 },
  ground: [Array.from({ length: 681 }, (_, i) => ({ x: i * 0.25 - 15, y: deliveryGround(i * 0.25 - 15) }))],
  props: [],
  finishX: 140,
  killY: 40,
  stars: [90, 150],
  landmarks: [
    { type: "mill", x: 140 },
    { type: "creek", x: 53, y: 0, w: 7 },
    { type: "sign", x: 19, label: "DENIVELĂRI" },
    { type: "sign", x: 64, label: "URCARE" },
    { type: "sign", x: 92, label: "ÎNCET · SACI FRAGILI" },
  ],
};
export interface WheatBag {
  offset: number;
  velocity: number;
  bounce: number;
  vertical: number;
  droppedX: number | null;
  fall: number;
}
export class WheatDelivery {
  x = 8;
  speed = 0;
  phase: "load" | "drive" | "unload" | "finished" = "load";
  weatherTime = 0;
  get gust() {
    const weather = WHEAT_COURSE.weather!;
    return weather.wind + (weather.gust ?? 0) * Math.sin(this.weatherTime * 1.7);
  }
  bags: WheatBag[] = [];
  timer = 0;
  notice = "";
  noticeTime = 0;
  constructor(readonly capacity = 3) {}
  get onboard() {
    return this.bags.filter((b) => b.droppedX === null).length;
  }
  get stopped() {
    return Math.abs(this.speed) < 0.25;
  }
  get nearby() {
    return this.bags.find((b) => b.droppedX !== null && Math.abs(b.droppedX - this.x) < 3);
  }
  get canAct() {
    return (
      this.stopped &&
      ((this.phase === "load" && Math.abs(this.x - 8) < 2) ||
        (this.phase === "drive" && (!!this.nearby || (this.x > 136 && this.x < 144 && this.onboard > 0))))
    );
  }
  action() {
    if (!this.canAct) return;
    if (this.phase === "load") {
      if (this.timer === 0) this.timer = 0.001;
      return;
    }
    const bag = this.nearby;
    if (bag) {
      bag.droppedX = null;
      bag.offset = 0;
      bag.velocity = 0;
      bag.bounce = 0;
      bag.vertical = 0;
      this.notice = "Sac recuperat";
      this.noticeTime = 2;
    } else {
      this.phase = "unload";
      this.timer = 0;
    }
  }
  step(dt: number, input: number, brake = false) {
    let remaining = Math.min(0.1, Math.max(0, dt));
    while (remaining > 0) {
      const h = Math.min(1 / 120, remaining);
      this.tick(h, Math.sign(input), brake);
      remaining -= h;
    }
  }
  private tick(dt: number, input: number, brake: boolean) {
    this.weatherTime += dt;
    this.noticeTime = Math.max(0, this.noticeTime - dt);
    for (const b of this.bags) if (b.droppedX !== null) b.fall = Math.min(1, b.fall + dt * 2);
    if (this.phase === "finished") return;
    if (this.phase === "unload") {
      this.timer += dt;
      if (this.timer >= 2.5) this.phase = "finished";
      return;
    }
    if (this.phase === "load") {
      if (this.timer > 0) {
        this.timer += dt;
        const count = Math.min(this.capacity, Math.floor(this.timer / 0.45));
        while (this.bags.length < count)
          this.bags.push({ offset: 0, velocity: 0, bounce: 0, vertical: 0, droppedX: null, fall: 0 });
        if (count === this.capacity) {
          this.phase = "drive";
          this.timer = 0;
        }
      }
      return;
    }
    const old = this.speed,
      eps = 0.12,
      slope = (deliveryGround(this.x + eps) - deliveryGround(this.x - eps)) / (2 * eps);
    const curvature =
      (deliveryGround(this.x + eps) - 2 * deliveryGround(this.x) + deliveryGround(this.x - eps)) / (eps * eps);
    const acceleration = input * 3.2 + slope * 5 - this.speed * 0.12 + this.gust;
    this.speed += acceleration * dt;
    if (brake || input === 0) {
      const drag = (brake ? 9 : 1.5) * dt;
      this.speed = Math.sign(this.speed) * Math.max(0, Math.abs(this.speed) - drag);
    }
    this.speed = Math.max(-5, Math.min(13, this.speed));
    this.x += this.speed * dt;
    if (this.x < 4 || this.x > 147) {
      this.x = Math.max(4, Math.min(147, this.x));
      this.speed = 0;
    }
    const shock = Math.max(0, curvature * this.speed * this.speed - 8);
    for (const [i, b] of this.bags.entries()) {
      if (b.droppedX !== null) continue;
      b.vertical += (shock * (2.5 + i * 0.12) - 18 - b.bounce * 16) * dt;
      b.bounce += b.vertical * dt;
      if (b.bounce < 0) {
        b.bounce = 0;
        b.vertical = 0;
      }
      b.velocity +=
        (-((this.speed - old) / dt) * 0.28 +
          slope * 3 -
          b.offset * 3 -
          b.velocity * 2.2 +
          this.gust * 0.7 * Math.min(1, Math.abs(this.speed) / 2)) *
        dt;
      b.offset += b.velocity * dt;
      if (b.bounce > 0.4) {
        b.offset -= Math.sign(this.speed || 1) * dt * (b.bounce * 2);
      }
      if (Math.abs(b.offset) > 1.1 || b.bounce > 1.1) {
        b.droppedX = this.x - 1.7;
        b.fall = 0;
        this.notice = "Un sac a căzut! Oprește lângă el și recuperează-l cu E.";
        this.noticeTime = 4;
      } else if (shock > 9 && this.noticeTime === 0) {
        this.notice = "Sacii sar în benă — încetinește!";
        this.noticeTime = 2;
      }
    }
  }
}
