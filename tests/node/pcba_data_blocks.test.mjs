/* Blocks born from a project, written as data in its library (pcba/data_blocks.js) : compiled into the catalogue, built on a board like any
   other — parts by their maker part number, ports, nets, lab tests — and a block of a board captured as data. Fictitious blocks. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { compileBlock, registerDataBlocks, blockSpecProblems, captureBlock, syncBoardBlocks, dataBlocksOf } from "../../web/js/pcba/data_blocks.js";
import { BLOCKS } from "../../web/js/pcba/blocks.js";
import { addBlock } from "../../web/js/pcba/synth.js";
import { emptyBoard, resolveBoard } from "../../web/js/pcba/model.js";
import { LIBRARY } from "../../web/js/pcba/library.js";
import { putComponent, putBlock, projectLibrary, projectFootprints, syncBoardLibraries } from "../../web/js/pcba/project_library.js";
import { blockSheet } from "../../web/js/pcba/block_sheet.js";
import { blockTests, runTest } from "../../web/js/pcba/lab_bench.js";

/* a divider the project proved, with its lab test written as data */
const DIVIDER = { id: "fict_divider", name: "Diviseur de mesure", category: "Mesurer", function: "Diviser {vin} V par deux", desc: "Deux résistances égales.", params: { vin: { label: "Tension mesurée", unit: "V", default: 5, min: 1, max: 30 } },
  parts: [{ id: "RT", comp: "R-0603", part: "0603WAF1002T5E", value: "10 kΩ", role: "Haut du pont" }, { id: "RB", comp: "R-0603", part: "0603WAF1002T5E", value: "10 kΩ", role: "Bas du pont", near: "RT" }],
  nets: [{ name: "IN", pins: ["RT.1"], voltage: "{vin}" }, { name: "MID", pins: ["RT.2", "RB.1"] }, { name: "GND", pins: ["RB.2"], class: "ground" }],
  ports: { IN: { net: "IN", dir: "power_in", suggest: "+5V" }, OUT: { net: "MID", dir: "out", suggest: "AIN" , pool: true }, GND: { net: "GND", dir: "gnd", suggest: "GND" } },
  tests: [{ id: "half", title: "La moitié de l'entrée", supply: [{ port: "IN", V: 5, ilim: 0.01 }], measure: [{ label: "Tension au milieu", at: "OUT", unit: "V", design: 2.5, tol: 0.02 }] }] };
/* a driver bought by its maker part number only : the project library holds its component */
const DRIVER = { id: "fict_driver", name: "Commande fictive", category: "Commander", function: "Commander", parts: [{ id: "U", part: "FICT-DRV-1", value: "", role: "Pilote" }],
  nets: [{ name: "VCC", pins: ["U.VCC"], class: "power", voltage: 3.3 }, { name: "IN", pins: ["U.IN"] }, { name: "OUT", pins: ["U.OUT"] }, { name: "GND", pins: ["U.GND"], class: "ground" }],
  ports: { VCC: { net: "VCC", dir: "power_in", suggest: "+3V3" }, IN: { net: "IN", dir: "in", suggest: "DOUT", pool: true }, OUT: { net: "OUT", dir: "out", suggest: "DRV_OUT" }, GND: { net: "GND", dir: "gnd", suggest: "GND" } } };

test("a block written as data : checked, compiled into the catalogue, its sheet and its lab tests", () => {
  assert.deepEqual(blockSpecProblems(DIVIDER), []);
  assert.ok(blockSpecProblems({ ...DIVIDER, id: "ldo" }).some((t) => /déjà un gabarit du métier/.test(t)));
  assert.ok(blockSpecProblems({ ...DIVIDER, ports: { X: { net: "NOPE", dir: "in", suggest: "X" } } }).some((t) => /net « NOPE » absent/.test(t)));
  assert.deepEqual(registerDataBlocks([DIVIDER]), []);
  assert.ok(BLOCKS.fict_divider && BLOCKS.fict_divider.data);
  assert.deepEqual(blockSheet("fict_divider").ports.map((p) => p.name), ["IN", "OUT", "GND"]);
  assert.deepEqual(blockTests("fict_divider").map((t) => t.id), ["power", "half"]);
  const r = runTest("fict_divider", "half");
  assert.ok(r.ok); assert.ok(Math.abs(r.measures[0].value - 2.5) < 0.05, `${r.measures[0].value}`);
  registerDataBlocks([]); assert.equal(BLOCKS.fict_divider, undefined, "taken out when the project no longer has it");
});

test("a board of the project builds it : parts by their maker part number, ports, nets ; the board keeps a copy", () => {
  const p = { boards: [emptyBoard("B1")], library: {} };
  putComponent(p, { id: "U-FICT-DRV", kind: "ic", name: "Pilote fictif", package: "SOT-23-5", pins: ["VCC", "GND", "IN", "NC", "OUT"], mpn: "FICT-DRV-1", lcsc: "C0000009" });
  putBlock(p, DIVIDER, { how: "json" }); putBlock(p, DRIVER, { how: "json" });
  assert.deepEqual(registerDataBlocks(dataBlocksOf(p)), []);
  const b = p.boards[0], opts = { lib: projectLibrary(p), footprints: projectFootprints(p) };
  addBlock(b, "fict_divider", { vin: 12 }, opts); addBlock(b, "fict_driver", {}, opts);
  const U = b.parts.find((q) => q.local === "U"); assert.equal(U.comp, "U-FICT-DRV", "the component that carries the MPN");
  const RT = b.parts.find((q) => q.local === "RT"); assert.deepEqual([RT.comp, RT.mpn, RT.lcsc, RT.jlc], ["R-0603", "0603WAF1002T5E", "C25804", "basic"]);
  assert.equal(b.nets.find((n) => n.name === "+5V").voltage, 12, "the parameter fills the net");
  syncBoardLibraries(p); syncBoardBlocks(p);
  assert.ok(b.blockTemplates.fict_divider && b.library["U-FICT-DRV"]);
  assert.deepEqual(resolveBoard(b, LIBRARY).problems, []);
  assert.throws(() => addBlock(emptyBoard("B2"), "fict_driver", {}), /aucun composant de la bibliothèque ne porte la référence « FICT-DRV-1 »/, "without the project library, the MPN is said unknown");
  registerDataBlocks([]);
});

test("a block of a board captured as data, then built on another board the same", () => {
  const src = emptyBoard("SRC"), id = addBlock(src, "ldo", { vin: 12, vout: 3.3 });
  src.parts.find((q) => q.local === "U").mpn = "FICT-LDO-1";
  const spec = captureBlock(src, id, "ldo_maison");
  assert.deepEqual(blockSpecProblems(spec), []);
  assert.equal(spec.parts.find((q) => q.id === "U").part, "FICT-LDO-1");
  registerDataBlocks([spec]);
  const dst = emptyBoard("DST"); addBlock(dst, "ldo_maison", {});
  assert.equal(dst.parts.length, src.parts.length);
  assert.deepEqual(dst.nets.map((n) => n.name).sort(), src.nets.map((n) => n.name).sort());
  assert.equal(dst.parts.find((q) => q.local === "U").mpn, "FICT-LDO-1");
  registerDataBlocks([]);
});
