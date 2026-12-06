/* Four generic blocks of the programme of 5 décembre 2026 (pcba/blocks_more.js) : a USB-C Power Delivery sink, a step-down whose setpoint the
   microcontroller sets, a small SPI display, a rotary encoder — each sized as by hand, each with its lab tests ; their signals find their pins. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, blockParams } from "../../web/js/pcba/blocks.js";
import { runTest, blockTests } from "../../web/js/pcba/lab_bench.js";
import { addBlock } from "../../web/js/pcba/synth.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { pinReport, signalClass } from "../../web/js/pcba/mcu_pins.js";
import { blockSheet } from "../../web/js/pcba/block_sheet.js";

const near = (a, b, rel) => Math.abs(a - b) <= rel * Math.abs(b);
const calc = (id, given, re) => BLOCKS[id].build(blockParams(BLOCKS[id], given)).calc.find((c) => re.test(c.label));
const val = (r, re) => r.measures.find((m) => re.test(m.label)).value;

test("the adjustable step-down : its range is the one asked, the filter resistor counted in the injection path", () => {
  for (const g of [{}, { vin: 30, vmin: 1, vmax: 24, iout: 3 }, { vin: 12, vmin: 1.8, vmax: 5, vdd: 5 }]) {
    const b = BLOCKS.buck_adj.build(blockParams(BLOCKS.buck_adj, g)), P = blockParams(BLOCKS.buck_adj, g), R = (id) => +String(b.parts.find((p) => p.id === id).value).replace(",", ".").replace(/\s*kΩ.*/, "") * 1e3;
    const ri = R("RINJ") + R("RF"), r1 = R("RFB1"), r2 = R("RFB2"), v0 = 0.8 * (1 + r1 / r2);
    assert.ok(near(v0 + (0.8 * r1) / ri, P.vmax, 0.02), `${JSON.stringify(g)} : the highest voltage`);
    assert.ok(near(v0 - ((P.vdd - 0.8) * r1) / ri, P.vmin, 0.05), `${JSON.stringify(g)} : the lowest voltage`);
    assert.ok(b.parts.some((p) => p.id === "UA") && b.ports.ISENSE && b.ports.DAC.suggest === "PWM_VSET");
  }
  assert.ok(calc("buck_adj", {}, /sans consigne/).value > 3 && calc("buck_adj", {}, /sans consigne/).value < 12, "a floating setpoint is said : the output sits between the two ends");
});

test("the lab : the PD sink connects the board on the voltage asked only ; the step-down follows its setpoint ; the display clock ; the encoder in quadrature", () => {
  for (const tpl of ["usb_pd_sink", "buck_adj", "display_spi", "encoder"]) assert.ok(blockTests(tpl).length >= 2, tpl);
  const pd = runTest("usb_pd_sink", "contract"); assert.ok(pd.ok); assert.ok(near(val(pd, /^Tension de sortie/), 12, 0.01)); assert.ok(near(val(pd, /SENSE/), calc("usb_pd_sink", {}, /Mesure/).value, 0.01));
  assert.ok(pd.notes.some((n) => /négociation Power Delivery n'est pas simulée/.test(n)), "what is not simulated is said");
  assert.ok(val(runTest("usb_pd_sink", "refused"), /^Tension de sortie/) < 0.05, "5 V from a charger without PD : nothing gets through");
  assert.ok(val(runTest("usb_pd_sink", "refused", { v: 5 }), /^Tension de sortie/) < 0.05, "5 V asked, 4 V given : nothing either");
  const bk = runTest("buck_adj", "setpoint"); assert.ok(bk.ok); assert.ok(near(val(bk, /consigne à 0/), 12, 0.02)); assert.ok(near(val(bk, /consigne au maximum$/), 3, 0.03)); assert.ok(near(val(bk, /ISENSE/), bk.measures.find((m) => /ISENSE/.test(m.label)).design, 0.05));
  assert.ok(near(val(runTest("buck_adj", "power"), /Tension sur VOUT/), 12, 0.02), "powered with the setpoint tied low : the highest voltage");
  const sp = runTest("display_spi", "clock"); assert.ok(near(val(sp, /Niveau haut/), 3.3, 0.01) && val(sp, /montée/) < 5e-9 && near(val(sp, /Fréquence/), 1e7, 0.01));
  const en = runTest("encoder", "turn"); assert.ok(near(val(en, /Retard de B/), 2.5e-3, 0.02) && near(val(en, /Fréquence/), 100, 0.01));
  const pr = runTest("encoder", "press"); assert.equal(val(pr, /Rebonds au connecteur/), 7); assert.equal(val(pr, /après le filtre/), 1, "the short bounces are gone after the filter");
});

test("on a board : each block's signals get a pin of the microcontroller, its sheet says its ports ; a rail is never a pin", () => {
  const b = emptyBoard("FICT"); addBlock(b, "usb_pd_sink", { v: 12 }); addBlock(b, "buck", { vin: 12, vout: 3.3, iout: 0.5 }); addBlock(b, "mcu", {});
  addBlock(b, "buck_adj", { vin: 12, vmin: 2, vmax: 9 }); addBlock(b, "display_spi", {}); addBlock(b, "encoder", {});
  assert.deepEqual(resolveBoard(b, LIBRARY).problems, []);
  const r = pinReport(b, LIBRARY), at = (n) => (r.rows.find((x) => x.net === n) || {}).pin; assert.deepEqual(r.missing, []);
  for (const n of ["LCD_CS", "LCD_DC", "LCD_RST", "PWM_BL", "PWM_VSET", "SPI_SCK", "SPI_MOSI", "DIN0", "DIN1", "DIN2", "AIN0", "AIN1"]) assert.ok(at(n), n);
  assert.deepEqual(blockSheet("display_spi").ports.map((p) => p.name), ["VCC", "GND", "SCK", "MOSI", "CS", "DC", "RST", "BL"]);
  for (const n of ["+12V_DC", "+24V_EN"]) assert.equal(signalClass(n), null, n);
});
