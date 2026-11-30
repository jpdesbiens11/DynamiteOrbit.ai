/* Step 2 of the bench of the pack (JP, 28 novembre 2026, par menu : « En étapes, maquette d'abord », 1 → 2 → 3 ; JP, 29 novembre 2026 : « passe
   ensuite à l'étape 2 ») : the sensors and the actuators of the system, read from the connectors of the boards on the table, each
   wire to its pin ; unplugged by hand, « En marche » feeds the software what an open wire gives.   node --test tests/node/lab_field.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fieldDevices, fieldLoose, fieldIssues, fieldForce, fieldTaken, setFieldOn, fieldOff, FIELD, FIELD_KINDS, sortField } from "../../web/js/pcba/lab_field.js";
import { tableOf, benchFeeds, putBoard, takeBoard } from "../../web/js/pcba/lab_table.js";
import { liveStart, liveSet, liveStep, liveDrive, liveForce } from "../../web/js/sw/sw_live.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const dev = (p, board, id) => fieldDevices(p).find((d) => d.board === board && d.id === id);

test("wiring : the table draws the devices and their wires, a click unplugs ; « En marche » feeds the software and shows each value ; the guide and the news say it", async () => {
  const t = read("web/js/modules/elab_table.js"), s = read("web/js/modules/elab_system.js"), f = read("web/js/modules/elab_field.js");
  assert.match(t, /grab: "\[data-port\], \[data-cable\], \[data-field\]"/); assert.match(t, /drawFieldTable\(g, devOf\(key\)/); assert.match(t, /benchFeeds\(P\(\), fieldTaken\(P\(\)\)\)/); assert.match(t, /\.\.\.fieldIssues\(P\(\)\)/);
  assert.match(t, /if \(st\.mode !== "run" && !st\.open\)/, "the table : unplugging waits for the set-up to be unlocked ; « En marche » : at any time");
  assert.match(s, /liveForce\(st\.L, set, \{ coil: st\.F\.coil \}\)/); assert.match(s, /b\.lost \|\| st\.F\.silent/); assert.match(s, /drawFieldRun\(g, mine/); assert.match(s, /drawBlockPlugs\(/);
  assert.match(f, /H\$\{lx\} V\$\{p\[1\]\} H\$\{p\[0\]\}/, "each wire climbs in a lane beside the board, none across a card");
  const { NEWS } = await import("../../web/js/core/whats_new.js"); assert.ok(NEWS.some((n) => n.id === "bench-field" && n.where === "#/elab/table"));
  assert.match(read("docs/LABO.md"), /## 1 sexies\. Les sensors et les actuators/);
});
