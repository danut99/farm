import { FONT, INK, PAPER } from "./ink";

/** A neighbouring livestock farm, drawn in world metres. */
export function drawNeighbourFarm(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.065;
  ctx.strokeStyle = INK;
  ctx.fillStyle = "#55412b";
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.ellipse(-0.15, 0.08, 3.25, 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // A side wing and a tall hayloft give the building a recognisable silhouette.
  ctx.fillStyle = "#b8aa85";
  ctx.beginPath();
  ctx.moveTo(-3.9, 0);
  ctx.lineTo(-3.9, -2.35);
  ctx.lineTo(-2.2, -2.85);
  ctx.lineTo(-2.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#85604b";
  ctx.beginPath();
  ctx.moveTo(-4.05, -2.32);
  ctx.lineTo(-2.2, -3.04);
  ctx.lineTo(-2, -2.78);
  ctx.lineTo(-3.9, -2.08);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#d5bc8e";
  ctx.fillRect(-2.3, -2.9, 4.6, 2.9);
  ctx.strokeRect(-2.3, -2.9, 4.6, 2.9);
  ctx.fillStyle = "#f0dbaf";
  ctx.beginPath();
  ctx.moveTo(-2.3, -2.87);
  ctx.lineTo(0, -4.2);
  ctx.lineTo(2.3, -2.87);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#795540";
  ctx.beginPath();
  ctx.moveTo(-2.65, -2.86);
  ctx.lineTo(0, -4.43);
  ctx.lineTo(2.65, -2.86);
  ctx.lineTo(2.3, -2.8);
  ctx.lineTo(0, -4.11);
  ctx.lineTo(-2.3, -2.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#a17b5d";
  ctx.lineWidth = 0.045;
  for (let y = -3.18; y > -4.2; y -= 0.22) {
    const half = 2.3 * (1 - (-2.87 - y) / 1.33);
    ctx.beginPath();
    ctx.moveTo(-Math.max(0, half), y);
    ctx.lineTo(Math.max(0, half), y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#a78765";
  ctx.lineWidth = 0.035;
  for (let x = -2.1; x < 2.2; x += 0.31) {
    ctx.beginPath();
    ctx.moveTo(x, -2.85);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.07;
  ctx.fillStyle = "#506d5c";
  ctx.fillRect(-1.03, -1.85, 2.06, 1.85);
  ctx.strokeRect(-1.03, -1.85, 2.06, 1.85);
  ctx.strokeStyle = "#efe4c8";
  ctx.lineWidth = 0.055;
  ctx.strokeRect(-0.95, -1.77, 1.9, 1.73);
  ctx.beginPath();
  ctx.moveTo(0, -1.77);
  ctx.lineTo(0, -0.04);
  ctx.moveTo(-0.95, -1.77);
  ctx.lineTo(0, -0.04);
  ctx.lineTo(0.95, -1.77);
  ctx.stroke();
  ctx.fillStyle = "#8ebbb2";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 0.06;
  for (const x of [-1.85, 1.25]) {
    ctx.fillRect(x, -2.25, 0.6, 0.65);
    ctx.strokeRect(x, -2.25, 0.6, 0.65);
    ctx.beginPath();
    ctx.moveTo(x + 0.3, -2.25);
    ctx.lineTo(x + 0.3, -1.6);
    ctx.moveTo(x, -1.92);
    ctx.lineTo(x + 0.6, -1.92);
    ctx.stroke();
    ctx.strokeStyle = "#e0f2df";
    ctx.lineWidth = 0.035;
    ctx.beginPath();
    ctx.moveTo(x + 0.08, -2.18);
    ctx.lineTo(x + 0.23, -2.18);
    ctx.lineTo(x + 0.08, -2.03);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.06;
  }
  ctx.fillStyle = "#d9c59e";
  ctx.fillRect(-2.22, -0.13, 4.44, 0.13);
  ctx.strokeRect(-2.22, -0.13, 4.44, 0.13);
  ctx.fillStyle = "#526e5d";
  ctx.fillRect(-0.45, -3.35, 0.9, 0.55);
  ctx.strokeRect(-0.45, -3.35, 0.9, 0.55);
  ctx.strokeStyle = "#efe4c8";
  ctx.beginPath();
  ctx.moveTo(0, -3.35);
  ctx.lineTo(0, -2.8);
  ctx.stroke();
  ctx.fillStyle = "#f7e6bd";
  ctx.strokeStyle = INK;
  ctx.fillRect(-1.05, -2.6, 2.1, 0.35);
  ctx.strokeRect(-1.05, -2.6, 2.1, 0.35);
  ctx.fillStyle = INK;
  ctx.font = "800 .19px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("FERMA VECINĂ", 0, -2.36);
  // Water trough, feed and a gate make this a working livestock farm.
  ctx.fillStyle = "#7d9a8d";
  ctx.strokeStyle = INK;
  ctx.fillRect(2.8, -0.4, 1.05, 0.4);
  ctx.strokeRect(2.8, -0.4, 1.05, 0.4);
  ctx.fillStyle = "#a5d0c3";
  ctx.fillRect(2.87, -0.37, 0.91, 0.08);
  ctx.fillStyle = "#c9a35a";
  for (const [x, y] of [
    [-3.65, -0.27],
    [-3.1, -0.27],
    [-3.38, -0.72],
  ]) {
    ctx.beginPath();
    ctx.roundRect(x - 0.23, y - 0.22, 0.46, 0.44, 0.05);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Buildings use world metres, with the foundation at y=0. */
export function drawFarmBarn(ctx: CanvasRenderingContext2D, line = INK, label = "FERMA MAREI") {
  ctx.save();
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.075;
  ctx.lineJoin = "round";
  ctx.fillStyle = "#55412b";
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.ellipse(0.35, 0.1, 3.1, 0.27, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Silo stands behind the barn, with a domed cap and ladder.
  ctx.fillStyle = "#b9c9ae";
  ctx.beginPath();
  ctx.moveTo(2.5, 0);
  ctx.lineTo(2.5, -3.7);
  ctx.quadraticCurveTo(3.2, -4.7, 3.9, -3.7);
  ctx.lineTo(3.9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#829781";
  ctx.lineWidth = 0.035;
  for (let y = -3.5; y < 0; y += 0.65) {
    ctx.beginPath();
    ctx.moveTo(2.54, y);
    ctx.lineTo(3.85, y);
    ctx.stroke();
  }
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(3.65, 0);
  ctx.lineTo(3.65, -3.65);
  ctx.moveTo(3.85, 0);
  ctx.lineTo(3.85, -3.65);
  for (let y = -0.2; y > -3.6; y -= 0.3) {
    ctx.moveTo(3.65, y);
    ctx.lineTo(3.85, y);
  }
  ctx.stroke();
  ctx.fillStyle = "#e66d4d";
  ctx.fillRect(-2.3, -3.05, 4.6, 3.05);
  ctx.strokeRect(-2.3, -3.05, 4.6, 3.05);
  ctx.strokeStyle = "#bf513b";
  ctx.lineWidth = 0.035;
  for (let x = -2.15; x < 2.3; x += 0.28) {
    ctx.beginPath();
    ctx.moveTo(x, -3);
    ctx.lineTo(x, 0);
    ctx.stroke();
  }
  ctx.fillStyle = "#a64c3c";
  ctx.fillRect(-2.3, -0.28, 4.6, 0.28);
  ctx.strokeStyle = "#843f34";
  ctx.lineWidth = 0.045;
  for (let x = -2.15; x < 2.25; x += 0.45) {
    ctx.beginPath();
    ctx.moveTo(x, -0.23);
    ctx.lineTo(x + 0.32, -0.23);
    ctx.stroke();
  }
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.085;
  ctx.fillStyle = "#775441";
  ctx.beginPath();
  ctx.moveTo(-2.65, -2.85);
  ctx.lineTo(-1.65, -4.05);
  ctx.lineTo(0, -4.65);
  ctx.lineTo(1.65, -4.05);
  ctx.lineTo(2.65, -2.85);
  ctx.lineTo(2.3, -2.85);
  ctx.lineTo(1.42, -3.8);
  ctx.lineTo(0, -4.3);
  ctx.lineTo(-1.42, -3.8);
  ctx.lineTo(-2.3, -2.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e66d4d";
  ctx.beginPath();
  ctx.moveTo(-2.3, -2.88);
  ctx.lineTo(-1.42, -3.8);
  ctx.lineTo(0, -4.3);
  ctx.lineTo(1.42, -3.8);
  ctx.lineTo(2.3, -2.88);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#bf513b";
  ctx.lineWidth = 0.045;
  for (let y = -3.12; y > -4.2; y -= 0.24) {
    const half = 2.3 * (1 - (-2.88 - y) / 1.42);
    ctx.beginPath();
    ctx.moveTo(-Math.max(0, half), y);
    ctx.lineTo(Math.max(0, half), y);
    ctx.stroke();
  }
  ctx.fillStyle = "#345f54";
  ctx.fillRect(-1.35, -2.25, 2.7, 2.25);
  ctx.strokeRect(-1.35, -2.25, 2.7, 2.25);
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 0.065;
  ctx.strokeRect(-1.28, -2.18, 2.56, 2.12);
  ctx.beginPath();
  ctx.moveTo(-1.25, -2.12);
  ctx.lineTo(1.25, -0.1);
  ctx.moveTo(1.25, -2.12);
  ctx.lineTo(-1.25, -0.1);
  ctx.moveTo(0, -2.15);
  ctx.lineTo(0, 0);
  ctx.moveTo(-0.94, -0.1);
  ctx.lineTo(-0.94, -0.34);
  ctx.moveTo(0.94, -0.1);
  ctx.lineTo(0.94, -0.34);
  ctx.stroke();
  ctx.fillStyle = "#f4ce79";
  ctx.beginPath();
  ctx.arc(1.08, -1.18, 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.arc(1.08, -1.18, 0.055, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#325b56";
  ctx.fillRect(-0.4, -3.7, 0.8, 0.65);
  ctx.strokeRect(-0.4, -3.7, 0.8, 0.65);
  ctx.beginPath();
  ctx.moveTo(0, -3.7);
  ctx.lineTo(0, -3.05);
  ctx.moveTo(-0.4, -3.38);
  ctx.lineTo(0.4, -3.38);
  ctx.stroke();
  ctx.fillStyle = "#f5df9e";
  ctx.fillRect(-1.13, -2.85, 2.26, 0.38);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.035;
  ctx.strokeRect(-1.13, -2.85, 2.26, 0.38);
  ctx.fillStyle = INK;
  ctx.font = "800 .23px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText(label, 0, -2.58);
  // Hay bales and a low fence belong to the yard, away from the road.
  ctx.fillStyle = "#d4ad53";
  for (const [x, y] of [
    [-3.3, -0.28],
    [-2.8, -0.28],
    [-3.05, -0.72],
  ]) {
    ctx.beginPath();
    ctx.roundRect(x - 0.25, y - 0.23, 0.5, 0.46, 0.07);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 0.12, y - 0.22);
    ctx.lineTo(x - 0.12, y + 0.22);
    ctx.moveTo(x + 0.12, y - 0.22);
    ctx.lineTo(x + 0.12, y + 0.22);
    ctx.stroke();
  }
  ctx.strokeStyle = "#bd925e";
  ctx.lineWidth = 0.08;
  ctx.beginPath();
  for (let x = 4.3; x < 6; x += 0.65) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, -0.8);
  }
  for (const y of [-0.25, -0.6]) {
    ctx.moveTo(4.2, y);
    ctx.lineTo(6, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawRoadWorkshop(ctx: CanvasRenderingContext2D, line = INK) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = 0.065;
  ctx.strokeStyle = line;
  ctx.fillStyle = "#493f32";
  ctx.globalAlpha = 0.19;
  ctx.beginPath();
  ctx.ellipse(-0.6, 0.1, 3.85, 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  const roofBackEave = { x: -4.37, y: -2.65 };
  const roofBackRidge = { x: -2.07, y: -3.98 };
  const roofFrontEave = { x: -2.27, y: -3.45 };
  const roofFrontRidge = { x: 0.03, y: -4.78 };
  const eaveY = (x: number) =>
    roofBackEave.y + ((x - roofBackEave.x) / (roofFrontEave.x - roofBackEave.x)) * (roofFrontEave.y - roofBackEave.y);

  ctx.fillStyle = "#a9a08c";
  ctx.beginPath();
  ctx.moveTo(-4.05, -0.18);
  // Extend under the roof edge to avoid transparent antialiased seams.
  ctx.lineTo(-4.05, eaveY(-4.05) - 0.04);
  ctx.lineTo(-1.95, eaveY(-1.95) - 0.04);
  ctx.lineTo(-1.95, -0.18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const sideShade = ctx.createLinearGradient(-4.05, 0, -1.95, 0);
  sideShade.addColorStop(0, "#a69a81");
  sideShade.addColorStop(1, "#c7b99b");
  ctx.fillStyle = sideShade;
  ctx.beginPath();
  ctx.moveTo(-4.02, -0.22);
  ctx.lineTo(-4.02, eaveY(-4.02) - 0.04);
  ctx.lineTo(-1.98, eaveY(-1.98) - 0.04);
  ctx.lineTo(-1.98, -0.22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#887f6e";
  ctx.lineWidth = 0.035;
  for (let i = 1; i < 9; i++) {
    const t = i / 9;
    const x = -4 + 2.02 * t;
    const top = eaveY(x);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, -0.26);
    ctx.stroke();
  }
  ctx.fillStyle = "#53645b";
  ctx.beginPath();
  ctx.moveTo(roofBackEave.x, roofBackEave.y);
  ctx.lineTo(roofBackRidge.x, roofBackRidge.y);
  ctx.lineTo(roofFrontRidge.x, roofFrontRidge.y);
  ctx.lineTo(roofFrontEave.x, roofFrontEave.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#849184";
  ctx.lineWidth = 0.045;
  for (let i = 1; i < 8; i++) {
    const t = i / 8;
    ctx.beginPath();
    ctx.moveTo(
      roofBackEave.x + (roofBackRidge.x - roofBackEave.x) * t,
      roofBackEave.y + (roofBackRidge.y - roofBackEave.y) * t,
    );
    ctx.lineTo(
      roofFrontEave.x + (roofFrontRidge.x - roofFrontEave.x) * t,
      roofFrontEave.y + (roofFrontRidge.y - roofFrontEave.y) * t,
    );
    ctx.stroke();
  }
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.065;

  const frontShade = ctx.createLinearGradient(-1.95, -3.5, 2.1, 0);
  frontShade.addColorStop(0, "#eee3cb");
  frontShade.addColorStop(1, "#d4c5a7");
  ctx.fillStyle = frontShade;
  ctx.fillRect(-1.98, -3.48, 4.08, 3.3);
  ctx.strokeRect(-1.98, -3.48, 4.08, 3.3);
  ctx.fillStyle = "#d9ccb2";
  ctx.beginPath();
  ctx.moveTo(-1.98, -3.48);
  ctx.lineTo(0.02, -4.56);
  ctx.lineTo(2.1, -3.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#b4a78e";
  ctx.lineWidth = 0.035;
  for (let i = 1; i < 10; i++) {
    const x = -1.8 + i * 0.36;
    const top = x < 0.02 ? -3.48 - ((x + 1.98) / 2) * 1.08 : -4.56 + ((x - 0.02) / 2.08) * 1.08;
    ctx.beginPath();
    ctx.moveTo(x, top + 0.04);
    ctx.lineTo(x, -3.51);
    ctx.stroke();
  }
  ctx.strokeStyle = line;

  ctx.fillStyle = "#6e4639";
  ctx.fillRect(-1.98, -0.5, 4.08, 0.32);
  ctx.strokeRect(-1.98, -0.5, 4.08, 0.32);
  ctx.fillStyle = "#e9dfc8";
  ctx.beginPath();
  ctx.moveTo(-4.02, -0.52);
  ctx.lineTo(-1.98, -0.52);
  ctx.lineTo(-1.98, -0.18);
  ctx.lineTo(-4.02, -0.18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#364840";
  ctx.beginPath();
  ctx.moveTo(roofFrontEave.x, roofFrontEave.y);
  ctx.lineTo(roofFrontRidge.x, roofFrontRidge.y);
  ctx.lineTo(2.34, -3.45);
  ctx.lineTo(2.1, -3.48);
  ctx.lineTo(0.02, -4.56);
  ctx.lineTo(-1.98, -3.48);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#9e5e47";
  ctx.lineWidth = 0.09;
  ctx.beginPath();
  ctx.moveTo(-2.25, -3.47);
  ctx.lineTo(2.32, -3.47);
  ctx.stroke();

  ctx.strokeStyle = line;
  ctx.lineWidth = 0.07;
  ctx.fillStyle = "#455d53";
  ctx.fillRect(-1.66, -2.92, 2.53, 2.74);
  ctx.strokeRect(-1.66, -2.92, 2.53, 2.74);
  const shutter = ctx.createLinearGradient(-1.55, -2.8, 0.78, -0.2);
  shutter.addColorStop(0, "#bdc4b5");
  shutter.addColorStop(1, "#87958a");
  ctx.fillStyle = shutter;
  ctx.fillRect(-1.53, -2.79, 2.27, 2.53);
  ctx.strokeRect(-1.53, -2.79, 2.27, 2.53);
  ctx.strokeStyle = "#68796e";
  ctx.lineWidth = 0.045;
  for (let y = -2.47; y < -0.42; y += 0.36) {
    ctx.beginPath();
    ctx.moveTo(-1.5, y);
    ctx.lineTo(0.71, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#d6d3bf";
  for (const x of [-1.34, -0.76, -0.18, 0.4]) {
    ctx.fillRect(x, -2.72, 0.4, 0.08);
  }

  ctx.fillStyle = "#40574e";
  ctx.fillRect(1.05, -2.34, 0.73, 2.16);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.065;
  ctx.strokeRect(1.05, -2.34, 0.73, 2.16);
  ctx.fillStyle = "#b5d0bd";
  ctx.fillRect(1.18, -2.16, 0.46, 0.47);
  ctx.strokeRect(1.18, -2.16, 0.46, 0.47);
  ctx.fillStyle = "#6f8e83";
  ctx.fillRect(1.39, -2.13, 0.22, 0.41);
  ctx.strokeStyle = "#e3e5d1";
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.moveTo(1.28, -2.11);
  ctx.lineTo(1.37, -2.11);
  ctx.moveTo(1.18, -1.91);
  ctx.lineTo(1.64, -1.91);
  ctx.stroke();
  ctx.fillStyle = "#d8b15f";
  ctx.beginPath();
  ctx.arc(1.64, -1.1, 0.055, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#455c50";
  ctx.beginPath();
  ctx.moveTo(-1.85, -3.08);
  ctx.lineTo(0.98, -3.08);
  ctx.lineTo(0.81, -2.88);
  ctx.lineTo(-1.73, -2.88);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#e8d6ad";
  ctx.fillRect(-1.53, -3.36, 2.13, 0.27);
  ctx.strokeRect(-1.53, -3.36, 2.13, 0.27);
  ctx.fillStyle = "#31453d";
  ctx.font = "800 .2px " + FONT;
  ctx.textAlign = "center";
  ctx.fillText("RIVET  •  SERVICE", -0.46, -3.18);

  ctx.fillStyle = "#f2cb72";
  ctx.beginPath();
  ctx.arc(1.88, -3.1, 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#52645a";
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.moveTo(1.88, -3.01);
  ctx.lineTo(1.88, -2.82);
  ctx.lineTo(2.04, -2.76);
  ctx.stroke();

  ctx.fillStyle = "#51665a";
  ctx.beginPath();
  ctx.moveTo(-2.06, -4.13);
  ctx.lineTo(-1.71, -4.37);
  ctx.lineTo(-1.71, -4.02);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#a6a891";
  ctx.fillRect(-1.97, -4.1, 0.18, 0.19);
  ctx.strokeRect(-1.97, -4.1, 0.18, 0.19);

  ctx.fillStyle = "#9c6046";
  ctx.fillRect(-3.72, -0.76, 0.38, 0.58);
  ctx.strokeStyle = line;
  ctx.lineWidth = 0.05;
  ctx.strokeRect(-3.72, -0.76, 0.38, 0.58);
  ctx.fillStyle = "#c17b57";
  ctx.beginPath();
  ctx.ellipse(-3.53, -0.77, 0.19, 0.06, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#444a43";
  for (const y of [-0.38, -0.83]) {
    ctx.beginPath();
    ctx.ellipse(2.42, y, 0.3, 0.23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#9ca898";
    ctx.beginPath();
    ctx.ellipse(2.42, y, 0.13, 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#444a43";
  }

  ctx.fillStyle = "#b3a68e";
  ctx.beginPath();
  ctx.moveTo(-4.18, -0.16);
  ctx.lineTo(2.8, -0.16);
  ctx.lineTo(3.2, 0.12);
  ctx.lineTo(-3.85, 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#766b5b";
  ctx.lineWidth = 0.045;
  ctx.beginPath();
  ctx.moveTo(-3.65, -0.03);
  ctx.lineTo(2.84, -0.03);
  ctx.moveTo(-3.1, -0.12);
  ctx.lineTo(-2.8, -0.04);
  ctx.moveTo(2.1, -0.13);
  ctx.lineTo(2.36, -0.06);
  ctx.stroke();
  ctx.restore();
}
