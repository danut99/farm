import { FARM_PLOT, farmGround } from "../engine/farm-mission";

/** Stable world landmarks, shared by every camera position and viewport. */
export function farmLandscape(
  ground: number,
  height: number,
  ppm: number,
  plot: {
    start: number;
    end: number;
    parkedPlough: number;
    gate: number;
    parking: number;
    contactOffset: number;
    cells: number;
  } = FARM_PLOT,
) {
  const tree = (x: number, s = 1) =>
    `<g transform="translate(${x * ppm} ${ground - 12}) scale(${s})"><path d="M0 12v-70" stroke="#80633c" stroke-width="9"/><path d="M0-120q-54 5-35 47-27 34 12 44 40 18 64-13 22-29-9-48 9-29-32-30Z" fill="#5b9564" stroke="#345d40" stroke-width="3"/><circle cx="-16" cy="-75" r="5" fill="#db9a55"/><circle cx="18" cy="-55" r="5" fill="#db9a55"/></g>`;
  const points = Array.from({ length: Math.ceil((plot.parking + 15) * 4) }, (_, i) => {
    const x = i * 0.25;
    return `${x * ppm},${ground + farmGround(x) * ppm}`;
  }).join(" ");
  let fence = "";
  for (let x = 9; x < 17; x += 1.3) fence += `<path d="M${x * ppm} ${ground - 4}v-38"/>`;
  let orchard = "";
  for (let x = plot.end + 6; x < plot.parking + 12; x += 3.5) orchard += tree(x, 0.65);
  let borders = "";
  for (let x = plot.start + 3; x < plot.end; x += 5.5) {
    borders += `<g transform="translate(${x * ppm} ${ground - 8})" opacity=".85"><path d="M-24-30h48m-40-8v24m32-24v24" fill="none" stroke="#977449" stroke-width="3"/><path d="M-9-7l-4-8m4 8 5-12" stroke="#4d794b" stroke-width="2"/><circle cx="-13" cy="-15" r="3" fill="#f2ce73"/><circle cx="-4" cy="-19" r="3" fill="#e99967"/></g>`;
  }
  const mill = `<g transform="translate(${(plot.end + 2) * ppm} ${ground - 20})" stroke="#3a5740" stroke-width="3"><path d="M-14 0l7-116H9L22 0" fill="#d9c192"/><g class="farm-windmill"><circle cy="-108" r="9" fill="#ecdba7"/><path d="M0-108l-46-39-10 15 56 24 39-46-15-10-24 56 46 39 10-15-56-24-39 46 15 10Z" fill="#b58f5d"/></g></g>`;
  return `<g stroke-linejoin="round" stroke-linecap="round">
    <path d="M0 ${height}L0 ${ground} ${points
      .split(" ")
      .map((p) => "L" + p.replace(",", " "))
      .join(" ")}L${(plot.parking + 15) * ppm} ${height}Z" fill="#cbb88e"/>
    <polyline points="${points}" fill="none" stroke="#70805c" stroke-width="5"/>
    <g transform="translate(83 ${ground})" stroke="#38533b" stroke-width="3"><path d="M0 0v-118l84-55 84 55V0Z" fill="#c97651"/><path d="M-10-119l94-63 94 63" fill="none" stroke-width="8"/><path d="M17-103h29v30H17Z" fill="#d6e8c6"/><path d="M68 0v-90h65V0" fill="#597356"/><path d="M75-81l50 73m0-73L75-8" stroke="#afb78b"/><rect x="52" y="-135" width="66" height="23" rx="5" fill="#ffe7a2"/><text x="85" y="-119" text-anchor="middle" fill="#38533b" font-size="11" font-weight="800" stroke="none">FERMA MAREI</text><path d="M190 0v-111a23 23 0 0 1 46 0V0Z" fill="#aebda0"/><path d="M190-105h46m-46 26h46m-46 26h46" fill="none" stroke="#829478"/></g>
    <g transform="translate(35 ${ground})" stroke="#496244" stroke-width="3"><rect x="0" y="-36" width="37" height="36" rx="3" fill="#bd9763"/><path d="M0-36l37 36m0-36L0 0"/><ellipse cx="18" cy="-48" rx="20" ry="12" fill="#d4b269"/><path d="M3-48h30" stroke="#9c7e44"/></g>
    <path d="M${9 * ppm} ${ground - 29}H${17 * ppm}M${9 * ppm} ${ground - 13}H${17 * ppm}${fence}" fill="none" stroke="#91754e" stroke-width="5"/>
    <g transform="translate(${plot.gate * ppm} ${ground})" stroke="#38533b" stroke-width="3"><path d="M0 0v-83" stroke-width="8"/><g class="farm-yard-gate"><path d="M0-63h78v44H0Z" fill="#e0c593"/><path d="M0-63l78 44M78-63L0-19" fill="none" stroke="#997b50"/><circle cx="4" cy="-41" r="5" fill="#c2ac6b"/></g><rect x="-42" y="-101" width="88" height="25" rx="5" fill="#fff0b4"/><text x="2" y="-84" text-anchor="middle" fill="#38533b" stroke="none" font-size="10" font-weight="800">POARTA FERMEI</text></g>
    <g transform="translate(${20 * ppm} ${ground})"><path d="M-8 2q25 30 56 10t68 11v40H-8Z" fill="#78b9b5"/><path d="M0 13q22-8 49 3t58 0" stroke="#c5e2cf" stroke-width="3" fill="none"/><path d="M-12-8q66-22 140 0" stroke="#9b7951" stroke-width="13" fill="none"/><path d="M0-7v33m112-33v33" stroke="#7b644a" stroke-width="9"/></g>
    ${tree(28, 0.9)}${borders}${mill}
    <g transform="translate(${plot.start * ppm - 30} ${ground})"><path d="M0 0v-72" stroke="#8f724b" stroke-width="5"/><rect x="-52" y="-88" width="106" height="34" rx="6" fill="#fff0b4" stroke="#38533b" stroke-width="3"/><text y="-67" text-anchor="middle" fill="#38533b" font-size="11" font-weight="800">PARCELA LIVEZII</text></g>
    ${[40, 55].map((x) => `<g transform="translate(${x * ppm} ${ground})"><path d="M0-4v-44" stroke="#8f724b" stroke-width="4"/><path d="M-21-51h42v20h-42Z" fill="#e9b77b" stroke="#6f5d40" stroke-width="2"/><text y="-37" text-anchor="middle" fill="#674832" font-size="8" font-weight="800">SOL GREU</text></g>`).join("")}
    <g transform="translate(${plot.end * ppm} ${ground})"><path d="M0 0v-69" stroke="#68825a" stroke-width="4"/><path d="M0-69h35v22H0Z" fill="#ffdd83" stroke="#38533b" stroke-width="3"/></g>
    ${orchard}
    <g transform="translate(${(plot.parking - 1) * ppm} ${ground})"><path d="M0-1h80" stroke="#fff0b4" stroke-width="8"/><path d="M0-2v-18m80 18v-18" stroke="#d79b57" stroke-width="5"/><path d="M50-12v-58" stroke="#80643f" stroke-width="4"/><rect x="14" y="-80" width="76" height="23" rx="4" fill="#fff0b4" stroke="#38533b" stroke-width="2"/><text x="52" y="-64" text-anchor="middle" fill="#38533b" font-size="10" font-weight="800">OPRIRE</text></g>
  </g>`;
}
