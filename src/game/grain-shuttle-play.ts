import { farmYard } from "./farm-yard";
import { GrainShuttle } from "../engine/grain-shuttle";
import { tractorScene, farmToolArt, rearHitch, implementPlacement, type TractorModel } from "./tractor-art";
import { combineArt } from "./combine-art";
import { FarmWorldView } from "./farm-world-view";
import type { CropId } from "../engine/farm-cycle";
import { farmParcelShape } from "./farm-field-scene";
import { farmFieldCamera } from "./farm-camera";
import { drawRoadWorkshop } from "./farm-buildings";

export function playGrainShuttle(
  root: HTMLElement,
  plot: "small" | "large",
  back: () => void,
  save: () => boolean,
  practice = false,
  crop: CropId = "wheat",
  tractorModel: TractorModel = "t18",
  trailerModel: TractorModel = "t18",
) {
  const sim = new GrainShuttle(plot, tractorModel, trailerModel),
    abort = new AbortController(),
    keys = new Set<string>(),
    pointers = new Map<number, number>();
  let last = performance.now(),
    frame = 0,
    paused = false,
    stopped = false,
    attempted = false,
    saved = false,
    clock = 0,
    wheelTravel = 0;
  const template = document.createElement("template");
  template.innerHTML = tractorScene(null, "#e76645", true, false, tractorModel);
  const tractor = template.content.querySelector(".farm-tractor-vector")!.outerHTML,
    mount = implementPlacement(tractorModel, "trailer", false, trailerModel);
  root.innerHTML = `<section class="farm-play farm-cycle-play grain-transport"><header><button class="shuttle-back" type="button">Comenzi</button><h2>Alături de combină</h2><button class="shuttle-pause" type="button">Pauză</button></header><div class="farm-task"><div><b role="status"></b><span></span></div><strong class="shuttle-load"></strong></div><div class="farm-play-scene"><svg role="img" aria-label="Tractor cu remorca la combina"><g class="shuttle-background"></g><g class="shuttle-world"></g></svg><div class="shuttle-direction" hidden></div><div class="farm-interaction"><kbd>E</kbd><span></span></div><div class="farm-play-overlay" hidden><div><h3></h3><p></p><button class="shuttle-done" type="button">Înapoi la comenzi</button></div></div></div><footer><div class="farm-drive-buttons"><button type="button" data-drive="-1">◀<small>Stânga</small></button><button type="button" data-drive="1">▶<small>Dreapta</small></button></div><button class="shuttle-action pill" type="button"></button><button class="shuttle-turn pill" type="button">\u00centoarce \u00b7 T</button><button class="shuttle-brake pill" type="button">Frână · Space</button><b class="shuttle-speed"></b></footer></section>`;
  const host = root.querySelector<HTMLElement>(".farm-play")!,
    svg = host.querySelector("svg")!,
    scene = host.querySelector<HTMLElement>(".farm-play-scene")!,
    world = host.querySelector(".shuttle-world")!,
    action = host.querySelector<HTMLButtonElement>(".shuttle-action")!,
    hint = host.querySelector<HTMLElement>(".farm-interaction")!;
  const scenery = document.createElementNS("http://www.w3.org/2000/svg", "g"),
    moving = document.createElementNS("http://www.w3.org/2000/svg", "g");
  world.append(scenery, moving);
  let lastScenery = "";
  const canvas = document.createElement("canvas");
  canvas.className = "farm-native-world";
  scene.classList.add("farm-native-scene");
  scene.prepend(canvas);
  const nativeView = new FarmWorldView(canvas, plot === "small" ? 0 : 3);
  const workshopCanvas = document.createElement("canvas");
  workshopCanvas.width = 240;
  workshopCanvas.height = 180;
  const workshopContext = workshopCanvas.getContext("2d")!;
  workshopContext.translate(120, 170);
  workshopContext.scale(27.2, 27.2);
  drawRoadWorkshop(workshopContext);
  const workshopImage = workshopCanvas.toDataURL();
  host.querySelector(".shuttle-background")!.innerHTML = "";
  let width = 1000,
    height = 600,
    zoom = 1;
  const fit = () => {
    nativeView.resize();
    zoom =
      sim.area === "field"
        ? farmFieldCamera(scene.clientWidth, 32, plot === "small" ? 64 : 100, 32).zoom
        : scene.clientWidth < 720
          ? 0.75
          : Math.min(1.55, scene.clientWidth / 1000);
    width = scene.clientWidth / zoom;
    height = scene.clientHeight / zoom;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  };
  const resize = new ResizeObserver(fit);
  resize.observe(scene);
  fit();
  let shownArea = sim.area;
  const clear = () => {
    keys.clear();
    pointers.clear();
  };
  const pause = () => {
    paused = !paused;
    clear();
    host.querySelector(".shuttle-pause")!.textContent = paused ? "Continuă" : "Pauză";
  };
  host.querySelector<HTMLButtonElement>(".shuttle-back")!.onclick = back;
  host.querySelector<HTMLButtonElement>(".shuttle-done")!.onclick = () => {
    if (!saved && sim.phase === "finished") saved = save();
    if (saved) back();
  };
  host.querySelector<HTMLButtonElement>(".shuttle-pause")!.onclick = pause;
  const act = () => {};
  const couple = () => {
    if (!paused && sim.phase === "park" && sim.canAct) sim.action();
  };
  const pipe = () => {
    if (!paused) sim.togglePipe();
  };
  const unload = () => {
    if (
      !paused &&
      sim.phase === "drive" &&
      sim.canAct &&
      ((sim.area === "field" && sim.aligned && sim.auger > 0.99) || (sim.atDepot && sim.load > 0))
    )
      sim.action();
  };
  action.hidden = true;
  host.querySelectorAll<HTMLButtonElement>("[data-drive]").forEach((b) => {
    b.onpointerdown = (e) => {
      if (paused) return;
      b.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, Number(b.dataset.drive));
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  });
  const controls = document.createElement("div");
  controls.className = "farm-implement-controls shuttle-extra-controls";
  controls.innerHTML =
    '<button type="button" data-control="couple">Q</button><button type="button" data-control="pipe">O</button><button type="button" data-control="unload">I</button>';
  scene.append(controls);
  const coupleButton = controls.querySelector<HTMLButtonElement>("[data-control=couple]")!,
    pipeButton = controls.querySelector<HTMLButtonElement>("[data-control=pipe]")!,
    unloadButton = controls.querySelector<HTMLButtonElement>("[data-control=unload]")!;
  coupleButton.onclick = couple;
  pipeButton.onclick = pipe;
  unloadButton.onclick = unload;
  const turn = host.querySelector<HTMLButtonElement>(".shuttle-turn")!;
  turn.onclick = () => {
    if (!paused) sim.turn();
  };
  const brake = host.querySelector<HTMLButtonElement>(".shuttle-brake")!;
  brake.onpointerdown = (e) => {
    brake.setPointerCapture(e.pointerId);
    keys.add("Space");
  };
  brake.onpointerup = brake.onpointercancel = brake.onlostpointercapture = () => keys.delete("Space");
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        ![
          "ArrowLeft",
          "ArrowRight",
          "KeyA",
          "KeyD",
          "KeyE",
          "KeyQ",
          "KeyO",
          "KeyI",
          "KeyT",
          "Space",
          "Escape",
        ].includes(e.code)
      )
        return;
      e.preventDefault();
      if (e.code === "KeyE") {
        if (!e.repeat) act();
      } else if (e.code === "KeyQ") {
        if (!e.repeat) couple();
      } else if (e.code === "KeyO") {
        if (!e.repeat) pipe();
      } else if (e.code === "KeyI") {
        if (!e.repeat) unload();
      } else if (e.code === "KeyT") {
        if (!e.repeat && !paused) sim.turn();
      } else if (e.code === "Escape") {
        if (!e.repeat) pause();
      } else keys.add(e.code);
    },
    { signal: abort.signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal: abort.signal });
  window.addEventListener(
    "blur",
    () => {
      if (!paused) pause();
    },
    { signal: abort.signal },
  );
  const loop = (now: number) => {
    if (stopped || !host.isConnected) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const oldX = sim.x;
    if (!paused) {
      clock += dt;
      sim.step(
        dt,
        (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
          (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0) +
          [...pointers.values()].reduce((a, b) => a + b, 0),
        keys.has("Space"),
      );
    }
    if (shownArea !== sim.area) {
      shownArea = sim.area;
      fit();
    }
    const ppm = 32,
      scale = 0.448,
      ground = height * 0.84;
    const tractorX = sim.x * ppm,
      camera = tractorX + (scene.clientWidth < 720 ? 12 * sim.facing : 90) - width / 2;
    const rear = sim.x + 111 * 0.014 * sim.facing,
      front = sim.x + 317 * 0.014 * sim.facing,
      slope = (sim.ground(front) - sim.ground(rear)) / (front - rear),
      angle = Math.atan(slope);
    const elevation = sim.area === "field" ? 0 : (sim.ground(rear) - slope * 111 * 0.014 * sim.facing) * ppm,
      y = ground + elevation;
    wheelTravel += (((sim.x - oldX) * ppm) / scale) * sim.facing;
    nativeView.draw(sim.area === "field", camera, width, zoom, ground, paused ? 0 : dt, elevation, ground - 115);
    let trailerAngle = angle;
    if (sim.area === "road")
      for (let n = 0; n < 8; n++) {
        const wx = trailerModel === "t40" ? -193 : -207,
          wy = trailerModel === "t40" ? 43 : 20,
          r = trailerModel === "t40" ? 32 : 40,
          pivotX = sim.x * ppm,
          pivotY = y + (mount.y - 404) * scale * Math.cos(angle);
        const wheelX = pivotX + wx * scale * sim.facing * Math.cos(trailerAngle),
          soil = ground + sim.ground(wheelX / ppm) * ppm;
        const error =
            pivotY + (wx * sim.facing * Math.sin(trailerAngle) + wy * Math.cos(trailerAngle) + r) * scale - soil,
          derivative = (wx * sim.facing * Math.cos(trailerAngle) - wy * Math.sin(trailerAngle)) * scale;
        if (Math.abs(derivative) < 0.001) break;
        trailerAngle = Math.max(-0.7, Math.min(0.7, trailerAngle - error / derivative));
      }
    const grainTop = -4 - Math.min(1, sim.load / sim.capacity) * 65;
    const rig = `<g transform="translate(${tractorX} ${y}) rotate(${(angle * 180) / Math.PI}) scale(${sim.facing * scale} ${scale}) translate(-${mount.x} -404)" stroke="#203b35" stroke-width="3" stroke-linejoin="round">${rearHitch(tractorModel, sim.attached ? "trailer" : null, mount.x, mount.y, 340)}${sim.attached ? `<g transform="translate(${mount.x} ${mount.y}) rotate(${((trailerAngle - angle) * sim.facing * 180) / Math.PI})">${farmToolArt("trailer", trailerModel)}${sim.load > 0.01 ? `<path d="M-320 ${grainTop}q48-8 96-3t137 3l-4 ${-4 - grainTop}h-225Z" fill="#ddbc5c" stroke="#ad9143" stroke-width="2"/>` : ""}</g>` : ""}${tractor}</g>`;
    const parked = !sim.attached
      ? `<g transform="translate(${6 * ppm} ${ground + sim.ground(6) * ppm - mount.depth * scale}) scale(${scale})" stroke="#203b35" stroke-width="3">${farmToolArt("trailer", trailerModel)}</g>`
      : "";
    const depotX = sim.depotX * ppm;
    // The bins fill continuously from the same delivered quantity used by the mission.
    const bins = Array.from({ length: 3 }, (_, i) => {
      const fill = Math.max(0, Math.min(1, (sim.delivered / sim.total) * 3 - i));
      const h = fill * 57;
      return `<g transform="translate(${depotX - 165 + i * 45} ${ground - 90})" stroke="#263f35" stroke-width="2"><path d="M-18-64l18-10 18 10v64h-36Z" fill="#e7d5a6"/><rect x="-12" y="-59" width="24" height="57" rx="3" fill="#f9edce"/><path d="M-11 ${-2 - h}h22v${h}h-22Z" fill="#dbb653" stroke="none"/><path d="M-12-40h24M-12-21h24" stroke="#b8a77f" stroke-width="1"/><path d="M-18-64l18-10 18 10Z" fill="#bd7051"/></g>`;
    }).join("");
    const depot = `<path d="M${depotX - 210} ${ground}Q${depotX - 170} ${ground - 90} ${depotX - 45} ${ground - 96}Q${depotX} ${ground - 108} ${depotX + 55} ${ground - 94}Q${depotX + 112} ${ground - 72} ${depotX + 135} ${ground}" fill="#1fb673" stroke="none"/>${bins}<path d="M${depotX} ${ground - 90}Q${depotX + 52} ${ground - 54} ${(sim.depotX + 3.5) * ppm} ${ground + sim.ground(sim.depotX + 3.5) * ppm}" stroke="#c6ad77" stroke-width="12" fill="none"/><g transform="translate(${depotX} ${ground - 90}) scale(.8)" stroke="#263f35" stroke-width="2"><path d="M-50 0v-70h100v70" fill="#efb478"/><path d="M-58-70l58-29 58 29Z" fill="#bc6950"/><path d="M-25 0v-44h50v44" fill="#7d7956"/><text y="-52" text-anchor="middle" font-size="10" fill="#263f35" stroke="none">DEPOZIT</text></g>`;

    const combineY = ground - 50,
      combineScale = 2;
    const combineX = sim.combineX * ppm;
    const outletX =
      combineX + combineScale * (-23 - 86 * Math.cos((12 * Math.PI) / 180) + 20 * Math.sin((12 * Math.PI) / 180));
    const outletY =
      combineY + combineScale * (-83 + 86 * Math.sin((12 * Math.PI) / 180) + 20 * Math.cos((12 * Math.PI) / 180));
    const grainSurface = y + (mount.y - 404 + grainTop) * scale;
    const grain =
      sim.phase === "loading" && sim.auger === 1
        ? Array.from({ length: 20 }, (_, i) => {
            const t = (clock / 0.7 + i * 0.05) % 1;
            return `<ellipse cx="${outletX + Math.sin(i * 3) * 2}" cy="${outletY + (grainSurface - outletY) * t}" rx="1.5" ry="2.4" fill="#dfb84f"/>`;
          }).join("")
        : "";
    const unload =
      sim.phase === "unloading"
        ? Array.from({ length: 12 }, (_, i) => {
            const t = (clock / 0.55 + i / 12) % 1;
            return `<circle cx="${sim.trailerX * ppm - 15 - t * 14}" cy="${ground - 16 + t * 17}" r="1.5" fill="#dfb84f"/>`;
          }).join("")
        : "";
    // The road and the parcel are separate views of the same place. Show the
    // harvested field and waiting combine beside its entrance before switching.
    const parcelX = (sim.entrance + 3) * ppm,
      parcelWidth = (plot === "small" ? 16 : 22) * ppm,
      parcelBack = ground - 115,
      parcelFront = ground - 26;
    const previewContour = farmParcelShape(parcelX, parcelWidth, parcelBack, parcelFront);
    const parcelRows = Array.from(
      { length: 5 },
      (_, i) =>
        `<path d="M${parcelX - 40} ${parcelBack + 17 + i * 17}h${parcelWidth + 100}" stroke="#d8c281" stroke-width="3" stroke-dasharray="11 8"/>`,
    ).join("");
    const parcelPreview = `<defs><clipPath id="shuttle-preview-clip"><path d="${previewContour}"/></clipPath></defs><path class="shuttle-parcel-preview" d="${previewContour}" fill="#c3ad6b" stroke="#75874e" stroke-width="3"/><g clip-path="url(#shuttle-preview-clip)">${parcelRows}</g><g transform="translate(${(sim.entrance + 9) * ppm} ${ground - 56}) scale(1.15)">${combineArt(crop, true, 0, { fill: sim.combineTank / sim.total, working: false })}</g><g transform="translate(${(sim.entrance + 1) * ppm} ${ground})"><path d="M0 0v-100" stroke="#355641" stroke-width="4"/><rect x="-42" y="-124" width="140" height="28" rx="5" fill="#fff3cf" stroke="#355641" stroke-width="3"/><text x="28" y="-105" fill="#284c38" stroke="none" text-anchor="middle" font-size="11" font-weight="900">PARCELA RECOLTATA</text></g>`;
    const fieldContour = farmParcelShape(32 * ppm, (plot === "small" ? 32 : 68) * ppm, ground - 115, ground - 5);
    const field = `<path class="shuttle-field-parcel" d="${fieldContour}" fill="#c3ad6b" stroke="#75874e" stroke-width="2"/><g transform="translate(${combineX} ${combineY}) scale(${combineScale})">${combineArt(crop, true, 0, { fill: sim.combineTank / sim.total, auger: sim.auger, augerAngle: -12, working: false })}</g>`;
    // Mark the actual stopping range for the current objective, using the same
    // coordinates as the interaction checks (the tractor, not the trailer).
    let targetX: number | undefined,
      targetRadius = 1,
      label = "",
      markerOffset = 0;
    if (sim.phase === "park") {
      targetX = 6;
      label = "ATELIER";
    } else if (sim.phase === "drive" && sim.area === "road") {
      if (sim.load > 0) {
        targetX = sim.depotX + sim.trailerOffset * sim.facing;
        markerOffset = -sim.trailerOffset * sim.facing;
        label = "REMORCA: DESCARCARE";
      }
      // Entry is automatic; no stop marker is needed on the road.
    } else if (sim.phase === "drive" && sim.area === "field") {
      if (sim.load < sim.capacity - 0.01 && sim.combineTank > 0.01) {
        targetX = sim.loadingX;
        targetRadius = 1.25;
        markerOffset = -sim.trailerOffset;
        label = "REMORCA: INCARCARE";
      }
    }
    const mark =
      targetX === undefined
        ? ""
        : (() => {
            const x = (targetX + markerOffset) * ppm,
              y = ground + sim.ground(targetX + markerOffset) * ppm + 4,
              half = targetRadius * ppm;
            return `<g class="shuttle-stop-marker" pointer-events="none"><defs><pattern id="shuttle-stop-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#cbd1ca" fill-opacity=".65"/><rect width="5" height="12" fill="#77877e" fill-opacity=".65"/></pattern></defs><path d="M${x - half} ${y - 5}h${half * 2}l12 12h-${half * 2 + 24}Z" fill="url(#shuttle-stop-hatch)" stroke="#52675d" stroke-width="1.5"/><text x="${x}" y="${y + 20}" text-anchor="middle" fill="#365342" stroke="#fff2c6" stroke-width="3" paint-order="stroke" font-size="9" font-weight="900">${label}</text></g>`;
          })();
    world.setAttribute("transform", `translate(${-camera} ${-elevation})`);
    const sceneryMarkup =
      sim.area === "field"
        ? field
        : farmYard(ground, "trailer") +
          `<image href="${workshopImage}" x="${ppm - 120}" y="${ground - 225 - 170}" width="240" height="180"/>` +
          depot +
          parcelPreview;
    if (sceneryMarkup !== lastScenery) {
      scenery.innerHTML = sceneryMarkup;
      lastScenery = sceneryMarkup;
    }
    moving.innerHTML = mark + parked + rig + grain + unload;
    moving.querySelectorAll<SVGGElement>(".farm-wheel-spin").forEach((w) => {
      const radius = Number(w.parentElement?.getAttribute("data-radius")) || 69;
      w.style.animation = "none";
      w.setAttribute("transform", `rotate(${((wheelTravel / radius) * 180) / Math.PI})`);
    });
    const returning = sim.area === "road" && sim.load < 0.001 && sim.delivered > 0;
    const moreLoads = returning && sim.phase === "drive";
    const text =
      sim.phase === "loading"
        ? "Combina descarcă în remorcă"
        : sim.phase === "unloading"
          ? "Descărcare la depozit"
          : sim.phase === "park"
            ? "Recolta e la depozit · întoarce-te la atelier"
            : moreLoads
              ? `Mai sunt ${sim.total - sim.delivered} saci · întoarce-te la combină`
              : sim.area === "road" && sim.load > 0
                ? "Du recolta la depozit"
                : sim.area === "road"
                  ? "Mergi la combina de pe parcelă"
                  : sim.load >= sim.capacity - 0.01
                    ? "Mergi înainte spre depozit"
                    : sim.facing < 0
                      ? "Întoarce tractorul lângă combină"
                      : sim.aligned
                        ? "Oprește sub tubul combinei"
                        : "Apropie remorca de combină";
    host.querySelector(".farm-task b")!.textContent = text;
    host.querySelector(".farm-task span")!.textContent =
      sim.phase === "park"
        ? "Revino la atelier cu remorca goală și decupleaz-o."
        : moreLoads
          ? "Intrarea pe parcelă este automată."
          : sim.area === "road" && sim.load < 0.01
            ? "Continuă drumul; intrarea pe parcelă este automată."
            : sim.area === "field" && sim.load > 0
              ? "Continuă spre dreapta; ieșirea spre fermă este automată."
              : markerOffset
                ? "Oprește remorca pe zona hașurată și folosește butonul afișat."
                : "Oprește pe zona hașurată și folosește butonul afișat.";
    host.querySelector(".shuttle-load")!.textContent =
      `Combină ${sim.combineTank.toFixed(1)} · Remorcă ${sim.load.toFixed(1)}/${sim.capacity} · Depozit ${sim.delivered.toFixed(0)}/${sim.total}`;
    action.disabled = true;
    coupleButton.hidden = !(sim.phase === "park" && sim.atWorkshop);
    coupleButton.disabled = paused || !sim.stopped;
    coupleButton.innerHTML = '<span class="shuttle-key">Q · </span>Decuplează remorca';
    const nearPipe =
      sim.area === "field" &&
      sim.phase === "drive" &&
      Math.abs(sim.x - sim.loadingX) < 8 &&
      sim.load < sim.capacity - 0.01 &&
      sim.combineTank > 0.01;
    pipeButton.hidden = !nearPipe;
    pipeButton.disabled = paused;
    pipeButton.innerHTML = `<span class="shuttle-key">O · </span>${sim.pipeOpen ? "Retrage tubul" : "Deschide tubul"}`;
    const canUnload =
      sim.phase === "drive" &&
      sim.stopped &&
      ((sim.area === "field" &&
        sim.aligned &&
        sim.auger > 0.99 &&
        sim.load < sim.capacity - 0.01 &&
        sim.combineTank > 0.01) ||
        (sim.atDepot && sim.load > 0));
    unloadButton.hidden = !canUnload;
    unloadButton.disabled = paused;
    unloadButton.innerHTML = `<span class="shuttle-key">I · </span>${sim.area === "field" ? "Încarcă remorca" : "Descarcă la depozit"}`;
    turn.disabled = paused || sim.phase === "loading" || sim.phase === "unloading" || sim.phase === "finished";
    const direction = host.querySelector<HTMLElement>(".shuttle-direction")!;
    direction.hidden = !returning || paused || (sim.canAct && sim.phase === "park");
    direction.textContent =
      returning && sim.facing === 1
        ? "\u00centoarce tractorul \u00b7 T"
        : sim.phase === "park"
          ? "\u2190 Atelier \u00b7 du remorca \u00eenapoi"
          : `\u2190 Parcela recoltat\u0103 \u00b7 mai sunt ${sim.total - sim.delivered} saci`;
    const nearTarget = targetX !== undefined && Math.abs(sim.x - targetX) < targetRadius + 2;
    const prompt =
      sim.phase === "park" && sim.canAct
        ? { key: "Q", text: "Decupleaz\u0103 remorca" }
        : canUnload
          ? { key: "I", text: sim.area === "field" ? "\u00cencarc\u0103 remorca" : "Descarc\u0103 recolta" }
          : nearPipe && !sim.pipeOpen
            ? { key: "O", text: "Deschide tubul combinei" }
            : nearTarget && sim.area === "field" && sim.load < 0.01
              ? {
                  key: "",
                  text: !sim.stopped
                    ? "Opre\u0219te pe marcaj"
                    : sim.x < targetX!
                      ? "\u00cenainte spre marcaj"
                      : "\u00cenapoi spre marcaj",
                }
              : null;
    hint.hidden = paused || !prompt;
    hint.querySelector("kbd")!.textContent = prompt?.key ?? "";
    hint.querySelector("kbd")!.hidden = !prompt?.key;
    hint.querySelector("span")!.textContent = prompt?.text ?? "";
    hint.style.left = "50%";
    hint.style.top = "35%";
    host.querySelector(".shuttle-speed")!.textContent = `${Math.round(Math.abs(sim.speed) * 3.6)} km/h`;
    const overlay = host.querySelector<HTMLElement>(".farm-play-overlay")!;
    overlay.hidden = sim.phase !== "finished";
    if (sim.phase === "finished") {
      if (!attempted) {
        attempted = true;
        saved = save();
      }
      overlay.querySelector("h3")!.textContent = saved ? "Recolta este în depozit" : "Salvarea nu a reușit";
      overlay.querySelector("p")!.textContent = saved
        ? practice
          ? "Probă finalizată. Depozitul rămâne neschimbat."
          : `${sim.total} saci au fost adăugați în depozit. Vinde recolta la moară pentru bani.`
        : "Apasa Înapoi la comenzi pentru a reincerca.";
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    abort.abort();
    resize.disconnect();
    clear();
  };
}
