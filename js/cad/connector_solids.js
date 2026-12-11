/* DynamiteOrbit.ai — what a connector is made of : boxes, cylinders and prisms. A prism is a convex polygon pushed along an axis of the
   model — a latch ramp, a lead-in chamfer, a keyed cavity, the D of a D-subminiature : what a box cannot say. Each solid has an id, a
   name in the trade (English), a colour or a tone, `cut` for what is hollow and `body` for what conducts ; the part language makes a
   box, a cylinder or an extrude of it (core/elec_parts.js), the Library meshes it (modules/library_preview.js). Pure. */

import { PLANES } from "./vec.js";

export const r2 = (x) => Math.round(x * 100) / 100 + 0, r4 = (x) => Math.round(x * 1e4) / 1e4 + 0;
export const box = (id, name, at, size, o = {}) => ({ id, name, shape: "box", at: at.map(r2), size: size.map(r2), ...o });
export const cyl = (id, name, at, axis, d, h, o = {}) => ({ id, name, shape: "cyl", at: at.map(r2), axis, d: r2(d), h: r2(h), ...o });
/** A prism : `poly` [[u, v]…] in a plane of the model — "XY" pushed along +Z, "XZ" along +Y, "YZ" along +X (the planes of the part
    language, cad/vec.js) — from `at` along that axis, `h` long. */
export const prism = (id, name, plane, poly, at, h, o = {}) => ({ id, name, shape: "prism", plane, poly: poly.map(([u, v]) => [r4(u), r4(v)]), at: r4(at), h: r4(h), ...o });
export const METAL = { tone: "metal", body: "contacts" };
const AX = { X: 0, Y: 1, Z: 2 };

/** The corners of a prism in the model : its polygon at both ends. */
export function prismPoints(s) {
  const P = PLANES[s.plane], at = (u, v, w) => [0, 1, 2].map((i) => u * P.u[i] + v * P.v[i] + w * P.n[i]);
  return [...s.poly.map(([u, v]) => at(u, v, s.at)), ...s.poly.map(([u, v]) => at(u, v, s.at + s.h))];
}
/** The box of one solid : [lo, hi]. */
export function extent(s) {
  if (s.shape === "box") return [s.at.slice(), s.at.map((v, i) => v + s.size[i])];
  if (s.shape === "prism") { const pts = prismPoints(s); return [[0, 1, 2].map((i) => Math.min(...pts.map((p) => p[i]))), [0, 1, 2].map((i) => Math.max(...pts.map((p) => p[i])))]; }
  const a = AX[s.axis]; return [s.at.map((v, i) => (i === a ? v : v - s.d / 2)), s.at.map((v, i) => (i === a ? v + s.h : v + s.d / 2))];
}
/** The box that holds the solids, what is hollow left out : { L, W, H, min [x, y, z] }. */
export function solidsBox(solids) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const s of solids) { if (s.cut) continue; const [a, b] = extent(s); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]); } }
  return Number.isFinite(lo[0]) ? { L: r2(hi[0] - lo[0]), W: r2(hi[1] - lo[1]), H: r2(hi[2] - lo[2]), min: lo.map(r2) } : { L: 0, W: 0, H: 0, min: [0, 0, 0] };
}
/** A convex polygon moved inward by g, each edge parallel to itself (outward when g < 0). The polygon may turn either way. */
export function inset(poly, g) {
  const n = poly.length, area = poly.reduce((s, [x, y], i) => { const [x2, y2] = poly[(i + 1) % n]; return s + x * y2 - x2 * y; }, 0), sgn = area > 0 ? 1 : -1;
  const lines = poly.map(([x, y], i) => { const [x2, y2] = poly[(i + 1) % n], dx = x2 - x, dy = y2 - y, L = Math.hypot(dx, dy), nx = -dy / L * sgn, ny = dx / L * sgn; return { p: [x + nx * g, y + ny * g], d: [dx, dy] }; });      // inward normal
  return lines.map((A, i) => { const B = lines[(i + n - 1) % n], den = B.d[0] * A.d[1] - B.d[1] * A.d[0], t = ((A.p[0] - B.p[0]) * A.d[1] - (A.p[1] - B.p[1]) * A.d[0]) / den; return [r4(B.p[0] + B.d[0] * t), r4(B.p[1] + B.d[1] * t)]; });
}
/** A square of side a centred on (x, y), its corners cut at 45° by k on the side `side` (−1 : toward −y, +1 : toward +y, 0 : none) —
    the keyed cavity of a dual-row header. Counter-clockwise. */
