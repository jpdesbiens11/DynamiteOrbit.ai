/* Hardwood as it is bought (core/wood_hardwood.js, in core/wood_lists.js) : the quarter that gives a finished thickness (Table 6–4), the
   board feet on the rough size, the glued panel wider than a board, the layers thicker than a quarter, the waste of usage, the glue, a price per
   board foot ; softwood lumber unchanged. A fictive bench. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { material } from "../../web/js/cad/materials.js";
import { QUARTERS, quarterFor, hardwoodPiece, hardwoodLines, isHardwood, HW_USAGE, HARDWOOD_TERMS } from "../../web/js/core/wood_hardwood.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { shopCsv } from "../../web/js/core/wood_lists_doc.js";

const box = (id, mat, size, grain, qty = 1) => ({ spec: { id, name: id, material: mat, process: "woodworking", grain, features: [{ op: "box", size }] }, qty });
const seat = box("SEAT", "WOOD-OAK-NR", [1200, 350, 32], "x"), leg = box("LEG", "WOOD-MAPLE-S", [70, 70, 430], "z", 4), rail = box("RAIL", "WOOD-PINE-EW", [38, 89, 900], "z", 2);

test("hardwood : the quarter that gives a finished thickness, Table 6–4 ; layers past the thickest", () => {
  assert.equal(QUARTERS[0].q, "3/8"); assert.deepEqual(quarterFor(21), { q: "4/4", rough: 25, s2s: 21, layers: 1, plane: 0 });
  assert.equal(quarterFor(32).q, "6/4", "5/4 planes to 27 mm : too thin for 32");
  const leg = quarterFor(80); assert.deepEqual([leg.q, leg.layers], ["8/4", 2], "80 mm : two 8/4 glued — 14/4 and 16/4 are seldom found (usage)");
  assert.equal(quarterFor(80, "16/4").q, "14/4", "the person finds up to 16/4 : one piece of 14/4 (83 mm)"); assert.equal(quarterFor(70, "16/4").q, "12/4");
  assert.deepEqual([quarterFor(40, "8/4", 2).q, quarterFor(40, "8/4", 2).layers], ["4/4", 2], "the part says it is glued of two layers");
  const thick = quarterFor(120); assert.ok(thick.layers >= 2 && thick.s2s * thick.layers >= 120, "thicker than the thickest found : glued in layers");
  assert.ok(isHardwood(seat.spec) && !isHardwood(rail.spec) && !isHardwood({ material: "PLY-BIRCH" }));
});

test("hardwood : board feet on the rough size, the glued panel and its joints", () => {
  const P = hardwoodPiece(32, 350, 1200);
  assert.equal(P.strips, 3, "350 mm with boards of 140 : three strips"); assert.equal(P.edgeJoints, 2);
  const bf = (38 / 25.4) * ((350 / 3 + HW_USAGE.jointing) / 25.4) * ((1200 + HW_USAGE.trim) / 25.4 / 12) / 12 * 3;
  assert.ok(Math.abs(P.bf - bf) < 0.01, `${P.bf} vs ${bf}`);
  assert.equal(hardwoodPiece(32, 350, 1200, { width: 200 }).strips, 2, "wider boards : fewer strips");
  const one = hardwoodPiece(25.4 * 0.75, 25.4 * 12 - HW_USAGE.jointing, 25.4 * 12 - HW_USAGE.trim, { width: 400 }); assert.equal(one.strips, 1);
  assert.ok(Math.abs(one.bf - 25 / 25.4) < 0.001, "a 4/4 (25 mm rough) board 12 in × 1 ft : 25/25.4 of a board foot");
  assert.ok(P.jointArea > 0 && hardwoodPiece(21, 100, 500).jointArea === 0, "one strip : no joint");
});

test("hardwood : in the cut list and the shopping list — by species and quarter, waste, glue, a price per board foot ; pine unchanged", () => {
  const L = woodLists({ parts: [seat, leg, rail], hw: [], materialOf: material, prices: {} });
  const r = (id) => L.cut.rows.find((x) => x.id === id);
  assert.match(r("SEAT").stock, /^Chêne rouge 6\/4 \(brut 38 mm, raboté 33 mm\) — panneau collé de 3 lames/);
  assert.match(r("LEG").stock, /^Érable à sucre 7\/4 .* — 2 épaisseurs collées$/);
  const glued = woodLists({ parts: [{ spec: { ...seat.spec, glueUp: { layers: 2 } }, qty: 1 }], hw: [], materialOf: material }); assert.match(glued.cut.rows[0].stock, /2 épaisseurs collées/, "spec.glueUp says it"); assert.match(r("RAIL").stock, /^2 × 4 \(38 × 89 mm\)$/, "softwood lumber unchanged");
  const H = L.shop.lines.filter((l) => l.kind === "hardwood"); assert.equal(H.length, 2);
  const oak = H.find((l) => /OAK/.test(l.key)); assert.equal(oak.unit, "pmp");
  assert.ok(Math.abs(oak.qty - Math.ceil(r("SEAT").hardwood.piece.bf * 1.25 * 10) / 10) < 1e-9, "25 % of waste, a tenth up");
  assert.ok(L.shop.lumber.length === 1 && L.shop.lumber[0].name === "2x4");
  const glue = L.shop.hardware.find((h) => h.id === "ADH-PVA"); assert.ok(glue && glue.qty > 0 && /bouteille/.test(glue.pack), "the glue of the panel");
  const P = woodLists({ parts: [seat], hw: [], materialOf: material, prices: { [oak.key]: 10 } });
  const line = P.shop.lines.find((l) => l.key === oak.key); assert.equal(line.cost, Math.round(10 * line.qty * 100) / 100, "price × board feet");
  assert.match(shopCsv(L.shop), /pmp/); assert.ok(L.shop.notes.some((n) => /pied-planche/.test(n)));
  const wide = woodLists({ parts: [seat], hw: [], materialOf: material, hardwood: { width: 400 } }); assert.doesNotMatch(wide.cut.rows[0].stock, /panneau collé/);
  assert.equal(hardwoodLines([]).lines.length, 0); assert.equal(HARDWOOD_TERMS.length, 4);
});
