/* DynamiteOrbit.ai — PCBA screen: the land patterns of the project library are MADE here, without leaving the board (JP, 5 décembre 2026 — the
   case to hold : a surface-mount 2 × 4 header, 2.0 mm pitch, rows 5 mm apart, made in less than two minutes and put on a board). Three ways :
   GENERATE from the dimensions of a package (pcba/footprint_gen.js : a family, a preset, the dimensions of the data sheet) ; DRAW by hand, pad by
   pad ; IMPORT a KiCad .kicad_mod or a JSON land pattern (pcba/footprint_import.js). Each one shows the land pattern to scale as it is set,
   says what it supposed, and adds it in one undoable step — with its component when asked, and on the board when asked. */

import { el, icon, btn, badge, toast, modal, fmt } from "../core/dom.js";
import { store } from "../core/store.js";
import { PREFIX } from "../pcba/library.js";
import { putFootprint, putComponent, footprintProblems, libraryOf, projectComponents } from "../pcba/project_library.js";
import { FAMILIES, generate } from "../pcba/footprint_gen.js";
import { readFootprintFile } from "../pcba/footprint_import.js";
import { libUi, showFootprint } from "./pcba_library.js";
import { ui$ } from "./pcba_steps.js";

const { txt, sel, section, scroll, hint } = ui$;
const clone = (x) => JSON.parse(JSON.stringify(x));
/* the dimensions each family asks, in the words of a data sheet : [key, label, unit] */
const FIELDS = {
  header: [["rows", "Rangées (1 ou 2)", ""], ["n", "Broches par rangée", ""], ["pitch", "Pas", "mm"], ["rowPitch", "Entraxe des rangées (centres des pastilles)", "mm"], ["padW", "Largeur de pastille (vide = d'usage)", "mm"], ["padH", "Longueur de pastille, CMS (vide = d'usage)", "mm"], ["drill", "Perçage, traversant (vide = d'usage)", "mm"], ["H", "Hauteur du corps", "mm"]],
  chip: [["L", "Longueur L", "mm"], ["W", "Largeur W", "mm"], ["T", "Terminaison T", "mm"], ["H", "Hauteur H", "mm"]],
  sop: [["n", "Broches", ""], ["pitch", "Pas e", "mm"], ["E", "Envergure E (bout à bout des broches)", "mm"], ["Lf", "Longueur du pied L", "mm"], ["b", "Largeur de broche b", "mm"], ["A", "Longueur du corps", "mm"], ["B", "Largeur du corps", "mm"], ["H", "Hauteur", "mm"]],
  qfp: [["n", "Broches", ""], ["pitch", "Pas e", "mm"], ["E", "Envergure E", "mm"], ["Lf", "Longueur du pied L", "mm"], ["b", "Largeur de broche b", "mm"], ["A", "Corps (carré)", "mm"], ["H", "Hauteur", "mm"]],
  qfn: [["n", "Broches", ""], ["sides", "Côtés (4 : QFN, 2 : DFN)", ""], ["pitch", "Pas e", "mm"], ["D", "Corps D", "mm"], ["E", "Corps E", "mm"], ["Lt", "Longueur de plot L", "mm"], ["b", "Largeur de plot b", "mm"], ["H", "Hauteur", "mm"]],
  sot: [["pitch", "Pas e", "mm"], ["E", "Envergure E", "mm"], ["Lf", "Longueur du pied L", "mm"], ["b", "Largeur de broche b", "mm"]],
  molded: [["E", "Longueur hors tout", "mm"], ["T", "Longueur de terminaison", "mm"], ["b", "Largeur de terminaison", "mm"], ["H", "Hauteur", "mm"]],
  elco: [["D", "Diamètre", "mm"], ["H", "Hauteur", "mm"], ["E", "Envergure des broches", "mm"], ["Lt", "Longueur de broche", "mm"], ["b", "Largeur de broche", "mm"]],
  xtal: [["A", "Corps (longueur)", "mm"], ["B", "Corps (largeur)", "mm"], ["tw", "Plot (largeur)", "mm"], ["th", "Plot (hauteur)", "mm"], ["cx", "Centre des plots, ±x", "mm"], ["cy", "Centre des plots, ±y", "mm"]],
};
const KINDS = [["connector", "Connecteur"], ["resistor", "Résistance"], ["capacitor", "Condensateur"], ["inductor", "Inductance"], ["diode", "Diode"], ["led", "DEL"], ["mosfet", "MOSFET"], ["transistor", "Transistor"], ["ic", "Circuit intégré"], ["sensor", "Capteur"], ["crystal", "Quartz"], ["switch", "Interrupteur"], ["other", "Autre"]];
const KIND_OF = { header: "connector", chip: "resistor", sop: "ic", qfp: "ic", qfn: "ic", sot: "transistor", molded: "diode", elco: "capacitor", xtal: "crystal" };

