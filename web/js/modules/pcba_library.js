/* DynamiteOrbit.ai — PCBA screen: the LIBRARY of the project, a classic view of the PCBA (the library manager of an ECAD tool) — JP, 5 décembre 2026 :
   « permettre la bonification de la dB de compos et fonctions PCBA avec ce qui arrive d'un projet ». Left : what the project library holds — its
   components, land patterns and blocks — and the components this board carries on its own, each one made a project component in a click. Centre :
   the land pattern of the entry chosen, drawn to scale (pads, holes, courtyard, body, pin 1). Right : its card — what it is, how it is bought, where
   it is used, where it comes from — and « Poser sur la carte ». The land patterns are made in pcba_footprint_ui.js. Pure part : pcba/project_library.js. */

import { el, icon, btn, badge, toast, svg, download, modal, confirmBox, fmt, table } from "../core/dom.js";
import { store } from "../core/store.js";
import { LIBRARY, PREFIX } from "../pcba/library.js";
import { nextRef } from "../pcba/model.js";
import { libraryOf, footprintFor, projectComponents, libraryUses, promoteComponent, dropEntry, mergeLibrary, footprintProblems, sourceWords, libraryCounts, putBlock, projectFootprints, projectLibrary } from "../pcba/project_library.js";
import { blockSpecProblems } from "../pcba/data_blocks.js";
import { blockSheet } from "../pcba/block_sheet.js";
import { addBlock } from "../pcba/synth.js";
import { svgView } from "./svg_view.js";
import { ui$ } from "./pcba_steps.js";
import { boardDims } from "../pcba/board_units.js";

const { txt, sel, section, scroll, hint } = ui$;
const KIND_COLOR = { resistor: "#b45309", capacitor: "#2563eb", inductor: "#7c3aed", diode: "#dc2626", led: "#dc2626", transistor: "#0891b2", mosfet: "#0891b2", ic: "#16a34a", mcu: "#16a34a", sensor: "#0d9488", connector: "#475569", terminal: "#475569", fuse: "#ca8a04", crystal: "#ca8a04" };
const KIND_FR = { resistor: "Résistance", capacitor: "Condensateur", inductor: "Inductance", diode: "Diode", led: "DEL", transistor: "Transistor", mosfet: "MOSFET", ic: "Circuit intégré", mcu: "Microcontrôleur", sensor: "Capteur", connector: "Connecteur", terminal: "Bornier", fuse: "Fusible", crystal: "Quartz", relay: "Relais", switch: "Interrupteur", testpoint: "Point de test", other: "Autre" };
const kindColor = (k) => KIND_COLOR[k] || "#64748b";
export const libUi = { pick: null };      // { section: "components" | "footprints" | "blocks" | "board", key }

/** A line of a list : pictogram, title, a short line under it, the colour of its group ; a click chooses it. */
function row(key, title, sub, color, pic, on, pick, extra) {
  return el("div", { class: `artifact-row lib-row${on ? " on" : ""}`, role: "button", tabindex: "0", "data-lib-row": key, style: { "--g": color, borderLeft: `3px solid ${color}` }, onClick: pick, onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } } },
    icon(pic), el("span", { class: "grow" }, el("b", null, title), sub ? el("small", { class: "muted", style: { display: "block" } }, sub) : null), extra || null);
}

