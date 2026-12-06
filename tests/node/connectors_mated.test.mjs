/* The connectors, plugged in (JP, 6 décembre 2026 : « vas-t'on voir des connecteurs au bout des harnais de type mâle et le même connecteur femelle
   en 3D sur la carte… difficile de s'imaginer ces interfaces s'ils ne sont pas connectés et dur à vérifier aussi ») : the twin of a board draws each
   connector of a series by its model, every pin on the pad of the same number, at any of its four turns and on either face ; the housing on the
   other side mates with it alone, at its seat, nothing in common ; a module of the commerce declares its connectors ; the harness's ends name
   their housings and the guide checks the series, the ways, the keying, what is not reached, the room to unplug and the mated state ; the example
   of the harness opens plugged in ; the Rover's connectors each have their series and their housing.
   node --test tests/node/connectors_mated.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { placeSolid, extent, box, cyl, prism } from "../../web/js/cad/connector_solids.js";
import { matingSolids } from "../../web/js/cad/connector_mating.js";
import { matPoint } from "../../web/js/cad/vec.js";
import { boardConnectors, seriesOfPackage, modelFrame, placedSolids, connectorKey, fitOnPads } from "../../web/js/pcba/board_connectors.js";
import { twinPart, twinBlocks } from "../../web/js/pcba/twin.js";
import { resolveBoard, emptyBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { roverBoard } from "../../web/js/demo/demo_rover_board.js";
import { boardHousing, housingFor, moduleTargets, syncModuleConnectors, moduleConnectorProblems, matingTargets, moduleKey } from "../../web/js/core/board_mating.js";
import { matingChecks, pluggedState, unplugAccess, connectorKeys } from "../../web/js/core/harness_mating.js";
import { exampleHarnessSet, EXAMPLE_ENDS } from "../../web/js/core/harness_example.js";
import { attachHarness } from "../../web/js/core/harness_attach.js";
import { harnessChecks, tidyHarness } from "../../web/js/core/harness.js";
import { bomRows } from "../../web/js/core/harness_doc.js";
import { solveLevels, autoMate } from "../../web/js/core/assembly_logic.js";
import { examplesIn, dropAllExamples } from "../../web/js/core/examples.js";
import { BOOK_HARNESS } from "../../web/js/analysis/dfx_rules_harness.js";
import skill from "../../web/js/skills/data/wire-harness.js";
import skillFr from "../../web/js/skills/fr/wire-harness.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b} ± ${tol}`);
const centre = (s) => { const [lo, hi] = extent(s); return lo.map((v, i) => (v + hi[i]) / 2); };

test("a solid turned by a quarter turn stays what it is : its box is the box of its turned corners", () => {
  const Rs = [[[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]]];
  const solids = [box("b", "", [1, 2, 3], [4, 5, 6]), cyl("c", "", [1, 2, 3], "Z", 2, 5), cyl("x", "", [1, 2, 3], "X", 2, 5), prism("p", "", "XY", [[0, 0], [3, 0], [0, 2]], 1, 4), prism("q", "", "XZ", [[0, 0], [3, 0], [0, 2]], 1, 4), prism("r", "", "YZ", [[0, 0], [3, 0], [0, 2]], 1, 4)];
  for (const R of Rs) for (const s of solids) {
    const t = [7, -3, 2], [lo, hi] = extent(s), P = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => [a ? hi[0] : lo[0], b ? hi[1] : lo[1], c ? hi[2] : lo[2]].map((v, i) => 0) )));
    const corners = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => [a ? hi[0] : lo[0], b ? hi[1] : lo[1], c ? hi[2] : lo[2]]))).map((p) => [0, 1, 2].map((i) => R[i][0] * p[0] + R[i][1] * p[1] + R[i][2] * p[2] + t[i]));
    const [l2, h2] = extent(placeSolid(s, R, t)); assert.ok(P.length === 8);
    for (let i = 0; i < 3; i++) { near(l2[i], Math.min(...corners.map((p) => p[i])), 1e-6, `${s.id} lo ${i}`); near(h2[i], Math.max(...corners.map((p) => p[i])), 1e-6, `${s.id} hi ${i}`); }
  }
});

test("the Rover's connectors : each with its series and its housing, or said why not ; every pin on its pad", () => {
  const B = roverBoard(), C = boardConnectors(B, LIBRARY), by = (r) => C.find((c) => c.ref === r);
  for (const r of ["J2", "J5", "J6", "J7", "J8", "J9", "J10", "J11"]) assert.deepEqual([by(r).series, by(r).mating, by(r).end], ["jst-ph", "plug", "housing"], r);
  for (const r of ["J3", "J4"]) assert.deepEqual([by(r).series, by(r).mating, by(r).end, by(r).n], ["samtec-tsw", "socket", "housing", 3], r);
  assert.equal(by("J1").end, "ferrule", "J1 : a screw terminal takes ferrules, no housing"); assert.equal(by("J1").series, null);
  assert.equal(by("J12").end, "tool", "J12 : the programming header takes no harness");
  assert.deepEqual(by("J2").nets, ["+5V", "+5V", "GND", "GND", "UART_TX", "UART_RX"]);
  const R = resolveBoard(B, LIBRARY);
  for (const c of C.filter((x) => x.series)) {
    const F = modelFrame({ at: c.at, rot: c.rot, side: c.side, t: B.board.t, d: c.d }), pins = placedSolids(c.S, c.n, F).filter((s) => /^p\d+$/.test(s.id));
    assert.equal(pins.length, c.n, c.ref);
    for (const p of pins) { const pad = R.pads.find((q) => q.ref === c.ref && q.n === p.id.slice(1)), [x, y] = centre(p); near(x, pad.x, 6e-3, `${c.ref} ${p.id} x`); near(y, pad.y, 6e-3, `${c.ref} ${p.id} y`); }
    assert.equal(c.key, connectorKey(B.id, c.ref));
  }
  const tw = twinPart({ ...B, part: null }, LIBRARY);
  assert.equal(tw.pcb.components.filter((x) => x.model).length, 10, "ten connectors drawn by their series on the twin");
  assert.deepEqual(tw.interfaces.map((i) => i.id), ["IF1"], "the twin's own interfaces stay those it owns : the « Raccordement » are born at build time");
  assert.equal(seriesOfPackage("JST-PH-4").series, "jst-ph"); assert.equal(seriesOfPackage("SOIC-8"), null); assert.equal(seriesOfPackage("TB-3-5.08").end, "ferrule");
  assert.equal(fitOnPads(SERIES_OF("jst-ph"), 3, [{ n: "1", x: 0, y: 0 }, { n: "2", x: 2.54, y: 0 }, { n: "3", x: 5.08, y: 0 }]).miss > 0.05, true, "a land pattern of another pitch : not the series'");
});
import { SERIES } from "../../web/js/cad/connector_series.js";
const SERIES_OF = (id) => SERIES[id];

/* a board with one connector of each kind, at a turn and on a face */
function testBoard(rot, side) {
  const b = { ...emptyBoard("TB", "Carte d'essai"), parts: [{ ref: "J1", comp: "J-WTB-4", at: [30, 20], rot, side }, { ref: "J2", comp: "J-HDR-1x03", at: [12, 10], rot, side }], nets: [{ name: "A", pins: ["J1.1", "J2.1"] }, { name: "B", pins: ["J1.4"] }] };
  return b;
}
test("kernel : at each of its four turns, on both faces, the housing mates alone on its header — its sockets on the pins, nothing in common", async () => {
  const K = await kernel();
  for (const side of ["top", "bottom"]) for (const rot of [0, 90, 180, 270]) {
    const B = testBoard(rot, side), tw = twinPart({ ...B, part: null }, LIBRARY), bt = buildPart(K, tw);
    assert.deepEqual(bt.log.filter((l) => l.level === "error"), [], `${side} ${rot}`);
    for (const c of boardConnectors(B, LIBRARY)) {
      const h = boardHousing(B, c.ref, LIBRARY, { id: "H" }), bh = buildPart(K, h), asm = { id: "A", instances: [{ id: "t", part: tw.id, fixed: true }, { id: "h", part: "H" }], mates: [] }, built = { [tw.id]: bt, H: bh };
      assert.equal(autoMate(asm, built).length, 1, `${side} ${rot} ${c.ref} : one key, one mate`);
      const M = solveLevels(asm, built, () => null).sol.placements.h;
      for (const a of bt.bodies.filter((b) => b.name === "board" || b.name === c.ref || b.name.startsWith(`${c.ref}~`))) for (const b of bh.bodies) { const v = K.props(K.common(a.shape, K.transform(b.shape, M))).volume || 0; assert.ok(v < 1e-6, `${side} ${rot} ${c.ref} : ${a.name} and ${b.name} share ${v} mm³`); }
      const F = modelFrame({ at: c.at, rot: c.rot, side: c.side, t: 1.6, d: c.d }), pins = placedSolids(c.S, c.n, F).filter((s) => /^p\d+$/.test(s.id)), socks = matingSolids(c.S, c.n);
      for (const p of pins) { const s = socks.find((x) => x.id === `${c.S.model === "strip" ? "h" : "p"}${p.id.slice(1)}`), q = matPoint(M, centre(s)), [x, y] = centre(p); near(Math.hypot(q[0] - x, q[1] - y), 0, 6e-3, `${side} ${rot} ${c.ref} ${p.id} : its socket on its axis`); }
      near(Math.sign(matPoint(M, [0, 0, 1])[2] - matPoint(M, [0, 0, 0])[2]), side === "top" ? 1 : -1, 0, `${side} : the housing on the side of its header`);
    }
    if (K.flush) K.flush();
  }
});

