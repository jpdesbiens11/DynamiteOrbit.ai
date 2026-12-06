/* DynamiteOrbit.ai — PCBA: a KiCad board (.kicad_pcb) read into the neutral board of the import (ecad.js). From the file format KiCad
   publishes (dev-docs.kicad.org, « S-Expression Format » and « Board File Format », read on 5 décembre 2026) — no code of KiCad. KiCad 6 to 9
   files are read ; a KiCad 5 file (`module`, `net_class`) is read as far as its tokens are the same, and said.

   What the documentation does not say and the reader takes from usage — to check on a file KiCad wrote, and said in the notes :
   the Y axis points down (it is turned up here), a positive angle turns counter-clockwise as seen on the screen, and the angle of a pad in a
   board file is its absolute orientation (the footprint's rotation included). The position of a pad is relative to its footprint, rotated by
   the footprint's angle ; a footprint flipped to the back keeps its pads as they are written, so their place is computed, never mirrored again.
   Pure : no DOM. Coordinates out : millimetres, Y up, the origin of the file (ecad.js moves the board to (0, 0)). */

import { parseSexpr, kids, kid, atom, num, xy, flag, atoms, points, isList, arcChords, pieces, piecePoints, layerOf } from "./sexpr.js";
import { kicadFootprintNode } from "./footprint_import.js";

export const KICAD_COPPER = (name) => { const s = String(name); if (s === "F.Cu") return "top"; if (s === "B.Cu") return "bottom"; const m = /^In(\d+)\.Cu$/.exec(s); return m ? `in${m[1]}` : null; };
const PINTYPE = { input: "in", output: "out", bidirectional: "bidir", tri_state: "bidir", passive: "passive", free: "passive", unspecified: "passive", power_in: "power_in", power_out: "power_out", open_collector: "out", open_emitter: "out", no_connect: "nc" };
/** The pin type of KiCad → the one of the platform (model.js) ; « passive+no_connect » is the type before the plus. */
export const pinTypeOf = (t, name = "") => { const base = String(t || "").split("+")[0]; const v = PINTYPE[base] || "passive"; return v === "power_in" && /^(GND\w*|VSS\w*|AGND|PGND|DGND|0V)$/i.test(name) ? "gnd" : v; };

const rad = (d) => (d * Math.PI) / 180;
/** A point of a footprint (KiCad local frame, Y down) → the board, Y up. */
const fpPoint = (fp, p) => { const t = rad(fp.at[2] || 0), c = Math.cos(t), s = Math.sin(t); return [fp.at[0] + p[0] * c + p[1] * s, -(fp.at[1] - p[0] * s + p[1] * c)]; };
const up = (p) => [p[0], -p[1]];

/* the shapes of KiCad's graphic items and their arcs : read once, in pcba/sexpr.js (the footprint reader of pcba/footprint_import.js uses them too) */
export { circleThrough, arcChords, circleChords } from "./sexpr.js";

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
    const at = xy(F, "at") || [0, 0], lay = atom(F, "layer") || "F.Cu", fp = { at: [at[0], at[1], at[2] || 0] }, map = (p) => fpPoint(fp, p);
    /* the footprint in its own frame : the ONE reader of pcba/footprint_import.js (a .kicad_mod is read by it too) ; here, only its placement */
    const geo = kicadFootprintNode(F, { fpAngle: fp.at[2] }), name = geo.name, ref = geo.ref || "";
    const pads = geo.pads.map((p) => {
      if (p.offset) approx.push(`${ref || name} pastille ${p.n} : perçage décalé du centre de la pastille, lu centré.`);
      if (p.slot) slots++;
      const cu = p.layers.some((l) => /\*\.Cu|F&B\.Cu/.test(l)) ? ["*"] : p.layers.map(KICAD_COPPER).filter(Boolean);
      return { n: p.n, at: map(p.at), angle: p.angle + fp.at[2], w: p.w, h: p.h, shape: p.shape, kind: p.kind, drill: p.drill, slot: p.slot, plated: p.kind === "thru_hole", cu, net: netOf(p.node), pin: p.pin, type: p.type,
        rr: p.rr, fid: /fiducial/.test(p.prop), tp: /testpoint/.test(p.prop) };
    });
    for (const g of geo.graphics.edges) E.edges.push(...pieces(g, map));
    silkItems += geo.silk;
    if (geo.model !== null) E.models++;
    if (!pads.length) { noPad++; continue; }
    const attr = geo.attrs, onMap = (gs) => piecePoints(gs.flatMap((g) => pieces(g, map)));
    E.comps.push({ ref, value: geo.value || "", footprint: name.includes(":") ? name.split(":").slice(1).join(":") : name, lib: name.includes(":") ? name.split(":")[0] : "", side: lay === "B.Cu" ? "bottom" : "top",
      at: up(fp.at), angle: fp.at[2], pads, courtyard: onMap(geo.graphics.courtyard), body: onMap(geo.graphics.fab), fields: geo.fields, uid: atom(F, "uuid") || atom(F, "tstamp") || null,
      locked: flag(F, "locked"), dnp: attr.includes("dnp") || flag(F, "dnp"), noBom: attr.includes("exclude_from_bom"), noPos: attr.includes("exclude_from_pos_files"),
      boardOnly: attr.includes("board_only"), smd: attr.includes("smd") });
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
