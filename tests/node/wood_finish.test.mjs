/* The finish of a wood part (cad/wood_finish.js) : its kinds with their English and French, the area read (built, or on the envelope), the
   litres and the containers of usage, on the drawing, in the routing, the shopping list and the notice ; the free text still read. Fictive cases. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { material } from "../../web/js/cad/materials.js";
import { WOOD_FINISHES, FINISH_KINDS, FINISH_TERMS, woodFinishOf, finishText, finishEn, finishArea, finishNeeds, finishChecks, blankFinish } from "../../web/js/cad/wood_finish.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { shopCsv } from "../../web/js/core/wood_lists_doc.js";
import { routing } from "../../web/js/cad/shop.js";
import { processPlan } from "../../web/js/cad/process_plan.js";
import { noteList } from "../../web/js/draw/part_drawing.js";
import { noticeOf } from "../../web/js/core/assembly_notice.js";
import { partIssues } from "../../web/js/core/guide_checks.js";
import { CONVENTIONS } from "../../web/js/core/format_ref.js";

/* a fictive bench : a seat of pine and four legs */
const seat = { id: "SEAT", name: "Assise", material: "WOOD-PINE-EW", process: "woodworking", grain: "x", features: [{ op: "box", size: [1000, 300, 38] }], woodFinish: { kind: "paint", color: "noir", coats: 2, faces: "all" } };
const leg = { id: "LEG", name: "Pied", material: "WOOD-PINE-EW", process: "woodworking", grain: "z", features: [{ op: "box", size: [38, 89, 450] }], woodFinish: { kind: "paint", color: "noir", coats: 2 } };

test("finish : four kinds, each with its English, its French, its pictogram and its coverage of usage", () => {
  assert.deepEqual(FINISH_KINDS, ["paint", "stain", "clear", "oil"]);
  for (const k of FINISH_KINDS) { const K = WOOD_FINISHES[k]; assert.ok(K.label && K.fr && K.icon && K.color && K.coverage > 0 && K.coats >= 1 && K.containers.length, k); }
  assert.equal(FINISH_TERMS.length, FINISH_KINDS.length + 3);
  assert.equal(woodFinishOf({}), null); assert.equal(woodFinishOf({ woodFinish: { kind: "lacquer" } }), null, "an unknown kind is no finish");
  assert.deepEqual(woodFinishOf({ woodFinish: { kind: "clear", coats: 99 } }), { kind: "clear", color: "", coats: 6, faces: "all" });
  assert.equal(blankFinish("oil").color, "naturel");
});

test("finish : the words — French in the routing, English on the drawing, the free text still read", () => {
  assert.equal(finishText(seat), "Peinture noir, 2 couches, toutes les faces, sur un apprêt");
  assert.equal(finishEn(seat), "paint, black, 2 coats, all faces, over primer");
  assert.equal(finishText({ finish: "Huile maison" }), "Huile maison"); assert.equal(finishEn({ finish: "Huile maison" }, (s) => `[${s}]`), "[Huile maison]");
  const notes = noteList(seat, { gdt: [] }, []); assert.match(notes.find((n) => n.key === "material").text, /Finish: paint, black, 2 coats/);
  const R = routing(seat); assert.ok(R.steps.some((s) => s.kind === "finish" && /Peinture noir/.test(s.text)), "the routing finishes it");
  const P = processPlan(seat), ph = P.phases.find((p) => p.key === "surface");
  assert.ok(ph && ph.title === "Finition" && !ph.outsourced, "a wood finish is done at home, not by a subcontractor");
});

test("finish : the area read — the part built, or its envelope ; the face seen ; the top only", () => {
  const dims = [1000, 300, 38];
  assert.equal(finishArea(seat, dims), Math.round((2 * (1000 * 300 + 1000 * 38 + 300 * 38) / 1e6) * 1e4) / 1e4, "no area built : the box");
  assert.equal(finishArea(seat, dims, 650000), 0.65, "the area of the part built prevails");
  assert.equal(finishArea({ ...seat, woodFinish: { ...seat.woodFinish, faces: "top" } }, dims, 650000), 0.3);
  assert.equal(finishArea({ ...seat, woodFinish: { ...seat.woodFinish, faces: "show" } }, dims), Math.round(((1000 * 300 + 2 * 1300 * 38) / 1e6) * 1e4) / 1e4);
});

