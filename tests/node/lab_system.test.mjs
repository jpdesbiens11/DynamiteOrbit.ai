/* The two kinds of boards at work on the lab table (JP, 27 novembre 2026 : « 2 pcb types that speak to each other when powered with 12 V and
   do all functions related to HW » ; choix par menu : « Les 2 cartes en marche »).   node --test tests/node/lab_system.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { systemOf, systemPower, railsOf, roundRobin, blockFrame, nodeReadings, benchFromBoards, hwFunctions, chainSlots, systemIssues, FRAME, SYSTEM_GAPS } from "../../web/js/pcba/lab_system.js";
import { setLinkOn, removeLink } from "../../web/js/pcba/lab_table.js";
import { rtuCheck } from "../../web/js/sw/rs485_link.js";
import { tableLinks } from "../../web/js/pcba/lab_table.js";
import { liveStart, liveSet, liveStep, liveDrive } from "../../web/js/sw/sw_live.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("the round-robin : each node frame framed and checked, node 1 opens the cycle, each slot after the frame before it and its silence — the cycle within its period", () => {
  const R = roundRobin(8); assert.equal(R.slots.length, 8); assert.ok(R.fits, `${R.cycle} ms`); assert.ok(Math.abs(R.frame - (FRAME.bytes * 11 / 115200) * 1000) < 1e-9);
  for (let k = 1; k < 8; k++) assert.ok(Math.abs(R.slots[k].t0 - (R.slots[k - 1].t1 + R.gap)) < 1e-9, "after the frame before and its silence");
  assert.equal(roundRobin(8, { baud: 19200 }).fits, false, "too slow : the tool says the cycle does not hold in its period");
  const f = blockFrame(3, { mv: 3712, ntc: new Array(FRAME.ntc).fill(251), bleed: true }); assert.equal(f.length, FRAME.bytes); assert.equal(f[0], 3); assert.equal(f[1], 0x41); assert.ok(rtuCheck(f).ok, "its CRC holds");
  assert.deepEqual([f[2], f[3]], [0x0e, 0x80]); assert.equal(f[20], 1, "balancing ON");
  const r = nodeReadings({ v: [3.7, 3.8], temp: 30.04, bleed: [0, 1] }, 2); assert.deepEqual(r.map((x) => [x.mv, x.ntc[0], x.bleed]), [[3700, 300, false], [3800, 300, true]]);
});
