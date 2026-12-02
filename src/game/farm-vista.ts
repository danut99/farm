/** Background landmarks stay in world coordinates; the sky moves with the camera. */
export function farmVista(kind: "small" | "large" | "delivery", sky = true) {
  const storm = kind === "delivery";
  const tree = (x: number, y: number, s = 1) =>
    `<g transform="translate(${x} ${y}) scale(${s})" stroke="#243f35" stroke-width="3"><path d="M0 0v-85" stroke="#86603e" stroke-width="11"/><path d="M-44-65q-28-39 10-54-4-40 37-36 39-5 39 32 45 13 19 53-4 28-47 18-39 18-58-13Z" fill="#558b5b"/><path d="M-26-107q10-20 31-15" stroke="#82ac69" fill="none"/><circle cx="-20" cy="-80" r="5" fill="#ed9b51"/><circle cx="23" cy="-102" r="5" fill="#ed9b51"/></g>`;
  const barn = `<g transform="translate(80 300)" stroke="#243f35" stroke-width="4" stroke-linejoin="round"><path d="M0 0v-123l94-61 94 61V0Z" fill="#d77b51"/><path d="M-12-121l106-73 106 73" fill="#9b5340"/><path d="M15-114h158M15-90h158M15-66h158M15-42h158" stroke="#b96748" stroke-width="2"/><path d="M61 0v-83h68V0" fill="#6c8a69"/><path d="M64-80l62 77m0-77L64-3" stroke="#b7c397"/><rect x="71" y="-135" width="46" height="28" fill="#ffe9b1"/><path d="M94-135v28"/><path d="M205 0v-135q27-40 54 0V0Z" fill="#b0bfa0"/><path d="M205-125h54m-54 37h54m-54 38h54" stroke="#80947d"/><rect x="-20" y="-39" width="48" height="39" rx="5" fill="#d3ae67"/><path d="M-16-31h40m-40 9h40m-40 9h40" stroke="#a98b50"/></g>`;
  let details = "";
  for (let x = 420; x < 2400; x += 220) {
    details += tree(x, 285, 0.55 + (x % 3) * 0.08);
    details += `<g stroke="#8c744c" stroke-width="4"><path d="M${x + 60} 305v-32m55 32v-32M${x + 60} 281h55m-55 15h55"/></g>`;
  }
  for (let x = 350; x < 2400; x += 67)
    details += `<path d="M${x} 309l-4-8m4 8 6-11" stroke="#6b8e50" stroke-width="2" fill="none"/>`;
  const water =
    kind === "delivery"
      ? `<path d="M550 335q80-25 150 10t140 0v85H550Z" fill="#75b6b1"/><path d="M560 365h65m35 20h76m-18-35h54" stroke="#c7e4d0" stroke-width="3"/>`
      : "";
  const skyArt = storm
    ? `<rect width="100%" height="100%" fill="#17283d"/><circle cx="805" cy="67" r="29" fill="#e3e6dc" opacity=".8"/><path d="M0 118q95-65 212-24 112-66 259-14 145-57 277 9 166-48 322 27v90H0Z" fill="#35445a"/><path d="M0 170q163-54 327 1t312-9q161-44 361 5v104H0Z" fill="#263a50"/><path d="M0 235Q150 70 360 200T760 180T1200 210V430H0Z" fill="#526e68"/><path d="M0 270Q210 156 450 240T1000 220V430H0Z" fill="#3e5a56"/><path d="M0 284Q300 236 630 278T1000 257V430H0Z" fill="#30484b"/>`
    : `<rect width="100%" height="100%" fill="#efdfb6"/><circle cx="805" cy="67" r="34" fill="#ffd467"/><g fill="#fff8dd" stroke="#c9ba90" stroke-width="2"><path d="M65 80q-20-30 14-34 14-36 42-12 34-15 42 15 39 0 28 31Z"/><path d="M470 55q-8-21 15-23 18-29 39-8 31-7 34 18 22 3 18 15Z"/></g><path d="M0 235Q150 70 360 200T760 180T1200 210V430H0Z" fill="#b9ca8d"/><path d="M0 270Q210 156 450 240T1000 220V430H0Z" fill="#8cab75"/><path d="M0 284Q300 236 630 278T1000 257V430H0Z" fill="#779666"/>`;
  return `${sky ? skyArt : ""}${barn}${details}${water}<path d="M0 315H2600V430H0Z" fill="${storm ? "#59605c" : "#c4a575"}"/><path d="M0 317H2600" stroke="${storm ? "#71878a" : "#46654b"}" stroke-width="5"/><path d="M0 348H2600m-2600 34H2600m-2600 32H2600" stroke="${storm ? "#697875" : "#ae8d5f"}" stroke-width="2" stroke-dasharray="46 13 7 25"/>`;
}
