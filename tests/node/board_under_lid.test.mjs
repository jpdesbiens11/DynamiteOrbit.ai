// The Rover's lid on 6 December 2026, played here on FICTIONAL parts (no project of a user enters this repository) : what v0.335.0 adds
// to the fixes of v0.330.0 to v0.334.0. 3. the overlay made a part lands on its marking — its place and its turn kept — mated by the face
// that receives it ; 4. an empty parameter that falls back to its default is said. (1, the twin's pattern on its -Z face, and 2, a bolt
// pattern clocked by the joint : tests/node/twin_mount.test.mjs, pattern_clock.test.mjs ; 5, a through-hole part on both faces :
// pcba_place_tht.test.mjs.)
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { matPoint } from "../../web/js/cad/vec.js";
import { solve, autoMate } from "../../web/js/core/assembly_logic.js";
import { jointHealth } from "../../web/js/core/joint_health.js";
import { overlayPart, overlaySeat, ledOverlay, markingCorners } from "../../web/js/core/marking.js";
import { buildBlock } from "../../web/js/pcba/blocks.js";
import { paramProblems, blockSheet } from "../../web/js/pcba/block_sheet.js";

const near = (a, b, tol = 0.01) => Math.hypot(...a.map((v, k) => v - b[k])) < tol;

/* a box of 80 × 50 × 10 that carries an overlay, laid on a face, turned : made a part, mated by its key, it must land on its marking */
const HOST = (on, turn) => ({ dw: "part/1", id: "HOST", name: "Couvercle d'essai", material: "PC", features: [{ op: "box", id: "corps", size: [80, 50, 10], at: [0, 0, 0] }], marking: [ledOverlay("M2", { on, turn })] });

test("3 · the overlay made a part lands on its marking — its place and its turn kept — mated by the face that receives it", async () => {
  const K = await kernel();
  for (const [p, n, turn] of [[[30, 20, 10], [0, 0, 1], 30], [[50, 25, 10], [0, 0, 1], 90], [[40, 0, 5], [0, -1, 0], 180], [[0, 25, 5], [-1, 0, 0], 270], [[40, 25, 0], [0, 0, -1], 0]]) {
    const host = HOST({ p, n }, turn), m = host.marking[0], o = overlayPart(m, "OVL-1"), seat = overlaySeat(m, host), t = o.params.t.value;
    assert.equal(seat.key, o.interfaces[0].key); assert.equal(seat.side, "B"); assert.deepEqual(seat.params, o.interfaces[0].params, "the same bond : the joint says the same thing");
    host.interfaces = [seat];
    const built = { HOST: buildPart(K, host), "OVL-1": buildPart(K, o) }, asm = { id: "A", instances: [{ id: "h", part: "HOST", fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "f", part: "OVL-1" }], mates: [] };
    assert.ok(!(built.HOST.errors || []).length, (built.HOST.errors || []).join(" "));
    assert.equal(autoMate(asm, built).length, 1, "the overlay finds the face that receives it by its key"); const sol = solve(asm, built);
    const want = markingCorners(m).map((c) => c.map((v, i) => v + n[i] * t)), got = markingCorners(o.marking[0]).map((c) => matPoint(sol.placements.f, c));
    want.forEach((w, k) => assert.ok(near(w, got[k], 0.01), `face ${n}, turned ${turn}° : the print of the overlay at ${got[k].map((v) => v.toFixed(2))}, over its marking at ${w.map((v) => v.toFixed(2))}`));
    assert.equal(jointHealth(asm, built)[0].state, "ok", jointHealth(asm, built)[0].notes.join(" "));
  }
  assert.equal(overlaySeat(ledOverlay("M2", {})), null, "a marking not laid : nothing to receive it");
  K.flush();
});

test("4 · the test block : an empty « nets » is no test point, never the default in silence ; any other empty parameter is said", () => {
  const none = buildBlock("test", { nets: "" }); assert.equal(none.parts.filter((p) => /^TP/.test(p.id)).length, 0, "no test point"); assert.equal(none.parts.filter((p) => /^FID/.test(p.id)).length, 3, "the fiducials stay");
  assert.equal(buildBlock("test", {}).parts.filter((p) => /^TP/.test(p.id)).length, 3, "not given : the default nets");
  assert.deepEqual(paramProblems("test", { nets: "" }), [], "held : « none »"); assert.ok(blockSheet("test").params.find((p) => p.key === "nets").empty, "the sheet an AI reads says an empty text is a value");
  const [fid] = paramProblems("test", { fiducials: "" }); assert.match(fid.text, /fiducials est vide : le gabarit retient sa valeur d'office, 3/);
  const [nm] = paramProblems("din", { name: "" }); assert.match(nm.text, /name est vide .* ENTREE — donnez la valeur voulue/);
});
