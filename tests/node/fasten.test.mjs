/* A fastener put where the hand touches (core/fasten.js) : on a hole, Concentric and its head on the face the hole opens on toward the eye ;
   on a plane face, at the point touched, one Coincident — built by the real kernel, solved where it was put, counted once. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solveLevels, nextJoint, bom } from "../../web/js/core/assembly_logic.js";
import { placementOf } from "../../web/js/core/asm_form.js";
import { entitiesOf } from "../../web/js/core/geo_ref.js";
import { mechPart, MECH_FAMILIES, sizesOf } from "../../web/js/cad/mech_parts.js";
import { fastenerRefs, fastenAt, applyFasten, dropFasten, FASTEN_FAMILIES, fastenFamilies, holeNear, goesInto, sizesSorted, isBore, sameAxis, NOT_TOUCHED } from "../../web/js/core/fasten.js";
import { noticeOf } from "../../web/js/core/assembly_notice.js";
import { matPoint, matDir } from "../../web/js/cad/vec.js";
import { drawerParts, drawerAsm } from "../../web/js/demo/demo_wood_drawer.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b}`);
async function make(K, spec) { const b = buildPart(K, spec); b.bodies = b.bodies.map((x) => ({ ...x, mesh: K.tessellate(x.shape), shape: undefined })); return b; }

test("every fastener a touch offers is read on itself : its shank, its seat on z = 0 ; the Bricoleur is offered the wood and the Magasins", async () => {
  const K = await kernel();
  for (const { fam } of FASTEN_FAMILIES) {
    const F = MECH_FAMILIES[fam], size = sizesOf(fam)[0], Ls = typeof F.lengths === "function" ? F.lengths(size) : F.lengths, spec = mechPart({ family: fam, size, length: Ls ? Ls[0] : undefined });
    const r = fastenerRefs(await make(K, spec), { bore: isBore(fam) }); assert.ok(!r.why, `${fam} : ${r.why}`); assert.equal(r.seat.top, ["csk", "woodscrew", "winsert"].includes(F.shape), `${fam} : a countersunk head or an insert is flush`);
  }
  assert.ok(fastenFamilies(true).every((f) => ["wood", "shop", "online"].includes(MECH_FAMILIES[f].group)), "the Bricoleur : no ISO screw");
  assert.ok(fastenFamilies(true).includes("nailCommon") && fastenFamilies(true).includes("carriageBolt"));
  assert.ok(fastenFamilies(false).includes("iso4762"));
});

test("a wood screw touched into a hole of the drawer organizer from below : flush, concentric, solved where it was put ; a nail on a face", async () => {
  const K = await kernel(), parts = drawerParts(), project = { parts: parts.slice(), assemblies: [drawerAsm()] }, doc = project.assemblies[0], built = {}, find = () => null;
  for (const p of parts) built[p.id] = await make(K, p);
  const spec = mechPart({ family: "woodScrew", size: "4", length: 35 }), F = fastenerRefs(built[spec.id] = await make(K, spec));
  const s0 = solveLevels(doc, built, find), M = s0.sol.placements.fond, b = built["BRC-TIROIR-FOND"];
  const hole = entitiesOf(b).find((e) => e.geo === "cylinder" && e.sig.inner && Math.abs(e.prim.o[0] - 50) < 1e-3 && Math.abs(e.prim.o[1] - 6) < 1e-3);
  assert.ok(hole, "the clearance hole of the screw under the front, at x 50");
  const plan = fastenAt({ built: b, ent: hole, M, eye: [0, 0, -1], at: [50, 6, 3] }, F);
  assert.ok(!plan.why, plan.why); assert.equal(plan.on, "hole"); assert.equal(plan.mates.length, 2);
  near(matPoint(plan.M, [0, 0, 0])[2], 0, 1e-6, "the head on the face toward the eye : under the bottom"); near(matDir(plan.M, [0, 0, -1])[2], 1, 1e-6, "the shank up, into the wall");
  const r = applyFasten(project, doc.id, spec, "fond", plan, placementOf, nextJoint);
  const s = solveLevels(doc, built, find).sol; assert.ok(s.geo.rows.every((x) => x.state === "ok"), JSON.stringify(s.geo.rows.filter((x) => x.state !== "ok")));
  const T = s.placements[r.id]; near(matPoint(T, [0, 0, 0])[0], 50, 1e-3, "x"); near(matPoint(T, [0, 0, 0])[1], 6, 1e-3, "y"); near(matPoint(T, [0, 0, 0])[2], 0, 1e-3, "z");
  assert.equal(s.geo.units[r.id].dof.free, 1, "it only turns about its axis");
  const scr = K.transform(buildPart(K, spec).bodies[0].shape, T), fond = K.transform(buildPart(K, parts[0]).bodies[0].shape, s.placements.fond);
  assert.ok((K.props(K.common(scr, fond)).volume || 0) < 0.05, "nothing of the screw in the bottom : in its countersink");
  /* seen from above, the same hole : the head on the top face of the bottom */
  const top = fastenAt({ built: b, ent: hole, M, eye: [0, 0, 1], at: [50, 6, 3] }, F); near(matPoint(top.M, [0, 0, 0])[2], 6, 1e-6, "from above : the top of the bottom");
  /* a common nail on the top face of a divider, where it was touched */
  const nail = mechPart({ family: "nailCommon", size: "6d" }), FN = fastenerRefs(built[nail.id] = await make(K, nail)), sb = built["BRC-TIROIR-SEP"], Ms = s.placements.sep1;
  const face = entitiesOf(sb).find((e) => e.geo === "plane" && e.prim.n[2] > 0.999), at = matPoint(Ms, [3, 100, 60]);
  const pn = fastenAt({ built: sb, ent: face, M: Ms, eye: [0, 0, 1], at }, FN); assert.equal(pn.on, "face"); assert.equal(pn.mates.length, 1); assert.match(pn.held, /glisser/);
  const rn = applyFasten(project, doc.id, nail, "sep1", pn, placementOf, nextJoint); assert.match(rn.id, /^clou/);
  const s2 = solveLevels(doc, built, find).sol; assert.ok(s2.geo.rows.every((x) => x.state === "ok"));
  const u = matPoint(s2.placements[rn.id], [0, 0, 0]); for (let k = 0; k < 3; k++) near(u[k], at[k], 1e-3, `the nail where it was touched (${k})`);
  /* counted once : a part of the bill of materials, a hardware line and a last step of the instructions */
  assert.equal(bom(project, doc, built).find((x) => x.id === spec.id).qty, 1);
  const N = noticeOf(solveLevels(doc, built, find).asm, built, { nameOf: (id) => id });
  assert.ok(N.need.hardware.some((h) => h.id === spec.id && h.qty === 1) && N.need.hardware.some((h) => h.id === nail.id));
  assert.ok(!N.need.parts.some((p) => p.id === spec.id), "not a part to cut"); assert.deepEqual(N.floating, []); assert.equal(N.steps[N.steps.length - 1].title, "Poser les fixations");
  dropFasten(doc, r.id); assert.ok(!doc.instances.some((i) => i.id === r.id)); assert.ok(!(doc.geomates || []).some((g) => g.a.inst === r.id));
});

