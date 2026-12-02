import { FIRST_JOURNEY } from "../engine/first-journey";
/** Shared pigments for the farm, road, field and distant plots. */
export const FARM_PALETTE = {
  sky: FIRST_JOURNEY.theme.sky,
  skyRain: "#94abaa",
  haze: "#d7e1bb",
  cloud: "#f5efd5",
  distant: "#91aa7c",
  hill: "#789a55",
  meadow: "#a4b96c",
  grass: FIRST_JOURNEY.theme.ground,
  grassShade: "#16945d",
  grassLight: "#59ca91",
  tree: "#658b4e",
  trunk: "#6b7445",
  road: "#cbb583",
  roadEdge: "#ad9665",
  wood: "#876b43",
  woodLight: "#d7c190",
  soil: "#987447",
  soilDark: "#715237",
  soilLight: "#b18a54",
  grain: "#bfad65",
  barn: "#bd7950",
  barnDark: "#9c6041",
  roof: "#76583f",
  silo: "#afba96",
  ink: "#17150f",
  water: "#77aaa6",
  waterLight: "#c4dfc9",
} as const;

export function farmBackgroundRoadY(x: number, width: number, edge: number) {
  const t = Math.max(0, Math.min(1, (0.83 - x / width) / 0.75));
  return edge * (0.64 + 0.31 * t * t * (3 - 2 * t));
}

export function farmLandscapePlots(width: number, edge: number) {
  return [
    {
      x: -width * 0.04,
      y: edge * 0.64,
      width: width * 0.34,
      height: edge * 0.13,
      seed: false,
      colour: FARM_PALETTE.soil,
    },
    {
      x: width * 0.37,
      y: edge * 0.59,
      width: width * 0.19,
      height: edge * 0.09,
      seed: true,
      colour: FARM_PALETTE.grain,
    },
    {
      x: width * 0.87,
      y: edge * 0.76,
      width: width * 0.18,
      height: edge * 0.1,
      seed: false,
      colour: FARM_PALETTE.soilDark,
    },
  ];
}

export function farmLandscapeTrees(width: number, edge: number, size: number) {
  const count = Math.max(6, Math.ceil(width / 130));
  return Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.35) * width) / count,
      scale = size * (0.55 + (i % 4) * 0.1);
    const y = Math.min(
      edge * 0.72 + (i % 3) * edge * 0.035,
      farmBackgroundRoadY(x, width, edge) - Math.max(7, size * 11) / 2 - 14,
    );
    return { x, y, scale };
  }).filter(
    (t) =>
      (t.x < width * 0.77 - 65 * size || t.x > width * 0.77 + 165 * size) &&
      !farmLandscapePlots(width, edge).some(
        (p) => t.x > p.x - 8 && t.x < p.x + p.width + 8 && t.y > p.y - p.height * 0.35 && t.y < p.y + p.height * 1.15,
      ),
  );
}
