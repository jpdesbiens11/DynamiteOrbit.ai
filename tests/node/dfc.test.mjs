/* Design for Cost (core/dfc.js, core/dfc_doc.js, core/dfc_lines.js) : the materials read from the shopping list, a price typed, an example « à
   confirmer », what has no price ; the shop time of usage valued only at a rate typed ; « Acheter plutôt » ; the round trip with an AI, which
   never confirms a price. A fictive shelf. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { material } from "../../web/js/cad/materials.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { costOf, costChecks, priceState, shopTime, costAiDoc, costCheck, costApply, COST_GROUPS, SHOP_MINUTES } from "../../web/js/core/dfc.js";
import { costCsv, costReport, costSay } from "../../web/js/core/dfc_doc.js";
import { costTarget, costListsOf } from "../../web/js/core/dfc_lines.js";
import { moreKey, moreDoc, moreCheck, moreApply } from "../../web/js/core/ai_more.js";
import { aiTargetOf } from "../../web/js/core/stairs.js";
import { pdfDoc } from "../../web/js/core/pdfdoc.js";
import { MAKER_BAR } from "../../web/js/core/modes.js";

const box = (id, mat, size, grain, extra = {}) => ({ id, name: id, material: mat, process: "woodworking", grain, features: [{ op: "box", size }], ...extra });
const side = box("SIDE", "WOOD-PINE-EW", [19, 235, 900], "z"), shelf = box("SHELF", "WOOD-OAK-NR", [800, 280, 21], "x", { woodFinish: { kind: "clear", coats: 3 } });
const parts = [{ spec: side, qty: 2 }, { spec: shelf, qty: 3 }];
const hw = [{ id: "WOODSCREW-4x40", name: "Wood screw Ø4 × 40", qty: 12, kind: "screw" }];
const lists = (copies = 1) => woodLists({ parts, hw, materialOf: material, copies, prices: {} });

test("cost : the materials by nature, a price typed, an example to confirm, a line without price", () => {
  const L = lists(), keys = L.shop.lines.map((l) => l.key), lum = keys.find((k) => k.startsWith("lumber:")), oak = keys.find((k) => k.startsWith("hardwood:")), fin = keys.find((k) => k.startsWith("finish:"));
  const C = costOf(L, { prices: { [lum]: 12, [oak]: 9.5 }, notes: { [oak]: { source: "une page", at: "2026-12-12", how: "lu", sure: false } } });
  assert.deepEqual(C.groups.map((g) => g.key), ["wood", "finish", "hardware"]); assert.equal(COST_GROUPS.length, 3);
  assert.equal(priceState(lum, { [lum]: 12 }), "typed"); assert.equal(C.lines.find((l) => l.key === oak).state, "example"); assert.equal(C.lines.find((l) => l.key === fin).state, "none");
  const want = C.lines.reduce((m, l) => m + (l.cost || 0), 0); assert.ok(Math.abs(C.materials.total - want) < 0.011);
  assert.ok(C.materials.missing.some((l) => l.key === fin) && C.materials.examples.length === 1);
  assert.ok(costChecks(C).some((g) => g.level === "todo") && costChecks(C).some((g) => g.level === "check"));
});

test("cost : shop time of usage, valued only at a rate typed ; copies divide the setup", () => {
  const T1 = shopTime(lists()), T4 = shopTime(lists(4));
  assert.equal(T1.minutes, T1.perCopy); assert.ok(T1.rows.some(([w]) => /pièces sciées/.test(w)) && T1.rows.some(([w]) => /joint/.test(w)) && T1.rows.some(([w]) => /couches/.test(w)));
  assert.ok(T4.perCopy < T1.perCopy, "the setup is shared by the copies"); assert.ok(Math.abs((T4.minutes - SHOP_MINUTES.setup) - 4 * (T1.minutes - SHOP_MINUTES.setup)) <= 2, "the work is per copy");
  assert.equal(costOf(lists(), {}).labour, null, "no rate : the time is said, not counted");
  const C = costOf(lists(), { rate: 30 }); assert.equal(C.labour.total, Math.round(T1.minutes / 60 * 30 * 100) / 100);
});

test("cost : a mortise and tenon cut by hand counts its shop time, per copy (usage) ; joints counted from the assembly", async () => {
  const { jointCounts } = await import("../../web/js/core/assembly_notice.js");
  const built = { LEG: { interfaces: [{ id: "M1", type: "mortise_tenon", side: "A" }] }, RAIL: { interfaces: [{ id: "T1", type: "mortise_tenon", side: "B" }, { id: "S1", type: "wood_screw", side: "A" }] } };
  const asm = { instances: [{ id: "i1", part: "LEG" }, { id: "i2", part: "RAIL" }], mates: [{ id: "M1", a: { inst: "i1", iface: "M1" }, b: { inst: "i2", iface: "T1" } }, { id: "M2", a: { inst: "i2", iface: "S1" }, b: { inst: "i1", iface: "X" } }] };
  const J = jointCounts(asm, built); assert.deepEqual(J, { mortise_tenon: 1, wood_screw: 1 });
  const L1 = woodLists({ parts, hw, materialOf: material, copies: 1, joints: { mortise_tenon: 4 } }), L2 = woodLists({ parts, hw, materialOf: material, copies: 2, joints: { mortise_tenon: 4 } });
  const row = (T) => T.rows.find(([w]) => /tenons? et mortaises?/.test(w));
  assert.deepEqual(row(shopTime(L1)), ["4 tenons et mortaises taillés", 4 * SHOP_MINUTES.mortiseTenon]); assert.equal(row(shopTime(L2))[1], 8 * SHOP_MINUTES.mortiseTenon);
  assert.equal(row(shopTime(lists())), undefined, "no mortise : no row");
});

test("cost : « Acheter plutôt » — the difference, said partial when a price is missing", () => {
  const L = lists(), all = Object.fromEntries(L.shop.lines.map((l) => [l.key, 1]));
  const C = costOf(L, { prices: all, rate: 0, buy: { price: 1000, source: "un catalogue", sure: true } });
  assert.equal(C.buy.cheaper, "make"); assert.equal(C.buy.partial, false); assert.equal(C.buy.diff, Math.round((C.materials.perCopy - 1000) * 100) / 100);
  assert.match(costSay(C), /de moins que l'acheter/);
  const P = costOf(L, { prices: { [L.shop.lines[0].key]: 50 }, buy: { price: 1 } }); assert.equal(P.buy.cheaper, "buy"); assert.ok(P.buy.partial);
  const csv = costCsv(C); assert.ok(csv.startsWith("﻿Nature;Article") && /Acheter plutôt/.test(csv));
  const pdf = pdfDoc(costReport(C, { reference: "SHELF" })); assert.equal(String.fromCharCode(...pdf.slice(0, 5)), "%PDF-");
});

test("cost : the round trip with an AI — prices with their source, always « à confirmer » ; the rate is the person's", () => {
  const project = { parts: [side, shelf], assemblies: [], woodBuy: { copies: 1, prices: { X: 5 }, rate: 25 } };
  assert.deepEqual(costTarget(project), { kind: "part", id: "SIDE" });
  const lines = costListsOf(project, "part:SHELF").shop.lines; assert.ok(lines.length >= 2);
  assert.deepEqual(moreKey("cost:all", project), { kind: "cost", of: "project", id: "cost" }); assert.equal(aiTargetOf("cost", [], project).key, "cost:all");
  const d = moreDoc(project, "cost:all"); assert.equal(d.dw, "cost/1");
  const ans = { ...d, rate: 99, lines: [{ key: "X", price: 5 }, { key: lines[0].key, price: 7.25, source: "une page publique", at: "2026-12-12", how: "lu sur la page" }], buy: { price: 300, source: "un catalogue" } };
  assert.ok(costCheck(project, ans).some((c) => /taux horaire/.test(c.text)));
  assert.ok(costCheck(project, { ...ans, lines: [{ key: "Y", price: -1 }] }).some((c) => c.severity === "block"));
  moreApply(project, "cost:all", ans);
  assert.equal(project.woodBuy.rate, 25, "the rate stays the person's"); assert.equal(project.woodBuy.notes.X, undefined, "the same price as the person's : hers");
  assert.equal(project.woodBuy.prices[lines[0].key], 7.25); assert.equal(project.woodBuy.notes[lines[0].key].sure, false); assert.equal(project.woodBuy.buy.sure, false);
  assert.deepEqual(moreCheck(project, "cost:all", ans).filter((c) => c.severity === "block"), []);
  void costAiDoc; void costApply;
});

test("cost : in the Bricoleur, « ça coûte ? » next to « ça tient ? »", () => {
  const k = MAKER_BAR.map((x) => x.key); assert.equal(k[k.indexOf("check") + 1], "cost");
});

test("cost : the format bought typed with the price — a pack of 100 dowels, a bottle of 473 mL — counted in it", async () => {
  const hw2 = [{ id: "DOWEL-8x40", name: "Fluted dowel Ø8 × 40", qty: 120, kind: "dowel" }, { id: "ADH-PVA", name: "Wood glue (PVA)", qty: 300, kind: "adhesive", unit: "mL" }];
  const base = woodLists({ parts, hw: hw2, materialOf: material, prices: {} }), d = base.shop.lines.find((l) => l.key === "DOWEL-8x40");
  assert.equal(d.qty, 3, "120 dowels in packs of 50 (usage) : 3"); assert.equal(d.need, 120);
  const L = woodLists({ parts, hw: hw2, materialOf: material, prices: { "DOWEL-8x40": 9, "ADH-PVA": 6 }, formats: { "DOWEL-8x40": { per: 100 }, "ADH-PVA": { per: 473 } } });
  const d2 = L.shop.lines.find((l) => l.key === "DOWEL-8x40"), g = L.shop.lines.find((l) => l.key === "ADH-PVA");
  assert.deepEqual([d2.qty, d2.cost], [2, 18], "two packs of 100 at the price typed for a pack of 100"); assert.match(d2.what, /paquet de 100 \(tapé\)/);
  assert.deepEqual([g.qty, g.cost], [1, 6], "one bottle of 473 mL"); assert.match(g.what, /contenant de 473 mL \(tapé\)/);
  const fin = L.shop.lines.find((l) => l.kind === "finish"); assert.ok(fin && fin.need > 0 && !/:\d+$/.test(fin.key), "a finish line : its key does not hang on the container");
  const project = { parts: [side, shelf], assemblies: [], woodBuy: { copies: 1, prices: {} } }, key = costListsOf(project, "part:SHELF").shop.lines.find((l) => l.need).key;
  moreApply(project, "cost:all", { dw: "cost/1", lines: [{ key, price: 30, per: 946, source: "une page" }] });
  assert.equal(project.woodBuy.formats[key].per, 946, "an answer gives the format its price was read for"); assert.equal(project.woodBuy.notes[key].sure, false);
});

test("cost : « Acheter plutôt » tied to a line « faire ou acheter » of the DFE — read, never written ; kept by the round trip", async () => {
  const { lcaBuys, lcaBuyOf } = await import("../../web/js/core/dfc.js");
  const lca = [{ buy: [{ id: "BUY-1", kind: "kit", name: "Meuble en kit du commerce" }, { id: "BUY-2", kind: "imported", name: "Bois massif venu de loin" }] }];
  const project = { parts: [side, shelf], assemblies: [], lca, woodBuy: { copies: 1, prices: {}, buy: { price: 120, source: "un catalogue", sure: true, lca: "BUY-2" } } };
  assert.equal(lcaBuys(project).length, 2); assert.equal(lcaBuyOf(project, "BUY-2").name, "Bois massif venu de loin"); assert.equal(lcaBuyOf(project, "BUY-9"), null, "a line the DFE no longer has");
  const before = JSON.stringify(project.lca);
  const d = moreDoc(project, "cost:all"); assert.equal(d.buy.lca, "BUY-2", "the AI receives the tie");
  moreApply(project, "cost:all", { ...d, buy: { price: 140, source: "une page" } }); assert.equal(project.woodBuy.buy.lca, "BUY-2", "an answer that does not name it keeps it");
  moreApply(project, "cost:all", { ...d, buy: { price: 140, source: "une page", lca: "BUY-1" } }); assert.equal(project.woodBuy.buy.lca, "BUY-1");
  assert.equal(JSON.stringify(project.lca), before, "the DFE is never written");
  const L = woodLists({ parts, hw, materialOf: material, prices: {} }); assert.equal(costOf(L, project.woodBuy).buy.lca, "BUY-1", "the cost carries it");
});
