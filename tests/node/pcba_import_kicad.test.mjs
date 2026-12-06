/* « Importer une carte » — a KiCad project (JP, 5 décembre 2026 : « PCBA, ajouter à la plateforme import Gerber, ODB++, projet Altium ou
   KiCad »). The sample board « capteur » is fictional, written by tools/ecad_samples.mjs from the published file format : read, every pad
   must land where KiCad puts it (the positions below are worked out by hand from the file, Y turned up from the bottom-left corner of the
   outline), the nets, the outline, the holes and the planes come through, and what is not read is said.
   node --test tests/node/pcba_import_kicad.test.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseSexpr, kid, atom, xy, flag, rawOf, writeSexpr, sym } from "../../web/js/pcba/sexpr.js";
import { readKicadPcb, arcChords, pinTypeOf } from "../../web/js/pcba/kicad_pcb.js";
import { boardFromEcad, voltOf, semantic, kindOfRef, fieldsOf, unplace, chainLoops } from "../../web/js/pcba/ecad.js";
import { importFiles, notReadBoard, detect, importIntoProject } from "../../web/js/pcba/board_import.js";
import { isLocked, lockState } from "../../web/js/core/uid.js";
import { libraryOf } from "../../web/js/pcba/project_library.js";
import { resolveBoard, place } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { erc } from "../../web/js/pcba/erc.js";
import { checkBoard } from "../../web/js/pcba/drc.js";
import { zip } from "../../web/js/core/zip.js";
import { SAMPLES, capteurPcb } from "../../tools/ecad_samples.mjs";

const near = (a, b, t = 1e-4) => Math.abs(a - b) <= t;
const files = () => Object.entries(SAMPLES()).map(([n, text]) => ({ name: n.split("/").pop(), text }));
const imported = async () => importFiles(files(), { date: new Date("2026-12-05") });
const padAt = (R, pin) => R.pads.find((p) => p.pin === pin);

test("the s-expression reader : lists, strings with escapes, spans, flags — and a writer that quotes what is not a symbol", () => {
  const text = '(kicad_pcb (version 20240108) (footprint "Lib:R" locked (at 1 -2.5 90) (property "Value" "a \\"b\\" c") (pad "1" smd rect (at 0 0) (size 1 2))))';
  const [B] = parseSexpr(text), fp = kid(B, "footprint");
  assert.equal(fp[1], "Lib:R"); assert.deepEqual(xy(fp, "at"), [1, -2.5, 90]); assert.equal(flag(fp, "locked"), true);
  assert.equal(kid(fp, "property")[2], 'a "b" c');
  assert.match(rawOf(text, kid(fp, "pad")), /^\(pad "1" smd rect/);
  assert.equal(atom(kid(fp, "pad"), "size", 2), "2");
  assert.throws(() => parseSexpr("(a (b)"), /non fermée/); assert.throws(() => parseSexpr("(a))"), /en trop/);
  assert.equal(writeSexpr(["pad", "1", sym("smd"), ["at", 0.5, -1e-9], ["net", 2, 'G"ND']]), '(pad "1" smd (at 0.5 0) (net 2 "G\\"ND"))');
});

test("the sample files on disk are what tools/ecad_samples.mjs writes", () => {
  for (const [p, text] of Object.entries(SAMPLES())) assert.equal(readFileSync(new URL(`../fixtures/ecad/${p}`, import.meta.url), "utf8"), text, `${p} : node tools/ecad_samples.mjs`);
});

test("a KiCad board is read : layers, stack-up, footprints with pads, tracks with an arc, vias, zones, the outline in pieces", () => {
  const E = readKicadPcb(capteurPcb(), "capteur.kicad_pcb");
  assert.equal(E.layers, 4); assert.equal(E.copper, 35); assert.equal(E.finish, "ENIG"); assert.equal(E.thickness, 1.6);
  assert.equal(E.comps.length, 8, "the logo without pads is not a part");
  assert.equal(E.tracks.length, 9); assert.equal(E.tracks.filter((t) => t.arc).length, 1); assert.equal(E.vias.length, 3); assert.equal(E.zones.length, 3);
  assert.equal(E.edges.length, 10); assert.ok(E.notes.unread.some((t) => /sans pastille/.test(t))); assert.ok(E.notes.unread.some((t) => /3D/.test(t)));
  const U1 = E.comps.find((c) => c.ref === "U1");
  assert.equal(U1.fields.LCSC, "C999999"); assert.deepEqual(U1.pads.find((p) => p.n === "2").pin, "SDA");
});

test("every pad lands where KiCad puts it — a part turned 90°, one on the BOTTOM at 180°, one at 45°, a header turned 180°", async () => {
  const { board } = await imported(), R = resolveBoard(board, LIBRARY);
  assert.deepEqual(R.problems, []);
  /* by hand : the outline goes from (100, 80) to (140, 110) in KiCad ; X = x − 100, Y = 110 − y */
  const want = { "R1.1": [9.175, 20], "R2.1": [15, 19.175], "R2.2": [15, 20.825], "C1.1": [20.775, 10], "U1.2": [22.525, 18.635], "U1.8": [27.475, 19.905], "J1.1": [3, 14], "J1.4": [3, 21.62],
    "D1.2": [30 + 0.7875 * Math.SQRT1_2, 8 + 0.7875 * Math.SQRT1_2], "D1.1": [30 - 0.7875 * Math.SQRT1_2, 8 - 0.7875 * Math.SQRT1_2], "FID1.1": [37, 3] };
  for (const [pin, [x, y]] of Object.entries(want)) { const p = padAt(R, pin); assert.ok(p, pin); assert.ok(near(p.x, x) && near(p.y, y), `${pin} : (${p.x}, ${p.y}) ≠ (${x}, ${y})`); }
  assert.deepEqual(padAt(R, "C1.1").layers, ["bottom"]); assert.equal(padAt(R, "J1.1").layers.length, 4);
  assert.equal(padAt(R, "R2.1").w, 0.95, "a pad turned a quarter keeps its size, turned"); assert.equal(padAt(R, "J1.1").shape, "rect"); assert.equal(padAt(R, "J1.2").shape, "oval");
  /* the tracks end on their pads, the arc keeps its radius */
  const T = board.tracks;
  assert.ok(T.some((t) => t.net === "+3V3" && near(t.pts[t.pts.length - 1][0], 9.175) && near(t.pts[t.pts.length - 1][1], 20)));
  const arc = T.find((t) => t.arc); assert.ok(arc.pts.length > 5); for (const p of arc.pts) assert.ok(near(Math.hypot(p[0] - 6, p[1] - 14), 3, 0.01), "the chords stay on the arc");
});

