/* PCBA placement: a through-hole part takes room on BOTH faces. Its drilled lands go through the board, so a part on the other face may not sit on
   them (the Rover, lot WP-01 : a regulator placed on top over the pads of a through-hole SWD header fixed on the bottom). */
import test from "node:test";
import assert from "node:assert/strict";
import { placeParts, placementProblems } from "../../web/js/pcba/place.js";
import { resolveBoard, emptyBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";

const overlap = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function board(icAt = null) {
  const b = emptyBoard("THT", "Carte d'essai traversante");
  b.board.size = [30, 24];
  b.blocks = [{ id: "B1", template: "conn", name: "Programmation", params: {}, zone: [8, 6, 14, 12] }];
  b.parts = [{ ref: "J12", comp: "J-SWD-2x05", block: "B1", at: [15, 12], side: "bottom", fixed: true },
    { ref: "U2", comp: "U-LDO-SOT223", block: "B1", ...(icAt ? { at: icAt } : {}) }];
  b.nets = [{ name: "+3V3", class: "power", voltage: 3.3, pins: ["U2.VOUT", "J12.1"] }, { name: "GND", class: "ground", pins: ["U2.GND", "J12.3"] }];
  return b;
}
const drilledLands = (R, ref) => R.parts.find((p) => p.ref === ref).pads.map((i) => R.pads[i]).filter((q) => q.drill > 0).map((q) => [q.x - q.w / 2, q.y - q.h / 2, q.x + q.w / 2, q.y + q.h / 2]);

test("a through-hole header fixed on the bottom keeps the top free over its drilled lands", () => {
  const b = board(), r = placeParts(b, LIBRARY);
  assert.deepEqual(r.failed, []);
  const R = resolveBoard(b, LIBRARY), u2 = R.parts.find((p) => p.ref === "U2"), lands = drilledLands(R, "J12");
  assert.ok(lands.length >= 10, "the SWD header is through-hole");
  assert.equal(u2.side, "top");
  assert.ok(!lands.some((l) => overlap(l, u2.box)), "U2 is not placed on the pads of J12");
  assert.ok(!R.parts.find((p) => p.ref === "U2").pads.some((i) => lands.some((l) => { const q = R.pads[i]; return overlap(l, [q.x - q.w / 2, q.y - q.h / 2, q.x + q.w / 2, q.y + q.h / 2]); })));
  assert.deepEqual(placementProblems(b, LIBRARY).filter((x) => x.refs.length > 1), []);
});

test("placementProblems says a part of the other face set over the drilled lands of a through-hole part", () => {
  const b = board([15, 12]), out = placementProblems(b, LIBRARY).filter((x) => x.refs.includes("J12") && x.refs.includes("U2"));
  assert.equal(out.length, 1); assert.match(out[0].message, /traversantes de J12/);
  // an SMD part on the other face keeps only its own face : two SMD parts back to back are no fault
  const s = board([15, 12]); s.parts[0].comp = "J-SWD-2x05-SMD";
  assert.deepEqual(placementProblems(s, LIBRARY).filter((x) => x.refs.length > 1), []);
  // with keep, a part left over the drilled lands is moved off them
  const k = board([15, 12]); placeParts(k, LIBRARY, { keep: true });
  assert.notDeepEqual(k.parts[1].at, [15, 12]);
  assert.deepEqual(placementProblems(k, LIBRARY).filter((x) => x.refs.length > 1), []);
});
