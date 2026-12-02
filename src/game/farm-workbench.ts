import { FARM_EQUIPMENT, farmOwned } from "../engine/farm-contracts";
import type { WorkshopSave } from "./garage";
import {
  FARM_TOOLS,
  TRACTOR_COLOURS,
  TRACTOR_MODELS,
  farmToolArt,
  tractorScene,
  setFrontLoaderPose,
  setBaleFork,
  balePlatformArt,
  type FarmTool,
  type TractorModel,
} from "./tractor-art";

interface FarmPreview {
  model: TractorModel;
  tool: FarmTool | null;
  colour: string;
  lifted: boolean;
}
const KEY = "rivet-island:farm-preview:v1";
function readPreview(): FarmPreview {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return {
      model: s?.model === "t40" ? "t40" : "t18",
      tool: FARM_TOOLS.some((t) => t.id === s?.tool) ? s.tool : null,
      colour: TRACTOR_COLOURS.includes(s?.colour) ? s.colour : TRACTOR_COLOURS[1],
      lifted: s?.lifted !== false,
    };
  } catch {
    return { model: "t18", tool: null, colour: TRACTOR_COLOURS[1], lifted: true };
  }
}

export function farmWorkbench(root: HTMLElement, data: WorkshopSave, buy: (id: string) => boolean) {
  let state = readPreview();
  let field = false;
  let running = false;
  let loaderDown = false;
  let frontTool: "bucket" | "fork" = "bucket";
  let platformPreview = false;
  let toolModel: TractorModel = "t18";
  let toolCategory: "t18" | "t40" | "hay" =
    state.tool && ["mower", "rake", "baler"].includes(state.tool) ? "hay" : "t18";
  root.innerHTML = `<section class="farm-workbench" aria-label="Model de tractor și accesorii agricole">
    <div class="farm-showroom"><header><div><span>ATELIER AGRICOL · UTILAJELE COOPERATIVEI</span><h2><b class="farm-model-name"></b><span class="farm-model-description"></span></h2></div><div class="farm-models" role="group" aria-label="Alege modelul de tractor"></div></header>
      <button type="button" class="pill farm-buy-tractor" hidden></button>
      <div class="farm-scene"></div>
      <div class="farm-demo-controls" role="group" aria-label="Demonstrație agricolă"><button type="button" data-farm-view aria-pressed="false">Vezi pe câmp</button><button type="button" data-farm-run disabled aria-pressed="false">Pornește demonstrația</button><button type="button" data-front-loader>Coboară frontalul</button><button type="button" data-front-tool></button></div>
      <div class="farm-mounted-summary" role="status"><span class="farm-hitch-dot" aria-hidden="true"></span><div><small>PRINDERE SPATE</small><strong></strong><p></p></div></div>
      <footer><div class="farm-paint"><span>Culoare</span></div><span>Față · suport pentru accesorii viitoare</span></footer>
    </div>
    <aside class="farm-equipment"><header><div><small>ECHIPEAZĂ TRACTORUL</small><h3>Alege un utilaj</h3></div><button class="farm-detach" type="button">Demontează</button></header>
      <div class="farm-tool-size" role="group" aria-label="Alege categoria utilajelor"><span class="farm-tool-size-label">ALEGE UTILAJUL</span><div class="farm-tool-size-options"><button type="button" data-tool-category="t18"><b>Parcelă mică</b><small>Plug · disc · semănătoare</small></button><button type="button" data-tool-category="t40"><b>Câmp mare</b><small>Utilaje late</small></button><button type="button" data-tool-category="hay"><b>Fân</b><small>Cositoare · greblă · balotieră</small></button></div></div><div class="farm-equipment-list" role="group" aria-label="Utilaj montat în spatele tractorului"></div>
      <div class="farm-lift-control"><div><b>Poziția utilajului</b><span></span></div><button type="button"></button></div>
      <button type="button" class="pill farm-buy-tool" hidden></button>
      <p class="farm-preview-note">Pe câmp, coboară utilajul și pornește demonstrația: vezi iarba cosită, brazda greblată sau balotul lăsat în urmă.</p>
    </aside></section>`;
  const scene = root.querySelector<HTMLElement>(".farm-scene")!;
  const list = root.querySelector<HTMLElement>(".farm-equipment-list")!;
  const paint = root.querySelector<HTMLElement>(".farm-paint")!;
  const persist = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* Preview stays usable when storage is unavailable. */
    }
  };
  const update = () => {
    const model = TRACTOR_MODELS.find((m) => m.id === state.model)!;
    toolModel = toolCategory === "t40" ? "t40" : "t18";
    root.querySelectorAll<HTMLButtonElement>("[data-tool-category]").forEach((button) => {
      button.hidden = false;
      button.setAttribute("aria-pressed", String(button.dataset.toolCategory === toolCategory));
    });
    if (state.tool && !platformPreview && (toolCategory === "hay") !== ["mower", "rake", "baler"].includes(state.tool))
      state.tool = null;
    const tool = FARM_TOOLS.find((t) => t.id === state.tool);
    root.querySelector(".farm-model-name")!.textContent = model.name;
    root.querySelector(".farm-model-description")!.textContent = model.description;
    root
      .querySelectorAll<HTMLButtonElement>("[data-tractor-model]")
      .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tractorModel === state.model)));
    root.querySelectorAll<SVGElement>("[data-farm-art]").forEach((svg) => {
      svg.innerHTML = farmToolArt(svg.dataset.farmArt as FarmTool, toolModel);
      svg.ownerSVGElement?.setAttribute(
        "viewBox",
        toolModel === "t18" && ["plough", "disc", "seeder"].includes(svg.dataset.farmArt ?? "")
          ? "-240 -100 270 180"
          : "-385 -110 415 230",
      );
    });
    root.querySelector('[data-farm-tool="trailer"] b')!.textContent = toolModel === "t18" ? "Cărucior" : "Remorcă";
    root.querySelectorAll<HTMLButtonElement>("[data-tractor-model]").forEach((b) => {
      const item = FARM_EQUIPMENT.find((i) => i.id === b.dataset.tractorModel)!;
      b.textContent = farmOwned(data, item.id) ? item.name : `${item.name} · ${item.price} monede`;
      b.disabled = false;
    });
    const tractorItem = FARM_EQUIPMENT.find((i) => i.id === state.model)!;
    const buyTractor = root.querySelector<HTMLButtonElement>(".farm-buy-tractor")!;
    buyTractor.hidden = farmOwned(data, state.model);
    buyTractor.textContent = `Cumpără tractorul · ${tractorItem.price} monede`;
    buyTractor.disabled = data.coins < tractorItem.price;
    buyTractor.onclick = () => {
      if (buy(state.model)) update();
    };
    scene.dataset.model = state.model;
    scene.innerHTML = tractorScene(state.tool, state.colour, state.lifted, field, state.model, toolModel);
    if (platformPreview) scene.querySelector(".farm-mounted-tool")!.innerHTML = balePlatformArt();
    // Both models use the same camera, so the workshop does not shift when switching tractors.
    scene.querySelector("svg")!.setAttribute("viewBox", state.tool ? "35 95 965 340" : "320 95 680 340");
    const loaderButton = root.querySelector<HTMLButtonElement>("[data-front-loader]")!;
    loaderButton.hidden = state.model !== "t40";
    const frontToolButton = root.querySelector<HTMLButtonElement>("[data-front-tool]")!;
    frontToolButton.hidden = state.model !== "t40";
    frontToolButton.textContent = frontTool === "bucket" ? "Montează furca de baloți" : "Montează cupa";
    frontToolButton.onclick = () => {
      frontTool = frontTool === "bucket" ? "fork" : "bucket";
      update();
    };
    loaderButton.textContent = loaderDown ? "Ridică frontalul ↑" : "Coboară frontalul ↓";
    loaderButton.setAttribute("aria-pressed", String(loaderDown));
    if (state.model === "t40") {
      if (frontTool === "fork") setBaleFork(scene);
      setFrontLoaderPose(scene, loaderDown);
    }
    scene.classList.toggle("farm-running", field && running);
    const view = root.querySelector<HTMLButtonElement>("[data-farm-view]")!;
    view.textContent = field ? "Înapoi în atelier" : "Vezi pe câmp";
    view.setAttribute("aria-pressed", String(field));
    const run = root.querySelector<HTMLButtonElement>("[data-farm-run]")!;
    run.disabled = !field;
    run.textContent = running ? "Oprește demonstrația" : "Pornește demonstrația";
    run.setAttribute("aria-pressed", String(running));
    root.querySelector(".farm-mounted-summary strong")!.textContent = tool
      ? tool.id === "trailer" && state.model === "t18"
        ? "Cărucior montat"
        : `${tool.name} montat${tool.id === "trailer" ? "ă" : tool.id === "seeder" ? "ă" : ""}`
      : "Gata pentru primul utilaj";
    root.querySelector(".farm-mounted-summary p")!.textContent = tool
      ? `${tool.hitch} · ${tool.id === "trailer" ? "Cuplată pentru transport" : state.lifted ? "Ridicat pentru deplasare" : "Coborât în poziția de lucru"}`
      : "Alege plugul, discul, remorca sau semănătoarea din listă.";
    root.querySelectorAll<HTMLButtonElement>("[data-farm-tool]").forEach((button) => {
      const selected = !platformPreview && button.dataset.farmTool === state.tool;
      const hayTool = ["mower", "rake", "baler"].includes(button.dataset.farmTool ?? "");
      button.hidden = (toolCategory === "hay") !== hayTool;
      button.setAttribute("aria-pressed", String(selected));
      const toolId = button.dataset.farmTool!;
      const id = toolModel === "t40" && ["plough", "disc", "seeder"].includes(toolId) ? `wide-${toolId}` : toolId;
      const item = FARM_EQUIPMENT.find((v) => v.id === id);
      const owned = farmOwned(data, id);
      button.disabled = false;
      button.querySelector(".farm-tool-state")!.textContent = owned
        ? selected
          ? "Montat"
          : "Montează"
        : `${selected ? "Montat de probă" : "Montează de probă"} · ${item?.price ?? 0} monede`;
    });
    const platformButton = root.querySelector<HTMLButtonElement>("[data-bale-platform]")!;
    platformButton.hidden = toolCategory !== "hay";
    platformButton.setAttribute("aria-pressed", String(platformPreview));
    platformButton.querySelector(".farm-tool-state")!.textContent = platformPreview
      ? "Montată de probă"
      : "Previzualizează";
    if (platformPreview) root.querySelector(".farm-mounted-summary strong")!.textContent = "Platformă pentru baloți";
    const selectedId =
      state.tool && toolModel === "t40" && ["plough", "disc", "seeder"].includes(state.tool)
        ? `wide-${state.tool}`
        : state.tool;
    const selectedItem = FARM_EQUIPMENT.find((i) => i.id === selectedId);
    const buyTool = root.querySelector<HTMLButtonElement>(".farm-buy-tool")!;
    buyTool.hidden = !selectedItem || farmOwned(data, selectedItem.id);
    buyTool.textContent = selectedItem ? `Cumpără ${selectedItem.name} · ${selectedItem.price} monede` : "";
    buyTool.disabled = !selectedItem || data.coins < selectedItem.price;
    buyTool.onclick = () => {
      if (selectedItem && buy(selectedItem.id)) update();
    };
    root.querySelectorAll<HTMLButtonElement>("[data-tractor-colour]").forEach((b) => {
      b.hidden = false;
      b.setAttribute("aria-pressed", String(b.dataset.tractorColour === state.colour));
    });
    paint.querySelector("span")!.textContent = "Culoare";
    const lift = root.querySelector<HTMLButtonElement>(".farm-lift-control button")!;
    lift.disabled = !tool || tool.id === "trailer";
    lift.textContent =
      tool && ["rake", "baler"].includes(tool.id)
        ? state.lifted
          ? "Coboară organele de lucru ↓"
          : "Ridică organele de lucru ↑"
        : state.lifted
          ? "Coboară utilajul ↓"
          : "Ridică utilajul ↑";
    root.querySelector(".farm-lift-control span")!.textContent = !tool
      ? "Montează întâi un utilaj"
      : tool.id === "trailer"
        ? "Remorca este tractată pe roțile proprii"
        : state.lifted
          ? "Transport"
          : "Lucru pe teren";
    root.querySelector<HTMLButtonElement>(".farm-detach")!.disabled = !tool;
  };
  for (const [i, model] of TRACTOR_MODELS.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.tractorModel = model.id;
    button.textContent = `${String(i + 1).padStart(2, "0")} · ${model.name} — ${model.id === "t18" ? "Clasic" : "Universal"}`;
    button.onclick = () => {
      state = { ...state, model: model.id, tool: null };
      persist();
      update();
    };
    root.querySelector(".farm-models")!.append(button);
  }
  for (const tool of FARM_TOOLS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "farm-tool";
    button.dataset.farmTool = tool.id;
    button.innerHTML = `<span class="farm-tool-image"><svg viewBox="-320 -110 350 230" aria-hidden="true"><g data-farm-art="${tool.id}" fill="none" stroke="#203b35" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${farmToolArt(tool.id)}</g></svg></span><span class="farm-tool-copy"><b></b><small></small><span class="farm-tool-state"></span></span>`;
    button.querySelector("b")!.textContent = tool.name;
    button.querySelector("small")!.textContent = tool.use;
    button.title = tool.hitch;
    button.onclick = () => {
      platformPreview = false;
      state = { ...state, model: toolModel === "t40" ? "t40" : state.model, tool: tool.id };
      persist();
      update();
    };
    list.append(button);
  }
  const platformButton = document.createElement("button");
  platformButton.type = "button";
  platformButton.className = "farm-tool";
  platformButton.dataset.balePlatform = "";
  platformButton.innerHTML = `<span class="farm-tool-image"><svg viewBox="-360 -85 380 160" aria-hidden="true">${balePlatformArt()}</svg></span><span class="farm-tool-copy"><b>Platformă pentru baloți</b><small>Remorcă pentru trei baloți</small><span class="farm-tool-state"></span></span>`;
  platformButton.onclick = () => {
    platformPreview = true;
    state = { ...state, model: "t40", tool: "trailer" };
    update();
  };
  list.append(platformButton);
  for (const [i, colour] of TRACTOR_COLOURS.entries()) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.tractorColour = colour;
    b.style.setProperty("--tractor-colour", colour);
    b.setAttribute("aria-label", ["Verde de fermă", "Roșu cărămiziu", "Albastru de atelier"][i]);
    b.onclick = () => {
      state = { ...state, colour };
      persist();
      update();
    };
    paint.append(b);
  }
  root.querySelector<HTMLButtonElement>(".farm-detach")!.onclick = () => {
    platformPreview = false;
    state = { ...state, tool: null };
    persist();
    update();
  };
  root.querySelectorAll<HTMLButtonElement>("[data-tool-category]").forEach((button) => {
    button.onclick = () => {
      platformPreview = false;
      toolCategory = button.dataset.toolCategory as typeof toolCategory;
      update();
      persist();
    };
  });
  root.querySelector<HTMLButtonElement>(".farm-lift-control button")!.onclick = () => {
    state = { ...state, lifted: !state.lifted };
    persist();
    update();
  };
  root.querySelector<HTMLButtonElement>("[data-farm-view]")!.onclick = () => {
    field = !field;
    running = false;
    update();
  };
  root.querySelector<HTMLButtonElement>("[data-farm-run]")!.onclick = () => {
    running = !running;
    update();
  };
  root.querySelector<HTMLButtonElement>("[data-front-loader]")!.onclick = () => {
    loaderDown = !loaderDown;
    update();
  };
  update();
}
