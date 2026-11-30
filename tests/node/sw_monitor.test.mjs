/* The monitoring of a battery module (demande de JP, 24 novembre 2026) : the status lamp green · yellow · red, the extreme cases of the usage
   profile — the contactor open about 2 s, the buzzer, the coolant pump —, and the monitoring dashboard read from the software.
   node --test tests/node/sw_monitor.test.mjs */
import test from "node:test";
import { coverage, limitProfiles } from "../../web/js/sw/sw_pack.js";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { KINDS } from "../../web/js/sw/sw_objects.js";
import { LIB, requirement } from "../../web/js/sw/sw_c.js";
import { LIBRARY } from "../../web/js/sw/sw_blocks.js";
import { DEVICES } from "../../web/js/sw/sw_devices.js";
import { problems } from "../../web/js/sw/sw_design.js";
import { playProfile, profileOf, profilesOf, expandProfile } from "../../web/js/sw/sw_story.js";
import { profileTxt, parseProfileTxt, profilePrompt } from "../../web/js/sw/sw_profiles.js";
import { monitorOf, monitorRead } from "../../web/js/sw/sw_monitor.js";
import { liveStart, liveStep } from "../../web/js/sw/sw_live.js";

test("the screens : the bubble under the storyline, « Suivant », the window and its sound", () => {
  const read = (f) => readFileSync(new URL(`../../web/js/modules/${f}`, import.meta.url), "utf8");
  assert.match(read("sw_story_ui.js"), /swStoryNext/); assert.match(read("sw_story_ui.js"), /data-sw-profiles/); assert.match(read("sw_profile_bank.js"), /Ajouter à la banque/); assert.match(read("sw.js"), /\[story\.line\] : \[\]\), \.\.\.\(mission && !mission\.full \? \[mission\.halt\] : \[\]\), \.\.\.\(story \? \[story\.bubble\]/, "the line of the profile, the banner of a limit, then the bubble");
  assert.match(read("sw_monitor_ui.js"), /Fenêtre à part/); assert.match(read("sw_sound.js"), /createOscillator/);
});
