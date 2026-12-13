/* DynamiteOrbit.ai — the band of the path « Une pièce » in the Bricoleur (core/maker_path.js) : four big numbered cards, left to right,
   each with its pictogram, its colour, its short name and whether it is done — what a game shows of its levels (the same as the path of the
   software, modules/sw_level_ui.js). Put by core/app.js at the head of a screen of the path, in the Bricoleur only. On the Simulation, it
   says « ça tient ? » in clear on the result just computed (the event `dw:fea-result` of modules/fea.js).
   What it follows : a stepper — an ordered list of links, aria-current="step" on the screen open. */

import { el, icon } from "../core/dom.js";
import { store } from "../core/store.js";
import { pathState, stepOfScreen, holdsPlain, lastHold } from "../core/maker_path.js";

let lastPart = null;      // the part of the path, kept while the page lives : « Nouvelle pièce » has no id in its address
const partOf = (key, args) => { const id = args && args[0]; return id && store.project && (store.project.parts || []).some((p) => p.id === id) ? id : null; };

/** The band for a screen, or null when the screen is not on the path. */
export function makerPathBand(key, args) {
  const step = stepOfScreen(key, args); if (!step || !store.project) return null;
  const id = partOf(key, args) || (lastPart && (store.project.parts || []).some((p) => p.id === lastPart) ? lastPart : null); if (id) lastPart = id;
  const S = pathState(store.project, id), part = id ? store.project.parts.find((p) => p.id === id) : null;
  const band = el("nav", { class: "mk-path", "aria-label": "Une pièce, en quatre étapes", "data-maker-path": step },
    el("ol", null, S.map((s) => { const here = s.key === step, body = [el("span", { class: "mk-n", "aria-hidden": "true" }, s.done ? "✓" : String(s.n)), icon(s.icon), el("span", { class: "mk-t" }, el("b", null, s.title), el("small", null, here ? s.says : s.why))];
      return el("li", { class: "mk-step" + (here ? " here" : "") + (s.done ? " done" : ""), style: `--dom:${s.color}` },
        s.hash ? el("a", { href: s.hash, "aria-current": here ? "step" : null, "data-tip": `${s.title} (${s.en}) — ${s.says}` }, body) : el("span", { class: "mk-off", "aria-disabled": "true", "data-tip": s.why }, body)); })),
    part ? el("span", { class: "mk-part" }, icon("part"), part.name || part.id) : null);
  if (key === "fea" && id) band.append(holdsLine(holdsPlain(lastHold(store.project, id))));      // what was kept, until a new result is computed
  return band;
}

/* « ça tient ? » in one line under the band, the detail in its tip ; a result just computed replaces it */
function holdsLine(H) {
  return el("p", { class: `mk-holds ${H.state}`, role: "status", "aria-live": "polite", "data-tip": [...H.lines, "Pas vérifié :", ...H.notChecked].join("\n") },
    el("b", null, `ça tient ? ${H.title}.`), " ", el("span", null, H.lines[0] || ""));
}
if (typeof window !== "undefined") window.addEventListener("dw:fea-result", (e) => {
  const d = e.detail || {}, old = document.querySelector(".mk-path .mk-holds"), band = document.querySelector(".mk-path"); if (!band) return;
  const line = holdsLine(holdsPlain({ result: d.result, verdict: d.verdict }, d.aim)); line.append(el("small", { class: "muted" }, " — « Garder » ce résultat le met dans « ça tient ? »."));
  if (old) old.replaceWith(line); else band.append(line);
});
