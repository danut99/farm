import type { Course } from "./courses";

export interface RaceIncidents { impacts: number; dents: number; looseWheels: number; lostWheels: number }
export const emptyIncidents = (): RaceIncidents => ({ impacts: 0, dents: 0, looseWheels: 0, lostWheels: 0 });
export function raceScore(course: Course, time: number, incidents: RaceIncidents) {
  const count = (n: number) => Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  const speed = Number.isFinite(time) && time > 0 ? Math.round(500 * Math.max(0, Math.min(1, course.stars[0] / time))) : 0;
  const penalty = count(incidents.impacts) * 40 + count(incidents.dents) * 60 + count(incidents.looseWheels) * 100 + count(incidents.lostWheels) * 200;
  return { total: Math.max(0, 1000 + speed - penalty), finish: 1000, speed, penalty };
}
