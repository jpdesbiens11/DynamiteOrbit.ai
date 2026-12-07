/* DynamiteOrbit.ai — natural frequencies of a held part or assembly (JP, 7 décembre 2026 : « ajouter la capacité de faire du
   modal / fréquence nat »). The generalized eigenproblem K φ = ω² M φ on the free dofs of the voxel mesh :
   - K : the structural stiffness of the cubes (hex8.js, incompatible modes condensed), never assembled (solve.js) ;
   - M : the CONSISTENT mass of the cubes (integral of ρ N_a N_b, hex8.js), the same for ux, uy, uz — the mass CalculiX and Ansys
     use by default, so that the same mesh gives the same frequencies there ;
   - the lowest modes are found by LOBPCG (Knyazev 2001), the block preconditioned conjugate gradient for eigenproblems, its
     preconditioner a few iterations of the static solver (pcg of solve.js, K⁻¹ approximately) — what works on a stiffness that is
     never assembled ;
   - the Rayleigh-Ritz step on the small block is solved by a Jacobi rotation method, after the block is made M-orthonormal by the
     eigenvectors of its Gram matrix (directions too close to the others are dropped).
   What a mode says : its frequency (Hz), its shape (the largest displacement set to 1, no unit), and its effective mass along X, Y
   and Z as a fraction of the mass of the model — the participation an engineer reads to know which modes a shaker or a shock moves.
   A model must be held : a free part has rigid-body modes at 0 Hz, and this solver does not look for them (it says so).
   Units : mm, N, t/mm³ (ρ kg/m³ × 1e-12) → ω² in 1/s². Pure : no page. */

import { pcg, structureOperator, looseMotion } from "./solve.js";
import { structureSystem, supportError, extreme } from "./index.js";
import { structureElement } from "./hex8.js";
import { multigrid } from "./mg.js";

const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
const TAU = 2 * Math.PI;

/** The consistent mass operator, y = M x, 3 dofs per node. massUnit : the 8 x 8 matrix of the cube per unit density (hex8 M) ;
    rho : the density of each body in t/mm³. → { apply, diag, total (t) } */
export function massOperator(model, massUnit, rho) {
  const { elems, elemBody, nCells, nNodes } = model, xe = new Float64Array(24), diag = new Float64Array(3 * nNodes);
  let total = 0, cube = 0; for (let k = 0; k < 64; k++) cube += massUnit[k];
  for (let e = 0; e < nCells; e++) {
    const r = rho[elemBody[e]]; total += r * cube;
    for (let a = 0; a < 8; a++) for (let c = 0; c < 3; c++) diag[3 * elems[8 * e + a] + c] += r * massUnit[9 * a];
  }
  function apply(x, y) {
    y.fill(0);
    for (let e = 0, o = 0; e < nCells; e++, o += 8) {
      const r = rho[elemBody[e]];
      for (let a = 0; a < 8; a++) { const d = 3 * elems[o + a]; xe[3 * a] = x[d]; xe[3 * a + 1] = x[d + 1]; xe[3 * a + 2] = x[d + 2]; }
      for (let a = 0; a < 8; a++) {
        let s0 = 0, s1 = 0, s2 = 0;
        for (let b = 0; b < 8; b++) { const m = massUnit[8 * a + b]; s0 += m * xe[3 * b]; s1 += m * xe[3 * b + 1]; s2 += m * xe[3 * b + 2]; }
        const d = 3 * elems[o + a]; y[d] += r * s0; y[d + 1] += r * s1; y[d + 2] += r * s2;
      }
    }
  }
  return { apply, diag, total };
}

