import { course, groundAt, type Course } from "./courses";

export const CREEK_JOURNEY: Course = {
  ...course("order-broken-bridge-v1", "Dincolo de pârâu", "Ploaia revine. Podul rupt cere avânt, iar malul ud cere o aterizare controlată.",
    { sky: "#a8bbc2", far: "#7c9da2", ground: "#519c77", sun: "#f4dfaa" }, [27, 41],
    b => b.flat(9).bumps(3, 3, 0.2).flat(5).slope(12, -2.8).ramp(3, 1.2).gap(6, 0.3)
      .flat(9).hill(12, 0.8).bridge(5).flat(5).obstacles("log", 2, 0.26).slope(10, 1)
      .flat(8).hill(16, 1.1).flat(6).bridge(7).flat(8).bumps(4, 4, 0.35).flat(10), 10, 0.78),
  mud: [{ x: 11, w: 7, grip: 0.4, drag: 0.32 }, { x: 71, w: 6, grip: 0.4, drag: 0.32 }],
  weather: { rain: 0.55, wind: -0.2, gust: 0.14 },
  jumps: [{ x: 38, w: 6, waterY: 2.9, minSpeed: 8 }],
  requirements: { speed: 1.15 },
  landmarks: [{ type: "post", x: -5 }, { type: "sign", x: 22, label: "POD RUPT · 6 M · PRENDE VITEZĂ" },
    { type: "creek", x: 38, y: 1.7, w: 6 }, { type: "sign", x: 30, label: "ELAN · 29 KM/H RECOMANDAT" }, { type: "sign", x: 64, label: "GRĂDINA ILINCĂI" }],
};
CREEK_JOURNEY.landmarks!.push({ type: "garden", x: CREEK_JOURNEY.finishX + 3 });

export const CARGO_JOURNEY: Course = {
  ...course("order-mill-cargo-v1", "Sus, la moară", "Lăzi grele, o urcare lungă și serpentine ude până la moară.",
    { sky: "#e5c591", far: "#b6aa7b", ground: "#73a36b", sun: "#ffe4a2" }, [32, 48],
    b => b.flat(9).bumps(3, 3, 0.24).flat(4).slope(15, 3.2).flat(5).steps(3, 2, 0.18)
      .flat(4).bridge(6).flat(5).slope(14, 2.4).flat(6).obstacles("rock", 3, 0.29)
      .flat(8).slope(18, 2.2).flat(6).bumps(4, 4, 0.28).bridge(8).flat(9).slope(14, 1.6).flat(12), 10, 0.88),
  mud: [{ x: 11, w: 6, grip: 0.5, drag: 0.4 }, { x: 60, w: 6, grip: 0.45, drag: 0.4 }],
  cargo: 3, cargoTiltLimit: 0.42, weather: { rain: 0.35, wind: -0.3, gust: 0.15 },
  requirements: { torque: 1.25, suspension: "cargo" },
  landmarks: [{ type: "garden", x: -5 }, { type: "sign", x: 20, label: "ÎNCĂRCĂTURĂ · RAPORT SCURT" },
    { type: "sign", x: 58, label: "ULTIMA URCARE SPRE MOARĂ" }],
};
CARGO_JOURNEY.landmarks!.push({ type: "mill", x: CARGO_JOURNEY.finishX + 3 });

export const GARDEN_JOURNEY: Course = {
  ...course("order-garden-stones-v1", "Grădina după furtună", "Furtuna revine la apus: pietre, lemne, un pod și rafale pe culme.",
    { sky: "#737e9e", far: "#555e7e", ground: "#4c8c6d", sun: "#ffd09a" }, [35, 53],
    b => b.flat(8).obstacles("rock", 5, 0.35).flat(5).steps(4, 2, 0.27).flat(4)
      .bridge(7).flat(6).hill(12, 1.6).obstacles("log", 4, 0.32).flat(5)
      .slope(12, -1.08).bumps(4, 3, 0.45).flat(8).slope(12, -1.8).ramp(3, 0.35).gap(2.2, 0.6)
      .flat(12).obstacles("rock", 4, 0.32).flat(8).bridge(9).bumps(4, 4, 0.35).flat(2).hill(4, 0.8).hill(6, 1.5), 10, 0.7),
  mud: [{ x: 23, w: 7, grip: 0.32, drag: 0.5 }, { x: 94, w: 8, grip: 0.3, drag: 0.55 }],
  weather: { rain: 0.85, wind: -0.65, gust: 0.45 }, requirements: { suspension: "trail" },
  landmarks: [{ type: "mill", x: -5 }, { type: "sign", x: 3, label: "DRUM DETERIORAT · OFF-ROAD" },
    { type: "creek", x: 38, y: 0.3, w: 7 }, { type: "sign", x: 60, label: "RAFALE PE CULME" },
    { type: "sign", x: 102, label: "GRĂDINA · APROAPE AI AJUNS" }],
};

