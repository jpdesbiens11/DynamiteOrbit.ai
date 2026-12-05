/* DynamiteOrbit.ai — what a GEOMETRIC mate holds to on a part : a face, an edge or a point of the part as the kernel built it (JP, 5 décembre
   2026 : « mating automatic by face, edge, point with part rotation possible »). The kernel numbers the faces and the edges of a part in the order
   it meets them ; that number changes as soon as the part is built anew. A mate therefore names what it holds by two things :
     - WHAT MADE IT, when the tool can tell : a hole or a boss of the part (its feature and its rank), the face of an interface, the outermost
       face of a side of the part (« side +Z ») — found again where that feature now is, whatever its size or its place ;
     - ITS GEOMETRY in the frame of the part : a plane (normal, offset, centre, area), a cylinder (axis, radius, centre), a circle (axis, centre,
       radius), a straight edge (its two ends), a point.
   Found again : « same » (nothing moved), « followed » (it moved with what made it), « near » (the nearest of its kind, within a few
   millimetres — to check), or LOST : said, never guessed further. Pure, and tested (tests/node/geo_mates.test.mjs). */

import { v3 } from "../cad/vec.js";

const r4 = (x) => Math.round(x * 1e4) / 1e4 + 0, P = (p) => p.map(r4);
/** A direction made unique : of length 1, its largest component positive (an axis has no way of its own). */
export function canon(d) { const u = v3.unit(d); let k = 0; for (let i = 1; i < 3; i++) if (Math.abs(u[i]) > Math.abs(u[k]) + 1e-9) k = i; return u[k] < 0 ? v3.neg(u) : u; }
const par = (a, b, tol = 1e-4) => Math.abs(Math.abs(v3.dot(v3.unit(a), v3.unit(b))) - 1) < tol;
/** The distance of a point to a line (o, d). */
export const lineDist = (p, o, d) => { const u = v3.unit(d), w = v3.sub(p, o); return v3.len(v3.sub(w, v3.mul(u, v3.dot(w, u)))); };
/** The point of a line nearest to p. */
export const onLineAt = (p, o, d) => { const u = v3.unit(d); return v3.add(o, v3.mul(u, v3.dot(v3.sub(p, o), u))); };

/** The kind of geometry of a face, an edge or a point of the view (core/view_select.js entityOf) : what a mate can read of it.
    → "plane" | "cylinder" | "circle" | "line" | "point" — or null : a cone, a sphere, a torus, a B-spline is not read for a mate. */
export function geoOf(x) {
  if (!x) return null;
  if (x.kind === "vertex") return "point";
  if (x.kind === "edge") return x.edge && x.edge.type === "circle" && x.edge.axis && x.edge.c ? "circle" : x.edge && x.edge.type === "line" && x.edge.p0 && x.edge.p1 ? "line" : null;
  const f = x.face; return f && f.type === "plane" && f.n ? "plane" : f && f.type === "cylinder" && f.axis && f.o ? "cylinder" : null;
}
/** What a mate does with each kind of geometry, in the words of the screens. */
export const GEO_WORDS = { plane: "Face plane", cylinder: "Cylindre", circle: "Arête circulaire", line: "Arête droite", point: "Point" };
const f2 = (v) => String(Math.round(v * 100) / 100).replace(".", ",");
/** « Cylindre Ø 6 (alésage) », « Face plane », « Arête circulaire Ø 12 » : what a reference is, in short. */
export function refWords(ref) {
  if (!ref) return "?"; const s = ref.sig || {}, w = GEO_WORDS[ref.geo] || ref.geo;
  if (ref.geo === "cylinder") return `${w}${s.r ? ` Ø ${f2(2 * s.r)}` : ""}${s.inner ? " (alésage)" : ""}`;
  if (ref.geo === "circle") return `${w}${s.r ? ` Ø ${f2(2 * s.r)}` : ""}`;
  if (ref.geo === "plane" && ref.by && ref.by.op === "side") return `${w} ${ref.by.src}`;
  return w;
}