test("finish : litres with the waste, containers of usage, one line per kind and colour, the primer apart", () => {
  const N = finishNeeds([{ spec: seat, qty: 1, dims: [1000, 300, 38] }, { spec: leg, qty: 4, dims: [38, 89, 450] }]);
  const paint = N.lines.find((l) => l.kind === "paint"), primer = N.lines.find((l) => l.kind === "primer");
  const area = finishArea(seat, [1000, 300, 38]) + 4 * finishArea(leg, [38, 89, 450]);
  assert.ok(Math.abs(paint.area - area) < 0.01); assert.ok(Math.abs(paint.litres - Math.round(((area * 2) / 9) * 1.1 * 100) / 100) < 0.011);
  assert.equal(paint.container, 946, "0.29 L : the smallest can of paint that holds it"); assert.deepEqual(paint.parts, ["SEAT", "LEG"]); assert.ok(primer && primer.litres < paint.litres, "one coat of primer");
  const big = finishNeeds([{ spec: seat, qty: 40, dims: [1000, 300, 38] }]).lines[0]; assert.equal(big.container, 3780); assert.ok(big.buy >= 1 && big.buy * 3.78 >= big.litres);
  assert.match(N.notes[0], /d'usage/);
});

test("finish : in the shopping list (its aisle, a price typed), in the notice (a step « Finir »), at the guide", () => {
  const L = woodLists({ parts: [{ spec: seat, qty: 1 }, { spec: leg, qty: 4 }], hw: [], materialOf: material, copies: 2, prices: {} });
  const f = L.shop.lines.filter((l) => l.kind === "finish"); assert.equal(f.length, 2); assert.equal(f[0].aisleSay, "Peinture et finition");
  assert.match(shopCsv(L.shop), /Peinture et finition;Peinture noir/); assert.ok(L.shop.missing.includes(f[0].key), "no price typed : said, never priced");
  const priced = woodLists({ parts: [{ spec: seat, qty: 1 }], hw: [], materialOf: material, prices: { [f[0].key.replace(/:\d+$/, ":236")]: 12 } });
  assert.ok(priced.shop.total >= 12);
  const asm = { id: "BENCH", instances: [{ id: "i1", part: "SEAT", fixed: true }, { id: "i2", part: "LEG" }], mates: [{ id: "M1", a: { inst: "i1", iface: "IF1" }, b: { inst: "i2", iface: "IF1" } }] };
  const built = { SEAT: { interfaces: [{ id: "IF1", type: "planar", side: "A", frame: { n: [0, 0, 1] }, opts: {} }], bbox: [0, 0, 0, 1000, 300, 38] }, LEG: { interfaces: [{ id: "IF1", type: "planar", side: "B", frame: { n: [0, 0, -1] }, opts: {} }], bbox: [0, 0, 0, 38, 89, 450] } };
  const N = noticeOf(asm, built, { nameOf: (id) => id, finishOf: (id) => finishText(id === "SEAT" ? seat : leg) }), last = N.steps[N.steps.length - 1];
  assert.equal(last.title, "Finir"); assert.ok(last.how.some((h) => /SEAT.*Peinture noir/.test(h))); assert.deepEqual(last.fresh.sort(), ["i1", "i2"]);
  assert.equal(noticeOf(asm, built, { nameOf: (id) => id }).steps.some((s) => s.type === "finish"), false, "no finish : no step");
  const nocolor = { ...seat, woodFinish: { kind: "stain" } }; assert.ok(finishChecks(nocolor).some((g) => g.level === "todo"));
  assert.ok(partIssues(nocolor).some((g) => /finition — Teinture sans couleur/.test(g.text)));
});

test("finish : no brand — a colour is a name ; the convention is in the reference of the formats and in docs", () => {
  assert.ok(CONVENTIONS.some((c) => c.id === "wood-finish"));
  const src = readFileSync(new URL("../../web/js/cad/wood_finish.js", import.meta.url), "utf8");
  assert.ok(!/benjamin|sherwin|behr|minwax|varathane|watco|cil\b|sico|para\b/i.test(src), "no maker of paint named");
  assert.match(readFileSync(new URL("../../docs/BOIS.md", import.meta.url), "utf8"), /woodFinish/);
});

test("finish in layers : a paint then a clear coat — words, litres, shopping, DFE ; one layer still read as before", async () => {
  const { finishLayers, finishValue } = await import("../../web/js/cad/wood_finish.js"), { finishLines } = await import("../../web/js/core/lca_wood.js");
  const top = { ...seat, id: "TOP", woodFinish: [{ kind: "paint", color: "noir", coats: 2 }, { kind: "clear", coats: 2 }] };
  assert.equal(finishLayers(top).length, 2); assert.equal(finishLayers(seat).length, 1, "the old object : one layer"); assert.deepEqual(woodFinishOf(top).kind, "paint");
  assert.equal(finishText(top), "Peinture noir, 2 couches, toutes les faces, sur un apprêt ; puis Vernis (polyuréthane), 2 couches, toutes les faces");
  assert.match(finishEn(top), /paint, black, 2 coats, all faces, over primer; then clear coat, 2 coats/);
  const N = finishNeeds([{ spec: top, qty: 1, dims: [1000, 300, 38] }]); assert.deepEqual(N.lines.map((l) => l.kind).sort(), ["clear", "paint", "primer"], "the varnish counted apart, the primer once");
  const L = woodLists({ parts: [{ spec: top, qty: 1 }], hw: [], materialOf: material }); assert.equal(L.shop.lines.filter((l) => l.kind === "finish").length, 3);
  assert.deepEqual(finishValue([{ kind: "oil" }]), { kind: "oil" }, "one layer is written back as an object"); assert.equal(finishValue([]), null);
  const stain = { ...seat, woodFinish: [{ kind: "stain", color: "noyer" }, { kind: "clear" }] }; assert.ok(!finishChecks(stain).some((g) => g.level === "tip"), "a stain under a varnish : protected");
  const rows = []; finishLines({ push: (r) => rows.push(r), F: (k, v) => v, m: { dims: [1000, 300, 38] }, n: 1 }, top, "Plateau");
  assert.deepEqual(rows.map((r) => r.key.split(":")[1]).sort(), ["finish-clear", "finish-paint", "finish-primer"], "the DFE counts every layer");
});
