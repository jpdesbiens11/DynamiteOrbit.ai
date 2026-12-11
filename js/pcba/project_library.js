/* DynamiteOrbit.ai — PCBA: the library of the PROJECT (JP, 5 décembre 2026 : « permettre la bonification de la dB de compos et fonctions PCBA
   avec ce qui arrive d'un projet, car pour l'instant on est gelés avec les trucs builtin simples »). What a project learns — a land pattern, a
   component bought by its maker part number, a block written as data — stays in the project, shared by all its boards :

   project.library = {
     components: { <id>: spec },          // a spec as in library_parts.js : { id, kind, name, package, pins, desc, ratings, price, mpn, maker, lcsc, jlc, source }
     footprints: { <name>: footprint },   // { name, mount: "smd" | "tht", desc, pads: [{ n, x, y, w, h, shape, drill, plated, layer, paste, mask }],
                                          //   body: [w, h, z], courtyard: [w, h], pin1: [x, y], model: { series | step }, gen: { family, … }, source }
     blocks:     { <id>: template } }     // a block written as data (pcba/data_blocks.js)

   Every entry says where it comes from (`source` : { how: "drawn" | "generated" | "kicad" | "json" | "board" | "ai" | "import:<tool>", by, at, file,
   url, note }). A board stays self-contained : a project component it uses is COPIED into board.library, marked `from: "project"`, and follows
   the project library in the step that changes it (syncBoardLibraries, a hook of main.js) — a frozen revision, a fabrication package, a board sent
   to an AI keep what they need. The library is out of the restore points (core/history.js SKIP) : going back to a point takes no footprint away.
   Merged entry by entry when a teammate's file, a branch or an iteration of Claude is read (mergeLibrary) : a new entry comes in, the latest
   edit of an entry stands, nothing is erased. The know-how of a project stays in the project : it enters the library of the platform only through
   a platform session, made generic. */

import { LIBRARY, makeComponent, checkComponent } from "./library.js";
import { footprint } from "./footprints.js";
import { uidFor, asOrigin } from "../core/uid.js";

const clone = (x) => JSON.parse(JSON.stringify(x));
const SECTIONS = ["components", "footprints", "blocks"];
/** The library of a project, every section present (never null). */
export function libraryOf(project) {
  const L = (project && project.library) || {};
  return { components: L.components || {}, footprints: L.footprints || {}, blocks: L.blocks || {} };
}
/** The land patterns of the project, by name. */
export const projectFootprints = (project) => libraryOf(project).footprints;
/** A land pattern by name : the project's first, then the built-in ones ; null when neither knows it. */
export function footprintFor(project, name) {
  const own = projectFootprints(project)[name];
  if (own) return { pads: own.pads || [], body: own.body, courtyard: own.courtyard, own: true };
  const fp = footprint(name); return fp ? { ...fp, own: false } : null;
}
/** A component spec of the project, resolved with the project land patterns (makeComponent) and marked as coming from the project. */
export function resolveSpec(project, spec) {
  const c = makeComponent(spec, projectFootprints(project));
  return { ...c, from: "project", ...(spec.source ? { source: clone(spec.source) } : {}) };
}
/** Every component of the project, resolved : { lib: { id: component }, problems: [{ id, text }] } — a spec whose land pattern is unknown is a problem, not a crash. */
export function projectComponents(project) {
  const lib = {}, problems = [];
  for (const [id, spec] of Object.entries(libraryOf(project).components)) {
    try { const c = resolveSpec(project, { ...spec, id }); lib[id] = c; for (const t of checkComponent(c)) problems.push({ id, text: t }); }
    catch (e) { problems.push({ id, text: e.message }); }
  }
  return { lib, problems };
}
/** The library a board of this project sees : the trade library, then the project's components over it (a board's own still win, model.js libraryOf). */
export const projectLibrary = (project, base = LIBRARY) => ({ ...base, ...projectComponents(project).lib });

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Copies into each board the project components its parts use, and keeps the copies equal to the project library. A board's OWN component
    (no `from`) of the same id is left alone : the board chose it. Returns the ids of the boards changed. Pure on the project it is given. */
