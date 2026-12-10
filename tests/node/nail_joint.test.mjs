/* The nailed joint (cad/interfaces_wood.js `nail`) : two boards nailed, no hole drawn, the nail the shortest sold at least 3 × the thickness
   nailed through (usage) — built by the kernel, mated by the solver ; « Poser les clous » (core/mech_place.js) : one nail of the Quincaillerie
   at each point, its head on the face, held by a Coincident (no hole : it may slide, and it is said) ; counted once ; the instructions say « Clouer ». */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solveLevels, autoMate, hardware, bom } from "../../web/js/core/assembly_logic.js";
import { nailFor } from "../../web/js/cad/interfaces_wood.js";
import { screwPlan, applyScrews, dropScrews } from "../../web/js/core/mech_place.js";
import { noticeOf, NOTICE_JOINTS } from "../../web/js/core/assembly_notice.js";
import { STEP_READ } from "../../web/js/core/step_interfaces.js";
import { matPoint, matDir } from "../../web/js/cad/vec.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
async function make(K, spec) { const b = buildPart(K, spec); b.bodies = b.bodies.map((x) => ({ ...x, mesh: K.tessellate(x.shape), shape: undefined })); return b; }
const board = (id, size, iface) => ({ dw: "part/1", id, name: id, material: "WOOD-PINE-EW", process: "woodworking", grain: "x", features: [{ op: "box", id: "b", size }], interfaces: [iface] });

test("the nail : the shortest size sold, at least 3 × the thickness nailed through — a common nail, or a box nail", () => {
  assert.deepEqual([nailFor(12).id, nailFor(19).id, nailFor(38).id], ["NAIL-COMMON-6d", "NAIL-COMMON-8d", "NAIL-COMMON-30d"]);
  assert.equal(nailFor(12, "box").id, "NAIL-BOX-4d"); assert.equal(nailFor(500).id, "NAIL-COMMON-60d", "longer than any : the longest, said by its length");
  assert.equal(STEP_READ.nail.read, false); assert.equal(NOTICE_JOINTS.nail.verb, "Clouer");
});

test("two boards nailed : no hole drawn, three nails put on the face, held, counted once ; « Clouer » in the instructions", async () => {
  const K = await kernel(), pattern = { type: "rect", nx: 3, ny: 1, dx: 60, dy: 0 };
  const top = board("PLANCHE-A", [200, 89, 19], { id: "N", type: "nail", key: "k", side: "A", face: "-Z", at: [100, 44.5], params: { pattern } });
  const bot = board("PLANCHE-B", [200, 89, 38], { id: "N", type: "nail", key: "k", side: "B", face: "+Z", at: [100, 44.5], params: { pattern } });
  const built = { [top.id]: await make(K, top), [bot.id]: await make(K, bot) };
  assert.equal(built[top.id].volume, 200 * 89 * 19, "no hole drawn in A"); assert.equal(built[bot.id].volume, 200 * 89 * 38, "nor in B");
  const project = { parts: [top, bot], assemblies: [{ id: "S", instances: [{ id: "b", part: bot.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "a", part: top.id }], mates: [] }] }, doc = project.assemblies[0], find = () => null;
  assert.equal(autoMate(doc, built).length, 1, "the two sides find each other");
  const h0 = hardware(doc, built); assert.deepEqual(h0.map((h) => [h.id, h.qty, h.kind]), [["NAIL-COMMON-8d", 3, "nail"]], "19 mm through : 3 × 19 = 57 → 8d (63,5 mm)");
  const s0 = solveLevels(doc, built, find); near(matPoint(s0.sol.placements.a, [0, 0, 0])[2], 38, 1e-6, "A on top of B");
  const plan = screwPlan(doc, s0.asm, s0.sol, built, doc.mates[0].id, project.parts);
  assert.ok(!plan.why, plan.why); assert.equal(plan.nail, true); assert.equal(plan.points.length, 3); assert.ok(plan.points.every((p) => !p.hole), "no hole");
  const r = applyScrews(project, "S", plan, doc.mates[0].id); assert.ok(r.ids.every((i) => /^clou/.test(i))); assert.equal(r.mates.length, 3, "one Coincident each");
  const spec = project.parts.find((p) => p.id === "NAIL-COMMON-8d"); assert.ok(spec && spec.library.mech === "nailCommon"); built[spec.id] = await make(K, spec);
  const s = solveLevels(doc, built, find).sol; assert.ok(s.geo.rows.every((x) => x.state === "ok"), JSON.stringify(s.geo.rows.filter((x) => x.state !== "ok")));
  for (const iid of r.ids) { const M = s.placements[iid]; near(matPoint(M, [0, 0, 0])[2], 57, 1e-3, "the head on the top face (38 + 19)"); near(matDir(M, [0, 0, -1])[2], -1, 1e-6, "the point down, into B");
    assert.equal(s.geo.units[iid].dof.trans, 2, "no hole : it may still slide on the face (said)"); }
  assert.ok(!hardware(doc, built).some((h) => h.kind === "nail"), "the nails are parts now"); assert.equal(bom(project, doc, built).find((x) => x.id === spec.id).qty, 3);
  const N = noticeOf(solveLevels(doc, built, find).asm, built, { nameOf: (id) => id });
  assert.equal(N.steps[0].type, "nail"); assert.match(N.steps[0].title, /^Clouer/); assert.ok(N.need.hardware.some((h) => h.id === spec.id && h.qty === 3), "counted once in the instructions"); assert.deepEqual(N.floating, []);
  assert.equal(dropScrews(doc, doc.mates[0].id), 3); assert.equal(hardware(doc, built)[0].qty, 3, "back to hardware");
});
