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