export function syncBoardLibraries(project) {
  const P = projectComponents(project).lib, fps = projectFootprints(project), changed = [];
  if (!Object.keys(P).length && !Object.keys(fps).length) return changed;
  for (const b of project.boards || []) {
    let touched = false;
    /* a board's own component that only named its package (an answer of an AI) gets its pads once the project knows that land pattern */
    for (const [id, c] of Object.entries(b.library || {})) if (!(Array.isArray(c.pads) && c.pads.length) && c.package && fps[c.package]) { try { b.library = { ...b.library, [id]: makeComponent({ ...c, id }, fps) }; touched = true; } catch (e) { /* stays as it is : its ERC says so */ } }
    for (const id of new Set((b.parts || []).map((p) => p.comp))) {
      const mine = P[id], cur = (b.library || {})[id];
      if (!mine || (cur && cur.from !== "project") || (cur && same(cur, mine))) continue;
      b.library = { ...(b.library || {}), [id]: clone(mine) }; touched = true;
    }
    if (touched) changed.push(b.id);
  }
  return changed;
}

/* who made an entry, in the words of core/uid.js (auto · ia · humain · externe:<outil>), from how it was made */
const ORIGIN_OF = { drawn: "humain", board: "humain", generated: "auto", ai: "ia", kicad: "externe:KiCad", json: "externe:JSON" };
const originFor = (how) => asOrigin(ORIGIN_OF[how] || (String(how || "").startsWith("import:") ? `externe:${String(how).slice(7)}` : "humain")) || "humain";
const stamp = (entry, src) => { const source = { ...(entry.source || {}), ...(src || {}), at: (src && src.at) || (entry.source && entry.source.at) || new Date().toISOString() }; return { ...entry, source, origin: entry.origin || originFor(source.how) }; };
function put(project, section, key, entry, src) {
  project.library = { ...libraryOf(project), ...(project.library || {}) };
  for (const s of SECTIONS) project.library[s] = { ...(project.library[s] || {}) };
  const prev = project.library[section][key];
  project.library[section][key] = { ...stamp(clone(entry), src), uid: entry.uid || (prev && prev.uid) || uidFor(`library:${section}:${key}`) };      // the stable identifier of core/uid.js : the exchange package and a 3-way re-import find the entry by it
  return key;
}
/** Adds or replaces a land pattern of the project (by its name). */
export function putFootprint(project, fp, src) {
  const name = String(fp.name || "").trim(); if (!name) throw new Error("Une empreinte a besoin d'un nom.");
  const bad = footprintProblems({ ...fp, name }).filter((p) => p.level === "error");
  if (bad.length) throw new Error(`Empreinte « ${name} » : ${bad.map((p) => p.text).join(" ")}`);
  return put(project, "footprints", name, { ...fp, name }, src);
}
/** Adds or replaces a component of the project (by its id) ; its land pattern must be known (project or built-in). */
export function putComponent(project, spec, src) {
  const id = String(spec.id || "").trim(); if (!id) throw new Error("Un composant a besoin d'un identifiant.");
  if (!(Array.isArray(spec.pads) && spec.pads.length) && !footprintFor(project, spec.package)) throw new Error(`Boîtier inconnu « ${spec.package} » : créez ou importez d'abord son empreinte.`);
  return put(project, "components", id, { ...spec, id }, src);
}
/** Adds or replaces a block written as data. */
export function putBlock(project, tpl, src) { const id = String(tpl.id || "").trim(); if (!id) throw new Error("Un bloc a besoin d'un identifiant."); return put(project, "blocks", id, { ...tpl, id }, src); }
/** Where each entry is used : components → boards, footprints → components (project and boards). */
export function libraryUses(project) {
  const L = libraryOf(project), comps = {}, fps = {};
  for (const b of project.boards || []) for (const p of b.parts || []) if (L.components[p.comp]) (comps[p.comp] = comps[p.comp] || new Set()).add(b.id);
  for (const [id, c] of Object.entries(L.components)) if (L.footprints[c.package]) (fps[c.package] = fps[c.package] || new Set()).add(id);
  for (const b of project.boards || []) for (const [id, c] of Object.entries(b.library || {})) if (L.footprints[c.package] && c.from !== "project") (fps[c.package] = fps[c.package] || new Set()).add(`${b.id}:${id}`);
  const list = (m) => Object.fromEntries(Object.entries(m).map(([k, s]) => [k, [...s].sort()]));
  return { components: list(comps), footprints: list(fps) };
}
/** Removes an entry. A component used by a board stays on that board (its copy becomes the board's own) ; a land pattern a component uses is refused. */
export function dropEntry(project, section, key) {
  const L = libraryOf(project), U = libraryUses(project);
  if (!L[section] || !L[section][key]) return false;
  if (section === "footprints" && (U.footprints[key] || []).length) throw new Error(`L'empreinte « ${key} » sert encore à ${U.footprints[key].join(", ")}.`);
  if (section === "components") for (const b of project.boards || []) { const c = (b.library || {})[key]; if (c && c.from === "project") { const { from, ...own } = c; b.library[key] = own; } }
  const next = { ...L[section] }; delete next[key];
  project.library = { ...L, [section]: next };
  return true;
}
/** A board component made a project component : its land pattern comes too, under its package name, when the project and the built-in table
    do not know it. One function for « Mettre dans la bibliothèque du projet ». Returns { id, footprint } (footprint : the name added, or null). */
