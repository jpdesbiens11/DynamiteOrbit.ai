/* The clocking of a bolted joint : a keyed pattern fits at one turn, its holes compared where they fall in the joint ; the twin of a
   board writes its holes in the frame of its interface (the face −Z mirrors y). */
import test from "node:test";
import assert from "node:assert/strict";
import { clockOf, clockedMate, turnsOnto } from "../../web/js/core/pattern_clock.js";
import { jointHealth } from "../../web/js/core/joint_health.js";
import { solve } from "../../web/js/core/assembly_logic.js";
import { compileInterface, interfaceFrame } from "../../web/js/cad/interfaces.js";
import { mountInterface, fixMountFrame, holesOf, boardFromPart } from "../../web/js/pcba/twin.js";
import { matPoint } from "../../web/js/cad/vec.js";

const KEYED = { type: "points", pts: [[-46, 30], [46, 30], [-46, -26], [46, -34]] };      // the four holes of a board, not symmetric
const iface = (side, face, pattern, extra = {}) => { const i = { id: side === "A" ? "IF1" : "IF12", type: "bolt_pattern", key: "k", side, face, at: [0, 0], params: { screw: "M3", pattern }, ...extra }; return { ...i, frame: interfaceFrame(i, 0), opts: {} }; };
const asmOf = (m) => ({ id: "A", instances: [{ id: "i1", part: "P1", fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "i2", part: "P2", placement: { t: [0, 0, 0], r: [0, 0, 0] } }], mates: [{ id: "M1", a: { inst: "i1", iface: "IF1" }, b: { inst: "i2", iface: "IF12" }, linked: true, ...m }] });
const specs = { P1: { material: "FR4" }, P2: { material: "AL6061-T6" } };
/* where each side's holes fall in the assembly */
const world = (built, sol, inst, part) => { const f = built[part].interfaces[0]; return compileInterface(f, 0).features[0].at.map(([x, y]) => matPoint(sol.placements[inst], [x, y, 0])).map((p) => p.map((v) => Math.round(v * 100) / 100)); };
const sameSet = (P, Q) => P.length === Q.length && P.every((p) => Q.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 0.05));

test("a keyed pattern fits at one turn only ; a rectangle at two, a circle of six at six", () => {
  const c = clockOf(iface("A", "-Z", KEYED), iface("B", "-Z", KEYED), {}); assert.deepEqual(c.angles, [0]); assert.ok(c.fits);
  assert.deepEqual(clockOf(iface("A", "+Z", { type: "rect", nx: 2, ny: 2, dx: 40, dy: 30 }), iface("B", "+Z", { type: "rect", nx: 2, ny: 2, dx: 40, dy: 30 })).angles, [0, 180]);
  assert.deepEqual(clockOf(iface("A", "+Z", { type: "circle", n: 6, pcd: 50 }), iface("B", "+Z", { type: "circle", n: 6, pcd: 50 })).angles, [-120, -60, 0, 60, 120, 180]);
  assert.deepEqual(clockOf(iface("A", "+Z", { type: "single" }), iface("B", "+Z", { type: "single" })), { free: true, fits: true }, "one hole on the axis : any turn");
  assert.equal(clockOf({ type: "planar" }, { type: "planar" }), null, "not a bolt pattern : nothing to clock");
  assert.equal(turnsOnto([[1, 0]], [[0, 2]]).length, 0);
});

test("a keyed pattern mated is healthy, and its holes fall on each other in the assembly", () => {
  const built = { P1: { interfaces: [iface("A", "-Z", KEYED)] }, P2: { interfaces: [iface("B", "-Z", KEYED, { opts: { thread: "insert" } })] } }, asm = asmOf({}), sol = solve(asm, built);
  assert.deepEqual(sol.problems, []); assert.deepEqual(jointHealth(asm, built, specs, sol)[0], { id: "M1", state: "ok", notes: [] });
  assert.ok(sameSet(world(built, sol, "i1", "P1"), world(built, sol, "i2", "P2")), "the holes and the inserts at the same points");
});

