/* Step 3 of the bench of the pack (JP, 28 novembre 2026, par menu : « En étapes, maquette d'abord », 1 → 2 → 3 ; JP, 29 novembre 2026 : « passe à
   l'étape 3 ») : the mission profiles of the Banc HIL played in « En marche » on the boards of the table, with the states band.
   node --test tests/node/lab_mission.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { benchMissions, missionStart, missionStep, missionVerdict, statesBand } from "../../web/js/pcba/lab_mission.js";
import { fieldDevices, fieldForce, setFieldOn } from "../../web/js/pcba/lab_field.js";
import { liveStart, liveForce, liveSet } from "../../web/js/sw/sw_live.js";
import { playMission } from "../../web/js/sw/sw_campaign.js";
import { missionOutcome } from "../../web/js/sw/sw_req_missions.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const play = (d, m, hold) => { const L = liveStart(d, 10), M = missionStart(m.p); while (!M.done) missionStep(L, M, 120000, hold); return { L, M }; };

test("wiring : « En marche » plays the mission with the boards' inputs, draws the states band and says the verdict ; the news and the docs say it", async () => {
  const s = read("web/js/modules/elab_system.js"), b = read("web/js/modules/elab_mission.js");
  assert.match(s, /missionStep\(st\.L, st\.M, 200 \* st\.speed, \(\) => inputs\(s, d\)\)/, "before each slice, the boards give back their inputs");
  assert.match(s, /ms\[pl\.wake\] !== 0/); assert.match(s, /b\.lost \|\| st\.F\.silent \|\| ms\[pl\.lost\]/); assert.match(s, /const SPEEDS = \[1, 10, 60, 180\]/);
  assert.match(s, /\.\.\.missionBar\(missions\(\)/); assert.match(s, /drawMissionBand\(g, /); assert.match(s, /missionSection\(\{ m: /);
  assert.match(b, /"data-sys-band": ""/); assert.match(b, /data-sys-verdict/); assert.match(b, /le constat n'est donc pas celui du Banc HIL/);
  const { NEWS } = await import("../../web/js/core/whats_new.js"); assert.ok(NEWS.some((n) => n.id === "bench-mission" && n.where === "#/elab/table"));
  assert.match(read("docs/LABO.md"), /## 1 septies\. Les mission profiles du Banc HIL, joués sur les cartes/);
});
