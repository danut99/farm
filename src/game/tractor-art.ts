export type FarmTool = "plough" | "disc" | "trailer" | "seeder" | "mower" | "rake" | "baler";
export type TractorModel = "t18" | "t40";
export const TRACTOR_MODELS: { id: TractorModel; name: string; description: string }[] = [
  { id: "t18", name: "Rivet T18", description: "Primul tău tractor" },
  { id: "t40", name: "Rivet T40", description: "Tractor universal" },
];
export const FARM_TOOLS: { id: FarmTool; name: string; use: string; hitch: string }[] = [
  { id: "mower", name: "Cositoare", use: "Taie iarba cu două tambure de cosire.", hitch: "Prindere în 3 puncte" },
  { id: "rake", name: "Greblătoare", use: "Adună fânul în brazde cu roți stelate.", hitch: "Bară de tractare" },
  { id: "baler", name: "Balotieră", use: "Strânge fânul și formează baloți rotunzi.", hitch: "Bară de tractare și priză de putere" },
  { id: "plough", name: "Plug", use: "Deschide brazdele pentru prima lucrare a solului.", hitch: "Prindere în 3 puncte" },
  { id: "disc", name: "Disc", use: "Mărunțește și nivelează pământul după arat.", hitch: "Prindere în 3 puncte" },
  { id: "trailer", name: "Remorcă", use: "Transportă recolta, sacii și materialele fermei.", hitch: "Bară de tractare" },
  { id: "seeder", name: "Semănătoare", use: "Așază semințele în rânduri pe terenul pregătit.", hitch: "Prindere în 3 puncte" },
];
export const TRACTOR_COLOURS = ["#369d6b", "#e76645", "#398fb5"];

export const FARM_GROUND_Y = 404;
/** Lowest working edge measured from the implement's mounting pin. */
export function implementPlacement(model: TractorModel, tool: FarmTool, lifted: boolean) {
  const depth = (model === "t18"
    ? { plough: 78, disc: 69, trailer: 60, seeder: 64, mower:64, rake:64, baler:64 }
    : { plough: 87, disc: 78, trailer: 75, seeder: 74, mower:64, rake:64, baler:64 })[tool];
  const lift = lifted && !["trailer","rake","baler"].includes(tool) ? 35 : 0;
  return { x: model === "t18" ? 439 : 426, y: FARM_GROUND_Y - depth - lift, groundClearance: lift, depth };
}

function powerShaft(tractorX:number,upperY:number,x:number,y:number){
 return `<g class="farm-pto-shaft"><path d="M${tractorX-4} ${upperY+19}L${x-68} ${y+11}" stroke="#203b35" stroke-width="11"/><path d="M${tractorX-4} ${upperY+19}L${x-68} ${y+11}" stroke="#deb645" stroke-width="7"/><circle cx="${tractorX-4}" cy="${upperY+19}" r="5" fill="#53675a"/><circle cx="${x-68}" cy="${y+11}" r="5" fill="#53675a"/></g>`;
}

