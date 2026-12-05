/* v0.290.0 — boards of any outline : round, polygon, the profile of the mechanical part (pcba/outline.js, pcba/twin.js, pcba/place.js).
   The case that asked for it : a disc of Ø 50 mm with three M2.5 holes on R 21, whose part gave no board (boardFromPart returned null). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { boardFromPart, inheritFromPart, twinPart, syncTwins } from "../../web/js/pcba/twin.js";
import { outlineFromProfile, roundOutline, setShape, shapeOf, isShaped, notRectangular, panelNote, areaIn, OUTLINE_TOL } from "../../web/js/pcba/outline.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { floorplan, placeParts, placementProblems } from "../../web/js/pcba/place.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { boxGap, polyArea } from "../../web/js/pcba/geom2d.js";
import { fabPackage } from "../../web/js/pcba/fabfiles.js";
import { orderNotes, orderReady } from "../../web/js/pcba/order_jlc.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { LIB, smallBoard } from "./pcba_fixture.mjs";
import { boardIsoScene } from "../../web/js/pcba/board_iso.js";

const R21 = [0, 120, 240].map((a) => [21 * Math.cos(a * Math.PI / 180), 21 * Math.sin(a * Math.PI / 180)]);
const disc = () => ({ dw: "part/1", id: "DISC-PCB", name: "Carte ronde", family: "pcb", process: "pcb", material: "FR4", params: {}, interfaces: [],
  pcb: { outline: { circle: [0, 0, 50] }, t: 1.6, holes: [{ at: R21, d: 2.7 }], components: [], zones: [], nets: {} } });
const near = (a, b, tol = 0.011) => Math.abs(a - b) <= tol;
/** smallBoard's parts and nets on another outline : nothing placed, no zone, no hole but those given. */
function onOutline(outline, holes, size) {
  const b = smallBoard(); b.board.outline = outline; b.board.size = size; b.board.r = 0; b.board.shape = "poly"; b.board.holes = holes;
  for (const p of b.parts) { delete p.at; delete p.fixed; delete p.rot; }
  for (const k of b.blocks) delete k.zone;
  return b;
}

test("boardFromPart : a disc of Ø 50 gives a 50 × 50 box, every point on R 25 ± 0.05, the three holes moved with it", () => {
  const m = boardFromPart(disc());
  assert.ok(m, "a part with a profile gives a board (it gave null before v0.290.0)");
  assert.deepEqual(m.size, [50, 50]); assert.equal(m.r, 0); assert.equal(m.shape, "part"); assert.deepEqual(m.origin, [-25, -25]);
  assert.ok(m.outline.length >= 24, `${m.outline.length} vertices`);
  for (const p of m.outline) assert.ok(Math.abs(Math.hypot(p[0] - 25, p[1] - 25) - 25) <= OUTLINE_TOL, `vertex ${p} at R ${Math.hypot(p[0] - 25, p[1] - 25)}`);
  const xs = m.outline.map((p) => p[0]), ys = m.outline.map((p) => p[1]);
  assert.deepEqual([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], [0, 0, 50, 50], "the bounding box starts at (0, 0)");
  assert.ok(polyArea(m.outline) > 0, "counter-clockwise");
  /* the largest gap between a chord and the arc : r (1 - cos(θ/2)) ≤ 0.05 */
  for (let i = 0; i < m.outline.length; i++) { const a = m.outline[i], b = m.outline[(i + 1) % m.outline.length], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; assert.ok(25 - Math.hypot(mid[0] - 25, mid[1] - 25) <= OUTLINE_TOL + 1e-3); }
  assert.equal(m.holes.length, 3);
  R21.forEach((q, i) => { assert.ok(near(m.holes[i].at[0], q[0] + 25) && near(m.holes[i].at[1], q[1] + 25), `hole ${i + 1} at ${m.holes[i].at}`); assert.equal(m.holes[i].d, 2.7); });
});

