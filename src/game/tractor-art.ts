export type FarmTool = "plough" | "disc" | "trailer" | "seeder" | "mower" | "rake" | "baler";
export type TractorModel = "t18" | "t40";
export const TRACTOR_MODELS: { id: TractorModel; name: string; description: string }[] = [
  { id: "t18", name: "Rivet T18", description: "Primul tău tractor" },
  { id: "t40", name: "Rivet Loader", description: "Tractor cu încărcător frontal" },
];
export const FARM_TOOLS: { id: FarmTool; name: string; use: string; hitch: string }[] = [
  { id: "mower", name: "Cositoare", use: "Taie iarba cu două tambure de cosire.", hitch: "Prindere în 3 puncte" },
  { id: "rake", name: "Greblătoare", use: "Adună fânul în brazde cu roți stelate.", hitch: "Prindere în 3 puncte" },
  {
    id: "baler",
    name: "Balotieră",
    use: "Strânge fânul și formează baloți rotunzi.",
    hitch: "Bară de tractare și priză de putere",
  },
  {
    id: "plough",
    name: "Plug",
    use: "Deschide brazdele pentru prima lucrare a solului.",
    hitch: "Prindere în 3 puncte",
  },
  { id: "disc", name: "Disc", use: "Mărunțește și nivelează pământul după arat.", hitch: "Prindere în 3 puncte" },
  {
    id: "trailer",
    name: "Remorcă",
    use: "Transportă recolta, sacii și materialele fermei.",
    hitch: "Bară de tractare",
  },
  {
    id: "seeder",
    name: "Semănătoare",
    use: "Așază semințele în rânduri pe terenul pregătit.",
    hitch: "Prindere în 3 puncte",
  },
];
export const TRACTOR_COLOURS = ["#369d6b", "#e76645", "#398fb5"];

export const FARM_GROUND_Y = 404;
/** Lowest working edge measured from the implement's mounting pin. */
export function implementPlacement(
  model: TractorModel,
  tool: FarmTool,
  lifted: boolean,
  toolModel: TractorModel = model,
) {
  const depth = (
    toolModel === "t18"
      ? { plough: 78, disc: 69, trailer: 60, seeder: 64, mower: 64, rake: 64, baler: 64 }
      : { plough: 87, disc: 78, trailer: 75, seeder: 74, mower: 64, rake: 64, baler: 64 }
  )[tool];
  const lift = lifted && !["trailer", "baler"].includes(tool) ? 35 : 0;
  return { x: model === "t18" ? 439 : 426, y: FARM_GROUND_Y - depth - lift, groundClearance: lift, depth };
}

function powerShaft(tractorX: number, upperY: number, x: number, y: number, angle = 0, baler = false) {
  // The baler's drive input sits above its towing frame, on the front housing.
  // Rotate that input with the implement as it follows uneven ground.
  const radians = (angle * Math.PI) / 180;
  const inputX = baler ? -110 : -69,
    inputY = baler ? -14 : 18;
  const drivenX = x + inputX * Math.cos(radians) - inputY * Math.sin(radians);
  const drivenY = y + inputX * Math.sin(radians) + inputY * Math.cos(radians);
  return `<g class="farm-pto-shaft"><path d="M${tractorX - 4} ${upperY + 19}L${drivenX} ${drivenY}" stroke="#203b35" stroke-width="11"/><path d="M${tractorX - 4} ${upperY + 19}L${drivenX} ${drivenY}" stroke="#deb645" stroke-width="7"/><circle cx="${tractorX - 4}" cy="${upperY + 19}" r="5" fill="#53675a"/><circle cx="${drivenX}" cy="${drivenY}" r="5" fill="#53675a"/></g>`;
}

