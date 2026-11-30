/* What a PCBA expert review asks of the blocks and the checks (JP, 28 novembre 2026 : « assure-toi de bien concevoir selon les pratiques de
   l'industrie ») : the rules a review found, held on generic blocks and boards.
   What a review found and what was corrected is held here ; what is not corrected is said in board.review.open.  docs/REVUE_PCBA.md
     node --test tests/node/pcba_expert_review.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { erc } from "../../web/js/pcba/erc.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { libraryOf, emptyBoard } from "../../web/js/pcba/model.js";
import { buildBlock } from "../../web/js/pcba/blocks.js";
import { addBlock } from "../../web/js/pcba/synth.js";
import { blockTests, runTest } from "../../web/js/pcba/lab_bench.js";

const tools = (b) => {
  const parts = new Map(b.parts.map((p) => [p.ref, p])), L = libraryOf(b, LIBRARY), kind = (pin) => (L[parts.get(pin.split(".")[0]).comp] || {}).kind;
  const net = (n) => b.nets.find((x) => x.name === n), at = (pin) => (b.nets.find((n) => n.pins.includes(pin)) || {}).name;
  return { parts, kind, net, at, comp: (pin) => parts.get(pin.split(".")[0]).comp };
};

const val = (o, id) => o.parts.find((p) => p.id === id);
const calc = (o, l) => (o.calc.find((x) => x.label.startsWith(l)) || {}).value;
const meas = (r, l) => r.measures.find((m) => m.label.startsWith(l)).value;

test("the 12 V input stands a jump start : TVS standing off at 24 V, the gate of the PMOS clamped, the reservoir rated for it", () => {
  const was = buildBlock("input_protection", { v: 12, i: 3 }), now = buildBlock("input_protection", { v: 12, i: 3, surge: 24 });
  assert.equal(val(was, "TVS").value, "15 V"); assert.equal(val(was, "DZ"), undefined, "as before, without the option");
  assert.equal(val(now, "TVS").value, "24 V"); assert.ok(val(now, "DZ"), "the gate-source Zener"); assert.match(val(now, "CB").value, /50 V/);
  assert.match(now.calc.map((c) => c.text).join(" "), /ISO 16750-2/); assert.equal(calc(now, "Calibre du fusible"), 5, "1,5 × 3 A → 5 A, what a 1206 fuse holds");
  assert.ok(buildBlock("input_protection", { v: 12, i: 5 }).calc.some((c) => /Boîtier du fusible/.test(c.label)), "past 5 A, the block says the 1206 is too small");
});

test("a CAN termination fitted at one end of the bus only : the footprints are on the board, the parts not fitted (DNP)", () => {
  const o = buildBlock("can", { term: 2 }); for (const id of ["RT1", "RT2", "CT"]) assert.equal(val(o, id).dnp, true, id);
  assert.ok(!buildBlock("can", { term: 1 }).parts.some((p) => p.dnp)); assert.match(o.calc.map((c) => c.text).join(" "), /non montée/);
  const b = emptyBoard("T", "T"); addBlock(b, "can", { term: 2 }); assert.equal(b.parts.filter((p) => p.dnp).length, 3, "the board keeps it");
});

test("a port bound to « NC » leaves its pin not connected — no net of one pin", () => {
  const b = emptyBoard("T", "T"); addBlock(b, "iso_digital", { uart: 1 }, { connect: { INB: "GND", OUTB: "NC" } });
  const u = b.parts.find((p) => p.comp === "U-ISO-SOIC16W"); assert.ok(u.nc.includes("OUTB")); assert.ok(!b.nets.some((n) => n.pins.includes(`${u.ref}.OUTB`)));
  assert.ok(b.nets.find((n) => n.name === "GND").pins.includes(`${u.ref}.INB`));
});

test("the LED resistor follows the forward voltage of the LED bought, written in its value ; a wired input reads high at its lowest voltage", () => {
  const g = buildBlock("led", { v: 3.3, i: 2, color: "verte", vf: 2.1 }); assert.equal(val(g, "R").value, "620 Ω"); assert.match(val(g, "D").value, /Vf 2,1 V/);
  assert.equal(val(buildBlock("led", { v: 3.3, i: 2, color: "verte" }), "R").value, "680 Ω", "as before, without the option");
  const d = buildBlock("din", { vin: 12, vdd: 3.3, vmin: 9 }); assert.equal(val(d, "R1").value, "24 kΩ 1 %");
  assert.ok(calc(d, "Niveau à la tension la plus basse") >= 0.7 * 3.3, `${calc(d, "Niveau à la tension la plus basse")} V at 9 V`);
  assert.equal(val(buildBlock("din", { vin: 12, vdd: 3.3 }), "R1").value, "33 kΩ 1 %", "as before");
});

test("DE held low on the side of the microcontroller ; the I²C bus has its pull-ups", () => {
  const o = buildBlock("iso_digital", { uart: 1, depd: 1 }), n = (name) => o.nets.find((x) => x.name === name).pins;
  assert.ok(n("INB").includes("RDE.1") && n("GND1").includes("RDE.2")); assert.equal(val(buildBlock("iso_digital", { uart: 1 }), "RDE"), undefined);
  const e = buildBlock("eeprom", { pull: 1 }), en = (name) => e.nets.find((x) => x.name === name).pins;
  assert.ok(en("SCL").includes("RSCL.2") && en("SDA").includes("RSDA.2") && en("VDD").includes("RSCL.1"));
});

test("a tap on a busbar : a series resistor bounds the fault current under what the fuse breaks ; a sense tap takes a resistor", () => {
  const p = buildBlock("tap_fuse", { v: 34, i: 0.5, ibreak: 50 }), s = buildBlock("tap_fuse", { v: 34, i: 0.0001 });
  assert.deepEqual(p.parts.map((x) => x.comp), ["F-1206", "R-2512"]); assert.ok(calc(p, "Courant de défaut") <= 25, "half the breaking capacity at most");
  assert.deepEqual(s.parts.map((x) => x.comp), ["R-1206"]); assert.ok(calc(s, "Courant de défaut") < 5, "mA");
  assert.ok(Math.abs(meas(runTest("tap_fuse", "drop", { v: 34, i: 0.5 }), "Chute") - calc(p, "Chute")) < 0.05);
});

test("the squib driver : ARM alone fires nothing, ARM and FIRE fire, the diagnostic stays a thousand times under the no-fire current", () => {
  const o = buildBlock("squib", {}); assert.ok(o.ports.ARM.pool && o.ports.FIRE.pool && o.ports.DIAG.pool, "two outputs and an analog input of the microcontroller");
  assert.ok(calc(o, "Courant de tir") >= 1.4 * 1.2, "all-fire with margin at 9 V"); assert.ok(calc(o, "Courant de diagnostic") < 0.2, "mA, far under the no-fire current");
  assert.deepEqual(blockTests("squib").map((t) => t.id).filter((x) => x !== "power"), ["arm", "fire"]);
  assert.ok(meas(runTest("squib", "arm", {}), "Courant dans") < 0.01); assert.ok(meas(runTest("squib", "fire", {}), "Courant dans") > 1.7);
});

test("the contactor coil clamped ; the gate held low against a pin pulled up at reset ; a bidirectional current sense with its REF", () => {
  const c = buildBlock("load_switch", { v: 12, i: 1, clamp: 24, rpd: 10 }); assert.ok(c.parts.some((p) => p.id === "DZ")); assert.equal(c.parts.find((p) => p.id === "Q").comp, "Q-NMOS-DPAK", "60 V for V + Vclamp");
  assert.ok(calc(c, "Grille au démarrage") < 1); assert.ok(Math.abs(meas(runTest("load_switch", "switch", { v: 12, i: 1, clamp: 24 }), "Pointe") - 36.5) < 2);
  assert.equal(buildBlock("load_switch", { v: 12, i: 1 }).parts.length, 4, "as before, without the options");
  const s = buildBlock("shunt", { ext: 1, imax: 400, gain: 50, bidir: 1, fc: 1000, vdd: 3.3 });
  assert.equal(s.parts.find((p) => p.id === "U").comp, "U-CSA-BI-SOT23-6"); assert.ok(s.nets.find((n) => n.name === "REF").pins.includes("U.REF"));
  assert.ok(Math.abs(calc(s, "Filtre anti-repliement") - 1000) < 100); assert.ok(Math.abs(meas(runTest("shunt", "levels", { ext: 1, imax: 400, gain: 50, bidir: 1, vdd: 3.3 }), "Tension") - (1.65 + calc(s, "Pleine") / 2)) < 0.02);
});
