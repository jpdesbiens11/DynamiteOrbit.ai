/* Geometric mates (core/geo_mates.js, core/geo_ref.js, core/geo_solve.js) : a face, an edge or a point of each part, the kind deduced from what is
   chosen, the part solved where its mates hold and what they leave free, over-constrained and contradictory said, references found again. */
import test from "node:test";
import assert from "node:assert/strict";
import { refOf, resolveRef, canon, geoOf, refWords, entitiesOf } from "../../web/js/core/geo_ref.js";
import { kindsFor, deduce, residual, measureNow, worldPrim, freeAngle, copyGeoMate, hasAlign, GEO_KINDS } from "../../web/js/core/geo_mates.js";
import { settle, freedom, eigenSym, gauss } from "../../web/js/core/geo_solve.js";
import { solveLevels, nextJoint } from "../../web/js/core/assembly_logic.js";
import { liveAsm, offOf } from "../../web/js/core/asm_live.js";
import { formSub, dissolveSub } from "../../web/js/core/asm_form.js";
import { matPoint, matDir, matFromPlacement } from "../../web/js/cad/vec.js";

const near = (a, b, tol = 1e-6, what = "") => assert.ok(Math.abs(a - b) <= tol, `${what} ${a} ≠ ${b}`);
const nearP = (p, q, tol = 1e-6, what = "") => p.forEach((x, k) => near(x, q[k], tol, what));
/* a part as the kernel gives it : its box, one body, faces and edges in its own frame */
const plane = (n, c, area = 100) => ({ type: "plane", n, o: c, c, area });
const cyl = (o, axis, r, inner, c = o) => ({ type: "cylinder", o, axis, r, inner, c, area: 10 });
const circle = (c, axis, r) => ({ type: "circle", c, axis, r, full: true, len: 2 * Math.PI * r });
const line = (p0, p1) => ({ type: "line", p0, p1, len: Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) });
const part = (bbox, faces, edges = [], facts = {}) => ({ bbox, bodies: [{ name: "main", mesh: { faces, edges } }], interfaces: [], facts, mass: 1, cog: [0, 0, 0] });
/* the base : a slab 100 × 100 × 10, its top at z = 10, a hole Ø 6 through it at (30, 30), with its rim on the top ; a side face +X */
const BASE = part([0, 0, 0, 100, 100, 10], [plane([0, 0, 1], [50, 50, 10], 10000), plane([0, 0, -1], [50, 50, 0], 10000), cyl([30, 30, 0], [0, 0, 1], 3, true, [30, 30, 5]), plane([1, 0, 0], [100, 50, 5], 1000)],
  [circle([30, 30, 10], [0, 0, 1], 3), line([100, 0, 10], [100, 100, 10])], { holes: [{ d: 6, at: [30, 30, 10], axis: [0, 0, -1], source: "f2" }] });
/* the plate : 40 × 30 × 5, its bottom at z = 0 ; the pin : Ø 6 on its axis Z through (0, 0), 20 long, its shoulder circle at z = 0 */
const PLATE = part([0, 0, 0, 40, 30, 5], [plane([0, 0, -1], [20, 15, 0], 1200), plane([0, 0, 1], [20, 15, 5], 1200), plane([-1, 0, 0], [0, 15, 2.5], 150)], [line([0, 0, 0], [0, 30, 0])]);
const PIN = part([-3, -3, 0, 3, 3, 20], [cyl([0, 0, 0], [0, 0, 1], 3, false, [0, 0, 10]), plane([0, 0, -1], [0, 0, 0], 28)], [circle([0, 0, 0], [0, 0, 1], 3)]);
const built = { BASE, PLATE, PIN };
const face = (b, i) => refOf({ kind: "face", face: built[b].bodies[0].mesh.faces[i] }, built[b], "main").ref;
const edge = (b, i) => refOf({ kind: "edge", edge: built[b].bodies[0].mesh.edges[i] }, built[b], "main").ref;
const find = () => null, solved = (a) => solveLevels(a, built, find).sol;
const asm = (geomates, inst = {}) => ({ id: "A", instances: [{ id: "base", part: "BASE", fixed: true }, { id: "plate", part: "PLATE", placement: inst.plate || { t: [200, 10, 40], r: [0, 0, 20] } }, { id: "pin", part: "PIN", placement: inst.pin || { t: [-80, 0, 50], r: [0, 0, 0] } }], mates: [], geomates });

