import { WheatDelivery, WHEAT_COURSE, deliveryGround } from "../engine/wheat-delivery";
import { WorldView } from "./render";
import { drawFarmBarn } from "./farm-buildings";
import { CROP_SALE_PRICE, CROPS, type CropId } from "../engine/farm-cycle";
import { pickupSticker } from "./pickup-stickers";

export function wheatSack(x: number, y: number, angle = 0, crop: CropId = "wheat") {
  return `<g transform="translate(${x} ${y}) rotate(${angle})" stroke="#55412b" stroke-width="2"><path d="M-11-31l2-8h14l3 8q13 19 9 27q-17 9-34 0q-5-12 6-27Z" fill="${crop === "corn" ? "#e4c765" : crop === "sunflower" ? "#c1b180" : "#dbc189"}"/><path d="M-10-31h19M-3-23v17m0-13l-5-4m5 9l6-5m-6 11l-6-4" fill="none"/><path d="M-7-37h12" stroke="#9c6b38"/></g>`;
}
/** Bed behind the cab, two visible wheels, paper outline: the same ink language as drawn cars. */
import type { PickupOptions } from "../engine/workshop-save";
export type { PickupOptions };
export function pickupArt(wheel: number, cargo = "", options?: PickupOptions) {
  const body = options?.color === "blue" ? "#65a8be" : options?.color === "green" ? "#78a96c" : "#ef7950";
  const sticker =
    options?.sticker && options.sticker !== "none"
      ? `<g class="pickup-sticker-art" transform="translate(${options.stickerX ?? 33} ${options.stickerY ?? -49}) rotate(${options.stickerAngle ?? 0}) scale(${options.stickerScale ?? 1}) translate(-18 -13)">${pickupSticker(options.sticker)}</g>`
      : "";
  const tyre = (x: number) =>
    `<g transform="translate(${x} -21)"><circle r="24" fill="#17150f" stroke="#fbf6ea" stroke-width="4"/><g transform="rotate(${wheel})" fill="#fbf6ea" stroke="#17150f" stroke-width="3"><circle r="14"/><path d="M0-14v28M-14 0h28"/><circle r="5" fill="#ef7950"/></g></g>`;
  return `<g stroke="#17150f" stroke-width="3" stroke-linejoin="round"><path d="M-113-31v-42H-3v-46h59l26 45 56 8 6 35H-113Z" fill="${body}" stroke="#fbf6ea" stroke-width="10"/><path d="M-113-31v-42H-3v-46h59l26 45 56 8 6 35H-113Z" fill="${body}"/><path d="M8-109h40l20 34H8Z" fill="#acd5cf"/><path d="M-3-73v42M74-74v43M8-61h12" fill="none"/><path d="M125-63h17v14h-17Z" fill="#ffe198"/>${cargo}<path d="M-113-61H-4v29h-109Z" fill="${body}"/><path d="M-105-51h94M-105-41h94" stroke="#fff6dd" opacity=".45" stroke-width="2"/>${options?.extended ? '<path d="M-113-61v-18h109v18M-113-71H-4" fill="none" stroke="#614c34" stroke-width="4"/>' : ""}${sticker}<path d="M-118-30h17M129-30h18" stroke="#fbf6ea" stroke-width="8"/>${tyre(-75)}${tyre(100)}</g>`;
}

