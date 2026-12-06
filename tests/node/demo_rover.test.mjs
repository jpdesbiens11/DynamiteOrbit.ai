/* The Rover example : the product of the guided tour of DynamiteAgile, in 3D — every part builds, the assembly is nothing
   but instances and mates and solves without a conflict, nothing collides, every joint is healthy, the BOM carries the
   part numbers of its bill of materials and the screws its joints ask for. */
import test from "node:test";
import assert from "node:assert/strict";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";
import { buildPart, validateSpec } from "../../web/js/cad/build.js";
import { solve, solveLevels, candidates, bom, hardware } from "../../web/js/core/assembly_logic.js";
import { flatAsm } from "../../web/js/core/asm_levels.js";
import { looseIn, dissolveSub } from "../../web/js/core/asm_form.js";
import { jointHealth } from "../../web/js/core/joint_health.js";
import { matPoint } from "../../web/js/cad/vec.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { kernel } from "./kernel_helper.mjs";
import { bringAsmVariant } from "../../web/js/core/variant_bring.js";
import { liveAsm } from "../../web/js/core/asm_live.js";
import { patternPoints } from "../../web/js/cad/interfaces.js";

const r1 = (x) => Math.round(x * 10) / 10;
/* the box of a part once placed */
const placed = (bb, m) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const x of [bb[0], bb[3]]) for (const y of [bb[1], bb[4]]) for (const z of [bb[2], bb[5]]) { const p = matPoint(m, [x, y, z]); for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p[a]); hi[a] = Math.max(hi[a], p[a]); } } return [...lo, ...hi].map(r1); };

test("the Rover carries the part numbers of its bill of materials, each part with its interfaces", () => {
  const ids = DEMO_ROVER.parts.map((p) => p.id);
  assert.equal(ids.length, 33); assert.equal(new Set(ids).size, 33, "the 24 parts of the first version, the 8 of v2 and the twin of RVR-PCBA (v0.287.0)");
  for (const pn of ["RVR-1010-01", "RVR-1020-01", "RVR-1040-02", "RVR-2200-04", "RVR-2210-01", "RVR-2211-01", "RVR-3100-01", "RVR-3120-01", "RVR-3130-01", "RVR-3140-02", "RVR-3141-01", "RVR-3150-02", "RVR-3160-01", "RVR-5030-01", "RVR-5050-01", "RVR-5070-01", "RVR-5080-01", "RVR-5090-02", "RVR-5170-01", "RVR-5180-01", "RVR-5190-03", "RVR-5220-01"]) assert.ok(ids.includes(pn), pn);
  for (const p of DEMO_ROVER.parts) { assert.deepEqual(validateSpec(p).errors, [], p.id); assert.ok(p.function && p.interfaces.length, `${p.id} says what it does and how it is held`); for (const i of p.interfaces) assert.ok(i.key && i.partner, `${p.id} ${i.id}`); }
  /* by modules (v0.94) : the product is two sub-assemblies and the joint between them ; opened, it is the thirty parts and the twenty-nine joints it always was */
  const [top, tray, roll] = DEMO_ROVER.assemblies, find = (id) => DEMO_ROVER.assemblies.find((a) => a.id === id) || null, asm = flatAsm(top, find);
  assert.deepEqual(DEMO_ROVER.assemblies.map((a) => a.id), ["RVR-ASM", "RVR-ELEC-ASM", "RVR-ROLL-ASM"]); assert.deepEqual(top.instances.map((i) => [i.id, i.asm, !!i.fixed]), [["roulant", "RVR-ROLL-ASM", true], ["plateau", "RVR-ELEC-ASM", false]]);
  assert.deepEqual(top.mates.map((m) => [m.id, m.a.inst, m.b.inst]), [["M1", "plateau~plaque", "roulant~chassis"]], "one joint at the top : the plate of the tray on the posts of the chassis");
  assert.deepEqual([tray.instances.length, tray.mates.length, roll.instances.length, roll.mates.length], [26, 25, 17, 16], "v2 adds instances, the first version keeps its own (each at Off in the other's variant)"); assert.deepEqual([tray.instances.filter((i) => i.fixed).map((i) => i.id), roll.instances.filter((i) => i.fixed).map((i) => i.id)], [["plaque"], ["chassis"]], "each module has its ground");
  assert.deepEqual(looseIn(tray, tray.instances.map((i) => i.id)), []); assert.deepEqual(looseIn(roll, roll.instances.map((i) => i.id)), [], "inside a module every part is held by a joint of the module");
  assert.equal(asm.instances.length, 29, "v2 at On : 29 parts"); const O = JSON.parse(JSON.stringify(DEMO_ROVER)); bringAsmVariant(O, "RVR-ASM", "Origine"); assert.equal(flatAsm(O.assemblies[0], (id) => O.assemblies.find((a) => a.id === id)).instances.length, 30, "« Origine » : the thirty of the first version"); assert.deepEqual(top.plan.order, ["roulant", "plateau"]); assert.equal(tray.plan.order.length + roll.plan.order.length, 43);
  assert.deepEqual(fromDwiz(toDwiz(DEMO_ROVER.parts[6])), JSON.parse(JSON.stringify(DEMO_ROVER.parts[6])), "the laser-cut plate travels in a .dwiz file");
});