/** The land pattern drawn to scale, in mm : pads (copper), holes, courtyard (dashed), body (thin), pin 1 (a dot). */
export function footprintSvg(fp, o = {}) {
  const pads = fp.pads || [], k = o.k || 24, xs = pads.flatMap((p) => [p.x - p.w / 2, p.x + p.w / 2]), ys = pads.flatMap((p) => [p.y - p.h / 2, p.y + p.h / 2]);
  const c = fp.courtyard || [0, 0], b = fp.body || [0, 0], hw = Math.max(0.5, ...xs.map(Math.abs), c[0] / 2, b[0] / 2), hh = Math.max(0.5, ...ys.map(Math.abs), c[1] / 2, b[1] / 2), m = 1.2;
  const W = 2 * (hw + m) * k, H = 2 * (hh + m) * k, X = (x) => (x + hw + m) * k, Y = (y) => (hh + m - y) * k, g = svg("g", { "data-footprint": fp.name || "" });
  g.append(svg("rect", { x: 0, y: 0, width: W, height: H, fill: "var(--paper, #fff)" }));
  for (let x = Math.ceil(-hw - m); x <= hw + m; x++) g.append(svg("line", { x1: X(x), y1: 0, x2: X(x), y2: H, stroke: "rgba(100,116,139,.12)", "stroke-width": 1 }));
  for (let y = Math.ceil(-hh - m); y <= hh + m; y++) g.append(svg("line", { x1: 0, y1: Y(y), x2: W, y2: Y(y), stroke: "rgba(100,116,139,.12)", "stroke-width": 1 }));
  if (b[0] > 0 && b[1] > 0) g.append(svg("rect", { x: X(-b[0] / 2), y: Y(b[1] / 2), width: b[0] * k, height: b[1] * k, fill: "none", stroke: "#94a3b8", "stroke-width": 1.2 }));
  if (c[0] > 0 && c[1] > 0) g.append(svg("rect", { x: X(-c[0] / 2), y: Y(c[1] / 2), width: c[0] * k, height: c[1] * k, fill: "none", stroke: "#a855f7", "stroke-width": 1, "stroke-dasharray": "5 4" }));
  for (const p of pads) {
    const bottom = p.layer === "bottom", fill = bottom ? "#3b82f6" : "#d97706", x = X(p.x - p.w / 2), y = Y(p.y + p.h / 2), w = p.w * k, h = p.h * k, r = p.shape === "round" ? Math.min(w, h) / 2 : p.shape === "oval" ? Math.min(w, h) / 2 : 0;
    g.append(svg("rect", { x, y, width: w, height: h, rx: r, ry: r, fill, "fill-opacity": bottom ? 0.55 : 0.85, stroke: "#78350f", "stroke-width": 0.6, "data-pad": String(p.n) }, svg("title", null, `Pastille ${p.n} — ${fmt(p.w)} × ${fmt(p.h)} mm${p.drill ? `, perçage ${fmt(p.drill)} mm` : ""}${bottom ? ", face opposée" : ""}`)));
    if (p.drill > 0) g.append(svg("circle", { cx: X(p.x), cy: Y(p.y), r: (p.drill / 2) * k, fill: "#1e293b" }));
    if (pads.length <= 64) g.append(svg("text", { x: X(p.x), y: Y(p.y) + 4, "text-anchor": "middle", "font-size": Math.max(8, Math.min(13, Math.min(w, h) * 0.55)), fill: "#fff", "pointer-events": "none" }, String(p.n)));
  }
  const one = fp.pin1 || ((pads.find((p) => String(p.n) === "1" || /^A1$/i.test(String(p.n))) || {}).x !== undefined ? (() => { const p = pads.find((q) => String(q.n) === "1" || /^A1$/i.test(String(q.n))); return [p.x - p.w / 2 - 0.5, p.y + p.h / 2 + 0.3]; })() : null);
  if (one) g.append(svg("circle", { cx: X(one[0]), cy: Y(one[1]), r: 4, fill: "#16a34a", "data-pin1": "" }, svg("title", null, "Broche 1")));
  return { g, w: W, h: H, caption: `1 carreau = 1 mm · ${pads.length} pastilles${c[0] ? ` · zone d'occupation ${fmt(c[0])} × ${fmt(c[1])} mm (pointillé)` : ""} · corps en gris · point vert : broche 1` };
}

/** The entries of the left panel, grouped by nature. */
function lists(ctx, redraw) {
  const { board } = ctx, L = libraryOf(store.project), P = projectComponents(store.project), pick = (sec, key) => () => { libUi.pick = { section: sec, key }; redraw(); }, on = (sec, key) => libUi.pick && libUi.pick.section === sec && libUi.pick.key === key;
  const own = Object.entries(board.library || {}).filter(([, c]) => c.from !== "project");
  const comps = Object.entries(L.components).sort(([a], [b]) => a.localeCompare(b, "fr", { numeric: true }));
  const fps = Object.entries(L.footprints).sort(([a], [b]) => a.localeCompare(b, "fr", { numeric: true }));
  return [
    section(`Composants du projet (${comps.length})`, ...(comps.length ? comps.map(([id, c]) => row(`components:${id}`, `${id} — ${c.name || ""}`, `${KIND_FR[c.kind] || c.kind || ""} · ${c.package || "pastilles propres"}${c.mpn ? ` · ${c.mpn}` : " · MPN à entrer"}`, kindColor(c.kind), "chip", on("components", id), pick("components", id),
      P.problems.some((p) => p.id === id) ? badge("à corriger", "danger") : !c.lcsc ? badge("LCSC ?", "warn") : null)) : [el("p", { class: "muted small" }, "Aucun pour l'instant : un composant propre à la carte s'y met d'un clic (plus bas), ou il naît d'une empreinte du projet.")])),
    section(`Empreintes du projet (${fps.length})`, ...(fps.length ? fps.map(([name, fp]) => row(`footprints:${name}`, name, `${fp.mount === "tht" ? "Traversante" : "CMS"} · ${(fp.pads || []).length} pastilles · ${sourceWords(fp.source)}`, fp.mount === "tht" ? "#b45309" : "#d97706", "pcb", on("footprints", name), pick("footprints", name),
      footprintProblems(fp).some((p) => p.level === "error") ? badge("à corriger", "danger") : null)) : [el("p", { class: "muted small" }, "Aucune pour l'instant.")])),
    section(`Blocs du projet (${Object.keys(L.blocks).length})`, blockImport(), ...(Object.keys(L.blocks).length ? Object.entries(L.blocks).map(([id, b]) => row(`blocks:${id}`, `${id} — ${b.name || ""}`, `${b.category || ""} · ${(b.parts || []).length} composants · ${Object.keys(b.ports || {}).length} ports`, "#7c3aed", "flow", on("blocks", id), pick("blocks", id), blockSpecProblems(b).length ? badge("à corriger", "danger") : null)) : [el("p", { class: "muted small" }, "Un bloc écrit en données (ses ports, ses composants par MPN, ses nets) vivra ici."), el("a", { href: "#/help/blocs", class: "small", "data-block-sheets-link": "" }, "La fiche de chaque gabarit du métier : ses ports et ses paramètres")])),
    section(`Propres à cette carte (${own.length})`, ...(own.length ? own.map(([id, c]) => row(`board:${id}`, `${id} — ${c.name || ""}`, `${c.package || ""} · seulement sur ${board.id}`, kindColor(c.kind), "chip", on("board", id), pick("board", id),
      btn("", (e) => { e.stopPropagation(); promote(ctx, id); }, { small: true, icon: "library", tip: "Mettre dans la bibliothèque du projet : toutes les cartes du projet pourront s'en servir, avec son empreinte" }))) : [el("p", { class: "muted small" }, "Aucun : cette carte ne prend que dans la bibliothèque du métier et dans celle du projet.")])),
  ];
}
function promote(ctx, id) {
  let res = null;
  store.commit(`Bibliothèque du projet : ${id} repris de ${ctx.board.id}`, (p) => { const b = (p.boards || []).find((x) => x.id === ctx.board.id); res = promoteComponent(p, b, id, (store.project.team && store.project.team.me) || ""); }, { board: ctx.board.id, library: true });
  libUi.pick = { section: "components", key: id };
  toast(`${id} est dans la bibliothèque du projet${res && res.footprint ? `, avec son empreinte ${res.footprint}` : ""} : chaque carte du projet peut le poser.`, "success", 6000);
}
/** Puts a part of a library component on the board, unplaced : « Placer » finds it a place. */
export function placeOnBoard(ctx, comp, def) {
  let ref = null;
  ctx.update((b) => { ref = nextRef(b, (def && def.prefix) || PREFIX[(def && def.kind) || "other"] || "X"); b.parts = b.parts || []; b.parts.push({ ref, comp, value: "" }); }, `${comp} posé sur ${ctx.board.id}`);
  toast(`${ref} posé sur la carte, sans place pour l'instant : Layout détaillé › « Placer », puis reliez ses broches à leurs nets.`, "success", 7000);
  return ref;
}

/** The card of the entry chosen. */
function card(ctx, right, redraw) {
  const { board } = ctx, L = libraryOf(store.project), P = projectComponents(store.project).lib, U = libraryUses(store.project), s = libUi.pick;
  const r = scroll(right);
  if (!s) { r.append(el("div", { class: "side-head" }, el("h2", null, "Bibliothèque du projet")), el("p", { class: "muted small" }, "Choisissez une entrée à gauche : son empreinte se dessine au centre, sa fiche s'ouvre ici.")); return; }
  if (s.section === "footprints") {
    const fp = L.footprints[s.key]; if (!fp) { libUi.pick = null; return; }
    const probs = footprintProblems(fp), users = U.footprints[s.key] || [];
    r.append(el("div", { class: "side-head" }, el("h2", null, s.key), badge(fp.mount === "tht" ? "traversante" : "CMS")),
      section("Empreinte", el("p", { class: "small" }, `${(fp.pads || []).length} pastilles · corps ${fp.body ? boardDims(fp.body) : "—"} · ${sourceWords(fp.source)}`), fp.desc ? el("p", { class: "muted small" }, fp.desc) : null,
        ...(probs.length ? probs.map((p) => hint(p.text, p.level === "error" ? "warn" : "")) : [el("p", { class: "small" }, "✓ Pastilles, perçages et zone d'occupation cohérents.")])),
      section("Où elle sert", el("p", { class: "small" }, users.length ? users.join(", ") : "Aucun composant ne s'en sert encore.")),
      el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
        btn("Modifier", () => { libUi.mode = "edit"; libUi.editing = s.key; libUi.draft = JSON.parse(JSON.stringify(fp)); redraw(); }, { small: true, icon: "edit", tip: "Ses pastilles, son corps, sa zone d'occupation ; les composants et les cartes qui s'en servent suivent" }),
        btn("Exporter (.json)", () => download(`${s.key}.footprint.json`, JSON.stringify(fp, null, 2), "application/json"), { small: true, icon: "download", tip: "L'empreinte en JSON, au format de l'import" }),
        btn("Retirer", async () => { if (!(await confirmBox("Retirer l'empreinte", `Retirer ${s.key} de la bibliothèque du projet ? (Ctrl + Z pour revenir.)`, "Retirer", true))) return; try { store.commit(`Bibliothèque du projet : ${s.key} retirée`, (p) => { dropEntry(p, "footprints", s.key); }, { library: true }); libUi.pick = null; } catch (e) { toast(e.message, "warn", 7000); } }, { small: true, icon: "trash", danger: true, disabled: users.length > 0, tip: users.length ? "Un composant s'en sert : retirez-le d'abord" : "Retirer de la bibliothèque du projet" })));
    return;
  }
  const isBoard = s.section === "board", spec = isBoard ? (board.library || {})[s.key] : L.components[s.key], def = isBoard ? spec : P[s.key];
  if (!spec) { libUi.pick = null; return; }
  if (s.section === "blocks") { blockCard(ctx, r, s.key, spec); return; }
  const set = (k, v) => store.commit(`Bibliothèque du projet : ${s.key}, ${k}`, (p) => { const c = p.library.components[s.key]; if (v) c[k] = v; else delete c[k]; c.source = { ...(c.source || {}), at: new Date().toISOString() }; }, { library: true });
  r.append(el("div", { class: "side-head" }, el("h2", null, s.key), badge(KIND_FR[spec.kind] || spec.kind || "composant")), el("p", { class: "muted small" }, `${spec.name || ""}${spec.desc ? ` — ${spec.desc}` : ""}`));
  r.append(section("Boîtier", el("p", { class: "small" }, `${spec.package || "pastilles propres"} · ${(def && def.pads ? def.pads.length : 0)} pastilles · ${(spec.pins || []).length} broches${footprintFor(store.project, spec.package) && footprintFor(store.project, spec.package).own ? " · empreinte du projet" : ""}`)));
  if (isBoard) r.append(hint(`Ce composant n'existe que sur ${board.id}. Mis dans la bibliothèque du projet, il sert à toutes les cartes, et chaque carte en garde une copie qui suit.`), el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Mettre dans la bibliothèque du projet", () => promote(ctx, s.key), { primary: true, icon: "library" })));
  else {
    r.append(section("Achat", el("p", { class: "muted small" }, "Ce qui fait qu'il s'achète : la référence du fabricant (MPN) et le numéro LCSC, lus sur une page publique."),
      ...[["mpn", "Référence du fabricant (MPN)"], ["maker", "Fabricant"], ["lcsc", "Numéro LCSC (commande)"]].map(([k, label]) => el("label", { class: "field" }, el("span", { class: "field-label" }, label), txt(spec[k], (v) => set(k, k === "lcsc" ? v.toUpperCase() : v)))),
      el("label", { class: "field" }, el("span", { class: "field-label" }, "Catégorie JLCPCB"), sel(spec.jlc || "", [["", "à dire"], ["basic", "basic (sans frais de chargement)"], ["extended", "extended (frais de chargement)"]], (v) => set("jlc", v)))),
      section("Où il sert", el("p", { class: "small" }, (U.components[s.key] || []).length ? (U.components[s.key] || []).join(", ") : "Aucune carte ne le porte encore.")),
      section("D'où il vient", el("p", { class: "small" }, sourceWords(spec.source))));
  }
  r.append(el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
    btn("Poser sur la carte", () => placeOnBoard(ctx, s.key, def), { primary: !isBoard, icon: "plus", disabled: !def, tip: `Ajoute un ${def ? def.prefix : ""} sur ${board.id}, sans place : « Placer » lui en trouve une` }),
    isBoard ? null : btn("Retirer", async () => { if (!(await confirmBox("Retirer le composant", `Retirer ${s.key} de la bibliothèque du projet ? Les cartes qui le portent gardent leur copie. (Ctrl + Z pour revenir.)`, "Retirer", true))) return; store.commit(`Bibliothèque du projet : ${s.key} retiré`, (p) => { dropEntry(p, "components", s.key); }, { library: true }); libUi.pick = null; }, { small: true, icon: "trash", danger: true })));
}

