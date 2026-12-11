/* DynamiteOrbit.ai — GEOMETRIC MATES (JP, 5 décembre 2026 : « mating automatic by face, edge, point with part rotation possible »). Besides the
   mates of interfaces (two interfaces of the same type that meet), a mate can hold to the geometry itself : a face, an edge or a point of each part,
   read from what the kernel built (core/geo_ref.js). The conventions are those of the mechanical modellers — the standard mates of SolidWorks
   (Coincident, Concentric, Parallel, Perpendicular, Distance, Angle ; « Aligned » / « Anti-aligned »), the constraints of Inventor, the mate
   connectors of Onshape — and they are kept :
     - the kind is DEDUCED from what is chosen (plane + plane → Coincident, faces touching ; cylinder + cylinder → Concentric ; circle + circle →
       Concentric with the two circles in one plane), the others that make sense are offered ;
     - Aligned or Anti-aligned, one click ; a Distance or an Angle takes the value it measures when it is made, so that nothing jumps ;
     - the FIRST part chosen moves onto the second (Onshape, Inventor), unless it is fixed or held : then the other one moves ;
     - what the mates leave free stays where the hand left it, and shows : a turn about an axis, a slide along a direction (core/geo_solve.js) ;
     - over-constrained or contradictory : said on the mate, never solved in silence.
   In the file : asm.geomates = [{ id: "M7", kind, a: { inst, ref }, b: { inst, ref }, aligned, value, other, seat, off }] — the number is taken
   in the sequence of the joints (asm.mseq), a geometric mate and a joint never share one. Pure : the assembly solver calls in (core/assembly_logic.js). */

import { v3, matPoint, matDir, matMul, matInvRigid, matFromPlacement, bboxTransform, bboxUnion, IDENTITY } from "../cad/vec.js";
import { resolveRef, lineDist, refWords } from "./geo_ref.js";
import { settle, freedom, reach } from "./geo_solve.js";

/** The kinds, with their name in the trade (English, as the modellers show them) and in French for the glossary. */
export const GEO_KINDS = {
  coincident: { label: "Coincident", fr: "Coïncidence", tip: "Les deux éléments se confondent : faces l'une sur l'autre, point sur la face, arête dans le plan." },
  concentric: { label: "Concentric", fr: "Concentricité", tip: "Les deux axes se confondent — un arbre dans un alésage, deux trous alignés." },
  parallel: { label: "Parallel", fr: "Parallélisme", tip: "Les deux faces ou les deux axes restent parallèles, à n'importe quelle distance." },
  perpendicular: { label: "Perpendicular", fr: "Perpendicularité", tip: "Les deux faces ou les deux axes restent à angle droit." },
  distance: { label: "Distance", fr: "Distance", unit: "mm", tip: "Les deux éléments restent à la distance donnée (faces parallèles, axes parallèles, points)." },
  angle: { label: "Angle", fr: "Angle", unit: "°", tip: "L'angle entre les normales ou les axes reste celui donné." },
};
export const ALIGN = { aligned: { label: "Aligned", fr: "Aligné" }, anti: { label: "Anti-aligned", fr: "Opposé" } };
const RANK = { plane: 0, cylinder: 1, circle: 2, line: 3, point: 4 }, AX = new Set(["cylinder", "circle", "line"]);
/* what a pair of geometries can be held by, the deduced one first */
const OFFER = {
  "plane+plane": ["coincident", "distance", "parallel", "perpendicular", "angle"], "plane+cylinder": ["perpendicular", "parallel", "distance", "angle"],
  "plane+circle": ["coincident", "distance", "parallel", "perpendicular"], "plane+line": ["coincident", "distance", "parallel", "perpendicular", "angle"], "plane+point": ["coincident", "distance"],
  "cylinder+cylinder": ["concentric", "parallel", "perpendicular", "distance", "angle"], "cylinder+circle": ["concentric", "parallel", "perpendicular"], "cylinder+line": ["concentric", "parallel", "perpendicular", "distance", "angle"],
  "cylinder+point": ["concentric", "distance"], "circle+circle": ["concentric", "coincident", "parallel", "distance"], "circle+line": ["concentric", "parallel", "perpendicular"],
  "circle+point": ["concentric", "distance"], "line+line": ["coincident", "parallel", "perpendicular", "distance", "angle"], "line+point": ["coincident", "distance"], "point+point": ["coincident", "distance"],
};
const pairKey = (ga, gb) => (RANK[ga] <= RANK[gb] ? `${ga}+${gb}` : `${gb}+${ga}`);
/** The kinds a pair of geometries can take, the one deduced first ; [] when a mate cannot hold them. */
export const kindsFor = (ga, gb) => (OFFER[pairKey(ga, gb)] || []).slice();
/** The kind deduced from what is chosen, or null. */
export const deduce = (ga, gb) => kindsFor(ga, gb)[0] || null;
/** Does the kind have a way (Aligned / Anti-aligned) ? */
export function hasAlign(kind, ga, gb) { const k = pairKey(ga, gb); if (kind === "angle") return true; if (kind === "perpendicular") return k.startsWith("plane+") && AX.has(k.split("+")[1]); if (kind === "parallel") return !(k.startsWith("plane+") && AX.has(k.split("+")[1])); if (k.endsWith("+point")) return false; if (kind === "coincident" || kind === "distance") return k === "plane+plane" || k === "plane+circle" || k === "circle+circle" || k === "line+line" || (kind === "distance" && AX.has(k.split("+")[0]) && AX.has(k.split("+")[1])); return kind === "concentric"; }
/** Does the kind take a value (Distance, Angle) ? */
export const hasValue = (kind) => kind === "distance" || kind === "angle";

