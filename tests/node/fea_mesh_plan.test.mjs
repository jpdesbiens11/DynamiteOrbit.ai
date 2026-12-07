// The mesh of the simulation : finer (up to 100 000 cubes on the slider), a size h typed that wins, what it costs ; and a round part
// brought to a 90° section by two planes of symmetry at once (JP, 28 novembre 2026).
//   node --test tests/node/fea_mesh_plan.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { MESH, SLIDER, nice, cellsAt, posOf, meshSpec, typedH, dofsOf, solveSeconds, modelSize, duration, meshWords, meshIssues } from "../../web/js/analysis/fea/mesh_plan.js";
import { buildModel, solveStructure, solveThermal } from "../../web/js/analysis/fea/index.js";
import { findSymmetries, reduceModel, cutSetup, symmetriesOf } from "../../web/js/analysis/fea/symmetry.js";
import { blankCase } from "../../web/js/analysis/fea/case_store.js";
import { boxMesh, rodMesh } from "../../web/js/analysis/validation_fea.js";

const steel = { name: "Steel", E: 210000, nu: 0.3, k: 50, rho: 7850, Re: 250 }, near = (a, b, rel, what) => assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${what} : ${a} vs ${b}`);

test("the slider goes by ratios, from 500 to 100 000 cubes — six times finer than before", () => {
  assert.deepEqual([MESH.min, MESH.max, SLIDER.min, SLIDER.max], [500, 100000, 0, 1000]);
  assert.equal(cellsAt(0), 500); assert.equal(cellsAt(1000), 100000); assert.ok(MESH.max >= 6 * 16000, "the old slider stopped at 16 000");
  for (const n of [500, 3000, 6000, 16000, 50000, 100000]) assert.ok(Math.abs(cellsAt(posOf(n)) - n) <= 0.02 * n, `${n} comes back from its position`);
  for (let p = 1; p <= 1000; p++) assert.ok(cellsAt(p) >= cellsAt(p - 1), "it never goes back");
  /* the slider is drawn again at posOf(cells) : a step must come back where it was let go — rounded to 3 000, five steps came back to 3 000
     (JP, 29 novembre 2026 : « la finesse du maillage est bloquée ici ») */
  for (let p = 0; p <= 1000; p++) assert.equal(posOf(cellsAt(p)), p, `position ${p} stays`);
  assert.ok(cellsAt(500) > 6000 && cellsAt(500) < 8000, "the middle of the slider is the geometric middle"); assert.deepEqual([nice(12345), nice(987), nice(3)], [12000, 990, 3]);
});

test("a size h typed wins over the number of cubes, and builds exactly that size", () => {
  assert.equal(blankCase().h, 0, "a new case follows the slider"); assert.ok(!typedH(blankCase()));
  assert.deepEqual(meshSpec({ cells: 4000, h: 0 }), { target: 4000 }); assert.deepEqual(meshSpec({ cells: 4000, h: 2.5 }), { target: 4000, h: 2.5 }); assert.ok(typedH({ h: 2.5 }));
  const bodies = [{ name: "B", ...boxMesh(0, 0, 0, 100, 20, 10), material: steel }];
  const m = buildModel({ bodies, ...meshSpec({ cells: 500, h: 2.5 }) }); assert.equal(m.grid.h, 2.5); assert.equal(m.nCells, 40 * 8 * 4, "100 × 20 × 10 in cubes of 2,5 mm");
  const fine = buildModel({ bodies, ...meshSpec({ cells: 100000 }) }); assert.ok(fine.nCells > 70000 && fine.nCells < 140000, `the end of the slider : ${fine.nCells} cubes`);
  assert.deepEqual([dofsOf("structure", 10), dofsOf("thermal", 10)], [30, 10]);
});

test("what it costs : an order of magnitude within a factor of two of what was measured, and the guide says it", () => {
  const beam = (cells) => ({ cells, h: Math.cbrt(160000 / cells), box: [200, 40, 20] }), plate = (cells) => ({ cells, h: Math.cbrt(200000 / cells), box: [200, 200, 5] });
  for (const [mesh, s, what] of [[beam(14580), 1.78, "beam, 14 580 cubes"], [beam(54880), 7.27, "beam, 54 880"], [plate(12800), 12.8, "plate, 12 800"], [plate(43200), 33.7, "plate, 43 200"]]) {      // measured with the multigrid of v0.351.0
    const t = solveSeconds("structure", mesh); assert.ok(t > s / 2 && t < 2 * s, `${what} : ${t.toFixed(1)} s estimated, ${s} s measured`);
  }
  near(solveSeconds("thermal", beam(14580)), 0.23, 0.6, "heat is much cheaper"); near(solveSeconds("modal", { cells: 5000, h: 10, box: [1000, 100, 50] }), 6.6, 0.3, "a modal case : six modes of the example"); assert.ok(solveSeconds("structure", beam(14580), { zones: 3000 }) > 2 * solveSeconds("structure", beam(14580)), "with zones, solved twice");
  assert.deepEqual([duration(0.04), duration(0.44), duration(25.2), duration(100), duration(120)], ["0,1 s", "0,4 s", "25 s", "1 min 40 s", "2 min"]);
  const m = buildModel({ bodies: [{ name: "B", ...boxMesh(0, 0, 0, 100, 20, 10), material: steel }], h: 2.5 });
  assert.deepEqual(modelSize(m), { cells: 1280, h: 2.5, box: [100, 20, 10] }); assert.match(meshWords(m, "structure"), /^1.280 cubes de 2,5 mm · 1.845 nœuds · 5.535 ddl · ≈ 0,\d s$/);
  assert.deepEqual(meshIssues(m, { kind: "structure" }), [], "a small mesh says nothing");
  const big = { nCells: 120000, nNodes: 130000, grid: { h: 1 }, bbox: [0, 0, 0, 200, 200, 3] }, huge = { ...big, nCells: 400000 };
  assert.deepEqual(meshIssues(big, { kind: "structure" }).map((x) => [x.level, x.field]), [["tip", "mesh"]], "long : a tip, it does not block"); assert.match(meshIssues(big, { kind: "structure" })[0].text, /« Annuler » l'arrête/);
  assert.deepEqual(meshIssues(huge, { kind: "structure" }).map((x) => x.level), ["error"], "beyond 300 000 cubes the page cannot hold it : it blocks");
});

test("a round part brought to a 90° section : two planes of symmetry at once, the answer of the whole on a quarter of the cubes", () => {
  /* a round bar of axis X, Ø 20 × 100 mm, held on its −X end and pulled by 1 000 N on +X ; planes Y = 0 and Z = 0 through its axis */
  const bodies = [{ name: "Rod", ...rodMesh(0, 100, 0, 0, 10), material: steel }], cuts = [{ axis: 1, at: 0, keep: 1, bc: "sym" }, { axis: 2, at: 0, keep: 1, bc: "sym" }];
  const plain = buildModel({ bodies, h: 1 }), syms = findSymmetries(plain); assert.deepEqual(syms.map((s) => s.ok), [true, true, true], "the mesh of a round bar is its own mirror across Y and Z (and across its middle)");
  assert.equal(symmetriesOf(cuts).length, 2);
  const whole = buildModel({ bodies, h: 1, planes: cuts }), quarter = reduceModel(whole, cuts), setup = { fixed: [{ face: "-X" }], loads: [{ region: { face: "+X" }, force: [1000, 0, 0] }] };
  near(quarter.cut.copies, 4, 1e-9, "a quarter of the cubes");
  const a = solveStructure(whole, setup), b = solveStructure(quarter, cutSetup(quarter, setup, "structure"));
  near(b.maxU.value, a.maxU.value, 2e-3, "elongation"); near(b.maxVm.value, a.maxVm.value, 5e-3, "peak stress"); near(b.reaction[0], -250, 2e-3, "the quarter carries a quarter of the load");
  const axisNodes = []; for (let i = 0; i < quarter.nNodes; i++) if (Math.abs(quarter.nodes[3 * i + 1]) < 1e-6 && Math.abs(quarter.nodes[3 * i + 2]) < 1e-6) axisNodes.push(i);
  assert.ok(axisNodes.length > 50); for (const i of axisNodes) assert.ok(Math.abs(b.u[3 * i + 1]) < 1e-9 && Math.abs(b.u[3 * i + 2]) < 1e-9, "on the axis, where both planes meet, only the axial motion is left");
  /* the same in heat : a disc of axis X heated on its +X face, cooled by the air ; both planes adiabatic */
  const heat = { power: [{ region: { face: "+X" }, P: 4 }], fixedT: [{ region: { face: "-X" }, T: 20 }], convection: [{ region: "exterior", h: 10, Tamb: 20 }] };
  const ta = solveThermal(whole, heat), tb = solveThermal(quarter, cutSetup(quarter, heat, "thermal")); near(tb.maxT.value, ta.maxT.value, 2e-3, "hottest point");
});
