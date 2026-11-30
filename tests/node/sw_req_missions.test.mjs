/* The missions written from the requirements (JP, 27 novembre 2026 : « toutes les missions de l'équipement — les variations in / out que le logiciel
   doit tenir dans les bornes des requis » ; choix par menu : « les missions viennent des requis »).   node --test tests/node/sw_req_missions.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { campaignMissions, missionGaps, projectProfiles, reserveSeed, missionSig, reqOracles, ORIGINS, GAPS, goalOf, goalReached, missionOutcome, QUIET } from "../../web/js/sw/sw_req_missions.js";
import { playMission } from "../../web/js/sw/sw_campaign.js";
import { packStart, packDrive, packStep, packSense, limitProfiles } from "../../web/js/sw/sw_pack.js";
import { PLANT_VARS, profileTxt, parseProfileTxt } from "../../web/js/sw/sw_profiles.js";
import { judge } from "../../web/js/core/req_oracle.js";
import { nominalVerdict, NOMINAL_RULE } from "../../web/js/sw/sw_campaign.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("the judge reads the way the module was going when its contactor cut it off ; the nominal rule : once closed, the contactor stays closed, no Emergency, no Shutdown", () => {
  const line = (t, temp, current, contactor) => ({ t: t * 1000, temp_max: temp, current, contactor, state: contactor ? 1 : 3 });
  const o = { kind: "reaction", if: [{ signal: "temp_max", op: ">", value: 75 }], mode: "discharge", hold: 500, then: { signal: "contactor", is: 0 }, within: 1000 };
  /* the software opens at 75,0 °C : the line past 75 °C has no current — the module was discharging when it was cut off */
  assert.equal(judge(o, [line(1, 74.9, 18, 1), line(2, 75, 18, 1), line(3, 75, 0, 0), line(4, 75.1, 0, 0)]).verdict, "pass");
  assert.equal(judge(o, [line(1, 74, 0, 1), line(2, 76, 0, 1)]).verdict, "none", "at rest, contactor closed : not in discharge");
  const n = (K, st = 0) => K.map((k, i) => ({ t: i * 1000, contactor: k, state: st }));
  assert.equal(nominalVerdict(n([0, 1, 1, 1])), "pass", "it closes at the start"); assert.equal(nominalVerdict(n([0, 1, 0, 1])), "fail"); assert.equal(nominalVerdict(n([0, 1, 1], 2)), "fail"); assert.equal(nominalVerdict(n([0, 0])), "fail", "never closed");
  assert.match(NOMINAL_RULE.statement, /pas une exigence de la liste/);
});

test("wiring : the Missions screen groups by kind and names the requirements ; the bench and the Mission view play a requirement mission ; the findings group their columns", () => {
  const m = read("web/js/modules/sw_missions.js"); assert.match(m, /data-sw-mission-group/); assert.match(m, /missionsOf\(d\)/); assert.match(m, /Restent sur le banc/);
  assert.match(read("web/js/modules/sw_story_ui.js"), /missionsOf\(d\)/); assert.match(read("web/js/modules/sw_mission.js"), /missionsOf\(d\)\.find/);
  const f = read("web/js/modules/sw_findings.js"); assert.match(f, /swf2-og/); assert.match(f, /Règle de la campagne/); assert.match(f, /profiles: P/);
  assert.match(read("web/js/sw/sw_campaign.js"), /profiles: all = campaignMissions\(project, d\)/);
});
