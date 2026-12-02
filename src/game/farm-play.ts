import { farmYard } from "./farm-yard";
import { drawRoadWorkshop } from "./farm-buildings";
import { FarmMission } from "../engine/farm-mission";
import { CROPS, type CropId } from "../engine/farm-cycle";
import type { HayJob } from "../engine/hay";
import { combineArt, headerArt } from "./combine-art";
import { farmApproachGround } from "../engine/farm-approach";
import { combineGroundPose } from "../engine/combine-ground";
import {
  fieldDepth as landscapeFieldDepth,
  farmParcelShape,
  farmGrassPattern,
  farmFieldProjection,
} from "./farm-field-scene";
import { farmFieldCamera, farmRevealCamera, farmCenterCamera } from "./farm-camera";
import { FARM_PALETTE as P } from "./farm-palette";
import { FarmWorldView } from "./farm-world-view";
import { farmToolArt, rearHitch, tractorScene, implementPlacement, setFrontLoaderPose } from "./tractor-art";
import "./farm-play-layout.css";

const PPM = 32,
  ART = 0.014;
export function playFarmMission(
  root: HTMLElement,
  back: () => void,
  colour = "#e76645",
  onComplete?: (bonus: number) => boolean,
  _wasCompleted = false,
  contractIndex = 0,
  crop: CropId = "wheat",
  hayJob?: HayJob | "harvest",
  practice = false,
  tractorModel?: "t18" | "t40",
  toolSize?: "t18" | "t40",
) {
  const sim = new FarmMission(contractIndex, false, true, true, hayJob, tractorModel, toolSize);
  const cropInfo = CROPS.find((item) => item.id === crop)!;
  let shownField = sim.fieldEntered;
  const plot = sim.plot,
    contract = sim.contract;
  const orchardDisc = contractIndex === 1;
  const toolModel = hayJob ? "t18" : (toolSize ?? contract.model);
  const ploughOffsets = toolModel === "t18" ? [-167, -87] : [-268, -199, -130, -61];
  const workingElements =
    contract.tool === "plough"
      ? ploughOffsets.length
      : contract.tool === "disc"
        ? toolModel === "t18"
          ? 4
          : 6
        : toolModel === "t18"
          ? 3
          : 5;
  const mount = implementPlacement(contract.model, contract.tool, false, toolModel),
    liftedMount = implementPlacement(contract.model, contract.tool, true, toolModel);
  const toolName =
    hayJob === "harvest"
      ? "hederul"
      : contract.tool === "plough"
        ? "plugul"
        : contract.tool === "disc"
          ? "discul"
          : contract.tool === "mower"
            ? "cositoarea"
            : contract.tool === "rake"
              ? "grebla"
              : contract.tool === "baler"
                ? "balotiera"
                : "semănătoarea";
  const abort = new AbortController();
  let completionAttempted = false,
    completionSaved = false;
  const keys = new Set<string>(),
    fingers = new Map<number, number>();
  let stopped = false,
    paused = false,
    frame = 0,
    last = performance.now(),
    camera = 0,
    ploughY = 291,
    wheelTravel = 0;
  root.innerHTML = `<section class="farm-play"><header><button class="farm-play-back" type="button">← Comenzi</button><div><small>FERMA MAREI · CONTRACT 01</small><h2>Prima brazdă</h2></div><button class="farm-play-pause" type="button" aria-pressed="false">Pauză</button></header>
    <div class="farm-route-strip"><span>Cuplare</span><span>Poartă</span><span>Drum</span><span>Arat</span><span>Ridicare</span><span>Oprire</span></div>
    <div class="farm-task"><div><b role="status"></b><span></span></div><div class="farm-task-progress"><strong>0%</strong><progress max="1" value="0" aria-label="Parcelă arată"></progress></div></div>
    <div class="farm-play-scene"><svg role="img" aria-label="Curtea fermei, tractorul și parcela de arat"><defs><pattern id="soil-furrows" width="48" height="36" patternUnits="userSpaceOnUse"><rect width="48" height="36" fill="#96643f"/><path d="M-12 10q12-9 24 0t24 0t24 0M-12 29q12-9 24 0t24 0t24 0" fill="none" stroke="#68462f" stroke-width="3"/><path d="M-12 7q12-8 24 0t24 0t24 0M-12 26q12-8 24 0t24 0t24 0" fill="none" stroke="#bc8851" stroke-width="2"/><path d="M5 18l4-2m24 3 5 1" stroke="#765031" stroke-width="3" stroke-linecap="round"/></pattern></defs>
      <rect width="100%" height="100%" fill="#d9eddf"/><circle cx="82%" cy="48" r="25" fill="#ffe19a"/><path class="farm-far-hills" fill="#abc78d"/><path class="farm-near-hills" fill="#81aa73"/>
      <g class="farm-clouds" fill="#f3f4d8"><path d="M70 63q-10-17 8-21 8-22 27-8 21-8 24 10 23 4 16 19Z"/><path d="M350 42q-5-15 11-15 12-19 28-4 20-4 23 19Z"/></g><g class="farm-world"><g class="farm-world-scenery"></g><g class="farm-parked-plough"></g><g class="farm-player"><g class="farm-player-art"></g></g><g class="farm-soil-face"></g><g class="farm-earth-particles"></g><g class="farm-missed-marker" style="display:none"><path d="M0 0v-42" stroke="#775a32" stroke-width="4"/><path d="M0-42h31v20H0Z" fill="#ffd447" stroke="#244839" stroke-width="3"/><text x="15" y="-28" text-anchor="middle" fill="#244839" font-size="12" font-weight="900">!</text></g></g>
    </svg><div class="farm-interaction" hidden aria-live="polite"><kbd></kbd><span></span></div><div class="farm-play-overlay" hidden><div><small>LA FERMĂ, FIECARE BRAZDĂ CONTEAZĂ</small><h3>Prima parcelă, gata!</h3><p>Ai cuplat plugul, ai arat terenul și ai parcat cu plugul ridicat. Pământul e pregătit pentru discuit.</p><p class="farm-result-payment"></p><button class="farm-play-again" type="button">Mai ară o dată</button><button class="farm-play-done" type="button">Înapoi la comenzi</button></div></div></div>
    <footer><div class="farm-drive-buttons"><button data-farm-drive="-1" type="button" aria-label="Mergi înapoi">◀<small>Înapoi</small></button><button data-farm-drive="1" type="button" aria-label="Mergi înainte">▶<small>Înainte</small></button></div><button class="farm-play-action" type="button">Cuplare · E</button><button class="farm-work-gear" type="button" aria-pressed="false">Treaptă lentă · L</button><div class="farm-drive-info"><b>0 km/h</b><small>← → / A D · Space: frână · E: utilaj · L: treaptă</small></div></footer></section>`;
  const host = root.querySelector<HTMLElement>(".farm-play")!;
  host.querySelector<HTMLButtonElement>(".farm-play-done")!.textContent = "Continuă misiunea";
  host.querySelector<HTMLButtonElement>(".farm-play-again")!.hidden = true;
  host.classList.add("farm-field-activity");
  host.dataset.view = "approach";
  const mapToggle = document.createElement("button");
  mapToggle.type = "button";
  mapToggle.className = "farm-map-toggle";
  mapToggle.textContent = "Parcela";
  mapToggle.setAttribute("aria-expanded", "false");
  mapToggle.onclick = () => {
    const open = host.dataset.mapOpen !== "true";
    host.dataset.mapOpen = String(open);
    mapToggle.setAttribute("aria-expanded", String(open));
  };
  host.querySelector(".farm-play-pause")!.before(mapToggle);
  host.querySelector(".farm-route-strip")!.remove();
  const fieldMap = document.createElement("div");
  fieldMap.className = "farm-field-map";
  fieldMap.setAttribute("aria-label", "Brazdele parcelei. Alege o brazdă la capătul câmpului.");
  host.querySelector(".farm-task")!.after(fieldMap);
  const turn = document.createElement("button");
  turn.type = "button";
  turn.className = "farm-turn";
  turn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V9a5 5 0 0 1 10 0v8m-4-4 4 4 4-4" fill="none"/></svg><span>Întoarce</span>';
  turn.title = "Întoarce pe următoarea brazdă · T";
  turn.setAttribute("aria-label", "Întoarce pe următoarea brazdă · T");
  host.querySelector(".farm-work-gear")!.before(turn);
  const turnNext = () => {
    if (paused) return;
    const next = sim.strips.findIndex((row, i) => i > sim.strip && row.includes(false));
    const first = sim.strips.findIndex((row) => row.includes(false));
    sim.turnToStrip(sim.atHeadland ? (next < 0 ? first : next) : sim.strip);
  };
  turn.onclick = turnNext;
  const stripButtons = sim.strips.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.onclick = () => {
      if (!paused) sim.turnToStrip(i);
    };
    fieldMap.append(b);
    return b;
  });
  stripButtons.forEach((button, i) => (button.style.order = String(sim.strips.length - i)));
  const stripViews = stripButtons.map((b) => {
    b.innerHTML = `<b></b><svg viewBox="0 0 ${plot.cells} 8" preserveAspectRatio="none">${Array.from({ length: plot.cells }, (_, n) => `<rect x="${n}" width="1.05" height="8"/>`).join("")}<path d="M0 0v8" stroke="#ffed7a" stroke-width="2"/></svg><small></small>`;
    return {
      label: b.querySelector("b")!,
      percent: b.querySelector("small")!,
      cells: [...b.querySelectorAll("rect")],
      marker: b.querySelector("path")!,
    };
  });
  host
    .querySelectorAll<HTMLElement>(".farm-drive-buttons small")
    .forEach((el, i) => (el.textContent = i ? "Dreapta" : "Stânga"));
  host.dataset.weather = contractIndex === 4 ? "rain" : "clear";
  const weather = document.createElement("div");
  weather.className = "farm-weather";
  weather.setAttribute("aria-hidden", "true");
  host.querySelector(".farm-play-scene")!.append(weather);
  host.querySelector("header small")!.textContent = `FERMA MAREI · CONTRACT ${contractIndex + 1}/6`;
  host.querySelector("header h2")!.textContent = contract.title;
  const scene = root.querySelector<HTMLElement>(".farm-play-scene")!;
  const nextStep = document.createElement("div");
  nextStep.className = "farm-next-step";
  nextStep.setAttribute("role", "status");
  scene.append(nextStep);
  const baleMeter = document.createElement("div");
  baleMeter.className = "farm-bale-meter";
  baleMeter.hidden = true;
  baleMeter.innerHTML =
    '<div><span>Balot</span><strong>0%</strong></div><progress max="1" value="0" aria-label="Umplerea balotului"></progress>';
  scene.append(baleMeter);
  const canvas = document.createElement("canvas");
  canvas.className = "farm-native-world";
  canvas.setAttribute("aria-hidden", "true");
  scene.prepend(canvas);
  const nativeView = new FarmWorldView(canvas, contractIndex);
  const workshopCanvas = document.createElement("canvas");
  workshopCanvas.width = 240;
  workshopCanvas.height = 180;
  const workshopContext = workshopCanvas.getContext("2d")!;
  workshopContext.translate(120, 170);
  workshopContext.scale(27.2, 27.2);
  drawRoadWorkshop(workshopContext);
  const workshopImage = workshopCanvas.toDataURL();
  weather.hidden = true;
  const svg = scene.querySelector("svg")!;
  const world = svg.querySelector<SVGGElement>(".farm-world")!;
  const panorama = document.createElementNS("http://www.w3.org/2000/svg", "g");
  panorama.setAttribute("class", "farm-panorama");
  svg.insertBefore(panorama, world);
  svg
    .querySelectorAll(":scope > rect, :scope > circle, .farm-far-hills, .farm-near-hills, .farm-clouds")
    .forEach((el) => el.remove());
  const rig = svg.querySelector<SVGGElement>(".farm-player")!;
  const art = svg.querySelector<SVGGElement>(".farm-player-art")!;
  const source = document.createElement("template");
  source.innerHTML = tractorScene(null, colour, true, false, contract.model);
  art.innerHTML = `<g class="farm-live-hitch"></g><g class="farm-live-plough">${hayJob === "harvest" ? headerArt(crop === "sunflower" ? "wheat" : crop) : farmToolArt(contract.tool, toolModel)}</g>${hayJob === "harvest" ? '<g class="farm-live-combine"></g>' : source.content.querySelector(".farm-tractor-vector")!.outerHTML}`;
  const livePlough = art.querySelector<SVGGElement>(".farm-live-plough")!;
  if (hayJob) {
    livePlough.classList.add("farm-mounted-tool");
    livePlough.dataset.tool = hayJob;
  }
  const liveHitch = art.querySelector<SVGGElement>(".farm-live-hitch")!;
  const parked = svg.querySelector<SVGGElement>(".farm-parked-plough")!;
  parked.innerHTML =
    hayJob === "harvest"
      ? `<g stroke="#263f35" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${headerArt(crop === "sunflower" ? "wheat" : crop)}<path d="M54-35v-31" fill="none" stroke="#263f35" stroke-width="2"/><rect x="30" y="-86" width="100" height="20" rx="5" fill="#fff2c8" stroke="#263f35" stroke-width="2"/><text x="80" y="-72" text-anchor="middle" fill="#263f35" stroke="none" font-size="8" font-weight="900">HEDER · ${cropInfo.name.toUpperCase()}</text></g>`
      : `<g>${farmToolArt(contract.tool, toolModel)}</g>`;
  const progress = root.querySelector<HTMLProgressElement>("progress")!;
  const action = root.querySelector<HTMLButtonElement>(".farm-play-action")!;
  const task = root.querySelector(".farm-task b")!;
  const advice = root.querySelector(".farm-task span")!;
  const overlay = root.querySelector<HTMLElement>(".farm-play-overlay")!;
  host.append(overlay);
  const challenge = document.createElement("div");
  challenge.className = "farm-challenge-status";
  challenge.setAttribute("role", "status");
  host.querySelector(".farm-task")!.after(challenge);
  const eventLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  world.append(eventLayer);
  const stopZone = document.createElementNS("http://www.w3.org/2000/svg", "g");
  stopZone.setAttribute("class", "farm-stop-zone");
  world.insertBefore(stopZone, rig);
  const cropLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  cropLayer.setAttribute("class", "farm-harvest-crop");
  world.insertBefore(cropLayer, rig);
  const cropPlants: { lane: number; cell: number; x: number; el: SVGGElement }[] = [];
  const strawLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  strawLayer.setAttribute("class", "farm-harvest-straw");
  world.insertBefore(strawLayer, rig);
  const strawPieces: { lane: number; cell: number; x: number; el: SVGGElement }[] = [];
  const harvestHud = hayJob === "harvest" ? document.createElement("div") : null;
  if (harvestHud) {
    harvestHud.className = "farm-harvest-hud";
    harvestHud.setAttribute("role", "status");
    harvestHud.innerHTML =
      '<span>BUNCĂR <b>0%</b></span><progress max="1" value="0" aria-label="Buncărul combinei"></progress>';
    scene.append(harvestHud);
  }
  const defs = svg.querySelector("defs")!;
  defs.insertAdjacentHTML(
    "beforeend",
    '<clipPath id="farm-plough-burial" clipPathUnits="userSpaceOnUse"><rect x="-1000" y="-1000" width="2000" height="1100"/></clipPath>',
  );
  if (contract.tool === "plough" && toolModel === "t40") {
    defs.insertAdjacentHTML(
      "beforeend",
      '<clipPath id="farm-reversible-ground" clipPathUnits="userSpaceOnUse"><rect x="-1000" y="-1000" width="2000" height="1404"/></clipPath>',
    );
    livePlough.setAttribute("clip-path", "url(#farm-reversible-ground)");
  }
  if (contract.tool === "disc" && toolModel === "t40") {
    defs.insertAdjacentHTML(
      "beforeend",
      '<clipPath id="farm-wide-disc-ground" clipPathUnits="userSpaceOnUse"><rect x="-1000" y="-1000" width="2000" height="1404"/></clipPath>',
    );
    livePlough.setAttribute("clip-path", "url(#farm-wide-disc-ground)");
  }
  if (contract.tool === "seeder" && toolModel === "t40") {
    defs.insertAdjacentHTML(
      "beforeend",
      '<clipPath id="farm-wide-seeder-ground" clipPathUnits="userSpaceOnUse"><rect x="-1000" y="-1000" width="2000" height="1404"/></clipPath>',
    );
    livePlough.setAttribute("clip-path", "url(#farm-wide-seeder-ground)");
  }
  if (orchardDisc) {
    defs.insertAdjacentHTML(
      "beforeend",
      '<clipPath id="farm-disc-burial" clipPathUnits="userSpaceOnUse"><rect x="-1000" y="-1000" width="2000" height="1100"/></clipPath>',
    );
    livePlough.setAttribute("clip-path", "url(#farm-disc-burial)");
  }
  const burial = defs.querySelector("#farm-plough-burial rect")!;
  if (toolModel === "t18")
    livePlough
      .querySelectorAll(".farm-plough-body")
      .forEach((body) => body.setAttribute("clip-path", "url(#farm-plough-burial)"));
  const furrows = defs.querySelector("#soil-furrows")!;
  furrows.setAttribute("width", "84");
  furrows.setAttribute("height", "30");
  furrows.innerHTML = `<rect width="84" height="30" fill="#91613c"/><path d="M0 13l9-7 11 2 9-5 12 7 11-4 12 3 10-5 10 7v12l-13-2-12 4-13-4-12 3-10-5-13 4L0 20Z" fill="#6f4c32"/><path d="M0 12l9-6 11 2 9-5 12 7 11-4 12 3 10-5 10 7" stroke="#c08b53" stroke-width="3" fill="none"/><path d="M5 27l8-2 8 2m25-12 7-2 8 2m11 11 8-2" stroke="#ac7949" stroke-width="2" fill="none"/><path d="M31 17l4-3 4 4-5 2Z" fill="#a77d50"/>`;
  defs.insertAdjacentHTML(
    "beforeend",
    `<pattern id="soil-stubble" width="61" height="31" patternUnits="userSpaceOnUse"><rect width="61" height="31" fill="${P.grain}"/><path d="M8 11v-6m0 5-3-3m3 4 3-4m27 18v-7m0 4-3-3m3 6 3-5m14-8v-4" stroke="#9d834f" stroke-width="1.5" fill="none"/><path d="M16 24h5m27-18h4" stroke="#b29562" stroke-width="2"/></pattern>`,
  );
  defs.insertAdjacentHTML(
    "beforeend",
    farmGrassPattern() + '<clipPath id="farm-work-contour" clipPathUnits="userSpaceOnUse"><path/></clipPath>',
  );
  if (hayJob)
    defs.insertAdjacentHTML(
      "beforeend",
      `<pattern id="hay-cut" width="34" height="18" patternUnits="userSpaceOnUse"><rect width="34" height="18" fill="#8bb56c"/><path d="M3 6l9-3m-6 5 8-2m6 9 10-3" stroke="#e4d491" stroke-width="2"/></pattern><pattern id="hay-raked" width="34" height="18" patternUnits="userSpaceOnUse"><rect width="34" height="18" fill="#8bb56c"/><path d="M-2 10q8-8 17 0t18 0" fill="none" stroke="#d8c16e" stroke-width="5"/></pattern><pattern id="hay-baled" width="34" height="18" patternUnits="userSpaceOnUse"><rect width="34" height="18" fill="#8bb56c"/><path d="M4 12h7m12-6h7" stroke="#c7c788" stroke-width="2"/></pattern>`,
    );
  if (hayJob === "harvest")
    defs.insertAdjacentHTML(
      "beforeend",
      `<pattern id="harvest-standing" width="28" height="22" patternUnits="userSpaceOnUse"><rect width="28" height="22" fill="${crop !== "corn" ? "#c5aa58" : "#8ab36a"}"/><path d="M7 20V6m0 5-4-4m4 2 4-4M21 21V8m0 5-4-4m4 2 4-4" fill="none" stroke="${crop !== "corn" ? "#e3c35f" : "#5c8845"}" stroke-width="2"/>${crop === "corn" ? '<ellipse cx="9" cy="12" rx="2" ry="4" fill="#e6c54e"/>' : ""}</pattern>`,
    );
  defs.insertAdjacentHTML(
    "beforeend",
    `<pattern id="soil-disc" width="24" height="18" patternUnits="userSpaceOnUse"><rect width="24" height="18" fill="${P.soil}"/><path d="M2 5h6m5 8h7" stroke="${P.soilDark}" stroke-width="2"/><circle cx="18" cy="3" r="1.5" fill="#d2ac73"/></pattern><pattern id="soil-seeded" width="32" height="18" patternUnits="userSpaceOnUse"><rect width="32" height="18" fill="${P.soil}"/><path d="M0 5h32M0 14h32" stroke="${P.soilDark}" stroke-width="2"/><path d="M5 5h2m12 9h2" stroke="${P.woodLight}" stroke-width="3"/></pattern>`,
  );
  if (!hayJob && (contract.tool === "disc" || contract.tool === "seeder")) {
    const rows = Array.from({ length: workingElements }, (_, i) => {
      const y = ((i + 0.5) * 54) / workingElements;
      if (contract.tool === "seeder")
        return `<path d="M0 ${y}h48" stroke="#503422" stroke-width="4"/><path d="M0 ${y - 1.6}h48" stroke="#d8af75" stroke-width="1.7"/><path d="M5 ${y}h3m12 0h3m12 0h3m12 0h1" stroke="#f0d195" stroke-width="2" stroke-linecap="round"/>`;
      return `<path d="M0 ${y}h48" stroke="${P.soilDark}" stroke-width="2.5"/>`;
    }).join("");
    defs.insertAdjacentHTML(
      "beforeend",
      `<pattern id="soil-implement-rows" width="48" height="54" patternUnits="userSpaceOnUse"><rect width="48" height="54" fill="${contract.tool === "seeder" ? "#795235" : P.soil}"/>${rows}</pattern>`,
    );
  }
  if (crop !== "wheat")
    defs.querySelector("#soil-seeded")!.innerHTML =
      `<rect width="32" height="18" fill="${P.soil}"/><path d="M0 5h32M0 14h32" stroke="${P.soilDark}" stroke-width="2"/><circle cx="8" cy="5" r="2" fill="${cropInfo.color}"/><circle cx="24" cy="14" r="2" fill="${cropInfo.color}"/>`;
  defs.querySelectorAll("pattern").forEach((pattern) => pattern.setAttribute("stroke", "none"));
  furrows.setAttribute("width", "132");
  furrows.setAttribute("height", "34");
  furrows.innerHTML = `<rect width="132" height="34" fill="${P.soil}"/><path d="M0 15l13-3 9-6 17 2 9 6 21-3 11-6 18 4 14-1 20 7v15l-22-4-19 4-21-4-15 4-23-4-18 4L0 27Z" fill="${P.soilDark}"/><path d="M0 14l13-3 9-6 17 2 9 6 21-3 11-6 18 4 14-1 20 7" stroke="${P.soilLight}" stroke-width="2.5" fill="none"/><path d="M8 31l16-3 11 2m26-9 12-3 16 3m16 10 14-2" stroke="${P.soilLight}" stroke-width="2" fill="none"/>`;
  let width = 0,
    height = 0,
    ground = 0,
    fieldTop = 0,
    laneHeight = 0,
    visualStrip = 0,
    artScale = ART * PPM,
    baseArtScale = ART * PPM;
  let viewZoom = 1,
    fieldWorldWidth = 0;
  defs.insertAdjacentHTML(
    "beforeend",
    `<pattern id="soil-plough-cut" width="38" height="12" patternUnits="userSpaceOnUse"><rect width="38" height="12" fill="${P.soilDark}"/><path d="M-4 4l8-3 8 2 8-2 10 3 12-2v8H-4Z" fill="${P.soil}"/><path d="M-4 4l8-3 8 2 8-2 10 3 12-2" stroke="${P.soilLight}" stroke-width="1.6" fill="none"/></pattern>`,
  );
  const cells: SVGRectElement[][] = [];
  const hayBales: { lane: number; block: number; el: SVGGElement; born: number; x: number; y: number }[] = [];
  const ploughBands: { group: SVGGElement; lane: number; blade: number; cells: SVGRectElement[] }[] = [];
  const laneGroups: SVGGElement[] = [];
  const face = svg.querySelector<SVGGElement>(".farm-soil-face")!;
  world.insertBefore(face, parked);
  const baleLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
  baleLayer.setAttribute("class", "farm-bale-layer");
  world.append(baleLayer);
  const activeLane = document.createElementNS("http://www.w3.org/2000/svg", "rect");
  activeLane.setAttribute("class", "farm-active-lane");
  // Every job uses the same parcel outline; row count only divides its depth.
  const fieldDepth = landscapeFieldDepth;
  const cellW = ((plot.end - plot.start) * PPM) / plot.cells;
  const resize = () => {
    nativeView.resize();
    width = scene.clientWidth;
    const playHeight = Math.max(1, scene.clientHeight);
    height = playHeight;
    viewZoom = 1;
    svg.setAttribute("viewBox", `0 0 ${width} ${scene.clientHeight}`);
    if (!sim.fieldEntered) {
      viewZoom = scene.clientWidth < 720 ? 0.95 : Math.min(1.55, scene.clientWidth / 1000);
      width = scene.clientWidth / viewZoom;
      height = playHeight / viewZoom;
      svg.setAttribute("viewBox", `0 0 ${width} ${scene.clientHeight / viewZoom}`);
      ground = height * 0.84;
      fieldTop = ground;
      artScale = ART * PPM;
      panorama.replaceChildren();
      panorama.removeAttribute("transform");
      const previewDepth =
        contractIndex > 0 && contractIndex < 3
          ? Math.min(height * 0.05, 48 / viewZoom)
          : Math.min(height * 0.12, 110 / viewZoom);
      const contour = farmParcelShape(
        (sim.approachEntrance + 4) * PPM,
        (contractIndex < 3 ? 32 : 68) * PPM,
        ground - previewDepth,
        ground - 1,
      );
      const fill =
        hayJob === "harvest"
          ? sim.handedIn
            ? "url(#soil-stubble)"
            : "url(#harvest-standing)"
          : hayJob
            ? sim.handedIn
              ? hayJob === "mower"
                ? "url(#hay-cut)"
                : hayJob === "rake"
                  ? "url(#hay-raked)"
                  : "url(#hay-baled)"
              : hayJob === "mower"
                ? "url(#soil-meadow)"
                : hayJob === "rake"
                  ? "url(#hay-cut)"
                  : "url(#hay-raked)"
            : contract.tool === "plough"
              ? sim.handedIn
                ? "url(#soil-plough-cut)"
                : "url(#soil-meadow)"
              : sim.handedIn
                ? contract.tool === "disc"
                  ? "url(#soil-disc)"
                  : "url(#soil-seeded)"
                : contract.tool === "disc"
                  ? orchardDisc
                    ? "url(#soil-plough-cut)"
                    : "url(#soil-furrows)"
                  : "url(#soil-disc)";
      const arrivalCrop =
        hayJob === "harvest" && !sim.handedIn
          ? Array.from({ length: 2 }, (_, row) =>
              Array.from({ length: Math.ceil(((contractIndex < 3 ? 32 : 68) * PPM) / 16) }, (_, n) => {
                const x = (sim.approachEntrance + 4) * PPM + n * 16,
                  base = ground - 7 - row * previewDepth * 0.38;
                const stalk =
                  crop !== "corn"
                    ? `<path d="M0 0v-29m0 12-4-4m4 0 4-5m-4-1-4-4m4 0 4-4" stroke="#e5c060" stroke-width="2" fill="none"/>`
                    : crop === "corn"
                      ? `<path d="M0 0v-43m0 25-7-10m7 4 7-12" stroke="#567f3e" stroke-width="2" fill="none"/><ellipse cx="3" cy="-19" rx="3" ry="6" fill="#dfbb49"/>`
                      : `<path d="M0 0v-36m0 20-5-6m5 2 5-7" stroke="#567f3e" stroke-width="2"/><circle cy="-36" r="6" fill="#edc448"/><circle cy="-36" r="3" fill="#71502e"/>`;
                return `<g transform="translate(${x} ${base})">${stalk}</g>`;
              }).join(""),
            ).join("")
          : "";
      const arrivalBales =
        hayJob === "baler" && sim.handedIn
          ? Array.from({ length: 6 }, (_, i) => {
              const x = (sim.approachEntrance + 4) * PPM + (((i % 3) + 0.8) * (contractIndex < 3 ? 32 : 68) * PPM) / 3,
                y = ground - 8 - Math.floor(i / 3) * previewDepth * 0.45;
              return `<g transform="translate(${x} ${y})"><path d="M0-15h7q8 1 8 8t-8 7H0Z" fill="#b99b51" stroke="#725f38" stroke-width="1"/><circle cy="-7" r="8" fill="#dfc273" stroke="#725f38" stroke-width="1"/><path d="M-4-7q0-5 4-5t4 5-4 4q-3 0-3-3" fill="none" stroke="#9e8244" stroke-width="1"/></g>`;
            }).join("")
          : "";
      svg.querySelector(".farm-world-scenery")!.innerHTML =
        `${farmYard(ground, contract.tool)}${contractIndex >= 3 ? `<image href="${workshopImage}" x="${PPM - 120}" y="${ground - 225 - 170}" width="240" height="180"/>` : ""}<path class="farm-arrival-parcel-boundary" d="${contour}" fill="${fill}" stroke="${P.grassShade}" stroke-width="1"/>${arrivalBales}${arrivalCrop ? `<defs><clipPath id="farm-arrival-crop-clip"><path d="${contour}"/></clipPath></defs><g clip-path="url(#farm-arrival-crop-clip)">${arrivalCrop}</g>` : ""}`;
      face.replaceChildren();
      face.removeAttribute("clip-path");
      cells.length = 0;
      laneGroups.length = 0;
      baleLayer.replaceChildren();
      hayBales.length = 0;
      cropLayer.replaceChildren();
      cropPlants.length = 0;
      strawLayer.replaceChildren();
      strawPieces.length = 0;
      const headerMount = plot.parkedPlough + (550 + 58 * 2.5 - mount.x) * ART;
      parked.setAttribute(
        "transform",
        hayJob === "harvest"
          ? `translate(${headerMount * PPM} ${ground + farmApproachGround(headerMount, contractIndex) * PPM}) scale(${artScale * 2.5})`
          : `translate(${plot.parkedPlough * PPM} ${ground - mount.depth * artScale}) scale(${artScale})`,
      );
      art.setAttribute("transform", `scale(${artScale}) translate(-${mount.x} -404)`);
      return;
    }
    const framing = farmFieldCamera(width, plot.start, plot.end, PPM);
    // Keep every vehicle above the touch controls without changing the parcel between jobs.
    viewZoom = framing.zoom;
    width = framing.viewWidth;
    height = Math.max(1, playHeight - (scene.clientWidth <= 720 ? 90 : 0)) / viewZoom;
    fieldWorldWidth = framing.worldWidth;
    camera = framing.camera;
    artScale = Math.min(0.7, Math.max(0.38, Math.min(width * 0.00115, height * 0.0015)));
    baseArtScale = artScale;
    fieldTop = fieldDepth(height, sim.strips.length, sim.strips.length);
    laneHeight = 54;
    ground = fieldDepth(height, visualStrip + 0.32, sim.strips.length);
    svg.setAttribute("viewBox", `0 0 ${width} ${scene.clientHeight / viewZoom}`);
    panorama.replaceChildren();
    svg.querySelector(".farm-world-scenery")!.replaceChildren();
    parked.setAttribute(
      "transform",
      `translate(${plot.parkedPlough * PPM} ${ground - mount.depth * ART * PPM}) scale(${ART * PPM})`,
    );
    artScale = Math.min(0.7, Math.max(0.38, Math.min(width * 0.00115, height * 0.0015)));
    baseArtScale = artScale;
    art.setAttribute("transform", `scale(${artScale}) translate(-${mount.x} -404)`);
    const baseSoil =
      hayJob === "harvest"
        ? "url(#harvest-standing)"
        : hayJob
          ? hayJob === "mower"
            ? "url(#soil-meadow)"
            : hayJob === "rake"
              ? "url(#hay-cut)"
              : "url(#hay-raked)"
          : contract.tool === "disc"
            ? orchardDisc
              ? "url(#soil-plough-cut)"
              : "url(#soil-furrows)"
            : contract.tool === "seeder"
              ? "url(#soil-disc)"
              : "url(#soil-meadow)";
    face.replaceChildren();
    const contour = farmParcelShape(
      plot.start * PPM,
      (plot.end - plot.start) * PPM,
      fieldTop,
      fieldDepth(height, 0, sim.strips.length),
    );
    defs.querySelector("#farm-work-contour path")!.setAttribute("d", contour);
    face.setAttribute("clip-path", "url(#farm-work-contour)");
    const meadow = document.createElementNS("http://www.w3.org/2000/svg", "path");
    meadow.setAttribute("d", contour);
    meadow.setAttribute("fill", baseSoil);
    meadow.setAttribute("stroke", "none");
    face.append(meadow);
    cells.length = 0;
    laneGroups.length = 0;
    ploughBands.length = 0;
    hayBales.length = 0;
    baleLayer.replaceChildren();
    cropLayer.replaceChildren();
    cropPlants.length = 0;
    strawLayer.replaceChildren();
    strawPieces.length = 0;
    const ploughBandLayer = document.createElementNS("http://www.w3.org/2000/svg", "g");
    sim.strips.forEach((row, lane) => {
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      group.setAttribute("data-field-strip", String(lane));
      face.append(group);
      laneGroups.push(group);
      const y = 0;
      const base = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      base.setAttribute("x", String(plot.start * PPM));
      base.setAttribute("y", String(y));
      base.setAttribute("width", String((plot.end - plot.start) * PPM));
      base.setAttribute("height", String(laneHeight));
      base.setAttribute("fill", baseSoil);
      group.append(base);
      const rowCells: SVGRectElement[] = [];
      for (let i = 0; i < plot.cells; i++) {
        const cell = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        cell.setAttribute("x", String(plot.start * PPM + i * cellW - (i === 0 ? 80 : 0)));
        cell.setAttribute("y", String(y));
        cell.setAttribute("width", String(cellW + 0.5 + (i === 0 || i === plot.cells - 1 ? 80 : 0)));
        cell.setAttribute("height", String(laneHeight));
        cell.setAttribute(
          "fill",
          hayJob === "harvest"
            ? "url(#soil-stubble)"
            : hayJob
              ? hayJob === "mower"
                ? "url(#hay-cut)"
                : hayJob === "rake"
                  ? "url(#hay-raked)"
                  : "url(#hay-baled)"
              : contract.tool === "plough"
                ? "url(#soil-furrows)"
                : "url(#soil-implement-rows)",
        );
        cell.style.opacity = row[i] ? "1" : "0";
        group.append(cell);
        rowCells.push(cell);
        cell.setAttribute("stroke", "none");
      }
      cells.push(rowCells);
      if (hayJob === "harvest")
        for (let i = 0; i < row.length; i++) {
          const plant = document.createElementNS("http://www.w3.org/2000/svg", "g");
          const variation = (i * 7 + lane * 11) % 5,
            size = 36 + variation * 2;
          plant.innerHTML =
            crop === "corn"
              ? `<path d="M0 0v-${size + 21}m0 34-10-12m10 4 9-14m-9 26-8-7" fill="none" stroke="#56833f" stroke-width="3"/><ellipse cx="3" cy="-${size - 2}" rx="4" ry="8" fill="#e3c055" stroke="#678441" stroke-width="1"/>`
              : `<path d="M0 0v-${size}m0 17-5-5m5 2 5-6m-5-3-4-5m4 2 5-6" fill="none" stroke="#d9ad43" stroke-width="2.5"/><path d="M-2 -${size - 2}l4-6m-4 12 5-5m-6 12 5-4" stroke="#f4d77a" stroke-width="2"/>`;
          cropLayer.append(plant);
          cropPlants.push({ lane, cell: i, x: plot.start * PPM + (i + 0.5) * cellW, el: plant });
          const straw = document.createElementNS("http://www.w3.org/2000/svg", "g");
          straw.innerHTML =
            '<path d="M-6 0l12-2m-10 3 11-1m-9 3 8-1" fill="none" stroke="#dfc16d" stroke-width="2.2" stroke-linecap="round"/>';
          strawLayer.append(straw);
          strawPieces.push({ lane, cell: i, x: plot.start * PPM + (i + 0.5) * cellW, el: straw });
        }
      if (hayJob === "baler")
        for (let block = 0; block < 2; block++) {
          const bale = document.createElementNS("http://www.w3.org/2000/svg", "g");
          bale.style.display = "none";
          bale.innerHTML =
            '<ellipse cx="2" cy="1" rx="17" ry="4" fill="#47603c" opacity=".25"/><path d="M0-27h10q14 1 14 14T10 0H0Z" fill="#b99b51" stroke="#725f38" stroke-width="1.5"/><circle cy="-13" r="14" fill="#dfc273" stroke="#725f38" stroke-width="1.7"/><path d="M-8-13q0-9 8-9t8 9-8 8q-6 0-6-6t6-5" fill="none" stroke="#9e8244" stroke-width="1.7"/>';
          baleLayer.append(bale);
          hayBales.push({ lane, block, el: bale, born: -1, x: 0, y: 0 });
        }
      if (contract.tool === "plough") {
        rowCells.forEach((cell) => (cell.style.display = "none"));
        const offsets = ploughOffsets;
        offsets.forEach((_, blade) => {
          const band = document.createElementNS("http://www.w3.org/2000/svg", "g");
          ploughBandLayer.append(band);
          const bandCells = rowCells.map((cell) => {
            const copy = cell.cloneNode() as SVGRectElement;
            copy.style.display = "";
            copy.setAttribute("y", "-6");
            copy.setAttribute("height", "12");
            copy.setAttribute("fill", "url(#soil-plough-cut)");
            band.append(copy);
            return copy;
          });
          ploughBands.push({ group: band, lane, blade, cells: bandCells });
        });
      }
      const ridge = document.createElementNS("http://www.w3.org/2000/svg", "path");
      let d = `M${plot.start * PPM} ${y + laneHeight}`;
      for (let x = plot.start * PPM; x < plot.end * PPM; x += 28) d += `q7-4 14 0t14 0`;
      ridge.setAttribute("d", d);
      ridge.setAttribute("fill", "none");
      ridge.setAttribute("stroke", contract.tool === "plough" ? P.grassLight : P.soilDark);
      ridge.setAttribute("stroke-opacity", contract.tool === "plough" ? ".2" : ".5");
      ridge.setAttribute("stroke-width", "1");
      group.append(ridge);
    });
    face.append(ploughBandLayer);
    const boundary = document.createElementNS("http://www.w3.org/2000/svg", "path");
    boundary.setAttribute("class", "farm-parcel-boundary");
    boundary.setAttribute("d", contour);
    boundary.setAttribute("fill", "none");
    boundary.setAttribute("stroke", "#6f8c4e");
    boundary.setAttribute("stroke-opacity", ".3");
    boundary.setAttribute("stroke-width", "2");
    face.append(boundary);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(scene);
  resize();
  const clearInput = () => {
    keys.clear();
    fingers.clear();
  };
  const act = () => {
    if (paused) return;
    if (sim.baleReady) {
      sim.releaseBale();
      return;
    }
    if (sim.canBeginField || sim.canFinish || sim.canService || sim.canOpenGate) sim.action();
  };
  const couple = () => {
    if (!paused && (sim.canCouple || sim.canUncouple)) sim.action();
  };
  const lift = () => {
    if (!paused && !ploughTurning) sim.toggleLift();
  };
  const power = () => {
    if (!paused) sim.togglePower();
  };
  let loaderDown = false;
  let ploughTurning = false;
  const reversePlough = () => {
    if (paused || ploughTurning || !sim.turnPlough()) return;
    const rotor = livePlough.querySelector<SVGGElement>(".farm-plough-rotor");
    const reversed = sim.ploughFacing < 0;
    reverseButton.setAttribute("aria-pressed", String(reversed));
    if (!rotor) return;
    ploughTurning = true;
    const from = reversed ? 1 : -1,
      to = -from;
    rotor.style.transformBox = "fill-box";
    rotor.style.transformOrigin = "center";
    const animation = rotor.animate(
      [{ transform: `scaleY(${from})` }, { transform: "scaleY(0)" }, { transform: `scaleY(${to})` }],
      { duration: 700, easing: "ease-in-out" },
    );
    rotor.setAttribute("transform", reversed ? "translate(0 18) scale(1 -1)" : "scale(1 1)");
    animation.onfinish = animation.oncancel = () => {
      ploughTurning = false;
    };
  };
  const toggleLoader = () => {
    if (paused || contract.model !== "t40" || hayJob === "harvest") return;
    loaderDown = !loaderDown;
    sim.frontLoaderDown = loaderDown;
    setFrontLoaderPose(art, loaderDown);
    loaderButton.textContent = loaderDown ? "F · Ridică frontalul" : "F · Coboară frontalul";
    loaderButton.setAttribute("aria-pressed", String(loaderDown));
  };
  const controlBar = document.createElement("div");
  controlBar.className = "farm-implement-controls";
  controlBar.innerHTML =
    '<button type="button" data-control="couple">Q</button><button type="button" data-control="lift">V</button><button type="button" data-control="power">B</button><button type="button" data-control="reverse-plough">R · Întoarce plugul</button><button type="button" data-control="front-loader">F · Coboară frontalul</button>';
  host.querySelector("footer")!.before(controlBar);
  const coupleButton = controlBar.querySelector<HTMLButtonElement>("[data-control=couple]")!,
    liftButton = controlBar.querySelector<HTMLButtonElement>("[data-control=lift]")!,
    powerButton = controlBar.querySelector<HTMLButtonElement>("[data-control=power]")!;
  coupleButton.onclick = couple;
  liftButton.onclick = lift;
  powerButton.onclick = power;
  const loaderButton = controlBar.querySelector<HTMLButtonElement>('[data-control="front-loader"]')!;
  const reverseButton = controlBar.querySelector<HTMLButtonElement>('[data-control="reverse-plough"]')!;
  reverseButton.hidden = contract.tool !== "plough" || toolModel !== "t40";
  reverseButton.onclick = reversePlough;
  loaderButton.hidden = contract.model !== "t40" || hayJob === "harvest";
  loaderButton.onclick = toggleLoader;
  const gear = root.querySelector<HTMLButtonElement>(".farm-work-gear")!;
  const changeGear = () => {
    if (!paused && sim.fieldEntered) sim.workGear = !sim.workGear;
  };
  gear.onclick = changeGear;
  action.onclick = act;
  root.querySelector<HTMLButtonElement>(".farm-play-back")!.onclick = back;
  root.querySelector<HTMLButtonElement>(".farm-play-done")!.onclick = () => {
    if (!completionSaved && onComplete && !onComplete(sim.qualityBonus)) return;
    back();
  };
  root.querySelector<HTMLButtonElement>(".farm-play-again")!.onclick = () => {
    Object.assign(sim, new FarmMission(contractIndex, false, true, true, hayJob, tractorModel, toolSize));
    wheelTravel = 0;
    overlay.hidden = true;
    completionAttempted = false;
    completionSaved = false;
    clearInput();
  };
  const pauseButton = root.querySelector<HTMLButtonElement>(".farm-play-pause")!;
  const togglePause = () => {
    paused = !paused;
    clearInput();
    pauseButton.textContent = paused ? "Continuă" : "Pauză";
    pauseButton.setAttribute("aria-pressed", String(paused));
  };
  pauseButton.onclick = togglePause;
  root.querySelectorAll<HTMLButtonElement>("[data-farm-drive]").forEach((button) => {
    button.onpointerdown = (e) => {
      if (paused) return;
      button.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId, Number(button.dataset.farmDrive));
      e.preventDefault();
    };
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        (e) => {
          fingers.delete(e.pointerId);
        };
  });
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !host.isConnected ||
        (e.repeat && ["KeyE", "KeyQ", "KeyV", "KeyB", "KeyL", "KeyT", "KeyF", "KeyR", "Escape"].includes(e.code))
      )
        return;
      if (e.code === "KeyF") {
        e.preventDefault();
        toggleLoader();
        return;
      }
      if (e.code === "KeyR") {
        e.preventDefault();
        reversePlough();
        return;
      }
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "Space",
          "KeyA",
          "KeyD",
          "KeyE",
          "KeyQ",
          "KeyV",
          "KeyB",
          "KeyL",
          "KeyT",
          "Escape",
        ].includes(e.code)
      ) {
        e.preventDefault();
        if (e.code === "KeyE") act();
        else if (e.code === "KeyT") turnNext();
        else if (e.code === "KeyQ") couple();
        else if (e.code === "KeyV") lift();
        else if (e.code === "KeyB") power();
        else if (e.code === "KeyL") changeGear();
        else if (e.code === "Escape") togglePause();
        else keys.add(e.code);
      }
    },
    { signal: abort.signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal: abort.signal });
  window.addEventListener(
    "blur",
    () => {
      clearInput();
      paused = true;
      pauseButton.textContent = "Continuă";
      pauseButton.setAttribute("aria-pressed", "true");
    },
    { signal: abort.signal },
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        clearInput();
        paused = true;
        pauseButton.textContent = "Continuă";
        pauseButton.setAttribute("aria-pressed", "true");
      }
    },
    { signal: abort.signal },
  );
  const loop = (now: number) => {
    if (stopped || !host.isConnected) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const direction =
      (keys.has("ArrowRight") || keys.has("KeyD") || keys.has("ArrowUp") ? 1 : 0) -
      (keys.has("ArrowLeft") || keys.has("KeyA") || keys.has("ArrowDown") ? 1 : 0) +
      [...fingers.values()].reduce((a, b) => a + b, 0);
    const previousX = sim.x;
    if (!paused) sim.step(dt, direction, keys.has("Space"));
    const travelled = sim.x - previousX;
    if (shownField !== sim.fieldEntered) {
      shownField = sim.fieldEntered;
      host.dataset.view = shownField ? "field" : "approach";
      host.dataset.mapOpen = "false";
      clearInput();
      resize();
      if (!shownField) camera = Math.max(0, sim.x * PPM - width * 0.34);
      scene.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 400 });
    }
    visualStrip += (sim.strip - visualStrip) * Math.min(1, dt * 5);
    if (sim.fieldEntered) {
      ground = fieldDepth(height, visualStrip + 0.32, sim.strips.length);
      artScale = baseArtScale * (1 - (0.16 * visualStrip) / Math.max(1, sim.strips.length - 1));
      art.setAttribute("transform", `scale(${artScale}) translate(-${mount.x} -404)`);
    }
    const frontBoundary = fieldDepth(height, 0, sim.strips.length);
    const projection = sim.fieldEntered
      ? farmFieldProjection(plot.start * PPM, (plot.end - plot.start) * PPM, fieldTop, frontBoundary, ground)
      : { scale: 1, offset: 0 };
    const projectedX = (x: number) => x * PPM * projection.scale + projection.offset;
    let stopAt: number | undefined,
      stopLabel = "";
    if (sim.returning) {
      stopAt = sim.returnDockX;
      stopLabel = "TRACTOR";
    } else if (!sim.fieldEntered && !sim.attached) {
      stopAt = plot.parkedPlough;
      stopLabel = hayJob === "harvest" ? "COMBINA" : "TRACTOR";
    } else if (!sim.fieldEntered && sim.attached) {
      stopAt = sim.approachEntrance - 2;
      stopLabel = hayJob === "harvest" ? "COMBINA" : "TRACTOR";
    } else if (sim.fieldEntered && sim.pendingEvent) {
      stopAt = sim.pendingEvent.x;
      stopLabel = hayJob === "harvest" ? "HEDER" : "UTILAJ";
    }
    if (stopAt === undefined) stopZone.innerHTML = "";
    else {
      const px = projectedX(stopAt),
        py = ground + (sim.fieldEntered ? 0 : farmApproachGround(stopAt, contractIndex) * PPM) + 4;
      stopZone.innerHTML = `<defs><pattern id="farm-stop-gray" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#d0d5cd" fill-opacity=".7"/><rect width="5" height="12" fill="#78877e" fill-opacity=".7"/></pattern></defs><path d="M${px - 36} ${py - 5}h72l12 12h-96Z" fill="url(#farm-stop-gray)" stroke="#52675d" stroke-width="2"/><text x="${px}" y="${py + 19}" text-anchor="middle" font-size="10" font-weight="900" fill="#294c3c">${stopLabel}</text>`;
    }

    wheelTravel += (travelled * PPM * sim.facing * projection.scale) / artScale;
    laneGroups.forEach((group, lane) => {
      const y = fieldDepth(height, lane + 1, sim.strips.length),
        end = fieldDepth(height, lane, sim.strips.length);
      const p = farmFieldProjection(
        plot.start * PPM,
        (plot.end - plot.start) * PPM,
        fieldTop,
        frontBoundary,
        fieldDepth(height, lane + 0.32, sim.strips.length),
      );
      group.setAttribute("transform", `matrix(${p.scale} 0 0 ${(end - y) / laneHeight} ${p.offset} ${y})`);
    });
    activeLane.style.display = "none";
    host
      .querySelector<SVGElement>(".farm-scenic-windmill")
      ?.setAttribute("transform", `rotate(${sim.elapsed * 18} 0 -105)`);
    const rear = sim.x + sim.facing * 111 * ART,
      front = sim.x + sim.facing * 317 * ART;
    const combinePose =
      hayJob === "harvest" && !sim.fieldEntered ? combineGroundPose(sim.x, sim.facing, contractIndex) : null;
    const slope = combinePose
      ? Math.tan(combinePose.angle)
      : sim.fieldEntered
        ? 0
        : (farmApproachGround(front, contractIndex) - farmApproachGround(rear, contractIndex)) / (front - rear);
    const bladeOffset =
      hayJob === "harvest"
        ? -408.5
        : contract.tool === "plough"
          ? toolModel === "t18"
            ? 142
            : 210
          : contract.tool === "disc"
            ? toolModel === "t18"
              ? 171
              : 230
            : toolModel === "t18"
              ? 117
              : 175;
    const rigX =
      sim.x * PPM * projection.scale +
      projection.offset +
      (sim.fieldEntered ? sim.facing * (bladeOffset * artScale - plot.contactOffset * PPM * projection.scale) : 0);
    const rearExtent =
      hayJob === "harvest"
        ? 200
        : contract.tool === "baler"
          ? 280
          : contract.model === "t18"
            ? contract.tool === "plough"
              ? 205
              : contract.tool === "disc"
                ? 192
                : 225
            : 280;
    const frontExtent = hayJob === "harvest" ? 425 : contract.model === "t18" ? 378 : 410;
    const rigLeft = rigX - (sim.facing > 0 ? rearExtent : frontExtent) * artScale,
      rigRight = rigX + (sim.facing > 0 ? frontExtent : rearExtent) * artScale;
    const worldLimit = sim.fieldEntered ? fieldWorldWidth : (sim.approachEntrance + 85) * PPM;
    // At a headland the combine can sit outside the plot. Frame the nearest
    // edge as well as the rig, so turning doesn't move the crop off screen.
    const nearestFieldEdge = Math.max(projectedX(plot.start), Math.min(projectedX(plot.end), rigX));
    const cameraTarget =
      scene.clientWidth <= 720 && sim.attached && hayJob !== "harvest"
        ? (rigLeft + rigRight) / 2
        : rigX + sim.facing * 200 * artScale;
    const fieldCameraTarget = hayJob === "harvest" ? (rigX + nearestFieldEdge) / 2 : cameraTarget;
    camera = sim.fieldEntered
      ? farmCenterCamera(fieldCameraTarget, width, worldLimit)
      : Math.max(-width * 0.5, Math.min(worldLimit - width, cameraTarget - width / 2));
    if (!sim.fieldEntered && width >= 800 && sim.x < 18) {
      const yardWeight = Math.max(0, Math.min(1, (18 - sim.x) / 6));
      camera += (Math.min(camera, -150) - camera) * yardWeight;
    }
    if (sim.fieldEntered || camera >= 0)
      camera = farmRevealCamera(camera, rigLeft, rigRight, width, worldLimit, 18 / viewZoom);
    const elevation = sim.fieldEntered
      ? 0
      : combinePose
        ? combinePose.y * PPM
        : (farmApproachGround(rear, contractIndex) - slope * sim.facing * 111 * ART) * PPM;
    world.setAttribute("transform", `translate(${-camera} ${-elevation})`);
    panorama.setAttribute("transform", `translate(${-camera * (sim.fieldEntered ? 1 : 0.35)} 0)`);
    rig.setAttribute(
      "transform",
      `translate(${rigX} ${ground + elevation}) rotate(${(Math.atan(slope) * 180) / Math.PI}) scale(${sim.facing} 1)`,
    );
    nativeView.draw(
      sim.fieldEntered,
      camera,
      width,
      viewZoom,
      sim.fieldEntered ? frontBoundary + 12 / viewZoom : ground,
      paused ? 0 : dt,
      elevation,
      fieldTop,
    );
    svg.querySelector(".farm-yard-gate")?.setAttribute("transform", sim.gateOpen ? "scale(.12 1)" : "scale(1 1)");
    const inPlot = sim.contactX >= plot.start - 0.1 && sim.contactX <= plot.end + 0.1;
    const digging = sim.working && inPlot;
    eventLayer.innerHTML = (sim.fieldEntered ? sim.events : [])
      .map((event, i) => {
        const done = sim.eventsDone.has(i),
          x = projectedX(event.x);
        if (done)
          return `<text x="${x}" y="${ground - 20}" text-anchor="middle" fill="#276143" font-size="20">✓</text>`;
        const obstacle =
          event.kind === "refill"
            ? `<rect x="-20" y="-42" width="40" height="40" rx="6" fill="#e2c484"/><path d="M-12-24h24m-12-10v20" stroke="#795839" stroke-width="4"/>`
            : event.kind === "root"
              ? `<path d="M-22 0l10-22h23l14 22Z" fill="#91613e"/><path d="M-6-19v17m12-17v17" stroke="#62452f" stroke-width="3"/>`
              : `<path d="M-24 0l-7-14 18-25 23 6 21 33Z" fill="#8d9c91"/><path d="M-13-35l15 22 28 13" fill="none" stroke="#54665c" stroke-width="3"/>`;
        return `<g transform="translate(${x} ${ground})" stroke="#304c38" stroke-width="2">${obstacle}<path d="M0-48v-20"/><rect x="-49" y="-91" width="98" height="24" rx="4" fill="#ffe3a0"/><text y="-75" text-anchor="middle" stroke="none" fill="#304c38" font-size="10" font-weight="800">${event.kind === "refill" ? "SEMINȚE" : event.kind === "root" ? "RĂDĂCINĂ" : "PIATRĂ"}</text></g>`;
      })
      .join("");
    const discRotation =
      Number(livePlough.dataset.rotation ?? 0) +
      (digging && !paused ? (((travelled * sim.facing) / 0.35) * 180) / Math.PI : 0);
    livePlough.dataset.rotation = String(discRotation);
    livePlough.querySelectorAll<SVGGElement>(".farm-disc-spin").forEach((disc) => {
      disc.style.animation = "none";
      disc.setAttribute("transform", `rotate(${discRotation})`);
    });
    const target = sim.raised
      ? liftedMount.y
      : digging
        ? contract.tool === "rake" || contract.tool === "baler"
          ? mount.y
          : contract.tool === "plough"
            ? 365
            : orchardDisc
              ? 345
              : (contract.tool === "disc" || contract.tool === "seeder") && toolModel === "t40"
                ? mount.y + 20
                : mount.y + 10
        : mount.y;
    ploughY += (target - ploughY) * Math.min(1, dt * 7);
    if (contract.tool === "plough" && toolModel === "t40") {
      defs.querySelector("#farm-reversible-ground rect")!.setAttribute("height", String(1000 + 404 - ploughY));
    }
    if (contract.tool === "disc" && toolModel === "t40") {
      defs.querySelector("#farm-wide-disc-ground rect")!.setAttribute("height", String(1000 + 404 - ploughY));
    }
    if (contract.tool === "seeder" && toolModel === "t40") {
      defs.querySelector("#farm-wide-seeder-ground rect")!.setAttribute("height", String(1000 + 404 - ploughY));
    }
    const immersion = Math.max(0, Math.min(1, (ploughY - mount.y) / (365 - mount.y)));
    burial.setAttribute("height", String(1100 - 73 * immersion));
    if (orchardDisc) {
      const lowered = Math.max(0, Math.min(1, (ploughY - mount.y) / (345 - mount.y)));
      defs.querySelector("#farm-disc-burial rect")!.setAttribute("height", String(1100 - 41 * lowered));
    }
    ploughBands.forEach(({ group, lane, blade, cells: bandCells }) => {
      const laneFront = fieldDepth(height, lane, sim.strips.length);
      const laneBack = fieldDepth(height, lane + 1, sim.strips.length);
      const bandSpacing = (laneFront - laneBack) / ploughOffsets.length;
      const gy = laneFront - (blade + 0.5) * bandSpacing;
      const p = farmFieldProjection(
        plot.start * PPM,
        (plot.end - plot.start) * PPM,
        fieldTop,
        frontBoundary,
        fieldDepth(height, lane + 0.32, sim.strips.length),
      );
      group.setAttribute("transform", `matrix(${p.scale} 0 0 ${(bandSpacing * 0.8) / 12} ${p.offset} ${gy})`);
      bandCells.forEach((cell, i) => (cell.style.opacity = sim.strips[lane][i] ? "1" : "0"));
    });
    let implementAngle = 0;
    if (contract.tool === "baler" && !sim.fieldEntered && sim.attached) {
      const wx = contract.tool === "baler" ? -193 : -71,
        wy = contract.tool === "baler" ? 36 : 47,
        radius = contract.tool === "baler" ? 28 : 17;
      const tractorAngle = Math.atan(slope),
        pivotY = ground + elevation + (ploughY - 404) * artScale * Math.cos(tractorAngle);
      let theta = tractorAngle * sim.facing;
      for (let n = 0; n < 8; n++) {
        const wheelX = rigX + sim.facing * wx * artScale * Math.cos(theta),
          soilY = ground + farmApproachGround(wheelX / PPM, contractIndex) * PPM;
        const error = pivotY + (wx * Math.sin(theta) + wy * Math.cos(theta) + radius) * artScale - soilY;
        const derivative = (wx * Math.cos(theta) - wy * Math.sin(theta)) * artScale;
        theta = Math.max(-0.7, Math.min(0.7, theta - error / derivative));
      }
      implementAngle = ((theta - tractorAngle * sim.facing) * 180) / Math.PI;
    }
    livePlough.setAttribute("transform", `translate(${mount.x} ${ploughY}) rotate(${implementAngle})`);
    livePlough.style.display = sim.attached ? "" : "none";
    if (hayJob) {
      livePlough.dataset.working = String(sim.working);
      livePlough.dataset.lifted = String(sim.raised);
      host.classList.toggle("farm-running", !paused && Math.abs(sim.speed) > 0.1);
    }
    liveHitch.innerHTML =
      hayJob === "harvest"
        ? ""
        : rearHitch(
            contract.model,
            sim.attached ? contract.tool : null,
            mount.x,
            sim.attached ? ploughY : 340,
            340,
            implementAngle,
          );
    if (hayJob === "harvest") {
      livePlough.style.display = "none";
      art.querySelector(".farm-live-combine")!.innerHTML =
        `<g transform="translate(550 404) scale(2.5)">${combineArt(sim.attached ? (crop === "sunflower" ? "wheat" : crop) : null, sim.raised, wheelTravel / 3, { fill: sim.progress, working: sim.fieldEntered && sim.working && !paused && Math.abs(sim.speed) > 0.1 })}</g>`;
    }
    parked.style.display = sim.attached ? "none" : "";
    if (sim.handedIn && !sim.attached)
      parked.setAttribute(
        "transform",
        hayJob === "harvest"
          ? `translate(${(sim.x + sim.facing * (550 + 58 * 2.5 - mount.x) * ART) * PPM} ${ground + farmApproachGround(sim.x, contractIndex) * PPM}) scale(${sim.facing * ART * PPM * 2.5} ${ART * PPM * 2.5})`
          : `translate(${sim.x * PPM} ${ground}) scale(${sim.facing * ART * PPM} ${ART * PPM}) translate(0 ${-mount.depth})`,
      );
    art.querySelectorAll<SVGGElement>(".farm-wheel-spin").forEach((wheel) => {
      const r = Number(wheel.parentElement?.getAttribute("data-radius")) || 69;
      wheel.style.animation = "none";
      wheel.setAttribute("transform", `rotate(${((wheelTravel / r) * 180) / Math.PI})`);
    });
    cells.forEach((row, lane) => row.forEach((cell, i) => (cell.style.opacity = sim.strips[lane][i] ? "1" : "0")));
    if (harvestHud) {
      harvestHud.hidden = !sim.fieldEntered;
      harvestHud.querySelector("b")!.textContent = `${Math.round(sim.progress * 100)}%`;
      harvestHud.querySelector<HTMLProgressElement>("progress")!.value = sim.progress;
    }
    if (cropPlants.length) {
      const projections = sim.strips.map((_, lane) => {
        const y = fieldDepth(height, lane + 0.32, sim.strips.length),
          p = farmFieldProjection(plot.start * PPM, (plot.end - plot.start) * PPM, fieldTop, frontBoundary, y);
        return { y, p, scale: baseArtScale * (1 - (0.16 * lane) / Math.max(1, sim.strips.length - 1)) * 2.5 };
      });
      cropPlants.forEach(({ lane, cell, x, el }) => {
        el.style.display = sim.strips[lane][cell] ? "none" : "";
        const v = projections[lane];
        el.setAttribute("transform", `translate(${x * v.p.scale + v.p.offset} ${v.y}) scale(${v.scale})`);
      });
      // Capture the direction per harvested cell, so its discharge location
      // stays fixed even when the combine revisits that strip in reverse.
      strawPieces.forEach(({ lane, cell, x, el }) => {
        el.style.display = sim.strips[lane][cell] ? "" : "none";
        const v = projections[lane],
          direction = sim.harvestDirections[lane][cell] || 1;
        el.setAttribute(
          "transform",
          `translate(${x * v.p.scale + v.p.offset - direction * 180 * v.scale} ${v.y + 3 * v.scale}) scale(${v.scale})`,
        );
      });
    }
    hayBales.forEach((bale) => {
      const { el } = bale,
        release = sim.releasedBales[hayBales.indexOf(bale)];
      if (!release) {
        el.style.display = "none";
        bale.born = -1;
        return;
      }
      const lane = release.strip,
        scale = baseArtScale * (1 - (0.16 * lane) / Math.max(1, sim.strips.length - 1));
      const gy = fieldDepth(height, lane + 0.32, sim.strips.length),
        p = farmFieldProjection(plot.start * PPM, (plot.end - plot.start) * PPM, fieldTop, frontBoundary, gy);
      if (bale.born < 0) {
        bale.born = now;
        bale.x = release.x * PPM * p.scale + p.offset - release.facing * 285 * scale;
        bale.y = gy;
      }
      const t = Math.max(0, Math.min(1, (now - bale.born) / 900)),
        roll = release.facing * 24 * scale * t;
      el.style.display = "";
      el.setAttribute(
        "transform",
        `translate(${bale.x - roll} ${bale.y - 18 * scale * (1 - t) * (1 - t)}) scale(${scale * 1.3}) rotate(${-release.facing * 35 * (1 - t)})`,
      );
    });
    progress.value = sim.progress;
    root.querySelector(".farm-task-progress strong")!.textContent = `${Math.round(sim.progress * 100)}%`;
    const labels: Record<string, [string, string]> = {
      couple: [
        "1 · Cuplează plugul",
        sim.canCouple
          ? "Cupla este aliniată. Oprește și apasă E."
          : "Dă înapoi spre plugul parcat, apoi oprește lângă cuplă.",
      ],
      gate: [
        "2 · Deschide poarta",
        sim.canOpenGate
          ? "Ești lângă poartă. Apasă E pentru a o deschide."
          : "Mergi încet până la poartă. Plugul rămâne ridicat.",
      ],
      drive: ["3 · Spre parcela livezii", "Traversează podețul cu plugul ridicat. Parcela este după copac."],
      work: [
        "4 · Ară parcela",
        sim.raised
          ? "Coboară plugul pe porțiunile nelucrate."
          : "Ține brazda continuă. Pe solul greu folosește treapta lentă (L).",
      ],
      lift: ["5 · Ridică plugul", "Ai arat întreaga parcelă. Ridică tu plugul cu E."],
      park: ["6 · Oprește lângă livadă", "Plugul este ridicat. Mergi la marcajul OPRIRE și frânează."],
      finished: ["Lucrare încheiată!", "Poarta e deschisă, parcela arată și tractorul parcat în siguranță."],
    };
    const label = labels[sim.stage];
    if (contract.tool !== "plough") {
      label[0] = label[0]
        .replace(/plugul/g, toolName)
        .replace("Ară parcela", contract.tool === "disc" ? "Discuiește parcela" : "Seamănă parcela");
      label[1] = label[1]
        .replace(/plugul/g, toolName)
        .replace("arat", contract.tool === "disc" ? "discuit" : "semanat");
    }
    const stages = ["couple", "gate", "drive", "work", "lift", "park"];
    root.querySelectorAll<HTMLElement>(".farm-route-strip span").forEach((el, i) => {
      el.dataset.active = String(stages[i] === sim.stage);
      el.dataset.done = String(sim.stage === "finished" || i < stages.indexOf(sim.stage));
    });
    gear.hidden = !sim.fieldEntered || !sim.attached || sim.raised || sim.returning || sim.stage === "finished";
    gear.setAttribute("aria-pressed", String(sim.workGear));
    gear.textContent = sim.workGear ? "Treaptă lentă activă" : "Treaptă lentă";
    gear.title = sim.workGear ? "Treaptă lentă activă · L" : "Activează treapta lentă · L";
    gear.setAttribute("aria-label", gear.title);
    task.textContent = paused ? "Joc pus pe pauză" : label[0];
    advice.textContent = label[1];
    if (!paused && sim.stage === "park")
      advice.textContent = `Utilaj ridicat. Mergi încă ${Math.max(0, plot.parking - sim.x).toFixed(1)} m până la OPRIRE și frânează.`;
    if (!sim.raised && direction < 0 && !paused) advice.textContent = "Ridică plugul înainte să dai înapoi.";
    else if (sim.stage === "work" && sim.contactX > plot.end && sim.progress < 1)
      advice.textContent = "Au rămas porțiuni nelucrate. Ridică plugul și întoarce-te la ele.";
    if (digging && sim.hardSoil(sim.contactX) && sim.speed > contract.maxSpeed)
      advice.textContent = "Sol greu! Activează treapta lentă cu L. Altfel rămâne nelucrat.";
    const missed = sim.nextUnworkedX !== null && sim.contactX > sim.nextUnworkedX + 0.5;
    if (
      sim.stage === "work" &&
      missed &&
      !paused &&
      !(digging && sim.hardSoil(sim.contactX) && sim.speed > contract.maxSpeed)
    ) {
      advice.textContent = sim.raised
        ? "Întoarce-te la marcajul galben, apoi coboară plugul."
        : "Ai lăsat pământ nelucrat. Ridică plugul și întoarce-te la marcajul galben.";
    }
    action.disabled = paused || !sim.actionEnabled;
    action.textContent =
      sim.stage === "couple"
        ? "Cuplează plugul · E"
        : sim.stage === "gate"
          ? "Deschide poarta · E"
          : sim.stage === "park"
            ? "Oprește la marcaj"
            : sim.raised
              ? "Coboară plugul · E"
              : "Ridică plugul · E";
    action.textContent = action.textContent!.replace(/plugul/g, toolName);
    advice.textContent = advice.textContent!.replace(/plugul/g, toolName);
    const nextEvent = sim.pendingEvent;
    const nearEvent = sim.fieldEntered && !!nextEvent && sim.gateOpen && Math.abs(sim.stoneFrontX - nextEvent.x) < 2.5;
    const serviceLabel =
      nextEvent?.kind === "refill"
        ? "Realimentează semințele"
        : nextEvent?.kind === "root"
          ? "Îndepărtează rădăcina"
          : "Îndepărtează piatra";
    if (nearEvent && !paused) {
      task.textContent = nextEvent!.kind === "refill" ? "Oprire pentru semințe" : "Obstacol pe parcelă";
      advice.textContent = !sim.raised
        ? `Ridică ${toolName} cu V înainte de intervenție.`
        : !sim.frontLoaderDown
          ? "Coboară frontalul cu F lângă piatră."
          : sim.canService
            ? "Apasă E ca să scoți piatra, apoi ridică frontalul și continuă."
            : "Apropie frontalul de piatră și oprește complet.";
      if (sim.canService) {
        action.textContent = serviceLabel + " · E";
        action.disabled = false;
      }
    }
    challenge.textContent = `${Math.floor(sim.elapsed / 60)}:${String(Math.floor(sim.elapsed % 60)).padStart(2, "0")} · ${sim.mistakes.size ? "Repară porțiunile ratate" : "Lucru curat"}${contract.tool === "seeder" ? ` · ${cropInfo.name}` : ""}`;
    stripButtons.forEach((b, i) => {
      const row = sim.strips[i],
        done = row.filter(Boolean).length;
      b.disabled = paused || !sim.canTurn;
      b.setAttribute("aria-current", String(i === sim.strip));
      b.setAttribute(
        "aria-label",
        `Brazda ${i + 1}: ${Math.round((done / row.length) * 100)}%. Selectează cu utilajul ridicat.`,
      );
      const view = stripViews[i];
      view.label.textContent = String(i + 1);
      view.percent.textContent = `${Math.round((done / row.length) * 100)}%`;
      view.cells.forEach((cell, n) => {
        const colour = row[n] ? (contract.tool === "seeder" ? P.tree : P.soilDark) : P.grass;
        if (cell.getAttribute("fill") !== colour) cell.setAttribute("fill", colour);
      });
      view.marker.style.display = i === sim.strip ? "" : "none";
      view.marker.setAttribute(
        "transform",
        `translate(${Math.max(0, Math.min(row.length, ((sim.contactX - plot.start) / (plot.end - plot.start)) * row.length))} 0)`,
      );
    });
    turn.disabled = paused || !sim.canTurn;
    reverseButton.hidden =
      contract.tool !== "plough" ||
      toolModel !== "t40" ||
      !sim.attached ||
      !sim.raised ||
      !sim.fieldEntered ||
      sim.returning;
    reverseButton.disabled = paused || ploughTurning;
    mapToggle.hidden = !sim.fieldEntered;
    mapToggle.textContent = `Brazda ${sim.strip + 1}/${sim.strips.length} · ${Math.round(sim.progress * 100)}%`;
    const workVerb =
      hayJob === "harvest"
        ? "Seceră"
        : contract.tool === "plough"
          ? "Ară"
          : contract.tool === "disc"
            ? "Discuiește"
            : contract.tool === "mower"
              ? "Cosește"
              : contract.tool === "rake"
                ? "Greblează"
                : contract.tool === "baler"
                  ? "Balotează"
                  : "Seamănă";
    const targetEdge = sim.facing > 0 ? plot.end + 3 : plot.start - 3;
    if (!paused && !nearEvent) {
      if (sim.canFinish) {
        task.textContent = "Toată parcela este lucrată";
        advice.textContent =
          hayJob === "harvest"
            ? "E: încheie seceratul. Combina rămâne la parcelă pentru încărcare."
            : contractIndex < 3
              ? `E: predă terenul, apoi du ${toolName} înapoi la atelier.`
              : "E: predă lucrarea și încasează plata.";
      } else if (sim.stripProgress === 1) {
        task.textContent = `Brazda ${sim.strip + 1} este gata · ${sim.strips.filter((row) => row.every(Boolean)).length}/${sim.strips.length}`;
        advice.textContent = sim.canTurn
          ? "T: întoarce pe următoarea brazdă sau alege una pe hartă."
          : !sim.raised
            ? "Ridică utilajul cu V, oprește și apasă T pentru a întoarce."
            : `Până la întoarcere: ${Math.abs(targetEdge - sim.x).toFixed(0)} m. Oprește la capăt.`;
      } else {
        task.textContent = `${workVerb} brazda ${sim.strip + 1}/${sim.strips.length} ${sim.facing > 0 ? "spre dreapta →" : "spre stânga ←"}`;
        advice.textContent = sim.needsPloughTurn
          ? "R: întoarce plugul înainte să îl cobori pe noua brazdă."
          : sim.raised
            ? "V: coboară utilajul unde dorești. T: întoarce cu utilajul ridicat."
            : sim.speed * sim.facing < 0.05
              ? "Pornește în direcția săgeții. Ridică utilajul înainte să dai înapoi."
              : "Păstrează urma continuă. Pe solul greu, L te ajută să lucrezi fără goluri.";
      }
    }
    if (sim.canFinish) {
      action.disabled = paused;
      action.textContent = "Predă lucrarea · E";
    } else if (sim.stripProgress === 1 && sim.raised && sim.atHeadland) {
      action.disabled = true;
      action.textContent = sim.progress === 1 ? "Oprește pentru predare" : "Întoarce pe brazda următoare";
    }
    if (sim.progress === 1 && !sim.canFinish && !paused) {
      task.textContent = "Parcela este gata";
      advice.textContent = sim.raised
        ? "Oprește tractorul, apoi E pentru a preda lucrarea."
        : "Ridică utilajul cu V și oprește pentru a preda lucrarea.";
    }
    if (!sim.fieldEntered) {
      action.disabled = paused || !sim.actionEnabled;
      action.textContent = sim.canBeginField
        ? "Începe lucrul · E"
        : !sim.attached
          ? sim.canCouple
            ? "Cuplează utilajul · E"
            : hayJob === "harvest"
              ? "Apropie-te de heder"
              : "Înapoi spre utilaj"
          : `Spre parcelă · ${Math.max(0, sim.approachEntrance - sim.x).toFixed(0)} m`;
      advice.textContent = !sim.attached
        ? hayJob === "harvest"
          ? "Hederul este parcat în fața combinei. Mergi încet înainte până la el, oprește și apasă Q pentru cuplare."
          : "Dă înapoi până la utilaj și oprește pentru cuplare."
        : "Urmează drumul peste dealuri. Oprește lângă câmp pentru a începe lucrarea.";
    }
    if (sim.returning) {
      task.textContent = "Înapoi la atelier";
      advice.textContent = sim.canUncouple
        ? `Q: lasă ${toolName} în locul său.`
        : "Mergi spre stânga, peste podeț, și oprește în dreptul locului de decuplare.";
      action.disabled = paused || !sim.canUncouple;
      action.textContent = sim.canUncouple
        ? `Decuplează ${toolName} · E`
        : `Înapoi la atelier · ${Math.abs(sim.x - sim.returnDockX).toFixed(0)} m`;
    }
    challenge.textContent = hayJob
      ? `${Math.round(sim.progress * 100)}% din întreaga parcelă · ${sim.strips.filter((row) => row.every(Boolean)).length}/${sim.strips.length} fâșii gata${hayJob === "baler" ? ` · ${hayBales.filter((b) => b.el.style.display !== "none").length}/6 baloți` : ""}`
      : `${Math.round(sim.progress * 100)}% din întreaga parcelă · ${sim.strips.filter((row) => row.every(Boolean)).length}/${sim.strips.length} brazde gata · ${sim.mistakes.size ? "Repară porțiunile galbene" : "Lucru curat"}`;
    root.querySelector(".farm-drive-info b")!.textContent = `${Math.round(Math.abs(sim.speed) * 3.6)} km/h`;
    const context = sim.baleReady || sim.canBeginField || sim.canFinish || sim.canService || sim.canOpenGate;
    action.disabled = paused || !context;
    if (sim.baleReady) action.textContent = "Eliberează balotul · E";
    else if (sim.canBeginField) action.textContent = "Intr\u0103 pe parcel\u0103 \u00b7 E";
    else if (sim.canFinish) action.textContent = "Pred\u0103 lucrarea \u00b7 E";
    else if (sim.canService) action.textContent = serviceLabel + " \u00b7 E";
    else if (sim.canOpenGate) action.textContent = "Deschide poarta \u00b7 E";
    else
      action.textContent = sim.returning
        ? "Spre atelier"
        : !sim.attached
          ? "Apropie-te de utilaj"
          : !sim.fieldEntered
            ? "Spre parcel\u0103"
            : "Lucreaz\u0103 parcela";
    coupleButton.hidden = !(sim.canCouple || sim.canUncouple);
    coupleButton.disabled = paused;
    coupleButton.textContent = sim.canUncouple
      ? `Q \u00b7 Decupleaz\u0103 ${toolName}`
      : `Q \u00b7 Cuplare ${toolName}`;
    liftButton.hidden = !sim.attached || !sim.fieldEntered || sim.returning || sim.stage === "finished";
    liftButton.disabled = paused || !sim.gateOpen || ploughTurning || (sim.raised && !sim.canLower);
    liftButton.textContent = `V \u00b7 ${sim.raised ? "Coboar\u0103" : "Ridic\u0103"} ${toolName}`;
    powerButton.hidden = !sim.attached || !sim.requiresPower || sim.returning || sim.stage === "finished";
    powerButton.disabled = paused;
    powerButton.textContent = `B \u00b7 ${sim.powered ? "Opre\u0219te" : "Porne\u0219te"} ${toolName}`;
    if (sim.fieldEntered && sim.attached && !sim.returning && !sim.canFinish) {
      if (sim.raised) {
        task.textContent = `V \u00b7 Coboar\u0103 ${toolName}`;
        advice.textContent = "Alege unde \u00eencepi lucrarea.";
      } else if (sim.requiresPower && !sim.powered) {
        task.textContent = `B \u00b7 Porne\u0219te ${toolName}`;
        advice.textContent = "Utilajul este cobor\u00e2t, dar nu lucreaz\u0103 p\u00e2n\u0103 nu este pornit.";
      } else if (sim.speed * sim.facing < 0.05) {
        task.textContent = `Condu \u0219i lucreaz\u0103 brazda ${sim.strip + 1}`;
        advice.textContent = "V ridic\u0103 utilajul. T \u00eentoarce c\u00e2nd este ridicat.";
      }
    }
    if (hayJob === "baler" && sim.fieldEntered && !sim.returning) {
      challenge.textContent = `Balot: ${Math.round(sim.baleFill * 100)}% · ${sim.releasedBales.length}/6 eliberați · Parcelă: ${Math.round(sim.progress * 100)}%`;
      if (sim.baleReady && !paused) {
        task.textContent = "Balotul este gata";
        advice.textContent = "Apasă E pentru a elibera balotul, apoi continuă.";
      }
    }
    baleMeter.hidden = hayJob !== "baler" || !sim.fieldEntered || sim.returning || sim.stage === "finished";
    if (!baleMeter.hidden) {
      baleMeter.querySelector("progress")!.value = sim.baleFill;
      baleMeter.querySelector("strong")!.textContent = `${Math.round(sim.baleFill * 100)}%`;
    }
    nextStep.hidden = paused || sim.stage === "finished";
    nextStep.textContent = !action.disabled ? `✓ ${action.textContent}` : (task.textContent ?? "");
    const marker = root.querySelector<HTMLElement>(".farm-interaction")!;
    const prompt = sim.canCouple
      ? { key: "Q", text: `Cupleaz\u0103 ${toolName}` }
      : sim.canUncouple
        ? { key: "Q", text: `Decupleaz\u0103 ${toolName}` }
        : sim.canBeginField
          ? { key: "E", text: "Intr\u0103 pe parcel\u0103" }
          : sim.canFinish
            ? { key: "E", text: "Pred\u0103 lucrarea" }
            : sim.canService
              ? { key: "E", text: serviceLabel }
              : sim.needsPloughTurn
                ? { key: "R", text: "Întoarce plugul" }
                : sim.fieldEntered && sim.attached && sim.raised
                  ? {
                      key: sim.stripProgress === 1 ? "T" : "V",
                      text: sim.stripProgress === 1 ? "\u00centoarce" : "Coboar\u0103 " + toolName,
                    }
                  : sim.fieldEntered && sim.requiresPower && !sim.powered
                    ? { key: "B", text: "Porne\u0219te " + toolName }
                    : null;
    marker.hidden = paused || sim.stage === "finished" || !prompt;
    if (prompt) {
      marker.querySelector("kbd")!.textContent = prompt.key;
      marker.querySelector("span")!.textContent = prompt.text;
      marker.style.left = `${Math.max(90, Math.min(scene.clientWidth - 90, (rigX - camera) * viewZoom))}px`;
      marker.style.top = `${Math.max(62, (ground - 300 * artScale - 30) * viewZoom)}px`;
    }
    // Let the player see the lift finish before presenting the result.
    if (sim.stage === "finished" && !completionAttempted) {
      completionAttempted = true;
      completionSaved = onComplete?.(sim.qualityBonus) ?? true;
      root.querySelector(".farm-result-payment")!.textContent = completionSaved
        ? practice
          ? "Prob\u0103 finalizat\u0103, f\u0103r\u0103 recompens\u0103."
          : hayJob === "harvest"
            ? "Secerat salvat. Du recolta la hambar, apoi vinde-o la moar\u0103."
            : "Lucrare salvat\u0103. Banii se c\u00e2\u0219tig\u0103 din livrarea recoltei la moar\u0103."
        : "Progresul nu a putut fi salvat. Re\u00eencearc\u0103.";
    }
    overlay.hidden = sim.stage !== "finished";
    const particles = svg.querySelector(".farm-earth-particles")!;
    if (contract.tool === "plough") {
      const offsets = ploughOffsets;
      particles.innerHTML =
        digging && immersion > 0.6
          ? offsets
              .map((offset, i) => {
                const x = rigX + sim.facing * offset * artScale,
                  y = ground - i * 22 * artScale;
                const chips =
                  Math.abs(sim.speed) > 0.2 && !paused
                    ? Array.from({ length: 3 }, (_, n) => {
                        const t = (now / 550 + n * 0.31 + i * 0.17) % 1;
                        return `<ellipse cx="${-sim.facing * t * 15}" cy="${-3 - Math.sin(t * Math.PI) * 9}" rx="${2 - t}" ry="1.4"/>`;
                      }).join("")
                    : "";
                return `<g transform="translate(${x} ${y})" fill="${P.soilDark}"><path d="M-13 2q5-6 11-3l5-3 8 5 4 3Z"/><path d="M-12 1l7-2 5 1 4-2 8 3" fill="none" stroke="${P.soilLight}" stroke-width="1.2"/>${chips}</g>`;
              })
              .join("")
          : "";
    } else if (hayJob === "harvest") {
      const working = digging && sim.fieldEntered && Math.abs(sim.speed) > 0.1 && !paused;
      particles.innerHTML = working
        ? Array.from({ length: 16 }, (_, i) => {
            const t = (now / 900 + i / 16) % 1,
              x = rigX - sim.facing * (105 + t * 100) * artScale,
              y = ground - 2.5 * artScale * (26 * (1 - t) + 4 * Math.sin(t * Math.PI));
            return `<path d="M${x} ${y}l${-sim.facing * 6 * artScale} ${2 * artScale}" stroke="#e4c46c" stroke-width="${2.4 * artScale}" stroke-linecap="round" opacity="${1 - t * 0.55}"/>`;
          }).join("")
        : "";
    } else if (orchardDisc) {
      particles.innerHTML = digging
        ? [-171, -129, -87, -45]
            .map((offset, i) => {
              const x = rigX + sim.facing * offset * artScale,
                t = (now / 620 + i * 0.23) % 1;
              return `<g transform="translate(${x} ${ground})"><path d="M-8 1l5-3 4 2 4-2 5 3" fill="${P.soil}" stroke="${P.soilLight}" stroke-width="1"/>${Math.abs(sim.speed) > 0.2 && !paused ? `<ellipse cx="${-sim.facing * t * 12}" cy="${-2 - Math.sin(t * Math.PI) * 6}" rx="1.6" ry="1.1" fill="${P.soilDark}"/>` : ""}</g>`;
            })
            .join("")
        : "";
    } else
      particles.innerHTML =
        digging && Math.abs(sim.speed) > 0.2 && !paused
          ? Array.from({ length: 5 }, (_, i) => {
              const t = (now / 450 + i * 0.19) % 1;
              return `<ellipse cx="${projectedX(sim.contactX - sim.facing * t * 0.8)}" cy="${ground - 3 - Math.sin(t * Math.PI) * 13}" rx="${3 - i * 0.25}" ry="2" fill="#795038"/>`;
            }).join("")
          : "";
    host.dataset.stage = sim.stage;
    host.dataset.raised = String(sim.raised);
    host.dataset.progress = String(sim.progress);
    host.dataset.heavy = String(digging && sim.hardSoil(sim.contactX) && sim.speed > contract.maxSpeed);
    const missedMarker = svg.querySelector<SVGGElement>(".farm-missed-marker")!;
    missedMarker.style.display = sim.stage === "work" && missed ? "" : "none";
    if (sim.nextUnworkedX !== null)
      missedMarker.setAttribute("transform", `translate(${projectedX(sim.nextUnworkedX)} ${ground - 4})`);
    frame = requestAnimationFrame(loop);
  };
  host.querySelector(".farm-play-overlay h3")!.textContent = contract.title + " · gata!";
  const next =
    hayJob === "harvest"
      ? "Urmeaz\u0103: adu tractorul cu remorca pentru a prelua recolta."
      : hayJob === "mower"
        ? "Urmeaz\u0103: grebleaz\u0103 iarba t\u0103iat\u0103."
        : hayJob === "rake"
          ? "Urmeaz\u0103: adun\u0103 f\u00e2nul cu balotiera."
          : hayJob === "baler"
            ? "Urmeaz\u0103: colecteaz\u0103 balo\u021bii \u0219i du-i la hambar."
            : contract.tool === "plough"
              ? "Urmeaz\u0103: discuie\u0219te parcela."
              : contract.tool === "disc"
                ? "Urmeaz\u0103: alege semin\u021bele \u0219i seam\u0103n\u0103."
                : "Urmeaz\u0103: recolteaz\u0103 cultura.";
  host.querySelector(".farm-play-overlay p")!.textContent = practice
    ? "Reluarea de prob\u0103 nu modific\u0103 progresul fermei."
    : `${contract.outcome} ${next}`;
  host.querySelector(".farm-play-again")!.textContent = "Repeta lucrarea platita";
  if (contract.tool !== "plough") {
    host
      .querySelector(".farm-route-strip span:nth-child(4)")
      ?.replaceChildren(document.createTextNode(contract.tool === "disc" ? "Discuit" : "Semănat"));
    progress.setAttribute("aria-label", "Progres lucrare");
  }
  frame = requestAnimationFrame(loop);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    abort.abort();
    clearInput();
  };
}
