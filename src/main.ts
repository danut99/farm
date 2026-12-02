import { retireDrawings } from './game/retire-drawings';
import { buyFarmEquipment } from "./engine/farm-contracts";
import { completeHay, deliverHay, depositReplayBales, sellHayBales } from "./engine/hay";
import { markFarmHarvest, completeHarvestTransport, depositReplayHarvest, sellFarmDelivery, buySeeds, CROPS, type CropId } from "./engine/farm-cycle";
import { cargoTrailer } from "./engine/trailer";
import { sameDrawing } from "./game/drawing-equality";
import { cleanAppearance, canUseAppearance } from "./engine/appearance";
import { cleanDamage, cleanWheelDamage } from "./engine/damage";
import { completeFarmContract } from "./game/economy";
import { repairCar } from "./game/economy";
// Rivet Island. Draw, press Go, watch physics have opinions.

import "./style.css";
import { COURSES as TRAILS, type Course } from "./engine/courses";
import { ORIGINAL_FIRST_ROAD } from "./engine/first-journey";
import { type Doodle, buildDoodle } from "./engine/doodle";
import { STEP, Sim, starsFor } from "./engine/sim";
import { STARTERS, CONSTRUCTION_STARTER } from "./engine/starters";
import { paintDoodleIn } from "./game/art";
import { Sound } from "./game/audio";
import { COLORS, INK, formatTime } from "./game/ink";
import { Pad } from "./game/pad";
import { WorldView } from "./game/render";
import { type CardInfo, canShareFiles, cardBlob, drawCard, shareCard } from "./game/share";
import { load, save } from "./game/store";

import { MISSIONS, TEST_TRACK } from "./engine/missions";
import { chapterForMission, chapterProgress, missionUnlocked, developmentMissionAccess } from "./engine/chapters";
import { missionReadiness } from "./engine/mission-readiness";
import { raceScore } from "./engine/race-score";
import { incidentNotice } from "./game/incident-notice";
import { loadWorkshop, saveWorkshop, recordMission, type Invention } from "./game/garage";
import { Workshop } from "./game/workshop";
import { missionPicker } from "./game/mission-picker";
import { purchaseEngine, buySuspension, buySticker, buyGlow, buyGlowEffect, buyNitro, payout } from "./game/economy";
import { DEFAULT_SETUP } from "./engine/setup";
const COURSES = [...MISSIONS.map(m => m.course), ...TRAILS, ORIGINAL_FIRST_ROAD];
type State = "workshop" | "draw" | "drive" | "over";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const body = document.body;
const saved = load();

const sound = new Sound();
sound.muted = saved.muted;

const view = new WorldView($<HTMLCanvasElement>("world"));
const pad = new Pad($<HTMLCanvasElement>("pad"), sound);

let state: State = "draw";
const workshopData = loadWorkshop();
retireDrawings(workshopData,saved);
const initialDraft = structuredClone(saved.strokes);
let practice = false;
let timedOut = false;
let courseIndex = workshopData.activeOrder;
let course: Course = COURSES[courseIndex];
let sim: Sim | null = null;
let runCarId: string | null = null;
let savedDamageVersion = 0;
let doodle: Doodle = pad.doodle;
let input = 0;
let nitroHeld = false;
let started = false;
let t0 = 0;
let acc = 0;
let stuckSince = 0;
let overTimer = 0;
let card: { blob: Blob; name: string; text: string } | null = null;
let paused = false;
let clearControls = () => {};

function pauseDrive() {
  if (state !== "drive" || paused) return;
  paused = true;
  clearControls();
  sound.motorOff();
  $("paused").hidden = false;
  $("resume").focus({ preventScroll: true });
}

function resumeDrive() {
  paused = false;
  clearControls();
  $("paused").hidden = true;
  sound.wake();
  $("pause").focus({ preventScroll: true });
}

function refreshBrief() {
  const best = saved.best[course.id];
  $("brief-title").textContent = `${course.name} · ${Math.round(course.finishX)} m`;
  const order = MISSIONS.find(m => m.course.id === course.id);
  $("brief-description").textContent = order ? `${order.request} ${order.advice}` : course.blurb;
  $("brief-record").textContent = best ? `${"★".repeat(best.stars)} · Record ${formatTime(best.time)} s` : "Prima încercare pe acest traseu.";
}

const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6L2.5 9.5l6.6-.8z"/></svg>';

// ---------- small helpers ----------

let toastTimer = 0;
let lastIncidentNotice = -Infinity;
let lastIncidentPriority = 0;
function toast(msg: string) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove("is-on"), 2200);
}

function persist() {
  saved.course = courseIndex;
  saved.strokes = pad.strokes;
  saved.muted = sound.muted;
  save(saved);
}

function setState(s: State) {
  state = s;
  body.dataset.state = s;
  $("hud").setAttribute("aria-hidden", s === "draw" || s === "workshop" ? "true" : "false");
  pad.enabled = s === "draw";
}

function setCourse(i: number) {
  practice = false;
  courseIndex = (i + COURSES.length) % COURSES.length;
  const base = COURSES[courseIndex];
  const night = !base.theme.night && Math.random() < 0.25;
  const rain = !base.weather && Math.random() < 0.3;
  course = {
    ...base,
    theme: night ? { ...base.theme, sky: "#252c4c", far: "#3c4268", ground: "#4a786b", sun: "#fff0b9", night: true } : base.theme,
    weather: rain ? { rain: 0.55, wind: 0, gust: 0 } : base.weather,
  };
  view.setCourse(course);
  $("course-no").textContent = String(courseIndex + 1).padStart(2, "0");
  $("course-name").textContent = course.name;
  document.documentElement.style.setProperty("--sky", course.theme.sky);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", course.theme.sky);
  persist();
  refreshBrief();
}

