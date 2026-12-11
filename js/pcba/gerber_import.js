/* DynamiteOrbit.ai — PCBA: a board read back from its fabrication files — Gerber (RS-274X, X2 / X3 attributes when there are), drill
   (Excellon / XNC, or Gerber drill files), the IPC-D-356 netlist, and, when they come with it, the pick-and-place (CPL) and the bill of
   materials (BOM) — into the neutral board of the import (ecad.js).
   Who is who : a land is a pad when a component claims it — by the .P attribute of X2 (reference, pin), by a component layer of X3, by the
   IPC-D-356 netlist (reference-pin at its place), or by the placement file (the nearest component centre on its side, pins numbered by
   place, and said) ; a drilled land nobody claims is a via. What carries the nets : the .N attribute, else the IPC-D-356 netlist, else the
   connectivity of the copper (nets named N$1…, said). With none of the component data, the lands stay together as the lands of ONE
   footprint, not fitted, and the board is said bare. Pure : no DOM. */

import { parseGerber } from "./gerber_parse.js";
import { parseExcellon } from "./excellon_parse.js";
import { parseIpc356, parseCpl, parseBom } from "./fab_text_read.js";
import { padShape, trackShapes, gap, inPoly } from "./geom2d.js";

const ext = (n) => String(n).toLowerCase().split(".").pop(), base = (n) => String(n).split(/[\\/]/).pop();
/** The net of an object : .N, where « N/C » (a net of one pad) and the empty string (no net) are none. */
const netOf = (o) => { const n = o.N ? o.N[0] : ""; return n && !/^N\/C$/i.test(n) ? n : null; };
const near = (a, b, t = 0.002) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= t;
/** What a file is : gerber (with its role), drill, ipc356, cpl, bom — or null. */
export function fabKind(f) {
  const t = String(f.text || ""), e = ext(f.name), n = base(f.name);
  if (/%FS[LT]?[AI]X\d\dY\d\d\*%|%MO(MM|IN)\*%/.test(t)) return { kind: "gerber" };
  if (/^\s*M48\b/m.test(t) || (/^\s*(METRIC|INCH)\b/m.test(t) && /^T\d+.*C[\d.]+/m.test(t))) return { kind: "drill" };
  if (/^(317|327|367)/m.test(t) && /^999\s*$/m.test(t) || /\.(ipc|356|d356)$/i.test(n)) return { kind: "ipc356" };
  if (e === "csv" || e === "txt" || e === "pos") { if (parseCpl(t)) return { kind: "cpl" }; if (parseBom(t)) return { kind: "bom" }; }
  return null;
}
/** The role of a Gerber file : its .FileFunction, else its name. → { role: "copper"|"profile"|"component"|"drill"|"other", layer, side, plated } */
export function gerberRole(name, attrs = {}) {
  const ff = String(attrs.FileFunction || ""), n = base(name);
  let m;
  if ((m = /^Copper,L(\d+),(Top|Inr|Bot)/i.exec(ff))) return { role: "copper", index: +m[1], side: m[2] };
  if (/^Profile/i.test(ff)) return { role: "profile" };
  if ((m = /^Component,L(\d+),(Top|Bot)/i.exec(ff))) return { role: "component", side: m[2] === "Top" ? "top" : "bottom" };
  if ((m = /^(Plated|NonPlated),/i.exec(ff))) return { role: "drill", plated: m[1] === "Plated" };
  if (ff) return { role: "other", what: ff.split(",")[0] };
  if (/\.(gtl|cmp)$/i.test(n) || /F[_.]Cu|top[_ ]?copper|copper[_ ]?top/i.test(n)) return { role: "copper", side: "Top" };
  if (/\.(gbl|sol)$/i.test(n) || /B[_.]Cu|bottom[_ ]?copper|copper[_ ]?bottom/i.test(n)) return { role: "copper", side: "Bot" };
  if ((m = /\.gp?(\d+)$/i.exec(n) || /In(\d+)[_.]Cu/i.exec(n))) return { role: "copper", inner: +m[1], side: "Inr" };
  if (/\.(gko|gm1|gml|gm|oln)$/i.test(n) || /edge[_.]cuts|outline|profile/i.test(n)) return { role: "profile" };
  if (/npth/i.test(n) && /\.(gbr|ger)$/i.test(n)) return { role: "drill", plated: false };
  return { role: "other", what: n };
}

