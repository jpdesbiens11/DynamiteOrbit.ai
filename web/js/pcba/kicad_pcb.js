/* DynamiteOrbit.ai — PCBA: a KiCad board (.kicad_pcb) read into the neutral board of the import (ecad.js). From the file format KiCad
   publishes (dev-docs.kicad.org, « S-Expression Format » and « Board File Format », read on 5 décembre 2026) — no code of KiCad. KiCad 6 to 9
   files are read ; a KiCad 5 file (`module`, `net_class`) is read as far as its tokens are the same, and said.

   What the documentation does not say and the reader takes from usage — to check on a file KiCad wrote, and said in the notes :
   the Y axis points down (it is turned up here), a positive angle turns counter-clockwise as seen on the screen, and the angle of a pad in a
   board file is its absolute orientation (the footprint's rotation included). The position of a pad is relative to its footprint, rotated by
   the footprint's angle ; a footprint flipped to the back keeps its pads as they are written, so their place is computed, never mirrored again.
   Pure : no DOM. Coordinates out : millimetres, Y up, the origin of the file (ecad.js moves the board to (0, 0)). */

import { parseSexpr, kids, kid, atom, num, xy, flag, atoms, points, isList } from "./sexpr.js";

export const KICAD_COPPER = (name) => { const s = String(name); if (s === "F.Cu") return "top"; if (s === "B.Cu") return "bottom"; const m = /^In(\d+)\.Cu$/.exec(s); return m ? `in${m[1]}` : null; };
const PINTYPE = { input: "in", output: "out", bidirectional: "bidir", tri_state: "bidir", passive: "passive", free: "passive", unspecified: "passive", power_in: "power_in", power_out: "power_out", open_collector: "out", open_emitter: "out", no_connect: "nc" };
/** The pin type of KiCad → the one of the platform (model.js) ; « passive+no_connect » is the type before the plus. */
export const pinTypeOf = (t, name = "") => { const base = String(t || "").split("+")[0]; const v = PINTYPE[base] || "passive"; return v === "power_in" && /^(GND\w*|VSS\w*|AGND|PGND|DGND|0V)$/i.test(name) ? "gnd" : v; };

const rad = (d) => (d * Math.PI) / 180;
/** A point of a footprint (KiCad local frame, Y down) → the board, Y up. */
const fpPoint = (fp, p) => { const t = rad(fp.at[2] || 0), c = Math.cos(t), s = Math.sin(t); return [fp.at[0] + p[0] * c + p[1] * s, -(fp.at[1] - p[0] * s + p[1] * c)]; };
const up = (p) => [p[0], -p[1]];

/** Centre and radius of the circle through three points, or null when they are aligned. */
export function circleThrough(a, b, c) {
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-12) return null;
  const A = a[0] ** 2 + a[1] ** 2, B = b[0] ** 2 + b[1] ** 2, C = c[0] ** 2 + c[1] ** 2;
  const cx = (A * (b[1] - c[1]) + B * (c[1] - a[1]) + C * (a[1] - b[1])) / d, cy = (A * (c[0] - b[0]) + B * (a[0] - c[0]) + C * (b[0] - a[0])) / d;
  return { c: [cx, cy], r: Math.hypot(a[0] - cx, a[1] - cy) };
}
/** The chords of the arc start → mid → end (no farther than tol from it), start and end included. */
export function arcChords(s, m, e, tol = 0.01) {
  const C = circleThrough(s, m, e); if (!C) return [s, e];
  const ang = (p) => Math.atan2(p[1] - C.c[1], p[0] - C.c[0]), a0 = ang(s);
  let am = ang(m) - a0, a1 = ang(e) - a0;
  const norm = (x) => { while (x <= -Math.PI) x += 2 * Math.PI; while (x > Math.PI) x -= 2 * Math.PI; return x; };
  am = norm(am); a1 = norm(a1);
  /* the sweep goes through the mid point : same side as it, else the long way round */
  let sweep = a1; if (Math.sign(am) !== Math.sign(a1) || Math.abs(am) > Math.abs(a1)) sweep = a1 > 0 ? a1 - 2 * Math.PI : a1 + 2 * Math.PI;
  if (Math.abs(a1) < 1e-9) sweep = am > 0 ? 2 * Math.PI : -2 * Math.PI;      // a full circle drawn as an arc
  const n = Math.max(2, Math.ceil(Math.abs(sweep) / (2 * Math.acos(Math.max(0, 1 - tol / Math.max(C.r, tol * 1.01))))));
  return Array.from({ length: n + 1 }, (_, k) => (k === n ? e : [C.c[0] + C.r * Math.cos(a0 + (sweep * k) / n), C.c[1] + C.r * Math.sin(a0 + (sweep * k) / n)]));
}
/** The chords of a whole circle of centre c and radius r. */
export const circleChords = (c, r, tol = 0.01) => { const n = Math.max(8, Math.ceil(2 * Math.PI / (2 * Math.acos(Math.max(0, 1 - tol / Math.max(r, tol * 1.01)))))); return Array.from({ length: n }, (_, k) => [c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] + r * Math.sin((2 * Math.PI * k) / n)]); };

