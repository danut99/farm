import { cargoTrailer } from "./trailer";
import { gateClearance } from "./construction";
// The physics. A course and a doodle go in; a planck.js world comes out,
// stepped at a fixed rate. No DOM here, so the same code runs in the browser
// and in the tests that check every course can be finished.

import { type Body, type Contact, Box, Chain, Circle, Polygon, RevoluteJoint, WeldJoint, Vec2, WheelJoint, World } from "planck";
import { type Course, type Prop, courseTunnels, groundAt } from "./courses";
import type { Doodle, Part } from "./doodle";
import type { Pt } from "./geom";
import { mechanics, type Setup } from "./setup";
import { emptyIncidents } from "./race-score";
import { cleanDamage, cleanWheelDamage, axleProtection } from "./damage";

export const STEP = 1 / 60;

const GROUND = 1;
const BODY = 2;
const WHEEL = 4;
const PROP = 8;

/** Top speed the wheels aim for, in metres per second. */
const TOP_SPEED = 9.5;
/** Motor strength, as a share of the machine's weight times the wheel radius. */
const TORQUE = 0.8;

export interface SimPart {
  detached?: boolean;
  part: Part;
  body: Body;
  /** The drawn outline in the body's own frame. */
  local: Pt[];
  joint: WheelJoint | null;
  /** True while a wheel touches the ground or a toy. */
  grounded: boolean;
  torque: number;
  speed: number;
}

export interface SimProp {
  kind: "plank" | "crate" | "seesaw" | "log" | "rock" | "gate" | "brick" | "liftBridge";
  body: Body;
  w: number;
  h: number;
  /** Seesaw pivot, for drawing the stand. */
  pivot?: Pt;
}

export interface Hit {
  x: number;
  y: number;
  power: number;
  wheel: boolean;
}

export class Sim {
  world: World;
  parts: SimPart[] = [];
  props: SimProp[] = [];
  hits: Hit[] = [];
  lead: Body | null = null;
  t = 0;
  driveInput = 0;
  nitroRemaining = 0;
  nitroActive = false;
  startX = 0;
  maxX = 0;
  /** Time of the last real gain in distance. The interface uses it to notice a stuck machine. */
  lastGain = 0;
  finished = false;
  finishT = 0;
  fell = false;
  mass = 0;
  cargoLost = false;
  deliveryRemaining = 0;
  cargoLoaded = false;
  cargoDelivered = false;
  serviceIndex = 0;
  serviceHold = 0;
  servicePassed = false;
  serviceReversed = false;
  private liftBridgeBodies: {body: Body; y: number; unlockAfter: number; deploySeconds: number}[] = [];
  trailerHitch: {a: Body; b: Body; localA: Vec2; localB: Vec2; bar: Body; length: number} | null = null;
  private looseCargo: Body[] = [];
  private cargoBed: {body: Body; minX: number; maxX: number; floor: number; rim: number} | null = null;
  private cargoTiltTime = 0;
  private conveyorBodies = new Map<Body, { speed: number; pulse?: number }>();
  private gateBodies: {body: Body; x: number; y: number; period: number; phase?: number; unlockAfter?: number}[] = [];
  private cargoJoints: WeldJoint[] = [];
  damageVersion = 0;
  readonly incidents = emptyIncidents();
  private lastScoredImpact = -1;
  private axleWear = new WeakMap<Body, {fatigue: number; lastHit: number}>();
  private lastDent = new WeakMap<Body, number>();
  private impactSpeed = new WeakMap<Contact, number>();
  private pendingDetach = new Set<SimPart>();

