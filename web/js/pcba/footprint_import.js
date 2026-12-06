/* DynamiteOrbit.ai — PCBA: a land pattern read from a file made elsewhere, into the format of the project library (pcba/project_library.js).
   Two formats :
   - KiCad's footprint file (.kicad_mod, an s-expression read by pcba/sexpr.js, the grammar KiCad publishes — KiCad 5 « module » and 6 to 9 « footprint ») : the pads (number, kind smd /
     thru_hole / np_thru_hole, shape, position, rotation, size, drill, copper layers, paste and mask), the courtyard (F.CrtYd), the body outline
     (F.Fab), the description, the 3D model named. KiCad's Y axis points DOWN : it is turned up here. What is not read is said (a custom pad, a
     rotation that is not a quarter turn, a model file : named, not loaded) ;
   - a JSON land pattern : { name, kind, mount, pitch, rows, cols, pins: [{ number, x, y, pad: { shape, w, h, drill }, layer }],
     body: { w, h, height }, courtyard: { w, h } | [w, h] } — or the format of the library itself ({ name, pads: [{ n, x, y, w, h, … }] }).
   → { fp, notes: [plain French], warnings: [plain French] } ; throws with a French message when nothing can be read. Pure. */

import { courtyardOf } from "./project_library.js";
import { parseSexpr, kids, kid, atom, num, atoms, isList, pieces, piecePoints, layerOf } from "./sexpr.js";

const r3 = (v) => Math.round(v * 1000) / 1000, r4 = (v) => Math.round(v * 10000) / 10000, r6 = (v) => Math.round(v * 1e6) / 1e6;
const mod360 = (a) => r6(((a % 360) + 360) % 360);
/** An s-expression into nested arrays — the one reader of the KiCad files (pcba/sexpr.js, shared with the board import) : the first top list. */
export const sexpr = (text) => { const top = parseSexpr(text); if (!top.length) throw new Error("Fichier KiCad vide."); return top[0]; };
const head = (x) => (Array.isArray(x) ? x[0] : null);
const nums = (x) => (x || []).slice(1).map(Number).filter(Number.isFinite);
const layersOf = (x) => { const l = kid(x, "layers"); return l ? atoms(l).map(String) : []; };
const SHAPES = { rect: "rect", roundrect: "rect", trapezoid: "rect", chamfered_rect: "rect", circle: "round", oval: "oval", custom: "rect" };
const GRAPHICS = ["fp_line", "fp_arc", "fp_circle", "fp_rect", "fp_poly"];

/** THE reader of a KiCad footprint — a .kicad_mod (KiCad 5 « module », 6 to 9 « footprint ») and a (footprint …) of a .kicad_pcb, which
    have the same grammar — IN ITS OWN FRAME : KiCad's millimetres, Y DOWN as written, each pad at its place in the footprint with its EXACT
    angle relative to the footprint. o.fpAngle : the rotation of the footprint on its board — a board file of KiCad 6+ writes the angle of a
    pad with the footprint's rotation included, and it is taken off here ; 0 for a .kicad_mod. A pad without a number is named MP1, MP2…
    (a mounting pad, as KiCad's libraries name them). The board import (pcba/kicad_pcb.js) keeps from it only the placement (where, which
    face, which net) ; the library (fromKicadMod) turns it into a land pattern (libraryFootprint). Pure.
    → { name, descr, attrs, ref, value, fields, model, pads: [{ n, kind, shape, at, angle, w, h, drill, slot, offset, layers, rr, prop, pin,
        type, mask, node }], graphics: { courtyard, fab, edges }: the graphic items of each layer, silk (a count), warnings, notes } */