/** Adds a land pattern (and its component, and a part on the board) in ONE undoable step. o : { comp: { id, kind, name, mpn, maker, lcsc } | null, place, source } */
function addAll(ctx, fp, o) {
  let ref = null;
  const fpName = fp.name, { notes, gen, ...keep } = fp, compId = o.comp && o.comp.id;
  store.commit(`Bibliothèque du projet : empreinte ${fpName}${compId ? ` et composant ${compId}` : ""}${o.place ? `, posé sur ${ctx.board.id}` : ""}`, (p) => {
    putFootprint(p, { ...keep, ...(gen ? { gen } : {}) }, o.source);
    if (compId) putComponent(p, { id: compId, kind: o.comp.kind, name: o.comp.name || fpName, package: fpName, mpn: o.comp.mpn || "", maker: o.comp.maker || "", lcsc: o.comp.lcsc || "" }, o.source);
    if (compId && o.place) { const b = (p.boards || []).find((x) => x.id === ctx.board.id), pre = PREFIX[o.comp.kind] || "X"; let k = 0; for (const q of b.parts || []) { const m = new RegExp(`^${pre}(\\d+)$`).exec(q.ref); if (m) k = Math.max(k, +m[1]); } ref = `${pre}${k + 1}`; b.parts = b.parts || []; b.parts.push({ ref, comp: compId, value: "" }); }
  }, { library: true, ...(o.place ? { board: ctx.board.id } : {}) });
  libUi.mode = null; libUi.pick = compId ? { section: "components", key: compId } : { section: "footprints", key: fpName };
  toast(o.place && ref ? `${fpName} dans la bibliothèque du projet, ${ref} posé sur ${ctx.board.id} — Layout détaillé › « Placer » lui trouve sa place.` : `${fpName} dans la bibliothèque du projet${compId ? `, avec le composant ${compId}` : ""}.`, "success", 7000);
}
/** The component that comes with a new land pattern : its kind, its name, how it is bought — or none. */
function compForm(state, kind, fpName) {
  state.comp = state.comp || { on: true, kind, id: "", name: "", mpn: "", maker: "", lcsc: "" };
  const c = state.comp, idOf = () => c.id || `${PREFIX[c.kind] || "X"}-${fpName()}`;
  const on = el("input", { type: "checkbox", checked: c.on, "data-fp-comp": "", onChange: (e) => { c.on = e.target.checked; } });
  return { node: section("Le composant", el("label", { class: "check" }, on, "Créer aussi le composant qui porte cette empreinte"),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Genre"), sel(c.kind, KINDS, (v) => { c.kind = v; })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Identifiant (vide = d'office)"), txt(c.id, (v) => { c.id = v; })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Nom"), txt(c.name, (v) => { c.name = v; })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Référence du fabricant (MPN)"), txt(c.mpn, (v) => { c.mpn = v; })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Fabricant"), txt(c.maker, (v) => { c.maker = v; })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Numéro LCSC"), txt(c.lcsc, (v) => { c.lcsc = v.toUpperCase(); }))),
  get: () => (c.on ? { ...c, id: idOf() } : null) };
}
const preview = (host, fp) => { host.replaceChildren(); if (!fp || !(fp.pads || []).length) { host.append(el("p", { class: "muted", style: { margin: "2rem" } }, "Rien à dessiner pour l'instant.")); return null; } return showFootprint(host, fp); };

