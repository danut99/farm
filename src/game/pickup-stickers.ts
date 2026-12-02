import type { PickupSticker } from "../engine/workshop-save";
export type { PickupSticker };

export const PICKUP_STICKERS: { id: PickupSticker; name: string }[] = [
  { id: "none", name: "Fără" },
  { id: "farm", name: "Ferma Marei" },
  { id: "wheat", name: "Recolta" },
];

/** Small illustrated badges share the same 36×26 coordinate space on the door and in the picker. */
export function pickupSticker(id: PickupSticker): string {
  if (id === "none") return "";
  const scene =
    id === "farm"
      ? '<circle cx="25" cy="7" r="3" fill="#ffd15b"/><path d="M2 19Q9 11 17 17Q25 11 34 17V24H2Z" fill="#8ebc7c"/><path d="M9 19v-7l5-4 5 4v7Z" fill="#e57456" stroke="#403a30" stroke-width=".8"/><path d="M8 12l6-5 6 5" fill="none" stroke="#594438" stroke-width="1.3"/><path d="M12 19v-4h4v4" fill="#47735c"/><path d="M22 18v-6m0 1-3-2m3 4 3-3" fill="none" stroke="#698555" stroke-width="1"/>'
      : id === "wheat"
        ? '<circle cx="18" cy="13" r="10" fill="#f7d476"/><path d="M18 22V6m0 5-4-3m4 7-5-3m5 7-5-3m5-5 4-3m-4 7 5-3m-5 7 5-3" fill="none" stroke="#79562f" stroke-width="1.5" stroke-linecap="round"/><path d="M11 22q7 2 14 0" fill="none" stroke="#7f9a60" stroke-width="1.5"/>'
        : "";
  return `<g stroke-linejoin="round"><rect x="1" y="1" width="34" height="24" rx="7" fill="#fff5d8" stroke="#493c30" stroke-width="1.4"/>${scene}</g>`;
}
