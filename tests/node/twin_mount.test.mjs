/* v0.331.0 — the bolt pattern of a board's twin is written in the frame of its −Z face (u = X, v = −Y : cad/vec.js). Before, it was written
   in the part's XY : a keyed, non-symmetric pattern (ASM-12) gave holes in mirror on the twin. The case that showed it : the Rover's lot WP-01,
   iteration 2 « Couvercle N1 » — holes at (4,4) (96,4) (4,60) (96,68) became (4,64) (96,64) (4,8) (96,0), and PCB-01 saw a hole at −1.7 mm from
   the edge. */
import test from "node:test";
import assert from "node:assert/strict";
import { mountInterface, twinPart, boardFromPart } from "../../web/js/pcba/twin.js";
import { compileInterface } from "../../web/js/cad/interfaces.js";
import { buildPart } from "../../web/js/cad/build.js";
import { emptyBoard } from "../../web/js/pcba/model.js";
import { roverBoard } from "../../web/js/demo/demo_rover_board.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { kernel } from "./kernel_helper.mjs";

const KEYED = [[4, 4], [96, 4], [4, 60], [96, 68]];
const keyed = () => { const b = emptyBoard("KEY", "Carte détrompée"); b.board.size = [100, 72]; b.board.holes = KEYED.map((at) => ({ at, d: 3.2 })); return b; };
const sorted = (pts) => pts.map((q) => q.map((v) => Math.round(v * 100) / 100).join(",")).sort();
const placed = (i) => compileInterface(i, 0).features.filter((f) => f.op === "hole").flatMap((f) => f.at);

test("mountInterface : the points of a keyed pattern, compiled on the −Z face, fall on the board's holes — not on their mirror", () => {
  const i = mountInterface(keyed());
  assert.equal(i.face, "-Z"); assert.deepEqual(i.at, [50, 34]);
  assert.deepEqual(i.params.pattern.pts, [[-46, 30], [46, 30], [-46, -26], [46, -34]], "v = −Y : a hole above the centre has a negative v");
  assert.deepEqual(sorted(placed(i)), sorted(KEYED));
});

test("a board whose (0, 0) is not the part's : the pattern still falls on the twin's holes", () => {
  const b = keyed(); b.board.origin = [-50, -36]; const tw = twinPart(b, LIBRARY);
  assert.deepEqual(sorted(placed(tw.interfaces[0])), sorted(tw.pcb.holes.map((h) => h.at)));
});

test("boardFromPart : the holes of a −Z interface are read in its frame — a keyed twin gives back its four holes, no more", () => {
  const tw = twinPart(keyed(), LIBRARY), m = boardFromPart(tw);
  assert.equal(m.holes.length, 4, "the holes of the pcb block and of the interface are the same holes");
  assert.deepEqual(sorted(m.holes.map((h) => h.at)), sorted(KEYED));
  const bare = { ...tw, pcb: { ...tw.pcb, holes: [] } }, n = boardFromPart(bare);       // the holes given by the interface alone
  assert.deepEqual(sorted(n.holes.map((h) => h.at)), sorted(KEYED));
  const turned = { ...bare, interfaces: [{ ...tw.interfaces[0], face: "+Z", params: { ...tw.interfaces[0].params, pattern: { type: "points", pts: KEYED.map(([x, y]) => [x - 50, y - 34]) } } }] };
  assert.deepEqual(sorted(boardFromPart(turned).holes.map((h) => h.at)), sorted(KEYED), "on the +Z face, v = +Y");
  const rot = { ...bare, interfaces: [{ ...tw.interfaces[0], rot: 90, params: { ...tw.interfaces[0].params, pattern: { type: "points", pts: [[10, 0]] } } }] };
  assert.deepEqual(sorted(boardFromPart(rot).holes.map((h) => h.at)), sorted(placed(rot.interfaces[0])), "rot turns the frame as compileInterface does");
});

test("the Rover's symmetric pattern : the same holes as before", () => {
  const B = roverBoard(), i = mountInterface(B), holes = B.board.holes.filter((h) => h.kind !== "via").map((h) => h.at);
  assert.deepEqual(sorted(placed(i)), sorted(holes));
  assert.deepEqual(sorted(i.params.pattern.pts), sorted(holes.map(([x, y]) => [x - i.at[0], y - i.at[1]])), "a pattern symmetric about X : the same set of points");
});

test("built by the kernel : the interface's holes are drilled where the pcb block's holes are", async () => {
  const K = await kernel(), tw = twinPart(keyed(), LIBRARY);
  const d = buildPart(K, tw).interfaces[0].params; assert.equal(d.screw, "M3");
  const withIf = buildPart(K, tw), alone = buildPart(K, { ...tw, interfaces: [] });
  const wide = buildPart(K, { ...tw, interfaces: [], pcb: { ...tw.pcb, holes: tw.pcb.holes.map((h) => ({ ...h, d: placedD(tw) })) } });
  assert.ok(withIf.volume < alone.volume, "the clearance holes are larger than the drilled ones");
  assert.ok(Math.abs(withIf.volume - wide.volume) < 0.5, `the interface drills the same four holes : ${withIf.volume.toFixed(2)} vs ${wide.volume.toFixed(2)} mm³`);
  K.flush();
});
const placedD = (tw) => compileInterface(tw.interfaces[0], 0).features.find((f) => f.op === "hole").d;