test("the outline, its cut-out and its hole ; the planes ; the shop class ; the net classes of the .kicad_pro", async () => {
  const { board, stats } = await imported(), B = board.board;
  assert.deepEqual(B.size, [40, 30]); assert.equal(B.shape, "poly"); assert.ok(B.outline.length > 8, "the rounded corners are chords");
  assert.deepEqual(B.holes, [{ at: [4, 4], d: 3.2, plated: false, kind: "mount" }]);
  assert.equal(B.cutouts.length, 1); const xs = B.cutouts[0].pts.map((p) => p[0]), ys = B.cutouts[0].pts.map((p) => p[1]);
  assert.deepEqual([Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], [6, 6, 12, 10]);
  assert.deepEqual(board.planes, [{ net: "GND", layer: "in1", origin: "externe:KiCad" }, { net: "+3V3", layer: "in2", origin: "externe:KiCad" }]);
  assert.equal(board.pours.length, 1); assert.equal(board.pours[0].layer, "top");
  assert.equal(B.layers, 4); assert.equal(B.finish, "ENIG"); assert.equal(B.mask, "vert"); assert.equal(board.rules.fab, "standard");
  assert.deepEqual(board.rules.classes.power, { track: 0.4, clearance: 0.2, via: [0.8, 0.4], from: "Power" });
  assert.equal(stats.parts, 8); assert.equal(stats.nets, 6);
});