/** GENERATE : a family (tiles by nature), a preset, the dimensions ; the land pattern drawn as it is set. */
function generator(ctx, { host, right }) {
  const st = libUi.gen = libUi.gen || { family: "header", params: { rows: 2, n: 4, pitch: 2.0, rowPitch: 5.0, mount: "smd", angle: "straight" } };
  let fp = null, err = "", V = null;
  const r = scroll(right), notes = el("div", { "data-fp-notes": "" }), name = el("input", { type: "text", value: "", spellcheck: false, "data-fp-name": "", style: { width: "100%" } });
  const make = () => { try { fp = generate(st.family, st.params); err = ""; if (!name.dataset.own) name.value = fp.name; fp.name = name.value.trim() || fp.name; } catch (e) { fp = null; err = e.message; }
    if (V) V.destroy(); V = preview(host, fp);
    const probs = fp ? footprintProblems(fp) : [];
    notes.replaceChildren(...(err ? [hint(err, "warn")] : []), ...(fp ? fp.notes.map((t) => el("p", { class: "small" }, t)) : []), ...probs.map((p) => hint(p.text, p.level === "error" ? "warn" : "")),
      ...(fp ? [el("p", { class: "muted small" }, `${fp.pads.length} pastilles · zone d'occupation ${fmt(fp.courtyard[0])} × ${fmt(fp.courtyard[1])} mm`)] : [])); };
  name.addEventListener("input", () => { name.dataset.own = "1"; make(); });
  const F = FAMILIES[st.family], fields = el("div"), cf = compForm(st, KIND_OF[st.family], () => (fp ? fp.name : "EMPREINTE"));
  const drawFields = () => fields.replaceChildren(...(FIELDS[st.family] || []).map(([k, label, unit]) => el("label", { class: "field" }, el("span", { class: "field-label" }, `${label}${unit ? ` (${unit})` : ""}`),
    el("input", { type: "number", step: "any", value: st.params[k] ?? (F.presets && st.params.preset && F.presets[st.params.preset] ? F.presets[st.params.preset][k] ?? "" : st.params.size && F.presets && F.presets[st.params.size] ? F.presets[st.params.size][k] ?? "" : ""), "data-fp-field": k, style: { width: "6rem" },
      onInput: (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) st.params[k] = v; else delete st.params[k]; make(); } }))));
  r.append(el("div", { class: "side-head" }, el("h2", null, "Générer une empreinte"), badge("calcul nominal", "neutral")),
    section("Famille", el("div", { class: "cf-tiles", "data-fp-families": "" }, Object.entries(FAMILIES).map(([k, f]) => el("button", { type: "button", class: `cf-tile${k === st.family ? " on" : ""}`, style: { "--g": f.color, borderLeft: `3px solid ${f.color}` }, "data-fp-family": k, onClick: () => { st.family = k; st.params = k === "header" ? { rows: 2, n: 4, pitch: 2.54, mount: "tht", angle: "straight" } : k === "chip" ? { size: "0603", pads: "calc" } : { preset: Object.keys(FAMILIES[k].presets)[0] }; st.comp = null; ctx.redraw(); } }, icon(f.icon), el("span", null, f.fr))))));
  if (st.family === "header") r.append(section("Montage", el("div", { class: "form-row" }, el("label", { class: "field" }, el("span", { class: "field-label" }, "Pose"), sel(st.params.mount || "tht", [["tht", "traversante"], ["smd", "CMS"]], (v) => { st.params.mount = v; make(); })),
    el("label", { class: "field" }, el("span", { class: "field-label" }, "Sortie"), sel(st.params.angle || "straight", [["straight", "droite"], ["right", "coudée"]], (v) => { st.params.angle = v; make(); })))));
  else if (F.presets) r.append(section("Boîtier", el("label", { class: "field" }, el("span", { class: "field-label" }, st.family === "chip" ? "Taille" : "Boîtier type"), sel(st.params.size || st.params.preset || "", Object.keys(F.presets).map((k) => [k, `${k}${F.presets[k].sure === false ? " (cotes typiques, à confirmer)" : ""}`]), (v) => { st.params = st.family === "chip" ? { size: v, pads: st.params.pads || "calc" } : { preset: v }; name.dataset.own = ""; drawFields(); make(); })),
    st.family === "chip" ? el("label", { class: "field" }, el("span", { class: "field-label" }, "Pastilles"), sel(st.params.pads || "calc", [["calc", "calcul nominal (cibles de soudure)"], ["maker", "recommandées par Vishay (D/CRCW e3)"]], (v) => { st.params.pads = v; name.dataset.own = ""; make(); })) : null,
    el("p", { class: "muted small" }, st.family === "chip" ? "Cotes lues sur la fiche Vishay D/CRCW e3 (p. 11), sauf 0201 et 1812 : typiques. La fiche du composant monté fait foi." : "Cotes d'un boîtier typique : entrez celles de la fiche du composant.")));
  r.append(section("Cotes de la fiche", fields), section("Nom", name), section("Ce que le calcul suppose", notes), cf.node,
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
      btn("Ajouter et poser sur la carte", () => { if (!fp) return; const c = cf.get(); if (!c) { toast("Cochez « Créer aussi le composant » pour le poser sur la carte.", "info"); return; } try { addAll(ctx, fp, { comp: c, place: true, source: { how: "generated" } }); } catch (e) { toast(e.message, "error", 7000); } }, { primary: true, icon: "plus", tip: "L'empreinte, son composant, et un exemplaire posé sur cette carte : une seule étape (Ctrl + Z)" }),
      btn("Ajouter à la bibliothèque", () => { if (!fp) return; try { addAll(ctx, fp, { comp: cf.get(), place: false, source: { how: "generated" } }); } catch (e) { toast(e.message, "error", 7000); } }, { icon: "library" }),
      btn("Annuler", () => { libUi.mode = null; ctx.redraw(); }, { small: true })));
  drawFields(); make();
  return () => { if (V) V.destroy(); };
}