/* ---------- the equations ---------- */
/** A primitive in the frame of the assembly. */
export function worldPrim(geo, prim, M) {
  if (geo === "point") return { p: matPoint(M, prim.p) };
  if (geo === "plane") return { o: matPoint(M, prim.o), n: v3.unit(matDir(M, prim.n)) };
  return { o: matPoint(M, prim.o), d: v3.unit(matDir(M, prim.d)), r: prim.r };
}
const dirOf = (g, P) => (g === "plane" ? P.n : P.d), ptOf = (g, P) => (g === "point" ? P.p : P.o);
/* the two ends in the order of the table : x is the geometry of lower rank */
const order = (ga, A, gb, B) => (RANK[ga] <= RANK[gb] ? [ga, A, gb, B] : [gb, B, ga, A]);
/** The residual of one mate (mm ; a turn counts R millimetres per radian) : zero when it holds. A, B : the world primitives of its two ends. */
export function residual(m, ga, A, gb, B, R) {
  const [gx, X, gy, Y] = order(ga, A, gb, B), key = `${gx}+${gy}`, s = m.aligned ? 1 : -1, side = m.other ? -1 : 1, v = Number(m.value) || 0;
  const par = (dx, dy) => v3.mul(v3.sub(dy, v3.mul(dx, s)), R), perp = (dx, dy) => [v3.dot(dx, dy) * R], onPlane = (p, o, n, off = 0) => [v3.dot(v3.sub(p, o), n) - off];
  const onLine = (p, o, d) => { const w = v3.sub(p, o); return v3.sub(w, v3.mul(d, v3.dot(w, d))); }, lineGap = (p, o, d, val) => [lineDist(p, o, d) - val];
  const k = m.kind, dx = gx === "point" ? null : dirOf(gx, X), dy = gy === "point" ? null : dirOf(gy, Y), px = ptOf(gx, X), py = ptOf(gy, Y);
  if (k === "parallel") return gx === "plane" && AX.has(gy) ? perp(dx, dy) : par(dx, dy);
  if (k === "perpendicular") return gx === "plane" && AX.has(gy) ? par(dx, dy) : perp(dx, dy);
  if (k === "angle") return [(s * v3.dot(dx, dy) - Math.cos(v * Math.PI / 180)) * R];
  const off = k === "distance" ? side * v : 0;
  if (gx === "plane") {
    if (gy === "point") return onPlane(py, px, dx, off);
    if (gy === "plane" || gy === "circle") return [...par(dx, dy), ...onPlane(py, px, dx, off)];
    return [...perp(dx, dy), ...onPlane(py, px, dx, off)];      // a line or an axis that lies in the plane, or at a distance from it
  }
  if (gy === "point") return k === "distance" ? (gx === "point" ? [v3.dist(px, py) - v] : lineGap(py, px, dx, v)) : gx === "point" ? v3.sub(py, px) : onLine(py, px, dx);
  if (k === "coincident" && key === "circle+circle") return [...par(dx, dy), ...onPlane(py, px, dx)];      // two circles in one plane
  if (k === "distance") return [...par(dx, dy), ...lineGap(py, px, dx, v)];
  if (k === "concentric" && key === "circle+circle" && m.seat !== false) return [...par(dx, dy), ...v3.sub(py, px)];      // the two centres meet : the circles sit on each other
  return [...par(dx, dy), ...onLine(py, px, dx)];      // concentric, or two straight edges on one line
}
/** What a mate measures now between its two ends — the value a Distance or an Angle takes when it is made, and the way it is on.
    → { aligned, value, other } */
