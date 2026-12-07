/* A part of two bodies of different matters in the Simulation, played on a FICTIONAL case (no project of a user enters this repository) :
   a PA66 block crossed by a steel shaft, held on the block, loaded on the block. What the Rover's chassis showed on 6 December 2026
   (WP-04, v0.346.0) : a piece of the main body touched nothing held, so the worker left the WHOLE main body out and solved the shaft
   alone — the efforts set on the main body went to its nearest nodes, 10 088 MPa for 3,2 by hand. Now (analysis/fea/pieces.js) :
   bodies that touch or overlap are one piece, each with its matter ; a loose piece that carries nothing is left out cube by cube, and
   said ; a loose piece that carries an effort stops the run, said ; a place that holds no node is said by the guide before the run. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildModel, solveStructure, solveThermal } from "../../web/js/analysis/fea/index.js";
import { meshPieces } from "../../web/js/analysis/fea/solve.js";
import { settle, piecesOf, meshCaseIssues, regionReach, faceBodies, faceOn } from "../../web/js/analysis/fea/pieces.js";
import { precheckStructure, compare, nominalStress } from "../../web/js/analysis/fea/precheck.js";
import { blocking } from "../../web/js/analysis/fea/case_check.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
/* typical values (the data sheet of the grade prevails) : an unfilled PA66, a plain carbon steel */
const PA66 = { name: "PA66", E: 3000, nu: 0.39, k: 0.25, rho: 1140, Re: 80 }, STEEL = { name: "Acier", E: 205000, nu: 0.29, k: 50, rho: 7870, Re: 370 };
const join = (...ms) => { const pos = [], idx = []; for (const m of ms) { const o = pos.length / 3; pos.push(...m.pos); idx.push(...Array.from(m.idx, (i) => i + o)); } return { pos: new Float32Array(pos), idx: new Uint32Array(idx) }; };
function box(x0, y0, z0, x1, y1, z1) {
  return { pos: [x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1], idx: [0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7] };
}
/** A closed cylinder of axis Y, centred on (cx, cz), from y0 to y1. */
function shaftY(cx, cz, y0, y1, r, n = 64) {
  const pos = [], idx = [];
  for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n; pos.push(cx + r * Math.cos(a), y0, cz + r * Math.sin(a), cx + r * Math.cos(a), y1, cz + r * Math.sin(a)); }
  pos.push(cx, y0, cz, cx, y1, cz);
  for (let i = 0; i < n; i++) { const b0 = 2 * i, t0 = b0 + 1, b1 = 2 * ((i + 1) % n), t1 = b1 + 1; idx.push(b0, t1, b1, b0, t0, t1, 2 * n, b0, b1, 2 * n + 1, t1, t0); }
  return { pos, idx };
}
/** A plate 40 × 40 × t centred on the Z axis, with a through hole of radius r (an empty bore : the shaft is another part). */
function plateWithHole(size, t, r, n = 64) {
  const pos = [], idx = [], half = size / 2;
  for (let i = 0; i < n; i++) { const a = (2 * Math.PI * i) / n, c = Math.cos(a), s = Math.sin(a), k = half / Math.max(Math.abs(c), Math.abs(s)); pos.push(r * c, r * s, 0, r * c, r * s, t, k * c, k * s, 0, k * c, k * s, t); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, cb = 4 * i, ct = cb + 1, sb = cb + 2, st = cb + 3, cb2 = 4 * j, ct2 = cb2 + 1, sb2 = cb2 + 2, st2 = cb2 + 3; idx.push(ct, st, st2, ct, st2, ct2, cb, sb2, sb, cb, cb2, sb2, sb, sb2, st2, sb, st2, st, cb, ct2, cb2, cb, ct, ct2); }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
}
const body = (name, mesh, material) => ({ name, pos: Float32Array.from(mesh.pos), idx: Uint32Array.from(mesh.idx), material });
/* the block 120 × 20 × 20 drawn SOLID — no hole — and the shaft Ø8 pressed through it at mid-span, 10 mm out on each side */
const BLOCK = box(0, 0, 0, 120, 20, 20), SHAFT = shaftY(60, 10, -10, 30, 4);
const F = 200, near = (a, b, rel) => Math.abs(a - b) <= rel * Math.abs(b);
const CASE = { fixed: [{ face: "-X" }], loads: [{ region: { face: "+X" }, force: [0, 0, -F], tag: "E1" }] };
const cellsOf = (m, name, keep = () => true) => { const b = m.bodies.findIndex((x) => x.name === name); let n = 0; for (let e = 0; e < m.nCells; e++) if (m.elemBody[e] === b && keep(e)) n++; return n; };
const centreY = (m, e) => (m.nodes[3 * m.elems[8 * e] + 1] + m.nodes[3 * m.elems[8 * e + 6] + 1]) / 2;