export function kicadFootprintNode(F, o = {}) {
  if (!["footprint", "module"].includes(head(F))) throw new Error("Ce n'est pas une empreinte KiCad (« footprint » ou « module » attendu en tête du fichier).");
  const fpAngle = +o.fpAngle || 0, notes = [], warnings = [], pads = [];
  const name = !isList(F[1]) && F[1] !== undefined && F[1] !== "locked" && F[1] !== "placed" ? String(F[1]) : "";
  let mp = 0, custom = 0;
  for (const P of kids(F, "pad")) {
    const n0 = String(P[1] ?? ""), kind = String(P[2] || "smd"), shape = String(P[3] || "rect"), at = nums(kid(P, "at")), size = nums(kid(P, "size"));
    let w = size[0] || 0, h = size[1] || size[0] || 0, drill = 0, slot = null, offset = false;
    const prim = shape === "custom" ? kid(P, "primitives") : null;
    if (prim) { custom++; const pts = piecePoints(kids(prim, ["gr_line", "gr_arc", "gr_circle", "gr_rect", "gr_poly"]).flatMap((g) => pieces(g, (q) => q))); if (pts.length) { w = Math.max(w, 2 * Math.max(...pts.map((q) => Math.abs(q[0])))); h = Math.max(h, 2 * Math.max(...pts.map((q) => Math.abs(q[1])))); } }
    const dr = kid(P, "drill");
    if (dr) { const a = atoms(dr), oval = a[0] === "oval", v = a.filter((x) => x !== "oval").map(Number).filter(Number.isFinite); drill = v[0] || 0; if (oval && v[1] && Math.abs(v[1] - v[0]) > 1e-6) { slot = [v[0], v[1]]; drill = Math.min(v[0], v[1]); } offset = !!kid(dr, "offset"); }
    pads.push({ n: n0 || `MP${++mp}`, kind, shape, at: [at[0] || 0, at[1] || 0], angle: mod360((at[2] || 0) - fpAngle), w, h, drill, slot, offset, layers: layersOf(P),
      rr: num(P, "roundrect_rratio", 1, null), prop: atom(P, "property") || "", pin: atom(P, "pinfunction"), type: atom(P, "pintype"), mask: num(P, "solder_mask_margin", 1, null), node: P });
  }
  if (mp) notes.push(`${mp} pastille(s) sans numéro (fixation) : nommée(s) MP1, MP2… ; elle(s) ne se relie(nt) à aucun net.`);
  if (custom) warnings.push(`${custom} pastille(s) de forme libre (« custom ») : décrite(s) par le rectangle qui contient leurs primitives — à vérifier.`);
  const gr = kids(F, GRAPHICS), on = (re) => gr.filter((g) => re.test(String(layerOf(g))));
  const prop = (key) => { const p = kids(F, "property").find((q) => String(q[1]).toLowerCase() === key); if (p) return String(p[2] ?? ""); const t = kids(F, "fp_text").find((q) => q[1] === key); return t ? String(t[2] ?? "") : null; };
  const fields = {}; for (const p of kids(F, "property")) if (!/^(reference|value|footprint|datasheet|description|sheetname|sheetfile|ki_description|ki_keywords|ki_fp_filters)$/i.test(String(p[1]))) fields[String(p[1])] = String(p[2] ?? "");
  const model = kid(F, "model"), attr = kid(F, "attr"), descr = kid(F, "descr");
  return { name, descr: descr ? String(descr[1]) : "", attrs: attr ? atoms(attr).map(String) : [], ref: prop("reference"), value: prop("value"), fields, model: model ? String(model[1] || "") : null, pads,
    graphics: { courtyard: on(/CrtYd|Courtyard/), fab: on(/Fab/), edges: on(/^Edge\.Cuts$/) }, silk: on(/SilkS|Silkscreen/).length, warnings, notes };
}

/** A footprint as the reader gives it → a land pattern of the project library — THE one conversion, so that a footprint read from a .kicad_mod
    and the same footprint brought by a board give the same entry : the origin at the centre of its courtyard (else of its body, else of its
    pads), as the board import centres its parts (ecad.js) ; Y up ; a quarter turn swaps the size ; a pad turned by another angle keeps the
    rectangle that holds it (a land pattern of the platform has no pad angle) and its exact angle in `angle`, said. */