/* ---------- blocks written as data (pcba/data_blocks.js) ---------- */
/** A block of the project : its sheet, what is wrong, « Poser sur la carte », export, removal. */
function blockCard(ctx, r, id, spec) {
  const probs = blockSpecProblems(spec), sh = probs.length ? null : blockSheet(id);
  r.append(...[el("div", { class: "side-head" }, el("h2", null, id), badge(spec.category || "bloc")), el("p", { class: "small" }, spec.name || ""), el("p", { class: "muted small" }, spec.desc || ""),
    ...probs.map((t) => hint(t, "warn")),
    sh ? section("Ports", table(["Port", "Sens", "Net d'office"], sh.ports.map((p) => [p.name, p.dir, p.suggest]))) : null,
    sh && sh.params.length ? section("Paramètres", table(["Clé", "Ce que c'est", "D'office"], sh.params.map((p) => [p.key, p.label, `${p.default}${p.unit ? ` ${p.unit}` : ""}`]))) : null,
    section("Composants", table(["", "Composant ou référence", "Valeur", "Rôle"], (spec.parts || []).map((p) => [p.id, p.comp || p.part || "—", p.value || "—", p.role || ""]))),
    (spec.tests || []).length ? section("Essais du Labo", el("ul", { class: "small" }, spec.tests.map((t) => el("li", null, t.title || t.id)))) : null,
    section("D'où il vient", el("p", { class: "small" }, sourceWords(spec.source))),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
      btn("Poser sur la carte", () => { try { let nid; ctx.update((b) => { nid = addBlock(b, id, {}, { footprints: projectFootprints(store.project), lib: projectLibrary(store.project) }); }, `Bloc ${id} posé sur ${ctx.board.id}`); toast(`${nid} : ${spec.name} posé ; sa fonction est dans l'arbre, ses composants à placer.`, "success", 6000); } catch (e) { toast(e.message, "error", 8000); } }, { primary: true, icon: "plus", disabled: probs.length > 0 }),
      btn("Exporter (.json)", () => download(`${id}.block.json`, JSON.stringify(spec, null, 2), "application/json"), { small: true, icon: "download" }),
      btn("Retirer", async () => { if (!(await confirmBox("Retirer le bloc", `Retirer ${id} de la bibliothèque du projet ? Les cartes qui le portent gardent leur copie. (Ctrl + Z pour revenir.)`, "Retirer", true))) return; store.commit(`Bibliothèque du projet : bloc ${id} retiré`, (p) => { dropEntry(p, "blocks", id); }, { library: true }); libUi.pick = null; }, { small: true, icon: "trash", danger: true }))].filter(Boolean));
}
/** Imports a block written as data (JSON) ; checked first. */
function blockImport() {
  const input = el("input", { type: "file", accept: ".json", hidden: true, "data-block-import": "", onChange: async (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try { const spec = JSON.parse(await f.text()), probs = blockSpecProblems(spec); if (probs.length) { toast(`${f.name} : ${probs.slice(0, 3).join(" ")}`, "error", 9000); return; }
      store.commit(`Bibliothèque du projet : bloc ${spec.id} importé de ${f.name}`, (p) => { putBlock(p, spec, { how: "json", file: f.name }); }, { library: true }); libUi.pick = { section: "blocks", key: spec.id }; toast(`${spec.id} est dans la bibliothèque du projet : PCBA › Fonctions le propose avec les autres blocs.`, "success", 6000); }
    catch (err) { toast(`Fichier illisible : ${err.message}`, "error", 7000); } } });
  return el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Importer un bloc (.json)", () => input.click(), { small: true, icon: "export", tip: "Un bloc écrit en données : ports, paramètres, composants par référence, nets, essais du Labo" }), input);
}