test("kernel : the Rover's twin builds with its connectors by series, and the housing of each mates on it with nothing in common", async () => {
  const K = await kernel(), B = roverBoard(), tw = twinPart({ ...B, part: null }, LIBRARY), bt = buildPart(K, tw);
  assert.deepEqual(bt.log.filter((l) => l.level === "error"), []);
  const cn = bt.interfaces.filter((i) => /^CN_/.test(i.id)); assert.equal(cn.length, 10); assert.ok(cn.every((i) => i.key === connectorKey(B.id, i.id.slice(3)) && i.face === "+Z"));
  assert.ok(bt.bodies.some((b) => b.name === "J2~UART_TX" && b.net === "UART_TX"), "a contact carries the net of its pin");
  for (const c of boardConnectors(B, LIBRARY).filter((x) => x.series)) {
    const h = boardHousing(B, c.ref, LIBRARY, { id: "H" }), bh = buildPart(K, h), asm = { id: "A", instances: [{ id: "t", part: tw.id, fixed: true }, { id: "h", part: "H" }], mates: [] }, built = { [tw.id]: bt, H: bh };
    assert.equal(autoMate(asm, built).length, 1, c.ref); assert.equal(h.library.mates, c.key); assert.equal(h.library.poles, c.n);
    const M = solveLevels(asm, built, () => null).sol.placements.h;
    for (const a of bt.bodies.filter((b) => b.name === "board" || b.name === c.ref || b.name.startsWith(`${c.ref}~`))) for (const b of bh.bodies) { const v = K.props(K.common(a.shape, K.transform(b.shape, M))).volume || 0; assert.ok(v < 1e-6, `${c.ref} : ${a.name} and ${b.name} share ${v} mm³`); }
  }
  assert.throws(() => boardHousing(B, "J1", LIBRARY), /embout|ferrule|bornier/i); assert.throws(() => boardHousing(B, "J99", LIBRARY), /aucun connecteur/);
});