/** A graphic item (gr_* or fp_*) → its pieces for an outline : { t: "L", a, b } | { t: "A", a, m, b } | { t: "C", c, r } | { t: "P", pts } ;
    `map` turns a point of the file into the board. */
function pieces(g, map) {
  const h = String(g[0]).replace(/^(gr|fp)_/, "");
  const st = xy(g, "start"), en = xy(g, "end"), mid = xy(g, "mid"), cen = xy(g, "center");
  if (h === "line" && st && en) return [{ t: "L", a: map(st), b: map(en) }];
  if (h === "arc" && st && en && mid) return [{ t: "A", a: map(st), m: map(mid), b: map(en) }];
  if (h === "arc" && st && en && !mid) {                    // KiCad 5 : start = centre, end = start of the arc, angle = its sweep (sense to check)
    const sw = num(g, "angle", 1, 0), a = rad(sw), r = [en[0] - st[0], en[1] - st[1]], rot = (t) => [st[0] + r[0] * Math.cos(t) - r[1] * Math.sin(t), st[1] + r[0] * Math.sin(t) + r[1] * Math.cos(t)];
    return [{ t: "A", a: map(en), m: map(rot(a / 2)), b: map(rot(a)), legacy: true }];
  }
  if (h === "circle" && (cen || st) && en) { const c = map(cen || st), e = map(en); return [{ t: "C", c, r: Math.hypot(e[0] - c[0], e[1] - c[1]) }]; }
  if (h === "rect" && st && en) { const p = [map(st), map([en[0], st[1]]), map(en), map([st[0], en[1]])]; return [{ t: "P", pts: p }]; }
  if (h === "poly") {
    const pts = []; for (const q of points(g)) { if (Array.isArray(q)) pts.push(map(q)); else if (q.arc && q.arc.every(Boolean)) pts.push(...arcChords(map(q.arc[0]), map(q.arc[1]), map(q.arc[2]), 0.02).slice(pts.length ? 1 : 0)); }
    return pts.length >= 2 ? [{ t: "P", pts }] : [];
  }
  return [];
}
const layerOf = (g) => atom(g, "layer") || (kid(g, "layers") ? atoms(kid(g, "layers"))[0] : null);
/** Points of a set of pieces (for a bounding box). */
const piecePoints = (ps) => ps.flatMap((p) => (p.t === "L" ? [p.a, p.b] : p.t === "A" ? arcChords(p.a, p.m, p.b, 0.05) : p.t === "C" ? [[p.c[0] - p.r, p.c[1] - p.r], [p.c[0] + p.r, p.c[1] + p.r]] : p.pts));
/** The value of a property of a footprint : (property "KEY" "VALUE") of KiCad 8+, else (fp_text reference|value "…") of KiCad 6–7. */
function prop(fp, key) {
  const p = kids(fp, "property").find((q) => String(q[1]).toLowerCase() === key.toLowerCase()); if (p) return String(p[2] ?? "");
  const t = kids(fp, "fp_text").find((q) => q[1] === key.toLowerCase()); return t ? String(t[2] ?? "") : null;
}
const NOT_FIELDS = new Set(["reference", "value", "footprint", "datasheet", "description", "sheetname", "sheetfile", "ki_description", "ki_keywords", "ki_fp_filters"]);

/** The text of a .kicad_pcb → the neutral board of the import (ecad.js) : { from: "kicad", file, version, generator, layers, thickness, copper,
    finish, mask, edges, comps, nets, classes, netClass, tracks, vias, zones, notes: { unread: [], approx: [] } }. */
