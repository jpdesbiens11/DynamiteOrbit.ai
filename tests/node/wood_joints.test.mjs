/* The joints of the wood (step 2 of the wood, JP, 9 décembre 2026) : a finger joint, a dado, wood screws and dowels — each side built in the
   kernel, mated by the solver, no volume in common ; the lead hole follows the wood (Wood Handbook, chap. 8) ; WD-08 ; the bill of materials. */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { solve, autoMate } from "../../web/js/core/assembly_logic.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { INTERFACE_TYPES, compileInterface, ADHESIVES } from "../../web/js/cad/interfaces.js";
import { WOOD_INTERFACES, fingers, WOOD_SCREW_LENGTHS } from "../../web/js/cad/interfaces_wood.js";
import { matePass } from "../../web/js/core/drive_chain.js";
import { STEP_READ } from "../../web/js/core/step_interfaces.js";
import { screwHoles } from "../../web/js/cad/wood.js";

const box = (id, material, size, iface, grain = "x") => ({ id, material, process: "woodworking", grain, features: [{ op: "box", id: "b", size }], interfaces: [iface] });
async function pair(A, B) {
  const K = await kernel(), bA = buildPart(K, A), bB = buildPart(K, B), built = { [A.id]: bA, [B.id]: bB };
  const asm = { id: "S", instances: [{ id: "a", part: A.id, fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "b", part: B.id }], mates: [] };
  assert.deepEqual([...bA.log, ...bB.log].filter((l) => l.level === "error"), []); assert.equal(autoMate(asm, built).length, 1, "the two sides find each other by their key");
  const sol = solve(asm, built), sa = K.transform(bA.bodies[0].shape, sol.placements.a), sb = K.transform(bB.bodies[0].shape, sol.placements.b);
  const r = { bA, bB, common: K.props(K.common(sa, sb)).volume, bboxB: K.props(sb).bbox }; K.flush(); return r;
}

test("the four joints are interfaces of the tool : a contract, a rotation carried, never read in a STEP", () => {
  for (const k of Object.keys(WOOD_INTERFACES)) {
    const t = INTERFACE_TYPES[k]; assert.ok(t && t.label && t.fr && t.doc, k); assert.equal(matePass(k).pass, "rigid", `${k} ties the parts`); assert.equal(STEP_READ[k].read, false);
    assert.equal(typeof t.signature({ ...t.params }), "string");
  }
  assert.ok(ADHESIVES.pva && ADHESIVES.pva.label === "Wood glue (PVA)");
  assert.deepEqual(fingers(100, 10), { n: 11, f: 9.09 }, "an odd number : 10 becomes 11"); assert.equal(fingers(60, 10).n, 7);
});

test("a finger joint : the fingers of A fill the notches of B, the corner full, nothing in common", async () => {
  const P = { w: 100, t: 6, T: 6, fw: 10, clear: 0 };
  const r = await pair(box("A", "PLY-BIRCH", [100, 100, 6], { id: "FJ", type: "finger_joint", side: "A", face: "+X", at: [50, 3], key: "k", params: P }),
    box("B", "PLY-BIRCH", [6, 100, 100], { id: "FJ", type: "finger_joint", side: "B", face: "-X", at: [50, 3], key: "k", params: P }, "z"));
  assert.ok(r.common < 0.05, `no volume in common (${r.common})`);
  const cut = 60000 * 2 - r.bA.bodies[0].volume - r.bB.bodies[0].volume; assert.ok(Math.abs(cut - 6 * 100 * 6) < 0.5, `the notches of both sides make the corner exactly (${cut})`);
  assert.ok(Math.abs(r.bboxB[0] - 94) < 1e-6 && Math.abs(r.bboxB[3] - 100) < 1e-6, "B stands at the end of A, through its last 6 mm");
  assert.deepEqual(checkPart({ ...box("A", "PLY-BIRCH", [100, 100, 6], {}), interfaces: [] }, r.bA).findings.filter((f) => f.id === "WD-04"), [], "the notches are the joint's : no router corner asked");
});

