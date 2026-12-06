/* The pins of the microcontroller for every class of signal (pcba/mcu_pins.js) : beyond the fixed pins of the template, a free pin able to carry
   the signal is allocated and kept ; what no read table allows is said, never guessed. Fictitious boards ; the demonstration boards do not move. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { signalClass, assignPins, pinReport, mcuNets } from "../../web/js/pcba/mcu_pins.js";
import { addBlock, rebuildBlock } from "../../web/js/pcba/synth.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { boardGuide } from "../../web/js/pcba/guide.js";
import { demoBoard } from "../../web/js/demo/demo_pcba.js";
import { roverBoard } from "../../web/js/demo/demo_rover_board.js";

test("the class of a signal, by its name", () => {
  assert.deepEqual(signalClass("CAN2_TX"), { cls: "can", inst: "CAN2", role: "TX" });
  assert.deepEqual(signalClass("UART3_RX"), { cls: "uart", inst: "UART3", role: "RX" });
  assert.deepEqual(signalClass("SPI2_MOSI"), { cls: "spi", inst: "SPI2", role: "MOSI" });
  assert.equal(signalClass("AIN9").cls, "adc"); assert.equal(signalClass("PWM_C").cls, "pwm");
  for (const n of ["DOUT6", "GPIO3", "RELAY_1", "PUMP_EN", "IMU_INT", "LED_FAULT"]) assert.equal(signalClass(n).cls, "gpio", n);
  for (const n of ["+5V", "GND", "CAN_H", "B3_GATE", "VBUS"]) assert.equal(signalClass(n), null, n);
});

/* the case of the project : relays beyond the template's six outputs, one relay command named by the designer, a second CAN */
const crowded = () => { const b = emptyBoard("PINS"); addBlock(b, "mcu", {}); for (let i = 0; i < 7; i++) addBlock(b, "relay", { terminal: 0 }); addBlock(b, "relay", { terminal: 0 }, { connect: { IN: "RELAY_X" } });
  addBlock(b, "can", {}); addBlock(b, "can", {}, { connect: { TXD: "CAN2_TX", RXD: "CAN2_RX", CANH: "CAN2_H", CANL: "CAN2_L" } }); return b; };

test("every signal of the microcontroller gets its pin : CAN, relay commands, GPIO", () => {
  const b = crowded(), r = pinReport(b, LIBRARY), at = (net) => (r.rows.find((x) => x.net === net) || {}).pin;
  assert.deepEqual(r.missing, []);
  assert.equal(at("CAN_TX"), "PA12"); assert.equal(at("CAN2_TX"), "PB9"); assert.equal(at("CAN2_RX"), "PB8");
  assert.ok(at("DOUT6") && at("RELAY_X") && !/^PC1[3-5]$/.test(at("DOUT6")), "a plain output on port A or B first");
  assert.equal(r.rows.find((x) => x.net === "RELAY_X").how, "allocated");
  assert.deepEqual(resolveBoard(b, LIBRARY).problems, []);
  assert.equal(new Set(r.rows.map((x) => x.pin)).size, r.rows.length, "one signal per pin");
  /* kept : the microcontroller built again finds the same pins */
  const before = r.rows.map((x) => `${x.net}:${x.pin}`).sort();
  rebuildBlock(b, b.blocks.find((x) => x.template === "mcu").id, { ...b.blocks[0].params, xtal: 12 });
  assert.deepEqual(pinReport(b, LIBRARY).rows.map((x) => `${x.net}:${x.pin}`).sort(), before);
});

test("a microcontroller whose sheet was read for its fixed pins only : a second CAN is said to have no pin, never guessed", () => {
  const b = emptyBoard("M0"); addBlock(b, "mcu", { part: "mspm0g3507" }); addBlock(b, "can", {}, { connect: { TXD: "CAN2_TX", RXD: "CAN2_RX", CANH: "CAN2_H", CANL: "CAN2_L" } });
  addBlock(b, "relay", { terminal: 0 }, { connect: { IN: "RELAY_X" } });
  const r = pinReport(b, LIBRARY);
  assert.deepEqual(r.missing.map((m) => m.net).sort(), ["CAN2_RX", "CAN2_TX"]);
  assert.ok(r.rows.find((x) => x.net === "RELAY_X" && x.how === "allocated"), "a plain GPIO is any free port pin");
  assert.ok(boardGuide(b).some((g) => g.level === "error" && /signaux sans broche du microcontrôleur \(CAN2_RX CAN, CAN2_TX CAN\)/.test(g.text)));
});

test("the demonstration boards keep their pins : nothing is added to a board whose signals all have theirs", () => {
  for (const b0 of [demoBoard(false), roverBoard()]) { const b = JSON.parse(JSON.stringify(b0)); assert.ok(mcuNets(b).length > 5); assert.deepEqual(assignPins(b, LIBRARY).added, []); }
});
