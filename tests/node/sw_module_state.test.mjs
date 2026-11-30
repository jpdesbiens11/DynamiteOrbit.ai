/* The state machine of a battery module (architecture de JP : « le BMS central juge et agit — état envoyé au véhicule : normal, dératé,
   urgence, arrêt (contactors ouverts) ») : a new kind of object, its step in integers, its C, its sentence — and the software of the module,
   run on its bench, then written in C, compiled and compared, back to back.   node --test tests/node/sw_module_state.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { KINDS } from "../../web/js/sw/sw_objects.js";
import { problems, simulate, events } from "../../web/js/sw/sw_design.js";
import { cFiles, cExpected, requirement } from "../../web/js/sw/sw_c.js";
import { cpuOf } from "../../web/js/sw/sw_cpu.js";

const sure = (d) => ({ ...d, objects: d.objects.map((o) => ({ ...o, sure: KINDS[o.kind].params.map((p) => p.key) })) });
const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("the state of the module : stop on a fault and until a reset ; emergency when the chain is silent, stop when it lasts ; derated while a warning holds", () => {
  const K = KINDS.module_state, c = { t_lost: 500, t_emerg: 1000 }, s = K.init(), run = (i, n = 1) => { let o; for (let k = 0; k < n; k++) o = K.step(s, c, { fault: 0, lost: 0, warn_a: 0, warn_b: 0, reset: 0, ...i }, 10); return o; };
  assert.deepEqual(run({}), { state: 0, close: 1, derate: 0, emergency: 0 }); assert.equal(run({ warn_b: 1 }).state, 1); assert.equal(run({}).state, 0);
  assert.equal(run({ lost: 1 }, 49).state, 0, "490 ms of silence : still normal"); assert.equal(run({ lost: 1 }).state, 2, "500 ms : emergency");
  assert.equal(run({ lost: 1 }, 99).state, 2); const o = run({ lost: 1 }); assert.equal(o.state, 3); assert.equal(o.close, 0, "the emergency lasted 1 s : stop, the contactor opens");
  assert.equal(run({}).state, 3, "the chain speaks again : it stays stopped"); assert.equal(run({ reset: 1 }).state, 0, "a reset with no fault : normal");
  assert.equal(run({ fault: 1 }).state, 3); assert.equal(run({ fault: 1, reset: 1 }).state, 3, "no way out while the fault holds");
});