export function libraryFootprint(geo, o = {}) {
  const notes = [...geo.notes], warnings = [...geo.warnings], up = (q) => [q[0], -q[1]], loc = (g) => piecePoints(pieces(g, up));
  let odd = 0;
  const raw = geo.pads.map((p) => {
    const a = mod360(p.angle), quarter = Math.abs(a % 90) < 1e-6 || Math.abs((a % 90) - 90) < 1e-6, roundish = p.shape === "circle" || (p.shape === "oval" && Math.abs(p.w - p.h) < 1e-9);
    let w = p.w, h = p.h;
    if (quarter && Math.round(a / 90) % 2 === 1) [w, h] = [h, w];
    else if (!quarter && !roundish) { const t = (a * Math.PI) / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)); [w, h] = [w * c + h * s, w * s + h * c]; odd++; }
    return { p, x: p.at[0], y: -p.at[1], w, h, a: quarter ? null : a };
  });
  if (!raw.length) throw new Error("Aucune pastille dans ce fichier.");
  const box = (pts) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  const crtPts = geo.graphics.courtyard.flatMap(loc), fabPts = geo.graphics.fab.flatMap(loc), padBox = box(raw.flatMap((q) => [[q.x - q.w / 2, q.y - q.h / 2], [q.x + q.w / 2, q.y + q.h / 2]]));
  const cb = crtPts.length ? box(crtPts) : fabPts.length ? box(fabPts) : padBox, c = [(cb[0] + cb[2]) / 2, (cb[1] + cb[3]) / 2];
  const pads = raw.map(({ p, x, y, w, h, a }) => {
    const pad = { n: p.n, x: r4(x - c[0]), y: r4(y - c[1]), w: r4(w), h: r4(h), shape: SHAPES[p.shape] || "rect" };
    if (a !== null && !(p.shape === "circle")) pad.angle = r3(a);
    if (p.kind !== "smd" && p.drill > 0) pad.drill = r3(p.drill);
    if (p.kind === "np_thru_hole") { pad.plated = false; if (!(pad.drill > 0)) pad.drill = r3(Math.min(pad.w, pad.h)); }
    if (p.slot) warnings.push(`Pastille ${p.n} : perçage oblong (${p.slot.join(" × ")} mm) — gardé comme un trou rond de ${pad.drill} mm.`);
    if (p.kind === "smd" && p.layers.some((l) => /^B\.Cu$/.test(l)) && !p.layers.some((l) => /^F\.Cu$/.test(l))) pad.layer = "bottom";
    if (p.kind === "smd" && !p.layers.some((l) => /Paste$/.test(l))) pad.paste = false;
    if (p.mask !== null) pad.mask = r3(p.mask);
    if (p.kind === "connect") { pad.paste = false; notes.push(`Pastille ${p.n} : contact sans soudure (« connect ») — gardée sans pâte.`); }
    return pad;
  });
  if (odd) warnings.push(`${odd} pastille(s) tournée(s) d'un angle qui n'est pas un quart de tour : décrite(s) par le rectangle qui les contient, leur angle exact gardé (« angle ») — à vérifier.`);
  const fb = fabPts.length ? box(fabPts) : null, crt = crtPts.length ? box(crtPts) : null;
  const mount = pads.some((p) => p.drill > 0 && p.plated !== false) ? "tht" : "smd";
  const fp = { name: geo.name || o.name || "EMPREINTE", mount, desc: geo.descr, pads, body: fb ? [r3(fb[2] - fb[0]), r3(fb[3] - fb[1]), 1] : null, courtyard: crt ? [r3(crt[2] - crt[0]), r3(crt[3] - crt[1])] : null };
  if (!fb) warnings.push("Aucun contour de corps (F.Fab) : l'encombrement du boîtier est à entrer.");
  else { fp.zGuess = true; notes.push("Hauteur du corps inconnue dans le fichier : 1 mm, à corriger (la vue 3D et l'isolation la lisent)."); }
  if (!fp.courtyard) { fp.courtyard = courtyardOf(pads, fp.body); notes.push("Aucune zone d'occupation (F.CrtYd) : prise à 0,25 mm autour des pastilles et du corps."); }
  if (Math.hypot(c[0], c[1]) > 1e-6) notes.push(`Origine ramenée au centre de la zone d'occupation (${r3(c[0])} ; ${r3(c[1])} mm de l'origine du fichier), comme la carte importée centre ses composants.`);
  if (geo.model) { fp.model = { step: geo.model }; notes.push(`Modèle 3D nommé, non chargé : ${geo.model.split("/").pop()}.`); }
  if (geo.attrs.includes("through_hole") && mount !== "tht") notes.push("Le fichier se dit traversant, mais aucune pastille n'est percée et métallisée.");
  return { fp, notes, warnings };
}