export function rearHitch(model: TractorModel, tool: FarmTool | null, x: number, y: number, axleY: number) {
  const tractorX = model === "t18" ? 476 : 463;
  const upperY = axleY - 53;
  const pin = (px: number, py: number) => `<circle cx="${px}" cy="${py}" r="4" fill="#e2ce91" stroke="#203b35" stroke-width="2"/>`;
  const housing = `<path d="M${tractorX - 5} ${upperY - 8}h15v70h-15Z" fill="#4a6250" stroke="#203b35" stroke-width="3"/>`;
  if (tool === "trailer" || tool === "rake" || tool === "baler") return `${tool==="baler"?powerShaft(tractorX,upperY,x,y):""}<g class="farm-hitch farm-drawbar">${housing}<path d="M${tractorX + 7} ${axleY + 7}H${tractorX - 17}L${x + 5} ${y}" fill="none" stroke="#203b35" stroke-width="10"/><path d="M${tractorX + 7} ${axleY + 7}H${tractorX - 17}L${x + 5} ${y}" fill="none" stroke="#83917a" stroke-width="6"/><path d="M${x - 5} ${y - 5}h12v10h-12" fill="#6c7e65" stroke-width="2"/>${pin(x,y)}<path d="M${x} ${y - 8}v16" stroke="#cfb15e" stroke-width="3"/></g>`;
  if (!tool) return `<g class="farm-hitch">${housing}${pin(tractorX,axleY)}</g>`;
  const mast = tool === "mower" ? 53 : model === "t18" ? 45 : 54;
  return `${tool==="mower"?powerShaft(tractorX,upperY,x,y):""}<g class="farm-hitch farm-three-point">${housing}
    <path class="farm-lower-arm-far" d="M${tractorX + 2} ${axleY - 4}L${x + 4} ${y - 5}" fill="none" stroke="#9aab8b" stroke-width="6"/>
    <path class="farm-top-link" d="M${tractorX} ${upperY}L${x - 8} ${y - mast}" fill="none" stroke="#203b35" stroke-width="7"/>
    <path d="M${tractorX} ${upperY}L${x - 8} ${y - mast}" fill="none" stroke="#8e9b7f" stroke-width="4"/>
    <path class="farm-lower-arm-near" d="M${tractorX} ${axleY}L${x} ${y}" fill="none" stroke="#203b35" stroke-width="10"/>
    <path d="M${tractorX} ${axleY}L${x} ${y}" fill="none" stroke="#748a6d" stroke-width="6"/>
    <path class="farm-lift-rod" d="M${tractorX - 4} ${axleY - 28}L${(tractorX + x) / 2} ${(axleY + y) / 2}" stroke="#b1bda0" stroke-width="4" fill="none"/>
    ${pin(tractorX,upperY)}${pin(x - 8,y - mast)}${pin(tractorX,axleY)}${pin(x,y)}
  </g>`;
}

function farmer() {
  return `<g class="farm-driver" stroke-width="2.2" stroke-linejoin="round">
    <path class="farm-trousers" d="M549 238q17 4 38 2h17q13 0 18 14l18 42-13 5-19-36q-2-6-9-6h-37q-15 0-16-11Z" fill="#547f98"/>
    <path d="M560 250h39q12 0 17 12l16 30" fill="none" stroke="#365d77" stroke-width="1.8"/>
    <path class="farm-boot" d="M627 294l13-3 5 9 17 3q4 1 4 5v3h-37q-4-7-2-17Z" fill="#956c48"/>
    <path d="M630 308h33M632 298l8-2" stroke="#d5af7a" stroke-width="1.5" fill="none"/>
    <path d="M557 207q6-10 16-6l9 6 14 14 26-3q7 0 8 4l-3 4-32 4q-5 0-8-3l-20-14" fill="#e9b780"/>
    <path class="farm-shirt" d="M555 206q4-9 12-10 9-1 14 9l3 15-7 23h-24q-6-2-5-9l3-19Z" fill="#f4e3bd"/>
    <path d="M556 204l4 2-4 24h19l3-20 4 3-3 27 2 6h-28q-7-1-5-10l5-10Z" fill="#547f98"/>
    <circle cx="558" cy="230" r="1.7" fill="#e8c17e" stroke="none"/>
    <path d="M561 205q6-3 11 2l11 16-9 8-16-15q-5-6 3-11Z" fill="#f4e3bd"/>
    <path d="M576 226q3-2 7 1l28-5 6 3q2 3-2 6l-30 6q-4 1-7-2l-5-4Z" fill="#e9b780"/>
    <path d="M611 222l6-2 6 3-1 5-7 3" fill="#e9b780"/>
    <path d="M567 198l2-10h11l1 13-7 5Z" fill="#e9b780"/>
    <path d="M560 164q4-13 17-10 12 3 12 15l-1 6q9 3 7 7l-8 2q-2 12-12 11-12-2-15-14Z" fill="#e9b780"/>
    <path d="M559 168q-4-17 10-19 14-2 20 10l-13 4-7 13-7 3Z" fill="#77513a"/>
    <ellipse cx="568" cy="176" rx="3.5" ry="4.5" fill="#e9b780" stroke-width="1.3"/>
    <path d="M556 159q3-16 18-14 12 1 16 11l10 3q3 3-1 5h-39Z" fill="#bd6046"/>
    <path d="M561 158h28" stroke="#e4956e" stroke-width="1.3"/>
    <circle cx="584" cy="172" r="1.6" fill="#203b35" stroke="none"/><path d="M581 186q4 2 7-1" fill="none" stroke-width="1.3"/>
  </g>`;
}