test("a shaft pressed through a block : one piece, each body with its matter — the shaft stays steel, whole, inside the block", () => {
  for (const order of [["Bloc", "Arbre"], ["Arbre", "Bloc"]]) {
    const bodies = order.map((n) => (n === "Bloc" ? body("Bloc", BLOCK, PA66) : body("Arbre", SHAFT, STEEL))), m = buildModel({ bodies, h: 2 });
    assert.equal(meshPieces(m).count, 1, "the bodies that overlap share their nodes : one piece");
    const all = cellsOf(m, "Arbre"), inside = cellsOf(m, "Arbre", (e) => centreY(m, e) > 0 && centreY(m, e) < 20);
    assert.ok(near(all, (Math.PI * 16 * 40) / 8, 0.12), `the shaft keeps all its cubes, whichever body comes first (${order.join(", ")}) : ${all}`);
    assert.ok(near(inside, (Math.PI * 16 * 20) / 8, 0.12), `inside the block, the cubes of the shaft are steel : ${inside}`);
    assert.equal(cellsOf(m, "Bloc") + all, m.nCells);
  }
});

test("held on the block, loaded on the block : the result gives the order of magnitude of the cantilever by hand, and the tool's own check agrees", () => {
  const whole = buildModel({ bodies: [body("Bloc", BLOCK, PA66), body("Arbre", SHAFT, STEEL)], h: 2 }), s = settle(whole, [], "structure", CASE);
  assert.equal(s.dropped.length, 0, "nothing is left out"); assert.equal(s.model.nCells, whole.nCells);
  const r = solveStructure(s.model, CASE), I = (20 * 20 ** 3) / 12, delta = (F * 120 ** 3) / (3 * PA66.E * I), sigma = (F * 120 * 10) / I;
  assert.ok(r.maxU.value > 0.75 * delta && r.maxU.value < 1.15 * delta, `tip deflection ${r.maxU.value.toFixed(3)} mm, the PA66 cantilever by hand ${delta.toFixed(3)} mm — the steel shaft at mid-span stiffens it a little`);
  const est = precheckStructure(whole, CASE, PA66), c = compare("structure", est, { ...r, nominalVm: nominalStress(s.model, CASE, r.vm) });
  assert.ok(near(est.values.delta, delta, 0.02) && near(est.values.sigma, sigma, 0.12), `the hand check of the screen is the same cantilever (${est.values.delta.toFixed(3)} mm, ${est.values.sigma.toFixed(1)} MPa)`);
  assert.notEqual(c.verdict, "fail", `the screen's verdict is not « discordant » : ${c.verdict}, worst ${Math.round(c.worst * 100)} %`);
  assert.ok(r.maxVm.value < 10 * sigma, `no stress a thousand times the hand value : ${r.maxVm.value.toFixed(1)} MPa for ${sigma.toFixed(1)} by hand`);
});

test("an extreme face of the part says which body it falls on, when the part has several", () => {
  const through = buildModel({ bodies: [body("Bloc", BLOCK, PA66), body("Arbre", SHAFT, STEEL)], h: 2 });
  assert.deepEqual(faceBodies(through, "-Z"), ["Bloc"]); assert.equal(faceOn(through, "-Z"), " — sur le corps « Bloc »");
  assert.deepEqual(faceBodies(through, "-Y"), ["Arbre"], "the shaft sticks out at −Y : the face of the box is the end of the shaft"); assert.equal(faceOn(through, "+Y"), " — sur le corps « Arbre »");
  const low = buildModel({ bodies: [body("Bloc", BLOCK, PA66), body("Arbre", shaftY(60, 1, -10, 30, 4.5), STEEL)], h: 1 });
  assert.equal(faceOn(low, "-Z"), " — sur le corps « Arbre »", "a shaft lower than the block : face −Z is the shaft, as on the Rover's chassis (Z = −4,5 mm)");
  assert.equal(faceOn(buildModel({ bodies: [body("Bloc", BLOCK, PA66)], h: 4 }), "-Z"), "", "a part of one body : nothing to say");
});

/* the WP-04 regression : the main body also holds a rib the coarse mesh does not link to the rest (here a gap of 4 mm above the block) */
const RIB = box(40, 0, 24, 60, 20, 30), WITH_RIB = () => buildModel({ bodies: [body("Bloc", join(BLOCK, RIB), PA66), body("Arbre", SHAFT, STEEL)], h: 2 });

