/* The screws of a bolted joint, put in place in one click (core/mech_place.js) : one in each hole of side A, its head on the far face (or in its
   counterbore, or flush when countersunk), its shank Concentric with the hole — built by the real kernel, solved, counted once in the bill of
   materials, and taken away again. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solveLevels, hardware, bom, autoMate } from "../../web/js/core/assembly_logic.js";
import { screwPlan, applyScrews, dropScrews, ownJoint } from "../../web/js/core/mech_place.js";
import { matPoint, matDir } from "../../web/js/cad/vec.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
/* a part as the worker gives it : its bodies with their meshes (faces and edges), its facts and interfaces */
async function make(spec) { const K = await kernel(), b = buildPart(K, spec); b.bodies = b.bodies.map((x) => ({ ...x, mesh: K.tessellate(x.shape), shape: undefined })); return b; }
const lid0 = (head) => ({ dw: "part/1", id: "LID", name: "Couvercle", material: "AL6061-T6", process: "cnc", features: [{ op: "box", size: [60, 40, 6] }],
  interfaces: [{ id: "IF1", type: "bolt_pattern", key: "k", side: "A", face: "-Z", at: [30, 20], level: 0, params: { screw: "M3", pattern: { type: "rect", nx: 2, ny: 2, dx: 44, dy: 24 } }, opts: { head, depth: "through" } }] });
const base = { dw: "part/1", id: "BASE", name: "Socle", material: "AL6061-T6", process: "cnc", features: [{ op: "box", size: [80, 60, 20] }],
  interfaces: [{ id: "IF1", type: "bolt_pattern", key: "k", side: "B", face: "+Z", at: [40, 30], params: { screw: "M3", pattern: { type: "rect", nx: 2, ny: 2, dx: 44, dy: 24 } }, opts: { thread: "tapped" } }] };

const lid = lid0;
async function setup(head) {
  const built = { LID: await make(lid(head)), BASE: await make(base) }, project = { parts: [lid(head), base], assemblies: [{ id: "A", instances: [{ id: "socle", part: "BASE", fixed: true }, { id: "couv", part: "LID" }], mates: [] }] };
  const doc = project.assemblies[0]; autoMate(doc, built); assert.equal(doc.mates.length, 1, "the lid on the base by its bolt pattern");
  return { built, project, doc, find: () => null };
}

test("screws : one in each hole, its head on the top of the lid, its shank in the hole and down into the base — and counted once", async () => {
  const { built, project, doc, find } = await setup("none"), s0 = solveLevels(doc, built, find), plan = screwPlan(doc, s0.asm, s0.sol, built, "M1", project.parts);
  assert.ok(!plan.why, plan.why); assert.deepEqual([plan.id, plan.points.length, plan.family], ["ISO4762-M3x12", 4, "iso4762"], "6 mm clamped + 1,5 d of thread : 12 mm");
  assert.equal(hardware(doc, built).find((h) => h.kind === "screw").qty, 4, "before : four screws as hardware");
  const r = applyScrews(project, "A", plan, "M1"); assert.equal(r.ids.length, 4); assert.equal(r.mates.length, 8); assert.ok(project.parts.some((p) => p.id === "ISO4762-M3x12" && p.process === "purchased"));
  built["ISO4762-M3x12"] = await make(project.parts.find((p) => p.id === "ISO4762-M3x12"));
  const s = solveLevels(doc, built, find).sol;
  assert.ok(s.geo.rows.every((x) => x.state === "ok"), JSON.stringify(s.geo.rows.filter((x) => x.state !== "ok")));
  for (const iid of r.ids) {
    const M = s.placements[iid], under = matPoint(M, [0, 0, 0]), down = matDir(M, [0, 0, -1]);
    near(under[2], 26, 1e-4, "the face under the head on the top of the lid (20 + 6)"); near(down[2], -1, 1e-6, "the shank down"); near(matPoint(M, [0, 0, -12])[2], 14, 1e-4, "its end 6 mm into the base");
    assert.ok([[18, 18], [62, 18], [18, 42], [62, 42]].some(([x, y]) => Math.abs(under[0] - x) < 1e-4 && Math.abs(under[1] - y) < 1e-4), `in a hole : ${under.map((v) => v.toFixed(3))}`);
    assert.equal(s.geo.units[iid].dof.free, 1, "it only turns about its axis");
  }
  assert.ok(!hardware(doc, built).some((h) => h.kind === "screw"), "after : no screw left in the hardware");
  const line = bom(project, doc, built).find((x) => x.id === "ISO4762-M3x12"); assert.equal(line.qty, 4); assert.equal(line.process, "purchased");
  const scr = doc.instances.find((i) => i.id === r.ids[0]); assert.ok(ownJoint(scr, { id: "socle" }) && ownJoint(scr, { id: "couv" }) && !ownJoint(scr, { id: "autre" }), "its thread in its own tapped hole is not an interference");
  assert.ok(screwPlan(doc, s0.asm, s0.sol, built, "M1").why, "put once");
  assert.equal(dropScrews(doc, "M1"), 4); assert.equal(doc.instances.length, 2); assert.equal((doc.geomates || []).length, 0); assert.equal(hardware(doc, built).find((h) => h.kind === "screw").qty, 4, "back to hardware");
});

test("screws : in a counterbore the head goes down into it ; countersunk, it is flush — the counterbore and the countersink cut on the face of the head, nothing of the screw in the lid", async () => {
  const K = await kernel();
  for (const [head, id, top] of [["cbore", "ISO4762-M3x8", 26 - 3.4 + 3], ["csink", "ISO10642-M3x12", 26]]) {
    const { built, project, doc, find } = await setup(head), s0 = solveLevels(doc, built, find), plan = screwPlan(doc, s0.asm, s0.sol, built, "M1", project.parts);
    assert.ok(!plan.why, `${head} : ${plan.why}`); assert.equal(plan.id, id, `${head} : the screw of the joint`);
    applyScrews(project, "A", plan, "M1"); built[id] = await make(project.parts.find((p) => p.id === id));
    const s = solveLevels(doc, built, find).sol, M = s.placements.vis1;
    near(matPoint(M, [0, 0, head === "csink" ? 0 : 3])[2], top, 1e-3, `${head} : the top of the head`);
    const lid = buildPart(K, lid0(head)), screw = buildPart(K, project.parts.find((p) => p.id === id)), Ml = s.placements.couv;
    const v = K.props(K.common(K.transform(lid.bodies[0].shape, Ml), K.transform(screw.bodies[0].shape, M))).volume || 0;
    assert.ok(v < 1e-3, `${head} : the screw shares ${v} mm³ with the lid — its seat is cut on the face of the head`);
  }
});