/** A KiCad footprint file into a land pattern. */
export function fromKicadMod(text, fileName = "") {
  const geo = kicadFootprintNode(sexpr(text));
  if (!geo.name) geo.name = fileName.replace(/\.kicad_mod$/i, "") || "EMPREINTE";
  return libraryFootprint(geo);
}

/** A JSON land pattern (the format of the brief, or the library's own) into a land pattern. */
export function fromFootprintJson(doc) {
  const d = typeof doc === "string" ? JSON.parse(doc) : doc, notes = [], warnings = [];
  if (!d || typeof d !== "object") throw new Error("Fichier JSON vide.");
  const name = String(d.name || d.id || "").trim(); if (!name) throw new Error("L'empreinte n'a pas de nom (« name »).");
  const list = Array.isArray(d.pads) ? d.pads : Array.isArray(d.pins) ? d.pins : [];
  if (!list.length) throw new Error("Aucune pastille (« pins » ou « pads »).");
  const pads = list.map((p, i) => {
    const pd = p.pad || p, n = String(p.number ?? p.n ?? i + 1), out = { n, x: r3(+p.x || 0), y: r3(+p.y || 0), w: r3(+(pd.w ?? pd.width) || 0), h: r3(+(pd.h ?? pd.height ?? pd.w) || 0), shape: { circle: "round", round: "round", oval: "oval", obround: "oval" }[pd.shape] || "rect" };
    const drill = +(pd.drill ?? p.drill) || 0; if (drill > 0) out.drill = r3(drill);
    if ((p.layer || pd.layer) === "bottom") out.layer = "bottom";
    if (pd.paste === false) out.paste = false;
    return out;
  });
  const b = d.body, c = d.courtyard;
  const body = Array.isArray(b) ? b.map(Number) : b && typeof b === "object" ? [+b.w || 0, +b.h || 0, +(b.height ?? b.z) || 0] : null;
  const courtyard = Array.isArray(c) ? c.map(Number) : c && typeof c === "object" ? [+c.w || 0, +c.h || 0] : courtyardOf(pads, body);
  if (!body || !(body[2] > 0)) warnings.push("Hauteur du corps manquante (« body.height ») : à entrer.");
  if (!c) notes.push("Aucune zone d'occupation : prise à 0,25 mm autour des pastilles et du corps.");
  const mount = d.mount === "tht" || d.mount === "smd" ? d.mount : pads.some((p) => p.drill > 0) ? "tht" : "smd";
  const fp = { name, mount, desc: String(d.desc || d.description || d.kind || ""), pads, body, courtyard };
  if (d.pin1) fp.pin1 = d.pin1;
  if (d.model) fp.model = d.model;
  return { fp, notes, warnings };
}
/** Either format, from the name and the text of a file. */
export function readFootprintFile(name, text) {
  return /\.kicad_mod$/i.test(name) || /^\s*\((footprint|module)\b/.test(text) ? fromKicadMod(text, name) : fromFootprintJson(text);
}
