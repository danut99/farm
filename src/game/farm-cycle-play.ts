import { FarmHarvest, FarmDelivery, GRAIN_PRICE, CROPS, type CropId } from "../engine/farm-cycle";
import { farmVista } from "./farm-vista";
import { combineArt, HEADERS } from "./combine-art";

export type FarmCycleJob = "small" | "large" | "delivery" | "shuttle-small" | "shuttle-large";
export type ShuttleTractor = "t18" | "t40";
/** Standalone farm activities share touch/keyboard controls and clean up on exit. */
export function playFarmCycle(
  root: HTMLElement,
  job: Exclude<FarmCycleJob, "shuttle-small" | "shuttle-large">,
  loaded: number,
  route: number,
  back: () => void,
  save: (delivered: number) => boolean,
  crop: CropId = "wheat",
) {
  const harvest = job === "delivery" ? null : new FarmHarvest(job);
  const delivery = job === "delivery" ? new FarmDelivery(loaded, route) : null;
  const sim = (harvest ?? delivery)!;
  let reelRotation = 0;
  let mountedHeader: CropId | null = null;
  const requiredHeader: CropId = crop === "sunflower" ? "wheat" : crop;
  let chosenHeader: CropId = requiredHeader;
  const controller = new AbortController();
  const keys = new Set<string>(),
    pointers = new Map<number, number>();
  let last = performance.now(),
    frame = 0,
    stopped = false,
    paused = false,
    paid = false,
    attempted = false,
    camera = 0;
  root.innerHTML = `<section class="farm-play farm-cycle-play"><header><button class="cycle-back" type="button">Comenzi</button><div><small>COOPERATIVA LIVEZII · UTILAJE ÎMPRUMUTATE</small><h2>${harvest ? "Strângem prima recoltă" : "Grâne pentru moară"}</h2></div><button class="cycle-pause" type="button">Pauză</button></header><div class="farm-task"><div><b role="status"></b><span></span></div><strong class="cycle-count"></strong></div><div class="farm-play-scene"><svg viewBox="0 0 1000 430" role="img" aria-label="${harvest ? "Câmp cu grâu și stație de descărcare" : "Drumul recoltei spre moară"}"><rect width="1000" height="430" fill="#d9ead2"/><circle cx="840" cy="65" r="35" fill="#ffe29d"/><path d="M0 220Q180 75 400 190T1000 175V430H0Z" fill="#a9c88d"/><g class="cycle-world"></g></svg><div class="farm-play-overlay" hidden><div><h3></h3><p></p><button class="cycle-save" type="button">Înapoi la comenzi</button></div></div></div><footer><div class="farm-drive-buttons"><button data-cycle-drive="-1" type="button">◀<small>Înapoi</small></button><button data-cycle-drive="1" type="button">▶<small>Înainte</small></button></div><button class="cycle-action pill" type="button"></button><button class="cycle-brake pill" type="button">Frână · Space</button><b class="cycle-speed"></b></footer></section>`;
  const host = root.querySelector<HTMLElement>(".farm-cycle-play")!,
    world = host.querySelector(".cycle-world")!;
  if (harvest) host.querySelector<HTMLButtonElement>(".cycle-save")!.textContent = "Continuă misiunea";
  const svg = host.querySelector("svg")!,
    scene = host.querySelector<HTMLElement>(".farm-play-scene")!;
  svg.querySelectorAll(":scope > rect, :scope > circle, :scope > path").forEach((n) => n.remove());
  const backdrop = document.createElementNS("http://www.w3.org/2000/svg", "g");
  backdrop.innerHTML = farmVista(job).split('<g transform="translate(80 300)"')[0];
  svg.insertBefore(backdrop, world);
  const landmarks = farmVista(job, false);
  let viewport = 1000;
  const resize = new ResizeObserver(() => {
    viewport = Math.max(280, (scene.clientWidth / Math.max(1, scene.clientHeight)) * 430);
    svg.setAttribute("viewBox", `0 0 ${viewport} 430`);
  });
  resize.observe(scene);
  const task = host.querySelector(".farm-task b")!,
    advice = host.querySelector(".farm-task span")!;
  const action = host.querySelector<HTMLButtonElement>(".cycle-action")!,
    overlay = host.querySelector<HTMLElement>(".farm-play-overlay")!;
  const headerControls = document.createElement("div");
  headerControls.className = "harvest-header-controls";
  if (harvest) {
    headerControls.innerHTML =
      '<label>Heder <select aria-label="Alege hederul"></select></label><button type="button" class="header-couple">Montează · H</button><span role="status"></span>';
    const select = headerControls.querySelector<HTMLSelectElement>("select")!;
    for (const item of HEADERS) {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.name;
      select.append(option);
    }
    select.value = requiredHeader;
    select.onchange = () => {
      chosenHeader = select.value as CropId;
    };
    host.querySelector("footer")!.before(headerControls);
  }
  host.append(overlay);
  const summon = document.createElement("button");
  summon.type = "button";
  summon.className = "cycle-summon pill";
  summon.textContent = "Cheamă remorca · R";
  summon.hidden = !harvest;
  summon.onclick = () => {
    if (!paused) harvest?.callTrailer();
  };
  action.after(summon);
  const clear = () => {
    keys.clear();
    pointers.clear();
  };
  const perform = () => {
    if (paused) return;
    if (harvest && mountedHeader === requiredHeader) harvest.action();
    if (delivery) delivery.action();
  };
  const couple = () => {
    if (!harvest || paused || Math.abs(harvest.speed) >= 0.2 || harvest.lowered) return;
    if (mountedHeader) {
      mountedHeader = null;
    } else {
      mountedHeader = chosenHeader;
    }
  };
  headerControls.querySelector<HTMLButtonElement>(".header-couple")?.addEventListener("click", couple);
  const pauseButton = host.querySelector<HTMLButtonElement>(".cycle-pause")!;
  const pause = () => {
    paused = !paused;
    clear();
    pauseButton.textContent = paused ? "Continuă" : "Pauză";
  };
  pauseButton.onclick = pause;
  host.querySelector<HTMLButtonElement>(".cycle-back")!.onclick = back;
  action.onclick = perform;
  host.querySelector<HTMLButtonElement>(".cycle-save")!.onclick = () => {
    if (!paid && sim.finished) paid = save(delivery?.remaining ?? 0);
    if (paid || !sim.finished) back();
  };
  host.querySelectorAll<HTMLButtonElement>("[data-cycle-drive]").forEach((button) => {
    button.onpointerdown = (e) => {
      if (paused) return;
      button.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, Number(button.dataset.cycleDrive));
      e.preventDefault();
    };
    button.onpointerup =
      button.onpointercancel =
      button.onlostpointercapture =
        (e) => {
          pointers.delete(e.pointerId);
        };
  });
  const brake = host.querySelector<HTMLButtonElement>(".cycle-brake")!;
  brake.onpointerdown = (e) => {
    brake.setPointerCapture(e.pointerId);
    keys.add("Space");
  };
  brake.onpointerup = brake.onpointercancel = brake.onlostpointercapture = () => keys.delete("Space");
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        !["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space", "KeyE", "KeyR", "KeyH", "Escape"].includes(e.code) ||
        e.target instanceof HTMLSelectElement
      )
        return;
      e.preventDefault();
      if (e.repeat && ["KeyE", "KeyR", "KeyH", "Escape"].includes(e.code)) return;
      if (e.code === "KeyH") couple();
      else if (e.code === "KeyR") {
        if (!paused) harvest?.callTrailer();
      } else if (e.code === "KeyE") perform();
      else if (e.code === "Escape") pause();
      else keys.add(e.code);
    },
    { signal: controller.signal },
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), { signal: controller.signal });
  const blur = () => {
    if (!paused) pause();
  };
  window.addEventListener("blur", blur, { signal: controller.signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) blur();
    },
    { signal: controller.signal },
  );
  const sign = (x: number, text: string) =>
    `<g transform="translate(${x * 16} 315)" stroke="#304b36" stroke-width="3"><path d="M0 0v-75"/><rect x="-68" y="-98" width="136" height="30" rx="5" fill="#fff0c0"/><text y="-78" text-anchor="middle" stroke="none" fill="#304b36" font-size="11" font-weight="800">${text}</text></g>`;
  const loop = (now: number) => {
    if (stopped || !host.isConnected) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    const direction =
      (keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0) -
      (keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0) +
      [...pointers.values()].reduce((a, b) => a + b, 0);
    if (!paused) sim.step(dt, direction, keys.has("Space"));
    camera = sim.x * 16 - viewport * 0.5;
    world.setAttribute("transform", `translate(${-camera} 0)`);
    const end = sim.end,
      y = 315 + (delivery?.ground(sim.x) ?? 0) * 16;
    let scenery = landmarks + `<path d="M0 315`;
    for (let x = 0; x < end + 20; x += 0.5) scenery += `L${x * 16} ${315 + (delivery?.ground(x) ?? 0) * 16}`;
    scenery += `V430H0Z" fill="#b8a377" stroke="#385b3e" stroke-width="4"/>`;
    for (let x = 8; x < end + 10; x += 2.7) {
      const gy = 315 + (delivery?.ground(x) ?? 0) * 16;
      scenery += `<path d="M${x * 16} ${gy + 30}h17m12 25h9" stroke="#a38b62" stroke-width="2"/>`;
    }
    if (delivery) {
      // Rain follows the camera window, so the storm remains dense over a long route.
      const rain = Array.from({ length: 58 }, (_, i) => {
        const x = camera + ((i * 83 + now * 0.14) % (viewport + 80)) - 40;
        const y = ((i * 47 + now * 0.19) % 390) - 30;
        return `<path d="M${x} ${y}l-18 36" stroke="#b9d1da" stroke-width="2" opacity="${0.18 + (i % 4) * 0.08}"/>`;
      }).join("");
      const flash =
        Math.sin(now * 0.0019) > 0.992
          ? `<path d="M720 18l-26 82 35-1-37 87" stroke="#edf4ed" stroke-width="7" fill="none" opacity=".8"/>`
          : "";
      scenery += `<g pointer-events="none">${rain}${flash}</g>`;
      for (const from of [24, 65, ...(route > 0 ? [100] : [])])
        for (let i = 0; i < 7; i++) {
          const x = from + i * 1.7,
            y = 315 + delivery.ground(x) * 16;
          scenery += `<path d="M${x * 16 - 6} ${y + 2}l2-7 7-4 8 6-2 5Z" fill="#899184" stroke="#4e6253" stroke-width="2"/><path d="M${x * 16 - 2} ${y - 5}l5-2" stroke="#cbd0b3" stroke-width="2"/>`;
        }
      // A lit roadside shelter is the short check-in point for the storm run.
      scenery += `<g transform="translate(864 315)" stroke="#273b3d" stroke-width="3"><path d="M-36 0v-62h72V0" fill="#465b5b"/><path d="M-45-62h90l-13-22h-64Z" fill="#263a42"/><rect x="-9" y="-50" width="18" height="18" rx="3" fill="#ffe3a0" opacity="${delivery.strapsChecked ? 1 : 0.55}"/><path d="M0-32v32"/></g>`;
      scenery += `<g transform="translate(810 310)"><ellipse rx="45" ry="7" fill="#887958"/><path d="M-40-4q35-13 80-2" stroke="#8caaa0" stroke-width="7"/><path d="M-21-7h15m9 0h14" stroke="#d1e4d5" stroke-width="2"/></g>`;
    }
    if (harvest) {
      scenery +=
        sign(harvest.trailerX, "DESCARCĂ ÎN REMORCĂ") + sign(32, CROPS.find((c) => c.id === crop)!.name.toUpperCase());
      scenery += `<g transform="translate(${harvest.trailerX * 16 - 68} 315)" stroke="#314a35" stroke-width="3"><path d="M-55-45h110v30H-55Z" fill="#5e9363"/><path d="M-49 ${-19 - Math.min(22, (harvest.stored / harvest.total) * 22)}q49-7 98 0v4h-98Z" fill="#dfb84f" stroke="none"/><circle cx="-30" cy="-10" r="12" fill="#292d27"/><circle cx="30" cy="-10" r="12" fill="#292d27"/></g>`;
      harvest.cells.forEach((cut, i) => {
        const x = (32 + ((i + 0.5) * (end - 32)) / harvest.cells.length) * 16;
        const proximity = Math.max(0, Math.min(1, (harvest.cutterX * 16 + 18 - x) / 22));
        const bend = harvest.lowered && harvest.speed > 0 ? -proximity * 22 : 0;
        const plant =
          crop === "corn"
            ? `<path d="M0 0v-112m0 65q-18-9-20-28m20 13q22-6 24-28m-24 23q-17-8-19-24" stroke="#527e3d" stroke-width="3.5" fill="none"/><ellipse cx="5" cy="-52" rx="5" ry="12" fill="#e5b83e"/><path d="M0-110l-6-10m6 10 5-12" stroke="#c6a34e" stroke-width="2"/>`
            : `<path d="M0 0v-62m0 28-5-9m5 3 5-9" stroke="#b99640" stroke-width="2.5" fill="none"/><path d="M0-60v-15" stroke="#d7aa3d" stroke-width="3"/>${Array.from({ length: 5 }, (_, n) => `<path d="M0 ${-56 - n * 4}l-5-4m5 4 5-4" stroke="#e9c360" stroke-width="2.4"/>`).join("")}`;
        scenery += cut
          ? `<path d="M${x} 314v-8m-3 5h6" stroke="#a78144" stroke-width="2"/>`
          : `<g transform="translate(${x} 315) rotate(${bend})">${plant}</g>`;
      });
    } else {
      scenery +=
        sign(17, "RALENTIZEAZĂ · LĂZI LIBERE") + sign(59, "DEAL · PĂSTREAZĂ RECOLTA") + sign(end, "MOARA · OPREȘTE");
      scenery += `<g transform="translate(${end * 16 + 60} 315)" stroke="#344733" stroke-width="3"><path d="M-40 0l10-150h60L40 0Z" fill="#f1dbad"/><path d="M-45-150l45-35 45 35Z" fill="#d67750"/><path d="M0-120v-55m0 25h75m-75 0h-75" stroke="#b69a63" stroke-width="8"/></g>`;
    }
    const tilt = delivery
      ? (Math.atan((delivery.ground(sim.x + 0.6) - delivery.ground(sim.x - 0.6)) / 1.2) * 180) / Math.PI
      : 0;
    const cargo = delivery
      ? Array.from(
          { length: delivery.remaining },
          (_, i) =>
            `<rect x="${-82 + (i % 3) * 19}" y="${-40 - Math.floor(i / 3) * 17}" width="17" height="16" rx="3" fill="#e6c47d"/>`,
        ).join("")
      : "";
    const cutting =
      !!harvest &&
      harvest.cutterX >= 32 &&
      harvest.cutterX <= harvest.end + 1 &&
      harvest.lowered &&
      mountedHeader === requiredHeader &&
      !harvest.unloading &&
      harvest.tank < harvest.capacity - 0.001 &&
      sim.speed > 0.05;
    if (cutting && !paused) reelRotation += dt * 220;
    const headlights = delivery?.lightsOn
      ? `<path d="M31-29l80-23v44Z" fill="#fff0ad" opacity=".32" stroke="none"/><circle cx="30" cy="-27" r="4" fill="#fff5bd" stroke="none"/>`
      : "";
    const vehicle = harvest
      ? combineArt(mountedHeader, !harvest.lowered, cutting ? reelRotation : sim.x * 45, {
          fill: harvest.tank / harvest.capacity,
          auger: harvest.augerOpen,
          working: cutting,
          wheelRotation: sim.x * 45,
        })
      : `${headlights}<path d="M-24-36h55v21H-30Z" fill="#d47c51"/><path d="M-15-36v-31h28v31" fill="#91c3b1"/><path d="M-35-8h-17"/><path d="M-91-27h48v18h-48Z" fill="#659262"/>${cargo}`;
    const dust =
      Math.abs(sim.speed) > 1
        ? Array.from(
            { length: 5 },
            (_, i) =>
              `<circle cx="${sim.x * 16 - 48 - i * 12}" cy="${y - 5 - ((now * 0.025 + i * 7) % 23)}" r="${3 + i}" fill="#dfc893" opacity="${0.5 - i * 0.08}"/>`,
          ).join("")
        : "";
    const intake = cutting
      ? Array.from({ length: 9 }, (_, i) => {
          const t = (now / 600 + i / 9) % 1;
          return `<path d="M${sim.x * 16 + 101 - t * 38} ${y - 37 + t * 19}l${-6 + t * 3} ${-7 + t * 5}" stroke="${crop === "corn" ? "#8da24b" : "#dbb44c"}" stroke-width="2.5" opacity="${1 - t}"/>`;
        }).join("")
      : "";
    const straw = cutting
      ? Array.from({ length: 14 }, (_, i) => {
          const t = (now / 850 + i * 0.071) % 1;
          return `<path d="M${sim.x * 16 - 77 - t * 43} ${y - 34 + t * t * 35}l-5 2" stroke="#d4b45d" stroke-width="2" opacity="${1 - t * 0.65}"/>`;
        }).join("")
      : "";
    const flow =
      harvest?.unloading && harvest.augerOpen === 1
        ? Array.from({ length: 20 }, (_, i) => {
            const t = (now / 650 + i * 0.05) % 1;
            const outletX = sim.x * 16 - 23 - 86 * Math.cos((72 * Math.PI) / 180) - 20 * Math.sin((72 * Math.PI) / 180);
            return `<ellipse cx="${outletX + Math.sin(i * 3) * 3}" cy="${y - 159 + t * 111}" rx="1.8" ry="2.8" fill="#dfb84f"/>`;
          }).join("")
        : "";
    world.innerHTML =
      scenery +
      dust +
      straw +
      `<g transform="translate(${sim.x * 16} ${y}) rotate(${tilt})" stroke="#293c2e" stroke-width="3" stroke-linejoin="round">${vehicle}${delivery ? '<circle cx="-22" cy="-12" r="17" fill="#272d27"/><circle cx="25" cy="-10" r="12" fill="#272d27"/><circle cx="-68" cy="-8" r="10" fill="#272d27"/>' : ""}</g>` +
      intake +
      flow;
    if (harvest) {
      summon.disabled =
        paused ||
        harvest.lowered ||
        Math.abs(harvest.speed) >= 0.2 ||
        harvest.tank <= 0.01 ||
        !!harvest.trailerWait ||
        harvest.canUnload;
      summon.textContent = harvest.trailerWait
        ? `Remorca vine · ${Math.ceil(harvest.trailerWait)}s`
        : "Cheamă remorca · R";
      task.textContent = harvest.canUnload
        ? "Descarcă buncărul cu E"
        : harvest.tank >= harvest.capacity - 0.01
          ? "Buncăr plin · ridică și cheamă remorca"
          : harvest.progress === 1
            ? "Recoltarea este gata · descarcă la remorcă"
            : harvest.lowered
              ? "Recoltează · urmărește buncărul"
              : "Coboară masa de tăiere și recoltează";
      advice.textContent =
        "E: masa de tăiere / descărcare. Ridică, oprește și cheamă remorca cu R sau întoarce-te la ea. Tu alegi traseul.";
      action.textContent = harvest.canUnload ? "Descarcă · E" : harvest.lowered ? "Ridică · E" : "Coboară · E";
      const headerSelect = headerControls.querySelector<HTMLSelectElement>("select")!,
        headerButton = headerControls.querySelector<HTMLButtonElement>("button")!;
      headerSelect.disabled = !!mountedHeader;
      headerButton.disabled = paused || Math.abs(harvest.speed) >= 0.2 || harvest.lowered;
      headerButton.textContent = mountedHeader ? "Demontează · H" : "Montează · H";
      headerControls.querySelector("span")!.textContent =
        mountedHeader === requiredHeader
          ? "✓ Heder potrivit"
          : mountedHeader
            ? "Heder nepotrivit pentru cultură"
            : "Alege și montează hederul potrivit";
      action.disabled = paused || harvest.unloading || mountedHeader !== requiredHeader;
      if (harvest.unloading) {
        task.textContent = "Descărcare în remorcă";
        action.textContent = "Se descarcă buncărul…";
      }
      if (mountedHeader !== requiredHeader) {
        task.textContent = mountedHeader
          ? "Schimbă hederul pentru această cultură"
          : "Montează hederul înainte de recoltare";
        advice.textContent = `Oprește combina și montează ${HEADERS.find((h) => h.id === requiredHeader)!.name.toLowerCase()}.`;
      }
      host.querySelector(".cycle-count")!.textContent =
        `${Math.round(harvest.progress * 100)}% · Buncăr ${harvest.tank.toFixed(1)}/${harvest.capacity}`;
    } else {
      const d = delivery!;
      const needsLights = !d.lightsOn && d.x < 5 && Math.abs(d.speed) < 0.25;
      const needsStraps = !d.strapsChecked && d.atShelter;
      task.textContent =
        sim.x >= end - 7
          ? "Oprește la moară pentru vânzare"
          : needsLights
            ? "Aprinde farurile înainte de furtună"
            : needsStraps
              ? "Verifică chingile la adăpost"
              : d.gust > 0.72
                ? "Rafală laterală · încetinește"
                : d.rough
                  ? "Denivelări · frânează pentru a păstra grânele"
                  : "Du recolta prin furtună";
      advice.textContent =
        "E: faruri la plecare, apoi oprește la adăpost pentru chingi. Rafalele și denivelările cer viteză mică.";
      action.hidden = !(needsLights || needsStraps);
      action.disabled = paused;
      action.textContent = needsLights ? "Aprinde farurile · E" : "Verifică chingile · E";
      host.querySelector(".cycle-count")!.textContent =
        `${d.remaining}/${loaded} saci · ${d.remaining * GRAIN_PRICE} monede · ${d.lightsOn ? "faruri ✓" : "faruri"} · ${d.strapsChecked ? "chingă ✓" : "chingă"}`;
    }
    host.querySelector(".cycle-speed")!.textContent = `${Math.round(Math.abs(sim.speed) * 3.6)} km/h`;
    if (sim.finished && !attempted) {
      attempted = true;
      paid = save(delivery?.remaining ?? 0);
    }
    const failed = !!delivery && !delivery.remaining;
    overlay.hidden = !sim.finished && !failed;
    if (!overlay.hidden) {
      overlay.querySelector("h3")!.textContent = failed
        ? "Încărcătura s-a pierdut pe drum"
        : !paid
          ? "Salvarea nu a reușit"
          : harvest
            ? "Seceratul este gata!"
            : "Moara a cumpărat recolta!";
      overlay.querySelector("p")!.textContent = failed
        ? "Grânele din depozit sunt păstrate până la o livrare reușită. Revino și încearcă o viteză mai mică."
        : !paid
          ? "Apasă Înapoi la comenzi pentru a reîncerca salvarea."
          : harvest
            ? `${harvest.total} saci sunt pregătiți. Ia tractorul cu remorca pentru a-i duce la hambar.`
            : `+${delivery!.remaining * GRAIN_PRICE} monede · ${delivery!.remaining} saci livrați, ${delivery!.lost} pierduți.`;
    }
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);
  return () => {
    stopped = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    controller.abort();
    clear();
  };
}
