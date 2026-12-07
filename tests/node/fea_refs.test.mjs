// Where the mechanics of the Simulation come from : each step of the solver with its sources, each source with how it was read ; what it
// does not do (fluids, CFD) said in its own line (JP, 28 novembre 2026).
//   node --test tests/node/fea_refs.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FEA_REF_TOPICS, FEA_REFS, FEA_REF_GAPS, feaRefOf, feaRefNumber } from "../../web/js/analysis/fea/fea_refs.js";
import { METHOD_HOW, METHODS } from "../../web/js/core/methods.js";

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");

test("every step of the solver has its sources, every source says how it was read — and only what was opened says « lu »", () => {
  assert.deepEqual(FEA_REF_TOPICS.map((t) => t.id), ["equations", "element", "mesh", "solver", "results", "checks", "codes", "fluid"]);
  assert.equal(new Set(FEA_REFS.map((r) => r.id)).size, FEA_REFS.length);
  for (const t of FEA_REF_TOPICS) assert.ok(FEA_REFS.some((r) => r.topic === t.id), `${t.label} has a source`);
  for (const r of FEA_REFS) {
    assert.ok(FEA_REF_TOPICS.some((t) => t.id === r.topic), r.id); assert.ok(METHOD_HOW[r.how], `${r.id} : « ${r.how} » is a word of the register`);
    assert.ok(r.says.length && r.says.every((s) => s.length > 30), r.id);
    if (r.how === "read") assert.match(r.url, /^https?:\/\//, `${r.id} was read : it says where`);
    if (r.how === "unread") assert.ok(r.says.some((s) => /non lu|refusé|désignation|aucune copie/i.test(s)), `${r.id} says it was not read`);
  }
  assert.equal(feaRefOf("shewchuk").how, "read"); assert.equal(feaRefNumber(FEA_REFS[0].id), 1); assert.equal(feaRefOf("nope"), null);
  assert.ok(METHODS.some((m) => m.id === "shewchuk-pcg" && m.how === "read"), "the solver's source is in the register too");
});

test("what the Simulation does not do is said : no fluid flow, no CFD", () => {
  const fluid = FEA_REF_TOPICS.find((t) => t.id === "fluid"); assert.match(fluid.what, /AUCUN écoulement en 3D/); assert.match(fluid.what, /réseau 1D/); assert.match(fluid.what, /CFD/);
  assert.ok(FEA_REF_GAPS.some((g) => /Aucune CFD/.test(g))); assert.ok(FEA_REF_GAPS.some((g) => /refaits dans CalculiX 2\.21/.test(g) && /aucun fichier n'a été lancé dans Ansys ni dans Nastran/.test(g)));
});

test("the references are on the screens : the foot of the Simulation's right panel, the Help", () => {
  assert.match(read("web/js/modules/help.js"), /feaRefsCard\(args\[0\] === "fea"/); assert.match(read("web/js/modules/fea.js"), /feaRefsSection\(\)/);
  assert.match(read("web/js/modules/fea_refs_ui.js"), /href: `#\/help\/fea\/\$\{r\.id\}`/);
});
