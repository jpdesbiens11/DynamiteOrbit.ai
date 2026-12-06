/* The wire harness, a part of its own (JP, 6 décembre 2026 : « des pièces à part entière comme mes employés font habituellement ») : its centre
   line and its bends, the bundle built in the kernel, its lengths, the wire list against the nets of a board, the bend radius and the spans, the
   route attached to its housings and clips, the formboard, the BOM, the .dwiz and the exchange package exact, the DFx rules, the example.
   node --test tests/node/harness.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { kernel } from "./kernel_helper.mjs";
import { buildPart } from "../../web/js/cad/build.js";
import { filletPath } from "../../web/js/cad/route.js";
import { mechPart } from "../../web/js/cad/mech_parts.js";
import { matFromPlacement, matPoint } from "../../web/js/cad/vec.js";
import { solve } from "../../web/js/core/assembly_logic.js";
import { exampleHarness, blankHarness, harnessPart, routeFacts, harnessChecks, wirePath, segmentDiameters, syncHarnesses, tieCount, netAt } from "../../web/js/core/harness.js";
import { attachHarness, harnessInstance, followHarnesses } from "../../web/js/core/harness_attach.js";
import { wireRows, bomRows, wireCsv, bomCsv, harnessDoc, formboardLayout } from "../../web/js/core/harness_doc.js";
import { wireOD, bundleDiameter, awgDiameter, AMPACITY_60C, tieSpacing, BEND } from "../../web/js/core/harness_data.js";
import { toDwiz, fromDwiz } from "../../web/js/core/dwiz.js";
import { exchangeFiles, valueOfDoc } from "../../web/js/core/exchange.js";
import { SvgSheet } from "../../web/js/draw/svg.js";
import { composeFormboard } from "../../web/js/draw/formboard.js";
import { checkPart } from "../../web/js/analysis/dfx_rules.js";
import { asExample, examplesIn, dropExample } from "../../web/js/core/examples.js";
import { ecoMap } from "../../web/js/core/eco.js";
import { disturbs } from "../../web/js/core/ai_disturb.js";
import { natureKey, studioOf } from "../../web/js/core/shop_levels.js";
import { stairOf, aiTargetOf } from "../../web/js/core/stairs.js";
import { fabPlayable } from "../../web/js/core/fab_path.js";

const near = (a, b, tol, what) => assert.ok(Math.abs(a - b) <= tol, `${what} : ${a} ≠ ${b} ± ${tol}`);

test("route : the centre line, its corners rounded at R, and a corner that has no room gets less — and says so", () => {
  const L = filletPath([[0, 0, 0], [100, 0, 0], [100, 80, 0]], 20);
  near(L.length, 100 + 80 - 2 * 20 + Math.PI / 2 * 20, 1e-6, "length of an L bent at R 20");
  assert.equal(L.corners.length, 1); assert.equal(L.corners[0].r, 20); assert.equal(L.tooTight.length, 0);
  const T = filletPath([[0, 0, 0], [10, 0, 0], [10, 10, 0], [20, 10, 0]], 20);
  assert.equal(T.tooTight.length, 2, "two corners 10 mm apart cannot both take R 20"); assert.ok(T.corners.every((c) => c.r <= 5 + 1e-9));
  assert.equal(filletPath([[0, 0, 0], [50, 0, 0], [100, 0, 0]], 10).corners.length, 0, "aligned points are not a corner");
});

test("data : the AWG formula and its table, the bundle, the bend radius and the tie spacing as the sources print them", () => {
  near(awgDiameter(22), 0.644, 0.001, "AWG 22"); near(awgDiameter(10), 2.588, 0.001, "AWG 10"); near(awgDiameter(28), 0.321, 0.001, "AWG 28");
  assert.equal(AMPACITY_60C[18], 10); assert.equal(AMPACITY_60C[24], 2.1);
  near(bundleDiameter([2, 2, 2], 0.75), Math.sqrt(12 / 0.75), 0.01, "bundle of three 2 mm wires");
  assert.equal(BEND.plain.min, 3); assert.equal(BEND.heavy.min, 6); assert.equal(BEND.polyimide.min, 10);
  assert.deepEqual([tieSpacing(4), tieSpacing(10), tieSpacing(20), tieSpacing(40)], [19.1, 38.1, 50.8, 76.2]);
  assert.equal(wireOD({ awg: 22, od: 1.9 }), 1.9, "the diameter of the data sheet wins");
});

test("tree : each wire through its segments, each segment the bundle of its wires, the cut length with its service loops", () => {
  const d = exampleHarness(), F = routeFacts(d), dia = segmentDiameters(d);
  assert.deepEqual(wirePath(d, d.wires[0]), ["S1", "S2"]); assert.deepEqual(wirePath(d, d.wires[3]), ["S1", "S3"]);
  assert.equal(dia.get("S1").n, 5); assert.equal(dia.get("S2").n, 3); assert.equal(dia.get("S3").n, 2);
  near(dia.get("S2").core, bundleDiameter(d.wires.slice(0, 3).map(wireOD)), 1e-9, "S2 holds W1 to W3");
  near(F.wires.get("W1").length, F.segs.get("S1").length + F.segs.get("S2").length + 2 * d.service, 0.11, "W1 cut length");
  assert.equal(F.bend.ratio, 3); for (const [, f] of F.segs) assert.equal(f.R, Math.round(3 * f.D * 100) / 100);
  assert.ok(tieCount(d) >= F.segs.size * 2);
});

test("kernel : the bundle is a sweep per segment, a circular pattern repeats a cut — and a moulded wheel builds with what exists", async () => {
  const K = await kernel(), spec = harnessPart(exampleHarness(), { id: "HRN-T", name: "T" }), b = buildPart(K, spec), F = routeFacts(spec.harness);
  assert.deepEqual(b.log.filter((l) => l.level === "error"), []); assert.equal(spec.features.filter((f) => f.op === "sweep").length, 3);
  const want = [...F.segs.values()].reduce((a, f) => a + Math.PI / 4 * f.D ** 2 * f.length, 0);
  near(b.volume, want, want * 0.03, "the volume of the bundle is its section along its length (the overlaps at the breakout aside)");
  const wheel = buildPart(K, { dw: "part/1", id: "WHEEL", material: "PA66-GF30", process: "injection_molding", features: [
    { op: "revolve", id: "rim", plane: "XZ", axis: "Z", profile: { poly: [[12, 0], [16, 0], [16, 4], [44, 4], [44, 0], [48, 0], [48, 24], [44, 24], [44, 20], [16, 20], [16, 24], [12, 24]] } },
    { op: "box", id: "spoke", size: [28, 4, 8], at: [16, -2, 8] }, { op: "pattern", of: ["spoke"], n: 5, axis: "Z", center: [0, 0, 0] }] });
  assert.deepEqual(wheel.log.filter((l) => l.level === "error"), [], "rim, hub and five spokes");
  const tyre = buildPart(K, { dw: "part/1", id: "TYRE", material: "EPDM", features: [{ op: "revolve", id: "t", plane: "XZ", axis: "Z", profile: { poly: [[48, 0], [60, 0], [60, 24], [48, 24]] } },
    { op: "box", id: "groove", size: [4, 3, 30], at: [58, -1.5, -3], mode: "cut" }, { op: "pattern", of: ["groove"], n: 36, axis: "Z" }] });
  near(tyre.volume, Math.PI * (60 ** 2 - 48 ** 2) * 24 - 36 * 2 * 3 * 24, 30, "36 grooves cut round the tyre");
});

/* a fictitious assembly : two housings (their started wires on top), a P-clip ; placements by hand */
const housing = (id) => ({ dw: "part/1", id, name: id, family: "connector", process: "purchased", material: "GENERIC-COMPONENT", bodies: { wires: { material: "GENERIC-COMPONENT" } },
  features: [{ op: "box", size: [10, 6, 8], at: [0, 0, 0] }, { op: "box", body: "wires", size: [6, 2, 4], at: [2, 2, 8] }] });