test("geo : what is read of a pick, and the kind deduced from what is chosen", () => {
  assert.equal(geoOf({ kind: "face", face: { type: "plane", n: [0, 0, 1] } }), "plane"); assert.equal(geoOf({ kind: "face", face: { type: "cone" } }), null, "a cone is not read");
  assert.equal(geoOf({ kind: "edge", edge: circle([0, 0, 0], [0, 0, 1], 2) }), "circle"); assert.equal(geoOf({ kind: "vertex", at: [1, 2, 3] }), "point");
  assert.ok(refOf({ kind: "face", face: { type: "torus" } }, BASE, "main").why, "a surface a mate does not read is said");
  assert.equal(deduce("plane", "plane"), "coincident"); assert.equal(deduce("cylinder", "cylinder"), "concentric"); assert.equal(deduce("circle", "circle"), "concentric");
  assert.equal(deduce("point", "plane"), "coincident", "the order of the pick does not matter"); assert.deepEqual(kindsFor("plane", "plane"), ["coincident", "distance", "parallel", "perpendicular", "angle"]);
  assert.deepEqual(kindsFor("point", "point"), ["coincident", "distance"]); assert.equal(deduce("cylinder", "plane"), "perpendicular");
  assert.ok(hasAlign("coincident", "plane", "plane")); assert.ok(!hasAlign("coincident", "plane", "point")); assert.ok(hasAlign("concentric", "cylinder", "cylinder"));
  for (const k of Object.keys(GEO_KINDS)) assert.ok(GEO_KINDS[k].label && GEO_KINDS[k].fr, k);
  nearP(canon([0, 0, -1]), [0, 0, 1]); nearP(canon([-1, 0.2, 0]).map(Math.abs), canon([1, -0.2, 0]).map(Math.abs));
  assert.equal(refWords(face("BASE", 2)), "Cylindre Ø 6 (alésage)"); assert.equal(refWords(edge("BASE", 0)), "Arête circulaire Ø 6");
});

test("geo : what made a face is kept — a hole of a feature, the outermost face of a side — and found again where it now is", () => {
  const hole = face("BASE", 2), top = face("BASE", 0), rim = edge("BASE", 0);
  assert.deepEqual(hole.by, { op: "hole", src: "f2", k: 0 }); assert.equal(top.by.op, "side"); assert.equal(top.by.src, "+Z"); assert.equal(rim.by.op, "hole"); near(rim.by.t, 0);
  assert.equal(resolveRef(hole, BASE).how, "same"); assert.equal(resolveRef(top, BASE).how, "same");
  /* the part built anew : the hole moved to (60, 20), the slab is 14 thick — the references follow what made them */
  const B2 = part([0, 0, 0, 100, 100, 14], [plane([0, 0, -1], [50, 50, 0], 10000), plane([0, 0, 1], [50, 50, 14], 10000), cyl([60, 20, 0], [0, 0, 1], 3, true, [60, 20, 7])],
    [circle([60, 20, 14], [0, 0, 1], 3)], { holes: [{ d: 6, at: [60, 20, 14], axis: [0, 0, -1], source: "f2" }] });
  const h2 = resolveRef(hole, B2), t2 = resolveRef(top, B2), r2 = resolveRef(rim, B2);
  assert.equal(h2.how, "followed"); nearP(h2.prim.o.slice(0, 2), [60, 20]); assert.equal(t2.how, "followed"); near(t2.prim.o[2], 14); assert.equal(r2.how, "followed"); nearP(r2.prim.o, [60, 20, 14]);
  /* without what made it : the nearest of its kind within a few millimetres is « near » (to check), further it is lost */
  const side = face("BASE", 3), B3 = part([0, 0, 0, 101, 100, 10], [plane([1, 0, 0], [101.5, 50, 5], 1000)]);
  assert.equal(side.by && side.by.op, "side"); const s3 = resolveRef({ ...side, by: undefined }, B3); assert.equal(s3.how, "near"); assert.match(s3.why, /à vérifier/);
  assert.equal(resolveRef({ ...side, by: undefined }, part([0, 0, 0, 10, 10, 10], [plane([0, 1, 0], [5, 10, 5])])).how, "lost");
  assert.equal(resolveRef(hole, part([0, 0, 0, 1, 1, 1], [plane([0, 0, 1], [0, 0, 1])])).how, "lost", "no cylinder left");
  assert.ok(entitiesOf(BASE).some((e) => e.kind === "vertex"), "the ends of a straight edge are points");
});