// The workshop is the hub. Drawing drafts survive every test and return visit.
const workshop = new Workshop($("workshop"), workshopData, {
  edit: () => enterEditor(),
  fresh: () => newCar(),
  order: i => missionPicker(workshopData, i, (car, edit) => {
    const strokes = car?.strokes ?? (MISSIONS[i].course.trailerCargo ? CONSTRUCTION_STARTER : STARTERS[0]).strokes;
    const current = workshopData.inventions.find(v => v.id === workshopData.selected);
    const unsaved = pad.strokes.length > 0 && !sameDrawing(pad.strokes, current?.strokes ?? []);
    if (unsaved && !sameDrawing(pad.strokes, strokes) &&
      !window.confirm("Ai un desen nesalvat. Îl înlocuiești cu mașina aleasă pentru misiune?")) return false;
    const before = { activeOrder: workshopData.activeOrder, selected: workshopData.selected, setup: workshopData.setup };
    workshopData.activeOrder = i;
    workshopData.selected = car?.id ?? null;
    workshopData.setup = { ...(car?.setup ?? DEFAULT_SETUP), ...(!car && MISSIONS[i].course.trailerCargo ? { utility: true } : {}) };
    if (!saveWorkshop(workshopData)) {
      Object.assign(workshopData, before); toast("Nu am putut salva alegerea. Mai încearcă."); return false;
    }
    pad.set(strokes);
    if (edit === "parts") {
      if (!car && !keepInvention()) return false;
      openWorkshop("parts");
    }
    else if (edit) enterEditor(i);
    else { workshop.hide(); setCourse(i); startDrive(); }
    return true;
  }),
  test: () => {
    const origin = $("workshop").dataset.screen ?? "home";
    const car = workshopData.inventions.find(v => v.id === workshopData.selected) ?? workshopData.inventions[0];
    if (car && !pad.strokes.length) {
      workshopData.selected = car.id;
      workshopData.setup = { ...(car.setup ?? DEFAULT_SETUP) };
      pad.set(car.strokes);
    }
    enterEditor();
    if (pad.doodle.parts.length) startPractice(origin);
    else toast("Desenează întâi o invenție pe masă.");
  },
  trails: () => { enterEditor(MISSIONS.length); openCourses(); },
  load: v => { workshopData.selected = v.id; workshopData.setup = { ...(v.setup ?? DEFAULT_SETUP) }; pad.set(v.strokes); saveWorkshop(workshopData); enterEditor(); },
  copy: v => { workshopData.selected = null; workshopData.setup = { ...(v.setup ?? DEFAULT_SETUP) }; pad.set(v.strokes); saveWorkshop(workshopData); enterEditor(); },
  select: v => {
    const selected = workshopData.selected, setup = workshopData.setup;
    const current = workshopData.inventions.find(car => car.id === selected);
    if (pad.strokes.length && !sameDrawing(pad.strokes, current?.strokes ?? []) && !sameDrawing(pad.strokes, v.strokes) &&
      !window.confirm("Ai un desen nesalvat. Îl înlocuiești cu mașina aleasă din garaj?")) return false;
    workshopData.selected = v.id;
    workshopData.setup = { ...(v.setup ?? DEFAULT_SETUP) };
    if (!saveWorkshop(workshopData)) {
      Object.assign(workshopData, { selected, setup });
      return false;
    }
    pad.set(v.strokes);
    return true;
  },
  remove: v => {
    const inventions = workshopData.inventions;
    const selected = workshopData.selected;
    const setup = workshopData.setup;
    workshopData.inventions = inventions.filter(car => car.id !== v.id);
    const next = selected === v.id ? workshopData.inventions[0] : undefined;
    if (selected === v.id) {
      workshopData.selected = next?.id ?? null;
      workshopData.setup = { ...(next?.setup ?? DEFAULT_SETUP) };
    }
    if (!saveWorkshop(workshopData)) {
      Object.assign(workshopData, { inventions, selected, setup });
      return false;
    }
    if (selected === v.id) {
      if (next) pad.set(next.strokes); else pad.clear();
    }
    return true;
  },
  buyEngine: kind => workshopTransaction(() => purchaseEngine(workshopData, kind)),
  completeFarm: (index, bonus, crop) => workshopTransaction(() => completeFarmContract(workshopData,index,bonus,crop)),
  buyFarm: id => workshopTransaction(() => id.startsWith("seed:") && CROPS.some(c => c.id === id.slice(5)) ? buySeeds(workshopData,id.slice(5) as CropId) : buyFarmEquipment(workshopData,id)),
  completeHay: (job,bales) => workshopTransaction(() => completeHay(workshopData,job,bales)),
  harvestFarm: plot=>workshopTransaction(()=>completeHarvestTransport(workshopData,plot)),
  replayHarvest: (plot,crop)=>workshopTransaction(()=>depositReplayHarvest(workshopData,plot,crop)),
  markHarvest: plot=>workshopTransaction(()=>markFarmHarvest(workshopData,plot)),
  deliverHay: amount => workshopTransaction(()=>deliverHay(workshopData,amount)),
  sellHayBales: () => workshopTransaction(()=>sellHayBales(workshopData)),
  replayHay: bales => workshopTransaction(()=>depositReplayBales(workshopData,bales)),
  deliverFarm: (loaded,delivered,crop)=>workshopTransaction(()=>sellFarmDelivery(workshopData,loaded,delivered,crop)),
  repair: (car, kind) => {
    const ok = workshopTransaction(() => repairCar(workshopData, car, kind));
    if (ok && car.id === workshopData.selected) {
      if (kind === "wheels") pad.doodle.wheelDamage = [];
      else pad.doodle.damage = [];
    }
    return ok;
  },
  appearance: (v, appearance) => workshopTransaction(() => {
    const a = cleanAppearance(appearance);
    if (!canUseAppearance(a, workshopData.completed, workshopData.ownedStickers, workshopData.ownedGlows, workshopData.ownedGlowEffects)) return false;
    v.appearance = a;
    if (v.id === workshopData.selected) pad.doodle.appearance = a;
    return true;
  }),
  buyNitro: () => workshopTransaction(() => buyNitro(workshopData)),
  buyGlowEffect: id => workshopTransaction(() => buyGlowEffect(workshopData, id)),
  buyGlow: color => workshopTransaction(() => buyGlow(workshopData, color)),
  buySticker: id => workshopTransaction(() => buySticker(workshopData, id)),
  buySuspension: kind => workshopTransaction(() => buySuspension(workshopData, kind)),
  configure: setup => workshopTransaction(() => {
    if (setup.nitro && !workshopData.nitroOwned) return false;
    workshopData.setup = { ...setup };
    const v = workshopData.inventions.find(v => v.id === workshopData.selected);
    if (v) v.setup = { ...setup };
    return true;
  }),
  rename: (v, name) => {
    const old = v.name; v.name = name.trim().slice(0, 32) || old;
    if (saveWorkshop(workshopData)) return true;
    v.name = old; return false;
  },
});

