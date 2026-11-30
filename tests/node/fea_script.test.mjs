// The Orbit script of a simulation, and the surrogate (JP, 28 novembre 2026) : the case as a text that reads back the same ; a line
// changed changes the case, a parameter changed makes a surrogate — the part does not move — whose parameters come back to the part as a
// new variant, with their trace.
//   node --test tests/node/fea_script.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { scriptOf, readScript, planScript, ownParams } from "../../web/js/analysis/fea/script.js";
import { makeSurrogate, surrogateDiff, applySurrogate, surrogateOf, surrogateId, variantName } from "../../web/js/analysis/fea/surrogate.js";
import { benchPart, studyMaterial } from "../../web/js/analysis/fea/bench.js";
import { putStudy } from "../../web/js/analysis/physics/to_fea.js";
import { blankCase } from "../../web/js/analysis/fea/case_store.js";
import { stampText, isMarked } from "../../web/js/core/brand.js";

const part = () => ({ dw: "part/1", id: "DW-007", name: "Support", material: "AL6061-T6", family: "prismatic", features: [{ op: "box", id: "b", size: ["L", 40, "t"] }, { op: "hole", id: "h", suppressed: true }],
  params: { L: { value: 200, min: 100, max: 300, label: "Longueur" }, t: 10, half: { expr: "L/2" } }, interfaces: [] });
const mat = { id: "AL6061-T6", name: "Aluminium 6061-T6", E: 69000, nu: 0.33, k: 167, rho: 2700, alpha: 23.6e-6, Re: 276 };
const caseNow = () => ({ ...blankCase(), kind: "structure", h: 2.5, power: [{ region: "face:-Z", P: 5, ask: ["P"] }], fixed: ["face:-X", { region: "face:-Y", dofs: [false, true, false] }], loads: [{ region: "face:+X", mode: "force", F: 100, dir: "-Z", p: 0.1, ask: ["F"] }, { region: "place:P1", mode: "pressure", F: 100, dir: "free", vec: [0.6, 0, -0.8], p: 0.004, off: true }],
  cuts: [{ axis: 1, at: 20, keep: 1, bc: "sym" }], zones: [{ id: "Z1", shape: "cyl" }], sensors: [{ id: "TC1" }], places: { "place:P1": { label: "Face 3", items: [] } }, placeSeq: 1 });
const ctx = (st = caseNow(), p = part()) => ({ id: p.id, name: p.name, part: p, st, material: mat, regionOk: (k) => /^face:/.test(k) || k === "place:P1" });

test("the script says the case line by line, and reads back to the same case — nothing changes", () => {
  const o = ctx(), text = scriptOf(o);
  for (const line of ["PART DW-007", "KIND structure", "PARAM L = 200", "PARAM t = 10", "MATERIAL AL6061-T6", "MESH h=2.5", "SYMMETRY Y at=20 keep=+", "FIX face:-X", "FIX face:-Y dofs=Y", "FORCE face:+X F=100 dir=-Z", "OFF PRESSURE place:P1 p=0.004"]) assert.ok(text.split("\n").some((l) => l.startsWith(line)), `« ${line} »`);
  assert.ok(!/PARAM half/.test(text), "a calculated parameter is not written"); assert.deepEqual(ownParams(o.part).map(([k]) => k), ["L", "t"]);
  const read = readScript(text), plan = planScript(read, o);
  assert.deepEqual(read.errors, []); assert.deepEqual(plan.errors, []); assert.deepEqual(plan.changes, [], "the script of the case changes nothing"); assert.equal(plan.surrogate, false);
  assert.deepEqual(plan.case.power, o.st.power, "a heat source a structural case does not write stays as it is");
  assert.deepEqual(plan.case.zones, o.st.zones, "the zones stay"); assert.deepEqual(plan.case.sensors, o.st.sensors, "the instruments stay"); assert.deepEqual(plan.case.places, o.st.places);
  assert.ok(isMarked(stampText("a.orbit", text)) || isMarked(stampText("a.txt", text)), "a script leaves with the note of the platform");
});

