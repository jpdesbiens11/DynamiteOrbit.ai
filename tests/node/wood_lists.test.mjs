/* The cut list and the shopping list of a wood project (core/wood_lists.js, core/wood_lists_doc.js) : the pieces, their stock, the lumber packed
   into the lengths sold with the kerf, the sheets with the grain kept along their length, the hardware in packs, the prices typed, N copies. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { material } from "../../web/js/cad/materials.js";
import { cutList, shoppingList, hardwareToBuy, woodLists, partSize, PACKS } from "../../web/js/core/wood_lists.js";
import { cutCsv, shopCsv, woodListsDoc } from "../../web/js/core/wood_lists_doc.js";
import { pdfDoc } from "../../web/js/core/pdfdoc.js";
import { fretJig } from "../../web/js/demo/demo_maker_wood.js";
import { EXCHANGE_KEYS } from "../../web/js/core/exchange_kinds.js";

const box = (id, mat, size, grain, qty = 1) => ({ spec: { id, name: id, material: mat, process: "woodworking", grain, features: [{ op: "box", size }] }, qty });
const table = [box("pied", "WOOD-PINE-EW", [38, 89, 700], "z", 4), box("traverse", "WOOD-PINE-EW", [600, 38, 89], "x", 4),
  box("dessus", "PLY-BIRCH", [800, 500, 18], "x"), box("tablette", "PLY-BIRCH", [760, 460, 18], "x"), box("support", "PETG", [40, 40, 40], null)];

test("wood lists : the cut list reads each piece, its grain, its stock — only the wood", () => {
  const C = cutList(table, { materialOf: material });
  assert.deepEqual(C.rows.map((r) => r.id), ["pied", "traverse", "dessus", "tablette"], "a printed part is not cut from wood");
  const pied = C.rows[0]; assert.deepEqual([pied.qty, pied.t, pied.w, pied.L, pied.grain, pied.lumber], [4, 38, 89, 700, "le long", "2x4"]);
  assert.match(pied.stock, /^2 × 4 \(38 × 89 mm\)$/); assert.match(C.rows[2].stock, /Birch plywood 18 mm$/);
  assert.equal(C.rows[2].L, 800, "the length of a panel part is along its grain");
  assert.deepEqual(partSize(fretJig()), [fretJig().features[0].profile.rect[2], 40, 6], "the first extrude of a part without a stock");
  const odd = cutList([box("x", "PLY-BIRCH", [100, 100, 10], null)], { materialOf: material }); assert.match(odd.rows[0].stock, /épaisseur non vendue/);
  const none = cutList([{ spec: { id: "y", material: "WOOD-OAK-NR", features: [] }, qty: 1 }], { materialOf: material }); assert.equal(none.skipped.length, 1);
});

test("wood lists : lumber packed in 8 ft with the kerf, sheets with the grain along, the offcut said", () => {
  const S = shoppingList(cutList(table, { materialOf: material }));
  const P = S.lumber[0], kerf = 3.2; assert.equal(P.name, "2x4");
  const cuts = P.boards.flatMap((b) => b.cuts); assert.equal(cuts.length, 8, "every piece is cut");
  for (const b of P.boards) { assert.ok(b.used <= b.length + 1e-6); assert.ok(Math.abs(b.offcut - (b.length - b.used)) < 0.11); assert.ok(Math.abs(b.used - b.cuts.reduce((m, c) => m + c.L + kerf, 0)) < 0.11); }
  assert.ok(P.boards.every((b) => b.length <= 2438.5), "8 ft boards first : nothing here is longer");
  const sh = S.sheets[0].sheets; assert.equal(sh.length, 1); assert.ok(sh[0].parts.every((q) => q.a >= 760), "the grain (along x, the length) stays along the sheet");
  assert.ok(S.lines.some((l) => l.kind === "sheet" && /demi-feuille 4 × 4 pi/.test(l.what)), "the two panels side by side hold in a half sheet");
  const two = shoppingList(cutList(table.map((x) => ({ ...x, qty: x.qty * 2 })), { materialOf: material })); assert.ok(two.lines.some((l) => l.kind === "sheet" && /^Birch plywood 18 mm, feuille 4 × 8 pi/.test(l.what)), "four panels : a whole sheet");
  const small = shoppingList(cutList([box("p", "PLY-BIRCH", [300, 200, 6], null)], { materialOf: material })); assert.match(small.lines[0].what, /quart de feuille/, "a small part : a quarter sheet");
  const long = shoppingList(cutList([box("l", "WOOD-PINE-EW", [38, 89, 3000], "z")], { materialOf: material })); assert.equal(Math.round(long.lumber[0].boards[0].length), 3048, "a longer piece : the shortest length that holds it");
  assert.match(S.notes[0], /pas l'optimum/);
});

test("wood lists : hardware in packs, glue in bottles, copies multiply, prices only typed", () => {
  const hw = hardwareToBuy([{ id: "WOODSCREW-4x40", name: "Wood screw Ø4 × 40", qty: 16, kind: "screw" }, { id: "ADH-PVA", name: "Wood glue (PVA)", kind: "adhesive", unit: "mL", qty: 30 }], [], 10);
  assert.deepEqual(hw.map((h) => [h.id, h.qty, h.buy]), [["ADH-PVA", 300, 1], ["WOODSCREW-4x40", 160, 2]]); assert.match(hw[0].pack, /473 mL/); assert.equal(PACKS.screw, 100);
  const L = woodLists({ parts: [...table, { spec: { id: "HINGE-3in", name: "Butt hinge", process: "purchased", family: "purchased", library: { mech: "buttHinge" } }, qty: 2 }],
    hw: [], materialOf: material, copies: 3, prices: { "sheet:PLY-BIRCH:18:4x8": 80 } });
  assert.equal(L.cut.rows[0].qty, 12, "4 legs × 3 copies"); const hinge = L.shop.hardware.find((h) => h.id === "HINGE-3in"); assert.deepEqual([hinge.qty, hinge.buy], [6, 3]);
  const sheet = L.shop.lines.find((l) => l.kind === "sheet"); assert.equal(sheet.cost, 80 * sheet.qty); assert.equal(L.shop.total, sheet.cost);
  assert.ok(L.shop.missing.length > 0 && !L.shop.missing.includes(sheet.key), "a line without a typed price is said, never priced");
  assert.ok(EXCHANGE_KEYS.woodBuy, "copies and prices travel with the product");
});

test("wood lists : the CSV and the document", () => {
  const L = woodLists({ parts: table, hw: [], materialOf: material, prices: {} });
  const c = cutCsv(L.cut), s = shopCsv(L.shop);
  assert.ok(c.startsWith("﻿Pièce;Nom;Qté") && c.includes("pied;pied;4;38;89;700;le long"));
  assert.ok(s.includes("Total des prix tapés"));
  const D = woodListsDoc(L, { reference: "TABLE" }); assert.ok(D.blocks.some((b) => b.type === "table" && b.head[0] === "Pièce") && D.blocks.some((b) => b.type === "list"));
  const pdf = pdfDoc(D); assert.ok(pdf.length > 1000 && String.fromCharCode(...pdf.slice(0, 5)) === "%PDF-");
  assert.ok(!/ikea/i.test(c + s + JSON.stringify(D.blocks)));
});
