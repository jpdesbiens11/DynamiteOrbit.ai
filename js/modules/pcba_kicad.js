/* DynamiteOrbit.ai — PCBA: the round trip with KiCad, on the screen. « KiCad » at the head of a board writes its KiCad project (.zip :
   the board, the project, the footprints, and the base of the round trip — pcba/kicad_write.js) ; the folder brought back through
   « Importer une carte… » is read THREE WAYS against that base and the board of today (pcba/kicad_merge.js) : what KiCad changed is shown,
   then taken and locked in one step that Ctrl + Z undoes ; each conflict is chosen, Orbit's version by default. */

import { el, btn, icon, download, onOff, toast } from "../core/dom.js";
import { store } from "../core/store.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { zip } from "../core/zip.js";
import { ensureUids, missingUids, WAYS } from "../core/uid.js";
import { LIBRARY } from "../pcba/library.js";
import { kicadProject } from "../pcba/kicad_write.js";
import { kicadMergePlan, stateWords, rowLabel } from "../pcba/kicad_merge.js";
import { takeKicadReturn, beforeNeeded, pointBeforeReturn, returnPoint } from "../pcba/kicad_return.js";

/** « KiCad » : the board written as a KiCad project, in a .zip. */
export function kicadExportButton(id) {
  const b = btn("KiCad", () => exportKicad(id), { small: true, icon: "export", tip: "Exporter vers KiCad (.zip) : le .kicad_pcb, le .kicad_pro, les empreintes (Orbit.pretty) et la base de l'aller-retour (.orbit.json) — retouchez la carte dans KiCad, puis rapportez tout le dossier par « Importer une carte… » : la reprise se fait en trois voies" });
  b.dataset.kicadExport = ""; return b;
}
async function exportKicad(id) {
  if (missingUids(store.project)) store.commit("Identifiants stables posés (aller-retour avec KiCad)", (p) => { ensureUids(p); });      // KiCad carries them as its uuids : a return finds each element again
  const board = (store.project.boards || []).find((x) => x.id === id); if (!board) return;
  const out = await underVeil(pageVeil(), "Écriture du projet KiCad…", () => kicadProject(board, LIBRARY), { kernel: false });
  if (!out) return;
  download(`${id}-kicad.zip`, zip(out.files.map((f) => ({ name: `${id}-kicad/${f.name}`, bytes: f.text }))), "application/zip");
  toast(`Projet KiCad de ${id} écrit. Gardez ${id}.orbit.json dans le dossier : c'est la base du retour. Le schéma n'est pas écrit (la carte porte ses nets) : KiCad ouvre la carte seule.`, "success", 9000);
}

const KIND = { parts: ["chip", "Composants"], tracks: ["pcb", "Pistes (segments)"], vias: ["drill", "Vias"], planes: ["layers", "Plans"] };

/** The return from KiCad, before it enters : what KiCad changed, what Orbit changed meanwhile, the conflicts to choose. → { el, plan, choices, board } | null */
export function kicadReturnPanel(result) {
  const base = result.base, mine = base && (store.project.boards || []).find((b) => b.id === base.board);
  if (!mine) return null;
  const plan = kicadMergePlan(mine, result.board, base.base), choices = {};
  const tiles = [["download", plan.counts.taken, "changement(s) de KiCad, à reprendre"], ["edit", plan.counts.kept, "changement(s) d'Orbit depuis, gardé(s)"], ["warning", plan.counts.conflicts, "conflit(s), à choisir"]];
  const rows = [], choose = (r) => { const w = el("span", { class: "imp-choose", "data-kicad-choice": "" }), draw = () => w.replaceChildren(" Version de KiCad ", onOff(choices[r.uid] === "theirs", (v) => { choices[r.uid] = v ? "theirs" : "mine"; draw(); }, "La version de KiCad", choices[r.uid] === "theirs" ? "La version de KiCad sera prise — cliquer pour garder celle d'Orbit" : "La version d'Orbit est gardée — cliquer pour prendre celle de KiCad")); draw(); return w; };
  for (const [kind, [ic, title]] of Object.entries(KIND)) {
    const R = plan[kind].rows.filter((r) => r.state !== "same"); if (!R.length) continue;
    rows.push(el("h4", null, icon(ic), ` ${title}`), el("ul", { class: "imp-merge-rows" }, R.map((r) => el("li", { "data-state": r.state },
      el("b", null, rowLabel(kind, r)), ` — ${stateWords(r.state)}`,
      WAYS[r.state].take === "ask" ? choose(r) : null))));
  }
  const box = el("div", { class: "imp-merge", "data-kicad-return": "" },
    el("h3", null, icon("history"), ` Retour de KiCad : ${mine.id}, lu en trois voies`),
    el("p", { class: "small" }, `La base est la carte telle qu'elle est partie vers KiCad${base.at ? ` le ${base.at.slice(0, 10)}` : ""}. Ce que KiCad a changé est repris, marqué « externe:KiCad » et verrouillé — Placer, Router et la régénération des blocs n'y touchent plus ; ce qu'Orbit a changé depuis est gardé ; un conflit garde la version d'Orbit, sauf si vous choisissez celle de KiCad.`),
    el("div", { class: "imp-tiles" }, tiles.map(([ic, v, l]) => el("div", { class: "imp-tile" }, icon(ic), el("b", null, String(v)), el("small", null, l)))),
    ...rows, plan.notes.length ? el("ul", { class: "imp-notes unread" }, plan.notes.map((t) => el("li", null, t))) : null);
  return { el: box, plan, choices, board: mine };
}
/** Apply the return : a point « Avant le retour de KiCad » when the product has changed since the last point, then ONE step of the store (the
    board merged three ways, Orbit's memory entry — Ctrl + Z takes both back), then the point « Retour de KiCad » with its note. */
export function applyReturn(ret, result) {
  const id = ret.board.id, file = (result.used || []).find((n) => /\.kicad_pcb$/i.test(n)) || "";
  if (beforeNeeded(store.project)) store.writeHistory("Point avant le retour de KiCad", (x) => pointBeforeReturn(x, id));
  let done = null;
  store.commit(`Retour de KiCad : ${id} (trois voies)`, (p) => { done = takeKicadReturn(p, result, ret.choices, { file }); }, { board: id });
  let pt = null; store.writeHistory("Point : retour de KiCad", (x) => { pt = returnPoint(x, done.summary, { by: (x.team && x.team.owner) || "" }); });
  const o = done.out;
  toast(`Retour de KiCad repris : ${o.moved} composant(s) déplacé(s), ${o.added} ajouté(s), ${o.removed} retiré(s), ${o.tracks} segment(s), ${o.vias} via(s), ${o.planes} plan(s) — verrouillés.${pt && !pt.same ? ` Point ${pt.point.id} « Retour de KiCad » posé dans l'Historique.` : ""} (Ctrl + Z pour revenir.)`, "success", 9000);
}
