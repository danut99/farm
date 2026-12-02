import { combineArt, headerPreviewArt, HEADERS } from "./combine-art";
import type { CropId } from "../engine/farm-cycle";

export function combineWorkbench(root: HTMLElement) {
  let selected: CropId | null = null,
    lifted = true,
    field = false,
    running = false;
  let fill = 0,
    auger = 0,
    rotation = 0,
    travel = 0,
    clock = 0,
    last = performance.now(),
    frame = 0;
  let phase: "harvest" | "open" | "unload" | "close" = "harvest";
  root.innerHTML = `<section class="combine-workbench"><div class="combine-showroom"><header><small>ATELIER AGRICOL</small><h2>Combina Rivet C1</h2><p>Alege hederul, apoi testează recoltarea pe câmp.</p></header><div class="combine-demo-controls farm-demo-controls"><button class="combine-view" type="button">Vezi pe câmp</button><button class="combine-run" type="button">Pornește demonstrația</button><button class="combine-unload" type="button">Descarcă buncărul</button></div><div class="combine-scene"><svg viewBox="-200 -160 360 180" role="img" aria-label="Demonstratie combina"><g class="combine-demo-world"></g><g class="combine-preview-art"></g><g class="combine-demo-effects"></g></svg></div><div class="combine-status" role="status"></div><button class="combine-lift" type="button"></button></div><aside class="combine-headers"><h3>Hedere interschimbabile</h3><p>Alege hederul potrivit culturii.</p><div class="combine-header-list"></div><button class="combine-detach" type="button">Demontează hederul</button><small>Demonstrația nu consumă recoltă sau bani.</small></aside></section>`;
  const host = root.querySelector<HTMLElement>(".combine-workbench")!;
  const art = root.querySelector(".combine-preview-art")!,
    world = root.querySelector(".combine-demo-world")!,
    effects = root.querySelector(".combine-demo-effects")!;
  const view = root.querySelector<HTMLButtonElement>(".combine-view")!,
    run = root.querySelector<HTMLButtonElement>(".combine-run")!,
    unload = root.querySelector<HTMLButtonElement>(".combine-unload")!,
    lift = root.querySelector<HTMLButtonElement>(".combine-lift")!;
  const render = () => {
    const working = field && running && !lifted && !!selected && phase === "harvest";
    art.innerHTML = combineArt(selected, lifted, rotation, { fill, auger, working });
    world.innerHTML = field
      ? `<rect x="-200" y="-160" width="360" height="180" fill="#ffd447"/><path d="M-200-30Q-100-90 15-36T160-38V20H-200Z" fill="#4da76c"/><path d="M-200 0H160V20H-200Z" fill="#ac9864"/>${Array.from(
          { length: 19 },
          (_, i) => {
            const x = 110 + i * 13 - (travel % 13);
            return selected === "corn"
              ? `<path d="M${x} 0v-48m0 22-6-9m6 3 6-12" stroke="#5b843d" stroke-width="2"/>`
              : selected === "sunflower"
                ? `<path d="M${x} 0v-40" stroke="#56834c" stroke-width="2"/><circle cx="${x}" cy="-40" r="5" fill="#ecc43d"/><circle cx="${x}" cy="-40" r="2" fill="#71502f"/>`
                : `<path d="M${x} 0v-30m0 13-4-5m4-1 4-5" stroke="#ddb44e" stroke-width="2"/>`;
          },
        ).join("")}`
      : '<path d="M-200 2H160" stroke="#607d61" stroke-width="2"/>';
    const trailer =
      auger > 0
        ? `<g transform="translate(-68 0)" stroke="#314a35" stroke-width="2"><path d="M-42-34h84v23h-84Z" fill="#5e9363"/><path d="M-38 ${-13 - (1 - fill) * 17}q38-5 76 0v3h-76Z" fill="#dfb84f" stroke="none"/><circle cx="-25" cy="-8" r="8" fill="#273d32"/><circle cx="25" cy="-8" r="8" fill="#273d32"/></g>`
        : "";
    // The parked trailer is behind the combine; falling grain remains in front.
    world.innerHTML += trailer;
    effects.innerHTML =
      (working
        ? Array.from({ length: 12 }, (_, i) => {
            const t = (clock / 0.8 + i / 12) % 1;
            return `<path d="M${-78 - t * 40} ${-32 + t * t * 33}l-4 2" stroke="#d4b45d" stroke-width="1.4"/>`;
          }).join("")
        : "") +
      (phase === "unload"
        ? Array.from({ length: 18 }, (_, i) => {
            const t = (clock / 0.65 + i / 18) % 1;
            return `<ellipse cx="${-68 + Math.sin(i * 3) * 2}" cy="${-159 + t * 126}" rx="1" ry="1.8" fill="#dfb84f"/>`;
          }).join("")
        : "");
    root.querySelector(".combine-status")!.textContent =
      phase === "open"
        ? "Se deschide tubul"
        : phase === "unload"
          ? `Descărcare · buncăr ${Math.round(fill * 100)}%`
          : phase === "close"
            ? "Se strânge tubul"
            : selected
              ? `${HEADERS.find((h) => h.id === selected)!.name} - ${lifted ? "ridicat" : "coborat"} - Buncar ${Math.round(fill * 100)}%`
              : "Alege un heder pentru demonstratie";
    view.textContent = field ? "Înapoi în atelier" : "Vezi pe câmp";
    view.setAttribute("aria-pressed", String(field));
    view.disabled = phase !== "harvest";
    run.disabled = !field;
    run.textContent = running ? "Oprește demonstrația" : "Pornește demonstrația";
    run.setAttribute("aria-pressed", String(running));
    unload.disabled = !field || !selected || fill <= 0 || phase !== "harvest";
    lift.disabled = !selected || phase !== "harvest";
    lift.textContent = lifted ? "Coboară hederul" : "Ridică hederul";
    root.querySelector<HTMLButtonElement>(".combine-detach")!.disabled = !selected || phase !== "harvest";
    root.querySelectorAll<HTMLButtonElement>("[data-header]").forEach((b) => {
      b.disabled = phase !== "harvest";
      b.setAttribute("aria-pressed", String(b.dataset.header === selected));
      b.querySelector("strong")!.textContent = b.dataset.header === selected ? "Montat" : "Monteaza";
    });
  };
  for (const item of HEADERS) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "combine-header-choice";
    b.dataset.header = item.id;
    b.innerHTML = `<svg viewBox="0 0 112 54" aria-hidden="true">${headerPreviewArt(item.id)}</svg><span><b>${item.name}</b><small>${item.description}</small><strong></strong></span>`;
    b.onclick = () => {
      selected = item.id;
      lifted = true;
      fill = 0;
      render();
    };
    root.querySelector(".combine-header-list")!.append(b);
  }
  view.onclick = () => {
    field = !field;
    running = false;
    render();
  };
  run.onclick = () => {
    running = !running;
    render();
  };
  unload.onclick = () => {
    if (fill <= 0) return;
    lifted = true;
    phase = "open";
    running = true;
    render();
  };
  lift.onclick = () => {
    lifted = !lifted;
    render();
  };
  root.querySelector<HTMLButtonElement>(".combine-detach")!.onclick = () => {
    selected = null;
    lifted = true;
    render();
  };
  const loop = (now: number) => {
    if (!host.isConnected) return;
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    if (field && running) {
      clock += dt;
      if (phase === "harvest" && selected && !lifted) {
        rotation += dt * 220;
        travel += dt * 35;
        fill = Math.min(1, fill + dt / 10);
        if (fill === 1) {
          lifted = true;
          phase = "open";
        }
      } else if (phase === "open") {
        auger = Math.min(1, auger + dt * 1.4);
        if (auger === 1) phase = "unload";
      } else if (phase === "unload") {
        fill = Math.max(0, fill - dt / 4);
        if (fill === 0) phase = "close";
      } else if (phase === "close") {
        auger = Math.max(0, auger - dt * 1.4);
        if (auger === 0) {
          phase = "harvest";
          running = false;
        }
      }
    }
    render();
    frame = requestAnimationFrame(loop);
  };
  render();
  frame = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(frame);
}
