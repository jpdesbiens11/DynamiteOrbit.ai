/* DynamiteOrbit.ai — PCBA: a board read from an IPC-2581 file (revisions B and C ; the XML file Altium, Allegro, KiCad… export), into the
   neutral board of the import (ecad.js). The standard is SOLD by IPC and was not read (registre, « ipc2581-usage ») : the structure is read
   as the consortium's published test cases write it (ipc2581.com, test cases of revisions B and C, opened on 5 décembre 2026 — nothing of
   them is copied here) : Content (dictionaries of shapes and line widths, each with its units), Ecad › CadHeader (units), CadData › Layer
   (layerFunction, side), Stackup, Step › Profile (Polygon, Cutout), Package (Pin, Outline), Component (refDes, packageRef, layerRef, part,
   height, Xform rotation and mirror, Location), LogicalNet (PinRef), LayerFeature › Set (net, padUsage, geometryUsage ; Pad with PinRef,
   Hole, Features : Line, Arc, Polyline, Contour) ; Bom (BomItem, RefDes, Characteristics) and Avl (the maker part numbers).
   Conventions checked on those files : a component is turned COUNTER-CLOCKWISE, then mirrored in X when it is on the bottom (mirror) ;
   Y up ; a pad's location is absolute. Pure : no DOM. */

import { parseXml, child, children } from "../core/xml.js";
import { arcPoints } from "./odb_read.js";

const UNIT = { MILLIMETER: 1, MM: 1, INCH: 25.4, MICRON: 0.001, MILS: 0.0254, MIL: 0.0254 };
const kOf = (u, d = 1) => UNIT[String(u || "").toUpperCase()] || d;
const num = (v, d = 0) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
const COPPER = /^(CONDUCTOR|SIGNAL|PLANE|MIXED|CONDFILM|CONDFOIL|POWER_GROUND|COATINGCOND)$/i;
const NONET = /^(|no ?net|nonet|\$none\$|n\/c)$/i;
const netOf = (v) => (v === undefined || NONET.test(String(v).trim()) ? null : String(v).trim());
const rotCcw = (p, deg) => { const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const near = (a, b, t = 0.01) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= t;

/** The points of a Polygon, Cutout or Polyline (PolyBegin, PolyStepSegment, PolyStepCurve — an arc in chords), in mm, shifted by `off`. */
export function polyPoints(el, k, off = [0, 0]) {
  const pts = [], P = (x, y) => [num(x) * k + off[0], num(y) * k + off[1]];
  for (const s of el.kids) {
    if (s.name === "PolyBegin" || s.name === "PolyStepSegment") pts.push(P(s.attrs.x, s.attrs.y));
    else if (s.name === "PolyStepCurve" && pts.length) { const b = P(s.attrs.x, s.attrs.y), c = P(s.attrs.centerX, s.attrs.centerY); pts.push(...arcPoints(pts[pts.length - 1], b, c, s.attrs.clockwise === "true").slice(1)); }
  }
  return pts;
}
const bbox = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
/** A standard or user primitive → { shape, w, h, rot, off, approx } (mm). Unknown : null. */
export function primitive(entry, k) {
  const prim = entry.kids.find((x) => !/^(FillDescRef|LineDescRef|LineDesc|Xform|Location|ColorRef)$/.test(x.name)), a = prim ? prim.attrs : {};
  if (!prim) return null;
  const x = child(prim, "Xform"), rot = x ? num(x.attrs.rotation) : 0, W = (n) => num(a[n]) * k;
  switch (prim.name) {
    case "Circle": return { shape: "circle", w: W("diameter"), h: W("diameter"), rot: 0 };
    case "RectCenter": return { shape: "rect", w: W("width"), h: W("height"), rot };
    case "RectRound": return { shape: "roundrect", w: W("width"), h: W("height"), rot, rr: Math.min(0.5, W("radius") / Math.max(1e-9, Math.min(W("width"), W("height")))) };
    case "RectCham": return { shape: "custom", w: W("width"), h: W("height"), rot, approx: "rectangle chanfreiné : décrit par son rectangle" };
    case "Oval": return { shape: "oval", w: W("width"), h: W("height"), rot };
    case "Ellipse": return { shape: "oval", w: W("width"), h: W("height"), rot, approx: "ellipse : décrite par l'oblong de mêmes côtés" };
    case "RectCorner": { const llx = W("lowerLeftX"), lly = W("lowerLeftY"), urx = W("upperRightX"), ury = W("upperRightY"); return { shape: "rect", w: urx - llx, h: ury - lly, rot, off: [(llx + urx) / 2, (lly + ury) / 2] }; }
    case "Diamond": case "Hexagon": case "Octagon": case "Triangle": return { shape: "custom", w: W("width") || W("length"), h: W("height") || W("length") || W("width"), rot, approx: "losange, hexagone, octogone ou triangle : décrit par son rectangle" };
    case "Donut": case "Thermal": case "Moire": return { shape: "circle", w: W("outerDiameter") || W("diameter"), h: W("outerDiameter") || W("diameter"), rot: 0, approx: "anneau ou pastille thermique : décrit par son disque" };
    case "Contour": case "UserSpecial": {
      const pts = prim.name === "Contour" ? (child(prim, "Polygon") ? polyPoints(child(prim, "Polygon"), k) : []) : prim.kids.flatMap((g) => (g.name === "Contour" && child(g, "Polygon") ? polyPoints(child(g, "Polygon"), k) : g.name === "Polyline" || g.name === "Polygon" ? polyPoints(g, k) : g.name === "Line" ? [[num(g.attrs.startX) * k, num(g.attrs.startY) * k], [num(g.attrs.endX) * k, num(g.attrs.endY) * k]] : []));
      if (!pts.length) return null;
      const b = bbox(pts); return { shape: "custom", w: b[2] - b[0], h: b[3] - b[1], rot, off: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], approx: "forme libre : décrite par son rectangle" };
    }
    default: return null;
  }
}