export function promoteComponent(project, board, id, by = "") {
  const def = (board.library || {})[id]; if (!def) throw new Error(`${id} n'est pas un composant propre à la carte ${board.id}.`);
  const at = new Date().toISOString(), src = { how: "board", by, at, note: `Repris de la carte ${board.id}` };
  let fpName = null;
  if (!footprintFor(project, def.package)) { fpName = def.package || `${id}-FP`; putFootprint(project, { name: fpName, mount: (def.pads || []).some((p) => p.drill > 0) ? "tht" : "smd", pads: def.pads, body: def.body, courtyard: def.courtyard }, src); }
  const { pads, courtyard, from, ...spec } = def;
  putComponent(project, { ...spec, package: fpName || def.package }, src);
  const c = board.library[id]; board.library[id] = { ...c, from: "project" };
  return { id, footprint: fpName };
}

/** What is wrong with a land pattern, in plain French : [{ level: "error" | "warn", text }] — an error stops its use. */
export function footprintProblems(fp) {
  const out = [], pads = fp.pads || [], say = (level, text) => out.push({ level, text });
  if (!String(fp.name || "").trim()) say("error", "Nom manquant.");
  if (!pads.length) say("error", "Aucune pastille.");
  for (const p of pads) {
    if (!(p.w > 0 && p.h > 0)) say("error", `Pastille ${p.n} : largeur et hauteur doivent être positives.`);
    if (!Number.isFinite(+p.x) || !Number.isFinite(+p.y)) say("error", `Pastille ${p.n} : position manquante.`);
    if (p.plated === false) { if (p.drill > 0 && p.drill > Math.max(p.w, p.h) + 1e-9) say("warn", `Pastille ${p.n} : trou non métallisé plus grand que sa pastille.`); }      // a bare hole has no ring : its pad may be the hole itself
    else if (p.drill > 0 && p.drill >= Math.min(p.w, p.h)) say("error", `Pastille ${p.n} : le perçage (${p.drill} mm) est plus grand que la pastille.`);
    else if (p.drill > 0 && (Math.min(p.w, p.h) - p.drill) / 2 < 0.15) say("warn", `Pastille ${p.n} : couronne de moins de 0,15 mm autour du perçage.`);
    if (!["rect", "round", "oval", undefined].includes(p.shape)) say("warn", `Pastille ${p.n} : forme « ${p.shape} » lue comme un rectangle.`);
  }
  for (let i = 0; i < pads.length; i++) for (let j = i + 1; j < pads.length; j++) {
    const a = pads[i], b = pads[j];
    if (String(a.n) !== String(b.n) && Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2) say("error", `Les pastilles ${a.n} et ${b.n} se recouvrent.`);
  }
  if (!Array.isArray(fp.body) || !(fp.body[0] > 0 && fp.body[1] > 0 && fp.body[2] > 0)) say("warn", "Encombrement du boîtier (largeur, profondeur, hauteur) manquant : la vue 3D et le placement le supposent.");
  if (pads.length) {
    const xs = pads.flatMap((p) => [p.x - p.w / 2, p.x + p.w / 2]), ys = pads.flatMap((p) => [p.y - p.h / 2, p.y + p.h / 2]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), c = fp.courtyard;
    if (!Array.isArray(c) || !(c[0] > 0 && c[1] > 0)) say("warn", "Zone d'occupation (courtyard) manquante : elle sera prise à 0,25 mm autour des pastilles et du corps.");
    else if (c[0] + 1e-6 < w || c[1] + 1e-6 < h) say("warn", `La zone d'occupation (${c[0]} × ${c[1]} mm) ne couvre pas les pastilles (${Math.round(w * 100) / 100} × ${Math.round(h * 100) / 100} mm).`);
  }
  if (pads.length > 2 && !pads.some((p) => String(p.n) === "1" || /^A1$/i.test(String(p.n)))) say("warn", "Aucune pastille « 1 » : la broche 1 ne pourra pas être marquée.");
  return out;
}
/** A courtyard that covers the pads and the body, with a margin (IPC-7351 usage : 0.25 mm for level B). */
export function courtyardOf(pads, body, margin = 0.25) {
  const xs = pads.flatMap((p) => [Math.abs(p.x) + p.w / 2]), ys = pads.flatMap((p) => [Math.abs(p.y) + p.h / 2]);
  const hw = Math.max(0, ...xs, body ? body[0] / 2 : 0), hh = Math.max(0, ...ys, body ? body[1] / 2 : 0), r = (v) => Math.round(v * 100) / 100;
  return [r(2 * (hw + margin)), r(2 * (hh + margin))];
}

