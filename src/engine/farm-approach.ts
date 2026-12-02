export function farmEntrance(contractIndex: number) {
  return contractIndex < 3 ? 60 : 78;
}
export function farmBridgeSpan(contractIndex = 0) {
  const scale = contractIndex < 3 ? 0.5 : 0.65;
  return { start: 46 * scale, end: 54 * scale };
}
/** Road elevation, shared by drawing, wheel alignment and uphill traction. */
export function farmApproachGround(x: number, contractIndex = 0) {
  const t = x / (contractIndex < 3 ? 0.5 : 0.65);
  for (const [from, to, height] of [
    [24, 45, 1.6],
    [56, 85, 2.6],
    [94, 110, 1],
  ]) {
    if (t > from && t < to) return -height * Math.sin(((t - from) / (to - from)) * Math.PI) ** 2;
  }
  return 0;
}
