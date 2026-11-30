/** Local vector illustrations, with actual cylinder banks, springs and gears. */
export function componentArt(kind: string): string {
  const start = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150" role="img" aria-label="Ilustrație componentă mecanică"><ellipse cx="120" cy="133" rx="82" ry="8" fill="#141414" opacity=".12"/><g stroke="#202020" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">';
  let drawing = "";
  if (/^[iv]/.test(kind)) {
    const v = kind.startsWith("v");
    const n = Number(kind.slice(1));
    const color = { i3: "#2ec4b6", i4: "#ffd23f", v6: "#ee4238", v8: "#8870cc" }[kind] ?? "#2ec4b6";
    drawing += '<path d="M63 75h114v43l-15 12H80l-17-13Z" fill="#9baeb3"/><path d="M79 117h82v13H79Z" fill="#56636c"/><path d="M176 83h21v23h-21" fill="#c97b42"/><path d="M184 89h20v-19h-13" fill="none"/>';
    const bank = (x: number, y: number, count: number, angle: number) => {
      let b = `<g transform="translate(${x} ${y}) rotate(${angle})"><rect x="0" y="0" width="${count * 24 + 10}" height="42" rx="7" fill="${color}"/>`;
      for (let i = 0; i < count; i++) b += `<ellipse cx="${17 + i * 24}" cy="12" rx="8" ry="5" fill="#fffdf7"/><path d="M${17 + i * 24} 7v-12" stroke="#56636c"/><path d="M${17 + i * 24} 28v9" stroke="#ffffff77"/>`;
      return b + '</g>';
    };
    if (v) { drawing += bank(51, 49, n / 2, 22); drawing += bank(104, 73, n / 2, -24); }
    else drawing += bank(n === 3 ? 76 : 64, 46, n, 0);
    drawing += '<path d="M74 91h82M76 102h75" stroke="#56636c"/><circle cx="71" cy="108" r="19" fill="#343b40"/><circle cx="71" cy="108" r="9" fill="#ffd23f"/><circle cx="106" cy="91" r="10" fill="#343b40"/><path d="M63 92l40-11 12 15-31 25" fill="none" stroke="#343b40"/><path d="M85 41v-9h30v14" fill="#9baeb3"/><circle cx="131" cy="111" r="4" fill="#fffdf7"/>';
  } else if (["road", "trail", "cargo"].includes(kind)) {
    const color = kind === "road" ? "#2ec4b6" : kind === "trail" ? "#ffd23f" : "#ee4238";
    const n = kind === "cargo" ? 8 : kind === "trail" ? 5 : 6;
    drawing += '<g transform="translate(65 8) rotate(18 50 65)"><circle cx="50" cy="9" r="9" fill="#9baeb3"/><circle cx="50" cy="9" r="3" fill="#fffdf7"/><rect x="44" y="18" width="12" height="91" rx="3" fill="#cbd7d8"/>';
    drawing += `<rect x="34" y="57" width="32" height="58" rx="6" fill="${color}"/><path d="M28 27h44M28 101h44" stroke-width="6"/>`;
    for (let i = 0; i < n; i++) { const y = 31 + i * 64 / n; drawing += `<path d="M29 ${y}l42 8-42 4" fill="none" stroke="${color}" stroke-width="8"/><path d="M29 ${y}l42 8-42 4" fill="none" stroke-width="2"/>`; }
    drawing += '<circle cx="50" cy="126" r="9" fill="#9baeb3"/><circle cx="50" cy="126" r="3" fill="#fffdf7"/></g><path d="M169 37v59" stroke="#9baeb3" stroke-width="12"/><rect x="156" y="66" width="26" height="49" rx="6" fill="#56636c"/><path d="M168 31v-8M168 116v10"/>';
  } else {
    drawing += '<path d="M49 48l32-17h74l34 27v53l-28 17H83l-34-27Z" fill="#9baeb3"/><path d="M91 31v96M157 41v80" fill="none"/><path d="M24 80h29M187 80h29" stroke="#56636c" stroke-width="16"/>';
    for (const [x, y, r] of [[111, 68, kind === "work" ? 28 : 22], [144, 96, kind === "sport" ? 28 : 18]]) {
      drawing += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd23f" stroke-dasharray="6 3" stroke-width="7"/><circle cx="${x}" cy="${y}" r="${r * .45}" fill="#56636c"/>`;
    }
  }
  return start + drawing + '</g></svg>';
}