export function playWheatDelivery(
  root: HTMLElement,
  capacity: number,
  back: () => void,
  save: (delivered: number) => boolean,
  practice = false,
  crop: CropId = "wheat",
  options?: PickupOptions,
) {
  const cropName = CROPS.find((c) => c.id === crop)!.name;
  const sack = (x: number, y: number, angle = 0) => wheatSack(x, y, angle, crop);
  let sim = new WheatDelivery(capacity),
    paused = false,
    frame = 0,
    last: number | undefined,
    closed = false,
    saved = false,
    attempted = false;
  const abort = new AbortController(),
    keys = new Set<string>(),
    pointers = new Map<number, number>();
  root.innerHTML = `<section class="wheat-run"><canvas></canvas><svg class="wheat-art" aria-label="Camioneta cu ${cropName}, pe drumul spre moară"></svg><header><button data-back>← Comenzi</button><div><small>FERMĂ → SAT</small><b>Recolta pentru moară</b></div><button data-pause>Pauză</button></header><div class="wheat-status" role="status"></div><div class="wheat-notice" role="status"></div><div class="wheat-prompt"></div><footer><button data-drive="-1" aria-label="Mergi înapoi">◀</button><button data-drive="1" aria-label="Accelerează">▶</button><button data-brake>Frână</button><button data-action>Încarcă sacii · E</button><b data-speed></b></footer><div class="wheat-result" hidden><article><h2>Recolta a ajuns la moară</h2><p></p><button data-done>Înapoi la comenzi</button><button data-retry>Reîncearcă traseul</button></article></div></section>`;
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
  view.setCourse(WHEAT_COURSE);
  const clear = () => {
    keys.clear();
    pointers.clear();
  };
  const pause = () => {
    paused = !paused;
    clear();
    host.querySelector("[data-pause]")!.textContent = paused ? "Continuă" : "Pauză";
  };
  const action = () => {
    if (!paused) sim.action();
  };
  host.querySelector<HTMLButtonElement>("[data-back]")!.onclick = back;
  host.querySelector<HTMLButtonElement>("[data-pause]")!.onclick = pause;
  host.querySelector<HTMLButtonElement>("[data-action]")!.onclick = action;
  host.querySelector<HTMLButtonElement>("[data-done]")!.onclick = () => {
    if (!saved) saved = save(sim.onboard);
    if (saved) back();
  };
  host.querySelector<HTMLButtonElement>("[data-retry]")!.onclick = () => {
    if (saved) return;
    sim = new WheatDelivery(capacity);
    attempted = false;
    clear();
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
    // RAF timestamps belong to the start of the frame, which can precede
    // performance.now() at mission creation. Start with a zero-length frame.
    const dt = last === undefined ? 0 : Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    if (!paused)
      sim.step(
        dt,
        (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
          (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0) +
          [...pointers.values()].reduce((a, b) => a + b, 0),
        keys.has("Space"),
      );
    const w = view.w,
      h = view.h,
      ppm = w < 700 ? 25 : Math.min(44, w / 29),
      ground = h * 0.75;
    const rear = deliveryGround(sim.x - 1.6),
      front = deliveryGround(sim.x + 2.1),
      angle = Math.atan2(front - rear, 3.7),
      elevation = rear + 1.6 * Math.sin(angle) - 3 / 47;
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
    const truckScale = ppm / 47;
    const delivered =
      sim.phase === "unload" || sim.phase === "finished"
        ? Math.min(sim.onboard, Math.floor((sim.timer / 2.5) * sim.onboard))
        : 0;
    const sacks = sim.bags
      .map((b, i) =>
        b.droppedX !== null || i < delivered
          ? ""
          : sack(
              -91 + (i % 3) * 32 + Math.max(-12, Math.min(12, b.offset * 18)),
              -52 -
                Math.floor(i / 3) * 25 -
                Math.min(32, b.bounce * 32) -
                (sim.phase === "load" ? Math.max(0, 1 - (sim.timer - (i + 1) * 0.45) / 0.4) * 50 : 0),
              Math.max(-8, Math.min(8, b.offset * 8)),
            ),
      )
      .join("");
    const dropped = sim.bags
      .filter((b) => b.droppedX !== null)
      .map((b) => {
        const x = b.droppedX! * ppm,
          y = deliveryGround(b.droppedX!) * ppm - (1 - b.fall) * 1.5 * ppm;
        return `<g transform="translate(${x} ${y}) scale(${truckScale})">${sack(0, 0, 15)}</g>`;
      })
      .join("");
    const stack = Array.from(
      { length: delivered },
      (_, i) =>
        `<g transform="translate(${137 * ppm + (i % 3) * 23 * truckScale} ${-Math.floor(i / 3) * 33 * truckScale}) scale(${truckScale})">${sack(0, 0)}</g>`,
    ).join("");
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = `<g transform="translate(${ox} ${oy})">${dropped}${stack}<g transform="translate(${sim.x * ppm} ${elevation * ppm}) rotate(${(angle * 180) / Math.PI}) scale(${truckScale})"><path d="M140-60l190-55v105Z" fill="#fff0ad" opacity=".28"/>${pickupArt((((sim.x * 47) / 24) * 180) / Math.PI, sacks, options)}</g></g>`;

    const task =
      sim.phase === "load"
        ? `Încarcă ${cropName.toLocaleLowerCase("ro")} la hambar`
        : sim.phase === "unload"
          ? "Descărcăm sacii la moară"
          : sim.phase === "finished"
            ? "Livrare încheiată"
            : `Moară → ${Math.max(0, Math.round(140 - sim.x))} m`;
    host.querySelector(".wheat-status")!.textContent =
      `${task} · ${cropName} · ${sim.onboard}/${capacity} saci${practice ? " · Probă" : ""}`;
    const nearest = sim.bags
      .filter((b) => b.droppedX !== null)
      .sort((a, b) => Math.abs(a.droppedX! - sim.x) - Math.abs(b.droppedX! - sim.x))[0];
    host.querySelector(".wheat-notice")!.textContent =
      sim.noticeTime > 0
        ? sim.notice
        : sim.phase === "drive" && sim.onboard === 0 && nearest
          ? `Recupereaz\u0103 sacii ${nearest.droppedX! < sim.x ? "\u2190" : "\u2192"} \u00b7 ${Math.round(Math.abs(nearest.droppedX! - sim.x))} m`
          : sim.phase === "drive" && sim.gust < -0.7
            ? "Rafală de vânt · încetinește și protejează sacii"
            : "";
    const label =
      sim.phase === "load"
        ? sim.timer
          ? "Se încarcă…"
          : "Încarcă sacii · E"
        : sim.nearby
          ? "Recuperează sacul · E"
          : sim.x > 133
            ? "Descarcă la moară · E"
            : "Condu cu grijă";
    const button = host.querySelector<HTMLButtonElement>("[data-action]")!;
    button.textContent = label;
    button.disabled = paused || !sim.canAct || (sim.phase === "load" && sim.timer > 0);
    host.querySelector(".wheat-prompt")!.textContent =
      sim.canAct && !paused ? label : sim.nearby && !sim.stopped ? "Oprește pentru a recupera sacul" : "";
    host.querySelector("[data-speed]")!.textContent = `${Math.round(Math.abs(sim.speed) * 3.6)} km/h`;
    const result = host.querySelector<HTMLElement>(".wheat-result")!;
    result.hidden = sim.phase !== "finished";
    if (sim.phase === "finished") {
      if (!attempted) {
        attempted = true;
        saved = save(sim.onboard);
      }
      result.querySelector("p")!.textContent = saved
        ? `${sim.onboard}/${capacity} saci livrați. ${practice ? "Probă finalizată, fără consum de recoltă." : `Ai primit ${sim.onboard * CROP_SALE_PRICE[crop]} monede. ${capacity - sim.onboard} saci pierduți.`}`
        : "Salvarea nu a reușit. Apasă Înapoi la comenzi pentru a reîncerca.";
      result.querySelector<HTMLButtonElement>("[data-retry]")!.hidden = saved;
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
