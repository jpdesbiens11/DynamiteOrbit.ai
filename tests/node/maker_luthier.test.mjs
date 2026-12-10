/* The example of the Bricoleur for luthiers (web/js/demo/demo_maker_wood.js) : a fret-slotting template in birch plywood — its notches at the
   frets of equal temperament, the twelfth at half the scale ; it builds and passes the DFx of woodworking without error or warning.
   node --test tests/node/maker_luthier.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { buildPart } from "../../web/js/cad/build.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { partIssues } from "../../web/js/core/guide_checks.js";
import { fretJig, fretPositions, JIG } from "../../web/js/demo/demo_maker_wood.js";
import { MAKER_SEEDS, placeMakerExample } from "../../web/js/demo/demo_maker.js";
import { MAKER_EXAMPLES } from "../../web/js/core/maker_examples.js";
import { dropExample, examplesIn } from "../../web/js/core/examples.js";
import { kernel } from "./kernel_helper.mjs";

test("equal temperament : the nut at 0, the twelfth at half the scale, every fret closer than the one before", () => {
  const P = fretPositions(648, 22);
  assert.equal(P.length, 23); assert.equal(P[0], 0); assert.equal(P[12], 324); assert.equal(P[1], 36.37); assert.equal(P[22], 466.16);
  for (let n = 2; n <= 22; n++) assert.ok(P[n] - P[n - 1] < P[n - 1] - P[n - 2], `fret ${n} : the spacing shrinks`);
  assert.equal(fretPositions(628.65, 22)[12], 314.33, "another scale length : the template follows");
});

test("the template builds, a notch per fret where the calculation puts it, and passes the DFx of woodworking", async () => {
  const s = fretJig(), K = await kernel(), b = buildPart(K, s);
  assert.equal(s.process, "woodworking"); assert.equal(s.material, "PLY-BIRCH"); assert.equal(s.grain, "x");
  const notches = s.features.filter((f) => f.op === "pocket" && f.rect); assert.equal(notches.length, JIG.frets + 1);
  fretPositions(JIG.L, JIG.frets).forEach((d, k) => assert.ok(Math.abs(notches[k].rect[0] + JIG.notch / 2 - JIG.X0 - d) < 0.006, `notch ${k}`));
  assert.deepEqual(b.log.filter((l) => l.level === "error" || l.level === "warn").map((l) => l.msg), []);
  const f = checkPart(s, b, { mesh: K.tessellate(b.bodies[0].shape) }); K.flush();
  assert.deepEqual(f.findings.filter((x) => ["error", "warning", "warn"].includes(x.severity)).map((x) => `${x.id} ${x.message}`), []);
  assert.deepEqual(partIssues(s).filter((g) => g.level !== "tip").map((g) => g.text), []);
  assert.ok(s.notes.some((n) => /324,00/.test(n)), "the drawing says the twelfth");
});

test("ready on the home page, put in a project and taken out", () => {
  const t = MAKER_EXAMPLES.find((x) => x.key === "luthier-jig"); assert.ok(t.ready && MAKER_SEEDS[t.seed]);
  const p = { parts: [] }, id = placeMakerExample(p, "luthierJig");
  assert.deepEqual(examplesIn(p).map((x) => x.id), [id]); assert.deepEqual(dropExample(p, "part", id), [`la pièce ${id}`]);
});