/** DRAW : the pads one by one, the body, the courtyard ; a land pattern of the project changed, or a new one. */
function editor(ctx, { host, right }) {
  const d = libUi.draft = libUi.draft || { name: "NOUVELLE-EMPREINTE", mount: "smd", pads: [{ n: "1", x: -1, y: 0, w: 1, h: 1.2, shape: "rect" }, { n: "2", x: 1, y: 0, w: 1, h: 1.2, shape: "rect" }], body: [3, 2, 1], courtyard: [3.5, 2.5] };
  let V = null; const r = scroll(right), msgs = el("div"), list = el("div", { "data-fp-pads": "", style: { overflowX: "auto", fontSize: ".8rem" } });
  const show = () => { if (V) V.destroy(); V = preview(host, d); msgs.replaceChildren(...footprintProblems(d).map((p) => hint(p.text, p.level === "error" ? "warn" : ""))); };
  const numIn = (obj, k, w = "3.3rem") => el("input", { type: "number", step: "any", value: obj[k] ?? "", style: { width: w }, onInput: (e) => { const v = parseFloat(e.target.value); if (Number.isFinite(v)) obj[k] = v; else delete obj[k]; show(); } });
  const cols = "2.6rem repeat(5, 3.3rem) 4.2rem 4.6rem 1.4rem", rows = () => list.replaceChildren(el("div", { class: "small muted", style: { display: "grid", gridTemplateColumns: cols, gap: "2px" } }, ...["N°", "x", "y", "larg.", "haut.", "perç.", "forme", "face", ""].map((t) => el("span", null, t))),
    ...d.pads.map((p, i) => el("div", { class: "fp-pad-row", style: { display: "grid", gridTemplateColumns: cols, gap: "2px", marginBottom: "2px" }, "data-fp-pad": String(i) },
      el("input", { type: "text", value: p.n, style: { width: "2.6rem" }, onInput: (e) => { p.n = e.target.value.trim(); show(); } }), numIn(p, "x"), numIn(p, "y"), numIn(p, "w"), numIn(p, "h"), numIn(p, "drill"),
      el("select", { onChange: (e) => { p.shape = e.target.value; show(); } }, [["rect", "rect."], ["round", "rond"], ["oval", "ovale"]].map(([k, l]) => el("option", { value: k, selected: (p.shape || "rect") === k }, l))),
      el("select", { onChange: (e) => { if (e.target.value === "bottom") p.layer = "bottom"; else delete p.layer; show(); } }, [["top", "dessus"], ["bottom", "dessous"]].map(([k, l]) => el("option", { value: k, selected: (p.layer || "top") === k }, l))),
      el("button", { type: "button", class: "icon-btn", "aria-label": `Retirer la pastille ${p.n}`, onClick: () => { d.pads.splice(i, 1); rows(); show(); } }, "×"))));
  r.append(el("div", { class: "side-head" }, el("h2", null, libUi.editing ? `Modifier ${libUi.editing}` : "Dessiner une empreinte"), badge("à la main", "neutral")),
    section("Nom", el("input", { type: "text", value: d.name, spellcheck: false, style: { width: "100%" }, disabled: !!libUi.editing, onInput: (e) => { d.name = e.target.value.trim(); } })),
    section("Corps et zone d'occupation (mm)", el("div", { class: "form-row" }, ...[0, 1, 2].map((i) => el("label", { class: "field" }, el("span", { class: "field-label" }, ["Largeur", "Profondeur", "Hauteur"][i]), numIn(d.body = d.body || [0, 0, 0], i)))),
      el("div", { class: "form-row" }, ...[0, 1].map((i) => el("label", { class: "field" }, el("span", { class: "field-label" }, ["Occupation, largeur", "Occupation, profondeur"][i]), numIn(d.courtyard = d.courtyard || [0, 0], i))))),
    section(`Pastilles (${d.pads.length})`, list, el("div", { class: "form-actions", style: { justifyContent: "flex-start" } }, btn("Pastille", () => { const last = d.pads[d.pads.length - 1] || { x: 0, y: 0, w: 1, h: 1 }; d.pads.push({ ...clone(last), n: String(d.pads.length + 1), x: (last.x || 0) + Math.max(1, last.w + 0.5) }); rows(); show(); }, { small: true, icon: "plus" })),
      el("p", { class: "muted small" }, "mm, origine au centre du boîtier, Y vers le haut ; un perçage fait une pastille traversante ; « dessous » : une pastille de l'autre face.")),
    section("Ce qui cloche", msgs),
    el("div", { class: "form-actions", style: { justifyContent: "flex-start", flexWrap: "wrap" } },
      btn(libUi.editing ? "Enregistrer" : "Ajouter à la bibliothèque", () => { try { const name = d.name; store.commit(`Bibliothèque du projet : empreinte ${name} ${libUi.editing ? "modifiée" : "dessinée"}`, (p) => { putFootprint(p, { ...clone(d), mount: d.pads.some((q) => q.drill > 0) ? "tht" : "smd" }, { how: "drawn" }); }, { library: true }); libUi.mode = null; libUi.editing = null; libUi.draft = null; libUi.pick = { section: "footprints", key: name }; toast(`${name} : empreinte enregistrée ; les cartes qui s'en servent suivent.`, "success"); } catch (e) { toast(e.message, "error", 7000); } }, { primary: true, icon: "check" }),
      btn("Annuler", () => { libUi.mode = null; libUi.editing = null; libUi.draft = null; ctx.redraw(); }, { small: true })));
  rows(); show();
  return () => { if (V) V.destroy(); };
}