export function measureNow(kind, ga, A, gb, B) {
  const [gx, X, gy, Y] = order(ga, A, gb, B), dx = gx === "point" ? null : dirOf(gx, X), dy = gy === "point" ? null : dirOf(gy, Y), px = ptOf(gx, X), py = ptOf(gy, Y), key = `${gx}+${gy}`;
  const near = dx && dy ? v3.dot(dx, dy) >= 0 : true, out = { aligned: kind === "coincident" && key === "plane+plane" ? false : kind === "angle" ? true : near };
  if (kind === "distance") {
    if (gx === "plane") { const d = v3.dot(v3.sub(py, px), dx); out.value = round(Math.abs(d), 100); out.other = d < 0; }
    else out.value = round(gy === "point" && gx === "point" ? v3.dist(px, py) : lineDist(py, px, dx), 100);
  }
  if (kind === "angle") out.value = round(Math.acos(Math.max(-1, Math.min(1, v3.dot(dx, dy)))) * 180 / Math.PI, 100);
  if (kind === "concentric" && key === "circle+circle") out.seat = true;
  return out;
}
const round = (x, k) => Math.round(x * k) / k + 0;

/* ---------- reading and solving the mates of an assembly ---------- */
const instOf = (asm, id) => (asm.instances || []).find((i) => i.id === id) || null;
/** The geometric mates that count (On, both ends on), each with its two ends found again on the parts as built.
    → [{ m, ends: [{ inst, part, geo, res }, …], why? }] — why : an end that is gone (its instance, or its face) */
export function readGeoMates(asm, built) {
  return ((asm && asm.geomates) || []).filter((m) => !m.off && !m.of).map((m) => {
    const ends = [m.a, m.b].map((e) => { const i = e && instOf(asm, e.inst), b = i && built[i.part], res = b && e.ref ? resolveRef(e.ref, b) : { how: "lost", why: i ? "la pièce n'est pas construite" : `l'instance ${e && e.inst} n'est plus dans l'assemblage` };
      return { inst: e && e.inst, part: i && i.part, geo: e && e.ref && e.ref.geo, ref: e && e.ref, res }; });
    const gone = ends.find((x) => x.res.how === "lost");
    return { m, ends, ...(gone ? { why: gone.res.why } : {}) };
  });
}
/** The size of a unit (a part, or a sub-assembly) where it stands : its middle and its half diagonal (5 mm at least). */
export function unitSize(leaves, built, T) {
  let box = null; for (const l of leaves) if (built[l.part]) box = bboxUnion(box, bboxTransform(built[l.part].bbox, matMul(T, l.local || IDENTITY)));
  if (!box) return { c: [T[12], T[13], T[14]], R: 5 };
  return { c: [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2], R: Math.max(5, Math.hypot(box[3] - box[0], box[4] - box[1], box[5] - box[2]) / 2) };
}
/** Where a unit goes so that its mates hold, from where it stands (T0). items : [{ m, mine: [k of the ends that are on the unit], local: [matrix of
    each end in the unit], other: [world matrix of the ends placed elsewhere], ends }] ; leaves : the parts of the unit, for its size.
    → { T, residual (mm), dof (core/geo_solve.js freedom), worst : [{ id, gap }] the mates that do not hold } */
