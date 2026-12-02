import type { CropId } from "../engine/farm-cycle";

export const HEADERS: { id: CropId; name: string; description: string }[] = [
  { id: "wheat", name: "Heder de cereale", description: "Rabator și bară de tăiere pentru grâu." },
  { id: "corn", name: "Heder de porumb", description: "Ciocuri care ghidează rândurile de porumb." },
];

/** Side view, facing right. The feeder connector is at (53, -39), wheels turn independently. */
export function headerArt(id: CropId, rotation = 0, large = false): string {
  if (id === "sunflower") id = "wheat"; // Legacy save key now represents barley.
  // Profile view: the pointed dividers extend forward, parallel to the ground.
  if (!large && id === "corn")
    return `<g><path d="M-3-21h13l12 10 28 5 13 4-7 3H10L-3-7Z" fill="#a83e36"/><path d="M10-14l13 5 27 4 8 3-35-2-13-4Z" fill="#e16d50"/><path d="M1-21h13l8 10H2Z" fill="#86372f"/><path d="M11-11l16 4m5 0 14 2" stroke="#ffc08d" stroke-width="1.5"/></g>`;
  if (!large && id === "wheat")
    return `<g><path d="M-3-20h12l13 10h31l8 5-6 6H12L-3-7Z" fill="#aa4337"/><path d="M6-13l16 5h30l4 3H21Z" fill="#e77a57"/><path d="M22-2h34" stroke="#344a39" stroke-width="3" stroke-dasharray="3 2"/><path d="M7-16l14-20h24l10 20" fill="none" stroke="#50674e" stroke-width="2.5"/><g transform="translate(35 -24) rotate(${rotation})"><circle r="16" fill="none" stroke="#314a39" stroke-width="3"/><path d="M-16 0h32M0-16v32M-11-11l22 22M11-11l-22 22" fill="none" stroke="#314a39" stroke-width="2"/><circle r="4" fill="#61765c" stroke="#314a39" stroke-width="2"/></g></g>`;
  if (id === "corn")
    return `<g><path d="M-3-22H12L25-12 57-7 72-3 65 1H10L-3-7Z" fill="#dd8200"/><path d="M5-20h12l9 9H8Z" fill="#444744"/><path d="M10-13l15 5 34 3 10 3-44-2-15-4Z" fill="#ffa51b"/><path d="M25-8 67-4 72-3 65 1 24-3Z" fill="#f5f4ed"/><path d="M12-15l13 4m6 2 14 2m4 1 12 2" stroke="#3d433c" stroke-width="1.5"/></g>`;
  return `<g><path d="M-3-20h12l13 10h40l10 5-7 6H12L-3-7Z" fill="#e98900"/><path d="M6-13l16 5h40l4 3H21Z" fill="#ffc04a"/><path d="M20-2h47" stroke="#30332f" stroke-width="3" stroke-dasharray="3 2"/><path d="M7-16l14-20h32l12 20" fill="none" stroke="#444a43" stroke-width="2.5"/><g transform="translate(40 -24) rotate(${rotation})"><circle r="16" fill="none" stroke="#30332f" stroke-width="3"/><path d="M-16 0h32M0-16v32M-11-11l22 22M11-11l-22 22" fill="none" stroke="#30332f" stroke-width="2"/><circle r="4" fill="#777e70" stroke="#30332f" stroke-width="2"/></g><path d="M61-10l11 5-7 6h-8Z" fill="#f4f3ec"/></g>`;
}

/** Angled diagram so the rows across the width are visible in the equipment list. */
export function headerPreviewArt(id: CropId, large = false): string {
  if (id === "corn" && !large)
    return `<g stroke="#263f35" stroke-width="3" stroke-linejoin="round"><path d="M8 20L24 8h67l12 12-12 9H21Z" fill="#9f4632"/><path d="M19 22L8 47l18-12 9-13m8 0L31 47l18-12 9-13m9 0L55 47l18-12 9-13m9 0L79 47l18-12 9-15" fill="#e3724a"/><path d="M20 19h78" stroke="#f8b083" fill="none"/></g>`;
  if (id === "corn")
    return `<g stroke="#343a35" stroke-width="3" stroke-linejoin="round"><path d="M8 20L24 8h67l12 12-12 9H21Z" fill="#e88900"/><path d="M19 22L8 47l18-12 9-13m8 0L31 47l18-12 9-13m9 0L55 47l18-12 9-13m9 0L79 47l18-12 9-15" fill="#f3f2ea"/><path d="M20 19h78" stroke="#ffb72e" fill="none"/></g>`;
  if (id === "sunflower")
    return `<g stroke="#263f35" stroke-width="3" stroke-linejoin="round"><path d="M9 20l16-10h66l12 10-12 8H20Z" fill="#bf9144"/><path d="M21 24L11 47l18-13 8-10m8 0L35 47l18-13 8-10m8 0L59 47l18-13 8-10m7 0L83 47l17-13 7-14" fill="#efd079"/><path d="M22 17h73" stroke="#536c50" stroke-width="6"/><path d="M30 11v12m22-12v12m23-12v12" stroke="#60795b"/></g>`;
  return `<g stroke="#263f35" stroke-width="3" stroke-linejoin="round"><path d="M9 31l14-12h68l13 12-12 9H21Z" fill="#d9ac49"/><path d="M17 29l9-18h62l9 18" fill="none"/><path d="M25 10h63M23 29h73" stroke="#435f49" stroke-width="5"/><path d="M28 10v19m15-19v19m15-19v19m15-19v19m15-19v19" fill="none" stroke="#435f49" stroke-width="2"/><path d="M24 35h72" stroke="#263f35" stroke-dasharray="3 2"/></g>`;
}

