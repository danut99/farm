import { FARM_EQUIPMENT, farmOwned } from "../engine/farm-contracts";
import type { WorkshopSave } from "./garage";
import { FARM_TOOLS, TRACTOR_COLOURS, TRACTOR_MODELS, farmToolArt, tractorScene, type FarmTool, type TractorModel } from "./tractor-art";

interface FarmPreview { model: TractorModel; tool: FarmTool | null; colour: string; lifted: boolean }
const KEY = "rivet-island:farm-preview:v1";
function readPreview(): FarmPreview {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return { model: s?.model === "t40" ? "t40" : "t18", tool: FARM_TOOLS.some(t => t.id === s?.tool) ? s.tool : null,
      colour: TRACTOR_COLOURS.includes(s?.colour) ? s.colour : TRACTOR_COLOURS[1], lifted: s?.lifted !== false };
  } catch { return { model: "t18", tool: null, colour: TRACTOR_COLOURS[1], lifted: true }; }
}

export function farmWorkbench(root: HTMLElement, data: WorkshopSave, buy: (id:string)=>boolean) {
  let state = readPreview();
  if(!farmOwned(data,state.model))state.model="t18";
  let field = false;
  let running = false;
  root.innerHTML = `<section class="farm-workbench" aria-label="Model de tractor și accesorii agricole">
    <div class="farm-showroom"><header><div><span>ATELIER AGRICOL · UTILAJELE COOPERATIVEI</span><h2><b class="farm-model-name"></b><span class="farm-model-description"></span></h2></div><b>T18 / T40 · MIC / LAT</b></header>
      <div class="farm-models" role="group" aria-label="Alege modelul de tractor"></div>
      <div class="farm-demo-controls" role="group" aria-label="Demonstrație agricolă"><button type="button" data-farm-view aria-pressed="false">Vezi pe câmp</button><button type="button" data-farm-run disabled aria-pressed="false">Pornește demonstrația</button></div>
      <div class="farm-scene"></div>
      <div class="farm-mounted-summary" role="status"><span class="farm-hitch-dot" aria-hidden="true"></span><div><small>PRINDERE SPATE</small><strong></strong><p></p></div></div>
      <footer><div class="farm-paint"><span>Culoare</span></div><span>Față · suport pentru accesorii viitoare</span></footer>
    </div>
    <aside class="farm-equipment"><header><div><small>ECHIPEAZĂ TRACTORUL</small><h3>Alege un utilaj</h3></div><button class="farm-detach" type="button">Demontează</button></header>
      <div class="farm-equipment-list" role="group" aria-label="Utilaj montat în spatele tractorului"></div>
      <div class="farm-lift-control"><div><b>Poziția utilajului</b><span></span></div><button type="button"></button></div>
      <p class="farm-preview-note">Pe câmp, coboară utilajul și pornește demonstrația: vezi iarba cosită, brazda greblată sau balotul lăsat în urmă.</p>
    </aside></section>`;
  const scene = root.querySelector<HTMLElement>(".farm-scene")!;
  const list = root.querySelector<HTMLElement>(".farm-equipment-list")!;
  const paint = root.querySelector<HTMLElement>(".farm-paint")!;
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* Preview stays usable when storage is unavailable. */ } };
  const update = () => {
    const tool = FARM_TOOLS.find(t => t.id === state.tool);
    const model = TRACTOR_MODELS.find(m => m.id === state.model)!;
    root.querySelector(".farm-model-name")!.textContent = model.name;
    root.querySelector(".farm-model-description")!.textContent = model.description;
    root.querySelectorAll<HTMLButtonElement>("[data-tractor-model]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tractorModel === state.model)));
    root.querySelectorAll<SVGElement>("[data-farm-art]").forEach(svg => {
      svg.innerHTML = farmToolArt(svg.dataset.farmArt as FarmTool, state.model);
      svg.ownerSVGElement?.setAttribute("viewBox", state.model === "t18" && ["plough","disc","seeder"].includes(svg.dataset.farmArt??"") ? "-240 -100 270 180" : "-355 -110 385 230");
    });
    root.querySelector('[data-farm-tool="trailer"] b')!.textContent = state.model === "t18" ? "Cărucior" : "Remorcă";
    root.querySelectorAll<HTMLButtonElement>("[data-tractor-model]").forEach(b=>{
      const item=FARM_EQUIPMENT.find(i=>i.id===b.dataset.tractorModel)!;
      b.textContent=farmOwned(data,item.id)?item.name:`Cump?rOK ${item.name} - ${item.price} monede`;
      b.disabled=!farmOwned(data,item.id)&&data.coins<item.price;
    });
    if(state.tool && !farmOwned(data,state.model==="t40"&&["plough","disc","seeder"].includes(state.tool)?`wide-${state.tool}`:state.tool))state.tool=null;
    scene.dataset.model = state.model;
    scene.innerHTML = tractorScene(state.tool, state.colour, state.lifted, field, state.model);
    scene.classList.toggle("farm-running", field && running);
    const view = root.querySelector<HTMLButtonElement>("[data-farm-view]")!;
    view.textContent = field ? "Înapoi în atelier" : "Vezi pe câmp";
    view.setAttribute("aria-pressed", String(field));
    const run = root.querySelector<HTMLButtonElement>("[data-farm-run]")!;
    run.disabled = !field;
    run.textContent = running ? "Oprește demonstrația" : "Pornește demonstrația";
    run.setAttribute("aria-pressed", String(running));
    root.querySelector(".farm-mounted-summary strong")!.textContent = tool ? tool.id === "trailer" && state.model === "t18" ? "Cărucior montat" : `${tool.name} montat${tool.id === "trailer" ? "ă" : tool.id === "seeder" ? "ă" : ""}` : "Gata pentru primul utilaj";
    root.querySelector(".farm-mounted-summary p")!.textContent = tool ? `${tool.hitch} · ${tool.id === "trailer" ? "Cuplată pentru transport" : state.lifted ? "Ridicat pentru deplasare" : "Coborât în poziția de lucru"}` : "Alege plugul, discul, remorca sau semănătoarea din listă.";
    root.querySelectorAll<HTMLButtonElement>("[data-farm-tool]").forEach(button => {
      const selected = button.dataset.farmTool === state.tool;
      button.setAttribute("aria-pressed", String(selected));
      const toolId=button.dataset.farmTool!;
      const id=state.model==="t40"&&["plough","disc","seeder"].includes(toolId)?`wide-${toolId}`:toolId;
      const item=FARM_EQUIPMENT.find(v=>v.id===id);
      const owned=farmOwned(data,id);
      button.disabled=!owned&&(!item||data.coins<item.price);
      button.querySelector(".farm-tool-state")!.textContent=owned?(selected?"Montat":"Monteaz\u0103"):`Cump\u0103r\u0103 \u00b7 ${item?.price??0} monede`;
    });
    root.querySelectorAll<HTMLButtonElement>("[data-tractor-colour]").forEach(b => {
      b.hidden = false;
      b.setAttribute("aria-pressed", String(b.dataset.tractorColour === state.colour));
    });
    paint.querySelector("span")!.textContent = "Culoare";
    const lift = root.querySelector<HTMLButtonElement>(".farm-lift-control button")!;
    lift.disabled = !tool || tool.id === "trailer";
    lift.textContent = tool&&["rake","baler"].includes(tool.id)?state.lifted?"Coboară organele de lucru ↓":"Ridică organele de lucru ↑":state.lifted ? "Coboară utilajul ↓" : "Ridică utilajul ↑";
    root.querySelector(".farm-lift-control span")!.textContent = !tool ? "Montează întâi un utilaj" : tool.id === "trailer" ? "Remorca este tractată pe roțile proprii" : state.lifted ? "Transport" : "Lucru pe teren";
    root.querySelector<HTMLButtonElement>(".farm-detach")!.disabled = !tool;
  };
  for (const [i, model] of TRACTOR_MODELS.entries()) {
    const button = document.createElement("button"); button.type = "button"; button.dataset.tractorModel = model.id;
    button.textContent = `${String(i + 1).padStart(2, "0")} · ${model.name} — ${model.id === "t18" ? "Clasic" : "Universal"}`;
    button.onclick = () => {
      if(!farmOwned(data,model.id)&&!buy(model.id))return;
      state = { ...state, model: model.id, tool:null }; persist(); update();
    };
    root.querySelector(".farm-models")!.append(button);
  }
  for (const tool of FARM_TOOLS) {
    const button = document.createElement("button"); button.type = "button"; button.className = "farm-tool"; button.dataset.farmTool = tool.id;
    button.innerHTML = `<span class="farm-tool-image"><svg viewBox="-320 -110 350 230" aria-hidden="true"><g data-farm-art="${tool.id}" fill="none" stroke="#203b35" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${farmToolArt(tool.id)}</g></svg></span><span class="farm-tool-copy"><b></b><small></small><span class="farm-tool-state"></span></span>`;
    button.querySelector("b")!.textContent = tool.name;
    button.querySelector("small")!.textContent = tool.use;
    button.title = tool.hitch;
    button.onclick = () => {
      const id=state.model==="t40"&&["plough","disc","seeder"].includes(tool.id)?`wide-${tool.id}`:tool.id;
      if(!farmOwned(data,id)&&!buy(id))return;
      state = { ...state, tool: tool.id }; persist(); update();
    };
    list.append(button);
  }
  for (const [i, colour] of TRACTOR_COLOURS.entries()) {
    const b = document.createElement("button"); b.type = "button"; b.dataset.tractorColour = colour;
    b.style.setProperty("--tractor-colour", colour); b.setAttribute("aria-label", ["Verde de fermă", "Roșu cărămiziu", "Albastru de atelier"][i]);
    b.onclick = () => { state = { ...state, colour }; persist(); update(); }; paint.append(b);
  }
  root.querySelector<HTMLButtonElement>(".farm-detach")!.onclick = () => { state = { ...state, tool: null }; persist(); update(); };
  root.querySelector<HTMLButtonElement>(".farm-lift-control button")!.onclick = () => { state = { ...state, lifted: !state.lifted }; persist(); update(); };
  root.querySelector<HTMLButtonElement>("[data-farm-view]")!.onclick = () => { field = !field; running = false; update(); };
  root.querySelector<HTMLButtonElement>("[data-farm-run]")!.onclick = () => { running = !running; update(); };
  update();
}