/* ---------- the geometry of a reference, from the built part ---------- */
/** The faces, edges and points of a built part, body by body, as a mate reads them. → [{ kind, geo, body, i, prim, sig }] (cached on the part). */
const CACHE = new WeakMap();
export function entitiesOf(built) {
  if (!built) return []; if (CACHE.has(built)) return CACHE.get(built);
  const out = [];
  for (const b of built.bodies || []) {
    const m = b.mesh; if (!m) continue; const seen = new Set();
    (m.faces || []).forEach((f, i) => { const geo = geoOf({ kind: "face", face: f }); if (geo) out.push({ kind: "face", geo, body: b.name, i, ...shape(geo, { face: f }) }); });
    (m.edges || []).forEach((e, i) => {
      const geo = geoOf({ kind: "edge", edge: e }); if (geo) out.push({ kind: "edge", geo, body: b.name, i, ...shape(geo, { edge: e }) });
      if (!e.full) for (const p of [e.p0, e.p1]) { if (!p) continue; const k = P(p).join(","); if (seen.has(k)) continue; seen.add(k); out.push({ kind: "vertex", geo: "point", body: b.name, i: -1, ...shape("point", { at: p }) }); }
    });
  }
  CACHE.set(built, out); return out;
}
/* the primitive a mate computes with, and the signature a reference keeps — both in the frame of the part */
function shape(geo, x) {
  if (geo === "plane") { const f = x.face, n = v3.unit(f.n), c = f.c || f.o; return { prim: { o: c, n }, sig: { n: P(n), d: r4(v3.dot(n, c)), c: P(c), area: r4(f.area || 0) } }; }
  if (geo === "cylinder") { const f = x.face, d = v3.unit(f.axis), o = onLineAt(f.c || f.o, f.o, d); return { prim: { o, d, r: f.r }, sig: { a: P(canon(d)), c: P(o), r: r4(f.r), inner: !!f.inner } }; }
  if (geo === "circle") { const e = x.edge, d = v3.unit(e.axis); return { prim: { o: e.c, d, r: e.r }, sig: { a: P(canon(d)), c: P(e.c), r: r4(e.r) } }; }
  if (geo === "line") { const e = x.edge, [p0, p1] = [e.p0, e.p1].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); return { prim: { o: p0, d: v3.unit(v3.sub(p1, p0)), p0, p1 }, sig: { p0: P(p0), p1: P(p1) } }; }
  return { prim: { p: x.at }, sig: { p: P(x.at) } };
}

