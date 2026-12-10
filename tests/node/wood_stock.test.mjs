/* What a hardware store sells in wood (JP, 9 décembre 2026 : « des matériaux de base disponibles en quincaillerie… la quincaillerie de base ») :
   lumber by its nominal and actual size (Wood Handbook, Table 6–6), the lengths and sheets sold, the stock form « Bois d'œuvre », and the wood
   hardware of the Library — every size of which builds in the kernel (tests/node/mech_parts.test.mjs). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { lumber, lengthsSold, lumberFor, lengthFor, LUMBER_SOLD, SHEET_SIZES, DOWEL_RODS, HARDWOOD_S2S, STOCK_SOURCES, STOCK_TERMS } from "../../web/js/cad/wood_stock.js";
import { stockFacts, formsFor } from "../../web/js/cad/stock.js";
import { sheetSeries } from "../../web/js/cad/special_processes.js";
import { MECH_FAMILIES, mechId, mechPart, designation, sizesOf } from "../../web/js/cad/mech_parts.js";
import { WOOD_HARDWARE } from "../../web/js/cad/mech_parts_wood.js";
import { INTERFACE_TYPES as WOOD_INTERFACES } from "../../web/js/cad/interfaces.js";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { glossary } from "../../web/js/core/terms.js";
import { METHODS } from "../../web/js/core/methods.js";

test("wood stock : a 2 × 4 is 38 × 89 mm, a 1 × 6 is 19 × 140, a 4 × 4 is 89 × 89 — Table 6–6 read", () => {
  assert.deepEqual([lumber("2x4").t, lumber("2x4").w], [38, 89]); assert.deepEqual([lumber("2 × 6").t, lumber("2 × 6").w], [38, 140]);
  assert.deepEqual([lumber("1x6").t, lumber("1x6").w, lumber("1x6").kind], [19, 140, "board"]); assert.deepEqual([lumber("4x4").t, lumber("4x4").w], [89, 89]);
  assert.deepEqual([lumber("2x12").w, lumber("1x8").w, lumber("2x10").w], [286, 184, 235]); assert.equal(lumber("2x5x3"), null); assert.equal(lumber("2x13"), null);
  for (const n of LUMBER_SOLD) assert.ok(lumber(n), n);
  assert.deepEqual(lengthsSold("2x4").map(Math.round), [2438, 3048, 3658, 4267, 4877], "8 to 16 ft"); assert.equal(Math.round(lengthsSold("1x4")[0]), 1829, "a board from 6 ft");
  assert.equal(HARDWOOD_S2S["4/4"][1], 21, "a 4/4 hardwood surfaced two sides : 21 mm (Table 6–4)");
  assert.deepEqual([SHEET_SIZES[0].L, SHEET_SIZES[0].W], [2440, 1220]); assert.equal(Math.round(DOWEL_RODS.L), 914);
  assert.equal(STOCK_SOURCES.lumber.how, "page"); assert.equal(STOCK_SOURCES.canada.how, "usual", "CSA O141 not read : said");
});

test("wood stock : the smallest piece sold that holds a section, and the length to buy", () => {
  let p = lumberFor(38, 89); assert.deepEqual([p.name, p.exact, p.advice.length], ["2x4", true, 0]);
  p = lumberFor(80, 30); assert.deepEqual([p.name, p.exact], ["2x4", false]); assert.match(p.advice[0], /refendre ou à raboter/);
  p = lumberFor(19, 89); assert.equal(p.name, "1x4"); assert.equal(lumberFor(120, 120), null, "nothing sold holds 120 × 120");
  assert.equal(Math.round(lengthFor("2x4", 2500)), 3048, "2 500 mm takes a 10 ft"); assert.equal(lengthFor("2x4", 6000), null);
});

test("wood stock : the « Bois d'œuvre » stock form, the sheets of a panel in their own thicknesses", () => {
  assert.ok(formsFor("woodworking").includes("lumber") && formsFor("woodworking").includes("sheet"));
  let f = stockFacts({ form: "lumber", w: 89, h: 38, L: 600 }, "woodworking", "WOOD-PINE-EW");
  assert.equal(f.allowance, 0, "crosscut : the faces of the store kept"); assert.ok(f.exact); assert.match(f.label, /^2 × 4 \(38 × 89 mm réels\), tronçonné à 600 mm dans une longueur de 8 pi/);
  f = stockFacts({ form: "lumber", w: 89, h: 38, L: 5200 }, "woodworking", "WOOD-PINE-EW"); assert.ok(!f.exact); assert.ok(f.advice.some((a) => /16 pi au plus/.test(a)));
  assert.deepEqual(sheetSeries("PLY-BIRCH"), [3, 4, 6, 9, 12, 15, 18]); assert.deepEqual(sheetSeries("MDF"), [3, 6, 9, 12, 16, 19]);
  f = stockFacts({ form: "sheet", L: 400, W: 300, t: 12 }, "woodworking", "PLY-BIRCH"); assert.ok(f.exact); assert.match(f.label, /^Panneau de 12 mm/);
  f = stockFacts({ form: "sheet", L: 400, W: 300, t: 10 }, "woodworking", "PLY-BIRCH"); assert.ok(!f.exact, "10 mm is not a birch plywood sold");
});

test("wood hardware : in the Library, read or usage said, the part numbers of the wood joints", async () => {
  for (const [k, F] of Object.entries(WOOD_HARDWARE)) {
    assert.equal(MECH_FAMILIES[k], F, k); assert.equal(F.group, "wood"); assert.ok(F.idPrefix && F.build && F.desig, k);
    assert.ok(F.dims === "read" ? /Table 8–[12]/.test(F.basis) : /d'usage|Aucune norme/.test(F.basis), `${k} : says how its dimensions were read`);
  }
  assert.deepEqual([WOOD_HARDWARE.nailCommon.sizes["16d"].L, WOOD_HARDWARE.nailCommon.sizes["16d"].D], [88.9, 4.11], "Table 8–1");
  assert.equal(WOOD_HARDWARE.nailBox.sizes["8d"].D, 2.87, "Table 8–2 : a box nail is thinner than a common nail");
  assert.equal(WOOD_HARDWARE.woodScrewGauge.sizes["#8"].d, 4.17, "Table 8–9");
  const ifHw = (type, p) => WOOD_INTERFACES[type].hardware({ ...WOOD_INTERFACES[type].params, ...p }, WOOD_INTERFACES[type].optsA || {}, WOOD_INTERFACES[type].optsB || {}, 19);
  const screw = ifHw("wood_screw", { d: 4 })[0], dowel = ifHw("dowel", { d: 8, length: 40 }).find((h) => h.kind === "dowel");
  assert.equal(mechId("woodScrew", "4", screw.length), screw.id, "the screw of a wood joint is a part of the Library : the same number");
  assert.equal(mechId("dowel", "8", 40), dowel.id); assert.equal(mechId("nailCommon", "16d"), "NAIL-COMMON-16d"); assert.equal(mechId("woodScrewGauge", "#8", 31.8), "WOODSCREW-NO-8x31.8");
  assert.match(designation("buttHinge", "3in"), /Butt hinge 3 in/); assert.ok(sizesOf("woodScrewGauge").includes("#10"));
  const K = await kernel(), bb = (o) => buildPart(K, mechPart(o)).bbox;
  let b = bb({ family: "nailCommon", size: "16d" }); assert.ok(Math.abs(b[2] + 88.9) < 1e-3, "the nail down to −L"); assert.ok(Math.abs(b[3] - b[0] - 2.25 * 4.11) < 0.01, "head 2,25 D");
  b = bb({ family: "woodScrewGauge", size: "#8", length: 31.8 }); assert.ok(Math.abs(b[5]) < 1e-3 && Math.abs(b[2] + 31.8) < 1e-3, "flush at z = 0, length head included");
  b = bb({ family: "buttHinge", size: "3in" }); assert.ok(Math.abs(b[4] - b[1] - 76.2) < 1e-3, "the hinge is 3 in high along Y");
  b = bb({ family: "cornerBrace", size: "2in" }); assert.ok(Math.abs(b[5] - 50.8) < 1e-3 && Math.abs(b[3] - b[0] - 50.8) < 1e-3, "two legs of 2 in");
});

test("wood stock : its words in the glossary, its source in the register", () => {
  const g = glossary().map((t) => t.label || t.en);
  for (const [en] of STOCK_TERMS) assert.ok(g.includes(en), en);
  const m = METHODS.find((x) => x.id === "lumber-sizes"); assert.ok(m && m.how === "page" && /Table 6–6/.test(m.title) && /non lu/.test(m.check));
});