test("a module of the commerce declares its connectors : the header drawn, its « Raccordement » written, the same twice", () => {
  const p = { id: "MOD", features: [{ op: "box", id: "carte", size: [30, 20, 1.6], at: [0, 0, 0] }], interfaces: [{ id: "IF1", type: "planar" }], connectors: [{ ref: "J1", series: "jst-ph", poles: 3, at: [15, 5, 1.6], face: "+Z", rot: 90, nets: ["A", "B", "C"] }] }, P = { parts: [p] };
  syncModuleConnectors(P); const once = JSON.stringify(p); syncModuleConnectors(P); assert.equal(JSON.stringify(p), once, "idempotent");
  assert.deepEqual(p.interfaces.map((i) => i.id), ["IF1", "CN_J1"]); assert.equal(p.interfaces[1].key, moduleKey("MOD", "J1")); assert.equal(p.interfaces[1].rot, 90);
  assert.ok(p.features.filter((f) => /^cn\.J1\./.test(f.id)).length > 5); assert.ok(p.bodies["cn:J1~B"].net === "B");
  assert.deepEqual(moduleTargets(p).map((t) => [t.key, t.n]), [[moduleKey("MOD", "J1"), 3]]);
  assert.equal(moduleConnectorProblems({ connectors: [{ ref: "J9", series: "nope", poles: 2 }, { ref: "J8", series: "phoenix-mstb", poles: 2 }] }).length, 2);
  p.connectors = []; syncModuleConnectors(P); assert.deepEqual(p.interfaces.map((i) => i.id), ["IF1"], "a connector taken out takes its header and its interface with it");
});

