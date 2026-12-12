/* DFE for a product with no battery : a piece of furniture made of wood (JP, 12 décembre 2026 : « Rempli la page DFE aussi pour savoir si c'est
   mieux acheter … ou faire à la main ») — the functional unit, the wood factors, the finishes, « faire ou acheter ». Every case here is
   FICTIONAL and generic : a shelf, a bench.
     node --test tests/node/dfe_wood.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { lcaInventory, lcaTotals, unitOf, studyOf, setSetting } from "../../web/js/core/lca.js";
import { lcaFindings, lcaRecommendations, lcaAlternatives } from "../../web/js/core/lca_findings.js";
import { lcaReport, lcaDocModel, lcaSlides, synthHeadOf, synthRows } from "../../web/js/core/lca_doc.js";
import { lcaPrompt } from "../../web/js/core/lca_ai.js";

/** A fictional shelf : two sides, three boards of hard maple, screwed. Masses in grams, as the kernel would give them. */
export function shelf() {
  const parts = [
    { id: "SH-SIDE", name: "Côté", process: "woodworking", material: "WOOD-MAPLE-S" },
    { id: "SH-BOARD", name: "Tablette", process: "woodworking", material: "WOOD-MAPLE-S" },
  ];
  const instances = [{ id: "i1", part: "SH-SIDE" }, { id: "i2", part: "SH-SIDE" }, { id: "i3", part: "SH-BOARD" }, { id: "i4", part: "SH-BOARD" }, { id: "i5", part: "SH-BOARD" }];
  return { project: { name: "Étagère fictive", parts, assemblies: [{ id: "SH-ASM", name: "Étagère", instances }] }, masses: { "SH-SIDE": { g: 3200 }, "SH-BOARD": { g: 2400 } } };
}
const words = (R) => JSON.stringify([lcaDocModel(R.study && { name: "x" }, R).blocks, lcaSlides({ name: "x" }, R)]);