/** The files of a fabrication package ([{ name, text }]) → the neutral board. */
export function readFabSet(files, o = {}) {
  const unread = [], approx = [], said = (L, t) => { if (!L.includes(t)) L.push(t); };
  const G = [], drills = [], cpl = [], bom = new Map(); let ipc = null;
  for (const f of files) {
    const k = fabKind(f); if (!k) { if (!/\.(md|pdf|txt|json)$/i.test(f.name)) unread.push(`${base(f.name)} : fichier non reconnu, laissé de côté.`); continue; }
    if (k.kind === "gerber") { const g = parseGerber(f.text), r = gerberRole(f.name, g.attrs); for (const t of g.notes) said(approx, `${base(f.name)} : ${t}`); G.push({ name: base(f.name), g, ...r }); }
    else if (k.kind === "drill") { const d = parseExcellon(f.text), np = /npth|non.?plated/i.test(f.name) || d.attrs.FileFunction && /^NonPlated/i.test(d.attrs.FileFunction); for (const t of d.notes) said(approx, `${base(f.name)} : ${t}`);
      for (const h of d.hits) drills.push({ at: h.at, d: h.d, plated: h.plated === null || h.plated === undefined ? !np : h.plated });
      for (const s of d.slots) { drills.push({ at: [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], d: s.d, plated: s.plated === null || s.plated === undefined ? !np : s.plated, slot: true }); said(approx, "Fentes fraisées : lues comme un trou rond à leur milieu, de leur largeur."); } }
    else if (k.kind === "ipc356") ipc = parseIpc356(f.text);
    else if (k.kind === "cpl") cpl.push(...parseCpl(f.text));
    else if (k.kind === "bom") for (const [r, v] of parseBom(f.text)) bom.set(r, v);
  }
  if (!G.length) throw new Error("Aucun fichier Gerber reconnu dans ce dossier.");
  const others = G.filter((x) => x.role === "other"); if (others.length) unread.push(`${others.length} couche(s) de vernis, de sérigraphie, de pâte ou de documentation (${others.map((x) => x.name).slice(0, 4).join(", ")}) : non reprises — la plateforme les refait.`);
  /* the copper layers in their order */
  const cu = G.filter((x) => x.role === "copper"), inner = cu.filter((x) => x.side === "Inr").sort((a, b) => (a.index || a.inner || 0) - (b.index || b.inner || 0));
  const n = Math.max(2, cu.some((x) => x.index) ? Math.max(...cu.map((x) => x.index || 0)) : 2 + inner.length);
  const keyOf = (x) => (x.side === "Top" ? "top" : x.side === "Bot" ? "bottom" : `in${x.index ? x.index - 1 : inner.indexOf(x) + 1}`);
  if (!cu.length) throw new Error("Aucune couche de cuivre parmi les fichiers Gerber (ni attribut .FileFunction, ni nom reconnu : .GTL, .GBL, F_Cu…).");
  const E = { from: "gerber", file: o.file || "", version: "", generator: (G.find((x) => x.g.attrs.GenerationSoftware) || { g: { attrs: {} } }).g.attrs.GenerationSoftware || "", layers: n, thickness: null, copper: null, finish: null, mask: null,
    edges: [], holes: [], comps: [], nets: [], classes: {}, netClass: {}, tracks: [], vias: [], zones: [], notes: { unread, approx } };
  unread.push("Épaisseur, cuivre, finition et empilage : un dossier Gerber ne les porte pas — valeurs d'un prototype standard, à entrer.");
  /* the outline */
  const prof = G.find((x) => x.role === "profile");
  if (prof) for (const ob of prof.g.objects) { if (ob.t === "draw") for (let i = 1; i < ob.pts.length; i++) E.edges.push({ t: "L", a: ob.pts[i - 1], b: ob.pts[i] }); else if (ob.t === "region") E.edges.push({ t: "P", pts: ob.pts }); }
  else approx.push("Pas de fichier de contour (Profile, .GKO, Edge_Cuts) : un rectangle autour du cuivre est pris.");
  /* drill files written as Gerber */
  for (const x of G.filter((y) => y.role === "drill")) for (const ob of x.g.objects) if (ob.t === "flash") drills.push({ at: ob.at, d: ob.ap.w, plated: x.plated });
  const drillAt = (p) => drills.find((h) => near(h.at, p, 0.01));
  /* the lands : every flash of every copper layer, merged by place */
  const lands = [], negs = { n: 0 };
  for (const x of cu) {
    const layer = keyOf(x);
    for (const ob of x.g.objects) {
      if (!ob.dark) { negs.n++; (negs[layer] = negs[layer] || []).push(ob); continue; }
      if (ob.t === "flash") { let L = lands.find((q) => near(q.at, ob.at)); if (!L) { L = { at: ob.at, layers: [], shape: null, o: {}, fn: "" }; lands.push(L); } L.layers.push(layer); if (!L.shape || layer === "top" || (layer === "bottom" && !L.layers.includes("top"))) L.shape = ob.ap; Object.assign(L.o, ob.o); L.fn = L.fn || ob.fn; }
      else if (ob.t === "draw") { if (!ob.round) said(approx, "Pistes tracées avec une ouverture non ronde : lues à bouts ronds, de la largeur de l'ouverture."); E.tracks.push({ net: netOf(ob.o), layer, w: ob.w, pts: ob.pts, uid: null }); }
      else if (ob.t === "region") { if (ob.o.P) { let L = { at: centre(ob.pts), layers: [layer], shape: boxShape(ob.pts), o: ob.o, fn: ob.fn }; lands.push(L); said(approx, "Pastilles de forme libre (régions) : décrites par leur rectangle."); } else E.zones.push({ net: netOf(ob.o), layer, outline: ob.pts, fills: [], keepout: false, name: "", uid: null }); }
    }
  }
  if (negs.n) unread.push(`${negs.n} objet(s) de cuivre en polarité négative (dégagements) : lus pour savoir ce qu'un plan ne touche pas, non repris — la plateforme recalcule ses dégagements.`);
  /* who claims each land : X2 .P, the component layers (X3), the IPC-D-356 netlist */
  const meta = new Map(), comp = (ref) => { if (!meta.has(ref)) meta.set(ref, { ref, fields: {} }); return meta.get(ref); };
  for (const x of G.filter((y) => y.role === "component")) for (const ob of x.g.objects) {
    if (ob.t !== "flash") continue;
    if (/ComponentMain/.test(ob.fn) && ob.o.C) { const c = comp(ob.o.C[0]); c.at = ob.at; c.side = x.side; c.rot = ob.o.CRot ? +ob.o.CRot[0] : 0; c.footprint = ob.o.CFtp ? ob.o.CFtp[0] : ""; c.value = ob.o.CVal ? ob.o.CVal[0] : ""; if (ob.o.CMPN) c.fields.MPN = ob.o.CMPN[0]; if (ob.o.CMfr) c.fields.Manufacturer = ob.o.CMfr[0]; }
    else if (/ComponentPin/.test(ob.fn) && ob.o.P) { const L = lands.find((q) => near(q.at, ob.at, 0.01)); if (L && !L.o.P) L.o.P = ob.o.P; }
  }
  if (ipc) for (const p of ipc.points) { const L = lands.find((q) => near(q.at, p.at, 0.02)); if (!L) continue; if (p.ref && !L.o.P) L.o.P = [p.ref, p.pin]; if (p.net && !netOf(L.o)) L.o.N = [p.net]; if (p.via) L.via = true; }
  for (const c of cpl) { const m = comp(c.ref); if (!m.at) { m.at = c.at; m.side = c.side; m.rot = c.rot; m.fromCpl = true; } }
  for (const [r, v] of bom) { const m = meta.get(r) || (cpl.length ? null : comp(r)); if (!m) continue; m.value = m.value || v.value; m.footprint = m.footprint || v.footprint; if (v.mpn) m.fields.MPN = v.mpn; if (v.maker) m.fields.Manufacturer = v.maker; if (v.lcsc) m.fields.LCSC = v.lcsc; }
  /* the placement alone : the nearest centre on the land's side, pins numbered by place */
  const placed = [...meta.values()].filter((m) => m.at), guessed = new Set();
  for (const L of lands) {
    if (L.o.P || L.via || /ViaPad/.test(L.fn) || !placed.length) continue;
    const h = drillAt(L.at), side = h ? null : L.layers.includes("top") ? "top" : "bottom", best = placed.filter((m) => !side || m.side === side).map((m) => ({ m, d: Math.hypot(m.at[0] - L.at[0], m.at[1] - L.at[1]) })).sort((a, b) => a.d - b.d)[0];
    if (best && best.d < 15) { L.claim = best.m.ref; guessed.add(best.m.ref); }
  }
  for (const ref of guessed) { const mine = lands.filter((L) => L.claim === ref).sort((a, b) => b.at[1] - a.at[1] || a.at[0] - b.at[0]); mine.forEach((L, i) => { L.o.P = [ref, String(i + 1)]; }); }
  if (guessed.size) approx.push(`${guessed.size} composant(s) reconstitué(s) du seul fichier de placement : chaque pastille au centre le plus proche, les broches numérotées par place — à vérifier.`);
  /* nets : .N, IPC-D-356, else the copper */
  const anyNet = lands.some((L) => netOf(L.o)) || E.tracks.some((t) => t.net);
  if (!anyNet) connect(lands, E, drillAt, approx, negs);
  /* vias, components, the lands nobody claims ; with no component data at all, a drilled land is a pin when its hole is 0.6 mm or more */
  const bare = !lands.some((L) => L.o.P) && !placed.length, pinHole = (h) => bare && h && (h.d >= 0.6 - 1e-9 || !h.plated);
  if (bare && lands.some((L) => pinHole(drillAt(L.at)))) approx.push("Sans donnée de composant, un trou métallisé de 0,6 mm ou plus est lu comme la broche d'un composant, un plus petit comme un via — à vérifier.");
  const byRef = new Map(), loose = [];
  for (const L of lands) {
    const h = drillAt(L.at), net = netOf(L.o);
    if (!L.o.P && h && !pinHole(h)) { E.vias.push({ net, at: L.at, d: Math.max(L.shape.w, L.shape.h), drill: h.d, uid: null }); h.used = true; continue; }
    if (!L.o.P || !L.o.P[0]) { if (h) h.used = true; loose.push(L); continue; }
    if (h) h.used = true;
    const ref = L.o.P[0]; if (!byRef.has(ref)) byRef.set(ref, []); byRef.get(ref).push({ L, h, net });
  }
  if (loose.length) { byRef.set("LANDS", loose.map((L) => ({ L, h: drillAt(L.at) || null, net: netOf(L.o) }))); unread.push(`${loose.length} pastille(s) qu'aucune donnée de composant ne réclame : gardées comme les pastilles d'une empreinte « LANDS », non montée — ajoutez l'IPC-D-356, le fichier de placement ou des Gerber X2 pour retrouver les composants.`); }
  for (const [ref, list] of byRef) {
    const m = meta.get(ref) || { ref, fields: {} }, pts = list.map((x) => x.L.at), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const at = m.at || [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], tht = list.some((x) => x.h), side = m.side || (!tht && list.every((x) => x.L.layers.includes("bottom") && !x.L.layers.includes("top")) ? "bottom" : "top");
    let mp = 0;
    const pads = list.map(({ L, h, net }, i) => ({ n: (L.o.P && L.o.P[1]) || (ref === "LANDS" ? String(i + 1) : `MP${++mp}`), at: L.at, angle: L.shape.rot || 0, w: L.shape.w, h: L.shape.h, shape: L.shape.shape === "round" ? "circle" : L.shape.shape, kind: h ? (h.plated ? "thru_hole" : "np_thru_hole") : "smd",
      drill: h ? h.d : 0, plated: h ? h.plated : false, cu: h ? ["*"] : [L.layers[0]], net, pin: (L.o.P && L.o.P[2]) || null, type: null, fid: /Fiducial/.test(L.fn) }));
    if (ref === "LANDS") { E.comps.push({ ref, value: "", footprint: "LANDS", lib: "", side: "top", at, angle: 0, pads, courtyard: [], body: [], fields: {}, uid: null, locked: false, dnp: true, noBom: true, noPos: true, lands: true }); continue; }
    E.comps.push({ ref, value: m.value || "", footprint: m.footprint || `PADS-${pads.length}`, lib: "", side, at, angle: m.rot || 0, pads, courtyard: [], body: [], fields: m.fields, uid: null, locked: false, dnp: false, noBom: false, noPos: false });
  }
  for (const h of drills) if (!h.used && !h.plated) { const m = [...meta.values()].find((c) => c.at && !byRef.has(c.ref) && near(c.at, h.at, 0.01)); if (m) { h.used = true;      // a component centred on a bare hole : a mounting hole
    E.comps.push({ ref: m.ref, value: m.value || "", footprint: m.footprint || "HOLE", lib: "", side: m.side || "top", at: h.at, angle: 0, pads: [{ n: "", at: h.at, angle: 0, w: h.d, h: h.d, shape: "circle", kind: "np_thru_hole", drill: h.d, plated: false, cu: ["*"], net: null, pin: null, type: null, fid: false }], courtyard: [], body: [], fields: m.fields, uid: null, locked: false, dnp: false, noBom: false, noPos: false }); } }
  for (const h of drills) if (!h.used && !E.comps.some((c) => c.pads.some((p) => near(p.at, h.at, 0.01)))) { if (h.plated) E.vias.push({ net: null, at: h.at, d: h.d + 0.3, drill: h.d, uid: null }); else E.holes.push({ at: h.at, d: h.d, plated: false }); }
  const nets = new Set([...E.comps.flatMap((c) => c.pads.map((p) => p.net)), ...E.tracks.map((t) => t.net), ...E.vias.map((v) => v.net)].filter(Boolean)); E.nets = [...nets].map((name) => ({ name }));
  if (!E.comps.length || (E.comps.length === 1 && E.comps[0].ref === "LANDS")) unread.push("Aucune donnée de composant (attribut .P, couche de composants X3, IPC-D-356, placement) : la carte est lue nue.");
  if (!ipc && !anyNet) unread.push("Ni attribut .N ni netlist IPC-D-356 : les nets sont reconstruits de la connexité du cuivre.");
  return E;
}
const centre = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
const boxShape = (pts) => { const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]); return { shape: "rect", w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), rot: 0 }; };