test("the example of the harness opens plugged in : its three housings mated, its ends where the assembly puts them, nothing to correct, nothing in common", async () => {
  const K = await kernel(), X = exampleHarnessSet(), built = {};
  for (const p of X.parts) { built[p.id] = buildPart(K, p); assert.deepEqual(built[p.id].log.filter((l) => l.level === "error"), [], p.id); }
  const asm = X.assembly, sol = solveLevels(asm, built, () => null).sol, H = X.parts.find((p) => p.id === X.harness), project = { parts: X.parts, boards: [X.board], assemblies: [asm] };
  const a = attachHarness(H.harness, { instances: asm.instances, placements: sol.placements, built, specOf: (id) => X.parts.find((p) => p.id === id) });
  assert.deepEqual(a.lost, []);
  for (const e of a.def.ends) { near(Math.hypot(...e.at.map((v, i) => v - EXAMPLE_ENDS[e.id].at[i])), 0, 0.01, `${e.id} : where its housing puts it`); assert.deepEqual(e.dir, EXAMPLE_ENDS[e.id].dir); }
  assert.deepEqual(pluggedState(H.harness, project, LIBRARY).map((s) => s.state), ["mated", "mated", "mated"]);
  const G = [...harnessChecks(H.harness, project, { attached: true }), ...matingChecks(H.harness, project, LIBRARY)];
  assert.deepEqual(G.filter((g) => ["error", "todo", "warn"].includes(g.level)).map((g) => g.text), [], "nothing to correct");
  for (const i of asm.instances) { if (i.routed) continue; for (const b of built[i.part].bodies) for (const h of built[X.harness].bodies) { const v = K.props(K.common(K.transform(b.shape, sol.placements[i.id]), h.shape)).volume || 0; assert.ok(v < 0.01, `the harness crosses ${i.id} ${b.name} (${v} mm³)`); } }
  for (const [x, y] of [["h1", "brd"], ["h2", "sns"], ["h3", "mot"]]) for (const b of built[asm.instances.find((i) => i.id === x).part].bodies) for (const c of built[asm.instances.find((i) => i.id === y).part].bodies) { const v = K.props(K.common(K.transform(b.shape, sol.placements[x]), K.transform(c.shape, sol.placements[y]))).volume || 0; assert.ok(v < 1e-6, `${x} in ${y} : ${v}`); }
  const B = bomRows(H.harness, X.parts), contacts = B.filter((r) => r.item === "contact");
  assert.deepEqual(contacts.map((r) => [r.ref, r.qty]), [["jst-ph-contact", 10]], "the crimp contacts of the series of the housings");
  const P = JSON.parse(JSON.stringify(project)); assert.deepEqual(examplesIn(P).map((x) => x.kind)[0], "assembly"); dropAllExamples(P);
  assert.deepEqual([P.parts.length, P.boards.length, P.assemblies.length], [0, 0, 0], "« Retirer l'exemple » takes all of it out");
});

