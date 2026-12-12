/* The two modes, one switch (core/modes.js) : every screen of NAV is in the Concepteur, the Bricoleur shows a subset of it, a frozen screen
   is never shown in the Bricoleur, and a screen of the Concepteur opened in the Bricoleur opens with a band — never refused.
   node --test tests/node/modes.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { NAV } from "../../web/js/core/app.js";
import { MODES, DEFAULT_MODE, MAKER_BAR, MAKER_ONLY, FROZEN, shownKeys, navAll, frozenKeys, outOfMode, readMode, writeMode, modeOf } from "../../web/js/core/modes.js";

test("the Concepteur shows every screen of the top bar ; the Bricoleur a subset", () => {
  const all = navAll(NAV), designer = shownKeys("designer", NAV), maker = shownKeys("maker", NAV);
  for (const k of NAV.flatMap((g) => g.keys)) assert.ok(designer.includes(k), `${k} is in the Concepteur`);
  for (const k of maker) assert.ok(all.includes(k) || MAKER_ONLY.includes(k), `${k} of the Bricoleur is a screen of the top bar, or one of its own`);
  assert.ok(maker.length < designer.length / 2, "the bar of the Bricoleur is short");
  assert.deepEqual(MAKER_BAR.map((x) => x.label), ["Atelier", "Pièces", "Assemblage", "Dessins", "ça tient ?", "ça coûte ?", "Fabriquer"]);
});

test("a frozen screen is never shown in the Bricoleur, and the whole Logiciel is frozen", () => {
  const maker = shownKeys("maker", NAV), frozen = frozenKeys(NAV);
  for (const k of FROZEN) assert.ok(navAll(NAV).includes(k), `${k} : a frozen screen exists in NAV`);
  for (const k of NAV.find((g) => g.id === "soft").keys) assert.ok(frozen.includes(k), `${k} : the software is frozen`);
  for (const k of frozen) assert.ok(!maker.includes(k), `${k} is frozen : not in the Bricoleur`);
});

test("Bricoleur by default ; the mode kept by the browser, anything else read as the default", () => {
  assert.equal(DEFAULT_MODE, "maker"); assert.equal(MODES.maker.label, "Bricoleur"); assert.equal(MODES.maker.en, "Bricoleur"); assert.equal(MODES.designer.label, "Concepteur");
  const box = new Map(), S = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => box.set(k, v) };
  assert.equal(readMode(S), "maker"); assert.equal(readMode(null), "maker"); assert.equal(modeOf("expert"), "maker");
  assert.ok(writeMode(S, "designer")); assert.equal(box.get("dw.mode"), "designer"); assert.equal(readMode(S), "designer");
  assert.equal(writeMode(S, "nope"), false); assert.equal(readMode({ getItem: () => { throw new Error("blocked"); } }), "maker");
});

test("a screen out of the Bricoleur opens with a band ; in the Concepteur, never", () => {
  for (const k of navAll(NAV)) assert.equal(outOfMode("designer", k, NAV), null);
  for (const k of shownKeys("maker", NAV)) assert.equal(outOfMode("maker", k, NAV), null, `${k} : in the Bricoleur, no band`);
  for (const k of ["home", "help", "interfaces", "library"]) assert.equal(outOfMode("maker", k, NAV), null, `${k} : reached from anywhere`);
  const pcba = outOfMode("maker", "pcba", NAV); assert.ok(pcba && pcba.frozen && /Concepteur/.test(pcba.text));
  const dfx = outOfMode("maker", "dfx", NAV); assert.ok(dfx && !dfx.frozen);
});

test("no word of a youth science magazine's brand in the application", async () => {
  const { readFileSync, readdirSync, statSync } = await import("node:fs"); const { join } = await import("node:path");
  const root = new URL("../../web/", import.meta.url).pathname, bad = [];
  const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(js|html|css|json)$/.test(f) && /d[ée]brouillard/i.test(readFileSync(p, "utf8"))) bad.push(p); } };
  walk(root); assert.deepEqual(bad, []);
});

test("the memory of a project is shown in the Concepteur only : no button in the bar, no « Reprendre » window in the Bricoleur (JP, 10 décembre 2026)", async () => {
  const { readFileSync } = await import("node:fs"), read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
  assert.match(read("web/js/core/app.js"), /maker \? null : memoryButton\(\)/);
  assert.match(read("web/js/core/memory_ui.js"), /currentMode\(\) !== "maker"\) reprise\(/);
  assert.ok(!shownKeys("maker", NAV).includes("memory") && !shownKeys("maker", NAV).includes("experience"));
});