function starterTractor(colour: string) {
  return `<g class="farm-starter-vector"><path d="M476 340h251l30-15 4-24-58-30-57 12-63-6-54 24h-53Z" fill="#415a4c"/><path d="M668 258h106q13 0 14 13l4 34H666Z" fill="${colour}"/><path d="M672 265h99" fill="none" stroke="#fff0c0" stroke-width="4"/><path d="M665 306h102v36H658Z" fill="#30483d"/><path d="M662 319h77M674 331h66" stroke="#6d8d78" stroke-width="5"/><path d="M648 279h9m8 0h9m8 0h9" stroke="#203b35" stroke-width="4"/><path d="M769 303h20v42h-19Z" fill="#e2d9b6"/><path d="M775 310v27M782 310v27" fill="none" stroke-width="2"/><rect x="774" y="273" width="17" height="14" rx="4" fill="#ffe9a0"/><path d="M793 337h20v14h-23" fill="#657763"/><path d="M693 258v-62h10v62Z" fill="#58645a"/><path d="M695 196v-23l8-5" fill="none" stroke-width="6"/><path d="M750 257v-15" stroke-width="6"/><ellipse cx="750" cy="239" rx="10" ry="4" fill="#a7b59d"/><path d="M650 281l-30-57" stroke-width="5"/><ellipse cx="620" cy="224" rx="15" ry="5" transform="rotate(24 620 224)" fill="#405a4d" stroke-width="3"/><g class="farm-seat"><path d="M560 267v-15" stroke="#657b62" stroke-width="7"/><path d="M538 219l4 34h34" stroke="#263e36" stroke-width="8" fill="none"/><path d="M543 253h33" stroke="#785b3e" stroke-width="8"/></g><path d="M626 311h42v8h-42Z" fill="#899a79"/><path d="M631 319v23h31v-18" fill="#687c64"/><path d="M636 330h20M636 339h20" stroke="#ede0b6" stroke-width="3"/>${tyre(550, 335, 69)}${tyre(756, 359, 45)}<g class="farm-rear-fender"><path d="M474 305A82 82 0 0 1 632 335l-11 3a71 71 0 0 0-136-28Z" fill="${colour}"/><path d="M481 302a75 75 0 0 1 143 30" fill="none" stroke="#ffe8b8" stroke-width="3"/></g>${farmer()}</g>`;
}