/** The whole library to a file, and a file of a teammate (or of an AI) into it : a preview of what comes, then one undoable step. */
function exchange(ctx) {
  const n = libraryCounts(store.project), input = el("input", { type: "file", accept: ".json", hidden: true, onChange: async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
    try {
      const doc = JSON.parse(await f.text()), theirs = doc.library || doc, M = mergeLibrary(store.project.library, theirs), news = [...M.added, ...M.changed];
      if (!news.length) { toast("Rien de nouveau dans ce fichier.", "info"); return; }
      const m = modal("Lire une bibliothèque", [el("p", { class: "small" }, `${M.added.length} entrée(s) nouvelle(s), ${M.changed.length} plus récente(s) que les nôtres${M.kept.length ? ` ; ${M.kept.length} gardée(s) telle(s) quelle(s) (la nôtre est plus récente)` : ""}. Rien n'est retiré.`),
        el("ul", { class: "small" }, news.slice(0, 30).map((k) => el("li", null, k.replace("/", " › ")))),
        el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn("Ajouter à la bibliothèque", () => { m.close(); store.commit(`Bibliothèque du projet : ${news.length} entrée(s) de ${f.name}`, (p) => { p.library = mergeLibrary(p.library, theirs).library; }, { library: true }); toast("Bibliothèque mise à jour : les cartes qui s'en servent suivent.", "success"); }, { primary: true, icon: "library" }))], { wide: true });
    } catch (err) { toast(`Fichier illisible : ${err.message}`, "error", 7000); }
  } });
  return section("Échanger", el("p", { class: "muted small" }, `${n.components} composant(s), ${n.footprints} empreinte(s), ${n.blocks} bloc(s). Le fichier se lit chez un coéquipier ou dans un autre projet ; la bibliothèque voyage aussi dans le .dwiz du projet.`),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } }, btn("Exporter (.json)", () => download(`${store.project.id || "projet"}-bibliotheque-pcba.json`, JSON.stringify({ dw: "pcba-library/1", library: libraryOf(store.project) }, null, 2), "application/json"), { small: true, icon: "download", tip: "Toute la bibliothèque du projet en JSON" }),
      btn("Importer (.json)", () => input.click(), { small: true, icon: "export", tip: "Une bibliothèque exportée d'un autre projet : aperçu, puis une étape annulable" }), input));
}