test("a fastener : what is not a hole nor a plane is said ; a shank bigger than the hole is said", async () => {
  const K = await kernel(), parts = drawerParts(), b = await make(K, parts[0]), spec = mechPart({ family: "woodScrew", size: "6", length: 40 }), F = fastenerRefs(await make(K, spec));
  const hole = entitiesOf(b).find((e) => e.geo === "cylinder" && e.sig.inner), M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  assert.match(fastenAt({ built: b, ent: hole, M, eye: [0, 0, 1], at: [0, 0, 0] }, F).fit, /plus grosse que le trou/);
  assert.match(fastenAt({ built: b, ent: { geo: "line", prim: {} }, M, eye: [0, 0, 1], at: [0, 0, 0] }, F).why, /trou|face plane/);
  assert.match(fastenAt({ built: b, ent: hole, M, eye: [0, 0, 1], at: [0, 0, 0] }, { why: "x" }).why, /x/);
});

test("a hole near the pointer : the one the eye looks into first — the clearance hole of the bottom, not the lead hole of the wall behind it", async () => {
  const K = await kernel(), parts = drawerParts(), doc = drawerAsm(), built = {}; for (const p of parts) built[p.id] = await make(K, p);
  const spec = mechPart({ family: "woodScrew", size: "4", length: 35 }), F = fastenerRefs(await make(K, spec)), s = solveLevels(doc, built, () => null);
  const list = s.asm.instances.map((i) => ({ inst: i.id, built: built[i.part], M: s.sol.placements[i.id] }));
  const h = holeNear(list, F, [51, 7, 4], [0, 0, -1], 3);      // the pointer a little off the axis, seen from below, on the wall inside the hole
  assert.ok(h, "a hole is caught"); assert.equal(h.inst, "fond"); near(matPoint(h.plan.M, [0, 0, 0])[2], 0, 1e-6, "its entry under the bottom");
  assert.equal(holeNear(list, F, [250, 225, 0], [0, 0, -1], 3), null, "in the middle of the bottom : no hole");
});

