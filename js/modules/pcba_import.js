/* DynamiteOrbit.ai — PCBA › « Importer une carte » : a board made in another tool, read, shown before anything changes, then added to the
   project in ONE undoable step. Convention followed : the import dialogs of the ECAD tools (KiCad's « Import non-KiCad project », Altium's
   Import Wizard) — the files dropped or chosen, a summary of what was read, the warnings, then « Import » ; what is maison is the list of
   what is NOT read and what is APPROACHED, shown before the import (core/… : the platform says what it does not know).
   The reading itself is pure (pcba/board_import.js, pcba/ecad.js) ; this screen only drops, shows and commits. */

import { el, btn, icon, svg, modal, toast, badge } from "../core/dom.js";
import { go } from "../core/app.js";
import { store } from "../core/store.js";
import { pageVeil, underVeil } from "../core/busy.js";
import { IMPORT_FORMATS, importFiles, importIntoProject } from "../pcba/board_import.js";
import { ORIGINS } from "../core/uid.js";
import { resolveBoard } from "../pcba/model.js";
import { LIBRARY } from "../pcba/library.js";
import { erc } from "../pcba/erc.js";
import { checkBoard } from "../pcba/drc.js";
import { boardProse } from "../pcba/board_units.js";
import { kicadReturnPanel, applyReturn } from "./pcba_kicad.js";

/* the formats, as cards : one colour per state — read today, to come — a pictogram per kind of file */
const COMING = [
];
function formatCards() {
  const read = IMPORT_FORMATS.read.map((f) => el("div", { class: "imp-card on", style: { "--g": "var(--ok, #2e8b57)" } }, icon(f.kind === "odb" ? "layers" : f.kind === "gerber" ? "drill" : f.kind === "ipc2581" ? "export" : "pcb"), el("div", null, el("b", null, f.what), badge("lu", "ok"), el("small", null, `.${f.ext.join(", .")} — ${f.says}`))));
  const soon = COMING.map((f) => el("div", { class: "imp-card", style: { "--g": "var(--muted, #8a8a8a)" } }, icon(f.icon), el("div", null, el("b", null, f.what), badge("à venir", "neutral"), el("small", null, f.says))));
  return el("div", { class: "imp-formats" }, el("h3", null, "Ce que la plateforme lit"), ...read, ...soon);
}

