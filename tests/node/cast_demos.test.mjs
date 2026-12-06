/* The demonstrations of moulding and casting, one project per process (JP, 5 décembre 2026 : « un projet pour chaque type, la pièce seulement et
   les analyses clés FEA / analytique pour commencer sa validation » ; « l'important est que le feature respecte le DFM »).
     node --test tests/node/cast_demos.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CAST_DEMOS } from "../../web/js/demo/demo_cast.js";
import { buildPart } from "../../web/js/cad/build.js";
import { checkPart, RULEBOOK } from "../../web/js/analysis/dfx_rules.js";
import { moldPlan, moldGuide } from "../../web/js/core/mold_plan.js";
import { fabPlayable } from "../../web/js/core/fab_path.js";
import { sceneOf, solidBox } from "../../web/js/core/fab_scene.js";
import { processPlan, stateSpec } from "../../web/js/cad/process_plan.js";
import { partTexts, wordsLeft, wordsUnused } from "../../web/js/core/drawing_words.js";
import { model } from "../../web/js/analysis/physics/index.js";
import { processSkillOf, skillMeta } from "../../web/js/skills/catalog.js";
import { kernel } from "./kernel_helper.mjs";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("one project per process, each the part alone — no assembly, no board, no software", () => {
  const seen = new Set();
  for (const d of CAST_DEMOS) { const p = d.make(); assert.ok(!seen.has(d.process), d.process); seen.add(d.process);
    assert.ok(p.parts.length >= 1 && p.parts.every((s) => s.process === d.process), `${p.id} : its parts are of its process`);
    assert.deepEqual([p.assemblies.length, (p.boards || []).length, (p.software || []).length], [0, 0, 0], `${p.id} : the part only`);
    assert.ok(p.parts.some((s) => d.open === `#/parts/${s.id}`), `${p.id} : the home opens one of its parts`); }
  assert.match(read("web/js/modules/home.js"), /CAST_DEMOS\.map/);
});

test("each part builds, passes its DFx rules on its mesh — no error, no warning — and its mould says gate, parting line, sides", async () => {
  const K = await kernel();
  for (const d of CAST_DEMOS) for (const s of d.make().parts) {
    const b = buildPart(K, s); assert.deepEqual(b.log.filter((l) => l.level === "error" || l.level === "warn").map((l) => l.msg), [], s.id);
    const main = b.bodies.find((x) => x.name === b.main) || b.bodies[0], f = checkPart(s, b, { mesh: K.tessellate(main.shape) });
    assert.deepEqual(f.findings.filter((x) => x.severity === "error" || x.severity === "warn").map((x) => `${x.id} ${x.message}`), [], `${s.id} : no DFx error or warning`);
    assert.deepEqual(f.skipped, [], `${s.id} : every rule ran`);
    const mp = moldPlan(s, b); assert.ok(mp && mp.gate && !mp.gate.auto, `${s.id} : the gate is chosen, not proposed`);
    assert.deepEqual(moldGuide(mp).filter((g) => g.level === "error" || g.level === "check").map((g) => g.text), [], `${s.id} : nothing to correct or to check in its mould`);
    assert.equal(fabPlayable(s).ok, true, `${s.id} : its routing is played in the shop`);
  }
  K.flush();
});

test("the notes cite the rules they follow — of the skill of their process when it is written, of the checks of the tool — and the drawing has the English of every text", async () => {
  for (const d of CAST_DEMOS) { const p = d.make(), book = RULEBOOK.find((b) => b.process === d.process), sk = processSkillOf(d.process), ready = sk && skillMeta(sk.id);
    const skillIds = ready ? new Set((await import(`../../web/js/skills/data/${sk.id}.js`)).default.sections.flatMap((x) => x.rules.map((r) => r.id))) : new Set();
    const ids = new Set([...book.rules.map((r) => r.id), ...skillIds]);
    for (const s of p.parts) { const cited = s.notes.join(" ").match(/\b[A-Z]{2,4}-\d{2}\b/g) || [];
      assert.ok(cited.length >= 3, `${s.id} : its notes cite the rules they follow`); for (const id of cited) assert.ok(ids.has(id), `${s.id} : ${id} is a rule of ${d.process}`);
      if (ready) assert.ok(cited.filter((id) => skillIds.has(id)).length >= 3, `${s.id} : its notes cite the skill « ${sk.id} »`); }
    assert.deepEqual(wordsLeft(p.drawing.words, [...new Set(p.parts.flatMap((s) => partTexts(s, p)))]), [], p.id); assert.deepEqual(wordsUnused(p), [], p.id); }
});

test("the analyses that start the validation : load cases on places the part has, calculations kept with their verdict", () => {
  for (const d of CAST_DEMOS) { const p = d.make(), ids = new Set(p.parts.map((s) => s.id));
    assert.ok((p.cases || []).length >= 1 && (p.physics || []).length >= 1, `${p.id} : a case of the Simulation and a calculation`);
    for (const c of p.cases) { assert.ok(ids.has(c.id), c.id); const s = p.parts.find((x) => x.id === c.id), ifs = new Set((s.interfaces || []).map((i) => i.id));
      for (const k of [c, ...(c.others || [])]) { assert.ok(k.name && /\S/.test(k.name), `${c.id} : each case has its name`);
        for (const r of [...k.fixed, ...k.loads.map((l) => l.region), ...k.fixedT.map((t) => t.region), ...k.power.map((q) => q.region)]) {
          assert.match(r, /^(face:[+-][XYZ]|iface:[\w.-]+)$/, r); if (r.startsWith("iface:")) assert.ok(ifs.has(r.slice(6)), `${c.id} : ${r} is an interface of the part`); } } }
    for (const x of p.physics) { assert.ok(ids.has(x.part) && model(x.model), x.id); assert.equal(x.verdict, "ok", `${x.id} : ${x.name}`); assert.ok(x.inputs.mat, `${x.id} : a medium, not a typed value`); assert.ok(/statique équivalente|calculé/.test(x.why) || x.why.length > 80, x.id); }
  }
});

test("in the shop, the mould is THEIR mould : it parts where the plan says, the runner reaches their gate, the overflows face the ingate — and nothing of it enters the part", async () => {
  const K = await kernel(), inter = (a, b) => [0, 1, 2].reduce((v, k) => v * Math.max(0, Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k])), 1);
  for (const d of CAST_DEMOS) for (const s of d.make().parts) {
    const b = buildPart(K, s), plan = processPlan(s, b), i = plan.phases.findIndex((p) => p.key === "stock"), st = stateSpec(s, plan, i), bb = st ? buildPart(K, st).bbox : b.bbox;
    const sc = sceneOf(plan.phases[i], s.process, bb, moldPlan(s, b)), byId = (id) => sc.solids.find((x) => x.id === id);
    assert.equal(sc.kind, "mould", s.id); assert.ok(byId("half-fixed") && byId("half-moving"), `${s.id} : two halves`);
    for (const x of sc.solids.filter((q) => !q.around)) assert.ok(inter(solidBox(x), sc.place.box) < 1e-3, `${s.id} : ${x.id} stays out of the part`);
    if (s.process === "die_casting") { const ing = byId("ingate"), ov = sc.solids.filter((x) => /^overflow/.test(x.id)); assert.ok(ing && ov.length >= 1, `${s.id} : an ingate and its overflows`); }
  }
  K.flush();
});
