/* DynamiteOrbit.ai — PCBA: a board made in another tool (KiCad, ODB++, Gerber, IPC-2581), from the neutral board its reader writes, to a
   board document of the platform (model.js, "DW board/1") — one shape for every importer, so that what is kept, what is approached and what
   is not read is decided once.

   The neutral board (millimetres, Y up, any origin) :
   { from, file, version, generator, layers, thickness, copper (µm), finish, mask,
     edges: [{ t: "L", a, b } | { t: "A", a, m, b } | { t: "C", c, r } | { t: "P", pts }],             the profile (Edge.Cuts), in pieces
     holes: [{ at, d, plated }],                                                                      holes of the board itself
     comps: [{ ref, value, footprint, lib, side, at, angle, uid, locked, dnp, noBom, noPos, fields, height (mm, when the file gives it),
               courtyard: [[x, y]…], body: [[x, y]…],                                                 points of the courtyard and of the fab outline
               pads: [{ n, at, angle (absolute), w, h, shape, kind, drill, slot, plated, cu, net, pin, type, rr, fid, tp }] }],
     nets: [{ name }], classes: { name: { track, clearance, via } }, netClass: { net: class },
     tracks: [{ net, layer, w, pts, uid, arc }], vias: [{ net, at, d, drill, uid, span }],
     zones: [{ net, layer, outline, fills, keepout, name, uid }], notes: { unread: [], approx: [] } }

   What the board keeps of its source : `imported` (the tool, the file, the date, what was not read), and on each part, track and via the
   identifier the other tool gave it (`ext: { kicad: uuid }`) — so that a second import finds them again. Everything read carries the origin
   of core/uid.js, `externe:<tool>` (« externe:KiCad ») : locked by default, Placer, Router and the regeneration of the blocks leave it as it is
   (a person unlocks what is to move). Pure : no DOM. */

import { layerCount, copperLayers, place, turned, resolveBoard, emptyBoard, CLASSES } from "./model.js";
import { LIBRARY, PREFIX } from "./library.js";
import { cleanPoly, bboxOf, DRILL_MAX } from "./outline.js";
import { polyArea, inPoly } from "./geom2d.js";
import { arcChords, circleChords, pinTypeOf } from "./kicad_pcb.js";
import { asOrigin } from "../core/uid.js";

const r3 = (v) => Math.round(v * 1000) / 1000, r4 = (v) => Math.round(v * 10000) / 10000;
const near = (a, b, t = 0.01) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= t;
export const SOURCES = { kicad: "KiCad", odb: "ODB++", gerber: "Gerber", ipc2581: "IPC-2581", altium: "Altium" };
/** The origin (core/uid.js) of what a source brings : « externe:KiCad ». */
export const originOfSource = (from) => asOrigin(SOURCES[from] || from) || "externe";

/* ---------- the profile : pieces → closed loops ---------- */
function polyline(p) { return p.t === "L" ? [p.a, p.b] : p.t === "A" ? arcChords(p.a, p.m, p.b, 0.02) : null; }
/** The pieces of a profile chained into closed loops (no farther than 0,02 mm from the arcs). → { loops, open } */
export function chainLoops(edges, tol = 0.01) {
  const loops = [], segs = [];
  for (const p of edges || []) {
    if (p.t === "C") loops.push(circleChords(p.c, p.r, 0.02));
    else if (p.t === "P") { const pts = near(p.pts[0], p.pts[p.pts.length - 1]) ? p.pts.slice(0, -1) : p.pts; if (pts.length >= 3) loops.push(pts); }
    else { const l = polyline(p); if (l) segs.push(l); }
  }
  let open = 0;
  const used = new Array(segs.length).fill(false);
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue;
    used[i] = true; const loop = [...segs[i]];
    for (let guard = 0; guard < segs.length; guard++) {
      if (near(loop[0], loop[loop.length - 1], tol) && loop.length > 2) break;
      const end = loop[loop.length - 1]; let found = false;
      for (let j = 0; j < segs.length; j++) {
        if (used[j]) continue;
        const s = segs[j];
        if (near(s[0], end, tol)) { loop.push(...s.slice(1)); used[j] = found = true; break; }
        if (near(s[s.length - 1], end, tol)) { loop.push(...[...s].reverse().slice(1)); used[j] = found = true; break; }
      }
      if (!found) break;
    }
    if (near(loop[0], loop[loop.length - 1], tol) && loop.length > 3) loops.push(loop.slice(0, -1)); else open++;
  }
  return { loops, open };
}

