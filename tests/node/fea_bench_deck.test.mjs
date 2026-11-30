// The validation examples of the Simulation, and the decks for other codes (JP, 28 novembre 2026) : each example meets its expected
// values with its own mesh and conditions ; each deck carries the very problem Orbit solves — read back, it gives Orbit's answer.
//   node --test tests/node/fea_bench_deck.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BENCHES, BENCH_GROUPS, BENCH_CCX, BENCH_SHOWN, benchById, benchPart, benchOf, benchRows, benchDrift, studyMaterial, benchPartId } from "../../web/js/analysis/fea/bench.js";
import { buildModel, solveStructure, solveThermal } from "../../web/js/analysis/fea/index.js";
import { exposedFaces } from "../../web/js/analysis/fea/voxel.js";
import { reduceModel, cutSetup } from "../../web/js/analysis/fea/symmetry.js";
import { deckData, wrapComments, num, FACE_NUM } from "../../web/js/analysis/fea/deck.js";
import { apdlDeck } from "../../web/js/analysis/fea/deck_apdl.js";
import { ccxDeck } from "../../web/js/analysis/fea/deck_ccx.js";
import { nastranDeck, largeCard } from "../../web/js/analysis/fea/deck_nastran.js";
import { guiSheet } from "../../web/js/analysis/fea/deck_sheet.js";
import { putStudy } from "../../web/js/analysis/physics/to_fea.js";
import { CASE_KEYS } from "../../web/js/analysis/fea/case_store.js";
import { stampText, isMarked } from "../../web/js/core/brand.js";
import { boxMesh } from "../../web/js/analysis/validation_fea.js";

const DIRS = { "+X": [1, 0, 0], "-X": [-1, 0, 0], "+Y": [0, 1, 0], "-Y": [0, -1, 0], "+Z": [0, 0, 1], "-Z": [0, 0, -1] };
const face = (key) => ({ face: key.replace("face:", "") });
/** The case of an example as the screen gives it to the worker (its regions are sides of the envelope). */
function workerLoad(c) {
  const fixed = (c.fixed || []).filter((x) => !x.off).map((x) => (typeof x === "string" ? face(x) : { region: face(x.region), dofs: x.dofs }));
  if (c.kind === "thermal") return { power: c.power.map((x) => ({ region: face(x.region), P: x.P })), fixedT: c.fixedT.map((x) => ({ region: face(x.region), T: x.T })), convection: c.conv.on ? [{ region: "exterior", h: c.conv.h, Tamb: c.conv.Tamb }] : [] };
  if (c.kind === "thermo") return { fixed, loads: [], Tref: c.thermo.Tref, thermal: { uniform: c.thermo.T } };
  return { fixed, loads: c.loads.map((l) => (l.mode === "pressure" ? { region: face(l.region), pressure: l.p } : { region: face(l.region), force: DIRS[l.dir].map((v) => v * l.F) })) };
}
/** The model of an example and what Orbit finds on it, as the worker would. */
function run(b) {
  const made = benchPart(b.id), c = made.case, mat = studyMaterial(made.part), size = made.part.features[0].size, cuts = c.cuts || [];
  const whole = buildModel({ bodies: [{ name: b.short, ...boxMesh(0, 0, 0, ...size), material: mat }], h: c.h, planes: cuts }), model = reduceModel(whole, cuts), load = workerLoad(c);
  let result;
  if (c.kind === "thermal") result = solveThermal(model, cutSetup(model, load, "thermal"));
  else if (c.kind === "thermo") result = solveStructure(model, cutSetup(model, { fixed: load.fixed, loads: [], thermal: { T: load.thermal.uniform, Tref: load.Tref } }, "structure"));
  else result = solveStructure(model, cutSetup(model, load, "structure"));
  return { made, model, load, result };
}