export function rearHitch(
  model: TractorModel,
  tool: FarmTool | null,
  x: number,
  y: number,
  axleY: number,
  implementAngle = 0,
) {
  const tractorX = model === "t18" ? 476 : 463;
  const upperY = axleY - 53;
  const pin = (px: number, py: number) =>
    `<circle cx="${px}" cy="${py}" r="4" fill="#e2ce91" stroke="#203b35" stroke-width="2"/>`;
  const housing = `<path d="M${tractorX - 5} ${upperY - 8}h15v70h-15Z" fill="#4a6250" stroke="#203b35" stroke-width="3"/>`;
  if (tool === "trailer" || tool === "baler")
    return `${tool === "baler" ? powerShaft(tractorX, upperY, x, y, implementAngle, true) : ""}<g class="farm-hitch farm-drawbar">${housing}<path d="M${tractorX + 7} ${axleY + 7}H${tractorX - 17}L${x + 5} ${y}" fill="none" stroke="#203b35" stroke-width="10"/><path d="M${tractorX + 7} ${axleY + 7}H${tractorX - 17}L${x + 5} ${y}" fill="none" stroke="#83917a" stroke-width="6"/><path d="M${x - 5} ${y - 5}h12v10h-12" fill="#6c7e65" stroke-width="2"/>${pin(x, y)}<path d="M${x} ${y - 8}v16" stroke="#cfb15e" stroke-width="3"/></g>`;
  if (!tool) return `<g class="farm-hitch">${housing}${pin(tractorX, axleY)}</g>`;
  const mast = tool === "mower" ? 53 : tool === "rake" ? 45 : model === "t18" ? 45 : 54;
  return `${tool === "mower" ? powerShaft(tractorX, upperY, x, y) : ""}<g class="farm-hitch farm-three-point">${housing}
    <path class="farm-lower-arm-far" d="M${tractorX + 2} ${axleY - 4}L${x + 4} ${y - 5}" fill="none" stroke="#9aab8b" stroke-width="6"/>
    <path class="farm-top-link" d="M${tractorX} ${upperY}L${x - 8} ${y - mast}" fill="none" stroke="#203b35" stroke-width="7"/>
    <path d="M${tractorX} ${upperY}L${x - 8} ${y - mast}" fill="none" stroke="#8e9b7f" stroke-width="4"/>
    <path class="farm-lower-arm-near" d="M${tractorX} ${axleY}L${x} ${y}" fill="none" stroke="#203b35" stroke-width="10"/>
    <path d="M${tractorX} ${axleY}L${x} ${y}" fill="none" stroke="#748a6d" stroke-width="6"/>
    <path class="farm-lift-rod" d="M${tractorX - 4} ${axleY - 28}L${(tractorX + x) / 2} ${(axleY + y) / 2}" stroke="#b1bda0" stroke-width="4" fill="none"/>
    ${pin(tractorX, upperY)}${pin(x - 8, y - mast)}${pin(tractorX, axleY)}${pin(x, y)}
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

/** Raised front loader for the larger tractor.  It stays inside the tractor
 * group so every screen gets the same strong, readable silhouette. */
function articulatedLoader(colour: string, far = false) {
  return `<g class="farm-loader${far ? " farm-loader-far" : ""}" transform="translate(${far ? "680 267" : "690 275"})">
    <path d="M-23 23L0 0" fill="none" stroke="#203b35" stroke-width="18"/>
    <g class="farm-loader-boom" transform="rotate(-65)">
      <path d="M0 0H118" stroke="#203b35" stroke-width="22"/><path d="M0 0H118" stroke="${colour}" stroke-width="13"/>
      <path d="M12 5h83" stroke="#a7b5a6" stroke-width="3"/>
      <g transform="translate(118 0)"><g class="farm-loader-forearm" transform="rotate(45)">
        <path d="M0 0H103" stroke="#203b35" stroke-width="22"/><path d="M0 0H103" stroke="#465a50" stroke-width="13"/>
        <path d="M12 5h76" stroke="#a7b5a6" stroke-width="3"/><circle r="7" fill="#d6b744"/>
        <g transform="translate(103 0)"><g class="farm-loader-bucket" transform="rotate(-15)" ${far ? 'display="none"' : ""}>
          <path d="M0-15l13-4 18 42 46 15-8 7H9Q-3 44-7 32Z" fill="#505957" stroke="#203b35" stroke-width="4"/>
          <path d="M13-19l61 42 7 15-50-15Z" fill="#252f2c" stroke="#203b35" stroke-width="3"/>
          <path d="M13-19l61 42M10 40h65" fill="none" stroke="#aab3aa" stroke-width="3"/>
          <path d="M14 45v-5m12 5v-5m12 5v-5m12 5v-5m12 5v-5" stroke="#d4d6c9" stroke-width="3"/>
        </g><circle r="7" fill="#d6b744"/></g>
      </g></g><circle r="8" fill="#d6b744"/>
    </g></g>`;
}

export function setFrontLoaderPose(root: ParentNode, down: boolean) {
  root
    .querySelectorAll(".farm-loader-boom")
    .forEach((el) => el.setAttribute("transform", `rotate(${down ? -10 : -65})`));
  root
    .querySelectorAll(".farm-loader-forearm")
    .forEach((el) => el.setAttribute("transform", `rotate(${down ? 90 : 45})`));
  root
    .querySelectorAll(".farm-loader-bucket")
    .forEach((el) => el.setAttribute("transform", `rotate(${down ? -80 : -15})`));
}

export function setBaleFork(root: ParentNode) {
  root.querySelectorAll(".farm-loader-bucket").forEach((bucket) => {
    bucket.innerHTML =
      '<g class="bale-fork"><path d="M-8-27h17v57H-8Z" fill="#526b5b" stroke="#203b35" stroke-width="4"/><path d="M-5-23h22v8H-5M-5 17h22v8H-5" fill="#9eae98" stroke="#203b35" stroke-width="3"/><circle cx="1" cy="-20" r="3" fill="#f2d372"/><circle cx="1" cy="21" r="3" fill="#f2d372"/><path d="M10 12L96 7 110 10 96 14 10 19Z" fill="#d8b54c" stroke="#203b35" stroke-width="3"/><path d="M10 23L70 20 80 22 70 25 10 28Z" fill="#aa8c3e" stroke="#203b35" stroke-width="2"/></g>';
  });
}

/** Side view, with the towing eye at (0,0) and the axle 60 units below it. */
export function balePlatformArt() {
  return `<g class="bale-platform" stroke="#203b35" stroke-width="4" stroke-linejoin="round"><path d="M0 0h-24l-63-15h-34l72 9H0Z" fill="#657a6a"/><circle cx="0" cy="0" r="5" fill="#e2ce91"/><g transform="translate(0 -40)"><path d="M-333 27h253v22h-253Z" fill="#556f5c"/><rect x="-342" y="7" width="270" height="20" rx="3" fill="#c68c50"/><path d="M-334 10h254M-318 17h224" fill="none" stroke="#e4bc7d" stroke-width="3"/><path d="M-333 6v-36h11V6M-84 6v-36h11V6" fill="#657a6a"/><path d="M-332-26h18m222 0h18" stroke="#a8b89b"/><path d="M-253 48h92" stroke="#344b40" stroke-width="9"/><circle cx="-207" cy="60" r="40" fill="#343d38"/><g transform="translate(-207 60)" data-radius="40"><g class="farm-wheel-spin"><circle r="24" fill="#c6cbb5"/><circle r="12" fill="#728a7b"/><path d="M-20 0h8M12 0h8M0-20v8M0 12v8" stroke="#536c5d" stroke-width="3"/><circle r="4" fill="#dfc77b"/></g></g></g></g>`;
}

function smallTool(tool: FarmTool) {
  const frame =
    '<path d="M0 0l-33 12h-167" fill="none" stroke="#b44f32" stroke-width="10"/><path d="M-8 10v-55M-8-45l-62 57" fill="none" stroke="#e98145" stroke-width="6"/><circle cx="-8" cy="-45" r="4" fill="#d4be77" stroke-width="2"/>';
  if (tool === "plough")
    return (
      frame +
      [-167, -87]
        .map(
          (x, i) =>
            `<g class="farm-plough-body" data-offset="${x}" data-depth="${i * 18}" transform="translate(${x} ${12 - i * 18}) scale(-1 1)"><path d="M0 0q-6 22 12 36" fill="none" stroke="#456653" stroke-width="7"/><path d="M11 29q-6 23-39 27l14 10q36 0 48-30Z" fill="#a4bab0"/><path d="M-16 55q23-3 35-20" fill="none" stroke="#fff1ce" stroke-width="3"/></g>`,
        )
        .join("")
    );
  if (tool === "disc")
    return (
      frame +
      [-171, -129, -87, -45]
        .map(
          (x) =>
            `<g transform="translate(${x} 41)"><path d="M0-26v-16" stroke="#456653" stroke-width="6"/><ellipse rx="17" ry="28" fill="#5a7870"/><g class="farm-disc-spin"><path d="M-10-18l20 36M10-18l-20 36" stroke="#a6c2b0" stroke-width="3"/><circle r="5" fill="#f1c64a"/></g></g>`,
        )
        .join("")
    );
  if (tool === "trailer")
    return `<path d="M0 0l-64 11h-259" fill="none" stroke="#456653" stroke-width="10"/><path d="M-333-76h265l-8 79h-247Z" fill="#639a64"/><path d="M-338-77h275v-12h-275Z" fill="#a5c485"/><path d="M-319-49h236M-319-23h236M-275-73v70M-208-73v70M-140-73v70" stroke="#3d7851" stroke-width="4"/><path d="M-330 10h266" stroke-width="8"/>${tyre(-207, 20, 40)}<rect x="-332" y="-3" width="10" height="11" rx="2" fill="#f0784d"/>`;
  return `<path d="M0 0l-32 13h-178" fill="none" stroke="#d17a3e" stroke-width="9"/><path d="M-202-48h158l-18 47h-121Z" fill="#e9bf47"/><path d="M-209-49h172v-11h-172Z" fill="#f5df93"/><path d="M-8 10v-45M-8-45l-48 46" fill="none" stroke="#d17a3e" stroke-width="6"/><circle cx="-8" cy="-45" r="4" fill="#d4be77" stroke-width="2"/>${[-167, -117, -67].map((x) => `<path d="M${x} 0v27q-8 15-3 34M${x - 9} 61h21" fill="none" stroke="#596e5a" stroke-width="6"/>`).join("")}${tyre(-201, 41, 23)}`;
}

function tyre(x: number, y: number, r: number) {
  let treads = "";
  for (let i = 0; i < 18; i++)
    treads += `<path d="M${-r * 0.14} ${-r * 0.87}l${r * 0.1} ${-r * 0.1}h${r * 0.18}l${-r * 0.1} ${r * 0.1}Z" transform="rotate(${i * 20})" fill="#344d42" stroke="none"/>`;
  return `<g class="farm-wheel" data-radius="${r}" transform="translate(${x} ${y})"><circle r="${r - 1.5}" fill="#263b3b" stroke="#172e2b" stroke-width="3"/><g class="farm-wheel-spin" style="animation-duration:${(3 * r) / 70}s">${treads}<circle r="${r * 0.61}" fill="#f2e9cf" stroke="#172e2b" stroke-width="3"/><circle r="${r * 0.43}" fill="#b2c2ba" stroke="#172e2b" stroke-width="2"/><circle r="${r * 0.18}" fill="#e6b942" stroke="#172e2b" stroke-width="2"/>${Array.from({ length: 6 }, (_, i) => `<circle cx="${Math.cos((i * Math.PI) / 3) * r * 0.29}" cy="${Math.sin((i * Math.PI) / 3) * r * 0.29}" r="${r * 0.035}" fill="#203b35" stroke="none"/>`).join("")}</g></g>`;
}

function hayToolArt(tool: "mower" | "rake" | "baler") {
  const pto = "";
  if (tool === "mower")
    return `<g class="farm-mower">${pto}<path d="M0 0l-37 10h-54M-8 10v-53l-58 62" stroke="#d46b3d" stroke-width="8" fill="none"/><path d="M-264 39q6-21 29-23h125q25 0 34 23v19h-188Z" fill="#d2af40"/><path d="M-264 42h188v20h-188Z" fill="#456e52"/><path d="M-252 47v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12m19-12v12" stroke="#729278" stroke-width="2"/><g class="farm-mower-drums" fill="#85958b">${[-213, -127].map((x) => `<g transform="translate(${x} 32) scale(1 .26)"><g class="farm-mower-spin"><circle r="38"/><path d="M-31 0h62M0-31v62" stroke="#e6dca7" stroke-width="7"/></g></g>`).join("")}<path d="M-235 31v-15q22-15 44 0v15m42 0v-15q22-15 44 0v15" fill="#d8c159"/></g><path d="M-258 13h171l15 13h-197Z" fill="#e9c64e"/><path d="M-235 18h124" stroke="#f7e9aa" stroke-width="3"/></g>`;
  if (tool === "rake")
    return `<g class="farm-rake"><path d="M0 0l-57 16h-207M-60 16l-174-48" fill="none" stroke="#cb6340" stroke-width="8"/><g class="farm-rake-heads">${[
      -231, -175, -119,
    ]
      .map(
        (x, i) =>
          `<g transform="translate(${x} ${21 - i * 2})"><circle r="37" fill="none" stroke="#b89f55" stroke-width="3"/><g class="farm-rake-spin">${Array.from(
            { length: 12 },
            (_, n) => {
              const a = (n * Math.PI) / 6,
                px = Math.cos(a) * 34,
                py = Math.sin(a) * 34;
              return `<path d="M0 0L${px} ${py}l${Math.cos(a + 0.8) * 8} ${Math.sin(a + 0.8) * 8}" stroke="#d9b84e" stroke-width="2.8" fill="none"/>`;
            },
          ).join("")}<circle r="8" fill="#d6653e"/></g></g>`,
      )
      .join(
        "",
      )}</g><path d="M-8 0v-45L-60 16" fill="none" stroke="#cb6340" stroke-width="7"/><circle cx="-8" cy="-45" r="4" fill="#d4be77" stroke="#203b35" stroke-width="2"/></g>`;
  return `<g class="farm-baler">${pto}<path d="M0 0l-69 18h-178" fill="none" stroke="#56764e" stroke-width="10"/><path d="M-260 24v-91q3-28 35-29h84q31 2 38 31l5 89Z" fill="#70a36a"/><path d="M-244 20v-78q2-22 25-24h69q23 2 28 23v77Z" fill="#8eb978"/><path d="M-235-67h66m-66 12h66m-66 12h66" stroke="#517950" stroke-width="4"/><path d="M-260-69q-5-27 35-28h84q28 1 36 29" fill="#e0be48"/><path d="M-103-4l36 5 6 32h-43Z" fill="#d8b347"/><g class="farm-baler-pickup"><ellipse cx="-86" cy="35" rx="31" ry="13" fill="#486650"/><g transform="translate(-86 35) scale(1 .42)"><g class="farm-pickup-spin"><path d="M-25 0h50M0-25v50M-18-18l36 36M-18 18l36-36" stroke="#d9bf57" stroke-width="4" fill="none"/></g></g></g><path d="M-260-50v71l-19 14h37" fill="#4d7950"/><path d="M-253-49h-10m10 11h-10" stroke="#d9c68d" stroke-width="3"/><rect x="-216" y="-30" width="62" height="18" rx="3" fill="#eed985"/><path d="M-205-21h40" stroke="#786a3d" stroke-width="3"/>${tyre(-193, 36, 28)}<rect x="-268" y="7" width="8" height="12" rx="2" fill="#ed7953"/></g>`;
}

/** Larger implements for the Loader, with the same hitch origin as the playable tools. */
function loaderToolArt(tool: "plough" | "disc" | "seeder" | "trailer") {
  if (tool === "plough") {
    const mouldboard = `<path d="M0 0v25l-8 7" fill="none" stroke="#62776f" stroke-width="8"/><path d="M-8 27q-4 15-23 23l-18 5 10 5q30 0 44-15 7-7 9-17l-12 4Z" fill="#aebdb7" stroke="#314a43" stroke-width="2.5"/><path d="M-37 53Q-12 46 2 30" fill="none" stroke="#e9eee2" stroke-width="2"/><path d="M-51 56h31l-8 6h-29Z" fill="#d5ded6" stroke="#314a43" stroke-width="2"/>`;
    return `<path d="M0 0l-38 10h-284" fill="none" stroke="#155b3a" stroke-width="15"/><path d="M0 0l-38 10h-284" fill="none" stroke="#31a658" stroke-width="9"/><path d="M-7 11v-55l-49 54" fill="none" stroke="#25834c" stroke-width="7"/><circle cx="-7" cy="-44" r="5" fill="#d8c87a"/><g class="farm-plough-rotor">${[-268, -199, -130, -61].map((x) => `<g transform="translate(${x} 9)"><path d="M0-30v60" stroke="#245f3c" stroke-width="11"/><path d="M0-30v60" stroke="#3ca962" stroke-width="6"/><g class="farm-plough-body" data-offset="${x}" data-depth="0">${mouldboard}</g><g transform="scale(-1 -1)">${mouldboard}</g><rect x="-8" y="-6" width="16" height="12" rx="2" fill="#238f50" stroke="#1c603b" stroke-width="2"/><circle r="3" fill="#d9c67f" stroke="#345545" stroke-width="1"/></g>`).join("")}</g><path d="M-322 10l-25 34" stroke="#25834c" stroke-width="8" fill="none"/>${tyre(-347, 65, 22)}`;
  }
  if (tool === "disc")
    return `<g class="loader-disc"><path d="M0 0L-8-54-70 8H0M-70 8h-201" fill="none" stroke="#8c282a" stroke-width="9" stroke-linejoin="round"/><path d="M-70 8l-63-31h-100l-28 31M-134-23l-35 31" fill="none" stroke="#e8493d" stroke-width="7"/><circle cx="-8" cy="-54" r="5" fill="#edcb77" stroke="#203b35" stroke-width="2"/><circle cx="0" cy="0" r="5" fill="#edcb77" stroke="#203b35" stroke-width="2"/><path d="M-264 58h193" fill="none" stroke="#7c2928" stroke-width="6"/>${[-250, -215, -180, -145, -110, -75].map((x) => `<g><path d="M${x} 8v50" fill="none" stroke="#b72f2d" stroke-width="5"/><g transform="translate(${x} 58)"><g class="farm-disc-spin"><circle r="18" fill="#3e514d" stroke="#1c302d" stroke-width="3"/><path d="M-12-10a15 15 0 0 1 19-4M-12 10a15 15 0 0 0 19 4" fill="none" stroke="#8da69a" stroke-width="2"/><circle r="3" fill="#d2ba77"/></g></g></g>`).join("")}<path d="M-270 8l-41 27v20" fill="none" stroke="#b72f2d" stroke-width="7"/><g transform="translate(-311 55)"><circle r="21" fill="#416944" stroke="#203b35" stroke-width="3"/><circle r="13" fill="none" stroke="#91ba64" stroke-width="5"/><path d="M-18 0h36M0-18v36M-13-13l26 26M13-13l-26 26" stroke="#9bc67a" stroke-width="3"/></g></g>`;
  if (tool === "seeder")
    return `<g class="loader-seeder"><path d="M0 0L-8-54-70 12H0M-70 12h-218" fill="none" stroke="#4b7941" stroke-width="9" stroke-linejoin="round"/><circle cx="-8" cy="-54" r="5" fill="#edcb77" stroke="#203b35" stroke-width="2"/><circle cx="0" cy="0" r="5" fill="#edcb77" stroke="#203b35" stroke-width="2"/><path d="M-294-72h252l-15 45-27 19h-168l-27-19Z" fill="#78ac3e" stroke="#325439" stroke-width="4"/><path d="M-300-72q2-19 22-21h221q18 2 21 21Z" fill="#e7a642" stroke="#73532d" stroke-width="4"/><path d="M-280-82h222" fill="none" stroke="#ffe0a0" stroke-width="3"/><path d="M-269-39h201M-257-28h177" stroke="#b3d77e" stroke-width="3"/><path d="M-278 12h210M-251-9v21M-90-9v21" fill="none" stroke="#355e39" stroke-width="8"/>${[
      -250, -210, -170, -130, -90,
    ]
      .map((x, i) => {
        const inlet = -240 + i * 37;
        return `<g><rect x="${inlet - 5}" y="-12" width="10" height="9" rx="2" fill="#3e6940"/><path d="M${inlet} -4 C${inlet} 8 ${x} 6 ${x} 30" fill="none" stroke="#e9d8a6" stroke-width="4"/><path d="M${x} 12l-7 32" fill="none" stroke="#598b42" stroke-width="6"/><path d="M${x - 10} 39h9l5 14-10 19h-11l7-21Z" fill="#9eafa2" stroke="#203b35" stroke-width="3"/><path d="M${x - 14} 67h12" fill="none" stroke="#e1e2c5" stroke-width="2"/></g>`;
      })
      .join("")}<path d="M-288 12l-24 41" fill="none" stroke="#4b7941" stroke-width="7"/>${tyre(-312, 53, 21)}</g>`;
  return `<path d="M0 0l-58 20h-250" fill="none" stroke="#485c65" stroke-width="11"/><path d="M-325-81h263l-10 88h-245Z" fill="#d29a4f" stroke="#39454a" stroke-width="4"/><path d="M-332-83h277v-12h-277Z" fill="#f1ca7e" stroke="#39454a" stroke-width="3"/><path d="M-315-56h240m-240 24h240m-240 24h240" fill="none" stroke="#ad753b" stroke-width="3"/><path d="M-281-78v83m84-83v83m84-83v83" stroke="#607e7a" stroke-width="7"/><path d="M-317 12h246" stroke="#39454a" stroke-width="9"/>${tyre(-251, 43, 32)}${tyre(-135, 43, 32)}<rect x="-323" y="-3" width="10" height="12" rx="2" fill="#ed7450" stroke="#203b35" stroke-width="2"/>`;
}

/** Implements share a rear hitch at (0, 0), extending behind the tractor. */
export function farmToolArt(tool: FarmTool, model: TractorModel = "t40") {
  if (tool === "mower" || tool === "rake" || tool === "baler") return hayToolArt(tool);
  if (model === "t18") return smallTool(tool);
  return loaderToolArt(tool);
}

export function tractorScene(
  tool: FarmTool | null,
  colour: string,
  lifted: boolean,
  field = false,
  model: TractorModel = "t40",
  toolModel: TractorModel = model,
) {
  const modelName = TRACTOR_MODELS.find((m) => m.id === model)!.name;
  const placement = tool ? implementPlacement(model, tool, lifted, toolModel) : null;
  const hitchY = placement?.y ?? (model === "t18" ? 340 : 330);
  const anchorY = model === "t18" ? 340 : 330;
  const mountX = placement?.x ?? (model === "t18" ? 439 : 426);
  const mounted = tool ? farmToolArt(tool, toolModel) : "";
  return `<svg viewBox="${tool ? (model === "t18" && ["plough", "disc", "seeder"].includes(tool) ? "175 95 725 340" : "35 95 865 340") : "320 95 580 340"}" role="img" aria-label="${modelName}${tool ? " cu " + (tool === "trailer" && model === "t18" ? "cărucior" : FARM_TOOLS.find((t) => t.id === tool)!.name.toLowerCase()) : " fără accesoriu"}" xmlns="http://www.w3.org/2000/svg">
  <defs><pattern id="farm-floor" width="45" height="45" patternUnits="userSpaceOnUse"><path d="M45 0H0V45" fill="none" stroke="#23483d" stroke-opacity=".09"/></pattern></defs>
  ${
    field
      ? farmField(tool, lifted, mountX)
      : `  <rect x="-1000" y="0" width="3000" height="455" fill="#fff3d5"/><path d="M-1000 404h3000v51h-3000Z" fill="#d6c49f"/><rect x="-1000" y="404" width="3000" height="51" fill="url(#farm-floor)"/><path d="M-1000 404h3000" stroke="#48664e" stroke-width="4"/>
  <g stroke="#9eb7a1" stroke-width="3"><rect x="160" y="112" width="178" height="104" rx="10" fill="#bde0cb"/><path d="M162 195q42-26 84-9t90-10v38H162Z" fill="#89ba80"/><path d="M249 113v100M161 159h176" fill="none"/><circle cx="190" cy="137" r="12" fill="#ffe69b" stroke="none"/></g><path d="M710 105h90M755 105v23" stroke="#c5ad7e" stroke-width="4"/><rect x="708" y="127" width="94" height="28" rx="6" fill="#f2d987" stroke="#c5ad7e" stroke-width="2"/><text x="755" y="146" text-anchor="middle" fill="#6d714c" font-size="13" font-weight="800" stroke="none">RIVET FARM</text>`
  }
  <ellipse cx="${tool ? 460 : 634}" cy="416" rx="${tool ? 316 : 199}" ry="12" fill="#23483d" opacity=".12"/>
  <g stroke="#203b35" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  ${rearHitch(model, tool, mountX, hitchY, anchorY)}
  ${tool ? `<g class="farm-mounted-tool" data-clearance="${placement!.groundClearance}" data-tool="${tool}" data-lifted="${lifted}" data-working="${tool === "trailer" || !lifted}" transform="translate(${mountX} ${hitchY})">${mounted}<circle r="${model === "t18" ? 3 : 5}" fill="#ffd447" stroke="#203b35" stroke-width="2"/></g>` : ""}
  <g class="farm-tractor-vector">${
    model === "t18"
      ? starterTractor(colour)
      : `${articulatedLoader("#334a40", true)}<path d="M490 280h171l18-47h105l17 37-8 69H482Z" fill="${colour}"/><path d="M654 239q65-14 127-4l17 29H654Z" fill="${colour}"/><g class="farm-exhaust"><path d="M666 237v-69q0-7-5-12l-4-4" fill="none" stroke="#263b35" stroke-width="8"/><path d="M662 185h8v45h-8Z" fill="#354942" stroke="#203b35" stroke-width="2"/><path d="M665 190v33" fill="none" stroke="#7a8a7b" stroke-width="2"/><path d="M659 236h14" stroke="#203b35" stroke-width="4"/></g><g class="farm-cab" transform="translate(-18 0)"><path d="M511 262l13-103 119-3 19 106Z" fill="#314842"/><path d="M531 169h54v78h-63Z" fill="#b9d8ce" stroke="#243d36" stroke-width="5"/><path d="M592 169h44l14 78h-58Z" fill="#c8e3d7" stroke="#243d36" stroke-width="5"/><path d="M521 256h132" stroke="#243d36" stroke-width="6"/><path d="M515 153q69-11 138 0l2 13H512Z" fill="${colour}"/><path d="M522 150h123" stroke="#9ac7a0" stroke-width="4"/><path d="M543 255h32v13h-32Z" fill="#4e6355"/>
  <path d="M590 169v84" stroke="#314842" stroke-width="4"/>
  <path d="M548 242h31v13h-31Z" fill="#334d43"/><path d="M604 251l10-25" fill="none" stroke="#293c37" stroke-width="4"/><ellipse cx="614" cy="224" rx="10" ry="4" transform="rotate(-25 614 224)" fill="none" stroke="#293c37" stroke-width="3"/>
  <g class="farm-driver" transform="translate(132 59) scale(.76)" stroke="#203b35" stroke-width="2" stroke-linejoin="round"><path d="M552 234h30l20 18 24 2v9h-31l-22-12h-20Z" fill="#466b7b"/><path d="M551 212q3-13 17-13 12 0 16 13l5 23h-38Z" fill="#e2a35f"/><path d="M568 200v-8h10v9" fill="#e9b780"/><path d="M559 176q1-12 14-12 12 0 13 13l-2 12q-4 9-13 8-11-1-12-13Z" fill="#e9b780"/><path d="M557 175q1-15 16-15 12 0 15 11l8 3v4h-38Z" fill="#bd6046"/><circle cx="582" cy="180" r="1.5" fill="#203b35" stroke="none"/><path d="M578 211l11 12 41-8 3 6-43 11-18-11" fill="#e9b780"/></g>
  <path d="M575 255h87l-4 35h-83Z" fill="#344b41"/><path d="M590 264h57v18h-57Z" fill="#6c8a77" stroke-width="2"/><path d="M641 263v17" stroke="#d7dfc3" stroke-width="3"/></g><path d="M636 253l19-14v42h-19Z" fill="${colour}"/><path d="M699 257h45M697 268h45M695 279h45" stroke="#e6e7b9" stroke-width="5"/><rect x="772" y="247" width="20" height="15" rx="4" fill="#ffeaa2"/><path d="M790 279l10 3-3 34h-12" fill="#34584c"/><path d="M483 330h202" fill="none" stroke="#284c3e" stroke-width="16"/><path d="M628 288h34v47h-34Z" fill="#537d5c"/><path d="M633 299h22M633 312h22M633 325h22" stroke="#e4dcb5" stroke-width="4"/>
  <path d="M463 281q80-76 168 3l-3 17q-84-49-161 0Z" fill="${colour}"/><path d="M478 277q65-49 139 4" fill="none" stroke="#9ac7a0" stroke-width="6"/>
  ${tyre(545, 320, 84)}<g class="farm-rear-fender"><path d="M455 304a94 94 0 0 1 180 0l-11 4a83 83 0 0 0-158 0Z" fill="${colour}"/><path d="M463 299a86 86 0 0 1 164 0" fill="none" stroke="#b7d9a8" stroke-width="3"/></g>${tyre(755, 350, 54)}${articulatedLoader(colour)}`
  }</g>
  
  ${model === "t40" ? '<path d="M795 310h20v14h-20" fill="#738c7d"/><circle cx="815" cy="317" r="5" fill="#b8d9d1" stroke-width="2"/>' : ""}
  </g></svg>`;
}

/** A side-on demonstration: the implement leaves worked soil behind it. */
function farmField(tool: FarmTool | null, lifted: boolean, mountX: number) {
  const working = tool !== null && tool !== "trailer" && !lifted;
  const hay = tool === "mower" || tool === "rake" || tool === "baler";
  const soil = hay ? "#86a75e" : tool === "plough" ? "#795038" : tool === "disc" ? "#a4754b" : "#8a6943";
  return `<rect width="1000" height="455" fill="#d9eddf"/>
    <circle cx="790" cy="115" r="30" fill="#ffe19a"/>
    <path d="M0 260Q160 170 340 247T700 231T1000 220V410H0Z" fill="#a8c48d"/>
    <path d="M0 310Q220 260 480 305T1000 282V415H0Z" fill="#7fa772"/>
    <path d="M0 404H1000V455H0Z" fill="${hay ? "#8eae64" : "#b19460"}"/>
    <path d="M0 404H1000" stroke="#52734b" stroke-width="6"/>
    ${hay && !lifted ? hayFieldEffects(tool, mountX) : ""}
    ${
      working
        ? `<path d="M0 407H240V455H0Z" fill="${soil}"/>
    <svg x="0" y="406" width="240" height="49" overflow="hidden" aria-hidden="true">
      <g class="farm-soil-scroll">${Array.from({ length: 18 }, (_, i) => {
        const x = i * 24 - 24;
        if (hay)
          return tool === "baler"
            ? `<path d="M${x} 29h11" stroke="#b3b86b" stroke-width="2"/>`
            : tool === "rake"
              ? `<path d="M${x} 18l9-4 9 4m-19 4 10-3 10 3" stroke="#d7c16c" stroke-width="3" fill="none"/>`
              : `<path d="M${x} 18l8 3m-4 9 10-2" stroke="#d4c77a" stroke-width="2"/>`;
        return tool === "seeder"
          ? `<path d="M${x} 19v-8m0 5-5-4m5 4 5-4M${x + 10} 39v-8" stroke="#b8d782" stroke-width="3" fill="none"/>`
          : `<path d="M${x} 0l-14 49" stroke="${tool === "plough" ? "#4e3529" : "#825836"}" stroke-width="${tool === "plough" ? 5 : 2}"/>`;
      }).join("")}</g></svg>`
        : ""
    }
    <path d="M0 453H1000" stroke="#80613f" stroke-width="4"/>`;
}

