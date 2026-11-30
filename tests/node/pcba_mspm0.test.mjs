/* The TI MSPM0G3507 in LQFP48 : its part and its mcu block (a PCBA review, 29 novembre 2026 ; JP, par menu : one MCU family on the boards of a project).
   The pin of each number is the one read in SLASEX6C, table 6-2 ; the supply is the datasheet's (p. 76). */
import test from "node:test";
import assert from "node:assert/strict";
import { PARTS } from "../../web/js/pcba/library_parts.js";
import { buildBlock } from "../../web/js/pcba/blocks.js";

const part = (id) => PARTS.find((p) => p.id === id), pinsOf = (id) => part(id).pins.map((p) => String(p.name || p).split(":")[0]);

test("the MSPM0G3507 part : 48 pins, as SLASEX6C table 6-2 gives them", () => {
  const pins = pinsOf("U-MCU-MSPM0-LQFP48");
  assert.equal(pins.length, 48);
  const at = (n) => pins[n - 1];
  assert.deepEqual([at(1), at(2), at(4), at(6), at(7), at(11), at(12), at(27), at(28), at(33), at(34), at(35), at(48)],
    ["PA0", "PA1", "NRST", "VDD", "VSS", "OSC_IN", "OSC_OUT", "PA12", "PA13", "PA18", "SWDIO", "SWCLK", "VCORE"]);
  assert.equal(new Set(pins).size, 48, "each pin once");
});

test("the mcu block, part mspm0g3507 : VCORE 470 nF, NRST 47 kΩ + 10 nF, PA18 held low, CAN-FD on PA12 / PA13", () => {
  const b = buildBlock("mcu", { pins: 48, xtal: 8, vdd: 3.3, part: "mspm0g3507", cl: 12 }), p = (id) => b.parts.find((x) => x.id === id);
  assert.equal(p("U").comp, "U-MCU-MSPM0-LQFP48"); assert.equal(p("U").value, "MSPM0G3507SPTR");
  assert.equal(p("CC").value, "470 nF"); assert.equal(p("RR").value, "47 kΩ"); assert.equal(p("CR").value, "10 nF"); assert.equal(p("RBSL").value, "10 kΩ");
  const net = (n) => b.nets.find((x) => x.name === n);
  assert.ok(net("VCORE").pins.includes("U.VCORE") && net("BSL").pins.includes("U.PA18") && net("GND").pins.includes("RBSL.2"));
  const port = (n) => b.ports[n];
  assert.equal(port("CAN_TX").pin, "U.PA12"); assert.equal(port("CAN_RX").pin, "U.PA13"); assert.equal(port("UART_TX").pin, "U.PA10"); assert.equal(port("RS485_DE").pin, "U.PB2");
  assert.deepEqual([port("PWM_A").pin, port("PWM_B").pin, port("IMU_INT").pin], ["U.PA15", "U.PA16", "U.PA17"], "TIMA1_C0 and TIMA1_C1 (SLASEX6C table 6-2 p. 11), a wake-capable input for an IMU — the Rover, v0.284.0");
  assert.ok(!p("U").nc.some((x) => ["PA15", "PA16", "PA17"].includes(x)), "a pin with a function is not marked unconnected");
  assert.equal(p("CX1").value, "18 pF", "2 × (12 − 3) pF");
  assert.ok(!b.parts.some((x) => /BOOT/.test(x.desc || "")), "no BOOT0 on this MCU");
});