const world = async (moveClip = 0) => {
  const K = await kernel(), A = housing("HSG-A"), B = housing("HSG-B"), C = mechPart({ family: "pclip", size: "8", id: "CLIP-8" });
  const built = { "HSG-A": buildPart(K, A), "HSG-B": buildPart(K, B), "CLIP-8": buildPart(K, C) }, specs = { "HSG-A": A, "HSG-B": B, "CLIP-8": C };
  const asm = { id: "ASM", instances: [{ id: "a", part: "HSG-A", fixed: true, placement: { t: [0, 0, 0], r: [0, 0, 0] } }, { id: "b", part: "HSG-B", placement: { t: [300, 0, 0], r: [0, 0, 0] } },
    { id: "c", part: "CLIP-8", placement: { t: [150, 50 + moveClip, 0], r: [0, 0, 0] } }, harnessInstance("h", "HRN")], mates: [] };
  const sol = solve(asm, built);
  return { ctx: { instances: asm.instances, placements: sol.placements, built, specOf: (id) => specs[id] }, sol, asm, specs, built };
};
const attachedDef = () => ({ asm: "ASM", ends: [{ id: "P1", label: "J1", poles: 2, inst: "a" }, { id: "P2", label: "J2", poles: 2, inst: "b" }], nodes: [],
  segments: [{ id: "S1", from: "P1", to: "P2", via: [{ inst: "c" }] }], wires: [{ id: "W1", from: "P1.1", to: "P2.1", awg: 22, color: "RD" }, { id: "W2", from: "P1.2", to: "P2.2", awg: 22, color: "BK" }], coverings: [] });