function workshopTransaction(change: () => boolean): boolean {
  const before = structuredClone(workshopData);
  if (change() && saveWorkshop(workshopData)) return true;
  Object.assign(workshopData, before); return false;
}

function newCar() {
  const current = workshopData.inventions.find(v => v.id === workshopData.selected);
  const unsaved = pad.strokes.length > 0 && !sameDrawing(pad.strokes, current?.strokes ?? []);
  if (unsaved && !window.confirm("Desenul are modificări nesalvate. Începi o mașină nouă și renunți la aceste modificări?")) return;
  workshopData.selected = null;
  workshopData.setup = { ...DEFAULT_SETUP };
  pad.clear();
  pad.tool = "auto";
  document.querySelectorAll<HTMLButtonElement>("[data-drawing-tool]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.drawingTool === "auto")));
  saveWorkshop(workshopData);
  enterEditor();
}

function enterEditor(index = workshopData.activeOrder) {
  workshop.hide(); practice = false;
  setCourse(index); toDraw();
  $("go").querySelector("span")!.textContent = "Test sau misiune";
}

function openWorkshop(tab = "home") {
  toDraw(); setState("workshop"); workshop.show(tab);
}

function keepInvention(): Invention | null {
  if (!pad.doodle.parts.length) { toast("Desenează întâi o invenție."); return null; }
  const previous = structuredClone(workshopData);
  let v = workshopData.inventions.find(v => v.id === workshopData.selected);
  if (!v) {
    v = { id: crypto.randomUUID(), name: "Invenția " + (workshopData.inventions.length + 1), strokes: [], history: {} };
    workshopData.inventions.unshift(v); workshopData.selected = v.id;
  }
  v.strokes = structuredClone(pad.strokes);
  v.setup = { ...workshopData.setup };
  v.damage = cleanDamage(pad.doodle.damage);
  v.wheelDamage = cleanWheelDamage(pad.doodle.wheelDamage);
  if (!saveWorkshop(workshopData)) {
    Object.assign(workshopData, previous);
    toast("Nu am putut salva. Desenul e încă aici; încearcă din nou."); return null;
  }
  return v;
}

let practiceOrigin = "draw";

function startPractice(origin = "draw") {
  if (!pad.doodle.parts.length) { toast("Desenează întâi o invenție."); return; }
  practiceOrigin = origin;
  practice = true; course = TEST_TRACK; view.setCourse(course); refreshBrief(); startDrive();
}

function practiceReturnLabel() {
  const pages: Record<string, string> = { draw: "Înapoi la desen", home: "Înapoi în atelier", parts: "Înapoi la elevator", garage: "Înapoi în garaj", orders: "Înapoi la comenzi" };
  return pages[practiceOrigin] ?? "Înapoi în atelier";
}

function returnFromDrive() {
  if (!practice) { toDraw(); return; }
  const origin = practiceOrigin;
  if (origin === "draw") toDraw();
  else openWorkshop(origin);
}

function construct() {
  if (!pad.doodle.parts.length) { toast("Desenează întâi o invenție."); return; }
  const cv = $<HTMLCanvasElement>("assembly-vehicle");
  const ctx = cv.getContext("2d")!;
  ctx.clearRect(0, 0, cv.width, cv.height);
  paintDoodleIn(ctx, pad.doodle, 50, 30, 700, 340);
  const height = pad.doodle.box.maxY - pad.doodle.box.minY;
  $("assembly-advice").textContent = course.tunnel && height > course.tunnel.clearance
    ? `Invenția are ${height.toFixed(2)} m înălțime; tunelul are ${course.tunnel.clearance.toFixed(2)} m. Poți reveni la masă să o faci mai joasă.`
    : "Roțile sunt montate. Verifică întâi cum se comportă pe pista de lângă atelier sau pleacă direct în misiune.";
  $<HTMLDialogElement>("assembly").showModal();
  sound.wake(); sound.pop();
}

// ---------- drawing screen ----------

function refreshDraw() {
  doodle = pad.doodle;
  doodle.utility = workshopData.setup.utility === true;
  $("utility-mode").setAttribute("aria-pressed", String(doodle.utility));
  $("utility-mode").textContent = doodle.utility ? "Autoutilitară activă" : "Autoutilitară";
  doodle.appearance = cleanAppearance(workshopData.inventions.find(v => v.id === workshopData.selected)?.appearance);
  doodle.damage = cleanDamage(workshopData.inventions.find(v => v.id === workshopData.selected)?.damage);
  doodle.wheelDamage = cleanWheelDamage(workshopData.inventions.find(v => v.id === workshopData.selected)?.wheelDamage);
  const has = doodle.parts.length > 0;
  body.classList.toggle("has-doodle", pad.strokes.length > 0);
  body.classList.toggle("needs-wheel", has && doodle.wheels === 0);
  $("go").classList.toggle("is-ready", has && doodle.wheels > 0);
  const height = doodle.box.maxY - doodle.box.minY;
  const width = doodle.box.maxX - doodle.box.minX;
  $("build-size").textContent = has ? width.toFixed(2) + " m lungime · " + height.toFixed(2) + " m înălțime" : "Masa de desen este liberă";
  $("build-size").classList.toggle("too-tall", !!course.tunnel && height > course.tunnel.clearance);
  $<HTMLButtonElement>("save-invention").disabled = !has;
  $("save-invention").textContent = workshopData.selected ? "Salvează modificările" : "Salvează în garaj";
  $("editor-car-name").textContent = workshopData.inventions.find(v => v.id === workshopData.selected)?.name ?? "Mașină nouă";
  $<HTMLButtonElement>("undo").disabled = !pad.canUndo;
  $<HTMLButtonElement>("redo").disabled = !pad.canRedo;
  $("drawing-help").textContent = has ? `${doodle.wheels} roți detectate · Continuă liniile din punctele verzi. Atinge o formă închisă pentru a-i schimba tipul.` : "Desenează o caroserie și două roți. Poți ridica creionul și continua din capătul unei linii.";
  if (doodle.utility || course.trailerCargo) {
    const bed = cargoTrailer(doodle);
    $("drawing-help").textContent = bed
      ? `${doodle.wheels} roti - ${bed.group === bed.tractorGroup ? "Bena integrata detectata" : "Remorca detectata - cupla automata"}. Materialele se incarca la plecare.`
      : "Autoutilitara: deseneaza o bena deschisa, cu podea si margini. Poate fi pe masina sau separat, cu roti proprii. Atinge cercurile pentru a le marca drept roti.";
  }
  $<HTMLButtonElement>("clear").disabled = !pad.strokes.length;
  if (pad.strokes.length && !saved.drawn) saved.drawn = true;
  persist();
}

function buildSwatches() {
  const box = $("swatches");
  COLORS.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.style.background = c;
    b.setAttribute("aria-label", ["Red", "Yellow", "Blue", "Green", "Pink"][i]);
    b.setAttribute("aria-pressed", String(i === pad.color));
    b.addEventListener("click", () => {
      pad.color = i;
      sound.wake();
      sound.tick();
      box.querySelectorAll(".swatch").forEach((s, k) => s.setAttribute("aria-pressed", String(k === i)));
    });
    box.appendChild(b);
  });
}

