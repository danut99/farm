import type { Invention, WorkshopSave } from "./garage";
import { styledDoodle } from "./cosmetics";
import { paintDoodleOnPlatform } from "./art";
import { MISSIONS } from "../engine/missions";

export function garageHome(el: HTMLElement, data: WorkshopSave, nav: {
  edit(): void; fresh(): void; test(): void; orders(): void; collection(): void; parts(): void;
  load(v: Invention): void;
}) {
  const car = data.inventions.find(v => v.id === data.selected) ?? data.inventions[0];
  el.innerHTML = `
    <section class="reference-hub ${car ? "has-car" : "is-empty"}" aria-label="Garaj">
      <div class="atelier-scene-heading"><b>IDEI PE ROȚI.</b><span>Atelierul tău de invenții</span></div>
      <div class="reference-room">
        <div class="atelier-vehicle-stage">
        <img class="reference-room-art atelier-desktop-backdrop" src="./atelier-stage.svg" alt="" />
        <img class="reference-room-art atelier-mobile-backdrop" src="./atelier-mobile.svg" alt="" />
        <div class="garage-car-slot"></div>
        <div class="first-car-callout"><b></b><span></span></div>
        </div>
        <div class="atelier-scene-actions">
        <button class="room-hotspot room-draw" id="workshop-start" type="button"></button>
        <button class="room-hotspot room-tune" type="button">Elevator &amp; reglaje</button>
        <button class="room-hotspot room-collection" type="button">Garajul meu</button>
        <button class="room-hotspot room-test" type="button">Pista de testare</button>
        </div>
        <button class="room-order-board" type="button"><span class="order-pin" aria-hidden="true"></span><small>PANOUL CU COMENZI</small><b></b><span class="room-order-client"></span><em></em></button>
      </div>
    </section>`;
  const slot = el.querySelector<HTMLElement>(".garage-car-slot")!;
  const start = el.querySelector<HTMLButtonElement>("#workshop-start")!;
  const callout = el.querySelector<HTMLElement>(".first-car-callout")!;
  if (!car) {
    slot.innerHTML = '<span class="empty-lift-label"><svg viewBox="0 0 300 140" aria-hidden="true"><path d="M20 100V76l49-8 35-39h88l39 39 49 12v20Z"/><circle cx="77" cy="105" r="23"/><circle cx="225" cy="105" r="23"/></svg>Loc pentru prima ta mașină</span>';
    start.textContent = "✎ Desenează prima mașină";
    start.onclick = nav.edit;
    callout.querySelector("b")!.textContent = "Garajul tău începe cu o idee.";
    callout.querySelector("span")!.textContent = "Desenează caroseria și roțile. Construiește, testează și revino oricând la masă.";
  } else {
    const cv = document.createElement("canvas");
    cv.className = "atelier-desktop-car";
    cv.width = 1000; cv.height = 560;
    cv.setAttribute("aria-label", car.name + " pe platforma atelierului");
    paintDoodleOnPlatform(cv.getContext("2d")!, styledDoodle(car), 500, 365, 310, 170);
    slot.append(cv);
    const mobile = document.createElement("canvas"); mobile.className = "atelier-mobile-car";
    mobile.width = 800; mobile.height = 740; mobile.setAttribute("aria-label", car.name);
    paintDoodleOnPlatform(mobile.getContext("2d")!, styledDoodle(car), 400, 580, 510, 275);
    slot.append(mobile);
    start.textContent = "✎ Masa de desen";
    start.onclick = () => nav.load(car);
    callout.querySelector("b")!.textContent = car.name;
    callout.querySelector("span")!.textContent = "Pe elevator · pregătită pentru următoarea idee";
  }
  el.querySelector<HTMLButtonElement>(".room-tune")!.onclick = nav.parts;
  el.querySelector<HTMLButtonElement>(".room-collection")!.onclick = nav.collection;
  const mission = MISSIONS[data.activeOrder];
  const board = el.querySelector<HTMLButtonElement>(".room-order-board")!;
  board.querySelector("b")!.textContent = mission.course.name;
  board.querySelector(".room-order-client")!.textContent = mission.client;
  board.querySelector("em")!.textContent = data.completed.includes(mission.course.id) ? "Comandă rezolvată · Vezi panoul" : "O nouă aventură te așteaptă";
  board.onclick = nav.orders;
  const test = el.querySelector<HTMLButtonElement>(".room-test")!;
  test.disabled = !car;
  test.onclick = () => { if (car) { nav.load(car); nav.test(); } };
}