  constructor(
    readonly course: Course,
    readonly doodle: Doodle,
    readonly tuning: { engineLevel?: number; setup?: Setup } = {},
  ) {
    this.doodle.utility = tuning.setup?.utility ?? doodle.utility;
    this.nitroRemaining = tuning.setup?.nitro === true ? 3 : 0;
    this.world = new World({ gravity: Vec2(0, course.gravity) });
    this.buildGround();
    for (const p of course.props) this.buildProp(p);
    this.doodle.wheelDamage = cleanWheelDamage(this.doodle.wheelDamage);
    this.buildDoodle();
    this.doodle.damage = cleanDamage(this.doodle.damage);
    // Arrimed cargo adds physical mass above the chassis. No delivery fee on failure.
    if (course.cargo && this.lead) {
      const top = Math.min(...this.parts.flatMap(p => p.local.map(v => p.body.getWorldPoint(Vec2(v.x, v.y)).y)));
      for (let i = 0; i < course.cargo; i++) {
        const at = Vec2(this.lead.getPosition().x + (i - (course.cargo - 1) / 2) * 0.42, top - 0.2);
        const box = this.world.createDynamicBody({ position: at });
        box.createFixture({ shape: new Box(0.18, 0.18), density: 5, friction: 0.7, filterCategoryBits: PROP });
        this.cargoJoints.push(this.world.createJoint(new WeldJoint({}, this.lead, box, at))!);
        this.props.push({ kind: "crate", body: box, w: 0.36, h: 0.36 });
        this.mass += box.getMass();
      }
    }
    if (course.trailerCargo) {
      const bed = cargoTrailer(doodle);
      const part = bed && this.parts.find(p => p.part.group === bed.group && (p.part.kind === "body" || p.part.kind === "stick"));
      if (bed && part) {
        const origin = part.body.getPosition();
        const floor = bed.floor - .35 - origin.y;
        this.cargoBed = {body: part.body, minX: bed.minX - origin.x, maxX: bed.maxX - origin.x, floor, rim: bed.rim - .35 - origin.y};
        if (!course.loadingAtStop) this.loadConstructionCargo();
      } else { this.cargoLost = true; this.fell = true; }
    }
    this.world.on("pre-solve", (contact, oldManifold) => {
      if (!((contact.getFixtureA().getFilterCategoryBits() | contact.getFixtureB().getFilterCategoryBits()) & (WHEEL | BODY))) return;
      const wm = contact.getWorldManifold(null);
      if (!wm?.pointCount) return;
      const patch = this.course.mud?.find(m => wm.points.some(p => p.x >= m.x && p.x <= m.x + m.w));
      if (patch && ((contact.getFixtureA().getFilterCategoryBits() | contact.getFixtureB().getFilterCategoryBits()) & GROUND)) contact.setFriction(patch.grip);
      else contact.resetFriction();
      const beltA = this.conveyorBodies.get(contact.getFixtureA().getBody());
      const beltB = this.conveyorBodies.get(contact.getFixtureB().getBody());
      if (beltA !== undefined || beltB !== undefined) {
        contact.setFriction(1.3);
        const belt = beltA ?? beltB!;
        const speed = belt.speed * (belt.pulse ? 1 + belt.pulse * Math.sin(this.t * 1.7) : 1);
        contact.setTangentSpeed(beltA !== undefined ? -speed : speed);
      }

      const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody();
      // A rolling/scraping contact is support, not a new collision each step.
      if (oldManifold.pointCount > 0) { this.impactSpeed.set(contact, 0); return; }
      let speed = 0;
      for (let i = 0; i < wm.pointCount; i++) {
        // An irregular wheel's spinning edge can be fast while the axle rolls
        // smoothly. Measure its centre velocity so spin is not scored as impact.
        const va = contact.getFixtureA().getFilterCategoryBits() & WHEEL ? a.getLinearVelocity() : a.getLinearVelocityFromWorldPoint(wm.points[i]);
        const vb = contact.getFixtureB().getFilterCategoryBits() & WHEEL ? b.getLinearVelocity() : b.getLinearVelocityFromWorldPoint(wm.points[i]);
        speed = Math.max(speed, -((vb.x - va.x) * wm.normal.x + (vb.y - va.y) * wm.normal.y));
      }
      this.impactSpeed.set(contact, speed);
    });
    this.world.on("post-solve", (contact, impulse) => {
      const p = Math.max(...impulse.normalImpulses);
      if (p < 1.2) return;
      const fa = contact.getFixtureA();
      const fb = contact.getFixtureB();
      const ca = fa.getFilterCategoryBits();
      const cb = fb.getFilterCategoryBits();
      if (!((ca | cb) & (BODY | WHEEL))) return;
      const wm = contact.getWorldManifold(null);
      if (!wm || !wm.pointCount) return;
      this.hits.push({ x: wm.points[0].x, y: wm.points[0].y, power: p, wheel: !!((ca | cb) & WHEEL) });
      const impactBody = ca & (BODY | WHEEL) ? fa.getBody() : fb.getBody();
      const wheelImpact = !!((ca | cb) & WHEEL);
      const supportedMass = wheelImpact ? Math.max(impactBody.getMass(), this.mass / Math.max(1, this.parts.filter(p => p.joint && !p.detached).length)) : impactBody.getMass();
      if (this.t > 0.5 && !this.finished && !this.fell && this.t - this.lastScoredImpact > 0.6 &&
          (this.impactSpeed.get(contact) ?? 0) >= (wheelImpact ? 6 : 4.5) && p / Math.max(1, supportedMass) >= (wheelImpact ? 1.8 : 1.25)) {
        this.incidents.impacts++; this.lastScoredImpact = this.t;
      }
      const largeObstacle = (body: Body) => this.props.some(p => p.body === body && (p.kind === "rock" && p.w >= 1.2 || p.kind === "gate"));
      if (ca & WHEEL) this.hitWheel(fa.getBody(), p, this.impactSpeed.get(contact) ?? 0, Math.abs(wm.normal.y), largeObstacle(fb.getBody()));
      if (cb & WHEEL) this.hitWheel(fb.getBody(), p, this.impactSpeed.get(contact) ?? 0, Math.abs(wm.normal.y), largeObstacle(fa.getBody()));
      for (let i = 0; i < wm.pointCount; i++) {
        const power = impulse.normalImpulses[i] ?? 0;
        if (ca & BODY) this.dent(fa.getBody(), wm.points[i], { x: -wm.normal.x, y: -wm.normal.y }, power, this.impactSpeed.get(contact) ?? 0);
        if (cb & BODY) this.dent(fb.getBody(), wm.points[i], wm.normal, power, this.impactSpeed.get(contact) ?? 0);
      }
    });
  }