function buildStarters() {
  const box = $("starters");
  for (const s of [...STARTERS, CONSTRUCTION_STARTER]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "starter";
    b.setAttribute("aria-label", `Use the ${s.name}`);
    b.title = s.name;
    const cv = document.createElement("canvas");
    cv.width = 228;
    cv.height = 156;
    const ctx = cv.getContext("2d")!;
    paintDoodleIn(ctx, buildDoodle(s.strokes), 10, 8, 208, 140);
    b.appendChild(cv);
    b.addEventListener("click", () => {
      sound.wake();
      sound.pop();
      pad.set(s.strokes);
    });
    box.appendChild(b);
  }
}

// ---------- driving ----------

function persistDamage() {
  if (!sim || sim.damageVersion === savedDamageVersion || !runCarId) return;
  const car = workshopData.inventions.find(v => v.id === runCarId);
  if (!car) return;
  const wheelChanges = sim.doodle.wheelDamage?.filter(w => !car.wheelDamage?.some(old => old.stroke === w.stroke && old.state === w.state)) ?? [];
  car.damage = cleanDamage(sim.doodle.damage);
  car.wheelDamage = cleanWheelDamage(sim.doodle.wheelDamage);
  if (!saveWorkshop(workshopData)) toast("Loviturile nu au putut fi salvate în browser.");
  savedDamageVersion = sim.damageVersion;
  if (state === "drive" && wheelChanges.length) toast(wheelChanges.some(w => w.state === "detached")
    ? "S-a desprins o roată! O poți remonta la Elevator."
    : "Prinderea unei roți s-a slăbit. O poți repara la Elevator.");
}
window.addEventListener("pagehide", persistDamage);

function startDrive() {
  persistDamage();
  sound.wake();
  doodle = pad.doodle;
  if (!developmentMissionAccess && !practice && MISSIONS.some(m => m.course.id === course.id)) {
    const issues = missionReadiness(course, doodle, workshopData.setup, workshopData.engineLevel);
    if (issues.length) { toast(issues[0]); return; }
  }
  if (!doodle.parts.length) {
    const sheet = $("sheet");
    sheet.classList.remove("is-nope");
    void sheet.offsetWidth;
    sheet.classList.add("is-nope");
    toast("Desenează întâi o invenție.");
    sound.undo();
    return;
  }
  if (!keepInvention()) return;
  runCarId = workshopData.selected;
  $("build-banner").hidden = false;
  window.setTimeout(() => $("build-banner").hidden = true, 1600);
  launch();
  sound.go();
}

function launch() {
  lastIncidentNotice = -Infinity;
  lastIncidentPriority = 0;
  persistDamage();
  $("redraw").querySelector("span")!.textContent = practice ? practiceReturnLabel() : "La masă";
  $("pause-edit").textContent = practice ? practiceReturnLabel() : "Modifică invenția";
  $("result-workshop").textContent = practice ? practiceReturnLabel() : "Înapoi în atelier";
  timedOut = false;
  paused = false;
  clearControls();
  $("paused").hidden = true;
  clearTimeout(overTimer);
  $("result").hidden = true;
  body.classList.remove("is-stuck");
  sim = new Sim(course, doodle, { engineLevel: workshopData.engineLevel, setup: { ...workshopData.setup, nitro: !!workshopData.nitroOwned && !!workshopData.setup.nitro } });
  savedDamageVersion = 0;
  view.reset();
  input = 0;
  started = false;
  t0 = 0;
  acc = 0;
  stuckSince = 0;
  card = null;
  setPedals();
  $("time").textContent = "0.00";
  setState("drive");
}

function toDraw() {
  persistDamage();
  paused = false;
  clearControls();
  $("paused").hidden = true;
  if (practice) { practice = false; course = COURSES[courseIndex]; view.setCourse(course); }
  refreshBrief();
  clearTimeout(overTimer);
  $("result").hidden = true;
  body.classList.remove("is-stuck");
  sim = null;
  input = 0;
  sound.motorOff();
  setState("draw");
  refreshDraw();
  requestAnimationFrame(() => pad.resize());
}

function setInput(v: number) {
  if (state !== "drive" || paused) v = 0;
  if (v === input) return;
  input = v;
  if (v !== 0 && !started && sim) {
    started = true;
    t0 = sim.t;
    stuckSince = sim.t;
    if (!saved.driven) {
      saved.driven = true;
      body.classList.add("driven");
      persist();
    }
  }
  setPedals();
}

function setPedals() {
  const nitro = $("nitro") as HTMLButtonElement;
  nitro.hidden = !sim?.tuning.setup?.nitro;
  nitro.disabled = !!sim && (sim.nitroRemaining <= 0 || sim.finished || sim.fell);
  nitro.classList.toggle("is-active", !!sim?.nitroActive && !paused);
  ($("nitro-meter") as HTMLMeterElement).value = sim?.nitroRemaining ?? 3;

  $("pedal-go").classList.toggle("is-down", input > 0);
  $("pedal-back").classList.toggle("is-down", input < 0);
}

function clock(): number {
  if (!sim || !started) return 0;
  return (sim.finished ? sim.finishT : sim.t) - t0;
}

