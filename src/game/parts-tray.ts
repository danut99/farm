import { ENGINES, type Engine, type Setup, type Suspension, type Gearing } from "../engine/setup";
import { SUSPENSION_PRICES, NITRO_PRICE } from "./economy";
import type { WorkshopSave } from "./garage";
import { componentArt } from "./component-art";

export function partsTray(root: HTMLElement, data: WorkshopSave, nav: {
  buyNitro(): boolean;
  buyEngine(kind: Engine): boolean; buySuspension(kind: Suspension): boolean; configure(s: Setup): boolean; test(): void;
}, onChange: () => void, onCategory: (category: "engine" | "suspension" | "gearing" | "nitro") => void = () => {}) {
  let category: "engine" | "suspension" | "gearing" | "nitro" = "engine";
  const draw = () => {
    onCategory(category);
    root.innerHTML = '<div class="parts-tray-head"><div class="component-tabs" role="group" aria-label="Componente"><button data-category="engine">Motoare</button><button data-category="suspension">Suspensii</button><button data-category="gearing">Transmisii</button><button data-category="nitro">Nitro</button></div><button class="pill small" id="parts-test">Testează pe pistă</button></div><div class="component-shelf"></div><p class="component-status" role="status"></p>';
    root.querySelectorAll<HTMLButtonElement>("[data-category]").forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.category === category)); b.onclick = () => { category = b.dataset.category as typeof category; draw(); }; });
    root.querySelector<HTMLButtonElement>("#parts-test")!.onclick = nav.test;
    if (category === "nitro") {
      const card = document.createElement("article"); card.className = "component-option";
      card.innerHTML = '<div class="component-picture"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M30 27h40v60H30z" fill="#233950" stroke="#51d9d0" stroke-width="5"/><path d="M40 15h20v12H40z" fill="#ff80bd"/><path d="M55 35L39 58h13l-6 20 20-28H53z" fill="#51d9d0"/></svg></div><div class="component-info"><h3>Nitro colorat</h3><p>Impuls de putere cu jet colorat dupa neonul ales. Tine Shift sau butonul NITRO.</p><span class="component-spec">Rezerva: 3 secunde. Reincarcare gratuita la fiecare incercare.</span></div><button></button>';
      const button = card.querySelector("button")!;
      button.textContent = !data.nitroOwned ? `Cumpara - ${NITRO_PRICE} monede` : data.setup.nitro ? "Demonteaza" : "Monteaza";
      button.disabled = !data.nitroOwned && data.coins < NITRO_PRICE;
      button.onclick = () => {
        const ok = !data.nitroOwned ? nav.buyNitro() : nav.configure({...data.setup, nitro: !data.setup.nitro});
        draw(); onChange();
        root.querySelector(".component-status")!.textContent = ok ? (data.setup.nitro ? "Nitro montat. Gata de test!" : "Nitro disponibil in atelier. Apasa Monteaza pentru a-l folosi.") : "Operatia nu a putut fi salvata.";
      };
      root.querySelector(".component-shelf")!.append(card);
      return;
    }
    const suspensionInfo = { road: ["Amortizor de stradă", "Echilibrat · arc 6 Hz", "Inclus", 0], trail: ["Coilover off-road", "Mai moale · arc 4,5 Hz", "120 monede", 120], cargo: ["Amortizor ranforsat", "Mai ferm · arc 8 Hz", "160 monede", 160] } as const;
    const gearingInfo = { balanced: ["Cutie standard", "Raport echilibrat · forță și viteză"], work: ["Raport scurt", "+25% cuplu · −18% viteză"], sport: ["Raport lung", "+18% viteză · −12% cuplu"] };
    const ids = category === "engine" ? Object.keys(ENGINES) : category === "suspension" ? Object.keys(suspensionInfo) : Object.keys(gearingInfo);
    for (const id of ids) {
      const engine = ENGINES[id as Engine];
      const owned = category === "engine" ? (data.engines ?? ["i3"]).includes(id as Engine) : category === "suspension" ? data.suspensions.includes(id as Suspension) : true;
      const selected = (category === "engine" ? data.setup.engine ?? "i3" : category === "suspension" ? data.setup.suspension : data.setup.gearing) === id;
      const price = category === "engine" ? engine.price : category === "suspension" ? SUSPENSION_PRICES[id as Suspension] : 0;
      const card = document.createElement("article"); card.className = "component-option"; card.classList.toggle("is-equipped", selected);
      card.innerHTML = '<div class="component-picture"></div><div class="component-info"><h3></h3><p></p><span class="component-spec"></span></div><button></button>';
      card.querySelector(".component-picture")!.innerHTML = componentArt(id);
      card.querySelector("h3")!.textContent = category === "engine" ? engine.name : category === "suspension" ? suspensionInfo[id as Suspension][0] : gearingInfo[id as Gearing][0];
      if (selected) {
        const badge = document.createElement("span"); badge.className = "equipped-badge"; badge.textContent = "Montată acum";
        card.querySelector(".component-info")!.prepend(badge);
      }
      card.querySelector("p")!.textContent = category === "engine" ? engine.description : category === "suspension" ? (id === "trail" ? "Absoarbe mai bine aterizarile si loviturile verticale. Protejeaza axele pe teren accidentat." : id === "cargo" ? "Axe mai rezistente la sarcina si impact. Potrivita transportului greu." : "Protectie standard. Loviturile repetate pot slabi axele; socurile extreme le pot rupe.") : "Schimbă raportul final, păstrând motorul montat.";
      card.querySelector(".component-spec")!.textContent = category === "engine" ? `Cuplu ${Math.round(engine.torque * 100)}% · viteză ${Math.round(engine.speed * 100)}%` : category === "suspension" ? suspensionInfo[id as Suspension][1] : gearingInfo[id as Gearing][1];
      const button = card.querySelector("button")!;
      button.textContent = selected ? "Montat" : owned ? "Montează" : `Cumpără · ${price} monede`;
      button.disabled = selected || (!owned && data.coins < price);
      button.onclick = () => {
        if (!owned) {
          const ok = category === "engine" ? nav.buyEngine(id as Engine) : nav.buySuspension(id as Suspension);
          if (!ok) { root.querySelector(".component-status")!.textContent = "Achiziția nu a putut fi salvată. Monedele au rămas în atelier."; return; }
          draw(); onChange(); return;
        }
        const key = category === "engine" ? "engine" : category === "suspension" ? "suspension" : "gearing";
        if (nav.configure({ ...data.setup, [key]: id })) { draw(); onChange(); }
        else root.querySelector(".component-status")!.textContent = "Montarea nu a putut fi salvată.";
      };
      root.querySelector(".component-shelf")!.append(card);
    }
    const note = document.createElement("p"); note.className = "component-note"; note.textContent = "Piesele cumpărate rămân în atelier și pot fi montate gratuit pe orice invenție. Comportamentul motoarelor este simplificat pentru joc."; root.append(note);
  };
  draw();
  return (tab: typeof category) => { category = tab; draw(); };
}
