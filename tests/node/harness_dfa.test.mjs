/* DFA-01 and a routed harness (found by the 🔀 MIX session on the Rover, itération 3 « Harnais », 6 décembre 2026 : the DFA tab of an assembly
   said « L'instance « hrn_… » est flottante » for every occurrence of a harness) : an instance routed in the frame of its assembly is neither the
   ground nor floating — as the solver already has it (core/assembly_logic.js solve) — at every level (« plateau~hr ») ; a harness none of whose ends
   is plugged is said by its own rule, HRN-16. FICTITIOUS : the example of the harness of the platform (EX-HRN-ASM).
   node --test tests/node/harness_dfa.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { exampleHarnessSet } from "../../web/js/core/harness_example.js";
import { checkAssembly } from "../../web/js/analysis/dfa_rules.js";
import { flatAsm } from "../../web/js/core/asm_levels.js";
import { matingChecks } from "../../web/js/core/harness_mating.js";
import { LIBRARY } from "../../web/js/pcba/library.js";

const dfa01 = (asm) => checkAssembly(asm, {}).findings.filter((f) => f.id === "DFA-01");

test("the example of the harness : DFA-01 says nothing of its routed occurrence", () => {
  const X = exampleHarnessSet(), hr = X.assembly.instances.find((i) => i.routed);
  assert.equal(hr.id, "hr");
  assert.deepEqual(dfa01(X.assembly).map((f) => f.message), [], "every part is tied to a fixed one, the harness is routed");
});

test("in a sub-assembly (« plateau~hr ») : neither floating nor the ground, and the first instance is not taken as the base when it is the harness", () => {
  const X = exampleHarnessSet(), A = X.assembly, inst = (id) => ({ ...A.instances.find((i) => i.id === id) });
  const plateau = { dw: "assembly/1", id: "EX-PLATEAU", name: "Plateau", instances: [inst("hr"), inst("brd"), inst("h1")], mates: [{ id: "M1", a: { inst: "h1", iface: "IF1" }, b: { inst: "brd", iface: "CN_J1" }, linked: true }] };
  const top = { ...A, instances: [{ id: "plateau", asm: plateau.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, inst("sns"), inst("mot"), inst("h2"), inst("h3")], mates: A.mates.slice(1) };
  const find = (id) => [plateau].find((a) => a.id === id) || null, opened = flatAsm(top, find);
  assert.ok(opened.instances.some((i) => i.id === "plateau~hr" && i.routed), "the occurrence of the harness, opened, is still routed");
  assert.deepEqual(dfa01(opened).map((f) => f.message), []);
  /* nothing fixed : the base is the first instance that is not routed */
  const loose = { id: "L", instances: [{ ...inst("hr") }, { ...inst("brd"), fixed: false }, inst("h1")], mates: [{ id: "M1", a: { inst: "h1", iface: "IF1" }, b: { inst: "brd", iface: "CN_J1" } }] };
  const f = dfa01(loose);
  assert.equal(f.length, 1); assert.match(f[0].message, /Aucune instance fixe.*« brd »/, "the board is taken as the base, not the harness");
});

test("a routed harness none of whose ends is plugged : DFA-01 names its housings, never the harness ; HRN-16 says each end", () => {
  const X = exampleHarnessSet(), asm = { ...X.assembly, instances: X.assembly.instances.filter((i) => /^h/.test(i.id)), mates: [] }, project = { parts: X.parts, boards: [X.board], assemblies: [asm] };
  assert.deepEqual(asm.instances.map((i) => i.id), ["h1", "h2", "h3", "hr"], "the housings and the harness, nothing to plug them into");
  const f = dfa01(asm);
  assert.match(f[0].message, /Aucune instance fixe.*« h1 »/, "a housing is taken as the base, never the harness");
  assert.deepEqual(f.slice(1).map((x) => x.feature), ["h2", "h3"], "the other housings float : they are parts");
  assert.ok(!f.some((x) => x.feature === "hr" || /« hr »/.test(x.message)));
  const H = X.parts.find((p) => p.id === X.harness), h16 = matingChecks(H.harness, project, LIBRARY).filter((g) => g.rule === "HRN-16");
  assert.equal(h16.length, 3, "one per end, by the rule of the harness");
});