test("attached : each end leaves its housing's wires, the route passes through the clip, and follows it when it moves", async () => {
  const W = await world(), r = attachHarness(attachedDef(), W.ctx);
  assert.deepEqual(r.lost, []); assert.deepEqual(r.def.ends[0].at, [5, 3, 12], "the top of the started wires of HSG-A"); assert.deepEqual(r.def.ends[1].at, [305, 3, 12]);
  assert.deepEqual(r.def.ends[0].dir, [0, 0, 1]); assert.equal(r.def.ends[0].part, "HSG-A");
  const hold = matPoint(W.sol.placements.c, W.specs["CLIP-8"].library.hold).map((x) => Math.round(x * 100) / 100);
  assert.ok(r.def.segments[0].pts.some((p) => p.every((v, k) => Math.abs(v - hold[k]) < 1e-6)), "the line passes through the centre of the clip");
  assert.ok(r.moved.includes("S1") && r.moved.includes("J1"));
  assert.deepEqual(W.sol.placements.h, matFromPlacement({ t: [0, 0, 0], r: [0, 0, 0] }), "the harness stays at the origin of the assembly");
  assert.ok(!W.sol.floating.includes("h"), "a routed harness is not a floating part");
  const again = attachHarness(r.def, W.ctx); assert.deepEqual(again.moved, [], "read again, nothing moves");
  const W2 = await world(30), r2 = attachHarness(r.def, W2.ctx); assert.deepEqual(r2.moved, ["S1"], "the clip moved : the segment follows");
  const proj = { parts: [{ id: "HRN", harness: r.def }], assemblies: [W.asm] }; assert.deepEqual(followHarnesses(proj, "ASM", { asm: { instances: W2.ctx.instances }, sol: W2.sol, built: W2.built }).map((x) => x.id), ["HRN"]);
  const spans = routeFacts(r.def).segs.get("S1").spans; assert.equal(spans.length, 2, "the clip is a support : two spans");
});

test("checks : the nets of the board, a pin taken twice, a pin that does not exist, a bend too tight, a span too long, a wire too thin", () => {
  const board = { id: "B1", nets: [{ name: "+5V", pins: ["J1.1"] }, { name: "GND", pins: ["J1.2"] }] }, project = { boards: [board], parts: [] };
  const d = blankHarness(); d.ends[0].board = "B1"; d.ends[0].ref = "J1"; d.wires[0].net = "GND"; d.wires[1].net = "GND";
  assert.equal(netAt(project, d.ends[0], 1), "+5V");
  let G = harnessChecks(d, project);
  assert.ok(G.some((g) => g.rule === "HRN-03" && g.level === "error" && /W1/.test(g.text)), "W1 carries GND on the +5V pin");
  assert.ok(!G.some((g) => g.rule === "HRN-03" && /W2/.test(g.text) && g.level === "error"));
  d.wires.push({ id: "W3", from: "P1.1", to: "P2.9", awg: 28, color: "ZZ", amps: 2 }); G = harnessChecks(d, project);
  assert.ok(G.some((g) => g.rule === "HRN-02")); assert.ok(G.some((g) => g.rule === "HRN-01" && /broche 9/.test(g.text))); assert.ok(G.some((g) => g.rule === "HRN-08"));
  assert.ok(G.some((g) => g.rule === "HRN-06" && g.level === "error"), "2 A in an AWG 28 (0.83 A)");
  d.segments[0].via = [[100, 0, 0], [100, 2, 0], [104, 2, 0]]; G = harnessChecks(d, project); assert.ok(G.some((g) => g.rule === "HRN-04"), "a zigzag of 2 mm");
  d.segments[0].via = []; d.ends[1].at = [400, 0, 0]; G = harnessChecks(d, project); assert.ok(G.some((g) => g.rule === "HRN-05"), "400 mm without a support");
  assert.ok(harnessChecks(blankHarness(), null, { attached: true }).some((g) => g.rule === "HRN-10"));
});

