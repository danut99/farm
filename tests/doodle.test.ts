import { describe, expect, it } from "vitest";
import { buildDoodle, convexPieces, type Stroke } from "../src/engine/doodle";
import { area } from "../src/engine/geom";
import { ODDITIES, STARTERS } from "../src/engine/starters";
import { Sim } from "../src/engine/sim";
import { COURSES } from "../src/engine/courses";

const kinds = (id: string) => {
  const s = [...STARTERS, ...ODDITIES].find((x) => x.id === id)!;
  return buildDoodle(s.strokes).parts.map((p) => p.kind);
};

describe("reading a doodle", () => {
  it("keeps the lower chassis attached when wheels cover the joins in its outline", () => {
    const upper: Stroke = { color: 0, pts: [
      { x: -1.5, y: 0 }, { x: -2, y: 0 }, { x: -2, y: -0.7 },
      { x: -1, y: -0.7 }, { x: -1, y: -1.4 }, { x: 1, y: -1.4 },
      { x: 1, y: -0.7 }, { x: 2, y: -0.7 }, { x: 2, y: 0 }, { x: 1.5, y: 0 },
    ] };
    const lower: Stroke = { color: 0, pts: [{ x: -0.9, y: 0 }, { x: 0, y: 0 }, { x: 0.9, y: 0 }] };
    const wheel = (x: number): Stroke => ({ color: 0, pts: Array.from({ length: 65 }, (_, i) => ({
      x: x + Math.cos(i * Math.PI / 32) * 0.35, y: Math.sin(i * Math.PI / 32) * 0.35,
    })) });
    const d = buildDoodle([upper, lower, wheel(-1.2), wheel(1.2)]);
    expect(d.wheels).toBe(2);
    expect(d.groups).toBe(1);
    expect(d.parts.every(p => p.group === 0)).toBe(true);
    const sim = new Sim(COURSES[0], d);
    const chassis = sim.parts.filter(p => p.part.kind === "stick");
    expect(chassis).toHaveLength(2);
    expect(chassis[0].body).toBe(chassis[1].body);
    for (const p of sim.parts.filter(p => p.part.kind === "wheel")) {
      expect(p.joint?.getBodyA()).toBe(chassis[0].body);
    }
    for (let i = 0; i < 120; i++) sim.step(1);
    expect(chassis[0].body).toBe(chassis[1].body);
  });
  it("keeps the end of a detailed open chassis and welds parts touching its tail", () => {
    const pts = Array.from({ length: 21 }, (_, i) => ({ x: i * 0.5, y: i % 2 ? -0.45 : 0 }));
    const d = buildDoodle([
      { color: 0, pts },
      { color: 0, pts: [{ x: 10, y: 0 }, { x: 10.5, y: 0 }, { x: 11, y: 0 }] },
    ], false);
    expect(d.parts[0].outline.length).toBeGreaterThan(14);
    expect(d.groups).toBe(1);
    expect(d.parts[0].group).toBe(d.parts[1].group);
  });
  it("welds thick touching lines but leaves visibly separated lines independent", () => {
    const line = (y: number): Stroke => ({ color: 0, pts: [{ x: 0, y }, { x: 1, y }, { x: 2, y }] });
    expect(buildDoodle([line(0), line(0.16)], false).groups).toBe(1);
    expect(buildDoodle([line(0), line(0.6)], false).groups).toBe(2);
  });
  it("detects two ovals before a chassis is drawn and mounts them after it is added", () => {
    const oval = (cx: number): Stroke => ({ color: 0, pts: Array.from({ length: 81 }, (_, i) => {
      const a = i * Math.PI * 2 / 80;
      return { x: cx + Math.cos(a) * 0.65, y: -0.4 + Math.sin(a) * 0.43 };
    }) });
    const wheels = [oval(-1.2), oval(1.2)];
    expect(buildDoodle(wheels.slice(0, 1)).wheels).toBe(1);
    expect(buildDoodle(wheels).parts.map(p => p.kind)).toEqual(["wheel", "wheel"]);
    const chassis = STARTERS[0].strokes[0];
    const d = buildDoodle([...wheels, chassis]);
    expect(d.wheels).toBe(2);
    expect(d.parts.filter(p => p.kind === "wheel").every(p => p.group >= 0)).toBe(true);
    expect(buildDoodle([{ ...wheels[0], force: "body" }]).parts[0].kind).toBe("body");
  });
  it("sees a body, two wheels and a window in the buggy", () => {
    expect(kinds("buggy")).toEqual(["body", "wheel", "wheel", "deco"]);
  });
  it("keeps a stick as a stick", () => {
    expect(kinds("tractor")).toEqual(["body", "wheel", "wheel", "stick"]);
  });
  it("lets squares be wheels when they hang off a body", () => {
    const d = buildDoodle(ODDITIES[0].strokes);
    expect(d.parts.map((p) => p.kind)).toEqual(["body", "wheel", "wheel"]);
    expect(d.parts[1].circle).toBeNull();
    expect(d.parts[1].pieces.length).toBeGreaterThan(0);
  });
  it("rolls round wheels as true circles", () => {
    const d = buildDoodle(STARTERS[0].strokes);
    expect(d.parts[1].circle).not.toBeNull();
  });
  it("turns a lone circle into a wheel and a lone box into a body", () => {
    expect(kinds("unicycle")).toEqual(["wheel"]);
    expect(kinds("brick")).toEqual(["body"]);
  });
  it("mounts every wheel on the body it overlaps", () => {
    for (const s of STARTERS) {
      const d = buildDoodle(s.strokes);
      for (const p of d.parts) if (p.kind === "wheel") expect(p.group).toBe(0);
    }
  });
  it("scales a tiny drawing up and a huge one down", () => {
    const times = (k: number) =>
      STARTERS[0].strokes.map((s) => ({ ...s, pts: s.pts.map((p) => ({ x: p.x * k, y: p.y * k })) }));
    const tiny = buildDoodle(times(0.1));
    expect(tiny.box.maxX - tiny.box.minX).toBeGreaterThan(2.5);
    const huge = buildDoodle(times(9));
    expect(huge.box.maxX - huge.box.minX).toBeLessThan(5.3);
  });
  it("ignores dots and survives rubbish", () => {
    expect(buildDoodle([{ pts: [{ x: 0, y: 0 }], color: 0 }]).parts).toEqual([]);
    expect(buildDoodle([]).parts).toEqual([]);
    const scribble = {
      color: 0,
      pts: Array.from({ length: 200 }, (_, i) => ({ x: Math.sin(i * 1.7) * 2, y: Math.cos(i * 2.3) * 2 })),
    };
    expect(() => buildDoodle([scribble])).not.toThrow();
  });
});

describe("cutting a hollow shape into convex pieces", () => {
  it("keeps the area of a banana", () => {
    const banana = buildDoodle(STARTERS[1].strokes).parts[0];
    const cut = banana.pieces.reduce((s, p) => s + area(p), 0);
    expect(banana.pieces.length).toBeGreaterThan(1);
    expect(cut / banana.area).toBeGreaterThan(0.9);
    expect(cut / banana.area).toBeLessThan(1.1);
    for (const p of banana.pieces) expect(p.length).toBeLessThanOrEqual(8);
  });
  it("leaves a square alone", () => {
    const sq = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];
    expect(convexPieces(sq).length).toBe(1);
  });
});
