/* DynamiteOrbit.ai — PCBA: a board of the platform written as a KiCad project, for the round trip with the tools of the trade (JP, 5 décembre
   2026, programme, session C, step 5). Written from the grammar KiCad publishes (« S-Expression Format », « Board File Format »,
   dev-docs.kicad.org, read on 5 décembre 2026 : registre, « kicad-format ») and read back by the platform's own reader (pcba/kicad_pcb.js) :
   a test holds that the board comes back. What KiCad does not say is taken from usage, as for the reader (registre, « kicad-usage ») :
   Y down, an angle counter-clockwise on the screen, the angle of a pad in a board file absolute.

   The files : <id>.kicad_pcb (outline, stack-up, nets, footprints with their pads, tracks, vias, zones), <id>.kicad_pro (net classes),
   Orbit.pretty/*.kicad_mod (the footprints, in their own frame) and fp-lib-table, and <id>.orbit.json — THE BASE of the round trip : the
   board as it left, with the stable identifiers of core/uid.js, which KiCad carries as the uuid of each footprint, segment and via. KiCad
   leaves a file it does not know where it is ; bring the whole folder back and the return is read three ways (pcba/kicad_merge.js).
   The schematic is not written : the board carries its nets ; KiCad opens the board alone, and it is said. Pure : no DOM. */

import { resolveBoard, outlineOf } from "./model.js";
import { elementsOf, uidFor, isUid } from "../core/uid.js";
import { BRAND_LINE } from "../core/brand.js";

const r6 = (v) => Math.round(v * 1e6) / 1e6, f = (v) => String(r6(+v || 0));
const q = (s) => `"${String(s ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
const LAYER = (k) => (k === "top" ? "F.Cu" : k === "bottom" ? "B.Cu" : /^in(\d+)$/.test(k) ? `In${k.slice(2)}.Cu` : "F.Cu");
const SHAPE = { rect: "rect", round: "circle", oval: "oval" };
const PINTYPE = { in: "input", out: "output", bidir: "bidirectional", passive: "passive", power_in: "power_in", power_out: "power_out", gnd: "power_in", nc: "no_connect" };
export const KICAD_BASE = "dynamiteorbit/kicad-base@1";
/** The uuid of the i-th segment of a track : the track's own when it is one segment (so that a segment that came from KiCad keeps its uuid). */
export const segmentUid = (track, i, n) => (n === 1 && i === 0 ? track : uidFor(`${track}#${i}`));
const fpName = (def) => String(def.package || def.name || def.id || "IMPORT").replace(/[^\w.+-]/g, "_");

/** The uuid KiCad gets for an element : the one KiCad gave it when it came from KiCad (`ext.kicad`), else its stable identifier (stored, else
    derived : core/uid.js). → { parts: Map(ref → uuid), tracks: [uuid], vias: [uuid] } */
export function boardUids(board) {
  const out = { parts: new Map(), tracks: [], vias: [] }, k = (e) => (e.value.ext && isUid(e.value.ext.kicad) ? e.value.ext.kicad : e.uid);
  for (const e of elementsOf("board", board)) { if (e.list === "parts") out.parts.set(e.value.ref, k(e)); else if (e.list === "tracks") out.tracks.push(k(e)); else if (e.list === "vias") out.vias.push(k(e)); }
  return out;
}
/** The uuid an element of a board carries in KiCad (ext.kicad, else its uid) — what the return is matched on. */
export const kicadUid = (x) => (x && x.ext && isUid(x.ext.kicad) ? x.ext.kicad : x && x.uid);