test("parts, fields and pins : the schematic names the pins and gives R1's MPN ; the board gives U1's LCSC ; no net = not connected", async () => {
  const { board } = await imported(), P = Object.fromEntries(board.parts.map((p) => [p.ref, p]));
  assert.equal(P.R1.mpn, "EX-RC0603-4K7"); assert.equal(P.R1.maker, "Exemple"); assert.equal(P.U1.lcsc, "C999999");
  assert.equal(P.C1.side, "bottom"); assert.equal(P.C1.rot, 180); assert.equal(P.R2.rot, 90); assert.equal(P.J1.rot, 180);
  assert.equal(P.D1.rot, 0); assert.equal(board.library[P.D1.comp].src.angle, 45, "the angle of the file is kept for the export");
  assert.equal(P.R1.comp, P.R2.comp, "two placements of a footprint at a quarter turn share one component");
  assert.deepEqual(P.U1.nc, ["5"]);
  const U1 = board.library[P.U1.comp];
  assert.deepEqual(U1.pins.map((p) => `${p.n}:${p.name}:${p.type}`), ["1:VDD:power_in", "2:SDA:bidir", "3:SCL:in", "4:GND:gnd", "5:NC:nc", "6:INT:out", "7:A0:in", "8:A1:in"]);
  assert.equal(board.library[P.D1.comp].pins.find((p) => p.n === "1").name, "K"); assert.equal(board.library[P.FID1.comp].kind, "fiducial");
  assert.equal(board.library[P.H1.comp].pads[0].plated, false); assert.equal(board.library[P.H1.comp].buy, false);
  assert.ok(Object.values(board.library).every((c) => c.zGuess), "the height of a body is an example : KiCad keeps it in the 3D model");
  /* the identifiers of KiCad stay with what they name, the name of a root net of KiCad is kept for the export */
  assert.ok(board.parts.every((p) => p.ext && /^0{8}-/.test(p.ext.kicad))); assert.ok(board.tracks.every((t) => t.ext && t.ext.kicad)); assert.ok(board.vias.every((v) => v.ext.kicad));
  const sda = board.nets.find((n) => n.name === "SDA"); assert.deepEqual(sda.ext, { kicad: "/SDA" }); assert.deepEqual(sda.pins.sort(), ["J1.3", "R2.1", "U1.2"]);
  assert.equal(board.nets.find((n) => n.name === "+3V3").voltage, 3.3); assert.equal(board.nets.find((n) => n.name === "GND").class, "ground");
});

test("the board read passes the checks of the platform : ERC without error, no ring asked of a non-plated hole, a note for what is not read", async () => {
  const { board, notes } = await imported();
  const e = erc(board, LIBRARY); assert.equal(e.summary.error, 0, e.findings.map((f) => f.message).join("\n")); assert.equal(e.findings.filter((f) => f.rule === "ERC-03").length, 0);
  const d = checkBoard(board, LIBRARY); assert.equal(d.findings.filter((f) => f.rule === "PCBA-11").length, 0); assert.equal(d.findings.filter((f) => ["PCBA-20", "PCBA-21"].includes(f.rule)).length, 0);
  assert.equal(board.imported.from, "kicad"); assert.equal(board.imported.version, 20240108); assert.equal(board.imported.on, "2026-12-05");
  for (const re of [/sérigraphie/, /zone\(s\) de cuivre partielle/]) assert.ok(notes.unread.some((t) => re.test(t)), String(re));
  for (const re of [/arc/, /pas un quart de tour/, /coins arrondis/, /tension/i]) assert.ok(notes.approx.some((t) => re.test(t)), String(re));
});

