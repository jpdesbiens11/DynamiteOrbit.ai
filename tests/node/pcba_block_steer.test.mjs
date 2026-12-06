/* Blocks one can steer, and whose ports are documented and checked (pcba/block_sheet.js, pcba/synth.js) — the cases a real project met, made
   again on fictitious boards : VIN for IN, a 64-pin microcontroller asked of a 48-pin template, 8 signals wanted on a 2 × 4, a relay with a terminal
   block nobody asked for, an MPN and a land pattern chosen on a block. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blockSheet, allSheets, nearest, paramProblems, blockProblems, sheetsForAi } from "../../web/js/pcba/block_sheet.js";
import { BLOCKS } from "../../web/js/pcba/blocks.js";
import { addBlock, rebuildBlock } from "../../web/js/pcba/synth.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { boardGuide } from "../../web/js/pcba/guide.js";
import { boardAiCheck } from "../../web/js/modules/pcba_out.js";

test("every template has its sheet, written from its code", () => {
  const all = allSheets();
  assert.equal(all.length, Object.keys(BLOCKS).length);
  for (const s of all) { assert.ok(s.name && s.category && Array.isArray(s.ports) && Array.isArray(s.params) && s.parts.length, s.id); for (const p of s.ports) assert.ok(p.name && p.dir && p.suggest !== undefined, `${s.id}.${p.name}`); }
  const ip = blockSheet("input_protection");
  assert.deepEqual(ip.ports.map((p) => p.name), ["IN", "OUT", "GND"]);
  assert.deepEqual(blockSheet("power_or").ports.map((p) => p.name), ["SRC_A", "SRC_B", "OUT", "GND"]);
  assert.ok(blockSheet("mcu").ports.some((p) => p.lazy && p.name === "CAN_TX"));
  assert.match(sheetsForAi(), /input_protection — ports IN \(power_in → \+24V_IN\), OUT \(power_out → \+24V\), GND/);
});

test("a port a block does not have is an error of the import, with the nearest name", () => {
  assert.equal(nearest("VIN", ["IN", "OUT", "GND"]), "IN"); assert.equal(nearest("VOUT", ["IN", "OUT", "GND"]), "OUT");
  assert.equal(nearest("SRC1", ["SRC_A", "SRC_B", "OUT", "GND"]), "SRC_A"); assert.equal(nearest("ZZZZZZ", ["IN", "OUT"]), null);
  const b = emptyBoard("P");
  assert.throws(() => addBlock(b, "input_protection", {}, { connect: { VIN: "+12V_IN", VOUT: "+12V" } }), /port « VIN » inconnu du bloc input_protection — « IN » \?/);
  const doc = { ...emptyBoard("P"), blocks: [{ id: "B1", template: "power_or", params: {}, connect: { SRC_1: "+12V", OUT: "VSYS" } }] };
  const P = blockProblems(doc); assert.equal(P.length, 1); assert.equal(P[0].level, "error"); assert.equal(P[0].nearest, "SRC_A");
  assert.ok(boardGuide(doc).some((g) => g.level === "error" && /port « SRC_1 » inconnu/.test(g.text)), "the guide says it on a board that carries it");
  const ans = boardAiCheck(emptyBoard("P"), doc); assert.equal(ans[0].severity, "block"); assert.match(ans[0].text, /« SRC_A » \?/);
});

test("a parameter not held as asked is said — never a silent reinterpretation", () => {
  assert.match(paramProblems("mcu", { pins: 64 })[0].text, /pins=64 au-dessus de ce que le gabarit tient \(48 broches\) : 48 retenu/);
  assert.match(paramProblems("relay", { coil: 12 })[0].text, /paramètre « coil » inconnu/);
  assert.match(paramProblems("mcu", { pins: 40 })[0].text, /pas une valeur offerte \(32, 48\)/);
  assert.deepEqual(paramProblems("ldo", { part: "FICT-LDO", footprint: "SOT-223" }), [], "part= and footprint= are universal");
  const b = emptyBoard("M"), id = addBlock(b, "mcu", { pins: 64, part: "FICT-MCU-64" });
  const blk = b.blocks.find((x) => x.id === id);
  assert.deepEqual(blk.asked, { pins: 64, part: "FICT-MCU-64" });
  assert.equal(b.parts.find((p) => p.local === "U").mpn, "FICT-MCU-64", "the reference is written on the generic part, and the guide says its pins are the generic's");
  assert.ok(boardGuide(b).some((g) => g.level === "warn" && /pins=64/.test(g.text)) && boardGuide(b).some((g) => /broches sont celles du générique/.test(g.text)));
});

test("conn_io in 2 × 4 at 2.0 mm, surface-mount ; a relay without its terminal block", () => {
  const b = emptyBoard("IO"); addBlock(b, "conn_io", { signals: "IO0,IO1,IO2,IO3,IO4,IO5,IO6,IO7", layout: "2x4", pitch: 2.0, mount: "smd" });
  const J = b.parts[0]; assert.equal(J.comp, "J-HDR-2x04-P2.00-R4.00-SMD"); assert.equal(b.library[J.comp].pads.length, 8);
  assert.deepEqual(resolveBoard(b, LIBRARY).problems, []);
  assert.equal(b.nets.find((n) => n.name === "IO7").pins[0], `${J.ref}.8`);
  const t = emptyBoard("IO2"); addBlock(t, "conn_io", { signals: "A,B,C,D,E,F,G,H" }); assert.equal(t.parts[0].comp, "J-HDR-1x08", "unchanged by default");
  const r = emptyBoard("K"); addBlock(r, "relay", { terminal: 0 });
  assert.ok(!r.parts.some((p) => p.local === "J")); assert.ok(r.nets.find((n) => n.pins.some((q) => /\.COM$/.test(q))));
  const r2 = emptyBoard("K2"); addBlock(r2, "relay", {}); assert.ok(r2.parts.some((p) => p.local === "J"), "the terminal block stays the default");
});

test("part= and footprint= on any block and any part of a block", () => {
  const b = emptyBoard("S");
  addBlock(b, "ldo", { part: "FICT-LDO-3V3" });
  assert.equal(b.parts.find((p) => p.local === "U").mpn, "FICT-LDO-3V3");
  addBlock(b, "led", { color: "rouge" }, { use: { D: { part: "KT-0603R" }, R: { footprint: "0402" } } });
  const d = b.parts.find((p) => p.block === "B2" && p.local === "D"), r = b.parts.find((p) => p.block === "B2" && p.local === "R");
  assert.deepEqual([d.mpn, d.lcsc, d.jlc], ["KT-0603R", "C2286", "basic"], "an MPN of the catalogue brings its LCSC number");
  assert.equal(r.comp, "R-0603@0402"); assert.deepEqual(b.library["R-0603@0402"].pads.map((p) => p.w), LIBRARY["R-0402"].pads.map((p) => p.w));
  assert.deepEqual(resolveBoard(b, LIBRARY).problems, []);
  addBlock(b, "conn_io", { signals: "A,B,C,D,E,F,G,H", layout: "2x4", pitch: 2.0, mount: "smd", footprint: "HDR-2x04-P2.00-R5.00-SMD" });
  const J = b.parts.find((p) => p.block === "B3"); assert.equal(J.comp, "J-HDR-2x04-P2.00-R4.00-SMD@HDR-2x04-P2.00-R5.00-SMD");
  assert.deepEqual([...new Set(b.library[J.comp].pads.map((p) => p.y))].sort((x, y) => x - y), [-2.5, 2.5], "rows 5 mm apart, as asked");
  assert.throws(() => addBlock(b, "ldo", { footprint: "SOIC-8" }), /pastilles/, "a land pattern whose pads do not carry the pins is refused");
  const id = b.blocks.find((x) => x.template === "ldo").id; rebuildBlock(b, id, { ...b.blocks[0].params });
  assert.equal(b.parts.find((p) => p.block === id && p.local === "U").mpn, "FICT-LDO-3V3", "the reference stays when the block is built again");
});

test("a block an AI answer brings bare is built, its parameters not held said", () => {
  const before = emptyBoard("AI"), doc = { ...emptyBoard("AI"), blocks: [{ id: "B1", template: "mcu", params: { pins: 64, vdd: 3.3 } }] };
  const notes = boardAiCheck(before, doc);
  assert.ok(doc.parts.length > 5, "its parts came");
  assert.ok(notes.some((n) => n.severity === "warn" && /pins=64/.test(n.text)), JSON.stringify(notes));
  assert.ok(!notes.some((n) => n.severity === "block"));
});

test("test block : nets given empty (or blank) means no test point, only fiducials ; absent keeps the three test points", () => {
  for (const nets of ["", "  "]) {
    const b = emptyBoard("P"), id = addBlock(b, "test", { nets, fiducials: 3 }), mine = b.parts.filter((p) => p.block === id);
    assert.equal(mine.filter((p) => /^TP/.test(p.local)).length, 0, `nets=${JSON.stringify(nets)} : no test point`);
    assert.equal(mine.filter((p) => /^FID/.test(p.local)).length, 3, "three fiducials");
    const fn = b.functions.find((f) => f.block === id);
    assert.match(fn.name, /mires/i); assert.match(fn.name, /aucun point de test/);
    rebuildBlock(b, id); assert.equal(b.parts.filter((p) => p.block === id && /^TP/.test(p.local)).length, 0, "a rebuild keeps the empty choice");
  }
  const d = emptyBoard("P"), id = addBlock(d, "test", { fiducials: 3 });
  assert.deepEqual(d.parts.filter((p) => p.block === id && /^TP/.test(p.local)).map((p) => p.value).sort(), ["+3V3", "+5V", "GND"], "absent : the default nets");
  assert.equal(d.functions.find((f) => f.block === id).name, "Rendre la carte testable et plaçable en machine");
  const l = emptyBoard("P"); addBlock(l, "led", { color: "" }); assert.ok(!/\{|DEL $/.test(l.functions[0].name), l.functions[0].name);      // other templates : "" still means the default
});