test("the Rover builds, mates itself, and nothing collides — its first version, brought back by « Origine », exactly as it was", async () => {
  const D = JSON.parse(JSON.stringify(DEMO_ROVER)); bringAsmVariant(D, "RVR-ASM", "Origine");      // v0.287.0 : « Variante, rien de perdu »
  const K = await kernel(), built = {};
  for (const s of D.parts) { built[s.id] = buildPart(K, s); assert.deepEqual(built[s.id].log.filter((l) => l.level === "error"), [], s.id); }
  const find = (id) => D.assemblies.find((a) => a.id === id) || null, { asm, sol } = solveLevels(JSON.parse(JSON.stringify(D.assemblies[0])), built, find);      // through its two modules
  assert.deepEqual(sol.problems, []); assert.deepEqual(sol.floating, []); assert.equal(candidates(asm, built).length, 0, "every interface has found its twin");
  const box = Object.fromEntries(asm.instances.filter((i) => !i.off).map((i) => [i.id.split("~").pop(), placed(built[i.part].bbox, sol.placements[i.id])]));
  assert.deepEqual(box.plaque, [30, -10, 53, 240, 110, 57], "the plate sits on its 50 mm posts");
  assert.deepEqual(box.boitier, [36, 2, 57, 186, 98, 105], "the enclosure stands on the plate");
  assert.deepEqual([box.roue_av_g[1], box.roue_av_d[4]], [117, -17], "the wheels stand outside the axle beams, left and right");
  assert.ok(box.convertisseur[5] === 53 && box.convertisseur[2] > 20, "the converter hangs under the plate, above the battery");
  assert.deepEqual([box.pare_chocs[0], box.pare_chocs[2], box.pare_chocs[5]], [270, -2, 20], "the bumper pivots at the front, upright");
  assert.ok(box.us_gauche[4] > box.us_centre[4] && box.us_droite[1] < box.us_centre[1], "the side sensors look outward");
  const all = Object.values(box).reduce((a, b) => [0, 1, 2].map((k) => Math.min(a[k], b[k])).concat([3, 4, 5].map((k) => Math.max(a[k], b[k]))));
  assert.deepEqual(all, [0, -49, -26, 296, 149, 121], "296 × 198 × 147 mm, wheels on the ground 26 mm under the floor");
  /* real interference : the common volume of every pair of instances whose boxes meet */
  const leaf = (id) => asm.instances.find((x) => !x.off && x.id.split("~").pop() === id), ids = Object.keys(box), solids = (id) => built[leaf(id).part].bodies.map((q) => K.transform(q.shape, sol.placements[leaf(id).id])), hits = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = box[ids[i]], b = box[ids[j]]; if (![0, 1, 2].every((k) => Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k]) > -0.01)) continue;
    let v = 0; for (const sa of solids(ids[i])) for (const sb of solids(ids[j])) { try { v += K.props(K.common(sa, sb)).volume; } catch (e) { /* nothing in common */ } } if (v > 0.5) hits.push(`${ids[i]} × ${ids[j]} : ${r1(v)} mm³`); }
  assert.deepEqual(hits, []);
  const specs = Object.fromEntries(D.parts.map((p) => [p.id, p]));
  assert.deepEqual(jointHealth(asm, built, specs, sol).filter((r) => r.state !== "ok"), [], "every joint is healthy");
  const hw = hardware(asm, built), rows = bom(D, asm, built);
  assert.ok(hw.some((h) => /M3/.test(h.id)) && hw.some((h) => /M2\.5/.test(h.id)) && hw.some((h) => /INSERT-M3/.test(h.id)), "screws and inserts come from the joints");
  assert.equal(rows.find((r) => r.id === "RVR-1010-W").qty, 4); assert.equal(rows.find((r) => r.id === "RVR-3100-01").qty, 3); assert.equal(rows.find((r) => r.id === "RVR-3150-02").qty, 2);
  /* by modules or flat, it is the same product : dissolve the two modules and every part is where it was */
  const flatP = JSON.parse(JSON.stringify(D)); dissolveSub(flatP, "RVR-ASM", "roulant"); dissolveSub(flatP, "RVR-ASM", "plateau");
  const flat = flatP.assemblies[0], fsol = solve(liveAsm(flat), built), on = flat.instances.filter((i) => !i.off); assert.equal(on.length, 30); assert.equal(flat.mates.filter((m) => [m.a.inst, m.b.inst].every((x) => on.some((i) => i.id === x))).length, 29); assert.ok(flat.instances.every((i) => !i.asm)); assert.deepEqual(fsol.floating, []);
  for (const i of on) assert.deepEqual(placed(built[i.part].bbox, fsol.placements[i.id]), box[i.id], `${i.id} : the same place flat and by modules`);
  K.flush();
});