function tick(dt: number) {
  if (!sim) return;
  setPedals();
  acc = Math.min(acc + dt, STEP * 4);
  while (acc >= STEP) {
    acc -= STEP;
    const wasDone = sim.finished || sim.fell;
    const beforeIncidents = { ...sim.incidents };
    sim.step(input, nitroHeld);
    const notice = incidentNotice(beforeIncidents, sim.incidents);
    if (!wasDone && notice.text && (sim.t - lastIncidentNotice >= 1.5 || notice.priority > lastIncidentPriority || notice.priority === 3)) {
      toast(notice.text); lastIncidentNotice = sim.t; lastIncidentPriority = notice.priority;
    }
    if (sim.damageVersion !== savedDamageVersion) persistDamage();
    let worst = 0;
    for (const h of sim.hits) {
      const rel = h.power / Math.max(1, sim.mass);
      if (rel > 0.35) {
        worst = Math.max(worst, rel);
        if (rel > 0.6) view.puff(h.x, h.y, Math.min(6, Math.round(rel * 3)), 1.5 + rel);
      }
    }
    if (worst > 0.45) {
      view.impact(sim.lead, worst * 4);
      for (const p of sim.parts) if (p.part.kind === "wheel") view.impact(p.body, worst * 2);
      sound.thud(worst * 4);
    }
    view.wheelDust(sim, input);
    if (!wasDone && sim.finished) {
      if (course.deadline && clock() > course.deadline) { timedOut = true; flop(false); }
      else finish();
    }
    if (!wasDone && sim.fell) flop(true);
  }
  if (state !== "drive") return;
  if (course.deadline && started && clock() > course.deadline) { timedOut = true; flop(false); return; }
  $("time").textContent = formatTime(clock());
  const speed = sim.lead ? Math.round(Math.abs(sim.lead.getLinearVelocity().x) * 3.6) : 0;
  $("drive-stats").textContent = started ? `${speed} km/h · ${Math.round(sim.progress() * 100)}% · ${Math.max(0, Math.round((1 - sim.progress()) * (course.finishX - sim.startX)))} m rămași${course.deadline ? ` · ${Math.max(0, course.deadline - clock()).toFixed(1)} s` : ""}` : "Dreapta / D / Space: accelerezi · Stânga / A: marșarier · Shift: nitro";
  if (course.trailerCargo) $("drive-stats").textContent += ` - Materiale in remorca: ${sim.deliveryRemaining}/${course.trailerCargo}`;
  if (sim.serviceHint) $("drive-stats").textContent = sim.serviceHint + (sim.cargoLoaded ? ` - Materiale ${sim.deliveryRemaining}/${course.trailerCargo}` : sim.cargoDelivered ? " - Descarcat" : "");
  const approach = course.jumps?.find(j => sim!.lead && sim!.lead.getPosition().x > j.x - 14 && sim!.lead.getPosition().x < j.x);
  if (approach && started) {
    $("drive-stats").textContent = `Pod rupt · ${approach.w} m · ${speed} km/h / ~${Math.ceil(approach.minSpeed * 3.6)} recomandat · ${speed < approach.minSpeed * 3.6 ? "Mai mult elan" : "Viteză bună · stabilizează aterizarea"}`;
  }
  if (course.cargoTiltLimit && sim.lead && started) {
    const angle = Math.abs(Math.atan2(Math.sin(sim.lead.getAngle()), Math.cos(sim.lead.getAngle())));
    $("drive-stats").textContent += angle > course.cargoTiltLimit * 0.7 ? " · LĂZILE SE ÎNCLINĂ · încetinește" : " · Încărcătură stabilă";
  }
  $<HTMLElement>("dot").style.left = `${(sim.progress() * 100).toFixed(1)}%`;
  // Nothing gained for a while: offer a way out, without taking the wheel away.
  const idle = sim.t - Math.max(sim.lastGain, stuckSince);
  body.classList.toggle("is-stuck", started && idle > 4.5);
  $("stuck").querySelector("b")!.textContent = course.tunnel && sim.lead && sim.lead.getPosition().x > course.tunnel.x - 5 && sim.lead.getPosition().x < course.tunnel.x + course.tunnel.w
    ? "Tunelul te oprește? Încearcă o caroserie mai joasă."
    : "Te-ai blocat? Încearcă marșarier sau modifică invenția.";
}

function finish() {
  if (!sim) return;
  const time = sim.finishT - t0;
  const stars = starsFor(course, time);
  const score = raceScore(course, time, sim.incidents);
  const old = saved.best[course.id];
  const mission = !practice ? MISSIONS.find(m => m.course.id === course.id) : undefined;
  let reward: ReturnType<typeof payout> | null = null;
  if (mission) {
    const v = keepInvention();
    if (v) recordMission(v, course.id, mission.achievement, time);
    reward = payout(workshopData, course.id, stars, time, old, score.total);
    workshopData.activeOrder = Math.min(MISSIONS.length - 1, Math.max(workshopData.activeOrder, MISSIONS.indexOf(mission) + 1));
    if (!saveWorkshop(workshopData)) toast("Progresul nu a putut fi salvat în browser.");
  }
  const best = !old || time < old.time;
  if (best || stars > old.stars || score.total > (old.score ?? -1)) saved.best[course.id] = { time: Math.min(time, old?.time ?? Infinity), stars: Math.max(stars, old?.stars ?? 0), score: Math.max(score.total, old?.score ?? 0) };
  persist();
  input = 0;
  setPedals();
  $("time").textContent = formatTime(time);
  $<HTMLElement>("dot").style.left = "100%";
  setState("over");
  view.party();
  sound.win();
  const info: CardInfo = { doodle, course, index: courseIndex, total: COURSES.length, time, stars };
  overTimer = window.setTimeout(() => {
    showResult({
      win: true,
      title: practice ? "Test încheiat!" : mission ? "Comandă rezolvată!" : "Ai reușit!",
      num: formatTime(time),
      unit: "s",
      scoreSummary: `<b>Scor: ${score.total} puncte</b><br>Finalizare +${score.finish} · Timp +${score.speed} · Incidente −${score.penalty}<br>${sim!.incidents.impacts} lovituri puternice · ${sim!.incidents.dents} deformări · ${sim!.incidents.looseWheels} roți slăbite · ${sim!.incidents.lostWheels} roți desprinse`,
      stars,
      note: practice ? "Testarea este gratuită. Înapoi la masă pentru următoarea idee." : mission ? reward?.first ? `<b>+${reward.amount} monede · +${reward.reputation} reputație</b> ${chapterForMission(MISSIONS.indexOf(mission)).episodes[MISSIONS.indexOf(mission) - chapterForMission(MISSIONS.indexOf(mission)).start].outcome}${chapterProgress(workshopData.completed, chapterForMission(MISSIONS.indexOf(mission))) === chapterForMission(MISSIONS.indexOf(mission)).episodes.length ? `<br><b>Capitolul ${chapterForMission(MISSIONS.indexOf(mission)).number} incheiat!</b> ${chapterForMission(MISSIONS.indexOf(mission)).ending}` : ""}` : `<b>+${reward?.amount ?? 0} monede</b> ${reward?.recordBonus ? `Record personal nou! Include +${reward.recordBonus} monede bonus.` : "Plată pentru reluare. Îmbunătățește timpul, stelele sau scorul pentru un bonus de record."}` : best && old ? `<b>Record nou</b> Ai depășit ${formatTime(old.time)} s.` : best ? "<b>Prima reușită</b> pe acest traseu." : `Recordul tău: ${formatTime(old!.time)} s.`,
      info,
    });
  }, 900);
}

