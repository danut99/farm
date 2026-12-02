import { WheatDelivery, WHEAT_COURSE, deliveryGround } from "../engine/wheat-delivery";
import { WorldView } from "./render";
import { drawFarmBarn, drawNeighbourFarm } from "./farm-buildings";
import { tractorScene, farmToolArt, rearHitch, implementPlacement } from "./tractor-art";

export const BALE_DELIVERY_COURSE = {
  ...WHEAT_COURSE,
  theme: { sky: "#a8bbc2", far: "#7c9da2", ground: "#519c77", sun: "#f4dfaa" },
  weather: { rain: 0.2, wind: -0.2, gust: 0.1 },
  landmarks: WHEAT_COURSE.landmarks?.filter((l) => l.type !== "mill" && l.type !== "sign"),
};

/** Village delivery follows the pickup's road, with a sunny day and a neighbouring farm. */
export function playBaleDelivery(
  root: HTMLElement,
  back: () => void,
  save: () => boolean,
  practice = false,
  remaining: () => number = () => 0,
) {
  const sim = new WheatDelivery(3),
    abort = new AbortController(),
    keys = new Set<string>(),
    pointers = new Map<number, number>();
  let paused = false,
    closed = false,
    saved = false,
    attempted = false,
    frame = 0,
    last: number | undefined,
    wheelTravel = 0;
  root.innerHTML = `<section class="wheat-run"><canvas></canvas><svg class="wheat-art" aria-label="Tractorul cu baloți pe drumul spre ferma vecină"></svg><header><button data-back>← Comenzi</button><div><small>FERMĂ → SAT</small><b>Baloți pentru ferma vecină</b></div><button data-pause>Pauză</button></header><div class="wheat-status" role="status"></div><div class="wheat-prompt"></div><footer><button data-drive="-1" aria-label="Mergi înapoi">◀</button><button data-drive="1" aria-label="Accelerează">▶</button><button data-brake>Frână</button><button data-action>Încarcă baloții · E</button><b data-speed></b></footer><div class="wheat-result" hidden><article><h2>Baloții au ajuns la fermă!</h2><p></p><button data-done>Înapoi la comenzi</button></article></div></section>`;
  const host = root.querySelector<HTMLElement>(".wheat-run")!,
    canvas = host.querySelector("canvas")!,
    svg = host.querySelector("svg")!;
  const view = new WorldView(canvas, {
    finishFlag: false,
    distanceSigns: false,
    sceneryExclusion: [
      { x: 0, w: 17 },
      { x: 133, w: 17 },
      { x: 51, w: 11 },
    ],
  });
  view.setCourse(BALE_DELIVERY_COURSE);
  const template = document.createElement("template");
  template.innerHTML = tractorScene(null, "#e76645", true, false, "t18");
  const tractor = template.content.querySelector(".farm-tractor-vector")!.outerHTML,
    mount = implementPlacement("t18", "trailer", false);
  const clear = () => {
    keys.clear();
    pointers.clear();
  };
  const action = () => {
    if (!paused) sim.action();
  };
  const pause = () => {
    paused = !paused;
    clear();
    host.querySelector("[data-pause]")!.textContent = paused ? "Continuă" : "Pauză";
  };
  host.querySelector<HTMLButtonElement>("[data-back]")!.onclick = back;
  host.querySelector<HTMLButtonElement>("[data-pause]")!.onclick = pause;
  host.querySelector<HTMLButtonElement>("[data-action]")!.onclick = action;
  host.querySelector<HTMLButtonElement>("[data-done]")!.onclick = () => {
    if (!saved) saved = save();
    if (saved) back();
  };
  host.querySelectorAll<HTMLButtonElement>("[data-drive]").forEach((b) => {
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, Number(b.dataset.drive));
    };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = (e) => pointers.delete(e.pointerId);
  });
  const brake = host.querySelector<HTMLButtonElement>("[data-brake]")!;
  brake.onpointerdown = (e) => {
    brake.setPointerCapture(e.pointerId);
    keys.add("Space");
  };
  brake.onpointerup = brake.onpointercancel = brake.onlostpointercapture = () => keys.delete("Space");
  window.addEventListener(
    "keydown",
    (e) => {
      if (!["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "KeyE", "Escape"].includes(e.code)) return;
      e.preventDefault();
      if (e.code === "KeyE") {
        if (!e.repeat) action();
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
  const resize = new ResizeObserver(() => view.resize());
  resize.observe(host);
  view.resize();
  const loop = (now: number) => {
    if (closed) return;
    const dt = last === undefined ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const previousX = sim.x;
    if (!paused)
      sim.step(
        dt,
        (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
          (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0) +
          [...pointers.values()].reduce((a, b) => a + b, 0),
        keys.has("Space"),
      );
    wheelTravel += (sim.x - previousX) / 0.0101;
    // The bales are secured to the trailer; they cannot fall like loose sacks.
    for (const b of sim.bags) {
      b.droppedX = null;
      b.offset = 0;
      b.velocity = 0;
      b.bounce = 0;
      b.vertical = 0;
    }
    const w = view.w,
      h = view.h,
      ppm = w < 700 ? 25 : Math.min(44, w / 29),
      ground = h * 0.75;
    // Match the tractor and trailer wheel contacts to the road independently,
    // keeping the trailer attached at its hitch as the slope changes.
    const unit = 0.0101;
    let angle = 0,
      elevation = 0;
    for (let n = 0; n < 10; n++) {
      const rearX = sim.x + (111 * Math.cos(angle) + 69 * Math.sin(angle)) * unit;
      const frontX = sim.x + (317 * Math.cos(angle) + 45 * Math.sin(angle)) * unit;
      const rearLocal = (111 * Math.sin(angle) - 69 * Math.cos(angle) + 69) * unit;
      const frontLocal = (317 * Math.sin(angle) - 45 * Math.cos(angle) + 45) * unit;
      elevation = deliveryGround(rearX) - rearLocal;
      angle -= (elevation + frontLocal - deliveryGround(frontX)) / (206 * unit);
    }
    let trailerAngle = angle;
    const pivotY = elevation + (mount.y - 404) * unit * Math.cos(angle);
    for (let n = 0; n < 8; n++) {
      const axleX = sim.x - 207 * unit * Math.cos(trailerAngle);
      const error =
        pivotY + (-207 * Math.sin(trailerAngle) + 20 * Math.cos(trailerAngle) + 40) * unit - deliveryGround(axleX);
      const derivative = (-207 * Math.cos(trailerAngle) - 20 * Math.sin(trailerAngle)) * unit;
      if (Math.abs(derivative) < 0.001) break;
      trailerAngle = Math.max(-0.7, Math.min(0.7, trailerAngle - error / derivative));
    }
    view.ppm = ppm;
    view.cam.x = sim.x;
    view.cam.y = elevation;
    view.anchor = 0.75;
    view.draw(paused ? 0 : dt);
    const ox = w / 2 - sim.x * ppm,
      oy = ground - elevation * ppm,
      ctx = view.ctx;
    ctx.setTransform(view.dpr * ppm, 0, 0, view.dpr * ppm, view.dpr * ox, view.dpr * oy);
    ctx.save();
    ctx.translate(7, -0.12);
    drawFarmBarn(ctx);
    ctx.restore();
    ctx.strokeStyle = "#17150f";
    ctx.lineWidth = 0.07;
    ctx.fillStyle = "#bb8654";
    ctx.fillRect(52, -0.08, 9, 0.22);
    ctx.strokeRect(52, -0.08, 9, 0.22);
    ctx.beginPath();
    ctx.moveTo(52, -0.8);
    ctx.lineTo(61, -0.8);
    for (let x = 52; x <= 61; x += 1.5) {
      ctx.moveTo(x, -1);
      ctx.lineTo(x, 0);
    }
    ctx.stroke();
    ctx.save();
    ctx.translate(139, -0.12);
    drawNeighbourFarm(ctx);
    ctx.save();
    ctx.translate(6.6, -0.2);
    ctx.fillStyle = "#fff9e8";
    ctx.strokeStyle = "#293b31";
    ctx.lineWidth = 0.07;
    ctx.fillRect(-0.65, -0.65, 1.3, 0.55);
    ctx.strokeRect(-0.65, -0.65, 1.3, 0.55);
    ctx.fillStyle = "#47534b";
    ctx.fillRect(-0.45, -0.62, 0.35, 0.3);
    ctx.fillRect(0.12, -0.62, 0.3, 0.25);
    ctx.fillStyle = "#fff9e8";
    ctx.fillRect(0.5, -0.78, 0.42, 0.42);
    ctx.strokeRect(0.5, -0.78, 0.42, 0.42);
    ctx.beginPath();
    ctx.moveTo(-0.45, -0.1);
    ctx.lineTo(-0.45, 0.2);
    ctx.moveTo(0.4, -0.1);
    ctx.lineTo(0.4, 0.2);
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = "#765635";
    ctx.lineWidth = 0.09;
    ctx.beginPath();
    for (let x = 4.4; x <= 9; x += 1.1) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, -1);
    }
    ctx.moveTo(4.4, -0.3);
    ctx.lineTo(9, -0.3);
    ctx.moveTo(4.4, -0.75);
    ctx.lineTo(9, -0.75);
    ctx.stroke();
    ctx.restore();
    const scale = ppm * 0.0101,
      delivered =
        sim.phase === "unload" || sim.phase === "finished" ? Math.min(3, Math.floor((sim.timer / 2.5) * 3)) : 0;
    const cargo = Array.from(
      { length: Math.max(0, sim.onboard - delivered) },
      (_, i) =>
        `<g transform="translate(${-277 + i * 60} -37)"><path d="M0-22h15q23 1 23 22T15 22H0Z" fill="#b99b51" stroke="#725f38" stroke-width="2.5"/><circle r="23" fill="#dfc373" stroke="#725f38" stroke-width="3"/><path d="M-14 0q0-15 14-15T14 0 0 14q-10 0-10-10T0-4" fill="none" stroke="#9e8244" stroke-width="2.5"/></g>`,
    ).join("");
    const stacked = Array.from(
      { length: delivered },
      (_, i) =>
        `<g transform="translate(${(135 + i * 0.6) * ppm} ${-0.28 * ppm}) scale(${ppm / 47})"><circle r="13" fill="#dfc373" stroke="#725f38" stroke-width="2"/><path d="M-7 0a7 7 0 1 1 7 7a4 4 0 1 1 4-4" fill="none" stroke="#9e8244" stroke-width="2"/></g>`,
    ).join("");
    const stopMarker =
      sim.phase === "drive"
        ? `<g pointer-events="none"><defs><pattern id="bale-stop-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#cbd1ca" fill-opacity=".7"/><rect width="5" height="12" fill="#77877e" fill-opacity=".7"/></pattern></defs><path d="M${136 * ppm} -5H${144 * ppm}l12 12H${136 * ppm - 12}Z" fill="url(#bale-stop-hatch)" stroke="#52675d" stroke-width="1.5"/><text x="${140 * ppm}" y="22" text-anchor="middle" fill="#365342" stroke="#fff2c6" stroke-width="3" paint-order="stroke" font-size="11" font-weight="900">OPREȘTE TRACTORUL · DESCARCĂ</text></g>`
        : "";
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<g transform="translate(${ox} ${oy})">${stopMarker}${stacked}<g transform="translate(${sim.x * ppm} ${elevation * ppm}) rotate(${(angle * 180) / Math.PI}) scale(${scale}) translate(-439 -404)" stroke="#203b35" stroke-width="3" stroke-linejoin="round">${rearHitch("t18", "trailer", 439, mount.y, 340)}<g transform="translate(439 ${mount.y}) rotate(${((trailerAngle - angle) * 180) / Math.PI})">${farmToolArt("trailer", "t18")}${cargo}</g>${tractor}</g></g>`;
    svg.querySelectorAll<SVGGElement>(".farm-wheel-spin").forEach((wheel) => {
      const radius = Number(wheel.parentElement?.getAttribute("data-radius")) || 69;
      wheel.style.animation = "none";
      wheel.setAttribute("transform", `rotate(${((wheelTravel / radius) * 180) / Math.PI})`);
    });
    const label =
      sim.phase === "load"
        ? sim.timer
          ? "Se încarcă…"
          : "Încarcă baloții · E"
        : sim.phase === "unload"
          ? "Descărcăm baloții"
          : sim.phase === "finished"
            ? "Livrare încheiată"
            : sim.x > 136 && sim.x < 144
              ? sim.stopped
                ? "Descarcă la fermă · E"
                : "Oprește pe marcaj"
              : sim.x >= 144
                ? "Întoarce-te la marcaj"
                : "Condu spre ferma vecină";
    host.querySelector(".wheat-status")!.textContent =
      `${label} · ${sim.onboard}/3 baloți${practice ? " · Probă" : ""}`;
    const button = host.querySelector<HTMLButtonElement>("[data-action]")!;
    button.textContent = label;
    button.disabled = paused || !sim.canAct || (sim.phase === "load" && sim.timer > 0);
    host.querySelector(".wheat-prompt")!.textContent = sim.canAct && !paused ? label : "";
    host.querySelector("[data-speed]")!.textContent = `${Math.round(Math.abs(sim.speed) * 3.6)} km/h`;
    const result = host.querySelector<HTMLElement>(".wheat-result")!;
    result.hidden = sim.phase !== "finished";
    if (sim.phase === "finished") {
      if (!attempted) {
        attempted = true;
        saved = save();
      }
      result.querySelector("p")!.textContent = saved
        ? practice
          ? `Probă finalizată · fără consum sau recompensă. În hambar: ${remaining()} baloți.`
          : `Ai livrat 3 baloți · +180 monede. În hambar au rămas ${remaining()} baloți.`
        : "Salvarea nu a reușit. Apasă Înapoi la comenzi pentru a reîncerca.";
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => {
    closed = true;
    cancelAnimationFrame(frame);
    abort.abort();
    resize.disconnect();
    clear();
  };
}
