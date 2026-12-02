import type { WorkshopSave } from "./workshop-save";
export type FarmImplement = "plough" | "disc" | "seeder";
export const FARM_CONTRACTS = [
  {
    id: "farm-first-furrow-v1",
    title: "Prima brazda",
    tool: "plough",
    model: "t18",
    end: 64,
    first: 0,
    replay: 0,
    maxSpeed: 3.4,
    story:
      "Primesti tractorul si utilajele necesare de la inceput. Redeschide parcela livezii; urmeaza pregatirea solului cu discul.",
    outcome: "Solul este deschis. Foloseste discul pentru a marunti bulgarii.",
  },
  {
    id: "farm-orchard-disc-v1",
    title: "Pamant fin pentru seminte",
    tool: "disc",
    model: "t18",
    end: 64,
    first: 0,
    replay: 0,
    maxSpeed: 4.2,
    story: "Pe aceeasi parcela, bulgarii ramasi dupa plug trebuie maruntiti. Monteaza discul si lucreaza uniform.",
    outcome: "Patul germinativ este gata. Urmeaza semanatoarea.",
  },
  {
    id: "farm-orchard-seed-v1",
    title: "Prima cultura a livezii",
    tool: "seeder",
    model: "t18",
    end: 64,
    first: 0,
    replay: 0,
    maxSpeed: 3.1,
    story: "Cooperativa aduce semintele fara avans. Seamana intreaga parcela; recolta va fi vanduta la moara.",
    outcome: "Prima cultura este semanata. Livreaza recolta la moara pentru a castiga bani.",
  },
  {
    id: "farm-large-plough-v1",
    title: "Campul cooperativei",
    tool: "plough",
    model: "t40",
    end: 100,
    first: 0,
    replay: 0,
    maxSpeed: 3.1,
    story:
      "Vecinii iti incredinteaza campul mare. Tractorul cu incarcator frontal si plugul lat lucreaza solul greu, pe o parcela de peste doua ori mai lunga.",
    outcome: "Campul mare este arat. Pregateste discul lat pentru urmatoarea trecere.",
  },
  {
    id: "farm-large-disc-v1",
    title: "Dupa ploaie",
    tool: "disc",
    model: "t40",
    end: 100,
    first: 0,
    replay: 0,
    maxSpeed: 3.5,
    story:
      "Ploaia a intarit mai multe fasii. Cu tractorul cu incarcator frontal, discul lat si treapta potrivita pregatesti tot campul pentru semanat.",
    outcome: "Solul este pregatit. Ultima lucrare este semanatul campului mare.",
  },
  {
    id: "farm-large-seed-v1",
    title: "Promisiunea recoltei",
    tool: "seeder",
    model: "t40",
    end: 100,
    first: 0,
    replay: 0,
    maxSpeed: 2.8,
    story:
      "Cooperativa asteapta o cultura uniforma. Alege semintele din depozit, foloseste tractorul cu incarcator frontal si semanatoarea lata, apoi repara orice portiune ratata.",
    outcome: "Parcela este semanata. Vinde recolta la moara si incepe un nou ciclu.",
  },
] as const;
export const FARM_EQUIPMENT = [
  { id: "t18", name: "Tractor T18", price: 0 },
  { id: "plough", name: "Plug mic", price: 0 },
  { id: "disc", name: "Disc mic", price: 0 },
  { id: "seeder", name: "Semanatoare mica", price: 0 },
  { id: "combine", name: "Combina", price: 0 },
  { id: "trailer", name: "Remorca", price: 0 },
  { id: "t40", name: "Tractor cu încărcător frontal", price: 540 },
  { id: "wide-plough", name: "Plug lat pentru Loader", price: 270 },
  { id: "wide-disc", name: "Disc lat pentru Loader", price: 270 },
  { id: "wide-seeder", name: "Semanatoare lata pentru Loader", price: 270 },
  { id: "mower", name: "Cositoare", price: 360 },
  { id: "rake", name: "Grebla", price: 480 },
  { id: "baler", name: "Balotiera", price: 720 },
] as const;
export function farmOwned(s: WorkshopSave, id: string) {
  return FARM_EQUIPMENT.some((item) => item.id === id && item.price === 0) || !!s.farmEquipment?.includes(id);
}
export function farmToolId(index: number) {
  const c = FARM_CONTRACTS[index];
  return c.model === "t40" ? `wide-${c.tool}` : c.tool;
}
export function farmUnlocked(s: WorkshopSave, index: number) {
  if (index < 0 || index >= FARM_CONTRACTS.length) return false;
  if (
    index === 3 &&
    !s.farmCycle?.deliveries &&
    !s.farmCycle?.grain &&
    !s.harvestCompleted?.includes("small") &&
    !FARM_CONTRACTS.slice(3).some((c) => s.completed.includes(c.id))
  )
    return false;
  return (
    index === 0 || s.completed.includes(FARM_CONTRACTS[index - 1].id) || s.completed.includes(FARM_CONTRACTS[index].id)
  );
}
export function farmReady(s: WorkshopSave, index: number, tractor?: "t18" | "t40", size?: "t18" | "t40") {
  const contract = FARM_CONTRACTS[index];
  if (!contract) return false;
  const model = tractor ?? contract.model;
  const toolSize = size ?? contract.model;
  const toolId = toolSize === "t40" ? `wide-${contract.tool}` : contract.tool;
  return (
    farmUnlocked(s, index) && farmOwned(s, model) && !(toolSize === "t40" && model !== "t40") && farmOwned(s, toolId)
  );
}
export function buyFarmEquipment(s: WorkshopSave, id: string) {
  const item = FARM_EQUIPMENT.find((i) => i.id === id);
  if (!item || farmOwned(s, id) || s.coins < item.price) return false;
  s.coins -= item.price;
  s.farmEquipment = [...(s.farmEquipment ?? []), id];
  return true;
}