function flop(fell: boolean) {
  if (!sim) return;
  const distance = sim.distance();
  input = 0;
  setPedals();
  setState("over");
  if (fell && !sim.cargoLost) sound.splash();
  else sound.flop();
  const info: CardInfo = { doodle, course, index: courseIndex, total: COURSES.length, distance, fell };
  overTimer = window.setTimeout(
    () => {
      showResult({
        win: false,
        title: sim?.cargoLost ? "Ai pierdut încărcătura!" : timedOut ? "Poșta a închis!" : fell ? "Ups!" : "Blocat?",
        num: String(Math.round(distance)),
        unit: "m",
        stars: 0,
        note: sim?.cargoLost && course.trailerCargo ? "Ai pierdut materiale din remorca. Deseneaza pereti mai inalti si condu lin, mai ales la franare. Incercarea este gratuita." : sim?.cargoLost ? "Lăzile s-au desprins la înclinare. Frânează înainte de zona marcată ÎNCET și accelerează ușor peste denivelări. Nu ai pierdut monede." : timedOut ? "Termenul a trecut. Încearcă transmisia sport sau o construcție mai stabilă. Nu ai pierdut monede." : fell ? "Invenția a căzut. Încearcă mai mult avânt sau o construcție mai stabilă. Încercarea nu te costă nimic." : "Încearcă alte roți sau schimbă forma. Redesenarea este gratuită.",
        info,
      });
    },
    fell ? 700 : 200,
  );
}

interface Result {
  scoreSummary?: string;
  win: boolean;
  title: string;
  num: string;
  unit: string;
  stars: number;
  note: string;
  info: CardInfo;
}

function showResult(r: Result) {
  const el = $("result");
  el.classList.toggle("is-win", r.win);
  el.classList.toggle("is-flop", !r.win);
  $("result-course").textContent = `${String(courseIndex + 1).padStart(2, "0")}  ${course.name}`;
  $("result-title").textContent = r.title;
  $("result-num").textContent = r.num;
  $("result-unit").textContent = r.unit;
  $("result-note").innerHTML = r.note + (r.scoreSummary ? `<div class="result-score">${r.scoreSummary}</div>` : "");
  $("stars").innerHTML = [0, 1, 2].map((i) => STAR.replace("<svg", `<svg style="--i:${i}" class="${i < r.stars ? "on" : ""}"`)).join("");
  const next = $("next");
  const missionIndex = MISSIONS.findIndex(m => m.course.id === course.id);
  const missionRun = missionIndex >= 0;
  const nextMission = MISSIONS.findIndex((m, i) => i !== missionIndex && !workshopData.completed.includes(m.course.id) && missionUnlocked(i, workshopData.completed));
  next.dataset.mission = missionRun && nextMission >= 0 ? String(nextMission) : "";
  next.hidden = !r.win || practice || (missionRun && nextMission < 0);
  $("share").hidden = missionRun || practice;
  $("again").hidden = missionRun && r.win;
  $("result-redraw").hidden = missionRun && r.win;
  $("card").hidden = missionRun || practice;
  $("result-workshop").hidden = false;
  next.querySelector("span")!.textContent = missionRun ? "Următoarea misiune" : courseIndex === COURSES.length - 1 ? "Înapoi la început" : "Următorul traseu";
  $("share-label").textContent = canShareFiles() ? (r.win ? "Share" : "Share the flop") : "Save picture";
  el.hidden = false;
  if (r.win) for (let i = 0; i < r.stars; i++) window.setTimeout(() => sound.star(i), 500 + i * 280);
  ($(r.win && !next.hidden ? "next" : r.win ? "result-workshop" : "result-redraw") as HTMLButtonElement).focus({ preventScroll: true });
  void makeCard(r.info);
}

async function makeCard(info: CardInfo) {
  card = null;
  const img = $<HTMLImageElement>("card");
  img.removeAttribute("src");
  try {
    await document.fonts.ready;
  } catch {
    /* draw with the fallback face */
  }
  const cv = drawCard(info);
  const blob = await cardBlob(cv);
  if (!blob) return;
  const won = info.time !== undefined;
  card = {
    blob,
    name: `rivet-island-${info.course.id}.png`,
    text: won
      ? `My doodle finished ${info.course.name} in ${formatTime(info.time!)} s on Rivet Island.`
      : `My doodle made it ${Math.round(info.distance ?? 0)} m on ${info.course.name} in Rivet Island.`,
  };
  img.src = URL.createObjectURL(blob);
}

async function share(infoIfNone?: CardInfo) {
  if (!card && infoIfNone) await makeCard(infoIfNone);
  if (!card) return;
  const how = await shareCard(card.blob, card.name, card.text);
  if (how === "saved") toast("Picture saved");
}

// ---------- course picker ----------