  private loadConstructionCargo() {
    const bed = this.cargoBed;
    if (!bed || this.cargoLoaded) return;
    for (let i = 0; i < (this.course.trailerCargo ?? 0); i++) {
      const width = Math.min(.72,(bed.maxX-bed.minX)*.4), height=width*.75;
      const local = Vec2(bed.minX + (i%2+.5)*(bed.maxX-bed.minX)/2, bed.floor-height/2-.015-Math.floor(i/2)*(height+.02));
      const body = this.world.createDynamicBody({position: bed.body.getWorldPoint(local),angle: bed.body.getAngle()});
      body.setLinearVelocity(bed.body.getLinearVelocity());
      body.createFixture({shape:new Box(width/2,height/2),density:.8,friction:.5,restitution:.08,filterCategoryBits:PROP});
      this.props.push({kind:"brick",body,w:width,h:height}); this.looseCargo.push(body);
    }
    this.deliveryRemaining=this.looseCargo.length; this.cargoLoaded=true;
  }

  get serviceHint() {
    for(const bridge of this.liftBridgeBodies) {
      if(this.serviceIndex>bridge.unlockAfter && bridge.body.getPosition().y>bridge.y+.17 && this.lead && this.lead.getPosition().x<bridge.body.getPosition().x) return "Podul se ridica - asteapta inaintea excavatiei";
    }
    const stop=this.course.serviceStops?.[this.serviceIndex];
    if (!stop) return this.course.serviceStops?.length ? "Operatiuni incheiate - mergi la steag" : "";
    return `${stop.label} - aliniazÄƒ ${stop.kind === "switch" ? "cabina" : "centrul benei"} la ${stop.x} m È™i opreÈ™te: ${this.serviceHold.toFixed(1)}/${stop.hold} s`;
  }

  get servicePosition() {
    const stop = this.course.serviceStops?.[this.serviceIndex];
    if (stop && stop.kind !== "switch" && this.cargoBed) {
      const bed = this.cargoBed;
      return bed.body.getWorldPoint(Vec2((bed.minX + bed.maxX) / 2, bed.floor)).x;
    }
    return this.lead?.getPosition().x ?? 0;
  }

  private updateService(input: number) {
    const stop=this.course.serviceStops?.[this.serviceIndex];
    if (!stop || !this.lead || this.finished || this.fell) return;
    const bed = stop.kind !== "switch" ? this.cargoBed : null;
    if (stop.kind !== "switch" && !bed) return;
    const target = bed ? bed.body : this.lead;
    const center = bed ? target.getWorldPoint(Vec2((bed.minX + bed.maxX) / 2, bed.floor)) : target.getPosition();
    const x=center.x, speed=target.getLinearVelocity().x;
    const inside=Math.abs(x-stop.x)<=stop.w/2;
    const parked=inside && Math.abs(speed)<.35 && Math.abs(target.getAngularVelocity()) < .15 && input===0;
    if(!parked){this.serviceHold=0;return;}
    // A parking brake keeps an aligned vehicle still during loading or weighing.
    for(const body of new Set([...this.parts.map(p=>p.body),...this.looseCargo])) {
      const v=body.getLinearVelocity();body.setLinearVelocity(Vec2(v.x*.75,v.y));
    }
    this.serviceHold+=STEP;
    if(this.serviceHold+1e-6<stop.hold)return;
    if(stop.kind==="load")this.loadConstructionCargo();
    if(stop.kind==="unload") {
      if(this.deliveryRemaining!==(this.course.trailerCargo??0))return;
      const delivered=new Set(this.looseCargo);
      this.props=this.props.filter(p=>!delivered.has(p.body));
      for(const body of this.looseCargo)this.world.destroyBody(body);
      this.looseCargo=[];this.deliveryRemaining=0;this.cargoDelivered=true;this.cargoLoaded=false;
    }
    this.serviceIndex++;this.serviceHold=0;this.servicePassed=false;this.serviceReversed=false;
  }