export function combineArt(
  header: CropId | null,
  lifted = true,
  rotation = 0,
  state: {
    fill?: number;
    auger?: number;
    augerAngle?: number;
    flow?: boolean;
    time?: number;
    working?: boolean;
    wheelRotation?: number;
    large?: boolean;
  } = {},
): string {
  const fill = Math.max(0, Math.min(1, state.fill ?? 0)),
    auger = Math.max(0, Math.min(1, state.auger ?? 0));
  const wheel = (x: number, y: number, r: number) =>
    `<g transform="translate(${x} ${y}) rotate(${state.wheelRotation ?? rotation})"><circle r="${r}" fill="#253d35"/><circle r="${r * 0.67}" fill="#eadbb7"/><circle r="${r * 0.38}" fill="#91a698"/><circle r="3" fill="#e8cb72"/><path d="M0-${r - 2}v5M0 ${r - 2}v-5M-${r - 2} 0h5M${r - 2} 0h-5" stroke="#789082" stroke-width="3"/></g>`;
  const headerY = lifted ? -13 : 0;
  const artwork = `<g stroke="#263f35" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
    <!-- Grain tank and the unloading auger, folded towards the rear. -->
    <path d="M-58-85l-8-17h66l11 17Z" fill="#d2d4bb"/><path d="M-52-99h46l7 9h-51Z" fill="#f1ead1"/>

    <!-- Main body: rear at left, feeder and cabin at right. -->
    <path d="M-78-79q0-8 9-8H8q13 0 20 10l12 16v28l-16 13h-91l-11-15Z" fill="#b6443b"/>
    <path d="M-73-76h62v36h-62Z" fill="#dc5b49"/><path d="M-72-43h62v13h-62Z" fill="#a63e37"/><path d="M-9-83H9v55H-9Z" fill="#bb443a"/>
    <path d="M-71-70h53M-72-53h54" stroke="#ec8870" stroke-width="2"/><path d="M-66-31h50" stroke="#813d35" stroke-width="2"/>
    <path d="M-78-23h111v11H-78Z" fill="#735844"/><path d="M-69-23h90" stroke="#a98058" stroke-width="2"/>
    <g class="combine-grain-level"><path d="M-62-96h56v25h-56Z" fill="#594b35"/><path d="M-62 ${-71 - fill * 23}q14-5 28-2t28 0V-71h-56Z" fill="#dcb44d" stroke="none"/><path d="M-62-96h56v25h-56Z" fill="none" stroke="#bec7ae" stroke-width="3"/></g>
    <g class="combine-unloading-auger" transform="translate(-23 -83) rotate(${auger * (state.augerAngle ?? 72)})"><path d="M0 0h-87q-8 0-8 7v5h13V9H0Z" fill="#b3443b"/><path d="M-91 10v10h9V10" fill="#684c42"/><circle r="5" fill="#74846a"/></g>
    <!-- Slanted, glazed cab and seated driver. -->
    <path d="M8-82h36l14 16-5 31H17L8-50Z" fill="#b9493d"/><path d="M12-77h31l10 12-4 25H20l-8-12Z" fill="#91c3bf"/><path d="M30-76v35M14-66h37" fill="none" stroke="#dce5c9" stroke-width="2.5"/>
    <path d="M12-84h36l9 7H10Z" fill="#de6953"/><path d="M13-79h35" stroke="#f7b398" stroke-width="2"/>
    <!-- Driver sits facing the front, with hands on the steering wheel. -->
    <path d="M26-49v6h11" fill="none" stroke="#46594e" stroke-width="3"/>
    <path d="M30-54q5-2 8 3l2 5h-9Z" fill="#477b93" stroke-width="1.5"/>
    <path d="M34-46l4 4h7" fill="none" stroke="#354d55" stroke-width="2.5"/>
    <circle cx="34" cy="-60" r="4" fill="#e9b681" stroke-width="1.3"/>
    <path d="M30-63q3-4 7-1l2 2h-9Z" fill="#bd6046" stroke-width="1"/>
    <path d="M37-53l6 3 3-3" fill="none" stroke="#e9b681" stroke-width="2"/>
    <path d="M43-55l5 4" fill="none" stroke="#344b42" stroke-width="2"/>
    <path d="M-10-15h-8v-29h8M-18-38h8m-8 7h8m-8 7h8" fill="none" stroke="#657860" stroke-width="3"/>
    ${wheel(-52, -13, 13)}${wheel(19, -24, 24)}
    <!-- The feeder extends from below the cab to a visible locking plate. -->
    <path d="M37-37l17-2 9 12-5 10-23-10Z" fill="#758a69"/><path d="M40-33l15-1 5 8-4 5-17-8Z" fill="#adb99a"/>
    <path d="M54-29h8v12h-8Z" fill="#516c58"/><circle cx="58" cy="-23" r="3" fill="#f3d36c" stroke-width="1.5"/>
    ${header ? `<path d="M58-23L58 ${headerY - 11}" stroke="#50664e" stroke-width="6"/><circle cx="58" cy="${headerY - 11}" r="3" fill="#f3d36c" stroke-width="1.5"/><g transform="translate(58 ${headerY}) scale(${state.large ? 1.7 : 1} 1)">${headerArt(header, lifted || state.working === false ? 0 : rotation, state.large)}</g>` : `<path d="M58-12v5m-3-2h6" stroke="#6e9877" stroke-width="2"/>`}
  </g>`;
  return artwork;
}