test("posed turned by 180° the solver corrects it, and says so ; a pattern whose holes no turn brings together is broken", () => {
  const built = { P1: { interfaces: [iface("A", "-Z", KEYED)] }, P2: { interfaces: [iface("B", "-Z", KEYED)] } }, asm = asmOf({ angle: 180 }), sol = solve(asm, built);
  assert.equal(sol.problems.length, 1); assert.equal(sol.problems[0].kind, "clock"); assert.equal(sol.problems[0].to, 0);
  assert.ok(sameSet(world(built, sol, "i1", "P1"), world(built, sol, "i2", "P2")), "placed where the holes meet, not at 180°");
  const h = jointHealth(asm, built, specs, sol)[0]; assert.equal(h.state, "check"); assert.match(h.notes.join(" "), /Le joint dit 180° .* n'entre qu'à 0° ; la pièce est posée à 0°/);
  assert.deepEqual(clockedMate(asm.mates[0], built.P1.interfaces[0], built.P2.interfaces[0]).mate.angle, undefined, "the joint used at 0°");
  /* a rectangle turned by 180° is the same rectangle : nothing to say */
  const R = { type: "rect", nx: 2, ny: 2, dx: 40, dy: 30 }, rb = { P1: { interfaces: [iface("A", "+Z", R)] }, P2: { interfaces: [iface("B", "+Z", R)] } }, ra = asmOf({ angle: 180 });
  assert.deepEqual(solve(ra, rb).problems, []); assert.equal(jointHealth(ra, rb, specs, solve(ra, rb))[0].state, "ok");
  /* the mirror written on one side : no turn fits, and the note says why */
  const mirror = { type: "points", pts: KEYED.pts.map(([u, v]) => [u, -v]) }, mb = { P1: { interfaces: [iface("A", "-Z", KEYED)] }, P2: { interfaces: [iface("B", "-Z", mirror)] } }, ms = solve(asmOf({}), mb);
  assert.equal(ms.problems[0].none, true); const mh = jointHealth(asmOf({}), mb, specs, ms)[0]; assert.equal(mh.state, "broken"); assert.match(mh.notes[0], /Aucune rotation .* l'un est le miroir de l'autre/);
  /* the same pattern written turned by 90° on one side : the joint turned by 90° fits, signatures apart */
  const turned = { type: "points", pts: KEYED.pts.map(([u, v]) => [-v, u]) }, tb = { P1: { interfaces: [iface("A", "-Z", KEYED)] }, P2: { interfaces: [iface("B", "-Z", turned)] } };
  const c = clockOf(tb.P1.interfaces[0], tb.P2.interfaces[0], {}); assert.equal(c.angles.length, 1); assert.equal(jointHealth(asmOf({ angle: c.angles[0] }), tb, specs)[0].state, "ok");
});

test("the twin of a board drills its holes where the board has them, on the face −Z too ; an old twin is put back", () => {
  const board = { id: "B1", name: "B1", board: { size: [100, 72], holes: [[4, 4], [96, 4], [4, 60], [96, 68]].map((at) => ({ at, d: 3.2 })) } }, m = mountInterface(board);
  assert.deepEqual(holesOf(m), [[4, 4], [96, 4], [4, 60], [96, 68]]);
  const part = { id: "B1-PCB", family: "pcb", pcb: { size: [100, 72], t: 1.6, holes: board.board.holes.map((h) => ({ at: h.at, d: h.d })) }, interfaces: [m] };
  assert.equal(boardFromPart(part).holes.length, 4, "one hole, not two : the interface is the holes themselves");
  const old = { ...part, interfaces: [{ ...m, params: { ...m.params, pattern: { type: "points", pts: m.params.pattern.pts.map(([u, v]) => [u, -v]) } } }] };
  assert.equal(boardFromPart(old).holes.length, 8, "the old writing drilled the mirror"); assert.ok(fixMountFrame(old)); assert.deepEqual(old.interfaces[0].params, m.params); assert.equal(fixMountFrame(old), false, "once");
  const sym = { ...part, interfaces: [{ ...m, params: { screw: "M3", pattern: { type: "points", pts: [[-46, -32], [46, -32], [-46, 32], [46, 32]] } }, at: [50, 36] }], pcb: { ...part.pcb, holes: [[4, 4], [96, 4], [4, 68], [96, 68]].map((at) => ({ at, d: 3.2 })) } };
  assert.equal(fixMountFrame(sym), false, "a pattern symmetric in y is left as it is");
});