function drawCourseThumb(cv: HTMLCanvasElement, c: Course) {
  const ctx = cv.getContext("2d")!;
  const W = cv.width;
  const H = cv.height;
  ctx.fillStyle = c.theme.sky;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = c.theme.sun;
  ctx.beginPath();
  ctx.arc(W * 0.82, H * 0.3, H * 0.2, 0, Math.PI * 2);
  ctx.fill();
  let minY = Infinity;
  let maxY = -Infinity;
  for (const piece of c.ground) {
    for (const p of piece) {
      if (p.x < -2 || p.x > c.finishX + 4 || p.y > 20 || p.y < -13) continue;
      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);
    }
  }
  const sx = W / (c.finishX + 8);
  const sy = Math.min(sx * 2.4, (H * 0.5) / Math.max(1, maxY - minY));
  const X = (x: number) => (x + 3) * sx;
  const Y = (y: number) => H * 0.42 + (y - minY) * sy;
  ctx.lineJoin = "round";
  for (const piece of c.ground) {
    ctx.beginPath();
    ctx.moveTo(X(piece[0].x), H + 10);
    for (const p of piece) ctx.lineTo(X(p.x), Math.min(H + 10, Y(Math.max(p.y, minY - 4))));
    ctx.lineTo(X(piece[piece.length - 1].x), H + 10);
    ctx.closePath();
    ctx.fillStyle = c.theme.ground;
    ctx.fill();
    ctx.strokeStyle = c.theme.night ? "#0f0c2e" : INK;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  for (const p of c.props) {
    if (p.type === "crate") continue;
    if (p.type === "log" || p.type === "rock") {
      ctx.fillStyle = p.type === "log" ? "#f4b860" : INK;
      ctx.beginPath();
      ctx.arc(X(p.x), Y(p.y), Math.max(2.5, p.r * sx), 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    if (p.type === "seesaw") {
      ctx.moveTo(X(p.x - p.w / 2 - 0.9), Y(p.y) + 3);
      ctx.lineTo(X(p.x + p.w / 2 + 0.9), Y(p.y) - 10);
    } else {
      ctx.moveTo(X(p.x), Y(p.y));
      ctx.quadraticCurveTo(X(p.x + p.w / 2), Y(p.y) + 12, X(p.x + p.w), Y(p.y2));
    }
    ctx.stroke();
  }
}

function openCourses() {
  sound.wake();
  sound.tick();
  $("total-stars").textContent = `${COURSES.reduce((sum, c) => sum + (saved.best[c.id]?.stars ?? 0), 0)} / ${COURSES.length * 3} stars`;
  const grid = $("course-grid");
  grid.innerHTML = "";
  COURSES.forEach((c, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "course";
    b.style.setProperty("--i", String(i));
    if (i === courseIndex) b.setAttribute("aria-current", "true");
    const cv = document.createElement("canvas");
    cv.width = 500;
    cv.height = 200;
    drawCourseThumb(cv, c);
    const best = saved.best[c.id];
    const stars = [0, 1, 2].map((k) => STAR.replace("<svg", `<svg class="${best && k < best.stars ? "on" : ""}"`)).join("");
    const info = document.createElement("div");
    info.className = "course-body";
    info.innerHTML = `<strong></strong><em></em><span class="mini-stars"><div>${stars}</div><span>${best ? formatTime(best.time) + " s" : ""}</span></span>`;
    info.querySelector("strong")!.textContent = c.name;
    info.querySelector("em")!.textContent = c.blurb;
    const no = document.createElement("span");
    no.className = "no";
    no.textContent = String(i + 1).padStart(2, "0");
    b.append(cv, no, info);
    b.addEventListener("click", () => {
      sound.pop();
      setCourse(i);
      closeCourses();
    });
    grid.appendChild(b);
  });
  $("courses").hidden = false;
  $("courses-close").focus({ preventScroll: true });
}

function closeCourses() {
  $("courses").hidden = true;
  $("course").focus({ preventScroll: true });
}

// ---------- wiring ----------

function wire() {
  const raceActions = document.querySelector<HTMLElement>(".top-right")!;
  raceActions.prepend($("pause"), $("retry"));
  document.querySelectorAll<HTMLButtonElement>("[data-editor-tab]").forEach(b => b.addEventListener("click", () => openWorkshop(b.dataset.editorTab)));
  pad.onChange = refreshDraw;
  $("utility-mode").addEventListener("click", () => {
    const before = structuredClone(workshopData);
    workshopData.setup = {...workshopData.setup, utility: !workshopData.setup.utility};
    const car = workshopData.inventions.find(v => v.id === workshopData.selected);
    if (car) car.setup = {...workshopData.setup};
    if (!saveWorkshop(workshopData)) { Object.assign(workshopData, before); toast("Modul nu a putut fi salvat."); }
    refreshDraw();
  });
  $("go").addEventListener("click", construct);
  const assembly = $<HTMLDialogElement>("assembly");
  $("assembly-test").addEventListener("click", () => { assembly.close(); startPractice(); });
  $("assembly-mission").addEventListener("click", () => { assembly.close(); startDrive(); });
  $("assembly-edit").addEventListener("click", () => assembly.close());
  document.querySelectorAll<HTMLButtonElement>("[data-drawing-tool]").forEach(button => {
    button.addEventListener("click", () => {
      pad.tool = button.dataset.drawingTool as typeof pad.tool;
      document.querySelectorAll<HTMLButtonElement>("[data-drawing-tool]").forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    });
  });
  $("back-workshop").addEventListener("click", () => practice ? returnFromDrive() : openWorkshop());
  $("result-workshop").addEventListener("click", () => practice ? returnFromDrive() : openWorkshop("garage"));
  $("new-car").addEventListener("click", newCar);
  $("save-invention").addEventListener("click", () => { if (keepInvention()) openWorkshop("garage"); });
  $("undo").addEventListener("click", () => pad.undo());
  $("redo").addEventListener("click", () => pad.redo());
  $("pause").addEventListener("click", pauseDrive);
  $("resume").addEventListener("click", resumeDrive);
  $("pause-edit").addEventListener("click", returnFromDrive);
  $("clear").addEventListener("click", () => pad.clear());
  $("course").addEventListener("click", openCourses);
  $("courses-close").addEventListener("click", closeCourses);
  $("mute").addEventListener("click", () => {
    sound.wake();
    sound.setMuted(!sound.muted);
    $("mute").setAttribute("aria-pressed", String(sound.muted));
    persist();
    if (!sound.muted) sound.tick();
  });
  $("redraw").addEventListener("click", returnFromDrive);
  $("retry").addEventListener("click", () => {
    sound.tick();
    launch();
  });
  $("stuck-redraw").addEventListener("click", toDraw);
  $("stuck-share").addEventListener("click", () => {
    if (!sim) return;
    void share({ doodle, course, index: courseIndex, total: COURSES.length, distance: sim.distance(), fell: false });
  });
  $("next").addEventListener("click", () => {
    const mission = $("next").dataset.mission;
    if (mission) { openWorkshop("orders"); workshop.openOrder(Number(mission)); return; }
    setCourse(courseIndex + 1);
    view.follow(0, 0, 0.64, 0, true);
    launch();
    sound.go();
  });
  $("again").addEventListener("click", () => {
    launch();
    sound.go();
  });
  $("result-redraw").addEventListener("click", toDraw);
  $("share").addEventListener("click", () => void share());
  $("card").addEventListener("click", () => void share());

  // Hold anywhere to go. The left quarter of the screen is reverse.
  const zone = $("zone");
  let nitroPointer = false;
  const held = new Map<number, number>();
  const sync = () => {
    let v = 0;
    for (const dir of held.values()) v = dir;
    nitroHeld = !!sim?.tuning.setup?.nitro && (nitroPointer || keys.has("ShiftLeft") || keys.has("ShiftRight"));
    setInput(v || keyInput() || (nitroHeld ? 1 : 0));
  };
  zone.addEventListener("pointerdown", (e) => {
    sound.wake();
    try {
      zone.setPointerCapture(e.pointerId);
    } catch {
      /* nothing to capture */
    }
    held.set(e.pointerId, e.clientX < window.innerWidth * 0.26 ? -1 : 1);
    sync();
    e.preventDefault();
  });
  const release = (e: PointerEvent) => {
    held.delete(e.pointerId);
    sync();
  };
  zone.addEventListener("pointerup", release);
  zone.addEventListener("pointercancel", release);
  zone.addEventListener("contextmenu", (e) => e.preventDefault());

  const keys = new Set<string>();
  clearControls = () => { keys.clear(); held.clear(); nitroPointer = false; nitroHeld = false; setInput(0); };
  const nitroButton = $("nitro");
  nitroButton.addEventListener("pointerdown", e => {
    if (state !== "drive" || paused) return;
    sound.wake(); nitroPointer = true; nitroButton.setPointerCapture(e.pointerId); sync(); e.preventDefault();
  });
  const releaseNitro = () => { nitroPointer = false; sync(); };
  nitroButton.addEventListener("blur", releaseNitro);
  nitroButton.addEventListener("pointerup", releaseNitro);
  nitroButton.addEventListener("pointercancel", releaseNitro);
  nitroButton.addEventListener("lostpointercapture", releaseNitro);
  nitroButton.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); nitroPointer = true; sync(); }
  });
  nitroButton.addEventListener("keyup", e => {
    if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); e.stopPropagation(); releaseNitro(); }
  });

  const keyInput = () =>
    keys.has("ArrowRight") || keys.has("KeyD") || keys.has("Space") || keys.has("ArrowUp")
      ? 1
      : keys.has("ArrowLeft") || keys.has("KeyA")
        ? -1
        : 0;
  window.addEventListener("keydown", (e) => {
    if (e.repeat) {
      if (state === "drive") e.preventDefault();
      return;
    }
    const tag = (e.target as HTMLElement).tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || state === "workshop" || assembly.open) return;
    if (state === "drive" && (e.code === "KeyP" || e.code === "Escape")) {
      e.preventDefault();
      if (paused) resumeDrive(); else pauseDrive();
      return;
    }
    if (paused) {
      if (e.code === "Tab") {
        e.preventDefault();
        ($(document.activeElement === $("resume") ? "pause-edit" : "resume")).focus();
      }
      return;
    }
    if (!$("courses").hidden) {
      if (e.code === "Escape") closeCourses();
      return;
    }
    if (state === "draw") {
      if (e.code === "Enter" && tag !== "BUTTON") construct();
      else if (e.code === "KeyZ" || e.code === "Backspace" || ((e.ctrlKey || e.metaKey) && e.code === "KeyY")) {
        e.preventDefault();
        if ((e.code === "KeyZ" && e.shiftKey) || e.code === "KeyY") pad.redo(); else pad.undo();
      }
      return;
    }
    if (e.code === "KeyR") {
      launch();
      return;
    }
    if (e.code === "Escape" || e.code === "KeyE") {
      toDraw();
      return;
    }
    if (state === "drive") {
      sound.wake();
      keys.add(e.code);
      if (keyInput() || e.code.startsWith("Shift")) e.preventDefault();
      sync();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
    sync();
  });
  window.addEventListener("blur", () => {
    keys.clear();
    held.clear();
    nitroPointer = false; nitroHeld = false;
    sync();
    pauseDrive();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { sound.motorOff(); pauseDrive(); }
  });

  const onResize = () => {
    view.resize();
    pad.resize();
  };
  window.addEventListener("resize", onResize);
  window.addEventListener("orientationchange", () => setTimeout(onResize, 250));
  // Stop the page from scrolling or zooming under a drawing finger.
  document.addEventListener("touchmove", (e) => {
    if (!(e.target as HTMLElement).closest(".courses, .result-card, .workshop, .pause-overlay, .assembly, .mission-picker")) e.preventDefault();
  }, { passive: false });
  document.addEventListener("gesturestart", (e) => e.preventDefault());
}

