/* DynamiteOrbit.ai — a geometric multigrid preconditioner for the structure of the voxel mesh (v0.351.0).
   Why : the static solver's diagonal (Jacobi) preconditioner needs hundreds of iterations on a slender part, and a modal
   analysis needs dozens of such solves. Multigrid is the usual cure for an elliptic problem on a regular grid (Briggs, Henson &
   McCormick, « A Multigrid Tutorial », 2nd ed., SIAM 2000) ; on voxels it is what topology-optimization codes use.
   How :
   - each coarser level groups 2 x 2 x 2 cubes of the level below into one cube of twice the side, kept when any of its eight
     is ; its stiffness is the cube's own, of the body most present, times the share of the eight that is filled (a choice of
     this tool, said : the coarse levels only steer the iterations, the result is always that of the fine mesh) ;
   - from a coarse level to the fine one the displacements are interpolated trilinearly (the shape functions of the coarse
     cube), and back by the transpose ;
   - a coarse dof is held when a held fine dof takes any part of it ;
   - smoothing : weighted Jacobi, two sweeps before and after (symmetric : the V-cycle is a valid preconditioner of a conjugate
     gradient) ; the coarsest level is solved by a conjugate gradient to 1e-6.
   The cycle is a PRECONDITIONER : the conjugate gradient of solve.js still iterates until the residual of the fine mesh is under
   its tolerance. Pure : no page. */

import { structureElement } from "./hex8.js";
import { assemble, CORNER_OFFSETS } from "./voxel.js";
import { pcg, structureOperator } from "./solve.js";

const SWEEPS = 2, COARSEST = 600;      // dofs under which the level is solved

/** The operator of a level : per element its body's matrix times a fill share (1 on the fine mesh). */
function levelOperator(m, Ks, fill) {
  const { elems, elemBody, nCells, nNodes } = m, xe = new Float64Array(24), diag = new Float64Array(3 * nNodes);
  for (let e = 0; e < nCells; e++) { const K = Ks[elemBody[e]], s = fill[e]; for (let a = 0; a < 8; a++) for (let c = 0; c < 3; c++) diag[3 * elems[8 * e + a] + c] += s * K[25 * (3 * a + c)]; }
  function apply(x, y) {
    y.fill(0);
    for (let e = 0, o = 0; e < nCells; e++, o += 8) {
      const K = Ks[elemBody[e]], s = fill[e];
      for (let a = 0, i = 0; a < 8; a++, i += 3) { const d = 3 * elems[o + a]; xe[i] = x[d] * s; xe[i + 1] = x[d + 1] * s; xe[i + 2] = x[d + 2] * s; }
      for (let a = 0, row = 0; a < 8; a++) {
        let s0 = 0, s1 = 0, s2 = 0;
        for (let j = 0; j < 24; j++) s0 += K[row + j] * xe[j]; row += 24;
        for (let j = 0; j < 24; j++) s1 += K[row + j] * xe[j]; row += 24;
        for (let j = 0; j < 24; j++) s2 += K[row + j] * xe[j]; row += 24;
        const d = 3 * elems[o + a]; y[d] += s0; y[d + 1] += s1; y[d + 2] += s2;
      }
    }
  }
  return { apply, diag };
}

/** The largest eigenvalue of D⁻¹K, by twelve power iterations from a fixed start (enough for a damping factor). */
function topOf(op, inv) {
  const n = inv.length, x = new Float64Array(n), y = new Float64Array(n); let lam = 1;
  for (let i = 0; i < n; i++) x[i] = inv[i] ? 1 + ((i * 7919) % 13) / 13 : 0;
  for (let k = 0; k < 12; k++) {
    op.apply(x, y); let s = 0, d = 0;
    for (let i = 0; i < n; i++) { const v = inv[i] * y[i]; s += v * v; d += x[i] * x[i]; y[i] = v; }
    lam = Math.sqrt(s / d); const k1 = 1 / Math.sqrt(s); for (let i = 0; i < n; i++) x[i] = y[i] * k1;
  }
  return lam;
}