/** Two libraries into one : a new entry comes in, the latest edit of an entry (source.at) stands, nothing is erased.
    → { library, added: ["components/ID", …], changed: […], kept: […] (the same key, ours newer or equal) } */
export function mergeLibrary(mine, theirs) {
  const out = { components: {}, footprints: {}, blocks: {} }, added = [], changed = [], kept = [];
  for (const s of SECTIONS) {
    Object.assign(out[s], clone(((mine || {})[s]) || {}));
    for (const [k, t] of Object.entries(((theirs || {})[s]) || {})) {
      const m = out[s][k];
      if (!m) { out[s][k] = clone(t); added.push(`${s}/${k}`); continue; }
      if (same(m, t)) continue;
      if (String((t.source || {}).at || "") > String((m.source || {}).at || "")) { out[s][k] = clone(t); changed.push(`${s}/${k}`); } else kept.push(`${s}/${k}`);
    }
  }
  return { library: out, added, changed, kept };
}
/** Number of entries, by section. */
export const libraryCounts = (project) => { const L = libraryOf(project); return { components: Object.keys(L.components).length, footprints: Object.keys(L.footprints).length, blocks: Object.keys(L.blocks).length }; };

/** What the Guide says of the library of a project, in the four levels of the PCBA guide (error, todo, warn, tip) and the classic view that settles it. */
export function libraryGuide(project) {
  const out = [], L = libraryOf(project);
  for (const [name, fp] of Object.entries(L.footprints)) for (const p of footprintProblems(fp)) out.push({ level: p.level === "error" ? "error" : "warn", text: `Bibliothèque — empreinte ${name} : ${p.text}`, step: "biblio", key: `fp:${name}` });
  for (const p of projectComponents(project).problems) out.push({ level: "error", text: `Bibliothèque — composant ${p.id} : ${p.text}`, step: "biblio", key: `comp:${p.id}` });
  for (const [id, c] of Object.entries(L.components)) if (!c.mpn || !c.lcsc) out.push({ level: "todo", text: `Bibliothèque — composant ${id} : ${!c.mpn ? "référence du fabricant (MPN)" : ""}${!c.mpn && !c.lcsc ? " et " : ""}${!c.lcsc ? "numéro LCSC" : ""} à entrer pour qu'il s'achète.`, step: "biblio", key: `comp:${id}` });
  return out;
}
/** The components a board document names and nobody knows — in the board, the project or the trade library — and the land patterns its own
    components name and nobody knows. An answer that names them is not refused whole : the preview offers to create or import each one.
    → { parts: [{ ref, comp }], packages: [{ comp, package }] } */
