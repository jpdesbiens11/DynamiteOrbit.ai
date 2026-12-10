/* The organizer of a large kitchen drawer (JP, 10 décembre 2026) : built in the kernel, screwed by the solver, its dividers in the grooves with
   nothing in common, no DFx warning ; no glue (it comes apart) ; its cut and shopping lists ; on the home page and taken out as one example. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solve, hardware } from "../../web/js/core/assembly_logic.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { material } from "../../web/js/cad/materials.js";
import { drawerParts, drawerAsm, DRAWER } from "../../web/js/demo/demo_wood_drawer.js";
import { MAKER_SEEDS, placeMakerExample } from "../../web/js/demo/demo_maker.js";
import { MAKER_EXAMPLES } from "../../web/js/core/maker_examples.js";
import { dropExampleKey } from "../../web/js/core/examples.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { partTexts } from "../../web/js/core/drawing_words.js";

test("the drawer organizer : screwed, three dividers in their grooves, nothing in common, no DFx warning, no glue", async () => {
  const K = await kernel(), parts = drawerParts(), asm = drawerAsm(), built = {};
  for (const p of parts) {
    built[p.id] = buildPart(K, p); assert.deepEqual(built[p.id].log.filter((l) => l.level === "error"), [], p.id);
    assert.deepEqual(checkPart(p, built[p.id]).findings.filter((f) => f.severity !== "info").map((f) => `${f.id} ${f.message}`), [], `${p.id} : no warning`);
  }
  const wall = built["BRC-TIROIR-BOUT"], { gw, gd, H, t } = DRAWER;
  const cut = 476 * t * H - wall.volume - 15 * gw * gd * H; assert.ok(cut > 0 && cut < 1000, `fifteen grooves cut through the height of the wall, and the pilot holes (${Math.round(cut)} mm³)`);
  const sol = solve(asm, built); assert.deepEqual(sol.problems, []);
  const sh = Object.fromEntries(asm.instances.map((i) => [i.id, K.transform(built[i.part].bodies[0].shape, sol.placements[i.id])])), ids = Object.keys(sh);
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) assert.ok(K.props(K.common(sh[ids[a]], sh[ids[b]])).volume < 0.05, `${ids[a]} / ${ids[b]} : nothing in common`);
  const all = ids.map((i) => K.props(sh[i]).bbox), box = [0, 1, 2].map((k) => Math.max(...all.map((b) => b[k + 3])) - Math.min(...all.map((b) => b[k])));
  assert.deepEqual(box.map(Math.round), [500, 450, 86], "500 × 450 × 86 mm outside");
  const xs = ["sep1", "sep2", "sep3"].map((i) => K.props(sh[i]).bbox), wallY = K.props(sh.avant).bbox[4];
  for (const b of xs) assert.ok(b[1] < wallY && b[1] > wallY - gd, "each divider enters the groove of the front wall");
  const lanes = [xs[0][0] - t, xs[1][0] - xs[0][3], xs[2][0] - xs[1][3], 500 - t - xs[2][3]].map(Math.round);
  assert.ok(lanes.every((w) => w >= 100), `four lanes of 100 mm or more for large utensils : ${lanes}`);
  const hw = hardware(asm, built);
  assert.deepEqual(hw.map((h) => [h.id, h.qty]).sort(), [["WOODSCREW-4x35", 12], ["WOODSCREW-4x45", 8]], "twelve screws under the bottom, eight in the corners");
  assert.ok(!hw.some((h) => h.id === "ADH-PVA"), "no glue : it comes apart");
  const counts = {}; for (const i of asm.instances) counts[i.part] = (counts[i.part] || 0) + 1;
  const L = woodLists({ parts: parts.map((spec) => ({ spec, qty: counts[spec.id] })), hw, bboxes: Object.fromEntries(parts.map((p) => [p.id, built[p.id].bbox])), materialOf: material });
  assert.deepEqual(L.cut.rows.map((r) => r.qty), [1, 2, 2, 3]);
  const sheets = L.shop.lines.filter((l) => l.kind === "sheet").map((l) => l.what).join(" | "); assert.match(sheets, /12 mm/); assert.match(sheets, /6 mm/);
  K.flush();
});

test("the drawer organizer on the home page of the Bricoleur : put in a project, its English, taken out as one", () => {
  const x = MAKER_EXAMPLES.find((e) => e.key === "drawer-organizer"); assert.ok(x.ready && x.nature === "wood" && MAKER_SEEDS[x.seed]);
  const p = { parts: [], assemblies: [] }; placeMakerExample(p, "drawerOrganizer"); placeMakerExample(p, "drawerOrganizer");
  assert.equal(p.parts.length, 4, "four parts, nothing twice"); assert.equal(p.assemblies.length, 1);
  for (const q of p.parts) for (const t of partTexts(q, p)) assert.ok(p.drawing.words[t], `${q.id} : « ${t} » has its English`);
  assert.equal(MAKER_SEEDS.drawerOrganizer.open(), "#/buy/asm:BRC-TIROIR");
  assert.equal(dropExampleKey(p, "drawerOrganizer").length, 5); assert.deepEqual(p.parts, []);
});