test("a dado : the shelf's end at the bottom of its groove ; wood screws and dowels mate the same way", async () => {
  const D = { t: 18, depth: 6, length: 250 };
  const d = await pair(box("SH", "WOOD-PINE-EW", [400, 250, 18], { id: "D1", type: "dado", side: "A", face: "-X", at: [125, 9], key: "d", params: D }),
    box("SD", "WOOD-PINE-EW", [18, 250, 300], { id: "D1", type: "dado", side: "B", face: "+X", at: [125, 150], key: "d", params: D }, "z"));
  assert.ok(d.common < 0.05); assert.ok(Math.abs(d.bboxB[3] - 6) < 1e-6, "the side's face is 6 mm into the shelf : the shelf sits 6 mm deep in the dado");
  assert.ok(Math.abs(18 * 250 * 300 - d.bB.bodies[0].volume - 250 * 18.2 * 6) < 0.5, "the groove : 250 × (18 + 0.2 of clearance) × 6");
  const S = { d: 4, pattern: { type: "rect", nx: 2, ny: 1, dx: 150 } };
  const s = await pair(box("SP", "WOOD-PINE-EW", [18, 250, 300], { id: "S1", type: "wood_screw", side: "A", face: "+X", at: [125, 150], key: "s", params: S }, "z"),
    box("SB", "WOOD-OAK-NR", [400, 250, 18], { id: "S1", type: "wood_screw", side: "B", face: "-X", at: [125, 9], key: "s", params: S }));
  assert.ok(s.common < 0.05); const holesB = s.bB.facts.holes.filter((h) => h.iface === "S1");
  assert.equal(holesB.length, 2); assert.equal(holesB[0].d, screwHoles(4, "hardwood").pilot, "the lead hole follows the oak of B : 90 % of the root"); assert.equal(holesB[0].depth, 28, "7 × d");
  assert.equal(s.bA.facts.holes.find((h) => h.iface === "S1").d, 4.5, "the clearance hole");
  const w = await pair(box("DA", "WOOD-MAPLE-S", [300, 60, 20], { id: "W1", type: "dowel", side: "A", face: "+X", at: [30, 10], key: "w", params: { d: 8, length: 30, pattern: { type: "rect", nx: 2, ny: 1, dx: 30 } } }),
    box("DB", "WOOD-MAPLE-S", [300, 60, 20], { id: "W1", type: "dowel", side: "B", face: "-X", at: [30, 10], key: "w", params: { d: 8, length: 30, pattern: { type: "rect", nx: 2, ny: 1, dx: 30 } } }));
  assert.ok(w.common < 0.05); assert.deepEqual(w.bA.facts.holes.filter((h) => h.iface === "W1").map((h) => h.depth), [16, 16], "half the dowel + 1 mm");
});

test("WD-08 : a lead hole made for another wood, a point with too little wood ; the bill of materials", async () => {
  const K = await kernel(), S = { d: 4, pattern: { type: "single" } };
  const spec = box("SB", "WOOD-OAK-NR", [400, 250, 18], { id: "S1", type: "wood_screw", side: "B", face: "-X", at: [125, 9], key: "s", params: S, opts: { kind: "softwood" } });
  const f = checkPart(spec, buildPart(K, spec)).findings.find((x) => x.id === "WD-08");
  assert.ok(f && /Trop petit/.test(f.message), "a softwood lead hole in oak : too small"); assert.deepEqual(f.fix.patch[0], { target: "interface", id: "S1", path: "opts.kind", value: "hardwood" });
  const thin = box("TH", "WOOD-PINE-EW", [400, 250, 12], { id: "S2", type: "wood_screw", side: "B", face: "+Z", at: [200, 125], key: "s", params: S });
  const g = checkPart(thin, buildPart(K, thin)).findings.filter((x) => x.id === "WD-08"); assert.ok(g.some((x) => /7 × d = 28/.test(x.message)), "12 mm of wood under the point : less than 28");
  const ok = box("OK", "WOOD-PINE-EW", [400, 250, 40], { id: "S3", type: "wood_screw", side: "B", face: "+Z", at: [200, 125], key: "s", params: S });
  assert.deepEqual(checkPart(ok, buildPart(K, ok)).findings.filter((x) => x.id === "WD-08"), []); K.flush();
  const hw = INTERFACE_TYPES.wood_screw.hardware({ ...INTERFACE_TYPES.wood_screw.params, ...S }, INTERFACE_TYPES.wood_screw.optsA, {}, 18);
  assert.equal(hw[0].length, 50, "18 mm of grip + 28 : the next length sold, 50"); assert.ok(WOOD_SCREW_LENGTHS.includes(hw[0].length)); assert.match(hw[0].name, /countersunk/);
  const fj = INTERFACE_TYPES.finger_joint.hardware(INTERFACE_TYPES.finger_joint.params); assert.equal(fj[0].adhesive, "pva");
  assert.equal(compileInterface({ id: "X", type: "finger_joint", side: "A", face: "+X", params: { w: 100, t: 6, T: 6, fw: 10 } }, 100).frame.o[0], 94, "A's frame moved 6 mm into the part");
});