test("geo : the small numbers — Gauss, the eigen values, a settle that keeps what is free", () => {
  nearP(gauss([[2, 1], [1, 3]], [3, 5]), [0.8, 1.4]); assert.equal(gauss([[1, 2], [2, 4]], [1, 2]), null);
  const e = eigenSym([[2, 0, 0], [0, 3, 1], [0, 1, 3]]); assert.deepEqual(e.values.map((x) => Math.round(x * 1e9) / 1e9).sort(), [2, 2, 4]);
  /* one equation : the point (1, 0, 0) of the part on the plane x = 5 — the part slides, it does not turn */
  const res = (T) => [matPoint(T, [1, 0, 0])[0] - 5], s = settle(res, matFromPlacement({ t: [0, 3, 0] }), [0, 3, 0], 10);
  near(matPoint(s.T, [1, 0, 0])[0], 5, 1e-9); nearP(matDir(s.T, [0, 1, 0]), [0, 1, 0], 1e-9, "no turn"); near(s.T[13], 3, 1e-9, "nothing else moved");
  const f = freedom(res, s.T, [0, 3, 0], 10); assert.deepEqual([f.free, f.rot, f.trans], [5, 3, 2]);
});

test("geo : Coincident plane on plane — the plate seated on the base, anti-aligned, and what it leaves free stays where it was", () => {
  const m = { id: "M1", kind: "coincident", a: { inst: "plate", ref: face("PLATE", 0) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: false };
  const s = solved(asm([m])), T = s.placements.plate;
  near(matPoint(T, [20, 15, 0])[2], 10, 1e-6, "the bottom of the plate on the top of the base"); nearP(matDir(T, [0, 0, -1]), [0, 0, -1], 1e-9, "faces touching");
  const T0 = matFromPlacement({ t: [200, 10, 40], r: [0, 0, 20] }); nearP(matPoint(T, [0, 0, 0]).slice(0, 2), matPoint(T0, [0, 0, 0]).slice(0, 2), 1e-6, "it did not slide");
  nearP(matDir(T, [1, 0, 0]), matDir(T0, [1, 0, 0]), 1e-9, "it did not turn about Z");
  assert.equal(s.placedBy.plate, "M1"); assert.ok(!s.floating.includes("plate")); assert.deepEqual(s.geo.rows, [{ id: "M1", state: "ok", notes: [] }]);
  const d = s.geo.units.plate.dof; assert.deepEqual([d.free, d.rot, d.trans], [3, 1, 2]); nearP(d.axis.d.map(Math.abs), [0, 0, 1], 1e-6); assert.equal(d.slides.length, 2);
  nearP(d.axis.o.slice(0, 2), matPoint(T, [20, 15, 2.5]).slice(0, 2), 1e-4, "it turns where it is : about its own middle");
  /* aligned : the plate turns over to face the same way */
  const up = solved(asm([{ ...m, aligned: true }])).placements.plate; nearP(matDir(up, [0, 0, -1]), [0, 0, 1], 1e-6); near(matPoint(up, [20, 15, 0])[2], 10, 1e-6);
  /* placed upside down by hand : it is turned over (a local search could not) */
  const flipped = solved(asm([m], { plate: { t: [150, 0, 60], r: [180, 0, 0] } })).placements.plate; nearP(matDir(flipped, [0, 0, -1]), [0, 0, -1], 1e-6); near(matPoint(flipped, [20, 15, 0])[2], 10, 1e-6);
});

test("geo : Concentric, the pin in the hole ; seated by its shoulder circle on the rim, only the turn about its axis is left", () => {
  const conc = { id: "M2", kind: "concentric", a: { inst: "pin", ref: face("PIN", 0) }, b: { inst: "base", ref: face("BASE", 2) }, aligned: true };
  let s = solved(asm([conc])), T = s.placements.pin; nearP(matPoint(T, [0, 0, 0]).slice(0, 2), [30, 30], 1e-6, "on the axis of the hole");
  let d = s.geo.units.pin.dof; assert.deepEqual([d.free, d.rot, d.trans], [2, 1, 1]); nearP(d.axis.o.slice(0, 2), [30, 30], 1e-6); assert.equal(d.slides.length, 1);
  /* circle on circle : the shoulder on the rim, centres together (Concentric with the two circles in one plane) */
  const seat = { id: "M3", kind: "concentric", a: { inst: "pin", ref: edge("PIN", 0) }, b: { inst: "base", ref: edge("BASE", 0) }, aligned: true, seat: true };
  s = solved(asm([seat])); T = s.placements.pin; nearP(matPoint(T, [0, 0, 0]), [30, 30, 10], 1e-6); d = s.geo.units.pin.dof; assert.deepEqual([d.free, d.rot], [1, 1]);
  /* plane + concentric, the usual pair : nothing said redundant, one turn left */
  const flat = { id: "M4", kind: "coincident", a: { inst: "pin", ref: face("PIN", 1) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: false };
  s = solved(asm([conc, flat])); assert.ok(s.geo.rows.every((r) => r.state === "ok"), JSON.stringify(s.geo.rows)); nearP(matPoint(s.placements.pin, [0, 0, 0]), [30, 30, 10], 1e-6);
  assert.deepEqual([s.geo.units.pin.dof.free, s.geo.units.pin.dof.rot], [1, 1]);
  /* the free turn : the angle the card says, and the part turned by the handle stays held */
  const a0 = freeAngle(s.placements.pin, s.geo.units.pin.dof.axis); assert.ok(Number.isFinite(a0));
});

test("geo : over-constrained, contradictory — said on the mate, never solved in silence", () => {
  const m = { id: "M1", kind: "coincident", a: { inst: "plate", ref: face("PLATE", 0) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: false };
  /* the same mate twice : the second adds nothing */
  let s = solved(asm([m, { ...m, id: "M2" }])); assert.equal(s.geo.rows.find((r) => r.id === "M2").state, "check"); assert.match(s.geo.rows.find((r) => r.id === "M2").notes.join(" "), /redondant/);
  /* the top of the plate ALSO on the top of the base : impossible — the mates say it */
  s = solved(asm([m, { id: "M3", kind: "coincident", a: { inst: "plate", ref: face("PLATE", 1) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: true }]));
  assert.ok(s.geo.rows.some((r) => r.state === "broken" && /ne tient pas/.test(r.notes.join(" "))), JSON.stringify(s.geo.rows));
  /* a mate whose face is gone : broken, the part stays where it was put */
  const lost = { ...m, b: { inst: "base", ref: { ...face("BASE", 0), by: undefined, sig: { n: [0, 1, 0], d: 999, c: [0, 999, 0], area: 1 } } } };
  s = solved(asm([lost])); assert.equal(s.geo.rows[0].state, "broken"); assert.ok(s.floating.includes("plate"));
  /* a mate at Off counts for nothing ; a part at Off takes its mates aside */
  const off = asm([{ ...m, off: true }]); assert.equal(liveAsm(off).geomates.length, 0); assert.ok(solved(off).floating.includes("plate"));
  const a2 = asm([m]); a2.instances[1].off = true; assert.deepEqual(offOf(a2).mates, ["M1"]); assert.equal(liveAsm(a2).geomates.length, 0);
});

test("geo : the other kinds — Distance, Parallel, Perpendicular, Angle, a point on a plane — and their value measured when made", () => {
  const A = face("PLATE", 0), B = face("BASE", 0);
  const T0 = matFromPlacement({ t: [200, 10, 40], r: [0, 0, 20] }), wa = worldPrim("plane", resolveRef(A, PLATE).prim, T0), wb = worldPrim("plane", resolveRef(B, BASE).prim, matFromPlacement({}));
  const mn = measureNow("distance", "plane", wa, "plane", wb); near(mn.value, 30); assert.equal(mn.other, false, "measured along the normal of the first end : the base is 30 mm below the bottom of the plate, which faces down");
  const dist = { id: "M1", kind: "distance", a: { inst: "plate", ref: A }, b: { inst: "base", ref: B }, aligned: false, value: 12, other: false };
  let T = solved(asm([dist])).placements.plate; near(matPoint(T, [20, 15, 0])[2], 22, 1e-6, "12 mm above the base");
  T = solved(asm([{ id: "M1", kind: "perpendicular", a: { inst: "plate", ref: A }, b: { inst: "base", ref: face("BASE", 3) } }])).placements.plate; near(matDir(T, [0, 0, 1])[0], 0, 1e-9);
  T = solved(asm([{ id: "M1", kind: "angle", a: { inst: "plate", ref: A }, b: { inst: "base", ref: B }, aligned: true, value: 30 }])).placements.plate; near(-matDir(T, [0, 0, -1])[2] * -1, Math.cos(Math.PI / 6), 1e-6);
  T = solved(asm([{ id: "M1", kind: "parallel", a: { inst: "plate", ref: A }, b: { inst: "base", ref: B }, aligned: true }], { plate: { t: [0, 0, 70], r: [10, 5, 0] } })).placements.plate; nearP(matDir(T, [0, 0, -1]), [0, 0, 1], 1e-6);
  /* a point on a plane ; a point on a point */
  const pt = refOf({ kind: "vertex", at: [0, 0, 0] }, PLATE, "main").ref;
  T = solved(asm([{ id: "M1", kind: "coincident", a: { inst: "plate", ref: pt }, b: { inst: "base", ref: B } }])).placements.plate; near(matPoint(T, [0, 0, 0])[2], 10, 1e-6);
  const corner = refOf({ kind: "vertex", at: [100, 0, 10] }, BASE, "main").ref, s = solved(asm([{ id: "M1", kind: "coincident", a: { inst: "plate", ref: pt }, b: { inst: "base", ref: corner } }]));
  nearP(matPoint(s.placements.plate, [0, 0, 0]), [100, 0, 10], 1e-6); assert.deepEqual([s.geo.units.plate.dof.free, s.geo.units.plate.dof.rot], [3, 3], "a ball : three turns");
  /* a straight edge on a straight edge */
  T = solved(asm([{ id: "M1", kind: "coincident", a: { inst: "plate", ref: edge("PLATE", 0) }, b: { inst: "base", ref: edge("BASE", 1) }, aligned: true }])).placements.plate;
  near(matPoint(T, [0, 7, 0])[0], 100, 1e-6); near(matPoint(T, [0, 7, 0])[2], 10, 1e-6);
  assert.deepEqual(residual({ kind: "coincident", aligned: false }, "point", { p: [1, 2, 3] }, "point", { p: [1, 2, 3] }, 10), [0, 0, 0]);
});

test("geo : the sequence of numbers, a copy born at Off, the levels — formed and dissolved, the mates follow", () => {
  const m = { id: "M3", kind: "coincident", a: { inst: "plate", ref: face("PLATE", 0) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: false };
  const a = asm([m]); a.mates = [{ id: "M1", a: { inst: "base", iface: "X" }, b: { inst: "pin", iface: "Y" } }]; assert.equal(nextJoint(a), 4, "a geometric mate and a joint never share a number");
  const c = copyGeoMate(m, "M4"); assert.equal(c.off, true); assert.equal(c.id, "M4"); assert.equal(m.off, undefined);
  /* the plate and the pin become a sub-assembly : the mate from the plate to the base names it by its path, and still places it */
  const p = { assemblies: [asm([m, { id: "M5", kind: "concentric", a: { inst: "pin", ref: face("PIN", 0) }, b: { inst: "plate", ref: face("PLATE", 0) }, aligned: true }])] };
  p.assemblies[0].geomates[1] = { id: "M5", kind: "coincident", a: { inst: "pin", ref: face("PIN", 1) }, b: { inst: "plate", ref: face("PLATE", 1) }, aligned: false };
  const r = formSub(p, "A", ["plate", "pin"], { id: "S1" }), top = p.assemblies[0], sub = p.assemblies[1];
  assert.deepEqual(r.inner, ["M5"]); assert.deepEqual(r.across, ["M3"]); assert.equal(sub.geomates.length, 1); assert.equal(top.geomates[0].a.inst, `${r.inst}~plate`);
  const findP = (id) => p.assemblies.find((x) => x.id === id), s = solveLevels(top, built, findP).sol;
  near(matPoint(s.placements[`${r.inst}~plate`], [20, 15, 0])[2], 10, 1e-6, "the block is seated by the mate of its plate"); assert.ok(s.geo.units[r.inst], "the unit placed is the sub-assembly");
  near(matPoint(s.placements[`${r.inst}~pin`], [0, 0, 0])[2], 15, 1e-6, "and the pin on the top of the plate inside it");
  const d = dissolveSub(p, "A", r.inst); assert.equal(d.mates, 1); assert.deepEqual(top.geomates.map((x) => [x.a.inst, x.b.inst]).sort(), [["pin", "plate"], ["plate", "base"]]);
});

test("geo : the handle turns a part about the axis its mates leave free — the angle of the card follows, the mates still hold", async () => {
  const { turnOf, withTurn, applyTurn } = await import("../../web/js/core/asm_turn.js");
  const seat = { id: "M3", kind: "concentric", a: { inst: "pin", ref: edge("PIN", 0) }, b: { inst: "base", ref: edge("BASE", 0) }, aligned: true, seat: true };
  const a = asm([seat]), o = { built, find }, t = turnOf(a, "pin", o);
  assert.equal(t.kind, "geo"); assert.deepEqual(t.mates, ["M3"]); nearP(t.axis.map(Math.abs), [0, 0, 1], 1e-6); nearP(t.centre.slice(0, 2), [30, 30], 1e-6);
  const next = withTurn(a, t, 30), s1 = solveLevels(next, built, find).sol, t1 = turnOf(next, "pin", o);
  near(((t1.angle - t.angle + 540) % 360) - 180, 30, 1e-3, "the number of the card turned by as much"); nearP(matPoint(s1.placements.pin, [0, 0, 0]), [30, 30, 10], 1e-6, "still seated on the rim");
  applyTurn(a, t, -45); const t2 = turnOf(a, "pin", o); near(((t2.angle - t.angle + 540) % 360) - 180, -45, 1e-3);
  /* the plate on the base turns where it is ; a part its mates hold entirely has no handle */
  const flat = { id: "M1", kind: "coincident", a: { inst: "plate", ref: face("PLATE", 0) }, b: { inst: "base", ref: face("BASE", 0) }, aligned: false };
  const tp = turnOf(asm([flat]), "plate", o); assert.equal(tp.kind, "geo"); nearP(tp.axis.map(Math.abs), [0, 0, 1], 1e-6);
  const along = { id: "M6", kind: "coincident", a: { inst: "plate", ref: edge("PLATE", 0) }, b: { inst: "base", ref: edge("BASE", 1) }, aligned: true }, s = solveLevels(asm([flat, along]), built, find).sol;
  assert.deepEqual([s.geo.units.plate.dof.rot, s.geo.units.plate.dof.trans], [0, 1], "seated, and an edge on an edge : it only slides along it");
  assert.equal(turnOf(asm([flat, along]), "plate", o), null, "no free turn left : no ring");
});

test("geo : a reference written by hand names only what makes the face — « the outermost face +Z », « the first hole of f2 »", () => {
  const top = { kind: "face", geo: "plane", by: { op: "side", src: "+Z" } }, hole = { kind: "face", geo: "cylinder", by: { op: "hole", src: "f2", k: 0 } };
  assert.equal(resolveRef(top, BASE).how, "same"); near(resolveRef(top, BASE).prim.o[2], 10); nearP(resolveRef(hole, BASE).prim.o.slice(0, 2), [30, 30]);
  assert.equal(resolveRef({ ...hole, by: { op: "hole", src: "f9", k: 0 } }, BASE).how, "lost"); assert.match(resolveRef({ kind: "face", geo: "plane" }, BASE).why, /ni ce qui la fait/);
  const s = solved(asm([{ id: "M1", kind: "coincident", a: { inst: "plate", ref: { kind: "face", geo: "plane", by: { op: "side", src: "-Z" } } }, b: { inst: "base", ref: top }, aligned: false }]));
  near(matPoint(s.placements.plate, [20, 15, 0])[2], 10, 1e-6, "a mate an AI can write : the bottom of the plate on the top of the base");
  assert.equal(refWords(hole), "Cylindre");
});
