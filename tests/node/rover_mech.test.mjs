/* v0.287.0 — the Rover's mechanics, and the platform defects its audit found : the twin of a board mates by the interface of its holes ; a
   part variant puts interfaces aside ; a polymer plate cut by the laser gets its own rules ; DFA-01 sees a fixed sub-assembly ; IF-01 measures
   the body that holds the interface ; a through pocket of a laser-cut part is cut by the laser ; the workshop and the report leave a bought part
   to its maker ; the life cycle of a product with a bought battery speaks of a product. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEMO_ROVER } from "../../web/js/demo/demo_rover.js";
import { roverBoard } from "../../web/js/demo/demo_rover_board.js";
import { twinPart, mountInterface, boardFromPart, syncTwins } from "../../web/js/pcba/twin.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { buildPart } from "../../web/js/cad/build.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { checkAssembly } from "../../web/js/analysis/dfa_rules.js";
import { routing } from "../../web/js/cad/shop.js";
import { stairOf } from "../../web/js/core/stairs.js";
import { lcaInventory } from "../../web/js/core/lca.js";
import { MAT } from "../../web/js/core/lca_data.js";
import { methodById } from "../../web/js/core/methods.js";
import { NEWS } from "../../web/js/core/whats_new.js";
import { DEMO_SEEDS, seedOf } from "../../web/js/demo/demo_seeds.js";
import { kernel } from "./kernel_helper.mjs";

const read = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8"), part = (id) => JSON.parse(JSON.stringify(DEMO_ROVER.parts.find((p) => p.id === id)));
const rules = (r, id) => r.findings.filter((f) => (f.rule || f.id) === id);

test("the twin of a board : the interface of its holes, mateable ; one hole each when read back ; given once to a twin that had none", () => {
  const B = roverBoard(), i = mountInterface(B); assert.equal(i.key, "pcb_rvr-pcba"); assert.equal(i.params.screw, "M3"); assert.deepEqual(i.at, [50, 36]); assert.equal(i.params.pattern.pts.length, 4);
  const tw = twinPart(B, LIBRARY); assert.deepEqual(tw.interfaces, [i]); assert.equal(boardFromPart(tw).holes.length, 4, "the holes of the pcb block and of the interface are the same holes");
  const old = { ...tw, interfaces: [] }, p = { parts: [old], boards: [{ ...B, part: tw.id }] }; syncTwins(p, LIBRARY); assert.equal(p.parts[0].interfaces[0].key, "pcb_rvr-pcba", "a twin born before : its interface, once");
  const mine = { ...tw, interfaces: [{ id: "X", type: "planar" }] }, q = { parts: [mine], boards: [{ ...B, part: tw.id }] }; syncTwins(q, LIBRARY); assert.deepEqual(q.parts[0].interfaces.map((x) => x.id), ["X"], "what a twin owns is kept");
});

test("a part variant puts an interface aside : no hole, nothing to mate", async () => {
  const K = await kernel(), plate = part("RVR-2200-04"), on = buildPart(K, plate).interfaces.map((x) => x.id);
  assert.ok(on.includes("IF14") && !on.includes("IF3"), "v2 : the board's seat, not the module's"); plate.interfaces = plate.interfaces.map((x) => ({ ...x, suppressed: x.id === "IF14" ? true : undefined }));
  assert.ok(!buildPart(K, plate).interfaces.some((x) => x.id === "IF14")); K.flush();
});

test("a polymer plate cut by the laser : no punching rule, the cutter's edge distance (LP-01) ; a steel plate keeps SM-06", async () => {
  const K = await kernel(), plate = part("RVR-2200-04"), r = checkPart(plate, buildPart(K, plate));
  assert.equal(rules(r, "SM-06").length, 0, "nothing is punched in PMMA"); assert.equal(rules(r, "SM-04").length, 0); assert.ok(r.rules.includes("LP-01"));
  const steel = { ...part("RVR-2200-04"), material: "STEEL-1018" }, rs = checkPart(steel, buildPart(K, steel)); assert.ok(rules(rs, "SM-06").length > 0, "M3 holes in 4 mm steel : the punch rule stands");
  assert.match(methodById("sendcutsend-acrylic").uses + methodById("sendcutsend-acrylic").check, /1,5/); K.flush();
});

test("IF-01 measures the body that holds the interface — a bracket's foot, not the board it carries", async () => {
  const K = await kernel(); for (const id of ["RVR-3100-01", "RVR-3120-01"]) { const s = part(id); delete s.interfaces[0].body; const r = checkPart(s, buildPart(K, s)); assert.equal(rules(r, "IF-01").filter((f) => f.severity === "error").length, 0, id); } K.flush();
});

test("DFA-01 : a sub-assembly fixed in its parent is fixed, every part of it", () => {
  const asm = { id: "T", instances: [{ id: "s~a", part: "A", group: "s" }, { id: "s~b", part: "B", group: "s" }, { id: "c", part: "C" }], mates: [{ id: "M1", a: { inst: "c", iface: "IF1" }, b: { inst: "s~a", iface: "IF1" } }], groups: { s: { fixed: true } } };
  const r = checkAssembly(asm, {}); assert.equal(r.findings.filter((f) => (f.rule || f.id) === "DFA-01").filter((f) => f.feature === "c" || /Aucune instance fixe/.test(f.message)).length, 0);
});

test("a through pocket of a laser-cut part is cut by the laser, in the same pass ; the workshop and the report leave a bought part to its maker", async () => {
  const K = await kernel(), plate = part("RVR-2200-04"), steps = routing(plate, buildPart(K, plate)).steps; K.flush();
  assert.ok(steps.some((s) => s.kind === "cut" && s.source === "passe_cables_v2")); assert.ok(!steps.some((s) => s.kind === "machine"), "no rework on a drill press");
  const st = stairOf("fab", [], { parts: [{ id: "CH", process: "purchased", family: "purchased" }, part("RVR-2210-01"), part("RVR-2200-04")], assemblies: [] });
  assert.ok(!st || !/CH/.test(JSON.stringify(st)), "the workshop's default part is one it plays — never the bought chassis");
  assert.match(read("web/js/modules/report.js"), /const bought = s\.purchased \|\| s\.process === "purchased"/); assert.match(read("web/js/modules/fab.js"), /empty: "Choisir la pièce à jouer…"/);
});

test("the life cycle of the Rover : its LiPo counts its 16,3 Wh, its plate PMMA (an example, said), no wirebond and no module words ; a bought part's making is its supply", async () => {
  const K = await kernel(), masses = {}; for (const s of DEMO_ROVER.parts) masses[s.id] = { g: buildPart(K, s).mass }; K.flush();
  const inv = lcaInventory(DEMO_ROVER, { masses }); assert.equal(Math.round(inv.kwh * 1e5), 1628); assert.equal(inv.pack, false);
  assert.ok(!inv.lines.some((l) => /bond|encapsulant|eol-test/.test(l.key)), "a bought battery : no wirebonds, no end-of-line cycle"); assert.match(inv.lines.find((l) => l.key === "A3a:build").item, /produit/);
  assert.equal(MAT.PMMA.sure, false); assert.ok(inv.lines.some((l) => l.mat === "PMMA" && l.factor === MAT.PMMA.v));
  const wheel = inv.lines.find((l) => l.key === "A3p:proc:RVR-1010-W"); assert.ok(wheel && wheel.stage === "A1" && /Moulding at the supplier/.test(wheel.term), "an ABS wheel is moulded at its supplier — in its supply");
});

test("v0.287.0 : said, sourced, offered again to a kept copy", () => {
  for (const id of ["rover-v2", "rover-variant-bring", "rover-twin-mate", "rover-pf-dfx", "rover-put-to-test"]) assert.ok(NEWS.some((n) => n.id === id && n.v === "0.287.0"), id);
  assert.ok(seedOf({ id: `${DEMO_ROVER.id}-123` }, DEMO_SEEDS), "a copy of the Rover is known : its new points are offered");
  assert.deepEqual(DEMO_ROVER.history.points.map((p) => [p.branch, !!p.by, p.at.slice(0, 10)]), [["MAIN", true, "2026-11-23"], ["Rover v2 — RVR-PCBA", true, "2026-11-30"]], "each point dated by hand and signed");
});

test("the Rover put to the test : four load cases kept, four calculations computed by run() and kept, plate A and enclosure B released by someone else", async () => {
  const { run } = await import("../../web/js/analysis/physics/index.js"), { revisionOf } = await import("../../web/js/core/plm_review.js"), { caseList } = await import("../../web/js/analysis/fea/case_store.js");
  assert.deepEqual(DEMO_ROVER.cases.map((c) => c.id), ["RVR-2200-04", "RVR-3160-01", "RVR-2210-01", "RVR-PCBA-PCB"]); for (const c of DEMO_ROVER.cases) { assert.equal(caseList(DEMO_ROVER, c.id).length, 1); assert.ok(c.fixed.length && c.loads.length, c.id); }
  const K = await kernel(); for (const c of DEMO_ROVER.cases) { const ids = buildPart(K, DEMO_ROVER.parts.find((p) => p.id === c.id)).interfaces.map((x) => `iface:${x.id}`); for (const r of [...c.fixed, ...c.loads.map((l) => l.region)]) assert.ok(r.startsWith("face:") || ids.includes(r), `${c.id} : ${r} exists on the v2 part`); } K.flush();
  for (const r of DEMO_ROVER.physics) { const again = run(r.model, r.inputs); assert.equal(again.verdict, r.verdict, r.name); assert.ok(DEMO_ROVER.parts.some((p) => p.id === r.part), r.part); assert.match(r.why, /exemple|équivalente|supposé/, "an equivalent load or an example, said"); }
  for (const id of ["RVR-2200-04", "RVR-2210-01"]) { const v = revisionOf(DEMO_ROVER, `part:${id}`, DEMO_ROVER.parts.find((p) => p.id === id)); assert.equal(v.state, "released"); assert.ok(v.moved, "v2 is the next revision, in work"); assert.notEqual(v.rec.by, v.rec.review.by, "the approver is not the author"); assert.ok(v.rec.review.open.length); }
  assert.equal(DEMO_ROVER.drawing.uos.sure, true); assert.ok(DEMO_ROVER.drawing.drawnBy && DEMO_ROVER.drawing.approvedBy && DEMO_ROVER.drawing.organisation);
});
