import { course, type Course } from "./courses";

const meadow = { sky: "#ffd447", far: "#ffb72e", ground: "#1fb673", sun: "#ff5436" };

/** The previous introductory route remains available as a separate free ride. */
export const ORIGINAL_FIRST_ROAD = course(
  "order-first-road-v1",
  "Prima comandă · traseul scurt",
  "Vechiul drum spre moară, păstrat pentru o cursă rapidă.",
  meadow,
  [12, 20],
  (b) => b.flat(5).hill(12, 0.75).flat(5).bumps(3, 4, 0.3).flat(6),
);

/** First commission: a complete, forgiving journey from the workshop to the mill. */
export const FIRST_JOURNEY: Course = {
  weather: { rain: 0.12, wind: 0.08, gust: 0.05 },
  ...course(
    "order-mill-journey-v1",
    "Drumul spre moară",
    "Pleci din atelier, traversezi livada și podul peste pârâu, apoi urci la moară.",
    meadow,
    [23, 34],
    (b) =>
      b
        .flat(8) // Safe launch outside the workshop.
        .hill(10, 0.65)
        .flat(5) // A first rolling hill.
        .bumps(3, 4, 0.23)
        .flat(4) // Orchard ruts, inspired by the existing rollers.
        .bridge(5)
        .flat(6) // Short intact plank bridge; no jump required.
        .hill(14, 1.05)
        .flat(4) // Recovery and a longer gentle rise.
        .obstacles("rock", 2, 0.25) // Visible stones, still gentle enough for starter wheels.
        .flat(4)
        .slope(10, 1)
        .flat(3) // Final climb, with a small rest at the crest.
        .slope(10, -1)
        .flat(8),
  ), // Wide, flat arrival at Mara's mill.
  landmarks: [
    { type: "workshop", x: -5 },
    { type: "sign", x: 19, label: "LIVADA" },
    { type: "creek", x: 39.9, y: 0.3, w: 5 },
    { type: "sign", x: 65, label: "SPRE MOARĂ" },
  ],
};
FIRST_JOURNEY.landmarks!.push({ type: "mill", x: FIRST_JOURNEY.finishX + 3.5 });