/** The classic view « Bibliothèque ». extra : the footprint maker (pcba_footprint_ui.js) adds its own actions and its editor. */
export function libraryView(ctx, { left, view, right }, extra = {}) {
  const redraw = () => ctx.redraw();
  const l = scroll(left, el("div", { class: "side-head" }, el("h2", null, "Bibliothèque du projet"), badge(`${Object.keys(LIBRARY).length} du métier`, "neutral")));
  if (extra.actions) l.append(extra.actions(ctx, redraw));
  l.append(...lists(ctx, redraw), exchange(ctx));
  const host = el("div", { class: "lib-view", style: { position: "relative", flex: "1", minHeight: "0", height: "100%" } }); view.append(host);
  const s = libUi.pick, L = libraryOf(store.project);
  const fp = !s ? null : s.section === "footprints" ? L.footprints[s.key] : s.section === "components" ? (() => { const c = projectComponents(store.project).lib[s.key]; return c ? { name: c.package, pads: c.pads, body: c.body, courtyard: c.courtyard } : null; })() : s.section === "board" ? (board_fp(ctx.board, s.key)) : null;
  let V = null;
  const panes = { host, right, redraw };
  if (extra.editor && extra.editor(ctx, panes)) return () => { if (panes.cleanup) panes.cleanup(); };
  if (fp && (fp.pads || []).length) V = showFootprint(host, fp);
  else host.append(el("div", { class: "empty", style: { margin: "2rem auto" } }, icon("pcb"), el("p", null, "L'empreinte de l'entrée choisie se dessine ici, à l'échelle.")));
  card(ctx, right, redraw);
  return () => { if (V) V.destroy(); };
}
/** The land pattern in a view that pans and zooms (svg_view.js), its legend under it. → the view */
export function showFootprint(host, fp) {
  const V = svgView(host, { label: `Empreinte ${fp.name || ""}`, cls: "lib-fp", data: "data-lib-footprint", maxFit: 4 }), d = footprintSvg(fp);
  V.svg.append(d.g); V.setBox(d.w, d.h); V.fit();
  host.append(el("p", { class: "muted small lib-fp-legend", style: { position: "absolute", left: ".8rem", bottom: ".4rem", margin: 0, pointerEvents: "none" } }, d.caption));
  return V;
}
const board_fp = (board, id) => { const c = (board.library || {})[id]; return c ? { name: c.package, pads: c.pads, body: c.body, courtyard: c.courtyard } : null; };
