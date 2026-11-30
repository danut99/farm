import { describe, expect, it } from "vitest";
import { Pad } from "../src/game/pad";
import type { Sound } from "../src/game/audio";
import { STARTERS } from "../src/engine/starters";

function pad() {
  const canvas = { getContext: () => ({}), addEventListener: () => {} } as unknown as HTMLCanvasElement;
  const sound = { pencil() {}, undo() {}, tick() {} } as unknown as Sound;
  return new Pad(canvas, sound);
}

function drawingPad() {
  const listeners: Record<string, (e: PointerEvent) => void> = {};
  const canvas = {
    getContext: () => ({}), addEventListener: (name: string, fn: (e: PointerEvent) => void) => { listeners[name] = fn; },
    getBoundingClientRect: () => ({ left: 0, top: 0 }), setPointerCapture() {},
  } as unknown as HTMLCanvasElement;
  const p = new Pad(canvas, { wake() {}, pencil() {}, undo() {}, tick() {}, pop() {} } as unknown as Sound);
  const event = (x: number, y: number, id = 1) => ({ clientX: x * 60, clientY: y * 60, pointerId: id, pointerType: "touch", preventDefault() {} }) as PointerEvent;
  const gesture = (points: [number, number][]) => {
    listeners.pointerdown(event(...points[0]));
    for (const point of points.slice(1, -1)) listeners.pointermove(event(...point));
    listeners.pointerup(event(...points[points.length - 1]));
  };
  return { p, gesture, listeners, event };
}

describe("continuing pencil lines", () => {
  it("extends either end, accepts a two-point gesture and undoes only that extension", () => {
    const { p, gesture } = drawingPad();
    gesture([[0, 0], [1, 0]]);
    const first = structuredClone(p.strokes);
    gesture([[1.03, .02], [1.6, 0], [2, 0]]);
    expect(p.strokes).toHaveLength(1);
    expect(p.strokes[0].pts.at(-1)).toEqual({ x: 2, y: 0 });
    p.undo(); expect(p.strokes).toEqual(first);
    p.redo(); expect(p.strokes[0].pts.at(-1)).toEqual({ x: 2, y: 0 });
    gesture([[.02, .02], [-.5, 0], [-1, 0]]);
    expect(p.strokes).toHaveLength(1);
    expect(p.strokes[0].pts.at(-1)).toEqual({ x: -1, y: 0 });
  });
  it("joins two existing lines in any orientation with one undo", () => {
    const { p, gesture } = drawingPad();
    p.set([{ color: 0, pts: [{ x: -2, y: 0 }, { x: -1, y: 0 }] }, { color: 0, pts: [{ x: 2, y: 0 }, { x: 1, y: 0 }] }]);
    const before = structuredClone(p.strokes);
    gesture([[-1, 0], [0, 0], [1.03, 0]]);
    expect(p.strokes).toHaveLength(1);
    expect(p.strokes[0].pts[0]).toEqual({ x: -2, y: 0 });
    expect(p.strokes[0].pts.at(-1)).toEqual({ x: 2, y: 0 });
    p.undo(); expect(p.strokes).toEqual(before);
    p.redo(); expect(p.strokes).toHaveLength(1);
  });
  it("can finish a new line at an existing endpoint", () => {
    const { p, gesture } = drawingPad();
    gesture([[0, 0], [1, 0]]);
    gesture([[3, 0], [2, 0], [1.02, 0]]);
    expect(p.strokes).toHaveLength(1);
    expect(p.strokes[0].pts.map(pt => pt.x)).toEqual([0, 1, 2, 3]);
  });
  it("builds a closed body across four separate gestures", () => {
    const { p, gesture } = drawingPad(); p.tool = "body";
    gesture([[0, 0], [2, 0]]);
    gesture([[2, 0], [2, -1]]);
    gesture([[2, -1], [0, -1]]);
    const open = structuredClone(p.strokes);
    gesture([[0, -1], [0, -.5], [.02, .01]]);
    expect(p.strokes).toHaveLength(1);
    expect(p.strokes[0].pts[0]).toEqual(p.strokes[0].pts.at(-1));
    expect(p.doodle.parts[0].kind).toBe("body");
    expect(p.doodle.parts[0].closed).toBe(true);
    p.undo(); expect(p.strokes).toEqual(open);
  });
  it("keeps closed wheels, wheel-tool gestures, new details and other colours separate", () => {
    const { p, gesture } = drawingPad();
    p.set(STARTERS[0].strokes);
    const before = p.strokes.length;
    const endpoint = p.strokes[1].pts[0];
    gesture([[endpoint.x, endpoint.y], [endpoint.x, endpoint.y + .5], [endpoint.x, endpoint.y + 1]]);
    expect(p.strokes).toHaveLength(before + 1);
    p.clear(); gesture([[0, 0], [1, 0]]);
    p.tool = "wheel"; gesture([[1, 0], [1, .5], [1, 1]]);
    expect(p.strokes).toHaveLength(2);
    p.clear(); p.tool = "auto"; gesture([[-1, 0], [1, 0]]);
    gesture([[0, 0], [0, .5], [0, 1]]);
    expect(p.strokes).toHaveLength(2);
    p.clear(); gesture([[0, 0], [1, 0]]);
    p.color = 1; gesture([[3, 0], [2, 0], [1, 0]]);
    expect(p.strokes).toHaveLength(2);
  });
  it("ignores another finger and discards a cancelled continuation without changing history", () => {
    const { p, gesture, listeners, event } = drawingPad();
    gesture([[0, 0], [1, 0]]);
    const before = structuredClone(p.strokes);
    listeners.pointerdown(event(1, 0));
    listeners.pointermove(event(2, 0));
    listeners.pointerup(event(3, 0, 2));
    expect(p.strokes).toEqual(before);
    listeners.pointercancel(event(2, 0));
    expect(p.strokes).toEqual(before);
    p.undo(); expect(p.strokes).toEqual([]);
  });
});

