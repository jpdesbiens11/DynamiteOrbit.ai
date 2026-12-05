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
import { parseSexpr } from "./sexpr.js";

const r3 = (v) => Math.round(v * 1000) / 1000;
/** An s-expression into nested arrays — the one reader of the KiCad files (pcba/sexpr.js, shared with the board import) : the first top list. */
export const sexpr = (text) => { const top = parseSexpr(text); if (!top.length) throw new Error("Fichier KiCad vide."); return top[0]; };
const head = (x) => (Array.isArray(x) ? x[0] : null);
const kid = (x, name) => (x || []).find((k) => head(k) === name) || null;
const kids = (x, name) => (x || []).filter((k) => head(k) === name);
const nums = (x) => (x || []).slice(1).map(Number).filter(Number.isFinite);
const layersOf = (x) => { const l = kid(x, "layers"); return l ? l.slice(1).map(String) : []; };
const SHAPES = { rect: "rect", roundrect: "rect", trapezoid: "rect", circle: "round", oval: "oval", custom: "rect" };

/** A KiCad footprint file into a land pattern. */
export function fromKicadMod(text, fileName = "") {
  const t = sexpr(text);
  if (!["footprint", "module"].includes(head(t))) throw new Error("Ce n'est pas une empreinte KiCad (« footprint » ou « module » attendu en tête du fichier).");
  const name = String(t[1] || fileName.replace(/\.kicad_mod$/i, "") || "EMPREINTE"), notes = [], warnings = [], pads = [];
  let mh = 0, odd = 0, custom = 0;
  for (const p of kids(t, "pad")) {
    const n0 = String(p[1] ?? ""), kind = String(p[2] || "smd"), shape0 = String(p[3] || "rect"), at = nums(kid(p, "at")), size = nums(kid(p, "size")), L = layersOf(p);
    const rot = ((Math.round(at[2] || 0) % 360) + 360) % 360, quarter = rot % 90 === 0;
    if (!quarter) odd++;
    if (shape0 === "custom") custom++;
    let w = size[0] || 0, h = size[1] || size[0] || 0;
    if (rot === 90 || rot === 270) [w, h] = [h, w];
    else if (!quarter) { const a = (rot * Math.PI) / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); [w, h] = [w * c + h * sn, w * sn + h * c]; }
    const pad = { n: n0 || `MH${++mh}`, x: r3(at[0] || 0), y: r3(-(at[1] || 0)), w: r3(w), h: r3(h), shape: SHAPES[shape0] || "rect" };
    const drill = kid(p, "drill");
    if (drill && kind !== "smd") { const d = drill.slice(1).filter((v) => v !== "oval").map(Number).filter(Number.isFinite); pad.drill = r3(Math.min(...d.filter((v) => v > 0)) || 0); if (drill.includes("oval")) warnings.push(`Pastille ${pad.n} : perçage oblong (${d.join(" × ")} mm) — gardé comme un trou rond de ${pad.drill} mm.`); }
    if (kind === "np_thru_hole") { pad.plated = false; if (!(pad.drill > 0)) pad.drill = Math.min(pad.w, pad.h); }
    if (kind === "smd" && L.some((l) => /^B\.Cu$/.test(l)) && !L.some((l) => /^F\.Cu$/.test(l))) pad.layer = "bottom";
    if (kind === "smd" && !L.some((l) => /Paste$/.test(l))) pad.paste = false;
    const mm = kid(p, "solder_mask_margin"); if (mm) pad.mask = r3(+mm[1] || 0);
    if (kind === "connect") { pad.paste = false; notes.push(`Pastille ${pad.n} : contact sans soudure (« connect ») — gardée sans pâte.`); }
    pads.push(pad);
  }
  if (!pads.length) throw new Error("Aucune pastille dans ce fichier.");
  if (mh) notes.push(`${mh} trou(s) sans numéro (fixation) : nommés MH1, MH2… ; ils ne se relient à aucun net.`);
  if (odd) warnings.push(`${odd} pastille(s) tournée(s) d'un angle qui n'est pas un quart de tour : remplacée(s) par le rectangle qui les contient — à vérifier.`);
  if (custom) warnings.push(`${custom} pastille(s) de forme libre (« custom ») : remplacée(s) par leur pastille d'ancrage — à vérifier.`);
  /* the outlines of a layer, as a box : the courtyard on F.CrtYd, the body on F.Fab */
  const box = (layer) => {
    const xs = [], ys = [];
    for (const g of t) {
      if (!Array.isArray(g) || !/^fp_(line|rect|circle|arc|poly)$/.test(head(g)) || !String((kid(g, "layer") || [])[1] || "").startsWith(layer)) continue;
      const pts = [];
      for (const k of ["start", "end", "center", "mid"]) { const v = nums(kid(g, k)); if (v.length >= 2) pts.push(v); }
      const ptsKid = kid(g, "pts"); if (ptsKid) for (const xy of kids(ptsKid, "xy")) pts.push(nums(xy));
      if (head(g) === "fp_circle" && pts.length >= 2) { const [c, e] = pts, r = Math.hypot(e[0] - c[0], e[1] - c[1]); pts.push([c[0] - r, c[1] - r], [c[0] + r, c[1] + r]); }
      for (const [x, y] of pts) { xs.push(x); ys.push(y); }
    }
    return xs.length ? [r3(Math.max(Math.abs(Math.min(...xs)), Math.abs(Math.max(...xs))) * 2), r3(Math.max(Math.abs(Math.min(...ys)), Math.abs(Math.max(...ys))) * 2)] : null;
  };
  const fab = box("F.Fab"), crt = box("F.CrtYd"), attr = kid(t, "attr"), descr = kid(t, "descr"), model = kid(t, "model");
  const mount = pads.some((p) => p.drill > 0 && p.plated !== false) ? "tht" : "smd";
  const fp = { name, mount, desc: descr ? String(descr[1]) : "", pads, body: fab ? [fab[0], fab[1], 1] : null, courtyard: crt || courtyardOf(pads, fab) };
  if (!fab) { fp.body = null; warnings.push("Aucun contour de corps (F.Fab) : l'encombrement du boîtier est à entrer."); }
  else notes.push("Hauteur du corps inconnue dans le fichier : 1 mm, à corriger (la vue 3D et l'isolation la lisent).");
  if (!crt) notes.push("Aucune zone d'occupation (F.CrtYd) : prise à 0,25 mm autour des pastilles et du corps.");
  if (model) { fp.model = { step: String(model[1] || "") }; notes.push(`Modèle 3D nommé, non chargé : ${String(model[1] || "").split("/").pop()}.`); }
  if (attr && attr.includes("through_hole") && mount !== "tht") notes.push("Le fichier se dit traversant, mais aucune pastille n'est percée et métallisée.");
  return { fp, notes, warnings };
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