test("a fastener in a hole : the part its point goes into, on the same axis, is its own (no interference) ; the sizes in the order of their numbers", async () => {
  const K = await kernel(), parts = drawerParts(), doc = drawerAsm(), built = {}; for (const p of parts) built[p.id] = await make(K, p);
  const spec = mechPart({ family: "woodScrew", size: "4", length: 35 }), F = fastenerRefs(await make(K, spec)), s = solveLevels(doc, built, () => null);
  const list = s.asm.instances.map((i) => ({ inst: i.id, built: built[i.part], M: s.sol.placements[i.id] })), h = holeNear(list, F, [50, 6, 3], [0, 0, -1], 3);
  assert.deepEqual(goesInto(list, h.inst, h.plan.M, 35), ["avant"], "under the front : its point in the lead hole of the front wall");
  assert.deepEqual(sizesSorted(["3", "4", "5", "6", "3.5", "4.5"]), ["3", "3.5", "4", "4.5", "5", "6"]);
  assert.deepEqual(sizesSorted(["#10", "#6", "#8"]), ["#6", "#8", "#10"]);
});

test("a nut and a washer under a bolt : touched on the far side of the hole, held by their bore, seated on the face — the bolt, the washer and the nut their own", async () => {
  const K = await kernel(), plate = { dw: "part/1", id: "PLAQUE", name: "Plaque", material: "AL6061-T6", process: "cnc", features: [{ op: "box", size: [60, 40, 8] }, { op: "hole", at: [[30, 20]], d: 6.6, depth: "through", face: "+Z" }] };
  const built = { PLAQUE: await make(K, plate) }, project = { parts: [plate], assemblies: [{ id: "A", instances: [{ id: "p", part: "PLAQUE", fixed: true }], mates: [] }] }, doc = project.assemblies[0], find = () => null;
  assert.ok(isBore("iso4032") && isBore("iso7089") && !isBore("iso4762"));
  const bolt = mechPart({ family: "iso4762", size: "M6", length: 20 }), washer = mechPart({ family: "iso7089", size: "M6" }), nut = mechPart({ family: "iso4032", size: "M6" });
  const FB = fastenerRefs(built[bolt.id] = await make(K, bolt)), FW = fastenerRefs(built[washer.id] = await make(K, washer), { bore: true }), FN = fastenerRefs(built[nut.id] = await make(K, nut), { bore: true });
  assert.ok(!FW.why && !FN.why && FW.shank.bore && FN.shank.bore, `${FW.why} ${FN.why}`);
  const at = (eye, F, list) => holeNear(list, F, [30, 20, 4], eye, 2);
  const listOf = () => { const s = solveLevels(doc, built, find).sol; return { s, list: doc.instances.filter((i) => !i.fastener || i.fastener.bore).map((i) => ({ inst: i.id, built: built[i.part], M: s.placements[i.id] })) }; };
  let L = listOf(); const hb = at([0, 0, 1], FB, L.list); applyFasten(project, "A", bolt, hb.inst, hb.plan, placementOf, nextJoint);
  L = listOf(); const hw = at([0, 0, -1], FW, L.list); assert.equal(hw.inst, "p"); near(matPoint(hw.plan.M, [0, 0, 0])[2], 0, 1e-6, "the washer under the plate");
  const bolts = (s) => doc.instances.filter((i) => i.fastener).map((i) => ({ inst: i.id, M: s.placements[i.id] }));
  assert.deepEqual(sameAxis(bolts(L.s), hw.plan.M), ["vis1"], "the washer is on the axis of the bolt");
  const rw = applyFasten(project, "A", washer, hw.inst, hw.plan, placementOf, nextJoint, sameAxis(bolts(L.s), hw.plan.M)); assert.match(rw.id, /^rondelle/);
  L = listOf(); const hn = at([0, 0, -1], FN, L.list); assert.equal(hn.inst, rw.id, "the nut goes on the washer, the nearest to the eye");
  const rn = applyFasten(project, "A", nut, hn.inst, hn.plan, placementOf, nextJoint, sameAxis(bolts(L.s), hn.plan.M)); assert.match(rn.id, /^ecrou/);
  const s = solveLevels(doc, built, find).sol; assert.ok(s.geo.rows.every((x) => x.state === "ok"), JSON.stringify(s.geo.rows.filter((x) => x.state !== "ok")));
  const zb = matPoint(s.placements.vis1, [0, 0, 0])[2], zw = matPoint(s.placements[rw.id], [0, 0, 0])[2], zn = matPoint(s.placements[rn.id], [0, 0, 0])[2];
  near(zb, 8, 1e-3, "the head on the top"); near(zw, 0, 1e-3, "the washer under"); near(zn, -MECH_FAMILIES.iso7089.sizes.M6.h, 1e-3, "the nut under the washer");
  for (const iid of ["vis1", rw.id, rn.id]) assert.ok(Math.abs(matPoint(s.placements[iid], [0, 0, 0])[0] - 30) < 1e-3, `${iid} on the axis`);
  assert.ok(doc.instances.find((i) => i.id === rn.id).fastener.parts.includes("vis1"), "the nut and its bolt : not an interference");
  const shape = (iid) => K.transform(buildPart(K, project.parts.find((p) => p.id === doc.instances.find((i) => i.id === iid).part)).bodies[0].shape, s.placements[iid]);
  assert.ok((K.props(K.common(shape(rw.id), shape(rn.id))).volume || 0) < 0.05, "the nut on the washer, not in it");
  assert.ok((K.props(K.common(shape(rw.id), shape("p"))).volume || 0) < 0.05, "the washer on the plate, not in it");
  assert.equal(NOT_TOUCHED.screwEye.length > 10, true, "the screw eye is said, not put");
});

test("the Magasins that screw in are touched too ; what a touch reads in each — a bike hook, a tee nut, an insert, a shelf pin", async () => {
  const K = await kernel();
  for (const fam of ["bikeHook", "teeNut", "woodInsert", "shelfPin"]) { assert.ok(fastenFamilies(true).includes(fam), fam);
    const F = MECH_FAMILIES[fam], size = sizesOf(fam)[0], spec = mechPart({ family: fam, size, length: F.lengths ? (typeof F.lengths === "function" ? F.lengths(size) : F.lengths)[0] : undefined });
    const r = fastenerRefs(await make(K, spec)); assert.ok(!r.why && r.shank.prim.o[2] < 0, `${fam} : ${r.why}`); }
  for (const fam of ["coatHook", "guitarHanger"]) { const spec = mechPart({ family: fam, size: sizesOf(fam)[0] }); assert.ok(fastenerRefs(await make(K, spec)).why, `${fam} : its arm is not a shank`); }
});