/** IMPORT : a .kicad_mod or a .json ; what was read, what was not, then one step. */
function importFile(ctx, file) {
  file.text().then((text) => {
    let res; try { res = readFootprintFile(file.name, text); } catch (e) { toast(`${file.name} : ${e.message}`, "error", 8000); return; }
    const fp = res.fp, exists = !!libraryOf(store.project).footprints[fp.name], st = {}, cf = compForm(st, /^(R|C|L)_/.test(fp.name) ? "resistor" : "connector", () => fp.name), host = el("div", { style: { position: "relative", height: "260px", border: "1px solid var(--line, #ddd)", borderRadius: "6px" } });
    const m = modal(`Importer ${file.name}`, [host, el("p", { class: "small" }, `${fp.name} — ${fp.pads.length} pastilles, ${fp.mount === "tht" ? "traversante" : "CMS"}.${exists ? " Une empreinte de ce nom est déjà dans la bibliothèque : elle sera remplacée (Ctrl + Z pour revenir)." : ""}`),
      ...res.warnings.map((t) => hint(t, "warn")), ...res.notes.map((t) => el("p", { class: "muted small" }, t)), ...footprintProblems(fp).filter((p) => p.level === "error").map((p) => hint(p.text, "warn")), cf.node,
      el("div", { class: "form-actions" }, btn("Annuler", () => m.close()), btn("Ajouter à la bibliothèque", () => { try { addAll(ctx, fp, { comp: cf.get(), place: false, source: { how: /\.kicad_mod$/i.test(file.name) ? "kicad" : "json", file: file.name } }); m.close(); } catch (e) { toast(e.message, "error", 7000); } }, { primary: true, icon: "library" }))], { wide: true });
    requestAnimationFrame(() => preview(host, fp));
  });
}