  private hitWheel(body: Body, impulse: number, speed: number, vertical: number, largeObstacle: boolean) {
    if (this.t < .75 || speed < 6.5 || this.finished || this.fell) return;
    const wheel = this.parts.find(p => p.body === body && p.part.kind === "wheel");
    if (!wheel?.joint || wheel.detached) return;
    const old = this.doodle.wheelDamage!.find(d => d.stroke === wheel.part.stroke);
    if (old?.state === "detached") return;
    const wear = this.axleWear.get(body) ?? {fatigue: old?.state === "loose" ? 1 : 0, lastHit: -1};
    // Several contact points and suspension rebounds form one landing, not many hits.
    if (this.t - wear.lastHit < .8) return;
    const cargoMass = this.props.filter(p => p.kind === "brick" || p.kind === "crate").reduce((sum,p) => sum+p.body.getMass(),0);
    const protection = axleProtection(this.tuning.setup?.suspension ?? "road", vertical, cargoMass / Math.max(1,this.mass), wheel.part.circle?.r ?? wheel.part.radius);
    const supportedMass = this.mass / Math.max(1, this.parts.filter(p => p.joint && !p.detached).length);
    const strength = impulse / Math.max(body.getMass(), supportedMass) / protection;
    const severity = speed / protection;
    if (severity < 6.5 || strength < 3) return;
    wear.fatigue += Math.min(1.2, .25 + (severity-6.5)*.07 + (strength-3)*.045);
    wear.lastHit = this.t; this.axleWear.set(body, wear);
    // A direct blow to an axle is not an ordinary suspension landing.
    const frontalCrash = largeObstacle && vertical < .85 && severity >= 8 && strength >= 4;
    const catastrophic = frontalCrash || severity >= 15 && strength >= 8;
    const broken = catastrophic || (old?.state === "loose" && wear.fatigue >= 2.2 && severity >= 9 && strength >= 4.5);
    if (!broken && wear.fatigue < 1) return;
    const state = broken ? "detached" : "loose";
    if (old?.state === state) return;
    if (state === "detached") this.incidents.lostWheels++;
    else this.incidents.looseWheels++;
    this.doodle.wheelDamage = [...this.doodle.wheelDamage!.filter(d => d.stroke !== wheel.part.stroke), { stroke: wheel.part.stroke, state }];
    if (state === "detached") this.pendingDetach.add(wheel);
    this.damageVersion++;
  }

  private dent(body: Body, worldPoint: Pt, normal: Pt, impulse: number, speed: number) {
    const strength = impulse / Math.max(1, body.getMass());
    if (this.t < .75 || this.finished || this.fell || speed < 4.5 || strength < 2.2 || this.t - (this.lastDent.get(body) ?? -1) < .9) return;
    const damage = this.doodle.damage!;
    if (damage.length >= 24) return;
    const point = body.getLocalPoint(Vec2(worldPoint.x, worldPoint.y));
    let nearest: { sp: SimPart; x: number; y: number; distance: number } | undefined;
    for (const sp of this.parts) {
      if (sp.body !== body || sp.part.kind !== "body") continue;
      for (let i = 0; i < sp.local.length; i++) {
        const a = sp.local[i], b = sp.local[(i + 1) % sp.local.length];
        const dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        const x = a.x + t * dx, y = a.y + t * dy, distance = Math.hypot(point.x - x, point.y - y);
        if (!nearest || distance < nearest.distance) nearest = { sp, x, y, distance };
      }
    }
    if (!nearest || nearest.distance > .25) return;
    const { sp, x, y } = nearest;
    const inward = body.getLocalVector(Vec2(normal.x, normal.y));
    damage.push({ stroke: sp.part.stroke, x: x + sp.part.outline[0].x - sp.local[0].x,
      y: y + sp.part.outline[0].y - sp.local[0].y, nx: inward.x, ny: inward.y,
      depth: Math.min(.24, .045 + (strength - 2.2) * .035), radius: Math.min(.8, .4 + strength * .04) });
    this.lastDent.set(body, this.t);
    if (!this.finished && !this.fell) this.incidents.dents++;
    this.damageVersion++;
  }

  private buildGround() {
    const g = this.world.createBody();
    for (const piece of this.course.ground) {
      g.createFixture({
        shape: new Chain(piece.map((p) => Vec2(p.x, p.y))),
        friction: this.course.friction,
        filterCategoryBits: GROUND,
      });
    }
    this.ground = g;
    for(const bridge of this.course.liftBridges??[]) {
      const body=this.world.createBody({type:"kinematic",position:Vec2(bridge.x+bridge.w/2,bridge.y+4.15)});
      body.createFixture({shape:new Box(bridge.w/2+.12,.15),friction:1.1,filterCategoryBits:GROUND});
      this.liftBridgeBodies.push({...bridge,body});this.props.push({kind:"liftBridge",body,w:bridge.w+.24,h:.3});
    }

    for (const belt of this.course.conveyors ?? []) {
      const body = this.world.createBody({position: Vec2(belt.x + belt.w / 2, belt.y + .08)});
      body.createFixture({shape: new Box(belt.w / 2, .12), friction: 1.3, filterCategoryBits: GROUND});
      this.conveyorBodies.set(body, belt);
    }
    for (const gate of this.course.gates ?? []) {
      const body = this.world.createBody({type: "kinematic", position: Vec2(gate.x, gate.y - gateClearance(0, gate.period, gate.phase) - 1.5)});
      body.createFixture({shape: new Box(.3, 1.5), friction: .1, filterCategoryBits: GROUND});
      this.gateBodies.push({...gate, body});
      this.props.push({kind: "gate", body, w: .6, h: 3});
    }

    for (const roof of courseTunnels(this.course)) {
      const baseY = roof.y ?? 0;
      g.createFixture({
        shape: new Box(roof.w / 2, 0.5, Vec2(roof.x + roof.w / 2, baseY - roof.clearance - 0.5)),
        friction: 0.6,
        filterCategoryBits: GROUND,
      });
    }
  }
  private ground!: Body;