/* ---------- a footprint → a component of the board's library, and its part ---------- */
const KIND = [[/^(FID|FD)\d*$/i, "fiducial"], [/^TP\d*$/i, "testpoint"], [/^(SW|S|BTN)\d*$/i, "switch"], [/^(MH|H|HOLE)\d*$/i, "mechanical"], [/^FB\d*$/i, "inductor"],
  [/^R\d*$/i, "resistor"], [/^(C|CP)\d*$/i, "capacitor"], [/^L\d*$/i, "inductor"], [/^LED\d*$/i, "led"], [/^D\d*$/i, "diode"], [/^Q\d*$/i, "transistor"], [/^(U|IC)\d*$/i, "ic"],
  [/^(J|P|CN|CON|X)\d*$/i, "connector"], [/^F\d*$/i, "fuse"], [/^Y\d*$/i, "crystal"], [/^K\d*$/i, "relay"], [/^T\d*$/i, "transformer"], [/^(BT|B)\d*$/i, "other"]];
/** The kind of a part from its reference (and its footprint, for a LED or a MOSFET). */
export function kindOfRef(ref, fp = "") {
  const k = (KIND.find(([re]) => re.test(String(ref))) || [0, "other"])[1];
  if (k === "diode" && /LED/i.test(fp)) return "led";
  if (k === "transistor" && /(MOS|FET|DPAK|TO-?220|PowerPAK)/i.test(fp)) return "mosfet";
  return k;
}
/** A height for a kind of part — an example : the file gives none (KiCad keeps it in the 3D model). */
const HEIGHT = { resistor: 0.5, capacitor: 0.8, inductor: 2, diode: 1, led: 0.8, transistor: 1.1, mosfet: 1.5, ic: 1.2, mcu: 1.4, connector: 6, terminal: 10, fuse: 1, crystal: 0.9, relay: 15, transformer: 10, switch: 4, testpoint: 0.1, fiducial: 0.05, mechanical: 0.1, other: 2 };
const FIELD = { mpn: /^(mpn|mfr[ _]?p\/?n|mfr[ _]?part|manufacturer[ _]?part([ _]?(number|no|num|#))?|part[ _]?number|pn)$/i, maker: /^(manufacturer|mfr|mfg|maker|manufacturer[ _]?name|vendor)$/i,
  lcsc: /^(lcsc|lcsc[ _#]*(part)?[ _#]*(number|no|num)?|jlc(pcb)?[ _#]*(part)?[ _#]*(number|no|num)?)$/i };
export const fieldsOf = (fields = {}) => { const out = {}; for (const [k, v] of Object.entries(fields)) for (const [what, re] of Object.entries(FIELD)) if (!out[what] && re.test(k.trim()) && String(v).trim() && !/^~$/.test(v)) out[what] = String(v).trim(); return out; };

/** A point of the board → the local frame of a part of the platform (the inverse of model.js place()). */
export function unplace(pt, part) {
  let x = pt[0] - part.at[0], y = pt[1] - part.at[1];
  for (let q = ((Math.round((part.rot || 0) / 90) % 4) + 4) % 4; q > 0; q--) [x, y] = [y, -x];
  if ((part.side || "top") === "bottom") x = -x;
  return [x, y];
}
const mod = (a, m) => ((a % m) + m) % m;
const SHAPE = { circle: "round", oval: "oval", rect: "rect", roundrect: "rect", trapezoid: "rect", custom: "rect", chamfered_rect: "rect" };

/** The neutral board → { board (a board document), notes: { unread, approx }, stats }. o : { id, name, date }. */
export function boardFromEcad(E, o = {}) {
  const unread = [...((E.notes && E.notes.unread) || [])], approx = [...((E.notes && E.notes.approx) || [])], n = layerCount(E.layers || 2), cuKeys = copperLayers(n);
  /* the outline, its cut-outs and its holes */
  const { loops, open } = chainLoops(E.edges);
  if (open) approx.push(`${open} morceau(x) du contour (Edge.Cuts) ne se referme(nt) pas : laissé(s) de côté.`);
  const sorted = loops.map((l) => ({ l, a: Math.abs(polyArea(l)) })).sort((p, q) => q.a - p.a);
  let outline = sorted.length ? sorted[0].l : null;
  const everything = [...(E.comps || []).flatMap((c) => c.pads.map((p) => p.at)), ...(E.tracks || []).flatMap((t) => t.pts), ...(E.vias || []).map((v) => v.at)];
  if (!outline) {
    if (!everything.length) throw new Error("Rien à lire : ni contour, ni composant, ni piste.");
    const b = bboxOf(everything); outline = [[b[0] - 2, b[1] - 2], [b[2] + 2, b[1] - 2], [b[2] + 2, b[3] + 2], [b[0] - 2, b[3] + 2]];
    approx.push("Aucun contour de carte (Edge.Cuts) : un rectangle à 2 mm autour du cuivre est pris — à remplacer par le vrai contour.");
  }
  const bb = bboxOf(outline), sh = [-bb[0], -bb[1]], mv = (p) => [r4(p[0] + sh[0]), r4(p[1] + sh[1])];
  const board = emptyBoard(o.id || "IMPORT", o.name || "Carte importée"), B = board.board, holes = [];
  const out = cleanPoly(outline.map(mv), true), obb = bboxOf(out), w = r3(obb[2] - obb[0]), h = r3(obb[3] - obb[1]);
  const isRect = out.length === 4 && out.every((p) => (Math.abs(p[0] - obb[0]) < 1e-3 || Math.abs(p[0] - obb[2]) < 1e-3) && (Math.abs(p[1] - obb[1]) < 1e-3 || Math.abs(p[1] - obb[3]) < 1e-3));
  Object.assign(B, { size: [w, h], r: 0, t: E.thickness || 1.6, layers: n, copper: E.copper || 35, finish: finishOf(E.finish) || B.finish, mask: maskOf(E.mask) || B.mask, holes });
  if (isRect) B.shape = "rect"; else { B.outline = out; B.shape = "poly"; }
  const cutouts = [];
  for (const { l } of sorted.slice(1)) {
    if (!inPoly(l[0], outline)) { approx.push("Un contour fermé hors de la carte : laissé de côté."); continue; }
    const c = bboxOf(l), d = Math.max(c[2] - c[0], c[3] - c[1]), round = Math.abs((c[2] - c[0]) - (c[3] - c[1])) < 0.02 && Math.abs(Math.abs(polyArea(l)) - Math.PI * d * d / 4) < 0.02 * d * d;
    if (round && d <= DRILL_MAX) holes.push({ at: mv([(c[0] + c[2]) / 2, (c[1] + c[3]) / 2]), d: r3(d), plated: false, kind: "mount" });
    else cutouts.push({ kind: "cutout", pts: cleanPoly(l.map(mv), false) });
  }
  if (cutouts.length) B.cutouts = cutouts;
  for (const x of E.holes || []) holes.push({ at: mv(x.at), d: r3(x.d), plated: !!x.plated, kind: "mount" });

  /* components : one library entry per footprint and orientation, one part per footprint placed */
  const lib = {}, keys = new Map(), refs = new Set(), nets = new Map(), ext = (uid) => (uid ? { [E.from]: uid } : undefined), origin = originOfSource(E.from);
  let residual = 0, rounded = 0, shaped = 0, renamed = 0, noNet = 0;
  const netPins = (name, pin) => { if (!nets.has(name)) nets.set(name, []); nets.get(name).push(pin); };
  for (const C of E.comps || []) {
    const quarter = Math.round(mod(C.angle || 0, 360) / 90) % 4, exact = Math.abs(mod(C.angle || 0, 90)) < 1e-6 || Math.abs(mod(C.angle || 0, 90) - 90) < 1e-6;
    const part0 = { at: C.at.map((v, i) => v + sh[i]), rot: exact ? quarter * 90 : 0, side: C.side };
    if (!exact) residual++;
    const local = (p) => unplace(mv(p), part0), padsL = [];
    let mp = 0;
    for (const P of C.pads) {
      const ab = mod(P.angle || 0, 180), sq = Math.abs(ab) < 1e-6 || Math.abs(ab - 180) < 1e-6, qt = Math.abs(ab - 90) < 1e-6, roundish = P.shape === "circle" || (P.shape === "oval" && Math.abs(P.w - P.h) < 1e-6);
      let aw = P.w, ah = P.h;
      if (qt) [aw, ah] = [P.h, P.w];
      else if (!sq && !roundish) { const t = (P.angle * Math.PI) / 180, c = Math.abs(Math.cos(t)), s = Math.abs(Math.sin(t)); aw = P.w * c + P.h * s; ah = P.w * s + P.h * c; shaped++; }
      const [lw, lh] = turned(aw, ah, part0.rot), [x, y] = local(P.at);
      if (P.shape === "roundrect" || P.shape === "trapezoid" || P.shape === "custom" || P.shape === "chamfered_rect") rounded++;
      const num = P.n !== "" ? P.n : `MP${++mp}`;
      padsL.push({ n: num, x, y, w: r4(lw), h: r4(lh), shape: SHAPE[P.shape] || "rect", drill: P.drill || 0, plated: P.drill > 0 ? !!P.plated : undefined, net: P.net, pin: P.pin, type: P.type, src: P });
    }
    /* the centre of the part : the middle of its courtyard (else of its fab outline, else of its pads) — the platform keeps a part about its centre */
    const pts = (C.courtyard.length ? C.courtyard : C.body.length ? C.body : []).map(local), padBox = bboxOf(padsL.flatMap((p) => [[p.x - p.w / 2, p.y - p.h / 2], [p.x + p.w / 2, p.y + p.h / 2]]));
    const cb = pts.length ? bboxOf(pts) : padBox, c = [r4((cb[0] + cb[2]) / 2), r4((cb[1] + cb[3]) / 2)];
    const at = place(c, part0).map(r4), fab = C.body.length ? bboxOf(C.body.map(local)) : padBox, kind = kindOfRef(C.ref, C.footprint) === "other" && C.pads.some((p) => p.fid) ? "fiducial" : C.pads.some((p) => p.tp) && C.pads.length === 1 ? "testpoint" : kindOfRef(C.ref, C.footprint);
    const given = C.height > 0, body = [r3(Math.max(0.2, fab[2] - fab[0])), r3(Math.max(0.2, fab[3] - fab[1])), given ? r3(C.height) : HEIGHT[kind] || 1], court = C.courtyard.length ? [r3(cb[2] - cb[0]), r3(cb[3] - cb[1])] : [r3(body[0] + 0.5), r3(body[1] + 0.5)];
    const pads = padsL.map((p) => { const q = { n: p.n, x: r4(p.x - c[0]), y: r4(p.y - c[1]), w: p.w, h: p.h, shape: p.shape }; if (p.drill) { q.drill = r3(p.drill); if (!p.plated) q.plated = false; } return q; });
    const pins = [], seen = new Map();
    for (const p of padsL) if (!seen.has(p.n)) { const name = p.pin && p.pin !== "~" ? p.pin : p.n; seen.set(p.n, true); pins.push({ n: p.n, name, type: p.src.kind === "np_thru_hole" ? "nc" : pinTypeOf(p.type, name) }); }
    const fpName = C.footprint || "IMPORT", key = JSON.stringify([fpName, pads, pins, body, court]);
    let id = keys.get(key);
    if (!id) {
      id = fpName.replace(/[^\w.+\-]/g, "_").slice(0, 60) || "IMPORT"; if (LIBRARY[id]) id = `${id}-import`;
      for (let k = 2; lib[id]; k++) id = `${fpName.replace(/[^\w.+\-]/g, "_").slice(0, 56)}~${k}`;
      keys.set(key, id);
      lib[id] = { id, kind, prefix: PREFIX[kind] || "X", name: fpName, package: fpName, desc: `Empreinte importée de ${SOURCES[E.from] || E.from}${C.lib ? ` (bibliothèque ${C.lib})` : ""}.`, pins, pads, body, courtyard: court, zGuess: !given,
        coat: !["connector", "terminal", "switch", "testpoint", "fiducial"].includes(kind), polar: pins.length > 2 || ["diode", "led"].includes(kind), ratings: {}, price: 0, mpn: "", maker: "", lcsc: "", buy: !(C.noBom && C.noPos),
        src: { from: E.from, footprint: C.lib ? `${C.lib}:${fpName}` : fpName, origin: [r4(-c[0]), r4(-c[1])], angle: exact ? 0 : r3(C.angle || 0) } };
    }
    let ref = String(C.ref || "").trim();
    if (!ref || /[?*]/.test(ref) || refs.has(ref)) { const base = (ref.replace(/[?*\d]+$/g, "") || PREFIX[kind] || "X").replace(/[^\w]/g, ""); let k = 1; while (refs.has(`${base}${k}`)) k++; ref = `${base}${k}`; renamed++; }
    refs.add(ref);
    const F = fieldsOf(C.fields), part = { ref, comp: id, value: C.value || "", at, rot: part0.rot, side: C.side, origin };
    if (F.mpn) part.mpn = F.mpn; if (F.maker) part.maker = F.maker; if (F.lcsc) part.lcsc = F.lcsc; if (C.dnp) part.dnp = true; if (C.locked) part.fixed = true;
    if (C.uid) part.ext = ext(C.uid);
    const nc = [];
    for (const p of padsL) { if (p.net && !/^unconnected-/i.test(p.net) && !/^N\$?C$/i.test(p.net)) netPins(p.net, `${ref}.${p.n}`); else if (p.src.kind !== "np_thru_hole") { nc.push(p.n); if (!C.lands) noNet++; } }
    if (nc.length) part.nc = [...new Set(nc)];
    board.parts.push(part);
  }
  if (residual) approx.push(`${residual} composant(s) tourné(s) d'un angle qui n'est pas un quart de tour : posés à 0°, leurs pastilles à leur place exacte ; l'angle d'origine est gardé pour l'export.`);
  if (shaped) approx.push(`${shaped} pastille(s) tournée(s) en biais : décrite(s) par le rectangle qui les englobe (contrôle d'espacement plus sévère que le vrai).`);
  if (rounded) approx.push(`${rounded} pastille(s) à coins arrondis, chanfreinées, trapézoïdales ou de forme libre : décrite(s) par leur rectangle (le cuivre réel est un peu plus petit).`);
  if (renamed) approx.push(`${renamed} repère(s) vide(s), non annoté(s) ou en double : renommé(s).`);
  if (noNet) unread.push(`${noNet} broche(s) sans net dans le fichier : marquée(s) « non connectée(s) » (choix du concepteur, l'ERC ne les signale pas).`);
  board.library = lib;

  /* nets : their class and their voltage from their name and from the classes of the source */
  const classUse = {}, names = new Set([...nets.keys()]), dflt = E.classes && E.classes.Default ? "Default" : null;
  /* a net of the root sheet of KiCad is « /SDA » : the platform names it SDA (the name of the file is kept for the export) */
  const shown = (name) => { const s = /^\/[^/]+$/.test(name) ? name.slice(1) : name; return s !== name && !names.has(s) ? s : name; };
  const rename = new Map([...nets.keys()].map((k) => [k, shown(k)]));
  for (const [name, pins] of nets) {
    const src = (E.netClass && E.netClass[name]) || dflt, cls = semantic(name, src), v = voltOf(name), net = { name: rename.get(name), class: cls, pins, origin };
    if (rename.get(name) !== name) net.ext = { [E.from]: name };
    if (v && cls !== "ground") net.voltage = v;
    board.nets.push(net);
    if (src && E.classes && E.classes[src]) { classUse[cls] = classUse[cls] || {}; classUse[cls][src] = (classUse[cls][src] || 0) + 1; }
  }
  for (const [cls, use] of Object.entries(classUse)) {
    const src = Object.entries(use).sort((a, b) => b[1] - a[1])[0][0], k = E.classes[src], c = {};
    if (k.track > 0) c.track = k.track; if (k.clearance > 0) c.clearance = k.clearance; if (k.via && k.via[0] > 0 && k.via[1] > 0) c.via = [k.via[0], k.via[1]];
    if (Object.keys(c).length) board.rules.classes[cls] = { ...c, from: src };
  }
  if (nets.size && board.nets.some((x) => x.voltage)) approx.push("Tension des nets d'alimentation : lue de leur nom (+3V3 → 3,3 V) — à vérifier dans la marge du PCBA.");

  /* copper : tracks, vias, pours */
  let lost = 0;
  for (const T of E.tracks || []) { if (!cuKeys.includes(T.layer)) { lost++; continue; } const t = { net: T.net && nets.has(T.net) ? rename.get(T.net) : null, layer: T.layer, w: r4(T.w), pts: T.pts.map(mv), origin }; if (T.uid) t.ext = ext(T.uid); if (T.arc) t.arc = mv(T.arc); board.tracks.push(t); }
  for (const V of E.vias || []) { const v = { net: V.net && nets.has(V.net) ? rename.get(V.net) : null, at: mv(V.at), d: r4(V.d), drill: r4(V.drill), origin }; if (V.uid) v.ext = ext(V.uid); board.vias.push(v); }
  if (lost) unread.push(`${lost} piste(s) sur une couche de cuivre que la carte n'a pas : laissée(s) de côté.`);
  const area = Math.abs(polyArea(outline)), pours = [];
  for (const Z of E.zones || []) {
    if (!cuKeys.includes(Z.layer)) continue;
    if (!Z.keepout && Z.net && nets.has(Z.net) && Math.abs(polyArea(Z.outline)) >= 0.85 * area && !board.planes.some((p) => p.layer === Z.layer)) { board.planes.push({ net: rename.get(Z.net), layer: Z.layer, origin }); continue; }
    const p = { net: Z.keepout || !Z.net ? null : rename.get(Z.net) || Z.net, layer: Z.layer, pts: Z.outline.map(mv), origin }; if (Z.keepout) p.keepout = true; if (Z.name) p.name = Z.name; if (Z.uid) p.ext = ext(Z.uid); pours.push(p);
  }
  if (pours.length) { board.pours = pours; unread.push(`${pours.length} zone(s) de cuivre partielle(s) ou interdite(s) : gardée(s) telles quelles pour l'aller-retour, ni dessinée(s) ni vérifiée(s) — les polygones de cuivre sont une étape à venir de la plateforme. Les pastilles qu'elles seules relient restent à relier.`); }
  if (board.planes.length) approx.push(`${board.planes.length} zone(s) de cuivre qui couvrent la carte : reprise(s) comme plan de la couche ; leurs dégagements sont recalculés par l'outil.`);

  /* rules : the shop class that holds the finest copper and the smallest hole of the file */
  const minW = Math.min(Infinity, ...board.tracks.map((t) => t.w)), minD = Math.min(Infinity, ...board.vias.map((v) => v.drill), ...Object.values(lib).flatMap((c) => c.pads.filter((p) => p.drill).map((p) => p.drill)));
  board.rules.fab = minW >= 0.15 - 1e-9 && minD >= 0.3 - 1e-9 ? "standard" : minW >= 0.1 - 1e-9 && minD >= 0.2 - 1e-9 ? "jlc" : "fin";
  board.imported = { from: E.from, file: E.file || "", tool: SOURCES[E.from] || E.from, version: E.version || "", generator: E.generator || "", on: (o.date || new Date()).toISOString().slice(0, 10), unread, approx };
  const R = resolveBoard(board, {});
  const stats = { parts: board.parts.length, footprints: Object.keys(lib).length, nets: board.nets.length, tracks: board.tracks.length, vias: board.vias.length, planes: board.planes.length, pours: pours.length, layers: n, size: [w, h], holes: holes.length, cutouts: cutouts.length, problems: R.problems };
  return { board, notes: { unread, approx }, stats };
}

/** The class of a net on the platform (model.js CLASSES), from its name and the class the other tool gave it. */
export function semantic(name, src = "") {
  const s = String(name), c = String(src || "");
  if (/^(GND\w*|AGND|DGND|PGND|SGND|GNDA|GNDD|VSS\w*|0V|COM)$/i.test(s.replace(/^[/\\]/, "")) || /^(gnd|ground)/i.test(c)) return "ground";
  if (/^(hv|high[ _-]?volt)/i.test(c)) return "hv";
  if (/^(power|pwr|supply)/i.test(c) || /^[+-]?\d+V\d*$|^[+-]\d|^(VCC|VDD|VBUS|VBAT|VIN|VSYS|VMOT|VM|V\+|PWR|VPP)\w*$|^\+/i.test(s.replace(/^[/\\]/, ""))) return "power";
  return CLASSES[c] ? c : "signal";
}
/** The voltage a net's name says (+3V3 → 3.3, 12V → 12, VCC_5V0 → 5), or 0. */
export function voltOf(name) { const m = /(?:^|[^A-Z0-9])?[+-]?(\d{1,3})V(\d{0,2})(?![A-Z0-9]*\d)/i.exec(String(name)); return m ? +(m[2] ? `${m[1]}.${m[2]}` : m[1]) : 0; }
const FINISH = [[/ENIG|immersion gold/i, "ENIG"], [/HAL.*(free|lf)|lead[ -]?free|LF-?HASL/i, "HASL sans plomb"], [/HAL|HASL/i, "HASL"], [/OSP/i, "OSP"], [/silver|ImAg/i, "Argent chimique"], [/tin|ImSn/i, "Étain chimique"]];
const finishOf = (f) => (f ? (FINISH.find(([re]) => re.test(f)) || [0, String(f)])[1] : null);
const MASK = { green: "vert", red: "rouge", blue: "bleu", black: "noir", white: "blanc", yellow: "jaune", purple: "violet" };
const maskOf = (m) => (m ? MASK[String(m).toLowerCase()] || null : null);

/** The words of a board made elsewhere, for the glossary of the Help (core/terms.js) : [English, French, what it is]. */
export const ECAD_TERMS = [["ECAD", "outil de conception électronique", "le logiciel où une carte est dessinée : KiCad, Altium Designer, Allegro, Xpedition…"],
  ["Footprint", "empreinte", "les pastilles d'un composant sur la carte, leur dessin et leur encombrement"], ["Courtyard", "encombrement (zone réservée)", "le rectangle qu'aucun autre composant ne doit chevaucher"],
  ["Fab layer", "couche de fabrication", "le contour du corps du composant, tracé pour le plan d'assemblage"], ["Edge.Cuts", "contour de la carte", "la couche de KiCad qui porte le profil et les découpes de la carte"],
  ["Net class", "classe de nets", "les largeurs, espacements et vias d'un groupe de nets"], ["Copper pour (zone)", "zone de cuivre", "une surface de cuivre reliée à un net, coulée autour des autres objets"],
  ["Keepout", "zone interdite", "une surface où l'outil n'admet ni piste, ni via, ni cuivre"], ["Round trip", "aller-retour", "la carte part dans un autre outil et en revient sans rien perdre"],
  ["Gerber X2", "Gerber avec attributs", "le format des films de chaque couche, avec ce que chaque objet est (pastille, piste, net)"], ["Excellon (XNC)", "fichier de perçage", "les trous, outil par outil"],
  ["IPC-D-356", "netlist d'essai électrique", "la liste des points de chaque net, pour l'essai de la carte nue"], ["ODB++", "ODB++", "un dossier qui porte toute la carte : couches, composants, nets"],
  ["IPC-2581", "IPC-2581", "un fichier XML qui porte toute la carte et son assemblage ; Altium l'exporte"],
  ["AVL (approved vendor list)", "liste des fabricants approuvés", "pour chaque pièce de la nomenclature, le numéro de fabricant (MPN) retenu ; un fichier IPC-2581 la porte"],
  ["Product model (ODB++)", "modèle de produit ODB++", "le dossier d'une carte en ODB++ : matrice des couches, steps, composants, nets"], ["Toeprint", "empreinte d'une broche (toeprint)", "dans ODB++, la place d'une broche d'un composant sur la carte, avec son net"],
  ["Step (ODB++)", "step (ODB++)", "une entité du modèle : la carte, un panneau, un coupon — l'import lit celle de la carte"], ["UNIX compress (.Z)", "fichier compressé .Z", "l'ancienne compression LZW d'UNIX, que les fichiers d'un modèle ODB++ peuvent porter"]];