export function keyedSquare(x, y, a, k, side = 0) {
  const h = a / 2, lo = side < 0 ? k : 0, hi = side > 0 ? k : 0;
  return [[x - h + lo, y - h], [x + h - lo, y - h], [x + h, y - h + lo], [x + h, y + h - hi], [x + h - hi, y + h], [x - h + hi, y + h], [x - h, y + h - hi], [x - h, y - h + lo]]
    .filter((p, i, all) => { const q = all[(i + all.length - 1) % all.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; });
}
/** A chamfer along an edge, as a cut : the 45° triangle of leg c in the corner (u0, v0) of a plane, pushed from `at` over h. su, sv : the
    sides the matter lies on (+1 / −1). A little more than the triangle is cut, past the faces, so that no face of the cut lies on a face. */
export function chamfer(id, plane, u0, v0, su, sv, c, at, h) {
  const e = 0.05;
  return prism(id, "", plane, [[u0 - su * e, v0 - sv * e], [u0 + su * (c + e), v0 - sv * e], [u0 - su * e, v0 + sv * (c + e)]], at, h, { cut: true });
}
/** A solid moved by d [dx, dy, dz] — a copy. */
export function moved(s, d) {
  if (s.shape !== "prism") return { ...s, at: s.at.map((v, i) => r4(v + d[i])) };
  const P = PLANES[s.plane], dot = (a) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  return { ...s, poly: s.poly.map(([u, v]) => [r4(u + dot(P.u)), r4(v + dot(P.v))]), at: r4(s.at + dot(P.n)) };
}
/** A solid turned by a quarter-turn rotation R (rows of a signed permutation matrix : each row one ±1) and moved by t — a copy, in the
    model's own words (a box stays a box, a cylinder keeps an axis of the model, a prism goes into the plane its normal now lies in). What
    puts a series on a face of a part or on a board, at any of its four turns (pcba/board_connectors.js). */
export function placeSolid(s, R, t = [0, 0, 0]) {
  const map = (p) => [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + t[i]);
  const axisOf = (v) => [0, 1, 2].find((i) => Math.abs(v[i]) > 0.5), dir = (k) => [R[0][k], R[1][k], R[2][k]];
  if (s.shape === "box") { const a = map(s.at), b = map(s.at.map((v, i) => v + s.size[i])); return { ...s, at: a.map((v, i) => r4(Math.min(v, b[i]))), size: a.map((v, i) => r4(Math.abs(b[i] - v))) }; }
  if (s.shape === "cyl") { const k = AX[s.axis], d = dir(k), j = axisOf(d), at = map(s.at); if (d[j] < 0) at[j] -= s.h; return { ...s, axis: "XYZ"[j], at: at.map(r4) }; }
  const P = PLANES[s.plane], n = dir(0).map((_, i) => R[i][0] * P.n[0] + R[i][1] * P.n[1] + R[i][2] * P.n[2]), j = axisOf(n), plane = Object.keys(PLANES).find((k) => PLANES[k].axis === j), Q = PLANES[plane];
  const pt = (u, v, w) => map([0, 1, 2].map((i) => u * P.u[i] + v * P.v[i] + w * P.n[i])), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const w0 = dot(pt(0, 0, s.at), Q.n), w1 = dot(pt(0, 0, s.at + s.h), Q.n);
  return { ...s, plane, poly: s.poly.map(([u, v]) => { const p = pt(u, v, s.at); return [r4(dot(p, Q.u)), r4(dot(p, Q.v))]; }), at: r4(Math.min(w0, w1)), h: r4(Math.abs(w1 - w0)) };
}