  private buildProp(p: Prop) {
    const filter = { filterCategoryBits: PROP, filterMaskBits: GROUND | BODY | WHEEL | PROP };
    if (p.type === "log" || p.type === "rock") {
      const b = this.world.createBody({ type: p.type === "log" ? "dynamic" : "static", position: Vec2(p.x, p.y), linearDamping: 0.5, angularDamping: 0.7 });
      b.createFixture({ shape: new Circle(p.r), density: 0.35, friction: 0.8, restitution: 0.03, ...filter });
      this.props.push({ kind: p.type, body: b, w: p.r * 2, h: p.r * 2 });
      return;
    }
    if (p.type === "crate") {
      const b = this.world.createBody({ type: "dynamic", position: Vec2(p.x, p.y) });
      b.createFixture({ shape: new Box(p.s / 2, p.s / 2), density: 0.08, friction: 0.35, restitution: 0.1, ...filter });
      this.props.push({ kind: "crate", body: b, w: p.s, h: p.s });
      return;
    }
    if (p.type === "seesaw") {
      const lift = 0.55;
      const half = p.w / 2 + 0.9;
      const th = 0.16;
      const pivot = Vec2(p.x, p.y - lift);
      const b = this.world.createBody({ type: "dynamic", position: pivot, angularDamping: 1.2 });
      b.createFixture({ shape: new Box(half, th / 2), density: 0.5, friction: 1, ...filter });
      const tilt = Math.asin((lift - th / 2) / half);
      this.world.createJoint(
        new RevoluteJoint({ enableLimit: true, lowerAngle: -tilt - 0.03, upperAngle: tilt + 0.03 }, this.ground, b, pivot),
      );
      // Start with the near end down so the machine can drive on.
      b.setAngle(-tilt);
      this.props.push({ kind: "seesaw", body: b, w: half * 2, h: th, pivot: { x: p.x, y: p.y - lift } });
      return;
    }
    // A plank bridge hung between the two lips. Under it runs an unseen
    // net, so a heavy machine makes the bridge sag but never tears through.
    const net: Vec2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      net.push(Vec2(p.x + p.w * t, p.y + (p.y2 - p.y) * t + 0.14 + 0.5 * 4 * t * (1 - t)));
    }
    this.ground.createFixture({ shape: new Chain(net), friction: 0.9, filterCategoryBits: GROUND, filterMaskBits: PROP });
    const n = Math.max(3, Math.round(p.w / 0.95));
    const dx = p.w / n;
    const dy = (p.y2 - p.y) / n;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const th = 0.14;
    let prev = this.ground;
    for (let i = 0; i < n; i++) {
      const b = this.world.createBody({
        type: "dynamic",
        position: Vec2(p.x + dx * (i + 0.5), p.y + dy * (i + 0.5) + th / 2),
        angle: ang,
        angularDamping: 0.6,
        linearDamping: 0.15,
      });
      b.createFixture({ shape: new Box(len / 2, th / 2), density: 1.1, friction: 1, ...filter });
      this.world.createJoint(new RevoluteJoint({}, prev, b, Vec2(p.x + dx * i, p.y + dy * i + th / 2)));
      this.props.push({ kind: "plank", body: b, w: len, h: th });
      prev = b;
    }
    this.world.createJoint(new RevoluteJoint({}, prev, this.ground, Vec2(p.x + p.w, p.y2 + th / 2)));
  }

  private buildDoodle() {
    const d = this.doodle;
    if (!d.parts.length) return;
    const gy = groundAt(this.course, 0) ?? 0;
    const off = { x: 0, y: gy - 0.35 };
    const g = this.course.gravity;

    // One rigid body per group of welded bodies and sticks.
    const groupBody: Body[] = [];
    const groupArea: number[] = [];
    for (let gi = 0; gi < d.groups; gi++) {
      const members = d.parts.filter((p) => p.group === gi && (p.kind === "body" || p.kind === "stick"));
      let cx = 0;
      let cy = 0;
      let a = 0;
      for (const m of members) {
        cx += m.center.x * m.area;
        cy += m.center.y * m.area;
        a += m.area;
      }
      const origin = { x: cx / a + off.x, y: cy / a + off.y };
      const body = this.world.createBody({ type: "dynamic", position: Vec2(origin.x, origin.y), angularDamping: 0.05 });
      for (const m of members) {
        for (const piece of m.pieces) {
          body.createFixture({
            shape: new Polygon(piece.map((p) => Vec2(p.x + off.x - origin.x, p.y + off.y - origin.y))),
            density: m.kind === "stick" ? 1.6 : 1,
            friction: 0.2,
            restitution: 0.12,
            filterCategoryBits: BODY,
            filterMaskBits: GROUND | BODY | PROP,
          });
        }
        this.parts.push({ part: m, body, local: toLocal(m.outline, off, origin), joint: null, grounded: false, torque: 0, speed: 0 });
      }
      groupBody.push(body);
      groupArea.push(a);
    }

    // Decorations are painted on the body they sit in.
    for (const p of d.parts) {
      if (p.kind !== "deco" || p.group < 0) continue;
      const body = groupBody[p.group];
      const o = body.getPosition();
      this.parts.push({ part: p, body, local: toLocal(p.outline, off, o), joint: null, grounded: false, torque: 0, speed: 0 });
    }

    // Wheels: their own bodies, pinned to the group they overlap, with a motor.
    const wheels = d.parts.filter((p) => p.kind === "wheel" && !d.wheelDamage?.some(w => w.stroke === p.stroke && w.state === "detached"));
    const wheelParts: SimPart[] = [];
    for (const w of wheels) {
      const origin = { x: w.center.x + off.x, y: w.center.y + off.y };
      const body = this.world.createBody({ type: "dynamic", position: Vec2(origin.x, origin.y), angularDamping: 0.1 });
      const fx = {
        density: 2.2,
        friction: 1.6,
        restitution: 0.08,
        filterCategoryBits: WHEEL,
        filterMaskBits: GROUND | PROP,
      };
      if (w.circle) body.createFixture({ shape: new Circle(w.circle.r), ...fx });
      else {
        for (const piece of w.pieces) {
          body.createFixture({ shape: new Polygon(piece.map((p) => Vec2(p.x - w.center.x, p.y - w.center.y))), ...fx });
        }
      }
      let joint: WheelJoint | null = null;
      if (w.group >= 0) {
        // A sprung axle: the wheel can travel a little up and down, which
        // soaks up kerbs and gives the machine its wobble.
        joint = this.world.createJoint(
          new WheelJoint(
            { enableMotor: false, maxMotorTorque: 0, frequencyHz: mechanics(this.tuning.engineLevel, this.tuning.setup).hz, dampingRatio: mechanics(this.tuning.engineLevel, this.tuning.setup).damping },
            groupBody[w.group],
            body,
            Vec2(origin.x, origin.y),
            Vec2(0, 1),
          ),
        );
      }
      const sp: SimPart = { part: w, body, local: toLocal(w.outline, off, origin), joint, grounded: false, torque: 0, speed: 0 };
      wheelParts.push(sp);
      this.parts.push(sp);
    }

    let mass = 0;
    const seen = new Set<Body>();
    for (const p of this.parts) {
      if (seen.has(p.body)) continue;
      seen.add(p.body);
      mass += p.body.getMass();
    }
    this.mass = mass;
    const gScale = Math.pow(g / 10, 0.75);
    for (const w of wheelParts) {
      const r = Math.max(0.18, w.part.circle ? w.part.circle.r : w.part.radius);
      const tuning = mechanics(this.tuning.engineLevel, this.tuning.setup);
      w.torque = tuning.torque * (TORQUE * mass * 10 * r * gScale) / Math.pow(Math.max(1, wheelParts.length), 0.75);
      w.speed = Math.min(30, Math.max(5, TOP_SPEED * tuning.speed / r));
    }

    // The camera and the finish line follow the heaviest group.
    let best = -1;
    groupArea.forEach((a, i) => {
      if (best < 0 || a > groupArea[best]) best = i;
    });
    if (best >= 0) this.lead = groupBody[best];
    else if (wheelParts.length) {
      this.lead = wheelParts.reduce((a, b) => (b.part.area > a.part.area ? b : a)).body;
    } else if (this.parts.length) this.lead = this.parts[0].body;
    // A separate trailer is part of the vehicle on every route, even empty.
    const trailer = cargoTrailer(d, false);
    if (trailer && trailer.group !== trailer.tractorGroup) {
      const tractor = groupBody[trailer.tractorGroup], cart = groupBody[trailer.group];
      const tractorParts = d.parts.filter(p => p.group === trailer.tractorGroup && (p.kind === "body" || p.kind === "stick"));
      const frontX = Math.min(...tractorParts.flatMap(p => p.outline.map(v => v.x)));
      const rearX = Math.max(...d.parts.filter(p => p.group === trailer.group && (p.kind === "body" || p.kind === "stick")).flatMap(p => p.outline.map(v => v.x)));
      const a = Vec2(frontX, trailer.floor + off.y + .1), b = Vec2(rearX, trailer.floor + off.y + .1);
      const length = Math.max(.1, a.x - b.x);
      const bar = this.world.createDynamicBody({position: Vec2((a.x + b.x) / 2, a.y), angularDamping: 2});
      bar.createFixture({shape: new Box(length / 2, .065), density: .5, friction: .3, filterCategoryBits: BODY, filterMaskBits: GROUND | BODY | PROP});
      this.world.createJoint(new WeldJoint({collideConnected: false}, cart, bar, b));
      this.world.createJoint(new RevoluteJoint({enableLimit: true, lowerAngle: -.3, upperAngle: .3, collideConnected: false}, tractor, bar, a));
      this.trailerHitch = {a: tractor, b: cart, localA: tractor.getLocalPoint(a), localB: cart.getLocalPoint(b), bar, length};
      this.lead = tractor;
      // The trailer is pulled; its wheels roll freely.
      for (const wheel of wheelParts.filter(p => p.part.group === trailer.group)) { wheel.torque = 0; }
      // Allow a higher cruising speed while retaining controllable acceleration.
      for (const wheel of wheelParts.filter(p => p.part.group !== trailer.group)) wheel.speed *= 1.2;
    }
    this.startX = this.lead ? this.lead.getPosition().x : 0;
    this.maxX = this.startX;
  }

  /** Advance one fixed step. `input` is 1 for go, -1 for reverse, 0 for coast. */
  step(input: number, boost = false) {
    if (this.lead) {
      const mud = this.course.mud?.find(m => this.parts.some(p => p.part.kind === "wheel" && p.grounded && p.body.getPosition().x >= m.x && p.body.getPosition().x <= m.x + m.w));
      if (mud) this.lead.applyForceToCenter(Vec2(-this.mass * mud.drag * this.lead.getLinearVelocity().x, 0), true);
    }
    // Exposed vehicles feel gusts; the tunnel walls shelter the passage.
    const weather = this.course.weather;
    if (weather) {
      const wind = weather.wind + (weather.gust ?? 0) * Math.sin(this.t * 1.7);
      for (const body of new Set(this.parts.map(p => p.body))) {
        const x = body.getPosition().x;
        if (courseTunnels(this.course).some(t => x >= t.x && x <= t.x + t.w)) continue;
        body.applyForceToCenter(Vec2(body.getMass() * wind, 0), true);
      }
    }
    for (const gate of this.gateBodies) {
      const clearance=gate.unlockAfter===undefined ? gateClearance(this.t+STEP,gate.period,gate.phase) : this.serviceIndex>gate.unlockAfter ? 5.5 : .12;
      const next = gate.y - clearance - 1.5;
      // Safety sensor holds the door open while a vehicle or its load is underneath.
      const occupied = this.parts.some(p => !p.detached && Math.abs(p.body.getPosition().x - gate.x) < 2.5);
      const velocity = (next - gate.body.getPosition().y) / STEP;
      gate.body.setLinearVelocity(Vec2(0, occupied && velocity > 0 ? 0 : Math.max(-5.38, Math.min(5.38, velocity))));
    }
    this.hits.length = 0;
    for(const bridge of this.liftBridgeBodies) {
      const target=bridge.y+.15;
      const remaining=target-bridge.body.getPosition().y;
      bridge.body.setLinearVelocity(Vec2(0,this.serviceIndex>bridge.unlockAfter && remaining<-.001 ? Math.max(remaining/STEP,-4/bridge.deploySeconds) : 0));
    }
    const drive = this.finished ? 0 : input;
    this.driveInput = drive;
    this.nitroActive = this.tuning.setup?.nitro === true && boost && drive > 0 && !this.finished && !this.fell && !!this.lead && this.nitroRemaining > 0;
    if (this.nitroActive) {
      const fraction = Math.min(1, this.nitroRemaining / STEP);
      this.nitroRemaining = Math.max(0, this.nitroRemaining - STEP);
      // Apply at each attached body's centre: arbitrary drawings keep their balance.
      for (const body of new Set(this.parts.filter(p => !p.detached).map(p => p.body))) {
        const axis = this.lead!.getWorldVector(Vec2(1, 0));
        const speed = body.getLinearVelocity();
        if (speed.x * axis.x + speed.y * axis.y < 18) {
          body.applyForceToCenter(Vec2(axis.x * body.getMass() * 8 * fraction, axis.y * body.getMass() * 8 * fraction), true);
        }
      }
    }

    // In the air the motors ease off, or every jump ends in a backflip.
    const airborne = !this.parts.some((p) => p.grounded && !p.detached);
    // Also in the air: bodies resist tumbling, so most jumps land wheels down.
    for (const p of this.parts) {
      if (p.part.kind !== "wheel") p.body.setAngularDamping(airborne ? 2.4 : 1.2);
    }
    for (const p of this.parts) {
      if (p.part.kind !== "wheel" || p.detached) continue;
      if (p.joint) {
        // A little traction control: the further the body rears up, the less
        // the motor pushes. A tall tower still topples. A car on a bump does not.
        const host = p.joint.getBodyA();
        const a = Math.atan2(Math.sin(host.getAngle()), Math.cos(host.getAngle()));
        // Measured against the hill it is on, so climbing is not mistaken for rearing.
        const hx = host.getPosition().x;
        const g1 = groundAt(this.course, hx - 1.2);
        const g2 = groundAt(this.course, hx + 1.2);
        const hill = g1 !== null && g2 !== null ? Math.atan2(g2 - g1, 2.4) : 0;
        const rear = Math.max(0, Math.min(0.72, (-(a - hill) * drive - 0.16) / 0.4));
        const ease = (1 - rear) * (airborne ? 0.2 : 1);
        p.joint.enableMotor(drive !== 0 || this.finished);
        p.joint.setMotorSpeed(drive * p.speed * (this.nitroActive ? 1.65 : 1));
        p.joint.setMaxMotorTorque(this.finished ? p.torque * 1.2 : p.torque * ease);
      } else if (drive !== 0) {
        // A wheel with no body to push against is spun directly.
        if (Math.abs(p.body.getAngularVelocity()) < p.speed) p.body.applyTorque(drive * p.torque * 0.5, true);
      }
      let grounded = false;
      for (let ce = p.body.getContactList(); ce; ce = ce.next ?? null) {
        if (ce.contact.isTouching()) {
          grounded = true;
          break;
        }
      }
      p.grounded = grounded;
    }
    this.world.step(STEP, 8, 3);
    // Planck locks its world during contact callbacks. Break axles only after stepping.
    for (const wheel of this.pendingDetach) {
      if (wheel.joint) this.world.destroyJoint(wheel.joint);
      wheel.joint = null;
      wheel.detached = true;
      wheel.grounded = false;
      wheel.torque = 0;
    }
    this.pendingDetach.clear();
    this.t += STEP;
    // A wedged shape can be squeezed out at silly speeds. Keep everything sane.
    for (const p of this.parts) {
      const v = p.body.getLinearVelocity();
      const sp = Math.hypot(v.x, v.y);
      if (sp > 26) p.body.setLinearVelocity(Vec2((v.x * 26) / sp, (v.y * 26) / sp));
      const w = p.body.getAngularVelocity();
      if (Math.abs(w) > 45) p.body.setAngularVelocity(Math.sign(w) * 45);
    }
    const lead = this.lead;
    if (!lead) return;
    const pos = lead.getPosition();
    if (this.course.cargoTiltLimit && !this.cargoLost && !this.finished && this.t > 1) {
      const tilt = Math.abs(Math.atan2(Math.sin(lead.getAngle()), Math.cos(lead.getAngle())));
      this.cargoTiltTime = tilt > this.course.cargoTiltLimit ? this.cargoTiltTime + STEP : Math.max(0, this.cargoTiltTime - STEP * 2);
      if (this.cargoTiltTime >= 0.12) {
        for (const joint of this.cargoJoints) this.world.destroyJoint(joint);
        this.cargoJoints = []; this.cargoLost = true; this.fell = true;
      }
    }
    if (this.cargoBed && this.cargoLoaded && !this.finished && !this.cargoLost) {
      const bed = this.cargoBed;
      this.deliveryRemaining = this.looseCargo.filter(body => {
        const local = bed.body.getLocalPoint(body.getPosition());
        return local.y < bed.floor + .35 && (local.y < bed.rim || local.x >= bed.minX - .12 && local.x <= bed.maxX + .12);
      }).length;
      if (this.deliveryRemaining < this.looseCargo.length) { this.cargoLost = true; this.fell = true; }
    }
    this.updateService(input);
    const inWater = this.course.jumps?.some(j => pos.x > j.x && pos.x < j.x + j.w && pos.y > j.waterY);
    if (pos.x > this.maxX + 0.25) {
      this.maxX = pos.x;
      this.lastGain = this.t;
    }
    if (!this.finished && !this.fell) {
      if (this.serviceIndex >= (this.course.serviceStops?.length ?? 0) && pos.x >= this.course.finishX && (!this.cargoBed || this.cargoBed.body.getPosition().x >= this.course.finishX - .5)) {
        this.finished = true;
        this.finishT = this.t;
      } else if (inWater || pos.y > this.course.killY) {
        this.fell = true;
      }
    }
  }

  /** 0 at the start line, 1 at the flag. */
  progress(): number {
    if (!this.lead) return 0;
    const x = this.lead.getPosition().x;
    return Math.max(0, Math.min(1, (x - this.startX) / (this.course.finishX - this.startX)));
  }

  distance(): number {
    return Math.max(0, this.maxX - this.startX);
  }
}

function toLocal(outline: Pt[], off: Pt, origin: Pt): Pt[] {
  return outline.map((p) => ({ x: p.x + off.x - origin.x, y: p.y + off.y - origin.y }));
}

export function starsFor(course: Course, time: number): number {
  return time <= course.stars[0] ? 3 : time <= course.stars[1] ? 2 : 1;
}