/** The text of an IPC-2581 file → the neutral board. o : { file } */
export function readIpc2581(text, o = {}) {
  const R = parseXml(text);
  if (R.name !== "IPC-2581") throw new Error("Ce fichier XML n'est pas un fichier IPC-2581 (élément racine « IPC-2581 » attendu).");
  const unread = [], approx = [], said = (L, t) => { if (!L.includes(t)) L.push(t); };
  const rev = R.attrs.revision || "", ecad = child(R, "Ecad"), cad = ecad && child(ecad, "CadData");
  if (!cad) throw new Error("Fichier IPC-2581 sans données de CAO (Ecad › CadData) : exportez la carte entière, pas seulement la nomenclature ou l'empilage.");
  if (!rev || rev === "A") said(approx, "Révision A de l'IPC-2581 (ou révision non dite) : lue comme les révisions B et C — exportez en révision B ou C si quelque chose manque.");
  const K = kOf(child(ecad, "CadHeader") && child(ecad, "CadHeader").attrs.units, 1), content = child(R, "Content") || { kids: [] };
  /* the dictionaries : shapes and line widths, each in its own units */
  const prims = new Map(), lines = new Map();
  for (const d of content.kids) {
    const k = kOf(d.attrs.units, K);
    if (d.name === "DictionaryStandard") for (const e of children(d, "EntryStandard")) prims.set(e.attrs.id, primitive(e, k));
    if (d.name === "DictionaryUser") for (const e of children(d, "EntryUser")) prims.set(e.attrs.id, primitive(e, k));
    if (d.name === "DictionaryLineDesc") for (const e of children(d, "EntryLineDesc")) { const L = child(e, "LineDesc"); if (L) lines.set(e.attrs.id, num(L.attrs.lineWidth) * k); }
  }
  const shapeOf = (el) => { const r = child(el, "StandardPrimitiveRef") || child(el, "UserPrimitiveRef"); const s = r ? prims.get(r.attrs.id) : null; if (s && s.approx) said(approx, `Pastilles : ${s.approx}.`); return s; };
  const widthOf = (el) => { const r = child(el, "LineDescRef"), L = child(el, "LineDesc"); return r ? lines.get(r.attrs.id) || 0 : L ? num(L.attrs.lineWidth) * K : 0; };
  /* the layers : copper in the order of the stack-up, the others named */
  const layerEls = children(cad, "Layer").length ? children(cad, "Layer") : children(cad, "LayerDesc/Layer"), stack = child(cad, "Stackup") || child(cad, "LayerDesc/Stackup");
  const seq = new Map(); if (stack) for (const g of children(stack, "StackupGroup")) for (const s of children(g, "StackupLayer")) seq.set(s.attrs.layerOrGroupRef, { n: num(s.attrs.sequence, seq.size + 1), t: num(s.attrs.thickness) * K });
  const cu = layerEls.filter((l) => COPPER.test(l.attrs.layerFunction || "")).map((l, i) => ({ name: l.attrs.name, side: String(l.attrs.side || "").toUpperCase(), i, n: seq.has(l.attrs.name) ? seq.get(l.attrs.name).n : i }));
  cu.sort((a, b) => (a.side === "TOP" ? -1 : b.side === "TOP" ? 1 : a.side === "BOTTOM" ? 1 : b.side === "BOTTOM" ? -1 : a.n - b.n));
  if (!cu.length) throw new Error("Aucune couche de cuivre déclarée (Layer layerFunction « CONDUCTOR », « SIGNAL », « PLANE »…).");
  const keyOf = new Map(cu.map((l, i) => [l.name, i === 0 ? "top" : i === cu.length - 1 && cu.length > 1 ? "bottom" : `in${i}`]));
  const sideOfLayer = new Map(layerEls.map((l) => [l.attrs.name, String(l.attrs.side || "").toUpperCase()]));
  const others = layerEls.filter((l) => !COPPER.test(l.attrs.layerFunction || "") && !/^(DRILL|DIEL\w*|ROUTE|V_CUT)$/i.test(l.attrs.layerFunction || ""));
  if (others.length) unread.push(`${others.length} couche(s) de sérigraphie, de vernis, de pâte, d'assemblage ou de documentation : non reprises — la plateforme les refait.`);
  const sw = child(R, "HistoryRecord/FileRevision/SoftwarePackage"), hist = child(R, "HistoryRecord");
  const E = { from: "ipc2581", file: o.file || "", version: rev ? `IPC-2581 révision ${rev}` : "IPC-2581", generator: sw ? [sw.attrs.vendor, sw.attrs.name, sw.attrs.revision].filter(Boolean).join(" ") : (hist && hist.attrs.software) || "",
    layers: Math.max(2, cu.length), thickness: null, copper: null, finish: null, mask: null, edges: [], holes: [], comps: [], nets: [], classes: {}, netClass: {}, tracks: [], vias: [], zones: [], notes: { unread, approx } };
  if (stack && num(stack.attrs.overallThickness) > 0) E.thickness = num(stack.attrs.overallThickness) * K;
  const top = seq.get(cu[0].name); if (top && top.t > 0) E.copper = Math.round(top.t * 1000);
  unread.push("Finition, vernis et matériaux de l'empilage : non lus — à entrer dans l'Empilage.");
  /* the step */
  const steps = children(cad, "Step"), want = child(content, "StepRef"), step = (want && steps.find((s) => s.attrs.name === want.attrs.name)) || steps[0];
  if (!step) throw new Error("Fichier IPC-2581 sans « Step » : rien à lire de la carte.");
  if (steps.length > 1) approx.push(`${steps.length} « steps » dans le fichier (un panneau, des variantes) : seul « ${step.attrs.name} » est lu.`);
  const prof = child(step, "Profile");
  if (prof) for (const p of prof.kids) if (p.name === "Polygon" || p.name === "Cutout") { const pts = polyPoints(p, K); if (pts.length > 2) E.edges.push({ t: "P", pts }); }
  if (!E.edges.length) approx.push("Pas de profil (Step › Profile) : le contour sera le rectangle autour du cuivre.");
  /* the packages, the logical nets */
  const packages = new Map(children(step, "Package").map((p) => [p.attrs.name, p]));
  const logical = new Map();
  for (const n of children(step, "LogicalNet")) { const name = netOf(n.attrs.name); if (!name) continue; for (const r of n.kids) if (r.name === "PinRef" || r.name === "LogicalNetPin") logical.set(`${r.attrs.componentRef}|${r.attrs.pin}`, name); }
  /* the features of every layer : pads, holes, tracks, pours */
  const pinPads = new Map(), viaPads = [], loose = [], holes = []; let tear = 0, texts = 0, prim = 0, slots = 0;
  for (const lf of children(step, "LayerFeature")) {
    const L = lf.attrs.layerRef, key = keyOf.get(L);
    for (const set of children(lf, "Set")) {
      const net = netOf(set.attrs.net), use = String(set.attrs.padUsage || "").toUpperCase(), geo = String(set.attrs.geometryUsage || "").toUpperCase();
      for (const h of children(set, "Hole")) holes.push({ at: [num(h.attrs.x) * K, num(h.attrs.y) * K], d: num(h.attrs.diameter) * K, plated: !/^NON/i.test(h.attrs.platingStatus || ""), via: /^VIA$/i.test(h.attrs.platingStatus || ""), net });
      slots += children(set, "SlotCavity").length;
      if (!key) continue;
      if (geo === "TEARDROP") { tear++; continue; } if (geo === "TEXT") { texts++; continue; }
      for (const pd of children(set, "Pad")) {
        const loc = child(pd, "Location"), at = [num(loc && loc.attrs.x) * K, num(loc && loc.attrs.y) * K], s = shapeOf(pd); if (!s) { prim++; continue; }
        const x = child(pd, "Xform"), rot = x ? num(x.attrs.rotation) : 0, mir = x && x.attrs.mirror === "true", ang = mir ? -(s.rot + rot) : s.rot + rot;
        const off = s.off ? rotCcw(s.off, rot) : [0, 0], c = [at[0] + (mir ? -off[0] : off[0]), at[1] + off[1]], pr = child(pd, "PinRef");
        const P = { at: c, w: s.w, h: s.h, shape: s.shape, rr: s.rr, angle: ((ang % 360) + 360) % 360, layer: key, net, def: pd.attrs.padstackDefRef || "" };
        if (pr) { const id = `${pr.attrs.componentRef}|${pr.attrs.pin}`; if (!pinPads.has(id)) pinPads.set(id, { ...P, ref: pr.attrs.componentRef, pin: pr.attrs.pin, layers: [key] }); else { const q = pinPads.get(id); q.layers.push(key); if (!q.net) q.net = net; } }
        else if (use === "VIA" || /via/i.test(P.def)) { const v = viaPads.find((q) => near(q.at, c)); if (v) { v.d = Math.max(v.d, s.w, s.h); v.net = v.net || net; } else viaPads.push({ at: c, d: Math.max(s.w, s.h), net, def: P.def }); }
        else loose.push(P);
      }
      const F = child(set, "Features"); if (!F) continue;
      const fo = child(F, "Location"), off = fo ? [num(fo.attrs.x) * K, num(fo.attrs.y) * K] : [0, 0], at = (x, y) => [num(x) * K + off[0], num(y) * K + off[1]];
      for (const g of F.kids) {
        if (g.name === "Line") E.tracks.push({ net, layer: key, w: widthOf(g), pts: [at(g.attrs.startX, g.attrs.startY), at(g.attrs.endX, g.attrs.endY)], uid: null });
        else if (g.name === "Arc") E.tracks.push({ net, layer: key, w: widthOf(g), pts: arcPoints(at(g.attrs.startX, g.attrs.startY), at(g.attrs.endX, g.attrs.endY), at(g.attrs.centerX, g.attrs.centerY), g.attrs.clockwise === "true"), uid: null });
        else if (g.name === "Polyline") { const pts = polyPoints(g, K, off); if (pts.length > 1) E.tracks.push({ net, layer: key, w: widthOf(g), pts, uid: null }); }
        else if (g.name === "Contour") { const pg = child(g, "Polygon"); if (pg) { const pts = polyPoints(pg, K, off); if (pts.length > 2) E.zones.push({ net, layer: key, outline: pts, fills: [], keepout: false, name: "", uid: null }); } if (children(g, "Cutout").length) said(unread, "Ouvertures des zones de cuivre (Cutout) : non reprises — la plateforme recalcule le remplissage de ses plans."); }
        else if (g.name === "StandardPrimitiveRef" || g.name === "UserPrimitiveRef") prim++;
      }
    }
  }
  if (tear) unread.push(`${tear} goutte(s) d'arrondi (teardrops) : non reprises.`);
  if (prim) unread.push(`${prim} objet(s) de cuivre décrits par une forme seule, sans broche ni via : non repris.`);
  if (slots) unread.push(`${slots} fente(s) (SlotCavity) : non lues.`);
  if (loose.length) unread.push(`${loose.length} pastille(s) qu'aucune broche ne réclame (pattes mécaniques, pastilles libres) : non reprises.`);
  /* the holes : under a pin, under a via, else a via of their own (plated) or a hole of the board */
  const defHole = new Map(children(step, "PadStackDef").map((d) => { const h = child(d, "PadstackHoleDef"); return [d.attrs.name, h ? { d: num(h.attrs.diameter) * K, plated: !/^NON/i.test(h.attrs.platingStatus || "") } : null]; }));
  const holeAt = (p, def) => { const h = holes.find((q) => !q.used && near(q.at, p)); if (h) { h.used = true; return h; } return def && defHole.get(def) ? { ...defHole.get(def) } : null; };
  for (const v of viaPads) { const h = holeAt(v.at, v.def); E.vias.push({ net: v.net, at: v.at, d: v.d, drill: h ? h.d : Math.max(0.2, v.d - 0.3), uid: null }); if (!h) said(approx, "Vias sans perçage déclaré : perçage pris 0,3 mm sous leur pastille."); }
  /* the components */
  const bom = readBom(R, K);
  for (const C of children(step, "Component")) {
    const ref = C.attrs.refDes, pkg = packages.get(C.attrs.packageRef), x = child(C, "Xform"), loc = child(C, "Location");
    const rot = x ? num(x.attrs.rotation) : 0, mir = !!x && x.attrs.mirror === "true", side = sideOfLayer.get(C.attrs.layerRef) === "BOTTOM" || (mir && sideOfLayer.get(C.attrs.layerRef) !== "TOP") ? "bottom" : "top";
    const at = [num(loc && loc.attrs.x) * K, num(loc && loc.attrs.y) * K], put = (p) => { const q = rotCcw(p, rot); return [at[0] + (mir ? -q[0] : q[0]), at[1] + q[1]]; };
    const pads = [];
    for (const [id, P] of pinPads) if (P.ref === ref) {
      const h = holeAt(P.at, P.def), on = h ? null : P.layers.includes(side) ? side : P.layers[0];
      pads.push({ n: P.pin, at: P.at, angle: P.angle, w: P.w, h: P.h, shape: P.shape, rr: P.rr, kind: h ? (h.plated ? "thru_hole" : "np_thru_hole") : "smd", drill: h ? h.d : 0, plated: h ? h.plated : false, cu: h ? ["*"] : [on], net: logical.get(id) || P.net, pin: null, type: null, fid: /fid/i.test(ref), tp: false });
      P.used = true;
    }
    if (!pads.length && pkg) for (const pin of children(pkg, "Pin")) {      // no copper drawn for it : the pins of its package
      const pl = child(pin, "Location"), s = shapeOf(pin) || { shape: "circle", w: 0.5, h: 0.5, rot: 0 }, px = child(pin, "Xform"), p = put([num(pl && pl.attrs.x) * K, num(pl && pl.attrs.y) * K]);
      const ang = (mir ? -1 : 1) * (s.rot + (px ? num(px.attrs.rotation) : 0) + rot), h = holeAt(p, null);
      pads.push({ n: pin.attrs.number, at: p, angle: ((ang % 360) + 360) % 360, w: s.w, h: s.h, shape: s.shape, rr: s.rr, kind: h ? (h.plated ? "thru_hole" : "np_thru_hole") : "smd", drill: h ? h.d : 0, plated: h ? h.plated : false, cu: h ? ["*"] : [side], net: logical.get(`${ref}|${pin.attrs.number}`) || null, pin: null, type: null, fid: false, tp: false });
      said(approx, "Composants sans pastille dessinée dans le cuivre : leurs broches sont prises de leur boîtier (Package › Pin).");
    }
    const outline = pkg && child(pkg, "Outline/Polygon"), body = outline ? polyPoints(outline, K).map(put) : [];
    const attr = Object.fromEntries(children(C, "NonstandardAttribute").map((a) => [a.attrs.name, a.attrs.value])), b = bom.get(ref) || { fields: {} };
    const value = attr.VALUE || attr.Value || attr.Comment || b.value || "";
    E.comps.push({ ref, value, footprint: C.attrs.packageRef || "", lib: "", side, at, angle: side === "bottom" ? ((360 - rot) % 360 + 360) % 360 : ((rot % 360) + 360) % 360, height: num(C.attrs.height) * K || 0,
      pads, courtyard: [], body, fields: { ...(C.attrs.part ? { Part: C.attrs.part } : {}), ...b.fields }, uid: null, locked: false, dnp: !!b.dnp, noBom: false, noPos: false });
  }
  for (const h of holes) if (!h.used) { if (h.plated) E.vias.push({ net: h.net, at: h.at, d: h.d + 0.3, drill: h.d, uid: null }); else E.holes.push({ at: h.at, d: h.d, plated: false }); }
  E.nets = [...new Set([...logical.values(), ...E.tracks.map((t) => t.net), ...E.vias.map((v) => v.net), ...E.zones.map((z) => z.net)].filter(Boolean))].map((name) => ({ name }));
  if (!E.comps.length) unread.push("Aucun composant dans le fichier (Step › Component) : la carte est lue nue.");
  return E;
}