test("the whole project in a .zip reads the same ; a schematic alone, a .PcbDoc, a .brd are refused with what to do", async () => {
  const bytes = zip(files().map((f) => ({ name: `capteur/${f.name}`, bytes: new TextEncoder().encode(f.text) })), new Date("2026-12-05"));
  const z = await importFiles([{ name: "capteur.zip", bytes: bytes instanceof Uint8Array ? bytes : new Uint8Array(await new Blob([bytes]).arrayBuffer()) }], { date: new Date("2026-12-05") });
  const a = await imported();
  assert.deepEqual(z.board.parts, a.board.parts); assert.deepEqual(z.board.nets, a.board.nets); assert.deepEqual(z.board.tracks, a.board.tracks);
  await assert.rejects(importFiles([{ name: "capteur.kicad_sch", text: SAMPLES()["kicad/capteur.kicad_sch"] }]), /ajoutez le .kicad_pcb/);
  await assert.rejects(importFiles([{ name: "board.PcbDoc", bytes: new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]) }]), /IPC-2581.*ODB\+\+.*se lisent ici/);
  assert.match(notReadBoard("old.brd").why, /KiCad/); assert.equal(detect([{ name: "x.kicad_pcb" }]), "kicad"); assert.equal(detect([{ name: "x.txt" }]), null);
});

test("a KiCad 5 board (module, net_class, fp_text) is read as far as its tokens are today's, and said", () => {
  const old = `(kicad_pcb (version 20171130) (host pcbnew 5.1.9)
 (general (thickness 1.6))
 (layers (0 F.Cu signal) (31 B.Cu signal) (44 Edge.Cuts user))
 (net 0 "") (net 1 GND) (net 2 VCC)
 (net_class Default "Default" (clearance 0.2) (trace_width 0.25) (via_dia 0.8) (via_drill 0.4) (add_net GND) (add_net VCC))
 (module Resistor_SMD:R_0805 (layer F.Cu) (tedit 5F68FEEE) (tstamp 5F000001) (at 10 10 90)
  (fp_text reference R7 (at 0 -1.65 90) (layer F.SilkS)) (fp_text value 1k (at 0 1.65 90) (layer F.Fab))
  (pad 1 smd rect (at -0.95 0 90) (size 1 1.4) (layers F.Cu F.Paste F.Mask) (net 2 VCC))
  (pad 2 smd rect (at 0.95 0 90) (size 1 1.4) (layers F.Cu F.Paste F.Mask) (net 1 GND)))
 (gr_line (start 0 0) (end 20 0) (layer Edge.Cuts) (width 0.05)) (gr_line (start 20 0) (end 20 20) (layer Edge.Cuts) (width 0.05))
 (gr_line (start 20 20) (end 0 20) (layer Edge.Cuts) (width 0.05)) (gr_line (start 0 20) (end 0 0) (layer Edge.Cuts) (width 0.05))
 (segment (start 10 10.95) (end 10 15) (width 0.25) (layer F.Cu) (net 2) (tstamp 5F000002)))`;
  const E = readKicadPcb(old, "old.kicad_pcb"), { board, notes } = boardFromEcad(E, { date: new Date("2026-12-05") });
  assert.ok(notes.unread.some((t) => /version ancienne/.test(t)));
  assert.equal(board.parts[0].ref, "R7"); assert.equal(board.parts[0].value, "1k"); assert.deepEqual(board.board.size, [20, 20]); assert.equal(board.board.shape, "rect");
  const R = resolveBoard(board, LIBRARY), p = padAt(R, "R7.1"); assert.ok(near(p.x, 10) && near(p.y, 20 - 10.95), `(${p.x}, ${p.y})`);      /* turned 90° counter-clockwise on the screen : pin 1, on the left, goes down */
  assert.equal(board.tracks[0].net, "VCC"); assert.equal(board.nets.find((n) => n.name === "VCC").class, "power");
  assert.equal(E.classes.Default.track, 0.25); assert.equal(board.rules.classes.signal, undefined);
});