/** The bench demonstration is a moving camera: material travels left behind the implement. */
function hayFieldEffects(tool: "mower" | "rake" | "baler", mountX: number) {
  const rear = mountX - 260;
  const loose = Array.from({ length: 12 }, (_, i) => {
    const x = rear - 13 - i * 14;
    return `<path d="M${x} 403l-9-3m9 3-6-6m6 6 8-3m-4 5-10-1"/>`;
  }).join("");
  const windrows = Array.from({ length: 8 }, (_, i) => {
    const x = rear - 10 - i * 22;
    return `<path d="M${x - 12} 402q6-7 12-4 6-7 13 4M${x - 8} 400l7-3m0 4 8-3"/>`;
  }).join("");
  if (tool === "mower")
    return `<g class="farm-hay-effect" data-hay-effect="cut" fill="none" stroke="#d9d386" stroke-width="3" stroke-linecap="round">${loose}</g>`;
  if (tool === "rake")
    return `<g class="farm-hay-effect" data-hay-effect="windrow" fill="none" stroke="#d7c777" stroke-width="4" stroke-linecap="round">${windrows}</g>`;
  return `<g class="farm-hay-effect" data-hay-effect="bales"><g transform="translate(${rear} 382)"><g class="farm-bale-motion"><g class="farm-bale-roll"><circle r="19" fill="#d8bc6d" stroke="#6c7143" stroke-width="3"/><path d="M-12 0q0-13 12-13T12 0 0 12-9 0q0-8 9-8t5 8q-2 4-6 3" fill="none" stroke="#a88948" stroke-width="2"/><path d="M-16-8q16 5 32 0M-16 8q16-5 32 0" fill="none" stroke="#edd78d" stroke-width="1.5"/></g></g></g></g>`;
}
