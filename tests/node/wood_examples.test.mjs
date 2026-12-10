/* The two examples of the wood (step 7, JP by menu : « Étape 7 : les exemples ») : the utensil box — five laser-cut panels, finger joints, built
   in the kernel, mated by the solver, nothing in common, no DFx warning — and the phone stand made fifty times ; their cut and shopping lists ;
   put in a project and taken out as one example. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solve, hardware } from "../../web/js/core/assembly_logic.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { material } from "../../web/js/cad/materials.js";
import { utensilBoxParts, utensilBoxAsm, phoneStand, PHONE, WORDS_WOOD } from "../../web/js/demo/demo_wood_examples.js";
import { MAKER_SEEDS, placeMakerExample } from "../../web/js/demo/demo_maker.js";
import { MAKER_EXAMPLES } from "../../web/js/core/maker_examples.js";
import { examplesIn, dropExampleKey } from "../../web/js/core/examples.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { partTexts } from "../../web/js/core/drawing_words.js";

const warns = (spec, b) => checkPart(spec, b).findings.filter((f) => f.severity !== "info").map((f) => `${f.id} ${f.message}`);

test("the utensil box : five panels, four finger joints and a seat, nothing in common, no DFx warning", async () => {
  const K = await kernel(), parts = utensilBoxParts(), asm = utensilBoxAsm(), built = {};
  for (const p of parts) { built[p.id] = buildPart(K, p); assert.deepEqual(built[p.id].log.filter((l) => l.level === "error"), [], p.id); assert.deepEqual(warns(p, built[p.id]), [], `${p.id} : no warning`); }
  const sol = solve(asm, built); assert.deepEqual(sol.problems, []);
  const sh = Object.fromEntries(asm.instances.map((i) => [i.id, K.transform(built[i.part].bodies[0].shape, sol.placements[i.id])])), ids = Object.keys(sh);
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) assert.ok(K.props(K.common(sh[ids[a]], sh[ids[b]])).volume < 0.05, `${ids[a]} / ${ids[b]} : nothing in common`);
  const all = ids.map((i) => K.props(sh[i]).bbox), box = [0, 1, 2].map((k) => Math.max(...all.map((b) => b[k + 3])) - Math.min(...all.map((b) => b[k])));
  assert.deepEqual(box.map(Math.round), [240, 160, 60], "240 × 160 × 60 mm outside");
  const glue = hardware(asm, built).find((h) => h.id === "ADH-PVA"); assert.ok(glue && glue.qty > 0, "the finger joints ask for glue");
  const L = woodLists({ parts: parts.map((spec) => ({ spec, qty: 1 })), hw: hardware(asm, built), bboxes: Object.fromEntries(parts.map((p) => [p.id, built[p.id].bbox])), materialOf: material });
  assert.equal(L.cut.rows.length, 5); assert.ok(L.cut.rows.every((r) => r.laser && r.kerf === 0.2 && /Birch plywood 6 mm/.test(r.stock)));
  const sheet = L.shop.lines.filter((l) => l.kind === "sheet"); assert.equal(sheet.length, 1); assert.match(sheet[0].what, /6 mm/);
  assert.ok(L.shop.lines.some((l) => l.key === "ADH-PVA" && /bouteille de 118 mL/.test(l.what))); K.flush();
});

test("the phone stand : a 2 × 4 block, no DFx warning ; fifty of them in three 8 ft lengths", async () => {
  const K = await kernel(), P = phoneStand(), b = buildPart(K, P);
  assert.deepEqual(warns(P, b), []); assert.ok(Math.abs(b.volume - (100 * 89 * 38 - 12 * 89 * 14)) < 1, "the slot is sawn across the whole block");
  const L = woodLists({ parts: [{ spec: P, qty: P.intent.quantity }], hw: [], bboxes: { [P.id]: b.bbox }, materialOf: material });
  assert.equal(L.cut.rows[0].qty, PHONE.n); assert.match(L.cut.rows[0].stock, /^2 × 4 \(38 × 89 mm\)$/);
  const lumber = L.shop.lines.filter((l) => l.kind === "lumber"); assert.deepEqual(lumber.map((l) => [l.qty, /8 pi/.test(l.what)]), [[3, true]], "23 blocks per 8 ft : three lengths");
  assert.equal(L.shop.lumber[0].boards.reduce((m, x) => m + x.cuts.length, 0), 50); K.flush();
});

test("the two examples on the home page of the Bricoleur : put in a project, their English, taken out as one", () => {
  for (const k of ["utensil-box", "phone-stand"]) { const x = MAKER_EXAMPLES.find((e) => e.key === k); assert.ok(x.ready && MAKER_SEEDS[x.seed] && x.nature === "wood", k); }
  const p = { parts: [], assemblies: [] }; placeMakerExample(p, "utensilBox"); placeMakerExample(p, "phoneStand"); placeMakerExample(p, "utensilBox");
  assert.equal(p.parts.length, 6, "five panels and the stand, nothing twice"); assert.equal(p.assemblies.length, 1);
  assert.ok(p.parts.every((x) => x.example) && p.assemblies[0].example === "utensilBox");
  for (const x of p.parts) for (const t of partTexts(x, p)) assert.ok(p.drawing.words[t], `${x.id} : « ${t} » has its English`);
  assert.equal(MAKER_SEEDS.utensilBox.open(), "#/buy/asm:BRC-BOITE"); assert.equal(MAKER_SEEDS.phoneStand.open("BRC-SUPPORT-TEL"), "#/buy/part:BRC-SUPPORT-TEL");
  const went = dropExampleKey(p, "utensilBox"); assert.equal(went.length, 6, "its assembly and its five panels"); assert.deepEqual(p.parts.map((x) => x.id), ["BRC-SUPPORT-TEL"]);
  assert.equal(examplesIn(p).length, 1); assert.ok(Object.keys(WORDS_WOOD).length > 10);
});
