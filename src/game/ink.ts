export const INK = "#17150f";
export const PAPER = "#fbf6ea";
export const COLORS = ["#ff4b33", "#ffc928", "#3b82ff", "#17b884", "#ff7ac0"];
export const FONT = '"Bricolage Grotesque Variable", "Helvetica Neue", Arial, sans-serif';

export function rng(seed: number) {
  let state = seed >>> 0 || 1;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

export function mix(a: string, b: string, t: number): string {
  const first = Number.parseInt(a.slice(1), 16);
  const second = Number.parseInt(b.slice(1), 16);
  const channel = (shift: number) => Math.round(((first >> shift) & 255) * (1 - t) + ((second >> shift) & 255) * t);
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}