export function placeUnit(items, T0, leaves, built) {
  const { c, R } = unitSize(leaves, built, T0);
  const res = (T) => items.flatMap((it) => { const P = it.ends.map((e, k) => worldPrim(e.geo, e.res.prim, it.mine[k] ? matMul(T, it.local[k]) : it.other[k])); return residual(it.m, it.ends[0].geo, P[0], it.ends[1].geo, P[1], R); });
  /* from where it stands ; then turned so that the first way asked holds (a face to turn over) ; then from a few turns about the axes */
  const starts = [T0, ...turnOver(items, T0, c), ...flips(items, T0, c)];
  let best = null;
  for (const S of starts) { const r = settle(res, S, c, R); if (!best || r.residual < best.residual - 1e-9) best = r; if (best.residual < 1e-6) break; }
  const per = items.map((it) => ({ id: it.m.id, gap: reach(res1(it, best.T, R)) }));
  return { T: best.T, residual: best.residual, dof: freedom(res, best.T, unitSize(leaves, built, best.T).c, R), worst: per.filter((x) => x.gap > TOL), per };
}
const res1 = (it, T, R) => { const P = it.ends.map((e, k) => worldPrim(e.geo, e.res.prim, it.mine[k] ? matMul(T, it.local[k]) : it.other[k])); return residual(it.m, it.ends[0].geo, P[0], it.ends[1].geo, P[1], R); };
/** How far a mate may be from holding and still hold (mm, or mm at the size of the part for a turn). */
export const TOL = 0.01;
/* the part turned so that the first way asked holds : a face to turn over cannot be reached by a local search from the other side */
function turnOver(items, T0, c) {
  for (const it of items) {
    if (!["coincident", "concentric", "parallel", "distance"].includes(it.m.kind) || it.ends.some((e) => e.geo === "point")) continue;
    const k = it.mine[0] ? 0 : 1, me = it.ends[k], ot = it.ends[1 - k];
    if ((me.geo === "plane") !== (ot.geo === "plane")) continue;      // a line in a plane : no way to hold
    const dm = v3.unit(dirOf(me.geo, worldPrim(me.geo, me.res.prim, matMul(T0, it.local[k])))), t = v3.mul(v3.unit(dirOf(ot.geo, worldPrim(ot.geo, ot.res.prim, it.other[1 - k]))), it.m.aligned ? 1 : -1);
    const cos = Math.max(-1, Math.min(1, v3.dot(dm, t))); if (cos > 0) return [];
    let ax = v3.cross(dm, t); if (v3.len(ax) < 1e-9) { ax = v3.cross(dm, Math.abs(dm[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]); }
    return [matMul(matMul(matMul(matFromT(c), rotM(ax, Math.acos(cos))), matFromT(v3.neg(c))), T0)];
  }
  return [];
}
/* other starting points : the part turned over (180° about each axis) and a quarter turn — a local search cannot go round */
function flips(items, T0, c) {
  const out = [], turn = (axis, deg) => { const a = deg * Math.PI / 180; return matMul(matMul(matMul(matFromT(c), rotM(axis, a)), matFromT(v3.neg(c))), T0); };
  for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) out.push(turn(ax, 180)); for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { out.push(turn(ax, 90)); out.push(turn(ax, -90)); }
  return out;
}
const matFromT = (t) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, t[0], t[1], t[2], 1];
function rotM(axis, a) { const [x, y, z] = v3.unit(axis), c = Math.cos(a), s = Math.sin(a), t = 1 - c; return [t * x * x + c, t * x * y + s * z, t * x * z - s * y, 0, t * x * y - s * z, t * y * y + c, t * y * z + s * x, 0, t * x * z + s * y, t * y * z - s * x, t * z * z + c, 0, 0, 0, 0, 1]; }

