import { buildDoodle } from "../engine/doodle";
import { mountedWheelCount } from "../engine/damage";
import { styledDoodle } from "./cosmetics";
import { courseTunnels } from "../engine/courses";
import { MISSIONS } from "../engine/missions";
import { STARTERS, CONSTRUCTION_STARTER } from "../engine/starters";
import { missionUnlocked, chapterForMission, developmentMissionAccess } from "../engine/chapters";
import { missionReadiness } from "../engine/mission-readiness";
import { paintDoodleIn } from "./art";
import type { Invention, WorkshopSave } from "./garage";

export function missionPicker(data: WorkshopSave, index: number, proceed: (car: Invention | null, edit: boolean | "parts") => boolean) {
  if (!missionUnlocked(index, data.completed)) return;
  const mission = MISSIONS[index];
  const chapter = chapterForMission(index);
  const dialog = document.createElement("dialog"); dialog.className = "mission-picker";
  dialog.setAttribute("aria-labelledby", "mission-picker-title");
  dialog.innerHTML = `<header><div><small>PLECARE ÎN MISIUNE</small><h2 id="mission-picker-title"></h2></div><button class="mission-picker-close" type="button" aria-label="Înapoi la comenzi">×</button></header>
    <p class="mission-picker-objective"></p><label>Cu ce mașină pleci?<select class="mission-car-select"></select></label>
    <div class="mission-car-preview"></div><p class="mission-car-info" role="status"></p>
    <ul class="mission-requirements"></ul><div class="mission-picker-actions"><button class="go small mission-start" type="button"><span>Pornește misiunea</span></button><button class="pill mission-parts" type="button">Pregătește piesele la Elevator</button><button class="pill mission-edit" type="button">Modifică înainte de plecare</button></div>`;
  dialog.querySelector("h2")!.textContent = mission.course.name;
  dialog.querySelector("header small")!.textContent = `CAPITOLUL ${chapter.number} - MISIUNEA ${index - chapter.start + 1}/${chapter.episodes.length}`;
  dialog.querySelector(".mission-picker-objective")!.textContent = mission.objective;
  if (mission.course.cargoTiltLimit) dialog.querySelector(".mission-picker-objective")!.textContent += " Lăzile se desprind dacă înclini prea mult vehiculul. Încetinește la denivelări.";
  const select = dialog.querySelector<HTMLSelectElement>("select")!;
  for (const car of data.inventions) {
    const option = document.createElement("option"); option.value = car.id;
    option.textContent = car.name + (car.id === data.selected ? " · principală" : ""); select.append(option);
  }
  const loan = mission.course.trailerCargo ? CONSTRUCTION_STARTER : STARTERS[0];
  const preset = document.createElement("option"); preset.value = ""; preset.textContent = `Masina de imprumut - ${loan.name}`; select.append(preset);
  const preferred = data.inventions.find(v => v.id === data.selected) ?? data.inventions[0];
  // When the current vehicle cannot perform the job, offer the free loan first.
  select.value = preferred && missionReadiness(mission.course, styledDoodle(preferred), preferred.setup, data.engineLevel).length === 0 ? preferred.id : "";
  const selectedCar = () => data.inventions.find(v => v.id === select.value) ?? null;
  const render = () => {
    const car = selectedCar();
    const doodle = car ? styledDoodle(car) : buildDoodle(loan.strokes);
    const canvas = document.createElement("canvas"); canvas.width = 840; canvas.height = 400;
    canvas.setAttribute("aria-label", car?.name ?? loan.name);
    paintDoodleIn(canvas.getContext("2d")!, doodle, 30, 20, 780, 360);
    dialog.querySelector(".mission-car-preview")!.replaceChildren(canvas);
    const height = doodle.box.maxY - doodle.box.minY;
    const tunnels = courseTunnels(mission.course);
    const clearance = tunnels.length ? Math.min(...tunnels.map(t => t.clearance)) : Infinity;
    const tooTall = height > clearance;
    const info = dialog.querySelector<HTMLElement>(".mission-car-info")!;
    info.textContent = `${mountedWheelCount(doodle)} roți montate · ${height.toFixed(2)} m înălțime` +
      (tooTall ? ` · Depășește tunelul de ${clearance.toFixed(2)} m. Poți modifica mașina sau alege alta.` : car ? " · Cu piesele montate pe această mașină." : " · Disponibilă gratuit; piesele standard pot necesita îmbunătățiri pentru această misiune.");
    info.classList.toggle("too-tall", tooTall);
    const issues = missionReadiness(mission.course, doodle, car?.setup ?? (mission.course.trailerCargo ? { gearing: "balanced", suspension: "road", utility: true } : undefined), data.engineLevel);
    const requirements = dialog.querySelector(".mission-requirements")!; requirements.replaceChildren();
    for (const text of issues) { const li = document.createElement("li"); li.textContent = text; requirements.append(li); }
    // In the local dev server, being able to open any mission also means being
    // able to launch it.  We still show the readiness notes for quick testing.
    dialog.querySelector<HTMLButtonElement>(".mission-start")!.disabled = !developmentMissionAccess && issues.length > 0;
  };
  select.onchange = render;
  dialog.querySelector<HTMLButtonElement>(".mission-picker-close")!.onclick = () => dialog.close();
  dialog.querySelector<HTMLButtonElement>(".mission-start")!.onclick = () => { if (proceed(selectedCar(), false)) dialog.close(); };
  dialog.querySelector<HTMLButtonElement>(".mission-edit")!.onclick = () => { if (proceed(selectedCar(), true)) dialog.close(); };
  dialog.querySelector<HTMLButtonElement>(".mission-parts")!.onclick = () => { if (proceed(selectedCar(), "parts")) dialog.close(); };
  dialog.addEventListener("close", () => dialog.remove());
  document.body.append(dialog); render(); dialog.showModal();
}
