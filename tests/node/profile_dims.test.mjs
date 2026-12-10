/* Every distance a profile or a fixed-size cut defines is dimensioned on the drawing (JP, 10 décembre 2026 : « attention aux cotes de dimension pour
   coter toutes les distances, ton exemple de support à vélo n'a pas toutes les cotes internes des crochets ») : draw/profile_dims.js — every corner
   of a polygon located by ordinates from the datum edges, the radii and the diameters by a grouped leader, a run of notches by one note.
   node --test tests/node/profile_dims.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { profileDims } from "../../web/js/draw/profile_dims.js";
import { dimensionList } from "../../web/js/draw/dim_model.js";
import { bikeHook, gamepadStand } from "../../web/js/demo/demo_maker.js";
import { fretJig, fretPositions, JIG } from "../../web/js/demo/demo_maker_wood.js";

const bbOf = (pts, depth) => [Math.min(...pts.map((p) => p[0])), 0, Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), depth, Math.max(...pts.map((p) => p[1]))];

test("every corner of the hook's profile is located : each X and each Z between the datum edges, the radii and the screw holes", () => {
  const s = bikeHook(), poly = s.features[0].profile.poly, built = { bbox: bbOf(poly, 25) }, D = profileDims(s, built);
  const xs = D.filter((d) => d.on === "front" && d.dir === "h").map((d) => d.value), zs = D.filter((d) => d.on === "front" && d.dir === "v").map((d) => d.value);
  assert.deepEqual(xs, [8, 20, 36, 68]); assert.deepEqual(zs, [22, 40, 58, 70, 82]);
  for (const [x, z] of poly) { assert.ok(x === 0 || x === 78 || xs.includes(x), `x ${x}`); assert.ok(z === 0 || z === 120 || zs.includes(z), `z ${z}`); }
  assert.ok(D.some((d) => d.text === "3× R 3"), "the three inside radii, one note");
  assert.ok(D.some((d) => d.on === "right" && /2× Ø 5\.5 THRU/.test(d.text)), "the two screw holes");
  assert.deepEqual(D.filter((d) => d.on === "right" && d.dir === "v").map((d) => d.value), [11, 106], "their heights");
});

test("the stand and the fret template : nothing left undimensioned ; the notches at the frets, their size once", () => {
  const s = gamepadStand(), poly = s.features[0].profile.poly, D = profileDims(s, { bbox: bbOf(poly, 40) });
  const xs = new Set(D.filter((d) => d.dir === "h").map((d) => d.value)), zs = new Set(D.filter((d) => d.dir === "v").map((d) => d.value));
  for (const [x, z] of poly) { assert.ok(x === 0 || x === 110 || xs.has(x), `x ${x}`); assert.ok(z === 0 || z === 210 || zs.has(z), `z ${z}`); }
  const j = fretJig(), len = j.features[0].profile.rect[2], J = profileDims(j, { bbox: [0, 0, 0, len, JIG.W, JIG.t] });
  const ord = J.filter((d) => d.on === "top" && d.dir === "h").map((d) => d.value);
  fretPositions(JIG.L, JIG.frets).forEach((p) => assert.ok(ord.some((v) => Math.abs(v - (JIG.X0 + p)) < 0.006), `fret at ${p}`));
  assert.ok(J.some((d) => d.text === "23× 1 × 6"), "the notches : one note for their size");
  const all = dimensionList(j, { bbox: [0, 0, 0, len, JIG.W, JIG.t], interfaces: [], facts: { holes: [] } }); assert.ok(all.filter((d) => d.kind === "ordinate").length >= 23, "they enter the dimension list");
});

test("the drawing draws them in rows of ordinate dimensions, outside the views", () => {
  const pd = readFileSync(new URL("../../web/js/draw/part_drawing.js", import.meta.url), "utf8");
  assert.match(pd, /ordinateRow\(sheet, \{ dir, row/); assert.match(pd, /ord\("front", "v"\)/);
});