test("DFE · unit : a product with no cell is « un produit », read per product, never per kWh nor per module", () => {
  const { project, masses } = shelf(), inv = lcaInventory(project, { masses });
  assert.equal(inv.kwh, 0); assert.equal(inv.pack, false);
  assert.deepEqual([inv.unit.one, inv.unit.per, inv.unit.kwh, inv.unit.battery], ["un produit", "par produit", false, false]);
  const R = lcaReport(project, { inv, masses });
  assert.ok(!synthHeadOf(R).some((h) => /kWh/.test(h)), "no column per kWh"); assert.equal(synthRows(R)[0].length, synthHeadOf(R).length);
  const text = words(R).replace(/module D|modules? d'information|modules EN 15804\+A2|modules EN 15804/g, "");
  assert.doesNotMatch(text, /\bmodules?\b/, "no « module » for a shelf (module D apart)"); assert.doesNotMatch(text, /kg CO2e par kWh/);
  assert.match(lcaFindings(project, inv, lcaTotals(inv)).map((f) => f.title).join(" "), /pour un produit/);
  const brief = lcaPrompt(project, { inv, tot: lcaTotals(inv) }); assert.match(brief, /Unité fonctionnelle : un produit\./); assert.doesNotMatch(brief, /wirebonds|aussi par kWh/);
});

test("DFE · unit : the words a person types become the unit (« une étagère » → « par étagère »), kept in the study", () => {
  const { project, masses } = shelf(); setSetting(project, "unit", "une étagère");
  assert.equal(studyOf(project).settings.unit, "une étagère");
  const inv = lcaInventory(project, { masses }); assert.deepEqual([inv.unit.one, inv.unit.noun, inv.unit.per], ["une étagère", "étagère", "par étagère"]);
  const R = lcaReport(project, { inv, masses }); assert.match(words(R), /par étagère/); assert.match(lcaFindings(project, inv).find((f) => f.id === "disassembly").title, /^Une étagère qui se démonte/);
  for (const [t, noun] of [["un banc", "banc"], ["l'étagère", "étagère"], ["un", "un"], ["", "produit"]]) assert.equal(unitOf({ kwh: 0 }, { unit: t }).noun, noun, t);
  assert.equal(unitOf({ kwh: 1, pack: true }).one, "un module", "a product that assembles its cells stays « un module »");
  for (const r of lcaRecommendations(inv, lcaAlternatives(project, { masses, inv }))) assert.doesNotMatch(r.text, /par module/);
});

import { WOOD_LCA, WOOD_EOL, WOOD_ROUTES, GLUE, woodFactor } from "../../web/js/core/lca_wood.js";
import { refById } from "../../web/js/core/lca_refs.js";
import { material } from "../../web/js/cad/materials.js";

test("DFE · wood : each factor read in a public EPD or study (table and page said), per kg made by the tool, the biogenic carbon apart", () => {
  for (const [k, f] of Object.entries({ ...WOOD_LCA, GLUE })) { const r = refById(f.src); assert.ok(r, `${k} : ${f.src}`); assert.equal(r.how, "read", k); assert.ok(r.where && r.url, `${k} says where`); }
  assert.equal(refById("en-16485").how, "unread", "EN 16485 is said unread");
  assert.equal(WOOD_LCA.softwood.v, 0.1372, "63,12 kg CO2e / 460 kg"); assert.equal(WOOD_LCA.MDF.v, 0.6455, "469,36 / 727,10"); assert.equal(WOOD_LCA.PARTICLEBOARD.v, 0.4761, "315,81 / 663,29");
  assert.equal(WOOD_LCA["PLY-BIRCH"].sure, false, "birch plywood borrows the softwood plywood : said");
  const maple = woodFactor("WOOD-MAPLE-S", material("WOOD-MAPLE-S")); assert.ok(Math.abs(maple.v - WOOD_LCA.hardwood.m3 / (material("WOOD-MAPLE-S").rho * 1000)) < 1e-3, "a hardwood per m³, per kg by its density");
  assert.equal(woodFactor("WOOD-PINE-EW", material("WOOD-PINE-EW")).src, "awc-lumber"); assert.equal(woodFactor("MDF", material("MDF")).src, "cpa-mdf");
  assert.deepEqual(WOOD_ROUTES.mix, { landfill: 0.82, burn: 0.18 }, "the average North American treatment the CPA EPDs print");
  assert.ok(Math.abs(WOOD_EOL.pb.burn.credit - 969.85 / 663.29) < 1e-3 && WOOD_EOL.pb.landfill.bio < 0.3, "particleboard : module D of the incineration, a landfill keeps most of its carbon");
});

test("DFE · wood : a shelf of maple — wood lines, transport and woodworking examples, the end of life by route, GWP-biogenic never in the total", () => {
  const { project, masses } = shelf(), inv = lcaInventory(project, { masses }), t = lcaTotals(inv);
  const a1 = inv.lines.find((l) => l.key === "A1:mat:SH-SIDE"); assert.equal(a1.src, "bergman-2008"); assert.ok(a1.bio < 0 && a1.tags.includes("eco")); assert.ok(a1.also.includes("en-16485"));
  assert.ok(inv.lines.some((l) => l.key === "A3p:proc:SH-SIDE" && l.sure === false), "woodworking : an example"); assert.ok(inv.lines.some((l) => l.key === "A2:wood:SH-SIDE" && l.sure === false));
  assert.deepEqual(inv.lines.filter((l) => /^C:wood-/.test(l.key) && l.ref === "SH-SIDE").map((l) => l.key.split(":")[1]), ["wood-landfill", "wood-burn"]);
  const fossil = inv.lines.filter((l) => l.stage !== "D").reduce((s, l) => s + l.kg, 0); assert.ok(Math.abs(fossil - t.total) < 1e-9, "the biogenic carbon is not in the total");
  assert.ok(t.bio.any && t.bio.stored > 20 && t.bio.total < 0, "stored, partly given back : net negative with 82 % landfill");
  assert.ok(t.credits < 0, "module D : the heat of the 18 % burnt");
  setSetting(project, "woodEol", "burn"); const tb = lcaTotals(lcaInventory(project, { masses })); assert.ok(Math.abs(tb.bio.total) < 1e-6, "all burnt : the stored carbon goes back, net zero");
  setSetting(project, "woodEol", "reuse"); const ir = lcaInventory(project, { masses }); assert.ok(ir.lines.some((l) => l.key === "D:wood-reuse"));
  const R = lcaReport(project, { inv, masses }); assert.ok(R.refs.some((r) => r.id === "zhao-2024") && R.refs.some((r) => r.id === "en-16485"), "the harvest and the unread norm are cited");
  assert.match(JSON.stringify(lcaDocModel({ name: "x" }, R).blocks), /Carbone biogénique \(GWP-biogenic\)/);
  setSetting(project, "woodEol", "mix"); assert.ok(lcaFindings(project, inv).some((f) => f.id === "wood")); assert.ok(lcaAlternatives(project, { masses, inv }).some((a) => a.id === "wood-reuse"));
});

import { FINISH_LCA } from "../../web/js/core/lca_wood.js";
import { massOfBuilt } from "../../web/js/core/lca.js";

test("DFE · finish : spec.woodFinish counted — area × coats ÷ coverage + waste → litres → kg × factor ; a paint carries its primer ; examples, said", () => {
  const { project, masses } = shelf(); project.parts[0].woodFinish = { kind: "paint", color: "noir", coats: 2, faces: "all" }; project.parts[1].woodFinish = { kind: "oil", color: "naturel", coats: 2, faces: "show" };
  masses["SH-SIDE"] = { ...masses["SH-SIDE"], dims: [19, 300, 800], area: 2 * (800 * 300 + 800 * 19 + 300 * 19) }; masses["SH-BOARD"] = { ...masses["SH-BOARD"], dims: [19, 280, 762] };
  const inv = lcaInventory(project, { masses }), paint = inv.lines.find((l) => l.key === "A1:finish-paint:SH-SIDE"), primer = inv.lines.find((l) => l.key === "A1:finish-primer:SH-SIDE"), oil = inv.lines.find((l) => l.key === "A1:finish-oil:SH-BOARD");
  const a = (masses["SH-SIDE"].area / 1e6) * 2, litres = (a * 2 / 9) * 1.1; assert.ok(Math.abs(paint.qty - litres * FINISH_LCA.paint.rho) < 1e-6, "two sides, two coats, 9 m²/L, 10 % waste");
  assert.ok(primer && Math.abs(primer.qty - (a / 9) * 1.1 * FINISH_LCA.primer.rho) < 1e-6); assert.ok(oil && oil.qty > 0);
  for (const l of [paint, primer, oil]) { assert.equal(l.sure, false); assert.equal(l.src, "dfe-example"); assert.deepEqual(l.tags, [], "no CLP read : no toxic tag"); }
  for (const k of Object.keys(FINISH_LCA)) assert.match(FINISH_LCA[k].why, /exemple/);
  const none = shelf(); assert.ok(!lcaInventory(none.project, { masses: none.masses }).lines.some((l) => /finish/.test(l.key)), "no finish, no line");
  const m = massOfBuilt({ material: "WOOD-MAPLE-S", process: "woodworking" }, { mass: 100, bbox: [0, 0, 0, 10, 20, 30], bodies: [{ area: 2200 }] }); assert.deepEqual([m.area, m.dims], [2200, [10, 20, 30]], "the kernel gives the area and the envelope");
});
