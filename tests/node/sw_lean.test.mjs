/* The lean path of the Logiciel (JP, 27 novembre 2026 : « lean tout ce qui n'est pas des requis, interfaces HW, fonctions… des tests logiciels
   embarqués HIL virtuels » ; choix par menu : « Alléger le parcours d'abord »).   node --test tests/node/sw_lean.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LEAN, LEAN_KEYS, EXPERT_KEYS, navKeys, interfacesOf, leanStates, V_TO_LEAN } from "../../web/js/sw/sw_lean.js";
import { runCampaign, campaignRun, findingsCsv, findingsMd, playMission } from "../../web/js/sw/sw_campaign.js";
import { isMarked } from "../../web/js/core/brand.js";
import { stairOf, downOf, aiTargetOf } from "../../web/js/core/stairs.js";
import { campaignMissions } from "../../web/js/sw/sw_req_missions.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("six steps for everyone — Exigences · Interfaces · Missions · Banc HIL · Constats · Export — the V and the detailed design at the Expert level", () => {
  assert.deepEqual(LEAN.map((s) => s.title), ["Exigences", "Interfaces", "Missions", "Banc HIL", "Constats", "Export"]);
  assert.deepEqual(navKeys("novice"), ["lreq", "swio", "swmis", "swsim", "swfind", "swrel"]); assert.deepEqual(navKeys("intermediate"), navKeys("novice"));
  assert.deepEqual(navKeys("expert"), [...LEAN_KEYS, ...EXPERT_KEYS]); for (const s of LEAN) assert.ok(s.says && s.icon && s.color && s.en, s.key);
  for (const k of Object.values(V_TO_LEAN)) assert.ok(LEAN.some((s) => s.key === k), k);
  for (const [f, key] of [["sw_io.js", "swio"], ["sw_missions.js", "swmis"], ["sw_findings.js", "swfind"]]) { assert.match(read(`web/js/modules/${f}`), new RegExp(`key: "${key}"`)); assert.match(read("web/js/main.js"), new RegExp(`modules/${f}`)); }
  const p = { software: [{ id: "S" }], boards: [] };
  assert.equal(stairOf("swio", [], p).hash, "#/lreq"); assert.equal(stairOf("swfind", [], p).hash, "#/swmis"); assert.deepEqual(downOf("swmis", [], p).map((x) => x.hash), ["#/swsim", "#/swfind"]);
  assert.equal(aiTargetOf("swfind", [], p).key, "sw:design");
});
