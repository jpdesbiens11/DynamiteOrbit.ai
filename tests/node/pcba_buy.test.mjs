/* Buying a board (pcba/library_buy.js) : the catalogue of parts read on their public pages, matched to the generic classes by package, value,
   voltage and ratings ; « Rendre achetable » never overwrites a choice ; a bill of materials without an MPN or an LCSC number is not buyable. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseValue, buyMatches, buyPlan, applyBuyPlan, buyCheck, BUY_PARTS, BUY_SOURCES } from "../../web/js/pcba/library_buy.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { emptyBoard } from "../../web/js/pcba/model.js";
import { orderReady } from "../../web/js/pcba/order_jlc.js";
import { addBlock, rebuildBlock } from "../../web/js/pcba/synth.js";

test("a value as a designer writes it, or as the shop writes it", () => {
  assert.deepEqual(parseValue("4,7 kΩ"), { main: 4700 });
  assert.deepEqual(parseValue("10 kΩ 1 %"), { main: 10000, tol: 0.01 });
  assert.deepEqual(parseValue("4k7"), { main: 4700 });
  assert.deepEqual(parseValue("100 nF 50 V", "capacitor"), { main: 1e-7, V: 50 });
  assert.deepEqual(parseValue("22 pF C0G", "capacitor"), { main: 2.2e-11, dielectric: "C0G" });
  assert.deepEqual(parseValue("8 MHz", "crystal"), { main: 8e6 });
  assert.deepEqual(parseValue("250 mA", "fuse"), { main: 0.25 });
});

test("the catalogue : every line read, buyable, and tied to a class that exists", () => {
  assert.ok(BUY_PARTS.length >= 40);
  assert.equal(new Set(BUY_PARTS.map((c) => c.lcsc)).size, BUY_PARTS.length, "one line per LCSC number");
  for (const c of BUY_PARTS) {
    assert.match(c.lcsc, /^C\d+$/, c.lcsc); assert.ok(c.mpn && c.maker, c.lcsc); assert.ok(["basic", "extended"].includes(c.jlc), c.lcsc);
    if (c.comp) { const d = LIBRARY[c.comp]; assert.ok(d, `${c.lcsc} → ${c.comp}`); assert.equal(d.kind, c.kind, c.lcsc); }
  }
  assert.ok(BUY_SOURCES.jlc.read && /jlcpcb\.com\/partdetail/.test(BUY_SOURCES.jlc.url));
});

test("a part gets the line that fits it : value, voltage of its net, ratings of its class, colour", () => {
  const m = (comp, value, need) => buyMatches({ comp, value }, LIBRARY[comp], undefined, need).map((x) => x.lcsc);
  assert.deepEqual(m("R-0603", "4,7 kΩ"), ["C23162"]);
  assert.deepEqual(m("R-0603", "10 kΩ 1 %"), ["C25804"]);
  assert.deepEqual(m("C-0603", "100 nF"), ["C14663"]);
  assert.deepEqual(m("C-0603", "10 µF", { V: 12 }), [], "a 10 V capacitor never goes on a 12 V net");
  assert.deepEqual(m("C-0603", "10 µF", { V: 5 }), ["C19702"]);
  assert.deepEqual(m("C-0805", "10 µF", { V: 12 }), ["C15850"], "the 25 V basic one, not the 10 V extended one");
  assert.deepEqual(m("LED-0603", "rouge"), ["C2286"]); assert.deepEqual(m("LED-0603", "verte"), ["C72043"]); assert.deepEqual(m("LED-0603", "bleue"), ["C72041"], "the blue LED, read on its page (v0.335.0)");
  assert.deepEqual(m("FB-0603", "600 Ω à 100 MHz"), [], "200 mA under the 1 A of its class : not matched");
  assert.deepEqual(m("D-SIG-SOD123", ""), [], "75 V under the 100 V of its class : not matched");
  assert.deepEqual(m("Q-NMOS-SOT23-P", ""), ["C20917"]);
  assert.deepEqual(m("Y-3225", "12 MHz"), ["C9002"]); assert.deepEqual(m("Y-3225", "8 MHz"), []);
});

test("« Rendre achetable » fills what nobody chose, says what is left, and the order then reads it", () => {
  const b = { ...emptyBoard("BUY"), parts: [{ ref: "R1", comp: "R-0603", value: "10 kΩ", at: [5, 5] }, { ref: "R2", comp: "R-0603", value: "33 kΩ", at: [10, 5] }, { ref: "C1", comp: "C-0603", value: "100 nF", at: [15, 5], mpn: "MINE-1" },
    { ref: "C2", comp: "C-0603", value: "1 µF", at: [20, 5] }, { ref: "TP1", comp: "TP-1.0", at: [25, 5] }], nets: [{ name: "+24V", class: "power", voltage: 24, pins: ["C2.1"] }] };
  const plan = buyPlan(b, LIBRARY);
  assert.deepEqual(plan.set.map((x) => [x.ref, x.line.lcsc]), [["R1", "C25804"], ["C2", "C15849"]]);
  assert.deepEqual(plan.left.map((x) => x.ref).sort(), ["C1", "R2"], "C1 has an MPN of its own that no line carries ; R2's value is not read");
  applyBuyPlan(b, plan);
  assert.deepEqual([b.parts[0].mpn, b.parts[0].lcsc, b.parts[0].jlc], ["0603WAF1002T5E", "C25804", "basic"]);
  assert.equal(b.parts[2].mpn, "MINE-1"); assert.equal(b.parts[2].lcsc, undefined, "a choice is never overwritten");
  const c = buyCheck(b, LIBRARY);
  assert.deepEqual(c.counts, { lines: 4, ok: 2, missing: 2, basic: 2, extended: 0, unknown: 0 });
  const r = orderReady(b, LIBRARY);
  assert.ok(r.items.some((x) => x.level === "error" && /sans référence du fabricant \(MPN\) : R2/.test(x.text)));
});

test("the class JLCPCB of a part stays when its block is built again", () => {
  const b = emptyBoard("BLK"), id = addBlock(b, "led", { color: "rouge" });
  const d = b.parts.find((p) => p.local === "D"); d.lcsc = "C2286"; d.jlc = "basic";
  rebuildBlock(b, id, { color: "rouge", i: 3 });
  const again = b.parts.find((p) => p.local === "D");
  assert.deepEqual([again.lcsc, again.jlc], ["C2286", "basic"]);
});