test("documents : the wire list, the BOM, the CSV, the Word / PDF model and the formboard read the same harness", () => {
  const d = exampleHarness(), spec = harnessPart(d, { id: "HRN-001", name: "Example harness" }), W = wireRows(d), B = bomRows(d), F = routeFacts(d);
  assert.equal(W.length, 5); assert.equal(W[0].length, F.wires.get("W1").length); assert.match(wireCsv(W), /^﻿Fil;De;/); assert.equal(wireCsv(W).trim().split("\r\n").length, 6);
  assert.deepEqual(B.filter((r) => r.item === "connector").length, 3); assert.equal(B.find((r) => r.item === "contact").qty, 10); assert.equal(B.find((r) => r.item === "wire" && r.ref === "AWG24-RD").qty, Math.ceil(F.wires.get("W1").length / 10) * 10);
  assert.ok(B.every((r) => r.en), "every line has its English for the drawing"); assert.match(bomCsv(B), /Article;Réf\./);
  const doc = harnessDoc(spec, { parts: [] }); assert.ok(doc.blocks.some((b) => b.type === "table" && b.rows.length === 5));
  const L = formboardLayout(d); assert.equal(L.nodes.size, 4); assert.equal(L.segs.length, 3);
  for (const s of L.segs) { const a = L.nodes.get(s.a), b = L.nodes.get(s.b); near(Math.hypot(b.x - a.x, b.y - a.y), F.segs.get(s.id).length, 1e-6, `${s.id} laid flat at its true length`); }
  const sheet = new SvgSheet({ width: 431.8, height: 279.4, title: "x" }), info = composeFormboard(sheet, { spec, project: { name: "P", parts: [] }, opts: {} }), svg = sheet.toString(0);
  assert.equal(info.kind, "formboard"); assert.equal(info.wires, 5); assert.ok(svg.includes("WIRE LIST") && svg.includes("FORMBOARD") && svg.includes("HARNESS BILL OF MATERIALS"));
  assert.ok(!/[éèàù]/.test(svg.replace(/<title>[^<]*<\/title>/g, "").replace(/DynamiteOrbit[^<]*/g, "").replace(/CONFIDENTI[^<]*/g, "").replace(/Avis[^<]*|Ce document[^<]*|La version[^<]*|document g[^<]*/g, "")), "the sheet is in English");
});

test("the part : one nature and its studio, the hook writes it again from its block, its .dwiz and its exchange file read back exactly", () => {
  const spec = harnessPart(exampleHarness(), { id: "HRN-1", name: "H" }); spec.harness.asm = "ASM"; spec.harness.segments[0].via.push({ inst: "c1" }); spec.harness.segments[0].pts = [[0, 0, 20], [10, 0, 20], [80, 0, 20]];
  assert.equal(natureKey(spec), "harness"); assert.equal(studioOf(spec), "harness");
  assert.deepEqual(fromDwiz(toDwiz(spec)), spec, ".dwiz : read back exactly");
  const project = { dw: "project/1", id: "P", name: "P", parts: [spec], assemblies: [] }, { manifest, files } = exchangeFiles(project, { when: "2026-12-06T12:00:00.000Z" });
  const l = manifest.artefacts.find((x) => x.key === "part:HRN-1"), back = valueOfDoc("part", fromDwiz(files.find((f) => f.name === l.file).text));
  assert.deepEqual(back.harness, spec.harness, "the exchange package carries the harness block exactly");
  const p = { parts: [{ ...spec, features: [] }] }; syncHarnesses(p); assert.equal(p.parts[0].features.filter((f) => f.op === "sweep").length, 3, "the hook writes the sweeps again");
  assert.equal(fabPlayable(spec).ok, false); assert.match(fabPlayable(spec).why, /harnais/);
  const proj = { name: "P", parts: [spec], assemblies: [], boards: [] }; assert.equal(aiTargetOf("harness", ["HRN-1"], proj).key, "part:HRN-1"); assert.ok(stairOf("harness", ["HRN-1"], proj).hash.startsWith("#/shop/n/harness"));
});

test("the rule book : the DFx engine runs the HRN rules on a harness part", async () => {
  const K = await kernel(), d = exampleHarness(); d.wires[3].amps = 30; const spec = harnessPart(d, { id: "HRN-2", name: "H" }), r = checkPart(spec, buildPart(K, spec));
  assert.ok(r.rules.includes("HRN-04") && r.rules.includes("HRN-06")); assert.ok(r.findings.some((f) => f.id === "HRN-06" && f.severity === "error"), "30 A in an AWG 18");
});

