/* The hardware of a table top (cad/mech_parts_wood.js) : the figure-8 fastener and the Z clip that let a solid top move across its grain, the table
   corner brace and its hanger bolt — usage said, a pack each, the aisle of the wood hardware, counted in the shopping list. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { WOOD_HARDWARE } from "../../web/js/cad/mech_parts_wood.js";
import { MECH_FAMILIES, mechPart, sizesOf } from "../../web/js/cad/mech_parts.js";
import { aisleOf } from "../../web/js/cad/mech_parts_store.js";
import { hardwareToBuy, PACKS } from "../../web/js/core/wood_lists.js";

const FAMS = ["tabletopFig8", "tabletopZ", "tableCornerBrace", "hangerBolt"];

test("tabletop : four families of the wood hardware, each its pack, its aisle, its dimensions of usage said", () => {
  for (const k of FAMS) { const F = WOOD_HARDWARE[k]; assert.ok(F && MECH_FAMILIES[k] === F, k); assert.equal(aisleOf(k, F), "wood");
    assert.ok(F.pack in PACKS, `${k} : pack ${F.pack}`); assert.equal(F.dims, "typical"); assert.match(F.basis, /d'usage/); assert.ok(F.fr && F.label && sizesOf(k).length, k); }
  assert.equal(PACKS.tabletop, 8);
  for (const s of sizesOf("tableCornerBrace")) { const b = WOOD_HARDWARE.tableCornerBrace.sizes[s].bolt; assert.ok(sizesOf("hangerBolt").some((h) => WOOD_HARDWARE.hangerBolt.sizes[h].d === b), `a hanger bolt M${b} for the brace ${s}`); }
  assert.match(WOOD_HARDWARE.tabletopFig8.basis, /en travers du fil/); assert.match(WOOD_HARDWARE.tabletopZ.basis, /trait de scie/);
});

test("tabletop : counted in the shopping list, in packs of usage", () => {
  const bought = [{ spec: mechPart({ family: "tabletopFig8", size: "std" }), qty: 6 }, { spec: mechPart({ family: "tableCornerBrace", size: "3in" }), qty: 4 }, { spec: mechPart({ family: "hangerBolt", size: "M8x80" }), qty: 4 }];
  const H = hardwareToBuy([], bought, 2), by = (p) => H.find((h) => h.id.startsWith(p));
  assert.deepEqual([by("FIG8").qty, by("FIG8").buy], [12, 2], "12 fasteners : two packs of 8");
  assert.deepEqual([by("TABLEBRACE").qty, by("TABLEBRACE").buy], [8, 2]); assert.equal(by("HANGERBOLT").buy, 1);
  assert.ok(H.every((h) => h.aisle === "wood"));
});
