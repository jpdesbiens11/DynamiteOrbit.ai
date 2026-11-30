/* The requirements of the customer aligned with Orbit's (JP, 28 novembre 2026 : « les requis complets de DynamiteAgile ne sont pas encore gelés,
   on peut les influencer selon nos findings… mettre les requirements d'Orbit (mec, HW, SW) directement à côté des requis initiaux du client »).
   node --test tests/node/req_align.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { alignProposals, applyProposal, dismissProposal, orbitCandidates, addOrbit, alignState, nextOrbitId, isOrbit } from "../../web/js/core/req_align.js";
import { makeReqs, readAgile, toAgileCsv, keyOf, fromSoftware, forDiscipline } from "../../web/js/core/reqs.js";
import { oraclesFor } from "../../web/js/core/req_oracle.js";
import { reqOracles } from "../../web/js/sw/sw_req_missions.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
const WHEN = "2026-11-28T12:00:00Z";

test("the screens : the button in each Exigences page, the window, the Orbit badge, its sheet", () => {
  const page = read("web/js/modules/reqs_page.js"), ui = read("web/js/modules/reqs_align_ui.js");
  assert.match(page, /alignButton\(swDesign\)/); assert.match(page, /data-rq-orbit/); assert.match(page, /alignState\(L, swDesign\(\)\)/, "the guide says what waits");
  assert.match(ui, /"data-rq-align"/); assert.match(ui, /store\.commit\(`Exigences : \$\{label\}`/, "each click one undoable step"); assert.match(ui, /DISCIPLINES\.map/, "by discipline, with its colour");
  assert.match(read("web/index.html"), /href="css\/reqs_align\.css"/);
});