/* ---------- small dense algebra : the Rayleigh-Ritz step ---------- */
/** Eigenvalues and eigenvectors of a symmetric n x n matrix (row major), by cyclic Jacobi rotations. → { values, vectors (column j : vector j) } */
export function jacobiEigen(A, n) {
  const a = Float64Array.from(A), v = new Float64Array(n * n);
  for (let i = 0; i < n; i++) v[i * n + i] = 1;
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0, norm = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = a[i * n + j] * a[i * n + j]; norm += x; if (i !== j) off += x; }
    if (off <= 1e-30 * Math.max(norm, 1e-300)) break;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      const apq = a[p * n + q]; if (Math.abs(apq) < 1e-300) continue;
      const theta = (a[q * n + q] - a[p * n + p]) / (2 * apq), t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = a[k * n + p], akq = a[k * n + q]; a[k * n + p] = c * akp - s * akq; a[k * n + q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = a[p * n + k], aqk = a[q * n + k]; a[p * n + k] = c * apk - s * aqk; a[q * n + k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = v[k * n + p], vkq = v[k * n + q]; v[k * n + p] = c * vkp - s * vkq; v[k * n + q] = s * vkp + c * vkq; }
    }
  }
  const values = Array.from({ length: n }, (_, i) => a[i * n + i]), order = values.map((_, i) => i).sort((i, j) => values[i] - values[j]);
  const vectors = new Float64Array(n * n);
  order.forEach((col, j) => { for (let k = 0; k < n; k++) vectors[k * n + j] = v[k * n + col]; });
  return { values: order.map((i) => values[i]), vectors };
}
/** The lowest `m` solutions of the small pencil (A, B) — both symmetric, B semi-definite : the directions B cannot tell apart are dropped.
    → { values, C (k x m, column j : the combination of the block for value j) } */
function ritz(A, B, k, m) {
  const eb = jacobiEigen(B, k), top = Math.max(...eb.values), keep = [];
  eb.values.forEach((d, j) => { if (d > 1e-10 * top) keep.push(j); });
  const r = keep.length, Q = new Float64Array(k * r);      // Q = V D^-1/2 : B-orthonormal
  keep.forEach((j, c) => { const s = 1 / Math.sqrt(eb.values[j]); for (let i = 0; i < k; i++) Q[i * r + c] = eb.vectors[i * k + j] * s; });
  const AQ = new Float64Array(k * r), Ar = new Float64Array(r * r);
  for (let i = 0; i < k; i++) for (let c = 0; c < r; c++) { let s = 0; for (let l = 0; l < k; l++) s += A[i * k + l] * Q[l * r + c]; AQ[i * r + c] = s; }
  for (let p = 0; p < r; p++) for (let c = 0; c < r; c++) { let s = 0; for (let i = 0; i < k; i++) s += Q[i * r + p] * AQ[i * r + c]; Ar[p * r + c] = s; }
  for (let p = 0; p < r; p++) for (let c = p + 1; c < r; c++) Ar[p * r + c] = Ar[c * r + p] = (Ar[p * r + c] + Ar[c * r + p]) / 2;
  const ea = jacobiEigen(Ar, r), n = Math.min(m, r), C = new Float64Array(k * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < k; i++) { let s = 0; for (let c = 0; c < r; c++) s += Q[i * r + c] * ea.vectors[c * r + j]; C[i * n + j] = s; }
  return { values: ea.values.slice(0, n), C, n };
}

/* a seeded pseudo-random start : the same mesh gives the same iterations, run after run */
function seeded(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 - 0.5; }; }

/**
 * The lowest natural frequencies of a held model.
 * @param setup { fixed (as solveStructure), modes = 6 (how many are asked), tol = 1e-6 (relative residual of each mode),
 *   maxIter = 300 (outer iterations), inner = 30 (iterations of the static solver in the preconditioner) }
 * @returns { modes: [{ n, f (Hz), omega2, part: [fx, fy, fz] (effective mass / total, 0…1) }], shapes: [Float32Array 3 x nNodes, largest
 *   displacement 1], mass (kg, the whole model), held (kg, the mass the supports hold : on fixed dofs), sum: [Σfx, Σfy, Σfz], iterations,
 *   converged, residuals, dofs, ms, maxU (of mode 1, its node) }
 */
