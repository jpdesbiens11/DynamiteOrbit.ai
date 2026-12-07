// The natural frequencies of the Simulation (v0.351.0 ; JP, 7 décembre 2026 : « ajouter la capacité de faire du modal / fréquence nat ») and
// the multigrid preconditioner that makes them affordable : the consistent mass, LOBPCG, the effective masses, the hand estimate, the
// decks in the three languages, the script, and a static solve that the multigrid changes in speed only.
//   node --test tests/node/fea_modal.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildModel, solveStructure } from "../../web/js/analysis/fea/index.js";
import { solveModal, massOperator, jacobiEigen } from "../../web/js/analysis/fea/modal.js";
import { multigrid } from "../../web/js/analysis/fea/mg.js";
import { structureElement } from "../../web/js/analysis/fea/hex8.js";
import { precheckModal, compare } from "../../web/js/analysis/fea/precheck.js";
import { deckData } from "../../web/js/analysis/fea/deck.js";
import { ccxDeck } from "../../web/js/analysis/fea/deck_ccx.js";
import { apdlDeck } from "../../web/js/analysis/fea/deck_apdl.js";
import { nastranDeck } from "../../web/js/analysis/fea/deck_nastran.js";
import { guiSheet } from "../../web/js/analysis/fea/deck_sheet.js";
import { onshapeSheet } from "../../web/js/analysis/fea/deck_onshape.js";
import { readScript, planScript, scriptOf } from "../../web/js/analysis/fea/script.js";
import { caseIssues } from "../../web/js/analysis/fea/case_check.js";
import { blankCase } from "../../web/js/analysis/fea/case_store.js";
import { sensorKindsFor } from "../../web/js/analysis/fea/sensors.js";
import { boxMesh } from "../../web/js/analysis/validation_fea.js";

const AL = { name: "Al", E: 69000, nu: 0.33, k: 167, rho: 2700, Re: 276 };
const beam = (h = 10, size = [400, 40, 20]) => buildModel({ bodies: [{ name: "B", ...boxMesh(0, 0, 0, ...size), material: AL }], h });
const eb = (I, A, L, lam = 1.8751) => (lam * lam / (2 * Math.PI)) * Math.sqrt(69000 * I / (2700e-12 * A * L ** 4));

test("the consistent mass : the whole mass of the part, the same in X, Y and Z", () => {
  const m = beam(10), M = structureElement(10, 1, 0.3).M, op = massOperator(m, M, [2700e-12]);
  assert.ok(Math.abs(op.total - 2700e-12 * 400 * 40 * 20) < 1e-12, "ρ V, in t");
  let s = 0; for (let k = 0; k < 64; k++) s += M[k]; assert.ok(Math.abs(s - 1000) < 1e-9, "the cube : its volume");
  const one = new Float64Array(3 * m.nNodes), y = new Float64Array(one.length); for (let i = 2; i < one.length; i += 3) one[i] = 1; op.apply(one, y);
  let z = 0, x = 0; for (let i = 0; i < y.length; i += 3) { x += y[i]; z += y[i + 2]; } assert.ok(Math.abs(z - op.total) < 1e-12 && Math.abs(x) < 1e-15, "a rigid move along Z carries the whole mass along Z, nothing along X");
});

test("the small eigenproblem : Jacobi rotations give the eigenpairs of a symmetric matrix", () => {
  const A = Float64Array.from([4, 1, 0, 1, 3, 1, 0, 1, 2]), { values, vectors } = jacobiEigen(A, 3);
  assert.ok(values[0] <= values[1] && values[1] <= values[2], "sorted");
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { let s = 0; for (let k = 0; k < 3; k++) s += A[3 * i + k] * vectors[3 * k + j]; assert.ok(Math.abs(s - values[j] * vectors[3 * i + j]) < 1e-12); }
});

test("a cantilever : its first bending frequencies against Euler-Bernoulli, its effective masses against the beam's", () => {
  const m = beam(5), r = solveModal(m, { fixed: [{ face: "-X" }], modes: 4 });
  assert.ok(r.converged, `converged in ${r.iterations} iterations`);
  const fz = eb(40 * 20 ** 3 / 12, 800, 400), fy = eb(20 * 40 ** 3 / 12, 800, 400);
  assert.ok(Math.abs(r.modes[0].f - fz) / fz < 0.01, `first, bending through the thickness : ${r.modes[0].f} vs ${fz}`);
  assert.ok(Math.abs(r.modes[1].f - fy) / fy < 0.01, `second, through the width : ${r.modes[1].f} vs ${fy}`);
  assert.ok(Math.abs(r.modes[0].part[2] - 0.6131) < 0.01 && r.modes[0].part[0] < 1e-6 && r.modes[0].part[1] < 1e-6, "61 % of the mass moves along Z in the first mode, nothing else");
  assert.ok(r.modes[1].part[1] > 0.6, "the second moves along Y"); assert.ok(Math.abs(r.mass - 0.864) < 1e-9, "the mass of the model, kg");
  assert.equal(r.shapes.length, 4); assert.ok(Math.abs(Math.max(...r.shapes[0].map(Math.abs)) - 1) < 1e-6, "a shape has its largest displacement at 1");
  for (let i = 1; i < r.modes.length; i++) assert.ok(r.modes[i].f >= r.modes[i - 1].f, "the lowest first");
});

test("what is refused, and said : no support, no density", () => {
  assert.throws(() => solveModal(beam(20), { fixed: [] }), /Aucun appui[\s\S]*corps rigide à 0 Hz/);
  const m = buildModel({ bodies: [{ name: "B", ...boxMesh(0, 0, 0, 200, 40, 20), material: { ...AL, rho: 0 } }], h: 20 });
  assert.throws(() => solveModal(m, { fixed: [{ face: "-X" }] }), /sans masse volumique/);
});