test("the guide : a housing of another series or of other ways, a connector that does not exist, a board connector no end reaches, the room to unplug", () => {
  const X = exampleHarnessSet(), project = { parts: X.parts, boards: [X.board], assemblies: [X.assembly] }, H = X.parts.find((p) => p.id === X.harness), def = tidyHarness(H.harness);
  const rules = (d, o) => matingChecks(d, project, LIBRARY, o).filter((g) => g.level !== "tip").map((g) => g.rule);
  const d1 = JSON.parse(JSON.stringify(def)); d1.ends[1].poles = 4; assert.ok(rules(d1).includes("HRN-12"), "the end says 4 ways, its housing 3");
  const d2 = JSON.parse(JSON.stringify(def)); d2.ends[0].ref = "J9"; assert.ok(rules(d2).includes("HRN-14"), "no J9 on the board");
  const d3 = JSON.parse(JSON.stringify(def)); delete d3.ends[0].inst; delete d3.ends[0].part; assert.deepEqual(matingChecks(d3, project, LIBRARY).filter((g) => g.rule === "HRN-14" && g.level === "todo").length, 1, "no housing on J1 : « Poser le boîtier d'en face »");
  const other = { ...X.parts.find((p) => p.id === "EX-HRN-H1"), id: "OTHER", library: { ...X.parts.find((p) => p.id === "EX-HRN-H1").library, ref: "molex-picoblade", mating: undefined } };
  const P2 = { ...project, parts: [...project.parts, other] }, d4 = JSON.parse(JSON.stringify(def)); d4.ends[0].part = "OTHER"; delete d4.ends[0].inst;
  const g4 = matingChecks(d4, P2, LIBRARY).map((g) => g.rule); assert.ok(g4.includes("HRN-12") && g4.includes("HRN-13"), "another series ; a housing the tool did not make : its keying to check");
  const asmOff = { ...X.assembly, instances: X.assembly.instances.filter((i) => i.id !== "sns") }, P3 = { ...project, assemblies: [asmOff] };
  assert.deepEqual(pluggedState(def, P3, LIBRARY).map((s) => s.state), ["mated", "free", "mated"], "the sensor out of the assembly : its housing plugs into nothing");
  const B2 = { ...X.board, parts: [...X.board.parts, { ref: "J2", comp: "J-WTB-2", at: [50, 20], rot: 0 }] }, P4 = { ...project, boards: [B2] };
  assert.ok(matingChecks(def, P4, LIBRARY).some((g) => g.rule === "HRN-14" && g.level === "tip" && /J2/.test(g.text)), "J2 of the board : no end reaches it");
  const acc = unplugAccess([{ end: "P1", label: "J1", inst: "h", dir: [0, 0, 1], skip: ["t"] }], [{ id: "h", box: [0, 0, 3, 10, 5, 12] }, { id: "t", box: [-5, -5, 0, 60, 40, 8] }, { id: "lid", name: "Couvercle", box: [-5, -5, 20, 60, 40, 22] }, { id: "far", box: [100, 0, 0, 110, 5, 5] }]);
  assert.deepEqual(acc[0].blockers, ["Couvercle"], "a lid 8 mm over the housing : no room to pull it");
  assert.ok(matingChecks(def, project, LIBRARY, { access: acc }).some((g) => g.rule === "HRN-15"));
  assert.ok(connectorKeys(project, LIBRARY).has(moduleKey("EX-HRN-SNS", "J1"))); assert.equal(matingTargets(project, LIBRARY).length, 3);
});

