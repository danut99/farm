import { pickupArt, wheatSack, type PickupOptions } from "./wheat-delivery-play";
import { saveWorkshop, type WorkshopSave } from "./garage";
import { PICKUP_STICKERS, pickupSticker } from "./pickup-stickers";

export function pickupWorkbench(root: HTMLElement, tryRoute: () => void, data: WorkshopSave, onChange: () => void) {
  let loaded = false;
  root.innerHTML = `<section class="pickup-workbench"><div class="pickup-showroom"><header><small>LIVRĂRI ÎN SAT</small><h2>Camioneta Marei</h2><p>Prima ta camionetă de transport, împrumutată pentru livrarea recoltei.</p></header><div class="pickup-display"><svg viewBox="-165 -180 360 235" role="img" aria-label="Camioneta Marei pe elevator"><defs><pattern id="pickup-wall" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#b6c9bd" stroke-width=".6"/></pattern></defs><rect x="-165" y="-180" width="360" height="235" fill="#dbe6da"/><rect x="-165" y="-180" width="360" height="235" fill="url(#pickup-wall)"/><rect x="-145" y="-152" width="12" height="194" rx="3" fill="#df7654" stroke="#17150f" stroke-width="2"/><rect x="163" y="-152" width="12" height="194" rx="3" fill="#df7654" stroke="#17150f" stroke-width="2"/><path d="M-133 19H163v9H-133Z" fill="#df7654" stroke="#17150f" stroke-width="2"/><path d="M-80 5v14M105 5v14" stroke="#17150f" stroke-width="4"/><g class="pickup-preview-art"></g></svg></div><button type="button" class="pill pickup-load-preview" aria-pressed="false">Vezi cu sacii încărcați</button></div><aside class="pickup-details"><small>GATA DE PRIMA LIVRARE</small><h3>Benă deschisă</h3><p>Poți transporta până la <b>3 saci de grâu, porumb sau orz</b>. Sacii se mișcă în benă: redu viteza înainte de cocoașe și frânează din timp.</p><p>Camioneta este disponibilă gratuit în misiunea <b>Recolta pentru moară</b>.</p><button class="pill pickup-test" type="button">Încearcă pe traseu</button><small>Probă fără consum de recoltă sau bani.</small></aside></section>`;
  const display = root.querySelector<SVGSVGElement>(".pickup-display svg")!;
  display.setAttribute("viewBox", "-200 -190 400 255");
  display.setAttribute("aria-label", "Camioneta Marei pe o platformă în showroom");
  display.innerHTML = `<defs>
    <linearGradient id="pickup-studio-wall" x2="0" y2="1"><stop stop-color="#dcebdc"/><stop offset="1" stop-color="#f5ebce"/></linearGradient>
    <linearGradient id="pickup-stage-side" x2="0" y2="1"><stop stop-color="#e1bd70"/><stop offset="1" stop-color="#a77e4b"/></linearGradient>
    <pattern id="pickup-studio-lines" width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="#718f78" stroke-opacity=".12" stroke-width=".6"/></pattern>
  </defs>
  <rect x="-200" y="-190" width="400" height="255" fill="url(#pickup-studio-wall)"/><rect x="-200" y="-190" width="400" height="255" fill="url(#pickup-studio-lines)"/>
  <path d="M-200-47Q-130-88-67-58T62-63T200-48V65H-200Z" fill="#b7cba7" opacity=".55"/><path d="M-200-19Q-113-52-28-25T120-32T200-22V65H-200Z" fill="#92b097" opacity=".55"/>
  <path d="M-200 28H200V65H-200Z" fill="#d5c59f"/><path d="M-200 28H200" stroke="#819a80" stroke-width="2"/>
  <g opacity=".65" fill="#fff7de"><circle cx="-151" cy="-152" r="3"/><circle cx="151" cy="-152" r="3"/><path d="M-171-173h40l-10 42h-20ZM131-173h40l-10 42h-20Z" opacity=".38"/></g>
  <g class="pickup-turntable"><ellipse cx="0" cy="34" rx="164" ry="17" fill="#425c4d" opacity=".19"/><path d="M-155 14v12c0 11 69 20 155 20s155-9 155-20V14" fill="url(#pickup-stage-side)" stroke="#345247" stroke-width="2.5"/><ellipse cy="14" rx="155" ry="19" fill="#f1dba3" stroke="#345247" stroke-width="2.5"/><ellipse cy="14" rx="143" ry="13" fill="#d6c18d" stroke="#fff4d7" stroke-width="1.5"/><path d="M-107 22q107 14 214 0" fill="none" stroke="#fff4d7" stroke-width="1.5" opacity=".7"/></g>
  <ellipse cx="12" cy="8" rx="128" ry="8" fill="#293f37" opacity=".17"/><g class="pickup-preview-art"></g>`;
  const update = () => {
    const options: PickupOptions = data.pickup ?? { extended: false, color: "coral", sticker: "none" };
    const capacity = options.extended ? 4 : 3;
    root.querySelector(".pickup-preview-art")!.innerHTML = pickupArt(
      0,
      loaded
        ? Array.from({ length: capacity }, (_, i) => wheatSack(capacity === 4 ? -99 + i * 27 : -91 + i * 32, -58)).join(
            "",
          )
        : "",
      options,
    );
    const details = root.querySelector<HTMLElement>(".pickup-details")!;
    details.innerHTML = `<small>ATELIERUL CAMIONETEI</small><h3>Benă și personalizare</h3><p>Capacitate: <b>${capacity} saci</b>. Obloanele ridicate oferă loc pentru un sac în plus.</p><button class="pill pickup-upgrade" type="button" ${options.extended ? "disabled" : ""}>${options.extended ? "✓ Benă extinsă instalată" : "Extinde bena · 300 monede"}</button><p class="pickup-feedback" role="status"></p><p><b>Culoare</b></p><div class="pickup-choices" role="group" aria-label="Culoarea camionetei">${(
      [
        ["coral", "Coral"],
        ["blue", "Albastru"],
        ["green", "Verde"],
      ] as const
    )
      .map(
        ([id, name]) =>
          `<button type="button" data-color="${id}" aria-pressed="${options.color === id}">${name}</button>`,
      )
      .join(
        "",
      )}</div><p><b>Sticker</b></p><div class="pickup-choices" role="group" aria-label="Stickerul camionetei">${(
      [
        ["none", "Fără"],
        ["farm", "Ferma Marei"],
        ["wheat", "Spic"],
      ] as const
    )
      .map(
        ([id, name]) =>
          `<button type="button" data-sticker="${id}" aria-pressed="${options.sticker === id}">${name}</button>`,
      )
      .join(
        "",
      )}</div><button class="pill pickup-test" type="button">Încearcă pe traseu</button><small>Probă fără consum de recoltă sau bani.</small>`;
    const stickers = details.querySelector<HTMLElement>('[aria-label="Stickerul camionetei"]')!;
    stickers.classList.add("pickup-sticker-choices");
    stickers.innerHTML = PICKUP_STICKERS.map(
      ({ id, name }) =>
        `<button type="button" data-sticker="${id}" aria-pressed="${options.sticker === id}"><svg viewBox="0 0 36 26" aria-hidden="true">${id === "none" ? '<path d="M5 5l26 16" stroke="#9b9383" stroke-width="2"/>' : pickupSticker(id)}</svg><span>${name}</span></button>`,
    ).join("");
    if (options.sticker !== "none") {
      const controls = document.createElement("div");
      controls.className = "pickup-sticker-controls";
      controls.innerHTML = `<small>Trage stickerul pe camionetă sau ajustează-l aici.</small>${(
        [
          ["stickerX", "Stânga / dreapta", -95, 115, options.stickerX ?? 33],
          ["stickerY", "Sus / jos", -72, -30, options.stickerY ?? -49],
          ["stickerAngle", "Rotație", -180, 180, options.stickerAngle ?? 0],
          ["stickerScale", "Mărime", 40, 130, Math.round((options.stickerScale ?? 1) * 100)],
        ] as const
      )
        .map(
          ([key, label, min, max, value]) =>
            `<label>${label}<input type="range" data-transform="${key}" min="${min}" max="${max}" value="${value}"></label>`,
        )
        .join("")}`;
      stickers.after(controls);
    }
    const colors = details.querySelector<HTMLElement>('[aria-label="Culoarea camionetei"]')!;
    colors.classList.add("pickup-color-choices");
    colors.querySelectorAll<HTMLButtonElement>("[data-color]").forEach((button) => {
      const label = button.textContent ?? "";
      const swatch = document.createElement("span");
      swatch.className = "pickup-color-swatch";
      swatch.dataset.color = button.dataset.color;
      swatch.setAttribute("aria-hidden", "true");
      button.replaceChildren(swatch, document.createTextNode(label));
    });
    const change = (next: typeof options, cost = 0) => {
      if (data.coins < cost) {
        details.querySelector(".pickup-feedback")!.textContent = "Ai nevoie de 300 de monede pentru upgrade.";
        return;
      }
      const previous = data.pickup,
        coins = data.coins;
      data.pickup = next;
      data.coins -= cost;
      if (!saveWorkshop(data)) {
        data.pickup = previous;
        data.coins = coins;
        details.querySelector(".pickup-feedback")!.textContent = "Modificarea nu a putut fi salvată.";
        return;
      }
      onChange();
      update();
    };
    const draft = { ...options };
    const paintSticker = () =>
      root
        .querySelector<SVGGElement>(".pickup-preview-art .pickup-sticker-art")
        ?.setAttribute(
          "transform",
          `translate(${draft.stickerX ?? 33} ${draft.stickerY ?? -49}) rotate(${draft.stickerAngle ?? 0}) scale(${draft.stickerScale ?? 1}) translate(-18 -13)`,
        );
    details.querySelectorAll<HTMLInputElement>("[data-transform]").forEach((input) => {
      input.oninput = () => {
        const key = input.dataset.transform as "stickerX" | "stickerY" | "stickerAngle" | "stickerScale";
        draft[key] = Number(input.value) / (key === "stickerScale" ? 100 : 1);
        paintSticker();
      };
      input.onchange = () => change(draft);
    });
    const stickerArt = root.querySelector<SVGGElement>(".pickup-preview-art .pickup-sticker-art");
    if (stickerArt) {
      stickerArt.style.cursor = "grab";
      stickerArt.style.touchAction = "none";
      stickerArt.onpointerdown = (e) => {
        e.preventDefault();
        display.setPointerCapture(e.pointerId);
        const matrix = display.getScreenCTM();
        if (!matrix) return;
        const start = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()),
          startX = draft.stickerX ?? 33,
          startY = draft.stickerY ?? -49;
        display.onpointermove = (move) => {
          const point = new DOMPoint(move.clientX, move.clientY).matrixTransform(matrix.inverse());
          draft.stickerX = Math.max(-95, Math.min(115, startX + point.x - start.x));
          draft.stickerY = Math.max(-72, Math.min(-30, startY + point.y - start.y));
          paintSticker();
        };
        display.onpointerup = () => {
          display.onpointermove = null;
          display.onpointerup = null;
          display.onpointercancel = null;
          change(draft);
        };
        display.onpointercancel = () => {
          display.onpointermove = null;
          display.onpointerup = null;
          display.onpointercancel = null;
          update();
        };
      };
    }
    details.querySelector<HTMLButtonElement>(".pickup-upgrade")!.onclick = () =>
      change({ ...options, extended: true }, 300);
    details
      .querySelectorAll<HTMLButtonElement>("[data-color]")
      .forEach(
        (button) =>
          (button.onclick = () => change({ ...options, color: button.dataset.color as typeof options.color })),
      );
    details
      .querySelectorAll<HTMLButtonElement>("[data-sticker]")
      .forEach(
        (button) =>
          (button.onclick = () => change({ ...options, sticker: button.dataset.sticker as typeof options.sticker })),
      );
    details.querySelector<HTMLButtonElement>(".pickup-test")!.onclick = tryRoute;
    const b = root.querySelector<HTMLButtonElement>(".pickup-load-preview")!;
    b.setAttribute("aria-pressed", String(loaded));
    b.textContent = loaded ? "Vezi bena goală" : "Vezi cu sacii încărcați";
  };
  root.querySelector<HTMLButtonElement>(".pickup-load-preview")!.onclick = () => {
    loaded = !loaded;
    update();
  };
  update();
}