/** The bill of materials and the approved vendors → Map(ref → { value, dnp, fields }) : the characteristics as fields (MPN, Manufacturer…). */
function readBom(R, K) {
  const out = new Map(), avl = new Map(), names = new Map(children(R, "LogisticHeader/Enterprise").map((e) => [e.attrs.id, e.attrs.name || e.attrs.code || e.attrs.id]));
  for (const it of children(R, "Avl/AvlItem")) { const all = children(it, "AvlVmpn"), v = all.find((x) => x.attrs.chosen === "true") || all[0]; if (!v) continue; const m = child(v, "AvlMpn"), ven = child(v, "AvlVendor"); avl.set(it.attrs.OEMDesignNumber, { MPN: m ? m.attrs.name : "", Manufacturer: ven ? names.get(ven.attrs.enterpriseRef) || ven.attrs.enterpriseRef : "" }); }
  for (const it of children(R, "Bom/BomItem")) {
    const fields = {}; for (const c of children(it, "Characteristics")) for (const t of children(c, "Textual")) if (t.attrs.textualCharacteristicValue) fields[t.attrs.textualCharacteristicName] = t.attrs.textualCharacteristicValue;
    const a = avl.get(it.attrs.OEMDesignNumberRef); if (a) { if (a.MPN && !/dummy/i.test(a.MPN)) fields.MPN = a.MPN; if (a.Manufacturer && !/dummy/i.test(a.Manufacturer)) fields.Manufacturer = a.Manufacturer; }
    const value = fields.VALUE || fields.Value || fields.Comment || "";
    for (const r of children(it, "RefDes")) out.set(r.attrs.name, { value, dnp: r.attrs.populate === "false", fields });
  }
  return out;
}
