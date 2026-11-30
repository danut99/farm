import type { RaceIncidents } from "../engine/race-score";

export function incidentNotice(before: RaceIncidents, after: RaceIncidents) {
  const messages: string[] = [];
  let priority = 0;
  if (after.lostWheels > before.lostWheels) { messages.push("Ți s-a desprins o roată!"); priority = 3; }
  else if (after.looseWheels > before.looseWheels) { messages.push("Ți s-a slăbit o roată!"); priority = 2; }
  if (after.dents > before.dents) { messages.push("Ai îndoit caroseria."); priority = Math.max(priority, 2); }
  if (!messages.length && after.impacts > before.impacts) { messages.push("Lovitură puternică! Dozează viteza."); priority = 1; }
  return { text: messages.join(" "), priority };
}