/* ---------- what made it ---------- */
/* a cylinder or a circle that is a hole or a boss of the part : { op, src (the feature), k (its rank among the holes of that feature) } */
function madeBy(geo, prim, built, sig) {
  const F = built.facts || {};
  if (geo === "cylinder" || geo === "circle") {
    const rank = (list, i) => list.slice(0, i).filter((x) => x.source === list[i].source).length;
    const holes = F.holes || [];
    for (let i = 0; i < holes.length; i++) { const h = holes[i]; if (!h.axis || !h.at || Math.abs(prim.r - h.d / 2) > 1e-3 || !par(prim.d, h.axis) || lineDist(prim.o, h.at, h.axis) > 1e-3) continue; if (geo === "cylinder" && !sig.inner) continue;
      return { op: "hole", src: h.source, k: rank(holes, i), ...(geo === "circle" ? { t: r4(v3.dot(v3.sub(prim.o, h.at), v3.unit(h.axis))) } : {}) }; }
    const bosses = F.bosses || [];
    for (let i = 0; i < bosses.length; i++) { const b = bosses[i], n = b.face ? FN[b.face] : null; if (!n || !b.at || b.arch || Math.abs(prim.r - b.d / 2) > 1e-3 || !par(prim.d, n) || lineDist(prim.o, b.at, n) > 1e-3) continue; if (geo === "cylinder" && sig.inner) continue;
      return { op: "boss", src: b.source, k: rank(bosses, i), ...(geo === "circle" ? { t: r4(v3.dot(v3.sub(prim.o, b.at), n)) } : {}) }; }
    return null;
  }
  if (geo === "plane") {
    for (const it of built.interfaces || []) { const f = it.frame; if (f && v3.dot(f.n, prim.n) > 1 - 1e-6 && Math.abs(v3.dot(v3.sub(f.o, prim.o), prim.n)) < 1e-3) return { op: "iface", src: it.id }; }
    const k = [0, 1, 2].find((a) => Math.abs(Math.abs(prim.n[a]) - 1) < 1e-6), bb = built.bbox;
    if (k !== undefined && bb) { const s = prim.n[k] > 0 ? 1 : -1, edge = s > 0 ? bb[3 + k] : bb[k], side = `${s > 0 ? "+" : "-"}${"XYZ"[k]}`;
      if (Math.abs(prim.o[k] - edge) < 1e-3 && sideFaces(built, side).length === 1) return { op: "side", src: side }; }
  }
  return null;
}
const FN = { "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+Z": [0, 0, 1], "-Z": [0, 0, -1] };
/* the plane faces at the outermost level of a side of the part */
function sideFaces(built, side) {
  const n = FN[side], k = "XYZ".indexOf(side[1]), bb = built.bbox, edge = n[k] > 0 ? bb[3 + k] : bb[k];
  return entitiesOf(built).filter((e) => e.geo === "plane" && v3.dot(e.prim.n, n) > 1 - 1e-6 && Math.abs(e.prim.o[k] - edge) < 1e-3);
}

/** The reference a mate keeps for an entity of the view (core/view_select.js entityOf, in the frame of the part) : { ref } — or { why } when a
    mate cannot hold to it. built : the part as the kernel built it ; body : the name of the body clicked. */
export function refOf(x, built, body) {
  const geo = geoOf(x);
  if (!geo) return { why: x && x.kind === "face" ? `Cette surface (${(x.face && x.face.type) || "?"}) n'est pas lue pour un mate : choisissez une face plane, un cylindre, une arête ou un point.` : "Cette arête n'est ni droite ni circulaire : choisissez-en une autre, ou une face." };
  const { prim, sig } = shape(geo, x.kind === "vertex" ? { at: x.at } : x), by = built ? madeBy(geo, prim, built, sig) : null;
  return { ref: { kind: x.kind, geo, body: body || "main", ...(by ? { by } : {}), sig } };
}

/** The reference of an entity of entitiesOf (a face, an edge or a point the tool found itself — the targets of a drag). */
export function refOfEntity(e, built) { const by = built ? madeBy(e.geo, e.prim, built, e.sig) : null; return { kind: e.kind, geo: e.geo, body: e.body, ...(by ? { by } : {}), sig: e.sig }; }