/** The actions at the head of the library : generate, draw, import. */
function actions(ctx) {
  const input = el("input", { type: "file", accept: ".kicad_mod,.json", hidden: true, "data-fp-import": "", onChange: (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ""; if (f) importFile(ctx, f); } });
  return el("div", { class: "side-actions", style: { display: "flex", flexWrap: "wrap", gap: ".3rem" } },
    btn("Générer une empreinte", () => { libUi.mode = "gen"; ctx.redraw(); }, { primary: libUi.mode !== "gen", small: true, icon: "sparkle", tip: "D'après les cotes d'un boîtier : barrette, chip, SOIC, QFP, QFN, SOT, SMA, électrolytique, quartz" }),
    btn("Dessiner", () => { libUi.mode = "edit"; libUi.editing = null; libUi.draft = null; ctx.redraw(); }, { small: true, icon: "edit", tip: "Pastille par pastille" }),
    btn("Importer", () => input.click(), { small: true, icon: "export", tip: "Une empreinte KiCad (.kicad_mod) ou JSON" }), input);
}
/** Takes the centre and the right panel when an empreinte is being made ; false otherwise. */
function makerView(ctx, panes) {
  if (libUi.mode === "gen") { panes.cleanup = generator(ctx, panes); return true; }
  if (libUi.mode === "edit") { panes.cleanup = editor(ctx, panes); return true; }
  return false;
}
/** Opens the editor on a land pattern of the project. */
export function editFootprint(ctx, name) { const fp = libraryOf(store.project).footprints[name]; if (!fp) return; libUi.mode = "edit"; libUi.editing = name; libUi.draft = clone(fp); ctx.redraw(); }
export const FOOTPRINT_UI = { actions, editor: makerView };
/** Components of the project whose land pattern is the one named. */
export const usersOf = (name) => Object.entries(projectComponents(store.project).lib).filter(([, c]) => c.package === name).map(([id]) => id);