// ---------- the loop ----------

let last = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (sim && !paused) tick(dt);
  if (sim && sim.lead) {
    const p = sim.lead.getPosition();
    const v = sim.lead.getLinearVelocity();
    const ahead = Math.max(-3, Math.min(5, v.x * 0.45)) + (view.w / view.ppm) * 0.12;
    view.follow(Math.min(p.x + ahead, course.finishX + 3), Math.min(p.y, course.killY - 4), 0.64, dt);
    sound.motor(state === "drive" && !paused && input !== 0, Math.hypot(v.x, v.y));
  } else {
    view.follow((view.w / view.ppm) * 0.18, 0, 0.86, dt);
  }
  view.draw(sim, dt);
  if (state === "draw") pad.draw(dt);
  requestAnimationFrame(frame);
}

function boot() {
  document.querySelectorAll<HTMLElement>(".brand i").forEach((el, i) => el.style.setProperty("--i", String(i)));
  $("mute").setAttribute("aria-pressed", String(sound.muted));
  if (saved.driven) body.classList.add("driven");
  buildSwatches();
  buildStarters();
  wire();
  view.resize();
  setCourse(courseIndex);
  view.follow((view.w / view.ppm) * 0.18, 0, 0.86, 0, true);
  pad.resize();
  pad.hint = !saved.drawn;
  if (initialDraft.length) pad.set(initialDraft);
  else refreshDraw();
  setState("workshop");
  workshop.show();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
}

boot();

// A handle for automated play-throughs. Harmless, and it keeps the tests honest
// about using the real page.
declare global {
  interface Window {
    __doodle: { state: () => State; sim: () => Sim | null; course: () => number; setCourse: (i: number) => void };
  }
}
window.__doodle = { state: () => state, sim: () => sim, course: () => courseIndex, setCourse };