test("an example for each physics, each says what it checks and where its expected values come from", () => {
  assert.deepEqual(BENCH_GROUPS.map((g) => g.kind), ["structure", "thermal", "thermo"]);
  for (const g of BENCH_GROUPS) assert.ok(BENCHES.filter((b) => b.kind === g.kind).length >= 2, `${g.label} has examples`);
  assert.equal(new Set(BENCHES.map((b) => b.id)).size, BENCHES.length);
  for (const b of BENCHES) {
    assert.ok(b.checks.length > 40 && b.given.length > 30, b.id); assert.ok(!!b.source !== !!b.formula, `${b.id} : a published example OR a closed form`);
    if (b.source) assert.match(b.source.url, /^https:\/\/openstax\.org\//, "the published ones are those of validation_fea.js, read on their page");
    else assert.ok(b.formula.where && b.formula.leaves, `${b.id} says where its formula comes from and what it leaves out`);
    assert.ok(b.expect.length >= 1 && b.expect.every((x) => Number.isFinite(x.value) && (x.tol > 0 || x.abs > 0)));
  }
  assert.ok(BENCHES.some((b) => (b.case.cuts || []).filter((c) => c.bc === "sym").length === 2), "one example is solved on a quarter, by two planes of symmetry");
  assert.ok(BENCHES.every((b) => b.ccx && Number.isFinite(b.ccx.value)), "each says what CalculiX printed on it"); assert.equal(BENCH_CCX.code, "CalculiX 2.21");
});

test("an example is a simplified model with its own matter, and its case is a case of the project", () => {
  const made = benchPart("S-CANTILEVER-STEEL"), p = { parts: [], cases: [] };
  assert.equal(made.id, "MS-BENCH-CANTILEVER-STEEL"); assert.equal(benchPartId(benchById("S-CANTILEVER-STEEL")), made.id);
  assert.equal(made.part.dw, "part/1"); assert.equal(made.part.study.bench, "S-CANTILEVER-STEEL"); assert.equal(benchOf(made.part).id, "S-CANTILEVER-STEEL"); assert.equal(benchOf({ study: { model: "x" } }), null);
  assert.deepEqual(studyMaterial(made.part), { id: "study", name: "Acier (valeurs de l'exemple)", E: 210000, nu: 0.3, k: 50, rho: 7850, Re: 250, alpha: 12e-6, known: true, own: true }); assert.equal(studyMaterial({ study: { model: "x" } }), null);
  for (const k of CASE_KEYS) assert.ok(k in made.case, `the case has ${k}`); assert.equal(made.case.h, 2.5, "the mesh size is typed : the same mesh elsewhere");
  putStudy(p, made); putStudy(p, made); assert.equal(p.parts.length, 1, "opened again : renewed, not doubled"); assert.equal(p.cases.length, 1);
  for (const b of BENCHES) assert.ok(benchPart(b.id).case.loads.every((l) => !l.ask) && benchPart(b.id).case.power.every((x) => !x.ask), `${b.id} : its values are the example's, nothing waits to be entered`);
});

test("each example meets its expected values with its mesh and its conditions", () => {
  for (const b of BENCHES) {
    const { result } = run(b), rows = benchRows(b, result);
    for (const r of rows) assert.ok(r.ok, `${b.id} · ${r.label} : Orbit ${r.obtained} vs ${r.expected} (gap ${r.gap === null ? "abs" : (100 * r.gap).toFixed(2) + " %"})`);
  }
  assert.ok(benchRows(benchById("S-TENSION"), null).every((r) => r.obtained === null && !r.ok), "before a run : nothing obtained");
  /* the same examples were run in CalculiX 2.21, from these very decks, at the same mesh (tools/fea_ccx_check.mjs) : Orbit must keep finding its numbers */
  for (const b of BENCHES) { const got = b.ccx.read(run(b).result); assert.ok(Math.abs(got - b.ccx.value) <= (b.ccx.tol || 2e-6) * Math.abs(b.ccx.value) + 1e-7, `${b.id} : Orbit ${got} vs CalculiX ${b.ccx.value}`); assert.ok(!b.ccx.tol || b.ccx.note, `${b.id} : a gap to CalculiX is said`); }
});

/* ---------- the decks : read back with Orbit's own element, they give Orbit's answer ---------- */
/** Reads an APDL deck as written here (N, E, MP, D, F, SFE, TREF, BFUNIF) into a mesh and a case of Orbit's solver. */
function readApdl(text, h) {
  const nodes = [], elems = [], body = [], mats = {}, fixed = [], nodalF = new Map(), fixT = [], heat = [], film = []; let mat = 1, Tref = null, T = null;
  for (const line of text.split("\n")) {
    const f = line.split(","); const c = f[0];
    if (c === "N") nodes[+f[1] - 1] = [+f[2], +f[3], +f[4]];
    else if (c === "MAT") mat = +f[1];
    else if (c === "E") { elems.push(f.slice(1).map((x) => +x - 1)); body.push(mat - 1); }
    else if (c === "MP") (mats[+f[2]] ||= {})[f[1]] = +f[3];
    else if (c === "D" && f[2] === "TEMP") fixT.push([+f[1] - 1, +f[3]]);
    else if (c === "D") fixed.push([+f[1] - 1, ["UX", "UY", "UZ"].indexOf(f[2])]);
    else if (c === "F" && f[2] === "HEAT") heat.push([+f[1] - 1, +f[3]]);
    else if (c === "F") { const i = +f[1] - 1, v = nodalF.get(i) || [0, 0, 0]; v[["FX", "FY", "FZ"].indexOf(f[2])] += +f[3]; nodalF.set(i, v); }
    else if (c === "SFE" && f[4] === "0") film.push([+f[1] - 1, +f[2], +f[5]]);
    else if (c === "TREF") Tref = +f[1]; else if (c === "BFUNIF") T = +f[2];
  }
  const model = { nNodes: nodes.length, nCells: elems.length, nodes: Float32Array.from(nodes.flat()), elems: Int32Array.from(elems.flat()), elemBody: Int16Array.from(body), grid: { h },
    bodies: Object.keys(mats).map((k) => ({ name: `M${k}`, material: { E: mats[k].EX, nu: mats[k].PRXY, k: (mats[k].KXX || 0) * 1000, alpha: mats[k].ALPX || 0 } })) };
  return { model, fixed, forces: [...nodalF], fixT, heat, film, Tref, T };
}

test("the APDL deck read back with Orbit's element gives Orbit's answer — the same discrete problem, node for node", () => {
  for (const id of ["S-CANTILEVER", "S-PLATE-QUARTER", "TM-FREE", "TM-BLOCKED"]) {
    const b = benchById(id), { model, load, result } = run(b), d = deckData(model, b.kind, load, { name: id, result }), text = apdlDeck(d), back = readApdl(text, model.grid.h);
    assert.equal(back.model.nNodes, model.nNodes); assert.equal(back.model.nCells, model.nCells);
    const setup = { fixed: [0, 1, 2].map((k) => ({ region: { nodes: back.fixed.filter((x) => x[1] === k).map((x) => x[0]) }, dofs: [0, 1, 2].map((j) => j === k) })).filter((x) => x.region.nodes.length),
      loads: back.forces.length ? [{ nodal: { nodes: back.forces.map((x) => x[0]), f: back.forces.flatMap((x) => x[1]) } }] : [], ...(b.kind === "thermo" ? { thermal: { T: back.T, Tref: back.Tref } } : {}) };
    const again = solveStructure(back.model, setup);
    assert.ok(Math.abs(again.maxU.value - result.maxU.value) <= 1e-6 * Math.max(1e-9, result.maxU.value) + 1e-9, `${id} : deflection ${again.maxU.value} vs ${result.maxU.value}`);
    assert.ok(Math.abs(again.maxVm.value - result.maxVm.value) <= 1e-5 * Math.max(1, result.maxVm.value), `${id} : stress ${again.maxVm.value} vs ${result.maxVm.value}`);
    assert.match(text, /^ET,1,SOLID185$/m); assert.match(text, /^KEYOPT,1,2,3$/m); assert.match(text, /^\/SOLU$/m);
    if (b.kind === "thermo") { assert.match(text, /^MP,ALPX,1,/m); assert.match(text, /^TREF,/m); assert.match(text, /^BFUNIF,TEMP,/m); }
  }
  const q = run(benchById("S-PLATE-QUARTER")), dq = deckData(q.model, "structure", q.load, { result: q.result });
  assert.equal(dq.copies, 4); assert.match(apdlDeck(dq), /le modele resolu est 1\/4 du produit/, "the deck says it is a quarter, and its planes are in the held dofs");
});

test("the heat deck read back gives Orbit's temperatures : fixed temperatures, nodal heat, convected faces", () => {
  for (const id of ["T-CONDUCTION", "T-CONVECTION"]) {
    const b = benchById(id), { model, load, result } = run(b), d = deckData(model, "thermal", load, { result }), text = apdlDeck(d), back = readApdl(text, model.grid.h), faces = exposedFaces(model);
    const index = new Map(); for (let f = 0; f < faces.count; f++) index.set(`${faces.elem[f]}:${FACE_NUM.apdl[faces.dir[f]]}`, f);
    const setup = { fixedT: back.fixT.map(([i, T]) => ({ region: { nodes: [i] }, T })), power: back.heat.length ? [{ nodal: { nodes: back.heat.map((x) => x[0]), q: back.heat.map((x) => x[1]) } }] : [],
      convection: back.film.length ? [{ region: { faceList: back.film.map(([e, n]) => index.get(`${e}:${n}`)) }, h: back.film[0][2] * 1e6, Tamb: b.case.conv.Tamb }] : [] };
    back.model.bodies.forEach((x) => { x.material.k = x.material.k || 0; });
    const again = solveThermal({ ...model, nodes: back.model.nodes, elems: back.model.elems, bodies: back.model.bodies }, setup);
    assert.ok(Math.abs(again.maxT.value - result.maxT.value) < 1e-6, `${id} : ${again.maxT.value} vs ${result.maxT.value}`);
    assert.match(text, /^ET,1,SOLID70$/m); assert.equal(d.films.length, b.case.conv.on ? faces.count : 0, "every exposed face is convected, none when the air is off");
    assert.ok(Math.abs(d.heat.reduce((s, x) => s + x[1], 0) - b.case.power[0].P) < 1e-9, "the heat of the source, shared on its nodes");
    assert.equal(nastranDeck(d), null, "no Nastran heat deck here : APDL and CalculiX carry it");
  }
});

test("the CalculiX and Nastran decks carry the same mesh and conditions, in their own words and columns", () => {
  const b = benchById("S-CANTILEVER-STEEL"), { model, load, result } = run(b), d = deckData(model, "structure", load, { name: "MS-BENCH-CANTILEVER-STEEL", title: b.title, result });
  const ccx = ccxDeck(d), nas = nastranDeck(d), lines = (t, re) => t.split("\n").filter((l) => re.test(l)).length;
  assert.match(ccx, /^\*ELEMENT, TYPE=C3D8I, ELSET=B1$/m); assert.match(ccx, /^\*ELASTIC\n210000, 0\.3$/m); assert.match(ccx, /^\*NODE PRINT, NSET=NFIXX, TOTALS=ONLY$/m); assert.match(ccx, /^\*NSET, NSET=NFIXZ$/m);
  assert.deepEqual(d.heldKu.map((v) => Math.round(v * 1e3) / 1e3 || 0), [0, 0, 100], "what CalculiX prints in RF, direction by direction : here the reaction itself, no load sits on the clamp");
  const fixedDofs = d.fixed.reduce((n, x) => n + x.slice(1).filter(Boolean).length, 0);
  assert.equal(lines(ccx, /^\d+, [123], [123], 0\.$/), fixedDofs, "one *BOUNDARY line per held direction");
  const cload = ccx.split("*CLOAD\n")[1].split("\n*")[0].split("\n").map((l) => l.split(", ").map(Number));
  assert.ok(Math.abs(cload.filter((x) => x[1] === 3).reduce((s, x) => s + x[2], 0) + 100) < 1e-6, "the 100 N of the example, shared on the nodes of the end face");
  assert.equal(lines(nas, /^GRID\*/), model.nNodes); assert.equal(lines(nas, /^CHEXA /), model.nCells); assert.equal(lines(nas, /^SPC1 /), d.fixed.length); assert.match(nas, /^SOL 101$/m); assert.match(nas, /^ENDDATA$/m);
  for (const l of nas.split("\n")) assert.ok(l.length <= 80, `Nastran reads 80 columns : « ${l} »`);
  assert.match(ccx, /^\*\* Lu dans le manuel de CalculiX/m, "what was read in the manual is said in the deck");
  assert.deepEqual(largeCard("GRID", [7, "", "1.5", "-2", "3"], () => "A"), ["GRID*   7                               1.5             -2              *A", "*A      3"]);
  assert.deepEqual(wrapComments(["! " + "mot ".repeat(30).trim(), "N,1,0,0,0"], "!").every((l) => l.length <= 78), true); assert.deepEqual([num(0.1 + 0.2), num(-0), num(1e-20), num(2.5e8)], ["0.3", "0", "0", "2.5e8"]);
  const sheet = guiSheet(d, { conditions: ["A1 · Encastrement — Face gauche (−X)", "E1 · Force 100 N vers −Z — Face droite (+X)"], size: [200, 20, 10], part: "MS-BENCH-CANTILEVER-STEEL" });
  assert.match(sheet, /Global element size h = 2,5 mm/); assert.match(sheet, /A1 · Encastrement/); assert.match(sheet, /tetrahedra/); assert.match(sheet, /Déplacement max .*= \*\*0,7[56]/);
  for (const [name, text] of [["a.mac", apdlDeck(d)], ["a.inp", ccx], ["a.bdf", nas], ["a.md", sheet]]) { const s = stampText(name, text); assert.ok(isMarked(s), name); assert.equal(stampText(name, s), s, `${name} : marked once`); }
  assert.ok(stampText("a.mac", "N,1\n").startsWith("! DynamiteOrbit.ai(TM)"), "a comment of the language, at the head");
});

test("one example per physics on the screen, all on JP's beam, which every platform can redo ; Onshape gets the part in FeatureScript and a sheet of its own", async () => {
  const { BENCH_MAIN } = await import("../../web/js/analysis/fea/bench.js"), { onshapeSheet, ONSHAPE_HELP } = await import("../../web/js/analysis/fea/deck_onshape.js");
  const { toFeatureScript } = await import("../../web/js/cad/featurescript.js"), { expandSpec } = await import("../../web/js/cad/shop.js");
  const b = benchById(BENCH_MAIN); assert.equal(b.id, "S-CANTILEVER"); assert.deepEqual([b.features[0].size, b.material.E, b.case.loads[0].F, b.expect[0].value], [[1000, 100, 100], 69000, 1000, 0.58], "JP's beam : aluminium 6061-T6, 100 × 100 × 1000 mm, 1000 N, 0,58 mm expected"); assert.equal(b.kind, "structure", "Onshape does no thermal analysis"); assert.ok(!(b.case.cuts || []).length, "no symmetry : Onshape has none");
  const { model, load, result } = run(b), d = deckData(model, "structure", load, { name: "MS-BENCH-CANTILEVER", title: b.title, result });
  const sheet = onshapeSheet(d, { conditions: ["A1 · Encastrement — Face gauche (−X)"], size: [1000, 100, 100], part: "MS-BENCH-CANTILEVER" });
  assert.match(sheet, /Create Feature Studio/); assert.match(sheet, /Assembly/); assert.match(sheet, /Fastened mate/); assert.match(sheet, /aucun réglage de taille de maille/); assert.match(sheet, /Déplacement max = \*\*0,5806/); assert.ok(sheet.includes(ONSHAPE_HELP));
  const heat = run(benchById("T-CONVECTION")), dh = deckData(heat.model, "thermal", heat.load, {}); assert.match(onshapeSheet(dh, {}), /Ce cas ne se refait pas dans Onshape/, "a thermal case is said impossible there, with the words of its help");
  const q = run(benchById("S-PLATE-QUARTER")), dq = deckData(q.model, "structure", q.load, { result: q.result }); assert.match(onshapeSheet(dq, {}), /Pas de symmetry[\s\S]*produit entier[\s\S]*multiplier par 4/);
  const fs = toFeatureScript(expandSpec(benchPart(BENCH_MAIN).part)); assert.match(fs.code, /^FeatureScript \d+;/m); assert.equal(fs.skipped.length, 0, "the beam converts whole");
  const ui = readFileSync(new URL("../../web/js/modules/fea_deck.js", import.meta.url), "utf8"); assert.match(ui, /key: "onshape-fs"/); assert.match(ui, /key: "onshape", group: "onshape"/);
  const fea = readFileSync(new URL("../../web/js/modules/fea.js", import.meta.url), "utf8"); assert.match(fea, /benchButtons\(openBench\)/); assert.ok(!/benchPicker/.test(fea), "no picker of ten");
  /* JP, 29 novembre 2026 : « des exemples FEA simples de thermique aussi et stress thermique… des cas simples de l'industrie plus parlants… je ne
     t'ai pas demandé de rester sur la poutre » : the beam for the stress only */
  assert.deepEqual(Object.keys(BENCH_SHOWN), BENCH_GROUPS.map((g) => g.kind), "one per physics, in the order of the groups"); assert.equal(BENCH_MAIN, BENCH_SHOWN.structure);
  assert.deepEqual(Object.values(BENCH_SHOWN), ["S-CANTILEVER", "T-HEATSINK", "TM-BUSBAR"], "the cantilever, the fin of a heat sink, a copper busbar between two terminals");
  for (const [kind, id] of Object.entries(BENCH_SHOWN)) { const x = benchById(id), cells = x.features[0].size.reduce((a, v) => a * v / x.case.h, 1); assert.equal(x.kind, kind); assert.ok(!(x.case.cuts || []).length, `${id} : no symmetry`); assert.ok(x.case.h > 0 && cells <= 10000, `${id} : a typed mesh, small enough for a deck (${cells} cubes)`); }
  const { props } = await import("../../web/js/analysis/physics/props.js");
  for (const id of Object.values(BENCH_SHOWN)) { const x = benchById(id), part = benchPart(id).part, lib = props(part.material); assert.equal(lib.E * 1000, x.material.E, `${id} : the grade of the library its part names is its own (${part.material})`); assert.equal(lib.k, x.material.k); assert.ok(Math.abs(lib.cte * 1e-6 - x.material.alpha) < 1e-12); }      // the copper busbar was shown « Steel 1018 »
  const fin = run(benchById("T-HEATSINK")).result, bus = run(benchById("TM-BUSBAR")).result;
  assert.ok(Math.abs(fin.minT.value - 74.72) < 0.1, "the tip of the fin, 74,72 °C by the formula"); assert.ok(Math.abs(Math.abs(bus.reactions[0][0]) - 17901) < 20, "17,9 kN on each terminal");
  const ui2 = readFileSync(new URL("../../web/js/modules/fea_bench.js", import.meta.url), "utf8"); assert.match(ui2, /BENCH_GROUPS\.map\(/, "a button per physics, its colour and its picture"); assert.match(ui2, /bench-reload/);
});

test("a case that is no longer the example's is said, before the gap — JP's capture : the beam of 1000 N under a case of 100 N and an automatic mesh", () => {
  for (const b of BENCHES) { const made = benchPart(b.id); assert.deepEqual(benchDrift(b, made.part, made.case), [], `${b.id} : loaded, it is the example`); }
  const b = benchById("S-CANTILEVER"), made = benchPart(b.id), stale = { ...made.case, h: 0, loads: [{ region: "face:+X", mode: "force", F: 100, dir: "-Z", p: 0.002 }] }, d = benchDrift(b, made.part, stale);
  assert.deepEqual(d.map((x) => [x.level, x.key]), [["case", "loads"], ["mesh", "h"]]); assert.match(d[0].text, /100 N au lieu de 1000 N/); assert.match(d[1].text, /automatique au lieu de h = 10 mm/);
  assert.deepEqual(benchDrift(b, made.part, { ...made.case, h: 5 }).map((x) => x.level), ["mesh"], "only the mesh : the expected value holds");
  assert.deepEqual(benchDrift(b, made.part, { ...made.case, loads: [...made.case.loads, { region: "face:+X", mode: "force", F: 5, dir: "-Y", off: true }] }), [], "a copy at Off counts for nothing");
  assert.equal(benchDrift(b, { ...made.part, features: [{ ...made.part.features[0], size: [200, 20, 10] }] }, made.case)[0].key, "shape");
  assert.equal(benchDrift(b, { ...made.part, study: { bench: b.id, material: { ...b.material, E: 200000 } } }, made.case)[0].key, "matter");
  assert.equal(benchDrift(b, made.part, { ...made.case, kind: "thermal" })[0].key, "kind");
  const f = benchById("T-HEATSINK"), fm = benchPart(f.id);
  assert.match(benchDrift(f, fm.part, { ...fm.case, conv: { on: true, h: 40, Tamb: 25 } })[0].text, /h = 40 W\/m²·K, T∞ = 25 °C au lieu de h = 25/);
  assert.match(benchDrift(f, fm.part, { ...fm.case, fixedT: [{ region: "face:-X", T: 60 }] })[0].text, /60 °C au lieu de 80 °C/);
  const t = benchById("TM-BUSBAR"), tm = benchPart(t.id); assert.match(benchDrift(t, tm.part, { ...tm.case, thermo: { uniform: true, T: 120, Tref: 25 } })[0].text, /120 °C montée à 25 °C au lieu de 85 °C/);
  assert.equal(benchDrift(t, tm.part, { ...tm.case, loads: [{ region: "face:+X", mode: "force", F: 10, dir: "-Z" }] })[0].key, "loads", "an effort added to a thermal stress case is seen");
});

test("a case changed where the formula can follow : the expected value is the formula with its values — JP's busbar at 60 °C (« je ne vois pas d'erreur »)", async () => {
  const { supportForces } = await import("../../web/js/analysis/fea/summary.js");
  const t = benchById("TM-BUSBAR"), tm = benchPart(t.id), hot = { ...tm.case, thermo: { uniform: true, T: 60, Tref: 25 } }, d = benchDrift(t, tm.part, hot);
  const rows = benchRows(t, { maxVm: { value: 69.6 }, reactions: [[10442, 0, 0]], maxU: { value: 0.024249 } }, hot, d);
  assert.ok(rows.every((r) => r.adjusted && r.comparable && r.ok), "what JP's screen showed : 69,6 MPa, 10 442 N, 0,0242 mm — right for 35 K");
  assert.ok(Math.abs(rows[0].expected - 117000 * 17e-6 * 35) < 1e-9);
  const off = benchRows(t, { maxVm: { value: 69.6 } }, { ...hot, fixed: hot.fixed.slice(1) }, benchDrift(t, tm.part, { ...hot, fixed: hot.fixed.slice(1) }));
  assert.ok(off.every((r) => !r.comparable && !r.adjusted && r.gap === null), "a support taken away : the formula does not follow, not comparable");
  const c = benchById("S-CANTILEVER"), cm = benchPart(c.id), half = { ...cm.case, loads: [{ ...cm.case.loads[0], F: 500 }] }, cr = benchRows(c, { maxU: { value: 0.29 }, reaction: [0, 0, 500] }, half, benchDrift(c, cm.part, half));
  assert.ok(cr.every((r) => r.adjusted && r.ok), "the cantilever under 500 N : F L³ / 3 E I"); assert.ok(Math.abs(cr[0].expected - 0.5797 / 2) < 1e-3);
  const f = benchById("T-HEATSINK"), fm = benchPart(f.id), warm = { ...fm.case, fixedT: [{ region: "face:-X", T: 60 }] }, fr = benchRows(f, null, warm, benchDrift(f, fm.part, warm));
  assert.ok(fr.every((r) => r.adjusted)); assert.ok(Math.abs(fr[0].expected - (25 + 35 * (74.72298506601577 - 25) / 55)) < 1e-6, "the tip follows the base, linearly");
  /* the forces at the supports : what each terminal takes */
  const bus = run(t).result, F = supportForces(bus.reactions, ["A1", "A2", "A3", "A4"]);
  assert.deepEqual(F.map((x) => x.id), ["A1", "A2", "A3", "A4"]); assert.ok(Math.abs(F[0].mag - 17901) < 2 && F[0].axis === "X" && Math.abs(F[1].mag - 17901) < 2);
  assert.deepEqual(supportForces([[1, 0, 0], [2, 0, 0], [0, 3, 0]], ["A1", "A1", undefined]).map((x) => [x.id, x.F[0]]), [["A1", 3]], "a support of several regions summed, a plane of symmetry left out");
  const ui = readFileSync(new URL("../../web/js/modules/fea_result.js", import.meta.url), "utf8"); assert.match(ui, /data-kpi": "reaction"/); assert.match(ui, /data-reactions/);
});