test("example, ecosystem, what it disturbs : the harness depends on its housings, its clips and its board ; an example leaves with its place", () => {
  const h = asExample(harnessPart({ ...attachedDef(), ends: attachedDef().ends.map((e, i) => ({ ...e, part: i ? "HSG-B" : "HSG-A", ...(i ? {} : { board: "B1", ref: "J1" }) })) }, { id: "HRN" }), "harness");
  const asm = { id: "ASM", instances: [{ id: "a", part: "HSG-A" }, { id: "b", part: "HSG-B" }, { id: "c", part: "CLIP-8" }, harnessInstance("h", "HRN")], mates: [] };
  const p = { parts: [h, housing("HSG-A"), housing("HSG-B"), mechPart({ family: "pclip", size: "8", id: "CLIP-8" })], assemblies: [asm], boards: [{ id: "B1", nets: [] }] };
  const E = ecoMap(p).edges.filter((e) => e.kind === "wires").map((e) => e.to).sort(); assert.deepEqual(E, ["board:B1", "part:CLIP-8", "part:HSG-A", "part:HSG-B"]);
  const moved = { ...p.parts[3], features: [...p.parts[3].features, { op: "box", size: [1, 1, 1], at: [0, 0, 0] }] };
  assert.ok(disturbs(p, "part", "CLIP-8", moved).some((x) => x.kind === "harness" && /HRN/.test(x.text)), "a clip that changes : the harness that passes through it");
  assert.deepEqual(examplesIn(p).map((x) => x.id), ["HRN"]);
  const went = dropExample(p, "part", "HRN"); assert.ok(went.some((w) => /ASM/.test(w))); assert.ok(!p.parts.some((x) => x.id === "HRN") && !asm.instances.some((i) => i.part === "HRN"));
});

test("an end on a screw terminal of a board : ferrules, one per wire — no housing, no crimp contact — and drawn as wires with ferrules on the formboard", async () => {
  const { roverBoard } = await import("../../web/js/demo/demo_rover_board.js"), { pluggedState } = await import("../../web/js/core/harness_mating.js"), { LIBRARY } = await import("../../web/js/pcba/library.js");
  const board = roverBoard(), project = { name: "P", boards: [board], parts: [], assemblies: [] }, d = blankHarness();
  d.ends[0] = { ...d.ends[0], label: "J1", board: board.id, ref: "J1", poles: 2 }; for (const w of d.wires) w.awg = 20;
  assert.equal(pluggedState(d, project, LIBRARY)[0].state, "ferrule", "J1 of the Rover board is a screw terminal");
  const B = bomRows(d, project.parts, { project }), fer = B.filter((r) => r.item === "ferrule");
  assert.equal(fer.length, 1); assert.equal(fer[0].qty, d.wires.length, "one ferrule per wire");
  assert.match(fer[0].name, /isolé.*AWG 20 \(0,52 mm²\).*longueur dénudée 8 mm, d'usage/); assert.match(fer[0].en, /Insulated wire ferrule, AWG 20.*strip 8 mm \(typical\)/);
  assert.ok(!B.some((r) => r.item === "connector" && /J1/.test(`${r.name} ${r.where}`)), "no housing for the end on the terminal block");
  assert.ok(!B.some((r) => r.item === "contact" && /J1/.test(String(r.where))) && B.filter((r) => r.item === "contact").reduce((a, r) => a + r.qty, 0) === d.wires.length, "contacts only for the other end");
  const B0 = bomRows(d, project.parts); assert.ok(!B0.some((r) => r.item === "ferrule") && B0.filter((r) => r.item === "connector").length === 2, "without the project, nothing is known of the board");
  const doc = harnessDoc(harnessPart(d, { id: "HRN-F", name: "F" }), project); assert.ok(doc.blocks.some((b) => b.type === "list" && b.items.some((t) => /DIN 46228-4 n'est pas lue/.test(t))));
  const sheet = new SvgSheet({ width: 431.8, height: 279.4, title: "x" }); composeFormboard(sheet, { spec: harnessPart(d, { id: "HRN-F", name: "F" }), project, opts: {} }); const svg = sheet.toString(0);
  assert.ok(svg.includes("SCREW TERMINAL · FERRULES") && svg.includes("P1 J1 · FERRULES"), "the end drawn as wires with ferrules"); assert.ok(!svg.includes("P1 J1 · WIRE SIDE"), "not as a housing face"); assert.ok(svg.includes("P2") && svg.includes("WIRE SIDE"), "the other end keeps its face");
});
