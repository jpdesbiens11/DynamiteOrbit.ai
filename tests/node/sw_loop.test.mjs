/* The AI loop of the software (JP, 27 novembre 2026 : « export de toutes les données HIL + prompt → IA → nouvelle version du logiciel importée,
   qui rejoue tous les duty cycles » ; choix par menu : « Boucle IA »).   node --test tests/node/sw_loop.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loopFiles, loopPrompt, readCandidate, compareCampaigns, compareMd, visibleCampaign } from "../../web/js/sw/sw_loop.js";
import { campaignMissions } from "../../web/js/sw/sw_req_missions.js";
import { runCampaign } from "../../web/js/sw/sw_campaign.js";
import { isMarked } from "../../web/js/core/brand.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const answer = (d, fn) => { const x = JSON.parse(JSON.stringify(d)); fn(x); return `Ce que je change.\n\`\`\`json\n${JSON.stringify(x)}\n\`\`\`\n`; };
const set = (x, id, p) => Object.assign(x.objects.find((o) => o.id === id).params, p);

test("the gate : a cell that held and no longer holds is a regression — one, and the version is refused ; a fail that holds now is corrected", () => {
  const C = (by) => ({ profiles: [{ id: "a", name: "A" }, { id: "b", name: "B" }], rows: by.map(([key, a, b, overall]) => ({ key, n: 0, text: key, by: { a, b }, overall })) });
  const before = C([["R1", "fail", "pass", "fail"], ["R2", "pass", "pass", "pass"], ["R3", "none", "none", "none"], ["R4", "uncovered", "uncovered", "uncovered"]]);
  const good = compareCampaigns(before, C([["R1", "pass", "pass", "pass"], ["R2", "pass", "pass", "pass"], ["R3", "none", "pass", "pass"], ["R4", "covered", "uncovered", "uncovered"]]));
  assert.equal(good.accept, true); assert.deepEqual(good.rows.map((r) => r.change), ["fixed", "same", "moved", "same"]); assert.equal(good.fixed, 1);
  const bad = compareCampaigns(before, C([["R1", "pass", "fail", "fail"], ["R2", "pass", "pass", "pass"], ["R3", "fail", "none", "fail"], ["R4", "uncovered", "uncovered", "uncovered"]]));
  assert.equal(bad.accept, false); assert.deepEqual(bad.rows.map((r) => r.change), ["regressed", "same", "regressed", "same"], "R1 : still failing overall, but mission B regressed ; R3 : a new fail");
  assert.ok(isMarked(compareMd(bad)) && /REFUSÉE/.test(compareMd(bad)));
});
