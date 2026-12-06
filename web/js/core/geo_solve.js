/* DynamiteOrbit.ai — the numbers under the geometric mates (core/geo_mates.js) : where a part goes so that its mates hold, and how it can still move.
   A part (or a whole sub-assembly) is a rigid body of six degrees of freedom ; each mate is a few equations between what it holds on that part and
   on a part already placed. Solved by Gauss-Newton with the MINIMUM-NORM step (the damped least squares of Levenberg-Marquardt) from where the part
   stands : what the mates leave free does not move — the usual behaviour of the mechanical modellers, a part under-constrained stays where the hand
   left it. The turns are measured about the middle of the part and scaled by its size, so that a degree and a millimetre weigh the same.
   What is left free is read from the Jacobian at the solution : its rank, and the motions it does not see (its null space) — a rotation about an
   axis, a slide along a direction. Pure, no kernel. */

import { matMul, matTranslate, matRotAxis, matPoint, v3 } from "../cad/vec.js";

/** A small rigid motion : turn ω (radians, about the point c) then move t. */
export function motion(w, t, c) {
  const a = v3.len(w); let M = matTranslate(t);
  if (a > 1e-15) M = matMul(M, matMul(matTranslate(c), matMul(matRotAxis(w, a * 180 / Math.PI), matTranslate(v3.neg(c)))));
  return M;
}
/** A x = b, by Gauss with partial pivoting (A square, small). → x, or null when singular */
export function gauss(A, b) {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-300) return null; [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
/** The eigen values and vectors of a small symmetric matrix (Jacobi). → { values, vectors (as columns : vectors[i] is the i-th vector) } */
export function eigenSym(S) {
  const n = S.length, A = S.map((r) => r.slice()), V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i][j] * A[i][j]; if (off < 1e-30) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(A[p][q]) < 1e-300) continue;
      const th = (A[q][q] - A[p][p]) / (2 * A[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
  }
  return { values: A.map((r, i) => r[i]), vectors: Array.from({ length: n }, (_, i) => V.map((r) => r[i])) };
}

const H = 1e-4;
/* the Jacobian of res at T (central differences), the six unknowns scaled : three turns × R (mm), three moves (mm) */
function jacobian(res, T, c, R, r0) {
  const J = r0.map(() => new Array(6).fill(0)), go = (k, h) => { const x = [0, 0, 0, 0, 0, 0]; x[k] = h; return res(matMul(motion(v3.mul(x.slice(0, 3), 1 / R), x.slice(3), c), T)); };
  for (let k = 0; k < 6; k++) { const r1 = go(k, H), r2 = go(k, -H); for (let i = 0; i < r0.length; i++) J[i][k] = (r1[i] - r2[i]) / (2 * H); }
  return J;
}
const worst = (r) => r.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
/** From T, the nearest placement where res(T) vanishes : res(T) → [mm] ; c : the middle of the part ; R : its size (mm).
    → { T, residual (the largest left, mm), steps } */
export function settle(res, T0, c, R, o = {}) {
  let T = T0, r = res(T), steps = 0;
  for (; steps < (o.iterations || 80) && worst(r) > 1e-10; steps++) {
    const J = jacobian(res, T, c, R, r), m = r.length, JJ = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => J[i].reduce((s, v, k) => s + v * J[j][k], 0)));
    const mu = 1e-12 * Math.max(1, JJ.reduce((s, row, i) => s + row[i], 0)); for (let i = 0; i < m; i++) JJ[i][i] += mu;
    const y = gauss(JJ, r.map((v) => -v)); if (!y) break;
    const x = [0, 1, 2, 3, 4, 5].map((k) => J.reduce((s, row, i) => s + row[k] * y[i], 0));
    let step = 1, next = null, rn = null;
    for (let tries = 0; tries < 12; tries++, step /= 2) { const M = matMul(motion(v3.mul(x.slice(0, 3), step / R), v3.mul(x.slice(3), step), c), T), q = res(M); if (worst(q) < worst(r) || tries === 11) { next = M; rn = q; break; } }
    if (worst(rn) >= worst(r) - 1e-15) { if (worst(rn) < worst(r)) { T = next; r = rn; } break; }
    T = next; r = rn;
  }
  return { T, residual: worst(r), steps };
}