/** The geometric stage of the solver, run inside core/assembly_logic.js solve() once the joints of interfaces have placed what they can.
    ctx : { asm, built, placements, groups, unitOf(id), leavesOf(unit), homeOf(unit), place(unit, T, by, push), propagate() }
    → { units: { [unit]: { mates, dof } }, rows: [{ id, state, notes }] } */
export function geoStage(ctx) {
  const { asm, built, placements } = ctx, list = readGeoMates(asm, built), used = new Map(), units = {}, notes = new Map();
  const say = (id, state, text) => { const r = notes.get(id) || { id, state: "ok", notes: [] }; if (RANKS[state] > RANKS[r.state]) r.state = state; if (text) r.notes.push(text); notes.set(id, r); };
  for (const g of list) { if (g.why) say(g.m.id, "broken", `${g.m.id} ne tient plus : ${g.why}.`); else for (const e of g.ends) if (e.res.how === "near") say(g.m.id, "check", e.res.why + "."); }
  const live = list.filter((g) => !g.why), unitsOf = (g) => g.ends.map((e) => ctx.unitOf(e.inst));
  for (let guard = 0; guard < 200; guard++) {
    /* the unit to place next : not placed, held by mates to what is placed — the one with the most such mates */
    const score = new Map();
    for (const g of live) { const [ua, ub] = unitsOf(g); if (ua === ub) continue; for (const [u, o] of [[ua, ub], [ub, ua]]) if (!placements[u] && placements[o]) score.set(u, (score.get(u) || 0) + 1); }
    if (!score.size) break;
    const unit = [...score].sort((p, q) => q[1] - p[1] || order0(ctx, p[0]) - order0(ctx, q[0]))[0][0];
    const items = live.filter((g) => { const [ua, ub] = unitsOf(g); return (ua === unit && placements[ub]) || (ub === unit && placements[ua]); }).map((g) => item(ctx, g, unit));
    const T0 = ctx.homeOf(unit), r = placeUnit(items, T0, ctx.leavesOf(unit), built);
    for (const it of items) used.set(it.m.id, unit);
    if (r.worst.length) for (const w of r.worst) say(w.id, "broken", `${w.id} ne tient pas : il manque ${fr(w.gap)} mm${items.length > 1 ? ` — contradiction avec ${items.filter((x) => x.m.id !== w.id).map((x) => x.m.id).join(", ")}` : ""}. Correctif : retournez-le (Aligned / Anti-aligned), changez sa valeur, ou mettez à Off celui qui est de trop.`);
    redundant(items, r, built, ctx, unit, say);
    const first = items[0], k = first.mine[0] ? 1 : 0, P = worldPrim(first.ends[k].geo, first.ends[k].res.prim, first.other[k]), push = v3.add(ctx.explodeOf(ctx.unitOf(first.ends[k].inst)), first.ends[k].geo === "point" ? [0, 0, 1] : v3.unit(first.ends[k].geo === "plane" ? P.n : P.d));
    ctx.place(unit, r.T, first.m.id, push); units[unit] = { mates: items.map((x) => x.m.id), dof: r.dof, T: r.T };
    ctx.propagate();
  }
  /* the mates that placed nothing : both their parts were placed by something else — checked, never solved in silence */
  for (const g of live) {
    if (used.has(g.m.id)) continue; const [ua, ub] = unitsOf(g);
    if (!placements[ua] || !placements[ub]) continue;
    if (ua === ub) { say(g.m.id, "check", `${g.m.id} relie deux pièces d'un même bloc : il ne place rien.`); continue; }
    const P = g.ends.map((e) => worldPrim(e.geo, e.res.prim, placements[e.inst] || IDENTITY)), R = unitSize(ctx.leavesOf(ub), built, placements[ub]).R, gap = reach(residual(g.m, g.ends[0].geo, P[0], g.ends[1].geo, P[1], R));
    if (gap > TOL) say(g.m.id, "broken", `${g.m.id} ne tient pas : ses deux pièces sont déjà placées par d'autres accouplements, et il en manque ${fr(gap)} mm (sur-contraint).`);
    else say(g.m.id, "check", `${g.m.id} est tenu mais n'ajoute rien : ses deux pièces sont déjà placées par d'autres accouplements (redondant).`);
  }
  return { units, rows: list.map((g) => notes.get(g.m.id) || { id: g.m.id, state: "ok", notes: [] }) };
}
const RANKS = { ok: 0, check: 1, broken: 2 }, fr = (x) => String(Math.round(x * 100) / 100).replace(".", ",");
const order0 = (ctx, u) => { const i = (ctx.asm.instances || []).findIndex((x) => x.id === u || x.group === u); return i < 0 ? 1e9 : i; };
/* one mate seen from the unit it places : which of its ends are on the unit, their place in it, and where the others are */
function item(ctx, g, unit) {
  const mine = g.ends.map((e) => ctx.unitOf(e.inst) === unit), lf = (e) => (ctx.leavesOf(unit).find((l) => l.id === e.inst) || {}).local || IDENTITY;
  return { m: g.m, ends: g.ends, mine, local: g.ends.map((e, k) => (mine[k] ? lf(e) : null)), other: g.ends.map((e, k) => (mine[k] ? null : ctx.placements[e.inst])) };
}
/* a mate whose equations add nothing to the others of the same part : redundant (said, not an error) */
function redundant(items, r, built, ctx, unit, say) {
  if (items.length < 2) return;
  const leaves = ctx.leavesOf(unit), { c, R } = unitSize(leaves, built, r.T), all = (list) => (T) => list.flatMap((it) => res1(it, T, R)), with_ = freedom(all(items), r.T, c, R);
  for (const it of items) { const rest = items.filter((x) => x !== it), without = freedom(all(rest), r.T, c, R);
    if (with_.rank === without.rank && !r.worst.some((w) => w.id === it.m.id)) say(it.m.id, "check", `${it.m.id} n'ajoute rien : ${rest.map((x) => x.m.id).join(", ")} ${rest.length > 1 ? "tiennent" : "tient"} déjà ce qu'il tient (redondant).`); }
}