/** The nets of a board read without any : lands, tracks and pours that touch on a layer, layers joined by the holes. Named N$1, N$2… */
function connect(lands, E, drillAt, approx, negs = {}) {
  const items = [], parent = [];
  const add = (layer, s, ref) => { items.push({ layer, s, ref }); parent.push(parent.length); };
  const find = (i) => { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }, join = (a, b) => { const x = find(a), y = find(b); if (x !== y) parent[x] = y; };
  lands.forEach((L, li) => { const s = padShape({ x: L.at[0], y: L.at[1], w: L.shape.w, h: L.shape.h, shape: L.shape.shape === "round" ? "round" : L.shape.shape }); const first = items.length; for (const l of L.layers) add(l, s, { land: li }); if (drillAt(L.at)) for (let i = first + 1; i < items.length; i++) join(first, i); });
  E.tracks.forEach((t, ti) => { const first = items.length; for (const s of trackShapes({ pts: t.pts, w: t.w })) add(t.layer, s, { track: ti }); for (let i = first + 1; i < items.length; i++) join(first, i); });
  /* touching on a layer : a grid of 2 mm cells, each item in the cells its box covers */
  const cell = 2, grid = new Map(), box = (s) => (s.rect ? s.rect : [Math.min(s.a[0], s.b[0]) - s.r, Math.min(s.a[1], s.b[1]) - s.r, Math.max(s.a[0], s.b[0]) + s.r, Math.max(s.a[1], s.b[1]) + s.r]);
  items.forEach((it, i) => { const b = box(it.s); for (let gx = Math.floor(b[0] / cell); gx <= Math.floor(b[2] / cell); gx++) for (let gy = Math.floor(b[1] / cell); gy <= Math.floor(b[3] / cell); gy++) { const key = `${it.layer}|${gx}|${gy}`; if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); } });
  for (const list of grid.values()) for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) { const i = list[a], j = list[b]; if (find(i) !== find(j) && gap(items[i].s, items[j].s) <= 1e-6) join(i, j); }
  const cleared = (layer, p) => (negs[layer] || []).some((ob) => (ob.t === "flash" ? Math.hypot(ob.at[0] - p[0], ob.at[1] - p[1]) <= Math.max(ob.ap.w, ob.ap.h) / 2 : ob.t === "region" && inPoly(p, ob.pts)));
  E.zones.forEach((z) => { for (let i = 0; i < items.length; i++) if (items[i].layer === z.layer && items[i].ref.land !== undefined && inPoly(lands[items[i].ref.land].at, z.outline) && !cleared(z.layer, lands[items[i].ref.land].at)) { if (z.root === undefined) z.root = i; else join(z.root, i); } });
  /* a net is a group that joins two lands or more ; a land alone stays without a net */
  const lands2 = new Map(); items.forEach((it, i) => { if (it.ref.land !== undefined) { const r = find(i); if (!lands2.has(r)) lands2.set(r, new Set()); lands2.get(r).add(it.ref.land); } });
  const names = new Map(); let k = 0;
  const nameOf = (i) => { const r = find(i); if (!lands2.has(r) || lands2.get(r).size < 2) return null; if (!names.has(r)) names.set(r, `N$${++k}`); return names.get(r); };
  items.forEach((it, i) => { const nm = nameOf(i); if (!nm) return; if (it.ref.land !== undefined && !lands[it.ref.land].o.N) lands[it.ref.land].o.N = [nm]; if (it.ref.track !== undefined && !E.tracks[it.ref.track].net) E.tracks[it.ref.track].net = nm; });
  for (const z of E.zones) z.net = z.root !== undefined ? nameOf(z.root) : null;
  approx.push(`Nets reconstruits de la connexité du cuivre (${k}) : nommés N$1, N$2… — une liaison qui ne passe que par un plan intérieur ou une zone non lue peut manquer.`);
}