/* ---------- found again ---------- */
const NEAR = (built) => { const b = (built && built.bbox) || [0, 0, 0, 1, 1, 1]; return Math.max(1, 0.02 * Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2])); };
/* how far a candidate is from what the reference says (mm) — Infinity when it cannot be the same kind of thing */
function gap(geo, sig, c) {
  const s = c.sig;
  if (geo === "plane") { if (v3.dot(s.n, sig.n) < Math.cos(0.5 * Math.PI / 180)) return Infinity; return Math.abs(s.d - sig.d) + 0.05 * v3.dist(s.c, sig.c) + 1e-3 * Math.abs(s.area - sig.area) / Math.max(1, sig.area); }
  if (geo === "cylinder" || geo === "circle") { if (!par(s.a, sig.a, 1 - Math.cos(0.5 * Math.PI / 180)) || (geo === "cylinder" && !!s.inner !== !!sig.inner)) return Infinity; return lineDist(sig.c, s.c, s.a) + Math.abs(s.r - sig.r) + 0.05 * v3.dist(s.c, sig.c); }
  if (geo === "line") return Math.min(v3.dist(s.p0, sig.p0) + v3.dist(s.p1, sig.p1), v3.dist(s.p0, sig.p1) + v3.dist(s.p1, sig.p0));
  return v3.dist(s.p, sig.p);
}
/* where what made it now is : a scoring of the candidates, or null when it is gone */
function expected(by, geo, built) {
  const F = built.facts || {};
  if (by.op === "hole" || by.op === "boss") {
    const list = (by.op === "hole" ? F.holes : F.bosses) || [], mine = list.filter((x) => x.source === by.src), x = mine[by.k]; if (!x) return null;
    const axis = by.op === "hole" ? x.axis : FN[x.face], r = x.d / 2; if (!axis || !x.at) return null;
    return (c) => { if (Math.abs(c.prim.r - r) > 1e-3 || !par(c.prim.d, axis) || lineDist(c.prim.o, x.at, axis) > 1e-3) return Infinity;
      return geo === "circle" ? Math.abs(v3.dot(v3.sub(c.prim.o, x.at), v3.unit(axis)) - by.t) : 0; };
  }
  if (by.op === "iface") { const it = (built.interfaces || []).find((i) => i.id === by.src), f = it && it.frame; if (!f) return null;
    return (c) => (v3.dot(c.prim.n, f.n) > 1 - 1e-6 && Math.abs(v3.dot(v3.sub(f.o, c.prim.o), c.prim.n)) < 1e-3 ? v3.dist(c.prim.o, f.o) : Infinity); }
  if (by.op === "side") { const faces = sideFaces(built, by.src); if (faces.length !== 1) return null; return (c) => (c === faces[0] ? 0 : Infinity); }
  return null;
}
/** The entity a reference names, on the part as it is built now. → { how: "same" | "followed" | "near" | "lost", prim (in the frame of the part),
    gap (how far it is from where it was, mm), why (when it is near or lost) } */
export function resolveRef(ref, built) {
  if (!ref || !built) return { how: "lost", why: "la pièce n'est pas construite" };
  const kind = ref.kind === "vertex" ? "vertex" : ref.kind, all = entitiesOf(built).filter((e) => e.kind === kind && e.geo === ref.geo), mine = all.filter((e) => e.body === ref.body), list = mine.length ? mine : all;
  if (!list.length) return { how: "lost", why: `${refWords(ref)} : la pièce n'en a plus` };
  const best = (score) => { let b = null, s = Infinity; for (const c of list) { const v = score(c); if (v < s) { s = v; b = c; } } return { b, s }; };
  if (ref.by) {
    const f = expected(ref.by, ref.geo, built);
    if (f) { const { b, s } = best(f); if (b && s < 0.05) { const g = ref.sig ? gap(ref.geo, ref.sig, b) : 0; return { how: g < 1e-3 ? "same" : "followed", prim: b.prim, gap: r4(g === Infinity ? 0 : g), body: b.body, i: b.i }; } }
  }
  if (!ref.sig) return { how: "lost", why: `${refWords(ref)} : ${ref.by ? `ce qui la fait (${ref.by.op} ${ref.by.src}${ref.by.k ? ` n° ${ref.by.k + 1}` : ""}) n'est plus sur la pièce` : "ni ce qui la fait, ni sa géométrie ne sont dits"}` };      // a reference written by hand (or by an AI) may name only what makes it
  const { b, s } = best((c) => gap(ref.geo, ref.sig, c));
  if (b && s < 1e-3) return { how: "same", prim: b.prim, gap: 0, body: b.body, i: b.i };
  const tol = NEAR(built);
  if (b && s <= tol) return { how: "near", prim: b.prim, gap: r4(s), body: b.body, i: b.i, why: `${refWords(ref)} retrouvée à ${f2(s)} mm de là où elle était : à vérifier` };
  return { how: "lost", why: `${refWords(ref)} introuvable sur la pièce reconstruite${b && s < Infinity ? ` (la plus proche est à ${f2(s)} mm)` : ""}` };
}