function smallTool(tool: FarmTool) {
  const frame = '<path d="M0 0l-33 12h-167" fill="none" stroke="#b44f32" stroke-width="10"/><path d="M-8 10v-55M-8-45l-62 57" fill="none" stroke="#e98145" stroke-width="6"/><circle cx="-8" cy="-45" r="4" fill="#d4be77" stroke-width="2"/>';
  if (tool === "plough") return frame + [-167,-87].map((x,i) => `<g class="farm-plough-body" data-offset="${x}" data-depth="${i*18}" transform="translate(${x} ${12-i*18}) scale(-1 1)"><path d="M0 0q-6 22 12 36" fill="none" stroke="#456653" stroke-width="7"/><path d="M11 29q-6 23-39 27l14 10q36 0 48-30Z" fill="#a4bab0"/><path d="M-16 55q23-3 35-20" fill="none" stroke="#fff1ce" stroke-width="3"/></g>`).join("");
  if (tool === "disc") return frame + [-171,-129,-87,-45].map(x => `<g transform="translate(${x} 41)"><path d="M0-26v-16" stroke="#456653" stroke-width="6"/><ellipse rx="17" ry="28" fill="#5a7870"/><g class="farm-disc-spin"><path d="M-10-18l20 36M10-18l-20 36" stroke="#a6c2b0" stroke-width="3"/><circle r="5" fill="#f1c64a"/></g></g>`).join("");
  if (tool === "trailer") return `<path d="M0 0l-64 11h-259" fill="none" stroke="#456653" stroke-width="10"/><path d="M-333-76h265l-8 79h-247Z" fill="#639a64"/><path d="M-338-77h275v-12h-275Z" fill="#a5c485"/><path d="M-319-49h236M-319-23h236M-275-73v70M-208-73v70M-140-73v70" stroke="#3d7851" stroke-width="4"/><path d="M-330 10h266" stroke-width="8"/>${tyre(-207,20,40)}<rect x="-332" y="-3" width="10" height="11" rx="2" fill="#f0784d"/>`;
  return `<path d="M0 0l-32 13h-178" fill="none" stroke="#d17a3e" stroke-width="9"/><path d="M-202-48h158l-18 47h-121Z" fill="#e9bf47"/><path d="M-209-49h172v-11h-172Z" fill="#f5df93"/><path d="M-8 10v-45M-8-45l-48 46" fill="none" stroke="#d17a3e" stroke-width="6"/><circle cx="-8" cy="-45" r="4" fill="#d4be77" stroke-width="2"/>${[-167,-117,-67].map(x=>`<path d="M${x} 0v27q-8 15-3 34M${x-9} 61h21" fill="none" stroke="#596e5a" stroke-width="6"/>`).join("")}${tyre(-201,41,23)}`;
}