export function readKicadPcb(text, file = "carte.kicad_pcb") {
  const top = parseSexpr(text), B = top.find((n) => n[0] === "kicad_pcb");
  if (!B) throw new Error(`${file} : ce n'est pas une carte KiCad (aucune liste « kicad_pcb »).`);
  const version = num(B, "version", 1, 0), unread = [], approx = [], legacy = version > 0 && version < 20211014;
  if (legacy) unread.push(`Fichier d'une version ancienne de KiCad (${version}) : lu là où ses mots sont ceux d'aujourd'hui ; ouvrez-le et enregistrez-le dans KiCad 8 ou 9 pour une lecture complète.`);
  /* layers : the copper ones, top to bottom */
  const decl = kid(B, "layers"), copper = (decl ? decl.slice(1).filter(isList).map((l) => String(l[1])) : []).filter((n) => KICAD_COPPER(n));
  const ncu = Math.max(2, copper.length || 2);
  const stack = kid(kid(B, "setup") || [], "stackup"), cuLayer = stack && kids(stack, "layer").find((l) => KICAD_COPPER(l[1])), maskLayer = stack && kids(stack, "layer").find((l) => l[1] === "F.Mask");
  const nets = new Map(kids(B, "net").map((n) => [String(n[1]), String(n[2] ?? "")]));
  const netOf = (node) => { const k = kid(node, "net"); if (!k) return null; const a = k[1], b = k[2]; const name = b !== undefined && !isList(b) ? String(b) : /^-?\d+$/.test(String(a)) ? nets.get(String(a)) ?? null : String(a); return name || null; };
  const E = { from: "kicad", file, version, generator: atom(B, "generator") || "", layers: ncu, thickness: num(kid(B, "general") || [], "thickness", 1, null),
    copper: cuLayer ? Math.round((num(cuLayer, "thickness", 1, 0.035) || 0.035) * 1000) : null, finish: stack ? atom(stack, "copper_finish") : null, mask: maskLayer ? atom(maskLayer, "color") : null,
    edges: [], comps: [], nets: [...new Set([...nets.values()].filter(Boolean))].map((name) => ({ name })), classes: {}, netClass: {}, tracks: [], vias: [], zones: [], models: 0, notes: { unread, approx } };
  /* KiCad 5 : the net classes are in the board */
  for (const c of kids(B, "net_class")) { const name = String(c[1]); E.classes[name] = { track: num(c, "trace_width", 1, null), clearance: num(c, "clearance", 1, null), via: [num(c, "via_dia", 1, null), num(c, "via_drill", 1, null)] }; for (const a of kids(c, "add_net")) E.netClass[String(a[1])] = name; }

  /* the outline : Edge.Cuts of the board and of the footprints */
  for (const g of kids(B, ["gr_line", "gr_arc", "gr_circle", "gr_rect", "gr_poly"])) if (layerOf(g) === "Edge.Cuts") E.edges.push(...pieces(g, up));
  const graphics = kids(B, ["gr_text", "gr_text_box", "dimension", "gr_line", "gr_arc", "gr_circle", "gr_rect", "gr_poly", "image", "target"]).filter((g) => layerOf(g) !== "Edge.Cuts");
  if (graphics.length) unread.push(`${graphics.length} texte(s), cote(s) et dessin(s) libres de la carte (sérigraphie, couches de dessin) : non repris — la sérigraphie de la plateforme est redessinée par l'outil.`);

  /* the footprints */
  let silkItems = 0, noPad = 0, arcsTr = 0, blind = 0, slots = 0;
  for (const F of kids(B, ["footprint", "module"])) {
    const at = xy(F, "at") || [0, 0], lay = atom(F, "layer") || "F.Cu", fp = { at: [at[0], at[1], at[2] || 0] };
    const map = (p) => fpPoint(fp, p), name = !isList(F[1]) && F[1] !== "locked" && F[1] !== "placed" ? String(F[1]) : "", attr = kid(F, "attr"), fields = {};
    for (const p of kids(F, "property")) { const k = String(p[1]); if (!NOT_FIELDS.has(k.toLowerCase())) fields[k] = String(p[2] ?? ""); }
    const pads = [];
    for (const P of kids(F, "pad")) {
      const pAt = xy(P, "at") || [0, 0], size = xy(P, "size") || [0, 0], dr = kid(P, "drill"), type = String(P[2]), shape = String(P[3]), lays = kid(P, "layers") ? atoms(kid(P, "layers")) : [];
      const cu = lays.some((l) => /\*\.Cu|F&B\.Cu/.test(l)) ? ["*"] : lays.map(KICAD_COPPER).filter(Boolean);
      let drill = 0, slot = null;
      if (dr) { const a = atoms(dr), oval = a[0] === "oval", v = a.filter((x) => x !== "oval").map(Number).filter(Number.isFinite); drill = v[0] || 0; if (oval && v[1] && Math.abs(v[1] - v[0]) > 1e-6) { slot = [v[0], v[1]]; drill = Math.min(v[0], v[1]); slots++; } if (kid(dr, "offset")) approx.push(`${prop(F, "Reference") || name} pastille ${P[1]} : perçage décalé du centre de la pastille, lu centré.`); }
      const custom = shape === "custom" ? kid(P, "primitives") : null;
      let w = size[0], h = size[1];
      if (custom) { const pts = piecePoints(kids(custom, ["gr_line", "gr_arc", "gr_circle", "gr_rect", "gr_poly"]).flatMap((g) => pieces(g, (q) => q))); if (pts.length) { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]); w = Math.max(w, 2 * Math.max(...xs.map(Math.abs))); h = Math.max(h, 2 * Math.max(...ys.map(Math.abs))); } }
      const prp = atom(P, "property") || "";
      pads.push({ n: String(P[1] ?? ""), at: map([pAt[0], pAt[1]]), angle: pAt[2] || 0, w, h, shape, kind: type, drill, slot, plated: type === "thru_hole", cu, net: netOf(P), pin: atom(P, "pinfunction"), type: atom(P, "pintype"),
        rr: num(P, "roundrect_rratio", 1, null), fid: /fiducial/.test(prp), tp: /testpoint/.test(prp) });
    }
    const gr = kids(F, ["fp_line", "fp_arc", "fp_circle", "fp_rect", "fp_poly"]), on = (re) => gr.filter((g) => re.test(String(layerOf(g)))).flatMap((g) => pieces(g, map));
    for (const g of gr) if (layerOf(g) === "Edge.Cuts") E.edges.push(...pieces(g, map));
    silkItems += gr.filter((g) => /SilkS|Silkscreen/.test(String(layerOf(g)))).length;
    if (kid(F, "model")) E.models++;
    const ref = prop(F, "Reference") || "";
    if (!pads.length) { noPad++; continue; }
    E.comps.push({ ref, value: prop(F, "Value") || "", footprint: name.includes(":") ? name.split(":").slice(1).join(":") : name, lib: name.includes(":") ? name.split(":")[0] : "", side: lay === "B.Cu" ? "bottom" : "top",
      at: up(fp.at), angle: fp.at[2], pads, courtyard: piecePoints(on(/CrtYd|Courtyard/)), body: piecePoints(on(/Fab/)), fields, uid: atom(F, "uuid") || atom(F, "tstamp") || null,
      locked: flag(F, "locked"), dnp: !!attr && atoms(attr).includes("dnp") || flag(F, "dnp"), noBom: !!attr && atoms(attr).includes("exclude_from_bom"), noPos: !!attr && atoms(attr).includes("exclude_from_pos_files"),
      boardOnly: !!attr && atoms(attr).includes("board_only"), smd: !!attr && atoms(attr).includes("smd") });
  }
  if (silkItems) unread.push(`Dessins de sérigraphie des empreintes (${silkItems}) : non repris — la plateforme dessine le contour et le repère de chaque composant.`);
  if (noPad) unread.push(`${noPad} empreinte(s) sans pastille (logo, dessin, repère) : non reprises comme composants.`);
  if (E.models) unread.push(`${E.models} modèle(s) 3D référencé(s) par les empreintes : non lus (le corps est pris de la couche Fab, sa hauteur est un exemple à confirmer).`);
  if (slots) approx.push(`${slots} perçage(s) oblong(s) : lu(s) comme un trou rond de la petite dimension ; la forme oblongue est gardée pour l'export.`);

  /* tracks, arcs, vias */
  for (const T of kids(B, ["segment", "arc"])) {
    const layer = KICAD_COPPER(atom(T, "layer")); if (!layer) continue;
    const s = up(xy(T, "start") || [0, 0]), e = up(xy(T, "end") || [0, 0]), m = T[0] === "arc" ? xy(T, "mid") : null;
    if (m) arcsTr++;
    E.tracks.push({ net: netOf(T), layer, w: num(T, "width", 1, 0.25), pts: m ? arcChords(s, up(m), e, 0.005) : [s, e], uid: atom(T, "uuid") || atom(T, "tstamp") || null, arc: m ? up(m) : undefined });
  }
  if (arcsTr) approx.push(`${arcsTr} piste(s) en arc : décrites par des cordes à 5 µm de l'arc ; le point du milieu est gardé pour l'export.`);
  for (const V of kids(B, "via")) {
    const kind = V[1] === "blind" || V[1] === "micro" ? String(V[1]) : null; if (kind) blind++;
    E.vias.push({ net: netOf(V), at: up(xy(V, "at") || [0, 0]), d: num(V, "size", 1, 0.6), drill: num(V, "drill", 1, 0.3), uid: atom(V, "uuid") || atom(V, "tstamp") || null, span: kind ? atoms(kid(V, "layers") || []).map(KICAD_COPPER) : undefined });
  }
  if (blind) approx.push(`${blind} via(s) borgne(s) ou enterrée(s) : lue(s) comme traversante(s) — la plateforme ne fait que des vias traversants.`);
  /* zones : copper pours and keep-outs */
  for (const Z of kids(B, "zone")) {
    const lays = kid(Z, "layers") ? atoms(kid(Z, "layers")) : [atom(Z, "layer")], keepout = !!kid(Z, "keepout"), outline = (kid(Z, "polygon") ? points(kid(Z, "polygon")) : []).filter(Array.isArray).map(up);
    const fills = kids(Z, "filled_polygon").map((f) => ({ layer: KICAD_COPPER(atom(f, "layer")), pts: points(f).filter(Array.isArray).map(up) }));
    for (const l of lays.flatMap((x) => (String(x).includes("*") ? copper : [x]))) { const layer = KICAD_COPPER(l); if (layer && outline.length >= 3) E.zones.push({ net: netOf(Z) || atom(Z, "net_name") || null, layer, outline, fills: fills.filter((f) => f.layer === layer).map((f) => f.pts), keepout, name: atom(Z, "name") || "", uid: atom(Z, "uuid") || atom(Z, "tstamp") || null, priority: num(Z, "priority", 1, 0) }); }
  }
  const other = kids(B, ["group", "generated", "embedded_files"]).length; if (other) unread.push(`${other} groupe(s) ou objet(s) générés de KiCad : non repris (les objets qu'ils regroupent le sont).`);
  if (kid(B, "teardrops") || kids(B, "zone").some((z) => kid(z, "attr") && atoms(kid(z, "attr")).includes("teardrop"))) unread.push("Gouttes (teardrops) : non reprises.");
  return E;
}