test("a mortise and tenon : the tenon in its mortise, the shoulders against the leg, glued, nothing in common", async () => {
  const P = { w: 80, T: 21, t: 7, L: 25, sh: 10, offset: 0, clear: 0.2 };
  const r = await pair(box("LEG", "WOOD-OAK-NR", [50, 700, 50], { id: "MT", type: "mortise_tenon", side: "A", face: "+X", at: [350, 25], key: "mt", params: P }, "y"),
    box("RAIL", "WOOD-OAK-NR", [600, 80, 21], { id: "MT", type: "mortise_tenon", side: "B", face: "-X", at: [40, 10.5], key: "mt", params: P }));
  assert.ok(r.common < 0.05, `no volume in common (${r.common})`);
  assert.ok(Math.abs(r.bboxB[0] - 25) < 1e-6, "the end of the tenon 25 mm into the leg (its face at x = 50, the mortise 26 deep)");
  assert.ok(Math.abs(50 * 700 * 50 - r.bA.bodies[0].volume - 60.2 * 7.2 * 26) < 0.5, "the mortise : (80 − 2 × 10 + 0.2) × (7 + 0.2) × (25 + 1)");
  assert.ok(Math.abs(600 * 80 * 21 - r.bB.bodies[0].volume - (80 * 21 - 60 * 7) * 25) < 0.5, "the tenon : 60 × 7 left of the 80 × 21 end, 25 long");
  const hw = INTERFACE_TYPES.mortise_tenon.hardware(P); assert.equal(hw[0].adhesive, "pva");
  const { tenonFor, WOOD_JOINT_FACTS } = await import("../../web/js/cad/interfaces_wood.js");
  assert.equal(tenonFor(21, 80, 50).t, 7, "about a third of the rail"); assert.ok(WOOD_JOINT_FACTS.mortise_tenon.rigid);
  const { NOTICE_JOINTS } = await import("../../web/js/core/assembly_notice.js"); assert.ok(NOTICE_JOINTS.mortise_tenon.glued && NOTICE_JOINTS.mortise_tenon.tools.some((t) => /scie à tenon/i.test(t)));
  // the mortise (mortiser, chisel) and the cheeks of the tenon (open saw cuts) are not router pockets : no WD-04 on either part
  const legS = box("LEG", "WOOD-OAK-NR", [50, 700, 50], { id: "MT", type: "mortise_tenon", side: "A", face: "+X", at: [350, 25], key: "mt", params: P }, "y");
  const railS = box("RAIL", "WOOD-OAK-NR", [600, 80, 21], { id: "MT", type: "mortise_tenon", side: "B", face: "-X", at: [40, 10.5], key: "mt", params: P });
  for (const [sp, b] of [[legS, r.bA], [railS, r.bB]]) assert.deepEqual(checkPart(sp, b).findings.filter((f) => f.id === "WD-04"), [], `${sp.id} : the joint's corners, no router corner asked`);
  assert.match(INTERFACE_TYPES.mortise_tenon.doc, /u de la face/); assert.match(WOOD_JOINT_FACTS.mortise_tenon.axis, /rot: 90/);
});

test("WD-03 : a wide rail held by a glued tenon still warns from Eq. 13–3, and says no read source gives a tenon width", async () => {
  const K = await kernel(), P = { w: 200, T: 21, t: 7, L: 25, sh: 12, offset: 0, clear: 0.2 };
  const railS = box("RAIL", "WOOD-OAK-NR", [600, 200, 21], { id: "MT", type: "mortise_tenon", side: "B", face: "-X", at: [100, 10.5], key: "mt", params: P });
  const f = checkPart(railS, buildPart(K, railS)).findings.find((x) => x.id === "WD-03");
  assert.ok(f && f.severity === "warn", "held across the grain, more than 1 mm"); assert.match(f.message, /aucune source lue/);
});

test("WD-09 : a mortise wall too thin, two mortises that meet in a leg — mitred, said", async () => {
  const K = await kernel(), P = { w: 80, T: 21, t: 7, L: 40, sh: 10, offset: 0, clear: 0.2 };
  const leg = (ifaces, side = 50) => ({ id: "LEG", material: "WOOD-OAK-NR", process: "woodworking", grain: "y", features: [{ op: "box", id: "b", size: [side, 700, side] }], interfaces: ifaces });
  const mt = (id, face, at, extra = {}) => ({ id, type: "mortise_tenon", side: "A", face, at, rot: face === "+Z" ? 90 : 0, key: id, params: { ...P, ...extra } });
  const w9 = (spec) => checkPart(spec, buildPart(K, spec)).findings.filter((f) => f.id === "WD-09");
  assert.deepEqual(w9(leg([mt("M1", "+X", [350, 25])])), [], "one mortise in a 50 mm leg : walls of about 21 mm");
  assert.ok(w9(leg([mt("M1", "+X", [350, 15], { t: 20 })], 30)).some((f) => /paroi/.test(f.message)), "a 20 mm tenon in a 30 mm leg : walls under 6 mm");
  const meet = w9(leg([mt("M1", "+X", [350, 25]), mt("M2", "+Z", [25, 350])]));
  assert.ok(meet.some((f) => f.severity === "warn" && /se rencontrent/.test(f.message)), "two 40 mm tenons from adjacent faces of a 50 mm leg meet");
  const mitred = w9(leg([mt("M1", "+X", [350, 25], { mitre: true }), mt("M2", "+Z", [25, 350], { mitre: true })]));
  assert.ok(mitred.some((f) => f.severity === "info" && /onglet/.test(f.message)), "mitred : said, an info"); K.flush();
});