export function solveModal(model, setup = {}, onProgress) {
  const t0 = clock(), { modes: want = 6, tol = 1e-4, maxIter = 200, inner = 0 } = setup;
  if (!(setup.fixed || []).length) throw new Error("Aucun appui : une analyse modale de la pièce libre trouverait ses six modes de corps rigide à 0 Hz. Fixez la pièce là où elle est tenue.");
  const sys = structureSystem(model, { fixed: setup.fixed }), weak = looseMotion(model, sys.isFixed);
  if (weak) throw new Error(supportError(weak));
  const { n, isFixed } = sys, h = model.grid.h, rho = model.bodies.map((b, i) => {
    const r = Number(b.material && b.material.rho); if (!(r > 0)) throw new Error(`Matériau du corps « ${b.name || i + 1} » sans masse volumique : une fréquence propre demande ρ (kg/m³).`);
    return r * 1e-12; });
  const K = sys.op, Mop = massOperator(model, structureElement(h, 1, 0.3).M, rho), free = n - isFixed.reduce((s, v) => s + v, 0);
  const m = Math.max(1, Math.min(Math.round(want), 20, free)), bs = Math.min(free, m + Math.min(4, Math.max(2, Math.ceil(m / 2))));      // a few guard vectors : the last modes asked converge as fast as the first
  const vec = () => new Float64Array(n), zero = (x) => { for (let i = 0; i < n; i++) if (isFixed[i]) x[i] = 0; return x; };
  const dot = (a, b) => { let s = 0; for (let i = 0; i < n; i++) s += a[i] * b[i]; return s; };
  const unit = (S, KS, MS) => S.forEach((x, j) => { const d = dot(x, MS[j]), k = d > 0 ? 1 / Math.sqrt(d) : 0; for (let i = 0; i < n; i++) { x[i] *= k; KS[j][i] *= k; MS[j][i] *= k; } });
  const kApply = (x) => { const y = vec(); K.apply(x, y); return zero(y); }, mApply = (x) => { const y = vec(); Mop.apply(x, y); return zero(y); };
  const mg = multigrid(model, isFixed, K), mgApply = mg ? mg.apply : undefined;
  const precond = (r) => { const x = vec(); if (mg && !(inner > 0)) { mg.apply(r, x); return zero(x); } pcg({ apply: K.apply, diag: K.diag, b: r, x, fixed: isFixed, tol: inner, maxIter: mg ? 50 : 500, precond: mgApply }); return zero(x); };
  /* start : random, and the static deflection under its own weight in X, Y and Z — the shape of the first modes, near enough */
  const rnd = seeded(model.nNodes * 7919 + model.nCells);
  let X = [];
  for (let d = 0; d < 3 && X.length < bs; d++) { const g = vec(); for (let i = d; i < n; i += 3) g[i] = Mop.diag[i]; X.push(precond(zero(g))); }
  while (X.length < bs) { const x = vec(); for (let i = 0; i < n; i++) x[i] = rnd(); X.push(precond(mApply(x))); }      // smoothed : a raw random vector carries a noise only the highest modes see
  let KX = X.map(kApply), MX = X.map(mApply);
  unit(X, KX, MX);
  let P = null, KP = null, MP = null, lambda = [], iterations = 0, residuals = [], conv = false;
  const combine = (blocks, C, k, cols) => Array.from({ length: cols }, (_, j) => { const y = vec(); blocks.forEach((b, i) => { const c = C[i * cols + j]; if (c) for (let l = 0; l < n; l++) y[l] += c * b[l]; }); return y; });
  const gram = (S, KS, MS) => { const k = S.length, A = new Float64Array(k * k), B = new Float64Array(k * k);
    for (let i = 0; i < k; i++) for (let j = i; j < k; j++) { A[i * k + j] = A[j * k + i] = dot(S[i], KS[j]); B[i * k + j] = B[j * k + i] = dot(S[i], MS[j]); } return { A, B }; };
  { const { A, B } = gram(X, KX, MX), rr = ritz(A, B, X.length, bs); lambda = rr.values; X = combine(X, rr.C, X.length, rr.n); KX = combine(KX, rr.C, KX.length, rr.n); MX = combine(MX, rr.C, MX.length, rr.n); }
  while (iterations < maxIter) {
    iterations++;
    const R = X.map((x, j) => { const r = vec(); for (let i = 0; i < n; i++) r[i] = KX[j][i] - lambda[j] * MX[j][i]; return r; });
    residuals = R.map((r, j) => Math.sqrt(dot(r, r)) / Math.max(1e-300, Math.sqrt(dot(KX[j], KX[j]))));
    if (onProgress) onProgress({ iteration: iterations, residual: Math.max(...residuals.slice(0, m)), maxIter, stage: "modal" });
    if (residuals.slice(0, m).every((r) => r <= tol)) { conv = true; break; }
    const active = R.map((_, j) => j).filter((j) => residuals[j] > tol * 0.1);
    const W = active.map((j) => precond(R[j])), KW = W.map(kApply), MW = W.map(mApply);
    unit(W, KW, MW); if (P) unit(P, KP, MP);      // every direction at the same M-norm : the small block then tells them apart
    const S = [...X, ...W, ...(P || [])], KS = [...KX, ...KW, ...(KP || [])], MS = [...MX, ...MW, ...(MP || [])];
    const { A, B } = gram(S, KS, MS), rr = ritz(A, B, S.length, bs), k = S.length, c = rr.n;
    lambda = rr.values;
    const Cx = rr.C, Cp = Float64Array.from(Cx); for (let i = 0; i < X.length; i++) for (let j = 0; j < c; j++) Cp[i * c + j] = 0;      // P : the part of the new block that does not come from X
    const nX = combine(S, Cx, k, c), nKX = combine(KS, Cx, k, c), nMX = combine(MS, Cx, k, c);
    P = combine(S, Cp, k, c); KP = combine(KS, Cp, k, c); MP = combine(MS, Cp, k, c);
    X = nX; KX = nKX; MX = nMX;
  }
  /* the modes, M-normalized for the participation, then shown with their largest displacement at 1 */
  const total = Mop.total, ones = [0, 1, 2].map((d) => { const r = vec(); for (let i = d; i < n; i += 3) r[i] = 1; return mApply(r); });
  const out = [], shapes = [];
  for (let j = 0; j < m && j < X.length; j++) {
    const x = X[j], mm = dot(x, MX[j]), s = 1 / Math.sqrt(mm), part = ones.map((r) => { const g = dot(x, r) * s; return (g * g) / total; });
    let big = 0; for (let i = 0; i < n; i++) big = Math.max(big, Math.abs(x[i]));
    const shape = new Float32Array(n), k = big > 0 ? 1 / big : 0; let sign = 0;
    for (let i = 0; i < n; i++) { if (!sign && Math.abs(x[i]) > 0.5 * big) sign = Math.sign(x[i]); }
    for (let i = 0; i < n; i++) shape[i] = x[i] * k * (sign || 1);
    out.push({ n: j + 1, omega2: lambda[j], f: Math.sqrt(Math.max(0, lambda[j])) / TAU, part }); shapes.push(shape);
  }
  let held = 0; { const r = vec(); for (let i = 0; i < n; i++) r[i] = 1; const y = vec(); Mop.apply(r, y); for (let i = 0; i < n; i++) if (isFixed[i]) held += y[i]; held /= 3; }
  const mag = new Float32Array(model.nNodes); if (shapes[0]) for (let i = 0; i < model.nNodes; i++) mag[i] = Math.hypot(shapes[0][3 * i], shapes[0][3 * i + 1], shapes[0][3 * i + 2]);
  return { modes: out, shapes, mass: total * 1000, held: held * 1000, sum: [0, 1, 2].map((d) => out.reduce((a, x) => a + x.part[d], 0)), iterations, converged: conv,
    residuals: residuals.slice(0, m), dofs: free, ms: clock() - t0, maxU: extreme(model, mag) };
}
