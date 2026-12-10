/* The section brought onto the axis of a cylinder or of a hole (core/section_axis.js), and the toolbar « Coupe X Y Z » (core/viewport.js) — JP,
   10 décembre 2026 : « indiqué coupe et qu'on puisse activer x, y ou z d'un petit bouton poussoir on/off… sélectionner les axes des cylindres et
   trous… on amène la coupe superposée au plan de l'axe ».
   node --test tests/node/section_axis.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { axisCut } from "../../web/js/core/section_axis.js";

test("the plane shown is kept when the axis lies in it ; else the plane that contains the axis ; an oblique axis moves nothing", () => {
  assert.deepEqual(axisCut("y", [1, 0, 0], [4, 12.5, 106]), { axis: "y", coord: 12.5, kept: true }, "a hole along X, cut Y : through its axis");
  assert.deepEqual(axisCut("z", [1, 0, 0], [4, 12.5, 106]), { axis: "z", coord: 106, kept: true });
  const c = axisCut("x", [1, 0, 0], [4, 12.5, 106]); assert.equal(c.kept, false); assert.ok(["y", "z"].includes(c.axis)); assert.equal(c.coord, c.axis === "y" ? 12.5 : 106);
  assert.deepEqual(axisCut("z", [0, 0, -2], [3, 7, 9]), { axis: "x", coord: 3, kept: false }, "a vertical hole under a Z cut : the X plane through it");
  assert.ok(axisCut("x", [1, 1, 0], [0, 0, 0]).why === undefined, "an axis in the Z plane still has a plane");
  assert.ok(axisCut("x", [1, 1, 1], [0, 0, 0]).why, "an oblique axis : said");
});

test("the toolbar : the word « Coupe » and three push buttons, the axis lit under the pointer, a click brings the cut onto it", () => {
  const vp = readFileSync(new URL("../../web/js/core/viewport.js", import.meta.url), "utf8");
  assert.doesNotMatch(vp, /el\("select", \{ "aria-label": "Plan de coupe"/, "no drop-down list any more");
  assert.match(vp, /el\("span", \{ class: "sec-label" \}, "Coupe"\)/); assert.match(vp, /\["x", "y", "z"\]\.map\(\(a\) => el\("button", \{ type: "button", class: "sec-ax", "aria-pressed"/);
  assert.match(vp, /secSel\.value = secSel\.value === a \? "" : a/, "a second press puts the cut away");
  assert.match(vp, /viewer\.faceAxis\(h\)/); assert.match(vp, /addPath\(\[P\(-1\), P\(1\)\], "#ea580c", "sec-axis"/); assert.match(vp, /api\.sectionAt\(c\.axis, c\.coord\)/);
  assert.match(readFileSync(new URL("../../web/js/core/viewer.js", import.meta.url), "utf8"), /faceAxis\(hit\) \{/);
});