/** One footprint, in its own frame (Y down), as a .kicad_mod. */
export function kicadModText(def) {
  const name = fpName(def), cy = def.courtyard || [def.body[0] + 0.5, def.body[1] + 0.5], rect = (w, h, layer, width) => `  (fp_rect (start ${f(-w / 2)} ${f(-h / 2)}) (end ${f(w / 2)} ${f(h / 2)}) (stroke (width ${width}) (type solid)) (fill none) (layer ${q(layer)}))`;
  const tht = (def.pads || []).some((p) => p.drill > 0 && p.plated !== false);
  return [`(footprint ${q(name)} (version 20240108) (generator "dynamiteorbit")`, `  (layer "F.Cu")`, `  (descr ${q(def.desc || `${name} — ${BRAND_LINE}`)})`, `  (attr ${tht ? "through_hole" : "smd"})`,
    rect(cy[0], cy[1], "F.CrtYd", 0.05), rect(def.body[0], def.body[1], "F.Fab", 0.1),
    ...(def.pads || []).map((p) => `  ${padText(p, [p.x, -p.y], 0, "top", null, def)}`), ")", ""].join("\n");
}
function padText(p, at, angle, side, net, def) {
  const tht = p.drill > 0, np = tht && p.plated === false, kind = !tht ? "smd" : np ? "np_thru_hole" : "thru_hole", onB = (side === "bottom") !== (p.layer === "bottom");
  const layers = tht ? '"*.Cu" "*.Mask"' : onB ? '"B.Cu" "B.Paste" "B.Mask"' : '"F.Cu" "F.Paste" "F.Mask"', pin = (def.pins || []).find((x) => String(x.n) === String(p.n));
  return `(pad ${q(/^MP\d+$/.test(p.n) ? "" : p.n)} ${kind} ${SHAPE[p.shape] || "rect"} (at ${f(at[0])} ${f(at[1])}${angle ? ` ${f(angle)}` : ""}) (size ${f(p.w)} ${f(p.h)})${tht ? ` (drill ${f(p.drill)})` : ""} (layers ${layers})${net ? ` (net ${net[0]} ${q(net[1])})` : ""}${pin && pin.name && pin.name !== String(p.n) ? ` (pinfunction ${q(pin.name)})` : ""}${pin && pin.type ? ` (pintype ${q(PINTYPE[pin.type] || "passive")})` : ""})`;
}

