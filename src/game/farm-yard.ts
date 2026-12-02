import { farmToolArt, implementPlacement, type FarmTool } from "./tractor-art";
import { FARM_PALETTE as P } from "./farm-palette";
import { farmApproachGround } from "../engine/farm-approach";

/** A worn farm clearing follows the hill; tools rest on its two depth levels. */
export function farmYard(road: number, active: FarmTool) {
  const ground = road - 155;
  const roadEdge = Array.from({ length: 81 }, (_, i) => {
    const x = 20 - i * 0.5;
    return `L${x * 32} ${road + farmApproachGround(x) * 32 - 2}`;
  }).join("");
  const hill = `<defs><clipPath id="farm-yard-above-road"><path d="M-640 ${road - 1000}H640${roadEdge}Z"/></clipPath></defs><g clip-path="url(#farm-yard-above-road)"><path d="M-410 ${road}C-325 ${road - 40} -210 ${ground - 32} -95 ${ground - 72}Q165 ${ground - 84} 425 ${ground - 62}Q505 ${ground + 33} 570 ${road}Z" fill="${P.grass}" stroke="none"/><path d="M-220 ${ground + 15}q55-48 120-55m520 7q45 21 78 65" fill="none" stroke="${P.grassLight}" stroke-width="3"/>`;
  const scale = 0.34;
  const bays: { tool: FarmTool; x: number; row: number; name: string }[] = [
    { tool: "trailer", x: 230, row: -56, name: "CĂRUCIOR" },
    { tool: "seeder", x: 390, row: -56, name: "SEMĂNĂTOARE" },
    { tool: "plough", x: 230, row: 0, name: "PLUG" },
    { tool: "disc", x: 390, row: 0, name: "DISC" },
  ];
  const tufts = [
    [-105, -34],
    [-68, 9],
    [-24, 25],
    [77, 28],
    [133, 20],
    [218, 27],
    [321, 23],
    [418, 10],
    [435, -29],
    [400, -63],
    [-72, -65],
  ]
    .map(
      ([x, y], i) =>
        `<path d="M${x} ${ground + y}l-4-8m4 8 5-10m-5 10-1-5" stroke="${i % 2 ? P.grassShade : P.grassLight}" stroke-width="1.6" fill="none"/>`,
    )
    .join("");
  return `${hill}<g class="farm-tool-yard"><defs><radialGradient id="farm-yard-earth"><stop stop-color="#c8ad75" stop-opacity=".95"/><stop offset=".76" stop-color="#c8ad75" stop-opacity=".8"/><stop offset="1" stop-color="#c8ad75" stop-opacity="0"/></radialGradient></defs><path d="M32 ${ground - 67}C55 ${ground - 25} 100 ${ground + 22} 220 ${ground + 40}S410 ${road - 28} 468 ${road}" fill="none" stroke="#bfa976" stroke-width="15" stroke-linecap="round"/><path d="M-125 ${ground - 41}Q-102 ${ground - 79} -38 ${ground - 72}C48 ${ground - 78} 130 ${ground - 67} 202 ${ground - 74}Q324 ${ground - 78} 414 ${ground - 58}Q449 ${ground - 35} 451 ${ground - 3}Q434 ${ground + 25} 374 ${ground + 20}C274 ${ground + 35} 213 ${ground + 18} 150 ${ground + 29}Q20 ${ground + 44} -78 ${ground + 20}Q-139 ${ground + 4} -125 ${ground - 41}Z" fill="url(#farm-yard-earth)" stroke="none"/><path d="M-51 ${ground - 63}q42 2 70-3m75 71 25 2m138-73 26 2m81 60 23-2" stroke="#dfc891" opacity=".45" stroke-width="2" fill="none"/>${bays
    .map(({ tool, x: px, row }) => {
      const floor = ground + row,
        depth = implementPlacement("t18", tool, false).depth;
      return tool === active
        ? ""
        : `<g class="farm-yard-bay" data-tool="${tool}"><ellipse cx="${px - 65}" cy="${floor + 1}" rx="54" ry="4" fill="#385b36" opacity=".18" stroke="none"/><g transform="translate(${px - 18} ${floor - depth * scale}) scale(${scale})" stroke="#203b35" stroke-width="3" stroke-linejoin="round">${farmToolArt(tool, "t18")}</g></g>`;
    })
    .join("")}${tufts}</g></g>`;
}