/** One level coarser : its grid, cells, fill share, model, and the interpolation of each fine node from its coarse nodes. */
function coarsen(fine) {
  const { grid, cells, fill } = fine, { nx, ny, nz } = grid, cx = Math.ceil(nx / 2), cy = Math.ceil(ny / 2), cz = Math.ceil(nz / 2);
  const cg = { nx: cx, ny: cy, nz: cz, h: 2 * grid.h, origin: grid.origin }, nB = fine.model.bodies.length;
  const share = new Float64Array(cx * cy * cz * nB);
  for (let g = 0; g < cells.length; g++) {
    if (cells[g] < 0) continue;
    const i = g % nx, j = Math.floor(g / nx) % ny, k = Math.floor(g / (nx * ny)), G = (i >> 1) + cx * ((j >> 1) + cy * (k >> 1));
    share[G * nB + cells[g]] += fill[g] / 8;
  }
  const ccells = new Int32Array(cx * cy * cz).fill(-1), cfillGrid = new Float64Array(cx * cy * cz);
  for (let G = 0; G < ccells.length; G++) {
    let best = -1, top = 0, sum = 0;
    for (let b = 0; b < nB; b++) { const s = share[G * nB + b]; sum += s; if (s > top) { top = s; best = b; } }
    if (best >= 0) { ccells[G] = best; cfillGrid[G] = sum; }
  }
  const model = assemble(cg, ccells, fine.model.bodies.map((b) => ({ name: b.name, material: b.material })));
  const efill = Float64Array.from(model.elemCell, (G) => cfillGrid[G]);
  /* interpolation : fine node (i, j, k) of the fine grid ← coarse nodes (i/2 or its two neighbours, per axis) */
  const fm = fine.model, fnxn = nx + 1, fnyn = ny + 1, cnxn = cx + 1, cnyn = cy + 1, idx = new Int32Array(8 * fm.nNodes).fill(-1), w = new Float64Array(8 * fm.nNodes);
  for (let g = 0; g < fm.nodeGrid.length; g++) {
    const id = fm.nodeGrid[g]; if (id < 0) continue;
    const ijk = [g % fnxn, Math.floor(g / fnxn) % fnyn, Math.floor(g / (fnxn * fnyn))], axes = ijk.map((v) => (v & 1 ? [[(v - 1) >> 1, 0.5], [(v + 1) >> 1, 0.5]] : [[v >> 1, 1]]));
    let c = 0;
    for (const [a, wa] of axes[0]) for (const [b, wb] of axes[1]) for (const [d, wd] of axes[2]) {
      const cid = model.nodeGrid[a + cnxn * (b + cnyn * d)];
      if (cid < 0) throw new Error("Multigrid : un nœud grossier manque (erreur interne).");
      idx[8 * id + c] = cid; w[8 * id + c] = wa * wb * wd; c++;
    }
  }
  return { grid: cg, cells: ccells, fill: cfillGrid, model, efill, idx, w };
}

/**
 * The multigrid V-cycle of a structural model, as a preconditioner : z ≈ K⁻¹ r on the free dofs.
 * @param fixed Uint8Array(3 nNodes) : the held dofs of the fine mesh
 * @returns { apply(r, z), levels } — or null when the mesh is too small to gain anything (the caller keeps Jacobi)
 */
