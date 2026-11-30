import { cleanAppearance, STICKERS, GLOWS, GLOW_EFFECTS, type Appearance } from "../engine/appearance";
import { styledDoodle, stickerArt } from "./cosmetics";
import { paintDoodleIn } from "./art";
import type { Invention, WorkshopSave } from "./garage";

export function customize(root: HTMLElement, data: WorkshopSave, save: (v: Invention, a: Appearance) => boolean, garage: () => void, buySticker: (id: string) => boolean, buyGlow: (color: string) => boolean, buyGlowEffect: (id: string) => boolean) {
  const v = data.inventions.find(v => v.id === data.selected) ?? data.inventions[0];
  if (!v) { root.innerHTML = '<div class="custom-empty"><h2>Fiecare mașină are stilul ei.</h2><p>Salvează întâi o invenție în garaj, apoi revino să o personalizezi.</p><button class="pill">Mergi în garaj</button></div>';root.querySelector("button")!.onclick=garage;return; }
  let appearance = cleanAppearance(v.appearance);
  root.innerHTML = '<section class="custom-screen"><div class="custom-preview"><div><span>STILUL INVENȚIEI TALE</span><h2></h2><p>Abțibilduri din aventuri. Lumină pentru următorul drum.</p></div><canvas width="1200" height="700" aria-label="Previzualizare personalizare"></canvas><p>Doar aspectul se schimbă. Fizica rămâne aceeași.</p></div><div class="custom-controls"><nav><button data-look="stickers">Abțibilduri</button><button data-look="lights">Lumini</button></nav><div class="custom-options"></div><div class="custom-save"><span role="status"></span><button class="go small">Salvează stilul</button></div></div></section>';
  root.querySelector("h2")!.textContent=v.name;
  const cv=root.querySelector("canvas")!;const ctx=cv.getContext("2d")!;
  const preview=()=>{ctx.clearRect(0,0,1200,700);const d=styledDoodle({...v,appearance});paintDoodleIn(ctx,d,80,80,1040,500,{glowTime:performance.now()/1000,glowAcceleration:.65});};
  const status=root.querySelector(".custom-save span")!;
  let tab="stickers";
  const render=()=>{
    root.querySelectorAll<HTMLButtonElement>("[data-look]").forEach(b=>{b.setAttribute("aria-pressed",String(b.dataset.look===tab));b.onclick=()=>{tab=b.dataset.look!;render();};});
    const options=root.querySelector<HTMLElement>(".custom-options")!;options.innerHTML='';
    const list=document.createElement("div");list.className="custom-choice-grid";options.append(list);
    const none=document.createElement("button");none.className="custom-choice";none.textContent=tab==="stickers"?"Fără abțibild":"Lumini oprite";none.setAttribute("aria-pressed",String(tab==="stickers"?!appearance.sticker:!appearance.glow));none.onclick=()=>{appearance={...appearance,[tab==="stickers"?"sticker":"glow"]:""};render();preview();status.textContent="Previzualizare · nesalvat";};list.append(none);
    if(tab==="stickers"){
      for(const s of STICKERS){const unlocked=data.ownedStickers?.includes(s.id) ?? false;const b=document.createElement("button");b.className="custom-choice";b.disabled=!unlocked && data.coins<s.price;b.setAttribute("aria-pressed",String(s.id===appearance.sticker));const icon=document.createElement("canvas");icon.width=100;icon.height=100;const c=icon.getContext("2d")!;c.translate(50,50);c.scale(85,85);stickerArt(c,s.id);b.append(icon);const label=document.createElement("b");label.textContent=s.name;b.append(label);const hint=document.createElement("small");hint.textContent=unlocked?(appearance.sticker===s.id?"Selectat":"Aplică"):`Cumpără · $ ${s.price}${data.coins<s.price ? " · Fonduri insuficiente" : ""}`;hint.className="custom-purchase-action";b.append(hint);b.onclick=()=>{if(!unlocked){if(!buySticker(s.id)){status.textContent="Achiziția nu a putut fi salvată.";return;}render();status.textContent="Cumpărat! Apasă Aplică pentru a-l folosi.";return;}appearance={...appearance,sticker:s.id};render();preview();status.textContent="Previzualizare · nesalvat";};list.append(b);}
      const sliders=document.createElement("div");sliders.className="custom-sliders";
      for(const [key,label,min,max,step] of [["x","Poziție orizontală",.1,.9,.01],["y","Poziție verticală",.1,.9,.01],["size","Mărime",.12,.5,.01],["angle","Rotație",-180,180,5]] as const){const l=document.createElement("label");l.textContent=label;const input=document.createElement("input");input.type="range";input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(appearance[key]);input.disabled=!appearance.sticker;input.oninput=()=>{appearance={...appearance,[key]:Number(input.value)};preview();status.textContent="Previzualizare · nesalvat";};l.append(input);sliders.append(l);}options.append(sliders);
    } else {
      for(const glow of GLOWS){const unlocked=data.ownedGlows?.includes(glow.color) ?? false;const b=document.createElement("button");b.className="custom-choice";b.disabled=!unlocked && data.coins<glow.price;b.innerHTML='<i></i><b></b><small></small>';b.querySelector<HTMLElement>("i")!.style.setProperty("--glow",glow.color);b.querySelector("b")!.textContent=glow.name;b.querySelector("small")!.className="custom-purchase-action";b.querySelector("small")!.textContent=unlocked?(appearance.glow===glow.color?"Selectat":"Aplică"):`Cumpără - $ ${glow.price}${data.coins<glow.price ? " - Fonduri insuficiente" : ""}`;b.setAttribute("aria-pressed",String(appearance.glow===glow.color));b.onclick=()=>{if(!unlocked){if(!buyGlow(glow.color)){status.textContent="Achiziția nu a putut fi salvată.";return;}render();status.textContent="Neon cumpărat! Apasă Aplică pentru a-l folosi.";return;}appearance={...appearance,glow:glow.color};render();preview();status.textContent="Previzualizare · nesalvat";};list.append(b);}
      const heading = document.createElement("h3"); heading.textContent = "Efecte neon"; options.append(heading);
      const effects = document.createElement("div"); effects.className = "custom-choice-grid"; options.append(effects);
      for (const effect of GLOW_EFFECTS) {
        const owned = !effect.price || !!data.ownedGlowEffects?.includes(effect.id);
        const button = document.createElement("button"); button.className = "custom-choice";
        button.disabled = !owned && data.coins < effect.price;
        button.setAttribute("aria-pressed", String((appearance.glowEffect ?? "steady") === effect.id));
        const title = document.createElement("b"); title.textContent = effect.name;
        const description = document.createElement("small"); description.textContent = effect.description;
        const action = document.createElement("small"); action.className = "custom-purchase-action";
        action.textContent = owned ? ((appearance.glowEffect ?? "steady") === effect.id ? "Selectat" : "Aplica") : `Cumpara - $ ${effect.price}${data.coins < effect.price ? " - Fonduri insuficiente" : ""}`;
        button.append(title, description, action);
        button.onclick = () => {
          if (!owned) {
            status.textContent = buyGlowEffect(effect.id) ? "Efect cumparat! Apasa Aplica pentru a-l folosi." : "Achizitia nu a putut fi salvata.";
            render(); return;
          }
          appearance = {...appearance, glowEffect: effect.id, glowSecondary: effect.id === "dual" && !appearance.glowSecondary ? (data.ownedGlows?.find(color => color !== appearance.glow) ?? "") : appearance.glowSecondary}; render(); preview();
          status.textContent = appearance.glow ? "Previzualizare - nesalvat" : "Alege si o culoare neon cumparata.";
        };
        effects.append(button);
      }
      if (appearance.glowEffect === "dual") {
        const label = document.createElement("label"); label.textContent = "A doua culoare (culori cumparate) ";
        const select = document.createElement("select");
        const same = document.createElement("option"); same.value = ""; same.textContent = "Aceeasi culoare"; select.append(same);
        for (const color of GLOWS.filter(g => data.ownedGlows?.includes(g.color))) {
          const option = document.createElement("option"); option.value = color.color; option.textContent = color.name; select.append(option);
        }
        select.value = appearance.glowSecondary ?? "";
        select.onchange = () => { appearance = {...appearance, glowSecondary: select.value}; preview(); status.textContent = "Previzualizare - nesalvat"; };
        label.append(select); options.append(label);
      }
      const note=document.createElement("p");note.className="custom-light-note";note.textContent="Strălucirea apare sub mașină și se vede mai bine pe traseele de seară. Neonul se cumpără cu monede, o singură dată pentru tot atelierul.";options.append(note);
    }
  };
  root.querySelector<HTMLButtonElement>(".custom-save button")!.onclick=()=>{status.textContent=save(v,appearance)?"Stil salvat pe această mașină.":"Nu am putut salva. Mai încearcă.";};render();preview();
  // Stop the preview loop when this customization panel is replaced.
  const animate = () => { if (!cv.isConnected) return; preview(); requestAnimationFrame(animate); };
  requestAnimationFrame(animate);
}