test("the multigrid : the same static answer in a few tens of iterations", () => {
  const m = beam(5), load = { fixed: [{ face: "-X" }], loads: [{ region: { face: "+X" }, force: [0, 0, -100] }] };
  const a = solveStructure(m, { ...load, mg: false }), b = solveStructure(m, load);
  assert.ok(Math.abs(a.maxU.value - b.maxU.value) / a.maxU.value < 1e-5, `${a.maxU.value} vs ${b.maxU.value}`);
  assert.ok(b.iterations < 40 && a.iterations > 5 * b.iterations, `Jacobi ${a.iterations}, multigrid ${b.iterations}`);
  assert.equal(multigrid(beam(40), new Uint8Array(3 * beam(40).nNodes), null), null, "a small mesh keeps the diagonal : nothing to gain");
  const g = multigrid(m, new Uint8Array(3 * m.nNodes), { apply() {}, diag: new Float64Array(3 * m.nNodes) });
  assert.ok(g.levels.length >= 2 && g.levels[1].h === 2 * g.levels[0].h, "each level twice the side of the one below");
});

test("the hand estimate, and the comparison with the first mode", () => {
  const m = beam(10), load = { fixed: [{ face: "-X" }], modes: 6 }, est = precheckModal(m, load, AL);
  assert.equal(est.kind, "cantilever"); assert.ok(Math.abs(est.values.f1 - eb(40 * 20 ** 3 / 12, 800, 400)) < 1e-9);
  assert.match(est.steps.join(" "), /Euler-Bernoulli encastrée-libre[\s\S]*Blevins/);
  const both = precheckModal(m, { fixed: [{ face: "-X" }, { face: "+X" }] }, AL); assert.equal(both.kind, "clamped"); assert.ok(both.values.f1 > 6 * est.values.f1, "clamped at both ends : λ 4,730");
  assert.equal(precheckModal(m, { fixed: [{ face: "-X" }] }, { ...AL, rho: 0 }).kind, "none");
  const c = compare("modal", est, { modes: [{ f: est.values.f1 * 1.03 }] }); assert.equal(c.verdict, "ok"); assert.equal(c.rows[0].unit, "Hz");
});

test("the decks : the supports and the eigenproblem in each language ; the sheets say frequencies", () => {
  const m = beam(20), load = { fixed: [{ face: "-X" }], modes: 4 }, r = solveModal(m, { ...load }), d = deckData(m, "modal", load, { name: "M", result: r });
  assert.equal(d.modes, 4); assert.equal(d.forces.length, 0, "no load");
  const c = ccxDeck(d); assert.match(c, /\*FREQUENCY\n4\n/); assert.match(c, /\*DENSITY\n2\.7e-9/); assert.doesNotMatch(c, /\*CLOAD|\*STATIC/); assert.match(c, /mode 1 : f = /);
  const a = apdlDeck(d); assert.match(a, /ANTYPE,MODAL/); assert.match(a, /MODOPT,LANB,4/); assert.match(a, /MP,DENS,1,2\.7e-9/); assert.doesNotMatch(a, /ANTYPE,STATIC|^F,/m);
  const n = nastranDeck(d); assert.match(n, /^SOL 103$/m); assert.match(n, /METHOD = 1/); assert.match(n, /^EIGRL   1 {23}4/m, "SID 1, V1 and V2 blank, ND 4 : the fields of eight"); assert.doesNotMatch(n, /^FORCE/m);
  assert.match(guiSheet(d, {}), /Frequency \(SolidWorks\)[\s\S]*Mode 1 : \*\*/); assert.match(onshapeSheet(d, {}), /analyse \*\*Modal\*\*/); assert.doesNotMatch(onshapeSheet(d, {}), /ne se refait pas dans Onshape/, "Onshape does modal");
});

test("the case, the guide, the script and the instruments know the modal", () => {
  assert.equal(blankCase().modes, 6);
  const st = { ...blankCase(), kind: "modal", fixed: ["face:-X"], modes: 0 };
  assert.ok(caseIssues(st).some((x) => x.level === "error" && /nombre de modes/.test(x.text))); assert.ok(!caseIssues({ ...st, modes: 6 }).some((x) => x.level === "error"), "supports are enough : no load asked");
  assert.ok(caseIssues({ ...st, modes: 6, fixed: [] }).some((x) => x.level === "error" && /tenu nulle part/.test(x.text)));
  assert.deepEqual(sensorKindsFor("modal"), [], "a mode shape has no scale : no instrument");
  const o = { id: "P", part: null, st: { ...st, modes: 6 }, material: { id: "AL6061-T6" } }, text = scriptOf(o); assert.match(text, /^KIND modal$/m); assert.match(text, /^MODES 6/m);
  const plan = planScript(readScript(text.replace("MODES 6", "MODES 10")), o); assert.equal(plan.case.modes, 10); assert.ok(plan.changes.some((t) => /Modes cherchés : 6 → 10/.test(t)));
  assert.ok(readScript("MODES 40").errors.length === 1);
});

test("the screen : a physics, its panel, its files under 500 lines", () => {
  const f = readFileSync(new URL("../../web/js/modules/fea.js", import.meta.url), "utf8");
  assert.match(f, /\["modal", "Modal — fréquences propres"\]/); assert.match(f, /modalPanel\(body/); assert.match(f, /precheckModal\(whole/);
  for (const file of ["web/js/modules/fea.js", "web/js/modules/fea_modal.js", "web/js/analysis/fea/modal.js", "web/js/analysis/fea/mg.js", "web/js/analysis/fea/worker.js"]) assert.ok(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").split("\n").length < 500, file);
});