test("a loose piece of the main body that carries nothing is left out cube by cube — never the whole body — and said", () => {
  const whole = WITH_RIB(), rep = piecesOf(whole, "structure", CASE);
  assert.deepEqual(rep.pieces.map((p) => [p.bodies, p.held, p.carries]), [[["Bloc", "Arbre"], true, ["E1"]], [["Bloc"], false, []]]);
  assert.throws(() => solveStructure(whole, CASE), /Bloc.*appui/, "the solver alone refuses a loose piece : it names its body — what the worker used to leave out whole");
  const s = settle(whole, [], "structure", CASE), ref = settle(buildModel({ bodies: [body("Bloc", BLOCK, PA66), body("Arbre", SHAFT, STEEL)], h: 2 }), [], "structure", CASE);
  assert.equal(s.dropped.length, 1); assert.deepEqual(s.dropped[0].bodies, ["Bloc"]); assert.equal(s.dropped[0].cells, 10 * 10 * 3, "the 300 cubes of the rib, and only them");
  assert.ok(Math.abs(s.dropped[0].at[0] - 50) < 1e-9 && Math.abs(s.dropped[0].at[2] - 27) < 1e-9, "said where they are");
  assert.equal(cellsOf(s.model, "Bloc"), cellsOf(ref.model, "Bloc"), "the rest of the main body is kept");
  const a = solveStructure(s.model, CASE), b = solveStructure(ref.model, CASE);
  assert.ok(near(a.maxU.value, b.maxU.value, 1e-9) && near(a.maxVm.value, b.maxVm.value, 1e-9), `the same result as the part without its rib (${a.maxU.value.toFixed(4)} mm)`);
  const said = meshCaseIssues(whole, "structure", [], CASE);
  assert.equal(said.length, 1); assert.equal(said[0].level, "warn", "the guide says it before the run, without stopping it"); assert.match(said[0].text, /^300 cubes du corps « Bloc », près de \(50 ; 10 ; 27\) mm, ne touchent dans le maillage aucune pièce tenue : ils seront laissés de côté/);
  /* the same with a plane of symmetry (Y = 10) : what is left out is found on the half that is solved */
  const cuts = [{ axis: 1, at: 10, keep: 1, bc: "sym" }], half = settle(buildModel({ bodies: [body("Bloc", join(BLOCK, RIB), PA66), body("Arbre", SHAFT, STEEL)], h: 2, planes: cuts }), cuts, "structure", CASE);
  assert.equal(half.dropped.length, 1); assert.equal(half.dropped[0].cells, 150); assert.ok(half.model.cut, "the model stays reduced");
  assert.ok(near(solveStructure(half.model, CASE).maxU.value, b.maxU.value, 0.02), "and the half gives the deflection of the whole (1 % apart, as without the rib)");
});

test("a loose piece that carries an effort stops the run, with a sentence — before the run in the guide, and in the worker", () => {
  const whole = WITH_RIB(), load = { ...CASE, loads: [...CASE.loads, { region: { near: [50, 10, 30], r: 0 }, force: [0, 0, -50], tag: "E2" }] };
  assert.throws(() => settle(whole, [], "structure", load), /^Error: Calcul refusé : 300 cubes du corps « Bloc », près de \(50 ; 10 ; 27\) mm, ne touchent dans le maillage aucune pièce tenue, et E2 y est posé\. Sans ce morceau, il serait perdu ou reporté ailleurs, et le résultat serait faux\. Correctif : un appui sur ce corps, ou le relier à la pièce tenue/);
  const said = meshCaseIssues(whole, "structure", [], load), stop = blocking(said);
  assert.equal(stop.length, 1, "« à corriger » : the run waits"); assert.equal(stop[0].id, "E2", "the guide takes the designer to the effort"); assert.match(stop[0].text, /E2 y est posé/);
  /* heat : a source on a loose piece is refused the same way ; a loose piece that carries nothing is left out */
  const heat = { fixedT: [{ region: { face: "-X" }, T: 20, tag: "T1" }], power: [{ region: { face: "+X" }, P: 2, tag: "Q1" }], convection: [] }, t = settle(whole, [], "thermal", heat);
  assert.equal(t.dropped.length, 1); assert.ok(solveThermal(t.model, heat).maxT.value > 20);
  assert.throws(() => settle(whole, [], "thermal", { ...heat, power: [...heat.power, { region: { near: [50, 10, 30], r: 0 }, P: 1, tag: "Q2" }] }), /Calcul refusé : .*Q2 y est posé/);
  assert.equal(settle(whole, [], "thermal", { ...heat, convection: [{ region: "exterior", h: 10, Tamb: 25 }] }).dropped.length, 0, "with the air all round, every piece has a way out for its heat");
});

