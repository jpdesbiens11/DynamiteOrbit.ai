/* DynamiteOrbit.ai — PCBA: an ODB++ product model (the folder, or its .tgz / .zip) read into the neutral board of the import (ecad.js).
   From « ODB++Design Format Specification », release 8.1 update 4 (Siemens, downloaded from odbplusplus.com and read on 5 décembre 2026 —
   its text is under Siemens' customer terms : read for interoperability, nothing of it is copied here). KiCad 9, Altium, Allegro and
   Xpedition export it. What is read :
   - misc/info (units), matrix/matrix (the copper layers in their order, the drill layers, the component layers), the step (one : the board) ;
   - steps/<step>/profile (the outline, its holes) ; eda/data (the nets in their order, which feature belongs to which net — SNT / FID —, the
     packages and their pins) ; layers/comp_+_top|bot/components (CMP, PRP, TOP, the BOM data : maker, MPN) ;
   - layers/<copper>/features (P pads, L lines and A arcs as tracks, S surfaces as pours), the drill layers' features and tools.
   Units : MM or INCH ; a symbol's size in microns or mils. Angles : clockwise ; a feature is rotated, then mirrored in X. Pure : no DOM. */

import { arcChords } from "./kicad_pcb.js";

const r4 = (v) => Math.round(v * 10000) / 10000;
const lines = (t) => String(t).split(/\r?\n/).map((l) => l.replace(/\s+$/, "")).filter((l) => l.trim() && !/^\s*#/.test(l));
/** A structured text file : { vars: { NAME: value }, arrays: [{ name, fields: {} }] }. */
export function structured(text) {
  const out = { vars: {}, arrays: [] }; let cur = null;
  for (const raw of lines(text)) {
    const l = raw.trim(), open = /^(\w+)\s*\{$/.exec(l);
    if (open) { cur = { name: open[1].toUpperCase(), fields: {} }; out.arrays.push(cur); continue; }
    if (l === "}") { cur = null; continue; }
    const m = /^([\w.]+)\s*=\s*(.*)$/.exec(l); if (!m) continue;
    (cur ? cur.fields : out.vars)[m[1].toUpperCase()] = m[2].trim();
  }
  return out;
}
const unitsOf = (text, def = "INCH") => { const m = /^\s*UNITS\s*=\s*(MM|INCH)\s*$/im.exec(String(text)); return m ? m[1].toUpperCase() : def; };

/** A standard symbol name → { shape: "round" | "rect" | "oval", w, h (mm), approx } ; null for a symbol of the product model (user-defined). */
export function symbolShape(name, units = "MM") {
  const m = /^(\S+?)(?:\s+([IM]))?$/.exec(String(name).trim()); if (!m) return null;
  const s = m[1], k = (m[2] || (units === "MM" ? "M" : "I")) === "M" ? 0.001 : 0.0254, nums = (re) => { const x = re.exec(s); return x ? x.slice(1).map(Number) : null; };
  let v;
  if ((v = nums(/^r([\d.]+)$/))) return { shape: "round", w: v[0] * k, h: v[0] * k };
  if ((v = nums(/^s([\d.]+)$/))) return { shape: "rect", w: v[0] * k, h: v[0] * k };
  if ((v = nums(/^rect([\d.]+)x([\d.]+)$/))) return { shape: "rect", w: v[0] * k, h: v[1] * k };
  if ((v = nums(/^rect([\d.]+)x([\d.]+)x[rc][\d.]+(?:x\d+)?$/))) return { shape: "rect", w: v[0] * k, h: v[1] * k, approx: "coins arrondis ou chanfreinés" };
  if ((v = nums(/^oval([\d.]+)x([\d.]+)$/))) return { shape: "oval", w: v[0] * k, h: v[1] * k };
  if ((v = nums(/^(?:di|oct|hex_l|hex_s|oval_h|tri)([\d.]+)x([\d.]+)/))) return { shape: "rect", w: v[0] * k, h: v[1] * k, approx: "forme décrite par son rectangle" };
  if ((v = nums(/^(?:donut_r|donut_s|donut_sr|thr|ths|s_thr|s_ths|bfr|bfs|el)([\d.]+)/))) return { shape: "round", w: v[0] * k, h: v[0] * k, approx: "anneau ou pastille thermique décrit par son disque" };
  return null;
}
/* the system attributes this reader uses that are OPTIONs : their options in order (Appendix B of the specification) — any other attribute keeps its raw value */
const OPTIONS = { ".pad_usage": ["toeprint", "via", "g_fiducial", "l_fiducial", "tooling_hole", "bond_finger"], ".drill": ["plated", "non_plated", "via"] };
const TEXTS = new Set([".geometry", ".net_name", ".string", ".comp_name", ".part_name"]);
/** Feature attributes « 1=0,3 » with the tables → { name: value } (an OPTION by its word, a known TEXT looked up, a BOOLEAN true). */
function attrsOf(s, names, texts) {
  const out = {}; if (!s) return out;
  for (const a of s.split(",")) { const [i, v] = a.split("="); const n = names[+i]; if (!n) continue; out[n] = v === undefined ? true : OPTIONS[n] ? OPTIONS[n][+v] ?? v : TEXTS.has(n) ? texts[+v] ?? v : v; }
  return out;
}

/** A features file → { units, feats: [{ t, …, i (its number) }] } — P, L, A, S counted in order, T and B counted and left. */
export function readFeatures(text, defUnits = "INCH") {
  const U = unitsOf(text, defUnits), c = U === "MM" ? 1 : 25.4, syms = [], names = [], texts = [], feats = [];
  const L = lines(text); let i = 0, n = 0;
  const parse = (tail) => { const parts = tail.split(";"); return { a: attrsOf(parts[1], names, texts), id: (parts.find((p) => /^ID=/.test(p)) || "").slice(3) || null }; };
  while (i < L.length) {
    const l = L[i].trim(); let m;
    if ((m = /^\$(\d+)\s+(.+)$/.exec(l))) { syms[+m[1]] = m[2]; i++; continue; }
    if ((m = /^@(\d+)\s+(\S+)/.exec(l))) { names[+m[1]] = m[2]; i++; continue; }
    if ((m = /^&(\d+)\s+(.*)$/.exec(l))) { texts[+m[1]] = m[2]; i++; continue; }
    const head = l.split(";")[0], tk = head.split(/\s+/), tail = l.slice(head.length);
    if (tk[0] === "P") {
      let j = 3, sym = +tk[3], resize = null; if (sym === -1) { sym = +tk[4]; resize = +tk[5]; j = 5; }
      const pol = tk[j + 1], od = +tk[j + 3], rot = od >= 8 ? +tk[j + 4] : (od % 4) * 90, mir = od === 9 || (od >= 4 && od <= 7);
      feats.push({ t: "P", i: n++, x: +tk[1] * c, y: +tk[2] * c, sym: syms[sym], resize, neg: pol === "N", dcode: +tk[j + 2] || 0, rot, mir, ...parse(tail) });
    } else if (tk[0] === "L") feats.push({ t: "L", i: n++, a0: [+tk[1] * c, +tk[2] * c], a1: [+tk[3] * c, +tk[4] * c], sym: syms[+tk[5]], neg: tk[6] === "N", ...parse(tail) });
    else if (tk[0] === "A") feats.push({ t: "A", i: n++, a0: [+tk[1] * c, +tk[2] * c], a1: [+tk[3] * c, +tk[4] * c], c: [+tk[5] * c, +tk[6] * c], sym: syms[+tk[7]], neg: tk[8] === "N", cw: tk[10] === "Y", ...parse(tail) });
    else if (tk[0] === "S") {
      const f = { t: "S", i: n++, neg: tk[1] === "N", polys: [], ...parse(tail) }; let poly = null; i++;
      for (; i < L.length; i++) {
        const q = L[i].trim().split(/\s+/);
        if (q[0] === "SE") break;
        if (q[0] === "OB") { poly = { hole: q[3] === "H", pts: [[+q[1] * c, +q[2] * c]] }; f.polys.push(poly); }
        else if (q[0] === "OS" && poly) poly.pts.push([+q[1] * c, +q[2] * c]);
        else if (q[0] === "OC" && poly) { const s = poly.pts[poly.pts.length - 1], e = [+q[1] * c, +q[2] * c], ce = [+q[3] * c, +q[4] * c]; poly.pts.push(...arcPoints(s, e, ce, q[5] === "Y").slice(1)); }
      }
      feats.push(f);
    } else if (tk[0] === "T" || tk[0] === "B") feats.push({ t: tk[0], i: n++ });
    i++;
  }
  return { units: U, feats, syms };
}
/** The chords of an arc from s to e about c, clockwise or not (a full circle when s = e). */
export function arcPoints(s, e, c, cw, tol = 0.005) {
  const r = Math.hypot(s[0] - c[0], s[1] - c[1]), a0 = Math.atan2(s[1] - c[1], s[0] - c[0]); let a1 = Math.atan2(e[1] - c[1], e[0] - c[0]);
  let sweep = a1 - a0; if (cw) { while (sweep >= -1e-12) sweep -= 2 * Math.PI; } else { while (sweep <= 1e-12) sweep += 2 * Math.PI; }
  if (Math.hypot(s[0] - e[0], s[1] - e[1]) > 1e-9 && Math.abs(Math.abs(sweep) - 2 * Math.PI) < 1e-9) sweep = cw ? -2 * Math.PI : 2 * Math.PI;
  const mid = [c[0] + r * Math.cos(a0 + sweep / 2), c[1] + r * Math.sin(a0 + sweep / 2)];
  return Math.hypot(s[0] - e[0], s[1] - e[1]) < 1e-9 ? [...arcChords(s, mid, [c[0] + r * Math.cos(a0 + sweep * 0.999), c[1] + r * Math.sin(a0 + sweep * 0.999)], tol), s] : arcChords(s, mid, e, tol);
}

/** eda/data → { units, lyr: [names], nets: [names], feat: Map("layer#f" → net), toe: Map("T|B:comp:toep" → [{ layer, f }]), pkgs: [{ name, box, pins }] }. */
export function readEda(text, defUnits = "INCH") {
  const U = unitsOf(text, defUnits), c = U === "MM" ? 1 : 25.4, out = { units: U, lyr: [], nets: [], feat: new Map(), toe: new Map(), pkgs: [] };
  let net = -1, snt = null, pkg = null;
  for (const raw of lines(text)) {
    const l = raw.trim(), tk = l.split(";")[0].trim().split(/\s+/);
    if (tk[0] === "LYR") out.lyr = tk.slice(1);
    else if (tk[0] === "NET") { out.nets.push(l.replace(/^NET\s+/, "").split(";")[0].trim()); net = out.nets.length - 1; snt = null; pkg = null; }
    else if (tk[0] === "SNT") snt = tk[1] === "TOP" ? `${tk[2]}:${+tk[3]}:${+tk[4]}` : tk[1];
    else if (tk[0] === "FID" && net >= 0) {
      const layer = out.lyr[+tk[2]], f = +tk[3]; if (!layer || tk[1] === "H") continue;
      out.feat.set(`${layer}#${f}`, out.nets[net]);
      if (snt && snt.includes(":")) { if (!out.toe.has(snt)) out.toe.set(snt, []); out.toe.get(snt).push({ layer, f }); }
    } else if (tk[0] === "PKG") { pkg = { name: tk[1], box: [+tk[3] * c, +tk[4] * c, +tk[5] * c, +tk[6] * c], pins: [] }; out.pkgs.push(pkg); net = -1; }
    else if (tk[0] === "PIN" && pkg) pkg.pins.push({ name: tk[1], type: tk[2], at: [+tk[3] * c, +tk[4] * c], mount: tk[7], shape: null });
    else if (pkg && pkg.pins.length && !pkg.pins[pkg.pins.length - 1].shape && ["RC", "CR", "SQ"].includes(tk[0])) {
      const p = pkg.pins[pkg.pins.length - 1], v = tk.slice(1).map(Number);
      p.shape = tk[0] === "RC" ? { shape: "rect", w: v[2] * c, h: v[3] * c, at: [(v[0] + v[2] / 2) * c, (v[1] + v[3] / 2) * c] } : tk[0] === "CR" ? { shape: "round", w: 2 * v[2] * c, h: 2 * v[2] * c, at: [v[0] * c, v[1] * c] } : { shape: "rect", w: 2 * v[2] * c, h: 2 * v[2] * c, at: [v[0] * c, v[1] * c] };
    }
  }
  return out;
}
/** A components file → [{ pkg, at, rot (clockwise), mirror, ref, part, props, toes: [{ pin, at, net, sub, name }], maker, mpn }]. */
export function readComponents(text, defUnits = "INCH") {
  const U = unitsOf(text, defUnits), c = U === "MM" ? 1 : 25.4, out = []; let cur = null;
  for (const raw of lines(text)) {
    const l = raw.trim(), tk = l.split(";")[0].trim().split(/\s+/);
    if (tk[0] === "CMP") { cur = { pkg: +tk[1], at: [+tk[2] * c, +tk[3] * c], rot: +tk[4] || 0, mirror: tk[5] === "M", ref: tk[6], part: tk[7] || "", props: {}, toes: [], maker: "", mpn: "" }; out.push(cur); }
    else if (!cur) continue;
    else if (tk[0] === "PRP") { const m = /^PRP\s+(\S+)\s+'([^']*)'/.exec(l); if (m) cur.props[m[1]] = m[2]; }
    else if (tk[0] === "TOP") cur.toes.push({ pin: +tk[1], at: [+tk[2] * c, +tk[3] * c], rot: +tk[4] || 0, mirror: tk[5] === "M", net: +tk[6], sub: +tk[7], name: tk.slice(8).join(" ") });
    else if (tk[0] === "VND" && !cur.maker) cur.maker = l.slice(4).trim();
    else if (tk[0] === "MPN" && !cur.mpn) cur.mpn = tk.slice(3).join(" ");
  }
  return out;
}

const NAMES = /(^|\/)matrix\/matrix$/i;
/** The files of an ODB++ product model ([{ name, text }] — a .tgz already opened) → the neutral board (ecad.js). o : { step } */
export function readOdb(files, o = {}) {
  const mat = files.find((f) => NAMES.test(f.name)); if (!mat) throw new Error("ODB++ : le fichier matrix/matrix est introuvable — ce n'est pas un modèle ODB++.");
  const root = mat.name.replace(/matrix\/matrix$/i, ""), byPath = new Map(files.map((f) => [f.name.slice(root.length).toLowerCase(), f.text]));
  const get = (p) => byPath.get(p.toLowerCase()) ?? null, info = structured(get("misc/info") || ""), U = (info.vars.UNITS || "INCH").toUpperCase();
  const M = structured(mat.text), unread = [], approx = [];
  const steps = M.arrays.filter((a) => a.name === "STEP").map((a) => String(a.fields.NAME || "").toLowerCase()).filter(Boolean);
  const step = o.step || steps.find((s) => get(`steps/${s}/eda/data`) || get(`steps/${s}/layers/comp_+_top/components`)) || steps[0];
  if (!step) throw new Error("ODB++ : aucun « step » dans la matrice.");
  if (steps.length > 1) unread.push(`Le modèle a ${steps.length} « steps » (${steps.join(", ")}) : seul « ${step} » est lu — un panneau ou un coupon ne l'est pas.`);
  const L = M.arrays.filter((a) => a.name === "LAYER").map((a) => ({ row: +a.fields.ROW, ctx: String(a.fields.CONTEXT || "").toUpperCase(), type: String(a.fields.TYPE || "").toUpperCase(), name: String(a.fields.NAME || "").toLowerCase(), start: String(a.fields.START_NAME || "").toLowerCase(), end: String(a.fields.END_NAME || "").toLowerCase() })).sort((a, b) => a.row - b.row);
  const cu = L.filter((l) => l.ctx === "BOARD" && ["SIGNAL", "POWER_GROUND", "MIXED"].includes(l.type)).map((l) => l.name), n = Math.max(2, cu.length);
  const key = (name) => { const i = cu.indexOf(name); return i < 0 ? null : i === 0 ? "top" : i === cu.length - 1 ? "bottom" : `in${i}`; };
  const S = (p) => get(`steps/${step}/${p}`), feat = (layer) => { const t = S(`layers/${layer}/features`); return t === null ? null : readFeatures(t, U); };
  const E = { from: "odb", file: o.file || root.replace(/\/$/, "") || "odb", version: [info.vars.ODB_VERSION_MAJOR, info.vars.ODB_VERSION_MINOR].filter(Boolean).join("."), generator: info.vars.ODB_SOURCE || info.vars.SAVE_APP || "",
    layers: n, thickness: null, copper: null, finish: null, mask: null, edges: [], holes: [], comps: [], nets: [], classes: {}, netClass: {}, tracks: [], vias: [], zones: [], notes: { unread, approx } };
  /* the outline : the one surface of the profile, its holes are cut-outs */
  const prof = S("profile") !== null ? readFeatures(S("profile"), U) : null;
  for (const f of prof ? prof.feats.filter((x) => x.t === "S") : []) for (const p of f.polys) E.edges.push({ t: "P", pts: p.pts });
  if (!prof) approx.push("Pas de profil (steps/…/profile) : le contour sera le rectangle autour du cuivre.");
  /* nets and packages */
  const edaText = S("eda/data"), eda = edaText !== null ? readEda(edaText, U) : null;
  if (!eda) unread.push("Pas de fichier eda/data : les nets viennent des toeprints des composants seulement ; pistes et vias restent sans net.");
  const netOfFeat = (layer, i) => (eda ? eda.feat.get(`${layer}#${i}`) ?? null : null), clean = (x) => (!x || x === "$NONE$" ? null : x);
  if (eda) E.nets = [...new Set(eda.nets.map(clean).filter(Boolean))].map((name) => ({ name }));
  /* copper features of every layer, and the drill hits */
  const F = new Map(), used = new Set(); let negs = 0, texts = 0, unknown = new Set(), squares = 0;
  for (const l of cu) { const f = feat(l); if (f) F.set(l, f); else approx.push(`Couche de cuivre « ${l} » sans fichier features.`); }
  const drills = [];
  for (const d of L.filter((l) => l.ctx === "BOARD" && l.type === "DRILL")) {
    const f = feat(d.name); if (!f) continue;
    const tools = structured(S(`layers/${d.name}/tools`) || ""), kinds = new Map(tools.arrays.filter((a) => a.name === "TOOLS").map((a) => [+a.fields.NUM, String(a.fields.TYPE || "").toUpperCase()]));
    const through = (!d.start || d.start === cu[0]) && (!d.end || d.end === cu[cu.length - 1]);
    if (!through) approx.push(`Couche de perçage « ${d.name} » (${d.start} → ${d.end}) : vias borgnes ou enterrées lues comme traversantes.`);
    for (const p of f.feats.filter((x) => x.t === "P")) { const s = symbolShape(p.sym, f.units); if (!s) continue; const kind = kinds.get(+p.dcode) || ""; drills.push({ at: [p.x, p.y], d: s.w, plated: !/NON_PLATED/.test(kind) && !/non_plated/i.test(String(p.a[".drill"] || "")) && !/npth|non.?plated/i.test(d.name), via: /VIA/.test(kind) || p.a[".drill"] === "via" }); }
  }
  const drillAt = (pt) => drills.find((h) => Math.hypot(h.at[0] - pt[0], h.at[1] - pt[1]) < 1e-3);
  const shaped = new Map(), padOf = (p, units) => { const s = symbolShape(p.sym, units); if (!s) { unknown.add(p.sym); return null; } if (s.approx) shaped.set(s.approx, (shaped.get(s.approx) || 0) + 1); return { ...s, angle: p.mir ? p.rot : -p.rot }; };
  /* components : toeprints, their pads from the copper features, their drills */
  for (const side of ["top", "bot"]) {
    const txt = S(`layers/comp_+_${side}/components`); if (txt === null) continue;
    readComponents(txt, U).forEach((C, ci) => {
      const pk = eda && eda.pkgs[C.pkg], outer = side === "top" ? cu[0] : cu[cu.length - 1], pads = [];
      for (const T of C.toes) {
        let f = null, layer = outer;
        const fid = eda && (eda.toe.get(`${side === "top" ? "T" : "B"}:${ci}:${T.pin}`) || []).find((x) => cu.includes(x.layer));
        if (fid && F.get(fid.layer)) { layer = fid.layer; f = F.get(layer).feats[fid.f] || null; }
        if (!f || f.t !== "P") f = (F.get(outer) || { feats: [] }).feats.find((q) => q.t === "P" && !q.neg && Math.hypot(q.x - T.at[0], q.y - T.at[1]) < 1e-3) || null;
        const units = (F.get(layer) || { units: U }).units, s = f ? padOf(f, units) : null, h = drillAt(T.at);
        if (f) used.add(`${layer}#${f.i}`);
        for (const x of eda ? eda.toe.get(`${side === "top" ? "T" : "B"}:${ci}:${T.pin}`) || [] : []) used.add(`${x.layer}#${x.f}`);
        if (h) for (const [l, G] of F) for (const q of G.feats) if (q.t === "P" && !q.neg && Math.hypot(q.x - T.at[0], q.y - T.at[1]) < 1e-3) used.add(`${l}#${q.i}`);      // a through-hole pin : its land on every layer
        const pin = pk && pk.pins[T.pin], alt = pin && pin.shape;
        const shape = s || (alt ? { shape: alt.shape, w: alt.w, h: alt.h, angle: side === "bot" ? C.rot : -C.rot } : { shape: "round", w: h ? h.d + 0.4 : 0.5, h: h ? h.d + 0.4 : 0.5, angle: 0 });
        if (!s) approx.push(`${C.ref}.${T.name} : pastille absente du cuivre, prise ${alt ? "de la broche du package" : "d'un disque autour du trou"}.`);
        pads.push({ n: T.name || String(T.pin + 1), at: T.at, angle: shape.angle, w: shape.w, h: shape.h, shape: shape.shape === "round" ? "circle" : shape.shape, kind: h ? (h.plated ? "thru_hole" : "np_thru_hole") : "smd",
          drill: h ? h.d : 0, plated: h ? h.plated : false, cu: h ? ["*"] : [key(layer)], net: clean(eda ? eda.nets[T.net] : null) || (f ? clean(netOfFeat(layer, f.i)) : null), pin: null, type: null });
      }
      if (!pads.length) return;
      const box = pk ? pk.box : null, place = (q) => { const a = (C.rot * Math.PI) / 180; let x = q[0] * Math.cos(a) + q[1] * Math.sin(a), y = -q[0] * Math.sin(a) + q[1] * Math.cos(a); if (side === "bot" || C.mirror) x = -x; return [C.at[0] + x, C.at[1] + y]; };
      const body = box ? [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]].map(place) : [];
      const fields = { ...C.props }; if (C.mpn) fields.MPN = C.mpn; if (C.maker) fields.Manufacturer = C.maker; if (C.part && C.part !== "???") fields.Part = C.part;      // the part identification of the EDA system : not taken for a maker part number
      E.comps.push({ ref: C.ref, value: C.props.VALUE || C.props.Value || "", footprint: pk ? pk.name.replace(/^\*/, "") : `PKG${C.pkg}`, lib: "", side: side === "top" ? "top" : "bottom",
        at: C.at, angle: side === "top" ? (360 - C.rot) % 360 : C.rot % 360, pads, courtyard: [], body, fields, uid: null, locked: false, dnp: false, noBom: false, noPos: false });
    });
  }
  if (!E.comps.length) unread.push("Aucun composant (layers/comp_+_top|bot/components) : la carte est lue nue.");
  /* the rest of the copper : tracks, vias, pours */
  for (const [layer, f] of F) {
    const k = key(layer);
    for (const q of f.feats) {
      if (used.has(`${layer}#${q.i}`)) continue;
      if (q.neg) { negs++; continue; }
      const net = clean(netOfFeat(layer, q.i));
      if (q.t === "L" || q.t === "A") { const s = symbolShape(q.sym, f.units); if (!s) { unknown.add(q.sym); continue; } if (/^s/.test(q.sym)) squares++; E.tracks.push({ net, layer: k, w: s.w, pts: q.t === "L" ? [q.a0, q.a1] : arcPoints(q.a0, q.a1, q.c, q.cw), uid: null }); }
      else if (q.t === "S") { for (const p of q.polys.filter((x) => !x.hole)) E.zones.push({ net, layer: k, outline: p.pts, fills: [], keepout: false, name: "", uid: null }); }
      else if (q.t === "P") {
        const h = drillAt([q.x, q.y]), s = symbolShape(q.sym, f.units);
        if (h && s && !E.vias.some((v) => Math.hypot(v.at[0] - q.x, v.at[1] - q.y) < 1e-3)) E.vias.push({ net, at: [q.x, q.y], d: Math.max(s.w, s.h), drill: h.d, uid: null });
        else if (h && s) { const v = E.vias.find((x) => Math.hypot(x.at[0] - q.x, x.at[1] - q.y) < 1e-3); v.d = Math.max(v.d, s.w); v.net = v.net || net; }
        else if (!h) approx.push(`Pastille isolée sur ${layer} (${r4(q.x)}, ${r4(q.y)}) qui n'appartient à aucun composant : laissée de côté.`);
      } else if (q.t === "T" || q.t === "B") texts++;
    }
  }
  /* a drill hit with no copper pad and no component : a hole of the board */
  for (const h of drills) if (!E.vias.some((v) => Math.hypot(v.at[0] - h.at[0], v.at[1] - h.at[1]) < 1e-3) && !E.comps.some((c) => c.pads.some((p) => Math.hypot(p.at[0] - h.at[0], p.at[1] - h.at[1]) < 1e-3))) {
    if (h.plated) E.vias.push({ net: null, at: h.at, d: h.d + 0.3, drill: h.d, uid: null }); else E.holes.push({ at: h.at, d: h.d, plated: false });
  }
  if (negs) unread.push(`${negs} objet(s) de cuivre en polarité négative (dégagements) : non repris — la plateforme recalcule ses dégagements.`);
  if (texts) unread.push(`${texts} texte(s) ou code(s)-barres dans le cuivre : non repris.`);
  if (unknown.size) approx.push(`${unknown.size} symbole(s) propre(s) au modèle (${[...unknown].slice(0, 4).join(", ")}) : objets laissés de côté — leur forme est dans le dossier symbols/, non lu.`);
  for (const [why, k] of shaped) approx.push(`${k} pastille(s) : ${why} (le cuivre réel est un peu plus petit).`);
  if (squares) approx.push(`${squares} piste(s) tracée(s) avec un symbole carré : lues à bouts ronds.`);
  const others = L.filter((l) => ["SILK_SCREEN", "SOLDER_MASK", "SOLDER_PASTE", "DOCUMENT"].includes(l.type)).length;
  if (others) unread.push(`${others} couche(s) de sérigraphie, de vernis, de pâte ou de documentation : non reprises — la plateforme les refait.`);
  E.notes.approx = [...new Set(approx)].slice(0, 40);
  return E;
}