export function missingIn(project, doc) {
  const own = doc.library || {}, P = projectComponents(project).lib, parts = [], packages = [];
  for (const [id, c] of Object.entries(own)) if (!(Array.isArray(c.pads) && c.pads.length) && c.package && !footprintFor(project, c.package)) packages.push({ comp: id, package: c.package });
  for (const p of doc.parts || []) if (!own[p.comp] && !P[p.comp] && !LIBRARY[p.comp]) parts.push({ ref: p.ref, comp: p.comp });
  return { parts, packages };
}
/** Resolves the components a board document carries without their pads (an answer that only names a package) against the project land patterns ;
    those still unknown are left as they are and listed. → { doc, unknown: [{ comp, package }] } */
export function completeBoardLibrary(project, doc) {
  const next = clone(doc), unknown = [];
  for (const [id, c] of Object.entries(next.library || {})) {
    if (Array.isArray(c.pads) && c.pads.length) continue;
    if (!c.package || !footprintFor(project, c.package)) { unknown.push({ comp: id, package: c.package || "" }); continue; }
    next.library[id] = makeComponent({ ...c, id }, projectFootprints(project));
  }
  return { doc: next, unknown };
}
const HOW = { drawn: "dessinée à l'écran", generated: "générée (calcul nominal, cibles de soudure de PCB Libraries)", kicad: "importée d'un .kicad_mod", json: "importée d'un fichier JSON", board: "reprise d'une carte", ai: "rendue par une IA, à vérifier" };
/** How an entry was made, in words. */
export const sourceWords = (src) => { const s = src || {}, h = String(s.how || ""); return `${HOW[h] || (h.startsWith("import:") ? `importée de ${h.slice(7)}` : h || "—")}${s.by ? `, ${s.by}` : ""}${s.at ? `, ${String(s.at).slice(0, 10)}` : ""}`; };
/** The rows of the report : [entry, kind, package or pads, purchase, origin]. */
export function libraryRows(project) {
  const L = libraryOf(project), out = [];
  for (const [id, c] of Object.entries(L.components)) out.push([id, `Composant — ${c.name || c.kind || ""}`, c.package || "—", c.mpn ? `${c.maker ? `${c.maker} ` : ""}${c.mpn}${c.lcsc ? ` · LCSC ${c.lcsc}` : ""}${c.jlc ? ` (${c.jlc})` : ""}` : "MPN à entrer", sourceWords(c.source)]);
  for (const [name, fp] of Object.entries(L.footprints)) out.push([name, `Empreinte ${fp.mount === "tht" ? "traversante" : "CMS"}`, `${(fp.pads || []).length} pastilles`, "—", sourceWords(fp.source)]);
  for (const [id, b] of Object.entries(L.blocks)) out.push([id, `Bloc — ${b.name || ""}`, `${(b.parts || []).length} composants`, "—", sourceWords(b.source)]);
  return out;
}