/** The net classes of a KiCad project (.kicad_pro, JSON — its format is not in the published documentation : read from usage, to check) :
    net_settings.classes [{ name, track_width, clearance, via_diameter, via_drill, nets? }], netclass_assignments, netclass_patterns. */
export function readKicadPro(text, E = null) {
  let J; try { J = JSON.parse(text); } catch { throw new Error("Projet KiCad (.kicad_pro) : JSON illisible."); }
  const S = (J && J.net_settings) || {}, out = { classes: {}, netClass: {}, patterns: [] };
  for (const c of S.classes || []) { out.classes[c.name] = { track: +c.track_width || null, clearance: +c.clearance || null, via: [+c.via_diameter || null, +c.via_drill || null] }; for (const n of c.nets || []) out.netClass[n] = c.name; }
  for (const [n, c] of Object.entries(S.netclass_assignments || {})) out.netClass[n] = Array.isArray(c) ? c[0] : c;
  for (const p of S.netclass_patterns || []) if (p && p.pattern && p.netclass) out.patterns.push({ re: new RegExp(`^${String(p.pattern).replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`), cls: p.netclass });
  if (E) { Object.assign(E.classes, out.classes); for (const n of E.nets) { const p = out.patterns.find((q) => q.re.test(n.name)); if (out.netClass[n.name]) E.netClass[n.name] = out.netClass[n.name]; else if (p) E.netClass[n.name] = p.cls; } }
  return out;
}
