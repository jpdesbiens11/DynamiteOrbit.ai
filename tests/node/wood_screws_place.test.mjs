/* « Poser les vis » on a joint of wood screws (core/mech_place.js) : on the drawer organizer, the countersunk wood screw of the Quincaillerie
   (the same part number as the hardware of the joint) goes in each lead hole, flush in its countersink, held by two mates — built by the real
   kernel, solved ; the bill of materials, the shopping list and the instructions count each screw once ; « Retirer les vis » takes them away. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solveLevels, hardware, bom } from "../../web/js/core/assembly_logic.js";
import { screwPlan, applyScrews, dropScrews, ownJoint } from "../../web/js/core/mech_place.js";
import { noticeOf } from "../../web/js/core/assembly_notice.js";
import { woodLists } from "../../web/js/core/wood_lists.js";
import { material } from "../../web/js/cad/materials.js";
import { matPoint, matDir } from "../../web/js/cad/vec.js";
import { drawerParts, drawerAsm } from "../../web/js/demo/demo_wood_drawer.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
async function make(K, spec) { const b = buildPart(K, spec); b.bodies = b.bodies.map((x) => ({ ...x, mesh: K.tessellate(x.shape), shape: undefined })); return b; }
const counts = (asm) => { const c = {}; for (const i of asm.instances) c[i.part] = (c[i.part] || 0) + 1; return c; };

test("wood screws : put in the lead holes of the drawer organizer, flush, counted once, taken away again", async () => {
  const K = await kernel(), parts = drawerParts(), project = { parts: parts.slice(), assemblies: [drawerAsm()] }, doc = project.assemblies[0], built = {};
  for (const p of parts) built[p.id] = await make(K, p);
  const before = hardware(doc, built), find = () => null, s0 = solveLevels(doc, built, find);
  const notice0 = noticeOf(s0.asm, built, {});
  const plan = screwPlan(doc, s0.asm, s0.sol, built, "M1", project.parts);
  assert.ok(!plan.why, plan.why); assert.deepEqual([plan.id, plan.points.length, plan.family, plan.size, plan.csk], ["WOODSCREW-4x35", 3, "woodScrew", "4", true], "three Ø4 × 35 under the front");
  const r = applyScrews(project, doc.id, plan, "M1"); assert.equal(r.ids.length, 3);
  const spec = project.parts.find((p) => p.id === "WOODSCREW-4x35"); assert.ok(spec && spec.process === "purchased" && spec.library.mech === "woodScrew", "the wood screw of the Quincaillerie");
  built[spec.id] = await make(K, spec);
  const s = solveLevels(doc, built, find).sol;
  assert.ok(s.geo.rows.every((x) => x.state === "ok"), JSON.stringify(s.geo.rows.filter((x) => x.state !== "ok")));
  for (const iid of r.ids) {
    const M = s.placements[iid], top = matPoint(M, [0, 0, 0]), down = matDir(M, [0, 0, -1]);
    near(top[2], 0, 1e-3, "the head flush under the bottom"); near(down[2], 1, 1e-6, "the point up, into the wall");
    near(top[1], 6, 1e-3, "under the middle of the front wall (12 / 2)");
    assert.equal(s.geo.units[iid].dof.free, 1, "it only turns about its axis");
    const scr = K.transform(buildPart(K, spec).bodies[0].shape, M), fond = K.transform(buildPart(K, parts[0]).bodies[0].shape, s.placements.fond);
    assert.ok((K.props(K.common(scr, fond)).volume || 0) < 0.05, "nothing of the screw in the bottom : its head in the countersink, its shank in the clearance hole");
    assert.ok(ownJoint(doc.instances.find((i) => i.id === iid), { id: "avant" }), "its thread in the lead hole of its own joint is not an interference");
  }
  const after = hardware(doc, built), n = (hw, id) => (hw.find((h) => h.id === id) || { qty: 0 }).qty;
  assert.equal(n(before, "WOODSCREW-4x35"), 12); assert.equal(n(after, "WOODSCREW-4x35"), 9, "the three placed are no longer hardware");
  assert.equal(bom(project, doc, built).find((x) => x.id === "WOODSCREW-4x35" && x.kind === "part").qty, 3, "they are parts of the bill of materials");
  const c = counts(doc), L = woodLists({ parts: project.parts.filter((p) => c[p.id]).map((p) => ({ spec: p, qty: c[p.id] })), hw: after, bboxes: Object.fromEntries(parts.map((p) => [p.id, built[p.id].bbox])), materialOf: material });
  assert.equal(L.shop.hardware.find((h) => h.id === "WOODSCREW-4x35").qty, 12, "the shopping list : twelve, once");
  const s1 = solveLevels(doc, built, find), notice = noticeOf(s1.asm, built, {});
  assert.deepEqual(notice.need.hardware.map((h) => [h.id, h.qty]), notice0.need.hardware.map((h) => [h.id, h.qty]), "the instructions : the same hardware, the screws not counted twice");
  assert.deepEqual(notice.need.parts, notice0.need.parts, "no screw among the parts to cut"); assert.deepEqual(notice.floating, [], "no screw floating"); assert.equal(notice.steps.length, notice0.steps.length);
  assert.ok(screwPlan(doc, s1.asm, s1.sol, built, "M1").why, "put once");
  assert.equal(dropScrews(doc, "M1"), 3); assert.equal(n(hardware(doc, built), "WOODSCREW-4x35"), 12, "back to hardware");
});

test("wood screws : a pan head is not in the Quincaillerie — said, not put ; a joint that is not screwed has no screws", async () => {
  const K = await kernel(), parts = drawerParts(), bottom = parts[0];
  bottom.interfaces.find((i) => i.id === "SF").opts = { head: "pan" };
  const doc = drawerAsm(), built = {}; for (const p of parts) built[p.id] = await make(K, p);
  const s0 = solveLevels(doc, built, () => null);
  assert.match(screwPlan(doc, s0.asm, s0.sol, built, "M1", parts).why, /tête cylindrique/);
  assert.match(screwPlan(doc, s0.asm, s0.sol, built, "M9", parts).why, /motif de vis ou de vis à bois/, "a divider standing on the bottom");
});

test("wood screws : the eight joints of the organizer, under the bottom and in the corners — twenty screws, all solved, none in the part it goes through", async () => {
  const K = await kernel(), parts = drawerParts(), project = { parts: parts.slice(), assemblies: [drawerAsm()] }, doc = project.assemblies[0], built = {}, find = () => null;
  for (const p of parts) built[p.id] = await make(K, p);
  const plans = [];
  for (const mid of ["M1", "M2", "M3", "M4", "M5", "M6", "M7", "M8"]) {
    const s = solveLevels(doc, built, find), plan = screwPlan(doc, s.asm, s.sol, built, mid, project.parts); assert.ok(!plan.why, `${mid} : ${plan.why}`);
    applyScrews(project, doc.id, plan, mid); plans.push(plan);
    if (!built[plan.id]) built[plan.id] = await make(K, project.parts.find((p) => p.id === plan.id));
  }
  assert.deepEqual([...new Set(plans.map((p) => p.id))].sort(), ["WOODSCREW-4x35", "WOODSCREW-4x45"]);
  const sol = solveLevels(doc, built, find).sol; assert.ok(sol.geo.rows.every((x) => x.state === "ok"), JSON.stringify(sol.geo.rows.filter((x) => x.state !== "ok")));
  const screws = doc.instances.filter((i) => i.fastener); assert.equal(screws.length, 20);
  assert.ok(!hardware(doc, built).some((h) => h.kind === "screw"), "no screw left as hardware");
  const solid = (i) => K.transform(buildPart(K, project.parts.find((p) => p.id === i.part)).bodies[0].shape, sol.placements[i.id]);
  for (const sc of screws) { const A = doc.instances.find((i) => i.id === sc.fastener.parts[0]);
    assert.ok((K.props(K.common(solid(sc), solid(A))).volume || 0) < 0.05, `${sc.id} : nothing in ${A.id}, the part it goes through`); }
});
