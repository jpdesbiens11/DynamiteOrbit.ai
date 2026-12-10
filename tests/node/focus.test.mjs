/* The artefact one works on follows from screen to screen (core/focus.js ; JP, 10 décembre 2026 : « les modules si on se promène d'un à l'autre
   reste sur le projet précédent et ne font pas le switch ») : what an address names is kept, and the links of the top bar name it. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { focusOf, noteFocus, hashFor } from "../../web/js/core/focus.js";

const HAS = { part: (id) => ["P1", "P 2"].includes(id), assembly: (id) => ["A1"].includes(id), board: (id) => ["B1"].includes(id) };

test("an address says what it shows : a part, an assembly, a board — in the way each screen writes it", () => {
  assert.deepEqual(focusOf("#/parts/P1"), { part: "P1" }); assert.deepEqual(focusOf("#/assembly/A1"), { assembly: "A1" });
  assert.deepEqual(focusOf("#/drawings/asm/A1"), { assembly: "A1" }); assert.deepEqual(focusOf("#/drawings/P1"), { part: "P1" });
  assert.deepEqual(focusOf("#/creepage/board/B1"), { board: "B1" }); assert.deepEqual(focusOf("#/pcba/B1"), { board: "B1" });
  assert.deepEqual(focusOf("#/buy/asm%3AA1"), { assembly: "A1" }); assert.deepEqual(focusOf("#/parts"), {}); assert.deepEqual(focusOf("#/dfx/regles"), {});
  assert.deepEqual(noteFocus({}, "#/fea/A1", HAS), { assembly: "A1", last: "assembly" }, "a simulation of an assembly");
});

test("the bar follows : open a part, then an assembly — each screen opens what it takes, the last one where both fit", () => {
  let f = noteFocus({}, "#/parts/P%202", HAS);
  assert.equal(hashFor("drawings", f, HAS), "#/drawings/P%202"); assert.equal(hashFor("fea", f, HAS), "#/fea/P%202"); assert.equal(hashFor("assembly", f, HAS), "#/assembly");
  f = noteFocus(f, "#/assembly/A1", HAS);
  assert.equal(hashFor("parts", f, HAS), "#/parts/P%202", "the part stays the part"); assert.equal(hashFor("drawings", f, HAS), "#/drawings/asm/A1", "the drawing of the last one opened");
  assert.equal(hashFor("render", f, HAS), "#/render/A1"); assert.equal(hashFor("creepage", f, HAS), "#/creepage/A1"); assert.equal(hashFor("buy", f, HAS), "#/buy/asm%3AA1");
  f = noteFocus(f, "#/pcba/B1", HAS); assert.equal(hashFor("elab", f, HAS), "#/elab/B1"); assert.equal(hashFor("creepage", f, HAS), "#/creepage/board/B1");
  assert.equal(hashFor("dfx", f, HAS), "#/dfx", "a screen that takes no artefact keeps its own address");
  assert.equal(hashFor("parts", { part: "GONE", last: "part" }, HAS), "#/parts", "something taken away is not named");
});

test("the top bar names the focus on its tiles and the tabs of the Bricoleur ; another project starts empty", () => {
  const app = readFileSync(new URL("../../web/js/core/app.js", import.meta.url), "utf8");
  assert.match(app, /href: barHash\(k\)/); assert.match(app, /maker-tab"\)\.forEach\(\(t\) => \{ t\.href = barHash/); assert.match(app, /app\.focusOf !== pid/);
});