test("the small rules : arcs in chords, pin types, voltages and classes from names, kinds from references, fields, the inverse of place()", () => {
  const c = arcChords([1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], 0.001); for (const p of c) assert.ok(near(Math.hypot(p[0], p[1]), 1, 1e-9)); assert.ok(c.every((p) => p[0] >= -1e-9 && p[1] >= -1e-9), "the short way, through the mid point");
  const long = arcChords([1, 0], [-1, 0], [0, -1], 0.01); assert.ok(long.some((p) => p[1] > 0.9), "three quarters : through the mid point");
  assert.equal(pinTypeOf("power_in", "GND"), "gnd"); assert.equal(pinTypeOf("passive+no_connect"), "passive"); assert.equal(pinTypeOf("tri_state"), "bidir"); assert.equal(pinTypeOf(null), "passive");
  assert.equal(voltOf("+3V3"), 3.3); assert.equal(voltOf("+12V"), 12); assert.equal(voltOf("VCC_5V0"), 5); assert.equal(voltOf("SDA"), 0); assert.equal(voltOf("GND"), 0);
  assert.equal(semantic("GND"), "ground"); assert.equal(semantic("+5V"), "power"); assert.equal(semantic("VBAT"), "power"); assert.equal(semantic("SDA"), "signal"); assert.equal(semantic("X", "Power"), "power");
  assert.equal(kindOfRef("D3", "LED_0603"), "led"); assert.equal(kindOfRef("Q1", "TO-220-3"), "mosfet"); assert.equal(kindOfRef("TP4"), "testpoint"); assert.equal(kindOfRef("J2"), "connector");
  assert.deepEqual(fieldsOf({ "Manufacturer_Part_Number": "ABC-1", MFR: "Maker", "LCSC Part #": "C12345" }), { mpn: "ABC-1", maker: "Maker", lcsc: "C12345" });
  for (const part of [{ at: [5, 7], rot: 90, side: "top" }, { at: [5, 7], rot: 270, side: "bottom" }, { at: [-2, 1], rot: 180, side: "bottom" }]) { const q = unplace(place([1.5, -0.25], part), part); assert.ok(near(q[0], 1.5) && near(q[1], -0.25)); }
  const { loops, open } = chainLoops([{ t: "L", a: [0, 0], b: [10, 0] }, { t: "L", a: [10, 10], b: [10, 0] }, { t: "L", a: [10, 10], b: [0, 10] }, { t: "L", a: [0, 0], b: [0, 10] }, { t: "L", a: [20, 20], b: [21, 20] }]);
  assert.equal(loops.length, 1); assert.equal(loops[0].length, 4); assert.equal(open, 1, "a piece that closes nothing is counted");
});

test("what is read is « externe:KiCad », locked by default ; its land patterns go to the library of the project, in the same step", async () => {
  const { board } = await imported();
  for (const x of [...board.parts, ...board.tracks, ...board.vias, ...board.planes, ...board.pours]) { assert.equal(x.origin, "externe:KiCad"); assert.ok(isLocked(x)); }
  assert.match(lockState(board.parts[0]).why, /KiCad : verrouillé d'office/);
  const P = { boards: [] }, r = importIntoProject(P, board, { id: "CAPTEUR-2", date: new Date("2026-12-05") });
  assert.equal(P.boards.length, 1); assert.equal(P.boards[0].id, "CAPTEUR-2"); assert.equal(board.id, "CAPTEUR", "the board read is not changed");
  const L = libraryOf(P).footprints;
  for (const n of ["R_0603_1608Metric", "C_0603_1608Metric", "SOIC-8_3.9x4.9mm_P1.27mm", "PinHeader_1x04_P2.54mm_Vertical", "Fiducial_1mm_Mask2mm", "MountingHole_3.2mm_M3"]) assert.ok(r.added.includes(n) && L[n], n);
  assert.ok(!L.LED_0603_1608Metric, "a land pattern turned 45° stays with its board");
  assert.deepEqual(r.refused, [], "a bare mounting hole (its pad the size of its hole) is taken too");
  assert.deepEqual(L["MountingHole_3.2mm_M3"].pads.map((p) => [p.n, p.drill, p.plated]), [["MP1", 3.2, false]]);
  assert.equal(L.R_0603_1608Metric.source.how, "kicad"); assert.equal(L.R_0603_1608Metric.origin, "externe:KiCad"); assert.ok(L.R_0603_1608Metric.zGuess);
  const again = importIntoProject(P, board, { id: "CAPTEUR-3" });
  assert.deepEqual(again.added, []); assert.ok(again.kept.every((k) => k.same), "the second import finds the same land patterns and keeps the project's");
});