test("a line changed changes the case ; the example values become the designer's", () => {
  const o = ctx(), text = scriptOf(o).replace("FORCE face:+X F=100 dir=-Z", "FORCE face:+X F=150 dir=(1,0,-1)").replace("MESH h=2.5", "MESH h=2").replace("OFF PRESSURE", "PRESSURE");
  const plan = planScript(readScript(text), o);
  assert.deepEqual(plan.errors, []); assert.deepEqual(plan.changes, ["Maillage : h 2,5 mm → h 2 mm", "Efforts"]); assert.equal(plan.surrogate, false);
  assert.deepEqual(plan.case.loads[0], { region: "face:+X", mode: "force", F: 150, dir: "free", vec: [1, 0, -1], p: 0.1 }, "no « to enter » mark : the value is typed");
  assert.equal(plan.case.loads[1].off, undefined, "OFF taken away : the pressure counts"); assert.equal(plan.case.h, 2);
  const cells = planScript(readScript(scriptOf(o).replace("MESH h=2.5", "MESH cells=20000")), o); assert.deepEqual([cells.case.h, cells.case.cells], [0, 20000]);
});

test("a wrong line is said with its number, and nothing is applied", () => {
  const o = ctx(), r = readScript("PART DW-007\nKIND fluid\nFORCE face:+X F=abc dir=-Z\nFIX side:-X\nFORCE face:+X F=5 dir=up\nGRAVITY 9.81\nMESH h=-1\nCUT X at=5\nCUT X at=8\n");
  assert.deepEqual(r.errors.map((e) => e.line), [2, 3, 4, 5, 6, 7, 0]); assert.match(r.errors[0].text, /structure, thermal ou thermo/); assert.match(r.errors[4].text, /« GRAVITY » n'est pas un mot du script/);
  const gone = planScript(readScript(scriptOf(o).replace("FIX face:-X", "FIX place:P9")), o); assert.match(gone.errors[0].text, /place:P9 : cet endroit n'existe pas/);
  const other = planScript(readScript(scriptOf(o).replace("PART DW-007", "PART DW-999")), o); assert.match(other.errors[0].text, /celui d'une autre pièce/);
  const asm = planScript(readScript("PART ASM-1\nKIND structure\nPARAM L = 3\nFIX face:-X\n"), { ...ctx(), id: "ASM-1", part: null }); assert.ok(asm.errors.some((e) => /Un assemblage n'a pas de surrogate/.test(e.text)));
});

test("a parameter or the matter changed makes a surrogate : the part does not move", () => {
  const o = ctx(), plan = planScript(readScript(scriptOf(o).replace("PARAM L = 200", "PARAM L = 240")), o);
  assert.deepEqual(plan.changes, ["Paramètre L : 200 → 240"]); assert.equal(plan.surrogate, true); assert.deepEqual(plan.params, { L: 240 });
  const own = planScript(readScript(scriptOf(o).replace("MATERIAL AL6061-T6", "MATERIAL E=70000 nu=0.3 k=150")), o); assert.equal(own.surrogate, true); assert.deepEqual(own.material, { E: 70000, nu: 0.3, k: 150, alpha: 0, rho: 0, Re: null });
  assert.match(planScript(readScript(scriptOf(o).replace("PARAM L = 200", "PARAM W = 5")), o).errors[0].text, /PARAM W : la pièce n'a pas ce paramètre/);
  const src = part(), made = makeSurrogate(src, { params: plan.params, script: "…", when: "2026-11-28T20:00:00Z", case: plan.case });
  assert.equal(made.id, "SG-DW-007"); assert.equal(surrogateId("DW-007"), made.id); assert.deepEqual(made.part.params.L, { value: 240, min: 100, max: 300, label: "Longueur" }); assert.equal(made.part.params.t, 10);
  assert.deepEqual(made.part.features, src.features, "the same operations, the one put aside still aside"); assert.deepEqual(surrogateOf(made.part), { of: "DW-007", since: "2026-11-28T20:00:00Z", script: "…" });
  assert.equal(made.part.variants, undefined); assert.equal(src.params.L.value, 200, "the source is not touched");
  const withOwn = makeSurrogate(src, { material: own.material }); assert.equal(studyMaterial(withOwn.part).E, 70000, "its own matter, read by the Simulation as an example's is");
});

test("stable : the parameters of the surrogate come back to the part as a new variant, traced", () => {
  const p = { parts: [part()], cases: [] }, made = makeSurrogate(p.parts[0], { params: { L: 240 }, case: caseNow() }); putStudy(p, made);
  const diff = surrogateDiff(p, made.id); assert.deepEqual(diff.params, [{ name: "L", label: "Longueur", from: 200, to: 240 }]); assert.equal(diff.material, null);
  assert.match(variantName(diff, "2026-11-28T21:00:00Z"), /^FEA · L 240 · 2026-11-28$/);
  const res = applySurrogate(p, made.id, { name: "FEA · L 240", when: "2026-11-28T21:00:00Z", caseName: "Surrogate", result: { kind: "structure", maxU: 0.8, maxVm: 61.2 } });
  assert.equal(res.ok, true); const src = p.parts.find((x) => x.id === "DW-007");
  assert.deepEqual(src.variants.map((v) => [v.name, v.params.L]), [["Origine", 200], ["FEA · L 240", 240]], "the part as it was, under « Origine » ; the new variant"); assert.equal(src.variantOn, "FEA · L 240");
  assert.equal(src.params.L.value, 240); assert.equal(src.params.t, 10); assert.deepEqual(src.variants[1].off, ["h"], "what was aside stays aside");
  assert.deepEqual(src.feaTrace, [{ when: "2026-11-28T21:00:00Z", variant: "FEA · L 240", surrogate: "SG-DW-007", case: "Surrogate", params: { L: [200, 240] }, result: { kind: "structure", maxU: 0.8, maxVm: 61.2 } }]);
  assert.match(src.notes[src.notes.length - 1], /Variante « FEA · L 240 » \(2026-11-28\) : L 200 → 240, venus du surrogate SG-DW-007 .* déplacement max 0,8 mm, von Mises max 61,2 MPa/);
  assert.equal(applySurrogate(p, made.id, { name: "x" }).ok, false, "nothing differs any more : nothing to bring back");
  const q = { parts: [part()] }, m2 = makeSurrogate(q.parts[0], { params: { L: 150 } }); putStudy(q, m2); q.parts[0].variants = [{ name: "Court", off: [], params: { L: 100 } }];
  assert.match(applySurrogate(q, m2.id, { name: "Court" }).why, /déjà une variante « Court »/); assert.match(applySurrogate(q, m2.id, { name: " " }).why, /Donnez un nom/);
  const r = { parts: [part()] }, m3 = makeSurrogate(r.parts[0], { material: { id: "SS-304" } }); putStudy(r, m3); assert.match(applySurrogate(r, m3.id, { name: "x" }).why, /la matière n'est pas une valeur d'une variante/);
});

test("an example of validation, scripted : the script reads back to its case", () => {
  const made = benchPart("S-PLATE-QUARTER"), st = made.case, o = { id: made.id, name: made.part.name, part: made.part, st, material: studyMaterial(made.part), regionOk: () => true };
  const text = scriptOf(o); assert.match(text, /^MATERIAL E=210000 nu=0\.3 k=50 alpha=0\.000012 rho=7850 Re=250/m); assert.match(text, /^SYMMETRY X at=50 keep=\+$/m); assert.match(text, /^SYMMETRY Y at=50 keep=\+$/m);
  const plan = planScript(readScript(text), o); assert.deepEqual(plan.errors, []); assert.deepEqual(plan.changes, []);
});