test("the rules : HRN-12 to HRN-16 in the book, each held by a rule of the skill, in English and in French", () => {
  const ids = BOOK_HARNESS[0].rules.map((r) => r.id);
  for (const k of [12, 13, 14, 15, 16]) assert.ok(ids.includes(`HRN-${k}`), `HRN-${k}`);
  const all = skill.sections.flatMap((s) => s.rules);
  for (const k of [12, 13, 14, 15, 16]) { const r = all.find((x) => x.check === `HRN-${k}`); assert.ok(r, `a rule of the skill held by HRN-${k}`); assert.ok(skillFr.rules[r.id], `${r.id} in French`); }
  assert.ok(twinBlocks({ ...roverBoard() }, LIBRARY).components.find((c) => c.ref === "J5").model.key === connectorKey("RVR-PCBA", "J5"));
});

import { ecoMap } from "../../web/js/core/eco.js";
import { disturbs } from "../../web/js/core/ai_disturb.js";
test("the ecosystem : a housing plugs into its connector ; a board that moves or drops that connector says so", () => {
  const X = exampleHarnessSet(), project = { parts: X.parts, boards: [X.board], assemblies: [X.assembly] }, E = ecoMap(project);
  assert.ok(E.edges.some((e) => e.kind === "plugs" && e.from === "part:EX-HRN-H1" && e.to === "board:EX-HRN-PCBA"), "H1 → the board");
  assert.ok(E.edges.some((e) => e.kind === "plugs" && e.from === "part:EX-HRN-H2" && e.to === "part:EX-HRN-SNS"), "H2 → the sensor module");
  const moved = { ...X.board, parts: [{ ...X.board.parts[0], at: [12, 20] }] }, gone = { ...X.board, parts: [] };
  assert.ok(disturbs(project, "board", X.board.id, moved).some((d) => d.kind === "harness" && /EX-HRN-H1/.test(d.text)));
  assert.ok(disturbs(project, "board", X.board.id, gone).some((d) => d.level === "break" && /EX-HRN-H1/.test(d.text)));
});

import { boardChecksGuide } from "../../web/js/pcba/guide.js";
test("the guide of a board : a connector the twin cannot draw by a series is said, to check ; the Rover's are all known", () => {
  const B = { ...emptyBoard("TB", "Carte d'essai"), parts: [{ ref: "J1", comp: "J-USB-C", at: [10, 10] }, { ref: "J2", comp: "J-HDR-2x05", at: [30, 20] }] };
  const g = boardChecksGuide(B, {}).filter((x) => x.field === "connectors"); assert.equal(g.length, 1); assert.equal(g[0].level, "warn"); assert.match(g[0].text, /J2/); assert.doesNotMatch(g[0].text, /J1,/, "the USB receptacle is a tool's, said on its line, not a box to check");
  assert.deepEqual(boardChecksGuide(roverBoard(), {}).filter((x) => x.field === "connectors"), [], "the Rover : J1 a screw terminal (ferrules), J12 a programming header — known, not to check");
});

import { refreshTwinComponents } from "../../web/js/pcba/twin.js";
test("a twin written before v0.335.0 : its connectors given back by their series at the opening — interfaces, parameters, a locked twin untouched", () => {
  const B = { ...roverBoard(), part: "RVR-PCBA-PCB" }, tw = twinPart(B, LIBRARY), old = JSON.parse(JSON.stringify(tw));
  for (const c of old.pcb.components) delete c.model;      // as written before
  old.params = { X: { expr: "1" } }; old.interfaces.push({ id: "MINE", type: "planar" });
  const P = { boards: [B], parts: [old] };
  assert.deepEqual(refreshTwinComponents(P, LIBRARY), ["RVR-PCBA-PCB"]);
  assert.equal(old.pcb.components.filter((c) => c.model).length, 10); assert.deepEqual(old.interfaces.map((i) => i.id), ["IF1", "MINE"]); assert.deepEqual(old.params, { X: { expr: "1" } });
  assert.deepEqual(refreshTwinComponents(P, LIBRARY), [], "the second time : nothing");
  const locked = { ...JSON.parse(JSON.stringify(tw)), locked: true }; for (const c of locked.pcb.components) delete c.model;
  assert.deepEqual(refreshTwinComponents({ boards: [B], parts: [locked] }, LIBRARY), [], "a locked twin is left as it is"); assert.ok(locked.pcb.components.every((c) => !c.model));
});
