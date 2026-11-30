/* The bench HIL made clear (JP, 28 novembre 2026 : « garde les 3-4 trucs évidents, les autres dans le bas de la marge de gauche, bien ordonnés…
   voir dans un pop-up la configuration matériel du système : cartes, sensors, actuators, d'après la table du Labo »).
   node --test tests/node/sw_hw_config.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BENCH_GROUPS, benchGroups, hwConfig } from "../../web/js/sw/sw_hw_config.js";
import { liveStart } from "../../web/js/sw/sw_live.js";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");

test("wiring : the four on top with « Matériel du système », the others at the bottom of the left pane ; the window draws the system ; its styles are linked", () => {
  const sw = read("web/js/modules/sw.js"); assert.match(sw, /swRack\(bench, design, \{ mode: "key"/); assert.match(sw, /swRack\(bench, design, \{ mode: "groups" \}\)/); assert.match(sw, /openHardware\(store\.project, design\(\)\)/); assert.match(sw, /"data-box": "bench-inputs"/);
  const lab = read("web/js/modules/sw_lab.js"); assert.match(lab, /data-sw-key/); assert.match(lab, /data-sw-bench-group/);
  const ui = read("web/js/modules/sw_hw_ui.js"); for (const w of [/data-sw-hw/, /swhw-block\$\{real \? "" : " virtual"\}/, /#\/elab\/table/]) assert.match(ui, w);
  assert.match(read("web/index.html"), /css\/sw_hil\.css/);
});

test("no button of the platform updates the software of one user's project (JP, 30 novembre 2026)", () => {
  assert.doesNotMatch(read("web/js/modules/sw.js"), /o\.id === "ov_s"|swBmUpdate/); assert.doesNotMatch(read("web/js/modules/sw_balance_ui.js"), /data-bal-stale/);
});