export function multigrid(model, fixed, op) {
  if (!model.nodeGrid || !model.grid || 3 * model.nNodes < 6000) return null;
  const Ks = model.bodies.map((b) => structureElement(model.grid.h, b.material.E, b.material.nu).K);
  const levels = [{ model, op, fixed, grid: model.grid, cells: Int32Array.from(model.cells), fill: Float64Array.from(model.cells, (b) => (b >= 0 ? 1 : 0)) }];
  while (3 * levels[levels.length - 1].model.nNodes > COARSEST && levels.length < 10) {
    const f = levels[levels.length - 1], c = coarsen(f), cm = c.model, h = cm.grid.h;
    const cK = cm.bodies.map((b) => structureElement(h, b.material.E, b.material.nu).K), cfixed = new Uint8Array(3 * cm.nNodes);
    for (let i = 0; i < f.model.nNodes; i++) for (let k = 0; k < 8; k++) {
      const cid = c.idx[8 * i + k]; if (cid < 0) break;
      for (let d = 0; d < 3; d++) if (f.fixed[3 * i + d]) cfixed[3 * cid + d] = 1;
    }
    f.down = { idx: c.idx, w: c.w };
    levels.push({ model: cm, op: levelOperator(cm, cK, c.efill), fixed: cfixed, grid: c.grid, cells: c.cells, fill: c.fill });
    if (cm.nNodes >= 0.6 * f.model.nNodes) break;      // a mesh that no longer shrinks (a plate one cube thick) : stop here
  }
  for (const L of levels) {
    const n = 3 * L.model.nNodes, inv = Float64Array.from(L.op.diag, (d, i) => (L.fixed[i] || !(d > 0) ? 0 : 1 / d));
    const k = 1 / (1.1 * topOf(L.op, inv)); L.inv = inv.map((v) => v * k);      // weighted Jacobi : ω = 1 / (1.1 λmax(D⁻¹K)), below 2 / λmax so it never grows a mode
    L.t = new Float64Array(n); L.r = new Float64Array(n);
  }
  const restrict = (L, r, rc) => { rc.fill(0); const { idx, w } = L.down; for (let i = 0; i < L.model.nNodes; i++) for (let k = 0; k < 8; k++) { const c = idx[8 * i + k]; if (c < 0) break; const wk = w[8 * i + k]; rc[3 * c] += wk * r[3 * i]; rc[3 * c + 1] += wk * r[3 * i + 1]; rc[3 * c + 2] += wk * r[3 * i + 2]; } };
  const prolong = (L, ec, e) => { const { idx, w } = L.down; for (let i = 0; i < L.model.nNodes; i++) for (let k = 0; k < 8; k++) { const c = idx[8 * i + k]; if (c < 0) break; const wk = w[8 * i + k]; e[3 * i] += wk * ec[3 * c]; e[3 * i + 1] += wk * ec[3 * c + 1]; e[3 * i + 2] += wk * ec[3 * c + 2]; } };
  function smooth(L, b, x) {
    for (let s = 0; s < SWEEPS; s++) { L.op.apply(x, L.t); for (let i = 0; i < x.length; i++) x[i] += L.inv[i] * (b[i] - L.t[i]); }
  }
  function cycle(l, b, x) {
    const L = levels[l]; x.fill(0);
    if (l === levels.length - 1) { pcg({ apply: L.op.apply, diag: L.op.diag, b, x, fixed: L.fixed, tol: 1e-6, maxIter: 2000 }); return; }
    smooth(L, b, x);
    L.op.apply(x, L.t); for (let i = 0; i < x.length; i++) L.r[i] = L.fixed[i] ? 0 : b[i] - L.t[i];
    const C = levels[l + 1], rc = new Float64Array(3 * C.model.nNodes), ec = new Float64Array(rc.length);
    restrict(L, L.r, rc); for (let i = 0; i < rc.length; i++) if (C.fixed[i]) rc[i] = 0;
    cycle(l + 1, rc, ec);
    prolong(L, ec, x); for (let i = 0; i < x.length; i++) if (L.fixed[i]) x[i] = 0;
    smooth(L, b, x);
    for (let i = 0; i < x.length; i++) if (L.fixed[i]) x[i] = 0;
  }
  return { levels: levels.map((L) => ({ cells: L.model.nCells, dofs: 3 * L.model.nNodes, h: L.grid.h })), apply: (r, z) => cycle(0, r, z) };
}

export { structureOperator };