test("v0.287.0 — the Rover v2 : RVR-PCBA stacked over the Pi in the enclosure v2, a 3 cm step cleared, the infrared sensor low ; nothing collides", async () => {
  const D = JSON.parse(JSON.stringify(DEMO_ROVER)), top = D.assemblies[0];
  assert.deepEqual([top.variantOn, ...top.variants.map((v) => v.name)], ["Rover v2 — RVR-PCBA", "Origine", "Rover v2 — RVR-PCBA"], "one click : the whole version, or the first one");
  for (const id of ["RVR-2200-04", "RVR-2210-01", "RVR-2211-01", "RVR-1010-01"]) { const p = D.parts.find((x) => x.id === id); assert.deepEqual(p.variants.map((v) => v.name), ["Origine", "v2 — RVR-PCBA"], id); assert.equal(p.variantOn, "v2 — RVR-PCBA"); }
  const twin = D.parts.find((p) => p.family === "pcb"); assert.equal(D.boards[0].part, twin.id); assert.equal(twin.interfaces[0].key, "pcb_rvr-pcba", "the twin's holes : an interface the standoffs take");
  const K = await kernel(), built = {}; for (const s of D.parts) { built[s.id] = buildPart(K, s); assert.deepEqual(built[s.id].log.filter((l) => l.level === "error"), [], s.id); }
  const find = (id) => D.assemblies.find((a) => a.id === id) || null, { asm, sol } = solveLevels(JSON.parse(JSON.stringify(top)), built, find);
  assert.deepEqual(sol.problems, []); assert.deepEqual(sol.floating, []); assert.equal(candidates(asm, built).length, 0);
  const live = asm.instances.filter((i) => !i.off), box = Object.fromEntries(live.map((i) => [i.id.split("~").pop(), placed(built[i.part].bbox, sol.placements[i.id])]));
  assert.ok(!box.pwm && !box.us_centre && !box.del && !box.support_hall, "the modules, the ultrasonics, the lid LED and the Hall sensor stay in « Origine »");
  const twinInst = live.find((i) => i.id.split("~").pop() === "carte"), laminate = placed(built[twinInst.part].bodies.find((b) => b.name === "board").bbox, sol.placements[twinInst.id]);
  assert.ok(laminate[2] > box.pi_v2[5] + 3, "the board over the Pi : 3 mm and more above its ports (v0.335.0 : the laminate — the tails of its through-hole headers, drawn since, go 1,8 mm under it)");
  assert.ok(box.carte[2] > box.pi_v2[5], "and the tails of its headers clear the Pi");
  for (const k of [0, 1]) assert.ok(box.carte[k] > box.boitier[k] && box.carte[k + 3] < box.boitier[k + 3], "the board inside the enclosure"); assert.ok(box.carte[5] < box.boitier[5] - 4, "under its lid");
  assert.ok(box.arret[0] + 4 > box.carte[3], "the column of the e-stop is clear of the board");
  const ground = -26; assert.ok(box.pare_chocs[2] - ground >= 35, `the bumper ${box.pare_chocs[2] - ground} mm above the ground : a 3 cm step`); assert.ok(D.parts.find((p) => p.id === "RVR-1010-01").params.TZ.value + 26 >= 35, "the front cross-member too");
  const irAxis = (box.ir[2] + box.ir[5]) / 2 - ground; assert.ok(irAxis <= 80 && irAxis > 40, `the infrared sensor's axis ${irAxis} mm above the ground`); assert.ok(irAxis + ground > box.pare_chocs[5] + 5, "it looks over the bumper");
  assert.equal(["pe_arriere_d", "pe_arriere_g", "pe_avant"].filter((k) => box[k]).length, 3, "three glands : IPX4, no open notch");
  const leaf = (id) => live.find((x) => x.id.split("~").pop() === id), ids = Object.keys(box), solids = (id) => built[leaf(id).part].bodies.map((q) => K.transform(q.shape, sol.placements[leaf(id).id])), hits = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = box[ids[i]], b = box[ids[j]]; if (![0, 1, 2].every((k) => Math.min(a[k + 3], b[k + 3]) - Math.max(a[k], b[k]) > -0.01)) continue;
    let v = 0; for (const sa of solids(ids[i])) for (const sb of solids(ids[j])) { try { v += K.props(K.common(sa, sb)).volume; } catch (e) { /* nothing in common */ } } if (v > 0.5) hits.push(`${ids[i]} × ${ids[j]} : ${r1(v)} mm³`); }
  assert.deepEqual(hits, []);
  assert.deepEqual(jointHealth(asm, built, Object.fromEntries(D.parts.map((p) => [p.id, p])), sol).filter((r) => r.state !== "ok"), [], "every joint is healthy, the twin's too");
  /* the enclosure and the plate : the screws of v2 17 mm and more from the posts of the chassis (the first version had them 2,2 mm apart) */
  const plate = built["RVR-2200-04"].interfaces, pts = (id) => { const i = plate.find((x) => x.id === id); return patternPoints(i.params.pattern).map(([x, y]) => [i.at[0] + x, i.at[1] + y]); };
  const gap = Math.min(...pts("IF1").flatMap((a) => pts("IF2").map((b) => Math.hypot(a[0] - b[0], a[1] - b[1])))); assert.ok(gap > 15, `${gap} mm between a post and an enclosure screw`);
  K.flush();
});