describe("drawing history", () => {
  it("erases open lines along a fast drag and undoes the entire gesture", () => {
    const listeners: Record<string, (e: PointerEvent) => void> = {};
    const canvas = {
      getContext: () => ({}),
      addEventListener: (type: string, listener: (e: PointerEvent) => void) => { listeners[type] = listener; },
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
      setPointerCapture() {},
    } as unknown as HTMLCanvasElement;
    const p = new Pad(canvas, { wake() {}, pencil() {}, undo() {}, tick() {} } as unknown as Sound);
    p.set([0, 1, 2].map(x => ({ color: 0, pts: [{ x, y: -1 }, { x, y: 0 }, { x, y: 1 }] })));
    const before = structuredClone(p.strokes);
    p.tool = "erase";
    const event = (x: number) => ({ clientX: x * 60, clientY: 0, pointerId: 1, pointerType: "touch", preventDefault() {} }) as PointerEvent;
    listeners.pointerdown(event(-1));
    listeners.pointermove(event(3));
    expect(p.strokes).toEqual([]);
    listeners.pointerup(event(3));
    p.undo();
    expect(p.strokes).toEqual(before);
    p.redo();
    expect(p.strokes).toEqual([]);
  });
  it("restores a whole vehicle after clearing and can redo the clear", () => {
    const p = pad();
    p.set(STARTERS[0].strokes);
    const before = structuredClone(p.strokes);
    p.clear();
    expect(p.strokes).toEqual([]);
    p.undo();
    expect(p.strokes).toEqual(before);
    expect(p.doodle.wheels).toBeGreaterThan(0);
    p.redo();
    expect(p.strokes).toEqual([]);
    expect(p.doodle.parts).toEqual([]);
  });

  it("restores the previous starter and drops redo after a new edit", () => {
    const p = pad();
    p.set(STARTERS[0].strokes);
    p.set(STARTERS[1].strokes);
    p.undo();
    expect(p.strokes).toEqual(STARTERS[0].strokes);
    expect(p.canRedo).toBe(true);
    p.clear();
    expect(p.canRedo).toBe(false);
    p.redo();
    expect(p.strokes).toEqual([]);
    expect(STARTERS[0].strokes.length).toBeGreaterThan(0);
  });
});