test("boardFromPart : the holes of a bolt-pattern interface move too ; a small round hole of the profile is drilled, a large one is a cut-out", () => {
  const p = disc(); p.pcb.holes = []; p.interfaces = [{ id: "IF1", type: "bolt_pattern", at: [0, 0], params: { screw: "M2.5", pattern: { type: "points", pts: R21 } } }];
  const m = boardFromPart(p);
  assert.equal(m.holes.length, 3); assert.ok(near(m.holes[0].at[0], 46) && near(m.holes[0].at[1], 25));
  p.pcb.outline = { outer: { circle: [0, 0, 50] }, holes: [{ circle: [0, 0, 3] }, { rect: [-15, -4, 8, 8] }] };
  const n = boardFromPart(p);
  assert.ok(n.holes.some((h) => near(h.at[0], 25) && near(h.at[1], 25) && h.d === 3), "Ø 3 : a drilled hole (NPTH)");
  assert.equal(n.cutouts.length, 1); assert.equal(n.cutouts[0].kind, "cutout");
  assert.deepEqual(n.cutouts[0].pts.map((q) => q.join(",")).sort(), ["10,21", "10,29", "18,21", "18,29"]);
  assert.ok(polyArea(n.cutouts[0].pts) < 0, "a cut-out turns clockwise");
  assert.match(n.notes.join(" "), /découpe/);
});

test("inheritFromPart : the outline comes with the part, and goes when the part is back to size + r", () => {
  const b = emptyBoard("CTB", "Carte ronde"), p = disc();
  assert.equal(inheritFromPart(b, p), true);
  assert.equal(b.board.shape, "part"); assert.equal(shapeOf(b.board), "part"); assert.ok(isShaped(b.board)); assert.deepEqual(b.board.size, [50, 50]); assert.deepEqual(b.board.origin, [-25, -25]);
  const R = resolveBoard(b, LIB); assert.deepEqual(R.bbox, [0, 0, 50, 50]); assert.ok(near(R.w, 50) && near(R.h, 50));
  assert.equal(inheritFromPart(b, p), false, "nothing changed : false");
  p.pcb = { size: [40, 30], r: 2, t: 1.6, holes: [] };
  assert.equal(inheritFromPart(b, p), true);
  assert.equal(b.board.outline, undefined); assert.equal(b.board.origin, undefined); assert.equal(b.board.shape, "part", "still « comme la pièce » : a rectangle read from it");
  assert.deepEqual(b.board.size, [40, 30]); assert.equal(b.board.r, 2);
});

test("the twin of a shaped board is its polygon, never a rectangle — and it follows the board", () => {
  const b = smallBoard(); setShape(b.board, "round", 60); b.board.holes = R21.map((q) => ({ at: [q[0] + 30, q[1] + 30], d: 2.7, land: 5, kind: "mount" }));
  for (const p of b.parts) p.at = [p.at[0] + 10, p.at[1] + 15];
  const tw = twinPart(b, LIB);
  assert.ok(tw.pcb.outline && tw.pcb.outline.poly, "an outline (poly)"); assert.equal(tw.pcb.size, undefined, "no rectangle");
  assert.deepEqual(boardFromPart(tw).size, [60, 60]);
  const proj = { parts: [], boards: [b] }; syncTwins(proj, LIB);
  const part = proj.parts[0]; assert.equal(b.part, part.id); assert.ok(part.pcb.outline.poly && !part.pcb.size);
  setShape(b.board, "round", 70); syncTwins(proj, LIB, b.id);
  assert.deepEqual(boardFromPart(part).size, [70, 70], "the twin follows a new diameter");
  setShape(b.board, "rect"); syncTwins(proj, LIB, b.id);
  assert.equal(part.pcb.outline, undefined, "back to a rectangle : the polygon it had given goes"); assert.deepEqual(part.pcb.size, [70, 70]);
  /* a part's own profile is never overwritten by a board */
  const own = disc(), c = emptyBoard("C2", "x"); inheritFromPart(c, own); c.parts = b.parts.map((p) => ({ ...p })); c.nets = b.nets;
  const proj2 = { parts: [own], boards: [c] }; syncTwins(proj2, LIB); assert.deepEqual(own.pcb.outline, { circle: [0, 0, 50] });
  assert.ok(near(own.pcb.components[0].at[0], c.parts.find((p) => p.ref === own.pcb.components[0].ref).at[0] - 25), "components go back to the part's coordinates (origin)");
});