/** A geometric mate as the screens say it : « M7 · Coincident — Face plane ↔ Cylindre Ø 6 ». */
export const geoMateText = (m) => `${m.id} · ${(GEO_KINDS[m.kind] || {}).label || m.kind} — ${refWords(m.a && m.a.ref)} ↔ ${refWords(m.b && m.b.ref)}`;
/** A copy of a geometric mate, born at Off (it does not count until it is turned on), under the next number. */
export function copyGeoMate(m, id) { const c = JSON.parse(JSON.stringify(m)); c.id = id; c.off = true; delete c.uid; delete c.origin; delete c.locked; return c; }      // a copy is a new element : its own uid, made by whoever copies
/** The angle a part held by geometric mates has turned about its free axis, measured from the frame of the assembly : the number of the card,
    the same the handle turns. T : where the part stands ; axis : { o, d }. */
export function freeAngle(T, axis) {
  const d = v3.unit(axis.d), ref = Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0], flat = (x) => v3.unit(v3.sub(x, v3.mul(d, v3.dot(x, d)))), a = flat(ref);
  const mine = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((x) => matDir(T, x)).find((x) => Math.abs(v3.dot(v3.unit(x), d)) < 0.9), b = flat(mine);
  return round(Math.atan2(v3.dot(v3.cross(a, b), d), v3.dot(a, b)) * 180 / Math.PI, 1000);
}
/** The placement a unit keeps once its mates are written : where the solver put it (free motions included). */
export const keepPlace = (T) => T;
/** The world matrix of an instance's frame turned into its own : for the screens that draw a primitive of a part where it stands. */
export const inPart = (M, p) => matPoint(matInvRigid(M), p);