/** A board → the files of a KiCad project. lib : the library the board's parts name. o : { date } → { files: [{ name, text }], base } */
export function kicadProject(board, lib = {}, o = {}) {
  const R = resolveBoard(board, lib), id = String(board.id || "carte"), H = R.bbox[3], OX = 100, OY = 100 + H, K = (p) => [OX + p[0], OY - p[1]];
  const U = boardUids(board), b = board.board || {}, nets = (board.nets || []).map((n) => n.name), netIdx = new Map(nets.map((n, i) => [n, i + 1])), netOf = (name) => (name && netIdx.has(name) ? [netIdx.get(name), name] : null);
  const cu = R.layers, L = [];
  const user = [[32, "B.Adhes", "user", "B.Adhesive"], [33, "F.Adhes", "user", "F.Adhesive"], [34, "B.Paste", "user"], [35, "F.Paste", "user"], [36, "B.SilkS", "user", "B.Silkscreen"], [37, "F.SilkS", "user", "F.Silkscreen"],
    [38, "B.Mask", "user"], [39, "F.Mask", "user"], [44, "Edge.Cuts", "user"], [46, "B.CrtYd", "user", "B.Courtyard"], [47, "F.CrtYd", "user", "F.Courtyard"], [48, "B.Fab", "user"], [49, "F.Fab", "user"]];
  const cuDecl = cu.map((k) => [k === "top" ? 0 : k === "bottom" ? 31 : +k.slice(2), LAYER(k), "signal"]);
  const t = R.t || 1.6, copper = (b.copper || 35) / 1000, diel = Math.max(0.05, (t - copper * cu.length) / Math.max(1, cu.length - 1));
  L.push("(kicad_pcb", "\t(version 20240108)", '\t(generator "dynamiteorbit")', '\t(generator_version "1")', `\t(general (thickness ${f(t)}) (legacy_teardrops no))`, '\t(paper "A4")',
    `\t(title_block (title ${q(board.name || id)}) (date ${q((o.date || new Date()).toISOString().slice(0, 10))}) (rev ${q(board.rev || "")}) (comment 1 ${q(`${BRAND_LINE} — écrit par DynamiteOrbit.ai`)}) (comment 2 ${q("Base de l'aller-retour : " + id + ".orbit.json — le garder dans le dossier")}))`,
    "\t(layers", ...[...cuDecl, ...user].map((l) => `\t\t(${l[0]} ${q(l[1])} ${l[2]}${l[3] ? ` ${q(l[3])}` : ""})`), "\t)",
    "\t(setup", "\t\t(stackup", '\t\t\t(layer "F.Mask" (type "Top Solder Mask")' + (b.mask ? ` (color ${q(b.mask)})` : "") + " (thickness 0.01))",
    ...cu.flatMap((k, i) => [`\t\t\t(layer ${q(LAYER(k))} (type "copper") (thickness ${f(copper)}))`, ...(i < cu.length - 1 ? [`\t\t\t(layer ${q(`dielectric ${i + 1}`)} (type ${i % 2 ? '"prepreg"' : '"core"'}) (thickness ${f(diel)}) (material "FR4") (epsilon_r 4.5) (loss_tangent 0.02))`] : [])]),
    '\t\t\t(layer "B.Mask" (type "Bottom Solder Mask") (thickness 0.01))', ...(b.finish ? [`\t\t\t(copper_finish ${q(b.finish)})`] : []), "\t\t\t(dielectric_constraints no)", "\t\t)", "\t\t(pad_to_mask_clearance 0)", "\t)",
    '\t(net 0 "")', ...nets.map((n, i) => `\t(net ${i + 1} ${q(n)})`));
  /* the footprints : placed at the centre of the part, the pads written where the platform puts them */
  const defs = new Map();
  for (const P of R.parts) {
    const part = (board.parts || []).find((x) => x.ref === P.ref), side = P.side, rot = P.rot || 0, c = K([P.x, P.y]), th = (rot * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th), def = P.def, layer = side === "bottom" ? "B" : "F";
    const local = (abs) => { const d = [abs[0] - c[0], abs[1] - c[1]]; return [d[0] * cs - d[1] * sn, d[0] * sn + d[1] * cs]; };
    defs.set(fpName(def), def);
    const cy = def.courtyard || [def.body[0] + 0.5, def.body[1] + 0.5], uid = U.parts.get(P.ref) || uidFor(`board:${id}/parts:${P.ref}`);
    const props = [["Reference", P.ref, `${layer}.SilkS`, -1.5], ["Value", part.value || def.name || "", `${layer}.Fab`, 1.5], ["Footprint", `Orbit:${fpName(def)}`, `${layer}.Fab`, 0, true],
      ...(part.mpn ? [["MPN", part.mpn, `${layer}.Fab`, 0, true]] : []), ...(part.maker ? [["Manufacturer", part.maker, `${layer}.Fab`, 0, true]] : []), ...(part.lcsc ? [["LCSC", part.lcsc, `${layer}.Fab`, 0, true]] : [])];
    const tht = def.pads.some((p) => p.drill > 0 && p.plated !== false), rect = (w, h, lay, width) => `\t\t(fp_rect (start ${f(-w / 2)} ${f(-h / 2)}) (end ${f(w / 2)} ${f(h / 2)}) (stroke (width ${width}) (type solid)) (fill none) (layer ${q(`${layer}.${lay}`)}) (uuid ${q(uidFor(`${uid}/${lay}`))}))`;
    L.push(`\t(footprint ${q(`Orbit:${fpName(def)}`)}${part.fixed ? " locked" : ""}`, `\t\t(layer ${q(`${layer}.Cu`)})`, `\t\t(uuid ${q(uid)})`, `\t\t(at ${f(c[0])} ${f(c[1])}${rot ? ` ${f(rot)}` : ""})`,
      ...props.map(([k, v, lay, y, hide]) => `\t\t(property ${q(k)} ${q(v)} (at 0 ${f(y)}${rot ? ` ${f(rot)}` : ""}) (layer ${q(lay)})${hide ? " (hide yes)" : ""} (uuid ${q(uidFor(`${uid}/${k}`))}) (effects (font (size 1 1) (thickness 0.15))))`),
      `\t\t(attr ${tht ? "through_hole" : "smd"}${part.dnp ? " dnp" : ""})`, rect(cy[0], cy[1], "CrtYd", 0.05), rect(def.body[0], def.body[1], "Fab", 0.1),
      ...P.pads.map((i) => { const pad = R.pads[i], dp = def.pads.find((x) => String(x.n) === pad.n) || pad; return `\t\t${padText(dp, local(K([pad.x, pad.y])), rot, side, netOf(pad.net), def)}`; }), "\t)");
  }
  /* the outline : a rectangle with its rounded corners as arcs, or the polygon ; cut-outs ; holes */
  const gl = (a, c) => `\t(gr_line (start ${f(a[0])} ${f(a[1])}) (end ${f(c[0])} ${f(c[1])}) (stroke (width 0.05) (type default)) (layer "Edge.Cuts"))`;
  const ga = (a, m, c) => `\t(gr_arc (start ${f(a[0])} ${f(a[1])}) (mid ${f(m[0])} ${f(m[1])}) (end ${f(c[0])} ${f(c[1])}) (stroke (width 0.05) (type default)) (layer "Edge.Cuts"))`;
  const poly = (pts, layer = "Edge.Cuts") => `\t(gr_poly (pts ${pts.map((p) => `(xy ${f(p[0])} ${f(p[1])})`).join(" ")}) (stroke (width 0.05) (type default)) (fill none) (layer ${q(layer)}))`;
  if (Array.isArray(b.outline) && b.outline.length >= 3) L.push(poly(b.outline.map(K)));
  else {
    const [w, h] = b.size || [R.w, R.h], r = Math.min(+b.r || 0, w / 2, h / 2), s = r * (1 - Math.SQRT1_2), P = (x, y) => K([x, y]);
    if (r > 1e-9) L.push(gl(P(r, 0), P(w - r, 0)), ga(P(w - r, 0), P(w - s, s), P(w, r)), gl(P(w, r), P(w, h - r)), ga(P(w, h - r), P(w - s, h - s), P(w - r, h)), gl(P(w - r, h), P(r, h)), ga(P(r, h), P(s, h - s), P(0, h - r)), gl(P(0, h - r), P(0, r)), ga(P(0, r), P(s, s), P(r, 0)));
    else L.push(poly(outlineOf(b).map(K)));
  }
  for (const c of R.cutouts) L.push(poly(c.map(K)));
  for (const x of R.holes) { const c = K([x.x, x.y]); L.push(`\t(gr_circle (center ${f(c[0])} ${f(c[1])}) (end ${f(c[0] + x.d / 2)} ${f(c[1])}) (stroke (width 0.05) (type default)) (fill none) (layer "Edge.Cuts"))`); }
  /* copper : a segment per piece of a track (an arc as an arc), vias, the planes and the partial pours as zones */
  (board.tracks || []).forEach((T, ti) => {
    const u = U.tracks[ti], n = netOf(T.net), w = f(T.w), layer = q(LAYER(T.layer)), pts = T.pts.map(K), tail = `(width ${w}) (layer ${layer})${n ? ` (net ${n[0]})` : ""}`;
    if (T.arc && pts.length > 2) { L.push(`\t(arc (start ${f(pts[0][0])} ${f(pts[0][1])}) (mid ${f(K(T.arc)[0])} ${f(K(T.arc)[1])}) (end ${f(pts.at(-1)[0])} ${f(pts.at(-1)[1])}) ${tail} (uuid ${q(segmentUid(u, 0, 1))}))`); return; }
    for (let i = 1; i < pts.length; i++) L.push(`\t(segment (start ${f(pts[i - 1][0])} ${f(pts[i - 1][1])}) (end ${f(pts[i][0])} ${f(pts[i][1])}) ${tail} (uuid ${q(segmentUid(u, i - 1, pts.length - 1))}))`);
  });
  (board.vias || []).forEach((V, vi) => { const c = K(V.at), n = netOf(V.net); L.push(`\t(via (at ${f(c[0])} ${f(c[1])}) (size ${f(V.d)}) (drill ${f(V.drill)}) (layers "F.Cu" "B.Cu")${n ? ` (net ${n[0]})` : ""} (uuid ${q(U.vias[vi])}))`); });
  const zone = (net, layer, pts, key, uuid) => { const n = netOf(net); return [`\t(zone (net ${n ? n[0] : 0}) (net_name ${q(n ? n[1] : "")}) (layer ${q(LAYER(layer))}) (uuid ${q(uuid || uidFor(`board:${id}/zones:${key}`))}) (hatch edge 0.5)`,
    "\t\t(connect_pads (clearance 0.3))", "\t\t(min_thickness 0.25) (filled_areas_thickness no)", "\t\t(fill yes (thermal_gap 0.5) (thermal_bridge_width 0.5))", `\t\t(polygon (pts ${pts.map(K).map((p) => `(xy ${f(p[0])} ${f(p[1])})`).join(" ")}))`, "\t)"].join("\n"); };
  for (const p of board.planes || []) L.push(zone(p.net, p.layer, R.outline, `${p.net}@${p.layer}`));
  (board.pours || []).forEach((z, i) => { const pts = z && (z.pts || z.outline); if (z && z.layer && Array.isArray(pts) && pts.length > 2) L.push(zone(z.net, z.layer, pts, `pour#${i}`, z.ext && isUid(z.ext.kicad) ? z.ext.kicad : null)); });
  L.push(")", "");
  /* the project, the library, the base */
  const classes = (board.rules && board.rules.classes) || {}, pro = { meta: { filename: `${id}.kicad_pro`, version: 1 }, board: { design_settings: {} },
    net_settings: { classes: [{ name: "Default", clearance: 0.2, track_width: 0.25, via_diameter: 0.6, via_drill: 0.3 }, ...Object.entries(classes).filter(([k]) => k !== "Default").map(([name, c]) => ({ name, clearance: c.clearance || 0.2, track_width: c.track || 0.25, via_diameter: (c.via || [])[0] || 0.6, via_drill: (c.via || [])[1] || 0.3 }))],
      meta: { version: 3 }, netclass_patterns: (board.nets || []).filter((n) => n.class && classes[n.class]).map((n) => ({ netclass: n.class, pattern: n.name })) }, text_variables: { ORBIT: BRAND_LINE } };
  const base = JSON.parse(JSON.stringify(board)), parts = base.parts || [];
  const E = new Map(elementsOf("board", board).map((e) => [e.value, e.uid])), put = (x, kid) => { if (!isUid(x.uid)) x.uid = E.get(x._src) || kid; if (kid !== x.uid) x.ext = { ...(x.ext || {}), kicad: kid }; delete x._src; };
  (board.parts || []).forEach((p, i) => { parts[i]._src = p; put(parts[i], U.parts.get(p.ref)); }); (board.tracks || []).forEach((t, i) => { base.tracks[i]._src = t; put(base.tracks[i], U.tracks[i]); }); (board.vias || []).forEach((v, i) => { base.vias[i]._src = v; put(base.vias[i], U.vias[i]); });
  const files = [{ name: `${id}.kicad_pcb`, text: L.join("\n") }, { name: `${id}.kicad_pro`, text: `${JSON.stringify(pro, null, 2)}\n` },
    { name: "fp-lib-table", text: `(fp_lib_table\n\t(version 7)\n\t(lib (name "Orbit") (type "KiCad") (uri "\${KIPRJMOD}/Orbit.pretty") (options "") (descr ${q(`Empreintes écrites par ${BRAND_LINE}`)}))\n)\n` },
    ...[...defs].map(([name, def]) => ({ name: `Orbit.pretty/${name}.kicad_mod`, text: kicadModText(def) })),
    { name: `${id}.orbit.json`, text: `${JSON.stringify({ format: KICAD_BASE, board: id, at: (o.date || new Date()).toISOString(), note: `${BRAND_LINE} — la carte telle qu'elle est partie vers KiCad : la base de l'aller-retour. Gardez ce fichier dans le dossier et rapportez le dossier entier.`, base }, null, 1)}\n` }];
  return { files, base };
}