function tyre(x: number, y: number, r: number) {
  let treads = "";
  for (let i = 0; i < 18; i++) treads += `<path d="M${-r * .14} ${-r * .87}l${r * .1} ${-r * .1}h${r * .18}l${-r * .1} ${r * .1}Z" transform="rotate(${i * 20})" fill="#344d42" stroke="none"/>`;
  return `<g class="farm-wheel" data-radius="${r}" transform="translate(${x} ${y})"><circle r="${r - 1.5}" fill="#263b3b" stroke="#172e2b" stroke-width="3"/><g class="farm-wheel-spin" style="animation-duration:${3 * r / 70}s">${treads}<circle r="${r * .61}" fill="#f2e9cf" stroke="#172e2b" stroke-width="3"/><circle r="${r * .43}" fill="#b2c2ba" stroke="#172e2b" stroke-width="2"/><circle r="${r * .18}" fill="#e6b942" stroke="#172e2b" stroke-width="2"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${Math.cos(i * Math.PI / 3) * r * .29}" cy="${Math.sin(i * Math.PI / 3) * r * .29}" r="${r * .035}" fill="#203b35" stroke="none"/>`).join("")}</g></g>`;
}

function hayToolArt(tool:"mower"|"rake"|"baler"){
 const pto='';
 if(tool==="mower")return `<g class="farm-mower">${pto}<path d="M0 0l-37 10h-54M-8 10v-53l-58 62" stroke="#d46b3d" stroke-width="8" fill="none"/><path d="M-264 39q6-21 29-23h125q25 0 34 23v19h-188Z" fill="#d2af40"/><path d="M-264 42h188v20h-188Z" fill="#456e52"/><path d="M-252 47v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12" stroke="#729278" stroke-width="2"/><g class="farm-mower-drums" fill="#85958b">${[-213,-127].map(x=>`<g transform="translate(${x} 32) scale(1 .26)"><g class="farm-mower-spin"><circle r="38"/><path d="M-31 0h62M0-31v62" stroke="#e6dca7" stroke-width="7"/></g></g>`).join('')}<path d="M-235 31v-15q22-15 44 0v15m42 0v-15q22-15 44 0v15" fill="#d8c159"/></g><path d="M-258 13h171l15 13h-197Z" fill="#e9c64e"/><path d="M-235 18h124" stroke="#f7e9aa" stroke-width="3"/></g>`;
 if(tool==="rake")return `<g class="farm-rake"><path d="M0 0l-57 16h-207M-60 16l-174-48" fill="none" stroke="#cb6340" stroke-width="8"/><g class="farm-rake-heads">${[-231,-175,-119].map((x,i)=>`<g transform="translate(${x} ${21-i*2})"><circle r="37" fill="none" stroke="#b89f55" stroke-width="3"/><g class="farm-rake-spin">${Array.from({length:12},(_,n)=>{const a=n*Math.PI/6,px=Math.cos(a)*34,py=Math.sin(a)*34;return `<path d="M0 0L${px} ${py}l${Math.cos(a+.8)*8} ${Math.sin(a+.8)*8}" stroke="#d9b84e" stroke-width="2.8" fill="none"/>`;}).join('')}<circle r="8" fill="#d6653e"/></g></g>`).join('')}</g><path d="M-71 15v25" stroke="#456653" stroke-width="6"/>${tyre(-71,47,17)}</g>`;
 return `<g class="farm-baler">${pto}<path d="M0 0l-69 18h-178" fill="none" stroke="#56764e" stroke-width="10"/><path d="M-260 24v-91q3-28 35-29h84q31 2 38 31l5 89Z" fill="#70a36a"/><path d="M-244 20v-78q2-22 25-24h69q23 2 28 23v77Z" fill="#8eb978"/><path d="M-235-67h66m-66 12h66m-66 12h66" stroke="#517950" stroke-width="4"/><path d="M-260-69q-5-27 35-28h84q28 1 36 29" fill="#e0be48"/><path d="M-103-4l36 5 6 32h-43Z" fill="#d8b347"/><g class="farm-baler-pickup"><ellipse cx="-86" cy="35" rx="31" ry="13" fill="#486650"/><g transform="translate(-86 35) scale(1 .42)"><g class="farm-pickup-spin"><path d="M-25 0h50M0-25v50M-18-18l36 36M-18 18l36-36" stroke="#d9bf57" stroke-width="4" fill="none"/></g></g></g><path d="M-260-50v71l-19 14h37" fill="#4d7950"/><path d="M-253-49h-10m10 11h-10" stroke="#d9c68d" stroke-width="3"/><rect x="-216" y="-30" width="62" height="18" rx="3" fill="#eed985"/><path d="M-205-21h40" stroke="#786a3d" stroke-width="3"/>${tyre(-193,36,28)}<rect x="-268" y="7" width="8" height="12" rx="2" fill="#ed7953"/></g>`;
}

/** Implements share a rear hitch at (0, 0), extending behind the tractor. */
export function farmToolArt(tool: FarmTool, model: TractorModel = "t40") {
  if(tool==="mower"||tool==="rake"||tool==="baler")return hayToolArt(tool);
  if (model === "t18") return smallTool(tool);
  const frame = '<path d="M0 0l-47 12h-220" fill="none" stroke="#b44f32" stroke-width="13"/><path d="M-8 10v-64M-8-54l-96 63" fill="none" stroke="#e98145" stroke-width="8"/><circle cx="-8" cy="-54" r="5" fill="#d4be77" stroke-width="2"/>';
  if (tool === "plough") return frame + [-235, -157, -80].map((x,i) => `<g class="farm-plough-body" data-offset="${x}" data-depth="${i*18}" transform="translate(${x} ${12-i*18}) scale(-1 1)"><path d="M0 0q-2 29 18 42" fill="none" stroke="#254c43" stroke-width="9"/><path d="M18 34q-14 27-44 28l14 13q45 0 52-34Z" fill="#9cb5ae" stroke="#203b35" stroke-width="3"/><path d="M-10 61q28-4 37-20" fill="none" stroke="#f3f1d9" stroke-width="3"/></g>`).join("");
  if (tool === "disc") return frame + [-230, -182, -134, -86].map(x => `<g transform="translate(${x} 42) rotate(-16)"><path d="M0-32v-17" stroke="#254c43" stroke-width="7"/><ellipse rx="19" ry="36" fill="#5b7e79" stroke="#203b35" stroke-width="4"/><g class="farm-disc-spin"><path d="M-8-22l16 44M8-22l-16 44" fill="none" stroke="#b6ccc0" stroke-width="3"/><circle r="5" fill="#e6b942" stroke="#203b35" stroke-width="2"/></g></g>`).join("");
  if (tool === "trailer") return `<path d="M0 0l-58 22h-208" fill="none" stroke="#547f56" stroke-width="10"/><path d="M-282-66h220l-9 77h-202Z" fill="#69a66e" stroke="#203b35" stroke-width="4"/><path d="M-286-66h229v-11h-229Z" fill="#a4c887" stroke="#203b35" stroke-width="3"/><path d="M-272-35h197M-238-62v62M-170-62v62M-103-62v62" fill="none" stroke="#3e7b55" stroke-width="5"/><path d="M-278 16h218" stroke="#203b35" stroke-width="9"/>${tyre(-180, 43, 32)}<rect x="-282" y="-1" width="10" height="11" rx="2" fill="#ed7450" stroke="#203b35" stroke-width="2"/>`;
  return `<path d="M0 0l-45 18h-215M-8 10v-64M-8-54l-70 61" fill="none" stroke="#e98145" stroke-width="10"/><circle cx="-8" cy="-54" r="5" fill="#d4be77" stroke-width="2"/><path d="M-260-65h203l-24 64h-156Z" fill="#efc94e" stroke="#203b35" stroke-width="4"/><path d="M-266-65h215v-12h-215Z" fill="#f5e4a3" stroke="#203b35" stroke-width="3"/><rect x="-202" y="-49" width="88" height="23" rx="5" fill="#fff2bb" stroke="#b68a35" stroke-width="2"/><path d="M-187-37h58" stroke="#b68a35" stroke-width="3"/>${[-230, -182, -134, -86].map(x => `<path d="M${x} 0v30q-10 17-5 41M${x - 12} 72h22" fill="none" stroke="#54726a" stroke-width="7"/>`).join("")}${tyre(-259, 49, 25)}`;
}

export function tractorScene(tool: FarmTool | null, colour: string, lifted: boolean, field = false, model: TractorModel = "t40") {
  const modelName = TRACTOR_MODELS.find(m => m.id === model)!.name;
  const placement = tool ? implementPlacement(model, tool, lifted) : null;
  const hitchY = placement?.y ?? (model === "t18" ? 340 : 330);
  const anchorY = model === "t18" ? 340 : 330;
  const mountX = placement?.x ?? (model === "t18" ? 439 : 426);
  const mounted = tool ? farmToolArt(tool, model) : "";
  return `<svg viewBox="${tool ? model === "t18" && ["plough","disc","seeder"].includes(tool) ? "175 95 725 340" : "35 95 865 340" : "320 95 580 340"}" role="img" aria-label="${modelName}${tool ? " cu " + (tool === "trailer" && model === "t18" ? "cărucior" : FARM_TOOLS.find(t => t.id === tool)!.name.toLowerCase()) : " fără accesoriu"}" xmlns="http://www.w3.org/2000/svg">
  <defs><pattern id="farm-floor" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="#23483d" stroke-opacity=".09"/></pattern></defs>
  ${field ? farmField(tool, lifted, mountX) : `  <rect x="0" y="0" width="1000" height="455" fill="#f7e8c6"/><rect x="105" y="75" width="770" height="329" rx="28" fill="#fff3d5" stroke="#d8c7a1" stroke-width="3"/><path d="M130 83v307M850 83v307" stroke="#dec99d" stroke-width="13"/><path d="M105 404h770v51H105Z" fill="#d6c49f"/><rect x="105" y="404" width="770" height="51" fill="url(#farm-floor)"/><path d="M105 404h770" stroke="#48664e" stroke-width="4"/>
  <g stroke="#9eb7a1" stroke-width="3"><rect x="160" y="112" width="178" height="104" rx="10" fill="#bde0cb"/><path d="M162 195q42-26 84-9t90-10v38H162Z" fill="#89ba80"/><path d="M249 113v100M161 159h176" fill="none"/><circle cx="190" cy="137" r="12" fill="#ffe69b" stroke="none"/></g><path d="M710 105h90M755 105v23" stroke="#c5ad7e" stroke-width="4"/><rect x="708" y="127" width="94" height="28" rx="6" fill="#f2d987" stroke="#c5ad7e" stroke-width="2"/><text x="755" y="146" text-anchor="middle" fill="#6d714c" font-size="13" font-weight="800" stroke="none">RIVET FARM</text>`}
  <ellipse cx="${tool ? 460 : 634}" cy="416" rx="${tool ? 316 : 199}" ry="12" fill="#23483d" opacity=".12"/>
  <g stroke="#203b35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  ${rearHitch(model, tool, mountX, hitchY, anchorY)}
  ${tool ? `<g class="farm-mounted-tool" data-clearance="${placement!.groundClearance}" data-tool="${tool}" data-lifted="${lifted}" data-working="${tool === "trailer" || !lifted}" transform="translate(${mountX} ${hitchY})">${mounted}<circle r="${model === "t18" ? 3 : 5}" fill="#ffd447" stroke="#203b35" stroke-width="2"/></g>` : ""}
  <g class="farm-tractor-vector">${model === "t18" ? starterTractor(colour) : `<path d="M490 280h171l18-47h105l17 37-8 69H482Z" fill="${colour}"/><path d="M654 239q65-14 127-4l17 29H654Z" fill="${colour}"/><path d="M520 257l9-102h131l18 102" fill="#d1e7d5"/><path d="M542 172h105l15 76H534Z" fill="#f4f5d7" stroke="#3d6556" stroke-width="3"/><path d="M583 158v97" fill="none"/><path d="M515 153q77-13 153 0l2 15H512Z" fill="${colour}"/><path d="M522 150h137" stroke="#9ac7a0" stroke-width="4"/><path d="M598 249l19-26m-11-9 20 19" fill="none" stroke-width="6"/><path d="M543 255h32v18h-32Z" fill="#4e6355"/><path d="M672 204v-36h10v70" fill="#6d7c6e"/><path d="M668 167h18v-9h-18Z" fill="#465a50"/>
  <path d="M699 257h45M697 268h45M695 279h45" stroke="#e6e7b9" stroke-width="5"/><rect x="772" y="247" width="20" height="15" rx="4" fill="#ffeaa2"/><path d="M790 279l10 3-3 34h-12" fill="#34584c"/><path d="M483 330h202" fill="none" stroke="#284c3e" stroke-width="16"/><path d="M628 295v40h33v-40" fill="#537d5c"/><path d="M633 307h22M633 321h22" stroke="#e4dcb5" stroke-width="4"/>
  <path d="M463 281q80-76 168 3l-3 17q-84-49-161 0Z" fill="${colour}"/><path d="M478 277q65-49 139 4" fill="none" stroke="#9ac7a0" stroke-width="6"/>
  ${tyre(545, 320, 84)}${tyre(755, 350, 54)}`}</g>
  
  ${model === "t40" ? '<path d="M795 310h20v14h-20" fill="#738c7d"/><circle cx="815" cy="317" r="5" fill="#b8d9d1" stroke-width="2"/>' : ""}
  </g></svg>`;
}

/** A side-on demonstration: the implement leaves worked soil behind it. */
function farmField(tool: FarmTool | null, lifted: boolean, mountX: number) {
  const working = tool !== null && tool !== "trailer" && !lifted;
  const hay=tool==="mower"||tool==="rake"||tool==="baler";
  const soil = hay?"#86a75e":tool === "plough" ? "#795038" : tool === "disc" ? "#a4754b" : "#8a6943";
  return `<rect width="1000" height="455" fill="#d9eddf"/>
    <circle cx="790" cy="115" r="30" fill="#ffe19a"/>
    <path d="M0 260Q160 170 340 247T700 231T1000 220V410H0Z" fill="#a8c48d"/>
    <path d="M0 310Q220 260 480 305T1000 282V415H0Z" fill="#7fa772"/>
    <path d="M0 404H1000V455H0Z" fill="${hay?"#8eae64":"#b19460"}"/>
    <path d="M0 404H1000" stroke="#52734b" stroke-width="6"/>
    ${hay && !lifted ? hayFieldEffects(tool, mountX) : ""}
    ${working ? `<path d="M0 407H240V455H0Z" fill="${soil}"/>
    <svg x="0" y="406" width="240" height="49" overflow="hidden" aria-hidden="true">
      <g class="farm-soil-scroll">${Array.from({length: 18}, (_, i) => {
        const x = i * 24 - 24;
        if(hay)return tool==="baler"?`<path d="M${x} 29h11" stroke="#b3b86b" stroke-width="2"/>`:tool==="rake"?`<path d="M${x} 18l9-4 9 4m-19 4 10-3 10 3" stroke="#d7c16c" stroke-width="3" fill="none"/>`:`<path d="M${x} 18l8 3m-4 9 10-2" stroke="#d4c77a" stroke-width="2"/>`;
        return tool === "seeder"
          ? `<path d="M${x} 19v-8m0 5-5-4m5 4 5-4M${x + 10} 39v-8" stroke="#b8d782" stroke-width="3" fill="none"/>`
          : `<path d="M${x} 0l-14 49" stroke="${tool === "plough" ? '#4e3529' : '#825836'}" stroke-width="${tool === "plough" ? 5 : 2}"/>`;
      }).join("")}</g></svg>` : ""}
    <path d="M0 453H1000" stroke="#80613f" stroke-width="4"/>`;
}

/** The bench demonstration is a moving camera: material travels left behind the implement. */
function hayFieldEffects(tool: "mower" | "rake" | "baler", mountX: number) {
  const rear = mountX - 260;
  const loose = Array.from({length: 12}, (_, i) => { const x = rear - 13 - i * 14; return `<path d="M${x} 403l-9-3m9 3-6-6m6 6 8-3m-4 5-10-1"/>`; }).join("");
  const windrows = Array.from({length: 8}, (_, i) => { const x = rear - 10 - i * 22; return `<path d="M${x-12} 402q6-7 12-4 6-7 13 4M${x-8} 400l7-3m0 4 8-3"/>`; }).join("");
  if (tool === "mower") return `<g class="farm-hay-effect" data-hay-effect="cut" fill="none" stroke="#d9d386" stroke-width="3" stroke-linecap="round">${loose}</g>`;
  if (tool === "rake") return `<g class="farm-hay-effect" data-hay-effect="windrow" fill="none" stroke="#d7c777" stroke-width="4" stroke-linecap="round">${windrows}</g>`;
  return `<g class="farm-hay-effect" data-hay-effect="bales"><g transform="translate(${rear} 382)"><g class="farm-bale-motion"><g class="farm-bale-roll"><circle r="19" fill="#d8bc6d" stroke="#6c7143" stroke-width="3"/><path d="M-12 0q0-13 12-13T12 0 0 12-9 0q0-8 9-8t5 8q-2 4-6 3" fill="none" stroke="#a88948" stroke-width="2"/><path d="M-16-8q16 5 32 0M-16 8q16-5 32 0" fill="none" stroke="#edd78d" stroke-width="1.5"/></g></g></g></g>`;
}
