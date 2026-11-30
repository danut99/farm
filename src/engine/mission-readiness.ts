import { cargoTrailer } from "./trailer";
import { courseTunnels, type Course } from "./courses";
import type { Doodle } from "./doodle";
import { mountedWheelCount } from "./damage";
import { DEFAULT_SETUP, mechanics, type Setup } from "./setup";

export function missionReadiness(course: Course, doodle: Doodle, setup: Setup = DEFAULT_SETUP, level = 0): string[] {
  const issues: string[] = [];
  if (!doodle.parts.length || mountedWheelCount(doodle) < 2) issues.push(doodle.wheelDamage?.some(w => w.state === "detached") ? "Remontează roțile la Elevator sau alege altă mașină: ai nevoie de cel puțin două roți montate." : "Ai nevoie de o caroserie și cel puțin două roți.");
  if (!doodle.parts.some(p => p.kind === "body" || p.kind === "stick")) issues.push("Adaugă o caroserie pentru a putea transporta mașina și încărcătura.");
  if (doodle.parts.some(p => p.kind === "wheel" && p.group < 0)) issues.push("Prinde toate roțile de caroserie.");
  if (course.trailerCargo && !cargoTrailer(doodle, setup.utility || doodle.utility)) issues.push("Activeaza Autoutilitara si deseneaza o bena deschisa cu podea si doua margini, pe aceeasi caroserie sau pe o remorca separata cu roti. Cupla se monteaza automat.");
  const height = doodle.box.maxY - doodle.box.minY;
  const tunnels = courseTunnels(course);
  if (tunnels.length && height > Math.min(...tunnels.map(t => t.clearance))) issues.push(`Redu înălțimea sub ${Math.min(...tunnels.map(t => t.clearance)).toFixed(2)} m pentru tunel.`);
  const r = course.requirements, m = mechanics(level, setup);
  if (r?.torque && m.torque < r.torque - 0.001) issues.push(`Ai nevoie de minimum ${Math.round(r.torque * 100)}% cuplu: montează raportul scurt sau un motor mai puternic.`);
  if (r?.speed && m.speed < r.speed - 0.001) issues.push(`Ai nevoie de minimum ${Math.round(r.speed * 100)}% viteză: ${r.speed > 1.22 ? "combină motorul V6 cu raportul lung." : "montează raportul lung sau motorul V6."}`);
  if (r?.suspension && setup.suspension !== r.suspension) issues.push(r.suspension === "cargo" ? "Montează suspensia ranforsată pentru cele trei lăzi." : "Montează suspensia off-road pentru drumul deteriorat.");
  return issues;
}
