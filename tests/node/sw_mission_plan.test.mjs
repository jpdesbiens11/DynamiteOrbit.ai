/* The plan of the missions (JP, 27 novembre 2026 : « déplacées et réordonnées… classées de fonctionnelle vers performance puis par safety / corner
   case / malfunction… les tags des requis dans le graph temporel du profil de mission… disable / enable… un niveau de difficulté — une priorité de
   conception, du plus facile au plus difficile »).   node --test tests/node/sw_mission_plan.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASSES, LEVELS, applyPlan, moveMission, nudgeMission, setOff, setLevel, confirmLevels, sortByLevel, profileSeries, tagLines, BENCH_KEYS, benchLinks, linkBench, dropMission, replaceBench } from "../../web/js/sw/sw_mission_plan.js";
import { usageProfiles, CHARGE_PHASES } from "../../web/js/sw/sw_pack.js";
import { campaignMissions, missionSig } from "../../web/js/sw/sw_req_missions.js";
import { runCampaign } from "../../web/js/sw/sw_campaign.js";
import { readCandidate, loopPrompt } from "../../web/js/sw/sw_loop.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const ids = (L, cls) => L.filter((m) => m.cls === cls).map((m) => m.id);

test("the AI loop's instruction lists what fails from the easiest mission ; wiring : the Missions screen drags, switches, sets the difficulty and draws the graph", () => {
  const C = { profiles: [{ id: "a", name: "A", level: 4 }, { id: "b", name: "B", level: 1 }], rows: [
    { key: "R1", n: 0, text: "R1", req: { statement: "un" }, by: { a: "fail" }, overall: "fail", oracle: { kind: "bound" } }, { key: "R2", n: 0, text: "R2", req: { statement: "deux" }, by: { b: "fail" }, overall: "fail", oracle: { kind: "bound" } }] };
  const P = loopPrompt({ reqs: null }, { objects: [] }, C); assert.ok(P.indexOf("- R2") < P.indexOf("- R1"), "the easiest first"); assert.match(P, /B \(difficulté 1\)/);
  const m = read("web/js/modules/sw_missions.js"); for (const w of [/dragstart/, /moveMission/, /nudgeMission/, /onOff\(/, /setLevel/, /sortByLevel/, /missionGraph\(/, /data-sw-start/]) assert.match(m, w);
  assert.match(read("web/js/modules/sw_mission_graph.js"), /swg-tag/); assert.match(read("web/js/modules/sw_findings.js"), /swf2-lv/); assert.match(read("web/js/modules/sw_lean_ui.js"), /missionPlan/, "the list follows the plan");
});