test("an L-shaped board : the outline is kept, and automatic placement puts nothing in the notch of the L", () => {
  const L = [[0, 0], [50, 0], [50, 20], [25, 20], [25, 40], [0, 40]], notch = [25, 20, 50, 40];
  const b = onOutline(L, [{ at: [4, 4], d: 3.2, land: 6, kind: "mount" }, { at: [46, 4], d: 3.2, land: 6, kind: "mount" }, { at: [4, 36], d: 3.2, land: 6, kind: "mount" }], [50, 40]);
  const R = resolveBoard(b, LIB); assert.deepEqual(R.outline, L); assert.ok(R.shaped); assert.ok(notRectangular(b.board));
  const fp = floorplan(b, LIB);
  for (const z of fp.zones) { const r = [z.zone[0], z.zone[1], z.zone[0] + z.zone[2], z.zone[1] + z.zone[3]]; assert.ok(areaIn(L, [], r) > 0.5 * z.zone[2] * z.zone[3], `zone of ${z.block} lies mostly on the board`); }
  const res = placeParts(b, LIB);
  assert.deepEqual(res.failed, [], res.notes.join(" "));
  for (const p of resolveBoard(b, LIB).parts) {
    const k = p.box, inNotch = k[2] > notch[0] + 1e-6 && k[3] > notch[1] + 1e-6;
    assert.ok(!inNotch, `${p.ref} courtyard ${k} in the notch`);
    assert.ok(boxGap(k, L) >= 1 - 1e-6, `${p.ref} at least 1 mm from the outline`);
  }
  assert.deepEqual(placementProblems(b, LIB).filter((x) => /dépasse/.test(x.message)), []);
});

test("a disc of Ø 50 : place() then the DRC → no PCBA-05 ; a part forced into a corner of the box → PCBA-05", () => {
  const b = onOutline(roundOutline(50), R21.map((q) => ({ at: [q[0] + 25, q[1] + 25], d: 2.7, land: 5, kind: "mount" })), [50, 50]); b.board.shape = "round";
  floorplan(b, LIB); const res = placeParts(b, LIB);
  assert.deepEqual(res.failed, [], res.notes.join(" "));
  const d = checkBoard(b, LIB);
  assert.deepEqual(d.findings.filter((f) => f.rule === "PCBA-05").map((f) => f.message), []);
  assert.deepEqual(d.findings.filter((f) => f.rule === "PCBA-21" || f.rule === "PCBA-22").map((f) => f.message), []);
  b.parts.find((p) => p.ref === "R1").at = [2, 2];
  const e = checkBoard(b, LIB);
  assert.ok(e.findings.some((f) => f.rule === "PCBA-05" && f.refs.includes("R1")), "copper of R1 off the disc");
  assert.ok(e.findings.some((f) => f.rule === "PCBA-21" && /R1/.test(f.message)), "R1 off the board");
  assert.ok(placementProblems(b, LIB).some((x) => x.refs.includes("R1") && /dépasse/.test(x.message)));
});