/** What the equations leave free at T : how many motions, how many of them turn, the axis a turn goes about (through the point nearest the middle
    of the part) and the directions it slides along. prefer : the direction to take the axis nearest to, when several turns are free (a ball). */
export function freedom(res, T, c, R, prefer = [0, 0, 1]) {
  const r0 = res(T), J = r0.length ? jacobian(res, T, c, R, r0) : [], S = Array.from({ length: 6 }, (_, a) => Array.from({ length: 6 }, (_, b) => J.reduce((s, row) => s + row[a] * row[b], 0)));
  const { values, vectors } = eigenSym(S), top = Math.max(1, ...values.map(Math.abs)), nul = vectors.filter((_, i) => Math.abs(values[i]) < 1e-7 * top);
  const rank = 6 - nul.length;
  /* the turns among the free motions, in radians, and the pure slides */
  const W = nul.map((v) => v.slice(0, 3).map((x) => x / R)), rotBasis = orthoBasis(W), rot = rotBasis.length;
  /* the pure slides : the free motions whose turns cancel (the null space of W, mapped to the moves) */
  const G = W.map((x) => W.map((y) => v3.dot(x, y))), g = W.length ? eigenSym(G) : { values: [], vectors: [] }, gtop = Math.max(1e-30, ...g.values.map(Math.abs));
  const slides = orthoBasis(g.vectors.filter((_, i) => Math.abs(g.values[i]) < 1e-9 * Math.max(gtop, 1e-12) || gtop < 1e-18).map((a) => nul.reduce((s, n, i) => v3.add(s, v3.mul(n.slice(3), a[i])), [0, 0, 0])));
  let axis = null;
  if (rot) {
    const pick = rot === 1 ? rotBasis[0] : (() => { const p = rotBasis.reduce((s, b) => v3.add(s, v3.mul(b, v3.dot(b, prefer))), [0, 0, 0]); return v3.len(p) > 1e-6 ? v3.unit(p) : rotBasis[0]; })();
    /* the free motion that turns about `pick` : its velocity at c gives the axis (p0 = c + ω × v / |ω|²) */
    const a = leastSquares(W, pick), v = nul.reduce((s, n, i) => v3.add(s, v3.mul(n.slice(3), a[i])), [0, 0, 0]), w = W.reduce((s, x, i) => v3.add(s, v3.mul(x, a[i])), [0, 0, 0]);
    const wl = v3.len(w); if (wl > 1e-9) {
      const u = v3.mul(w, 1 / wl), vv = v3.mul(v, 1 / wl); let p0 = v3.add(c, v3.cross(u, vv));
      /* a slide square to the axis lets the axis go through the middle of the part (a part seated on a face turns where it is) */
      const free = orthoBasis(slides.map((s) => v3.cross(u, s))); if (free.length) { const d = v3.sub(c, p0); for (const f of free) p0 = v3.add(p0, v3.mul(f, v3.dot(d, f))); }
      axis = { o: v3.add(p0, v3.mul(u, v3.dot(v3.sub(c, p0), u))), d: u };      // the point of the axis nearest the middle of the part
    }
  }
  return { rank, free: 6 - rank, rot, trans: 6 - rank - rot, axis, slides };
}
/* an orthonormal basis of the span of some 3-vectors */
function orthoBasis(list) { const out = []; for (const x of list) { let y = x.slice(); for (const b of out) y = v3.sub(y, v3.mul(b, v3.dot(y, b))); if (v3.len(y) > 1e-6) out.push(v3.unit(y)); } return out; }
/* the coefficients a minimizing |Σ a_i W_i − target| (W : 3-vectors), of least norm */
function leastSquares(W, target) {
  const k = W.length, G = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => v3.dot(W[i], W[j]) + (i === j ? 1e-12 : 0))), b = W.map((x) => v3.dot(x, target));
  return gauss(G, b) || W.map(() => 0);
}
/** The largest a residual vector reaches, to say how far a mate is from holding (mm). */
export const reach = worst;
/** A point of the part where it ends up : for the tests and the preview. */
export const at = (T, p) => matPoint(T, p);
