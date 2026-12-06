/* A harness read through the levels of its assembly (found on the Rover, lot WP-01, itération 3 « Harnais », 6 décembre 2026) : HRN-16 opens the
   sub-assemblies — a housing mated on the board of « plateau~carte » is plugged in ; the guide of an assembly knows the « Raccordement » interfaces
   born at the construction (CN_<repère> of the twin of a board, of a module) ; an instance routed in the frame of the assembly (a harness) is not
   asked to be mated. FICTITIOUS : the example of the harness of the platform, split in two sub-assemblies.
   node --test tests/node/harness_levels.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { exampleHarnessSet } from "../../web/js/core/harness_example.js";
import { pluggedState, matingChecks } from "../../web/js/core/harness_mating.js";
import { assemblyIssues, builtInterfaceIds, projectIssues } from "../../web/js/core/guide_checks.js";
import { LIBRARY } from "../../web/js/pcba/library.js";

const byId = (parts) => new Map(parts.map((p) => [p.id, p]));

test("the example of the harness of the platform : its assembly says nothing — CN_J1 of the twin is born at the construction, the harness is routed", () => {
  const X = exampleHarnessSet(), twin = X.parts.find((p) => p.family === "pcb");
  assert.ok(!(twin.interfaces || []).some((i) => i.id === "CN_J1"), "the twin does not write it : it is built");
  assert.ok(builtInterfaceIds(twin).has("CN_J1"));
  assert.deepEqual(assemblyIssues(X.assembly, byId(X.parts)).map((g) => g.text), []);
  const project = { parts: X.parts, boards: [X.board], assemblies: [X.assembly] };
  assert.deepEqual(projectIssues(project).filter((g) => g.screen === "assembly" && g.level !== "tip").map((g) => g.text), []);
});

test("a module whose connectors the hook has not yet written : its CN_ is known all the same", () => {
  const X = exampleHarnessSet(), sensor = { ...X.parts.find((p) => p.id === "EX-HRN-SNS"), interfaces: [] };
  assert.ok(builtInterfaceIds(sensor).has("CN_J1"));
  assert.ok(!builtInterfaceIds({ ...sensor, connectors: [{ ref: "J1", series: "nope", poles: 3 }] }).has("CN_J1"), "a series the library does not have : no interface");
});

test("a harness between two sub-assemblies : its housings mated on the board of « plateau~brd » and the sensor of « roulant~sns » are plugged in", () => {
  const X = exampleHarnessSet(), A = X.assembly, inst = (id) => A.instances.find((i) => i.id === id);
  const plateau = { dw: "assembly/1", id: "EX-PLATEAU", name: "Plateau", instances: [{ ...inst("brd") }], mates: [] };
  const roulant = { dw: "assembly/1", id: "EX-ROULANT", name: "Roulant", instances: [{ ...inst("sns") }, { ...inst("mot") }], mates: [] };
  const top = { ...A, instances: [{ id: "plateau", asm: plateau.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "roulant", asm: roulant.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } },
    inst("h1"), inst("h2"), inst("h3"), inst("hr")],
    mates: [["h1", "plateau~brd"], ["h2", "roulant~sns"], ["h3", "roulant~mot"]].map(([a, b], k) => ({ id: `M${k + 1}`, a: { inst: a, iface: "IF1" }, b: { inst: b, iface: "CN_J1" }, linked: true, by: "key" })) };
  const project = { parts: X.parts, boards: [X.board], assemblies: [top, plateau, roulant] }, H = X.parts.find((p) => p.id === X.harness);
  assert.deepEqual(pluggedState(H.harness, project, LIBRARY).map((s) => s.state), ["mated", "mated", "mated"], "plugged in, through the levels");
  assert.deepEqual(matingChecks(H.harness, project, LIBRARY).filter((g) => g.rule === "HRN-16").map((g) => g.text), []);
  const find = (id) => project.assemblies.find((a) => a.id === id) || null;
  assert.deepEqual(assemblyIssues(top, byId(X.parts), find).map((g) => g.text), [], "no broken mate, no harness to mate");
  const without = { ...project, assemblies: [{ ...top, instances: top.instances.filter((i) => i.id !== "roulant") }, plateau, roulant] };
  assert.deepEqual(pluggedState(H.harness, without, LIBRARY).map((s) => s.state), ["mated", "free", "free"], "the sub-assembly taken out : its housings plug into nothing");
  const broken = { ...top, mates: [...top.mates.slice(0, 2), { ...top.mates[2], b: { inst: "roulant~mot", iface: "CN_J7" } }] };
  assert.ok(assemblyIssues(broken, byId(X.parts), find).some((g) => /CN_J7/.test(g.text)), "an interface no construction gives : still broken");
});