test("fabrication : the outline file is the polygon and its cut-outs ; the box is the billed size ; a panel needs rails and tabs", () => {
  const b = smallBoard(); setShape(b.board, "round", 50); b.board.cutouts = [{ kind: "cutout", pts: [[20, 23], [20, 27], [30, 27], [30, 23]] }];
  b.board.holes = R21.map((q) => ({ at: [q[0] + 25, q[1] + 25], d: 2.7, land: 5, kind: "mount" }));
  const pk = fabPackage(b, LIB), gko = pk.files.find((f) => /\.GKO$/.test(f.name)).text, draws = gko.split("\n").filter((l) => /D01\*$/.test(l)).length;
  assert.equal(draws, b.board.outline.length + 4, "one stroke per side of the outline and of the cut-out");
  assert.deepEqual(pk.stats.size, [50, 50]);
  assert.match(pk.files.find((f) => f.key === "notes").text, /rectangle englobant/);
  assert.match(pk.files.find((f) => f.key === "notes").text, /languettes sécables/);
  const notes = orderNotes(b, LIB); assert.match(notes, /Size: 50\.00 x 50\.00 mm \(bounding box/); assert.match(notes, /mouse bites/);
  assert.ok(orderReady(b, LIB).items.some((x) => x.level === "warn" && /non rectangulaire/.test(x.text)));
  assert.equal(panelNote(smallBoard().board), null, "a rectangle : no note");
  /* the cut-out is an edge : copper may not enter it */
  const R = resolveBoard(b, LIB); assert.equal(R.cutouts.length, 1);
  b.parts.find((p) => p.ref === "R1").at = [25, 25];
  assert.ok(checkBoard(b, LIB).findings.some((f) => f.rule === "PCBA-05" && f.refs.includes("R1")));
});

test("round trip .dwiz : the board and its twin keep their outline", () => {
  const b = smallBoard(); setShape(b.board, "poly", [[0, 0], [50, 0], [50, 20], [25, 20], [25, 40], [0, 40]]); b.board.cutouts = [{ kind: "cutout", pts: [[5, 5], [5, 10], [10, 10], [10, 5]] }];
  const tw = twinPart(b, LIB), back = fromDwiz(toDwiz([b, tw]));
  const bb = back.find((d) => d.id === b.id), tb = back.find((d) => d.id === tw.id);
  assert.deepEqual(bb.board.outline, b.board.outline); assert.deepEqual(bb.board.cutouts, b.board.cutouts); assert.equal(bb.board.shape, "poly");
  assert.deepEqual(tb.pcb.outline, tw.pcb.outline);
  const m = boardFromPart(tb); assert.deepEqual(m.outline, b.board.outline); assert.equal(m.cutouts.length, 1);
});

test("size + r : unchanged — no outline, no shape, the same rectangle", () => {
  const b = smallBoard(); assert.equal(isShaped(b.board), false); assert.equal(shapeOf(b.board), "rect");
  const R = resolveBoard(b, LIB); assert.equal(R.shaped, false); assert.deepEqual(R.cutouts, []); assert.deepEqual(R.bbox, [0, 0, 40, 30]);
  const p = { id: "P", family: "pcb", params: {}, interfaces: [], pcb: { size: [40, 30], r: 1, t: 1.6, holes: [] } }, m = boardFromPart(p);
  assert.deepEqual(m, { size: [40, 30], r: 1, t: 1.6, holes: [] });
  assert.equal(twinPart(b, LIB).pcb.outline, undefined); assert.deepEqual(twinPart(b, LIB).pcb.size, [40, 30]);
  /* the workaround that stood before : a square with r = D / 2 still makes a disc-like outline */
  const q = emptyBoard("Q"); q.board.size = [50, 50]; q.board.r = 25; assert.ok(near(resolveBoard(q, LIB).w, 50));
  setShape(q.board, "rect"); assert.deepEqual(q.board.size, [50, 50]);
});

test("the screen : the Shape menu, the vertices, read-only width and height", async () => {
  const { readFileSync } = await import("node:fs"), src = readFileSync(new URL("../../web/js/modules/pcba_steps.js", import.meta.url), "utf8");
  assert.match(src, /field\("Forme"/); assert.match(src, /data-board-shape/); assert.match(src, /data-board-vertices/); assert.match(src, /Diamètre \(mm\)/);
  assert.match(src, /readOnly: true/);
});

test("isolation of a board alone : the laminate of a shaped board has its cut-outs open", () => {
  const b = smallBoard(); b.board.holes = []; setShape(b.board, "poly", [[0, 0], [40, 0], [40, 30], [0, 30]]); b.board.cutouts = [{ kind: "cutout", pts: [[2, 2], [2, 6], [8, 6], [8, 2]] }];
  const lam = boardIsoScene(b, LIB).bodies[0];
  let v = 0; for (let i = 0; i < lam.idx.length; i += 3) { const p = [0, 1, 2].map((k) => [lam.pos[3 * lam.idx[i + k]], lam.pos[3 * lam.idx[i + k] + 1], lam.pos[3 * lam.idx[i + k] + 2]]); v += (p[0][0] * (p[1][1] * p[2][2] - p[1][2] * p[2][1]) - p[0][1] * (p[1][0] * p[2][2] - p[1][2] * p[2][0]) + p[0][2] * (p[1][0] * p[2][1] - p[1][1] * p[2][0])) / 6; }
  assert.ok(Math.abs(v - (40 * 30 - 6 * 4) * 1.6) < 1e-2, `laminate volume ${v}`);
});