test("a support or an effort whose place holds no node is said by the guide before the run (« à corriger ») — a fit that falls in its hole", () => {
  const plate = buildModel({ bodies: [body("Plaque", plateWithHole(40, 5, 4), PA66)], h: 1 }), inHole = { near: [0, 0, 5], r: 2 }, onRim = { near: [0, 0, 5], r: 5 };
  const reach = regionReach(plate, inHole); assert.equal(reach.count, 0, "a seat of Ø4 in a bore of Ø8 : no node within its radius"); assert.ok(reach.gap > 0.5 && reach.gap < 2.5, `the nearest node is ${reach.gap.toFixed(2)} mm away`);
  assert.ok(regionReach(plate, onRim).count > 10, "the same seat as wide as the rim holds the nodes of the wall");
  assert.equal(regionReach(plate, { box: [-1.5, -1.5, 2, 1.5, 1.5, 3] }).count, 0, "a box inside the bore : none");
  assert.equal(regionReach(plate, { near: [0, 0, 2.5], r: 0 }).count, 0, "a point in the middle of the bore : more than two cubes from any node");
  const conds = [{ id: "A1", what: "l'appui", where: "Face gauche (−X)", regions: [{ face: "-X" }] }, { id: "E1", what: "l'effort", where: "Interface IF6 — Fusée", regions: [inHole] }, { id: "E2", what: "l'effort", where: "Interface IF1 — 2 vis", regions: [onRim, inHole] }];
  const said = meshCaseIssues(plate, "structure", conds, { fixed: [{ face: "-X" }], loads: [{ region: inHole, force: [0, 0, -1], tag: "E1" }] }), stop = blocking(said);
  assert.deepEqual(stop.map((x) => x.id), ["E1", "E2"], "the support stands ; the two efforts wait");
  assert.match(stop[0].text, /^E1 : Interface IF6 — Fusée ne porte aucun nœud du maillage \(le plus proche est à \d,\d+ mm\) — l'effort n'aurait rien où s'appliquer, ou serait reporté ailleurs sans le dire\. L'endroit tombe dans un vide : un trou, un jeu/);
  assert.match(stop[1].text, /^E2 : 1 des 2 endroits de Interface IF1 — 2 vis ne portent aucun nœud/);
  const thin = buildModel({ bodies: [body("Bloc", BLOCK, PA66), body("Feuille", box(0, 0, 20, 120, 20, 20.4), STEEL)], h: 2 });
  assert.match(meshCaseIssues(thin, "structure", [], CASE).map((x) => x.text).join(" "), /Le corps « Feuille » est plus mince qu'un cube : le maillage ne le voit pas/, "a body the mesh does not see is said");
});

test("wiring — the worker settles the pieces instead of leaving a whole body out, the screen says it before the run and on the result", () => {
  const w = read("web/js/analysis/fea/worker.js"), f = read("web/js/modules/fea.js"), r = read("web/js/modules/fea_result.js"), v = read("web/js/analysis/fea/voxel.js");
  assert.match(w, /const \{ model, dropped \} = settle\(buildModel\(\{ bodies, \.\.\.mesh \}\), cuts \|\| \[\], kind, load\)/); assert.doesNotMatch(w, /FLOATING|bodies\.filter\(\(b\) => b\.name !==/, "no body is left out by its name any more");
  assert.match(f, /\.\.\.meshSays\(\), \.\.\.meshIssues\(/, "the guide hears the mesh"); assert.match(f, /meshCaseIssues\(model, st\.kind, conds, loadCase\(\)\)/); assert.match(f, /label: `Face \$\{l\}\$\{faceOn\(whole, k\)\}`/);
  assert.match(f, /tag: `E\$\{k \+ 1\}`/); assert.match(f, /tag: `Q\$\{k \+ 1\}`/);
  assert.match(r, /laissés de côté : le maillage ne les relie à aucune pièce tenue, et ils ne portent ni effort ni appui/); assert.doesNotMatch(r, /corps laissé\(s\) de côté/);
  assert.match(v, /for \(const b of claimOrder\(meshes\)\) claimed \+= voxelise/); assert.match(v, /for \(const b of claimOrder\(meshes\)\) voxelise\(meshes\[b\], grid, cells, b\);/, "a refinement zone fills its fine grid by the same rule");
  assert.doesNotMatch(read("web/js/analysis/fea/pieces.js"), /\bdocument\.[a-zA-Z]|\bwindow\.[a-zA-Z]|from "\.\.\/\.\.\/(core|modules)\//, "pieces.js is pure");
});
