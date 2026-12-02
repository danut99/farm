import { FARM_CONTRACTS, FARM_EQUIPMENT, farmOwned, farmReady, farmUnlocked } from "../engine/farm-contracts";
import { CROPS, farmCycle, type CropId } from "../engine/farm-cycle";
import { HAY_JOBS, hayReady, type HayJob } from "../engine/hay";
import type { WorkshopSave } from "./garage";
import type { FarmCycleJob, ShuttleTractor } from "./farm-cycle-play";
import { farmVista } from "./farm-vista";
import { HEADERS, headerPreviewArt } from "./combine-art";
let lastFarmMission = 0;
let lastFarmPlot: "small" | "large" = "small";

/** One card per journey. Each saved stage resumes inside the same mission. */
export function farmMissionBoard(
  root: HTMLElement,
  data: WorkshopSave,
  start: (index: number, crop?: CropId, practice?: boolean, tractor?: "t18" | "t40", size?: "t18" | "t40") => void,
  buy?: (id: string) => boolean,
  startCycle?: (
    job: FarmCycleJob,
    practice?: boolean,
    crop?: CropId,
    tractor?: ShuttleTractor,
    trailer?: ShuttleTractor,
  ) => void,
  startHay?: (job: HayJob, practice?: boolean) => void,
  haulHay?: (practice?: boolean) => void,
) {
  let mission = Math.min(2, lastFarmMission),
    plot = lastFarmPlot,
    crop: CropId = "wheat",
    shop = false,
    storage = false;
  let tractor: "t18" | "t40" = farmOwned(data, "t18") ? "t18" : "t40";
  let shuttleTractor: ShuttleTractor = farmOwned(data, "t40") ? "t40" : "t18",
    shuttleTrailer: ShuttleTractor = "t18";
  let size: "t18" | "t40" = "t18";
  root.querySelector(".chapter-intro")?.remove();
  root.querySelector(".farm-cycle-summary")?.remove();
  root.querySelector(".hay-orders")?.remove();
  const render = () => {
    const cycle = farmCycle(data),
      stage = cycle[plot],
      hay = data.hay?.stage ?? "grass";
    root.querySelector(".jobs-heading span")!.textContent = "COOPERATIVA MAREI";
    root.querySelector(".jobs-heading h2")!.textContent = "Lucr\u0103rile fermei";
    root.querySelector(".jobs-heading > b")!.textContent = `${data.coins} monede`;
    let shopButton = root.querySelector<HTMLButtonElement>(".farm-shop-open");
    if (!shopButton) {
      shopButton = document.createElement("button");
      shopButton.type = "button";
      shopButton.className = "farm-shop-open";
      root.querySelector(".jobs-heading")!.append(shopButton);
    }
    shopButton.textContent = "🌱 Magazin agricol";
    shopButton.onclick = () => {
      shop = true;
      storage = false;
      render();
    };
    root.querySelector(".farm-shop")?.remove();
    let storageButton = root.querySelector<HTMLButtonElement>(".farm-storage-open");
    if (!storageButton) {
      storageButton = document.createElement("button");
      storageButton.type = "button";
      storageButton.className = "farm-storage-open";
      root.querySelector(".jobs-heading")!.append(storageButton);
    }
    storageButton.textContent = "\u25a3 Depozit";
    storageButton.onclick = () => {
      storage = true;
      shop = false;
      render();
    };
    root.querySelector(".farm-storage")?.remove();
    if (storage) {
      const panel = document.createElement("div");
      panel.className = "farm-shop farm-storage";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", "Depozitul de recolte");
      panel.innerHTML =
        '<div class="farm-shop-panel farm-storage-panel"><header><div><small>FERMA MAREI</small><h3>Depozitul de recolte</h3><p>Recoltele aduse de pe parcel\u0103 sunt p\u0103strate aici.</p></div><button type="button" class="farm-shop-close" aria-label="\u00cenchide">\u2715</button></header><div class="farm-storage-grid"></div><p class="farm-storage-legacy"></p><div class="farm-storage-total"></div></div>';
      root.append(panel);
      panel.querySelector<HTMLButtonElement>(".farm-shop-close")!.onclick = () => {
        storage = false;
        render();
      };
      const grid = panel.querySelector(".farm-storage-grid")!;
      for (const item of CROPS) {
        const count = cycle.stock[item.id];
        const card = document.createElement("article");
        card.className = "farm-storage-card";
        card.style.setProperty("--crop-color", item.color);
        card.innerHTML = `<div class="farm-storage-silo" aria-hidden="true"><div style="height:${count ? Math.max(12, Math.min(100, (count / 24) * 100)) : 0}%"></div></div><div><b>${item.name}</b><strong>${count} ${count === 1 ? "sac" : "saci"}</strong><small>${count ? "\u00cen depozit" : "Nicio recolt\u0103"}</small></div>`;
        grid.append(card);
      }
      const bales = data.hay?.storedBales ?? 0;
      const baleCard = document.createElement("article");
      baleCard.className = "farm-storage-card farm-storage-bales";
      baleCard.innerHTML = `<div class="farm-storage-bale" aria-hidden="true"><span></span></div><div><b>Balo\u021bi de f\u00e2n</b><strong>${bales} ${bales === 1 ? "balot" : "balo\u021bi"}</strong><small>${bales ? "La hambar" : "Niciun balot"}</small></div>`;
      grid.append(baleCard);
      const unknown = cycle.grain - Object.values(cycle.stock).reduce((a, b) => a + b, 0);
      panel.querySelector(".farm-storage-legacy")!.textContent = unknown
        ? `${unknown} saci din recolte mai vechi \u00b7 tipul culturii nu a fost salvat.`
        : "";
      panel.querySelector(".farm-storage-total")!.textContent =
        `Total: ${cycle.grain} ${cycle.grain === 1 ? "sac" : "saci"} \u00b7 ${bales} ${bales === 1 ? "balot" : "balo\u021bi"}`;
    }
    if (shop) {
      const panel = document.createElement("div");
      panel.className = "farm-shop";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Magazin agricol");
      panel.innerHTML =
        '<div class="farm-shop-panel"><header><div><small>COOPERATIVA MAREI</small><h3>Magazin agricol</h3><p>Cumpără semințe pentru parcela ta.</p></div><button class="farm-shop-close" type="button" aria-label="Închide">✕</button></header><div class="farm-shop-stock"></div></div>';
      root.append(panel);
      panel.querySelector<HTMLButtonElement>(".farm-shop-close")!.onclick = () => {
        shop = false;
        render();
      };
      for (const item of CROPS) {
        const card = document.createElement("article");
        card.className = "farm-seed-card";
        card.innerHTML = `<span class="farm-seed-art" style="--seed-color:${item.color}">${item.id === "wheat" ? "🌾" : item.id === "corn" ? "🌽" : "🌻"}</span><div><b>${item.name}</b><small>${cycle.seeds[item.id]} saci · Gata de recoltat după semănat</small></div><button type="button">${item.price} monede · Cumpără</button>`;
        const b = card.querySelector<HTMLButtonElement>("button")!;
        b.disabled = !buy || data.coins < item.price;
        b.onclick = () => {
          if (buy?.(`seed:${item.id}`)) render();
        };
        panel.querySelector(".farm-shop-stock")!.append(card);
      }
    }
    const list = root.querySelector(".jobs-list")!;
    list.replaceChildren();
    const names = ["De la brazdă la sămânță", "Recolta la hambar", "Fân pentru fermă"],
      subtitles = ["Arat · discuit · semănat", "Combină · remorcă · hambar", "Cosit · greblat · balotat · transport"];
    names.forEach((name, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "job-ticket";
      b.setAttribute("aria-current", String(i === mission));
      b.innerHTML = `<span class="job-client-initial">0${i + 1}</span><span class="job-ticket-text"><b>${name}</b><small>${subtitles[i]}</small></span>`;
      b.onclick = () => {
        mission = i;
        lastFarmMission = i;
        render();
      };
      list.append(b);
    });
    const detail = root.querySelector<HTMLElement>(".job-detail")!;
    detail.className = "job-detail job-game farm-job-detail";
    const label = mission === 0 ? "PREGĂTIM PĂMÂNTUL" : mission === 1 ? "ADUNĂM RECOLTA" : "LUCRĂM PAJIȘTEA";
    detail.innerHTML = `<header class="job-game-head"><div class="job-mission-number">0${mission + 1}</div><div><span class="job-from">${label}</span><h3>${names[mission]}</h3></div></header><div class="job-preview farm-contract-preview"><svg viewBox="0 0 1000 430" preserveAspectRatio="xMidYMid slice" aria-label="Ferma și câmpul">${farmVista(plot)}</svg></div><div class="farm-contract-scroll"><div class="farm-flow-steps"></div><p class="farm-flow-description"></p><div class="farm-flow-options"></div><p class="farm-flow-message" role="status"></p></div><div class="farm-contract-launch"><button class="job-accept" type="button"></button></div>`;
    const steps = detail.querySelector(".farm-flow-steps")!,
      description = detail.querySelector(".farm-flow-description")!,
      options = detail.querySelector(".farm-flow-options")!,
      message = detail.querySelector(".farm-flow-message")!,
      launch = detail.querySelector<HTMLButtonElement>(".job-accept")!;
    const addSteps = (labels: string[], current: number) =>
      labels.forEach((text, i) => {
        const s = document.createElement("span");
        s.textContent = `${i < current ? "✓" : i + 1} ${text}`;
        s.dataset.state = i < current ? "done" : i === current ? "current" : "later";
        steps.append(s);
      });
    if (mission < 2) {
      const select = document.createElement("select");
      select.setAttribute("aria-label", "Alege parcela");
      select.innerHTML =
        '<option value="small">Livada · parcelă mică</option><option value="large">Câmpul mare</option>';
      select.value = plot;
      select.onchange = () => {
        plot = select.value as "small" | "large";
        lastFarmPlot = plot;
        render();
      };
      options.append(select);
    }
    if (mission === 0) {
      const index = (plot === "small" ? 0 : 3) + (stage === "ploughed" ? 1 : stage === "cultivated" ? 2 : 0),
        contract = FARM_CONTRACTS[index];
      {
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Alege tractorul");
        for (const [id, label] of [
          ["t18", "Tractorul mic T18"],
          ["t40", "Tractorul mare cu frontal"],
        ] as const) {
          if (!farmOwned(data, id)) continue;
          const option = document.createElement("option");
          option.value = id;
          option.textContent = label;
          select.append(option);
        }
        select.value = tractor;
        select.onchange = () => {
          tractor = select.value as "t18" | "t40";
          render();
        };
        options.append(select);
      }
      {
        if (tractor !== "t40") size = "t18";
        const select = document.createElement("select");
        select.setAttribute("aria-label", "Alege utilajul");
        for (const id of ["t18", "t40"] as const) {
          if (id === "t40" && tractor !== "t40") continue;
          const option = document.createElement("option");
          option.value = id;
          option.textContent = FARM_EQUIPMENT.find(
            (item) => item.id === (id === "t40" ? `wide-${contract.tool}` : contract.tool),
          )!.name;
          select.append(option);
        }
        select.value = size;
        select.onchange = () => {
          size = select.value as "t18" | "t40";
          render();
        };
        options.append(select);
      }
      const current =
        stage === "growing" || stage === "ready" ? 3 : stage === "cultivated" ? 2 : stage === "ploughed" ? 1 : 0;
      addSteps(["Ară", "Discuiește", "Seamănă"], current);
      description.textContent =
        current === 3
          ? "Parcela este semănată. Continuă cu recoltarea."
          : `Etapa ${current + 1}: ${contract.title}. Cuplează utilajul și lucrează toate fâșiile; progresul se salvează după fiecare etapă.`;
      if (current < 3) {
        for (const id of [tractor, size === "t40" ? `wide-${contract.tool}` : contract.tool]) {
          const item = FARM_EQUIPMENT.find((v) => v.id === id)!;
          if (farmOwned(data, id)) continue;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "pill small";
          b.textContent = `Cumpără ${item.name} · ${item.price}`;
          b.disabled = !buy || data.coins < item.price;
          b.onclick = () => {
            if (buy?.(id)) render();
          };
          options.append(b);
        }
        if (index % 3 === 2) {
          const select = document.createElement("select");
          select.setAttribute("aria-label", "Alege semințele");
          const needed = plot === "small" ? 1 : 2;
          for (const item of CROPS) {
            const option = document.createElement("option");
            option.value = item.id;
            option.disabled = cycle.seeds[item.id] < needed;
            option.textContent = `${item.name} · ${cycle.seeds[item.id]} saci`;
            select.append(option);
          }
          if (cycle.seeds[crop] < needed) crop = CROPS.find((c) => cycle.seeds[c.id] >= needed)?.id ?? crop;
          select.value = crop;
          select.onchange = () => {
            crop = select.value as CropId;
            render();
          };
          options.append(select);
          if (cycle.seeds[crop] < needed)
            message.textContent = `Ai nevoie de ${needed} ${needed === 1 ? "sac" : "saci"}. Cumpără semințe din magazin.`;
        }
        launch.disabled =
          !farmReady(data, index, tractor, size) || (index % 3 === 2 && cycle.seeds[crop] < (plot === "small" ? 1 : 2));
        launch.textContent = !farmReady(data, index, tractor, size)
          ? "Pregătește echipamentele"
          : "Continuă: " + ["arat", "discuit", "semănat"][current];
        launch.onclick = () => start(index, crop, false, tractor, size);
        if (plot === "large" && !farmUnlocked(data, index))
          message.textContent = "Câmpul mare se deblochează după prima recoltă livrată.";
      } else {
        launch.textContent = "Vezi recoltarea →";
        launch.onclick = () => {
          mission = 1;
          lastFarmMission = 1;
          render();
        };
      }
    } else if (mission === 1) {
      const harvested = data.harvestedPlots?.includes(plot) ?? false,
        ready = stage === "ready",
        delivered = stage === "empty" && !!data.harvestCompleted?.includes(plot);
      addSteps(["Seceră", "Du la hambar"], harvested ? 1 : delivered ? 2 : 0);
      description.textContent = harvested
        ? "Cultura a fost secerată. Ia tractorul cu remorca, încarcă de la combină și descarcă la hambar."
        : ready
          ? "Recolta este coaptă. Montează hederul potrivit și seceră parcela cu combina."
          : delivered
            ? "Recolta a ajuns la hambar. Parcela este liberă: poți începe un nou ciclu de lucrări."
            : "Pregătește și seamănă parcela; recoltarea începe când cultura este coaptă.";
      if (ready) {
        const cropInfo = CROPS.find((item) => item.id === cycle.crops[plot])!;
        const header = HEADERS.find((item) => item.id === cycle.crops[plot])!;
        const card = document.createElement("div");
        card.className = "farm-harvest-info";
        card.innerHTML = `<div class="farm-harvest-illustration"><svg viewBox="0 0 112 54" role="img" aria-label="${header.name}">${headerPreviewArt(header.id)}</svg></div><div><small>CULTURA PARCELEI</small><b>${cropInfo.name}</b><span>${header.name} \u00b7 ${header.description}</span></div>`;
        options.append(card);
      }
      if (delivered) {
        launch.disabled = false;
        launch.textContent = "\u00cencepe un nou ciclu \u2192";
        launch.onclick = () => {
          mission = 0;
          lastFarmMission = 0;
          render();
        };
      } else {
        if (harvested || import.meta.env.DEV) {
          const tractorSelect = document.createElement("select");
          tractorSelect.setAttribute("aria-label", "Alege tractorul pentru transport");
          for (const [id, label] of [
            ["t18", "Tractorul mic T18"],
            ["t40", "Tractorul mare cu frontal"],
          ] as const) {
            if (!farmOwned(data, id) && !import.meta.env.DEV) continue;
            const option = document.createElement("option");
            option.value = id;
            option.textContent = label;
            tractorSelect.append(option);
          }
          tractorSelect.value = shuttleTractor;
          tractorSelect.onchange = () => {
            shuttleTractor = tractorSelect.value as ShuttleTractor;
            render();
          };
          options.append(tractorSelect);
          const trailerSelect = document.createElement("select");
          trailerSelect.setAttribute("aria-label", "Alege remorca");
          trailerSelect.innerHTML =
            '<option value="t18">Remorcă mică · 3 saci</option><option value="t40">Remorcă mare · 6 saci</option>';
          trailerSelect.value = shuttleTrailer;
          trailerSelect.onchange = () => {
            shuttleTrailer = trailerSelect.value as ShuttleTractor;
            render();
          };
          options.append(trailerSelect);
        }
        launch.disabled = !ready || !startCycle;
        launch.textContent = harvested ? "Tractor \u0219i remorc\u0103 \u2192" : "Secer\u0103 cu combina \u2192";
        launch.onclick = () =>
          startCycle?.(
            harvested ? (plot === "small" ? "shuttle-small" : "shuttle-large") : plot,
            false,
            undefined,
            shuttleTractor,
            shuttleTrailer,
          );
      }
    } else {
      const current =
        hay === "grass" ? 0 : hay === "cut" ? 1 : hay === "raked" ? 2 : (data.hay?.bales ?? 0) > 0 ? 3 : 4;
      addSteps(["Cosește", "Greblează", "Balotează", "Du la hambar"], current);
      const job = HAY_JOBS[Math.min(current, 2)];
      description.textContent =
        current === 3
          ? `${data.hay?.bales} baloți așteaptă pe pajiște. Ia remorca, încarcă-i și du-i la hambar.`
          : current === 4
            ? "Baloții au ajuns la hambar. Poți începe din nou o lucrare completă."
            : `${job.description} Cumpără utilajele de fân din banii obținuți la moară.`;
      for (const id of ["mower", "rake", "baler"]) {
        const item = FARM_EQUIPMENT.find((v) => v.id === id)!;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pill";
        b.textContent = farmOwned(data, id)
          ? `${item.name} \u00b7 de\u021binut`
          : `Cump\u0103r\u0103 ${item.name} \u00b7 ${item.price} monede`;
        b.disabled = farmOwned(data, id) || !buy || data.coins < item.price;
        b.onclick = () => {
          if (buy?.(id)) render();
        };
        options.append(b);
      }
      const nextJob = current === 4 ? "mower" : job.id;
      launch.disabled = current === 3 ? !haulHay : !startHay || !hayReady(data, nextJob);
      launch.textContent =
        current === 3
          ? "Transportă baloții →"
          : current === 4
            ? "Începe din nou →"
            : `Continuă: ${["cosit", "greblat", "balotat"][current]}`;
      launch.onclick = () => (current === 3 ? haulHay?.() : startHay?.(nextJob));
    }
    const flowNote = document.createElement("p");
    flowNote.className = "farm-cycle-note";
    flowNote.textContent =
      mission === 2
        ? "Dup\u0103 transport, balo\u021bii ajung la hambar, iar paji\u0219tea poate fi lucrat\u0103 din nou."
        : "Dup\u0103 ce duci recolta la hambar, parcela se elibereaz\u0103 \u0219i po\u021bi lucra din nou. Semin\u021bele se consum\u0103 la sem\u0103nat.";
    detail.querySelector(".farm-contract-scroll")!.append(flowNote);

    if (import.meta.env.DEV) {
      const shortcuts = document.createElement("div");
      shortcuts.className = "farm-flow-options";
      const add = (label: string, action: () => void) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "pill small";
        b.textContent = label;
        b.onclick = action;
        shortcuts.append(b);
      };
      if (mission === 0)
        for (let step = 0; step < 3; step++)
          add(["Arat", "Discuit", "Semănat"][step], () =>
            start(
              (plot === "small" ? 0 : 3) + step,
              crop,
              true,
              plot === "small" ? tractor : undefined,
              plot === "small" ? size : undefined,
            ),
          );
      if (mission === 1 && startCycle) {
        add("Secerat", () => startCycle(plot, true));
        add("Transport recoltă", () =>
          startCycle(
            plot === "small" ? "shuttle-small" : "shuttle-large",
            true,
            undefined,
            shuttleTractor,
            shuttleTrailer,
          ),
        );
      }
      if (mission === 2) {
        if (startHay) for (const job of HAY_JOBS) add(job.title, () => startHay(job.id, true));
        if (haulHay) add("Transport baloți", () => haulHay(true));
      }
      detail.querySelector(".farm-contract-scroll")!.append(shortcuts);
    }
  };
  render();
}
