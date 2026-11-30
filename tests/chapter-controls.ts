/** A reference driver: braking at marked hazards, accelerating on clear road. */
export function chapterInput(index: number, x: number, speed: number): number {
  if (index === 5 && x > 148 && x < 179) return speed > 6 ? -1 : speed < 5 ? 1 : 0;
  const brake = (index === 2 || index === 4) && x > 44 && x < 54;
  const cargo = index === 3 && x > 70 && x < 105;
  const finale = index === 5 && ((x > 36 && x < 53) || (x > 122.6 && x < 135));
  if (brake) return speed > 3 ? -1 : speed < 2 ? 1 : 0;
  if (cargo || finale) return speed > 4 ? -1 : speed < 3 ? 1 : 0;
  return 1;
}
