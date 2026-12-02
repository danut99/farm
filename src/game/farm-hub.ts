import type { WorkshopSave } from "./garage";
import "./story-home.css";
import "./story-fit.css";
import "./title-screen.css";
import "./title-tractor.css";
import { farmVista } from "./farm-vista";
import { farmCycle, CROPS } from "../engine/farm-cycle";
import { tractorScene } from "./tractor-art";
import { pickupArt } from "./wheat-delivery-play";
import { combineArt } from "./combine-art";
import { farmOwned } from "../engine/farm-contracts";

type Vehicle = "tractor" | "t40" | "pickup" | "combine";

/** A readable play-map: field, workshop, then the road into town. */
function farmHomeScene() {
  const tree = (x: number, y: number, s = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0v-48" stroke="#86603e" stroke-width="10" stroke-linecap="round"/><path d="M-34-36q-20-27 7-39 1-29 28-28 29-5 31 25 31 9 14 39-22 16-43 5-23 13-37-2Z" fill="#558b5b" stroke="#243f35" stroke-width="3" stroke-linejoin="round"/><path d="M-18-73q11-12 25-8" fill="none" stroke="#82ac69" stroke-width="3"/></g>`;
  const crop = Array.from({ length: 18 }, (_, i) => {
    const x = 76 + (i % 6) * 25,
      y = 370 + Math.floor(i / 6) * 17;
    return `<path d="M${x} ${y}l-4-13m4 8 5-10m-5 2-5-7" fill="none" stroke="#e1b848" stroke-width="3"/>`;
  }).join("");
  const fence = Array.from(
    { length: 7 },
    (_, i) => `<path d="M${48 + i * 44} 404v-23m0 9h43" fill="none" stroke="#86603e" stroke-width="4"/>`,
  ).join("");
  return `<svg viewBox="0 0 1000 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="1000" height="520" fill="#efdfb6"/><circle cx="770" cy="76" r="37" fill="#ffd467" stroke="#243f35" stroke-width="3"/><g fill="#fff8dd" stroke="#c9ba90" stroke-width="2"><path d="M78 104q-20-30 14-34 14-36 42-12 34-15 42 15 39 0 28 31Z"/><path d="M452 72q-8-21 15-23 18-29 39-8 31-7 34 18 22 3 18 15Z"/></g><path d="M0 258Q147 94 354 221T690 178T1000 214V520H0Z" fill="#b9ca8d"/><path d="M0 303Q208 194 433 276T738 240T1000 263V520H0Z" fill="#8cab75"/><path d="M0 337Q250 283 469 322T758 292T1000 316V520H0Z" fill="#779666"/><path d="M0 384Q194 345 377 377T684 355T1000 372V520H0Z" fill="#c4a575"/><path d="M465 520C495 455 568 431 628 392S720 327 825 304" fill="none" stroke="#243f35" stroke-width="46" stroke-linecap="round"/><path d="M465 520C495 455 568 431 628 392S720 327 825 304" fill="none" stroke="#e6c77e" stroke-width="34" stroke-linecap="round"/><path d="M504 491l18-8m28-35 19-9m28-34 18-10m29-34 17-11m30-30 17-12m31-17 17-11" fill="none" stroke="#b68d50" stroke-width="3"/><g transform="translate(122 389)" stroke="#243f35" stroke-width="4" stroke-linejoin="round"><path d="M0 0v-115l91-61 91 61V0Z" fill="#d77b51"/><path d="M-11-113l102-72 102 72" fill="#9b5340"/><path d="M57 0v-77h67V0" fill="#6c8a69"/><path d="M60-75l60 72m0-72L60-3" fill="none" stroke="#b7c397"/><rect x="-28" y="-35" width="49" height="35" rx="4" fill="#d3ae67"/></g><g transform="translate(362 390)" stroke="#243f35" stroke-width="4" stroke-linejoin="round"><path d="M0 0v-104l74-50 74 50V0Z" fill="#f0c35e"/><path d="M-9-102l83-58 83 58" fill="#d77b51"/><rect x="26" y="-57" width="38" height="57" rx="3" fill="#5a8069"/><rect x="83" y="-83" width="34" height="32" rx="3" fill="#fff3c9"/><path d="M100-83v32m-17-16h34" stroke="#c48e54" stroke-width="3"/><path d="M-15 1h182" stroke="#86603e" stroke-width="8"/><text x="74" y="-120" text-anchor="middle" fill="#243f35" stroke="none" font-size="15" font-weight="900">ATELIER</text></g><g transform="translate(293 413)" stroke="#243f35" stroke-width="3"><path d="M0 0h95l-12-34H21Z" fill="#e76645"/><path d="M27-34h35l9-29H36Z" fill="#e76645"/><circle cx="22" cy="4" r="13" fill="#263c35"/><circle cx="74" cy="4" r="13" fill="#263c35"/><circle cx="22" cy="4" r="5" fill="#f6e8b8"/><circle cx="74" cy="4" r="5" fill="#f6e8b8"/></g><g transform="translate(823 306)" stroke="#243f35" stroke-width="3"><path d="M0 0v-55l38-29 39 29V0Z" fill="#d77b51"/><path d="M-4-54l42-33 44 33" fill="#9b5340"/><rect x="27" y="-30" width="20" height="30" fill="#fff3c9"/><path d="M82 0v-74l27-19 27 19V0Z" fill="#e8d296"/><path d="M109-73v72m-27-48h54" stroke="#b58f5d"/><circle cx="109" cy="-87" r="7" fill="#fff3c9"/><path d="M109-87l-29-24m29 24 24-28m-24 28-23 25m23-25 29 22" fill="none" stroke="#b58f5d" stroke-width="5"/><text x="58" y="-111" text-anchor="middle" fill="#243f35" stroke="none" font-size="14" font-weight="900">SAT</text></g><path d="M43 408H286" stroke="#243f35" stroke-width="3" opacity=".55"/>${fence}${crop}${tree(57, 365, 0.9)}${tree(699, 337, 0.7)}${tree(751, 329, 0.55)}${tree(922, 323, 0.7)}</svg>`;
}

export function fleetArt(id: Vehicle) {
  if (id === "tractor" || id === "t40") return tractorScene(null, "#e76645", true, false, id === "t40" ? "t40" : "t18");
  return id === "pickup"
    ? `<svg viewBox="-150 -150 320 180" role="img" aria-label="Camioneta Marei">${pickupArt(0)}</svg>`
    : `<svg viewBox="-150 -170 300 200" role="img" aria-label="Combina Rivet">${combineArt("wheat", true, 0, { working: false })}</svg>`;
}
export function fleetPage(root: HTMLElement, open: (id: Vehicle) => void, data: WorkshopSave) {
  root.innerHTML = `<section class="fleet-page"><header><small>GARAJUL FERMEI</small><h2>Vehiculele tale</h2><p>Tot ce îți trebuie pentru lucrul pământului și primele livrări.</p></header><p class="fleet-swipe-hint" aria-hidden="true">Glisează pentru celelalte vehicule <span>→</span></p><div class="fleet-grid"></div></section>`;
  for (const [id, title, description] of [
    ["tractor", "Tractorul T18", "Arat, discuit și semănat. Alege utilajul în atelier."],
    ["t40", "Rivet Loader", "Tractorul mare cu încărcător frontal și utilaje late."],
    ["combine", "Combina Rivet", "Recoltează grâu, porumb și orz."],
    ["pickup", "Camioneta Marei", "Până la 3 saci, din hambar până la moară."],
  ] as const) {
    const card = document.createElement("article");
    card.className = "fleet-card";
    card.innerHTML = `<div class="fleet-art">${fleetArt(id)}</div><small>${id === "t40" && !farmOwned(data, "t40") ? "DE CUMPĂRAT" : "DISPONIBIL"}</small><h3>${title}</h3><p>${description}</p><button class="pill" type="button">Vezi în atelier</button>`;
    card.querySelector("button")!.onclick = () => open(id);
    root.querySelector(".fleet-grid")!.append(card);
  }
}
export function farmHub(
  root: HTMLElement,
  data: WorkshopSave,
  nav: { farm(): void; village(): void; fleet(): void; workshop(): void },
) {
  const cycle = farmCycle(data),
    stage = cycle.small;
  const next =
    stage === "empty"
      ? "Începe cu prima brazdă"
      : stage === "ploughed"
        ? "Pregătește terenul cu discul"
        : stage === "cultivated"
          ? "E timpul să semeni"
          : stage === "growing"
            ? "Cultura ta este în creștere"
            : "Recolta este gata de strâns";
  root.innerHTML = `<section class="farm-hub"><header class="farm-hub-intro"><div><small>RIVET · FERMĂ & SAT</small><h1>O zi bună începe la fermă.</h1><p>Lucrează pământul. Pregătește utilajele. Du recolta în sat.</p></div><div class="hub-season"><span>CAPITOLUL 01</span><b>Primele recolte</b></div></header><div class="farm-hub-main"><article class="hub-landscape hub-game-map">${farmHomeScene()}<div class="hub-landscape-label"><span>FERMA MAREI</span><b>${next}</b></div><div class="hub-map-stops"><button type="button" data-hub="farm"><span>01</span><b>Câmpul</b><small>Lucrări agricole</small></button><button type="button" data-hub="workshop"><span>02</span><b>Atelier</b><small>Utilaje și piese</small></button><button type="button" data-hub="village"><span>03</span><b>Satul</b><small>Drumul spre moară</small></button></div></article><aside class="hub-store"><small>DIN CÂMP, ÎN HAMBAR</small><h2>Recolta ta</h2><div class="hub-stock-list">${CROPS.map((c) => `<div><span class="hub-crop-dot" style="background:${c.color}"></span><span>${c.name}</span><b>${cycle.stock[c.id]} <small>saci</small></b></div>`).join("")}<div><span class="hub-crop-dot" style="background:#c9a56a"></span><span>Baloți de fân</span><b>${data.hay?.storedBales ?? 0}</b></div></div><p>Banii se câștigă la moară, pentru fiecare sac livrat.</p><button class="pill" type="button" data-hub="village">Livrează recolta</button></aside></div><div class="hub-destinations"><button type="button" data-hub="fleet"><span>GARAJ</span><b>Vehiculele tale</b><small>Tractor, combină și camionetă</small></button><button type="button" data-hub="workshop"><span>ATELIER</span><b>Pregătește utilajele</b><small>Echipează tractorul pentru următoarea lucrare</small></button><button type="button" data-hub="village"><span>SAT</span><b>Drumul spre moară</b><small>Încarcă, condu cu grijă și vinde recolta</small></button></div></section>`;
  root.innerHTML = `<section class="farm-hub game-home"><header class="game-home-top"><div class="game-home-brand"><small>RIVET ISLAND / SEZONUL 01</small><h1>Ferma e gata.<br><em>Tu alegi urmatoarea cursa.</em></h1><p>Construieste, cultiva si livreaza intr-un ritm facut pentru sesiuni scurte, pe telefon sau desktop.</p></div><div class="game-home-chapter"><span>CAPITOL ACTIV</span><b>01</b><strong>Primele recolte</strong><i>Campanie locala</i></div></header><div class="game-home-grid"><article class="game-home-hero">${farmHomeScene()}<div class="game-home-shade"></div><div class="game-home-copy"><span>URMATORUL PAS</span><h2>${next}</h2><p>Continua progresul fermei sau exploreaza o activitate noua.</p><button type="button" class="game-primary" data-hub="farm"><b>Continua in camp</b><small>Lucrari agricole</small></button></div><div class="game-home-pins"><button type="button" data-hub="farm" aria-label="Deschide campul"><span>01</span><b>Camp</b></button><button type="button" data-hub="workshop" aria-label="Deschide atelierul"><span>02</span><b>Atelier</b></button><button type="button" data-hub="village" aria-label="Deschide satul"><span>03</span><b>Sat</b></button></div></article><aside class="game-home-side"><section class="game-home-inventory"><div class="game-card-heading"><div><span>INVENTAR</span><h2>Recolta ta</h2></div><button type="button" data-hub="village">Vinde</button></div><div class="game-stock-list">${CROPS.map((c) => `<div><span class="hub-crop-dot" style="background:${c.color}"></span><span>${c.name}</span><b>${cycle.stock[c.id]} <small>saci</small></b></div>`).join("")}<div><span class="hub-crop-dot" style="background:#c9a56a"></span><span>Baloti de fan</span><b>${data.hay?.storedBales ?? 0}</b></div></div><p>Du sacii la moara pentru monede si progres.</p></section><section class="game-home-quick"><span>SCURTATURI</span><button type="button" data-hub="workshop"><i>⚙</i><b>Pregateste utilajele</b><small>Piese, echipare si upgrade-uri</small></button><button type="button" data-hub="fleet"><i>▣</i><b>Garajul tau</b><small>Tractor, combina si camioneta</small></button></section></aside></div><div class="game-home-destinations"><button type="button" data-hub="farm"><span>01 / CAMP</span><b>Lucreaza terenul</b><small>Ara, pregateste si seamana.</small></button><button type="button" data-hub="workshop"><span>02 / ATELIER</span><b>Optimizeaza vehiculele</b><small>Alege unealta potrivita pentru lucrare.</small></button><button type="button" data-hub="village"><span>03 / SAT</span><b>Fa livrari</b><small>Incarca si du recolta la moara.</small></button></div></section>`;
  root.innerHTML = `<section class="island-home"><div class="island-heading"><div><span>BINE AI VENIT ÎN RIVET ISLAND</span><h1>Aventura începe aici.</h1><p>O fermă mică. Idei mari. Ce construim astăzi?</p></div><div class="island-chapter"><span>CAPITOLUL 01</span><b>Primele recolte</b></div></div><div class="island-layout"><article class="island-hero"><div class="island-art">${farmHomeScene()}</div><div class="island-hero-content"><span>FERMA MAREI</span><h2>${next}</h2><p>Urcă în tractor și continuă povestea fermei tale.</p><button type="button" data-hub="farm">▶ <b>Hai la fermă</b></button></div></article><aside class="island-side"><div class="island-side-title"><span>DE EXPLORAT</span><h2>Unde mergem?</h2></div><button type="button" data-hub="workshop"><i>⚙</i><span><b>Atelierul</b><small>Pregătește utilajele</small></span></button><button type="button" data-hub="fleet"><i>▣</i><span><b>Garajul</b><small>Descoperă vehiculele</small></span></button><button type="button" data-hub="village"><i>⌂</i><span><b>Satul</b><small>Pornește în livrare</small></span></button></aside></div><div class="island-stock"><div><span>HAMBĂRUL TĂU</span><b>Recolta strânsă</b></div><div class="island-stock-items">${CROPS.map((c) => `<div><i style="background:${c.color}"></i><span>${c.name}</span><b>${cycle.stock[c.id]}</b></div>`).join("")}<div><i style="background:#dabf79"></i><span>Fân</span><b>${data.hay?.storedBales ?? 0}</b></div></div><button type="button" data-hub="village">Mergi la moară</button></div></section>`;
  root.innerHTML = `<section class="story-home"><div class="story-scene">${farmHomeScene()}<div class="story-overlay"></div><header class="story-nav"><div class="story-logo"><span>R</span><div><b>RIVET ISLAND</b><small>FERMĂ & SAT</small></div></div><span class="story-nav-note">O aventură la capătul drumului</span></header><main class="story-intro"><span class="story-eyebrow">BINE AI VENIT PE INSULĂ</span><h1>O lume mică.<br><em>O poveste mare.</em></h1><p>Pe Rivet Island, fiecare zi începe cu o idee. Pregătește tractorul, lucrează pământul și du recolta până în sat. Povestea fermei tale începe aici.</p><div class="story-actions"><button type="button" class="story-play" data-hub="farm"><span aria-hidden="true">▶</span> Începe aventura</button><button type="button" class="story-explore" data-hub="fleet">Descoperă vehiculele</button></div><div class="story-note"><span>✦</span> Joacă în ritmul tău, pe telefon sau desktop</div></main><div class="story-caption"><span>FERMA MAREI</span><b>Un loc plin de posibilități.</b></div></div><section class="story-journey"><div class="story-journey-intro"><span>POVESTEA TA ÎNCEPE AICI</span><h2>De la prima brazdă<br>la drumul spre sat.</h2><p>Fiecare lucru pe care îl faci dă viață insulei.</p></div><div class="story-steps"><button type="button" data-hub="workshop"><i>⚙</i><span><b>Pregătește</b><small>Alege și echipează utilajele pentru munca de la fermă.</small></span></button><button type="button" data-hub="farm"><i>✿</i><span><b>Cultivă</b><small>Lucrează câmpul, seamănă și strânge recolta.</small></span></button><button type="button" data-hub="village"><i>⌂</i><span><b>Pornește la drum</b><small>Încarcă recolta și livreaz-o la moara din sat.</small></span></button></div></section><footer class="story-footer"><div><b>Gata de prima zi la fermă?</b><span>Tractorul te așteaptă.</span></div><button type="button" data-hub="farm">Hai să jucăm</button></footer></section>`;
  root.innerHTML = `<section class="title-screen"><div class="title-landscape">${farmHomeScene()}</div><div class="title-vignette"></div><div class="title-content"><div class="title-logo"><span>✦ O AVENTURĂ LA FERMĂ ✦</span><h1>RIVET <em>ISLAND</em></h1><p>FERMĂ & SAT</p></div><div class="title-menu"><button class="title-play" data-hub="farm" type="button"><span>▶</span><b>JOACĂ</b><small>Intră în lumea ta</small></button><div class="title-secondary"><button data-hub="fleet" type="button"><span>▣</span> Vehicule</button><button data-hub="workshop" type="button"><span>⚙</span> Atelier</button><button data-hub="village" type="button"><span>⌂</span> Sat</button></div></div></div><p class="title-tagline">De la prima brazdă, până la ultima livrare.</p><button class="title-sound" type="button" aria-label="Sunet">♫</button></section>`;
  const scenery = root.querySelector<HTMLElement>(".title-landscape")!;
  const tractorTemplate = document.createElement("template");
  // Keep the complete working rig together: the loader is on the tractor and
  // the plough stays visibly linked to its rear three-point hitch.
  tractorTemplate.innerHTML = tractorScene("plough", "#369d6b", false, true, "t40");
  const workingRig = [".farm-hitch", ".farm-mounted-tool", ".farm-tractor-vector"]
    .map((selector) => tractorTemplate.content.querySelector(selector)!.outerHTML)
    .join("");
  scenery.innerHTML = `<svg viewBox="0 0 1000 430" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${farmVista("small")}</svg><svg class="title-tractor" viewBox="35 95 965 340" aria-label="Tractorul Rivet Loader, cu încărcător frontal și plug"><g stroke="#203b35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${workingRig}</g></svg>`;
  root.querySelector(".title-sound")?.remove();
  root
    .querySelectorAll<HTMLButtonElement>("[data-hub]")
    .forEach((button) => (button.onclick = () => nav[button.dataset.hub as keyof typeof nav]()));
}
