import { course, type Course } from "./courses";

const oldTown = { sky: "#ffc7d6", far: "#ff9fba", ground: "#7a5cff", sun: "#fffbe8" };

/** Second commission: an old-town shortcut with two differently sized hillside tunnels, steps and a seesaw. */
const route: Course = {
  ...course(
    "order-tunnel-v1",
    "Scurtătura veche",
    "Două tunele de dimensiuni diferite, trepte vechi, un balansoar și pantă spre poștă.",
    oldTown,
    [26, 39],
    (b) =>
      b
        .flat(9)                         // Clear braking zone before the raised approach.
        .ramp(2, 1.8).flat(1).ramp(2, -1.8) // Fast approach launches the nose into the low entrance.
        .flat(18)                        // Back at y = 0 at x = 14; tunnel at x = 15..27.
        .steps(4, 1.8, 0.22).flat(2.8)   // Old-town stone steps up.
        .steps(4, 1.75, -0.22).flat(3)   // Stone steps back down to the creek.
        .seesaw(6)                       // Balance plank over the creek (x = 52..58).
        .flat(5)                         // Recovery after the seesaw.
        .obstacles("rock", 3, 0.28)      // Rough approach to the ridge.
        .slope(12, 2.2)                  // Steeper climb up to the ridge (y = -2.2).
        .flat(24)                        // Tunnel 2 at x = 88..104 (w = 16, clearance = 2.50, y = -2.2).
        .obstacles("log", 2, 0.16)       // Loose timber along the ridge.
        .slope(12, -2.2)                 // Fast descent toward the post office.
        .bumps(3, 3.2, 0.3).flat(7),     // Final rumble bumps before Luca's finish flag.
  ),
  tunnel: { x: 15, w: 12, clearance: 2.65, y: 0 },
  tunnels: [
    { x: 88, w: 16, clearance: 2.5, y: -2.2 },
  ],
  landmarks: [
    { type: "mill", x: -5 },
    { type: "sign", x: 40.5, label: "ORAȘUL VECHI" },
    { type: "creek", x: 52, y: 0.3, w: 6 },
    { type: "sign", x: 114, label: "SPRE POȘTĂ" },
  ],
};

// Embedded rubble piles have a climbable approach and a steeper crown.
// Keep the tunnel floors clear: these challenges belong on the open road.
export const SECOND_JOURNEY: Course = {
  ...route,
  weather: { rain: 0.25, wind: -0.12, gust: 0.1 },
  props: [...route.props,
    { type: "rock", x: 29.6, y: -0.10, r: 0.22 },
    { type: "rock", x: 30.0, y: -0.15, r: 0.34 },
    { type: "rock", x: 30.4, y: -0.17, r: 0.42 },
    { type: "rock", x: 30.85, y: -0.12, r: 0.27 },
    { type: "rock", x: 69.8, y: -0.10, r: 0.24 },
    { type: "rock", x: 70.2, y: -0.18, r: 0.44 },
    { type: "rock", x: 70.65, y: -0.15, r: 0.34 },
  ],
  landmarks: [...route.landmarks!,
    { type: "sign", x: 5.5, label: "RALENTIZEAZĂ · RIDICĂTURĂ" },
    { type: "sign", x: 28.4, label: "PIETRE · IA AVÂNT" },
    { type: "sign", x: 64, label: "BLOCAJ? ÎNAPOI ȘI AVÂNT" },
  ],
};