/** A small drawing of the board read : outline, cut-outs, copper of the top (red) and of the bottom (blue). */
function preview(board) {
  const R = resolveBoard(board, LIBRARY), [x0, y0, x1, y1] = R.bbox, pad = 1, W = x1 - x0 + 2 * pad, H = y1 - y0 + 2 * pad, fy = (y) => y1 + pad - y;
  const pts = (P) => P.map((p) => `${p[0] - x0 + pad},${fy(p[1])}`).join(" "), g = svg("svg", { class: "imp-preview", viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": `Aperçu de la carte ${board.id}` });
  g.append(svg("polygon", { points: pts(R.outline), class: "imp-board" }));
  for (const c of R.cutouts || []) g.append(svg("polygon", { points: pts(c), class: "imp-cut" }));
  for (const h of R.holes) g.append(svg("circle", { cx: h.x - x0 + pad, cy: fy(h.y), r: h.d / 2, class: "imp-cut" }));
  for (const t of R.tracks) g.append(svg("polyline", { points: pts(t.pts), class: `imp-tr ${t.layer === "top" ? "top" : t.layer === "bottom" ? "bot" : "in"}`, "stroke-width": t.w }));
  for (const p of R.pads) g.append(p.shape === "rect" ? svg("rect", { x: p.x - p.w / 2 - x0 + pad, y: fy(p.y) - p.h / 2, width: p.w, height: p.h, class: `imp-pad ${p.layers.includes("top") ? "top" : "bot"}` })
    : svg("rect", { x: p.x - p.w / 2 - x0 + pad, y: fy(p.y) - p.h / 2, width: p.w, height: p.h, rx: Math.min(p.w, p.h) / 2, class: `imp-pad ${p.layers.includes("top") ? "top" : "bot"}` }));
  for (const v of R.vias) g.append(svg("circle", { cx: v.x - x0 + pad, cy: fy(v.y), r: v.d / 2, class: "imp-via" }));
  return g;
}
const list = (title, items, cls) => (items.length ? el("div", { class: `imp-notes ${cls}` }, el("h4", null, title), el("ul", null, items.map((t) => el("li", null, boardProse(t))))) : null);

/** What was read, before it enters the project. */
function summary(r) {
  const s = r.stats, b = r.board, e = erc(b, LIBRARY), d = checkBoard(b, LIBRARY), n = (x) => String(x);
  const tiles = [["chip", n(s.parts), "composants"], ["library", n(s.footprints), "empreintes"], ["link", n(s.nets), "nets"], ["pcb", n(s.tracks), "pistes"], ["drill", n(s.vias), "vias"], ["layers", `${s.layers}`, "couches"], ["ruler", `${s.size[0]} × ${s.size[1]}`, "mm"]];
  return el("div", { class: "imp-sum" },
    el("div", { class: "imp-top" }, preview(b), el("div", { class: "imp-tiles" }, tiles.map(([ic, v, l]) => el("div", { class: "imp-tile" }, icon(ic), el("b", null, v), el("small", null, l))),
      el("p", { class: "small" }, `Lu de ${r.used.join(", ")} (${b.imported.tool}${b.imported.version ? `, format ${b.imported.version}` : ""}).`),
      el("p", { class: "small" }, `Vérifications de la plateforme sur la carte lue : ERC ${e.summary.error} erreur(s), ${e.summary.warn} avertissement(s) ; DRC ${d.summary.error} erreur(s), ${d.summary.warn} avertissement(s) — le guide les montre une fois la carte importée.`))),
    el("p", { class: "imp-lock small", style: { "--g": ORIGINS.externe.color } }, icon("lock"), `Tout ce qui est lu porte l'origine « ${b.parts[0] ? b.parts[0].origin : `externe:${b.imported.tool}`} » : verrouillé d'office — Placer, Router et la régénération des blocs n'y touchent pas ; déverrouillez ce qui doit bouger. Les empreintes vont dans la bibliothèque du projet.`),
    list("Ce qui n'est pas lu", r.notes.unread, "unread"), list("Ce qui est approché", r.notes.approx, "approx"),
    r.left.length ? list("Fichiers laissés de côté", r.left.map((x) => `${x.name} — ${x.why}`), "left") : null,
    s.problems.length ? list("À corriger dans la carte lue", s.problems, "unread") : null);
}

/** The dialog. o : { files } to start with files already dropped. */
export function openBoardImport(o = {}) {
  const area = el("div", { class: "imp-body" }), input = el("input", { type: "file", multiple: true, hidden: true, accept: ".kicad_pcb,.kicad_sch,.kicad_pro,.zip,.tgz,.tar,.gz,.gbr,.ger,.gtl,.gbl,.gko,.gm1,.gts,.gbs,.gto,.gbo,.gtp,.gbp,.g1,.g2,.g3,.g4,.drl,.xln,.txt,.ipc,.356,.d356,.csv,.xml,.cvg,.PrjPcb,.PcbDoc,.brd", "data-board-import-file": "" });
  let result = null, ret = null;
  const ok = btn("Importer la carte", () => commit(), { primary: true, icon: "check", tip: "Ajoute la carte lue au projet, en une étape annulable (Ctrl + Z)" }); ok.disabled = true;
  const back = btn("Reprendre le retour de KiCad", () => { applyReturn(ret, result); m.close(); }, { primary: true, icon: "history", tip: "Reprend, en une étape annulable (Ctrl + Z), ce que KiCad a changé depuis l'export — verrouillé — et garde ce qu'Orbit a changé" }); back.hidden = true;
  const drop = el("label", { class: "imp-drop", tabindex: "0", "data-board-import-drop": "" }, icon("upload"), el("b", null, "Déposez les fichiers de la carte ici"), el("small", null, "ou cliquez pour les choisir — un projet KiCad (le .kicad_pcb avec ses .kicad_sch et son .kicad_pro, ou le dossier en .zip), un modèle ODB++ (.tgz, .tar, .zip), un fichier IPC-2581 (.xml : celui d'Altium, avec son .PrjPcb si vous voulez), ou un dossier de fabrication (les Gerber, le perçage, l'IPC-D-356, le placement et la nomenclature — ou leur .zip)"), input);
  const read = async (fileList) => {
    const files = await Promise.all([...fileList].map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
    area.replaceChildren();
    try {
      result = await underVeil(pageVeil(), "Lecture de la carte…", () => importFiles(files), { kernel: false, cancelled: "Lecture annulée : rien n'a été ajouté au projet." });
      if (!result) return;
      ret = result.base ? kicadReturnPanel(result) : null;
      if (ret) area.append(ret.el);
      area.append(summary(result)); ok.disabled = false; back.hidden = !ret;
      ok.querySelector("span").textContent = ret ? "Importer comme une nouvelle carte" : "Importer la carte"; ok.classList.toggle("btn-primary", !ret);
    } catch (e) { result = null; ret = null; back.hidden = true; ok.disabled = true; area.append(el("p", { class: "imp-error", role: "alert" }, icon("warning"), e.message)); }
  };
  input.addEventListener("change", () => { if (input.files.length) read(input.files); input.value = ""; });
  drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", () => drop.classList.remove("over"));
  drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("over"); if (e.dataTransfer.files.length) read(e.dataTransfer.files); });
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
  const m = modal("Importer une carte", [formatCards(), drop, area, el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), ok, back)], { wide: true });
  function commit() {
    if (!result) return;
    const id = store.uniqueId(result.board.id || "IMPORT"); let done = null;
    store.commit(`Carte importée de ${result.board.imported.tool} : ${id}`, (p) => { done = importIntoProject(p, result.board, { id }); }, { board: id });
    m.close();
    toast(`Carte ${id} importée${done.added.length ? ` ; ${done.added.length} empreinte(s) dans la bibliothèque du projet` : ""} : le guide dit ce qui reste à vérifier. (Ctrl + Z pour revenir.)`, "success", 7000);
    go(`#/pcba/${encodeURIComponent(id)}/layout`);      // a board read is a board laid out : it opens on its copper, not on its (empty) functions
  }
  if (o.files) read(o.files);
  return m;
}
/** The button that opens it (PCBA : the empty state, the head of the screen). */
export function importButton(small) { const b = btn(small ? "" : "Importer une carte…", () => openBoardImport(), { small, icon: "upload", tip: "Importer une carte faite ailleurs : un projet KiCad (.kicad_pcb, .kicad_sch, .kicad_pro, ou le dossier en .zip) , un modèle ODB++ (.tgz, .tar, .zip), un fichier IPC-2581 (.xml, Altium compris) ou un dossier de fabrication Gerber (les fichiers ou leur .zip)" }); b.dataset.boardImport = ""; return b; }