export const EXPRESS_JOURNEY: Course = {
  ...course("order-post-express-v1", "Poșta de seară", "Final de capitol: noapte, noroi, săritură de 6 m, tunel și 34 de secunde până la poștă.",
    { sky: "#252c4c", far: "#3c4268", ground: "#4a786b", sun: "#fff0b9", night: true }, [27, 31],
    b => b.flat(10).hill(12, 0.9).flat(6).slope(12, -1.6).bridge(6).flat(6)
      .bumps(4, 3, 0.35).slope(12, 1.6).flat(6).obstacles("rock", 2, 0.28)
      .flat(8).slope(16, -2).ramp(3, 1.2).gap(6, 0.5).flat(14).obstacles("log", 3, 0.32)
      .flat(8).hill(8, 1.2).hill(10, 1.9).bridge(9).flat(12).bumps(4, 4, 0.3).flat(15), 10, 0.76),
  deadline: 34, weather: { rain: 0.65, wind: -0.55, gust: 0.3 }, requirements: { speed: 1.35, suspension: "trail" },
  jumps: [{ x: 116.6, w: 6, waterY: 2.5, minSpeed: 9 }],
  mud: [{ x: 26, w: 5, grip: 0.4, drag: 0.35 }, { x: 177, w: 7, grip: 0.4, drag: 0.35 }],
  landmarks: [{ type: "garden", x: -5 }, { type: "sign", x: 4, label: "POȘTA · ULTIMA CURSĂ" },
    { type: "sign", x: 31, label: "POD UD · PĂSTREAZĂ CONTROLUL" },
    { type: "creek", x: 116.6, y: 1.3, w: 6 },
    { type: "sign", x: 85, label: "OFICIUL POȘTAL" }],
};
GARDEN_JOURNEY.landmarks!.push({ type: "garden", x: GARDEN_JOURNEY.finishX + 3 });
EXPRESS_JOURNEY.landmarks!.push({ type: "post", x: EXPRESS_JOURNEY.finishX + 3 });
const expressTunnelX = EXPRESS_JOURNEY.finishX - 15;
EXPRESS_JOURNEY.tunnel = { x: expressTunnelX, w: 9, clearance: 2.5, y: groundAt(EXPRESS_JOURNEY, expressTunnelX)! };
CARGO_JOURNEY.landmarks!.push({ type: "sign", x: 72, label: "ÎNCĂRCĂTURĂ FRAGILĂ · ÎNCET" });
EXPRESS_JOURNEY.landmarks!.push({ type: "sign", x: 106, label: "RAMPĂ · IA AVÂNT, APOI FRÂNEAZĂ" });
EXPRESS_JOURNEY.landmarks!.push({ type: "sign", x: 146, label: "DEALURI LEGATE · REDU VITEZA" });
GARDEN_JOURNEY.landmarks!.push({ type: "sign", x: GARDEN_JOURNEY.finishX - 17, label: "NU SĂRI ORBEȘTE · URMEAZĂ ALT DEAL" });

// Partially buried rocks sit on the actual mud profile, including slopes.
// Leave a clean run-up to the broken bridge after the first muddy section.
for (const route of [CREEK_JOURNEY, CARGO_JOURNEY, GARDEN_JOURNEY, EXPRESS_JOURNEY]) {
  for (const patch of route.mud ?? []) {
    for (let i = 0; i < 3; i++) {
      const x = patch.x + 1.2 + i * (patch.w - 2.4) / 2;
      const y = groundAt(route, x);
      if (y === null) continue;
      const r = route === GARDEN_JOURNEY ? 0.3 + i * 0.035 : 0.23 + i * 0.035;
      route.props.push({ type: "rock", x, y: y - r * 0.45, r });
    }
    route.landmarks!.push({ type: "sign", x: patch.x - 2, label: "PIETRE ȘI NOROI · DOZEAZĂ" });
  }
}
