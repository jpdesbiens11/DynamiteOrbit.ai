/* The two first examples of the Bricoleur (web/js/demo/demo_maker.js) : fictitious parts printed in PETG lying on their side ; each builds and
   passes its DFx without error or warning ; the bike hook comes with its load case and the run of the Simulation the solver finds again — its
   safety factor, and what is not checked ; both are put in a project marked, and taken out with what hangs on them (core/examples.js).
   node --test tests/node/maker_examples.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { buildPart } from "../../web/js/cad/build.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { partIssues } from "../../web/js/core/guide_checks.js";
import { gamepadStand, bikeHook, hookCase, HOOK_RUN, HOOK_LOAD, MAKER_SEEDS, placeMakerExample } from "../../web/js/demo/demo_maker.js";
import { examplesIn, dropExample, EXAMPLES } from "../../web/js/core/examples.js";
import { holdsPlain, lastHold, pathState } from "../../web/js/core/maker_path.js";
import { partTexts, wordsLeft, wordsUnused } from "../../web/js/core/drawing_words.js";
import { hookRun } from "../../tools/maker_demo_fea.mjs";
import { kernel } from "./kernel_helper.mjs";

test("each part builds and passes its DFx on its mesh — no error, no warning, nothing to support — and the guide says nothing", async () => {
  const K = await kernel();
  for (const s of [gamepadStand(), bikeHook()]) {
    assert.equal(s.process, "fdm"); assert.equal(s.material, "PETG"); assert.equal(s.print.dir, "+Y", `${s.id} : printed lying on its side`);
    const b = buildPart(K, s); assert.deepEqual(b.log.filter((l) => l.level === "error" || l.level === "warn").map((l) => l.msg), [], s.id);
    const main = b.bodies.find((x) => x.name === b.main) || b.bodies[0], f = checkPart(s, b, { mesh: K.tessellate(main.shape) });
    assert.deepEqual(f.findings.filter((x) => x.severity === "error" || x.severity === "warning" || x.severity === "warn").map((x) => `${x.id} ${x.message}`), [], `${s.id} : no DFx error or warning`);
    assert.ok(!f.findings.some((x) => x.id === "AM-13"), `${s.id} : nothing to support, printed on its side`);
    assert.deepEqual(partIssues(s).filter((g) => g.level !== "tip").map((g) => g.text), [], `${s.id} : the guide says nothing to do`);
    assert.doesNotMatch(`${s.name} ${s.function}`, /xbox|playstation|nintendo|switch/i, "named by what it holds");
  }
  K.flush();
});

test("the bike hook : the solver of the platform finds the kept run again — it holds, with its factor — and what is not checked is said", async () => {
  const K = await kernel(), r = await hookRun(K); K.flush();
  assert.equal(r.cells, HOOK_RUN.cells, "the same mesh"); assert.ok(Math.abs(r.sigma - HOOK_RUN.result.sigma) / HOOK_RUN.result.sigma < 0.02, `σ ${r.sigma}`);
  assert.ok(Math.abs(r.delta - HOOK_RUN.result.delta) / HOOK_RUN.result.delta < 0.02, `δ ${r.delta}`); assert.ok(Math.abs(r.sf - HOOK_RUN.result.sf) / HOOK_RUN.result.sf < 0.02, `FS ${r.sf}`);
  const c = hookCase(); assert.equal(c.fsTarget, 2); assert.equal(c.loads[0].F, HOOK_LOAD); assert.deepEqual(c.fixed, ["face:-X"]); assert.equal(c.loads[0].region, "iface:IF1");
  assert.ok(bikeHook().interfaces.some((i) => i.id === "IF1"), "the load is set on an interface of the part");
  const H = holdsPlain(HOOK_RUN); assert.equal(H.state, "holds"); assert.match(H.lines[0], /18,8 fois/);
  assert.ok(H.notChecked.some((l) => /mur/.test(l)), "the fixing to the wall is said not checked"); assert.ok(bikeHook().notes.some((n) => /fixation au mur n'est pas vérifiée/.test(n)));
});

test("put in a project marked, once ; the path reads it ; taken out with its case and its run ; the English of its drawing", () => {
  const p = { parts: [{ id: "MINE", name: "Ma pièce" }], simulations: [{ id: "S1", target: "MINE", kind: "structure", result: { sf: 3 } }] };
  for (const k of Object.keys(MAKER_SEEDS)) assert.ok(EXAMPLES[k], `${k} : the screens know its name`);
  assert.equal(placeMakerExample(p, "bikeHook"), "BRC-CROCHET-01"); assert.equal(placeMakerExample(p, "bikeHook"), "BRC-CROCHET-01");
  assert.equal(p.parts.filter((x) => x.id === "BRC-CROCHET-01").length, 1, "not twice"); assert.equal(p.simulations[1].id, "S2", "numbered after those of the project");
  placeMakerExample(p, "gamepadStand");
  assert.deepEqual(examplesIn(p).map((x) => x.id).sort(), ["BRC-CROCHET-01", "BRC-SUPPORT-01"]);
  assert.equal(lastHold(p, "BRC-CROCHET-01").result.sf, HOOK_RUN.result.sf); assert.deepEqual(pathState(p, "BRC-CROCHET-01").map((s) => s.done), [true, true, true, false]);
  assert.deepEqual(wordsLeft(p.drawing.words, [...new Set(p.parts.filter((s) => s.example).flatMap((s) => partTexts(s, p)))]), []); assert.deepEqual(wordsUnused({ ...p, parts: p.parts.filter((s) => s.example) }), []);
  const went = dropExample(p, "part", "BRC-CROCHET-01");
  assert.deepEqual(went, ["la pièce BRC-CROCHET-01", "son cas de charge", "son essai gardé de la Simulation"]);
  assert.ok(!p.cases.length && p.simulations.length === 1 && p.simulations[0].target === "MINE", "the work of the person stays");
  assert.equal(p.parts.length, 2);
});
